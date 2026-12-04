# Progress

**The owner approved `REDESIGN.md` on 2026-12-04.** It replaces `SPEC.md`. Build milestones N1–N7 in order
(REDESIGN §11; the restyle moved into N1 so new screens are built once, in the new look). Each one ends playable,
tested, committed and pushed (see `CLAUDE.md`).

## Redesign milestones (Chapter 1 only)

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
- [ ] Synthesized sounds with mute, feedback juice, balance pass against REDESIGN §9

## Rework milestones (previous spec, done)

### R1: Bug fixes
- [x] Hydroponics: grow-time limit (≤ 3× true time), Discard button, withered (>25% error) gives no produce and no seeds, harvest by click (no auto-harvest)
- [x] Calculator: "Put result in the answer box" disabled when no answer box exists (no blank red popup); submitting an answer clears the calculator

### R2: Chapter 1 only
- [x] `balance.content.maxChapter = 1` hides chapter 2–3 tabs, bosses, items, loot, debug shortcuts and offline simulation
- [x] Save version bump with wipe + notice; new starting state (SPEC §4.0)
- [x] "Chapter 2: coming soon" screen after The Gala

### R3: Stats and bosses
- [x] New Mass/Accel/Force formulas (SPEC §2.1); mastery hidden, no Accel from mastery
- [x] Boss damage: no floor, `minHits` cap, new HPs, "appears when" requirements, rewards are unlocks
- [x] Boss strip on every tab: HP bar, yellow Force bar, hits to kill, live pops

### R4: Bar rework
- [x] Bar + Kitchen merged into one Bar tab and job
- [x] Seats, arrivals (online and offline), Accept / Turn away, ingredient shelf with caps, overflow to the cargo hold
- [x] Recipes and snacks tables (SPEC §4.1.6), stacked coloured pour layers, glass-capacity guarantee
- [x] Streak, recipe Accel bonuses with stars, snack Mass, Earth tourists (after 1.3b)

### R5: Levels and roadmaps
- [x] XP tables, levels 1–10 for Bar, Hydroponics, Shipping Desk
- [x] Roadmap strip + unrolled roadmap, locked content hidden, level-up banner, NEW badges, starters

### R6: Shipping Desk
- [x] Contracts, outposts, customs-form Fermi with star rewards, imports, rare recipes, gear rolls
- [x] Fermi bank expanded to ≥ 20 templates, at least half about the station
- [x] Remove selling from Cargo

### R7: UI
- [x] Cargo: Locker (paper doll, owned gear with stars, stat breakdown, full inventory) + gear shop with stat previews + Supplies with Shelving
- [x] Gear converted to Mass % / utility; duplicate gear → stars
- [x] Inventory shown only where used (Bar shelf, Hydroponics seed packets); right column = Calc + Scratch only

### R8: Balance pass
- [x] Play chapter 1 end to end; tune `balance.js` against the Force targets in SPEC §11; update smoke test

## First build (chapters 1–3, archived)

_Built and pushed before the rework. Chapters 2–3 stay in the code for reference but are shelved (SPEC §1.1)._


#### M1: Shell, core systems, and the Bar (first feel test)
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

#### M2: The rest of Chapter 1
- [x] Generators + tests: `unit-length`, `unit-rate`, `dimensional`, `fermi`, `sigfigs`
- [x] Snack Extruder + food items + permanent Mass (with cap)
- [x] Hydroponics (trays, real-time growth, harvest timer, yields, seeds, Mutant Starfruit rare)
- [x] Quartermaster's Guess + Fermi bank (at least 15 templates) + salvage crates and loot tables
- [x] Bosses 1.3c, 1.4, 1.5, 1.6 (+ precision damage bonus) and the Ch1 Cert (phases)
- [x] Concept checks (ch1 set), Golden Jigger rare, Study Coffee → Cheat Sheets
- [x] Manuals for all ch1 types; CASSIE lines expanded to at least 60

