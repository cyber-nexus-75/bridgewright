/* The Bridgewright — rites.
 *
 * An achievement, in this trade, is a rite: something you did often enough, or
 * well enough, that the ledger writes it down beside your name. The panel calls
 * them rites, the code calls them achievements, and the mason calls them
 * "the bits at the bottom that go gold".
 *
 * This module is arithmetic over a plain state object and nothing else: no DOM,
 * no clock, no storage, no imports, and no opinion about what a rite is called.
 * The list is handed in by the caller (the panel passes
 * RCE_MORE_META.achievements, which is why nothing here reads that file). An
 * entry is expected to look like this:
 *
 *   { id: 'ten-good-blows', name: ..., text: ...,
 *     check: { kind: 'strikes', value: 10 }, bonus: 0.005 }
 *
 *   id      unique. Once earned, state.flags.achieved[id] is true for good.
 *   check   what to count and where the line is. kind is one of KINDS below;
 *           an unknown kind is ignored, not thrown: a typo in the content
 *           should cost a bonus, not the game. value is the number to reach,
 *           and a rite with no number never fires, because a rite you cannot
 *           fail is a reward.
 *   bonus   what it adds to the additive multiplier: 0.02 is "+2%", and two of
 *           them add rather than multiply, because the card says they add.
 *
 * `kind` and the threshold are also read flat off the entry (kind, at, goal),
 * because the list arrives from a hand-written file and half the trade writes it
 * that way. Only id, check and bonus are ever read; names, blurbs, pictures and
 * the ordering of the panel are somebody else's afternoon.
 *
 * One kind is not a number in the content at all: `works` is the whole crossing,
 * so its line is the tenth span whatever the entry says. A card reading
 * `value: 1` there means "in one age", not "on the first span".
 *
 * Every read is defensive: an old save from before a field existed, a hand-edited
 * log with a hole in it, a rate that arrived as a string — all of them count as
 * zero rather than as a broken bridge.
 */
