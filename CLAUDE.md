# Instructions for Claude sessions in this repo

This is **Force Station**: a browser-based incremental RPG that teaches university physics
(OpenStax University Physics Vol. 1) through SS13-flavoured station-job minigames.

## Files that matter

- `REDESIGN.md`: **source of truth** for what to build (the Chapter 1 demo, redesigned for fun).
  The owner approved it on 2026-12-04. Follow it.
- `PROGRESS.md`: milestone checklist, decisions log, known issues and the owner's feedback.
  Read it first every session. Update it before you finish.
- `SPEC.md`: the previous spec, superseded by `REDESIGN.md`. Still the reference for the
  problem-generator test rules (§10) and anything `REDESIGN.md` doesn't cover.
- `DESIGN.md`: the full-game vision (chapters 4–17 etc.). Context only. Don't build
  anything from it unless `REDESIGN.md` says so.
- `docs/mockups/`: the look and layout to build toward (`station.css` is the style source).

## How to work

- When asked to "implement REDESIGN.md" (or "continue"), build the **next unchecked milestone**
  in `PROGRESS.md`, then the next, committing after each. If your context is getting long,
  stop at a milestone boundary, update `PROGRESS.md`, commit, and say where you stopped.
  The owner will start a fresh session to continue.
- Small implementation choices: decide, then record them in one line under "Decisions" in
  `PROGRESS.md`.
- Design changes (anything that changes rules, rewards or scope in `REDESIGN.md`): ask the
  owner first, unless they're fixing an obvious bug.
- When the owner sends feedback, they'll label items **bug** or **design**. Fix bugs first.
  Log design decisions in `PROGRESS.md` and update `REDESIGN.md` to match.

## Hard rules

- Plain HTML/CSS/JS ES modules. **No build step, no framework, no runtime npm
  dependencies.** It must work from any static server and GitHub Pages.
- **Every tunable number lives in `src/balance.js`.** No magic numbers in game code.
- **Math correctness is the top priority.** Every problem generator has tests that recheck
  its answer independently (see SPEC §10 and REDESIGN §7). A wrong answer key is the worst possible bug.
- Run `node --test tests/` before every commit. It must pass.
- If Playwright is available (it is in the cloud environment: `require('playwright')`,
  `chromium.launch()`), run `node tests/smoke.mjs` before finishing a milestone. Also play
  the new content yourself through the debug panel and screenshot it to check it works.
- Audio: only short sounds synthesized at runtime (WebAudio, no audio files), with a mute
  toggle in Settings. No network calls at runtime. No SS13 or Space Station Idle sprites or code.
- Juice is welcome where it is feedback (number pops, hit shakes, crate opening, level-up
  flashes). No purely decorative beautification passes.
- Chapters 2–3 code is to be deleted from `main` (it stays in git history). Don't build on it.

## Finishing a milestone

1. Tests pass, smoke test passes (if available), and the new content was played once
   end to end.
2. Update `PROGRESS.md`:
   - tick the boxes
   - add a short **"How to test this milestone"** note (which debug-panel shortcuts to use)
   - list known issues
3. Commit with a clear message and push to `main`. The owner has approved pushing
   milestones directly to `main`.
4. Tell the owner, in 3–5 lines: what's playable now, how to play it locally
   (`python3 -m http.server` → http://localhost:8000) or on GitHub Pages
   (https://midwitreviews.github.io/coolest-math-game/, redeploys on each push to `main`), and anything you
   need from them.
