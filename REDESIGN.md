# Chapter 1 redesign (draft for the owner, not yet in SPEC.md)

Status: **proposal**. Nothing here is built. Once the owner approves (or edits) it, it gets
merged into `SPEC.md` and broken into milestones in `PROGRESS.md`.

## 0. Sources and the principles taken from them

- **Daniel Cook, "The Chemistry of Game Design"** (Game Developer / Lost Garden, 2007):
  players are driven to learn skills they see as valuable; the joy of mastering a skill comes
  **once**. After that, a mastered skill is only fun as a **tool** for reaching the next skill.
  A skill with no use further down the chain burns out, and it drags the skills before it down
  too. Players only look **one or two skills ahead**. Players who already know a skill are bored
  by being made to learn it again.
- **Anthony Pecorella, "The Math of Idle Games" I–III** (Kongregate / Game Developer, 2016):
  idle games see-saw between **production** (grows linearly or polynomially) and **cost**
  (grows exponentially). **Multipliers at milestones** push production back ahead of cost and
  make progress "bumpy" in a good way. Several generators whose value **shifts over time**
  give real choices; if the newest generator always wins, the older ones stop mattering.
  "Find where the fun is" (for us: unfolding new mechanics).
- **OpenStax UP1, Chapter 1 end-of-chapter problems** (read from the OpenStax source repo):
  76 problems. 1.1 orders of magnitude (10), 1.2 prefixes and scientific notation (6),
  1.3 compound unit conversion (20), 1.4 dimensional analysis (6), 1.5 Fermi (10),
  1.6 sig figs **and uncertainty** (14), 1.7 multi-part problems (8 + 2 challenge).

Design rules taken from these, used everywhere below:

1. **Each concept is a skill atom:** introduce it → drill it in a minigame → the boss uses it
   as a tool in a word problem → later systems keep using it. No concept is a dead end.
2. **Bosses are the next skill up, never a repeat.** A boss problem needs this section's
   concept *plus* an earlier one, in a word problem. If the boss is as easy as the drill, the
   loop has no payoff.
3. **Level-ups add complexity, and money buys power.** A level gives a new recipe, crop, twist
   or outpost. Money buys $/serve multipliers, speed, efficiency and automation.
4. **Every reward is usable the moment it's given.** A new recipe arrives with a customer
   already ordering it and starter ingredients; an upgrade shows the before → after number.
5. **Exponential costs, milestone multipliers.** A purchase is always 1–3 minutes of income
   away early on. Recipe milestones (×2 price) keep shifting which recipe is worth serving.
6. **Show only the next 2 unlocks** (roadmap strip). Further ahead stays a silhouette.
7. **Let people who already know it test out.** Any boss can be fought as soon as it appears;
   low Force just means more problems to solve.

## 1. The loop

```
 Intro            Grind (minigame)                     Boss (word problem)        Unlock
 guided first ──▶ randomized drills, levels add  ──▶  this concept + an     ──▶  next concept's
 problem with     twists, money buys multipliers,     earlier one, 3–5           system + intro
 worked steps     crates give gear (Force)            templates, diagnosis
      ▲                                                                              │
      └──────────────────────────────────────────────────────────────────────────────┘
```

- **Intro:** every new mechanic starts with one guided problem (CASSIE walks through it with
  blanks to fill, as the first wheat tray does now), plus its Training Manual page.
- **Grind:** the minigame. This is where most of the time goes and where it has to be fun:
  short feedback loops, a purchase every few minutes, a level every few minutes early on.
- **Boss:** 3–4 real word problems to kill it (see §5). Force reduces how many.
- **Unlock:** the next concept's system, with its intro.

## 2. Chapter 1 skill chain

| # | Section | Taught by (grind) | Boss | Boss uses | Unlocks |
|---|---|---|---|---|---|
| — | start | Bar: mL/cL/L pours. Hydroponics: rates | — | — | — |
| 1 | 1.2 prefixes, sci. notation | Bar pours (prefixes) | **Health Inspector** | prefixes + sci. notation + adding lines | **Shipping Desk + crates** (customs forms start as 1.1 order-of-magnitude questions) |
| 2 | 1.3 density | Bar Lv 4+ (lines by mass), Lv 5 layered shooters | **Syrup Smuggler** | density + prefixes + subtracting a container | **Kitchen/Snacks** (in, ft, yd) |
| 3 | 1.3 rates | Hydroponics (rates, head starts, two-phase growth) | **Overgrown Lab** | rate + length conversion (from snacks) + time units | **Nutrient Lab** (1.4) |
| 4 | 1.4 dimensional analysis | Nutrient Lab (units of constants in dose formulas) | **Pedantic Auditor** | dimensions + SI units | **Customs Office**: full multi-factor Fermi forms, crate tier 2 |
| 5 | 1.5 Fermi | Shipping customs forms (1.1 → 1.5 as Shipping levels) | **Supply Requisition** | estimation + volume/density facts from the Bar | **Receipts and the Precision Scale** (1.6) |
| 6 | 1.6 sig figs + uncertainty | Bar receipts (+ and × rules), Scale readings with ± | **Rounding Error** | % uncertainty + sig figs + a rate | **The Gala**; precision damage bonus |
| C | 1.7 multi-part | everything | **The Gala** (chained parts) | all of the above | Chapter 2 screen |

