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
| first span | 3.0 min |
| five spans | 13.4 min |
| ten spans / far shore | 29 min |
| age 2, 3, 4, 5 | ~17, ~12, ~10, ~8 min |

The cost ladder was set from the measured income curve rather than invented: each
span costs roughly two minutes of what the quarry was producing at the point it
was expected to be affordable. Age one is deliberately long, because age one is
the only time the crossing is unknown.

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