#### M3: Chapter 2 + automation framework
- [x] Generators + tests: `vec-angle`, `vec-components`, `vec-add`, `dot-product`
- [x] Asteroid Turret (canvas): basic, range focus, Offset Turret, Shield Calibration; Near Belt field
- [x] Refinery (queue + Precision Pour, exotic matter absorb) and Fabricator (blueprints, recipes, queues)
- [x] Ch2 gear items, ID-card automation slots
- [x] Automation modules: framework + Auto-Dispenser, Auto-Extruder, Hydro-Timer, Targeting Computer
- [x] Bosses 2.2a, 2.2b, 2.3, 2.4 and the Ch2 Cert; ch2 concept checks; manuals

#### M4: Chapter 3 + demo ending
- [x] Generators + tests: `const-velocity`, `avg-velocity`, `inst-velocity`, `kinematics`, `free-fall`, `integrate-accel`
- [x] Pod Courier modes A–D, pod engines Mk I–III, v–t graph after Mode B
- [x] Ice Ring and Deep Field asteroid fields (pod-range gating), Comet Heart rare
- [x] Drop Pods; advanced Hydroponics crops (`integrate-accel`)
- [x] Autopilot module
- [x] Bosses 3.1, 3.2, 3.4, 3.5, 3.6 and the Ch3 Cert; Calculus Refresher manuals; ch3 concept checks
- [x] Demo ending screen

#### M5: Retention systems and finish
- [x] Jams (spaced review schedule), Overclock stacks, manual-reward reduction after automation
- [x] Full offline progress + "While you were away" summary
- [x] Incidents (optional bosses) + Lucky Dice
- [x] Tab badges
- [x] Full smoke test across all content; balance pass using the debug panel (pacing target in SPEC §11)
- [x] README: how to play locally and how to enable GitHub Pages

Live build: https://midwitreviews.github.io/coolest-math-game/ (GitHub Pages, redeploys on each push to `main`).

## How to test the latest milestone

