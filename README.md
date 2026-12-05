# Station restoration game (working title)

An incremental/idle game: restore a derelict space station one department at a time. Each
department is an idle minigame built on a chapter of OpenStax University Physics.

**Status:** early prototype of the first department (the bar). Design: [`docs/DESIGN.md`](docs/DESIGN.md). Build plan: [`docs/PLAN.md`](docs/PLAN.md).

## What's here

| Path | What it is |
|---|---|
| `docs/DESIGN.md` | The design document |
| `docs/CRISES.md` | The crisis list |
| `docs/PLAN.md` | Milestones and checklists |
| `index.html`, `src/main.js` | The game |
| `src/game/` | Game state and rules (pure, tested): `bar.js` (machines, quality, crises, idle `simulate`), `counter.js` (customers at the counter), `orders.js` (drink orders, rechecked in tests) |
| `src/content/` | Names and wording |
| `src/balance.js` | Every tunable number |
| `src/lib/` | TeX-subset → MathML renderer, safe calculator, answer grading, seeded RNG, number formatting |
| `src/problems/` | Problem generators (Chapter 1: units, conversions, density, sig figs, uncertainty, dimensional analysis, Fermi estimates) and the unit glossary |
| `src/ui/` | Answer box + on-screen keypad, calculator + scratchpad panel, "new unit" card |
| `sandbox.html` | Component sandbox to try the reused pieces (not the game) |
| `tests/` | Unit tests; every generator's answer is rechecked independently |

## Running

```bash
python3 -m http.server
```

Then open http://localhost:8000. Press `` ` `` (or the 🛠 button) for the debug panel: time skips, money, perfect pour, crisis trigger, reset.

## Tests

```bash
node --test tests/
```

Browser smoke test (headless Chromium via Playwright, no server needed):

```bash
node tests/smoke.mjs [screenshot-dir]
```
