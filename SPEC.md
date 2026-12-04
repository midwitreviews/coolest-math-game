# Force Station: Chapter 1 spec

Status: **approved by the owner on 2026-12-04.** This is the source of truth for what to build now
(the Chapter 1 demo). `DESIGN.md` is the long-term vision for the whole game; `PROGRESS.md` tracks
the milestones. The theme is a run-down corporate space station with SS13-flavoured jobs, CASSIE and
Meridian Logistics. The objective is to teach OpenStax University Physics chapter by chapter:
minigames teach, bosses test.

Mockups of a few screens (a sketch, not a contract): `docs/mockups/` (open
`mockup.html?s=bar|hydro|boss|ship|locker` or see the PNGs).

## 0. Principles

Sources: Daniel Cook, *The Chemistry of Game Design* (2007); Anthony Pecorella, *The Math of
Idle Games* I–III (Kongregate, 2016); the OpenStax UP1 Chapter 1 problem sets.

1. **Tight feedback.** Every answer is graded within seconds, even when its *result* (a crop)
   takes real time. (Cook: skills are learned through fast action → feedback loops.)
2. **Incremental, not idle.** The newest job is played actively. Older jobs drop to
   **soft idle**: a few clicks between sessions, with **capped** offline earnings. Nothing
   earns without limit while you're away (§9.1).
3. **A skill is fun once, then it's a tool.** Each concept is introduced, drilled, then *used*
   by a boss word problem and by later systems. A concept that's never used again is cut.
4. **Bosses are the next step up.** A boss problem combines this concept with an earlier one,
   in an OpenStax-style word problem. It is never the drill again.
5. **Levels add new things to do; money adds power.** Job levels give new recipes, crops and
   twists. Money buys fixtures and renovations: bigger multipliers, and more choice (seats, order slots, trays).
6. **Every reward is usable the moment it arrives.** A new recipe arrives with a customer
   ordering it; every upgrade shows before → after numbers.
7. **Exponential costs, milestone multipliers** (Pecorella). A purchase is never more than a
   few minutes away early on, and doubling milestones keep shifting what's worth doing.
8. **Show the next two unlocks**, not the whole tree.
9. **Let people who already know it skip ahead.** Every boss can be fought as soon as it
   appears.
10. **Make it look and feel good.** Pops, shakes, sounds and reveals tell you what happened,
   and decoration and polish are welcome anywhere they make the station nicer to be in.

## 1. The loop

```
 INTRO ───────────▶ GRIND ─────────────────────────▶ BOSS ──────────────▶ UNLOCK ─┐
 one guided         a job minigame: fast graded       3–4 OpenStax-style    the next  │
 problem + manual   reps, levels add twists, money    word problems; Force  concept's │
 page               buys power, crates give gear      cuts how many         system    │
   ▲                                                                                  │
   └──────────────────────────────────────────────────────────────────────────────────┘
```

**Power:** `Force = Mass × Accel`. Force is only used against bosses: each correct boss answer
deals `min(Force, HP / 2)` damage. Grinding shortens a fight, but you always solve at least 2
problems. Bosses give **no** stats (that would only make the next boss easier on a curve we'd
then have to re-inflate). All power comes from the jobs:

| Stat | Theme | Sources |
|---|---|---|
| **Mass** (kg) | food you eat, gear you wear | **Crop stars** (each Hydroponics crop's mastery gives permanent Mass) · **snacks** (permanent Mass per serve, Kitchen) · **gear** from crates (Mass %) · **gear sets** (3 items from one outpost: +10%) |
| **Accel** (m/s²) | drinks and practice | **Recipe stars** (each drink's mastery) · **job levels** (+0.01 per level, every job) · **On a Roll**: a temporary Accel buff that builds with your Bar streak and fades over ~10 min, so fighting a boss straight after a hot Bar session hits harder |

Food → Mass and drinks → Accel keeps the two stats tied to different jobs, so both jobs matter
for every boss.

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

Re-use check (principle 3): prefixes → every pour, the Gala · density → layered shooters,
Supply Requisition, the Gala · length → Hydroponics in/h, Overgrown Lab · rates → Rounding
Error, the Gala · dimensions → Nutrient Lab for the rest of the chapter · Fermi → every crate ·
sig figs → every receipt, the Gala.

## 3. Screens

Tabs: **Boss**, **Bar**, **Hydroponics**, **Shipping** (after boss 1), **Locker**,
**Manuals**, **Settings**. Right column: Calc and Scratch. Top: stat bar and boss strip.

- **Upgrades live on the screen they affect.** Each job tab has a **Fixtures** panel. There is
  no separate shop.
- **Bar layout, top to bottom (owner):** title and XP bar, then **Seats**, then **Fixtures** with the renovation
  strip. **Taking an order swaps the Seats panel for the Pouring panel in the same place** (owner: keep the current
  behaviour); the seats come back once the drink is served.
- **Removed:** Cargo (basics are bought inline, gear comes from crates), the Station Log
  footer (already done), shelf caps, cargo hold, compost, arrival timers.
- **Locker:** paper doll, gear cards with rarity and stars, and a breakdown of how Force is
  computed.

## 4. Bar (Service)

### 4.1 One drink, start to finish (aim: 15–30 s)

1. **Seats:** every seat holds a customer, who waits as long as it takes. Each card shows the
   order, the customer type (§4.2) and what serving them pays (money, and ★ progress if the
   recipe isn't mastered). Serve **any one**; that seat refills at once.
   **Dismissing** a customer refills the seat too, but **resets your streak**. Customers you
   don't want pile up in the other seats, so you either serve them (cheap, keeps the streak)
   or dismiss them (costs the streak). **More seats = more choice.**
2. **Ingredients go in by themselves** once you take the order. A missing ingredient has a
   **Buy** button on the seat card (basics only; produce comes from Hydroponics). The one
   exception is the **layered shooter** (§4.2): you choose the layer order by dragging bottles
   into the shot glass, densest first, with look-alikes on the shelf.
3. **Pour:** hold POUR/TRICKLE for each line (as now). Coloured layers stack in the glass.
4. **Serve:** a sound and a popup in the corner that fades by itself (hovering keeps it): quality,
   money split into drink and tip, Accel, streak, and a button for the worked solutions.
   Pay = `price × quality × streak × multipliers`.
   **Tip** = 30% of the price × the customer's pay multiplier (VIP ×3) × their tip multiplier
   (tourist ×2) × Tip Jar and gear × streak × **accuracy** × **speed**. Accuracy runs from 0 at 70%
   quality to 1 at 100%. Speed is 1 if served within 12 s per step (a pour line; a shooter's layer
   order is one more step) and falls to 0.4 at 45 s per step, timed from taking the order. Seat cards
   show the best case ("$4 + up to $1.20 tip"); the popup shows both parts. Muscle Memory serves
   don't tip.
   **Streak:** +5% per good serve; only a pour below 70% quality breaks it.
5. **Recipe stars:** each good serve fills that recipe's star bar. Stars give Accel. At ★5 the
   recipe is **mastered**: it gets Muscle Memory (one-click serves at 60% pay, §9.2), and the Bar
   Manager will run it after the chapter.

The Bar is **fully active** in Chapter 1: nothing happens at the Bar while you're away.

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
| 8 | Irish Coffee 🔒 Overgrown Lab | 3 lines, 2 by mass |
| 9 | **Shaken drinks:** shaking adds 20% meltwater; pour so the *finished* drink matches the card | a step that takes thought, using only Ch1 maths |
| 10 | Starfruit Sling | everything at once |

**Customer types** (what makes one seat worth more than another):

| Type | From | Order | Worth |
|---|---|---|---|
| Crew | start | any recipe you can make | base pay |
| Intern | start | the simplest recipe | ×0.6 pay, an easy streak builder |
| Table of 2–4 | Lv 3 | a Round | pays for the whole table |
| Earth tourist | Lv 7 | recipe in US units | tips ×2 |
| VIP | Lv 5 | the hardest twist you have (shooter, shaken) | ×3 pay, ×2 ★ progress |

**Only orders you can fill.** Customers (and outposts, §6) never ask for something you can't get yet:
produce needs its crop unlocked in Hydroponics (or some in Cargo), imports must have come in a crate.
A recipe on the menu that is waiting for an ingredient is dimmed with what it needs ("🍓 Berries:
Hydroponics Lv 4"). **Hovering a menu item** shows the OpenStax section and the concept it teaches,
as in the table above; hovering a seed packet does the same for its rate question and twists.
| Critic | boss 5 | wants a receipt with sig figs | ×2 pay if the receipt is right |

The odds of each type are in `balance.js`; the **Neon Sign** fixture raises the good ones.

**Kitchen** (after boss 2) shares the Bar tab and its seats (snack customers sit down like
anyone else): an extruder for snacks ordered in in/ft/yd
(Pretzel → Hotdog → Sandwich → Space Sub, by Bar level). Snacks give permanent Mass. The ruler reads cm:
Pretzels come in inches, Hotdogs in in or ft, Sandwiches in in, ft or yd, Space Subs in ft or yd.

**Receipts** (after boss 5): some customers want the total volume written on the receipt with
correct sig figs. Get it right for ×1.5 pay. **Precision Scale** (after boss 5): mass lines show
readings like "212 ± 2 g", and some customers ask for the percent uncertainty for a tip.
- Both come **after the pour**, as one question in the pour panel (an order asks one or the other,
  never both); the time spent on it doesn't count against the tip. **Skip** serves without the bonus.
- The receipt lists what you actually poured, each line read on a measure of its own precision
  (measuring cup to 1 mL, jigger to 0.1 mL, pipette to 0.01 mL), so the sum's decimal places follow
  the coarsest one. It needs the right value **and** sig figs.
- The scale's ± is 1 g up to 30 g, 2 g up to 100 g, 5 g above. A percent uncertainty within 10%,
  or its 1-sig-fig rounding, doubles the tip.
- 30% of drink orders (not interns or shooters) want a receipt; 35% of orders with a mass line ask
  for the uncertainty. The **Critic** always wants a receipt (×2 pay if it's right).

### 4.3 Fixtures and Renovations (money)

A plain list of upgrades, all buyable at once, gets clicked at random until the money runs out.
What works about Strains is the opposite: **one object, one visible grade, one obvious effect**.
So Bar upgrades are **fixtures**, physical objects drawn along the bar. Each has a grade α → ω
(same colours and curve as §9.3), changes how it looks as it climbs, and does one thing.

| Fixture | Does | At ω | Looks like (by tier) |
|---|---|---|---|
| 🥃 **Glassware** | every drink pays more | +150% | paper cup → tumbler → cut glass → crystal |
| 🏺 **Tip Jar** | tips are bigger | +200% | tin can → jar → brass urn → floating safe |
| 💡 **Neon Sign** | VIPs, tourists and tables walk in more often | ×3 odds | flickering tube → sign → marquee → hologram |
| 📋 **Chalkboard** | higher streak cap | ×1.25 → ×3 | chalk → whiteboard → LED → holo-board |
| 🍋 **Press** | a chance that a drink doesn't use up its produce | 60% | hand squeezer → juicer → press → centrifuge |

- **Grades are capped by the bar's tier.** A Dive Bar's fixtures stop at ζ. That makes you spread
  your money and gives a clear next goal, instead of maxing whatever's cheapest.
- **Renovation** is the milestone: when all 5 fixtures reach the tier's last grade, pay a lump
  sum to renovate. The whole Bar screen changes look, you get **+1 seat**, every drink pays
  **+25%**, and the next 6 grades open.

| Tier | Grades | Seats | Renovation cost |
|---|---|---|---|
| Dive Bar | α–ζ | 2 | — |
| Lounge | η–μ | 3 | $2,000 |
| Cocktail Bar | ν–σ | 4 | $25,000 (a later chapter) |
| Orbital Lounge | τ–ω | 5 | $300,000 (a later chapter) |

- **Impact shows on the thing it changes:** hovering a fixture's button previews the new pay
  on every seated customer ("Dr. Okafor $63 → $72").
- **A graded thing's name is drawn in its grade's colour** (the same red → violet as the badge,
  ω gold), and it glows brighter as the grade climbs.
- **Every grade has its own flavour line**, shown on the fixture card with the next one under it
  ("paper cups with a coffee ring" → "mismatched mugs" → … → "a drop of starlight, served in
  nothing at all"), so each purchase visibly upgrades the object. Lines live in `src/content/recipes.js`.
- In the demo, a steady player renovates to the Lounge and gets partway up its grades.

**Signature milestones** (free): a recipe's 10th, 25th, 50th and 100th good serve raise its
price ×1.5 each (×5 by the 100th). Together with ingredient grades and customer types, this keeps changing which seat is
worth serving.

## 5. Hydroponics (Service)

### 5.1 Soft idle: plant, leave, harvest

Hydroponics is what runs **between Bar sessions**: plant before you play the Bar, harvest
after.

1. Pick a seed for an empty tray. The tray shows the crop's growth rate in odd units and its
   harvest height ("0.35 mm/min, ready at 4.2 cm").
2. Enter **minutes until harvest**. It's graded **right away** ("You said 12.4 min, it's
   12.0 min: Good, ×1.0") and the precision sets the yield (Perfect ×1.5 · Good ×1 ·
   Off ×0.6 · Withered 0). Feedback is instant; only the growing takes real time.
3. The crop grows in **real time** (also offline) and then **waits, ripe**. A tray holds one
   harvest, so the amount you can earn while away is capped by your number of trays.
   More than 25% off withers at once: the tray empties, the seed is lost, and the working is shown.
4. **Harvest** by click: produce pops into stock, and 1–2 seeds come back.
5. **Crop stars:** each Good or Perfect timer fills that crop's star bar. Stars give permanent
   **Mass** (bigger for slow crops), so planting a variety pays. A ★5 crop gets an Auto-Timer
   (§9.2): planted with the right minutes, no question asked (no XP or stars, like Muscle Memory).
   XP and stars are given when the timer is graded.

**Crop choice is a timing choice:** short crops pay best per hour if you'll be back soon;
long crops pay more per harvest and suit leaving overnight.

| Crop | Grow time | Yield |
|---|---|---|
| Wheat | 2 min | 3 |
| Lime | 5 min | 3 |
| Berries | 15 min | 5 |
| Sugarcane | 30 min | 6 |
| Coffee | 1 h | 8 |
| Starfruit | 3 h | 10 |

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
| 9 | **Mutations:** a Perfect two-phase harvest can give a rare Mutant Starfruit seed |
| 10 | Starfruit (+ Mutant Starfruit) |

**Nutrient Lab** (after boss 3, teaches 1.4): when planting, a tray can get a nutrient bag. Its
label has a formula with a gap, e.g. `D = k · V · t` (D in g, V in L, t in days): *units of k?*
Pick from 4, or type the exponent at higher levels. Right → ×2 yield on that tray.
Half of plantings get a bag; you answer it on the tray while the crop grows (one try). The wrong
options are the usual slips: multiplying instead of dividing, the fraction upside down, a factor
or a square forgotten. From Hydroponics Lv 7, 60% of bags write k's units as a product with one
power missing ("g · L^? · day⁻¹") and you type it.

### 5.3 Greenhouse fixtures and Wings (money)

The same pattern as the Bar:

| Fixture | Does | At ω |
|---|---|---|
| 💡 **Grow Lamps** | crops grow faster (the packet's rate includes it) | 2× speed |
| 🪴 **Soil** | more produce per harvest | +150% |
| 🌰 **Seed Bank** | chance a harvest refunds its seed | 90% |

| Tier | Grades | Trays | Cost |
|---|---|---|---|
| Bench | α–ζ | 3 | — |
| Greenhouse Wing | η–μ | 5 | $1,500 |
| Hydro Deck | ν–σ | 7 | later |
| Orbital Farm | τ–ω | 9 | later |

Like the Bar's fixtures, each Greenhouse fixture has a flavour line per grade ("a desk lamp, borrowed" → … → "a sunrise
that waits for you") and its name drawn in its grade's colour. Trays come only from the tier.

**Harvest All + Replant** (one-off, $40) harvests every ripe tray and replants the same crops.
Each replanted tray rolls **new numbers** (transplant height, units) and asks again, except ★5
crops, whose Auto-Timer fills it in. Otherwise the answer from the first planting would just be
reused, and the maths would only be done once per crop.

## 6. Shipping and crates (Supply)

- **Gear only comes from crates.** There is no gear shop.
- **The order board** holds outpost orders for your surplus ("Kepler Mining wants 12 wheat +
  4 lime"). Each order shows its outpost, so you know which gear table its crate rolls on.
  Fill one → **customs form** (an estimate) → a crate: ★ Bronze, ★★ Silver, ★★★ Gold. The slot
  refills at once. **Dismissing** an order empties its slot for 10 min. A 0★ form still ships, in a
  Bronze crate. Shipping Lv 2 orders can mix up to 3 kinds of produce.
- **The forms grow with the chapter:** the answer is always a typed estimate graded on a log
  scale (multiple choice would be a 1-in-4 guess for a Gold crate). Shipping Lv 1–3 asks simple
  order-of-magnitude questions (1.1: "about how many litres are in the hydro tanks?") with wide
  star bands: ★★★ within ×3. These print the facts they need ("Station data: 1 m³ holds 1000 L"): the skill is the power of ten. After the Customs Office (boss 4), forms are multi-factor Fermi
  estimates with ★★★ within ×2 (★★ ×5, ★ ×10; the simple forms are ×3 / ×10 / ×30).
- **Crate opening** is an event: the crate shakes, then a rarity flash and a sound. It holds
  1 gear roll from that outpost's table (Common / Uncommon / Rare / Legendary; better odds from
  better crates), **1–3 imports** from that outpost (2–4 units each, so recipes that need imports never stall),
  **Scrap** for Tempering (3 / 6 / 10 by crate tier), and sometimes a rare seed or a Cheat Sheet. A duplicate raises the item's star
  (★5 max). **Pity:** a new item at least every 4 crates (3 from Shipping Lv 10). Lucky Dice: Gold crates hold
  one extra gear roll.
- **Outposts:** Kepler Mining (Mass gear) · Verdant Botany Lab (Hydroponics gear) · Cantina
  Rigel (Bar gear) · Customs Office (Legendaries: Golden Jigger, Lucky Dice). Each outpost's table
  lists every item with its rarity in `B.outposts`; a roll with no item of that rarity falls back a
  rarity (or up, if there is nothing lower).
- **Shipping levels:** new outposts, harder forms, bigger orders, **Rush** orders (5 min, Gold
  crate guaranteed if ★★). Roadmap: Lv 2 mixed orders, Lv 4 two-step forms, Lv 6 +1 import, Lv 7
  Scrap ×1.5, Lv 8 Rush, Lv 9 rare seeds more often, Lv 10 pity every 3 crates.
- **No shipping automation:** every crate needs a customs form you answer yourself.
- **Dock fixtures** (money, same pattern): 🔍 **Scanner** (α: shows the outpost's gear table; γ: the
  odds of each item for each crate tier; ζ: two different picks to choose from), 🏷️ **Seal** (chance a ★★★ crate goes up
  a rarity tier, 40% at ω). **Dock tiers** add order slots: Loading Bay 2 → Freight Dock 3 →
  Cargo Hub 4 → Orbital Port 5.

## 7. Bosses

- **OpenStax level (owner, 2026-12-04):** boss problems are essentially the problems from the
  chapter's OpenStax problem list (for Chapter 1: problems 14–89 on the
  [Chapter 1 Problems](https://openstax.org/books/university-physics-volume-1/pages/1-problems)
  page, its Additional and Challenge Problems), in type *and* complexity, re-themed for the
  station with fresh random numbers. If a boss problem is easier than the book's, we aren't
  teaching. Each template names the OpenStax problems it is modelled on.
- **Templates:** each boss has 3–5 templates. Each new problem draws a different template from
  the last. Each template has an independent answer-check test.
- **Answer kinds**, so the book's questions can be asked as the book asks them: a number with a
  unit; a number plus a prefix picked from a list ("between 1 and 1000", #25); exponents of M, L
  and T or of kg, m and s (#52, #80); several numbers (value ± uncertainty, #76; exponents a, b, c,
  #88); ticking every dimensionally consistent equation (#50); an estimate within ×2 (§1.5); a
  value with the correct significant figures (#77).
- **HP:** about 2–3 problems at the Force a learner has when the boss arrives (N7 balance pass: 3–4 made
  bosses take most of the chapter); 2 at minimum (`min(Force, HP / 2)`).
- **Mistake diagnosis:** each template lists common wrong answers, each with a hint. A wrong
  answer that matches one shows that hint; any other wrong answer shows "Check your units".
  You keep the same problem until you solve it, press **New problem**, or use up its tries
  (3; 2 for ticking boxes and estimates, so they can't be brute-forced). Then the worked
  solution is shown and a new problem comes, with no damage dealt.
- **Cheat Sheet** (from crates and perfect pours): reveals the next step; that hit deals half
  damage.
- **Study:** a worked example from a *different* template of the same boss.
- **The Gala** asks one chained problem at a time, (a) to (d) like OpenStax #83. Each correct part
  is a hit. A part you miss shows its correct value before the next part. At least 4 hits.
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
- **Pops:** + $ at the stat bar, + Accel on recipe stars and levels, + Mass on crop stars, snacks and gear, damage on bosses.

## 9. Economy and pacing

```
 Hydroponics ──produce──▶ Bar ──$──▶ Upgrades (Bar, Greenhouse, Shipping), basics, seeds
      └──────surplus──────▶ Shipping orders ──estimate──▶ crates ──▶ gear (Mass)
 recipe stars, levels, streak ──▶ Accel     crop stars, snacks, gear ──▶ Mass     bosses ──▶ next concept
```

Targets (checked by `tests/balance-sim.mjs`):
- a purchase every 1–3 min in the first 30 min
- a job level every 2–4 min early, slowing to 6–8 min by Lv 8–10
- the first crate within 5 min of beating boss 1
- a boss every 12–20 min
- Chapter 1 in about 2 h for a learner, 45 min for someone who already knows it
- Hydroponics: a check-in every 5–20 min of Bar play supplies what the Bar needs; overnight
  trays cover about one Bar session

### 9.1 Slots, soft idle and future chapters

Sources: Cook, *Loops and Arcs* (Lost Garden, 2012): loops are repeated and build mastery
("wisdom"); arcs deliver a payload once and burn out. Pecorella, *Math of Idle Games* III:
Egg, Inc. caps offline play at 2 h and designs progress so it doesn't depend on idle time.

Here, **jobs are loops** (repeated practice) and **bosses and chapters are arcs** (a one-time
payoff). Arcs burn out, so an old job has to keep being a loop that's worth something, even
after its chapter's arc is over.

**Slots give choice, not throughput.**
- **Bar seats:** more customers to choose from; dismissing costs your streak (§4.1).
- **Order slots:** more outposts to choose from; dismissing locks the slot for 10 min (§6).
- **Trays** are the exception: Hydroponics is the soft-idle job, so trays are capacity (how much
  grows per visit) and also the offline cap.

**Three modes for a job:**

| Mode | When | What you do | Offline |
|---|---|---|---|
| **Active** | the current chapter's main job (Ch1: the Bar) | every serve is a graded problem; this is where stars, XP and Accel come from | nothing |
| **Soft idle** | Hydroponics from the start; an older job after its chapter | a short check-in: collect, replant or restock, answer a few problems | yes, capped by storage |
| **Event** | old jobs, now and then | a short active burst on old concepts (a *Rush Night*) for a big payout | — |

**Offline is capped by storage, never by a clock.** A tray holds one harvest; later, the Bar
till holds a fixed amount of takings. When storage is full, earning stops until you collect.
Upgrades raise storage a little (more trays, a bigger till), never without limit.

**Graduation: the Bar after Chapter 1.** Beating the Gala hires a **Bar Manager**:
- Staff serve your **mastered (★5) recipes** into the **till**, at about 30% of what active play
  earns per minute. The till holds 2 h of takings (Till upgrades: 3 h, 4 h).
- Active play stays better: ×3 pay, and it's the only way to earn stars, XP and Accel.
  Staff never earn Force or crates.
- Staff income is a share of what that recipe earns you actively right now, so it keeps every
  upgrade and milestone and scales without its own curve.

**Keeping old jobs relevant: see §9.2.**

### 9.2 Keeping early systems fun after their bosses are dead

The risk: once you've beaten the 1.3 bosses, converting cL to mL for the 200th Margarita is a
chore. Cook calls this burnout: a mastered skill is only fun as a tool for something new. Three
layers deal with it.

**1. Mastery autopilot: mastered maths stops being asked.**
- A **★5 recipe** gets **Muscle Memory**: serving it is one click (Serve → instant perfect
  pour) at **60% pay and no XP**. It's quick filler that keeps the streak alive, but a pour you
  actually work out pays more. So your active Bar time goes to recipes and twists you *haven't*
  mastered, which is also where XP, stars and Accel are.
- A **★5 crop** gets an **Auto-Timer**: it's planted with the right minutes, no question asked.
  Hydroponics then really is soft idle: harvest, replant, leave.
- Unmastered recipes, new twists (Rounds, shooters, shaken, receipts) and new crops still ask the
  maths. So the problems you see are always the ones you're still learning.

**2. Lenses: now and then, a later chapter adds a fitting mechanic to an old job.**
Only when the new concept is a natural fit for the old job's theme. Most chapters won't add one:
each job should keep its own identity, and if every minigame asked every chapter's questions,
they'd all feel the same. A few good candidates (built with their chapters, not now):

| Chapter | Lens | Why it fits |
|---|---|---|
| 3 Motion in 1D | **Hydroponics growth spurts:** the growth rate ramps up, so you integrate to find the time (DESIGN.md already planned this for 3.6) | crops already have a growth rate |
| 14 Fluids | **Keg pressure and irrigation:** flow rates and Bernoulli at the Bar taps and the trays | taps and pipes are already there |
| 16–17 Waves, sound | **Bar Gig:** tune the house band; a well-tuned band raises tips | a bar with a stage |

A lens is **optional and pays into the current chapter**: e.g. irrigated trays grow a crop the
Chapter 14 job needs, or a Bar Gig night pays in that chapter's currency. That's the reason to go
back and solve a few themed problems; the old job doesn't become mandatory again.

**3. Progress that isn't maths:**
- **Grades α → ω** (§9.3) keep old jobs' surplus useful for the whole game.
- **The Bar Manager** (after the Gala) runs mastered recipes into a capped till.
- **Outputs are inputs:** later systems consume drinks, produce and snacks (e.g. crew rations
  for Chapter 2's mining shifts).
- **Rush Nights:** an occasional short burst of *old* concepts against a timer, for a big reward
  in the new chapter's currency. This is spaced review, and the timer makes easy maths exciting.
- **Later bosses re-use old concepts** inside their word problems (principle 4).

### 9.3 Grades α → ω (the long grind)

Each job has a stockpile that grows faster than its normal uses. A **sink** turns that surplus
into permanent progress. Every sink uses the same 24 **grades**, the lowercase Greek alphabet:

> α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ τ υ φ χ ψ ω

Shown next to the thing: "🍋 Lime **ε**", "Lead Apron **γ**", "Bar Seniority **β**".
- **Colour:** a ROYGBIV gradient, α red → ω violet (hue 0° → 275° in 24 even steps), so you can
  read a grade at a glance without knowing the letters. ω also gets a gold glow.
- **Hover** (or long-press) shows the name: "ε · epsilon · grade 5 of 24 · +56% of max".

**One curve for every graded thing** (these three sinks, and the money fixtures in §4.3, §5.3
and §6). Grade n (α = 1 … ω = 24):

- **cost** of the next grade = `base × 1.3ⁿ`
- **benefit** at grade n = `A × ln(1 + n) / ln(25)`, so ω gives exactly A, and each grade gives
  less than the one before: α 22% of A, ε 56%, κ 74%, σ 92%, ω 100%.
- All bonuses are **percentages**, so they stay relevant as Force grows by orders of magnitude
  in later chapters.

| Sink | You burn | Benefit at ω (A) | Why grind it |
|---|---|---|---|
| **Strains** (Greenhouse): **Breed** a crop | that crop's produce; base = 3 harvests' worth | drinks and snacks made with it pay **+100%**; shipping it gives **+1 crate rarity tier** chance (up to 50%) | produce has three uses (serve, ship, breed), so it's never just stockpiled |
| **Tempering** (Locker): **Temper** a gear item | **Scrap**, from every crate and from dismantling gear; base = 5 | that item's effect **+50%** | every crate is useful, even duplicates |
| **Seniority** (every job) | XP past job Lv 10; base = one Lv 9 → 10's worth | **+10% Accel** per job | maxed jobs still feed Force |

**Pacing estimate across the whole game.** DESIGN.md plans 17 chapters at 1–2 h each; word-problem
bosses push that to about 2–2.5 h, so **~40 h** for the main path. Assume the surplus going into
one sink grows about ×1.25 per chapter (more trays, upgrades, soft-idle jobs piling up). A
simple model (one crop, 60 surplus/h in Chapter 1) gives:

| Chapter | 1 | 2 | 3 | 5 | 8 | 12 | 16 |
|---|---|---|---|---|---|---|---|
| Grade reached, breeding one crop steadily | ζ | ι | λ | ν | π | υ | ω |

- **Demo (Chapter 1):** a player who breeds reaches γ–ζ on their favourite crop. That's +43–60%
  on its drinks, a big, visible win.
- **ω** is a whole-game goal for players who commit to one crop. A main-path player who breeds
  lightly ends around λ–ξ.
- Growth 1.3 was picked from that model: 1.25 hits ω by Chapter 13 (too soon), 1.4 never gets
  there. Every number is in `balance.js`, to re-tune when Chapter 2 exists.

Money's long sink is fixtures and renovations (§4.3, §5.3, §6). Produce competes between
three uses: the Bar needs it, Shipping wants it, and breeding burns it. That keeps ingredients
tight without any caps.

## 10. Cut (approved, do not rebuild)

The owner approved cutting all of these. Some still exist in the old screens until N3–N5 rebuild them.


- Arrival timers, shelf caps, Shelving, cargo hold, compost, the Cargo tab and its gear shop
  (seats stay, as choice; Turn away becomes Dismiss, which costs the streak)
- Imports and rare recipes as their own systems (rare seeds from crates remain)
- Hidden mastery (now visible as stars; ★5 recipes are what the Bar Manager runs later)
- Concept checks (replaced by the guided intro problem)
- Offline simulation beyond Hydroponics trays (capped by tray count)
- The Station Log footer (done)
- **All Chapter 2–3 code**, tabs, items and generators (deleted in N1, still in git history).
- The old rule that the same generator feeds the job and the boss: bosses use their own
  templates (§7).

## 11. Build plan (each step playable, tested and pushed)

These are milestones N1–N7 in `PROGRESS.md`. The visual restyle moved into N1, so new screens
are built once, in the new look; N7 is sound, juice and the balance pass.

1. **Cleanup:** delete Chapter 2–3 code and the cut systems; new save version (wipe).
2. **Bosses:** template framework, mistake diagnosis, the 7 bosses' templates with tests,
   hit juice.
3. **Bar:** seats with customer types and Dismiss, shooter layer order, fixtures and the Lounge
   renovation, Signature milestones, new levels (Rounds, layered shooters, tourists, shaken).
4. **Hydroponics:** instant grading with real-time growth, new crops and levels, trays as the
   offline cap, Greenhouse fixtures and Wing, Strains.
5. **Shipping and crates:** order board, order-of-magnitude and Fermi forms, crates, gear
   tables, pity, Locker, Tempering.
6. **New concepts:** Kitchen and snacks, Nutrient Lab (1.4), receipts and the Precision Scale
   (1.6).
7. **Visual restyle** (space-station look, new fonts), **sound and juice,** then a **balance
   pass** against §9.
8. (After Chapter 1, with Chapter 2) the Bar Manager, the till and Rush Nights.

## 12. Known risks and how this design handles them

| Risk | Handling |
|---|---|
| A list of upgrades all available at once gets clicked at random | fixtures with tier caps and renovations (§4.3) |
| Hydroponics shows the true time right after you plant, so replanting could reuse the answer | every planting rolls new numbers (§5.3) |
| Multipliers stack: grades × fixtures × Signature × customer type × streak × tips | Signature ×1.5 per milestone (not ×2); `balance-sim` reports $/min by source and flags any single source above 40% of income |
| Recipes that need imports could stall if crates don't drop them | every crate holds 1–3 imports from its outpost (§6) |
| Order-of-magnitude multiple choice is guessable | typed estimates on a log scale, with wide star bands early (§6) |
| Tempering needs Scrap, but duplicates past ★5 are rare in a demo | every crate gives some Scrap (§6) |
| Mastered recipes make Interns and other low-value seats trivial to clear | intended: it's a reward for mastery |
| The Bar is the only money source, so a player who only farms stalls | intended: the Bar is the active job; Hydroponics only feeds it |
| Late in the game every boss falls in 2 problems | the HP / 2 cap guarantees 2; HP tuning keeps 2–3 at the Force a learner has on arrival |
| Seniority (XP past Lv 10) won't be reached in the demo | fine: it's for later chapters |
| A lot of systems for one demo chapter | the build plan goes in priority order; steps 6–7 can slip without breaking the loop |

## 13. Engineering rules

These carry over from the previous spec and apply to everything above.

### 13.1 Tech

- Plain HTML + CSS + JavaScript ES modules. **No build step, no framework, no runtime npm
  dependencies.** It runs from any static server (`python3 -m http.server`) and GitHub Pages.
- DOM for UI; `<canvas>` only where a minigame needs it.
- **No network calls at runtime.** Fonts are bundled in `fonts/` (OFL, licences beside them).
- **Audio:** only short sounds synthesized at runtime with WebAudio (no audio files), with a mute
  toggle in Settings.
- Save to `localStorage` as versioned JSON, with a migration per version bump (or a wipe with a
  one-time notice, as N1 did). Autosave every 10 s and on `visibilitychange`. Settings offer
  export/import (base64) and a hard reset with a confirm.
- A seedable RNG (`src/rng.js`, mulberry32) wherever randomness matters, so generators are
  reproducible and testable.
- **Every tunable number lives in `src/balance.js`**, grouped and commented. No magic numbers in
  game code: the owner tunes the game by editing that one file.

### 13.2 Answers and grading

- Numeric input accepts decimals, negatives and `e` notation (`3.2e4`). No unit typing: the unit
  is shown next to the box.
- Relative error `e = |input − answer| / |answer|`; absolute error when the answer is near 0.
- Bosses: correct within `B.boss.tolerance`. Jobs: graded continuously,
  `accuracy = clamp(1 − e / tol, 0, 1)` with the job's `tol`; "perfect" is
  `e ≤ B.grading.perfectThreshold`.
- Estimates are graded on a log scale; sig-fig answers are graded as strings.
- **A problem on screen never rerolls on reload:** it is saved until answered.

### 13.3 Problem generators

Each drill type is one module in `src/problems/`:

```js
export default {
  id: 'unit-volume', section: '1.3',
  openstax: 'https://openstax.org/books/university-physics-volume-1/pages/1-3-unit-conversion',
  par: 20,
  generate(rng, difficulty) {   // difficulty 1..3
    return { prompt, params, answer, unit, tol, steps: ['…'] };
  },
};
```

`steps` is a worked solution ending with the answer; manuals and Cheat Sheets use it. Boss word
problems are templates (§7) with the same shape plus a list of common wrong answers and hints.

### 13.4 Tests (math correctness first)

A wrong answer key is the worst possible bug. `node --test tests/` must pass before every commit.

1. **Every generator and every boss template:** 500 seeded generations, each with a finite answer,
   `tol > 0`, no `NaN` or `undefined` in the prompt or steps; the answer rechecked by an
   independent recomputation from `params`; the last step contains the answer; answers in a sane
   range. Each boss template's listed wrong answers must not be accepted as correct.
2. **Unit tests** for stats and Force, boss damage (`min(Force, HP / minHits)`), the grade curve,
   fixture and renovation caps, every drink recipe fitting the glass, streak rules, tray yields and
   the offline cap, order and crate rewards, roadmap integrity (every unlock references existing
   content; every recipe's ingredients are obtainable by its unlock), save round-trip and the wipe.
3. **`tests/smoke.mjs`** (Playwright, optional locally): load with no console errors, click every
   tab, unlock everything via debug and click again, play one round of each job.
4. **`tests/balance-sim.mjs`**: a scripted learner and expert play Chapter 1 with the real systems
   and report against the pacing targets in §9.
5. **Debug panel** (backtick or `?debug=1`): grant $ and items, set job levels, skip to any boss,
   fast-forward N minutes, show the current answer.

### 13.5 Look, tools and text

- The look is `docs/mockups/station.css` (a run-down space station: LCD stat bar, hazard-striped
  boss strip, riveted plates, department LEDs). Fonts: Russo One headings, Exo 2 body, Share Tech
  Mono readouts, Play for Greek. 17 px base text, nothing below ~13 px. Motion respects
  `prefers-reduced-motion`.
- Icons: emoji from Emoji 11.0 or older (Windows 10 safe; `tests/emoji.test.mjs`) or tiny inline
  SVG/CSS. **No SS13 or Space Station Idle sprites or code.**
- Layout: top stat bar (Force, Mass, Accel, $) with the boss strip under it; left sidebar of tabs
  by department, Boss first; centre view; right column with 🧮 Calc and ✏️ Scratch.
- **Calculator:** + − × ÷ ^, brackets, √, trig in degrees, log/ln, π, ×10ⁿ, Ans. "Put result in
  the answer box" fills the box on screen, and is disabled with a tooltip when there is none.
  Submitting any answer clears it. **Scratchpad:** a canvas, not saved. A number pad next to
  every typed answer (can be hidden in Settings).
- **Maths:** a TeX subset rendered as MathML by `src/tex.js`.
- **Units:** a "New unit" card the first time a unit appears, a 📏 Units button by each problem,
  and a glossary page. Every unit a generator uses has a glossary entry (tested).
- **Training Manuals:** one page per drill type, plus the Units glossary: 3–6 plain sentences,
  the key formula, a worked example from `steps` ("New example"), "Try one" with feedback, and the
  OpenStax link credited "Adapted from OpenStax University Physics Vol. 1, CC BY 4.0". Reachable
  from the Manuals tab, from every boss (**Study**) and from every job.
- **CASSIE** (Central Administrative Station Supervision Intelligence Entity): sarcastic,
  passive-aggressive, PG, text only, in `src/content/cassie.js`. A short first-visit tutorial per
  tab (re-readable from "?"); otherwise she speaks only where §8 says.

### 13.6 Out of scope for the demo

Chapters 2–17 (see `DESIGN.md`), multiplayer, accounts and servers, and prestige.
