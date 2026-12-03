# Progress

Status of the 3-chapter demo described in `SPEC.md`. **All milestones M1–M5 are built; next step is owner playtesting.** Build milestones in order. Each one
ends playable, tested, committed and pushed (see `CLAUDE.md`).

## Milestones

### M1: Shell, core systems, and the Bar (first feel test)
- [x] `index.html`, `css/style.css` with the SS13-style layout (SPEC §9): stat bar, department-grouped sidebar, centre panel, right column (paper doll + inventory), Station Log ticker
- [x] `balance.js`, `rng.js`, `format.js` (SI prefixes), `events.js`
- [x] State, versioned save/load, autosave, export/import/reset, offline catch-up skeleton
- [x] Problem-type framework + registry + test harness; `unit-volume` and `density` generators with tests
- [x] Stats (Mass/Accel/Force), buffs, job XP/levels, mastery tracking and display
- [x] Inventory, equipment drag-and-drop (plus click-to-equip), ΔForce on hover
- [x] Cargo Shop (buy/sell, dynamic sell prices)
- [x] **Bar minigame**, fully playable: orders, hold-to-pour, grading, §/tips, drink items + buffs, recipe unlocks by level
- [x] Boss system (HP-as-solves, rerolls, maxSolves floor, phases, Study button) + bosses 1.3a and 1.3b
- [x] Training Manual pages for `unit-volume` and `density`
- [x] CASSIE: tutorial popups + event quips (at least 20 lines to start)
- [x] Debug panel (SPEC §10.4)
- [x] `tests/smoke.mjs`

### M2: The rest of Chapter 1
- [x] Generators + tests: `unit-length`, `unit-rate`, `dimensional`, `fermi`, `sigfigs`
- [x] Snack Extruder + food items + permanent Mass (with cap)
- [x] Hydroponics (trays, real-time growth, harvest timer, yields, seeds, Mutant Starfruit rare)
- [x] Quartermaster's Guess + Fermi bank (at least 15 templates) + salvage crates and loot tables
- [x] Bosses 1.3c, 1.4, 1.5, 1.6 (+ precision damage bonus) and the Ch1 Cert (phases)
- [x] Concept checks (ch1 set), Golden Jigger rare, Study Coffee → Cheat Sheets
- [x] Manuals for all ch1 types; CASSIE lines expanded to at least 60

### M3: Chapter 2 + automation framework
- [x] Generators + tests: `vec-angle`, `vec-components`, `vec-add`, `dot-product`
- [x] Asteroid Turret (canvas): basic, range focus, Offset Turret, Shield Calibration; Near Belt field
- [x] Refinery (queue + Precision Pour, exotic matter absorb) and Fabricator (blueprints, recipes, queues)
- [x] Ch2 gear items, ID-card automation slots
- [x] Automation modules: framework + Auto-Dispenser, Auto-Extruder, Hydro-Timer, Targeting Computer
- [x] Bosses 2.2a, 2.2b, 2.3, 2.4 and the Ch2 Cert; ch2 concept checks; manuals

### M4: Chapter 3 + demo ending
- [x] Generators + tests: `const-velocity`, `avg-velocity`, `inst-velocity`, `kinematics`, `free-fall`, `integrate-accel`
- [x] Pod Courier modes A–D, pod engines Mk I–III, v–t graph after Mode B
- [x] Ice Ring and Deep Field asteroid fields (pod-range gating), Comet Heart rare
- [x] Drop Pods; advanced Hydroponics crops (`integrate-accel`)
- [x] Autopilot module
- [x] Bosses 3.1, 3.2, 3.4, 3.5, 3.6 and the Ch3 Cert; Calculus Refresher manuals; ch3 concept checks
- [x] Demo ending screen

### M5: Retention systems and finish
- [x] Jams (spaced review schedule), Overclock stacks, manual-reward reduction after automation
- [x] Full offline progress + "While you were away" summary
- [x] Incidents (optional bosses) + Lucky Dice
- [x] Tab badges
- [x] Full smoke test across all content; balance pass using the debug panel (pacing target in SPEC §11)
- [x] README: how to play locally and how to enable GitHub Pages

Live build: https://midwitreviews.github.io/coolest-math-game/ (GitHub Pages, redeploys on each push to `main`).

