#!/usr/bin/env node
/* Design invariants for The Bridgewright.
 *
 * The engine is a pure state machine, so the whole game can be checked without
 * a browser. These are the promises the panel makes to the player: costs only go
 * up, bonuses add the way the card says, a span is a product and not a sum, and
 * nothing can go negative.
 *
 *   node tests/run_tests.js
 */
'use strict';

require('../src/content.js');
var E = require('../src/engine.js');
var C = global.RCE_CONTENT;

var pass = 0;
var failures = [];
var group = '';

function describe(name) {
  group = name;
  console.log('\n' + name);
}

function ok(cond, name, detail) {
  if (cond) {
    pass++;
    console.log('  \u2713 ' + name);
  } else {
    failures.push(group + ' \u2014 ' + name + (detail ? ' (' + detail + ')' : ''));
    console.log('  \u2717 ' + name + (detail ? '  \u2014 ' + detail : ''));
  }
}

function near(a, b, eps) {
  return Math.abs(a - b) <= (eps || 1e-9);
}

function fresh(seed) {
  return E.createState(seed || 7);
}

function survey(w) {
  var m = w.materials;
  var sum = m.granite + m.heartwood + m.moonsteel;
  return {
    granite: (m.granite / sum) * 100,
    heartwood: (m.heartwood / sum) * 100,
    moonsteel: (m.moonsteel / sum) * 100,
  };
}

/* ------------------------------------------------------------------ */

describe('The content is well formed');

var ids = {};
[
  ['apprentices', C.apprentices],
  ['tools', C.tools],
  ['works', C.works],
].forEach(function (pair) {
  var kind = pair[0];
  var list = pair[1];
  ok(list.length >= 4, kind + ' has enough entries');
  list.forEach(function (item) {
    var key = kind + ':' + item.id;
    ok(!ids[key], kind + ' ids are unique: ' + item.id);
    ids[key] = true;
    ok((item.blurb || item.survey || '').length > 20, kind + '/' + item.id + ' says something on the card');
    ok(isFinite(item.cost) && item.cost > 0, kind + '/' + item.id + ' has a real cost');
  });
});

ok(C.works.length === 10, 'there are ten spans in the crossing');
C.works.forEach(function (w) {
  var m = w.materials;
  ok(near(m.granite + m.heartwood + m.moonsteel, 1, 1e-6), w.id + ': the survey adds up to 100%');
  ok(w.surcharge >= 1, w.id + ': the surcharge is at least the drawing');
  ['A', 'B', 'C', 'F'].forEach(function (g) {
    ok(!!(w.codex && w.codex[g]), w.id + ': has a ' + g + ' entry in the ledger');
    ok(w.codex[g].length > 60, w.id + ': the ' + g + ' entry is writing, not a placeholder');
  });
});
ok(C.grades[0].min > C.grades[1].min, 'the grades run from hardest to easiest');
ok(C.grades[C.grades.length - 1].min === 0, 'and F catches everything else');

/* ------------------------------------------------------------------ */

describe('Striking stone');

var s = fresh();
ok(s.stone === 0 && s.strikes === 0, 'a new age starts with nothing');
var hit = E.strike(s);
ok(s.stone === hit.stone && hit.stone > 0, 'a strike puts stone in the bank');
ok(near(hit.stone, 1 + hit.rhythm, 1e-9), 'the first blow is worth one block plus its rhythm');
E.strike(s);
E.strike(s);
var d = E.derive(s);
ok(d.rhythm > 0, 'striking builds rhythm');
ok(d.strikePower > 1, 'and rhythm makes each blow worth more');
for (var i = 0; i < 60; i++) E.strike(s);
var capped = E.derive(s);
ok(near(capped.rhythm, capped.rhythmCap, 1e-9), 'rhythm tops out at the cap (' + capped.rhythmCap.toFixed(2) + ')');
ok(capped.strikePower <= 1 + E.CHECK.rhythmCap + 1e-9, 'so a blow never exceeds the advertised x2.5');

