#!/usr/bin/env node
/* The rites panel: who gets a gold line and who is still waiting.
 *
 * The module is pure state in, ids out, so the whole panel can be argued with
 * here instead of in a browser. These are the promises it makes: a rite fires
 * once and stays fired, a fresh save has earned nothing, every kind opens at its
 * own threshold, a typo in the content costs a bonus and not a crash, and an old
 * save with holes in it still loads without taking the crossing down.
 *
 *   node tests/test_achievements.js
 */
'use strict';

require('../src/content.js');
var E = require('../src/engine.js');
var R = require('../src/achievements.js');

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
  return E.createState(seed || 11);
}

/* The real ids, so a fixture that counts spans counts the spans the game has. */
var SPANS = [
  'plank',
  'toll',
  'aqueduct',
  'bonerib',
  'hollow',
  'lantern',
  'coldiron',
  'wyrm',
  'sixteen',
  'farshore',
];
var CREW = ['goblin', 'dwarf', 'troll', 'golem', 'wyvern', 'scribe', 'starforge', 'chorus'];
var KIT = ['mallet', 'gloves', 'chisel', 'runehead', 'rhythm', 'autohammer', 'booshrune', 'truss'];

function rite(id, kind, at, bonus) {
  return {
    id: id,
    kind: kind,
    at: at,
    bonus: bonus,
    name: 'Rite of ' + id,
    text: 'The ledger has written this one down and the mason has stopped arguing about it.',
  };
}

function spansOf(n) {
  var map = {};
  for (var i = 0; i < n && i < SPANS.length; i++) map[SPANS[i]] = { eff: 1.3, grade: 'A', spend: 1 };
  return map;
}

function crewOf(n) {
  var map = {};
  for (var i = 0; i < n && i < CREW.length; i++) map[CREW[i]] = 1;
  return map;
}

function kitOf(n) {
  var map = {};
  for (var i = 0; i < n && i < KIT.length; i++) map[KIT[i]] = 1;
  return map;
}

/* n sound spans in the codex, plus one of every grade that is not sound, so a
 * count of letter-grades has to ignore the letters that are not A. */
function codexOf(n) {
  var map = {};
  for (var i = 0; i < n && i < SPANS.length; i++) {
    map[SPANS[i]] = { grade: i % 2 === 0 ? 'A' : 'A+', eff: 1.3, age: 1 };
  }
  var rest = ['B', 'C', 'D', 'F'];
  for (var j = 0; j < rest.length; j++) {
    var id = SPANS[n + j];
    if (id) map[id] = { grade: rest[j], eff: 0.5, age: 1 };
  }
  return map;
}

/* The panel's list, one rite of every kind, all of them well out of reach of a
 * new age. Names are placeholders for the content file; the shape is the point. */
var PANEL = [
  rite('first_block', 'strikes', 1, 0.01),
  rite('hundred_blocks', 'strikes', 100, 0.02),
  rite('quarry_opened', 'stone', 1000, 0.02),
  rite('a_moss_goblin', 'apprentices', 1, 0.01),
  rite('a_full_gang', 'apprentices', 5, 0.03),
  rite('honest_tools', 'tools', 3, 0.02),
  rite('first_span', 'spans', 1, 0.03),
  rite('five_spans', 'spans', 5, 0.05),
  rite('the_crossing', 'works', 10, 0.1),
  rite('twenty_seasons', 'spansTotal', 20, 0.08),
  rite('signed_keystone', 'age', 3, 0.06),
  rite('sound_and_worth_looking_at', 'gradeA', 2, 0.04),
  rite('runestones', 'runes', 12, 0.05),
  rite('paddys_work', 'digs', 10, 0.02),
];

var PANEL_TOTAL = 0.54;

/* ------------------------------------------------------------------ */

describe('The module is what it says it is');

ok(global.RCE_RITES === R, 'the browser global and the module export are one object');
ok(typeof R.evaluate === 'function', 'evaluate() is callable');
ok(typeof R.bonus === 'function', 'bonus() is callable');
ok(typeof R.total === 'function', 'total() is callable');
ok(R.KINDS.length === 11, 'the load path carries eleven kinds of rite');
['strikes', 'stone', 'apprentices', 'tools', 'spans', 'spansTotal', 'age', 'gradeA', 'runes', 'digs', 'works'].forEach(
  function (kind) {
    ok(R.KINDS.indexOf(kind) !== -1, 'the load path carries ' + kind);
  }
);

