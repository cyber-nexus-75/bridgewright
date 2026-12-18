# The Bridgewright

A fantasy clicker about raising one impossible bridge across a rift, one span at
a time. Strike stone with a mallet, hire goblins and clay golems to carry it,
and spend it on the ten spans that get the crossing to the far shore. Every span
is a load test, every load test gets a grade, and every grade is permanent.

Dedicated to Matt — a real civil engineer — and to Paddy, who supervised.

**Play it:** <https://cyber-nexus-75.github.io/bridgewright/>

No install, no build step, no network calls. Double-click `index.html` and it
runs from `file://`.

## The loop

```
STRIKE ──▶ stone ──▶ apprentices ──▶ more stone
   ▲                                   │
   └── rhythm (up to x2.5 a blow)      ▼
                                    ten spans ──▶ grades ──▶ +% forever
                                                       │
                                                  runestones ──▶ next age
```

- **Strike the stone.** Every blow is a block. Keep striking and the work finds a
  rhythm worth up to **x2.5** per blow; stop and it fades. This is a clicker, and
  clicking is supposed to matter.
- **Apprentices** carry stone while you do not: moss goblins, dwarf apprentices,
  troll haulers, clay golems, wyvern cranes, rune scribes, star-forge smiths and
  the Chorus of the Deep.
- **Tools** make blows and apprentices worth more. Bonuses of the same kind
  *add*, so a "+40%" card is a "+40%" in the ledger.
- **Spans** are the point. Ten of them, from a plank over a drainage ditch to the
  last metre of the far shore. Each one is a load test:

  ```
  capacity = budget / surcharge × (granite share / want)^want
                                 × (heartwood share / want)^want
                                 × (moonsteel share / want)^want
  ```

  A **product**, so a span made of one material has no capacity at all. The
  survey tells you the mix the site wants; the surcharge (troll loads, wing-wash,
  tide, war) is always above the drawing, so a perfect mix at 100% of the drawing
  grades a B and passing comfortably costs real stone. The grade is arithmetic,
  not dice.
- **Every grade is permanent for the age** (+15% at A+, +10% at A, nothing for a
  ruin), and finishing a span also pays the quarry back +25% — ten spans make
  everything more than three times faster.
- **Cross the Rift** when the bridge touches the far shore: two runestones plus
  one for every span you graded A or better, each worth **+8% forever**. Grading
  well is literally what the next age is built on.

Keyboard: **space** strikes, **P** sends Paddy digging, **H** help, **Esc** closes
a sheet.

## Paddy

A stonehound who sleeps on the keystone and digs every thirty seconds. Sometimes
he finds a rune of sudden enthusiasm — the **BOOSH** rune — and every strike is
worth double for twenty seconds.

## The in-jokes

This is a fan game, so the references are buried where an engineer would find
them rather than written on the gate: a **"truss me"** carving you can buy, the
**BOOSH** rune, an architect who arrives with a drawing that cannot exist, a
**sixteenth span** that gets counted fifteen times, a codex entry about a span
nobody talks about, a dog called **Paddy** who is right not to care about
deadlines, and a note left by the last bridgewright that says **peace, love and
bridges**. The app names and the arithmetic are invented. It is not affiliated
with or endorsed by anybody.

## Check it

```sh
./check.sh                # 329 engine invariants + 62 UI checks (npm install for jsdom)
./check.sh playtest       # pacing, from a deliberately dumb bot
./check.sh playtest 60 --curve   # and the growth curve every two minutes
```

The engine is a pure state machine with no DOM and no clock, so it tests
headlessly. The UI test boots the real page in jsdom and plays it: strike, hire,
open a span, match the survey, raise it, read the ledger, dig with Paddy, cross
the rift, export and import a save.

Pacing from the bot (it buys the cheapest thing every half second, saves for the
next span, and strikes only for the first two minutes — a person reading the
prose is slower):

| Age 1 | time |
|---|---|
| 10 stone/second | 0.7 m |
| The First Plank | 3.0 m |
| five spans | 13.4 m |
| 1,000 stone/second | 8.0 m |
| The Far Shore, reached | 29 m |
| 1,000,000 stone/second | 27.9 m |

Then ages two onward take about 17, 12, 10, 8 and 6 minutes as runestones stack.

## Layout

```
index.html          the page; classic script tags so file:// works
src/content.js      every name, whisper, survey and codex entry
src/engine.js       the simulation: strikes, rhythm, apprentices, spans, ages
src/ui.js           the strike, the rhythm bar, the drawing, the sheets
src/style.css       moonlit stone
tests/run_tests.js  engine invariants (no dependencies)
tests/ui_smoke.js   the real page in jsdom, played like a person
tools/playtest.js   headless bot: pacing and growth curves
check.sh            test / playtest / serve
DESIGN.md           why it is shaped like this
```
