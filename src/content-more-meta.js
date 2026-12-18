/* The Bridgewright — achievements and the runestone tree.
 *
 * The rest of the content lives in src/content.js. This file is the long tail:
 * thirty things the ledger notices about you, and twelve things you can buy
 * with the runes a signed keystone pays.
 *
 * Achievements pay ADDITIVE bonuses into the global multiplier, the same way the
 * tool cards do, so a card that says "+1.6%" is a "+1.6%" in the ledger and the
 * whole thirty together are worth +47.4% — under half a multiplier, on purpose,
 * because the runes are where the real money is.
 *
 * The tree is built around one opinion: the first minute of a new age should be
 * a burst of buying, not a second apprenticeship in patience.
 */
(function (global) {
  'use strict';

  var MORE_META = {
    /* ------------------------------------------------------------------ *
     * Thirty noticings. Fields: { id, name, text, check: { kind, value }, bonus }
     *
     * kind is one of: strikes, stone, apprentices, tools, spans, spansTotal,
     * age, gradeA, runes, digs, works. Values run from 10 strikes / 50 stone
     * at the thin end to a million stone and five ages at the far end, so the
     * whole first age keeps handing them out.
     * ------------------------------------------------------------------ */
    achievements: [
      /* ---- the arm ---- */
      {
        id: 'ten-good-blows',
        name: 'Ten Good Blows',
        text: 'The mallet has stopped bouncing and the stone has started to expect you. The ditch is now, officially, a project.',
        check: { kind: 'strikes', value: 10 },
        bonus: 0.005,
      },
      {
        id: 'a-callus',
        name: 'A Callus to Be Proud Of',
        text: 'A hundred strikes. There is a shape in your palm now, and it is the exact shape of the handle.',
        check: { kind: 'strikes', value: 100 },
        bonus: 0.006,
      },
      {
        id: 'time-signature',
        name: 'Time, With a Time Signature',
        text: 'A thousand blows and the work has a heartbeat. The apprentices are tapping along, and only one of them is in time.',
        check: { kind: 'strikes', value: 1000 },
        bonus: 0.008,
      },
      {
        id: 'five-thousand-blows',
        name: 'Five Thousand, Give or Take',
        text: 'Five thousand strikes from one arm and one grudge. The surveyor has stopped asking how you are and started asking about your hand.',
        check: { kind: 'strikes', value: 5000 },
        bonus: 0.012,
      },
      {
        id: 'handle-is-warm',
        name: 'The Handle Runs Warm',
        text: 'Ten thousand blows and the mallet no longer feels like wood. Nobody will say what it feels like, and the smith has stopped touching it.',
        check: { kind: 'strikes', value: 10000 },
        bonus: 0.016,
      },

      /* ---- the yard ---- */
      {
        id: 'fifty-in-the-yard',
        name: 'Fifty in the Yard',
        text: 'Fifty stone out of a ditch and sheer stubbornness. The quarry has been told to expect you and has put the kettle on out of fear.',
        check: { kind: 'stone', value: 50 },
        bonus: 0.005,
      },
      {
        id: 'a-delivery',
        name: 'A Delivery, Not a Favour',
        text: 'Five thousand stone through the books. The carter takes your order seriously now and your credit personally.',
        check: { kind: 'stone', value: 5000 },
        bonus: 0.01,
      },
      {
        id: 'heap-has-a-survey',
        name: 'The Heap Has a Survey',
        text: 'Two hundred thousand stone banked. Somebody measured the pile, and the pile has not forgiven them.',
        check: { kind: 'stone', value: 200000 },
        bonus: 0.02,
      },
      {
        id: 'a-million-banked',
        name: 'A Million, Banked',
        text: 'A million stone. The ledger has stopped counting it and started describing it: long, grey, and entirely yours.',
        check: { kind: 'stone', value: 1000000 },
        bonus: 0.03,
      },

      /* ---- the crew ---- */
      {
        id: 'not-alone',
        name: 'Not Alone',
        text: 'One apprentice, one bucket, one opinion. Two of those turned out to be useful, and the bucket is not one of them.',
        check: { kind: 'apprentices', value: 1 },
        bonus: 0.006,
      },
      {
        id: 'a-proper-crew',
        name: 'A Proper Crew',
        text: 'Three trades on the books. There is a rota now, a queue at the water barrel, and a persistent rumour about a kettle.',
        check: { kind: 'apprentices', value: 3 },
        bonus: 0.012,
      },
      {
        id: 'five-trades-toll',
        name: 'Five Trades and a Toll',
        text: 'Five trades on one site. The wyvern has claimed a tower, the trolls have claimed the toll, and the golem has quietly become part of the abutment.',
        check: { kind: 'apprentices', value: 5 },
        bonus: 0.02,
      },

      /* ---- the rack ---- */
      {
        id: 'the-right-object',
        name: 'The Right Object',
        text: 'One tool, chosen on purpose, on a rack rather than in a pile. Half of engineering is having the correct object to hand.',
        check: { kind: 'tools', value: 1 },
        bonus: 0.005,
      },
      {
        id: 'sharpened-and-smug',
        name: 'Sharpened and Smug',
        text: 'Six tools on the rack, and the rack has a label, and the label has a load rating.',
        check: { kind: 'tools', value: 6 },
        bonus: 0.016,
      },

      /* ---- the crossing ---- */
      {
        id: 'it-holds',
        name: 'It Holds',
        text: 'One span up and the far bank is closer by a measured, argued-over amount. The cart crossed and the ditch stayed a ditch.',
        check: { kind: 'spans', value: 1 },
        bonus: 0.008,
      },
      {
        id: 'three-in-a-row',
        name: 'Three in a Row',
        text: 'Three spans standing at once. The bridge has a direction now, which is more than the drawings had.',
        check: { kind: 'spans', value: 3 },
        bonus: 0.012,
      },
      {
        id: 'halfway-is-a-place',
        name: 'Halfway Is a Place',
        text: 'Six spans across. Halfway is not a number in a ledger; it is somewhere you can stand, with a view and a handrail you would not lean on.',
        check: { kind: 'spans', value: 6 },
        bonus: 0.017,
      },
      {
        id: 'one-short',
        name: 'One Short, Deliberately',
        text: 'Nine spans raised. The tenth is a question of money and nerve, and you have quietly settled both without telling anyone.',
        check: { kind: 'spans', value: 9 },
        bonus: 0.026,
      },
      {
        id: 'a-bridgeworth',
        name: 'A Bridgeworth of Spans',
        text: 'Fifteen spans ever raised. Every one of them was somebody\u2019s first day, and the keystone knows exactly how many hands are inside it.',
        check: { kind: 'spansTotal', value: 15 },
        bonus: 0.015,
      },
      {
        id: 'the-long-bridge',
        name: 'The Long Bridge',
        text: 'Forty spans across the ages. From the far shore it has stopped looking like a bridge and started looking like the way the world is joined.',
        check: { kind: 'spansTotal', value: 40 },
        bonus: 0.028,
      },

      /* ---- the ages ---- */
      {
        id: 'second-age',
        name: 'Second Age',
        text: 'The mallet passes to the next pair of hands, heavier and warmer than it was. You have done this once. The stone has done it forever.',
        check: { kind: 'age', value: 2 },
        bonus: 0.008,
      },
      {
        id: 'third-age',
        name: 'Third Age',
        text: 'Three ages in and the apprentices have learned the shape of the work. They will teach it badly, which is how it spread in the first place.',
        check: { kind: 'age', value: 3 },
        bonus: 0.013,
      },
      {
        id: 'fifth-age',
        name: 'Fifth Age',
        text: 'Five keystones signed. The Rift is still there, still unimpressed, and still the only reason any of this matters.',
        check: { kind: 'age', value: 5 },
        bonus: 0.028,
      },

      /* ---- the grades ---- */
      {
        id: 'judged-a-twice',
        name: 'Judged A, Twice',
        text: 'Two spans graded A and the examiner has stopped clearing his throat before writing your name. Good luck going back to a B now.',
        check: { kind: 'gradeA', value: 2 },
        bonus: 0.018,
      },
      {
        id: 'a-habit',
        name: 'A Habit of Excellence',
        text: 'Ten spans at A or better. At this point a B reads like an insult and a C reads like an obituary.',
        check: { kind: 'gradeA', value: 10 },
        bonus: 0.032,
      },

      /* ---- the runes ---- */
      {
        id: 'two-runes-warm',
        name: 'Two Runes, Warm',
        text: 'Two runestones in the pouch. They are warm, they hum when you walk, and they are not a load-bearing material however much you want them to be.',
        check: { kind: 'runes', value: 2 },
        bonus: 0.006,
      },
      {
        id: 'the-full-twelve',
        name: 'The Full Twelve',
        text: 'Twelve runestones held at once. The pouch has a strap now, and the strap has a working load and a safety factor.',
        check: { kind: 'runes', value: 12 },
        bonus: 0.034,
      },

      /* ---- the dog ---- */
      {
        id: 'paddy-has-dug',
        name: 'Paddy Has Been Digging',
        text: 'Five holes, all in the wrong place, and one of them produced a fist of moonstone. Paddy has taken the credit in a series of barks.',
        check: { kind: 'digs', value: 5 },
        bonus: 0.006,
      },
      {
        id: 'the-dog-is-the-programme',
        name: 'The Dog Is the Programme',
        text: 'Twenty digs. Paddy has got more out of that spoil heap than the night shift, and is insufferable about it at meals.',
        check: { kind: 'digs', value: 20 },
        bonus: 0.016,
      },

      /* ---- the whole drawing ---- */
      {
        id: 'all-ten-one-age',
        name: 'All Ten, One Age',
        text: 'Every span on the drawing, standing, before the age turned over. The sixteenth is still not to be discussed.',
        check: { kind: 'works', value: 1 },
        bonus: 0.036,
      },
    ],

    /* ------------------------------------------------------------------ *
     * Twelve runestone nodes. Fields:
     *   { id, name, cost, max, effect: { kind, value, target? }, blurb }
     *
     * A crossing pays 2 to 12 runes and they are never lost, so the ladder runs
     * from a single rune for the first useful purchase to thirty for the last
     * one. Every node here exists to make the opening minute of an age busy:
     * stone already in the yard, staff already hired, prices already argued
     * down, and one goblin with a clipboard who never stops buying.
     * ------------------------------------------------------------------ */
    meta: [
      {
        id: 'yard-levy',
        name: 'A Levy on the Yard',
        cost: 1,
        max: 5,
        effect: { kind: 'startStone', value: 300 },
        blurb:
          'Three hundred stone already in the yard per level, before you lift the mallet. A new age should open with a queue at the counter, not with a long walk to the quarry.',
      },
      {
        id: 'goblin-first',
        name: 'A Goblin, Pre-Hired',
        cost: 2,
        max: 4,
        effect: { kind: 'startApprentice', target: 'goblin', value: 1 },
        blurb:
          'One moss goblin is already under a block when the age begins, one per level. Cheaper than the guild, and no argument about whose bucket it is.',
      },
      {
        id: 'dwarf-kit',
        name: 'The Kit Comes With a Dwarf',
        cost: 4,
        max: 3,
        effect: { kind: 'startApprentice', target: 'dwarf', value: 1 },
        blurb:
          'A dwarf apprentice turns up with the tools and an opinion about mortar, one of each per level. The opinion is free. The dwarf is nearly.',
      },
      {
        id: 'rhythm-line',
        name: 'A Longer Rhythm',
        cost: 5,
        max: 4,
        effect: { kind: 'rhythmCap', value: 0.15 },
        blurb:
          'Raises the rhythm ceiling a notch per level, so the hammering keeps its time instead of forgetting what it was doing. Every age then opens with more hammer and less throat-clearing.',
      },
      {
        id: 'load-paths',
        name: 'Load Paths in the Ledger',
        cost: 6,
        max: 4,
        effect: { kind: 'multAll', value: 0.08 },
        blurb:
          'Eight per cent onto everything, per level, from the first strike of every age. Somebody has finally drawn the arrows on the drawing, and the stone has agreed to follow them.',
      },
      {
        id: 'granite-credit',
        name: 'Granite Credit',
        cost: 8,
        max: 3,
        effect: { kind: 'startStone', value: 2500 },
        blurb:
          'Two and a half thousand stone on the books at the start of each age, per level. Spend the opening minute as though the quarry owed it to you, because on this arrangement it does.',
      },
      {
        id: 'paddy-hurry',
        name: 'Paddy Knows a Short Way',
        cost: 10,
        max: 3,
        effect: { kind: 'digSpeed', value: 0.15 },
        blurb:
          'Fifteen per cent off the digging cooldown per level. The dog has found a route behind the spoil heap that gets him back sooner, and will not say where it is.',
      },
      {
        id: 'clipboard',
        name: 'The Clipboard Goblin',
        cost: 12,
        max: 1,
        effect: { kind: 'autoBuy', value: 1 },
        blurb:
          'Buys the cheapest thing you can afford, on its own, for as long as the age lasts. It will buy badly. It will also still be buying while you read the architect\u2019s second letter.',
      },
      {
        id: 'scribe-at-dawn',
        name: 'A Scribe at Dawn',
        cost: 16,
        max: 2,
        effect: { kind: 'startApprentice', target: 'scribe', value: 1 },
        blurb:
          'A rune scribe is already etching when the age opens, one per level, so the load path is written down before anyone has had breakfast. The first minutes become a shopping trip.',
      },
      {
        id: 'trade-terms',
        name: 'Trade Terms',
        cost: 18,
        max: 3,
        effect: { kind: 'discount', value: 0.03 },
        blurb:
          'Three per cent off every price in the quarry, per level, age after age. The apprentice who negotiated it is insufferable and, irritatingly, correct about the quantities.',
      },
      {
        id: 'kickback-clause',
        name: 'Kickback Clause',
        cost: 22,
        max: 3,
        effect: { kind: 'spanBonus', value: 0.03 },
        blurb:
          'Every finished span pays the quarry a little more, per level, on top of the usual quarter. The Rift still takes the stone; the yard simply notices less of it going.',
      },
      {
        id: 'signing-hand',
        name: 'The Signing Hand',
        cost: 30,
        max: 2,
        effect: { kind: 'multAll', value: 0.12 },
        blurb:
          'Twelve per cent onto everything, per level: same hand, same ledger, considerably heavier signature. The last purchase in the tree, and the one the keystone remembers.',
      },
    ],
  };

  global.RCE_MORE_META = MORE_META;
  if (typeof module !== 'undefined' && module.exports) module.exports = MORE_META;
})(typeof globalThis !== 'undefined' ? globalThis : this);
