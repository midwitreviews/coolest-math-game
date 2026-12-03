# Progress

Status of the 3-chapter demo described in `SPEC.md`. Build milestones in order. Each one
ends playable, tested, committed and pushed (see `CLAUDE.md`).

## Milestones

### M1: Shell, core systems, and the Bar (first feel test)
- [ ] `index.html`, `css/style.css` with the SS13-style layout (SPEC §9): stat bar, department-grouped sidebar, centre panel, right column (paper doll + inventory), Station Log ticker
- [ ] `balance.js`, `rng.js`, `format.js` (SI prefixes), `events.js`
- [ ] State, versioned save/load, autosave, export/import/reset, offline catch-up skeleton
- [ ] Problem-type framework + registry + test harness; `unit-volume` and `density` generators with tests
- [ ] Stats (Mass/Accel/Force), buffs, job XP/levels, mastery tracking and display
- [ ] Inventory, equipment drag-and-drop (plus click-to-equip), ΔForce on hover
- [ ] Cargo Shop (buy/sell, dynamic sell prices)
- [ ] **Bar minigame**, fully playable: orders, hold-to-pour, grading, §/tips, drink items + buffs, recipe unlocks by level
- [ ] Boss system (HP-as-solves, rerolls, maxSolves floor, phases, Study button) + bosses 1.3a and 1.3b
- [ ] Training Manual pages for `unit-volume` and `density`
- [ ] CASSIE: tutorial popups + event quips (at least 20 lines to start)
- [ ] Debug panel (SPEC §10.4)
- [ ] `tests/smoke.mjs`

### M2: The rest of Chapter 1
- [ ] Generators + tests: `unit-length`, `unit-rate`, `dimensional`, `fermi`, `sigfigs`
- [ ] Snack Extruder + food items + permanent Mass (with cap)
- [ ] Hydroponics (trays, real-time growth, harvest timer, yields, seeds, Mutant Starfruit rare)
- [ ] Quartermaster's Guess + Fermi bank (at least 15 templates) + salvage crates and loot tables
- [ ] Bosses 1.3c, 1.4, 1.5, 1.6 (+ precision damage bonus) and the Ch1 Cert (phases)
- [ ] Concept checks (ch1 set), Golden Jigger rare, Study Coffee → Cheat Sheets
- [ ] Manuals for all ch1 types; CASSIE lines expanded to at least 60

### M3: Chapter 2 + automation framework
- [ ] Generators + tests: `vec-angle`, `vec-components`, `vec-add`, `dot-product`
- [ ] Asteroid Turret (canvas): basic, range focus, Offset Turret, Shield Calibration; Near Belt field
- [ ] Refinery (queue + Precision Pour, exotic matter absorb) and Fabricator (blueprints, recipes, queues)
- [ ] Ch2 gear items, ID-card automation slots
- [ ] Automation modules: framework + Auto-Dispenser, Auto-Extruder, Hydro-Timer, Targeting Computer
- [ ] Bosses 2.2a, 2.2b, 2.3, 2.4 and the Ch2 Cert; ch2 concept checks; manuals

### M4: Chapter 3 + demo ending
- [ ] Generators + tests: `const-velocity`, `avg-velocity`, `inst-velocity`, `kinematics`, `free-fall`, `integrate-accel`
- [ ] Pod Courier modes A–D, pod engines Mk I–III, v–t graph after Mode B
- [ ] Ice Ring and Deep Field asteroid fields (pod-range gating), Comet Heart rare
- [ ] Drop Pods; advanced Hydroponics crops (`integrate-accel`)
- [ ] Autopilot module
- [ ] Bosses 3.1, 3.2, 3.4, 3.5, 3.6 and the Ch3 Cert; Calculus Refresher manuals; ch3 concept checks
- [ ] Demo ending screen

### M5: Retention systems and finish
- [ ] Jams (spaced review schedule), Overclock stacks, manual-reward reduction after automation
- [ ] Full offline progress + "While you were away" summary
- [ ] Incidents (optional bosses) + Lucky Dice
- [ ] Tab badges
- [ ] Full smoke test across all content; balance pass using the debug panel (pacing target in SPEC §11)
- [ ] README: how to play locally and how to enable GitHub Pages

## How to test the latest milestone

_(Updated at the end of each milestone.)_

## Decisions

_(One line per implementation decision, newest first.)_

## Known issues

_(Newest first.)_

## Owner feedback log

_(Paste batched feedback here or in chat, labelled **bug** or **design**. Newest first.)_
