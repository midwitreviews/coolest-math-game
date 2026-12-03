# Force Station: 3-Chapter Demo Spec

This is the build spec for a playable vertical slice covering chapters 1–3 of
[OpenStax University Physics Vol. 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction).
`DESIGN.md` describes the full game. This file is the source of truth for what to build now.
If the two disagree, this file wins.

**Goal of the demo:** prove the loop is fun. Success means a tester voluntarily goes back
to an earlier minigame to chase a specific drop or bonus.

**Priorities:** everything functional > correct math > clear UI > looks. No beautification
passes. Use a consistent, readable SS13-flavoured look (see "Look and feel") and move on.

---

## 1. Tech constraints

- Plain HTML + CSS + JavaScript ES modules. **No build step, no framework, no npm runtime
  dependencies.** It must run by serving the repo root with any static server
  (`python3 -m http.server`) and on GitHub Pages.
- Rendering: DOM for UI; `<canvas>` for the turret, pod and similar minigame views.
- **No audio of any kind.**
- No network calls at runtime (no multiplayer, no analytics). Fonts are local or
  system monospace.
- Save to `localStorage`. Versioned JSON with a migration function per version bump.
  Autosave every 10 s and on `visibilitychange`. Settings offer export/import (base64
  string) and a hard reset with a confirm.
- Tests: Node's built-in runner (`node --test`), no dependencies. Optional browser smoke
  test with Playwright (`tests/smoke.mjs`), which is available in the cloud dev
  environment but must not be required to play.
- Seedable RNG (e.g. mulberry32) used everywhere randomness matters, so generators are
  testable and reproducible.

### Suggested layout

```
index.html
css/style.css
src/
  main.js            boot, game loop (requestAnimationFrame + 1 s logic tick)
  balance.js         EVERY tunable number lives here (see §11)
  state.js           state shape, save/load, migrations, offline catch-up
  rng.js, format.js  seeded RNG; SI-prefix and unit formatting
  events.js          single emit() for drops, boss clears, level-ups (feeds the log)
  systems/           stats, mastery, automation, loot, economy, buffs, jobs(xp)
  problems/          one file per problem type (see §3), plus registry.js
  content/           items.js, recipes.js, drinks.js, crops.js, bosses.js,
                     manuals.js, cassie.js (AI lines), fermi.js (question bank),
                     concepts.js (multiple-choice concept checks)
  minigames/         bar.js, extruder.js, fermi.js, hydroponics.js, refinery.js,
                     turret.js, pod.js
  ui/                layout, sidebar, statbar, equipment, inventory, shop,
                     fabricator, boss, manual, log, modal, debug
tests/
```

---

## 2. Core rules (apply everywhere)

### 2.1 Stats

```
Force (N) = Mass (kg) × Accel (m/s²) × product of multipliers
Mass  = 60 base + gear mass + permanent food mass + exotic matter absorbed
Accel = (1.0 base + gear accel) × (1 + 0.01 × total mastery ranks)
```

- The stat bar is always visible: Force, Mass, Accel, spacebucks ($), current boss and its HP.
- Every number with a unit uses SI-prefix formatting (`1.24 kN`). A settings toggle
  switches to scientific notation.
- Hovering an item shows its ΔForce if equipped.

### 2.2 Problem answers and tolerance

- Numeric input accepts decimals, negatives and `e` notation (`3.2e4`). No unit typing:
  the unit is always shown next to the box.
- Relative error `e = |input − answer| / |answer|`. Use absolute error when the answer is
  near 0 or is an angle (angles compare modulo 360°).
- **Bosses:** correct if within the boss tolerance (`balance.boss.tolerance`, 1%).
- **Minigames:** graded continuously. `accuracy = clamp(1 − e / tol, 0, 1)` with the
  per-minigame `tol` from balance. "Perfect" is `e ≤ balance.perfectThreshold` (2%).

### 2.3 Bosses: the soft Force gate (HP-as-solves)

- Bosses are linear and mandatory. Each one unlocks the next section's content.
- A boss has HP in newtons. Each **correct** answer deals
  `max(Force × precisionMult, HP_max / balance.boss.maxSolves)` damage.
  - `maxSolves = 6`: an expert at base Force always wins in at most 6 correct solves.
    A strong player can win in 1. **At least one correct solve is always required.**
  - `precisionMult`: from section 1.6 onward, answers within 0.1% deal ×1.5 and answers
    within 0.5% deal ×1.2.
- Wrong answers do nothing. No penalty, no cooldown. Every attempt (right or wrong)
  rerolls the numbers.
- Overkill: damage beyond the remaining HP becomes bonus loot rolls
  (1 extra roll per full `HP_max × 0.5` of overkill, max 3).