/* ------------------------------------------------------------------ */

describe('A fresh age has earned nothing');

var s = fresh();
ok(Object.keys(s.flags).length === 0, 'a new save has no flags at all');
var won = R.evaluate(s, PANEL);
ok(Array.isArray(won) && won.length === 0, 'and nothing is awarded (got ' + (won.join(', ') || 'none') + ')');
ok(near(R.bonus(s, PANEL), 0), 'so the rites add nothing to the multiplier');
ok(near(R.total(PANEL), PANEL_TOTAL, 1e-9), 'but the panel still has ' + PANEL_TOTAL + ' on offer');
ok(Object.keys(s.flags.achieved || {}).length === 0, 'and no flag was quietly written anyway');

/* ------------------------------------------------------------------ */

describe('An award fires once and only once');

s = fresh();
s.lifetime.strikes = 1;
var list = [rite('first_block', 'strikes', 1, 0.01)];

var first = R.evaluate(s, list);
ok(first.length === 1 && first[0] === 'first_block', 'the first blow earns its rite');
ok(s.flags.achieved.first_block === true, 'and the save says so');
ok(near(R.bonus(s, list), 0.01), 'and it is worth 1% straight away');

ok(R.evaluate(s, list).length === 0, 'evaluating again awards nothing');
ok(R.evaluate(s, list).length === 0, 'and again, because the panel calls this every frame');
ok(near(R.bonus(s, list), 0.01), 'the bonus is still 1%, not 2%, not 3%');

s.lifetime.strikes = 1000;
s.lifetime.stone = 1e6;
s.works = spansOf(10);
var late = R.evaluate(s, PANEL);
ok(late.indexOf('first_block') === -1, 'a wider age does not re-award what is already earned');
ok(late.indexOf('hundred_blocks') !== -1, 'but it does award what has just been reached');
ok(late.indexOf('the_crossing') !== -1, 'including the crossing itself');

var twice = [rite('same_id', 'strikes', 1, 0.02), rite('same_id', 'strikes', 1, 0.02)];
s = fresh();
s.lifetime.strikes = 5;
var one = R.evaluate(s, twice);
ok(one.length === 1, 'the same rite listed twice is awarded once');
ok(near(R.bonus(s, twice), 0.02), 'and pays once, because a duplicate in the list is a typo and not a pay rise');
ok(near(R.total(twice), 0.02), 'and the panel total counts it once too');

/* ------------------------------------------------------------------ */

describe('Every kind opens at its own threshold');

var OPENINGS = [
  { kind: 'strikes', at: 3, set: function (st, n) { st.lifetime.strikes = n; } },
  { kind: 'digs', at: 3, set: function (st, n) { st.lifetime.digs = n; } },
  { kind: 'stone', at: 100, set: function (st, n) { st.lifetime.stone = n; } },
  { kind: 'spansTotal', at: 2, set: function (st, n) { st.lifetime.works = n; } },
  { kind: 'apprentices', at: 2, set: function (st, n) { st.apprentices = crewOf(n); } },
  { kind: 'tools', at: 2, set: function (st, n) { st.tools = kitOf(n); } },
  { kind: 'spans', at: 2, set: function (st, n) { st.works = spansOf(n); } },
  { kind: 'works', at: 10, set: function (st, n) { st.works = spansOf(n); } },
  { kind: 'age', at: 2, set: function (st, n) { st.age = n; } },
  { kind: 'runes', at: 4, set: function (st, n) { st.runes = n; } },
  { kind: 'gradeA', at: 2, set: function (st, n) { st.codex = codexOf(n); } },
];

OPENINGS.forEach(function (o) {
  var entry = [rite('open_' + o.kind, o.kind, o.at, 0.05)];

  var below = fresh();
  o.set(below, o.at - 1);
  ok(R.evaluate(below, entry).length === 0, o.kind + ': ' + (o.at - 1) + ' of ' + o.at + ' is not yet a rite');
  ok(near(R.bonus(below, entry), 0), o.kind + ': and pays nothing');

  var at = fresh();
  o.set(at, o.at);
  var hit = R.evaluate(at, entry);
  ok(hit.length === 1 && hit[0] === 'open_' + o.kind, o.kind + ': ' + o.at + ' is the threshold');
  ok(near(R.bonus(at, entry), 0.05), o.kind + ': and pays 5%');
});