Changes from the current SPEC: crates (gear) arrive after boss 1 instead of boss 4, so Force
from gear starts early. Snacks move from boss 1 to boss 2. 1.4 and 1.6 get real minigames.
1.1 orders of magnitude is taught by the early customs forms.

Burnout check (rule 1). Every skill is used again later:
volume → pitchers, Gala · density → layered shooters, Supply Requisition, Gala ·
length → Overgrown Lab, hydro inches · rates → Rounding Error, Gala · dimensions → Nutrient Lab
for the rest of the chapter · Fermi → every crate · sig figs → every receipt, Gala.

## 3. Bar

### 3.1 Core actions

1. A customer sits down (arrival every 40 s, upgradable to 15 s).
2. **Accept** → **mise en place:** drag each ingredient from the shelf into the shaker. A wrong
   ingredient spoils the drink. Look-alikes on the shelf (lime juice vs lime cordial, which
   have different densities) make this a real check rather than a chore. The **Speed Rail**
   upgrade fills this in for you.
3. **Pour** each line (hold). Grading as now.
4. **Receipt** (after boss 5): some customers want the total volume on the receipt with
   correct sig figs (addition rule) → ×1.5 tip.
5. Serve: `$ = price × quality × streak × multipliers`, XP, recipe stars.

### 3.2 Bar levels (complexity, each one usable at once)

A new recipe always arrives with a customer ordering it **right now** and 3 starter units
of any new ingredient.

| Lv | Reward | Why it's new |
|---|---|---|
| 1 | Wheat Beer (mL/cL/L) | intro: prefixes |
| 2 | Margarita (3 lines) | more lines |
| 3 | **Rounds:** a table of 2–4 orders the same drink. Scale the recipe, pour once in L, get paid ×n | scaling, choosing a unit |
| 4 | Berry Smash (purée by mass) | intro: density |
| 5 | **Layered shooters:** 3 liquids with given densities; you pick the pour order (densest first) and pour each by mass | density as a tool, and the layers look great |
| 6 | Sugar Rush (ρ in kg/m³) 🔒 Overgrown Lab | SI density units |
| 7 | **Earth tourists** (fl oz, cup, tbsp, tsp) | non-metric volume |
| 8 | Irish Coffee (imports) | 3 lines, 2 by mass |
| 9 | **Shaken drinks:** shaking adds 20% meltwater; pour the base so the *final* drink hits the card | a think-step with only Ch1 maths |
| 10 | Starfruit Sling | everything at once |

Snacks (Kitchen, after boss 2) have their own short roadmap: Pretzel → Hotdog (ft) →
Sandwich (yd) → Space Sub (mixed ft + in).

### 3.3 Bar Equipment (bought with money)

Costs grow ×1.5–×1.8 per tier (rule 5). Every card shows before → after
("Margarita $7.00 → $8.05 · Wheat Beer $4.00 → $4.60").

| Upgrade | Tiers | Effect | Price (first, growth) |
|---|---|---|---|
| **Speed Rail** | 1 | ingredients drop into the shaker on Accept | $15 |
| **Neon Sign** | 5 | arrival 40 → 32 → 26 → 20 → 17 → 15 s | $10, ×1.6 |
| **Bar Stools** | 4 | +1 seat each (more customers to choose from) | $30, ×2 |
| **Glassware** | ∞ | +15% price on every drink | $40, ×1.6 |
| **House Recipe** (per recipe) | ∞ | +25% price for that recipe | recipe price × 8, ×1.7 |
| **Tip Jar** | 5 | tips +20% each | $50, ×1.8 |
| **Streak Board** | 3 | streak cap ×1.25 → ×1.5 → ×1.75 → ×2 | $80, ×2 |
| **Juicer** | 1 | 1 lime or berry covers 2 drinks | $120 |
| **Syrup Boiler** | 1 | 1 sugarcane covers 3 drinks | $200 |
| **Precision Pourer** | 3 | a ★ Perfect pour (≤ 2%) keeps its ingredient: 15 / 30 / 45% | $100, ×2 |
| **Draft Tap** (per recipe, needs ★5) | 1 | that recipe is served automatically every 60 s at 50% pay, even offline | recipe price × 40 |

