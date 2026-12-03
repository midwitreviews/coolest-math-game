# Force Station: Chapter 1 redesign (v2, for owner review)

Status: **proposal, not built.** The owner gave broad latitude to redesign for fun, keeping the
**theme** (a run-down corporate space station, SS13-flavoured jobs, CASSIE, Meridian
Logistics) and the **objective** (teach OpenStax University Physics chapter by chapter:
minigames teach, bosses test). Once approved, this replaces `SPEC.md` for Chapter 1.

## 0. Principles

Sources: Daniel Cook, *The Chemistry of Game Design* (2007); Anthony Pecorella, *The Math of
Idle Games* I–III (Kongregate, 2016); the OpenStax UP1 Chapter 1 problem sets.

1. **Tight feedback.** Every action is graded within seconds. Nothing important waits in real
   time. (Cook: skills are learned through fast action → feedback loops.)
2. **A skill is fun once, then it's a tool.** Each concept is introduced, drilled, then *used*
   by a boss word problem and by later systems. A concept that's never used again is cut.
3. **Bosses are the next step up.** A boss problem combines this concept with an earlier one,
   in an OpenStax-style word problem. It is never the drill again.
4. **Levels add new things to do; money adds power.** Job levels give new recipes, crops and
   twists. Money buys multipliers, efficiency and automation.
5. **Every reward is usable the moment it arrives.** A new recipe arrives with a customer
   ordering it; every upgrade shows before → after numbers.
6. **Exponential costs, milestone multipliers** (Pecorella). A purchase is never more than a
   few minutes away early on, and doubling milestones keep shifting what's worth doing.
7. **Show the next two unlocks**, not the whole tree.
8. **Let people who already know it skip ahead.** Every boss can be fought as soon as it
   appears.
9. **Juice is feedback.** Pops, shakes, sounds and reveals tell you what happened. Use them
   for that, not as decoration.

## 1. The loop

```
 INTRO ───────────▶ GRIND ─────────────────────────▶ BOSS ──────────────▶ UNLOCK ─┐
 one guided         a job minigame: fast graded       3–4 OpenStax-style    the next  │
 problem + manual   reps, levels add twists, money    word problems; Force  concept's │
 page               buys power, crates give gear      cuts how many         system    │
   ▲                                                                                  │
   └──────────────────────────────────────────────────────────────────────────────────┘
```

**Power:** `Force = Mass × Accel`. Mass is **what you own**: gear from crates, plus
permanent Mass from snacks. Accel is **what you've mastered**: recipe and crop stars.
Each correct boss answer deals `min(Force, HP / 2)` damage. Grinding shortens a fight, but you
always have to solve at least 2 problems.

## 2. Chapter 1 at a glance

| Step | Concept (OpenStax) | Grind | Boss | The boss problem also uses | Boss unlocks |
|---|---|---|---|---|---|
| 0 | 1.2 prefixes | **Bar**: pours in mL/cL/L | — | — | — |
| 0 | 1.3 rates | **Hydroponics**: rate → minutes | — | — | — |
| 1 | 1.2 prefixes, sci. notation | Bar | **Health Inspector** | adding lines | **Shipping Desk + crates** (1.1 order of magnitude) |
| 2 | 1.3 density | Bar Lv 4+ | **Syrup Smuggler** | prefixes, subtracting a container | **Kitchen**: snacks in in/ft/yd |
| 3 | 1.3 rates | Hydroponics Lv 3+ | **Overgrown Lab** | length conversion (from snacks), hours | **Nutrient Lab** (1.4) |
| 4 | 1.4 dimensional analysis | Nutrient Lab | **Pedantic Auditor** | SI units | **Customs Office**: full Fermi forms (1.5), Gold crates |
| 5 | 1.5 Fermi | Shipping customs forms | **Supply Requisition** | volume and density facts from the Bar | **Receipts and the Precision Scale** (1.6) |
| 6 | 1.6 sig figs + uncertainty | Bar receipts, Scale with ± | **Rounding Error** | rates | **The Gala** |
| C | 1.7 multi-part problems | all | **The Gala**: chained parts | everything | Chapter 2 screen |