/* ------------------------------------------------------------------ */

describe('The counting is honest about zeroes and letters');

s = fresh();
s.apprentices = { goblin: 3, dwarf: 0, troll: 0 };
ok(R.evaluate(s, [rite('crew_of_one', 'apprentices', 2, 0.01)]).length === 0,
  'a hire at level 0 is somebody who has gone home, not a second apprentice');

s.apprentices = { goblin: 0 };
ok(R.evaluate(s, [rite('crew_of_one', 'apprentices', 1, 0.01)]).length === 0,
  'one apprentice at level 0 is no apprentice at all');

s.apprentices = { goblin: 3, dwarf: 0, troll: 2 };
ok(R.evaluate(s, [rite('crew_of_two', 'apprentices', 2, 0.01)]).length === 1,
  'two apprentices standing are two apprentices, whatever the map says about the rest');

s = fresh();
s.codex = codexOf(1);
ok(R.evaluate(s, [rite('sound', 'gradeA', 1, 0.01)]).length === 1, 'one A is sound, and counts');
ok(R.evaluate(s, [rite('sound_twice', 'gradeA', 2, 0.01)]).length === 0,
  'a B, a C, a D and an F are not sound, and do not count');

s = fresh();
s.codex = { plank: 'A+', toll: 'B' };
ok(R.evaluate(s, [rite('bare_grade', 'gradeA', 1, 0.01)]).length === 1,
  'a codex holding a bare grade string still counts, because saves get edited');

/* ------------------------------------------------------------------ */

describe('A rite with no threshold never fires');

s = fresh();
s.lifetime.strikes = 1e9;
s.works = spansOf(10);
s.age = 99;
ok(R.evaluate(s, [{ id: 'no_threshold', kind: 'strikes', bonus: 0.5 }]).length === 0,
  'a rite with no at is a rite the ledger cannot grade');
ok(R.evaluate(s, [{ id: 'empty_threshold', kind: 'strikes', at: undefined, bonus: 0.5 }]).length === 0,
  'and an undefined at is the same as none');
ok(R.evaluate(s, [{ id: 'goal_named', kind: 'strikes', goal: 10, bonus: 0.5 }]).length === 1,
  'a threshold called goal is read, because content gets written by hand');

/* ------------------------------------------------------------------ */

describe('Unknown kinds are ignored, not thrown');

s = fresh();
s.lifetime.strikes = 1e6;
s.works = spansOf(10);
var stranger = [
  rite('toll_collected', 'tolls', 1, 0.1),
  rite('architect_apology', 'apologies', 0, 0.1),
  rite('no_kind', undefined, 1, 0.1),
  rite('kind_that_is_a_number', 7, 1, 0.1),
];

var strangeAward = null;
var threw = false;
try {
  strangeAward = R.evaluate(s, stranger);
} catch (e) {
  threw = true;
}
ok(!threw, 'an unknown kind does not throw');
ok(strangeAward.length === 0, 'and awards nothing, however much stone is standing about');
ok(!s.flags.achieved.toll_collected && !s.flags.achieved.no_kind, 'and writes no flags for any of them');
ok(near(R.bonus(s, stranger), 0), 'and pays nothing');

var mixed = R.evaluate(s, stranger.concat([rite('real_one', 'strikes', 1, 0.02)]));
ok(mixed.length === 1 && mixed[0] === 'real_one', 'a known kind on the same list still fires');

var rubbish = [null, undefined, 7, 'a plank', { id: '' }, { kind: 'strikes', at: 1 }];
var survived = null;
threw = false;
try {
  survived = R.evaluate(s, rubbish);
} catch (e) {
  threw = true;
}
ok(!threw && survived.length === 0, 'rubbish on the list is skipped, not thrown');

/* ------------------------------------------------------------------ */

describe('The ledger adds up');

var three = [
  rite('small', 'strikes', 1, 0.02),
  rite('middle', 'strikes', 10, 0.05),
  rite('large', 'strikes', 100, 0.1),
];

