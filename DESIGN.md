# Force Station: the full-game vision

Dec 2026 · @midwit

This is a loose picture of what the finished game could look like. It is **not** a build list:
`SPEC.md` says what to build now (the Chapter 1 demo), and anything here becomes real only when a
later spec adopts it. Where this file and `SPEC.md` disagree, `SPEC.md` wins, and this file should
be updated to match.

## Pitch and pillars

**Pitch:** an incremental RPG on a run-down corporate space station. You work your way through
the station's jobs, one per chapter of [OpenStax University Physics Vol. 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction).
Each job's minigame teaches a kind of problem by making you do it. The jobs raise your
**Force = Mass × Accel**, and Force plus correct answers beats each chapter's bosses.

1. **One number to chase.** Force is the headline stat. Food and gear give Mass; drinks, practice
   and job levels give Accel. Every job feeds one or the other.
2. **The maths is the controls.** You pour the volume, set the angle, time the burn. Minigames
   never ask a quiz question to unlock play. Players who know the maths score higher.
3. **Minigames teach, bosses test.** A job drills one concept with fast, graded reps. A boss is an
   OpenStax-style word problem that combines it with earlier ones. Grinding Force means fewer
   problems to solve, never zero (at least 2 per boss).
4. **A skill is fun once, then it's a tool.** Mastered maths stops being asked (one-click serves,
   auto-timers). Old jobs stay worth visiting through soft idle, the long grade grind and the
   occasional thematic lens, not by repeating the drill forever.
5. **Levels add things to do; money adds power.** Job levels unlock recipes, crops and twists.
   Money buys fixtures and renovations. Bosses give no stats.
6. **It should feel good.** Pops, shakes, short synthesized sounds, crate reveals and a station
   that looks lived-in and polished.
7. **Finite by design.** The game ends at the Chapter 17 finale. Finishing it should mean you
   understand the book. There is no prestige.

**Setting:** inspired by SS13, with original names and art. The station is **Halcyon Relay**, run
by **Meridian Logistics Corp.** **CASSIE**, the station AI, narrates in dry, passive-aggressive
corporate text. OpenStax is [CC BY 4.0](https://openstax.org/books/university-physics-volume-1/pages/preface),
so worked examples are adapted with attribution.

## The shape of a chapter

Every chapter repeats the loop the demo builds for Chapter 1:

```
 INTRO ──▶ GRIND ──────────────────────▶ BOSS ──────────────▶ UNLOCK ──┐
 a guided  the new job: graded reps,      word problems that    the next  │
 problem   levels add twists, money       mix this concept      concept's │
           buys fixtures, crates give     with earlier ones     job       │
           gear                                                           │
   ▲                                                                      │
   └──────────────────────────────────────────────────────────────────────┘
```

- **One active job per chapter.** The newest job is where the drills, XP and stars are. Older jobs
  drop to **soft idle**: short check-ins with earnings capped by storage (trays, a till), never by
  a clock, and never earning without limit while you're away.
- **Graduation.** Beating a chapter's finale hires staff for its job (the Bar Manager after
  Chapter 1): they run your mastered recipes into a capped till at a fraction of active pay.
