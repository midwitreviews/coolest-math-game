# Force Station: Chapter 1 Spec (rework)

This is the build spec for a playable vertical slice covering chapter 1 of
[OpenStax University Physics Vol. 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction).
`DESIGN.md` describes the full game. This file is the source of truth for what to build now.
If the two disagree, this file wins.

_Reworked 2026-12-03 after the owner's first playtest. The first build (chapters 1–3) felt
meaningless: Force barely mattered, money had no use, jobs didn't feed each other and bosses
only unlocked tabs. This version narrows the game to chapter 1 and rebuilds it around one
connected loop. The previous spec is in git history (commit `9f9d130`)._

**Goal of the demo:** prove the loop is fun. Success means a tester voluntarily goes back
to an earlier job to chase a specific drop, recipe or upgrade.

**Feel:** a casual incremental game. Small permanent gains that you can see adding up.
Nothing is lost by stepping away. Nothing punishes you except a lost streak.

**Priorities:** everything functional > correct math > clear UI > looks. No beautification
passes beyond §9.

---

## 0. The loop in one picture

```
Hydroponics ──produce──▶ Bar shelf ──▶ Bar: drinks → Accel (per-recipe bonus), money
     │ overflow                    └─▶ Bar: snacks  → Mass (permanent), money
     ▼                                         │
 Cargo hold ──▶ Shipping Desk (Fermi customs form) ──▶ imports for advanced recipes,
                                                      rare recipes, rare gear
 Cargo shop ($) ──▶ basic supplies (ice, dough, salt, ...), seeds, basic gear, Shelving

 Force = Mass × Accel ──▶ yellow bar under the boss's HP: "hits to kill"
 Bosses ──▶ unlock new systems (never stats)
```

Every job needs another: the Bar needs crops and supplies, the Shipping Desk needs surplus
crops, and what the Shipping Desk returns makes the Bar and Hydroponics better.

---

## 1. Tech constraints

- Plain HTML + CSS + JavaScript ES modules. **No build step, no framework, no npm runtime
  dependencies.** It must run by serving the repo root with any static server
  (`python3 -m http.server`) and on GitHub Pages.
- Rendering: DOM for UI; `<canvas>` where a minigame needs it.
- **No audio of any kind.**
- No network calls at runtime (no multiplayer, no analytics). System fonts only.
- Save to `localStorage`. Versioned JSON with a migration function per version bump.
  Autosave every 10 s and on `visibilitychange`. Settings offer export/import (base64
  string) and a hard reset with a confirm.
  - **The rework bumps the save version and wipes older saves**, with a one-time notice
    ("The station has been refurbished. Your save was reset.").
- Tests: Node's built-in runner (`node --test`), no dependencies. Optional browser smoke
  test with Playwright (`tests/smoke.mjs`), which must not be required to play.
- Seedable RNG (mulberry32) used everywhere randomness matters, so generators are
  testable and reproducible.

### 1.1 Shelved content (chapters 2–3)

The chapter 2–3 implementations stay in the repo for reference but are **not reachable in
game**: Point Defense (turret), Refinery, Fabricator, Pod Courier and Drop Pods, Automation
(modules, slots, jams, overclock), Incidents, chapter 2–3 bosses, ores/materials/blueprints,
pod engines, ID-card slots.

- One switch, `balance.content.maxChapter = 1`, hides them: no sidebar tab, no debug
  shortcut, no loot, no shop entry, no offline simulation.
- Their problem generators and tests stay and keep running (`node --test` covers them).
- Code for shelved systems may be left untouched even where it no longer matches this spec.
  It gets rebalanced when its chapter comes back.
- Beating The Gala shows a **"Chapter 2: coming soon"** screen with run stats
  (time played, Force, recipes mastered, gear found).

---

## 2. Core rules

### 2.1 Stats

```
Force (N)    = Mass × Accel
Mass  (kg)   = (60 base + food Mass) × (1 + Σ gear Mass %)
Accel (m/s²) = 1.0 base + Σ recipe Accel bonuses
```

- **Food Mass** is permanent. Every snack served adds
  `snack.mass × quality × streak` kg. No cap, no decay.
- **Gear** never adds raw Mass or Accel. Gear Mass bonuses are percentages that **add**
  together (Work Boots 5% + Oxygen Tank 8% = ×1.13), so they can't snowball.
- **Recipe Accel bonuses:** each drink recipe has a bonus (e.g. +0.03 m/s²) that fills as
  you serve it (§4.1.5). Once full, that recipe gives no more Accel. Total Accel is limited by
  how many recipes exist, and new recipes come from levels, bosses and contracts.
- Mastery no longer affects Accel (§2.4).
- The stat bar always shows Force, Mass, Accel and $. Hovering Mass or Accel shows the
  breakdown (also on the Cargo Locker, §4.4).
- Every number with a unit uses SI-prefix formatting (`1.24 kN`). A settings toggle
  switches to scientific notation.

