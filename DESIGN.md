# The Bridgewright — design

> A rift took the middle out of the world. One crossing, ten spans, and a
> mallet. You are the last bridgewright, and the ledger grades everything.

## The ask, and what it changed

The first attempt at a game for this engineer was a channel sim: grow an
audience, grade bridges on camera. It answered the wrong question. What was
wanted was a **fantasy game he would want to play** — one that needs clicking the
way a clicker does — with his fingerprints on it rather than his job.

So: a fantasy clicker. The engineering is the *world*, not the subject. You are
not playing a YouTuber; you are playing the last person who knows why a thing
stands up, in a place where standing up is the only thing between a kingdom and
a hole.

## The clicker is the engine, so the click had to matter

Most idle games make clicking vestigial within ten minutes: the button is a
formality and the numbers grow on their own. Three decisions keep the strike
honest here:

1. **Rhythm.** Every blow adds to a rhythm bar; the bar caps at x1.5 by default
   (x2.5 with the tool that raises it) and bleeds off in about two seconds of
   not clicking. Clicking hard is worth more than twice as much as clicking
   occasionally, and it *feels* like hammering rather than like tapping a form.
2. **Strikes are defined against production, not instead of it.** A strike is
   one block plus its rhythm, times the click bonuses, times everything. It never
   multiplies itself, so it cannot detonate the economy — the lesson from the
   previous build, where click power derived from view multipliers and the whole
   game finished in ninety seconds.
3. **Apprentices carry, they do not replace.** Idle output is the floor; the
   rhythm is the ceiling. A player who reads for two minutes comes back to a
   quarry still working, which is the whole contract of the genre.

## One currency, and why the second one was deleted

The first draft had stone (clicked) and moonstone (produced by moonwells built
with stone), with spans paid in moonstone. It was a two-layer ladder like most
incremental games, and it failed twice in the same way: the moonstone curve
decided the pacing, and the pacing was wrong in both directions — three spans in
thirty minutes, or all ten in twelve, depending on whether the wells compounded.
Every fix was a fix to the *second* currency.

Deleting it fixed everything. **Stone is clicked, stone is spent, spans cost
stone.** The moonstone survives as a *material* — one of the three things a span
is made of — which is where the fiction wanted it anyway: rare, structural, and
not a resource you farm.

What took its place is a single feedback loop: **each span you finish gives the
quarry +25%** on top of its grade bonus. That is enough to make the ten spans
feel like an avalanche without a second economy to balance, and it means the
player's progress is legible in one number.

## A span is a product, not a sum

```
capacity = budget / surcharge × Π (share_i / want_i) ^ want_i
```

- **A product**, because a sum lets you buy your way out of a bad mix. Starve the
  granite and the product is zero: the span has no capacity, whatever you spent.
- **The survey is printed on the card.** The interesting decision is not guessing
  the mix, it is the **budget**: the surcharge (trolls, wing-wash, war) always
  sits above the drawing, so matching the survey at 100% of the drawing grades a
  B, and whether to spend 1.15× for an A is a real trade against the next span.
- **Deterministic.** No dice anywhere, so a player can plan, and a test can
  assert that the survey at the surcharge is exactly 1.000 and grades an A.

Grades pay +15% / +10% / +6% / +3% / +1% / 0 to everything, permanently, for the
age. A ruin still counts as a span — the stone is gone and the bridge is longer —
it just earns nothing, which is the honest version of "the collapse video does
numbers".

## Crossing is paid by quality, not by speed

`runestones = 2 + (spans graded A or better)`, each worth +8% forever. Ten spans
therefore pay between 2 and 12 runestones, and the difference is entirely whether
you spent enough to build them well. That makes the reset a *judgement on your
engineering* rather than on your patience, which is the only prestige currency
this theme could have.

## The numbers

Measured with `tools/playtest.js` (cheapest purchase every half second, saving
for the next span, striking only for two minutes):

| | |
|---|---|
| first span | 1.6 min |
| five spans | 6.5 min |
| ten spans / far shore | 11.1 min |
| ages 2 to 10 | 5.0, 4.0, 4.0, 4.3, 4.5, 4.5, 5.0, 5.5, 5.7 min |

The firehose was audited separately, with `tools/cadence.js` counting *every*
purchase and every pause, because "lots of upgrades" is a claim about gaps and not
about card count:

| | before the packs | after |
|---|---|---|
| purchasable cards | 16 | 62 (+30 rites, +12 tree nodes) |
| purchases in 20 minutes | ~40 | 748 |
| minutes with nothing affordable | 12 of 20 | **0 of 20** |
| longest drought | 43.5 s | 34 s |