## How to test the latest milestone

**Owner feedback 2026-12-03 (bugs + bar/calculator/maths):** start a new game (Settings → reset, or a private window).
- A "📏 New units" card appears at the top of the right column explaining N, kg, m/s² and the first Bar order's units. "Got it" closes it.
  Every later new unit gets its own card once. Training Manuals → 📏 Units lists them all.
  After closing it, the **📏 Units** button next to any problem (answer boxes, Bar, Kitchen, Point Defense) reopens it for that problem's units.
- Prompts, worked steps and manual formulas render as real maths (fractions, vectors, superscripts).
- Bar: orders arrive at random (open "Order mix" to see the odds shift as you serve). There are no ingredients to buy and nothing
  goes into the inventory; you are paid when you serve. Kitchen: same.
- Reload on any problem (boss, Bar mid-order, Fermi, Pod, Refinery pour, Hydroponics, Shield, jams): the numbers stay the same.
- 🧮 Calc tab: type `1.5 × 29.5735`, Enter, then press the yellow "→ Put result in the answer box". ✏️ Scratch draws.
  The number pad sits next to every typed answer box (hide it in Settings).
- `$` for spacebucks; the boss tab is first in the sidebar; no scrollbar or outline overlaps on hover/focus.

**Restyle:** open any tab; text should be large and readable, buttons glossy and bouncy. Point Defense canvas labels are
readable and flip left near the right edge. `node --test tests/` includes the Windows 10 emoji check.

**M5 (retention + finish):** debug "Force incident" then open the 🚨 Incident tab (it mixes two chapters;
Lucky Dice drop only here). Install a module, play 5 accurate manual rounds of its type → Overclock stack
shown on the Automation tab; manual rounds of an automated type pay ×0.2 (noted in the mastery panel).
Close the tab, wait a minute (or use Fast-forward) and reopen for the "While you were away" summary.
Sidebar dots: free hydro tray, jammed module (red), boss killable in one hit, incident (red).

**M4 (Ch3 + ending):** debug "Skip to" 3.1 opens the Pod Courier (Mode A). Skip further to open modes B/C/D,
Drop Pods (3.5) and advanced crops (3.6: plant the Gravmelon seeds it gives you). Give `engine_mk2` via
debug and install it in the Courier tab to open the Ice Ring field. Beat The Meteor Shower for the ending.

**M3 (Ch2 + automation):** debug "Skip to" 2.2b (Lost Shuttle) opens Point Defense with Offset mode, the
Refinery and the Fabricator; skip to 2.4 for Shield Calibration. Turret: click a rock, type the angle, Enter
(debug "Current answer" shows it). Refinery: give iron ore, use Precision Pour. Automation: give a module
(e.g. Targeting Computer) via debug, install it, fast-forward, then "Force jam" and clear it.

**M2 (rest of Ch1):** Hydroponics: pick a seed, enter minutes, plant; debug "Fast-forward 30 min" harvests
and shows the "While you were away" summary. Debug "Skip to" 1.3b unlocks the Snack Extruder (hold Space,
Enter to serve, eat the snack from the inventory for permanent Mass). Skip to 1.5 for Quartermaster's
Guess (salvage crates: open them from the inventory). Bosses 1.3c–1.6 and The Gala are on the Current Boss tab.

