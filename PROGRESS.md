# Progress

`SPEC.md` (approved by the owner on 2026-12-04) is what to build. Build milestones N1–N7 in order (SPEC §11). Each
one ends playable, tested, committed and pushed (see `CLAUDE.md`). Earlier milestones (the first build, R1–R8), their
notes, decisions and feedback are in git history before commit `02aac00`.

## Milestones (Chapter 1 demo)

### N1: Cleanup and the new look
- [x] Delete all Chapter 2–3 code (minigames, generators, items, bosses, tests), automation, incidents, concept checks, blueprints
- [x] New save version 4 (older saves wiped with the "Station refurbished" notice)
- [x] Space-station look from `docs/mockups/station.css`: bundled OFL fonts, stroke outlines, plates, LCD stat bar

### N2: Bosses
- [ ] Template framework, mistake diagnosis, the 7 bosses' templates with independent answer tests, hit juice

### N3: Bar
- [ ] Seats with customer types and Dismiss, mise en place, fixtures and the Lounge renovation, Signature milestones, new levels

### N4: Hydroponics
- [ ] Instant grading, real-time growth, new crops and levels, trays as the offline cap, Greenhouse fixtures and Wing, Strains

### N5: Shipping and crates
- [ ] Order board, Fermi forms, crates, gear tables, pity, Locker, Tempering, Dock fixtures

### N6: New concepts
- [ ] Kitchen and snacks, Nutrient Lab (1.4), receipts and the Precision Scale (1.6)

### N7: Sound, juice and balance
- [ ] Synthesized sounds with mute, feedback juice, balance pass against SPEC §9

## How to test the latest milestone

**N1 (cleanup and the new look):** start the game (`python3 -m http.server` → http://localhost:8000). An old save shows
"Station refurbished" and starts fresh. The look: LCD stat bar (Force in amber), hazard-striped boss strip, riveted
plates with cyan headings, sidebar tabs with department LEDs, Russo One / Exo 2 / Share Tech Mono fonts (bundled in
`fonts/`, no network). Every tab still works: Bar, Hydroponics, Cargo, Training Manuals, Settings, and (debug `` ` ``
→ "Skip to" 1.5) Shipping. No Point Defense, Refinery, Fabricator, Pod Courier, Automation or Incident tabs exist any
more, and the debug panel lists only chapter 1 items and problem types. `node tests/balance-sim.mjs 4` still finishes
chapter 1 at ~110 min (the economy is unchanged; N3–N5 replace it).

## Decisions

_(One line per implementation decision, newest first.)_

- 2026-12-04 cleanup: `REDESIGN.md` became `SPEC.md` with an engineering-rules section (§13) carried over from the old
  spec; the old spec and the archived checklists were removed (git history keeps them). `DESIGN.md` was rewritten as a
  loose whole-game vision that matches the spec. Old `(SPEC §x)` references in code comments were dropped.
- 2026-12-04 N1: the rest of the §10 cut list (arrival timers, shelf caps, cargo hold, compost, the Cargo tab and gear
  shop, imports, hidden mastery) goes when N3 (Bar), N4 (Hydroponics) and N5 (Shipping/Locker) rebuild those systems;
  removing them now would leave the game unplayable between milestones.
- 2026-12-04 N1: fonts live in `fonts/` (OFL licence files beside them); `css/style.css` keeps the game's class names
  and takes its look from `docs/mockups/station.css`. Sidebar tabs get a `d-<dept>` class for their LED colour.
- 2026-12-04 N1: "Shipping Desk" is "Shipping" in the sidebar (it fits; matches the mockups).
- 2026-12-03 (owner, kept in SPEC): bosses give no stats; Mass from crop stars, snacks and gear; Accel from recipe stars,
  job levels and the On a Roll streak buff. Old saves are wiped at the rebuild. No idle CASSIE chatter.

## Known issues

_(Newest first.)_

- N1: the Bar, Hydroponics, Shipping and Cargo screens are the old systems in the new look (seat cards, shelf, contracts);
  N3–N5 rebuild them as in SPEC.md. Problem prompts use MathML in the browser's maths font, not Exo 2.
- N1: the narrow (< 900 px) layout was not rechecked after the restyle.
- Balance numbers were tuned with a headless simulation, not a human playtest yet. N7 re-tunes against SPEC §9.
- OpenStax URLs could not be verified from the build environment (openstax.org is outside its network allowlist). They
  use the standard slugs (e.g. `pages/1-3-unit-conversion`); check them once in a browser.

## Owner feedback log

_(Paste batched feedback here or in chat, labelled **bug** or **design**. Newest first.)_

- 2026-12-04 **design**: clean up the repo; keep `DESIGN.md` as a vague vision but make every design doc match what
  we're building. **Done.**
- 2026-12-04 **design**: Bar layout top to bottom: title/XP, Seats, Pouring, Fixtures. **In SPEC §3, built in N3.**