- Certification bosses have 3–4 **phases**, each its own problem type and HP bar.
- A boss screen shows: story blurb, problem, answer box, HP bar, **Study** button (opens
  the Training Manual for that problem type) and, if owned, a **Use Cheat Sheet** button.
- Cheat Sheet (consumable: tipped by Bar customers for perfect drinks, and in loot tables): shows the generator's
  `steps` one at a time. The player still types the final answer.
- Defeating a boss: CASSIE line, log entry, rewards, unlocks.

### 2.4 Mastery (per problem type)

- Tracks a rolling window of the last 20 **manual** minigame solves
  `{accuracy, seconds}`. Boss answers do not count; they are tests, not practice.
- Rank is the highest rank whose rule holds (`balance.mastery.ranks`):

| Rank | Min solves in window | Mean accuracy | Speed |
| --- | --- | --- | --- |
| 1 | 5 | ≥ 0.50 | any |
| 2 | 10 | ≥ 0.70 | any |
| 3 | 15 | ≥ 0.80 | any |
| 4 | 20 | ≥ 0.88 | median ≤ par time |
| 5 | 20 | ≥ 0.95 | median ≤ 0.7 × par |

- Store the **peak** rank. Unlocks never get taken away. The jam system (§2.6) handles review.
- Each rank adds +1% Accel (see 2.1). Rank 3 unlocks that type's automation blueprint
  (where one exists).
- Each minigame view shows mastery rank and progress toward the next rank for the current
  problem type.

### 2.5 Job levels

- Each job (Bar, Kitchen, Quartermaster, Hydroponics, Refinery, Point Defense, Courier) has
  XP and a level from 1 to 50 for the demo. Use the RuneScape-style curve, scaled in
  balance.
- Levels unlock recipes, crops, drop-table tiers and harder, better-paying variants, as
  listed per minigame below.
- Automated actions give 25% XP.

### 2.6 Automation

- An automation module is crafted at the Fabricator, after its blueprint unlocks at
  mastery rank 3, and installed into an **automation slot**.
- Slot count comes from the equipped ID card: Assistant 1, Technician 2, Engineer 3,
  Quartermaster 4.
- Output per minute = `module.baseRate × (0.6 + 0.08 × max(0, rank − 3)) × gear bonuses`.
  It consumes inputs (e.g. ingredients) the same way manual play does. It pauses if inputs
  are missing.
- After automation, manual rounds of that type pay `balance.automation.manualRewardMult`
  (0.2) of base rewards and 50% XP.
- **Overclock:** 5 consecutive manual accurate solves (≥ 0.8) of that type give one stack
  of +5% output for 60 min, up to 5 stacks.
- **Jams:** each module has `nextJamAt`. The intervals after the last manual solve of that
  type are `[1 d, 3 d, 7 d, 14 d]`, advancing one step per cleared jam. A jammed machine
  stops. Clearing it means solving one problem of that type in a popup. The payout is 8×
  a normal round plus 3 rare-drop rolls. Jams never destroy anything.
- **Offline progress:** on load, simulate elapsed time (cap 8 h) for automation,
  hydroponics growth, refinery and fabricator queues, and buff expiry. Show a "While you
  were away" summary.

### 2.7 Loot and events

- All drops go through `loot.roll(tableId, rng, modifiers)`. Tables live in
  `content/` with weights.
- Every drop, level-up, boss clear and rare event calls `events.emit(...)`. The **Station
  Log** ticker at the bottom shows them, with CASSIE quips mixed in. (Multiplayer is out
  of scope, but this single choke point is where it would plug in later.)
- Rare drops get a highlighted log line and a toast.

### 2.8 Concept checks

- In any minigame round, a 4% chance of a one-try multiple-choice concept question
  (`content/concepts.js`, about 6 per chapter).
- Correct: +10% output for that job for 10 min. Wrong: CASSIE sass, nothing lost.

### 2.9 CASSIE (station AI narrator)

- CASSIE (Central Administrative Station Supervision Intelligence Entity) is a sarcastic,
  passive-aggressive corporate AI in the SS13 tradition. Text only, never voiced.
- First-visit tutorial popup for every tab (2–4 short lines, dismissable, re-readable from
  a "?" button).
- Event quips: boss fail, boss clear, rare drop, level-up, jam, concept check, idle return.
  Write at least 60 lines in `content/cassie.js`, chosen at random per event. Keep it PG,
  dry and corporate ("Your performance has been noted. By whom is classified.").

---

## 3. Problem types

Every problem type is one module exporting:

