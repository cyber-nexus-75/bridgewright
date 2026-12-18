/* The Bridgewright — the UI.
 *
 * The engine owns the arithmetic; this file owns the world: the strike, the
 * rhythm, the span drawings, the codex and the ledger.
 */
(function () {
  'use strict';

  var E = window.RCE_ENGINE;
  var C = window.RCE_CONTENT;
  var KEY = 'bridgewright.save.v' + E.SAVE_VERSION;
  var SUFFIX = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp'];

  var state = null;
  var tab = 'spans';
  var rows = [];
  var builtTab = null;
  var lastTs = 0;
  var acc = 0;
  var saveAcc = 0;
  var whisperAcc = 0;
  var paddyLine = '';
  var sceneBuilt = -1;
  var allocState = null;

  /* ------------------------------------------------------------------ fmt */

  function q(id) {
    return document.getElementById(id);
  }

  function fmt(n) {
    if (!isFinite(n)) return '\u221e';
    if (n < 0) return '-' + fmt(-n);
    if (n < 1000) return n < 10 ? trim(n.toFixed(1)) : Math.floor(n).toString();
    var i = 0;
    while (n >= 1000 && i < SUFFIX.length - 1) {
      n /= 1000;
      i++;
    }
    return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n).toString()) + SUFFIX[i];
  }

  function trim(s) {
    return s.replace(/\.0+$/, '');
  }

  function pct(x) {
    return Math.round(x * 100) + '%';
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length) % list.length];
  }

  /* ----------------------------------------------------------------- boot */

  function boot() {
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      raw = null;
    }
    var loaded = raw ? E.load(raw) : null;

    if (loaded) {
      state = loaded;
      renderAll(true);
      var away = Math.max(0, (Date.now() - (state.lastSave || Date.now())) / 1000);
      if (away > 120) {
        var gains = E.offline(state, away);
        if (gains.stone > 0) showAway(away, gains);
        renderAll(true);
      }
    } else {
      state = E.createState(Math.floor(Math.random() * 1e9));
      E.pushLog(state, 'The Rift has been here longer than the maps. Nobody has crossed it.', 'info');
      paddyLine = C.paddy.lines[0];
      renderAll(true);
      showDedication();
    }
    wire();
    lastTs = 0;
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------- sheets */

  function openSheet(html) {
    q('sheet').innerHTML = html;
    q('modal').classList.add('on');
  }

  function closeSheet() {
    q('modal').classList.remove('on');
  }

  function showDedication() {
    openSheet(
      '<header><h3>The Bridgewright</h3></header>' +
        '<div class="body">' +
        '<p style="font-family:var(--serif);font-size:15px;line-height:1.7">' + C.dedication + '</p>' +
        '<p>A rift opened and took the middle out of the world. There is one crossing to be built, and it gets built the way everything gets built: one stone at a time, by somebody who knows exactly why it will hold.</p>' +
        '<div class="grid2">' +
        '<div><b>Strike</b>every blow is a block of stone</div>' +
        '<div><b>Keep striking</b>the rhythm is worth up to x2.5 a blow</div>' +
        '<div><b>Hire</b>apprentices carry stone while you rest</div>' +
        '<div><b>Raise spans</b>ten of them, and the ledger grades every one</div>' +
        '</div>' +
        '<p style="color:var(--muted)">Your hammer wants three materials and they multiply: starve the granite and the span has no capacity at all. The survey tells you what the site wants. The surcharge tells you what the world will actually put on it.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Take up the mallet</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  function showAway(away, gains) {
    var mins = Math.round(away / 60);
    openSheet(
      '<header><h3>While you were gone</h3></header>' +
        '<div class="body">' +
        '<p>' + C.hints.offline + '</p>' +
        '<div class="grid2">' +
        '<div>away<b>' + (mins >= 60 ? (mins / 60).toFixed(1) + ' h' : mins + ' min') + '</b></div>' +
        '<div>stone<b>' + fmt(gains.stone) + '</b></div>' +
        '</div>' +
        '<p style="color:var(--muted)">Paid at half rate for up to eight hours. Longer than that and the apprentices start building things of their own.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Back to the quarry</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  /* ------------------------------------------------------------------ loop */

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.5, (ts - lastTs) / 1000);
    lastTs = ts;
    if (dt > 0) E.tick(state, dt);

    acc += dt;
    if (acc > 0.1) {
      acc = 0;
      render();
    }

    saveAcc += dt;
    if (saveAcc > 10) {
      saveAcc = 0;
      persist();
    }

    whisperAcc += dt;
    if (whisperAcc > 45) {
      whisperAcc = 0;
      if (Math.random() < 0.6) {
        E.pushLog(state, pick(C.whispers), 'info');
        renderFeed();
      }
    }
    requestAnimationFrame(loop);
  }

  function persist() {
    state.lastSave = Date.now();
    try {
      localStorage.setItem(KEY, E.save(state));
    } catch (e) {
      /* private mode: the game still runs, it just forgets */
    }
  }

  /* ---------------------------------------------------------------- render */

  function renderAll(first) {
    renderHeader();
    renderStrike();
    renderScene();
    if (first || builtTab !== tab) buildShop(tab, true);
    renderShop();
    renderFeed();
    renderGrades();
    renderPaddy();
    drainPending();
  }

  function render() {
    renderHeader();
    renderStrike();
    renderScene();
    renderShop();
    renderPaddy();
    updateDots();
    drainPending();
  }

  function renderHeader() {
    q('age').textContent = state.age;
    q('runes').textContent = state.runes;
    var btn = q('cross');
    var ready = E.canCross(state);
    btn.disabled = !ready;
    btn.textContent = ready ? 'CROSS THE RIFT (+' + E.runesFrom(state) + ')' : 'CROSS THE RIFT';
    q('runes-next').textContent = ready ? '+' + E.runesFrom(state) : 'not yet';
    var d0 = E.derive(state);
    var autoEl = q('auto-state');
    if (autoEl) autoEl.textContent = d0.autoBuy ? 'self-buying' : 'manual';
  }

  function renderStrike() {
    var d = E.derive(state);
    q('stone').textContent = fmt(state.stone);
    q('rate').textContent = fmt(d.stonePerSec);
    q('sps').textContent = fmt(d.stonePerSec);
    q('spr').textContent = fmt(d.strikePower);
    q('mult').textContent = d.mult.all.toFixed(2) + '\u00d7';
    var apps = 0;
    for (var k in state.apprentices) apps += state.apprentices[k];
    q('apps').textContent = apps;
    q('worth').textContent = '+' + fmt(d.strikePower);
    var frac = d.rhythmCap > 0 ? d.rhythm / d.rhythmCap : 0;
    q('rhythm').style.width = Math.min(100, frac * 100).toFixed(1) + '%';
    q('rhythm-mult').textContent = 'x' + (1 + d.rhythm).toFixed(2);
  }

  function renderPaddy() {
    var ready = state.cooldown <= 0;
    var btn = q('dig');
    btn.disabled = !ready;
    btn.textContent = ready ? 'Send Paddy digging' : 'Paddy is digging \u00b7 ' + Math.ceil(state.cooldown) + 's';
    q('dig-bar').style.width = ((1 - state.cooldown / E.DIG_COOLDOWN) * 100).toFixed(1) + '%';
    q('paddy-line').textContent = paddyLine;
    q('paddy-duty').textContent = state.lifetime.digs + ' digs so far';
  }

  function renderFeed() {
    var out = [];
    for (var i = state.log.length - 1; i >= 0 && out.length < 14; i--) {
      var row = state.log[i];
      out.push('<div class="row ' + row.kind + '">' + row.text + '</div>');
    }
    q('feed').innerHTML = out.join('') || '<div class="row">The camp is quiet.</div>';
  }

  function renderGrades() {
    var host = q('grades');
    var out = [];
    C.works.forEach(function (w) {
      var entry = state.codex[w.id];
      out.push(
        '<div class="stat"><span>' + w.name + '</span><b style="color:' +
          (entry ? (entry.grade === 'F' ? '#ff7a7a' : '#8ceaa8') : '#8b9ac0') + '">' +
          (entry ? entry.grade : '\u2014') + '</b></div>'
      );
    });
    host.innerHTML = out.join('');
    q('spans-count').textContent = Object.keys(state.works).length + ' / ' + C.works.length;
  }

  function updateDots() {
    /* placeholders kept for parity with the tab layout; nothing to flag yet */
  }

  /* ----------------------------------------------------------------- scene */

  function renderScene() {
    var built = Object.keys(state.works).length;
    if (built === sceneBuilt) return;
    sceneBuilt = built;
    q('scene').innerHTML = sceneSVG(built);
    q('scene-hint').textContent =
      built === 0 ? 'no spans raised' : built >= C.works.length ? 'the far shore, reached' : built + ' span' + (built === 1 ? '' : 's') + ' across';
  }

  function sceneSVG(built) {
    var left = 96;
    var right = 556;
    var deckY = 150;
    var width = right - left;
    var deckEnd = left + (width * built) / C.works.length;
    var s = '<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="the bridge across the rift">';
    s += '<defs><pattern id="rock" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="10" stroke="rgba(232,238,252,.13)" stroke-width="1"/></pattern>' +
      '<linearGradient id="deep" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#0b1226"/><stop offset="1" stop-color="#05060c"/></linearGradient></defs>';

    // the rift
    s += '<rect x="' + left + '" y="120" width="' + width + '" height="120" fill="url(#deep)"/>';
    for (var g = 0; g < 5; g++) {
      var gy = 170 + g * 18;
      s += '<path d="M' + left + ' ' + gy + 'q' + width / 4 + ' 8 ' + width / 2 + ' 0q' + width / 4 + ' -8 ' + width / 2 + ' 0" ' +
        'stroke="rgba(127,230,255,' + (0.14 - g * 0.022) + ')" fill="none" stroke-width="1"/>';
    }
    // cliffs
    s += '<path d="M0 120h' + left + 'v140H0z" fill="#0f1424"/>';
    s += '<path d="M0 120h' + left + 'v140H0z" fill="url(#rock)"/>';
    s += '<path d="M' + right + ' 120h' + (640 - right) + 'v140h-' + (640 - right) + 'z" fill="#0f1424"/>';
    s += '<path d="M' + right + ' 120h' + (640 - right) + 'v140h-' + (640 - right) + 'z" fill="url(#rock)"/>';
    s += '<path d="M0 120h' + left + 'M' + right + ' 120h' + (640 - right) + '" stroke="rgba(232,238,252,.5)" stroke-width="1.6"/>';

    // the deck that exists so far
    if (built > 0) {
      s += '<path d="M' + left + ' ' + deckY + 'H' + deckEnd.toFixed(1) + '" stroke="#e8eefc" stroke-width="3"/>';
      s += '<path d="M' + left + ' ' + (deckY + 7) + 'H' + deckEnd.toFixed(1) + '" stroke="rgba(232,238,252,.35)" stroke-width="1"/>';
      // piers
      for (var p = 1; p <= built; p++) {
        var px = left + (width * p) / (C.works.length + 1);
        if (px > deckEnd) break;
        s += '<path d="M' + px.toFixed(1) + ' ' + (deckY + 7) + 'v' + (40 + p * 4) + '" stroke="rgba(232,238,252,.65)" stroke-width="2"/>';
      }
      // truss above the deck once there are two spans
      if (built >= 2) {
        var x = left;
        var zig = '';
        var up = true;
        while (x < deckEnd - 4) {
          var nx2 = Math.min(deckEnd, x + 18);
          zig += 'L' + nx2.toFixed(1) + ' ' + (up ? deckY - 16 : deckY);
          up = !up;
          x = nx2;
        }
        s += '<path d="M' + left + ' ' + deckY + zig + '" fill="none" stroke="rgba(255,212,121,.75)" stroke-width="1.3"/>';
      }
      // towers and cables later on
      if (built >= 5) {
        var t1 = left + width * 0.3;
        var t2 = left + width * 0.7;
        if (t1 < deckEnd) s += '<path d="M' + t1.toFixed(1) + ' ' + deckY + 'V58" stroke="#e8eefc" stroke-width="2.4"/>';
        if (t2 < deckEnd) s += '<path d="M' + t2.toFixed(1) + ' ' + deckY + 'V58" stroke="#e8eefc" stroke-width="2.4"/>';
        s += '<path d="M' + t1.toFixed(1) + ' 64L' + left + ' ' + deckY + 'M' + t1.toFixed(1) + ' 64L' + Math.min(t1 + 90, deckEnd).toFixed(1) + ' ' + deckY +
          '" stroke="rgba(127,230,255,.5)" stroke-width=".9"/>';
        if (t2 < deckEnd) {
          s += '<path d="M' + t2.toFixed(1) + ' 64L' + Math.max(t2 - 90, left).toFixed(1) + ' ' + deckY + 'M' + t2.toFixed(1) + ' 64L' + deckEnd.toFixed(1) + ' ' + deckY +
            '" stroke="rgba(127,230,255,.5)" stroke-width=".9"/>';
        }
      }
      // beneath: the older, stranger work
      if (built >= 7) {
        s += '<path d="M' + left + ' ' + (deckY + 8) + 'q' + ((deckEnd - left) / 2).toFixed(1) + ' -46 ' + (deckEnd - left).toFixed(1) + ' 0" fill="none" stroke="rgba(140,234,168,.55)" stroke-width="1.6"/>';
      }
      // the dog, supervising
      s += '<g stroke="#ffd479" fill="none" stroke-width="1.5" stroke-linecap="round">' +
        '<path d="M' + (deckEnd - 12).toFixed(1) + ' ' + (deckY - 2) + 'c4 0 7-2 7-5s-2-4-6-4h-3l-2-4h-3l1 4h-3z"/>' +
        '<path d="M' + (deckEnd - 15).toFixed(1) + ' ' + (deckY - 2) + 'v4m9-4v4"/>' +
        '</g>';
    }

    // the far shore, reached
    if (built >= C.works.length) {
      s += '<circle cx="' + right + '" cy="' + deckY + '" r="14" fill="none" stroke="rgba(127,230,255,.8)" stroke-width="1.4"/>' +
        '<circle cx="' + right + '" cy="' + deckY + '" r="24" fill="none" stroke="rgba(127,230,255,.35)" stroke-width="1.2"/>' +
        '<text x="' + right + '" y="' + (deckY - 40) + '" text-anchor="middle" fill="#7fe6ff" font-size="10" letter-spacing="3" font-family="monospace">THE FAR SHORE</text>';
    } else if (built === 0) {
      s += '<text x="320" y="205" text-anchor="middle" fill="rgba(139,154,192,.6)" font-size="9.5" letter-spacing="3" font-family="monospace">' +
        'NOTHING HAS EVER CROSSED</text>';
    }
    s += '</svg>';
    return s;
  }

  /* ------------------------------------------------------------------ shop */

  function bulkMode() {
    return state.flags.bulk || '1';
  }

  function bulkCount() {
    var m = bulkMode();
    return m === 'max' ? 9999 : parseInt(m, 10);
  }

  function bulkBar() {
    var wrap = document.createElement('div');
    wrap.className = 'bulk';
    wrap.innerHTML = '<span>buy</span>' +
      ['1', '10', 'max'].map(function (m) {
        return '<button data-bulk="' + m + '" class="' + (bulkMode() === m ? 'on' : '') + '">\u00d7' + m + '</button>';
      }).join('');
    wrap.querySelectorAll('[data-bulk]').forEach(function (b) {
      b.onclick = function () {
        state.flags.bulk = b.dataset.bulk;
        buildShop(builtTab, true);
      };
    });
    return wrap;
  }

  function buildShop(name, force) {
    if (!force && builtTab === name) return;
    builtTab = name;
    rows = [];
    var host = q('shop');
    host.innerHTML = '';

    if (name === 'spans') {
      buildSpans(host);
      return;
    }
    if (name === 'codex') {
      buildCodex(host);
      return;
    }
    if (name === 'rites') {
      buildRites(host);
      return;
    }
    if (name === 'meta') {
      buildMeta(host);
      return;
    }

    host.appendChild(bulkBar());
    var list = C[name] || [];
    list.forEach(function (item) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'item';
      el.innerHTML =
        '<div class="name">' + item.name + '<span class="count"></span></div>' +
        '<div class="cost"></div>' +
        '<div class="blurb">' + item.blurb + '</div>' +
        '<div class="effect">' + effectText(item, name) + '</div>';
      el.onclick = function () {
        if (E.buyN(state, name, item.id, bulkCount()).ok) {
          if (name === 'apprentices' && !state.flags.firstApprentice) {
            state.flags.firstApprentice = true;
            E.pushLog(state, C.hints.firstApprentice, 'info');
          }
          renderAll(true);
        }
      };
      host.appendChild(el);
      rows.push({ el: el, kind: name, id: item.id, item: item, countEl: el.querySelector('.count'), costEl: el.querySelector('.cost') });
    });
  }

  function effectText(item, kind) {
    if (item.effect === 'rhythm') return 'rhythm holds longer';
    if (kind === 'runes' && item.mult) {
      var names0 = { click: 'per strike', stone: 'stone/sec', auto: 'idle strikes', all: 'everything' };
      var out0 = [];
      for (var k0 in item.mult) out0.push('+' + Math.round((item.mult[k0] - 1) * 100) + '% ' + names0[k0]);
      return out0.join('  \u00b7  ') + (item.max && item.max > 1 ? '  per level' : '');
    }
    if (kind === 'apprentices') return '+' + trim(String(item.rate)) + ' stone/sec each';
    if (!item.mult) return '';
    var names = { click: 'per strike', stone: 'stone/sec', all: 'everything' };
    var out = [];
    for (var k in item.mult) out.push('+' + Math.round((item.mult[k] - 1) * 100) + '% ' + names[k]);
    return out.join('  \u00b7  ') + (item.max && item.max > 1 ? '  per level' : '');
  }

  function renderShop() {
    rows.forEach(function (row) {
      if (!row.countEl || row.kind === 'meta') return; // the tree refreshes itself
      var chk = E.canBuy(state, row.kind, row.id);
      var lv = state[E.mapName(row.kind)][row.id] || 0;
      row.countEl.textContent = lv > 0 ? '\u00d7' + lv : '';
      row.costEl.innerHTML = chk.item.max && lv >= chk.item.max
        ? 'maxed<small>stone</small>'
        : fmt(chk.cost) + '<small>stone</small>';
      row.el.classList.toggle('afford', !!chk.ok);
      row.el.classList.toggle('maxed', !!(row.item.max && lv >= row.item.max));
      row.el.disabled = !chk.ok;
    });
    if (tab === 'spans') updateSpanCards();
    if (tab === 'meta') renderMetaRows();
    if (tab === 'rites') renderRiteRows();
  }

  /* ----------------------------------------------------------------- rites */

  function buildRites(host) {
    var list = C.achievements || [];
    if (!list.length) {
      host.innerHTML = '<div class="item"><div class="blurb">No rites recorded in this build.</div></div>';
      return;
    }
    list.forEach(function (a) {
      var done = !!(state.flags.achieved || {})[a.id];
      var el = document.createElement('div');
      el.className = 'rite ' + (done ? 'done' : 'locked');
      el.innerHTML =
        '<div class="name">' + (done ? '\u2713 ' : '') + a.name + '</div>' +
        '<div class="bonus">+' + (a.bonus * 100).toFixed(1) + '%</div>' +
        '<div class="text">' + a.text + (done ? '' : ' <span style="opacity:.7">\u2014 ' + checkText(a) + '</span>') + '</div>';
      host.appendChild(el);
    });
  }

  function checkText(a) {
    var v = a.at;
    var kind = a.kind;
    if (kind === 'works') return 'raise all ten spans in one age';
    var map = {
      strikes: 'strike ' + fmt(v) + ' times',
      stone: fmt(v) + ' stone in total',
      apprentices: 'hire ' + v + ' kinds of apprentice',
      tools: 'own ' + v + ' kinds of tool',
      spans: v + ' spans in one age',
      spansTotal: fmt(v) + ' spans ever',
      age: 'reach age ' + v,
      gradeA: fmt(v) + ' spans graded A or better',
      runes: fmt(v) + ' runestones',
      digs: 'dig ' + v + ' times',
    };
    return map[kind] || kind;
  }

  function renderRiteRows() {
    var done = Object.keys(state.flags.achieved || {}).length;
    var host = q('rites-count');
    if (host) host.textContent = done + ' / ' + (C.achievements || []).length;
  }

  /* ------------------------------------------------------------ runestones */

  function effectLine(node) {
    var e = node.effect || {};
    var v = e.value;
    if (e.kind === 'startStone') return '+' + fmt(v) + ' stone when an age begins';
    if (e.kind === 'startApprentice') return '+' + v + ' ' + e.target + ' when an age begins';
    if (e.kind === 'multAll') return '+' + Math.round(v * 100) + '% to everything';
    if (e.kind === 'discount') return Math.round(v * 100) + '% off every price';
    if (e.kind === 'autoBuy') return 'the quarry buys the cheapest thing by itself';
    if (e.kind === 'rhythmCap') return '+' + v + ' to the rhythm ceiling';
    if (e.kind === 'digSpeed') return 'Paddy digs ' + Math.round(v * 100) + '% faster';
    if (e.kind === 'spanBonus') return '+' + Math.round(v * 100) + '% quarry kickback per span';
    return e.kind;
  }

  var metaSig = '';

  function buildMeta(host) {
    var list = C.meta || [];
    if (!list.length) {
      host.innerHTML = '<div class="item"><div class="blurb">No runestone tree in this build.</div></div>';
      return;
    }
    var lead = document.createElement('div');
    lead.className = 'item';
    lead.innerHTML =
      '<div class="name">Runestones: ' + state.runes + '</div>' +
      '<div class="blurb">Runestones survive the crossing. Spend them here, and every age after this one starts further along than the last.</div>';
    host.appendChild(lead);
    list.forEach(function (node) {
      var lv = (state.meta || {})[node.id] || 0;
      var chk = E.canBuyMeta(state, node.id);
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'node ' + (chk.ok ? 'afford' : '') + (node.max && lv >= node.max ? ' maxed' : '');
      el.innerHTML =
        '<div class="name">' + node.name + '<span class="lv">' + (lv > 0 ? '\u00d7' + lv : '') + (node.max ? ' / ' + node.max : '') + '</span></div>' +
        '<div class="cost">' + (node.max && lv >= node.max ? 'kept' : chk.cost + '<small>runestones</small>') + '</div>' +
        '<div class="blurb">' + node.blurb + '</div>' +
        '<div class="effect">' + effectLine(node) + '</div>';
      el.onclick = function () {
        var res = E.buyMeta(state, node.id);
        if (res.ok) {
          toast(node.name + ' kept \u2014 ' + effectLine(node));
          renderAll(true);
        }
      };
      host.appendChild(el);
      rows.push({ el: el, kind: 'meta', id: node.id, node: node });
    });
    metaSig = metaSignature();
  }

  function metaSignature() {
    var sig = String(state.runes);
    for (var k in state.meta || {}) sig += k + state.meta[k];
    return sig;
  }

  function renderMetaRows() {
    if (metaSig !== metaSignature()) buildShop('meta', true);
  }

  /* ----------------------------------------------------------------- spans */

  function buildSpans(host) {
    C.works.forEach(function (w) {
      var built = state.works[w.id];
      var el = document.createElement('div');
      el.className = 'span-card' + (built ? ' done' : '');
      el.innerHTML =
        '<div class="title"><div><div class="name">' + w.name + '</div>' +
        '<div class="span">' + w.span + ' \u00b7 surcharge +' + Math.round((w.surcharge - 1) * 100) + '%</div></div>' +
        (built ? '<div class="grade ' + built.grade + '">' + built.grade + '</div>' : '<div class="cost" data-cost>' + fmt(E.workBudget(w, w.surcharge)) + '</div>') +
        '</div>' +
        '<div class="survey">' + w.survey + '</div>' +
        '<div class="foot"><div class="span">' +
        (built ? 'raised \u00b7 capacity ' + pct(built.eff) : 'wants: ' + wants(w)) +
        '</div>' +
        (built ? '' : '<button data-raise>Raise the span</button>') +
        '</div>';
      if (!built) {
        el.querySelector('[data-raise]').onclick = function () {
          openSpanSheet(w);
        };
      } else {
        el.querySelector('.survey').textContent = (state.codex[w.id] || {}).text || w.survey;
      }
      host.appendChild(el);
    });
  }

  function wants(w) {
    var m = w.materials;
    return 'granite ' + Math.round(m.granite * 100) + ' \u00b7 heartwood ' + Math.round(m.heartwood * 100) + ' \u00b7 moonsteel ' + Math.round(m.moonsteel * 100);
  }

  function updateSpanCards() {
    var host = q('shop');
    if (host.childElementCount !== C.works.length) return;
    C.works.forEach(function (w, i) {
      var el = host.children[i];
      var built = state.works[w.id];
      if (built && !el.classList.contains('done')) {
        buildShop('spans', true);
        return;
      }
      var costEl = el.querySelector('[data-cost]');
      if (costEl) {
        var cost = E.workBudget(w, w.surcharge);
        costEl.textContent = fmt(cost);
        el.classList.toggle('afford', state.stone >= cost);
        var btn = el.querySelector('[data-raise]');
        if (btn) btn.disabled = state.stone < E.workBudget(w, 0.6);
      }
    });
  }

  function openSpanSheet(w) {
    allocState = {
      work: w,
      granite: 33,
      heartwood: 34,
      moonsteel: 33,
      budget: Math.min(2.5, w.surcharge + 0.1),
    };
    openSheet(
      '<header><h3>' + w.name + '</h3></header>' +
        '<div class="body">' +
        '<p class="kicker">' + w.span + ' \u00b7 surcharge +' + Math.round((w.surcharge - 1) * 100) + '%</p>' +
        '<p>' + w.survey + '</p>' +
        '<p class="kicker">What the span is made of</p>' +
        '<div class="alloc">' +
        matRow('granite', 'Granite') +
        matRow('heartwood', 'Heartwood') +
        matRow('moonsteel', 'Moonsteel') +
        '</div>' +
        '<button id="sheet-survey" style="margin-top:8px;font-size:10.5px;padding:5px 8px">Match the survey exactly</button>' +
        '<p class="kicker">Budget: <b id="budget-val"></b> of the drawing</p>' +
        '<input type="range" id="budget" min="60" max="250" step="5" aria-label="Budget, per cent of the drawing" style="width:100%;accent-color:#7fe6ff" />' +
        '<div class="readout">' +
        '<div>capacity <b id="eff"></b></div>' +
        '<div>grade <b id="grade"></b></div>' +
        '<div>cost <b id="spend"></b></div>' +
        '<div>everything +<b id="bonus"></b></div>' +
        '</div>' +
        '<div class="meter" style="margin-top:8px"><i id="meter"></i><span class="mark" style="left:' + 100 / 2.5 + '%"></span></div>' +
        '<p style="color:var(--muted);font-size:10.5px;margin-top:6px">Left: nothing holding it up. The line: it just passes. Right: showing off. Stone in the quarry: <b>' + fmt(state.stone) + '</b>.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-cancel">Not yet</button><button id="sheet-raise">Raise the span</button></div>'
    );

    ['granite', 'heartwood', 'moonsteel'].forEach(function (k) {
      q('alloc-' + k).addEventListener('input', function (ev) {
        setAlloc(k, parseInt(ev.target.value, 10));
      });
    });
    q('sheet-survey').onclick = function () {
      var m = w.materials;
      var sum = m.granite + m.heartwood + m.moonsteel;
      allocState.granite = (m.granite / sum) * 100;
      allocState.heartwood = (m.heartwood / sum) * 100;
      allocState.moonsteel = 100 - allocState.granite - allocState.heartwood;
      syncMats();
      updateTest();
    };
    q('budget').value = Math.round(allocState.budget * 100);
    q('budget').addEventListener('input', function (ev) {
      allocState.budget = parseInt(ev.target.value, 10) / 100;
      updateTest();
    });
    q('sheet-cancel').onclick = closeSheet;
    q('sheet-raise').onclick = function () {
      var res = E.build(state, w.id, allocState, allocState.budget);
      if (!res.ok) {
        E.pushLog(state, 'The span was refused: ' + (res.why === 'stone' ? 'not enough stone in the quarry' : res.why) + '.', 'info');
        return;
      }
      closeSheet();
      sceneBuilt = -1;
      renderAll(true);
      showCodexSheet(res);
    };
    syncMats();
    updateTest();
  }

  function matRow(key, label) {
    return (
      '<div class="mat"><span>' + label + '</span>' +
      '<input id="alloc-' + key + '" type="range" min="0" max="100" step="1" aria-label="' + label + ' share of the span, per cent" />' +
      '<span class="val" id="val-' + key + '"></span></div>'
    );
  }

  function syncMats() {
    ['granite', 'heartwood', 'moonsteel'].forEach(function (k) {
      q('alloc-' + k).value = Math.round(allocState[k]);
      q('val-' + k).textContent = Math.round(allocState[k]) + '%';
    });
  }

  function setAlloc(changed, value) {
    var keys = ['granite', 'heartwood', 'moonsteel'];
    value = Math.max(0, Math.min(100, value));
    var others = keys.filter(function (k) {
      return k !== changed;
    });
    var rest = 100 - value;
    var sum = allocState[others[0]] + allocState[others[1]];
    allocState[changed] = value;
    if (sum <= 0.0001) {
      allocState[others[0]] = rest / 2;
      allocState[others[1]] = rest / 2;
    } else {
      allocState[others[0]] = (allocState[others[0]] / sum) * rest;
      allocState[others[1]] = (allocState[others[1]] / sum) * rest;
    }
    syncMats();
    updateTest();
  }

  function updateTest() {
    var w = allocState.work;
    var eff = E.capacityOf(w, allocState, allocState.budget);
    var grade = E.gradeFor(eff);
    var spend = E.workBudget(w, allocState.budget);
    q('budget-val').textContent = Math.round(allocState.budget * 100) + '%';
    q('eff').textContent = pct(eff);
    q('grade').textContent = grade.id;
    q('grade').style.color = grade.id === 'F' ? '#ff7a7a' : grade.id === 'D' ? '#ffb066' : '#8ceaa8';
    q('spend').textContent = fmt(spend);
    q('bonus').textContent = Math.round(grade.bonus * 100) + '%';
    var meter = q('meter');
    meter.style.width = Math.min(100, (eff / 2.5) * 100) + '%';
    meter.className = grade.id === 'F' ? 'bad' : grade.id === 'D' ? 'warn' : '';
    var btn = q('sheet-raise');
    var afford = state.stone >= spend;
    btn.disabled = !afford;
    btn.textContent = afford ? 'Raise the span' : 'Not enough stone (' + fmt(spend - state.stone) + ' short)';
  }

  function showCodexSheet(res) {
    var g = res.grade;
    openSheet(
      '<header><h3>' + res.work.name + '</h3></header>' +
        '<div class="body">' +
        '<div style="display:flex;gap:18px;align-items:center;margin-bottom:10px">' +
        '<div class="stamp ' + g.id + '">' + g.id + '</div>' +
        '<div><div class="kicker" style="margin:0">' + res.work.span + '</div><div style="color:#dbe4f7">' + g.note + '</div></div>' +
        '</div>' +
        '<div class="grid2">' +
        '<div>capacity<b>' + pct(res.eff) + '</b></div>' +
        '<div>stone spent<b>' + fmt(res.spend) + '</b></div>' +
        '<div>everything, from now on<b>+' + Math.round(g.bonus * 100) + '%</b></div>' +
        '<div>split<b>' + splitText(res.work.id) + '</b></div>' +
        '</div>' +
        '<p class="kicker">From the ledger</p>' +
        '<p class="codex-quote">' + res.codex + '</p>' +
        (res.collapse ? '<p style="color:#ffb066">The span is a ruin and the camp has opinions. It still counts as a span, and the next one is built with what you learned.</p>' : '') +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Seal the ledger</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  function splitText(id) {
    var b = state.works[id];
    if (!b || !b.split) return '-';
    return Math.round(b.split.granite) + ' / ' + Math.round(b.split.heartwood) + ' / ' + Math.round(b.split.moonsteel);
  }

  /* ----------------------------------------------------------------- codex */

  function buildCodex(host) {
    C.works.forEach(function (w) {
      var entry = state.codex[w.id];
      var el = document.createElement('div');
      el.className = 'codex-entry' + (entry ? '' : ' locked');
      el.innerHTML =
        '<div class="g">' + (entry ? entry.grade + ' \u00b7 age ' + entry.age : 'not yet raised') + '</div>' +
        '<div style="font-family:var(--serif);font-size:13px;margin:2px 0 4px">' + w.name + '</div>' +
        '<div class="t">' + (entry ? entry.text : w.survey) + '</div>';
      host.appendChild(el);
    });
  }

  /* ------------------------------------------------------------------ sheets */

  function showHelp() {
    openSheet(
      '<header><h3>How the crossing works</h3></header>' +
        '<div class="body">' +
        '<p><b>Strike the stone.</b> Every blow is a block. Keep striking and the work finds a rhythm: up to <b>x2.5</b> a blow, and it fades when you stop.</p>' +
        '<p><b>Apprentices</b> carry stone while you are not looking. <b>Tools</b> make every blow and every apprentice worth more; bonuses of the same kind add, so a +40% is a +40%.</p>' +
        '<p><b>Ten spans</b> cross the Rift. Each one spends stone, and each one is a load test: split the budget between granite, heartwood and moonsteel. They multiply, so a span of one material has no capacity at all. Match the survey and the span passes. The surcharge is what the world actually puts on it \u2014 always above the drawing \u2014 so passing comfortably means spending over it.</p>' +
        '<p><b>Every grade is permanent</b> for the age: +15% to everything at A+, +10% at A, and nothing at all for a ruin. Grading well is what the next crossing is built on.</p>' +
        '<p><b>Paddy</b> digs every thirty seconds for a cache, and sometimes for a rune that doubles your strikes for twenty seconds.</p>' +
        '<div class="grid2">' +
        '<div><b>Click</b>strike the stone</div>' +
        '<div><b>P</b>send Paddy digging</div>' +
        '<div><b>H</b>this page</div>' +
        '<div><b>Esc</b>close a page</div>' +
        '</div>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Back to work</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  function showStats() {
    var d = E.derive(state);
    var mins = Math.floor(state.t / 60);
    openSheet(
      '<header><h3>The ledger</h3></header>' +
        '<div class="body">' +
        '<div class="grid2">' +
        '<div>stone, all time<b>' + fmt(state.lifetime.stone) + '</b></div>' +
        '<div>strikes<b>' + state.lifetime.strikes + '</b></div>' +
        '<div>spans raised<b>' + state.lifetime.works + '</b></div>' +
        '<div>digs<b>' + state.lifetime.digs + '</b></div>' +
        '<div>ages crossed<b>' + (state.age - 1) + '</b></div>' +
        '<div>runestones<b>' + state.runes + '</b></div>' +
        '<div>time on the crossing<b>' + (mins >= 60 ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm' : mins + 'm') + '</b></div>' +
        '<div>now<b>' + fmt(d.stonePerSec) + ' stone/s</b></div>' +
        '</div>' +
        '<p class="kicker">Save</p>' +
        '<p style="color:var(--muted);font-size:10.5px">This saves itself every ten seconds. Copy it to carry the crossing somewhere else, or paste one in.</p>' +
        '<textarea id="save-box" spellcheck="false" style="width:100%;height:86px;background:#07080f;color:#dbe4f7;border:1px solid rgba(127,230,255,.25);font:inherit;font-size:10px;padding:8px"></textarea>' +
        '</div>' +
        '<div class="footer"><button id="sheet-wipe" style="border-color:rgba(255,122,122,.5);color:#ff7a7a">Abandon the crossing</button>' +
        '<button id="sheet-import">Import a save</button><button id="sheet-ok">Close</button></div>'
    );
    var box = q('save-box');
    box.value = E.save(state);
    q('sheet-ok').onclick = closeSheet;
    q('sheet-import').onclick = function () {
      var loaded = E.load(box.value);
      if (!loaded) {
        box.value = 'That is not a save. Nothing was imported.';
        return;
      }
      state = loaded;
      sceneBuilt = -1;
      builtTab = null;
      persist();
      closeSheet();
      renderAll(true);
      toast('Save imported.');
    };
    q('sheet-wipe').onclick = function () {
      if (!window.confirm('Abandon this crossing and start from bare rock?')) return;
      try {
        localStorage.removeItem(KEY);
      } catch (e) {
        /* nothing to remove */
      }
      state = E.createState(Math.floor(Math.random() * 1e9));
      sceneBuilt = -1;
      builtTab = null;
      closeSheet();
      renderAll(true);
      persist();
    };
  }

  function showCrossSheet() {
    var gain = E.runesFrom(state);
    openSheet(
      '<header><h3>Cross to the Far Shore</h3></header>' +
        '<div class="body">' +
        '<p>' + C.prestige.blurb + '</p>' +
        '<div class="grid2">' +
        '<div>runestones now<b>' + state.runes + '</b></div>' +
        '<div>runestones gained<b>+' + gain + '</b></div>' +
        '<div>each worth<b>+' + Math.round(C.prestige.bonusPerRunestone * 100) + '%</b></div>' +
        '<div>age<b>' + (state.age + 1) + '</b></div>' +
        '</div>' +
        '<p style="color:var(--muted)">Stone, apprentices, tools and spans are lost. The codex, the grades and the runestones stay. Grading spans at A or better is what pays: each of those is another runestone.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-cancel">Not yet</button><button id="sheet-cross">Sign the keystone</button></div>'
    );
    q('sheet-cancel').onclick = closeSheet;
    q('sheet-cross').onclick = function () {
      var report = {
        age: state.age,
        grades: C.works
          .filter(function (w) {
            return state.works[w.id];
          })
          .map(function (w) {
            return { name: w.name, grade: state.works[w.id].grade };
          }),
        stone: state.totals.stone,
        strikes: state.lifetime.strikes,
      };
      var res = E.crossBridge(state);
      sceneBuilt = -1;
      persist();
      renderAll(true);
      showAgeReport(report, res.gain);
    };
  }

  function showAgeReport(report, gain) {
    var tally = {};
    report.grades.forEach(function (g) {
      tally[g.grade] = (tally[g.grade] || 0) + 1;
    });
    var counts = Object.keys(tally)
      .sort()
      .map(function (g) {
        return g + ' \u00d7' + tally[g];
      })
      .join(' \u00b7 ');
    openSheet(
      '<header><h3>The keystone is signed</h3></header>' +
        '<div class="body">' +
        '<p style="font-family:var(--serif);font-size:15px">' + pick(C.prestige.lines) + '</p>' +
        '<div class="grid2">' +
        '<div>age finished<b>' + report.age + '</b></div>' +
        '<div>spans<b>' + report.grades.length + ' / ' + C.works.length + '</b></div>' +
        '<div>grades<b>' + (counts || 'none') + '</b></div>' +
        '<div>stone moved<b>' + fmt(report.stone) + '</b></div>' +
        '<div>strikes<b>' + report.strikes + '</b></div>' +
        '<div>runestones gained<b>+' + gain + '</b></div>' +
        '</div>' +
        '<p class="kicker">What stands on the far shore now</p>' +
        (report.grades.length
          ? report.grades
              .map(function (g) {
                return '<div style="border-bottom:1px dotted rgba(127,230,255,.12);padding:4px 0;font-size:11px"><b>' + g.grade + '</b> \u00b7 ' + g.name + '</div>';
              })
              .join('')
          : '<p style="color:var(--muted)">Nothing. An age of quarrying.</p>') +
        '<p style="color:var(--muted);margin-top:12px">Age ' + (report.age + 1) + ' begins with +' + gain + ' runestones, which is +' +
        Math.round(gain * C.prestige.bonusPerRunestone * 100) + '% on everything, and a mallet that is getting warm.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Begin again</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  /* ----------------------------------------------------------------- floats */

  function floatAt(text, colour) {
    var el = document.createElement('div');
    el.className = 'float';
    el.textContent = text;
    if (colour) el.style.color = colour;
    var r = q('strike').getBoundingClientRect();
    el.style.left = (r.left + r.width / 2 + (Math.random() * 50 - 25)) + 'px';
    el.style.top = (r.top + r.height * 0.45 + (Math.random() * 20 - 10)) + 'px';
    q('floats').appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 900);
  }

  function toast(text) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    q('toasts').appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 6000);
  }

  function drainPending() {
    if (!state.pending || !state.pending.length) return;
    state.pending.splice(0, state.pending.length).forEach(function (p) {
      toast(p.name || p.text);
    });
  }

  /* ------------------------------------------------------------------- wire */

  function wire() {
    var strikeBtn = q('strike');
    strikeBtn.onclick = function () {
      var res = E.strike(state);
      strikeBtn.classList.add('hit');
      setTimeout(function () {
        strikeBtn.classList.remove('hit');
      }, 110);
      floatAt('+' + fmt(res.stone));
    };

    q('dig').onclick = function () {
      var res = E.dig(state);
      if (res.ok) {
        paddyLine = res.line;
        renderFeed();
        toast('Paddy: +' + fmt(res.stone) + ' stone');
      }
    };

    q('cross').onclick = function () {
      if (!E.canCross(state)) return;
      showCrossSheet();
    };
    q('help').onclick = showHelp;
    q('stats').onclick = showStats;

    q('tabs').querySelectorAll('button').forEach(function (btn) {
      btn.onclick = function () {
        tab = btn.dataset.tab;
        q('tabs')
          .querySelectorAll('button')
          .forEach(function (b) {
            b.classList.toggle('on', b === btn);
          });
        buildShop(tab, true);
      };
    });

    q('modal').addEventListener('click', function (ev) {
      if (ev.target === q('modal')) closeSheet();
    });

    document.addEventListener('keydown', function (ev) {
      var sheetOpen = q('modal').classList.contains('on');
      var onButton = ev.target && ev.target.tagName === 'BUTTON';
      if (ev.code === 'Space' && !onButton) {
        ev.preventDefault();
        if (sheetOpen) return;
        if (!wire._space || Date.now() - wire._space > 90) {
          wire._space = Date.now();
          strikeBtn.click();
        }
      }
      if (ev.key === 'p' || ev.key === 'P') q('dig').click();
      if (ev.key === 'h' || ev.key === 'H') {
        if (sheetOpen) closeSheet();
        else showHelp();
      }
      if (ev.key === 'Escape') closeSheet();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        persist();
      } else {
        var away = Math.max(0, (Date.now() - (state.lastSave || Date.now())) / 1000);
        lastTs = 0;
        if (away > 120) {
          var gains = E.offline(state, away);
          if (gains.stone > 0) showAway(away, gains);
          renderAll(true);
        }
      }
    });

    window.addEventListener('beforeunload', persist);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
