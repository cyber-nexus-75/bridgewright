/* The Bridgewright — engine.
 *
 * No DOM, no clock, no storage: the whole simulation as pure functions over a
 * plain state object, so it can be tested headlessly and driven by a bot.
 *
 * The ladder:
 *   strikes (clicks + rhythm) --> stone --> apprentices --> more stone
 *                                     \--> moonwells --> moonstone
 *                                                          --> spans (load test)
 *                                                                --> runestones
 */
(function (global) {
  'use strict';

  var C = function () {
    return global.RCE_CONTENT;
  };

  var SAVE_VERSION = 1;
  var RHYTHM_STEP = 0.08; // rhythm earned per strike
  var RHYTHM_DECAY = 0.9; // rhythm lost per second while idle
  var RHYTHM_BASE_CAP = 1.5; // a strike is worth up to (1 + this) times a block
  var RHYTHM_CAP_PER_LEVEL = 0.3;
  var AUTO_RATE = 1.0; // strikes per second per auto-hammer level
  var SPAN_STONE_BONUS = 0.25; // each span finished gives the quarry this much more
  var DIG_COOLDOWN = 30;
  var DIG_SECONDS = 30;
  var BOOSH_CHANCE = 0.25;
  var BOOSH_MULT = 2;
  var BOOSH_TIME = 20;
  var OFFLINE_RATE = 0.5;
  var OFFLINE_CAP = 8 * 3600;

  function createState(seed) {
    return {
      v: SAVE_VERSION,
      t: 0,
      stone: 0,
      runes: 0,
      age: 1,
      rng: (seed || 1337) >>> 0,
      lifetime: { stone: 0, works: 0, strikes: 0, digs: 0, spans: 0 },
      totals: { stone: 0 },
      strikes: 0,
      rhythm: 0,
      apprentices: {},
      tools: {},
      works: {},
      codex: {},
      cooldown: 0,
      boosh: { mult: 1, time: 0 },
      log: [],
      pending: [],
      flags: {},
      lastSave: 0,
    };
  }

  function rnd(state) {
    state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
    return state.rng / 4294967296;
  }

  function pick(list, state) {
    return list[Math.floor(rnd(state) * list.length) % list.length];
  }

  function level(map, id) {
    return map[id] || 0;
  }

  function mapOf(list) {
    var c = C();
    if (list === c.tools) return 'tools';
    if (list === c.apprentices) return 'apprentices';
    return 'apprentices';
  }

  /**
   * Bonuses of the same kind are ADDED, not multiplied: a "+60%" on the card is
   * a "+60%" in the ledger. Growth is left to apprentices, wells, spans and
   * runestones, where the player can see the cost curve.
   */
  function effectSum(list, state, key) {
    var bonus = 0;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item.mult || item.mult[key] === undefined) continue;
      var lv = level(state[mapOf(list)], item.id);
      if (lv > 0) bonus += (item.mult[key] - 1) * lv;
    }
    return 1 + bonus;
  }

  function rhythmCap(state) {
    var c = C();
    var lv = level(state.tools, 'rhythm');
    return RHYTHM_BASE_CAP + lv * RHYTHM_CAP_PER_LEVEL;
  }

  function derive(state) {
    var c = C();
    var clickMult = effectSum(c.tools, state, 'click');
    var stoneMult = effectSum(c.tools, state, 'stone');
    var autoMult = effectSum(c.tools, state, 'auto');
    var allMult = effectSum(c.tools, state, 'all');

    var workBonus = 0;
    for (var i = 0; i < c.works.length; i++) {
      var built = state.works[c.works[i].id];
      if (built) workBonus += gradeFor(built.eff).bonus;
    }
    allMult *= 1 + workBonus;
    // every span you finish pays the quarry back: the Rift gives as it takes
    allMult *= 1 + SPAN_STONE_BONUS * Object.keys(state.works).length;
    allMult *= 1 + state.runes * c.prestige.bonusPerRunestone;

    var boosh = state.boosh.time > 0 ? state.boosh.mult : 1;
    var autoLevel = level(state.tools, 'autohammer');
    var autoStrikes = AUTO_RATE * autoLevel * autoMult;

    var apprenticeRate = 0;
    for (i = 0; i < c.apprentices.length; i++) {
      apprenticeRate += level(state.apprentices, c.apprentices[i].id) * c.apprentices[i].rate;
    }

    var spans = Object.keys(state.works).length;
    var rhythm = Math.min(state.rhythm, rhythmCap(state));
    var strikePower = (1 + rhythm) * clickMult * allMult * boosh;
    var autoStone = autoStrikes * 1 * clickMult * allMult * boosh;

    return {
      mult: { click: clickMult, stone: stoneMult, auto: autoMult, all: allMult },
      rhythm: rhythm,
      rhythmCap: rhythmCap(state),
      boosh: boosh,
      strikePower: strikePower,
      autoStrikes: autoStrikes,
      stonePerSec: apprenticeRate * stoneMult * allMult + autoStone,

      workBonus: workBonus,
      runeBonus: state.runes * c.prestige.bonusPerRunestone,
      spanBonus: SPAN_STONE_BONUS * Object.keys(state.works).length,
      spans: spans,
    };
  }

  /* ---------------------------------------------------------------- prices */

  function findItem(c, kind, id) {
    var list = c[kind];
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function priceOf(item, lv) {
    return item.cost * Math.pow(item.growth || 1.15, lv);
  }

  function canBuy(state, kind, id) {
    var c = C();
    var item = findItem(c, kind, id);
    if (!item) return { ok: false, why: 'no such thing' };
    var lv = level(state[kind], id);
    if (item.max && lv >= item.max) return { ok: false, why: 'maxed', cost: 0, item: item };
    var cost = priceOf(item, lv);
    return { ok: state.stone >= cost, why: state.stone >= cost ? '' : 'stone', cost: cost, item: item };
  }

  function buy(state, kind, id) {
    var chk = canBuy(state, kind, id);
    if (!chk.ok) return { ok: false, why: chk.why };
    state.stone -= chk.cost;
    state[kind][id] = level(state[kind], id) + 1;
    return { ok: true, item: chk.item, cost: chk.cost };
  }

  /* ----------------------------------------------------------------- loops */

  function addStone(state, amount) {
    state.stone += amount;
    state.totals.stone += amount;
    state.lifetime.stone += amount;
  }

  function strike(state) {
    var d = derive(state);
    var cap = d.rhythmCap;
    state.rhythm = Math.min(cap, state.rhythm + RHYTHM_STEP);
    var power = (1 + state.rhythm) * d.mult.click * d.mult.all * d.boosh;
    addStone(state, power);
    state.strikes++;
    state.lifetime.strikes++;
    return { stone: power, rhythm: state.rhythm, cap: cap };
  }

  function tick(state, dt) {
    if (dt <= 0) return [];
    var d = derive(state);
    addStone(state, d.stonePerSec * dt);
    state.t += dt;

    if (state.rhythm > 0) state.rhythm = Math.max(0, state.rhythm - RHYTHM_DECAY * dt);
    if (state.boosh.time > 0) {
      state.boosh.time = Math.max(0, state.boosh.time - dt);
      if (state.boosh.time === 0) state.boosh.mult = 1;
    }
    if (state.cooldown > 0) state.cooldown = Math.max(0, state.cooldown - dt);
    return [];
  }

  /* ------------------------------------------------------------------ paddy */

  function dig(state) {
    if (state.cooldown > 0) return { ok: false, why: 'cooldown' };
    var c = C();
    var d = derive(state);
    var stoneGain = d.stonePerSec * DIG_SECONDS + d.strikePower * 10 + 5;
    addStone(state, stoneGain);
    state.cooldown = DIG_COOLDOWN;
    state.lifetime.digs++;
    var line = pick(c.paddy.digs, state);
    if (rnd(state) < BOOSH_CHANCE) {
      state.boosh = { mult: BOOSH_MULT, time: BOOSH_TIME };
      line += ' The BOOSH rune lights up: every strike is worth double for ' + BOOSH_TIME + ' seconds.';
    }
    pushLog(state, line, 'paddy');
    return { ok: true, stone: stoneGain, line: line };
  }

  /* ----------------------------------------------------------------- works */

  function gradeFor(eff) {
    var grades = C().grades;
    for (var i = 0; i < grades.length; i++) if (eff >= grades[i].min) return grades[i];
    return grades[grades.length - 1];
  }

  function workBudget(work, mult) {
    var clamped = clamp(mult, 0.6, 2.5);
    return Math.max(1, Math.round(work.cost * clamped));
  }

  /**
   * The load test, deterministic:
   *   capacity = budget / surcharge * PRODUCT (share_i / want_i) ^ want_i
   * The three materials multiply, so a span made of one material has no
   * capacity at all, and the surcharge is always above the drawing.
   */
  function capacityOf(work, split, mult) {
    var keys = ['granite', 'heartwood', 'moonsteel'];
    var total = 0;
    var i;
    for (i = 0; i < keys.length; i++) total += Math.max(0, split[keys[i]] || 0);
    if (total <= 0) return 0;
    var eff = clamp(mult, 0.6, 2.5) / (work.surcharge || 1);
    for (i = 0; i < keys.length; i++) {
      var share = Math.max(0, split[keys[i]] || 0) / total;
      var want = work.materials[keys[i]];
      if (want <= 0) continue;
      if (share <= 0) return 0;
      eff *= Math.pow(share / want, want);
    }
    return eff;
  }

  function build(state, workId, split, mult) {
    var c = C();
    var work = findItem(c, 'works', workId);
    if (!work) return { ok: false, why: 'no such span' };
    if (state.works[workId]) return { ok: false, why: 'already built this age' };
    var spend = workBudget(work, mult);
    if (state.stone < spend) return { ok: false, why: 'stone', need: spend - state.stone };

    var eff = capacityOf(work, split, mult);
    var grade = gradeFor(eff);
    state.stone -= spend;
    state.works[workId] = {
      eff: eff,
      grade: grade.id,
      spend: spend,
      split: { granite: split.granite, heartwood: split.heartwood, moonsteel: split.moonsteel },
    };
    state.lifetime.works++;
    state.lifetime.spans = Math.max(state.lifetime.spans, Object.keys(state.works).length);

    var prev = state.codex[workId];
    if (!prev || grade.min > (prev.min === undefined ? -1 : prev.min)) {
      state.codex[workId] = {
        grade: grade.id,
        eff: eff,
        text: work.codex[grade.id] || work.codex[String(grade.id).charAt(0)] || work.codex.C,
        age: state.age,
        min: grade.min,
      };
    }

    var collapse = grade.id === 'F' || grade.id === 'D' ? 1 : 0;
    pushLog(state, work.name + ': ' + grade.id + ' \u2014 ' + grade.note, 'work');
    return {
      ok: true,
      work: work,
      eff: eff,
      grade: grade,
      spend: spend,
      codex: work.codex[grade.id] || work.codex[String(grade.id).charAt(0)] || work.codex.C,
      collapse: !!collapse,
    };
  }

  /* --------------------------------------------------------------- prestige */

  function allSpansBuilt(state) {
    return C().works.every(function (w) {
      return !!state.works[w.id];
    });
  }

  function runesFrom(state) {
    if (!allSpansBuilt(state)) return 0;
    var good = 0;
    for (var i = 0; i < C().works.length; i++) {
      var built = state.works[C().works[i].id];
      if (built && gradeFor(built.eff).min >= 1) good++;
    }
    return 2 + good;
  }

  function canCross(state) {
    return allSpansBuilt(state);
  }

  function crossBridge(state) {
    if (!canCross(state)) return { ok: false, why: 'the bridge is not across yet' };
    var gain = runesFrom(state);
    var c = C();
    state.runes += gain;
    state.age++;
    state.stone = 0;
    state.totals = { stone: 0 };
    state.apprentices = {};
    state.tools = {};
    state.works = {};
    state.rhythm = 0;
    state.boosh = { mult: 1, time: 0 };
    state.cooldown = 0;
    pushLog(state, 'The keystone is signed. Age ' + state.age + '. ' + pick(c.prestige.lines, state), 'age');
    return { ok: true, gain: gain };
  }

  /* ------------------------------------------------------------------- log */

  function pushLog(state, text, kind) {
    state.log.push({ t: state.t, text: text, kind: kind || 'info' });
    if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
  }

  /* --------------------------------------------------------------- offline */

  function offline(state, seconds) {
    var capped = Math.min(Math.max(0, seconds), OFFLINE_CAP);
    var d = derive(state);
    var dt = capped * OFFLINE_RATE;
    var gains = { seconds: capped, stone: d.stonePerSec * dt };
    addStone(state, gains.stone);
    state.t += capped;
    return gains;
  }

  /* ------------------------------------------------------------------ save */

  function save(state, now) {
    state.lastSave = now || Date.now();
    return JSON.stringify(state);
  }

  function load(raw) {
    var state;
    try {
      state = JSON.parse(raw);
    } catch (e) {
      return null;
    }
    if (!state || typeof state !== 'object' || !state.v) return null;
    var fresh = createState();
    for (var key in fresh) if (state[key] === undefined) state[key] = fresh[key];
    state.totals = state.totals || { stone: 0 };
    state.lifetime = state.lifetime || fresh.lifetime;
    state.boosh = state.boosh || { mult: 1, time: 0 };
    state.v = SAVE_VERSION;
    return state;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  var ENGINE = {
    SAVE_VERSION: SAVE_VERSION,
    DIG_COOLDOWN: DIG_COOLDOWN,
    OFFLINE_CAP: OFFLINE_CAP,
    OFFLINE_RATE: OFFLINE_RATE,
    createState: createState,
    derive: derive,
    strike: strike,
    tick: tick,
    buy: buy,
    canBuy: canBuy,
    priceOf: priceOf,
    dig: dig,
    build: build,
    workBudget: workBudget,
    capacityOf: capacityOf,
    gradeFor: gradeFor,
    findItem: findItem,
    canCross: canCross,
    runesFrom: runesFrom,
    crossBridge: crossBridge,
    allSpansBuilt: allSpansBuilt,
    offline: offline,
    save: save,
    load: load,
    pushLog: pushLog,
    CHECK: {
      rhythmStep: RHYTHM_STEP,
      rhythmDecay: RHYTHM_DECAY,
      rhythmCap: RHYTHM_BASE_CAP,
      autoRate: AUTO_RATE,
      spanStoneBonus: SPAN_STONE_BONUS,
      digCooldown: DIG_COOLDOWN,
      booshChance: BOOSH_CHANCE,
      booshMult: BOOSH_MULT,
      booshTime: BOOSH_TIME,
      offlineCap: OFFLINE_CAP,
      offlineRate: OFFLINE_RATE,
    },
  };

  global.RCE_ENGINE = ENGINE;
  if (typeof module !== 'undefined' && module.exports) module.exports = ENGINE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