s = fresh();
s.lifetime.strikes = 100;
var earned = R.evaluate(s, three);
ok(earned.length === 3, 'all three rites are earned at a hundred blows');
ok(near(R.bonus(s, three), 0.17, 1e-9), 'and they add to 17%, not to 17.2% of anything');
ok(near(R.bonus(s, three), R.total(three), 1e-9), 'when everything is earned, the bonus is the total');

s = fresh();
s.lifetime.strikes = 10;
R.evaluate(s, three);
ok(near(R.bonus(s, three), 0.07, 1e-9), 'two of three adds to 7%');
ok(near(R.total(three), 0.17, 1e-9), 'and the panel still shows 17% on offer');

s = fresh();
s.lifetime.strikes = 1;
R.evaluate(s, three);
ok(near(R.bonus(s, three), 0.02, 1e-9), 'one of three adds to 2%');
ok(R.bonus(s, three) < R.total(three), 'and the bonus never runs ahead of the total');

s = fresh();
s.lifetime.strikes = 1e6;
R.evaluate(s, PANEL);
ok(R.bonus(s, PANEL) <= R.total(PANEL) + 1e-9, 'on the whole panel, earned never exceeds on offer');
ok(near(R.bonus(s, PANEL), 0.03, 1e-9), 'with goblins unpaid the panel pays only the striking rites');

/* ------------------------------------------------------------------ */

describe('An old save with holes in it');

var ruins = [
  {},
  { flags: {} },
  { flags: { achieved: null } },
  { flags: 'a string, somehow' },
  { lifetime: {} },
  { lifetime: 'nonsense' },
  { apprentices: null, tools: null, works: null, codex: null },
  { age: undefined, runes: undefined },
];

ruins.forEach(function (ruin, i) {
  var blewUp = false;
  var got = null;
  try {
    got = R.evaluate(ruin, PANEL);
  } catch (e) {
    blewUp = true;
  }
  ok(!blewUp, 'old save #' + (i + 1) + ' loads without throwing');
  ok(got.length === 0, 'old save #' + (i + 1) + ' has earned nothing yet');
  ok(near(R.bonus(ruin, PANEL), 0), 'old save #' + (i + 1) + ' has no bonus');
  ok(ruin.flags && typeof ruin.flags.achieved === 'object', 'old save #' + (i + 1) + ' now holds a ledger');
});

var half = { flags: {}, lifetime: { strikes: 1 } };
ok(R.evaluate(half, PANEL).length === 1, 'a save with only one counter still earns the rite that counter reaches');
ok(R.evaluate(half, PANEL).length === 0, 'and only the once');
ok(Object.keys(half.lifetime).length === 1, 'and nothing else was invented in the process');

var nonsense = { lifetime: { strikes: 'many', stone: NaN, works: Infinity, digs: -4 } };
ok(R.evaluate(nonsense, PANEL).length === 0, 'a counter that arrived as a string, a NaN or a minus sign counts as nothing');
ok(near(R.bonus(nonsense, PANEL), 0), 'and pays nothing');

/* ------------------------------------------------------------------ */

describe('The panel is asked for what the panel asks for');

s = fresh();
ok(R.evaluate(s, undefined).length === 0, 'no list, no rites');
ok(R.evaluate(s, null).length === 0, 'still no list');
ok(near(R.bonus(s, undefined), 0), 'no list, no bonus');
ok(near(R.total(undefined), 0), 'no list, no total');
ok(near(R.total([]), 0), 'an empty list totals nothing');
ok(near(R.total(PANEL), PANEL_TOTAL, 1e-9), 'the panel totals ' + PANEL_TOTAL);
ok(isFinite(R.bonus(s, PANEL)) && R.bonus(s, PANEL) >= 0, 'the bonus is always a real, non-negative number');

/* ------------------------------------------------------------------ */

describe('The card shape the content file uses');

s = fresh();
s.lifetime.strikes = 10;
var carded = [{ id: 'ten-good-blows', name: 'Ten Good Blows', text: 'The stone expects you.', check: { kind: 'strikes', value: 10 }, bonus: 0.005 }];
ok(R.evaluate(s, carded).length === 1, 'a kind and a value nested under check are read');
ok(near(R.bonus(s, carded), 0.005), 'and the bonus on the card is the bonus in the ledger');

s = fresh();
s.lifetime.strikes = 9;
ok(R.evaluate(s, carded).length === 0, 'nine blows is not ten blows, however the card is written');