### 2.2 Problem answers and tolerance

- Numeric input accepts decimals, negatives and `e` notation (`3.2e4`). No unit typing:
  the unit is always shown next to the box.
- Relative error `e = |input − answer| / |answer|`. Use absolute error when the answer is
  near 0.
- **Bosses:** correct if within the boss tolerance (`balance.boss.tolerance`, 1%).
- **Jobs:** graded continuously. `accuracy = clamp(1 − e / tol, 0, 1)` with the
  per-job `tol` from balance. "Perfect" is `e ≤ balance.perfectThreshold` (2%).

### 2.3 Bosses

- Bosses are linear and mandatory. Each one unlocks a **new system**, never stats
  (table in §4.6). A boss may also give a one-time starter gift for what it unlocks
  (e.g. 5 dough and 5 salt with snacks).
- A boss has HP in newtons. Each **correct** answer deals
  `min(Force × precisionMult, HP_max / balance.boss.minHits)` damage, `minHits = 3`.
  - **There is no damage floor.** Ignoring Force means needing many hits.
  - **The cap** means no Force, however high, kills a boss in fewer than 3 correct answers.
  - `precisionMult`: after the 1.6 boss, answers within 0.1% deal ×1.5 and within 0.5% deal ×1.2.
- Wrong answers do nothing. No penalty, no cooldown. Every attempt rerolls the numbers.
- **Some bosses wait for practice:** a boss whose problem type is taught by a job level only
  appears once that level is reached ("The Syrup Smuggler arrives when you reach Bar Lv 4").
  See §4.6.
- Certification bosses have phases, each its own problem type and HP bar.
- A boss screen shows: story blurb, problem, answer box, HP bar with the Force bar under it,
  hits to kill, **Study** button (opens the Training Manual for that problem type) and, if
  owned, **Use Cheat Sheet** (shows the generator's `steps` one at a time; the player still
  types the final answer).
- Defeating a boss: CASSIE line, log entry, a big "UNLOCKED" banner naming the new system,
  and the next boss appears on the boss strip.

### 2.3.1 Boss strip (on every tab)

- A strip under the stat bar shows the current boss on **every** tab:
  name, red HP bar, a **yellow Force bar** under it at the same scale (how much one correct
  answer deals, capped at the `minHits` cap), and **"hits to kill: N"**.
- The Force bar grows live: every snack and drink served animates it, with a small pop
  (`+0.3 kg`, `+0.004 m/s²`). When hits to kill drops, the number flashes.
- Clicking the strip opens the boss tab.
- If the next boss is waiting for practice, the strip says what it's waiting for.

### 2.4 Mastery (hidden)

- Still recorded per problem type (rolling window of the last 20 job solves
  `{accuracy, seconds}`, ranks as before), because shelved automation and jams use it.
- **Not shown in chapter 1** and gives no Accel. The UI shows job levels and recipe bonuses
  only.

### 2.5 Job levels and roadmaps

- Chapter 1 jobs: **Bar**, **Hydroponics**, **Shipping Desk**. Each has levels 1–10.
  XP per level comes from a table in balance, tuned so early levels take ~3–5 min and
  Lv 10 takes ~1.5–2 h of play overall.
- **Every level unlocks something:** a crop, recipe, seat, tray, outpost or a small boost.
  The roadmaps are in §4.
- **Locked content is hidden.** The seed picker only shows plantable seeds; customers only
  order unlocked recipes; outposts appear when unlocked. The roadmap is where you see what's
  coming.
- **Roadmap strip** at the top of each job tab: current level, XP bar, the next 2–3 nodes
  ("Lv 2: Limes 🍋"). Clicking it unrolls the full roadmap, which also shows cross-job links
  ("Limes → used in Margarita, Bar Lv 2") and boss locks ("🔒 beat the Overgrown Lab").
- **Level-up is an event:** a big banner, a CASSIE quip, the roadmap node lights up, the new
  thing gets a NEW badge where it lives, and it comes with a free starter where that makes
  sense (3 seeds for a new crop, 3 units of each new Cargo ingredient for a new recipe).
- A node may carry a boss lock. The level is still gained; the node unlocks when the boss
  falls.

### 2.6 Storage

- **Bar shelf:** every ingredient (produce, supplies, imports) has a cap, starting at
  `balance.storage.shelfBase` (10). Raised by roadmap nodes and by **Shelving** at Cargo
  (+5 to all caps, repeatable, rising price).
- **Cargo hold:** produce that doesn't fit on the shelf goes to the hold (export only, total
  capacity `balance.storage.holdBase`, 40; raised by Shipping Desk levels). The hold exists
  from the start, so surplus built up before the Shipping Desk opens isn't wasted.
- If the hold is also full, the harvest still succeeds and the excess is composted, with a
  log line.
- Cargo won't sell you more than fits on the shelf.
- **Seeds** are uncapped.
- **There is no selling.** Money comes from serving customers. Surplus goes out through
  the Shipping Desk.

