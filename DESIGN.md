# Force Station: Full-Game Design (reference)

This is the long-term vision. **Build from `SPEC.md`, not from this file.**

## Pitch

A text-forward incremental RPG on a run-down corporate space station, Halcyon Relay, run by
Meridian Logistics Corp. The setting is SS13-inspired, but every name is original. You work
through the station's jobs, one per chapter of
[OpenStax University Physics Vol. 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction).
Each job's minigames teach a problem type and pay out loot. Loot raises
**Force = Mass × Acceleration**. Force plus a correct answer beats the next exam boss.

The game is **meant to be completed**, not played forever. Finishing it should leave you
with a thorough understanding of the book. Later OpenStax books (calculus first, then
others) become new settings and play the role of prestige, carrying a few items over.

## Pillars

1. **One number to chase.** Force works like NGU's attack or Balatro's chips × mult. Mass is
   broad and additive. Acceleration is narrow and multiplicative. Rare × multipliers sit on
   top.
2. **The math is the controls.** You set the angle, pour the volume or time the burn. There
   are no quiz gates.
3. **Mastery automates.** Accuracy on a problem type unlocks a machine that does it for you.
   Manual play becomes optional, with diminishing returns.
4. **Bosses are exams.** Linear, mandatory, randomized word problems. Each correct answer
   deals your Force as damage, and every boss is winnable in at most 6 correct solves, so
   grinding helps but knowledge alone also works. At least one correct solve is always
   required.
5. **Everything feeds everything.** No minigame pays Force directly. Ores → refinery →
   fabricator → gear. Hydroponics → bar/kitchen → buffs, food Mass and Cheat Sheets.
6. **Old systems come back.** Later chapters add new problem types to earlier minigames.

**Success criterion:** a player grinds a minigame because they want a specific drop, or
want to raise the bonus it gives another system.

## Decisions so far

- Soft Force gate (HP-as-solves), not a hard gate.
- Overclock stacks and jam jackpots reward manual play after automation. Otherwise
  automated jobs can be left alone.
- Jams act as spaced repetition at 1 d / 3 d / 7 d / 14 d.
- Calculus is taught as review, in short refreshers where physics first needs it: 3.2
  derivatives, 3.6 integrals, ch7 work integral, ch9 impulse.
- No audio anywhere. Waves and sound minigames use visual waveforms and readouts.
- CASSIE, a sarcastic station AI, gives text tutorials and flavour.
- Multiplayer is out for now. See ideas below.
- Equipment is the dress-up. Stats and looks are tied together, with obvious upgrade
  chains.

## Chapter map (whole book)

| Ch | Job | Minigames (flash trope) | Pays out |
| --- | --- | --- | --- |
| 1 Units | Bartender, Chef, Quartermaster | Bar (Papa's-style, mixed units/density), Snack Extruder (length), Quartermaster's Guess (Fermi), Hydroponics (rates) | §, drinks, food Mass, produce, crates |
| 2 Vectors | Point Defense | Asteroid Turret (Missile Command): angles, offset aiming, shield dot product | Ores |
| 3 1D Motion | Courier | Pod Courier (Lunar Lander), Drop Pods (free fall), integrating growth curves | §, pod range → deeper asteroid fields |
| 4 2D/3D Motion | Point Defense II, Cargo Gunner | Missiles that lead targets, Mass Driver (Learn to Fly/Worms artillery), Spin Ring (1 g), relative motion | Rare ores, shipping § |
| 5 Newton's Laws | Cargo Tech | Space Lube Warehouse (Sokoban on a frictionless floor), FBD Builder (drag force arrows), EVA Drift (throw the wrench) | §, salvage crates |
| 6 Applications | Janitor, Racer | Friction returns (mop changes μ), Wet Floor Signs (Defend Your Castle), Ring Racer (banked curves), Skydive (drag) | Consumables, race prizes, Lubricated Crowbar |
| 7 Work & KE | Engineer | Power Grid (idle tycoon), Hamster Wheel | **Power**, which caps automation from here on |
| 8 Potential Energy | Engineer, Ride Operator | Coaster Builder (Line Rider), Gravity Batteries | Stored energy |
| 9 Momentum | Salvage Diver | Deflection (pool/Peggle: capture whole asteroids), Wreck Salvage (centre of mass), rocket equation pod upgrade | Big ore hauls, Phantom Cue |
| 10 Rotation | Engineer, Casino Dealer | Prize Wheel (angular deceleration), Torque Wrench, Flywheels, Centrifuge refinery | Chips, storage, alloy grades |
| 11 Angular Momentum | EVA Stuntman | Zero-G Tricks (tuck to spin), Ramp Race, Gyro Stabilizer | Style gear |
| 12 Equilibrium & Elasticity | Construction | Truss Builder (Bridge Constructor), Stress Test | Station expansions, alloy grades |
| 13 Gravitation | Navigator | Slingshot Golf (including off your own gravity well), Satellite Launch, Calibrate your g from your Mass → loot magnet | Passive relays |
| 14 Fluids | Atmospherics, Botanist | Pipe Puzzle (Pipe Dream), Hydraulics, Gas Giant Scoop (buoyancy), Bernoulli irrigation | Gas, crop yield |
| 15 Oscillations | Mechanic | Suspension Tuning, Pendulum Clock, Spring Launcher | Trinkets |
| 16 Waves | Comms Officer | Radio Tuner (warns of Incidents), Station Band (visual waveform tuning) | Incident warnings |
| 17 Sound | Sonar Tech | Doppler Radar (spectrum readouts), Bar Gig, Beats (waveform overlay) | Tip multipliers at the ch1 bar |

## How old systems come back

| Minigame | Upgraded by | New problem type |
| --- | --- | --- |
| Bar | ch14, ch17 | Pressure (carbonation); decibels and Doppler |
| Hydroponics | ch3, ch14 | Integration; Bernoulli and continuity |
| Asteroid Turret | ch4, ch9, ch13 | Projectiles; momentum; gravitation |
| Pod Courier | ch9, ch11, ch13 | Rocket equation; angular momentum; orbits |
| Cargo Warehouse | ch6, ch8, ch15 | Friction; energy; SHM |
| Refinery | ch10, ch12 | Rotation; elasticity |

## Signature rares (one per job, ~1/300–1/500, best-in-slot for another job)

- Golden Jigger (Bar)
- Comet Heart (Turret)
- Mutant Starfruit (Hydroponics)
- Lubricated Crowbar (Cargo)
- Phantom Cue (ch9)

## Multiplayer ideas (later, lowest effort first)

1. Station Radio feed broadcasting other players' rare drops and certs.
2. "Crew in this room": see other players' avatars, in their gear, on each job tab.
3. Station-wide events with a shared HP pool.
4. Bar patrons are real players: your drinks become their buffs.
5. Garden visits and seed trading.
6. Async Cargo Exchange (order book).
7. Departments with weekly contribution totals.

No free chat ever. The audience is minors, so preset emotes only. To keep these possible
later, keep saves versioned JSON and route every drop and boss clear through one
`events.emit`.

## Risks

- **Content volume:** about 100 problem types. Use one template-based generator per type,
  feeding minigame, boss, jam and manual.
- **Automating before learning:** automation requires recent accuracy (mastery rank 3), and
  jams bring the type back for review.
- **Farming the easiest game:** diminishing returns, rares only in harder variants, and set
  bonuses that reward breadth.
- **Teaching cost:** one-screen manuals with a worked example from the generator, plus
  OpenStax links. OpenStax content is CC BY 4.0, so adapt it with attribution.
