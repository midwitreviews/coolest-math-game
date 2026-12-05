# Design document

A working document. Every rule is tagged:

- **Decided**: the owner agreed to it.
- **Proposed**: suggested, not agreed. Treat as a draft. (On 2026-12-04 every proposal up to then
  was accepted as the working baseline. Prototyping can still change anything; record changes in
  the log.)
- **Open**: needs a decision. Listed again in [§16 Open questions](#16-open-questions).

Only the owner moves something to Decided. When a decision changes, update the section and add a
line to the [decisions log](#17-decisions-log).

---

## 1. Vision

**Decided.** You arrive on a derelict space station. Almost nothing works. The only thing running
is a water recycler behind the bar. Over the game you restore the station one department at a
time, until it's a flourishing, crowded hub.

**Decided.** Each department is an idle/incremental minigame. Each one is built around a chapter
of OpenStax University Physics, chosen so the physics *is* the mechanic, not a quiz on top of it
(see [§14 Department roadmap](#14-department-roadmap)).

**Decided.** The first two departments are the **Bar** and **Botany**, built as co-systems.

### 1.1 Pillars

These are the tests every system gets checked against.

0. **Fun first, physics second.** The game has to be a fun incremental game on its own. The
   physics is the vegetables, mixed in. Balance decisions are never made to force learning. That
   was a core problem with the earlier prototype. *(Decided)*
1. **Every upgrade opens a door, creates a tradeoff, or combines with something.** An upgrade
   that only makes a number bigger gets cut or happens automatically in the background.
   No "tin cup +10%" lists. *(Decided)*
2. **Old departments stay relevant.** New departments need what old ones make, and give old ones
   new things to do. No department is ever "finished and forgotten". *(Decided)*
3. **The numbers mean something.** Growth shows up in the station itself: lights come on, rooms
   open, crew arrive. *(Decided)*
4. **Automation replaces actions, not decisions.** Each time something gets automated, the
   player's decisions move up a level. Automation is bought, and never feels like a loss
   (§6). *(Decided)*
5. **Absence is never punished.** Punishment means *losing* something for inaction: no decay, no
   expiring rewards, no login streaks. Progress that pauses (a crisis blocking a machine until
   you deal with it) isn't punishment. Coming back is always good, and crises should be exciting
   since they unlock things and give bonuses. *(Decided)*
6. **The game ends.** The station is fully restored, and there's a final scene. *(Decided)*

---

## 2. Core concepts

| Term | Meaning |
|---|---|
| **Department** | A self-contained idle minigame (Bar, Botany, …). Produces one or more resources. |
| **Resource** | What a department produces. Also the currency of that department's shop. |
| **Shop** | Each department's upgrade list, priced in *its own* resource. It sells upgrades for *other* departments too (see §5). |
| **Menu** | The Bar's list of drinks on offer. Decides which ingredients get drained and which departments get boosted. |
| **Favorite** | A drink a department's crew likes. Serving it boosts that department. |
| **Machine** | An upgrade that automates one task (a recipe, a plant's harvest, a launch). |
| **Crisis** | Something goes wrong with an automated machine; the player fixes it by hand for a bonus (§6.3, [CRISES.md](CRISES.md)). |
| **Crate** | Cargo's reward for filling an order: random materials and other loot (§9). |
| **Restoration** | Repairing a station section. Costs resources from every department and unlocks the next department. The meta-progression. |
| **Landmark** | A restoration milestone. Opens new upgrade tiers across all shops. |
| **Repair job** | The exam that restores a section and unlocks its department (§11.2). The game's hard walls. |
| **Case** | A short quiz at the Lawyer's office (§10). |

---

## 3. Pacing curve

**Decided.** Balance every department against one shared target curve, not against each other.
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

**Decided.** Every department follows the same contract. The parameter types are shared, only
the values differ. This is what keeps balance extensible.

Each department has:

1. **One or more resources.** Not necessarily one resource at one rate: Botany produces a
   separate resource for each plant (§8), and each plant has its own quality.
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
| `powerBudget` | How much it may boost other departments in total (§12) |
| `restorationShare` | Its share of each restoration cost, in minutes of its production |

---

## 5. Currencies and shops

### 5.1 Resources belong to departments

**Decided.** Each department produces its own resources. Money comes from the Bar, produce comes
from Botany, and so on. A department may produce several resources: each plant Botany grows is
its own resource.

**Decided.** When produce is spent as a currency (to buy an upgrade), only the **quantity**
counts. Quality matters when produce is used: it makes drinks more profitable, and it raises the
rarity of Cargo's crates when produce goes into an order.

**Decided.** If two resources can be freely converted into each other, they're really one
resource. Avoid conversions that make everything fungible.

### 5.2 Shops sell by currency

**Decided.** An upgrade is sold in the shop of the department that **produces the currency it
costs**, whatever department the upgrade improves.

- The Bar shop (money) sells money-priced upgrades for Botany, like better grow lamps.
- The Botany shop (produce) sells produce-priced upgrades for the Bar, like a garnish station.

So each shop answers one question: *what do I do with this resource?*

**Decided (owner, playtest 8).** Each department's screen has two distinct windows: the **play
area** (the counter, the trays, and the panels you work with) and the **upgrades window** (that
department's shop). Unlocks in one department come from progress in another:

- **Bar shop (money):** new plants (seedlings, in order), trays and auto-harvesters for
  Hydroponics. Also the Bar's own first recipes, before any other department is open: the snack
  machine (it comes making Breadsticks), Instant Coffee, and Ration Fizz (the density lesson the
  hydroponics repair needs).
- **Hydroponics shop (plants):** every later Bar recipe, paid in plants (Berry Cordial in
  berries, Mint Cooler in mint, ...). Plant grades are here too, since a grade costs the plant
  itself (§8.2).

**Built, Proposed:** the Bar's machines, menu slots and ingredients still cost money in the Bar
itself (see Open questions).

### 5.3 Short, curated lists

**Decided.** Each shop shows only what's relevant right now. New tiers open at station landmarks
(§11). That keeps the number of choices small even with many shops.

**Decided.** Show the next locked tier as silhouettes ("??? requires Engine Room restored"), so
players have something to aim for. **Built (playtest 8):** locked recipes, plants, shops and the
next department's tab are shadowed icons with "???" and a hint.

**Decided.** No universal upgrade shop. Restoration (§11) is the station-wide layer.

### 5.4 Money as a hub

**Decided.** Money is useful everywhere, which risks turning every decision into ratio math. Give
money specific jobs (equipment, space, staff). The interesting upgrades should cost *goods* from
other departments.

---

## 6. The core loop: by hand, automated, coming back

**Decided.** This is the most delicate part of the design and gets most of the attention. The
earlier prototype failed here: not because pouring was unfun, but because of how often the
player had to do it and why.

**Decided.** Automation is **bought**, as an upgrade, not earned by doing a task enough times.
It makes more sense in the world: you buy the machine that makes the drink.

**Decided.** Every manual minigame needs satisfying visuals and simple input that still teaches
its concept, and it must **retire itself** (or move to occasional callbacks) before it overstays
its welcome.

**Decided.** Tips are the obvious bonus for doing something by hand, but they must stay small
enough that the player is never uncomfortable letting automation take over.

**Open:** the exact numbers (how many manual runs before automation, tip size) need playtesting.
Prototype this loop first, before anything else, and tune it by playing.

### 6.1 The task lifecycle

**Decided.** Every repeatable task (a recipe, a plant, a cargo order type) goes through the same
four stages:

| Stage | What happens | Player feeling |
|---|---|---|
| **1. New** | Just unlocked. Only doable by hand. | "Ooh, what's this one?" |
| **2. By hand** | Each run pays its value plus a small tip for accuracy and speed, and counts toward calibrating the machine for this task (§6.2). | "Getting good at this." |
| **3. Automated** | The machine is bought. The task runs idle: drinks on the menu, plants on auto-harvest, launches on autopilot. | "Never doing that again, nice." |
| **4. Callbacks** | Occasionally comes back as a **crisis** that blocks its machine (§6.3). | "Oh no, the kudzu's back." |

A department's minigame doesn't retire as a whole. **Each task retires**, and the next unlock
brings the minigame back with a new twist (a new unit, density, rounds, a moving target…). The
player keeps doing the minigame, but never the same version for long.

### 6.2 What makes the player stop on their own

**Decided.** The player should stop doing a task by hand at the moment it stops being *new*, and
it should also stop being *worth it* at about the same time. Three rules line those up:

1. **The machine is bought, then calibrated by hand.** *(Decided)* You buy the machine, but it
   only starts running once it has been **calibrated**: the recipe has to have been made by hand
   N times. You're teaching the machine by doing. Those hand-made drinks are still sold
   normally (pay plus tip). Hand-made runs from **before** the purchase count too, so if you've
   already made it N times, the machine runs straight away. You can't automate a task without
   doing it. Only **good** runs count: a drink below the accuracy bar (70% for now) is sent back,
   pays nothing and doesn't count, so N careless pours can't calibrate a machine. A failed crisis
   task comes back with new numbers. N is 3 for now (playtest 1); tune it.
   **Machine quality** *(Decided, playtest 2)*: a machine is only as good as the runs it learned
   from. Its quality is your best average accuracy over N good runs in a row, and its drinks are
   worth a share of the full price set by that quality (half at the 70% pass mark, all of it at
   100%). Careless calibration gives a mediocre machine. Every good counter run keeps training
   the machine, so better work raises its quality (it never drops). This is the reason an
   automated item is still worth making by hand. (Playtest 3: this replaced a separate
   "Retrain" toggle, since the counter is now all hand work.)
2. **By hand pays a bit more per drink, automation pays far more per hour.** A hand-made drink
   is worth the automated value plus a small tip. But a machine runs nonstop, and several machines
   run at once, so idle income soon dwarfs hand income. Nobody feels they're losing out by
   automating.
3. **Automated output is full value.** The machine doesn't make worse drinks than the player, so
   there's never a reason to keep a task manual "for quality".

**Decided: newer hand work improves older machines.** Early machines can be upgraded with the
output of *later, different* manual tasks, never the same concept again. For example, once the
player has moved past metric pours to density pours or the snack extruder, the products of those
newer tasks are what upgrade the early drink machines. Hand work always points
at the newest concept, and the old machines keep improving because of it.

This works **across departments**: newer hand work anywhere (a Cargo launch, a Lawyer case) can
upgrade older machines in any department. So the Bar keeps improving after its own ladder ends.

### 6.2.1 The concept ladder

**Decided.** Within a department, concepts unlock in a sequence (the department's "ladder"). The
newest unautomated rung is where all hand work happens. For the Bar (Chapter 1):

| Rung | Concept (OpenStax 1.x) | Minigame |
|---|---|---|
| 1 | Unit conversion, metric volumes (1.2–1.3) | Pour |
| 2 | Imperial / kitchen units (1.3) | Pour |
| 3 | Density: pour by mass (1.3) | Pour |
| 4 | Length, metric prefixes, scientific notation (1.2) | Snack extruder |

Dimensional analysis, Fermi estimates, significant figures, uncertainty and orders of magnitude
are taught as quizzes at the **Lawyer's office** (§10), not at the Bar. Bar crises can still use
them once the player has met them there (the Endless Hotdog is a Fermi estimate).

Each rung brings recipes (or snacks) that are made by hand at the seat, then automated. Their
hand-made output also upgrades the machines from earlier rungs. The order is a draft.

### 6.3 Crises

**Decided.** The callbacks are **crises**, with a story reason, never just "it's been a while, do
this by hand". A customer gets irate at the robot and demands a hand-poured drink; space kudzu
takes over a hydroponics tray; the snack extruder's stop button breaks and you have to Fermi
estimate the length of a hotdog wrapped around the whole station.

**Decided.** A crisis **takes one machine out of action** (a Bar tap, a tray, a launcher) until
the player resolves it by hand. Resolving it gives a **bonus**.

**Full catalogue: [CRISES.md](CRISES.md).**

**Decided rules:**

- **One concept, a new twist.** A crisis uses a concept the player has already done, but frames it
  differently (a sphere of floating liquid, an accelerating vine, a fleeing ship). It can also
  combine an old concept with a newer one.
- **Spaced out.** The crises for a concept come back at growing intervals, like spaced repetition.
- **Rewards are things**: a crate, a recipe or plant unlock, a machine upgrade, a cosmetic, a
  temporary boost, a story beat. Some crises are the way certain plants and recipes unlock.
- **At most one crisis per department at a time.** One blocked machine is a nudge; several would
  be a chore.
- **Absence is fine (pillar 5).** A crisis that arrives while the player is away only stalls one
  machine; nothing is lost. *(Decided)*

### 6.4 The return session

**Decided.** Design what the player does when they come back, explicitly. There should always be
a handful of short, meaningful things waiting, each taking a minute or two:

1. See what the station earned while away.
2. Open crates from Cargo.
3. Spend: shop upgrades, a machine for the newest task.
4. Fix the menu: stock has changed, some drinks may have run dry.
5. Set the trays.
6. Launch a Cargo order if one is saved up.
7. Resolve a crisis, if one is waiting.
8. Play the newest manual task.

### 6.5 Automation stages beyond single tasks

**Decided.** Once single tasks are automated, decisions move up a level:

| Level | The player… | Example |
|---|---|---|
| **Tasks** | buys a machine per task | Water dispenser, auto-harvester for mint |
| **Rules** | sets policies | Menu slots, which plant goes in which tray |
| **Network** | allocates between departments | Produce for the Bar's menu, or saved for a Cargo order |

Rules that still apply:

- **Automation is on or off per task, never a percentage.** *(Decided)*
- **Automation runs fully offline.** *(Decided)*
- **Policies must be readable.** When income drops, the player can see why ("the Bar ran out
  of lime"). *(Decided)*

---

## 7. The Bar

**Decided:** physics chapter 1, Units and Measurement. Recipes come in mixed units (mL, cL, fl oz,
dashes, parts…), and adding the right amount of each ingredient means converting them.

### 7.1 Role

**Decided.** The Bar is the first department and the station's main source of money.

**Decided.** The Bar is a **converter**, not a generator: ingredients in, money and department
boosts out. Its income then depends on the rest of the station.

### 7.2 Income model

**Decided.**

```
income = throughput × value per drink
```

- **Throughput** (how many drinks per second): menu slots and how fast each machine works.
  Naturally capped: a bar has only so much room. Mostly built out during the early game. (Seats
  are for hand-made drinks and don't count here.)
- **Value per drink**: set by the recipe and its ingredients. Grows with better plant strains and
  with goods from later departments. This is the Bar's long-term growth, and it only grows when
  other departments grow.

**Open:** does the money track end with a hard cap, or taper into late purchases that also need
goods (a renovation costing money *and* materials)? Recommendation: taper.

### 7.2.1 Recipe paths

**Decided (owner, playtest 8; replaces the snack-and-drink tiers of playtest 5).** The bar starts
with the **drink machine** making Station Water. The **snack machine** is bought and comes making
Breadsticks. After that, each machine learns new recipes along **its own path**, each recipe
after the one before it. New recipes are not bought with money, apart from the first few (below):
they come from progress in other departments, through their shops (§5.2).

| Machine | Path (price) | Teaches |
|---|---|---|
| Drink | Station Water (start) → Instant Coffee ($) → Ration Fizz ($) → Berry Cordial (berries) → Mint Cooler (mint) → Station Tea (tea) | scales and fractions; parts; density in g/mL; imperial volume; density in kg/m³; cubic units |
| Snack | Breadstick (the snack machine, $) → Sheet Pizza (mint) → Licorice Rope (basil) → Herb Pizza (basil) → Fire Stick (chili) | prefixes; area; imperial length; equal areas; scientific notation |

A produce recipe also needs its plant growing. The two most recently learned recipes are ordered
twice as often.

**Decided.** A concept is met at the bar before a repair job asks about it: the hydroponics
repair has a density step, so it can't start until the Fizz is learned. That is why Fizz is still
bought with money: nothing else is open yet. Synth Juice (strength) was dropped: Coffee already
teaches ratios.

**Decided.** Snack ingredients (dough) and soda ingredients will be supplied by **Cargo** (§9).
Until Cargo exists they are bought in the shop.

### 7.3 The menu

**Decided (owner, playtest 8).** While the player is on another department's tab, only customers
who order something a machine on the menu serves sit down. Back on the Bar tab, customers order
anything the bar knows again.

**Decided.** The player sets a menu. The menu decides which ingredients get drained. Draining
an ingredient Botany isn't replenishing needs action.

**Decided.** The central tradeoff: use an ingredient in the most efficient Bar drink, or save it
for something more important in another department.

**Decided (owner, after playtest 5; replaces the separate idle menu).** Only recipes that have
been automated (their machine is bought and calibrated, §6) can go on the menu, in a limited
number of **slots**. A machine on the menu **serves the customers at the counter** who order its
recipe, one at a time (one every machine period); its card shows the machine at work. Customers
who order something that isn't on the menu wait for you to make it by hand, and leave in their
own time if you don't. A machine leaves alone an order you've started making. Machines earn the
customer's price × their quality; tips and streak are for hand work.

**Decided.** Away from the page (closed or hidden), machines on the menu keep serving their share
of arriving customers (arrival rate × that recipe's share of orders, capped at one per machine
period), ingredients in, money out. Everyone else gives up; nothing is lost.

**Decided.** If a menu drink runs out of an ingredient, it simply can't be made until restocked.

**Decided.** The menu has a limited number of **slots**. The tradeoff between income and
department boosts is made through which drinks get the slots. More slots are a natural upgrade.

**Superseded (playtest 2): the one always-on seat.** Hand work now happens at **the counter**
(§7.6.1): three customers at a time who order anything you know. Machines on the menu serve
some of them (above). A crisis takes the counter's fourth slot.

### 7.4 Department favorites

**Decided.** Each department has a few favorite drinks. Serving them gives that department a
**direct multiplier boost**. A drink's worth is therefore a balance of income, department boost
and ingredient cost.

**Decided.** Several favorites for one department can be stacked.

**Decided.** A department's favorites are unlocked with **that department's own resource**
(Engineering's parts build the espresso machine for Engineering's coffee).

**Open: boost size.** +50% and +100% per favorite are far too strong. Favorite sizes should come
out of the department's power budget (§12) and be weighed against its own upgrades, so the
menu matters without dwarfing everything else. Numbers to be set during balancing (§15).

**Decided.** Stacking rule: boosts **add within a department** (two +10% favorites give +20%)
and **multiply across departments**. Each extra drink for one department adds a smaller share of
the total. That makes spreading boosts the default and stacking the right call when one
department is the bottleneck, without anything like fatigue.

**Decided.** A favorite's boost applies while the drink is on the menu and in stock. It doesn't
depend on how much is served.

### 7.5 Rejected

**Decided.** No reputation stat, no named regulars, no drink fatigue, no random "trend of the
day". The Bar's interaction comes from the menu and from favorites.

### 7.6 Manual work and mastery

**Decided.** The game opens with serving water in paper cups.

**Decided: the pour mechanic is carried over from the earlier prototype.** It worked and taught
unit conversion. What didn't work was everything around it: how often you poured, and why.

How a pour works:

- A recipe has several **lines** (ingredients), poured one after another into a **vessel**.
- **Each recipe teaches its own move** *(Decided, playtest 2)*, not just a new unit:
  - *Station Water*: read the glass (an amount in mL, or "two-thirds of a glass").
  - *Instant Coffee*: parts ("1 part concentrate to 4 parts hot water, 25 cL in total").
  - *Synth Juice*: strength ("4× concentrate, make 0.2 L").
  - *Ration Fizz*: a metric recipe poured into a tumbler marked in fluid ounces.
  - Later: density (a mass in g, so V = m ÷ ρ), rounds, layered shots, US kitchen units.
- **Vessels have their own markings** *(Decided, playtest 2)*: the glass is in mL, the mug in cL,
  the tumbler in fl oz. Unit conversion comes from the vessel instead of being written into the
  order. Two hold-buttons: **pour** (fills the vessel in about 6 s) and **trickle** (about 40 s).
  Pouring stops at the brim.
- When the player moves to the next line, the poured amount is graded against the converted
  target. Accuracy runs from 1 (perfect) to 0 (outside tolerance).
- The pour's **accuracy** is the average over its lines. (Not to be confused with ingredient
  *quality*, the Greek-letter grade, which sets the drink's value.)
- Variants from the old version that can come back as recipes unlock: rounds (a pitcher read in
  L), shaken drinks (meltwater adds volume), layered shots (pour densest first), and recipes in
  US kitchen units.

The calculator stays available beside the pour.

**Cadence: see §6.** Each new recipe is poured by hand at first, pays a small tip for accuracy
and speed, and counts toward calibrating its own machine (§6.2). Once the machine is on the menu,
it pours that drink during shifts, and the player's hands move on to newer drinks.

**Decided: ingredient quality and pour accuracy.** Ingredient quality sets the drink's value
(§7.2). Pour accuracy sets the tip, and, through calibration, the machine's quality (§6.2,
playtest 2: this replaces "automation never makes worse drinks").

**Decided: feedback** *(playtest 2)*. A line within 2% is *perfect*: a whole perfect drink gets a
✨, a chime and a delighted customer. Every hand-made drink gets a one-line reaction. Small
synthesised sounds (no audio files) for serving, walkouts, arrivals and the end of a shift, with
a mute button.

### 7.6.1 The counter

**Decided (playtest 4; replaces the shifts of playtest 2).** The first playtest showed that pouring
alone wasn't a game: no choices and no pressure. Playtest 2 tried timed shifts; playtest 4 dropped
them for something simpler:

- **Customers keep coming** while you play: three seats, a new customer every 4 to 9 s while a
  seat is free. Each orders anything you know (the newest twice as likely, never the same as the
  previous customer) and has a **patience** timer (30 s plus 12 s per line). Ignore them too long
  and they wander off. The counter only runs while the page is visible; it never runs offline,
  and it's empty after a reload.
- **Machines on the menu serve the customers who order their recipe** (§7.3); you make the rest
  by hand. Good hand-made runs keep training machines (§6.2). *(Playtest 3's "all by hand" was
  reversed after playtest 5.)*
- **You choose** whom to serve (click a customer, or keys 1 to 3) and make their order.
- **Streak.** Each customer served in a row adds 0.1 to a pay multiplier (up to ×2). Losing a
  customer or botching an order resets it. The best streak is kept.
- **Crises** take the counter's fourth slot (key 4) until resolved.
- **Calculator help:** every number in an order is clickable and types itself into the
  calculator; √ and x² act on what's already typed.

### 7.6.2 Customer types

**Proposed (playtest 5, built).** Each customer is one of a few types, shown on their card with
what they'll pay (price × type × streak) and a one-line hint. Numbers live in `B.customers`.

| Type | How often | Pays | Patience | Needs | Tip |
|---|---|---|---|---|---|
| Crew | most | ×1 | ×1 | 70% | ×1 |
| Cadet | some | ×0.6 | ×1.7 | 70% | ×1 |
| Engineer | some | ×1.1 | ×0.9 | 70% | ×3 |
| Tourist | some | ×1.6 | ×1.3 | 70% | ×1.5 |
| Officer | rare | ×2.5 | ×0.8 | 90% | ×1 |

The point is choices at the counter: the officer pays most but sends back anything under 90%; the
cadet waits forever for very little.

### 7.7 Bar minigames

**Decided.** Chapter 1 has several concepts, so the Bar needs a few different visual minigames.
**Snacks are there from the start** *(playtest 3)*, next to water, so length and area come up in
the first shift:

- **Snack extruder** (*Breadstick*): hold to push a breadstick along a ruler in cm, to a length
  ordered in mm, cm or m (metric prefixes; scientific notation later). Overdo it and it goes off
  the end of the counter.
- **Pizza press** (*Sheet Pizza*): a square pizza ordered by area, in cm² or m². Hold to grow it;
  the ruler reads its **side** in cm, so the player works out √A (and that 1 m² = 10 000 cm²).
  The side doubles every 1.4 s, so it accelerates: let go too late and it becomes a tablecloth,
  then a carpet, then a rug for the cargo bay, and finally jams the press. Graded on area.

Cargo supplies the snack food later (dough, synthmeat, buns).

**Decided.** One minigame per rung or two of the ladder (§6.2.1):

| Minigame | Concepts | Status |
|---|---|---|
| **Pour** | Volume conversion, imperial units, density | Decided (carried over) |
| **Snack extruder** | Length, prefixes, scientific notation | Decided (built) |
| **Pizza press** | Area, square roots, area unit conversion | Decided (built) |

Dimensional analysis, Fermi estimates and sig figs move to the Lawyer's office (§10).

The existing Chapter 1 generators (`src/problems/`) already produce the pour lines and the extra
Chapter 1 problems: volume conversions, density, significant figures, percent uncertainty,
dimensional analysis and Fermi estimates.

---

## 8. Botany

**Decided:** physics chapter 3, Motion Along a Straight Line. Growth as kinematics: a plant's
height is position, growth rate is velocity, fertilizer is acceleration. Idle games already run
on resource, rate and rate-of-rate, so Botany teaches the genre's own math.

### 8.1 Role

**Decided.** Botany unlocks after a few Bar upgrades, as the answer to a need (a drink that
requires something fresh).

**Decided.** Botany supplies plants to the rest of the station.

**Decided.** **Each plant is upgraded individually.** Which plants you invest in is a choice
about which departments you want to feed, since different departments need different plants.

### 8.2 Trays, plants and quality

**Decided.**

- **No seeds.** Any unlocked plant can be grown in any hydroponics tray.
- A plant always grows at the **highest quality you've upgraded it to**.
- **Upgrading a plant's quality costs an increasing amount of that same plant.** That's a
  reinvest-or-spend choice every time, because other departments want the same produce.

**Decided: quality uses Greek-letter grades**, styled like the earlier prototype: α through ω
(24 grades). Badges are coloured along the spectrum, red at α to violet at ψ, and ω is gold with
a glow. A plant's name is shown in its grade's colour and glows more as the grade climbs.

**Decided: quality belongs to the plant, not to each harvested item.** Stock is just a count per
plant. Drinks use the plant's current grade. That avoids an inventory split by grade, and
upgrading a plant instantly improves every drink that uses it.

**Decided: cost and benefit curves** (the earlier prototype's curve, to be checked in balancing):

```
cost of grade n → n+1 = base × growth^n               (growth ≈ 1.3)
benefit at grade n    = A × (n / 24)^0.8              (A = benefit at ω)
```

**Decided (owner, playtest 7):** a plant starts with **no grade** (shown "—"); the first upgrade
is α. The log curve made α worth +44%, too steep a start; the power curve starts gentler (α
about +16% with A = 2) and still diminishes a little each grade. The boost is shown wherever
the grade is.

**Decided: what quality does.** It makes drinks more profitable (§7.2) and raises the rarity of
Cargo's crates (§9).

Costs grow exponentially while benefits grow logarithmically, so each grade costs more and adds
less. Whether that's the right shape depends on how quality feeds drink value (§7.2): if drink
value has to keep up with later costs (§12 rule 2), the benefit side may need to grow faster.

**Decided: tier breakpoints.** Plain self-cost upgrades never involve another department. One
fix: grades come in tiers (e.g. α–ζ, η–μ, ν–σ, τ–ω), and crossing into a new tier also costs
something from another department (a better lamp from the Bar's shop, a nutrient Cargo
requisitions). Tier caps could also be tied to station landmarks (§11), like other shop tiers.

### 8.3 The garden as the idle half

**Decided.** The Bar is the more active department, Botany the more idle one: plant before you
leave, harvest when you're back. "What will I serve tomorrow?" becomes "what do I plant tonight?"

### 8.4 Trays and plant unlocks

**Decided.** Botany starts with **one tray**. More trays are an upgrade.

**Decided (owner, playtest 8; replaces "through Cargo").** Plants start locked (shown as "???").
Mint comes with the restored bay; Basil, Berries, Chili and Tea are bought in order as seedlings
in the **Bar shop** with money. Later plants may still come from Cargo and from **crises** (space
kudzu, a mystery seedling; see [CRISES.md](CRISES.md)).

**Open:** compost from the Bar feeding Botany back.

### 8.5 The manual act: harvest timing

**Decided.** Working out how long a plant takes to grow, from growth rates in various units, was a
decent idea in the earlier prototype. It needs simplifying and more "sauce" to become a minigame
loop like the Bar's pours.

**Decided sketch:**

- A tray shows the plant growing beside a ruler. The plant's tag gives its growth rate (e.g.
  "4 cm/min", later "0.5 in/s" or "2 m/day") and its harvest height.
- The player sets the harvest timer: the time to reach the harvest height. That's the Chapter 3
  problem (t = Δx ÷ v, later with acceleration from fertilizer).
- The plant grows visibly, sped up so a manual harvest takes seconds, not minutes. When the timer
  rings, the harvest happens at that height.
- Harvesting at the right height gives the "tip": bonus yield. Too early or too late, the
  harvest is normal. Never a loss, so the minigame can't punish.
- The plant's **auto-harvester** is its machine (§6). Once bought, that plant grows and harvests
  idle in its tray at its normal yield.
- New plants bring new twists: unit mixes, then fertilizer (acceleration), then plants whose rate
  changes partway (a growth graph).

**Decided (owner, playtest 8):** every plant plays differently, one move each:

| Plant | Kind | Tag | The move |
|---|---|---|---|
| Mint | steady | "Grows 1.5 cm/s" | t = Δh ÷ v |
| Basil | two readings | "It was 6 cm tall 30 s ago and is 9 cm now" (s or min) | average velocity v = Δh ÷ Δt first, then t = Δh ÷ v |
| Berries | trellis | "Climbs its trellis at 25 mm/s; the trellis leans 60° from upright" (or from the floor) | Chapter 2 vector components: only v·cos θ (from upright) or v·sin θ (from the floor) is upward |
| Chili | fertilized | "grows 1 cm/s now and speeds up by 0.4 cm/s²", or "starts from rest" | h₀ + v₀t + ½at² = H (from rest, t = √(2Δh/a)) |
| Tea | graph | a height–time graph of two straight pieces, corner points labelled | slope of the second piece, then t = t₁ + (H − h₁) ÷ slope |

Chili and tea feed tier 5 at the bar: Fire Stick (a length in scientific notation) and Station
Tea (volumes in cm³, dm³ and m³), both Chapter 1 topics the bar didn't teach yet.

**Open:** does a manual harvest grow faster than an automated one (so the minigame is quick), or
is the minigame a separate quick "sample" harvest? The sketch above assumes the manual grow is
sped up.

### 8.6 Problems

**Open:** there are no Chapter 3 problem generators yet (see §15.3 for where problems come from).
Candidates: time to reach a target height at constant rate; with constant acceleration; reading
growth graphs; average vs instantaneous rate. Whichever act Botany ends up with, these problems
should be its mechanic, the way unit conversion is the Bar's.

---

## 9. Cargo, the third department (vertical slice)

**Decided.** The first playable build has **three** departments: Bar, Botany and **Cargo**.
With only two, produce has one consumer, so the central allocation decision doesn't exist yet,
and neither do cross-department boosts or shops serving several departments.

**Decided.** Cargo is chapters 2 and 4 (Vectors; Motion in Two and Three Dimensions), which sit
on either side of Botany's chapter 3.

**Decided.** Cargo's first job is a **bulk sink** for produce and money. The Bar takes a steady
stream of ingredients; Cargo takes them in big lumps. The player **saves up** to fill an order.
That gives produce two consumers that pull in different ways: steady drain vs saving up.

**Decided.** Filling an order earns **crates**: a "favor" from the Cargo department. The crates
are implied to be stolen, since Cargo has a reputation for revolutionary, anarchist sentiment.

**Decided.** Crates contain random **materials** used to buy **mechanical upgrades for other
departments**, sold in Cargo's shop. Later they may also contain ingredients for future
departments.

**Decided.** Cargo supplies Bar ingredients Botany can't grow (spirits, syrups, ice) and the snack
extruder's food (dough, synthmeat, buns). It also supplies new plants.

**Decided.** Ingredient quality raises crate **rarity**: better produce in an order, better odds.

**Decided: the manual act is launching packages into space.**

- **Chapter 2 (vectors):** the player sets the launch **angle** to reach the receiving ship.
- **Chapter 4 (motion in 2D/3D), after the launch tower (§11.3):** lead a moving ship (aim at
  where it will be, x + uT) and steer across a current (heading with sin θ = w ÷ v). Launch speed
  and flight time as typed answers stay a later idea.

### 9.1 Details

**Contracts** (**Decided**, owner, 2026-12-05; replaces random orders)

- Cargo offers a fixed catalog of **contracts**, one per launch type, unlocked like recipes. The
  player chooses which to fill. Nothing expires (pillar 5) and nothing grows by being filled: a
  contract's terms are fixed.
- A harder contract has a **harder launch problem**, costs more (packed Bar dishes, plants, money),
  and brings **new things** the easier ones don't: Bar ingredients, seeds, parts.
- The **grade of what goes in** tilts the odds of a rarer crate, but rarity is a **random roll**.
  Rarity multiplies how much the crate holds. Launch accuracy scales the haul (a wide launch still
  brings 60%).
- Once a contract is **mastered** (N good launches by hand) and its **autopilot** is bought,
  filling it launches automatically.

| Contract | Unlock | Launch | Costs | Brings |
|---|---|---|---|---|
| 📦 Courier run | open with the hold | point-to-point | $10 + 10 dishes (any) | dough, coffee concentrate; scrap, wire |
| 📡 Relay freight | $80, Bar shop | add two legs | $20 + 12 coffee + 10 any | + soda syrup; + gears |
| 🌀 Drift haul | $130, Bar shop | subtract the drift | $40 + 15 fizz + 15 any | tonic syrup (for the Tap Tonic); circuit boards |
| 🛸 Rendezvous | 60 berries, Hydroponics shop (Ch 4) | lead a moving ship | $150 + berries + basil + 20 any | Puffball seeds (the only source) and spores; circuits |
| 🌊 Cross-current convoy | 40 Puffball, Hydroponics shop (Ch 4) | sin θ = w ÷ v | $300 + Puffball + tea + 30 any | the most ingredients; power cells 🔋 (for the Cryo hold upgrade) |

The Courier run takes any dishes, so a water dispenser alone can always earn the next crate: no
soft-lock once the Bar stops buying ingredients.

**The launch minigame, by twist**

| Twist | Chapter | The player… |
|---|---|---|
| Fixed target | 2 | sets the angle to a ship at a given (x, y) offset: θ = atan2(y, x) |
| Relay | 2 | adds displacement vectors: the package goes via a relay buoy, so the angle comes from a vector sum |
| Drift | 2 | corrects for the station's own velocity: aim = target vector − drift vector |
| Moving target | 4 | leads a ship moving at a known velocity: when and where will they meet? |
| Thrust | 4 | the package accelerates for a while, then coasts: kinematics in 2D |

Visuals: the package arcing (or flying straight) through space toward the ship, a satisfying
catch on a hit, the crate tumbling into the hold. A near miss still delivers (the ship moves to
catch it), just with no tip. The tip here is a better crate.

**Automation.** An autopilot launcher is Cargo's machine for each launch twist (fixed target,
relay, drift…), like the Bar's drink machines (§6).

**Cargo's shop.** Priced in crate materials. Sells mechanical upgrades that make things
**better**: faster drink machines, bigger yields, better lamps, more capacity. *(Decided)* It
doesn't sell *more* of anything (seats, slots, trays, bays): those are permits (§10.5).

**Decided (owner, milestone 4 start):**

- **Ingredients come in every crate.** Each crate holds a batch of the Bar's snack dough, coffee
  concentrate and soda syrup (more in better crates). Once the hold is open, the Bar stops buying
  them with money.
- **The angle is typed** (in degrees, from east toward north), like the harvest timer. The package
  flies along the typed angle; a miss still arrives, with a worse crate.
- **Other shops sell for Cargo:** the Bar shop (money) sells **autopilot launchers**, one per
  launch twist, calibrated by three good hand launches. The Hydroponics shop (plants) sells the
  **launch twists** (relay buoy, drift correction), which bring bigger orders and better crates.
  Each comes with flavor text on why Cargo wants fruit for it.

**Built (Proposed numbers):** contracts as above. Crate rarity (common, uncommon, rare, epic) is
a weighted roll (60/28/10/2), tilted by the average grade of what went in. Materials: scrap metal, wiring, gears, circuit boards
(circuit boards only from rare crates and up). Cargo shop (materials): overclocked servos (Bar
machines faster), cold-plated taps (higher machine quality floor), reflector foil (automated
trays faster), bigger hoppers (+1 per automatic harvest). Autopilots launch their twist's filled
orders; filling orders stays the player's call.

**Open:**

- Cargo's favorite drinks at the Bar, and what their boost does (bigger crates? more orders?).
- Rarity tiers and what each contains.

---

## 10. The Lawyer's office

**Decided.** Significant figures, Fermi estimates and dimensional analysis are specific ideas that
don't need the rote practice that unit conversion, vectors and kinematics do. They don't get a
department's worth of minigames. Instead, a catch-all department presents these **mini concepts
as little quizzes**: the **Lawyer's office**.

Everything below is **Decided** (accepted as the working baseline).

### 10.1 The idea

The station has one lawyer: you, on the side. Every dispute, claim, patent and lawsuit on the
station lands on your desk, and every one of them turns on a bit of physics:

- "My client was charged for 125.40 mL. The jug only reads to the nearest mL." *(sig figs)*
- "The plaintiff claims the hotdog incident caused a billion credits of damage." *(Fermi)*
- "The contract's pricing formula doesn't even have consistent units. It's void." *(dimensional
  analysis)*
- "The inventor claims his machine puts out more energy than it takes in." *(conservation of
  energy, much later)*

The lawyer is a silly role, which suits short, punchy quizzes with a joke attached.

### 10.2 Cases

- A **case** is a short quiz: a claim, an exhibit or two (the data), and one question. Big cases
  add a **cross-examination**: two or three questions in a row.
- Presentation: a case file on the desk, exhibits clipped to it, an answer box (or a few choices),
  then a gavel and a big **GRANTED** / **DENIED** stamp. About a minute per case.
- Grading is generous where the concept is about estimating: a Fermi answer within an order of
  magnitude wins. Losing is never a dead end: you can **appeal** (a new variant of the same case)
  or **settle** (a smaller reward, case closed).
- Cases arrive on a **docket**. They don't expire.

### 10.3 Where cases come from

This is how the Lawyer's office ties into everything else:

- **Crises spawn lawsuits.** The Purist sues the Bar for emotional distress after a robot
  served him. The kudzu's "owner" turns up demanding custody. The Endless Hotdog has victims.
- **Cargo's crew are always in trouble.** Defending the anarchists against theft charges is a
  recurring case type, and getting them off pays in crates.
- **Patent office.** Crew inventions come in for review. The physics decides whether the patent is
  granted. This is a case type that can run across every later chapter: perpetual motion
  machines get denied under the laws of thermodynamics.
- **Restorations** bring new kinds of disputes (zoning for a reopened section, salvage rights).

### 10.4 Concepts it covers

Mini concepts from every chapter, not just Chapter 1, so the office stays relevant all game:

| Chapter | Mini concepts as cases |
|---|---|
| 1 | Sig figs, uncertainty, dimensional analysis, Fermi estimates, orders of magnitude |
| 2 | Scalars vs vectors, "the distance claimed can't be the displacement" |
| 3 | Reading motion graphs, average vs instantaneous speed (speeding tickets) |
| 4 | Relative motion: whose frame of reference is the witness describing? |
| 5 | Newton's third law: "who pushed whom" in a bar fight |
| 7–8 | Conservation of energy: fraudulent claims, impossible inventions |
| Vol. 2 | Thermodynamics patents (perpetual motion, again), electrical code violations |

### 10.5 Rewards

| Reward | What it is |
|---|---|
| **Permits** (main resource) | Bureaucracy is how the station expands, so permits buy **more** of things in every department: a second bar seat, an extra menu slot, a hydroponics tray, a second launch bay. The Lawyer's shop sells these. *(Decided: permits = more, Cargo materials = better.)* |
| **Settlements** | One-off payouts in money or produce. |
| **Seized goods** | Evidence that "goes missing" from the evidence locker: crates, like Cargo's. |
| **Unlocks** | The recipe at the center of a dispute ends up yours; you win custody of the kudzu. |
| **Waivers** | Temporary boosts: a safety waiver lets a machine run faster for a while. |

Permits make the Lawyer's office matter to every department without competing with any of
them: other departments make things, the Lawyer makes room for them.

### 10.6 The core loop, legal edition

The office follows the same lifecycle as every department (§6):

- **New case type:** argued by hand.
- **Precedent:** after winning N cases of a type, you've set a **precedent**. From then on, cases
  of that type settle themselves, and a filing cabinet slowly produces permits idly. Precedent is
  the office's automation.
- **Crisis:** "Precedent overturned!" A higher court reopens a case type, and its idle permits stop
  until you win it again on appeal.

### 10.7 Department template fit

- **Resource:** permits. **Shop:** expansion upgrades for every department.
- **Inputs:** cases come from other departments' events. Filing fees could cost money (from the
  Bar).
- **Favorites at the Bar:** the lawyer drinks espresso. The boost could speed up the docket or the
  filing cabinet.
- **Physics:** no single chapter. It's the home for mini concepts from all of them.

### 10.8 Unlock

**Decided.** The office opens **after the first crisis**. The first crisis that goes badly for
someone (The Purist, most likely) ends in a lawsuit, and the derelict legal office has to be
reopened to answer it.

### 10.8.1 The office as the balance lever (**Proposed**, from the balance test §15.2)

The office's rewards line up with the problems the balance test found, so it can fix them without
touching the departments' own minigames:

| Problem (§15.2) | Office fix |
|---|---|
| Flat income: throughput capped by seats and arrivals | **Permits** buy "more": a fourth and fifth seat, a busier concourse (customers arrive faster), menu slots (replacing the Bar's money slots), trays, a second launch rail. These are the multipliers the game lacks; their prices set the snowball. |
| Stages lengthen too fast | **Precedent** (the office's automation) makes permits idly, so the multiplier keeps growing while away. Mandatory restoration permits (§10.9) let the office pace each wall. |
| Materials have nothing to buy once Cargo's four upgrades are owned | **Defending Cargo's crew** pays in permits for materials (cases that eat crates), and permits for a second launch bay make crates matter again. |
| Orders drain the money the gates need | **Settlements** pay out money or produce; a Cargo dispute can settle an order outright. |
| Struggling players can't pass the pour mark | **Waivers**: a health-code waiver lets customers accept a looser pour (say 60%) for a while. Cases are short and generous, so a struggling player can always earn one. That keeps pillar 0 without lowering the bar for everyone. |
| A particular plant is the bottleneck (40 Puffball for the cross-current) | **Seized goods**: evidence crates with the produce at the center of the dispute. |
| Crises only cost time | **Crises spawn lawsuits** (§10.3): the crisis becomes a case worth permits, so it pays back. |

The office opens after the first crisis (about 6 minutes in for the average player), so it's there
for the whole Cargo stretch, where it's needed most.

### 10.8.2 Built (Milestone 7, Proposed numbers)

What's in the game (rules in `src/game/office.js`, numbers in `B.office` and `B.officeShop`):

- **Opening.** The office opens when the first crisis is resolved, and that crisis's lawsuit is the
  first case. Every later crisis also ends in a lawsuit (§10.3).
- **Cases.** A case is a claim (the joke), an exhibit (the problem) and one question. Lawsuits are a
  cross-examination of 2 questions. The docket gets a new ordinary case every 5–10 minutes, also
  while away, up to 3 at a time. Cases never expire.
- **Winning.** A numeric answer wins within 2%; a Fermi estimate within a factor of 10; an
  order-of-magnitude answer to the nearest power of ten; sig figs must be exactly right.
- **Losing.** Appeal (same case, new numbers, unlimited) or settle (half the permits, case closed).
- **Concepts by chapter.** Chapter 1 from the start: sig figs, uncertainty, dimensional analysis,
  orders of magnitude, Fermi estimates. Each later chapter opens with the department that teaches
  it: Chapter 2 (distance vs displacement) with Cargo, Chapter 3 (speeding tickets: average speed
  vs average velocity) with Hydroponics, Chapter 4 (frames of reference) with the launch tower.
  The three new generators are rechecked independently in `tests/problems.test.mjs`.
- **Sources and rewards.** Civil claims pay 1 permit; crew defences 1 permit and a Courier crate
  (seized goods); patent reviews 1 permit and a safety waiver (Bar machines ×0.8 time for 10 min);
  health inspections 1 permit and a health-code waiver (customers accept 60% pours for 10 min);
  lawsuits 3 permits.
- **Precedents.** Three cases of one kind won by hand set a precedent. New cases of that kind then
  settle themselves (for the settlement), and its filing cabinet makes a permit every 15 minutes.
  "Precedent overturned!" (every 25–50 minutes once one stands) stops a cabinet until its appeal is
  won.
- **Restoration permits** (§11.1). From the moment the office opens, each restoration needs a
  permit. Its case turns up as soon as the repair could start, uses only the easiest concepts
  (uncertainty, sig figs, level 1), and can be appealed but not settled.
- **The Lawyer's shop** (permits). Bar: a fourth and fifth stool (2 and 6), concourse signage and
  neon (customers arrive ×0.85 as far apart, each; 3 and 10), a fifth and sixth menu slot (4 and
  12). Hydroponics: one more tray (5). Cargo: a second launch rail, every launch brings two crates'
  worth (8). That's 50 permits in all.

The §10.8.1 table stays Proposed: this build uses the parts §10.5 already decides (seats, slots,
trays, a second launch bay, waivers, seized goods). The busier concourse is the one item taken
from §10.8.1 alone.

### 10.9 Mandatory cases

**Decided.** Some cases are **mandatory for progress**, for example the permit every restoration
needs (§11.1). Mandatory cases must stay **approachable and not overly difficult**, with plenty
of sugar: a joke, a satisfying stamp, a good reward. The hard walls are the repair jobs (§11.2),
not cases.

**Open:** how many case templates per concept, for variety.

---

## 11. Restoration

**Decided.** Unlocking a new department is the meta-progression and **requires resources from all
departments** unlocked so far.

**Decided.** Unlocking a new department also requires passing an **exam**. Exams are the game's
**hard walls**: the one place where a difficult problem stands between the player and progress.
The earlier prototype's exams were easy to ignore because nothing in the story or gameplay
required them. Here, every exam unlocks a department, and every exam is narratively interesting.

### 11.1 What a restoration takes

**Decided.** Each restoration has three parts:

1. **Resources** from every unlocked department (Decided).
2. **A permit** from the Lawyer's office: a mandatory, easy case (§10.9). From the moment the
   office opens.
3. **The repair job**: the exam (§11.2).

### 11.2 Repair jobs (exams)

**Decided** (accepted as proposed). The exam is presented as **repairing the section** that houses the new department.
The derelict section is dark and broken. Each solved problem brings one of its systems back
online, so the exam *is* the restoration, step by step.

**What it tests.** The concepts the player has learned so far, mainly the most recent
department's chapter, applied in the new section. So each exam is both a check on what came before
and a first look at the next department.

**Shape.**

- A sequence of **5 to 10 steps**, each one problem, harder than seat problems or crises, and
  combining concepts (a conversion inside a kinematics problem, say).
- **Decided (owner):** most restorations are a **full exam on the chapter**: word problems
  comparable to the OpenStax end-of-chapter problems (for Chapter 1, the problems page of
  University Physics Volume 1, chapter 1), adapted with attribution. The hydroponics job is the
  exception: tutorial-sized and simple on purpose.
- Each step has a visible payoff: lamps flicker on, a pump starts, an airlock cycles, a door
  grinds open. The last step is the big moment: lights up, crew walk in, a music sting.
- Stricter grading than the minigames (the answer has to actually be right), but the problems
  are fair and drawn from what the player has practiced.

**The sugar.**

- **Progress is kept.** A system brought online stays online. Failing a step never undoes earlier
  ones.
- **Fresh numbers on every attempt**, so retrying is practice, not guessing.
- **After a miss, the worked solution** for that step, then a new version of it.
- **Practice is close at hand.** If the player misses a step a few times, the job asks for a
  "spare part". Getting it means a friendlier practice task on the same concept: the repair
  **sets off a related crisis on purpose** ("the pump you just fixed shorted the bar tap") or
  files a related Lawyer case. The player practices there, then comes back. Not a punishment: the
  part also makes the next attempt easier (a hint, or a looser tolerance on that step).
- **A story in every section.** Logs from the section's last occupants, notes taped to
  consoles, a reason it went dark. Each repair job tells a small story while you fix it.
- **A grade at the end.** The run gets a Greek-letter grade (α to ω) by accuracy and misses.
  Cosmetic, a badge on the section, but something to be proud of. The job can be replayed later
  to improve the grade. Replays are **entirely optional**, for the badge only. *(Decided)*

### 11.3 The repair jobs so far (Milestone 5)

**Decided (owner):** a repair exam covers what the player already learned in the departments
before it, not what the new department will teach. Each is a full OpenStax-style exam, one word
problem per system, passed within 2%.

**Restoring the cargo hold → Cargo (tests Chapter 1, what the Bar taught).** Tutorial-sized: four
steps (ballast tanks: volume units; fuel mix: mass to volume by density; docking clamps: length
units; counterweights: volume to mass by density). Needs the Fizz learned, so density has been met.

**Restoring the hydroponics bay → Botany (tests Chapter 2, what Cargo's launches taught).** Six
vector problems: components (irrigation pipe), magnitude (pollinator drone), direction (grow
lamps), adding two vectors given by length and angle (nutrient line), displacement between two
points (leak sensor), heading of a sum (cleaning bot). Needs Cargo's drift-correction launches
bought, so every vector move has been met. It sits halfway through Cargo.

**Restoring the launch tower → Cargo's Chapter 4 launches (tests Chapter 3, what Botany taught).**
Six problems: constant rate, average velocity from two readings, components, acceleration,
x = v₀t + ½at², extending a straight x–t graph. Needs Tea growing (every plant's move met).
Restoring it opens moving-ship and cross-current launches and the Chapter 4 plant and recipe.

**Next (Lawyer's office, Milestone 7):** to be decided with the office itself (§10.8).

### 11.4 Other restoration rules

**Decided.**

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

### 11.5 The difficulty ladder

**Decided.** Four levels of challenge, from gentlest to hardest. Only the top one is a wall.

| Level | Where | Difficulty | Mandatory? |
|---|---|---|---|
| Practice | Seat tasks and minigames | Gentle, generous tolerances, tips for doing well | To automate a task |
| Twist | Crises | Same concept, new framing | No (but they block a machine) |
| Quiz | Lawyer cases | Short, approachable, joke attached | Some (permits) |
| Wall | Repair jobs | Hard, combined concepts, real answers | Yes, to unlock a department |

---

## 12. Power budget and scaling rules

**Decided.** The main risk to extensible balance is departments boosting each other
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

## 13. Opening sequence

**Decided:** start with water and a few quick upgrades for an early dopamine boost, then unlock
Botany.

**Decided.** One bar seat and, once Botany opens, one tray.

**Decided** minute-by-minute (numbers are placeholders). The opening also teaches the core loop
(§6) in miniature: do it by hand, buy the machine, watch it run.

| Time | What happens |
|---|---|
| 0:00 | Dark station. A water recycler behind the bar. One seat. Pour water into paper cups by hand, pennies per serve. |
| 0:00–2:00 | An upgrade every 20–60 s: real cups, a counter, a stool. Each one visible and immediate. |
| ~2:00 | The first machine: a **water dispenser**. Water goes on the menu and earns while the player does something else. The core loop, taught in two minutes. |
| ~3:00 | A second drink from station rations (instant coffee, synthetic juice). Poured by hand at the seat, then its machine. |
| ~5:00 | The wall: a drink you want needs something fresh (lime, mint). Nothing on the station has it. |
| ~5:00 | Restoring the hydroponics bay unlocks Botany. From here the menu drains the garden and the garden limits the menu. |

That "I want something I can't get" beat is the template for every later unlock.

---

## 14. Department roadmap

**Decided.** The textbook's order already reads like a restoration arc: units and mechanics
(Vol. 1), then heat and electricity (Vol. 2), then optics and modern physics (Vol. 3). The chapter
order roughly sets the unlock order. Department names are generic station roles.

| Stage | Department | OpenStax chapter | Core mechanic idea |
|---|---|---|---|
| 1 | **Bar** | Vol. 1 Ch 1: Units and Measurement | Mixed-unit recipes; conversion is the pouring skill *(Decided)* |
| 1 | **Botany** | Vol. 1 Ch 3: Motion Along a Straight Line | Height, growth rate, fertilizer as position, velocity, acceleration |
| 1 | **Cargo** | Vol. 1 Ch 2 & 4: Vectors, Motion in 2D/3D | Requisitions Bar ingredients Botany can't grow; routing, docking, supply pods *(department Decided)* |
| 1 | **Lawyer's office** | Mini concepts from every chapter (sig figs, Fermi, dimensional analysis, …) | Cases as short quizzes; permits buy expansions everywhere (§10) |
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

### 14.1 Unlock order and per-chapter content (Milestone 5)

**Decided (owner):** Bar → Cargo → (halfway through Cargo) Hydroponics → (once Botany's current
content is done) Cargo's Chapter 4 launches. Each stage is gated by a repair exam on the stage
before it (§11.3). When a chapter opens, every minigame gets new content **where it fits**: new
recipes at the bar, new plants in the bay, new ways to launch cargo. Nothing is forced where it
doesn't fit.

| Chapter opens with | Bar (recipes) | Cargo (launches) | Hydroponics (plants) |
|---|---|---|---|
| Ch 1 (start) | water, coffee, fizz, breadstick; pizza and licorice (sold by Cargo, for materials) | (the hold's exam) | — |
| Ch 2 (Cargo open) | (orders take packed Bar dishes) | point-to-point, relay buoy, drift correction (Bar shop, money) | (the bay's exam) |
| Ch 3 (bay open) | berry cordial, mint cooler, herb pizza, fire stick, tea, Tap Tonic: volume = rate × time (Hydroponics shop, plants) | — | mint, basil, berry, chili, tea (Bar shop, money) |
| Ch 4 (tower restored) | — (no Bar recipe fits yet) | Rendezvous: moving ship (aim at x + uT); Cross-current convoy (sin θ = w ÷ v) (Hydroponics shop, plants) | Puffball: seeds fired sideways land after √(2h ÷ g), or d ÷ v (seeds from Rendezvous crates) |

**Decided (owner):** early Cargo orders take Bar dishes. Machines on the menu pack a spare dish
into Cargo's **pantry** whenever no customer is waiting for them (capped per dish); orders take
money plus packed dishes, and plants once the bay is open.

**Decided:** a hand launch ends with the crate opening on screen: it arrives shaking, a click pops
the lid, and the loot comes out one piece at a time in the crate's rarity colour. Autopilot
crates arrive as a toast.

Notes:

- Not every department needs a physics mechanic. If a chapter's concept doesn't create a
  decision, it's set dressing, and that's fine.
- Cargo (Ch 2) opens before Botany (Ch 3), and Cargo's Ch 4 launches come after Botany (§14.1).

**Open:** which departments are in the game at all, and in what order.

---

## 15. Balancing method

**Decided.** Balance for fun first. It's primarily an incremental game, and balance decisions are
never made to force learning (pillar 0). For example: progress never requires a perfect answer,
since automation is bought with money and a rough answer still delivers.

**Decided.**

1. Fix the pacing curve (§3) and power budgets (§12) before writing content numbers.
2. Write each department's numbers as time costs and orders of magnitude, then derive raw values.
3. Keep a headless **balance simulation** in `tests/` that plays the game with a simple policy
   (buy the cheapest useful upgrade, keep the menu stocked) and reports time to each landmark.
   It fails if a stage lands outside its target window. This catches balance regressions when a
   department is added.
4. Tune with the simulation, then confirm by playing.

### 15.1 The balance test (Milestone 6)

`tests/balance/player.mjs` is a simulated player that plays the real rules: every pour, harvest,
launch, exam step and purchase goes through the same functions the UI calls. It has a time model
(seconds to make an order, work out a harvest or a launch, sit an exam step) and an accuracy model
(pour, harvest and angle error, blunders, exam pass rate), in three profiles (strong, average,
struggling) and two session shapes (continuous, or 20 min on / 60 min away). Its policy: buy the
cheapest useful thing, fix crises, work the current exam, launch, fill contracts, harvest what's
needed, otherwise serve the counter. Ingredients left come first on its menu: an empty machine
earns nothing once the Bar stops selling ingredients. All its numbers are in `B.sim`.

- `node tests/balance.mjs [--casual]` prints the median time to every landmark per profile and
  checks the average player against `B.sim.targets`.
- `node tests/balance.mjs --trace average` prints one run's purchases and landmarks.
- `tests/balance.test.mjs` (part of `node --test`) only checks the simulation never gets stuck.

### 15.2 First results (2026-12-05, before tuning)

Median active minutes, 5 seeds, continuous play (— = not reached in 8 hours):

| Landmark | Strong | Average | Struggling | Target (average) |
|---|---|---|---|---|
| Cargo open | 26 | 62 | 204 | 5–12 |
| Hydroponics open | 173 | 339 (3 of 5 seeds) | — | 30–50 |
| Launch tower | 358 | — | — | 60–110 |
| Everything | 414 | — | — | 110–200 |

In sessions (20 min on, 60 off) the average player gets everything after about 17 hours of
wall-clock time; the struggling player after about 28.

Found and fixed along the way:

1. **Soft-lock after Cargo opens.** The Bar stops buying ingredients, orders asked for dishes made
   from them, and with no stock nothing could be packed, so no order, no crate, no stock. Orders
   now only ask for dishes the pantry can keep making, and stuck orders are replaced.
2. **The Bar starved after Cargo opened.** Crates brought minutes of ingredients while an order
   cost 20–30 minutes of income. Crates now bring 5× more; the first orders cost less.
3. **Order growth compounded too fast** (×1.2 per order is ×1500 by order 40). The owner then
   replaced random, growing orders with fixed contracts (§9.1), so nothing grows by being filled.

What the numbers say (**Open**, for the owner):

- **Income is flat.** 80% of active time is serving the counter, and idle income goes from
  $0.04/s to only $0.46/s in four hours. Income is capped by customer arrivals (one every 4–9 s,
  three seats) × recipe value ($1–9), while prices climb about 300× ($10 to $3,000–4,000). Nothing
  multiplies throughput, so every stage is longer than the last by far more than §3.3's 1.3–1.5×.
- **The Cargo stretch is the wall** (62 → 339 min for the average player). Once the four Cargo
  upgrades are bought, materials have nothing to buy, and orders cost money that the gates
  (relay $300, drift $900, the bay's repair $600) also need.
- **The struggling player can't progress by playing.** At 7% pour error most of their drinks are
  sent back (the pass mark is about 4.5%). That breaks pillar 0's promise that progress never needs
  a perfect answer.
- What-if runs (one change each): customers arriving twice as fast brings the bay to 243 min with
  every seed getting there, the best single lever; cutting Cargo-stretch prices by 3 brings Cargo to 44
  min but the bay stays past 4 hours; a 55% pass mark gets the struggling player to the bay.

### 15.2.1 After tuning (2026-12-05, Proposed numbers)

Median active minutes, 15 seeds (exam luck is noisy), continuous play:

| Landmark | Strong | Average | Struggling | Target (average), revised |
|---|---|---|---|---|
| Cargo open | 12 | 25 | 98 | 15–30 |
| Hydroponics open | 43 | 76 | 176 | 45–80 |
| Launch tower | 90 | 135 | 268 | 90–160 |
| Everything | 114 | 154 | 285 | 120–200 |

In sessions (20 min on, 60 off) the average player gets everything after about 7 hours of
wall-clock time (was 17); the struggling player after about 18 (was 28). Every profile now finishes.

**Targets revised (Proposed, for the owner to confirm).** The repair exams are 4, 6 and 6 worked
word problems. At about 2 minutes a step, plus re-reading after a miss, they take an average player
about 10, 18 and 20 active minutes: 30% of all active time. A 5–12 minute opening that ends in a
10-minute exam can't happen, so the windows above start later. The tower lands 25 minutes under
its window's ceiling, room for the Lawyer's office (`B.sim.lawyerBudget`, 15 min).

**With the office in (Milestone 7):** median active minutes, 15 seeds.

| Landmark | Strong | Average | Struggling | Target (average) |
|---|---|---|---|---|
| Office opens | 3 | 6 | 23 | — |
| Cargo open | 13 | 24 | 89 | 15–30 |
| Hydroponics open | 46 | 75 | 182 | 45–80 |
| Launch tower | 81 | 141 | 299 | 90–160 |
| Everything | 117 | 159 | 322 | 120–200 |

The office costs the average player about 6 minutes before the tower, inside its 15-minute budget.
The simulated player argues restoration permits and appeals right away, and every other case only
in spare time; it skips permit-only cases once the shop is bought out. Arguing every case as it
arrived cost the struggling player its calibration time (cases took a third of its play, and at 215
minutes only its water machine was running), so the office is optional on purpose: only
restoration permits stand in the way.

What changed (all in `src/balance.js`):

- **Recipe values grow with the stage** (water $1 → tonic $26) and a Bar machine costs 5–15×
  its recipe's value, so a new recipe pays back quickly. This was the flat-income problem:
  arrivals are fixed, so income can only grow through what each customer pays.
- **Gates cut to match that income:** Cargo's repair $25, the bay's $80, the tower's $350; relay
  $80, drift $130; contracts cost $10 / $20 / $40 to fill; plants $100–300; autopilots $80–2,000.
- **Pour tolerance** (`lineTol`) 0.15 → 0.2: a line about 6% off still passes, so the struggling
  player's 7% error sends back fewer drinks (pillar 0).
- **Customers still arrive every 4–9 s.** Faster arrivals helped, but a lone water dispenser
  (one order per 6 s) then never has spare time to pack dishes, and the Courier run's no-soft-lock
  promise needs it to.

Found along the way: with the cheaper Cargo repair, the simulated player opened Cargo with two menu
slots, both holding machines out of ingredients, and nothing earned or packed for 45 minutes until
it put water back on the menu. A real player can do the same (§16, question 18).

### 15.3 Where problems come from

**Decided.** Problem generators for each chapter are lightly adapted from the **Problems** section
of that OpenStax University Physics chapter. OpenStax publishes under CC BY 4.0, which allows
adapting with **attribution**: each generator links to its source section (as the existing ones
already do), and the game credits OpenStax.

Every generator keeps the existing rule: its answer is rechecked by an independent path in the
tests.

---

## 16. Open questions

Grouped by what they block, most important first.

**The core loop (§6): settle by prototyping**

1. How many hand-made outputs should a machine cost (N)? How big are tips? Needs playtesting.
2. Crisis frequency. (§6.3)
3. The Bar's concept ladder order. (§6.2.1)
4. Repair jobs: exact step counts and grading tolerance, tuned by playing. (§11.2)
5. Lawyer cases: how many templates per concept. (§10.9)

**The three departments**

6. Botany's harvest minigame: is the manual grow sped up, or a separate quick sample? (§8.5)
7. How Cargo delivers Bar ingredients and snack food: crates or order rewards? (§9.1)
8. Crate rarity tiers and contents; Cargo's favorite drinks. (§9.1)
9. Plant tiers: self-cost only, or tier breakpoints that need another department? (§8.2)
16. The Bar's machines, menu slots and ingredients still cost money in the Bar's own shop. Should
    some move to other departments' shops (slots for plants, say), as §5.2 suggests? (§5.2)
17. Once Cargo opens, should Fizz (and its soda syrup) come from Cargo instead of money? (§7.2.1)
18. Once Cargo opens the Bar stops selling ingredients. A player whose menu holds only machines
    that ran out earns nothing and packs nothing until they put water back on the menu. Should the
    game point this out (a hint on an empty machine), or swap water in by itself? (§15.2.1)
19. The Lawyer's shop sells out at 50 permits, well before the end; later departments will need
    more "more". What should permits buy after the shop is bought out? (§10.8.2)
20. The busier concourse makes customers arrive faster. With only water known, a lone water
    dispenser then has no spare time to pack dishes for the Courier run. It hasn't mattered in
    play (by then other recipes share the arrivals), but should the concourse wait for Cargo? (§10.8.2)

**Balancing**

10. Total game length, and active vs idle share. (§3.3)
11. Power budget per department, and favorite boost sizes within it. (§7.4, §12)
12. Quality benefit curve: logarithmic (each grade adds less) or steeper? (§8.2, §12)
13. Money track: hard cap or taper? (§7.2)

**Can wait**

14. The station's final scene. (§11)
15. Which departments come after Cargo, and their order. (§14)

---

## 17. Decisions log

| Date | Decision |
|---|---|
| 2026-12-04 | Setting: a derelict station restored to a flourishing one. |
| 2026-12-05 | Milestone 7 started (owner): the Lawyer's office built as §10.8.2 describes (Proposed numbers). Each department gets its own look (owner: "give each window its own style"). |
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
| 2026-12-04 | A department can produce several resources: each plant is its own resource. Produce spent as currency counts by quantity only. |
| 2026-12-04 | Cargo (chapters 2 and 4) is the third department of the vertical slice. It requisitions Bar ingredients Botany can't grow. |
| 2026-12-04 | No seeds: any unlocked plant grows in any tray at its highest upgraded quality. Upgrading a plant costs more of the same plant. |
| 2026-12-04 | Plant quality uses Greek-letter grades α–ω, styled like the earlier prototype. |
| 2026-12-04 | The Bar's pour mechanic is carried over from the earlier prototype. |
| 2026-12-04 | Favorite boosts of +50% / +100% are too strong; sizes come from balancing. |
| 2026-12-04 | Problem generators are lightly adapted from each OpenStax chapter's Problems section (CC BY 4.0, with attribution). |
| 2026-12-04 | Pillar 0: fun first, physics second. Balance is never used to force learning. |
| 2026-12-04 | Automation is bought as an upgrade, not earned through mastery. |
| 2026-12-04 | Manual minigames need satisfying visuals and simple input, and retire (or move to occasional callbacks) before overstaying. Tips stay small. |
| 2026-12-04 | The core loop (by hand, automated, coming back) gets most of the design attention. |
| 2026-12-04 | Menu: only automated drinks can go on it; they run like factory machines. A drink with a missing ingredient can't be made. |
| 2026-12-04 | Favorite boosts apply while the drink is on the menu and in stock. |
| 2026-12-04 | Start with one bar seat and one tray. |
| 2026-12-04 | Botany's manual act: working out growth time from rates in various units, simplified. |
| 2026-12-04 | Cargo: a bulk sink for produce and money; filling orders earns (stolen) crates with materials for mechanical upgrades. Launch minigame: angle (Ch 2), then kinematics (Ch 4). |
| 2026-12-04 | Ingredient quality makes drinks more profitable and raises crate rarity. |
| 2026-12-04 | Callbacks are crises with a story reason. A crisis blocks one machine until resolved by hand; resolving it gives a bonus. Catalogue in CRISES.md. |
| 2026-12-04 | A machine costs that task's own hand-made output (N of them). Older machines are upgraded by the output of newer, different manual tasks. |
| 2026-12-04 | Seats serve hand-made drinks and must always be new or novel; the menu is the automated side. |
| 2026-12-04 | Cargo supplies Bar ingredients, snack-extruder food and new plants. Some plants unlock through crises. |
| 2026-12-04 | The snack extruder is one of the Bar's minigames. The Bar gets several minigames for Chapter 1's concepts. |
| 2026-12-04 | A crisis that stalls progress isn't punishment; only losing things is. |
| 2026-12-04 | Sig figs, Fermi estimates and dimensional analysis don't get Bar minigames; a catch-all department teaches mini concepts as quizzes (Lawyer's office proposed). |
| 2026-12-04 | The Lawyer's office opens after the first crisis. |
| 2026-12-04 | Some Lawyer cases are mandatory for progress, but approachable, with plenty of sugar. |
| 2026-12-04 | Unlocking a department requires an exam: the game's hard walls, with a narrative reason to do them. |
| 2026-12-04 | Repair jobs accepted as proposed. Replaying one for a better grade is optional and cosmetic. |
| 2026-12-04 | Machines are bought, then calibrated: the recipe must be made by hand N times (sold as normal). Hand-made runs from before the purchase count. |
| 2026-12-04 | Newer hand work can upgrade older machines across departments. |
| 2026-12-04 | Lawyer permits buy more of things (seats, slots, trays, bays); Cargo materials buy better things. |
| 2026-12-04 | Every proposal so far accepted as the working baseline. |
| 2026-12-05 | Fertilized (constant acceleration) and growth-graph plants built: chili and tea, with tier 5 (Fire Stick, Station Tea) to use them. *(Proposed: the owner asked for the plants; the recipes are my addition so they have a use.)* |
| 2026-12-05 | Playtest 7 (owner): machines serving customers make a sound and show a floating payout. Ration Fizz teaches density (soda syrup) at tier 2; Berry Cordial moves to the Hydroponics tier and uses berries, a third plant (mm/s). Plants start ungraded ("—"); grade benefit A × (n/24)^0.8. |
| 2026-12-05 | Milestone 4 start (owner): Cargo crates bring the Bar's ingredients; launch angles are typed; the Bar shop sells autopilot launchers and the Hydroponics shop sells launch twists (with flavor text on why Cargo takes fruit). Repair exams test what earlier departments taught: the cargo hold is six word problems on Botany's moves (§11.3). |
| 2026-12-05 | Contracts (owner): Cargo's random orders become a fixed catalog of contracts, one per launch type, unlocked like recipes. Harder contracts have harder launches, cost more and bring new ingredients, seeds and parts. Ingredient grade tilts a random rarity roll. A mastered contract with its autopilot launches itself (§9.1). |
| 2026-12-05 | Playtest 8 (owner): each department has a play area and a separate upgrades window (its shop). Shops are paid in their own department's currency and sell upgrades for the others: money buys plants, trays and auto-harvesters; plants buy new Bar recipes (§5.2). The bar starts with the drink machine; the snack machine is bought and comes making Breadsticks; each machine learns recipes along its own path, only the first few for money (§7.2.1). Plants start locked and are bought in order with money (§8.4). Locked things show as shadowed "???". Mint, Basil and Berries play differently: rate, two readings (average velocity), trellis (vector components) (§8.5). Off the Bar tab, only customers a menu machine can serve sit down (§7.3). Produce chips show their grade. The tea graph is bigger. |
| 2026-12-05 | After playtest 5 (owner): only water at the start, then recipe tiers of a snack and a drink (§7.2.1). Machines on the menu serve the customers at the counter instead of a separate idle loop (§7.3). Density is taught at the bar (Cordial) before the hydroponics repair asks about it. Cargo will supply snack and soda ingredients. Restorations are full chapter exams with OpenStax-style word problems (hydroponics excepted). Icons stick to emoji Windows 10 shows. Plant grades run red to violet (ω gold), the plant's name glows in its grade's colour, and the boost shows wherever the grade does. Counter sounds only play on the Bar tab. |
| 2026-12-05 | Playtest 5: customer types (§7.6.2) with prices on their cards *(Proposed, built)*. Milestone 3 built as designed: hydroponics repair job, trays, harvest timer, grades, auto-harvesters, Mint Cooler and Herb Pizza. Grades count α = 0 to ω = 23, so ω gets exactly the full benefit A. Upgrades that only make a task easier are out; upgrades should add things or choices. |
| 2026-12-05 | Playtest 4: no shifts; customers keep coming and wander off if ignored. Streak resets on a lost customer or a botched order. Numbers in orders are clickable into the calculator; √ and x² act on the entry. |
| 2026-12-05 | Playtest 3: holding a button makes a sound (rising pour, extruder squelch, press hum). Snacks from the start: snack extruder (length, prefixes) and pizza press (area; overdo it for a carpet). Counter orders are all made by hand; machines only run the idle menu, and good counter runs keep training them (the Retrain toggle is gone). |
| 2026-12-05 | Playtest 2: pouring alone wasn't fun. Accepted: shifts (counter of three, patience, machines as teammates, streak); one move per recipe with vessels in their own units; machine quality from calibration accuracy, with retraining; perfect-pour feedback, reactions and sounds. |
| 2026-12-04 | Playtest 1: pouring was too slow (rates doubled); results, unit notes and toasts must never move the work area; the calculator sits beside the pour and clears on every submit. |
| 2026-12-04 | Playtest 1: only good runs (≥ 70% accuracy) calibrate or pay; bad drinks are sent back. *(Proposed fix for the "answer wrong 5 times" exploit.)* |
| 2026-12-04 | Playtest 1: the seat mixes every unautomated recipe, newest twice as likely, never the same drink twice in a row; N lowered to 3 and early prices cut so recipes overlap. *(Proposed fix for "5 of the same drink, then 5 of the next".)* |
