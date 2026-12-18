#!/usr/bin/env node
/* Playtest: run an age headlessly and print the pacing.
 *
 *   node tools/playtest.js             # 30 minutes
 *   node tools/playtest.js 60 --curve  # and a growth curve every two minutes
 *   node tools/playtest.js 120 --cross # keep crossing to the far shore
 *
 * The bot is deliberately dumb: it buys the cheapest affordable thing every half
 * second, stops buying when it is within reach of the next span (because a
 * person saves for the span), strikes eight times a second for the first two
 * minutes and never again, and always splits a span by the survey at the
 * surcharge budget. A human reading the prose will be slower; these numbers are
 * the floor.
 */
'use strict';

// load the content and its packs the same way the page does
['content', 'content-more-items', 'content-more-meta', 'achievements', 'merge-content'].forEach(function (f) {
  try {
    require('../src/' + f + '.js');
  } catch (e) {
    /* a pack that is not in this build is not an error */
  }
});

var E = require('../src/engine.js');
var C = global.RCE_CONTENT;

function fmt(n) {
  if (!isFinite(n)) return String(n);
  if (n < 1000) return n < 10 ? n.toFixed(2) : Math.round(n).toString();
  var units = ['k', 'M', 'B', 'T', 'Qa', 'Qi'];
  var u = -1;
  while (n >= 1000 && u < units.length - 1) {
    n /= 1000;
    u++;
  }
  return n.toFixed(n < 10 ? 2 : 1) + units[u];
}

function mins(t) {
  return (t / 60).toFixed(1) + 'm';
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

function nextSpan(state) {
  for (var i = 0; i < C.works.length; i++) if (!state.works[C.works[i].id]) return C.works[i];
  return null;
}

function cheapest(state, kinds) {
  var best = null;
  kinds.forEach(function (kind) {
    C[kind].forEach(function (item) {
      var chk = E.canBuy(state, kind, item.id);
      if (!chk.ok) return;
      if (!best || chk.cost < best.cost) best = { kind: kind, id: item.id, cost: chk.cost };
    });
  });
  return best;
}

function run(opts) {
  var state = E.createState(opts.seed || 42);
  var dt = 0.25;
  var target = opts.minutes * 60;
  var strikeFor = opts.strikeFor === undefined ? 120 : opts.strikeFor;
  var marks = {};
  var lines = [];
  var curve = [];
  var nextCurve = 0;
  var nextBuy = 0;
  var crossings = 0;

  function mark(name) {
    if (marks[name] !== undefined) return;
    marks[name] = state.t;
    lines.push('  ' + mins(state.t).padStart(7) + '  ' + name);
  }

  while (state.t < target) {
    if (state.t < strikeFor) {
      E.strike(state);
      E.strike(state);
    }
    E.tick(state, dt);

    var span = nextSpan(state);
    var spanCost = span ? E.workBudget(span, span.surcharge) : Infinity;

    // save for the span once it is within reach, otherwise invest freely
    if (state.t >= nextBuy) {
      nextBuy = state.t + 0.5;
      var saving = state.stone >= spanCost * 0.4;
      // a person saving for a span still buys anything small enough not to matter
      var small = state.stone * 0.04;
      var pick = cheapest(state, ['runes', 'apprentices', 'tools']);
      if (pick && (!saving || pick.cost <= small)) E.buy(state, pick.kind, pick.id);
      else if (!pick) E.strike(state); // nothing to buy: hit the stone
    }

    if (span && state.stone >= spanCost) {
      var res = E.build(state, span.id, surveySplit(span), span.surcharge);
      if (res.ok) mark('span: ' + span.name + ' [' + res.grade.id + ']');
    }

    if (state.cooldown === 0) E.dig(state);

    var d = E.derive(state);
    if (d.stonePerSec >= 10) mark('10 stone/s');
    if (d.stonePerSec >= 1e3) mark('1k stone/s');
    if (d.stonePerSec >= 1e6) mark('1M stone/s');
    if (d.stonePerSec >= 1e9) mark('1B stone/s');
    if (d.stonePerSec >= 1e12) mark('1T stone/s');
    if (d.spans >= 5) mark('five spans');
    if (E.canCross(state)) mark('THE FAR SHORE (the age can end)');

    if (state.t >= nextCurve) {
      nextCurve = state.t + 120;
      curve.push(
        '  ' + mins(state.t).padStart(7) +
          '  stone ' + fmt(state.stone).padStart(9) +
          '  ' + (fmt(d.stonePerSec) + '/s').padStart(11) +
          '  mult ' + d.mult.all.toFixed(2).padStart(6) +
          '  spans ' + d.spans
      );
    }

    if (opts.crossAt && E.canCross(state)) {
      var gain = E.runesFrom(state);
      E.crossBridge(state);
      crossings++;
      lines.push('  ' + mins(state.t).padStart(7) + '  CROSSES for ' + gain + ' runestones (age ' + state.age + ')');
      if (crossings > 15) break;
    }
  }

  var d = E.derive(state);
  return {
    marks: marks,
    lines: lines,
    curve: curve,
    end: {
      t: state.t,
      stone: state.stone,
      perSec: d.stonePerSec,
      spans: d.spans,
      runes: state.runes,
      strikes: state.strikes,
      mult: d.mult.all,
    },
  };
}

var argMinutes = process.argv[2] && !process.argv[2].startsWith('--') ? parseFloat(process.argv[2]) : 30;
var showCurve = process.argv.indexOf('--curve') !== -1;
var doCross = process.argv.indexOf('--cross') !== -1;

var report = run({ minutes: argMinutes, crossAt: doCross });
console.log('Pacing (dumb bot: cheapest purchase every 0.5s, saving for the next span, striking only for the first two minutes):');
console.log(report.lines.join('\n') || '  (nothing happened)');
if (showCurve) {
  console.log('\nGrowth curve (every 2 minutes):');
  console.log(report.curve.join('\n'));
}
var e = report.end;
console.log('\nAt ' + mins(e.t) + ': ' + fmt(e.perSec) + ' stone/s, multiplier ' + e.mult.toFixed(2) + 'x');
console.log('  spans ' + e.spans + '/' + C.works.length + ', runestones ' + e.runes + ', strikes ' + e.strikes);