Every boss also gives a **Commendation**: a permanent **×1.15 Force** with a big banner. This is
the power spike that makes beating a boss feel good, on top of what it unlocks.

Re-use check (principle 2): prefixes → every pour, the Gala · density → layered shooters,
Supply Requisition, the Gala · length → Hydroponics in/h, Overgrown Lab · rates → Rounding
Error, the Gala · dimensions → Nutrient Lab for the rest of the chapter · Fermi → every crate ·
sig figs → every receipt, the Gala.

## 3. Screens

Tabs: **Boss**, **Bar**, **Hydroponics**, **Shipping** (after boss 1), **Locker**,
**Manuals**, **Settings**. Right column: Calc and Scratch. Top: stat bar and boss strip.

- **Upgrades live on the screen they affect.** Each job tab has an **Upgrades** panel. There is
  no separate shop.
- **Removed:** Cargo (basics are bought inline, gear comes from crates), the Station Log
  footer (already done), shelf caps, cargo hold, compost, seats, arrival timers.
- **Locker:** paper doll, gear cards with rarity and stars, and a breakdown of how Force is
  computed.

## 4. Bar (Service)

### 4.1 One drink, start to finish (aim: 15–30 s)

1. **Order board:** 3 customers are always waiting. Serve any of them; a new one replaces the
   one you served at once. Choosing matters because recipes pay differently (§4.3).
2. **Mise en place:** drag each ingredient from the shelf into the shaker. Look-alikes (lime
   juice vs lime cordial, which have different densities) make it a real check. A missing
   ingredient has a **Buy** button right there (basics only; produce comes from Hydroponics).
   The **Speed Rail** upgrade does this step for you.
3. **Pour:** hold POUR/TRICKLE for each line (as now). Coloured layers stack in the glass.
4. **Serve:** a sound and a coin pop. Pay = `price × quality × streak × multipliers`.
   **Streak:** +5% per good serve; only a pour below 70% quality breaks it.
5. **Recipe stars:** each good serve fills that recipe's star bar. Stars give Accel. At ★5 the
   recipe is **mastered**, and a mastered recipe can go on a Tap Handle (§4.3).

### 4.2 Bar levels (complexity; each one is usable at once)

| Lv | New | What it teaches or adds |
|---|---|---|
| 1 | Wheat Beer | mL/cL/L (intro: prefixes) |
| 2 | Margarita | 3 lines |
| 3 | **Rounds:** a table of 2–4 orders the same drink. Scale the recipe, pour once in L, get paid for all | scaling, choosing a unit |
| 4 | Berry Smash | a line by mass (intro: density) |
| 5 | **Layered shooters:** pick the pour order by density (densest at the bottom), each line by mass | density as a tool |
| 6 | Sugar Rush 🔒 Overgrown Lab | ρ in kg/m³ |
| 7 | **Earth tourists:** fl oz, cup, tbsp, tsp; they tip double | non-metric volume |
| 8 | Irish Coffee | 3 lines, 2 by mass |
| 9 | **Shaken drinks:** shaking adds 20% meltwater; pour so the *finished* drink matches the card | a step that takes thought, using only Ch1 maths |
| 10 | Starfruit Sling | everything at once |

**Kitchen** (after boss 2) shares the Bar tab: an extruder for snacks ordered in in/ft/yd
(Pretzel → Hotdog → Sandwich → Space Sub, by Bar level). Snacks give permanent Mass.

**Receipts** (after boss 5): some customers want the total volume written on the receipt with
correct sig figs. Get it right for ×1.5 pay. **Precision Scale** (after boss 5): mass lines show
readings like "212 ± 2 g", and some customers ask for the percent uncertainty for a tip.

### 4.3 Bar Upgrades (money)

Repeatable upgrades cost ×1.5–×1.8 more each tier. Each card shows before → after.