- **Bosses:** 6–7 per chapter, one per section or so, plus a finale with chained parts (b uses
  a's answer). Each has a few hand-written templates with random numbers, mistake diagnosis for
  common wrong answers, a worked example on request, and HP tuned for about 2–3 problems.
- **Pacing:** about 2–2.5 h per chapter for a learner, much less for someone who already knows it.
  Roughly 40 h for the whole book.

## Long-term progression

- **Grades α → ω.** One curve (24 Greek-letter grades, red to violet) for every graded thing:
  fixtures, crop strains, gear tempering, job seniority. Costs grow ×1.3 per grade; benefits are
  percentages with diminishing returns, so they stay relevant as Force grows by orders of
  magnitude. ω on a favourite crop is a whole-game goal.
- **Fixtures and renovations.** Each job tab has its own upgrades, with tiers capped by the
  venue; a renovation (the Lounge, the Greenhouse Wing) lifts the cap.
- **Crates and gear.** Crates come from shipping orders and later salvage. Gear gives Mass %,
  sets reward wearing three pieces from one source, duplicates raise stars, and Scrap tempers.
- **Units are a feature.** Displays switch prefixes as numbers grow (N, kN, MN), which keeps
  Chapter 1 alive all game. Your Mass passing Phobos or the Moon is a milestone.
- **The Chapter 13 payoff:** once your Mass is big enough, your own surface gravity is computed
  for real. You calibrate it once by hand, then it becomes a loot-magnet radius everywhere and a
  gravity well for slingshots in the Chapter 13 job.

## Keeping old jobs alive

- **Outputs are inputs.** Later jobs consume earlier jobs' products: crew rations for mining
  shifts, produce for new recipes, drinks as fuel for events.
- **Lenses, now and then.** A later chapter adds a mechanic to an old job only when it fits that
  job's theme, and it pays into the current chapter. Most chapters won't add one. Candidates:
  Hydroponics growth spurts (Ch 3, integrating a growth rate), keg pressure and irrigation
  (Ch 14, Bernoulli), a Bar Gig with a house band to tune (Ch 16–17).
- **Rush Nights:** short timed bursts of old concepts for a big reward in the new chapter's
  currency. Spaced review, made exciting by the timer.
- **Later bosses re-use old concepts** inside their word problems.

## Chapter map: University Physics Vol. 1

Each chapter is a station job (a sidebar tab) with one main minigame and maybe a side activity.
Every minigame has a classic flash-game trope behind it. Chapter 1 is specified in `SPEC.md`;
the rest are ideas.

| Ch | Job | Minigame (flash trope) | Concepts | Feeds |
| --- | --- | --- | --- | --- |
| [1 Units & Measurement](https://openstax.org/books/university-physics-volume-1/pages/1-introduction) | Bar, Hydroponics, Shipping, Kitchen | **Bar** (Papa's-style diner): orders in mixed units, pour by holding a button. **Hydroponics**: growth rates in odd units → minutes to harvest. **Shipping**: order-of-magnitude and Fermi forms for crates. **Kitchen** snacks, **Nutrient Lab**, receipts and the **Precision Scale** | prefixes, conversion, density, rates, dimensional analysis, Fermi, sig figs | $, Accel (drinks), Mass (food, gear) |
| [2 Vectors](https://openstax.org/books/university-physics-volume-1/pages/2-introduction) | Point Defense | **Asteroid Turret** (Missile Command): set the angle from target coordinates; drifting ships (vector addition); shield facing (dot product) | components, vector addition, dot and cross products | ores |
| [3 Motion in 1D](https://openstax.org/books/university-physics-volume-1/pages/3-introduction) | Courier | **Pod Courier** (Lunar Lander): timed burns to stop on the dock; drop pods (free fall) | velocity, kinematics, free fall, integrating a(t) | delivery pay, pod range |
| [4 Motion in 2D/3D](https://openstax.org/books/university-physics-volume-1/pages/4-introduction) | Cargo Gunner | **Mass Driver** (artillery): lob cargo to other stations. **Spin Ring**: set rotation for 1 g | projectiles, circular motion, relative velocity | shipping pay, rare ores |
| [5 Newton's Laws](https://openstax.org/books/university-physics-volume-1/pages/5-introduction) | Cargo Tech | **Frictionless Warehouse** (Sokoban): push crates into bays. **FBD Builder**: drag force arrows. **EVA Drift**: throw your wrench to get home | F = ma, weight, third law, free-body diagrams | salvage crates |
| [6 Applications of Newton's Laws](https://openstax.org/books/university-physics-volume-1/pages/6-introduction) | Janitor, Racer | Friction returns to the warehouse; **Wet Floor Signs** (Defend Your Castle); **Ring Racer** (banked curves); **Skydive** | friction, inclines, centripetal force, drag | consumables, race prizes |
| [7 Work & Kinetic Energy](https://openstax.org/books/university-physics-volume-1/pages/7-introduction) | Engineer | **Power Grid** (tycoon): build generators to match demand | work, kinetic energy, power | power for renovations and new wings |
| [8 Potential Energy & Conservation](https://openstax.org/books/university-physics-volume-1/pages/8-introduction) | Ride Operator | **Coaster Builder** (Line Rider): clear every hill. **Gravity Batteries** | potential energy, conservation | stored energy, tickets |
| [9 Momentum & Collisions](https://openstax.org/books/university-physics-volume-1/pages/9-introduction) | Salvage Diver | **Deflection** (pool or Peggle): nudge asteroids into the collector. **Wreck Salvage**: find centres of mass. Rocket equation | impulse, momentum, collisions, centre of mass | intact asteroids, salvage |
| [10 Fixed-Axis Rotation](https://openstax.org/books/university-physics-volume-1/pages/10-introduction) | Casino Dealer | **Prize Wheel**: set the deceleration to land the jackpot. **Torque Wrench**. **Flywheels** | angular kinematics, moment of inertia, torque | chips, stored energy |
| [11 Angular Momentum](https://openstax.org/books/university-physics-volume-1/pages/11-introduction) | EVA Stuntman | **Zero-G Tricks** (skate games): tuck and extend to control spin. **Ramp Race** | rolling, conservation of angular momentum, precession | style points → cosmetics |
| [12 Static Equilibrium & Elasticity](https://openstax.org/books/university-physics-volume-1/pages/12-introduction) | Construction | **Truss Builder** (Bridge Constructor). **Stress Test** | equilibrium, torque balance, stress and strain | station expansions |
| [13 Gravitation](https://openstax.org/books/university-physics-volume-1/pages/13-introduction) | Navigator | **Slingshot Golf**: gravity assists, including off your own gravity well. **Satellite Launch**. **Calibrate your g** | gravitation, orbits, Kepler | relays, loot-magnet radius |
| [14 Fluid Mechanics](https://openstax.org/books/university-physics-volume-1/pages/14-introduction) | Atmospherics | **Pipe Puzzle** (Pipe Dream): pressure and flow to every room. **Gas Giant Scoop** (buoyancy) | pressure, buoyancy, continuity, Bernoulli | gas canisters; lens: irrigation, keg pressure |
| [15 Oscillations](https://openstax.org/books/university-physics-volume-1/pages/15-introduction) | Mechanic | **Suspension Tuning** for carts. **Pendulum Clock** repair | SHM, pendulums, damping | trinkets |
| [16 Waves](https://openstax.org/books/university-physics-volume-1/pages/16-introduction) | Comms Officer | **Radio Tuner**: match frequencies to intercept pirate chatter. **Station Band**: tune strings by tension | wave speed, standing waves, interference | lens: Bar Gig |
| [17 Sound](https://openstax.org/books/university-physics-volume-1/pages/17-introduction) | Sonar Tech | **Doppler Radar**: read incoming ships' speeds from shifted frequencies. Beats: match two waveforms | decibels, standing sound waves, beats, Doppler | big tips back at the Bar |

Waves and sound can use short synthesized tones as well as waveforms on screen, with the mute
toggle and a visual-only path for everything.

## Multiplayer, someday

Out of scope for the demo. The appeal is seeing that your grind is legible to others; none of it
needs real-time netcode, just a small server that stores events. No free chat (the audience
includes minors); preset emotes only.

| Feature | What players see | Effort |
| --- | --- | --- |
| **Station Radio** | a ticker: "Vex pulled a Golden Jigger at the Bar!" | low |
| **Crew in this room** | avatars in their gear of players in the same job; click to inspect | low |
| **Station-wide events** | a shared meteor-storm HP pool with reward tiers | medium |
| **Bar patrons are players** | your orders come from real players; drinks you mix reach them | medium |
| **Garden visits** | water a friend's crops; trade seeds | medium |
| **Departments** | weekly department totals, on contribution not rank | medium |

Keep it possible: saves are versioned JSON, every drop and boss clear goes through one event
function (`src/events.js`), and game state stays out of UI code.

## Decisions that hold for the whole game

- **Bosses:** HP-as-problems, never a hard Force gate, so people who know the material skip ahead.
- **No prestige.** A later OpenStax book could become a new setting, carrying a few items over.
- **Calculus as review:** short refresher manuals where physics first needs them (derivatives in
  3.2, integrals in 3.6, the work integral in Ch 7, impulse in Ch 9).
- **Content volume:** ~100 concepts across the book. Every drill is a generator template and every
  boss problem a word-problem template, each with an independent answer test.
- **Before building Chapter 2:** watch someone play the Chapter 1 demo. Success means they go back
  to an earlier job on their own to chase a crate, a grade or a star.
