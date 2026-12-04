# Instructions for Claude sessions in this repo

This branch (`redesign`) is a fresh start on an incremental/idle game set on a derelict space
station, where each department is an idle minigame built around a chapter of OpenStax University
Physics. The game itself is **not designed yet**: the current work is the design document.

## Files that matter

- `docs/DESIGN.md`: the design document, worked out with the owner. Each decision is marked
  **Decided**, **Proposed** or **Open**. Only the owner moves something to Decided.
- `src/lib/`, `src/problems/`, `src/ui/`: pieces reused from an earlier prototype (TeX rendering,
  calculator, answer box and keypad, grading, problem generators, unit glossary). They are kept
  because they work and are tested. Their prompt wording is placeholder and can be rewritten.
- `index.html` + `src/sandbox.js`: a test bench for those pieces. Not the game.

## Rules

- Don't build game systems until `docs/DESIGN.md` marks them Decided. Don't fill design gaps
  with assumptions in code: add them to the doc's Open questions instead.
- Don't bring back content, systems or wording from the `main` branch (the earlier prototype).
  Only the reusable infrastructure listed above was carried over, on purpose.
- Plain HTML/CSS/JS ES modules. No build step, no framework, no runtime npm dependencies.
  It must work from any static server.
- Every tunable number lives in `src/balance.js`.
- Math correctness is the top priority. Every problem generator has tests that recheck its
  answer by an independent path. A wrong answer key is the worst possible bug.
- Run `node --test tests/` before every commit. It must pass.
- No network calls at runtime. No sprites, code or names taken from other games.