### 2.7 Loot and events

- All random rewards go through `loot.roll(tableId, rng, modifiers)`. Tables live in
  `content/` or balance with weights.
- Every drop, level-up, unlock, boss clear and rare event calls `events.emit(...)`. The
  **Station Log** ticker shows them, with CASSIE quips mixed in.
- Rare drops get a highlighted log line and a toast.

### 2.8 Concept checks

- In any job round, a 4% chance of a one-try multiple-choice concept question
  (`content/concepts.js`, the chapter 1 set).
- Correct: +`balance.concept.xp` job XP. Wrong: CASSIE sass, nothing lost. No timed buffs.

### 2.9 CASSIE (station AI narrator)

- CASSIE (Central Administrative Station Supervision Intelligence Entity) is a sarcastic,
  passive-aggressive corporate AI in the SS13 tradition. Text only.
- First-visit tutorial popup for every tab (2–4 short lines, dismissable, re-readable from
  a "?" button).
- Event quips: boss fail, boss clear, unlock, rare drop, level-up, streak milestones and
  breaks, concept check, idle return. At least 60 lines in `content/cassie.js`. PG, dry and
  corporate.

### 2.10 Offline progress

On load, simulate elapsed time (cap 8 h): hydroponics growth (trays ripen and wait), Bar
seats fill with customers, Shipping Desk contracts refresh. Show a "While you were away"
summary. Nothing is lost while away.

---

## 3. Problem types

Every problem type is one module exporting:

```js
export default {
  id: 'unit-volume',
  section: '1.3',
  openstax: 'https://openstax.org/books/university-physics-volume-1/pages/1-3-unit-conversion',
  par: 20,
  generate(rng, difficulty) {     // difficulty 1..3
    return { prompt, params, answer, unit, tol, steps: [ 'text…', … ] };
  },
};
```

- `steps` is a worked solution, ending with the answer, used by manuals and Cheat Sheets.
- **The same generator feeds the job, the boss and the manual's worked example.**
- Each type needs a test (see §10).

Chapter 1 types:

| id | Section | What it asks | Used by |
| --- | --- | --- | --- |
| `unit-volume` | 1.3 | Convert between mL, L, cL; after the 1.3b boss also fl oz (29.5735 mL), cup (236.588 mL), tbsp, tsp | Bar drinks, bosses |
| `density` | 1.3 | Mass ↔ volume with ρ in g/mL, g/cm³ or kg/m³ | Bar ingredients given by mass, bosses |
| `unit-length` | 1.3 | in, ft, yd, mm, cm, m | Bar snacks, bosses |
| `unit-rate` | 1.3 | Rates in mixed units (mm/min vs cm/h) → time | Hydroponics, bosses |
| `dimensional` | 1.4 | Find the exponent n that makes an equation dimensionally consistent | Boss, concept checks |
| `fermi` | 1.5 | Order-of-magnitude estimate (log scale) | Shipping Desk customs forms, boss |
| `sigfigs` | 1.6 | Compute and report with correct significant figures (graded as a string) | Boss, precision mechanic |

Shelved (still built and tested, not reachable): `vec-angle`, `vec-components`, `vec-add`,
`dot-product`, `const-velocity`, `avg-velocity`, `inst-velocity`, `kinematics`, `free-fall`,
`integrate-accel`.

---

## 4. Chapter 1: Units and Measurement

Tabs: **Current Boss**, **Bar**, **Hydroponics**, **Cargo**, **Shipping Desk** (after 1.4),
**Training Manuals**, plus the Calculator/Scratchpad tools and Settings. Locked tabs are
hidden (not greyed) until unlocked; the boss strip and roadmaps say what's next.

### 4.0 Starting state

- $20, 5 wheat on the shelf, 3 wheat seeds, one tray of wheat already planted with a short
  first grow (`balance.start.firstGrowMin`, ~1 min, its answer pre-filled by a tutorial
  step), Grey Jumpsuit equipped.
- Station Water is free and unlimited.
- One customer is already seated.

### 4.1 Bar (Service): `unit-volume`, `density`, `unit-length`

The Bar and the old Kitchen are one job and one tab, called **Bar**.

#### 4.1.1 Seats and customers

- The Bar has **seats** (1 at Lv 1, more from the roadmap). An empty seat fills with a new
  customer every `balance.bar.arrivalSec` (~40 s) while the game is open, and offline.
- Each customer shows: name (random from a joke list), what they want (a recipe), and the
  ingredients it needs, with any you're missing marked.
- Two buttons: **Accept** (only if you have every ingredient) and **Turn away**.
- **No patience, no timers.** Customers wait forever. Nobody leaves on their own.
- Customers order uniformly from unlocked recipes (weights in balance, default equal).
  Recipes that need imports aren't ordered until the Shipping Desk is open. Rare recipes are
  ordered only while you hold their rare ingredient.