```js
export default {
  id: 'unit-volume',
  section: '1.3',                 // OpenStax section
  openstax: 'https://openstax.org/books/university-physics-volume-1/pages/1-3-unit-conversion',
  par: 20,                        // par seconds for mastery speed rules
  generate(rng, difficulty) {     // difficulty 1..3
    return { prompt, params, answer, unit, tol, steps: [ 'text…', … ] };
  },
};
```

- `steps` is a worked solution, ending with the answer, used by manuals and Cheat Sheets.
- **The same generator feeds the minigame, the boss, the jam popup and the manual's
  worked example.**
- Each type needs a test (see §10).
- OpenStax section URLs follow the pattern `pages/<ch>-<sec>-<slug>`. **Verify each URL
  once** (fetch it) and fall back to the chapter intro page if one 404s.

| id | Section | What it asks | Used by |
| --- | --- | --- | --- |
| `unit-volume` | 1.3 | Convert between mL, L, cL, fl oz (29.5735 mL), cup (236.588 mL), tsp, tbsp | Bar, bosses |
| `density` | 1.3 | Mass ↔ volume with ρ in g/mL, g/cm³ or kg/m³ | Bar syrups, Refinery precision pour, bosses |
| `unit-length` | 1.3 | in, ft, yd, mm, cm, m | Snack Extruder, bosses |
| `unit-rate` | 1.3 | Rates in mixed units (mm/min vs cm/h) → time | Hydroponics, bosses |
| `dimensional` | 1.4 | Find the exponent n that makes an equation dimensionally consistent | Bosses, concept checks |
| `fermi` | 1.5 | Order-of-magnitude estimate (graded on a log scale, see Quartermaster) | Quartermaster, boss |
| `sigfigs` | 1.6 | Compute and report with correct significant figures (answer graded as a string: value and sig-fig count) | Boss, precision mechanic |
| `vec-angle` | 2.2 | Angle of a vector from components (atan2, degrees CCW from +x) | Turret |
| `vec-components` | 2.2 | Components from magnitude and angle; magnitude from components | Turret range focus, bosses |
| `vec-add` | 2.3 | Resultant or difference of vectors (aim from an offset turret) | Turret offset mode, bosses |
| `dot-product` | 2.4 | Scalar product, projection, angle between vectors | Turret shield mode, bosses |
| `const-velocity` | 3.1 | t = d / v, mixed units allowed at difficulty 3 | Pod mode A |
| `avg-velocity` | 3.1 | Average velocity (signed) vs average speed over multi-leg trips | Pod route audit, bosses |
| `inst-velocity` | 3.2 | v(t) = dx/dt for polynomial x(t) (calculus review) | Pod telemetry, bosses |
| `kinematics` | 3.4 | Constant-acceleration equations: flip time t = √(d/a), braking distance v₀²/(2a), etc. | Pod mode B, bosses |
| `free-fall` | 3.5 | Fall time / release delay with planet g (sometimes in ft/s²) | Drop Pods, bosses |
| `integrate-accel` | 3.6 | Integrate a(t) or a growth rate r(t) = a + bt; solve the resulting quadratic | Hydroponics advanced crops, bosses |

---

## 4. Chapter 1: Units and Measurement

Tabs unlocked at start: **Bar**, **Hydroponics**, **Cargo Shop**, **Equipment/Inventory**,
**Training Manuals**, **Current Boss**. Others appear as bosses unlock them. Locked tabs
are visible, greyed out, and say what unlocks them.

### 4.1 Bar (Service): `unit-volume`, `density`

_Redesigned 2026-12 (owner feedback): no recipe menu, no ingredient inventory, no drink items or
timed buffs. Drinks are served straight to the customer._

- **Orders arrive at random.** A random customer (the Clown, a sleepy Botanist, ...) orders a
  randomly named drink (*Airlock Mule*, *Clown Car Daiquiri*, ...) with random silly ingredients
  in mixed units, e.g. *4.3 cL recycled water (do not ask) · 12 g honey (ρ = 1.42 g/mL)*.
  Names and ingredients don't have to stay consistent; the maths does.
- **Complexity tiers** (`balance.bar.tiers`) keep the learning progression: 1 ingredient in
  mL/cL/L → 2 ingredients → one given by mass (density) → fl oz (difficulty 2, needs the 1.3b
  boss) → cups/tbsp/tsp and kg/m³ (difficulty 3) → 4 ingredients with 2 by mass. Tiers unlock
  by Bar level.
- **Weighting:** each unlocked tier has a weight. It ramps up as the tier below is served well
  (quality ≥ 0.7) and fades as the tier above is served well, so orders drift toward harder,
  better-paying ones as the player gets good. The Bar tab shows the current order mix.
