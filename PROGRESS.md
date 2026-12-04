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
- [x] Template framework, mistake diagnosis, the 7 bosses' templates with independent answer tests, hit juice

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

**N2 (bosses):** start the game (`python3 -m http.server` → http://localhost:8000), open the debug panel (`` ` ``)
and use "Skip to boss" for each of the 7 bosses (Health Inspector §1.2, Syrup Smuggler §1.3, Overgrown Planter §1.3,
Pedantic Auditor §1.4, Requisition Officer §1.5, Rounding Error §1.6, the Gala §1.7). Each problem is modelled on the
OpenStax Chapter 1 problems named in its tag (click the tag for the list). "New problem" cycles to another template.
Type a wrong answer to see the diagnosis hint and the tries pips; run out of tries to see the worked solution. A
correct answer shakes the card, pops the damage and drains the HP bar. Study opens a worked example of another
template. The debug panel shows the answer for the current part. The Gala chains parts (a)–(d), and every part is a hit.
`node --test tests/` checks 500 problems per template against an independent solution.

## Decisions

_(One line per implementation decision, newest first.)_

- 2026-12-04 N2: boss ids are now inspector, smuggler, overgrown, auditor, requisition, rounding and gala. Unlock rewards
  stay as they are until N3–N6 rewire them to the spec's unlock order.
- 2026-12-04 N2: HP is about 3.5 hits at the expected Force (2 hits minimum; the Gala needs at least 4, so its 4-part
  problems each count). Tries per part: 3, or 2 for guessable kinds (ticking options, exponent boxes, estimates).
- 2026-12-04 N2: an uncertainty answer is accepted within 20% or as the exact 1-sf rounding. Fermi estimates are accepted within ×2.
- 2026-12-04 N2: boss sounds wait for N7 (sound milestone). The visual juice is in now.
- 2026-12-04 (owner): decoration and polish are welcome everywhere (SPEC §0, §13.6, CLAUDE.md updated). Boss problems
  must be at the level of the OpenStax chapter problems (SPEC §7).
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

- N2: pacing runs long in the headless sim (learner 131–147 min against a ~2 h target, expert 64 min against 45). N7 tunes it.
- N2: the job drills (N3–N6) are still easier than the boss problems. They should build up to OpenStax level as they are rebuilt.
- N1: the Bar, Hydroponics, Shipping and Cargo screens are the old systems in the new look (seat cards, shelf, contracts);
  N3–N5 rebuild them as in SPEC.md. Problem prompts use MathML in the browser's maths font, not Exo 2.
- N1: the narrow (< 900 px) layout was not rechecked after the restyle.
- Balance numbers were tuned with a headless simulation, not a human playtest yet. N7 re-tunes against SPEC §9.
- OpenStax URLs could not be verified from the build environment (openstax.org is outside its network allowlist). They
  use the standard slugs (e.g. `pages/1-3-unit-conversion`); check them once in a browser.

## Owner feedback log

_(Paste batched feedback here or in chat, labelled **bug** or **design**. Newest first.)_

- 2026-12-04 **design**: keep the current Bar behaviour where taking an order puts the pour UI in place of the
  seats box. **In SPEC §3, built in N3.**
- 2026-12-04 **design**: polish everywhere; N2 go-ahead; boss problems must match the OpenStax chapter problems in
  complexity. **Done in N2 (SPEC §7).**
- 2026-12-04 **design**: clean up the repo; keep `DESIGN.md` as a vague vision but make every design doc match what
  we're building. **Done.**
- 2026-12-04 **design**: Bar layout top to bottom: title/XP, Seats, Pouring, Fixtures. **In SPEC §3, built in N3.**