- Accepting consumes 1 unit of each listed ingredient (Station Water is free) and opens the
  order. Only one order is open at a time; it's saved until served.

#### 4.1.2 Drinks: the pour

- Each ingredient line gives an amount in a unit to convert, e.g.
  *4.3 cL lime juice · 12 g berry purée (ρ = 1.05 g/mL)*.
- For each line, hold **Pour** (25 mL/s) or **Trickle** (4 mL/s) and release. Mouse/touch
  hold or Space/Shift. The glass shows an mL-graduated gauge and a digital mL readout; the
  target is never shown in mL.
- **Layers:** each ingredient pours as its own coloured layer stacked on the previous one.
- **Capacity:** the glass holds `balance.bar.glassMl` (300 mL). The generator guarantees the
  sum of the recipe's target volumes is at most `balance.bar.glassFill` (85%) of the glass,
  leaving room for over-pouring. Pouring past the brim is stopped at the brim.
- Grading: per-ingredient accuracy (tol 15%). Drink quality = mean accuracy.
- Problem difficulty comes from the recipe (which units, how many lines, how many by mass).
  After the 1.3b boss, **Earth tourists** (25% of customers) order any drink in US units
  (fl oz, cup, tbsp, tsp) and tip double.

#### 4.1.3 Snacks: the extruder

- Snack customers order a length: "0.42 yd hotdog", "14 in pretzel".
- Hold **Extrude**: the snack grows along a cm ruler and speeds up the longer you hold
  (4 cm/s, +6 cm/s²). Release. Tol 12%.
- Snacks unlock with the 1.3a boss.

#### 4.1.4 Rewards and streak

- Every serve pays `price × quality × streak` $ and `xp × quality × streak` Bar XP
  (+ tip at quality ≥ 0.9).
- **Snack:** + `mass × quality × streak` kg permanent food Mass.
- **Drink:** progress on that recipe's Accel bonus (§4.1.5).
- **Streak:** each serve with quality ≥ `balance.bar.streakQuality` (0.7) adds
  +`balance.bar.streakStep` (0.05) to the multiplier, up to the cap (×1.25, ×1.5 from Bar Lv 5).
  **Turning a customer away or serving below 0.7 resets it to ×1.0.** The streak multiplies
  money, XP and snack Mass, not recipe progress.
- A perfect drink has an 8% chance that the customer tips a 📝 **Cheat Sheet**.

#### 4.1.5 Recipe Accel bonuses

- Each drink recipe has `accel` (its full bonus) and needs `balance.bar.recipePoints` (10)
  points to fill. A serve with quality ≥ 0.7 adds `quality` points.
- Bonus given = `accel × min(1, points / 10)`. Shown as 5 stars on the recipe and on the
  customer card ("Margarita ★★★☆☆ +0.018 / 0.03 m/s²").
- A full recipe still pays money and XP and counts toward the streak.
- This is why some orders are worth more than others: unfilled recipes are where Accel is.

#### 4.1.6 Recipes (chapter 1)

Drinks:

| Recipe | Bar Lv | Ingredients (1 stock unit each) | Maths | Accel | $ |
| --- | --- | --- | --- | --- | --- |
| Wheat Beer | 1 | wheat, water | 2 lines, mL/cL/L | +0.02 | 4 |
| Margarita | 2 | lime, ice, water | 2–3 lines, mL/cL/L | +0.03 | 7 |
| Berry Smash | 4 | berries (purée, by mass), lime, ice | 1 line by density | +0.04 | 10 |
| Sugar Rush | 6 🔒 Overgrown Lab (sugarcane) | sugarcane (syrup, by mass), lime, water | 1 line by density, kg/m³ | +0.04 | 13 |
| Irish Coffee | 8 | coffee, sugarcane syrup, whiskey essence (import) | 3 lines, 1–2 by mass | +0.05 | 18 |
| Starfruit Sling | 10 | starfruit, vacuum vanilla (import), ice | 3–4 lines, 2 by mass | +0.06 | 25 |

Rare drinks (unlocked by receiving their rare ingredient from a contract, §4.5):

| Recipe | Rare ingredient | Twist | Accel | $ |
| --- | --- | --- | --- | --- |
| Comet Cooler | Comet Ice | 3 lines | +0.06 | 30 |
| Nebula Nectar | Nebula Syrup (ρ = 1.6 g/mL) | dense syrup by mass | +0.07 | 35 |
| Void Float | Vacuum Vanilla ×2 | amounts in tsp/tbsp (needs 1.3b) | +0.07 | 35 |

Snacks (all need the 1.3a boss):

| Snack | Bar Lv | Ingredients | Length range | Mass | $ |
| --- | --- | --- | --- | --- | --- |
| Pretzel | 1 | dough, salt | 20–45 cm | 0.15 kg | 4 |
| Hotdog | 3 | synthmeat, bun | 15–40 cm | 0.25 kg | 6 |
| Sandwich | 5 | wheat, cheese, synthmeat | 20–80 cm | 0.4 kg | 9 |
| Space Sub | 8 | bun, synthmeat, cheese, lime | 40–100 cm | 0.6 kg | 13 |
| Lunar Pretzel (rare) | — | dough, Moon Salt (import) | 20–60 cm | 1.0 kg | 20 |

