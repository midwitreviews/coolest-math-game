# Build plan

How the game gets built, milestone by milestone. The design lives in [DESIGN.md](DESIGN.md);
this file tracks what's built.

**Approach:** risky first, thin and wide, polish last. Each milestone ends with something
playable, and the owner plays it before the next one starts. Code for milestones 1 to 4 should be
clean but disposable: rewrite anything that doesn't survive playtesting.

**Every milestone:** `node --test tests/` passes; the new content is played end to end through the
debug panel; this file is updated (boxes ticked, how to test, known issues, decisions).

---

## Milestone 1: Skeleton

- [x] Game state, saving to localStorage, versioned save
- [x] Simulation step: `simulate(state, seconds)`, used both for the live tick and offline progress
- [x] Offline progress on load
- [x] All numbers in `src/balance.js`
- [x] Debug panel: skip time, add money, trigger a crisis, perfect pour, reset
- [x] Tests for the simulation (production, running out, offline, crises)

## Milestone 2: The Bar loop (rough visuals)

The riskiest part of the design (DESIGN.md §6). Goal: find out whether by hand → machine →
menu → crisis is fun, and tune N (calibration runs) and tip size by playing.

- [x] The seat: one customer at a time, ordering the newest recipe that isn't automated yet
- [x] Pour minigame carried over: hold to pour / trickle, mL readout and ticks, graded per line
- [x] Tips for accuracy and speed (small)
- [x] Recipes: Station Water (mL), Instant Coffee (cL), Synth Juice (L), Ration Fizz (fl oz, cups)
- [x] Machines: bought with money, then calibrated by N hand-made runs (earlier runs count)
- [x] Menu: slots; running drinks produce money and use up ingredients; stop when out
- [x] Ingredient stock bought with money (stand-in until Botany and Cargo supply it)
- [x] Shop: recipe cards, machines, glasses, an extra menu slot, stock
- [x] Two crises: Firmware Update (metric units), The Purist (fl oz)
- [x] Owner playtest 1 → faster pour, stable layout (tools on the left, toasts bottom right), calculator
  clears on submit, accuracy bar for pay and calibration, mixed seat orders, N = 3, cheaper early prices
- [x] Owner playtest 2 → pouring alone isn't a game. Rebuilt around shifts (DESIGN.md §7.6.1): a
  counter of three customers with patience, machines pour their own drinks, streak multiplier; one
  move per recipe (parts, strength, fl oz tumbler) with vessels marked in their own units; machine
  quality from calibration accuracy, with retraining; perfect pours, reactions, sounds
- [x] Owner playtest 3 → holding sounds; snacks from the start (snack extruder: length and
  prefixes; pizza press: area, with carpets); counter all by hand, machines only idle, counter
  runs keep training machines
- [x] Owner playtest 4 → no shifts: customers keep coming and wander off; clickable numbers; √ and
  x² act on the entry. Next: brainstorm more bar mechanics and minigame twists to cover Chapter 1
- [x] Owner playtest 5 (discussion) → customers should show what they pay; we need customer types;
  tool upgrades that only make tasks easier are useless. Finish Milestone 3 to give the economy
  purpose, and make it prettier with bigger text

### How to test milestone 2

```bash
python3 -m http.server
```

Open http://localhost:8000. The debug panel is at the bottom right (press `` ` `` to toggle).

- Customers start arriving at once. Serve them; three good orders calibrate a recipe.
- The counter orders water, breadsticks and sheet pizzas from the start. Hold the pizza press too
  long to see what happens.
- Buy machines (they earn on the menu, including while you are away), glasses and Instant Coffee.
  **Calibrate all** in the debug panel skips calibration.
- Use **Skip 10 min** to see idle income and stock running out. 
- **Trigger crisis** starts one immediately; it takes the counter's fourth slot.
- **Perfect pour** fills the current line exactly, for testing everything else quickly.

The component sandbox (problem generators, calculator) moved to `sandbox.html`.

### Known issues / not yet

- No sound, no art beyond simple shapes.
- Stock is bought with money for now; Botany and Cargo replace that.
- Only two crises; the catalogue comes later.
- More menu slots cost money for now; permits replace that when the Lawyer's office exists.

## Milestone 3: Botany

- [x] Trays (start with one), plants (mint, basil), Greek-letter grades, grade upgrades costing the plant
- [x] Harvest-timing minigame: t = Δh ÷ v from the plant's tag (cm/s, or cm/min to convert); a
  harvest never loses, accuracy adds a bonus bunch
- [x] Auto-harvesters as Botany's machines (calibrated by 3 good hand harvests; grow trays offline)
- [x] The Bar's menu drains plant stock; the plant's grade sets the item's value (Mint Cooler:
  density, mass → volume; Herb Pizza: same area as a rectangular tray, so side = √(l × w))
- [x] Hydroponics bay repair job (tutorial size: three Chapter 1 steps, fresh numbers and a worked
  solution after a miss, a Greek-letter grade at the end)
- [x] Customer types (crew, cadet, engineer, tourist, officer) with prices shown on their cards
- [x] Visual pass: department tabs, bigger text, panels, cards, the tray and its grow lamp
- [x] Owner playtest 6 (notes) → tiers of a snack and a drink from water alone; machines on the menu
  serve counter customers; Cordial teaches density before the hydroponics repair; Windows 10
  emoji; rainbow grades with glowing names and boosts shown; counter sounds only on the Bar tab;
  steadier patience bars