(function (global) {
  'use strict';

  /* The tenth span is the crossing itself. This rite is not "ten of something",
   * it is "the bridge is across", so its number is not negotiable. */
  var WORKS_THRESHOLD = 10;

  /* What a rite may call its threshold. `check.value` is what the content file
   * writes; the rest are here because content gets authored by hand, late, and a
   * rite with a threshold nobody reads is a rite nobody earns. */
  var THRESHOLD_KEYS = ['value', 'at', 'goal', 'threshold', 'n', 'count'];

  /* The kinds the load path understands. Anything else is a whisper. */
  var KINDS = [
    'strikes', // lifetime blows struck
    'stone', // lifetime stone quarried
    'apprentices', // distinct apprentices at level 1 or better
    'tools', // distinct tools at level 1 or better
    'spans', // spans standing in this age
    'spansTotal', // spans ever finished, across every age
    'age', // how many keystones have been signed
    'gradeA', // codex entries graded A or A+
    'runes', // runestones banked
    'digs', // holes dug by the stonehound
    'works', // the whole crossing: ten spans at once
  ];

  /* ------------------------------------------------------------------ *
   * Reading numbers that may not be numbers.
   * ------------------------------------------------------------------ */

  function num(value) {
    return typeof value === 'number' && isFinite(value) && value > 0 ? value : 0;
  }

  function keysOf(map) {
    return map && typeof map === 'object' ? Object.keys(map) : [];
  }

  /* Apprentices and tools are maps of id -> level. Distinct ids come free with
   * Object.keys; level 0 is somebody who was hired and then paid off. */
  function staffed(map) {
    var ids = keysOf(map);
    var count = 0;
    for (var i = 0; i < ids.length; i++) if (num(map[ids[i]]) > 0) count++;
    return count;
  }

  /* Codex entries are written by the engine as objects with a grade on them, but
   * a save that has been through a bad afternoon may hold the grade bare. */
  function graded(codex) {
    var ids = keysOf(codex);
    var count = 0;
    for (var i = 0; i < ids.length; i++) {
      var entry = codex[ids[i]];
      var grade = entry && typeof entry === 'object' ? entry.grade : entry;
      if (grade === 'A' || grade === 'A+') count++;
    }
    return count;
  }

  function measure(state, kind) {
    var life = state.lifetime && typeof state.lifetime === 'object' ? state.lifetime : {};
    switch (kind) {
      case 'strikes':
        return num(life.strikes);
      case 'stone':
        return num(life.stone);
      case 'apprentices':
        return staffed(state.apprentices);
      case 'tools':
        return staffed(state.tools);
      case 'spans':
      case 'works':
        return keysOf(state.works).length;
      case 'spansTotal':
        return num(life.works);
      case 'age':
        return num(state.age);
      case 'gradeA':
        return graded(state.codex);
      case 'runes':
        return num(state.runes);
      case 'digs':
        return num(life.digs);
      default:
        return null; // unknown kind: ignored, and quietly
    }
  }

  /* The card's own instructions: { kind, value } in the content file. Kept as a
   * bag rather than two lookups so a flat entry falls back cleanly. */
  function checkOf(item) {
    if (item.check && typeof item.check === 'object') return item.check;
    if (item.requirement && typeof item.requirement === 'object') return item.requirement;
    return item; // flat entry: kind and at sit on the rite itself
  }

  function kindOf(item) {
    return checkOf(item).kind;
  }

  function thresholdOf(item, kind) {
    if (kind === 'works') return WORKS_THRESHOLD;
    var check = checkOf(item);
    for (var i = 0; i < THRESHOLD_KEYS.length; i++) {
      var value = check[THRESHOLD_KEYS[i]];
      if (typeof value === 'number' && isFinite(value)) return value;
    }
    return null;
  }

  /* A rite worth nothing is still a rite, but a rite worth a negative amount is
   * a levy, and nobody has ever thanked anyone for a levy. */
  function bonusOf(item) {
    return num(item.bonus);
  }

  /* ------------------------------------------------------------------ *
   * The ledger of what has been earned.
   * ------------------------------------------------------------------ */

  /* Writable on purpose: evaluate() is the only thing that ever awards, and it
   * awards by writing here so a reload cannot hand out the same bonus twice. */
  function ledger(state) {
    if (!state.flags || typeof state.flags !== 'object') state.flags = {};
    if (!state.flags.achieved || typeof state.flags.achieved !== 'object') state.flags.achieved = {};
    return state.flags.achieved;
  }

  /* Read-only view, for the queries that must not touch the save at all. */
  function earned(state) {
    var flags = state.flags;
    if (flags && typeof flags === 'object' && flags.achieved && typeof flags.achieved === 'object') {
      return flags.achieved;
    }
    return {};
  }

  function stateOf(state) {
    return state && typeof state === 'object' ? state : {};
  }

  function listOf(list) {
    return list && typeof list === 'object' && typeof list.length === 'number' ? list : [];
  }

  /* ------------------------------------------------------------------ *
   * The three things the panel asks for.
   * ------------------------------------------------------------------ */

  /**
   * Everything completed since the last time this was called, in list order.
   * Called once per frame by the panel; harmless to call as often as you like.
   */
  function evaluate(state, list) {
    var won = [];
    var s = stateOf(state);
    var items = listOf(list);
    var done = ledger(s);

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item || typeof item !== 'object') continue;
      var id = item.id;
      if (!id || typeof id !== 'string' || done[id]) continue; // never twice, never anonymous
      var kind = kindOf(item);
      var value = measure(s, kind);
      if (value === null) continue; // a kind the load path does not carry
      var at = thresholdOf(item, kind);
      if (at === null) continue; // no threshold, no rite: a rite you cannot fail is a reward
      if (value >= at) {
        done[id] = true;
        won.push(id);
      }
    }
    return won;
  }

  /**
   * The additive multiplier from every rite earned so far: 0.17 means the whole
   * age works 17% harder, and the caller adds it to 1 wherever it likes.
   */
  function bonus(state, list) {
    var s = stateOf(state);
    var items = listOf(list);
    var done = earned(s);
    var sum = 0;
    var seen = {};
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item || typeof item !== 'object') continue;
      var id = item.id;
      if (!id || typeof id !== 'string' || seen[id] || !done[id]) continue;
      seen[id] = true;
      sum += bonusOf(item);
    }
    return sum;
  }

  /**
   * Everything on the list, earned or not, for the panel's "4 of 12 rites"
   * header. Unknown kinds are included: if the total and the bonus ever disagree
   * by a rite that can never fire, that is a typo in the content and this sum is
   * the honest place for it to show up.
   */
  function total(list) {
    var items = listOf(list);
    var sum = 0;
    var seen = {};
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item || typeof item !== 'object') continue;
      var id = item.id;
      if (id && typeof id === 'string') {
        if (seen[id]) continue; // the same rite listed twice is still one rite
        seen[id] = true;
      }
      sum += bonusOf(item);
    }
    return sum;
  }

  var RITES = {
    evaluate: evaluate,
    bonus: bonus,
    total: total,
    KINDS: KINDS,
  };

  global.RCE_RITES = RITES;
  if (typeof module !== 'undefined' && module.exports) module.exports = RITES;
})(typeof globalThis !== 'undefined' ? globalThis : this);