Snack prices roughly break even against their Cargo ingredients; drinks are where money is
made. All recipe numbers live in balance.

#### 4.1.7 Bar roadmap

| Lv | Unlock |
| --- | --- |
| 1 | Wheat Beer · 1 seat · (Pretzel with the 1.3a boss) |
| 2 | Margarita |
| 3 | +1 seat (2) · Hotdog |
| 4 | Berry Smash (density) · shelf +5 |
| 5 | Streak cap ×1.5 · Sandwich |
| 6 | Sugar Rush 🔒 Overgrown Lab |
| 7 | +1 seat (3) |
| 8 | Irish Coffee · Space Sub |
| 9 | Regulars: 1 in 5 customers is a Regular who tips double |
| 10 | Starfruit Sling |

### 4.2 Hydroponics (Service): `unit-rate`

- Trays: 2 at start, more from the roadmap and the 1.3c boss.
- **Seed packets** are shown on this tab with counts; clicking one selects it for planting.
  Next to each crop, its shelf stock ("Bar shelf: 🍋 6/10") so you know when there's no room.
- Plant: each crop shows its growth rate in odd units and its harvest height
  ("grows 0.35 mm/min, ready at 4.2 cm"). The player enters **minutes until harvest**.
  - Entries above `balance.hydro.maxGrowFactor` (3) × the true grow time, or below 0, are
    rejected with a hint ("That's longer than any wheat has ever grown.").
- The tray ripens at the entered time and **waits** with a big **Harvest** button. It never
  withers while waiting. The sidebar tab shows a count of ready trays.
- **Harvest** (by click only, never automatic): produce pops up ("+4 🍋 ★ Perfect!"), goes to
  the shelf (overflow to the hold, §2.6).
- Yield by error between entered and true time:

| Error | Result |
| --- | --- |
| ≤ 2% | Perfect: ×1.5 produce, 1–2 seeds, 15% chance of a bonus seed |
| ≤ 10% | ×1.0 produce, 1–2 seeds |
| ≤ 25% | ×0.6 produce, 1 seed |
| > 25% | Withered: nothing, no seeds |

- **Discard** on a growing or ripe tray empties it (the seed is lost), with a confirm.
- Growth runs in real time and continues offline.
- Seeds for basic crops (wheat, lime) are sold at Cargo; others come from harvests, the
  roadmap starter, and contracts.

| Crop | Hydro Lv | Grow time | Base yield | Used in |
| --- | --- | --- | --- | --- |
| Wheat | 1 | ~2 min | 3 | Wheat Beer, Sandwich |
| Lime | 2 | ~3 min | 3 | Margarita, Berry Smash, Sugar Rush, Space Sub |
| Berries | 4 | ~5 min | 3 | Berry Smash |
| Sugarcane | 6 🔒 Overgrown Lab | ~7 min | 3 | Sugar Rush, Irish Coffee |
| Coffee | 8 | ~10 min | 2 | Irish Coffee |
| Starfruit | 10 | ~15 min | 2 | Starfruit Sling |

- **Signature rare:** *Mutant Starfruit seed*, 5% chance on a perfect Starfruit harvest. Its
  produce is worth triple at the Shipping Desk and counts as starfruit at the Bar.

#### 4.2.1 Hydroponics roadmap

| Lv | Unlock |
| --- | --- |
| 1 | Wheat · 2 trays |
| 2 | Limes |
| 3 | +1 tray (3) |
| 4 | Berries |
| 5 | Perfect harvests ×1.75 produce and 25% bonus seed |
| 6 | Sugarcane 🔒 Overgrown Lab |
| 7 | +1 tray |
| 8 | Coffee |
| 9 | Shelf +5 for all produce |
| 10 | Starfruit (+ Mutant Starfruit rare) |

The 1.3c boss also adds +2 trays.

### 4.3 Shipping Desk (Supply): `fermi`

Unlocked by the 1.4 boss. Replaces Quartermaster's Guess.

#### 4.3.1 Contracts

- The desk has **contract slots** (1 at Lv 1). An empty slot gets a new contract every
  `balance.shipping.refreshMin` (~8 min, faster with levels), also offline. Contracts never
  expire (except Rush, below).
- A contract comes from an **outpost** and shows the whole trade up front:
  *"Kepler Mining offers 4 Whiskey Essence ⇄ 10 wheat + 6 lime. ★★★ bonus: gear roll."*
  - **Wants:** 1–3 kinds of produce (from shelf or hold), amounts scaled to Shipping level.
  - **Offers:** imports (and sometimes seeds), from that outpost's table.
