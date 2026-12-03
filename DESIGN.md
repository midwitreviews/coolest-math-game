# Force Station — Physics RPG Design Doc

Dec 3, 2026 · @midwit

## Pillars

**Pitch:** A text-forward incremental RPG on a run-down corporate space station. You work your way through the station's jobs, one per chapter of [OpenStax University Physics Vol. 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction). Each job's minigames teach a problem type and pay out loot. Your loot raises your **Force = Mass × Acceleration**. Force plus a correct answer beats the next exam boss.

1. **One number to chase.** Force is the NGU/Balatro-style headline stat. Every system eventually feeds Mass (additive, like chips) or Acceleration (rarer and multiplicative, like mult).
2. **The math is the controls.** Minigames are played by doing the physics: you set the angle, pour the volume, or time the burn. They never ask a quiz question to unlock play. Players who know the math score higher.
3. **Mastery automates.** Solving a problem type well unlocks a machine that solves it for you. Manual play then becomes optional, with diminishing returns. This is where the incremental DNA lives.
4. **Bosses are exams.** Bosses are mandatory, linear and randomized word problems. Grinding helps you beat them but never replaces solving them.
5. **Everything feeds everything.** No minigame pays out Mass or Acceleration directly. Each one pays out materials, currency or tools that other systems consume. Those chains eventually become gear.
6. **Old systems come back.** Each new chapter adds a new problem type to an earlier minigame, so returning to it is fresh content.

**Success criterion (yours):** a player grinds a minigame because they want a specific drop, or because they want to raise the bonus it gives another system.