**Signature milestones** (free, automatic): a recipe's 10th / 25th / 50th / 100th good serve
gives ×2 price for that recipe. This and House Recipe make the best drink to serve change
over time (rule 5), and seats let you pick it.

## 4. Hydroponics

### 4.1 Core actions (as now)

Plant a seed → read the rate and target height → enter minutes → harvest by click. The yield
table stays (Perfect ×1.5 … withered). Produce feeds the Bar. **Surplus goes to crate orders.**

### 4.2 Hydroponics levels (complexity)

| Lv | Reward |
|---|---|
| 1 | Wheat (mm/min, cm) |
| 2 | Lime (cm/h vs mm) |
| 3 | **Transplants:** seedlings arrive already 2–8 cm tall; grow only the rest (subtraction) |
| 4 | Berries (rates in in/h, after snacks teach inches) |
| 5 | **Two-phase crops:** sprout at rate A up to h₁, then at rate B. ×2 yield |
| 6 | Sugarcane 🔒 Overgrown Lab |
| 7 | Nutrient Lab formulas with exponents (after boss 3) |
| 8 | Coffee (rate in m/day, target in mm) |
| 9 | **Mutation chance:** a Perfect two-phase harvest can drop a rare seed |
| 10 | Starfruit (+ Mutant Starfruit) |

**Nutrient Lab** (unlocked by boss 3, teaches 1.4): before planting you may add a nutrient bag.
Its label gives a dose formula with one gap, e.g. `D = k · V · t`, D in g, V in L, t in days:
*"Units of k?"* (pick from 4, or type an exponent at higher levels). Right → ×2 yield for that
tray. This is the 1.4 drill, randomized from the existing `dimensional` generator.

### 4.3 Greenhouse upgrades (money)

| Upgrade | Tiers | Effect | Price |
|---|---|---|---|
| **Tray** | 8 | +1 tray | $25, ×1.6 |
| **Grow Lamps** | 5 | crops grow 15% faster. The rate shown changes, so the maths stays yours | $60, ×1.8 |
| **Rich Soil** | 5 | +1 base yield | $80, ×1.9 |
| **Seed Bank** | 3 | 25 / 50 / 75% chance a harvest refunds its seed | $50, ×2 |
| **Harvest All** | 1 | one button harvests every ripe tray | $40 |
| **Auto-Planter** (per crop) | 1 | after 3 Perfect harvests of a crop, its trays replant themselves | $150 |
| **Compost Bin** | 1 | withered or discarded crops become fertilizer: the next tray grows 2× faster | $90 |

## 5. Bosses: word problems

### 5.1 Rules

- **Templates, not drills.** Each boss has 3–5 story templates with random numbers. Each hit is
  a fresh template, so the story changes as well as the numbers. Every template has an
  independent answer-check test (SPEC §10).
- **Each problem needs this boss's concept plus an earlier one** (table in §2).
- **HP for 3–4 problems** at expected Force, `minHits = 2`. Word problems take 2–5 minutes
  each; 6–8 would be a slog.
- **Mistake diagnosis:** each template lists common wrong answers ("used the gross mass",
  "converted length not volume", "forgot the head start"). A wrong answer that matches one
  shows that hint. Other wrong answers show "Check your units" and keep the same problem.
- **Cheat Sheet:** reveals the next step; a hinted hit deals half damage.
- **Study:** opens the manual with a worked example from a *different* template.
- **Test out:** a boss can be fought as soon as it appears; low Force just means more problems.

### 5.2 Example templates (one per boss, numbers checked)

1. **Health Inspector (1.2):** "Regulations cap a drink at 2.5 × 10⁻¹ L. Your Margarita card says
   6.0 cL lime juice, 45 mL ice and 0.12 L water. How many mL of room are left?" → 25 mL.
   Second template: "The inspector's meter reads 3.2 × 10⁴ µL for a shot the card calls 3 cL.
   How many mL over?" → 2 mL.
2. **Syrup Smuggler (1.3):** "A 2.0 L jug of 'syrup' weighs 2.91 kg on the scale; the empty jug
   weighs 0.35 kg. Pure syrup is 1.33 g/cm³ and water is 1.00 g/cm³. Assuming volumes add, what
   percent of the jug is water?" → contents 1.28 g/cm³ → 15%.
3. **Overgrown Lab (1.3):** "A vine is 85 cm tall and grows 1.2 mm/min. The vent is 2.4 m above
   the tray. How many hours until it reaches the vent?" → 1550 mm ÷ 1.2 = 1292 min ≈ 21.5 h.
4. **Pedantic Auditor (1.4):** "A memo says a tray's water use is W = k·A·t, with W in m³, A in m²
   and t in s. What are the SI units of k?" → m/s. Second template, after OpenStax 1.7: "In
   y = mt + b, y is a length and t a time. What are the units of m and of b?"
