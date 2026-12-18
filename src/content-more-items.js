/* The Bridgewright — the long pack of things you can hire and hold.
 *
 * Three lists, merged into RCE_CONTENT by src/merge-content.js:
 *   apprentices  the top of the ladder, continuing after the Chorus
 *   tools        capped, additive upgrades bought with stone
 *   runes        the cheap, fast layer: something to buy every few seconds
 *
 * The same-bonus rule holds throughout: bonuses of one kind ADD, so a card that
 * says +30% stone is +30% in the ledger, and every cap here is chosen so the
 * whole rack at full level is a working multiplier rather than a broken one.
 *
 * On the apprentice ladder: 3.5e5 stone/sec is the Chorus, and twelve more rungs
 * have to land near 1e9, so each rung is about x2 rate for x2.2 cost. A x7 rate
 * per rung, as the older rungs were spaced, would have finished at 4.8e15.
 */
(function (global) {
  'use strict';

  var MORE_ITEMS = {
    /* ------------------------------------------------------------------ *
     * Twelve more trades. Paid in stone, produce stone per second.
     *
     * cost / rate / what it does all the way up: the payback time creeps up
     * gently, the way the old rungs did, so the last three are goals rather
     * than purchases.
     * ------------------------------------------------------------------ */
    apprentices: [
      {
        id: 'wight',
        name: 'Gravel Wight',
        cost: 4e10,
        rate: 7e5,
        blurb: 'Weighs a barrow by picking it up, and has never once been wrong about the tonnage.',
      },
      {
        id: 'imp',
        name: 'Bellows Imp',
        cost: 9e10,
        rate: 1.4e6,
        blurb: 'Keeps the forge draught up on borrowed lungs, and is paid, fairly, in warm air.',
      },
      {
        id: 'naiad',
        name: 'Culvert Naiad',
        cost: 2e11,
        rate: 2.7e6,
        blurb: 'Sends the stream around the works and takes a close personal interest in every drowned boot.',
      },
      {
        id: 'chalkhound',
        name: 'Chalk Hound',
        cost: 4.5e11,
        rate: 5.2e6,
        blurb: 'Walks the centreline nose-down, and the spans have been straighter since nobody asked it to help.',
      },
      {
        id: 'tollkeeper',
        name: 'Toll Keeper',
        cost: 1e12,
        rate: 1e7,
        blurb: 'Collects one turnip per crossing from nobody at all, and keeps the book immaculate.',
      },
      {
        id: 'vaultmason',
        name: 'Vault Mason',
        cost: 2.2e12,
        rate: 2e7,
        blurb: 'Builds his arches from the middle out and will not speak to a man who starts at the edges.',
      },
      {
        id: 'sumpdiver',
        name: 'Sump Diver',
        cost: 4.8e12,
        rate: 3.9e7,
        blurb: 'Works the flooded cofferdam on one held breath and a professional grudge.',
      },
      {
        id: 'wrangler',
        name: 'Truss Wrangler',
        cost: 1e13,
        rate: 7.6e7,
        blurb: 'Rounds up the loose diagonals at dusk and puts them back where the drawing says they were.',
      },
      {
        id: 'weaver',
        name: 'Moonsteel Weaver',
        cost: 2.3e13,
        rate: 1.5e8,
        blurb: 'Draws cable thin enough to sing and hangs it where the wind can hear it.',
      },
      {
        id: 'riftanchor',
        name: 'Rift Anchor',
        cost: 5e13,
        rate: 2.9e8,
        blurb: 'Holds the far end of the calculation steady, and has not been told what the far end is.',
      },
      {
        id: 'ghost',
        name: 'Architect\u2019s Ghost',
        cost: 1.1e14,
        rate: 5.6e8,
        blurb: 'Redraws your work overnight, prettier every time and never once stronger.',
      },
      {
        id: 'quietmason',
        name: 'The Quiet Mason',
        cost: 2.4e14,
        rate: 1.1e9,
        blurb: 'Says nothing, checks every joint twice, and is the reason any of this is still standing.',
      },
    ],

    /* ------------------------------------------------------------------ *
     * Twelve more things on the rack. Paid in stone, capped levels, additive.
     *
     * The `all` cards are deliberately the smallest numbers on the rack: they
     * multiply the strike, the apprentices and the idle hammer at once, so they
     * are bought for the last few per cent, not for the firehose.
     * ------------------------------------------------------------------ */
    tools: [
      {
        id: 'plumbline',
        name: 'Plumb Line of the Patient',
        cost: 9e4,
        growth: 2.1,
        max: 4,
        mult: { click: 1.2 },
        blurb: 'Gravity is the only surveyor who never lies, and the only one willing to be asked twice.',
      },
      {
        id: 'bellows',
        name: 'Quarry Bellows',
        cost: 2.8e5,
        growth: 2.3,
        max: 4,
        mult: { stone: 1.3 },
        blurb: 'A double draught through the cutting shed, and a great deal of dust with nowhere else to be.',
      },
      {
        id: 'sledge',
        name: 'Two-Handed Sledge',
        cost: 9e5,
        growth: 2.4,
        max: 4,
        mult: { click: 1.3 },
        blurb: 'One hand for the hammer and one for the man who thought he was helping.',
      },
      {
        id: 'sling',
        name: 'Turnip-Toll Sling',
        cost: 3e6,
        growth: 2.4,
        max: 4,
        mult: { auto: 1.4 },
        blurb: 'Slings a block up the face and takes its fee in turnips, which the trolls audit quarterly.',
      },
      {
        id: 'doublebeat',
        name: 'The Double Beat',
        cost: 9e6,
        growth: 2.6,
        max: 3,
        effect: 'rhythm',
        blurb: 'Two blows for every swing the day allows, and the foreman has given up counting them.',
      },
      {
        id: 'counterweight',
        name: 'Counterweight of Regret',
        cost: 2.8e7,
        growth: 2.5,
        max: 4,
        mult: { all: 1.18 },
        blurb: 'Everything you crane out has to come back down somewhere, and it has now been arranged.',
      },
      {
        id: 'roller',
        name: 'Troll-Wrought Roller',
        cost: 8e7,
        growth: 2.4,
        max: 4,
        mult: { stone: 1.35 },
        blurb: 'Granite drums on an oak axle, turned by trolls for one turnip per revolution.',
      },
      {
        id: 'leveller',
        name: 'The Mason\u2019s Level',
        cost: 2.5e8,
        growth: 2.6,
        max: 4,
        mult: { stone: 1.4 },
        blurb: 'A bubble in a glass tube, which is the entire profession if you are honest about it.',
      },
      {
        id: 'tideclock',
        name: 'Tide Clock',
        cost: 8e8,
        growth: 2.5,
        max: 3,
        mult: { all: 1.2 },
        blurb: 'Says when the water will be in the works, has never been wrong, and has never once been thanked.',
      },
      {
        id: 'tensioner',
        name: 'Moonsteel Tensioner',
        cost: 2.5e9,
        growth: 2.7,
        max: 3,
        mult: { click: 1.5 },
        blurb: 'Tightens cold cable by feel, and the feel has been calibrated by a rumour.',
      },
      {
        id: 'hourglass',
        name: 'Hourglass of the Late Shift',
        cost: 1e10,
        growth: 2.8,
        max: 3,
        mult: { auto: 1.6 },
        blurb: 'Runs slow after dark, and nobody has fixed it because the work goes better.',
      },
      {
        id: 'keystonejig',
        name: 'The Keystone Jig',
        cost: 5e10,
        growth: 2.9,
        max: 3,
        mult: { all: 1.25 },
        blurb: 'Holds the last stone at the angle it wants while you argue with the crane.',
      },
    ],

    /* ------------------------------------------------------------------ *
     * Ten runes, carved into the hammer handle. Paid in stone, cheap, quick.
     *
     * These are the every-few-seconds layer, so the numbers are small on
     * purpose: ten runes at full tilt are worth well under x4 of anything
     * between them, and the point of them is the habit, not the arithmetic.
     * ------------------------------------------------------------------ */
    runes: [
      {
        id: 'threetaps',
        name: 'Three Taps on the Anvil',
        cost: 60,
        growth: 1.55,
        max: 4,
        mult: { click: 1.12 },
        blurb: 'Wake the iron before you ask anything of it; iron is a slow riser and a long rememberer.',
      },
      {
        id: 'chalkpocket',
        name: 'Chalk in the Wrong Pocket',
        cost: 150,
        growth: 1.6,
        max: 4,
        mult: { click: 1.1 },
        blurb: 'Mark a line with the wrong hand once a day and the right hand stops arguing.',
      },
      {
        id: 'saltmortar',
        name: 'Salt in the Mortar',
        cost: 380,
        growth: 1.55,
        max: 5,
        mult: { stone: 1.14 },
        blurb: 'A pinch for the damp, a pinch for the Rift, and none at all for the architect.',
      },
      {
        id: 'turnednail',
        name: 'The Turned Nail',
        cost: 950,
        growth: 1.65,
        max: 3,
        mult: { auto: 1.2 },
        blurb: 'Driven point-first to catch bad luck; catch enough of it and the hammer swings itself.',
      },
      {
        id: 'knothandle',
        name: 'Knot in the Handle',
        cost: 2400,
        growth: 1.6,
        max: 3,
        mult: { click: 1.12 },
        blurb: 'One knot, never two, because two knots and the hammer starts to think.',
      },
      {
        id: 'breadbox',
        name: 'Bread in the Toolbox',
        cost: 6000,
        growth: 1.7,
        max: 4,
        mult: { all: 1.08 },
        blurb: 'An old habit with an older reason: a fed toolbox does not go looking for a meal on site.',
      },
      {
        id: 'widdershins',
        name: 'Widdershins Finish',
        cost: 1.5e4,
        growth: 1.6,
        max: 4,
        mult: { stone: 1.12 },
        blurb: 'Smooth the last hand-span the wrong way round; the stone settles quicker and the masons do not ask.',
      },
      {
        id: 'lastwhistle',
        name: 'Whistle at the Last Stone',
        cost: 3.8e4,
        growth: 1.65,
        max: 3,
        mult: { auto: 1.18 },
        blurb: 'Not to call anyone in particular, only to let the day know it was closed properly.',
      },
      {
        id: 'keystonecoin',
        name: 'Coin Under the Keystone',
        cost: 9.5e4,
        growth: 1.7,
        max: 3,
        mult: { all: 1.1 },
        blurb: 'A copper for the bridge to spend on the crossing it has not made yet.',
      },
      {
        id: 'houndhair',
        name: 'A Hair from the Stonehound',
        cost: 2e5,
        growth: 1.75,
        max: 3,
        mult: { stone: 1.15 },
        blurb: 'Kept in the mallet eye, because work left unwatched is work the Rift will have a go at.',
      },
    ],
  };

  global.RCE_MORE_ITEMS = MORE_ITEMS;
  if (typeof module !== 'undefined' && module.exports) module.exports = MORE_ITEMS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