- [x] Owner playtest 7 → machine serving sound and payout; Fizz teaches density, Berry Cordial
  uses berries from Botany; grades start blank with a gentler curve
- [x] Fertilized plant (chili: constant acceleration) and growth-graph plant (tea: two-piece x–t
  graph); tier 5 recipes use them (Fire Stick: scientific notation; Station Tea: cubic units)
- [x] Owner playtest 8 → play area and upgrades window in each department; shops paid in their
  own currency sell upgrades for the other departments; drink and snack machine paths; plants
  bought in order; shadowed ??? for locked things; basil (two readings) and berries (trellis)
  play differently; off the Bar tab only menu machines' customers come; graded produce chips;
  bigger tea graph

## Milestone 4: Cargo

- [x] Cargo hold repair job: a full exam on Botany's moves (six word problems: rate, average
  velocity, components, acceleration, x = v₀t + ½at², x–t graph), needs Tea growing
- [x] Orders (plants + money, never expire, grow as you fill them), launch minigame (type the
  angle; fixed target, relay buoy, drift correction), crates with rarity, materials
- [x] Crates bring the Bar's dough, coffee concentrate and soda syrup; the Bar stops buying them
- [x] Bar shop sells autopilot launchers; Hydroponics shop sells launch twists (with flavor text)
- [x] Cargo shop (materials): servos, cold-plated taps, reflector foil, bigger hoppers
- [x] Chapter 4 twists (moving ship, cross-current): in Milestone 5
- [ ] Cargo crises (CRISES.md)

## Milestone 5: Unlock order and per-chapter content

- [x] New order: Bar → Cargo → (halfway) Hydroponics → launch tower → Chapter 4 (DESIGN.md §14.1)
- [x] Repair exams: cargo hold (Ch 1, four steps, needs the Fizz), hydroponics bay (Ch 2 vectors,
  six steps, needs drift launches), launch tower (Ch 3, six steps, needs Tea)
- [x] Pantry: idle machines on the menu pack dishes; Cargo orders take dishes + money (+ plants)
- [x] Shops: Bar sells relay and drift launches (money); Cargo sells pizza and licorice
  (materials); Hydroponics sells the Ch 4 launches and the Tap Tonic (plants)
- [x] Chapter 4 content: moving-ship and cross-current launches, Puffball (seed pod), Tap Tonic
- [x] Crate opening animation for hand launches
- [x] Tests: every new generator rechecked independently (vectors exam, Ch 4 launches, pod,
  tonic); pantry offline equivalence; smoke covers the whole new order
- [ ] Owner playtest 9

## Milestone 6: Balance test

- [x] Headless simulated player (DESIGN.md §15.1): real rules, three profiles, two session
  shapes, landmark times; `node tests/balance.mjs`; regression test in `node --test`
- [x] First results (DESIGN.md §15.2); fixed a soft-lock after Cargo opens, Bar starvation, and
  runaway order growth
- [x] Lawyer's office as the balance lever (DESIGN.md §10.8.1); `B.sim.lawyerBudget` reserves time
- [x] Contracts replace random orders (owner): fixed catalog, harder launches bring new goods,
  random rarity tilted by grade, Puffball seeds from the Rendezvous, tonic syrup, power cells
- [x] Tune against the targets (DESIGN.md §15.2.1): recipe values grow with the stage, gates
  cut to match, pour tolerance 0.2; the average player is inside every window with the tower
  25 min under its ceiling for the office's permits; every profile finishes
- [ ] Owner: confirm the revised target windows (exams make a 5–12 min opening impossible)
- [ ] Owner: an empty menu after Cargo opens (DESIGN.md §16, question 18)
- [ ] Owner playtest

## Milestone 7: Lawyer's office

- [x] Opens after the first crisis; cases as quizzes; permits ("more" things) (DESIGN.md §10.8.2)
- [x] Crisis lawsuits (cross-examinations), crew defences (crates), patents and inspections (waivers)
- [x] Chapter 2–4 cases: distance vs displacement, speeding tickets, frames of reference
- [x] Precedents (the office's automation), overturned precedents, mandatory restoration permits
- [x] The Lawyer's shop: stools, concourse, menu slots, a tray, a second launch rail
- [x] Re-run the Milestone 6 balance test with the office in: every target still met
- [ ] Owner playtest; confirm §10.8.1 and the office's numbers

## Milestone 8: Polish

- [x] Each department its own look: Bar a neon lounge, Cargo an industrial hold, Hydroponics a
  greenhouse lab, the office mahogany and parchment (`css/themes.css`)
- [x] Juice: rolling money with +$ pops, rubber stamps, case-folder hovers, particle bursts,
  confetti and a fanfare for restorations, tab slide-ins, button lift and shine, new sounds
  (gavel, stamp, tab, fanfare); all of it off under reduced motion
- [ ] Art, more sound; more crises from the catalogue

## Milestone 9 and on: more departments

- [ ] One at a time, following the department template (DESIGN.md §4)

---

## Decisions (implementation)

- Calibration counts every hand-made serve of a recipe, before or after the machine is bought
  (`B.bar.calibrateMinAccuracy` can require a minimum accuracy; it's 0 for now).
- Pour accuracy only sets the tip; drinks always pay their full value (DESIGN.md §7.6).
- A crisis order takes over the seat until resolved; the normal customer waits.
- Offline progress has no time cap: machines run until their ingredients run out.