var before = E.derive(s).strikePower;
E.tick(s, 1);
var after = E.derive(s);
ok(after.rhythm < capped.rhythm, 'rhythm bleeds away when you stop');

s = fresh();
s.stone = 1e9;
E.buy(s, 'tools', 'rhythm');
E.strike(s);
ok(E.derive(s).rhythmCap > E.CHECK.rhythmCap, 'the Rhythm of the Hammer raises the cap');

/* ------------------------------------------------------------------ */

describe('Apprentices and tools');

s = fresh();
s.stone = 20;
ok(E.buy(s, 'apprentices', 'goblin').ok, 'twenty stone hires a moss goblin');
ok(E.derive(s).stonePerSec > 0, 'and the quarry starts producing');
var oneGoblin = E.derive(s).stonePerSec;
s.stone = 100;
ok(E.buy(s, 'apprentices', 'goblin').ok, 'a second goblin costs more, and can be hired');
ok(near(E.derive(s).stonePerSec, oneGoblin * 2, 1e-9), 'two goblins carry twice as much');

s = fresh();
var last = 0;
for (var n = 0; n < 10; n++) {
  var chk = E.canBuy(s, 'apprentices', 'goblin');
  ok(n === 0 || chk.cost > last, 'goblin #' + (n + 1) + ' costs more than the last');
  last = chk.cost;
  s.stone += chk.cost;
  E.buy(s, 'apprentices', 'goblin');
}

s = fresh();
var snapshot = JSON.stringify(s);
ok(!E.buy(s, 'apprentices', 'dwarf').ok, 'you cannot hire what you cannot pay for');
ok(JSON.stringify(s) === snapshot, 'a refused hire changes nothing at all');

s = fresh();
s.stone = 1e12;
var bought = 0;
for (var k = 0; k < 20; k++) if (E.buy(s, 'tools', 'mallet').ok) bought++;
ok(bought === C.tools[0].max, 'a capped tool stops at its maximum level');

/* ------------------------------------------------------------------ */

describe('Bonuses add up the way the cards say');

s = fresh();
s.stone = 1e9;
E.buy(s, 'apprentices', 'dwarf');
var base = E.derive(s).stonePerSec;
E.buy(s, 'tools', 'chisel'); // +40% stone
var one = E.derive(s).stonePerSec;
E.buy(s, 'tools', 'chisel'); // +40% more
var two = E.derive(s).stonePerSec;
ok(near(one / base, 1.4, 1e-9), 'one chisel multiplies the quarry by 1.4');
ok(near(two / base, 1.8, 1e-9), 'two chisels multiply it by 1.8, not 1.96');

s = fresh();
s.stone = 1e12;
E.buy(s, 'tools', 'booshrune'); // +15% everything
E.buy(s, 'tools', 'truss'); // +20% everything
ok(near(E.derive(s).mult.all, 1.35, 1e-9), 'bonuses from different lines add into one pot');

/* ------------------------------------------------------------------ */

describe('A span is a product, not a sum');

C.works.forEach(function (w) {
  ok(near(E.capacityOf(w, survey(w), w.surcharge), 1, 1e-9), w.id + ': the survey at the surcharge is exactly 1.0');
  ok(E.gradeFor(E.capacityOf(w, survey(w), w.surcharge)).id === 'A', w.id + ': and grades an A');

  var brief = E.capacityOf(w, survey(w), 1);
  ok(brief < 1, w.id + ': the drawing alone does not carry the surcharge');
  ok(E.gradeFor(brief).id !== 'A', w.id + ': so matching the survey at 100% of the drawing is not an A');

  ok(E.capacityOf(w, { granite: 100, heartwood: 0, moonsteel: 0 }, w.surcharge) === 0,
    w.id + ': a span of one material has no capacity at all');

  ok(E.gradeFor(E.capacityOf(w, survey(w), 2.5)).min > 1, w.id + ': throwing stone at the survey earns an A+');
});

