# Design document

A working document. Every rule is tagged:

- **Decided**: the owner agreed to it.
- **Proposed**: suggested, not agreed. Treat as a draft.
- **Open**: needs a decision. Listed again in [§15 Open questions](#15-open-questions).

Only the owner moves something to Decided. When a decision changes, update the section and add a
line to the [decisions log](#16-decisions-log).

---

## 1. Vision

**Decided.** You arrive on a derelict space station. Almost nothing works. The only thing running
is a water recycler behind the bar. Over the game you restore the station one department at a
time, until it's a flourishing, crowded hub.

**Decided.** Each department is an idle/incremental minigame. Each one is built around a chapter
of OpenStax University Physics, chosen so the physics *is* the mechanic, not a quiz on top of it
(see [§13 Department roadmap](#13-department-roadmap)).

**Decided.** The first two departments are the **Bar** and **Botany**, built as co-systems.

### 1.1 Pillars

These are the tests every system gets checked against.

1. **Every upgrade opens a door, creates a tradeoff, or combines with something.** An upgrade
   that only makes a number bigger gets cut or happens automatically in the background.
   No "tin cup +10%" lists. *(Decided)*
2. **Old departments stay relevant.** New departments need what old ones make, and give old ones
   new things to do. No department is ever "finished and forgotten". *(Decided)*
3. **The numbers mean something.** Growth shows up in the station itself: lights come on, rooms
   open, crew arrive. *(Decided)*
4. **Automation replaces actions, not decisions.** Each time something gets automated, the
   player's decisions move up a level. *(Proposed)*
5. **Absence is never punished.** No decay, no expiring rewards, no login streaks. Coming back
   is always good. *(Proposed)*
6. **The game ends.** The station is fully restored, and there's a final scene. *(Proposed)*

---

## 2. Core concepts

| Term | Meaning |
|---|---|
| **Department** | A self-contained idle minigame (Bar, Botany, …). Produces one main resource. |
| **Resource** | What a department produces. Also the currency of that department's shop. |
| **Shop** | Each department's upgrade list, priced in *its own* resource. It sells upgrades for *other* departments too (see §5). |
| **Menu** | The Bar's list of drinks on offer. Decides which ingredients get drained and which departments get boosted. |
| **Favorite** | A drink a department's crew likes. Serving it boosts that department. |
| **Restoration** | Repairing a station section. Costs resources from every department and unlocks the next department. The meta-progression. |
| **Landmark** | A restoration milestone. Opens new upgrade tiers across all shops. |

---

## 3. Pacing curve

**Proposed.** Balance every department against one shared target curve, not against each other.
Adding a department then means fitting it to the curve, not rebalancing everything before it.

### 3.1 Balance in log space

Income and costs both grow exponentially, so the meaningful progress measure is the **order of
magnitude** (log₁₀) of each resource. Targets are set in orders of magnitude per stage, and unlocks
are placed at points on that scale.

### 3.2 Measure costs in time

Price things as "minutes of production at the stage where it's bought", not raw numbers. A cost of
"20 minutes of Bar income at stage 3" stays meaningful whatever the raw numbers are, and keeps new
departments comparable to old ones. Raw prices are derived from these targets.

### 3.3 Target shape (placeholder numbers, **Open**)

| Stage | Ends with | Target length (active play) |
|---|---|---|
| Opening | Botany unlocks | ~5 min |
| Stage 1 | First restoration (department 3) | ~30–45 min |
| Each later stage | Next restoration | Previous × ~1.3–1.5 |

Content arrives more slowly toward the end: gaps between unlocks get longer, but each unlock
changes more. Inside a stage, progress should feel like a sawtooth: slow start, a stretch where
things snowball, then a wall that points at the next restoration.

**Open:** total game length target, and how much of it is active vs idle time.

---

## 4. Department template

**Proposed.** Every department follows the same contract. The parameter types are shared, only
the values differ. This is what keeps balance extensible.

Each department has:

1. **One main resource**, produced at a rate.
2. **A shop** priced in that resource, selling upgrades for itself and for other departments.
3. **Inputs** from other departments (at least one), so it's never a closed loop.
4. **Two or three favorite drinks** at the Bar, unlocked with its own resource (§7.4).
5. **Plants it needs** from Botany (for most departments).
6. **A share of every restoration cost** from the moment it's unlocked.
7. **Manual work → automation** following the shared automation model (§6).
8. **A physics chapter** whose concept is the department's core mechanic.

Shared parameters per department (values live in `src/balance.js`):

| Parameter | Meaning |
|---|---|
| `baseRate` | Resource per second at unlock, before upgrades |
| `costGrowth` | How fast its shop prices grow per purchase or tier |
| `inputs` | What it consumes, and how much per unit produced |
| `powerBudget` | How much it may boost other departments in total (§11) |
| `restorationShare` | Its share of each restoration cost, in minutes of its production |

---

## 5. Currencies and shops

### 5.1 One resource per department

**Decided.** Each department produces its own resource. Money comes from the Bar, produce comes
from Botany, and so on.

**Proposed.** If two resources can be freely converted into each other, they're really one
resource. Avoid conversions that make everything fungible.

### 5.2 Shops sell by currency

**Decided.** An upgrade is sold in the shop of the department that **produces the currency it
costs**, whatever department the upgrade improves.

- The Bar shop (money) sells money-priced upgrades for Botany, like better grow lamps.
- The Botany shop (produce) sells produce-priced upgrades for the Bar, like a garnish station.

So each shop answers one question: *what do I do with this resource?*

### 5.3 Short, curated lists

**Decided.** Each shop shows only what's relevant right now. New tiers open at station landmarks
(§10). That keeps the number of choices small even with many shops.

**Proposed.** Show the next locked tier as silhouettes ("??? requires Engine Room restored"), so
players have something to aim for.

**Decided.** No universal upgrade shop. Restoration (§10) is the station-wide layer.

### 5.4 Money as a hub

**Proposed.** Money is useful everywhere, which risks turning every decision into ratio math. Give
money specific jobs (equipment, space, staff). The interesting upgrades should cost *goods* from
other departments.

---

## 6. Automation

**Proposed.** Four stages. Each one moves the player's decisions up a level.

| Stage | The player… | Example |
|---|---|---|
| **Hands** | does each task | Pour each drink, plant and harvest each plot |
| **Habits** | has mastered single tasks, which now run on their own | A mastered recipe makes itself; a tended plot replants itself |
| **Staff** | writes rules instead of acting | "Keep these five drinks on the menu", "replant mint in plots 1–4" |
| **Network** | allocates resources between departments | "60% of mint to the Bar, 40% to Medical" |

Rules:

- **Automation is earned by mastery, not bought**, one task at a time (one recipe, one plot).
  *(Proposed)*
- **Automation is on or off per task, never a percentage.** "Auto-pour 50%" would just be a
  percentage upgrade in disguise. *(Proposed)*
- **Automated output equals the player's mastery.** Presence lets you steer, not earn more.
  *(Proposed)*
- **Automation runs fully offline.** *(Proposed)*
- **Discovery never automates.** New recipes, new plant strains and the first time anything is
  done stay manual. That's what sends players back to old departments when new ones need
  something. *(Proposed)*
- **Policies must be readable.** When income drops, the player can see why ("the Bar ran out
  of lime because Medical takes 70%"). *(Proposed)*

---

## 7. The Bar

**Decided:** physics chapter 1, Units and Measurement. Recipes come in mixed units (mL, cL, fl oz,
dashes, parts…), and adding the right amount of each ingredient means converting them.

### 7.1 Role

**Decided.** The Bar is the first department and the station's main source of money.

**Proposed.** The Bar is a **converter**, not a generator: ingredients in, money and department
boosts out. Its income then depends on the rest of the station.

### 7.2 Income model

**Proposed.**

```
income = throughput × value per drink
```

- **Throughput** (how many drinks per second): seats, staff, equipment, speed. Bought with money.
  Naturally capped: a bar has only so much room. Mostly bought out during the early game.
- **Value per drink**: set by the recipe and its ingredients. Grows with better plant strains and
  with goods from later departments. This is the Bar's long-term growth, and it only grows when
  other departments grow.

**Open:** does the money track end with a hard cap, or taper into late purchases that also need
goods (a renovation costing money *and* materials)? Recommendation: taper.

### 7.3 The menu

**Decided.** The player sets a menu. The menu decides which ingredients get drained. Draining
an ingredient Botany isn't replenishing needs action.

**Decided.** The central tradeoff: use an ingredient in the most efficient Bar drink, or save it
for something more important in another department.

**Proposed.** The menu has a limited number of **slots**. Slots are the main constraint on how
many departments you can boost at once, and more slots are a natural upgrade.

**Open:** what happens when an ingredient runs out? Options: (a) that drink stops being served
until restocked, (b) it's served at lower value, (c) the menu falls back to a substitute.
Recommendation: (a), simplest and easiest to read.

### 7.4 Department favorites

**Decided.** Each department has a few favorite drinks. Serving them gives that department a
**direct multiplier boost**. A drink's worth is therefore a balance of income, department boost
and ingredient cost.

**Decided.** Several favorites for one department can be stacked.

**Decided.** A department's favorites are unlocked with **that department's own resource**
(Engineering's parts build the espresso machine for Engineering's coffee).

**Proposed.** Stacking rule: boosts **add within a department** (two +50% favorites give +100%)
and **multiply across departments**. Each extra drink for one department adds a smaller share of
the total. That makes spreading boosts the default and stacking the right call when one
department is the bottleneck, without anything like fatigue.

**Open:** does a favorite's boost depend on how much of it is served, or is it simply on while
the drink is on the menu and in stock? Recommendation: on while stocked, with the size set by
the drink's tier. Easier to read and plan.

### 7.5 Rejected

**Decided.** No reputation stat, no named regulars, no drink fatigue, no random "trend of the
day". The Bar's interaction comes from the menu and from favorites.

### 7.6 Manual work and mastery

**Decided.** The game opens with serving water in paper cups.

**Open:** what is the manual act of making a drink? The working idea: a recipe lists its
ingredients in mixed units, and the player pours the right amounts (unit conversion). Earlier
ideas that are still open: tips for correct ratios and speed, and choosing who to serve first
when there are several seats.

**Proposed.** Mastering a recipe (e.g. N accurate pours) automates it (§6). The existing Chapter 1
generators (`src/problems/`) cover this: volume conversions, density (pour by mass), significant
figures, percent uncertainty, dimensional analysis and Fermi estimates.

---

## 8. Botany

**Proposed:** physics chapter 3, Motion Along a Straight Line. Growth as kinematics: a plant's
height is position, growth rate is velocity, fertilizer is acceleration. Idle games already run
on resource, rate and rate-of-rate, so Botany teaches the genre's own math.

### 8.1 Role

**Decided.** Botany unlocks after a few Bar upgrades, as the answer to a need (a drink that
requires something fresh).

**Decided.** Botany supplies plants to the rest of the station.

**Decided.** **Each plant is upgraded individually.** Which plants you invest in is a choice
about which departments you want to feed, since different departments need different plants.

### 8.2 Seed saving

**Proposed.** Plants can be upgraded with their own harvest: hold back part of a crop as seed
stock to improve the strain, or send it where it's needed now. Reinvest or spend, every time.
This self-upgrade loop works because the plants are contested (other departments want them).
Once automated, it's a per-crop setting ("keep 20% of lavender as seed stock").

### 8.3 The garden as the idle half

**Proposed.** The Bar is the more active department, Botany the more idle one: plant before you
leave, harvest when you're back. "What will I serve tomorrow?" becomes "what do I plant tonight?"

### 8.4 Ideas still loose

**Open:** crossbreeding to discover new plants (which open new recipes); compost from the Bar
feeding Botany back; whether plots are a limited resource.

### 8.5 Problems

**Open:** there are no Chapter 3 problem generators yet. Candidates: time to reach a target
height at constant rate; with constant acceleration; reading growth graphs; average vs
instantaneous rate.

---

## 9. The third department (vertical slice)

**Proposed.** The first playable build should have **three** departments, not two. With only the
Bar and Botany, produce has one consumer, so the central allocation decision (Bar drink or
something more important?) doesn't exist yet, and neither do cross-department boosts or shops
serving several departments.

The third department should be deliberately simple: it consumes plants, has favorites at the
Bar, and sells upgrades to the other two.

**Open:** which department? Candidate: **Cargo** (chapters 2 and 4, Vectors and 2D motion). It
can ship produce off-station, which makes it a natural competitor with the Bar for plants.

---

## 10. Restoration

**Decided.** Unlocking a new department is the meta-progression and **requires resources from all
departments** unlocked so far.

**Proposed.**

- Each restoration repairs a station section (hydroponics bay, cargo hold, engine room…) and
  unlocks the department that lives there.
- Each restoration is a **landmark** that opens a new tier in every shop.
- Costs in older departments' resources must keep growing at each restoration, so older
  departments need continued investment, not just leftover income. This is the main lever that
  keeps them relevant.
- The station visibly changes: lights, open rooms, crew count. Crew count is the visible measure
  of how far the station has come.
- **Deadlock guard:** there's always a slow fallback (a basic income, a cheap starter recipe),
  so a bad allocation slows the player down instead of locking them out.

**Open:** the final scene. One idea: a celebration at the bar where it all started.

---

## 11. Power budget and scaling rules

**Proposed.** The main risk to extensible balance is departments boosting each other
multiplicatively: every new department multiplies everything else, and power spirals.

Rules:

1. **Each department has a fixed power budget**: the total boost it may give all other
   departments, e.g. "at most one order of magnitude of Bar income". Adding department N spends
   its budget. It doesn't require retuning departments 1 to N−1.
2. **Quality upgrades must multiply, not add**, or older departments' income falls behind later
   costs and stops mattering. Each new ingredient tier should be roughly one step on the Bar's
   income meter.
3. **Lists grow, structures don't.** Menu slots, drinks, plants and shop tiers are built as lists
   new departments add to, not structures they change.

What this buys: the early game (opening to first restoration) only depends on the Bar and Botany
and should stay stable as departments are added. Long-term scaling of early departments will
still need *tuning* as content grows, but not *rethinking*.

---

## 12. Opening sequence

**Decided:** start with water and a few quick upgrades for an early dopamine boost, then unlock
Botany.

**Proposed** minute-by-minute (numbers are placeholders):

| Time | What happens |
|---|---|
| 0:00 | Dark station. A water recycler behind the bar. Serve water in paper cups, one click each, pennies per serve. |
| 0:00–3:00 | An upgrade every 20–60 s: a second tap, a counter, real cups, a stool. Each one visible and immediate. |
| ~3:00 | A second drink from station rations (instant coffee, synthetic juice). The menu now has two lines. |
| ~5:00 | The wall: a drink you want needs something fresh (lime, mint). Nothing on the station has it. |
| ~5:00 | Restoring the hydroponics bay unlocks Botany. From here the menu drains the garden and the garden limits the menu. |

That "I want something I can't get" beat is the template for every later unlock.

---

## 13. Department roadmap

**Proposed.** The textbook's order already reads like a restoration arc: units and mechanics
(Vol. 1), then heat and electricity (Vol. 2), then optics and modern physics (Vol. 3). The chapter
order roughly sets the unlock order. Department names are generic station roles.

| Stage | Department | OpenStax chapter | Core mechanic idea |
|---|---|---|---|
| 1 | **Bar** | Vol. 1 Ch 1: Units and Measurement | Mixed-unit recipes; conversion is the pouring skill *(Decided)* |
| 1 | **Botany** | Vol. 1 Ch 3: Motion Along a Straight Line | Height, growth rate, fertilizer as position, velocity, acceleration |
| 1 | Cargo | Vol. 1 Ch 2 & 4: Vectors, Motion in 2D/3D | Routing shipments, docking, launching supply pods |
| 1 | Janitorial | Vol. 1 Ch 6: Applications of Newton's Laws | Friction and drag: wet floors, traction |
| 2 | Mining | Vol. 1 Ch 7–9: Work, Energy, Momentum | Drilling and hauling as work; breaking asteroids as collisions |
| 2 | Construction | Vol. 1 Ch 12: Static Equilibrium and Elasticity | Hull repair and load limits. Natural home for restoration itself |
| 2 | Robotics | Vol. 1 Ch 10–11: Rotation, Angular Momentum | Arms, joints, torque. A vehicle for automation |
| 2 | Medical | Vol. 1 Ch 14: Fluid Mechanics | Blood flow, drip rates, pressure |
| 2 | Telecomms | Vol. 1 Ch 15–16: Oscillations, Waves | Frequencies and signal strength |
| 3 | Kitchen | Vol. 2 Ch 1: Temperature and Heat | Specific heat, phase changes, cooking times |
| 3 | Atmospherics | Vol. 2 Ch 2–3: Kinetic Theory, First Law | Pressure, temperature, gas mixtures |
| 3 | Engine | Vol. 2 Ch 4: Second Law of Thermodynamics | Heat engines; the Carnot limit as a built-in soft cap |
| 3 | Power grid | Vol. 2 Ch 9–10, 13: Circuits, Induction | Distributing power between departments |
| 3 | Security | Vol. 2 Ch 7–8: Electric Potential, Capacitance | Charged equipment, capacitor banks, recharge times |
| 4 | Sensors | Vol. 3 Ch 2: Geometric Optics | Cameras, lenses, scanners |
| 4 | Research | Vol. 3 Ch 6–7: Photons and Matter Waves, Quantum Mechanics | Probabilistic results |
| 4 | Chemistry | Vol. 3 Ch 8: Atomic Structure | Elements, shells, spectra |
| 4 | Reactor | Vol. 3 Ch 10: Nuclear Physics | Late-game power; half-lives as an idle mechanic |
| 4 | Bridge | Vol. 1 Ch 13: Gravitation; Vol. 3 Ch 5: Relativity | Orbits early; time dilation as an idle mechanic late |
| End | Final project | Vol. 3 Ch 11: Particle Physics and Cosmology | The flourishing station's last goal |

Notes:

- Not every department needs a physics mechanic. If a chapter's concept doesn't create a
  decision, it's set dressing, and that's fine.
- Botany (Ch 3) unlocks before Cargo (Ch 2) for story reasons. The order is a guide, not a rule.

**Open:** which departments are in the game at all, and in what order.

---

## 14. Balancing method

**Proposed.**

1. Fix the pacing curve (§3) and power budgets (§11) before writing content numbers.
2. Write each department's numbers as time costs and orders of magnitude, then derive raw values.
3. Keep a headless **balance simulation** in `tests/` that plays the game with a simple policy
   (buy the cheapest useful upgrade, keep the menu stocked) and reports time to each landmark.
   It fails if a stage lands outside its target window. This catches balance regressions when a
   department is added.
4. Tune with the simulation, then confirm by playing.

---

## 15. Open questions

Grouped by what they block.

**Blocks the Bar and Botany design**

1. What exactly is the manual act of making a drink, and how do problems fit into it? (§7.6)
2. How much of play is solving problems vs managing the station? The earlier prototype wasn't
   fun. Worth writing down what specifically felt unfun so this design avoids it.
3. Tips for ratio accuracy and speed: still in, or out? (§7.6)
4. Seat triage (choosing who to serve first): still in, or out? (§7.6)
5. What happens when a menu ingredient runs out? (§7.3)
6. Favorite boost: on while stocked, or proportional to amount served? (§7.4)
7. Botany: crossbreeding, compost, plot limits? (§8.4)

**Blocks balancing**

8. Total game length, and active vs idle share. (§3.3)
9. Money track: hard cap or taper? (§7.2)

**Blocks the vertical slice**

10. Which third department? (§9)

**Can wait**

11. The station's final scene. (§10)
12. Which departments are in the game, and their order. (§13)

---

## 16. Decisions log

| Date | Decision |
|---|---|
| 2026-12-04 | Setting: a derelict station restored to a flourishing one. |
| 2026-12-04 | Departments are idle minigames, each built on an OpenStax University Physics chapter. |
| 2026-12-04 | Bar first (water in paper cups, a few quick upgrades), then Botany as its co-system. |
| 2026-12-04 | Bar is chapter 1 (units): recipes in mixed units. |
| 2026-12-04 | The Bar's menu decides which ingredients get drained; the core tradeoff is Bar drink vs another department's need. |
| 2026-12-04 | Department favorites give that department a direct multiplier, can be stacked, and are unlocked with that department's resource. |
| 2026-12-04 | No reputation, no regulars, no fatigue. |
| 2026-12-04 | Each plant is upgraded individually. |
| 2026-12-04 | Upgrades are sold in the shop of the department that produces their currency. No universal shop. |
| 2026-12-04 | Shop lists are short and curated, with new tiers gated by station landmarks. |
| 2026-12-04 | Unlocking a department is the meta-progression and costs resources from every department. |
| 2026-12-04 | Work out the design in this document before building a prototype. |