s = fresh();
s.lifetime.strikes = 1e6;
ok(R.evaluate(s, [{ id: 'no_value', check: { kind: 'strikes' }, bonus: 0.1 }]).length === 0,
  'a check with no value never fires');
ok(R.evaluate(s, [{ id: 'no_check_kind', check: { value: 1 }, bonus: 0.1 }]).length === 0,
  'a check with no kind is unknown, and ignored');
ok(R.evaluate(s, [{ id: 'ghost_kind', check: { kind: 'tolls', value: 1 }, bonus: 0.1 }]).length === 0,
  'a check naming a kind the load path does not carry is ignored too');
ok(R.evaluate(s, [{ id: 'works_card', check: { kind: 'works', value: 1 }, bonus: 0.1 }]).length === 0,
  'works is the tenth span, not the first, whatever value the card carries');
s.works = spansOf(10);
ok(R.evaluate(s, [{ id: 'works_card', check: { kind: 'works', value: 1 }, bonus: 0.1 }]).length === 1,
  'and it opens when all ten are standing');

/* ------------------------------------------------------------------ */

describe('The list the panel actually passes');

var META = null;
try {
  META = require('../src/content-more-meta.js');
} catch (e) {
  META = null;
}

if (META && META.achievements && META.achievements.length) {
  var real = META.achievements;
  var seenIds = {};
  var unknownKinds = [];
  var malformed = [];
  var realTotal = 0;

  ok(real.length >= 20, 'the content ships ' + real.length + ' rites');
  real.forEach(function (a) {
    if (!a || typeof a.id !== 'string' || seenIds[a.id]) malformed.push(String(a && a.id));
    else seenIds[a.id] = true;
    var kind = a && a.check ? a.check.kind : undefined;
    if (R.KINDS.indexOf(kind) === -1) unknownKinds.push(a.id + '/' + kind);
    if (typeof a.bonus !== 'number' || !(a.bonus > 0)) malformed.push(a.id + ' bonus');
    realTotal += a.bonus;
  });

  ok(unknownKinds.length === 0, 'every rite asks for a kind the load path carries (' + (unknownKinds.join(', ') || 'all known') + ')');
  ok(malformed.length === 0, 'and every one has a unique id and a bonus worth having (' + (malformed.join(', ') || 'all sound') + ')');
  ok(near(R.total(real), realTotal, 1e-9), 'the panel total is the sum of the real cards (' + realTotal.toFixed(3) + ')');

  var rich = fresh();
  rich.lifetime.strikes = 1e6;
  rich.lifetime.stone = 2e6;
  rich.lifetime.works = 50;
  rich.lifetime.digs = 30;
  rich.apprentices = crewOf(8);
  rich.tools = kitOf(8);
  rich.works = spansOf(10);
  rich.codex = codexOf(10);
  rich.age = 5;
  rich.runes = 12;

  var haul = R.evaluate(rich, real);
  ok(haul.length === real.length, 'a thoroughly played age collects all ' + real.length + ' (' + haul.length + ')');
  ok(haul.indexOf('all-ten-one-age') !== -1 || real.length === 0, 'the crossing itself is among them');
  ok(near(R.bonus(rich, real), realTotal, 1e-9), 'and the whole list pays its full ' + realTotal.toFixed(3));
  ok(near(R.bonus(rich, real), R.total(real), 1e-9), 'earned equals on offer, once everything is earned');
  ok(R.evaluate(rich, real).length === 0, 'and asking again on the next frame awards nothing');

  var thin = fresh();
  thin.works = spansOf(1);
  var thinHaul = R.evaluate(thin, real);
  ok(thinHaul.indexOf('all-ten-one-age') === -1, 'one span standing is not the crossing, whatever number the card carries');
  ok(R.bonus(thin, real) < 0.05, 'and a new age with one span has earned almost nothing');
} else {
  console.log('  (content-more-meta.js is not in the tree, so the real list is not checked)');
}

/* ------------------------------------------------------------------ */

console.log('\n' + (failures.length ? '\u2717 ' + failures.length + ' failed, ' : '\u2713 all ') + pass + ' checks held');
if (failures.length) {
  failures.forEach(function (f) {
    console.log('  FAIL: ' + f);
  });
  process.exit(1);
}