**M1 (Bar + core):** serve the repo (`python3 -m http.server` → http://localhost:8000). Open the Bar, take
a Nebula Sour order, hold Space (pour) / Shift (trickle), Enter for the next ingredient. Press ` (backtick)
or add `?debug=1` for the debug panel: "Current answer" shows the right mL for the ingredient on screen.
Current Boss → answer 3 problems to beat 1.3a. `node --test tests/` and `node tests/smoke.mjs`.

## Decisions

_(One line per implementation decision, newest first.)_

- Maths: own TeX-subset → MathML converter (`src/tex.js`) instead of KaTeX/MathJax (no runtime deps, no network; MathML is native
  in Chrome 109+, Firefox, Safari). `h()` renders any string containing `\( \)` as maths, so views need no changes. Sig figs and
  Fermi stay plain text (sig-fig strings must read literally; Fermi is prose).
- Units: the card explains units from a problem's `\unit{}` tags plus its answer unit; compound units not in the glossary are
  explained by their parts ("cm/h" → cm, h). Seen units live in `state.unitsSeen`. Stat-bar units are introduced on first launch.
- 📏 Units button (owner request): sits next to each answer box and in the Bar/Kitchen/Point Defense controls; reopens the card
  titled "Units" with that problem's units, seen or not. ° counts as a unit when a prompt contains it.
- The "New unit" card sits in the right column's flow (not floating) so it never covers an answer box.
- Calculator trig is in degrees (the game's convention); "→ answer box" fills the modal's answer box first, else the last one used.
- Number pad: shown by default, Settings toggle `settings.keypad`.
- Problems on screen are stored in `state.pending[key]` with a tag (boss phase+attempt, jam step, etc.) and only cleared when
  answered, so reloading never rerolls. Hydroponics keeps one pending problem per crop.
- Bar orders: 7 tiers (1–3 ingredients, then 1–2 by mass); a tier's weight ramps up as the tier below is served at ≥70% quality
  (6 serves to full) and fades (to 10%) as the tier above is served (15 serves). Pay = tier price × quality, tip at 95%.
- Drink names, customers and ingredients are random from joke lists; densities are the real constraint, names are flavour.
- A perfect order has an 8% chance to tip a 📝 Cheat Sheet (replaces the old Plasma Punch source).
- Save v2 migration refunds removed items (ingredients, drinks, food) at their old sell price × quality; the drink buff is dropped.

- Restyle (owner design feedback): Flash-game look per SPEC §9; canvas colours/fonts updated to match (turret labels 19 px
  and flip left near the right edge; pod track labels every 20%). Emoji newer than Win10 swapped: ID cards 💳, Oxygen Tank 🛢️,
  Chef's Apron 🥄, Soda 🥤, Berries 🍓, Plasma Punch 🍷, Iron Ore 🌑, Copper Ore 🔶, Gold Ore 🌕, Ice ❄️, Glass 🔷.

- Balance pass (first guess, by reasoning, needs testers): base 62 N beats 1.3a in 3 solves; cheap Cargo gear + food + mastery
  bring The Gala to ~2–3 solves/phase; copper ore (5% in Near Belt) is the deliberate Ch2 bottleneck for circuits.
- CASSIE posts an idle remark to the Station Log about every 10 minutes (1/600 per logic tick).
- Incident HP = 2 × the current boss's HP; spawn checks run once per elapsed real hour (also offline, max 24 per catch-up).
- "Unlock everything" in the debug panel also grants one of each automation module, levels 20, materials and 5000 §.
- On narrow screens the sidebar becomes a compact wrapped tab strip (department headers hidden).

- Pod Mode B: 70% flip-time runs (d = a·t_f²), 30% braking-distance runs (arrive at v₀, enter the distance). Mode A uses km distances at Courier difficulty 3.
- Pod runs are graded and paid on submit; the canvas animation (3 s) is cosmetic. The v–t graph overlays your run and the ideal.
- Installing a pod engine swaps it with the current one (Mk I is not returned to the inventory). Mk II/III recipes are always known.
- The 3.6 boss also gives 2 Gravmelon seeds; Gravmelon seeds are sold at Cargo after 3.6.

- Certification ID cards auto-equip when they have more automation slots than the current card.
- Turret: the laser hits whichever live rock's window contains the shot; mastery accuracy = clamp(1 − error / 8°) vs the targeted rock. Rocks spawn 1.5 s apart and last 20 s; a new wave starts when all are gone.
- Turret range focus records a `vec-components` solve (tol 15% for mastery, 5% for the ore bonus). Offset mode records `vec-add`.
- Deep Field: the targeted rock drifts at 6 m/s and its label/problem updates live; Comet Heart rolls only on hits on drifting rocks.
- Hydro-Timer replants empty trays with the tray's last crop (if a seed is owned) and harvests at exactly 90% accuracy (×1.0 yield).
- Auto-Dispenser skips Station Water and Study Coffee unless nothing else can be made; Auto-Extruder makes hotdogs (or pretzels without synthmeat).
- Jam clears use the boss tolerance; the next jam interval counts from the later of the last manual solve and the last clear.
- One module of each kind can run at a time.

- Hydroponics badge = an empty tray (trays auto-harvest, so "crop ready" means "a tray is free to plant").
- Hydroponics mastery is recorded at harvest (accuracy vs 25% tolerance); seconds = time from seeing the rate to planting.
- Food quality is rounded to 10% so food stacks (`food_hotdog@0.8`); quality < 0.4 is scrapped. Gravmelon Tart (premium, +0.5 kg) needs a gravmelon.
- Extruder speed: 4 cm/s plus 6 cm/s² while held; resets on each hold. Ruler 0–120 cm with a cm readout.
- Fermi mastery accuracy = clamp(1 − |log₁₀ ratio|); the hourly limit is a rolling 60 minutes.
- Concept-check job buff: +10% output = +10% chance of a bonus item (Extruder, crates) or +10% pay/yield.

- `node --test tests/` resolves a directory as a module on Node 22, so `tests/index.js` imports every `*.test.mjs`.
- Volume factors follow SPEC (29.5735 mL/fl oz etc.); tests allow 10 ppm vs exact NIST values (far below every tolerance).
- Bar gauge is 300 mL with 10 mL ticks plus a digital mL readout: the skill is the conversion, not reading a gauge.
- Each Bar ingredient is one mastery solve (its time = seconds spent on that ingredient). Ingredients are consumed when the order is taken.
- Ingredients given by mass in the Bar: syrup (ρ 1.33), berry purée (1.05), ground coffee (0.40). They use the `density` generator.
- Drinking a weaker drink while a stronger buff is active is refused (spec: stronger replaces weaker, same refreshes).
- "Bar recipes tier 2" (1.3b) = recipes at Bar level ≥ 5 also need that boss; "Hydroponics crops tier 2" (1.3c) = crops at level ≥ 8.
- Boss answers: 1% relative; angles ±1°; dimensional exponents exact (±0.01); Fermi within ×2; sig figs exact string value + count.
- Precision bonus for angles treats 0.1° like 0.1%.
- Boss difficulty 2, certs difficulty 3. Job difficulty: level 1–4 → 1, 5–11 → 2, 12+ → 3.
- Sig-fig counting: trailing zeros without a decimal point are not significant; generators avoid answers where that is ambiguous.
- Debug "Skip to boss" grants the rewards of every skipped boss so unlock flags stay consistent.
- `window.FS` exposes the game handle and an `autoplay()` per view for the smoke test.

## Known issues

_(Newest first.)_

- Point Defense asteroid waves are still rerolled by a reload (the shield problem is not); the angles are read off the canvas,
  so a reroll gives no easier maths.
- Old saves keep any permanent Mass already gained from food; new snacks give money, not Mass.
- A concept-check popup can be skipped by reloading (it only grants a buff, never a penalty).
- MathML uses the browser's maths font, which looks a little different across browsers (Chrome vs Firefox).

- Golden Jigger's "+25% tolerance in all ch1 minigames" applies to the Bar, Snack Extruder and Hydroponics accuracy, not to
  Quartermaster's log-scale bands.
- Balance numbers are first guesses: no real playtest yet.
- OpenStax URLs could not be verified from the build environment (openstax.org is outside its network allowlist). They use the standard slugs (e.g. `pages/1-3-unit-conversion`); check them once in a browser.

## Owner feedback log

_(Paste batched feedback here or in chat, labelled **bug** or **design**. Newest first.)_

- 2026-12-03 **bug**: logo animation restarts (stat bar rebuilt every tick); native scrollbars on hover; yellow outlines clipped or
  overlapping; `§` reads as a digit; reloading a tab rerolls the problem. **All fixed.**
- 2026-12-03 **design**: built-in calculator with "send to answer", scratchpad, number pad. **Done.**
- 2026-12-03 **design**: Bar/Kitchen orders random, weighted toward harder ones as they are solved; served to the customer (not the
  inventory); no timed drink buffs; funny random drink names and ingredients. **Done** (SPEC §4.1–4.2 updated).
- 2026-12-03 **design**: render maths with LaTeX or similar; explain units when first introduced; boss at the top of the list. **Done.**

- 2026-12-03 **design**: UI text too small; make it bigger, more colourful, fun, "janky early-2010s Flash game". No emoji
  Windows 10 can't show. Drop the Pages setup steps from the README. **Done** (SPEC §9 updated).
