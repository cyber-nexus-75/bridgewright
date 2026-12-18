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
require('../src/content-more-items.js');
require('../src/content-more-meta.js');
require('../src/merge-content.js');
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

/* ------------------------------------------------------- the firehose */

describe('Bulk buying');

var bulk = fresh(3040);
var appId = C.apprentices[0].id; // apprentices are uncapped, so ten is always legal
bulk.stone = 1e12;
var a0 = bulk.apprentices[appId] || 0;
var one = E.canBuy(bulk, 'apprentices', appId);
var ten = E.buyN(bulk, 'apprentices', appId, 10);
ok(ten.ok && ten.bought === 10, 'bulk ten buys exactly ten levels when the yard can pay', ten.bought + ' bought');
ok((bulk.apprentices[appId] || 0) === a0 + 10, 'and lands ten levels higher');

var walk = 0;
var probe = fresh(3041);
probe.stone = 1e12;
for (var bi = 0; bi < 10; bi++) {
  var step = E.canBuy(probe, 'apprentices', appId);
  walk += step.cost;
  probe.stone -= step.cost;
  probe.apprentices[appId] = (probe.apprentices[appId] || 0) + 1;
}
ok(ten.cost === walk, 'and charges exactly the sum of the ten prices it stepped through', ten.cost + ' vs ' + walk);
ok(ten.cost > one.cost * 10, 'which is more than ten times the first price, because growth compounds');

var poor = fresh(3042);
poor.stone = E.canBuy(poor, 'apprentices', appId).cost + 1;
var partial = E.buyN(poor, 'apprentices', appId, 10);
ok(partial.bought === 1, 'a thin yard buys what it can afford and stops', partial.bought + ' bought');
ok(poor.stone >= 0, 'without ever going negative');

var cappedRune = C.runes[0];
var cappedState = fresh(3047);
cappedState.stone = 1e12;
var cappedBuy = E.buyN(cappedState, 'runes', cappedRune.id, 10);
ok(cappedBuy.bought === cappedRune.max, 'a capped rune stops at its cap, however rich the yard', cappedBuy.bought + ' of ' + cappedRune.max);
ok(!E.canBuy(cappedState, 'runes', cappedRune.id).ok, 'and then refuses further levels');

describe('The rune rack and the rhythm line');

var naked = fresh(3050);
var dressed = fresh(3050);
// one worker on each side, so production has something to multiply
naked.apprentices[C.apprentices[0].id] = 1;
dressed.apprentices[C.apprentices[0].id] = 1;
for (var ri = 0; ri < C.runes.length; ri++) {
  var rune = C.runes[ri];
  for (var rl = 0; rl < (rune.max || 1); rl++) dressed.runesBought[rune.id] = (dressed.runesBought[rune.id] || 0) + 1;
}
var bare = E.derive(naked);
var full = E.derive(dressed);
ok(full.mult.click > bare.mult.click, 'runes bought on the rack raise the strike', bare.mult.click + ' -> ' + full.mult.click);
ok(full.mult.stone > bare.mult.stone, 'and the quarry');
ok(full.mult.auto > bare.mult.auto, 'and the idle strikes');
ok(full.mult.all > bare.mult.all, 'and everything else');
ok(full.stonePerSec > bare.stonePerSec, 'so the ledger actually reads higher (' + Math.round(bare.stonePerSec) + ' -> ' + Math.round(full.stonePerSec) + ' a second)');

var rhythmNaked = fresh(3051);
var rhythmDressed = fresh(3051);
ok(E.derive(rhythmNaked).rhythmCap === bare.rhythmCap, 'the rhythm cap starts at the bare value');
var rhythmCards = C.tools.concat(C.runes).filter(function (it) { return it.effect === 'rhythm'; });
ok(rhythmCards.length >= 2, 'more than one card promises a longer rhythm (' + rhythmCards.length + ')');
var capBefore = E.derive(rhythmDressed).rhythmCap;
for (var rc = 0; rc < rhythmCards.length; rc++) {
  var card = rhythmCards[rc];
  var rack = C.runes.indexOf(card) >= 0 ? rhythmDressed.runesBought : rhythmDressed.tools;
  rack[card.id] = 1;
}
ok(E.derive(rhythmDressed).rhythmCap > capBefore, 'and every one of them lengthens it', capBefore + ' -> ' + E.derive(rhythmDressed).rhythmCap);

describe('The Rift widens with every crossing');