| Upgrade | Effect | Price |
|---|---|---|
| **Speed Rail** | ingredients drop in by themselves | $15 |
| **Glassware** (∞) | +15% on every drink | $40, ×1.6 |
| **House Recipe** (∞, per recipe) | +25% on that recipe | 8 × price, ×1.7 |
| **Tip Jar** (5) | tips +20% | $50, ×1.8 |
| **Streak Board** (3) | streak cap ×1.25 → ×1.5 → ×1.75 → ×2 | $80, ×2 |
| **Juicer** | 1 lime or berry covers 2 drinks | $120 |
| **Syrup Boiler** | 1 sugarcane covers 3 drinks | $200 |
| **Precision Pourer** (3) | a Perfect pour (≤ 2% off) keeps its ingredient: 15/30/45% | $100, ×2 |
| **Tap Handle** (6) | an automation slot: put a ★5 recipe on it and it serves itself every 60 s at 50% of that recipe's *current* pay, also offline (up to 8 h) | $100, ×2.2 |

**Signature milestones** (free): a recipe's 10th, 25th, 50th and 100th good serve doubles its
price. Together with House Recipe, this keeps changing which customer on the board is worth
the most.

## 5. Hydroponics (Service)

### 5.1 One grow cycle, start to finish (aim: 20–40 s)

1. Plant seeds on your **bench of 3 trays** (fixed; it gives one cycle three different
   problems). Each tray shows its crop's growth rate in odd units and the
   harvest height ("0.35 mm/min, ready at 4.2 cm").
2. Enter **minutes** for each tray, then press **Grow**. All trays grow **sped up in ~4 s**,
   while a station clock spins through the minutes. Each plant stops at the time you entered,
   right next to the harvest line: short, perfect, or overgrown.
3. Grade and harvest happen at once (Perfect ×1.5 · Good ×1 · Off ×0.6 · Withered 0). Produce
   pops into stock. Seeds come back 1–2 per harvest.

Real time is used only for automation: a **Rack** holds a mastered (★5) crop and grows it at
its true grow time (2–15 min) in the background, also offline (up to 8 h), yielding like a
Good harvest with all your upgrades.

### 5.2 Hydroponics levels

| Lv | New |
|---|---|
| 1 | Wheat (mm/min, cm) |
| 2 | Lime (cm/h vs mm) |
| 3 | **Transplants:** seedlings start 2–8 cm tall, so you grow only the rest |
| 4 | Berries (rates in in/h) |
| 5 | **Two-phase crops:** rate A up to h₁, then rate B. ×2 yield |
| 6 | Sugarcane 🔒 Overgrown Lab |
| 7 | Nutrient formulas with exponents (needs the Nutrient Lab) |
| 8 | Coffee (m/day, target in mm) |
| 9 | **Mutations:** a Perfect two-phase harvest can give a rare seed |
| 10 | Starfruit (+ Mutant Starfruit) |

**Nutrient Lab** (after boss 3, teaches 1.4): before Grow, a tray can get a nutrient bag. Its
label has a formula with a gap, e.g. `D = k · V · t` (D in g, V in L, t in days): *units of k?*
Pick from 4, or type the exponent at higher levels. Right → ×2 yield on that tray.

### 5.3 Greenhouse Upgrades (money)

| Upgrade | Effect | Price |
|---|---|---|
| **Grow Lamps** (5) | +1 produce per harvest | $60, ×1.8 |
| **Rich Soil** (5) | Perfect harvests ×1.5 → up to ×2.5 | $80, ×1.9 |
| **Seed Bank** (3) | 25/50/75% chance to refund the seed | $50, ×2 |
| **Same Again** | refills every tray with last cycle's crops | $30 |
| **Rack** (6) | an automation slot for one ★5 crop (§5.1) | $80, ×2.2 |

## 6. Shipping and crates (Supply)

