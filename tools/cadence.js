#!/usr/bin/env node
/* Cadence: does the game keep offering something to buy?
 *
 *   node tools/cadence.js        # a 20-minute age
 *   node tools/cadence.js 45     # a 45-minute age
 *
 * Which is the whole question for a clicker. Not "is the curve steep" — the
 * curve is always steep — but "is there ever a stretch where the quarry has
 * money and the drawing board is empty". A bridge is raised one purchase at a
 * time; a minute with nothing to buy is a minute the player goes to make tea
 * and does not come back.
 *
 * The bot is copied from tools/playtest.js rather than imported, so the two
 * tools stay independent and neither can break the other: the cheapest
 * affordable thing on the rune, apprentice or tool shelf every half second,
 * stop buying once the next span is within 40% of affordable (because a person
 * saves for the span) but still take anything cheap enough not to matter, two
 * strikes per quarter-second for the first two minutes and none after, and
 * Paddy digs whenever the cooldown allows. A purchase is an apprentice, a
 * tool, a rune or a span: anything the game offers for stone.
 *
 * "Something to buy" means an affordable purchase OR a span within reach of
 * being affordable. A player saving for the Far Shore is not stalled; a player
 * with nothing on any shelf and no span in sight is.
 *
 * Exits 1 when the age stalls: any gap over 60 seconds, or any whole minute in
 * which the bot had neither. Suitable for gating a build, if you trust a bot
 * with a clipboard.
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    minutes: 20,
    seed: 42,
    dt: 0.25,
    buyEvery: 0.5,
    strikeFor: 120,
    saveWithin: 0.4,
    smallShare: 0.04, /* a person saving for a span still buys things this cheap */
    kinds: ['runes', 'apprentices', 'tools'],
    gapLimit: 20,
    gapFail: 60,
  };

  var LINE_BUDGET = 40;
  var FIXED_LINES = 11; /* title, bot, blank, table head, blank, gaps head,
                         * blank, longest, nothing buyable, end state, verdict */
  var MAX_BLOCKS = 5; /* columns of minutes side by side before it stops being a table */
  var MIN_GAP_LINES = 4; /* worth printing four droughts, or why print any */

  /* --------------------------------------------------------------- loading */

  /* The page loads these in this order (index.html), so we do too: the tool must
   * price the same game the player is looking at. A pack this build does not
   * ship is not an error — packs are additive, and the quarry copes. */
  var PACKS = [
    'content.js',
    'content-more-items.js',
    'content-more-meta.js',
    'achievements.js',
    'merge-content.js',
  ];
  var loaded = false;

  function loadSources() {
    if (loaded) return;
    loaded = true;
    if (typeof require !== 'function') return; /* the page has already done this */
    for (var i = 0; i < PACKS.length; i++) {
      try {
        require('../src/' + PACKS[i]);
      } catch (e) {
        if (i === 0) {
          throw new Error('cannot read src/content.js (' + (e && e.message) + '). Run this from the repository root.');
        }
      }
    }
  }

  function content() {
    loadSources();
    var C = global.RCE_CONTENT;
    if (!C || !C.apprentices || !C.tools || !C.works) {
      throw new Error('src/content.js loaded no game: no apprentices, no tools, no spans. Nothing to price.');
    }
    return C;
  }

  function engine() {
    content();
    var E = typeof require === 'function' ? require('../src/engine.js') : global.RCE_ENGINE;
    if (!E || !E.createState || !E.buy || !E.build) {
      throw new Error('no engine on the shelf. The mallet is missing.');
    }
    return E;
  }

  /* ------------------------------------------------------------ formatting */

  var UNITS = ['k', 'M', 'B', 'T', 'Qa', 'Qi'];

  /** 1.2k, 3.4M — the ledger's house style. */
  function fmt(n) {
    if (n === Infinity) return 'never';
    if (!isFinite(n)) return String(n);
    if (n < 0) return '-' + fmt(-n);
    if (n < 1000) return n < 10 ? n.toFixed(1) : String(Math.round(n));
    var v = n;
    var u = -1;
    while (v >= 1000 && u < UNITS.length - 1) {
      v /= 1000;
      u++;
    }
    return v.toFixed(1) + UNITS[u];
  }

  function secs(n) {
    return (n < 10 ? n.toFixed(1) : String(Math.round(n))) + 's';
  }

  function mins(t) {
    return (t / 60).toFixed(1) + 'm';
  }

  function pad(s, n) {
    s = String(s);
    while (s.length < n) s = ' ' + s;
    return s;
  }

  function plural(n, word) {
    return n + ' ' + word + (Math.abs(n) === 1 ? '' : 's');
  }

  function merge(base, over) {
    var out = {};
    var k;
    for (k in base) if (base.hasOwnProperty(k)) out[k] = base[k];
    for (k in over) if (over.hasOwnProperty(k) && over[k] !== undefined) out[k] = over[k];
    return out;
  }

  /* ------------------------------------------------------------------- bot */

  function nextSpan(C, state) {
    for (var i = 0; i < C.works.length; i++) if (!state.works[C.works[i].id]) return C.works[i];
    return null;
  }

  function surveySplit(work) {
    var w = work.materials;
    var sum = w.granite + w.heartwood + w.moonsteel;
    return {
      granite: (w.granite / sum) * 100,
      heartwood: (w.heartwood / sum) * 100,
      moonsteel: (w.moonsteel / sum) * 100,
    };
  }

  function cheapest(E, C, state, kinds) {
    var best = null;
    for (var k = 0; k < kinds.length; k++) {
      var list = C[kinds[k]];
      if (!list) continue;
      for (var i = 0; i < list.length; i++) {
        var chk = E.canBuy(state, kinds[k], list[i].id);
        if (!chk.ok) continue;
        if (!best || chk.cost < best.cost) {
          best = { kind: kinds[k], id: list[i].id, name: list[i].name, cost: chk.cost };
        }
      }
    }
    return best;
  }

  /**
   * One age, driven. Returns every purchase, and at each half-second buying
   * decision what the game had on offer, what the quarry was earning and what
   * the next span wanted — so the cadence can be audited, not just asserted.
   */
  function simulate(opts) {
    var o = merge(DEFAULTS, opts || {});
    var E = engine();
    var C = content();
    var state = E.createState(o.seed);
    var target = o.minutes * 60;
    var nextBuy = 0;
    var events = [];
    var samples = [];

    while (state.t < target) {
      if (state.t < o.strikeFor) {
        E.strike(state);
        E.strike(state);
      }
      E.tick(state, o.dt);

      var span = nextSpan(C, state);
      var spanCost = span ? E.workBudget(span, span.surcharge) : Infinity;
      var saving = state.stone >= spanCost * o.saveWithin;

      if (state.t >= nextBuy) {
        nextBuy = state.t + o.buyEvery;
        var pick = cheapest(E, C, state, o.kinds);
        samples.push({
          t: state.t,
          buyable: !!pick || saving,
          affordable: !!pick,
          saving: saving,
          stone: state.stone,
          spanCost: spanCost,
          rate: E.derive(state).stonePerSec,
        });
        var small = state.stone * o.smallShare;
        if (pick && (!saving || pick.cost <= small)) {
          var bought = E.buy(state, pick.kind, pick.id);
          if (bought.ok) events.push({ t: state.t, name: pick.name, cost: bought.cost, kind: pick.kind });
        }
      }

      if (span && state.stone >= spanCost) {
        var built = E.build(state, span.id, surveySplit(span), span.surcharge);
        if (built.ok) events.push({ t: state.t, name: span.name, cost: built.spend, kind: 'works' });
      }

      if (state.cooldown === 0) E.dig(state);
    }

    var d = E.derive(state);
    return {
      opts: o,
      events: events,
      samples: samples,
      end: { t: state.t, perSec: d.stonePerSec, spans: d.spans, stone: state.stone, strikes: state.strikes },
    };
  }

  /* ---------------------------------------------------------------- layout */

  /**
   * Keep the whole report inside the line budget without dropping a minute of
   * the age: first try one row per minute, packed into as few columns as will
   * fit; then, only if the age is longer than a page, fall back to rows that
   * cover a stretch of minutes and say so in the table head. Whatever is left
   * over buys gap lines, longest first.
   */
  function layout(buckets, gapCount) {
    var best = null;
    for (var step = 1; step <= buckets; step++) {
      var rowsTotal = Math.ceil(buckets / step);
      var fixed = FIXED_LINES + (step > 1 ? 1 : 0); /* one line to explain the stretch */
      for (var b = 1; b <= MAX_BLOCKS; b++) {
        var rows = Math.ceil(rowsTotal / b);
        var room = LINE_BUDGET - fixed - rows;
        if (room < 1) continue;
        if (gapCount === 0) return { step: step, blocks: b, rows: rows, shown: 0, hidden: 0 };
        if (gapCount <= room) return { step: step, blocks: b, rows: rows, shown: gapCount, hidden: 0 };
        var shown = Math.max(0, room - 1); /* one line for the "so many more" note */
        var candidate = { step: step, blocks: b, rows: rows, shown: shown, hidden: gapCount - shown };
        if (!best || candidate.shown > best.shown) best = candidate;
        if (shown >= MIN_GAP_LINES) return candidate;
      }
    }
    return best || { step: buckets, blocks: 1, rows: 1, shown: 0, hidden: gapCount };
  }

  function rateAt(samples, t) {
    var rate = 0;
    for (var i = 0; i < samples.length; i++) {
      if (samples[i].t > t + 1e-9) break;
      rate = samples[i].rate;
    }
    return rate;
  }

  /* ---------------------------------------------------------------- verdict */

  function analyse(opts) {
    var sim = simulate(opts);
    var o = sim.opts;
    var C = content();
    var buckets = Math.ceil(o.minutes);
    var perMinute = [];
    var seen = [];
    var buyable = [];
    var i;

    for (i = 0; i < buckets; i++) {
      perMinute.push(0);
      seen.push(false);
      buyable.push(false);
    }

    function minuteOf(t) {
      var m = Math.floor(t / 60);
      return m >= buckets ? buckets - 1 : m;
    }

    for (i = 0; i < sim.events.length; i++) perMinute[minuteOf(sim.events[i].t)]++;

    for (i = 0; i < sim.samples.length; i++) {
      var s = sim.samples[i];
      var idx = minuteOf(s.t);
      seen[idx] = true;
      if (s.buyable) buyable[idx] = true;
    }

    var cumulative = [];
    var running = 0;
    for (i = 0; i < buckets; i++) {
      running += perMinute[i];
      cumulative.push(running);
    }

    /* gaps: from the first strike, between purchases, and to the end of the age */
    var gaps = [];
    var prev = 0;
    for (i = 0; i < sim.events.length; i++) {
      var e = sim.events[i];
      if (e.t - prev > o.gapLimit) {
        gaps.push({ start: prev / 60, seconds: e.t - prev, endedOn: e.name, open: false });
      }
      if (e.t > prev) prev = e.t;
    }
    var tail = o.minutes * 60 - prev;
    if (tail > o.gapLimit) gaps.push({ start: prev / 60, seconds: tail, endedOn: null, open: true });

    var longest = null;
    for (i = 0; i < gaps.length; i++) if (!longest || gaps[i].seconds > longest.seconds) longest = gaps[i];

    /* minutes in which there was no affordable purchase and no span within reach */
    var stalled = [];
    for (i = 0; i < buckets; i++) if (seen[i] && !buyable[i]) stalled.push(i);

    var worst = null;
    if (longest && longest.seconds > o.gapFail) worst = { kind: 'gap', gap: longest, count: stalled.length };
    else if (stalled.length) worst = { kind: 'minute', minute: stalled[0], count: stalled.length };
    var pass = !worst;

    /* ----------------------------------------------------------------- text */
    var plan = layout(buckets, gaps.length);
    var rowsTotal = Math.ceil(buckets / plan.step);
    var lines = [];
    lines.push('The Bridgewright \u2014 cadence of a ' + o.minutes.toFixed(1) + '-minute age.');
    lines.push(
      'Bot: cheapest of the rune, apprentice and tool shelves every 0.5s, saving for the next span at 40%; ' +
        'spans count as purchases.'
    );
    if (plan.step > 1) {
      lines.push(
        'Table rows cover ' + plan.step + ' minutes each: the age is longer than a page, so the ledger is summarised.'
      );
    }
    lines.push('');

    var head = '';
    for (i = 0; i < plan.blocks; i++) {
      head += (i ? '   ' : '  ') + pad(plan.step > 1 ? 'min+' : 'min', 5) + pad('buys', 5) + pad('cum', 9);
    }
    lines.push(head);

    for (var r = 0; r < plan.rows; r++) {
      var row = '';
      for (var b = 0; b < plan.blocks; b++) {
        var j = b * plan.rows + r;
        if (j >= rowsTotal) break;
        var start = j * plan.step;
        var stop = Math.min(start + plan.step, buckets);
        var buys = 0;
        for (var k = start; k < stop; k++) buys += perMinute[k];
        row += (b ? '   ' : '  ') + pad(start, 5) + pad(buys, 5) + pad(cumulative[stop - 1], 9);
      }
      lines.push(row);
    }

    lines.push('');
    if (!gaps.length) {
      lines.push('Gaps over ' + o.gapLimit + 's between purchases: none. The carts never stopped rolling.');
    } else {
      var ordered = gaps.slice(0).sort(function (a, b2) {
        return b2.seconds - a.seconds;
      });
      lines.push('Gaps over ' + o.gapLimit + 's between purchases, longest first (' + gaps.length + ' of them):');
      for (i = 0; i < plan.shown; i++) {
        var g = ordered[i];
        lines.push(
          '  from ' + pad(mins(g.start * 60), 6) + '  ' + pad(secs(g.seconds), 6) + '  ' +
            (g.open ? 'open to the end of the age' : 'ended on ' + g.endedOn)
        );
      }
      if (plan.hidden > 0) {
        lines.push('  (+' + plan.hidden + ' shorter gaps, trimmed to fit on one page)');
      }
    }

    lines.push('');
    if (!longest) {
      lines.push('Longest gap: none over ' + o.gapLimit + 's. Somebody was always selling something.');
    } else {
      lines.push(
        'Longest gap: ' + secs(longest.seconds) + ' from ' + mins(longest.start * 60) +
          ' at ' + fmt(rateAt(sim.samples, longest.start * 60)) + ' stone/s, ' +
          (longest.open ? 'running to the end of the age.' : 'broken by ' + longest.endedOn + '.')
      );
    }

    if (!stalled.length) {
      lines.push('Nothing buyable: 0 of ' + plural(buckets, 'minute') + '. The ledger never once closed.');
    } else {
      var shownStalls = stalled.slice(0, 6).join(', ');
      lines.push(
        'Nothing buyable: ' + stalled.length + ' of ' + plural(buckets, 'minute') + ' (' + shownStalls +
          (stalled.length > 6 ? ', \u2026' : '') + ').'
      );
    }

    lines.push(
      'At ' + mins(sim.end.t) + ': ' + fmt(sim.end.perSec) + ' stone/s, ' + sim.end.spans + ' of ' +
        C.works.length + ' spans, ' + sim.events.length + ' purchases, ' + fmt(sim.end.stone) +
        ' stone in the yard.'
    );

    if (pass) {
      lines.push(
        longest
          ? 'PASS \u2014 longest drought ' + secs(longest.seconds) + ' at ' + mins(longest.start * 60) +
            ', and every minute had something to buy.'
          : 'PASS \u2014 no gap over ' + o.gapLimit + 's all age, and every minute had something to buy.'
      );
    } else if (worst.kind === 'gap') {
      lines.push(
        'FAIL \u2014 worst offender: ' + secs(worst.gap.seconds) + ' with nothing to buy from ' +
          mins(worst.gap.start * 60) +
          (worst.gap.open ? ', to the end of the age.' : ', broken only by ' + worst.gap.endedOn + '.') +
          (worst.count ? ' Plus ' + plural(worst.count, 'dead minute') + '.' : '')
      );
    } else {
      lines.push(
        'FAIL \u2014 worst offender: minute ' + worst.minute + ' had nothing buyable at all (' +
          plural(worst.count, 'dead minute') + '; longest gap ' + secs(longest ? longest.seconds : 0) + ').'
      );
    }

    return {
      pass: pass,
      lines: lines,
      perMinute: perMinute,
      cumulative: cumulative,
      buyableMinutes: buyable,
      gaps: gaps,
      longest: longest,
      stalled: stalled,
      worst: worst,
      plan: plan,
      end: sim.end,
    };
  }

  /* ------------------------------------------------------------------- cli */

  function cli(argv) {
    var minutes = DEFAULTS.minutes;
    if (argv && argv[2] !== undefined) {
      var n = parseFloat(argv[2]);
      if (!isFinite(n) || n <= 0) {
        console.log('cadence: "' + argv[2] + '" is not a number of minutes. Try: node tools/cadence.js 20');
        return 2;
      }
      minutes = n;
    }
    var report;
    try {
      report = analyse({ minutes: minutes });
    } catch (e) {
      console.log('cadence: ' + (e && e.message ? e.message : e));
      return 2;
    }
    console.log(report.lines.join('\n'));
    return report.pass ? 0 : 1;
  }

  var DATA = {
    name: 'cadence',
    question: 'does the age ever stop offering something to buy?',
    LINE_BUDGET: LINE_BUDGET,
    DEFAULTS: DEFAULTS,
    fmt: fmt,
    secs: secs,
    mins: mins,
    simulate: simulate,
    layout: layout,
    analyse: analyse,
    cli: cli,
  };

  global.RCE_CADENCE = DATA;
  if (typeof module !== 'undefined' && module.exports && require.main === module) {
    process.exitCode = cli(typeof process !== 'undefined' ? process.argv : []);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
})(typeof globalThis !== 'undefined' ? globalThis : this);
