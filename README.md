# Station restoration game (working title)

An incremental/idle game: restore a derelict space station one department at a time. Each
department is an idle minigame built on a chapter of OpenStax University Physics.

**Status:** design phase. See [`docs/DESIGN.md`](docs/DESIGN.md).

## What's here

| Path | What it is |
|---|---|
| `docs/DESIGN.md` | The design document |
| `src/lib/` | TeX-subset → MathML renderer, safe calculator, answer grading, seeded RNG, number formatting |
| `src/problems/` | Problem generators (Chapter 1: units, conversions, density, sig figs, uncertainty, dimensional analysis, Fermi estimates) and the unit glossary |
| `src/ui/` | Answer box + on-screen keypad, calculator + scratchpad panel, "new unit" card |
| `index.html` | Component sandbox to try the pieces above (not the game) |
| `tests/` | Unit tests; every generator's answer is rechecked independently |

## Running

```bash
python3 -m http.server
```

Then open http://localhost:8000.

## Tests

```bash
node --test tests/
```
