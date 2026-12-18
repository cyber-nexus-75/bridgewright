/* The Bridgewright — content.
 *
 * A fantasy clicker. The engine (src/engine.js) knows only numbers; every name,
 * whisper, codex entry and joke lives here.
 *
 * Dedicated to Matt, a real civil engineer. The truss is a pun, the dog is
 * named after his, and the sixteenth span is not to be discussed.
 */
(function (global) {
  'use strict';

  var CONTENT = {
    title: 'The Bridgewright',
    subtitle: 'raise a bridge across the Rift, one span at a time',
    dedication:
      'For Matt, a real civil engineer. Truss me, it holds. \u2014 and for Paddy, who supervised.',

    /* ------------------------------------------------------------------ *
     * What you can hire. Paid in stone, produces stone per second.
     * ------------------------------------------------------------------ */
    apprentices: [
      {
        id: 'goblin',
        name: 'Moss Goblin',
        cost: 20,
        growth: 1.16,
        rate: 0.4,
        blurb: 'Carries one stone at a time and complains about the weight of it.',
      },
      {
        id: 'dwarf',
        name: 'Dwarf Apprentice',
        cost: 300,
        growth: 1.16,
        rate: 3,
        blurb: 'Has opinions about the mortar. Will share them, at length, at dawn.',
      },
      {
        id: 'troll',
        name: 'Troll Hauler',
        cost: 5000,
        growth: 1.15,
        rate: 22,
        blurb: 'Moves a cart of granite by leaning on it. Charges a toll in turnips.',
      },
      {
        id: 'golem',
        name: 'Clay Golem',
        cost: 8e4,
        growth: 1.15,
        rate: 150,
        blurb: 'Never tires, never argues, and slowly becomes part of the abutment.',
      },
      {
        id: 'wyvern',
        name: 'Wyvern Crane',
        cost: 1.5e6,
        growth: 1.14,
        rate: 1000,
        blurb: 'Flies the span into place. Requires a very large hat for the droppings.',
      },
      {
        id: 'scribe',
        name: 'Rune Scribe',
        cost: 2.5e7,
        growth: 1.13,
        rate: 7000,
        blurb: 'Etches the load paths into the stone so the stone remembers them.',
      },
      {
        id: 'starforge',
        name: 'Star-Forge Smith',
        cost: 5e8,
        growth: 1.13,
        rate: 5e4,
        blurb: 'Folds moonlight into a pin. The pin holds a kingdom up.',
      },
      {
        id: 'chorus',
        name: 'Chorus of the Deep',
        cost: 1e10,
        growth: 1.12,
        rate: 3.5e5,
        blurb: 'Sings the granite into place. Nobody knows how. Nobody asks twice.',
      },
    ],

    /* ------------------------------------------------------------------ *
     * Tools. Paid in stone, capped levels. Same-kind bonuses ADD.
     * ------------------------------------------------------------------ */
    tools: [
      {
        id: 'mallet',
        name: 'Iron Mallet',
        cost: 25,
        growth: 2.2,
        max: 6,
        mult: { click: 1.6 },
        blurb: 'Strike the stone. The stone agrees to be a block.',
      },
      {
        id: 'gloves',
        name: 'Quarry Gloves',
        cost: 400,
        growth: 2.4,
        max: 5,
        mult: { click: 1.5 },
        blurb: 'No blisters, no excuses, and a grip that can read a chisel.',
      },
      {
        id: 'chisel',
        name: 'Mason\u2019s Chisel',
        cost: 150,
        growth: 2.2,
        max: 5,
        mult: { stone: 1.4 },
        blurb: 'Every cut is a decision. Every decision is a corner you will regret.',
      },
      {
        id: 'runehead',
        name: 'Rune-Etched Head',
        cost: 3e4,
        growth: 2.5,
        max: 5,
        mult: { stone: 1.4 },
        blurb: 'The mallet hums. The apprentices pretend not to hear it.',
      },
      {
        id: 'rhythm',
        name: 'Rhythm of the Hammer',
        cost: 1200,
        growth: 2.6,
        max: 4,
        effect: 'rhythm',
        blurb: 'Strike, strike, strike. The work develops a heartbeat and the day goes faster.',
      },
      {
        id: 'autohammer',
        name: 'Apprentice\u2019s Auto-Hammer',
        cost: 2500,
        growth: 2.4,
        max: 5,
        mult: { auto: 1.5 },
        blurb: 'A goblin with a mallet, on a rope, on a schedule. Reliable, somehow.',
      },
      {
        id: 'booshrune',
        name: 'The BOOSH Rune',
        cost: 6e5,
        growth: 2.8,
        max: 4,
        mult: { all: 1.15 },
        blurb: 'A rune of sudden enthusiasm. Carved by someone who shouted it once and meant it.',
      },
      {
        id: 'truss',
        name: '\u201CTruss Me\u201D Carving',
        cost: 4e7,
        growth: 3.0,
        max: 5,
        mult: { all: 1.2 },
        blurb: 'Three words gouged into the keystone. The bridge reads them every night.',
      },
    ],

    /* ------------------------------------------------------------------ *
    /* ------------------------------------------------------------------ *
     * The great works: one span of the bridge each. Paid in stone, which is
     * the only thing the Rift accepts.
     *
     * materials: what the span wants, as fractions of the budget.
     * surcharge: how far past the drawing the real world sits (troll loads,
     *           wind, tide, war). A perfect split at 100% of the drawing
     *           grades a B; the money is in the decision, not the dice.
     * ------------------------------------------------------------------ */
    works: [
      {
        id: 'plank',
        name: 'The First Plank',
        cost: 3.8e3,
        surcharge: 1.05,
        span: '3 m over a drainage ditch',
        materials: { granite: 0.5, heartwood: 0.3, moonsteel: 0.2 },
        survey: 'A ditch. The cart needs to get over it. That is the entire brief.',
        codex: {
          A: 'Three metres, two bearers and a deck you could dance on. It held on the first try and I have been suspicious of good luck ever since.',
          B: 'It works. There is a knot in the far bearer where the far bearer should not have a knot, and I will be thinking about that knot all winter.',
          C: 'A plank. It is a plank. The cart goes over it and the ditch stays a ditch. Everyone is satisfied and nobody is proud.',
          F: 'The plank went in the ditch. We are calling it a drainage improvement and moving on briskly.',
        },
      },
      {
        id: 'toll',
        name: 'The Trolls\u2019 Toll',
        cost: 1.35e4,
        surcharge: 1.1,
        span: '14 m, one troll',
        materials: { granite: 0.4, heartwood: 0.45, moonsteel: 0.15 },
        survey: 'The trolls will let you build if they may charge a toll. The trolls are load-bearing.',
        codex: {
          A: 'Heartwood, tied and braced, and a toll booth the size of a shed. The trolls charge a turnip and the queue pays it happily. That is a working bridge: people choose it.',
          B: 'It holds a troll. That was the requirement and it is met, and the far bank has started to sag in a way that suggests a second troll.',
          C: 'Timber over stone, stone over timber, and a lot of rope doing the job a bracket should be doing. The trolls have noticed.',
          F: 'The troll went through it. The troll is fine. The bridge is a rumour. The toll has been refunded, in writing, by a very embarrassed mason.',
        },
      },
      {
        id: 'aqueduct',
        name: 'The Drowned Aqueduct',
        cost: 3.8e4,
        surcharge: 1.12,
        span: '90 m, ten arches',
        materials: { granite: 0.65, heartwood: 0.2, moonsteel: 0.15 },
        survey: 'Water has to cross a valley twice: once in the channel and once in the air.',
        codex: {
          A: 'Ten arches and a channel of clean cold water arriving where it was promised. The valley below stays damp and ungrateful. This is what infrastructure is for.',
          B: 'Dry, sound, and slightly too heavy in the middle arch. It will stand a century and be replaced by a bigger one in eighty years, which is normal.',
          C: 'It leaks. Not much. But an aqueduct that leaks is an aqueduct with a committee.',
          F: 'The aqueduct is now also the river. Somebody has put a fish in it. The fish looks happier than I am.',
        },
      },
      {
        id: 'bonerib',
        name: 'Bone-Rib Viaduct',
        cost: 1.05e5,
        surcharge: 1.15,
        span: '200 m across a barrow',
        materials: { granite: 0.35, heartwood: 0.2, moonsteel: 0.45 },
        survey: 'The barrow does not permit piers. The barrow does not permit much at all.',
        codex: {
          A: 'Moonsteel ribs flung across a grave-field, anchored where the old ones said not to anchor. It rings when the wind comes. The ringing is in tune. I have no notes.',
          B: 'Good ribs, honest anchors, and one joint that is doing twice the work of its neighbours for reasons it cannot explain.',
          C: 'It is a viaduct in the way a fence is a wall. The dead beneath it are tolerant and the moonsteel is thin.',
          F: 'It collapsed in the shape of a spine. I am told this is a coincidence. I am told this by a man who is running away.',
        },
      },
      {
        id: 'hollow',
        name: 'The Hollow Span',
        cost: 3e5,
        surcharge: 1.2,
        span: '260 m, nothing below',
        materials: { granite: 0.25, heartwood: 0.45, moonsteel: 0.3 },
        survey: 'No bottom. The Rift has no bottom. Build accordingly, and do not look down for too long.',
        codex: {
          A: 'Six hundred tonnes of heartwood and granite hanging over a hole with no floor, and not one tributor complained. The maths is right, the shapes are strange, and both of those are compliments.',
          B: 'It stands over nothing and holds itself with a confidence I do not entirely share. The hangers are doing their best.',
          C: 'The span is hollow in the way that a promise is hollow: entirely, and only until somebody leans on it.',
          F: 'It is gone. Not fallen \u2014 gone. The Rift took it in one piece and gave back a long echo, which I have been told is the toll.',
        },
      },
      {
        id: 'lantern',
        name: 'Lantern Bridge of Sighs',
        cost: 8.2e5,
        surcharge: 1.22,
        span: '120 m, lit the whole way',
        materials: { granite: 0.3, heartwood: 0.35, moonsteel: 0.35 },
        survey: 'It must be walkable at night, in fog, by people who are grieving. Light is a structural material here.',
        codex: {
          A: 'Three hundred lanterns, a deck that meets you kindly, and a rail at exactly the height a hand goes to. Nobody will ever call this engineering. It is the best thing on the water.',
          B: 'It holds, it glows, and the fog collects in the middle like it has been invited. Lights need relighting. They will be relit.',
          C: 'Structurally adequate and emotionally a corridor. The lanterns stop two thirds of the way across, which is a decision somebody made on a budget.',
          F: 'The lanterns went in the river and the bridge went after them. At night you can still see it glowing, disassembled, under the water. People find that worse than a plain collapse.',
        },
      },
      {
        id: 'coldiron',
        name: 'The Cold Iron Crossing',
        cost: 2.2e6,
        surcharge: 1.28,
        span: '340 m, four towers',
        materials: { granite: 0.2, heartwood: 0.2, moonsteel: 0.6 },
        survey: 'Iron from the north, cold as a debt. It must not move. Nothing about this place wants it to stay still.',
        codex: {
          A: 'Cold iron, tensioned honest, four towers leaning exactly as far as they are allowed to. In a hundred years this will still be the shortest way across the Rift.',
          B: 'Sound span, sour one cable. The sour one sings flat in the night and the toll-collectors have started calling it the ghost.',
          C: 'Everything is at its limit and every limit was chosen by the cheapest bidder in the coldest week of the year.',
          F: 'The iron sheared, all of it, evenly, which is worse than unevenly. The smith has left a note. The note is one word and it is unprintable.',
        },
      },
      {
        id: 'wyrm',
        name: 'Wyrmback Crossing',
        cost: 6.8e6,
        surcharge: 1.3,
        span: '500 m, under a dragon road',
        materials: { granite: 0.15, heartwood: 0.25, moonsteel: 0.6 },
        survey: 'The wyverns fly this valley at speed. Your bridge must survive being flown past, repeatedly, by something enormous.',
        codex: {
          A: 'A ribbon of moonsteel that takes the wing-wash of a hunting wyvern and answers with a hum instead of a wobble. The dragons use it as a landmark. They have started calling it the small bridge, which is how you know it is good.',
          B: 'It stands the fly-pasts and hates them. The deck walks a hand-width sideways and comes back, which is correct and alarming.',
          C: 'The cable stays are doing a job they were not asked to do, and the wind has begun to notice this.',
          F: 'A wyvern landed on it. Not attacked it. Landed on it, casually, to rest, and the whole crossing folded like a dropped scroll. Nobody blames the dragon. Everybody blames me.',
        },
      },
      {
        id: 'sixteen',
        name: 'The Sixteenth Span',
        cost: 2e7,
        surcharge: 1.35,
        span: 'A number nobody agrees on',
        materials: { granite: 0.34, heartwood: 0.33, moonsteel: 0.33 },
        survey: 'When they counted the spans there were sixteen. When they counted again there were fifteen. Build it anyway.',
        codex: {
          A: 'Balanced in every direction, because a span that refuses to be counted should at least refuse to be argued with. It is beautiful. It is also, on some drawings, not there.',
          B: 'It holds. The ledger says sixteen, the survey says fifteen, and the masons have stopped writing it down at all.',
          C: 'It exists when you look at it. I have chosen, professionally, to look at it.',
          F: 'There is no sixteenth span. There has never been a sixteenth span. Please stop asking about the sixteenth span.',
        },
      },
      {
        id: 'farshore',
        name: 'The Far Shore',
        cost: 5.6e7,
        surcharge: 1.4,
        span: 'the last metre',
        materials: { granite: 0.3, heartwood: 0.3, moonsteel: 0.4 },
        survey: 'The Rift ends here. The bridge ends here. After this, the world is the other side.',
        codex: {
          A: 'The keystone went in at dawn and the whole bridge went quiet, all of it, the way a hall goes quiet when the last guest arrives. It holds. It will hold after we are all rubble. That is the job.',
          B: 'It touches the far shore and the far shore, after some discussion, accepts it. Slight step at the joint. Nobody who crosses will ever be annoyed by it, and I will be annoyed by it forever.',
          C: 'It reaches. It is a hand held out rather than a handshake, but it reaches, and the other side is now a place you can walk to.',
          F: 'The last span fell into the Rift at the moment of closing, in front of everyone, including the stonehound, who howled. We start again in the morning. That is also the job.',
        },
      },
    ],

    grades: [
      { id: 'A+', min: 1.25, bonus: 0.15, note: 'sound, and worth looking at' },
      { id: 'A', min: 1.0, bonus: 0.1, note: 'it holds, comfortably' },
      { id: 'B', min: 0.85, bonus: 0.06, note: 'it holds, with a note in the ledger' },
      { id: 'C', min: 0.7, bonus: 0.03, note: 'it holds. that is all it does' },
      { id: 'D', min: 0.5, bonus: 0.01, note: 'it sags where everyone can see' },
      { id: 'F', min: 0, bonus: 0, note: 'it does not hold' },
    ],

    /* Paddy, the stonehound. */
    paddy: {
      name: 'Paddy',
      lines: [
        'Paddy has dug up a cache of moonstone and is sitting on it, pleased.',
        'Paddy has brought you a stick. It is load-bearing.',
        'Paddy has walked the whole span and reported back by wagging.',
        'Paddy has found something old in the Rift and will not give it back.',
        'Paddy has slept through the collapse. Paddy sleeps through everything.',
        'Paddy has signed the drawing. It is a paw print. It is countersigned.',
        'Paddy does not care about the deadline. Paddy is right not to care.',
        'Paddy has inspected the abutment and found it delicious.',
      ],
      digs: [
        'Paddy digs. Paddy finds a fist of moonstone and a very old bolt.',
        'Paddy digs. Paddy finds the ledger of a bridgewright who came before, and eats the corner of it.',
        'Paddy digs. Paddy finds a rune that hums when he barks at it.',
        'Paddy digs. Paddy finds nothing, and presents it with enormous pride.',
      ],
    },

    /* Whispers around the camp. */
    whispers: [
      'A whisper: \u201Ctruss me, it holds.\u201D Nobody admits to saying it.',
      'A whisper: \u201CBOOSH.\u201D The rune goes warm and the apprentices pretend not to notice.',
      'A whisper: someone has carved sixteen notches into the last plank. There are fifteen spans.',
      'A whisper: an architect has arrived with a drawing of a bridge that cannot exist. He is very confident.',
      'A whisper: the smith says the moonsteel rings flat on Thursdays. The smith says everything rings flat on Thursdays.',
      'A whisper: the trolls have raised the toll again. The toll is still one turnip.',
      'A whisper: a stonehound has been seen asleep on the keystone. Work has stopped. Nobody will move him.',
      'A whisper: the old bridgewright left a note. It says \u201Cpeace, love and bridges\u201D and nothing else.',
      'A whisper: the Chorus sang a load path into the granite and the granite has not stopped humming.',
      'A whisper: \u201Cwe do not talk about the eleventh span.\u201D There is no eleventh span.',
      'A whisper: the wyverns have started using the towers as a windbreak, which is either an honour or a load case.',
      'A whisper: the ditch from the first job has been named after you. The ditch is grateful.',
    ],

    /* Passing the mallet: the reset. */
    prestige: {
      name: 'Cross to the Far Shore',
      blurb:
        'The bridge is finished. Sign the keystone, hand the mallet to whoever comes next, and begin again with the runes you have earned.',
      bonusPerRunestone: 0.08,
      lines: [
        'The mallet is heavier than it was. It is also warmer.',
        'Whoever comes next will be better and will not know why.',
        'The apprentices have learned the shape of the work and will teach it badly.',
        'The Rift is still there. That was never the point of the bridge.',
      ],
    },

    hints: {
      click: 'Strike the stone. Every strike is a block, and blocks are the whole game.',
      rhythm: 'Keep striking. The work develops a rhythm, and a rhythm is worth more than a hammer.',
      firstApprentice: 'Apprentices carry stone while you rest. That is what they are for.',
      firstWork: 'You have stone banked. Build a span. The bridge has to get across.',
      farShore: 'Every span is one step. The Far Shore ends the season and pays in runes.',
      offline: 'The apprentices worked while you were away. They have left the ledger open for you.',
    },
  };

  global.RCE_CONTENT = CONTENT;
  if (typeof module !== 'undefined' && module.exports) module.exports = CONTENT;
})(typeof globalThis !== 'undefined' ? globalThis : this);