**Setting note:** The setting is inspired by SS13 but uses original names. The station is Halcyon Relay, run by Meridian Logistics Corp. Jobs, departments and the ID card are generic sci-fi tropes. OpenStax books are licensed [CC BY 4.0](https://openstax.org/books/university-physics-volume-1/pages/preface), so worked examples can be adapted with attribution.

## Core loop and session shape

A session is: try the boss, find the gap, play the minigame that fills it, come back stronger. Three loops nest inside each other.

| Loop | Length | What the player does | What they get |
| --- | --- | --- | --- |
| Micro | 10–60 s | One minigame round: pour a drink, shoot an asteroid, dock the pod | Materials, spacebucks, job XP, mastery progress |
| Meso | 10–30 min | Grind a job toward a drop or an upgrade, then craft or equip it | Gear, automation modules, more Force |
| Macro | 1–3 sessions | Read the boss, attempt it, get stuck, study the section, beat it | Next section or chapter unlocks, unique drop, permanent bonus |

**A typical session:**

1. Log in. Automation ran while you were away, so collect ores, harvest crops and claim bar income. This is the incremental payoff and takes about 1 minute.
2. Open the current boss. It is a word problem from section 3.4 (constant acceleration). You can read it but your Force is low, or you're not sure how to solve it.
3. Tap **Study**. This opens the section's Training Manual: a short in-game explainer, a worked example, and a link to the OpenStax section.
4. Go to the Pod Courier (ch3) and run deliveries. These are the exact problem type on a timer with forgiving scoring. Each delivery pays spacebucks and occasionally drops something.
5. Spend spacebucks at Cargo on a better thruster, which raises Acceleration. Craft it if you have the parts.
6. Retry the boss. Each correct answer deals your Force as damage, so you win in fewer solves than last time.
7. The boss drops a cert and a unique item. The next section unlocks, often adding a new mechanic to an older minigame.

**Pacing target:** about 1–2 hours per chapter for a player who's learning the material, and about 20 minutes for a player who already knows it. That gives roughly 30–40 hours across 17 chapters, before optional grinding.

## Bosses: the exam

**Recommendation:** a boss has HP measured in newtons, and every correct answer hits for your Force. Wrong answers do nothing and cost nothing. Each hit rerolls the problem's numbers. This lets Force and knowledge trade against each other without either replacing the other:

- **The expert path:** low Force, so they need about 5 correct solves of fresh variants. That is literally practice. This is how players who already know physics skip ahead, as you asked.
- **The grinder path:** high Force, so 1–2 solves are enough.
- **The floor:** at least one correct solve, always. No amount of Force kills a boss without one.

Why not a hard Force gate? A gate ("need 500 N to attempt") blocks players who already know the material. HP-as-solves keeps Force meaningful for everyone.

### Boss structure

| Tier | Where | Shape | Example |
| --- | --- | --- | --- |
| Shift Evaluation | End of each OpenStax section (\~100 total) | One-part word problem, one numeric answer | "A crate slides 4.2 m in 1.8 s from rest. Find its acceleration." |
| Certification Exam | End of each chapter (17) | 3–5 parts that chain (b uses a's answer); each part is a phase with its own HP bar | A missile launched from a moving ship: (a) relative velocity, (b) flight time, (c) lead angle |
| Incident | Optional, random, recurring | A problem that mixes two earlier chapters | "Cargo bay decompression": a fluids plus momentum problem |

**Theming:** bosses are station emergencies or rival employees, not monsters. Examples are a runaway cargo train, a rogue maintenance drone, a hull breach, or the HR auditor.

### Rules

- **Answers:** type a number. Units are shown, so the player enters only the value. Scientific notation is accepted.
- **Tolerance:** ±1% to start. From section 1.6 (significant figures) onward, a precise answer earns a *Precision* damage bonus of up to ×1.5. This is your Balatro-style mult on top of Force.
- **Overkill:** damage beyond the remaining HP converts into bonus loot rolls. Force keeps paying off after the boss is easy.
- **Scaffolding (optional):** a player can spend a consumable *Cheat Sheet* (crafted at the bar, see Economy) to split one problem into guided steps. Learning stays in, frustration goes out.
- **No penalty, but no brute force:** numbers reroll on every attempt and answers are continuous, so guessing doesn't work.
- **Rare concept checks:** inside minigames, a one-try multiple-choice question occasionally pops up ("Which hits the floor first?"). Getting it right gives a small temporary buff.

## Mastery and automation

Automation is earned by demonstrated accuracy, not bought. Every minigame tracks two separate numbers per player, like RuneScape skills:

| Track | Measures | Goes up by | Unlocks |
| --- | --- | --- | --- |
| **Job Level** (1–99) | Effort | Any play, manual or automated (automated at 25% XP) | Tool tiers, recipes, better drop tables, harder and richer variants |
| **Mastery** (rank 0–5, per problem type) | Learning | Accuracy and speed over your last 20 manual solves | Automation blueprints, automation efficiency |

### The automation arc for one problem type

This example uses the ch2 laser angle.

1. **Manual (rank 0–2).** You compute the angle with arctan. Rewards are full rate.
2. **Assisted (rank 2).** An ammo or tool upgrade makes rounds faster, such as a reticle that shows the components so you only do the arctan. This is the in-game version of fading support as skill grows.
3. **Blueprint (rank 3).** The Targeting Computer blueprint unlocks. Crafting it needs materials from *other* jobs (copper wire from the refinery, a circuit from robotics), which pushes cross-grinding.
4. **Automated.** The turret fires on its own while you're idle. Efficiency = 60% + 8% per mastery rank above 3, plus gear bonuses. Higher mastery always makes automation better, so there's a reason to keep it up.
5. **Manual becomes optional.** Manual rounds now pay 20% base. They also give an *Overclock* stack: each streak of correct manual solves boosts that machine's output by +5% for an hour, up to 5 stacks. Coming back is a choice, not a chore.

### Malfunctions: spaced repetition in disguise

Automated machines occasionally jam. The jam is a single problem of that type, worth a jackpot (5–10× a normal round, with a boosted rare-drop chance). Jam frequency rises with time since you last solved that type manually. That works out to roughly 1 day, then 3 days, then a week, matching review intervals. Ignoring a jam pauses only that machine. Nothing is lost.

### Power caps automation

From ch7 on, every automated machine draws power (watts). The station's generation capacity is the incremental ceiling. Expanding it is what drives you back to the energy chapters. Before ch7, automation slots are limited by your ID card's access level, upgraded by certifications.

## Stats: Mass, Acceleration, Force

Force is computed Balatro-style: many small additive Mass sources, fewer Acceleration sources, then a few rare multipliers on top.

```latex
F = \left(\sum m_i\right) \times \left(\sum a_j\right) \times \prod x_k
```

| Stat | Unit | Role | Sources |
| --- | --- | --- | --- |
| Mass | kg (later t, then Earth masses) | Chips: broad and additive | Gear weight (armor plates, tool belts); permanent gains from eating kitchen food; exotic matter from deep mining; boss certifications |
| Acceleration | m/s² (later in g) | Mult: narrow, harder to raise | Thrusters, jetpacks, mag-boots (gear); temporary bar drinks; +1% per mastery rank across all problem types |
| Multipliers (×) | none | Rare spikes | Boss uniques ("×1.2 Force while a turret is automated"), set bonuses, chapter certs |
| Force | N (later kN, then MN) | Headline stat; boss damage | Computed only |

**Units are a feature.** Displays switch prefixes as numbers grow (N, kN, MN, and so on), which reinforces ch1 all game long. Your mass passing Phobos or the Moon is an NGU-style milestone.

**The ch13 payoff (your idea, kept):** once Mass is large enough, the gravitational field at your surface is computed for real:

```latex
g_{you} = \frac{G \, M_{you}}{r_{you}^2}
```

The player has to calculate it once to "calibrate" it. It then becomes a passive **loot-magnet radius** that pulls drops in every minigame. In the ch13 minigame it is your own gravity well for slingshots. Bigger Mass literally changes the game.

**Mastery feeding Acceleration** is the one direct learning-to-stat link. It's deliberately small, enough that learning feels rewarded but not enough to replace gear.

## Economy and resource web

No minigame pays out Force. Every minigame pays out something another system consumes. Four production chains feed one crafting hub, and the hub makes gear.

### Currencies and resources

| Resource | Made by | Spent on | Notes |
| --- | --- | --- | --- |
| Spacebucks (§) | Station service jobs: bar, kitchen, cargo, courier, janitor | Cargo shop (seeds, blueprints, fuel, crates), repairs, rent for extra automation slots | Main soft currency |
| Ores (iron, copper, silicate, ice, uranium, gold, exotic matter) | Asteroid defense and mining (ch2, ch4, ch9) | Refinery | Asteroid field (tier) depends on pod range from ch3 |
| Ingots and alloys | Refinery / foundry (ch1 density mixing; ch10 centrifuge; ch12 grading) | Fabricator recipes | Alloy *grade* (S/A/B/C) comes from how precisely you mixed |
| Produce and seeds | Hydroponics (unlocks ch1; upgraded ch3, ch14) | Bar and kitchen ingredients; fertilizer; rare seeds for crossbreeding | Real-time growth, Farmville-style |
| Drinks and food | Bar and kitchen (ch1) | Consumable buffs (temporary Accel); food grants permanent small Mass; sold for § | Cheat Sheets (boss scaffolding) are "Study Coffee" from the bar |
| Power (W) and stored energy (J) | Engineering (ch7, ch8, ch10, ch13) | Running automation; fabricator throughput | Incremental ceiling |
| Gas canisters | Atmospherics (ch14) | Thruster fuel, high-tier recipes, plant growth (CO₂) | Mid-game sink |
| Salvage crates | Cargo (ch5), wreck salvage (ch9) | Opened for random blueprints, parts and cosmetics | Your loot-box moment, earned only through play |
| Certs | Bosses | ID card access levels; unique drops | Gates jobs and automation slots |

### The crafting hub: the Fabricator

The Fabricator (the robotics or lathe trope) turns ingots, parts and power into gear and automation modules. Recipes come from blueprints, which drop from salvage crates, bosses and job-level milestones. Every high-tier recipe pulls from at least three chains. For example, a **Mk II Thruster** needs titanium alloy (mining → refinery), a fuel cell (atmos), a circuit (silicate → refinery → fabricator) and 200 J of stored energy.

### Sinks: so the economy doesn't inflate

- Gear **durability**, repaired with ingots.
- **Rent** on automation slots in § per hour while running.
- Consumables (drinks, Cheat Sheets, fuel).
- **Prestige:** cut. The game ends at the ch17 certification. Moving on to the next OpenStax book in a new setting takes the place of prestige, carrying over a few items.

### Dynamic prices (optional, cheap to build)

NPC sell prices drop as you dump a resource and recover over time. Selling becomes a small optimization problem, and it nudges players toward varied grinding.

## Equipment and loot

Equipment is the dress-up. You drag items onto a paper-doll character. Each piece has Mass, sometimes Acceleration, and one or two **job bonuses**. The job bonuses are what make players grind specific drops.

| Slot | Main stat | Typical job bonus | Example chain (low → high) |
| --- | --- | --- | --- |
| Head | Mass | Precision or tolerance in one job | Hard hat → Welding visor → Engineer's HUD |
| Suit | Mass (large) | Durability; resistance to boss "incidents" | Grey jumpsuit → EVA suit → Hardsuit Mk III |
| Gloves | Mass (small) | Speed in hands-on jobs (bar, cargo) | Rubber gloves → Insulated gloves → Bartender's Golden Grip |
| Boots | Accel | Movement minigames (cargo, racing) | Sneakers → Mag-boots → Grav-skates |
| Back | Accel (large) | Pod and EVA minigames | Oxygen tank → Jetpack → Ion pack |
| Belt / tool | Mass | Yield in one job | Wrench → Mining laser → Plasma cutter |
| ID card | none | Access level (unlocks jobs and automation slots) | Assistant → Technician → Chief |
| Trinkets (×2) | either | Odd, build-defining effects | Lucky Dice (+crate rolls), Pocket Pendulum (ch15) |

### Loot hooks: the "I want that" items

Every job has one *signature rare*, a drop at roughly 1 in 500 that is best-in-slot for another job. Getting it means grinding outside your comfort zone.

| Rare | Drops from | Why you want it |
| --- | --- | --- |
| Golden Jigger | Bar (perfect pours) | Widens tolerance in *all* ch1 games; refinery alloys roll 1 grade higher |
| Comet Heart | Asteroid defense (moving targets only) | Exotic matter, +500 kg Mass, and a fuel for the Mk III ion pack |
| Mutant Starfruit seed | Hydroponics crossbreeding | Drink made from it gives +15% Accel for 2 h, so the bar wants it |
| Lubricated Crowbar | Cargo crates | Cargo pushes cost 0 friction even after ch6; opens locked salvage crates |
| Phantom Cue | Momentum billiards (ch9) | Asteroid deflections return the whole rock, so 3× ore |

**Set bonuses** reward wearing pieces from different departments ("Interdepartmental: +10% Force with 4 jobs represented"). They push players across the whole station instead of maxing one job.

All of these numbers are first-pass guesses to tune in prototyping.

## Chapter map: University Physics Vol. 1

Each chapter is a station job (a left-side tab) with 1–3 minigames. Your ch1–ch5 ideas are kept and the other 12 chapters are filled in. Every minigame has a classic flash-game trope behind it.

| Ch | Job | Minigame (flash trope) | Problem types | Pays out |
| --- | --- | --- | --- | --- |
| [1 Units & Measurement](https://openstax.org/books/university-physics-volume-1/pages/1-introduction) | Bartender, Chef | **Bar** (Papa's-style diner): fill orders written in mixed units and densities, pour by holding a button. **Snack Extruder**: extrude a 0.42 yd hotdog in cm. **Quartermaster's Guess** (Price-is-Right): Fermi estimates. **Hydroponics** unlocks: growth rates in odd units → harvest time | Unit conversion, density, dimensional analysis, Fermi estimation, sig figs | §, tips, drinks, food, produce, Golden Jigger |
| [2 Vectors](https://openstax.org/books/university-physics-volume-1/pages/2-introduction) | Point Defense | **Asteroid Turret** (Missile Command): set the laser angle from target coordinates; 2.3 adds drifting ships (vector addition); 2.4 adds **shield facing**, where dot product sets damage blocked | Components, right triangles, vector addition, dot and cross products | Ores |
| [3 Motion in 1D](https://openstax.org/books/university-physics-volume-1/pages/3-introduction) | Courier | **Pod Courier** (Lunar Lander): constant-speed burns timed to stop on the dock, then constant acceleration (burn, flip, brake); 3.5 **Drop Pods** to a planet (free fall); 3.6 Hydroponics upgrade: integrate a growth-rate curve | Average and instantaneous velocity, kinematic equations, free fall, integrating a(t) | Delivery §, **pod range** (unlocks deeper asteroid fields) |
| [4 Motion in 2D/3D](https://openstax.org/books/university-physics-volume-1/pages/4-introduction) | Point Defense II, Cargo Gunner | **Missiles** in the turret: lead moving targets. **Mass Driver** (Learn to Fly / Worms artillery): lob cargo to other stations. 4.4 **Spin Ring**: set station rotation for 1 g. 4.5 shooting from a moving pod | Projectile motion, uniform circular motion, relative velocity | Rare ores from moving targets, shipping § |
| [5 Newton's Laws](https://openstax.org/books/university-physics-volume-1/pages/5-introduction) | Cargo Tech | **Space Lube Warehouse** (Sokoban on a frictionless floor): apply forces to slide crates into bays. **FBD Builder**: drag force arrows onto objects, dress-up for forces. 5.5 **EVA Drift**: throw your wrench to get home | F = ma, mass vs. weight, Newton's third law, free-body diagrams | §, salvage crates |
| [6 Applications of Newton's Laws](https://openstax.org/books/university-physics-volume-1/pages/6-introduction) | Janitor, Racer | **The lube runs out**: the warehouse gets friction and you mop to change μ. **Wet Floor Signs** (Defend Your Castle): slip intruders. **Ring Racer** (Moto X3M): max speed on banked curves. **Skydive**: terminal velocity into atmosphere | Friction, inclines, centripetal force, drag | Soap and lube consumables, race prizes, Lubricated Crowbar |
| [7 Work & Kinetic Energy](https://openstax.org/books/university-physics-volume-1/pages/7-introduction) | Engineer | **Power Grid** (idle tycoon): build generators, match power demand. **Hamster Wheel** gag generator: work = F·d | Work, kinetic energy, work-energy theorem, power | **Power (W)** for automation |
| [8 Potential Energy & Conservation](https://openstax.org/books/university-physics-volume-1/pages/8-introduction) | Engineer, Ride Operator | **Coaster Builder** (Line Rider): track must clear every hill. **Gravity Batteries**: store energy by lifting mass | Potential energy, conservation of energy, energy diagrams | Stored energy (J), tickets |
| [9 Momentum & Collisions](https://openstax.org/books/university-physics-volume-1/pages/9-introduction) | Salvage Diver | **Deflection** (pool or Peggle): nudge whole asteroids into the collector instead of lasering them. **Wreck Salvage**: find centers of mass. 9.7 pod upgrade: **rocket equation** | Impulse, conservation of momentum, collisions, center of mass, rocket propulsion | Intact asteroids (lots of ore), salvage, Phantom Cue |
| [10 Fixed-Axis Rotation](https://openstax.org/books/university-physics-volume-1/pages/10-introduction) | Engineer, Casino Dealer | **Prize Wheel** (casino trope): set angular deceleration to land the jackpot. **Torque Wrench**: bolt specs. **Flywheels**: rotational storage. **Centrifuge**: refinery upgrade | Angular kinematics, moment of inertia, torque, rotational energy | Casino chips, J storage, higher alloy grades |
| [11 Angular Momentum](https://openstax.org/books/university-physics-volume-1/pages/11-introduction) | EVA Stuntman | **Zero-G Tricks** (Tony Hawk flash games): tuck and extend to control spin. **Ramp Race**: which shape rolls fastest. **Gyro Stabilizer** for the pod | Rolling, angular momentum conservation, precession | Style points → cosmetic gear |
| [12 Static Equilibrium & Elasticity](https://openstax.org/books/university-physics-volume-1/pages/12-introduction) | Construction | **Truss Builder** (Bridge Constructor): every joint balanced. **Stress Test**: alloy grading by Young's modulus | Equilibrium conditions, torque balance, stress and strain | Station expansions (more automation slots), alloy grades |
| [13 Gravitation](https://openstax.org/books/university-physics-volume-1/pages/13-introduction) | Navigator | **Slingshot Golf** (orbit games): gravity assists, including off *your own* gravity well. **Satellite Launch**: orbital speed and period; satellites are idle income relays. **Calibrate your g** (from Mass) | Universal gravitation, orbits, Kepler's laws | Passive § relays, loot-magnet radius |
| [14 Fluid Mechanics](https://openstax.org/books/university-physics-volume-1/pages/14-introduction) | Atmospherics, Botanist | **Pipe Puzzle** (Pipe Dream): pressure and flow rate to every room. **Hydraulics**: Pascal lifts. **Gas Giant Scoop**: buoyancy. Hydroponics upgrade: irrigation via Bernoulli | Pressure, buoyancy, continuity, Bernoulli | Gas canisters, crop yield × |
| [15 Oscillations](https://openstax.org/books/university-physics-volume-1/pages/15-introduction) | Mechanic | **Suspension Tuning** for cargo carts (damping). **Pendulum Clock** repair. **Spring Launcher** for the mass driver | SHM, pendulums, damped and forced oscillations | Trinkets, cart speed × |
| [16 Waves](https://openstax.org/books/university-physics-volume-1/pages/16-introduction) | Comms Officer | **Radio Tuner**: match frequencies to intercept pirate chatter, which warns of Incidents. **Station Band**: tune strings by tension to match a target waveform on screen | Wave equation, wave speed, standing waves, interference | Incident early warnings, bar entertainment bonus |
| [17 Sound](https://openstax.org/books/university-physics-volume-1/pages/17-introduction) | Sonar Tech | **Doppler Radar**: read the speeds of incoming ships from shifted frequency readouts on a spectrum display. **Bar Gig**: **a well-tuned band (shown as waveforms) boosts tips. Beats: overlay two waveforms and match the envelope** | Intensity and decibels, standing sound waves, beats, Doppler, shock waves | Big tip multipliers back at the ch1 bar |

Chapter links point to each chapter's introduction page. Inside the game, every Training Manual links to its exact section.

## How old systems come back

An older minigame gets a new problem type each time a later chapter adds a twist to it. That puts fresh manual content in a UI the player already knows. Because the new type isn't automated yet, players have a reason to return.

| Original minigame | Upgraded by | What changes | New problem type |
| --- | --- | --- | --- |
| ch1 Bar | ch14, ch17 | Carbonated drinks (gas pressure); live band boosts tips | Pressure; decibels and Doppler |
| ch1 Hydroponics | ch3, ch14 | Variable growth-rate curves; irrigation networks | Integration; Bernoulli and continuity |
| ch2 Asteroid Turret | ch4, ch9, ch13 | Missiles that lead targets; deflecting instead of destroying; gravity-curved shots | Projectiles; momentum; gravitation |
| ch3 Pod Courier | ch9, ch11, ch13 | Fuel mass drops as you burn; gyro stabilizing; orbital transfers | Rocket equation; angular momentum; orbits |
| ch5 Cargo Warehouse | ch6, ch8, ch15 | Friction returns; ramps; spring-loaded carts | Friction and inclines; energy; SHM |
| Refinery | ch10, ch12 | Centrifuge separation; stress-test grading | Rotation; elasticity |
| Mass Driver | ch8, ch15 | Coaster-style launch rails; spring launchers | Energy conservation; oscillation |

### Who feeds whom

- **Pod range (ch3)** decides which asteroid field the **turret (ch2)** can mine. Better engines mean rarer ores.
- **Ores** go to the **refinery**, then the **fabricator**, which makes gear and automation modules.
- **Hydroponics** feeds the **bar and kitchen**, which produce §, Accel buffs, Mass from food, and Cheat Sheets for bosses.
- **Cargo (ch5)** gives § and salvage crates. Crates hold blueprints for the **fabricator**.
- **Engineering (ch7, ch8, ch10)** produces power that runs every automated machine.
- **Atmos (ch14)** supplies pod fuel and CO₂ for crops.
- **Comms (ch16)** warns of Incidents, which are optional bosses with the best loot.
- **Your Mass (all systems)** sets your gravity (ch13), which becomes a loot magnet everywhere.

&#91;embedded content: resource web · 4 producers → processing → fabricator → Force\]

The production chains on the left all end at the Fabricator, so no single job can max out Force alone.

## Multiplayer: the minimum that makes grinding feel shared

The RuneScape feeling comes from seeing that your grind is legible to others: someone notices your rare drop, your gear, or that you're at the same rock. None of the ideas below need real-time netcode. They need a small server that stores events and polls every 30–60 s. Don't add free chat: the audience is minors and it's a moderation burden. Preset emotes are enough ("*nods*", "*salutes*", "gz").

| # | Feature | What players see | Why it works | Effort |
| --- | --- | --- | --- | --- |
| 1 | **Station Radio feed** | A ticker: "Crewmember Vex pulled a Golden Jigger at the Bar!" "Ori passed the Ch4 Certification." | RuneScape drop broadcasts: rare loot becomes a public event, so the grind gets an audience | Low |
| 2 | **Crew in this room** | Each job tab shows the avatars (in their gear) of players currently in that job: "6 crew bartending." Click one to inspect their equipment | The shared-rock feeling, plus gear flexing and seeing what's achievable | Low |
| 3 | **Station-wide events** | A meteor storm with a shared HP pool. Every asteroid anyone destroys contributes, and all participants get a reward tier | Grinding with others toward one goal, with no coordination needed | Medium |
| 4 | **Bar patrons are players** | Your drink orders come from real players' recent activity; drinks you mix are delivered to them as buffs, and you get tipped | Async cooperation; your grind helps a real person | Medium |
| 5 | **Garden visits** | Water or fertilize a friend's crops (Farmville), and trade seeds for crossbreeding | Classic flash social loop; makes rare seeds tradeable | Medium |
| 6 | **Cargo Exchange** | An async buy/sell order book for ores, ingots, seeds and blueprints (Grand Exchange) | A real economy; players can specialize, and prices emerge | High (needs anti-exploit work) |
| 7 | **Departments** | Join one department (Engineering, Cargo, Science...). Department totals compete weekly on contribution, not rank | Light team identity without guild management | Medium |

**Recommended order:** 1 and 2 first. Together they deliver most of the "other people are here" feeling for very little work. Add 3 once there are enough players. Build 6 last.

**Design so it can be added later, starting now:** keep the save format server-friendly (JSON, versioned). Make every loot drop and boss clear go through one event function that can be broadcast later. Treat the economy as authoritative state rather than spreading it across UI code.

## UI layout

The layout is NGU-style: a fixed stat bar, job tabs on the left, the active game in the middle, and gear on the right. It is text-first with generic assets.

&#91;embedded content: main screen wireframe · 4 regions + radio ticker\]

- **Stat bar:** always shows Force = Mass × Accel, so every gear swap visibly changes the headline number.
- **Tabs:** locked chapters show their name and the boss that unlocks them. Seeing what's coming is part of the pull.
- **Tab badges:** a small dot when a crop is ready, a machine jams, or a boss can be beaten in one hit. These are reasons to click around.
- **Equipment:** drag and drop onto the paper doll. Hovering an item shows its ΔForce before you equip it.
- **Number formatting:** use SI prefixes everywhere (kN, MN), with a settings toggle for scientific notation.

## Risks, open questions, and the first prototype

### Risks

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Content volume | 17 chapters × \~6 sections is about 100 problem types, each needing a generator, a minigame hook and a manual page | Build every problem type as a **template** (parameters → prompt, answer, tolerance). One generator feeds the minigame, the boss, the jam and the manual |
| Learning loss through automation | Players automate before they've actually learned | Automation needs Mastery 3 (recent accuracy, not lifetime). Jams bring the problem type back on a review schedule |
| Grind dilutes learning | Optimal play becomes farming the easiest minigame | Diminishing returns per job per hour; signature rares only from harder variants; set bonuses reward breadth |
| Teaching from the ground up is hard to do in-game | Explainers are the most expensive content to write | Each problem type gets a 1-screen manual: one idea, one interactive widget, one worked example, plus the OpenStax link. Adapt OpenStax examples under CC BY with attribution |
| Late-chapter minigames get abstract | Waves and sound are harder to make tactile than lasers | Tie them back to early systems (the bar band, Incident warnings) so their payoff shows up somewhere already familiar |

### Decisions (Dec 3)

- **Bosses:** soft Force gate (HP-as-solves) is kept.
- **Manual play after automation:** kept as written. Overclock stacks and jam jackpots reward manual play. A fully automated job can otherwise be left alone, and Incidents are the main source of manual-only loot.
- **Prestige:** cut. Each later OpenStax book (calculus first, then others) becomes a new setting and plays the role of prestige, carrying a few items over.
- **Finite by design:** the game is meant to be completed, not played forever. Finishing it should mean a thorough understanding of the book, so every section's boss is mandatory and the final certification is the ending.
- **Calculus:** taught as review. Short Calculus Refresher manuals appear where physics first needs them: derivatives in 3.2, integrals in 3.6, the work integral in ch7, impulse in ch9.
- **No audio:** every minigame, including waves (ch16) and sound (ch17), uses visual waveforms and readouts only.

* [ ] Narrator: a sarcastic station AI (CASSIE) delivers tutorials and flavor in text only, never voiced. Multiplayer is out of the demo.

### Prototype slice: is it fun?

Build ch1–ch3 as one vertical slice, because they already form a closed loop:

1. **Bar** (ch1): gives § and drinks, and teaches unit conversion.
2. **Asteroid Turret** (ch2): gives ores, teaches angles, and has its first automation unlock.
3. **Pod Courier** (ch3): gives § and pod range, which unlocks a second asteroid field.
4. **Refinery + Fabricator** (minimal): 3 ores → 3 ingots → 6 gear pieces and 1 automation module.
5. **Hydroponics** (basic): 3 crops that feed the bar.
6. **About 8 bosses**: sections 1.3–1.6, 2.2–2.3, 3.4, plus the ch1 certification.
7. **Station Radio** faked with bots, to test whether the broadcast feeling matters.

**The test:** watch someone play for 45 minutes. Success means they return to an earlier minigame on their own to chase a drop or a bonus. That's your criterion. If they don't, tune drop tables and cross-dependencies before building any more chapters.