- **Gear only comes from crates.** There is no gear shop.
- **The order board** has 2 outpost orders for your surplus ("Kepler Mining wants 12 wheat +
  4 lime"). Fill one → **customs form** (an estimate) → a crate: ★ Bronze, ★★ Silver, ★★★ Gold.
  The next order appears at once.
- **The forms grow with the chapter:** Shipping Lv 1–3 asks orders of magnitude (1.1: "about
  how many litres in the hydro tanks: 10², 10³ or 10⁴?"). After the Customs Office (boss 4),
  forms are full multi-factor Fermi estimates.
- **Crate opening** is an event: the crate shakes, then a rarity flash and a sound. It holds
  1 gear roll from that outpost's table (Common / Uncommon / Rare / Legendary; better odds from
  better crates), sometimes a rare seed or a Cheat Sheet. A duplicate raises the item's star
  (★5 max). **Pity:** a new item at least every 4 crates.
- **Outposts:** Kepler Mining (Mass gear) · Verdant Botany Lab (Hydroponics gear) · Cantina
  Rigel (Bar gear) · Customs Office (Legendaries: Golden Jigger, Lucky Dice).
- **Shipping levels:** new outposts, harder forms, bigger orders, **Rush** orders (5 min, Gold
  crate guaranteed if ★★).
- **No shipping automation:** every crate needs a customs form you answer yourself.
- **Shipping Upgrades (money):** Crate Scanner (shows the best
  item you could roll, $250), Lucky Seal (+1 rarity tier on ★★★ forms, 10% chance per tier,
  $300 ×2).

## 7. Bosses

- **Templates:** each boss has 3–5 hand-written word problems with random numbers. Each hit
  draws a new template. Each template has an independent answer-check test.
- **HP:** 3–4 problems at the expected Force; 2 at minimum.
- **Mistake diagnosis:** each template lists common wrong answers, each with a hint. A wrong
  answer that matches one shows that hint; any other wrong answer shows "Check your units".
  You keep the same problem until you solve it or press **New problem**.
- **Cheat Sheet** (from crates and perfect pours): reveals the next step; that hit deals half
  damage.
- **Study:** a worked example from a *different* template of the same boss.
- **Juice:** a correct answer gives a hit shake, damage numbers and a sound; the boss's HP
  bar drains.

Example templates (one per boss; answers checked):

1. **Health Inspector:** "Regulations cap a drink at 2.5 × 10⁻¹ L. Your Margarita card: 6.0 cL
   lime juice, 45 mL ice, 0.12 L water. How many mL of room are left?" → **25 mL**.
2. **Syrup Smuggler:** "A 2.0 L jug of 'syrup' weighs 2.91 kg; the empty jug weighs 0.35 kg.
   Syrup is 1.33 g/cm³ and water 1.00 g/cm³. If volumes add, what percent of the jug is water?"
   → 1.28 g/cm³ → **15%**.
3. **Overgrown Lab:** "A vine is 85 cm tall and grows 1.2 mm/min. The vent is 2.4 m up. Hours
   until it reaches the vent?" → 1550 mm ÷ 1.2 mm/min = 1292 min → **21.5 h**.
4. **Pedantic Auditor:** "A memo says a tray's water use is W = k·A·t, with W in m³, A in m², t
   in s. SI units of k?" → **m/s**. (Also: OpenStax's y = mt + b, units of m and b.)
5. **Supply Requisition:** "Estimate the litres of Wheat Beer 240 crew drink in a 30-day
   month." Graded within ×2; the reference shows its assumptions afterwards.
6. **Rounding Error:** "You count 40 ± 1 pours in 30.0 ± 0.5 min. Pour rate per hour, and its
   uncertainty?" → **80 ± 3 per hour** (2.5% + 1.7%).
7. **The Gala**, chained like OpenStax's marathon problem: (a) 40 guests × 180 mL of punch, in
   L → 7.2 L; (b) 15% of it is syrup (1.33 g/cm³), mass in kg → 1.44 kg; (c) the scale reads
   ± 0.05 kg, percent uncertainty → 3.5%; (d) report (b) with correct sig figs. If you get a
   part wrong, the game shows its correct value before the next part.

## 8. Intros, CASSIE and feedback

- **Every new mechanic starts with one guided problem:** CASSIE walks through it with blanks to
  fill in (as the first wheat tray does now), then links its manual page.
- CASSIE speaks only in intros, boss intros/clears and level-up banners. No idle chatter.
- **Sounds** (synthesized in the browser, mute in Settings): pour, coin, level up, crate shake
  and reveal, boss hit, wrong answer.
- **Pops:** + $ at the stat bar, + Accel on stars, + Mass on snacks and gear, damage on bosses.

## 9. Economy and pacing

```
 Hydroponics ──produce──▶ Bar ──$──▶ Upgrades (Bar, Greenhouse, Shipping), basics, seeds
      └──────surplus──────▶ Shipping orders ──estimate──▶ crates ──▶ gear (Mass)
 Bar / Hydro stars ──▶ Accel     snacks ──▶ Mass     bosses ──▶ ×1.15 Force + next concept
```

Targets (checked by `tests/balance-sim.mjs`):
- a purchase every 1–3 min in the first 30 min
- a job level every 2–4 min early, slowing to 6–8 min by Lv 8–10
- the first crate within 5 min of beating boss 1
- a boss every 12–20 min
- Chapter 1 in about 2 h for a learner, 45 min for someone who already knows it
- automation is ~15% of income when the first slot is filled, ~35–40% by the end of the chapter

### 9.1 Slots and automation

Since active play has no waiting, **how fast you play is the limit on active income**. Extra
trays or order slots would only save clicks. So **slots only exist as automation capacity**:
Tap Handles (Bar) and Racks (Hydroponics).

1. **Only mastered things can be automated** (★5). Automation retires drills you've done to
   death, so your active time stays on new concepts (Cook: a mastered skill becomes a tool).
2. **Automated output is a fixed share of the current manual value** of that recipe or crop:
   it inherits every multiplier, milestone and upgrade. It scales with the game automatically
   instead of needing its own curve.
3. **Automation never makes Force.** No stars, no XP, no crates. Force comes only from active
   serves and harvests (stars), snacks, crates (which need a form you answer) and bosses. So
   automation buys upgrades and stocks ingredients, but can't skip the maths.
4. **Slot prices grow ×2.2**, so each slot is a real decision: which mastered recipe or crop
   deserves it.
5. **`tests/balance-sim.mjs` reports manual vs automated income per minute** and checks the
   15% → 35–40% target above.

## 10. Cut from the current build

- Seats, arrival timers, Turn away, shelf caps, Shelving, cargo hold, compost, the Cargo tab
  and its gear shop
- Imports and rare recipes as their own systems (rare seeds from crates remain)
- Hidden mastery (now visible as stars → automation)
- Concept checks (replaced by the guided intro problem)
- Offline simulation beyond automation income
- The Station Log footer (done)
- **All Chapter 2–3 code**, tabs, items and generators (still in git history). The SPEC's
  "same generator feeds job and boss" rule.

## 11. Build plan (each step playable, tested and pushed)

1. **Cleanup:** delete Chapter 2–3 code and the cut systems; new save version (wipe).
2. **Bosses:** template framework, mistake diagnosis, the 7 bosses' templates with tests,
   Commendations, hit juice.
3. **Bar:** order board, mise en place, Upgrades panel, Signature milestones, new levels
   (Rounds, layered shooters, tourists, shaken), Tap Handles.
4. **Hydroponics:** grow cycles, new levels, Greenhouse upgrades, Racks.
5. **Shipping and crates:** order board, order-of-magnitude and Fermi forms, crates, gear
   tables, pity, Locker.
6. **New concepts:** Kitchen and snacks, Nutrient Lab (1.4), receipts and the Precision Scale
   (1.6).
7. **Sound and juice,** then a **balance pass** against §9.

## 12. Questions for the owner

1. Is a ×1.15 Force Commendation per boss the right size of power spike?
2. Anything in §10 you want to keep?