**N1 (cleanup and the new look):** start the game (`python3 -m http.server` → http://localhost:8000). An old save shows
"Station refurbished" and starts fresh. The look: LCD stat bar (Force in amber), hazard-striped boss strip, riveted
plates with cyan headings, sidebar tabs with department LEDs, Russo One / Exo 2 / Share Tech Mono fonts (bundled in
`fonts/`, no network). Every tab still works: Bar, Hydroponics, Cargo, Training Manuals, Settings, and (debug `` ` ``
→ "Skip to" 1.5) Shipping. No Point Defense, Refinery, Fabricator, Pod Courier, Automation or Incident tabs exist any
more, and the debug panel lists only chapter 1 items and problem types. `node tests/balance-sim.mjs 4` still finishes
chapter 1 at ~110 min (the economy is unchanged; N3–N5 replace it).


**R8 (balance pass):** `node tests/balance-sim.mjs [seed] [expert]` plays chapter 1 headless with the real systems (a
scripted learner: 25 s per pour line, 45 s per boss answer at 80% right, mostly good pours; or an expert) and prints
Mass/Accel/Force, job levels and money every 5 min, plus each boss clear. Learner (8 seeds): chapter 1 in 98–124 min
(target ~120). Typical learner run (seed 4): 1.3a 5 min · 1.3b 20 · 1.3c 36 · 1.4 44 · 1.5 67 · 1.6 88 · Gala 110,
Force 60 → 101 N, ~6 hits per boss. Expert: 45–49 min (target ~30, see Known issues). In the browser: a new game should
reach Bar Lv 4 in ~15–20 min and buy Work Boots before the first boss.

**R7 (UI):** the right column has only 🧮 Calc and ✏️ Scratch. 📦 Cargo opens on 👕 Locker: paper doll (head, suit, gloves,
boots, back, 2 trinkets), your gear as cards with stars and an Equip/Take off button (or drag onto the doll), a Stats
panel (Force = Mass × Accel with the gear and recipe parts), the gear shop ("+8% Mass · +4.8 kg, +4.8 N, hits to kill 6 →
5"; owned items say "Owned ★n"), and everything else you own plus the cargo hold. Debug $500 → buy Work Boots: it is
worn at once. 🧺 Supplies: ice, seeds, snack supplies (after 1.3a) with shelf stock/cap, and Shelving (+5 to every cap,
$40 × 1.5ⁿ). After "Skip to" 1.6 (1.5 cleared): ×5 packs at 20% off, Hard Hat and Padded Vest. Hydroponics shows seed
packets: click one to plant it in the first empty tray.

**R6 (Shipping Desk):** debug "Skip to" 1.5 (clears 1.4) → 🚚 Shipping Desk in Supply (Quartermaster is gone). One
Kepler Mining contract is waiting: it wants produce you can grow (wheat at Hydroponics Lv 1) and shows its offers. Give
wheat/lime via debug, press Ship, answer the customs form (debug "Current answer" shows the reference): ★★★ doubles the
imports and rolls the outpost's gear table (result panel + log). The goods go either way. Next contract in 8 min (debug
Fast-forward). Shipping Lv 2 adds a slot and brings The Supply Requisition (1.5). Set Shipping Lv 5 → Cantina Rigel; a
Comet Ice/Nebula Syrup shipment shows a "RARE RECIPE!" banner and the drink appears (NEW) on the Bar menu while held.
Lv 8: some contracts are ⏱️ Rush (10 min, imports ×2). Lv 10: pin a contract as a standing order. Cargo has no Sell panel.

**R5 (Levels and roadmaps):** new game → Bar and Hydroponics each start with a roadmap strip (level, XP bar, next 3
nodes); click it to unroll the full roadmap (✔ reached, 🔒 waiting for a boss, "→ used in" cross-links on crops).
Hydroponics shows only plantable seeds (wheat at Lv 1) with "Bar shelf: 🌾 5/10" under each packet. Debug "Set level"
hydroponics 2 → within a second a "HYDROPONICS LEVEL 2!" banner lists "🍋 Lime (starter: 3 Lime Seeds)", the Lime packet
appears with a NEW badge (cleared once you pick it). Bar Lv 2 → Margarita (+3 ice) with NEW in the menu and on its
customers. Hydroponics Lv 6 shows Sugarcane locked until debug "Skip to" 1.4 (the Overgrown Lab cleared). Concept check
(debug button): a right answer gives +25 job XP.

**R4 (Bar rework):** new game → Bar: one customer wants a Wheat Beer (★☆☆☆☆ +0 / 0.02 m/s²), ingredients shown (wheat ✓,
water free). Accept → pour each line as its own coloured layer (hold POUR/TRICKLE or Space/Shift, Enter for the next line;
debug "Current answer" shows the mL). Serve: money, XP, "+0.0018 m/s²" pop in the stat bar, streak ×1.05. Turn away resets
the streak. A new customer sits down every 40 s (also offline: fast-forward fills every seat). Snacks: debug "Skip to" 1.3b
(beats 1.3a: +5 dough, 5 salt), a Pretzel customer appears → hold Extrude (Space), Enter: permanent Mass. Cargo sells ice
from the start and dough/salt/bun/synthmeat/cheese after 1.3a, only up to the shelf cap. Hydroponics harvests overflow to the
Cargo hold (shown under the shelf), then compost. The Snack Extruder tab is gone (merged).

**R3 (stats and bosses):** new game: Force 60 N = 60 kg × 1 m/s². Hover Mass/Accel in the stat bar for the breakdown.
The strip under the stat bar (every tab) shows the boss HP, a yellow "one hit" bar at the same scale and "hits to kill: 6";
clicking it opens the boss tab. Answer one (debug "Current answer"): hits drop to 5. Buy Work Boots at Cargo: Mass +5% with
a green "+3 kg" pop, hits to kill updates. Debug "Skip to" 1.3b: the strip and boss tab say "arrives when you reach Bar Lv 4";
debug "Set level" Bar 4 brings it in. Beating a boss shows a big UNLOCKED banner naming the system (1.3a also gives 5 dough
and 5 salt). The Crew File tab and mastery panels are gone (mastery is still recorded, hidden).

**R2 (chapter 1 only):** open the game with an old save (or any save): "Station refurbished" notice, then the new start:
$20, 5 wheat, 3 wheat seeds, a wheat tray already growing with CASSIE's pre-filled answer (Hydroponics). The sidebar only
shows unlocked chapter 1 tabs (locked tabs are hidden). Debug: "Unlock everything" adds no chapter 2–3 tabs; the item,
job and boss lists only offer chapter 1; no "Force jam"/"Force incident". Debug "Skip to" The Gala and beat it (autoplay or
"Current answer"): "Chapter 2: coming soon" with time played, Force, recipes mastered and gear found; the boss tab keeps a
"Show run stats" button.

**R1 (bug fixes):** start a new game.
- Hydroponics: pick Wheat, type `9999` → "That's longer than any wheat has ever grown." and the seed is kept. Enter the right
  time (debug "Current answer"), then debug "Fast-forward 10 min": the tray shows a big **Harvest** button and waits (no
  auto-harvest; the sidebar dot means a tray is ripe). Click it: "+N 🌾 ★ Perfect!". Plant with a time 30% off and harvest:
  "withered", no produce, no seeds. **Discard** on any planted tray asks to confirm and empties it.
- Calculator: on the Bar tab "→ Put result in the answer box" is greyed out with a tooltip. On the boss tab, type `2+3`,
  Enter, press it, submit: the calculator input clears. Red toasts are readable now (white text).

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

- 2026-12-04 N1: the rest of the §10 cut list (arrival timers, shelf caps, cargo hold, compost, the Cargo tab and gear
  shop, imports, hidden mastery) goes when N3 (Bar), N4 (Hydroponics) and N5 (Shipping/Locker) rebuild those systems;
  removing them now would leave the game unplayable between milestones.
- 2026-12-04 N1: fonts live in `fonts/` (OFL licence files beside them); `css/style.css` keeps the game's class names
  and takes its look from `docs/mockups/station.css`. Sidebar tabs get a `d-<dept>` class for their LED colour.
- 2026-12-04 N1: "Shipping Desk" is "Shipping" in the sidebar (it fits; matches the mockups).

- Owner 2026-12-03: Station Log footer removed (events still recorded, rare ones toast; no idle CASSIE quips). CLAUDE.md: synthesized sounds and feedback juice allowed, Ch2–3 code to be deleted. `REDESIGN.md` v2 awaits approval. Owner: old saves can be wiped at the rebuild. Slots give choice (seats, order slots); Bar active in Ch1, Hydroponics soft idle capped by trays; Bar Manager after the Gala. No boss stat rewards: Mass from crop stars, snacks, gear; Accel from recipe stars, job levels, a streak buff. Mastered (★5) recipes and crops stop asking their maths (Muscle Memory, Auto-Timer); occasional, thematic "lenses" add a later concept to an old job (optional, pays into the current chapter).
- R8 (balance, from `tests/balance-sim.mjs`): XP tables bar [0,25,60,110,180,270,390,540,720,950], hydro
  [0,35,85,160,260,390,550,750,1000,1300], shipping [0,50,120,210,320,450,600,780,1000,1250]; recipes fill in 5 points
  (was 10) and give more Accel (Wheat Beer 0.04 … Starfruit Sling 0.12; rares 0.10–0.11); snacks give 0.9–3.6 kg (Lunar
  Pretzel 6); Gala 550 N per phase (was 650). Other boss HPs unchanged: learners meet each at ~6 hits.
- R8: measured learner Force is below the SPEC §11 first-guess table late on (≈100–118 N at the Gala vs 164): a learner
  spends about half of the chapter on boss answers, so fewer recipes fill. Pacing (the stated target) was tuned instead.
- R8 bug fix: `B.prices` listed `ice` twice; the second entry erased its buy price, so ice could not be bought (every
  Margarita and Berry Smash was turned away). A test now checks every Cargo item has a price.

- R7: buying gear equips it when its slot is empty (or only the jumpsuit is there); otherwise it waits in the Locker.
  The gear shop never sells an item you own (one copy each). The Grey Jumpsuit can't be taken off.
- R7: Cargo tier 2 = ×5 packs at `shop.bulkDiscount` (80%) of the price, plus Hard Hat and Padded Vest ($350, +10% Mass).
- R7: the old right-column inventory (`ui/inventory.js`) is kept for shelved chapters but renders nothing without its pane.
- R7: Locker icon is 👕 (🧍 is newer than Windows 10).

- R6: contract size: each wanted kind is `shipping.wantBase` (5) × (1 + 12%/level) × 0.75–1.25 (imports ÷4); offers are one
  weighted roll of the outpost table per wanted kind (a rare import wanted by Rigel counts as 3 rolls); Customs ×2 both.
- R6: outposts only want produce whose crop you've unlocked and imports you've received at least once.
- R6: a newly opened slot (unlock, level-up) gets a contract at once; after that, empty slots refill every `refreshMin`.
- R6: the customs-form problem is generated with the contract, so a reload never rerolls it. Shipment templates (10, `ship:
  true`) take the outpost's name and crew; the other 18 stay for the Manuals' practice.
- R6: imports ×stars round to whole units; upgrades (Customs) and gear rolls are not multiplied. Imports go to the shelf, then
  the hold. Seeds and Cheat Sheets go to the inventory.
- R6: duplicate gear adds a star (max ★5, nothing more after that). Stars scale fractional effects (Mass %, tips %, tolerance)
  but not whole-unit ones (Watering Pack +1 produce, Lucky Dice +1 roll).
- R6: Golden Jigger is now pour tolerance +25% at the Bar (SPEC §4.5), not "all ch1 minigames". Lucky Dice: ★★★ +1 gear roll.
- R6: Cargo tier 2 sells only the Hard Hat until R7 adds the Padded Vest; coffee/starfruit seeds come from Verdant.
  Customs Office is on the Shipping roadmap at Lv 1 with the 1.5 boss lock.
- R6: new gear icons avoid post-Windows-10 emoji: Lead Apron 🛡️, Miner's Helmet 🔦, Chef's Hat 🎩, Bartender's Vest 👔.

- R5: roadmap nodes (`B.roadmaps`) are the list the UI shows; the rules live in their own tables (`B.recipes[].level`,
  `B.crops[].level`, `bar.seatsAtLevel`, `hydro.traysAtLevel`) and `tests/roadmap.test.mjs` checks they agree.
  `syncRoadmaps` runs each tick: a node reached (level + boss lock) fires once (starter, NEW badge, log line, banner line).
  New games mark level 1 nodes done silently.
- R5: starters: 3 seeds for a crop; 3 of each Cargo supply for a recipe/snack (imports and produce are not given).
- R5: NEW badges clear on first use (picking the seed, accepting the order), not on sight.
- R5: concept checks give `balance.concepts.xp` (25) job XP; the old timed buff code stays only for shelved jobs.
- R5: the level-up banner is non-blocking (top of the screen, 5 s, click to dismiss) so it never interrupts an answer.
- R5: Mutant Starfruit substitutes for Starfruit at the Bar (`bar.substitutes`), real starfruit used first.
- R5: Irish Coffee needs greenhouse sugarcane without its own lock: its import already needs the 1.4 boss, which comes after 1.3c.

- R4: a serve pays at the streak built so far, then the streak steps up; a serve below 0.7 pays ×1 and resets it.
  Tips (quality ≥ 0.9) are multiplied by the streak too. Tourist and Regular tip multipliers stack (×4 for both).
- R4: snack customers appear with probability `bar.snackShare` (0.4) once snacks unlock; within drinks/snacks it's uniform.
- R4: each drink recipe defines its pour lines in `B.recipes[id].lines` (name, by vol/mass, ρ, target mL range, optional
  lines). Ice is poured as "crushed ice" by volume. Glass guarantee: targets are scaled to ≤ 92% of the 255 mL budget and the
  order is regenerated until the exact answers fit (tested on 500 orders per recipe, tourists too).
- R4: snack unit pools: Pretzel mm/cm/m, Hotdog adds in/ft, the rest add yd (`B.snacks[id].diff`).
- R4: shelf/hold live in `systems/storage.js`; roadmap shelf bonuses (Bar Lv 4, Hydroponics Lv 9) and the Shipping Lv 7 hold
  bonus are already applied from `B.storage`. Salt costs $1 (prices are whole dollars).
- R4: the Golden Jigger no longer drops from perfect drinks (SPEC: it comes from Cantina Rigel). Concept checks still give the
  old buff until R5.
- R4: `tests/syntax.test.mjs` parses every `src` file as a module, so UI-only syntax errors fail `node --test`.

- R3: boss rewards set both the new flag and the old one the current views read (`snacks`+`kitchen`, `shipping`+`quartermaster`,
  `greenhouse`+`hydroTier2`, `tourists`+`barTier2`, `cargoTier2`+`shopTier2`) until R4–R7 replace those views. Overkill loot removed.
- R3: drink recipe numbers (`B.recipes`) and the new supplies/imports items exist now so stats and boss gifts can use them; the
  Bar starts using them in R4. Gear stars live in `state.gearStars`; Hard Hat is +4% Mass (its Refinery bonus is shelved).
- R3: ice is a chapter 1 supply item now (it was a chapter 2 ore). Comet Ice uses ☄️ (🧊 is newer than Windows 10).
- R3: "hits to kill" = ceil(HP / one-hit damage); the precision bonus is not counted in it. Stat pops show 2 significant figures.

- R2: shelved items carry `ch: 2|3` in `content/items.js`; `systems/content.js` (`chapterOn`, `itemOn`) is the one gate used by
  tabs, bosses, loot, boss rewards, the shop, debug and the tick. Shelved tests run with the gate opened (`withChapters(3)`).
- R2: locked tabs are hidden everywhere (SPEC §4), not only shelved ones. The Gala now unlocks `chapterEnd` only.
- R2: saves below v3 are replaced by a fresh game flagged `refurbished` (notice on boot). `save()` is a no-op while resetting
  (the hard reset could previously be undone by the `visibilitychange` save during reload).
- R2: the first tray's grow time is `balance.start.firstGrowMin` (1 min) with the answer already entered (×1.5 perfect yield).
  The seated customer and free Station Water come with the Bar rework (R4); base Mass 60 with the stats rework (R3).

- R1: the "blank red popup" was a red toast with red text; toasts now use white text. Withered harvests give no XP either.
  Hydro-Timer (shelved) trays still self-harvest. Calculator clears on any `answerBox` submit (a DOM `answer-submitted` event).

- **Rework design (2026-12-03, agreed with the owner in chat; full rules in SPEC):** Force = (60 + food Mass) × (1 + Σ gear %) ×
  (1 + Σ recipe Accel bonuses); gear gives Mass % or utility only, duplicates add stars; recipes fill their own Accel bonus;
  bosses unlock systems, never stats; no damage floor, hit cap HP/3; Bar + Kitchen merged as "Bar" with seats, Accept/Turn
  away, no patience, streak (reset by turn-away or quality < 0.7); harvest by click only; levels 1–10 per job with roadmaps,
  locked content hidden; ingredient shelf caps + cargo hold; no selling; Quartermaster replaced by the Shipping Desk
  (export surplus, Fermi customs form, imports + rare gear); mastery hidden; chapters 2–3 shelved; saves wiped.
- Rework choices made while writing the spec (owner can override): Bar/Hydro/Shipping roadmaps and recipe tables as in
  SPEC §4; some bosses wait for the job level that teaches their maths (1.3b at Bar Lv 4, 1.3c at Hydro Lv 3, 1.5 at
  Shipping Lv 2); the 1.3c boss gates sugarcane; imports aren't ordered until the Shipping Desk is open; rare recipes are
  only ordered while you hold their ingredient; hold-full harvest excess is composted; concept checks give XP instead of
  a timed buff; gear stars add +12.5% of base effect each, max ★5.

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

- N1: the Bar, Hydroponics, Shipping and Cargo screens are the old systems in the new look (seat cards, shelf, contracts);
  N3–N5 rebuild them as in REDESIGN.md. Problem prompts use MathML in the browser's maths font, not Exo 2.
- N1: the narrow (< 900 px) layout was not rechecked after the restyle.
- Expert pacing is ~45–50 min in the simulation (SPEC target ~30): the job-level boss gates (Bar 4, Hydroponics 3,
  Shipping 2) and minHits 3 set a floor. Lower `bossRequires` levels or early XP further if real experts find it slow.
- The balance simulation is a model, not a playtest: real timings per answer should replace its guesses after the owner's
  first playthrough.

- MathML uses the browser's maths font, which looks a little different across browsers (Chrome vs Firefox).

- Golden Jigger's "+25% tolerance in all ch1 minigames" applies to the Bar, Snack Extruder and Hydroponics accuracy, not to
  Quartermaster's log-scale bands.
- Balance numbers were tuned with a headless simulation (R8), not a human playtest yet.
- OpenStax URLs could not be verified from the build environment (openstax.org is outside its network allowlist). They use the standard slugs (e.g. `pages/1-3-unit-conversion`); check them once in a browser.

## Owner feedback log

_(Paste batched feedback here or in chat, labelled **bug** or **design**. Newest first.)_

- 2026-12-03 **bug**: hydroponics accepts any grow time (tray locked forever); a 1 s grow returns seeds; "Put result in answer box"
  shows a blank red popup with no answer box; submitting should clear the calculator. **Planned in R1.**
- 2026-12-03 **design** (playtest): the game feels meaningless. Bar/Snacks/Hydroponics only fill an inventory and money that
  do nothing; Force and bosses feel disconnected; levels don't feel like anything; the Snack Extruder has no purpose.
  Requests: merge Bar and snacks; hydroponics feeds drinks, Cargo feeds snacks; snacks give Mass, drinks give Accel;
  Force shown as a yellow bar under the boss HP; remove maxSolves; stacked pour layers. Discussed at length; result is the
  Chapter 1 rework in SPEC. **Spec approved 2026-12-03.**

- 2026-12-03 **bug**: logo animation restarts (stat bar rebuilt every tick); native scrollbars on hover; yellow outlines clipped or
  overlapping; `§` reads as a digit; reloading a tab rerolls the problem. **All fixed.**
- 2026-12-03 **design**: built-in calculator with "send to answer", scratchpad, number pad. **Done.**
- 2026-12-03 **design**: Bar/Kitchen orders random, weighted toward harder ones as they are solved; served to the customer (not the
  inventory); no timed drink buffs; funny random drink names and ingredients. **Done** (SPEC §4.1–4.2 updated).
- 2026-12-03 **design**: render maths with LaTeX or similar; explain units when first introduced; boss at the top of the list. **Done.**

- 2026-12-03 **design**: UI text too small; make it bigger, more colourful, fun, "janky early-2010s Flash game". No emoji
  Windows 10 can't show. Drop the Pages setup steps from the README. **Done** (SPEC §9 updated).