Every one of the remaining pauses ends on a span purchase, which means the shop
never ran dry — the bot was saving. That distinction is the whole point: a drought
that ends because you finished something is a goal; a drought that ends because
you finally afforded *anything* is a wall.

The cost ladder was set from the measured income curve rather than invented: each
span costs roughly two minutes of what the quarry was producing at the point it
was expected to be affordable. Age one is deliberately long, because age one is
the only time the crossing is unknown.

## The Rift had to widen

Wiring the rune rack into the ledger — it had been bought and *displayed* but never
summed, a bug the items pack found — exposed a balance failure that the old, quieter
numbers had been hiding: with runes finally multiplying, a crossing paid about 2.5x
income while the span ladder stayed a fixed list of stone prices. The measured
result was **seventeen crossings in thirty-nine minutes**, ages collapsing to ninety
seconds, the entire bridge reduced to pocket change by age five. Fast is the brief;
degenerate is not.

So the Rift widens: every crossing multiplies the concrete each span asks for by
**2.6**, threaded through `workBudget` so the budget slider, the card price and the
raise check all price the same wall. 2.6 against ~2.5 of rune income per crossing is
deliberately a hair above parity, which is why the ages converge on five minutes and
then *very* slowly lengthen instead of shrinking to nothing. Age one is untouched
(`riftFactor` is 1), so the drawing still matches the ladder a player learns.

## Why the tree lives on runestones, not on a second currency

Twice during this build a moonstone currency was added — a mid-prestige grind
layer between stone and runestones — and twice it was deleted, both times for the
same measured reason: it slowed the first ten minutes without adding a decision.
The gap between "I cannot afford the next span" and "I have crossed and I am
buying a seed" was better filled by *volume of small things* than by a second
number to farm. So runestones do double duty: each is +8% forever, and each is a
currency spent in a twelve-node tree. Prestige now has a **verb** (choose a seed)
instead of only a **rate** (get richer).

The tree's job is to make the second age *open* differently rather than merely
run faster: a levy that puts stone in the yard before the first strike, goblins
already hired at dawn, and — with the clipboard — a quarry that buys the cheapest
affordable card by itself. A developed tree opens an age with twenty-nine
purchases in the first seconds.

## What the firehose broke, and how

The audit found a real defect, not just a pacing smell: **apprentice cost growth
silently defaulted to 1.15 for every tier**, because the packs supplied no
`growth` and the engine had a fallback. Twelve apprentices therefore shared one
curve and the late ones were arithmetic junk. The ladder now sets an explicit
`growth` per apprentice (1.12 to 1.16, tighter as they get dearer), and the tests
assert compounding at the stated rate rather than at the fallback.

The other defect was mine, caught by the jsdom test: the tree rendered a `.node`
inside a `.node`, so a twelve-node tree reported twenty-four nodes and the nested
card swallowed its own click. And the shared shop refresh assumed every row had a
count and a cost element, which the tree rows do not — the first render of the
tree page threw. Both are structural failures a browser would also have shown,
which is the argument for the smoke test running the real page.

## What the tests caught

- **A deadlock in the pacing bot** — its "save for the next span" rule starved
  every purchase at zero stone, so it played nothing for forty minutes. The bot
  now only saves once the span is within reach; the invariant test would never
  have found this, which is why the bot is checked too.
- **The compounding span multiplier** — the first feedback attempt (`2.5^spans`)
  multiplied both income and the next span's cost by the same factor, so from
  span five the whole crossing fell over in two minutes.
- **A broken codex sheet** — the same class of mangled template string that broke
  the previous game's review sheet, caught again by the jsdom test.
- **Two arithmetic slips in the span bonus** — the tests assert the kickback and
  the grade bonus *multiply*, which is what the code does and what the prose
  should therefore say.

## Known limits

- No browser on the build host (no X libraries, no headless Chrome), so the UI is
  verified **structurally** in jsdom — real DOM, real events, real strings — and
  not seen rendered. The layout is plain grid and flex with no measured sizes,
  but the drawing and the typography are unverified.
- The bot plays better than a person and worse than a person who optimises. The
  published times are the floor for someone reading every codex entry.
- Numbers stay in the thousands-to-millions for age one. That is a consequence of
  one currency and a measured ladder; later ages inflate with runestones.
- The bot cannot tell you whether the *prose* is funny, only that it renders and
  that a rite's text matches the number that fired it.
- Balance is measured, not proved. The 2.6 rift growth is tuned to the current
  packs; a future pack that adds a stronger multiplier will need it re-measured,
  which is what `tools/cadence.js` and `playtest --cross` are for.