- **Ship** (only when you have everything) opens the **customs form**: a Fermi question
  about this shipment, e.g. *"Estimate how many margaritas Kepler's 60 miners drink in a
  3-week rotation."* The bank (`content/fermi.js`) has ≥ 20 templates, at least half about
  the station and its goods.
- Score = `|log10(guess / reference)|`:

| Score | Stars | Reward |
| --- | --- | --- |
| ≤ 0.15 | ★★★ | imports ×2 and one roll on the outpost's gear table |
| ≤ 0.5 | ★★ | imports ×1.5 and a 25% chance of a gear roll |
| ≤ 1.0 | ★ | imports ×1.25 |
| worse | — | imports ×1 (the shipment still goes) |

- The goods are consumed either way. No hourly limit: your surplus limits how much you ship.
- Each ship gives Shipping XP by stars.

#### 4.3.2 Outposts

| Outpost | Unlock | Wants | Offers (imports) | Gear table |
| --- | --- | --- | --- | --- |
| Kepler Mining | Lv 1 | wheat, lime | Whiskey Essence, Moon Salt, salt/dough bundles | Mass gear (Lead Apron, Miner's Helmet, Chef's Hat) |
| Verdant Botany Lab | Lv 3 | berries, sugarcane, coffee | Vacuum Vanilla, rare seeds (coffee, starfruit) | Hydroponics gear (Green Thumb Gloves, Watering Pack) |
| Cantina Rigel | Lv 5 | starfruit, coffee, any import | Comet Ice, Nebula Syrup, Vacuum Vanilla | Bar gear (Golden Jigger, Bartender's Vest) |
| Customs Office | 1.5 boss | big mixed contracts | Shelving and hold upgrades, Cheat Sheets, any import | Lucky Dice |

- Receiving a rare ingredient for the first time unlocks its rare recipe (banner + NEW badge).
- Rare ingredients have two uses: serve them (fills the rare recipe's Accel bonus) or ship
  them to Cantina Rigel, which pays best for them. Once a rare recipe is full, shipping is
  their use.

#### 4.3.3 Shipping Desk roadmap

| Lv | Unlock |
| --- | --- |
| 1 | Kepler Mining · 1 contract slot |
| 2 | +1 contract slot |
| 3 | Verdant Botany Lab |
| 4 | Contracts refresh 25% faster |
| 5 | Cantina Rigel |
| 6 | +1 contract slot |
| 7 | Cargo hold +50% |
| 8 | Rush contracts: optional, 10-minute timer, double imports |
| 9 | ★★★ shipments roll the gear table twice |
| 10 | Standing order: pin one contract to repeat when filled |

### 4.4 Cargo (Supply)

Unlocked at start. Two sub-tabs.

#### 4.4.1 Locker (default view): gear and the full inventory

- The paper doll (slots: head, suit, gloves, boots, back, trinket ×2), every piece of gear
  owned (equipped or not, with its stars), and a **stat breakdown** panel:
  ```
  Mass 72.4 kg = (60 + 8.3 food) × 1.06 gear
    Gear: Work Boots +5%, Lead Apron ★2 +13.5% (not equipped)
  Accel 1.12 m/s² = 1.0 + recipes: Wheat Beer 0.02 (full), Margarita 0.018, ...
  ```
- **Gear shop** on the same view. Each item shows its effect against what you're wearing:
  "Oxygen Tank: +8% Mass → +4.9 kg, +5 N, hits to kill 6 → 5". If it replaces equipped
  gear, it shows the net change. Gear without a stat says so: "No stat boost · pour
  tolerance +5%".
- Drag-and-drop or click-to-equip, as before.
- Also lists other owned items (Cheat Sheets, rare seeds, imports) as a full inventory.

#### 4.4.2 Supplies

- Buy basics for money: ice, dough, salt, bun, synthmeat, cheese, wheat seeds, lime seeds.
  Each shows shelf stock and cap; buying is limited to what fits.
- **Shelving:** +5 to every shelf cap. Price `balance.storage.shelvingPrice × 1.5^n`.
- Cargo tier 2 (1.5 boss): bulk packs (×5 at a discount) and the tier 2 gear.

### 4.5 Gear

- Gear gives a **Mass %** or a utility effect, never raw Mass or Accel.
- **One copy of each item.** A duplicate drop merges into the owned copy and raises it a
  star (max ★5). Each star above ★1 adds +12.5% of the base effect (Lead Apron 12% → ★5
  18%). The Locker celebrates it ("Lead Apron ★3!").

| Item | Slot | Effect | Source |
| --- | --- | --- | --- |
| Grey Jumpsuit | suit | — | start |
| Work Boots | boots | +5% Mass | Cargo $60 |
| Rubber Gloves | gloves | pour tolerance +5% | Cargo $60 |
| Oxygen Tank | back | +8% Mass | Cargo $150 |
| Hard Hat | head | +4% Mass | Cargo tier 2, $120 |
| Padded Vest | suit | +10% Mass | Cargo tier 2, $350 |
| Lead Apron | suit | +12% Mass | Kepler Mining |
| Miner's Helmet | head | +8% Mass | Kepler Mining |
| Chef's Hat | head | snacks give +20% Mass | Kepler Mining |
| Green Thumb Gloves | gloves | perfect-harvest bonus seed chance +15% | Verdant Botany Lab |
| Watering Pack | back | +6% Mass, +1 produce on perfect harvests | Verdant Botany Lab |
| Bartender's Vest | suit | +6% Mass, tips +25% | Cantina Rigel |
| Golden Jigger (rare) | trinket | pour tolerance +25% | Cantina Rigel |
| Lucky Dice (rare) | trinket | ★★★ shipments: +1 gear roll | Customs Office |

Shelved gear (Mag-Boots, Jetpack, EVA Suit, Mining Laser, Welding Visor, Comet Heart, ID
cards, cert trinkets, Drone Core, Courier's Medal) is not obtainable.

### 4.6 Chapter 1 bosses

| Order | Boss | Problem type | Appears when | HP (N) | Unlocks |
| --- | --- | --- | --- | --- | --- |
| 1.3a | The Health Inspector | `unit-volume` | start | 325 | **Snacks** at the Bar; Cargo sells dough, salt, bun, synthmeat, cheese (+5 dough, 5 salt) |
| 1.3b | The Syrup Smuggler | `density` | Bar Lv 4 | 400 | **Earth tourists:** US units (fl oz, cup, tbsp, tsp), tourists tip double |
| 1.3c | The Overgrown Lab | `unit-rate` | Hydroponics Lv 3 | 450 | **Greenhouse wing:** +2 trays, sugarcane (Hydro Lv 6) and Sugar Rush (Bar Lv 6) |
| 1.4 | The Pedantic Auditor | `dimensional` | — | 500 | **Shipping Desk** (with Kepler Mining) |
| 1.5 | The Supply Requisition | `fermi` (within ×2) | Shipping Lv 2 | 600 | **Cargo tier 2** (bulk packs, tier 2 gear) and the **Customs Office** outpost |
| 1.6 | The Rounding Error | `sigfigs` | — | 700 | **Precision damage bonus** for bosses |
| Cert | **The Gala** (4 phases: `unit-volume`, `density`, `unit-length`, `sigfigs`) | — | — | 4 × 650 | Chapter 2 (the "coming soon" screen) |

HPs are first guesses aimed at ~5 hits for a player who has kept up with the Bar and
~8–10 for one who hasn't (see §11).

---

## 5. (Shelved) Chapter 2: Vectors

Not in the game. See git history (commit `9f9d130`) for the old design. The code stays in
`src/minigames/turret.js`, `refinery.js`, `fabricator.js`, `src/systems/automation.js` etc.

## 6. (Shelved) Chapter 3: Motion Along a Straight Line

Not in the game. See git history. The code stays in `src/minigames/pod.js` etc.

---

## 7. Items

- **Ingredients** (shelf, capped): produce (wheat, lime, berries, sugarcane, coffee,
  starfruit, mutant starfruit), supplies (ice, dough, salt, bun, synthmeat, cheese), imports
  (whiskey essence, vacuum vanilla, moon salt, comet ice, nebula syrup).
- **Seeds** (uncapped): one per crop, plus Mutant Starfruit.
- **Gear** (§4.5), one copy each, with stars.
- **Cheat Sheet** (consumable, shown as a counter on the boss panel).
- Everything else from the old build (ores, ingots, components, blueprints, modules,
  engines, crates, food items, drink items) is shelved and never granted.

---

## 8. Training Manuals

- One page per chapter 1 problem type, plus the Units glossary.
- Each page contains:
  - 3–6 sentences explaining the idea, assuming no prior physics.
  - Key formula(s).
  - A **worked example** from the generator's `steps`, with a "New example" button.
  - "Try one" with an answer box and feedback.
  - The OpenStax section link, credited as: "Adapted from OpenStax University Physics
    Vol. 1, CC BY 4.0".
- Reachable from the Manuals tab, from every boss (**Study**) and from every job
  ("?" → Manual).

---

## 9. Look and feel

- **Reference:** Space Station Idle (layout ideas only, not its code or art): dark panels, a
  left sidebar of jobs grouped by department with their levels, progress bars, compact grids.
- **Departments and accent colours:** Service (green), Supply (amber), Command (blue).
- **Style (owner request, 2026-12):** a chunky, colourful early-2010s browser/Flash-game look.
  Starfield background, glossy gradient buttons with thick dark outlines, rounded panels with
  drop shadows, bright department colours, big outlined headings, candy-striped progress bars,
  light cartoon motion (button bounce, pop-in modals/toasts, pulsing badges, stat pops; off
  under `prefers-reduced-motion`). 17 px base text, nothing below ~13 px. System fonts only.
- Icons: emoji (Emoji 11.0 or older, Windows 10 safe; `tests/emoji.test.mjs` checks this) or
  tiny inline SVG/CSS. **No SS13 or Space Station Idle sprites.**
- **Layout:**
  - fixed top stat bar (Force, Mass, Accel, $), with the **boss strip** (§2.3.1) under it
  - left sidebar of tabs (Current Boss at the top, then departments)
  - centre panel for the active view, with the roadmap strip at the top of each job tab
  - right column with tool tabs: 🧮 Calc and ✏️ Scratch only (gear lives in Cargo)
  - bottom Station Log ticker
- **Inventory only where it's used:** the Bar shows the ingredient shelf (counts and cap
  bars) prominently; Hydroponics shows seed packets; Cargo's Locker is the full inventory.
  There is no general inventory panel.
- Tab badges: Bar (customers waiting), Hydroponics (number of ready trays), Shipping Desk
  (a contract you can fill), boss (killable in one more hit).
- Money is shown as `$`.
- **Problem tools:**
  - Calculator: + − × ÷ ^, brackets, √, trig in degrees, log/ln, π, ×10ⁿ, Ans.
    "→ Put result in the answer box" fills the answer box on screen (or the one used last).
    **It is disabled, with a tooltip, when no answer box is available.**
    **Submitting any answer clears the calculator.**
  - Scratchpad: a canvas to draw on; not saved.
  - Number pad next to every typed answer; can be hidden in Settings.
- **Maths display:** TeX subset rendered as MathML by `src/tex.js`.
- **Units:** "New unit" cards on first appearance; a 📏 Units button next to each problem;
  a Units glossary page. Every unit a generator uses has a glossary entry (tested).
- **Problems never reroll on reload:** a problem on screen is saved until it is answered.

---

## 10. Tests and verification

1. `node --test tests/` must pass. For **every problem type** (including shelved ones):
   - 500 seeded generations, each with a finite answer, `tol > 0`, and no `NaN` or
     `undefined` in the prompt or steps.
   - The answer checked against an independent recomputation from `params`.
   - The last step contains the answer.
   - Answers inside a sane range for the prompt.
2. Unit tests for:
   - stats (Mass/Accel/Force formulas, additive gear %, gear stars, recipe bonus fill)
   - boss damage (no floor, `minHits` cap, precision bonus)
   - **every drink recipe fits the glass** (500 seeded orders per recipe: sum of targets ≤
     `glassFill × glassMl`)
   - shelf caps, overflow to hold, compost when the hold is full
   - streak rules (step, cap, reset on turn-away and on quality < 0.7)
   - hydroponics yield bands, withered gives nothing, grow-time limit, discard
   - contract star bands and rewards
   - **roadmap integrity:** every node references existing content; every recipe's
     ingredients are obtainable at or before its unlock (imports only once the Shipping Desk
     can exist); every boss's "appears when" level exists
   - save/load round-trip, the v-bump wipe, offline catch-up
3. `tests/smoke.mjs` (Playwright, optional locally): load, no console errors, click every
   unlocked tab, unlock everything via debug and click again, play one round of each job.
4. **Debug panel** (backtick or `?debug=1`): grant $ and items, set job levels, skip to any
   boss (granting earlier unlocks), fill Bar seats, refresh contracts, fast-forward N minutes,
   show the current answer.

---

## 11. balance.js

All tunable numbers live here, grouped and commented: base stats, tolerances, pour and
extrude rates, glass size, recipe and snack tables, streak rules, seat counts, arrival rate,
crop table and yields, shelf/hold sizes and Shelving price, XP tables per job, roadmaps,
outposts and their tables, gear, boss HPs and `minHits`, Fermi star bands, refresh times.
**No magic numbers in game code.** The owner tunes the game by editing this one file.

**Pacing target:** chapter 1 in about 2 h for a learner, about 30 min for someone who already
knows the material.

**Force targets (first guess, for tuning):**

| Point | Mass | Accel | Force | Boss HP | Hits |
| --- | --- | --- | --- | --- | --- |
| Start | 60 | 1.00 | 60 | 1.3a 325 | 6 |
| ~10 min | 63 | 1.03 | 65 | 1.3a 325 | 5 |
| ~25 min | 72 | 1.07 | 77 | 1.3b 400 | 6 |
| ~40 min | 78 | 1.10 | 86 | 1.3c 450 | 6 |
| ~55 min | 86 | 1.14 | 98 | 1.4 500 | 6 |
| ~75 min | 98 | 1.20 | 118 | 1.5 600 | 6 |
| ~90 min | 110 | 1.26 | 139 | 1.6 700 | 6 |
| ~110 min | 124 | 1.32 | 164 | Gala 650/phase | 4 |

---

## 12. Out of scope for the demo

- Chapters 2–17 (2–3 are built but shelved, §1.1)
- Automation, incidents, jams
- Multiplayer, accounts, servers
- Audio
- Prestige
- Polish passes beyond §9

Leave hooks (the `events.emit` choke point and versioned saves). Don't build them.
