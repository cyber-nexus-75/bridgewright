# The Bridgewright

A fantasy clicker about raising one impossible bridge across a rift, one span at
a time. Strike stone with a mallet, hire goblins and clay golems to carry it,
carve runes into the tools, and spend it all on the ten spans that get the
crossing to the far shore. Every span is a load test, every load test gets a
grade, every grade is permanent, and the runestones you earn by grading well
buy a tree that makes the next age open faster.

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
                                                       └──▶ the tree ──▶ seeds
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
  well is literally what the next age is built on. The Rift also **widens**: each
  age asks for about 2.6 times the concrete of the last, so the ladder is never
  pocket change and an age stays a few minutes you can feel.
- **The runestone tree** spends those runestones on twelve permanent nodes:
  a levy that hands a new age a starting purse, apprentices already hired on the
  first morning, load paths and signing hands that raise everything, trade terms
  that cut every price, a rhythm line that stretches the combo, a hurry for
  Paddy, a kickback clause on spans, and a **clipboard** that lets the quarry buy
  the cheapest affordable thing by itself so the numbers never stall while you
  read the codex.

## The firehose

The brief was *upgrades that keep coming*. So the shop is 62 cards deep —
20 apprentices, 20 tools, 10 runes carved into the tools, and the 12 tree nodes —
plus ten spans, and it is built so the ledger never closes:

- **Bulk buying.** ×1 / ×10 / max, one click. Buying ten steps through ten real
  prices, so growth still compounds; the button stops at a card's cap.
- **Runes** are the cheap layer. Ten of them, 60 stone to 200,000, each capped at
  3–5 levels, so there is always something small to buy in the first minute of an
  age and always something silly to finish.
- **Rites** — thirty of them, earned without shopping (first blood, a thousand
  blows, a span at A+, Paddy's tenth dig). Each is a small permanent bonus and
  each one shows up in the codex when it lands.
- Measured over a 20-minute run with a bot that reads no prose: **748 purchases**,
  **zero** minutes with nothing affordable, and the longest pause **34 seconds** —
  which is the bot saving for a span, not the shop running dry.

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
./check.sh                # 420 engine invariants + 75 UI checks (npm install for jsdom)
./check.sh playtest       # pacing, from a deliberately dumb bot
./check.sh playtest 60 --curve   # and the growth curve every two minutes
```

The engine is a pure state machine with no DOM and no clock, so it tests
headlessly. The 420 engine checks include the promises the shop makes: bulk ten
charges the sum of ten real prices, a capped card stops at its cap, a tree node
spends its runestones and the next level costs more. The UI test boots the real
page in jsdom and plays it: strike, hire, bulk-buy, read the rites, open a span,
match the survey, raise it, read the ledger, dig with Paddy, buy a tree node,
watch the auto-buyer take over, cross the rift, export and import a save.

Pacing from the bot (it buys the cheapest thing every half second, saves for the
next span, and strikes only for the first two minutes — a person reading the
prose is slower):

| Age 1 | time |
|---|---|
| The First Plank | 1.6 m |
| five spans | 6.5 m |
| 1,000,000 stone/second | 10.6 m |
| The Far Shore, reached | 11.1 m |

Then the crossing settles into a rhythm instead of collapsing: ages two through
eleven land at about **5.0, 4.0, 4.0, 4.3, 4.5, 4.5, 5.0, 5.5, 5.7** minutes. Each
crossing pays ~2.5x income in runestones and each age asks ~2.6x the concrete, so
the loop holds a steady few minutes rather than either stalling or turning into a
click. A developed tree opens a new age with a purse, apprentices already hired
and a dozen things instantly affordable.

## Layout

```
index.html          the page; classic script tags so file:// works
src/content.js      every name, whisper, survey and span
src/content-more-items.js   apprentices 11-20, tools 11-20, the ten runes
src/content-more-meta.js    the thirty rites and the twelve tree nodes
src/achievements.js         measures an age and awards the rites
src/merge-content.js        folds the packs into one content object
src/engine.js       the simulation: strikes, rhythm, spans, ages, the tree
src/ui.js           the strike, the rhythm bar, the drawing, the sheets
src/style.css       moonlit stone
tests/run_tests.js  engine invariants (no dependencies)
tests/ui_smoke.js   the real page in jsdom, played like a person
tests/test_achievements.js  the rites fire when they say they do
tools/playtest.js   headless bot: pacing and growth curves
tools/cadence.js    the firehose audit: purchases per minute, every drought
check.sh            test / playtest / serve
DESIGN.md           why it is shaped like this
```