s = fresh();
s.stone = 1e6;
var w0 = C.works[0];
var res = E.build(s, w0.id, survey(w0), w0.surcharge);
ok(res.ok && res.grade.id === 'A', 'a funded span, split by the survey, passes with an A');
ok(near(s.stone, 1e6 - res.spend, 1e-6), 'and takes exactly its budget out of the quarry');
ok(!!s.works[w0.id], 'and the span exists');
ok(!!s.codex[w0.id] && s.codex[w0.id].text.length > 60, 'and it writes itself into the codex');
ok(!E.build(s, w0.id, survey(w0), w0.surcharge).ok, 'the same span cannot be raised twice in one age');

s = fresh();
s.stone = 10;
var poor = E.build(s, w0.id, survey(w0), 1);
ok(!poor.ok && poor.why === 'stone', 'an unaffordable span is refused with a reason');
ok(s.stone === 10, 'and does not quietly take the stone');

s = fresh();
s.stone = 1e6;
var ruin = E.build(s, w0.id, { granite: 5, heartwood: 5, moonsteel: 90 }, 0.6);
ok(ruin.ok && (ruin.grade.id === 'F' || ruin.grade.id === 'D'), 'a bad span still gets built, badly');
ok(Object.keys(s.works).length === 1, 'and it still counts as a span, because the stone is gone');
ok(ruin.grade.bonus < 0.05, 'but it is worth almost nothing to the age');

/* ------------------------------------------------------------------ */

describe('Every span gives something back');

s = fresh();
s.stone = 1e6;
var m0 = E.derive(s).mult.all;
var built = E.build(s, C.works[0].id, survey(C.works[0]), C.works[0].surcharge);
var m1 = E.derive(s).mult.all;
ok(m1 > m0, 'finishing a span makes everything faster');
ok(near(m1, (1 + built.grade.bonus) * (1 + E.CHECK.spanStoneBonus), 1e-9),
  'by the grade bonus and the quarry kickback, multiplied together');

/* ------------------------------------------------------------------ */

describe('Paddy');

s = fresh();
var digBudget = E.derive(s).stonePerSec;
var dig1 = E.dig(s);
ok(dig1.ok, 'Paddy will dig');
ok(s.stone >= 5, 'and always brings back at least something');
ok(s.cooldown > 0, 'then he is busy');
ok(!E.dig(s).ok, 'and cannot be sent again straight away');
E.tick(s, E.DIG_COOLDOWN + 0.1);
ok(E.dig(s).ok, 'but he is ready again after the cooldown');

var a = fresh(99);
var b = fresh(99);
E.dig(a);
E.dig(b);
ok(a.log[a.log.length - 1].text === b.log[b.log.length - 1].text, 'the same seed digs up the same thing');

s = fresh(5);
var booshes = 0;
for (var t = 0; t < 40; t++) {
  if (s.cooldown > 0) E.tick(s, E.DIG_COOLDOWN + 1);
  var r = E.dig(s);
  if (r.ok && s.boosh.time > 0) {
    booshes++;
    s.boosh.time = 0;
    s.boosh.mult = 1;
  }
}
ok(booshes > 0 && booshes < 40, 'sometimes a dig finds the BOOSH rune (' + booshes + ' of 40)');

s = fresh();
s.boosh = { mult: 2, time: 20 };
var boosted = E.derive(s).strikePower;
ok(near(boosted, 2, 1e-9), 'the BOOSH rune doubles what a strike is worth');
E.tick(s, 21);
ok(near(E.derive(s).strikePower, 1, 1e-9), 'until it burns out');

/* ------------------------------------------------------------------ */

describe('Crossing the Rift');

s = fresh();
ok(!E.canCross(s), 'you cannot cross before the bridge is across');
ok(E.runesFrom(s) === 0, 'and there is nothing to be paid');
ok(!E.crossBridge(s).ok, 'the attempt is refused');