var age1 = fresh(3060);
var age2 = fresh(3061);
age2.age = 2;
var age5 = fresh(3062);
age5.age = 5;
var w0 = C.works[0];
var cost1 = E.workBudget(w0, w0.surcharge, E.riftFactor(age1));
ok(cost1 === E.workBudget(w0, w0.surcharge), 'age one pays the drawn price');
ok(E.workBudget(w0, w0.surcharge, E.riftFactor(age2)) > cost1, 'age two asks for more concrete');
ok(E.workBudget(w0, w0.surcharge, E.riftFactor(age5)) > E.workBudget(w0, w0.surcharge, E.riftFactor(age2)),
  'and age five asks for more again');
ok(near(E.riftFactor(age5), Math.pow(E.CHECK.riftGrowth, 4), 1e-9), 'compounding at the stated growth');
ok(E.riftFactor(age1) === 1, 'the first age is untouched, so the drawing still matches the ladder');

var wideCost = E.workBudget(w0, w0.surcharge, E.riftFactor(age5));
ok(E.workBudget(w0, 0.6, E.riftFactor(age5)) < wideCost && E.workBudget(w0, 2.5, E.riftFactor(age5)) > wideCost,
  'the budget slider still spans the price it is pricing');

describe('The racks read in price order');

['apprentices', 'tools', 'runes'].forEach(function (kind) {
  var sorted = true;
  for (var i = 1; i < C[kind].length; i++) if (C[kind][i].cost < C[kind][i - 1].cost) sorted = false;
  ok(sorted, 'the ' + kind + ' rack is sorted by price, cheapest first');
});

ok(C.apprentices.length === 20 && C.tools.length === 20 && C.runes.length === 10,
  'the shop is 20 apprentices, 20 tools and 10 runes', C.apprentices.length + '/' + C.tools.length + '/' + C.runes.length);

var kinds = {};
C.tools.concat(C.runes).forEach(function (it) {
  if (!it.mult) return;
  for (var k in it.mult) kinds[k] = (kinds[k] || 0) + 1;
});
ok(kinds.click > 0 && kinds.stone > 0 && kinds.auto > 0 && kinds.all > 0,
  'every bonus kind is used by at least one card', JSON.stringify(kinds));

describe('The runestone tree');

var node = null;
for (var ni = 0; ni < C.meta.length; ni++) {
  if (!C.meta[ni].max || C.meta[ni].max > 1) { node = C.meta[ni]; break; }
}
var tree = fresh(3043);
tree.runes = 500;
var m0 = E.metaEffects(tree);
var price0 = E.metaPrice(node, 0);
var bought = E.buyMeta(tree, node.id);
ok(bought.ok, 'a node can be bought with runestones in hand (' + node.name + ')');
ok(tree.runes === 500 - price0, 'and the runestones are actually spent');
ok((tree.meta[node.id] || 0) === 1, 'and the level is recorded on the age');
ok(JSON.stringify(E.metaEffects(tree)) !== JSON.stringify(m0), 'and the tree effect changes the numbers');
ok(E.metaPrice(node, 1) > price0, 'the next level of a node costs more than the last');
ok(near(E.metaPrice(node, 2), price0 * Math.pow(E.CHECK.metaGrowth, 2), 1e-6), 'compounding at the stated growth');

var maxNode = null;
for (var mi = 0; mi < C.meta.length; mi++) if (C.meta[mi].max === 1) maxNode = C.meta[mi];
if (maxNode) {
  var capped = fresh(3044);
  capped.runes = 1e6;
  ok(E.buyMeta(capped, maxNode.id).ok, 'a single-level node can be bought once');
  ok(!E.buyMeta(capped, maxNode.id).ok, 'and refuses a second level');
}

var broke = fresh(3045);
broke.runes = 0;
ok(!E.buyMeta(broke, node.id).ok, 'an empty rune purse buys nothing');
ok(broke.runes === 0, 'and stays empty');

var seed = fresh(3046);
seed.runes = 1e6;
var first = null;
for (var si = 0; si < C.meta.length; si++) {
  if (C.meta[si].effect.kind === 'startStone') { first = C.meta[si]; break; }
}
E.buyMeta(seed, first.id);
ok(E.metaEffects(seed).startStone > 0, 'the opening levy raises the stone a new age starts with');

console.log('\n' + (failures.length ? '\u2717 ' + failures.length + ' failed, ' : '\u2713 all ') + pass + ' checks held');
if (failures.length) {
  failures.forEach(function (f) {
    console.log('  FAIL: ' + f);
  });
  process.exit(1);
}