5. **Supply Requisition (1.5):** "Estimate the litres of Wheat Beer the station's 240 crew drink in
   a 30-day month." Graded within ×2; the reference shows its assumptions afterwards.
6. **Rounding Error (1.6):** "You count 40 ± 1 pours in 30.0 ± 0.5 min. What is the pour rate in
   pours per hour, and its uncertainty?" → 80 ± 3 per hour (2.5% + 1.7% ≈ 4.2%). This mirrors
   the OpenStax heart-rate problem.
7. **The Gala (chained, like OpenStax's marathon problem):** (a) 40 guests × 180 mL of punch, in
   L → 7.2 L. (b) The punch is 15% syrup by volume (1.33 g/cm³): syrup mass in kg → 1.44 kg.
   (c) The scale reads to ± 0.05 kg: percent uncertainty → 3.5%. (d) Report (b) with the right
   sig figs. If a part is wrong, the game shows its correct value before the next part, so one
   slip doesn't sink the rest.

## 6. Shipping Desk and crates (gear)

- **The gear shop is removed.** Gear comes only from crates.
- **Orders:** outposts post orders for surplus produce and ingredients ("Kepler Mining wants
  12 wheat + 4 lime"). Fill one → customs form (Fermi) → a **crate** whose tier depends on the stars:
  ★ Bronze · ★★ Silver · ★★★ Gold.
- **Customs forms grow with the chapter:** at Shipping Lv 1–3 they're 1.1 order-of-magnitude
  questions ("roughly how many litres of water in the station's hydro tanks: 10², 10³, 10⁴?").
  From the Customs Office (boss 4) on they're full multi-factor Fermi estimates.
- **Crate opening:** an animated reveal. A crate holds 1 gear roll from the outpost's table
  (rarity odds by tier: Common / Uncommon / Rare / Legendary), plus imports and sometimes seeds.
  Duplicates add a star (★5 max). **Pity:** a new item at least every 4 crates.
- **Outpost tables:** Kepler Mining (Mass gear) · Verdant Botany Lab (Hydroponics gear) ·
  Cantina Rigel (Bar gear) · Customs Office (rares: Golden Jigger, Lucky Dice).
- **Shipping levels (complexity):** new outposts, harder form templates, Rush orders, mixed
  orders that want Bar products (a pitcher of Margarita by volume).
- **Shipping upgrades (money):** Order Board (+1 order slot, $40 ×2), Dispatch (orders refresh
  faster, $60 ×1.8), Cargo Hold (+50% hold, $50 ×1.7), Crate Scanner (see the top possible item
  before shipping, $250).

## 7. Economy summary

```
 Hydroponics ──produce──▶ Bar ──$──▶ Equipment, Greenhouse, Shipping upgrades, seeds, basics
      │                    │
      └──surplus──▶ Orders ──Fermi──▶ Crates ──▶ Gear (Mass %, utility)
                           │
 Bar serves ──▶ recipe stars (Accel) · snacks (Mass)          Force = Mass × Accel ──▶ Boss
```

- **Money:** earned only by serving. Spent on equipment, trays, upgrades, basic supplies and
  seeds. Never on gear.
- **Levels:** recipes, crops, twists, outposts. No slot or cap rewards.
- **Pacing targets:** a purchase every 1–3 min in the first 30 min; a level every 2–4 min
  early; a boss every 12–20 min; Chapter 1 in ~2 h for a learner. `tests/balance-sim.mjs`
  gets updated to check these.

## 8. What changes in SPEC.md

- §2.3 bosses: templates + diagnosis + `minHits` 2; new HPs for 3–4 problems.
- §4.1 Bar: mise en place, levels table, Equipment shop, Signature milestones, receipts.
- §4.2 Hydroponics: new levels, Nutrient Lab, Greenhouse upgrades.
- §4.3 Shipping: orders → crates; form difficulty by level; upgrades.
- §4.4/4.5: gear shop removed; gear tables per outpost with rarities and pity.
- §4.6 boss order and unlocks as in §2 here.
- New problem types: `boss-*` templates, `nutrient` (on `dimensional`), `receipt` (on `sigfigs`),
  `uncertainty`, `order-of-magnitude`, `layer-order`, `scale-recipe`.

## 9. Open questions for the owner

1. Is the boss order and unlock list in §2 OK? (Crates move up to boss 1, snacks to boss 2.)
2. 3–4 word problems per boss (`minHits` 2), or more?
3. Too much in the Bar roadmap? Rounds, layered shooters and shaken drinks could be cut to two.
4. Build order: (a) bosses first (the loop's payoff), then (b) the Bar economy, (c) crates,
   (d) Hydroponics, (e) Nutrient Lab + receipts, (f) balance pass?