C.works.forEach(function (w) {
  s.stone = 1e12;
  E.build(s, w.id, survey(w), w.surcharge);
});
ok(E.canCross(s), 'ten spans means the far shore is reachable');
ok(E.runesFrom(s) === 12, 'two runestones for crossing plus one per A-graded span');

s.subs = 0;
s.apprentices = { goblin: 5 };
s.tools = { mallet: 2 };
var oldRunes = s.runes;
var crossed = E.crossBridge(s);
ok(crossed.ok && crossed.gain === 12, 'the keystone is signed for twelve runestones');
ok(s.stone === 0, 'the quarry is bare again');
ok(Object.keys(s.works).length === 0, 'the spans have to be raised again');
ok(Object.keys(s.apprentices).length === 0 && Object.keys(s.tools).length === 0, 'and the apprentices and tools are gone');
ok(Object.keys(s.codex).length === 10, 'the codex is not');
ok(s.runes === oldRunes + 12, 'the runestones are not');
ok(s.age === 2, 'and the age has moved on');
ok(near(E.derive(s).mult.all, 1 + 12 * C.prestige.bonusPerRunestone, 1e-9), 'runestones pay out immediately and forever');
ok(s.totals.stone === 0, 'the age totals reset');

/* ------------------------------------------------------------------ */

describe('Offline time');

s = fresh();
s.stone = 1e4;
E.buy(s, 'apprentices', 'goblin');
var rate = E.derive(s).stonePerSec;
var gains = E.offline(s, 3600);
ok(gains.seconds === 3600, 'an hour away is an hour');
ok(near(gains.stone, rate * 3600 * E.CHECK.offlineRate, 1e-6), 'paid at half rate');
var longAway = E.offline(s, 60 * 60 * 48);
ok(longAway.seconds === E.CHECK.offlineCap, 'two days away still pays for eight hours');

/* ------------------------------------------------------------------ */

describe('Saving');

s = fresh();
s.stone = 1234.5;
E.buy(s, 'apprentices', 'goblin');
s.works = {};
var raw = E.save(s, 1700000000000);
var loaded = E.load(raw);
ok(loaded !== null, 'a save loads');
ok(loaded.stone === s.stone && loaded.apprentices.goblin === 1, 'with the same quarry and the same goblin');
ok(loaded.lastSave === 1700000000000, 'and knows when it was written');
ok(E.load('nonsense') === null, 'rubbish in the slot is refused');
ok(E.load('{"v":1}') !== null, 'an older save is filled in with defaults');

/* ------------------------------------------------------------------ */

describe('The numbers stay numbers');

s = fresh();
s.stone = 1e9;
E.buy(s, 'apprentices', 'golem');
E.buy(s, 'tools', 'booshrune');
s.runes = 5;
E.tick(s, 3);
var dd = E.derive(s);
['stonePerSec', 'strikePower', 'rhythm', 'rhythmCap'].forEach(function (k) {
  ok(isFinite(dd[k]) && dd[k] >= 0, 'derived ' + k + ' is finite and never negative');
});
['click', 'stone', 'auto', 'all'].forEach(function (k) {
  ok(isFinite(dd.mult[k]) && dd.mult[k] >= 1, 'multiplier ' + k + ' is at least 1');
});
ok(dd.stonePerSec > 0, 'and an idle quarry produces');

s = fresh();
var zero = E.derive(s);
ok(zero.stonePerSec === 0, 'a new age produces nothing until you strike');
ok(zero.strikePower > 0, 'but a strike is still worth a block');
ok(E.workBudget(C.works[0], 0.1) === Math.round(C.works[0].cost * 0.6), 'budgets clamp at the bottom');
ok(E.workBudget(C.works[0], 99) === Math.round(C.works[0].cost * 2.5), 'and at the top');

/* ------------------------------------------------------------------ */

console.log('\n' + (failures.length ? '\u2717 ' + failures.length + ' failed, ' : '\u2713 all ') + pass + ' checks held');
if (failures.length) {
  failures.forEach(function (f) {
    console.log('  FAIL: ' + f);
  });
  process.exit(1);
}