- **Pour:** for each ingredient, hold **Pour** (25 mL/s) or **Trickle** (4 mL/s) and
  release. The glass shows an mL-graduated gauge. The target is never shown in mL, so the
  player has to convert. Holding either button = mouse/touch hold or holding Space/Shift.
- **Grading:** per-ingredient accuracy (tol 15%). Drink quality = mean accuracy.
  Perfect = every ingredient perfect.
- **Rewards:** $ = tier price × quality (+ tip if quality ≥ 0.9), and XP. Nothing goes into the
  inventory, except: a perfect drink has an 8% chance that the customer tips a **Cheat Sheet**.
- The current order is saved until it is served: reloading or switching tabs never rerolls it.
- **Signature rare:** *Golden Jigger* (trinket), 1/400 chance per **perfect** drink.
  +25% tolerance in all ch1 minigames; perfect Refinery pours give +1 ingot.
- **Automation:** *Auto-Dispenser* (blueprint at `unit-volume` rank 3). It serves random orders
  (same tier weights) at quality 0.8.

### 4.2 Kitchen: Snack Extruder (Service) `unit-length`

- Unlocked by the 1.3 Shift Evaluation (the first boss).
- **Order:** a random customer orders a random unlocked snack: "0.42 yd hotdog", "14 in pretzel",
  "0.8 m sandwich". Sandwiches unlock at Kitchen level 4, subs at 8, the Gravmelon Tart after the
  3.6 boss. Hold **Extrude**: the snack grows along a cm ruler (and accelerates slowly the longer
  you hold, so it's not trivial). Release.
- **Grading:** tol 12%.
- **Rewards:** $ = snack price × accuracy (+ tip at ≥ 0.9) and XP. The snack goes to the
  customer, not the inventory. No ingredients needed.
- **Automation:** *Auto-Extruder* (`unit-length` rank 3): serves random snacks at quality 0.8.

### 4.3 Quartermaster's Guess (Supply): `fermi`

- Unlocked by the 1.4 boss.
- Price-is-Right style. A Fermi question, randomized from a bank of at least 15 templates
  with parameters (crew size, shift length, ...). Each template computes its own reference
  value.
- The player types an estimate. Score = `|log10(guess / ref)|`: ≤ 0.15 perfect, ≤ 0.5
  good, ≤ 1.0 partial, else miss.
- **Rewards:** salvage crates (perfect 2, good 1, partial 30% chance). $ small.
- Max 10 guesses per real hour (stated by CASSIE as corporate policy) so crates stay
  valuable.
- No automation: Fermi estimating stays manual on purpose.

### 4.4 Hydroponics (Service): `unit-rate`, later `integrate-accel`

- Unlocked at start. 4 trays (+2 at Hydroponics level 10).
- Plant a seed. Each crop shows its growth rate in odd units and its harvest height
  ("grows 0.35 mm/min, ready at 42 cm"). Plant height is **not** shown.
- The player enters **minutes until harvest**. The tray then auto-harvests at that time.
- Yield multiplier by error: ≤ 2% perfect (×1.5 plus 15% chance of a bonus seed);
  ≤ 10% ×1.0; ≤ 25% ×0.6; > 25% ×0.25 ("withered").
- Growth runs in real time (2–20 min per crop) and continues offline.

| Crop | Lvl | Grow time | Produce |
| --- | --- | --- | --- |
| Lime | 1 | ~3 min | sells |
| Wheat | 1 | ~4 min | sells |
| Berries | 4 | ~6 min | sells |
| Coffee | 8 | ~10 min | sells |
| Starfruit | 12 | ~15 min | sells |
| Advanced: Gravmelon | — (unlocked by the 3.6 boss) | r(t) = a + bt | sells high; also unlocks Gravmelon Tart orders in the Kitchen (via the 3.6 boss) |

- Advanced crops (after the 3.6 boss) use `integrate-accel`: the rate grows linearly, so the
  player solves `aT + bT²/2 = H` for T.
- **Signature rare:** *Mutant Starfruit seed*, 5% chance on a perfect Starfruit harvest.
- Seeds: a harvest returns 1–2 seeds; basic seeds are also sold at the shop.
- **Automation:** *Hydro-Timer* (`unit-rate` rank 3). Harvests at 90% accuracy and replants
  the same seed.

### 4.5 Refinery (Engineering): `density` (manual bonus)

- Unlocked by the 2.2 boss, which is the first point where ore exists. It's grouped
  with Engineering in the sidebar.
- **Queue:** put ore in and get output after a timer. This is idle and always available.

| Input | Output | Time |
| --- | --- | --- |
| 3 iron ore | 1 iron ingot | 20 s |
| 3 copper ore | 2 copper wire | 20 s |
| 4 silicate | 1 glass | 25 s |
| 2 ice | 1 coolant | 15 s |
| 3 gold ore | 1 gold leaf | 40 s |

- **Precision Pour** (optional, manual): "Fill a 250 cm³ mold with molten iron
  (ρ = 7.87 g/cm³). How many grams?" Accuracy ≥ 0.9 doubles that batch's output.
- Exotic matter is not refined. It's **absorbed** from inventory for +5 kg permanent Mass
  each (separate from the food cap).

### 4.6 Chapter 1 bosses

| Order | Boss | Problem type | HP (N) | Unlocks / reward |
| --- | --- | --- | --- | --- |
| 1.3a | The Health Inspector | `unit-volume` | 150 | Kitchen; $50 |
| 1.3b | The Syrup Smuggler | `density` | 190 | Bar recipes tier 2; Rubber Gloves |
| 1.3c | The Overgrown Lab | `unit-rate` | 230 | Hydroponics crops tier 2; 2 salvage crates |
| 1.4 | The Pedantic Auditor | `dimensional` | 270 | Quartermaster's Guess |
| 1.5 | The Supply Requisition | `fermi` (tolerance: within ×2 of reference) | 310 | Cargo Shop tier 2 |
| 1.6 | The Rounding Error | `sigfigs` | 350 | Precision damage bonus; Hard Hat |
| Ch1 Cert | **The Gala** (4 phases: `unit-volume`, `density`, `unit-length`, `sigfigs`) | 4 × 320 | **Technician ID** (2 slots), **Health Code Plaque** (trinket, Force ×1.10), Chapter 2 |

---

## 5. Chapter 2: Vectors

### 5.1 Asteroid Turret (Point Defense, Security): `vec-angle`, `vec-components`, `vec-add`, `dot-product`

- Unlocked by the Ch1 Cert.
- **View:** canvas grid with labelled axes in metres. The turret is at the origin. Each
  asteroid shows a label with its coordinates, e.g. `(−340, 125) m`.
- **Fire:** type an angle in degrees (standard position, CCW from +x), press Enter or Fire.
  The laser is drawn. It's a hit if the angular error ≤ the asteroid's angular radius
  `atan(r/dist)`. Small, far rocks are harder.
- **Range focus (optional):** also type the distance. Within 5% of the true magnitude
  doubles the ore from that rock. This teaches magnitude via `vec-components`.
- **Waves:** 5 asteroids per wave, each drifting off-screen after 20 s. Fast hits give a
  time bonus to ore. Missing costs nothing but time.
- **Modes**, unlocked by bosses:
  - Basic (start): turret at origin.
  - **Offset Turret** (after 2.2 boss): the turret is mounted at (a, b), and asteroid
    coordinates are given relative to station centre, so aim = target − turret
    (`vec-add`).
  - **Shield Calibration** (after 2.3 boss): debris vector **v** and shield normal angle
    are given; enter the absorbed component `v·n̂`. Each correct answer protects the
    station and pays out coolant and a crate chance (`dot-product`).
- **Asteroid fields** (selected from a dropdown; locked by pod range, §6.1):

| Field | Needs | Ore weights |
| --- | --- | --- |
| Near Belt | — | iron 70, silicate 25, copper 5 |
| Ice Ring | Pod Engine Mk II | copper 35, ice 35, iron 20, gold 8, exotic 2 |
| Deep Field | Pod Engine Mk III | gold 30, copper 25, ice 20, exotic 10, iron 15; rocks drift slowly while targeted |

- **Signature rare:** *Comet Heart* (trinket, +40 kg Mass). 1/300 chance per hit on a
  drifting rock in Deep Field.
- **Automation:** *Targeting Computer* (`vec-angle` rank 3). Mines the selected field.

### 5.2 Fabricator (Engineering)

- Unlocked by the 2.2 boss, along with the Refinery.
- A recipe list grouped by Gear / Components / Automation / Pod. Each recipe shows its
  inputs and whether you have them. One craft queue, with a 2nd queue at Refinery level 10.
- A recipe is visible once its blueprint is known. Blueprints come from salvage crates,
  bosses, job levels and mastery rank 3.
- Components:
  - Plating = 2 iron ingot.
  - Circuit = 2 copper wire + 1 glass.
  - Fuel cell = 2 coolant + 1 copper wire.

### 5.3 Chapter 2 bosses

| Order | Boss | Type | HP (N) | Unlocks / reward |
| --- | --- | --- | --- | --- |
| 2.2a | The Misaligned Satellite | `vec-angle` | 400 | Refinery, Fabricator, Offset Turret |
| 2.2b | The Lost Shuttle | `vec-components` | 460 | Blueprint: Mining Laser |
| 2.3 | The Tangled Tether | `vec-add` | 520 | Shield Calibration mode |
| 2.4 | The Rogue Welder | `dot-product` | 580 | Blueprint: Welding Visor |
| Ch2 Cert | **The Rogue Mining Drone** (3 phases: `vec-angle`, `vec-add`, `dot-product`) | 3 × 650 | **Engineer ID** (3 slots), **Drone Core** (trinket: Force ×1.10 while ≥1 module runs), Chapter 3 |

---

## 6. Chapter 3: Motion Along a Straight Line

### 6.1 Pod Courier (Supply): `const-velocity`, `kinematics`, `avg-velocity`, `inst-velocity`

- Unlocked by the Ch2 Cert.
- **View:** a 1D side-scrolling track with a distance scale, the pod at x = 0, and a dock at
  x = d.
- **Mode A: Cruise** (start, `const-velocity`). The pod cruises at speed v (set by
  engine tier). Enter burn time t. Docking clamps catch the pod where it is when the burn
  ends. Grading is by `|x − d| / d` with tol 10%.
- **Mode B: Burn-Flip-Brake** (after 3.1 boss, `kinematics`). Constant acceleration a from
  rest. Enter **flip time**. The pod accelerates until the flip, then brakes at the same
  rate, ending at `x = a·t_f²`. Variant: arriving at v₀, enter braking distance.
  Animate the pod and show a v–t graph after the run.
- **Mode C: Route Audit** (after 3.1 boss, `avg-velocity`). A trip log with 3–4 legs. Enter
  average velocity (signed). Quick, pays §.
- **Mode D: Telemetry** (after 3.2 boss, `inst-velocity`). The station's docking ring
  position is x(t) = polynomial. Enter v at time t to match speed.
- **Rewards:** delivery $ (scaled by accuracy and engine tier), Courier XP, crate chance.
- **Pod engines** (pod has one engine slot; fabricated):

| Engine | Recipe | Effect |
| --- | --- | --- |
| Mk I | starting | v = 20 m/s, a = 2 m/s² |
| Mk II | 4 plating, 2 circuit, 1 fuel cell | v = 60, a = 6; unlocks the Ice Ring field |
| Mk III | 6 plating, 4 circuit, 3 fuel cell, 2 gold leaf | v = 150, a = 15; unlocks the Deep Field |

- **Automation:** *Autopilot* (`kinematics` rank 3). Runs Mode B deliveries.

### 6.2 Drop Pods (part of the Courier tab): `free-fall`

- Unlocked by the 3.5 boss.
- Orbiting at height h above a planet with gravity g (some planets give g in ft/s²). A
  landing target passes directly below in T seconds. Enter the **release delay**
  `T − √(2h/g)`.
- Rewards are larger than deliveries. 5% crate chance.

### 6.3 Chapter 3 bosses

| Order | Boss | Type | HP (N) | Unlocks / reward |
| --- | --- | --- | --- | --- |
| 3.1 | The Late Courier | `const-velocity` + `avg-velocity` (alternating rolls) | 750 | Modes B and C |
| 3.2 | The Jittery Docking Ring | `inst-velocity` | 850 | Mode D; Calculus Refresher: Derivatives |
| 3.4 | The Runaway Cargo Train | `kinematics` | 950 | Blueprint: Jetpack |
| 3.5 | The Falling Crate | `free-fall` | 1,050 | Drop Pods |
| 3.6 | The Overclocked Grow-Lamp | `integrate-accel` | 1,150 | Advanced crops; Calculus Refresher: Integrals |
| Ch3 Cert | **The Meteor Shower** (4 phases: `kinematics`, `free-fall`, `inst-velocity`, `integrate-accel`) | 4 × 1,250 | **Quartermaster ID** (4 slots), **Courier's Medal** (Force ×1.15), **demo ending** |

- **Demo ending:** a summary screen with time played, Force, bosses cleared, mastery ranks
  and rares found, plus a CASSIE sign-off. "Chapter 4 coming soon." The game stays playable
  afterwards.

### 6.4 Incidents (optional bosses)

- After the Ch2 Cert, an Incident can appear: 15% chance per real hour, while none is
  active. It's visible for 45 min.
- Incidents mix two chapters, for example:
  - *Hull Breach*: `unit-volume` + `vec-add`.
  - *Meteor Swarm*: `vec-angle` + `kinematics` (after Ch3 opens).
- HP = 2 × the current boss HP. Incidents are the only source of **Lucky Dice**
  (trinket: +1 salvage crate roll) and give 3 loot rolls.

---

## 7. Items

Equipment slots: head, suit, gloves, boots, back, tool, ID, trinket ×2. Gear is
drag-and-drop onto a paper doll (a simple CSS figure with labelled slot boxes is fine).
Clicking also works on touch: select an item, then a slot.

| Item | Slot | Mass | Accel | Bonus | Source |
| --- | --- | --- | --- | --- | --- |
| Grey Jumpsuit | suit | 2 | — | — | start |
| Assistant ID | id | — | — | 1 automation slot | start |
| Rubber Gloves | gloves | 0.5 | — | Bar tolerance +5% | boss 1.3b / shop 60 $ |
| Hard Hat | head | 1.5 | — | Refinery speed +10% | boss 1.6 / fab: 3 iron ingot |
| Work Boots | boots | 2 | +0.2 | — | shop 120 $ |
| Oxygen Tank | back | 6 | +0.1 | — | shop 90 $ |
| Mag-Boots | boots | 4 | +0.5 | Courier pay +10% | fab: 4 iron ingot, 2 copper wire, 1 circuit |
| Mining Laser | tool | 3 | — | Turret ore +15% | fab (blueprint from 2.2b): 3 iron ingot, 2 circuit |
| Welding Visor | head | 2 | — | Turret hit window +10% | fab (blueprint from 2.4): 2 glass, 2 iron ingot |
| EVA Suit | suit | 15 | — | Ore yield +10% | fab (blueprint from crates): 4 plating, 2 glass |
| Jetpack | back | 10 | +1.0 | Pod pay +10% | fab (blueprint from 3.4): 6 iron ingot, 3 copper wire, 2 circuit, 2 fuel cell |
| Chef's Apron | suit | 1 | — | Snack Extruder pay +20% | crate |
| Technician / Engineer / Quartermaster ID | id | — | — | 2 / 3 / 4 slots | certs |
| Golden Jigger | trinket | — | — | see 4.1 | Bar rare |
| Comet Heart | trinket | 40 | — | — | Turret rare |
| Health Code Plaque | trinket | — | — | Force ×1.10 | Ch1 Cert |
| Drone Core | trinket | — | — | Force ×1.10 while automation runs | Ch2 Cert |
| Courier's Medal | trinket | — | — | Force ×1.15 | Ch3 Cert |
| Lucky Dice | trinket | — | — | +1 crate roll | Incidents |

Automation modules (fabricated, installed in slots):

| Module | Needs (rank 3 in) | Recipe |
| --- | --- | --- |
| Auto-Dispenser | `unit-volume` | 2 iron ingot, 1 circuit |
| Auto-Extruder | `unit-length` | 2 iron ingot, 1 circuit |
| Hydro-Timer | `unit-rate` | 1 circuit, 2 glass |
| Targeting Computer | `vec-angle` | 2 circuit, 2 plating |
| Autopilot | `kinematics` | 3 circuit, 2 plating, 1 fuel cell |

Chapter 1 automation modules need ingots, so they can only be crafted after the Refinery
and Fabricator open in Chapter 2. That's intentional: it's a reason to go back to Chapter 1
jobs with new tools.

**Salvage crates:** opened from inventory. The weighted table holds §, ores, seeds,
blueprints (EVA Suit, Chef's Apron) and occasional ingots.

**Cargo Shop:** buys and sells. It sells seeds, Rubber Gloves,
Work Boots and Oxygen Tank. Tier 2 (after 1.5) adds more seeds and stock. Dynamic sell
prices: each unit sold drops that item's price by 2% (floor 50%), recovering 1% per minute.

---

## 8. Training Manuals

- One page per problem type, plus two Calculus Refreshers: Derivatives (unlocked at 3.2) and
  Integrals (unlocked at 3.6). Calculus is presented as review.
- Each page contains:
  - 3–6 sentences explaining the idea, assuming no prior physics.
  - Key formula(s) as plain text.
  - A **worked example** from the generator's `steps`, with a "New example" button.
  - "Try one" with an answer box and feedback. This doesn't count toward mastery.
  - The OpenStax section link, credited as: "Adapted from OpenStax University Physics
    Vol. 1, CC BY 4.0".
- Reachable from the Manuals tab, from every boss (**Study**) and from every minigame
  ("?" → Manual).

---

## 9. Look and feel

- **Reference:** Space Station Idle ([spacestationidle.com](https://spacestationidle.com),
  open source at github.com/TBartl/space-station-13-idle), a Melvor-Idle-style take on
  SS13. Borrow its **layout ideas only**, not its code or art:
  - dark steel-grey panels
  - a left sidebar of jobs grouped by department, each with its level
  - progress bars and compact item grids
- **Departments and accent colours:** Service (green), Supply (amber), Engineering
  (yellow), Security (red), Science (purple), Command (blue). Tabs are grouped under these
  headers.
- **Style (owner request, 2026-12): a chunky, colourful early-2010s browser/Flash-game look.**
  Starfield background, glossy gradient buttons with thick dark outlines, rounded panels with drop
  shadows, bright department colours, big outlined headings, candy-striped progress bars, light
  cartoon motion (button bounce, pop-in modals/toasts, pulsing badges; off under
  `prefers-reduced-motion`). Large readable text: 17 px base, nothing below ~13 px. System fonts
  only (Trebuchet MS / Verdana / Arial Black stack), no web fonts.
- Icons: emoji or Unicode glyphs, or tiny inline SVG/CSS shapes. Emoji must render on Windows 10
  (Emoji 11.0 or older, no newer ZWJ sequences); `tests/emoji.test.mjs` checks this. **Do not use SS13 or
  Space Station Idle sprites** (their licences add attribution and share-alike obligations).
- Layout:
  - fixed top stat bar
  - left sidebar of tabs
  - centre panel for the active view
  - right column with tool tabs (🎒 Gear: paper doll + inventory; 🧮 Calc; ✏️ Scratch), which
    collapses under the centre on narrow screens
  - bottom Station Log ticker
- The Current Boss tab (and Incident, while one is active) sits at the top of the sidebar, above
  the departments.
- Tab badges (a dot): crop ready, machine jammed, boss killable in one hit, incident active.
- Money is shown as `$` (spacebucks).
- **Problem tools (owner request, 2026-12-03):**
  - Calculator: + − × ÷ ^, brackets, √, trig in degrees, log/ln, π, ×10ⁿ, Ans. A "→ Put result in
    the answer box" button fills the answer box on screen (or the one used last).
  - Scratchpad: a canvas to draw on (colours, eraser, undo, clear); not saved.
  - Number pad next to every typed answer (digits, ., ±, ×10ⁿ, ⌫, C, Enter); can be hidden in Settings.
- **Maths display:** prompts, worked steps and manual formulas are written in a TeX subset
  (`\( … \)` inline, `\[ … \]` display) and rendered as MathML by `src/tex.js` (no library, no
  network). Canvas, log and tooltip text uses its plain-text form.
- **Units:** the first time a unit appears in a problem (and the stat-bar units N, kg, m/s² on first
  launch), a "New unit" card explains it. A 📏 Units button next to each problem reopens it for
  that problem's units. Training Manuals has a Units glossary page. Every unit a
  generator uses must have a glossary entry (tested).
- **Problems never reroll on reload:** a problem on screen is saved until it is answered.

---

## 10. Tests and verification

1. `node --test tests/` must pass. For **every problem type**:
   - 500 seeded generations, each with a finite answer, `tol > 0`, and no `NaN` or
     `undefined` in the prompt or steps.
   - The answer checked against an independent recomputation from `params` (a different
     formula path where one exists, e.g. the kinematic identity, or numeric
     differentiation/integration for the calculus types).
   - The last step contains the answer.
   - Units are plausible: answers are inside a sane range for the prompt.
2. Unit tests for stats, mastery ranks, boss damage (including the `maxSolves` floor),
   loot table weights, save/load round-trip, migrations and offline catch-up.
3. `tests/smoke.mjs` (Playwright, optional locally):
   - Load the page, assert no console errors.
   - Click every unlocked tab.
   - Use the debug panel to unlock everything, then click every tab again.
   - Play one round of each minigame programmatically.
4. **Debug panel** (toggle with the backtick key or `?debug=1`):
   - grant $ and items
   - set any mastery rank or job level
   - unlock any boss or section
   - force a jam or an incident
   - fast-forward N minutes (runs the offline catch-up)
   - show the current problem's answer

---

## 11. balance.js

All tunable numbers live here, grouped and commented: base stats, every tolerance, pour
rates, boss HPs and tolerances, `maxSolves`, mastery rules, XP curve, drop weights and rare
chances, recipe costs, prices, grow times, automation rates, jam intervals,
and incident chance. **No magic numbers in game code.** The owner tunes the game by editing
this one file.

**Pacing target:** about 1–2 h per chapter for a learner, about 20 min for someone who
already knows the material. Boss HPs above are first guesses. Keep `maxSolves` so an expert
is never blocked.

---

## 12. Out of scope for the demo

- Multiplayer, accounts, servers
- Audio
- Chapters 4–17
- Power system (ch7)
- Prestige
- Polish passes: art, animation, juice

Leave hooks for these (the `events.emit` choke point and versioned saves). Don't build
them.
