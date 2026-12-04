# Crises catalogue

Crises are the callbacks of the core loop ([DESIGN.md §6.3](DESIGN.md#63-crises)). Something goes
wrong with an automated machine, a tray or a launcher. The player fixes it by hand, using a concept
they've already learned, usually with a new twist.

**Decided rules** (from DESIGN.md §6.3):

- A crisis **takes one machine out of action** (a Bar tap, a hydroponics tray, a launcher) until
  it's resolved.
- Resolving it gives a **bonus**.
- Every crisis has a story reason, and is more interesting than "it's been a while, do this by hand".

Each entry lists: what's blocked, the task (and its concept), and the reward. Rewards are
suggestions; see DESIGN.md §6.3 for the reward rules. OpenStax section numbers are University
Physics Vol. 1.

Status: **Decided** as a working baseline. Entries can be cut, changed or added during prototyping.

---

## Bar (Chapter 1: Units and Measurement)

### Pours: unit conversion (1.2–1.3)

**The Purist.** A retired freighter captain refuses to drink anything "squirted out of a robot"
and handcuffs himself to the tap. He orders in fluid ounces, because of course he does.
*Blocks:* that drink's tap. *Task:* hand-pour his order from fl oz. *Reward:* he pays in old star
charts (a crate).

**Firmware Update.** The dispenser installs an update overnight and now insists on a
calibration run before it'll pour again. It displays everything in centilitres and won't say why.
*Blocks:* the dispenser. *Task:* pour three calibration samples, each specified in a different
unit. *Reward:* the update turns out to be good: that machine pours faster.

**Metric Mutiny.** A tour group from an old Earth liner orders a round in cups, tablespoons and
teaspoons. The robot only speaks millilitres and has locked up in confusion.
*Blocks:* the tap for their drink. *Task:* hand-pour a round in US kitchen units. *Reward:* a
big tip, and they leave a souvenir cocktail recipe (unlocks a recipe).

**The Robot Unionized.** Cargo's agitators have been talking to the drink robot. It's on strike
until its demands are met (its demands are a sticker).
*Blocks:* one menu slot's machine. *Task:* cover its shift: three hand-poured orders.
*Reward:* the robot returns in a better mood: that machine pours faster for a while. Cargo sends
a crate "in solidarity".

**Pitcher Night.** An entire department comes off a double shift at once and wants a pitcher.
The pitcher's markings are in litres.
*Blocks:* the tap for that drink. *Task:* pour a round, scaled up, read in L. *Reward:* the
department's favorite gets a temporary extra boost.

**Zero-g Spill.** Artificial gravity flickers. A drink floats off the bar as a perfect wobbling
sphere, 4 cm across. The customer wants exactly that much again.
*Blocks:* the tap. *Task:* work out the sphere's volume in mL and pour it. *Reward:* tip, and
the customer becomes a regular source of crates.

### Pours: density (1.3)

**Label Swap.** Someone (Cargo) has peeled the labels off the syrup bottles and replaced them
with stickers giving only mass. The robot can't read stickers.
*Blocks:* every drink using syrups. *Task:* pour by mass, converting with each syrup's density.
*Reward:* the original labels turn up in a crate, along with something else.

**The Layering Dare.** A crew member bets the whole bar you can't make a layered drink. The robot
can't layer anything; it just stirs.
*Blocks:* the tap for that drink. *Task:* pour the layers densest first. *Reward:* you win the
bet: a pile of credits and a recipe for a layered shot.

**Ice Machine Meltdown.** The ice machine fails and dumps its whole load into the shaker station.
Every shaken drink now picks up meltwater.
*Blocks:* shaken drinks. *Task:* pour a shaken drink, accounting for the extra meltwater volume.
*Reward:* a better ice machine shows up in a crate (a machine upgrade).

### Snack extruder: length, prefixes, scientific notation (1.2)

**The Endless Hotdog.** The extruder's stop button breaks. By the time someone pulls the plug,
a single hotdog is wrapped around the entire station.
*Blocks:* the extruder. *Task:* Fermi estimate the hotdog's length from the station's size.
*Reward:* the station eats hotdog for a week: a big one-off payout.

**Nanosnack.** A lab tech orders a snack exactly 3.2 × 10⁷ μm long, for science.
*Blocks:* the extruder. *Task:* convert the order with metric prefixes and extrude it.
*Reward:* tip, and the lab tech returns the favor (a crate).

**The Ruler Is in Feet.** The extruder's ruler gets swapped for a novelty one from Cargo, marked
in feet and inches. Orders still come in centimetres.
*Blocks:* the extruder. *Task:* extrude to centimetre orders using the imperial ruler.
*Reward:* keep the novelty ruler as a cosmetic.

**Snack Size Dispute.** Two crew argue over whether a "footlong" is longer than "30 cm". A fight
is about to break out at the counter.
*Blocks:* the extruder (they're standing in front of it). *Task:* settle it, then extrude
both. *Reward:* both buy one.

### Dimensional analysis (1.4)

*These concepts are introduced at the Lawyer's office (DESIGN.md §10). Bar crises that use them
only appear after the player has met them there.*

**Corrupted Manual.** A power surge scrambles the robot's mixing manual. A dosing formula is
missing its constant, and the robot won't guess.
*Blocks:* the machine for that recipe. *Task:* work out the missing constant's units, to
find which knob it is. *Reward:* the robot pours faster from then on.

**Alien Recipe Card.** A passing trader leaves a recipe written in units nobody recognizes. Only
one of the three formulas on it can be dimensionally right.
*Blocks:* a menu slot (the robot is staring at the card). *Task:* pick the formula that
makes dimensional sense. *Reward:* unlocks an exotic recipe.

### Estimation and Fermi problems (1.5)

*Introduced at the Lawyer's office. The Endless Hotdog (above) also needs Fermi first.*

**Restoration Party.** The station is celebrating a repaired section, and someone has to order
stock before the robot can serve the party.
*Blocks:* the menu, until stock is ordered. *Task:* estimate how many drinks the crew will
get through. *Reward:* the party: every favorite gets a temporary boost.

**How Many Glasses?** A customer bets you can't say how many glasses of water are in the
station's reservoir. The dispenser has stopped pouring to listen.
*Blocks:* the water dispenser. *Task:* order-of-magnitude estimate. *Reward:* win the bet.

**A Drink the Size of the Station.** A very drunk engineer orders "a drink as big as the
station". The robot is trying to fill the order and has stopped responding.
*Blocks:* one machine. *Task:* estimate the order of magnitude of the station's volume in
glasses, and talk the robot down. *Reward:* the engineer sobers up and fixes something for free
(a machine upgrade).

### Significant figures and uncertainty (1.6)

*Introduced at the Lawyer's office. These two could also work as cases there instead of crises.*

**Tab Dispute.** Two crew argue over a shared tab. Each round was measured with a different jug,
and they want the total to the right precision before anyone pays.
*Blocks:* the till (no income from that seat). *Task:* add the readings with correct
significant figures. *Reward:* they both tip, grudgingly.

**Short Pour Accusation.** A customer accuses the robot of short-pouring and demands proof. The
precision scale reads the drink as 212 ± 2 g.
*Blocks:* the accused machine. *Task:* work out the percent uncertainty and show the pour
was fair. *Reward:* the robot's honour is restored; it pours a little faster out of pride.

---

## Botany (Chapter 3: Motion Along a Straight Line)

**Space Kudzu.** A vine from nowhere takes over a tray, and it's growing *faster and faster*
toward the ceiling vent.
*Blocks:* that tray. *Task:* time the cut before it reaches the vent (constant acceleration).
*Reward:* kudzu cuttings: **unlocks kudzu as a plant** (grows absurdly fast, tastes awful, great
for Cargo orders).

**Lamp Flicker.** The grow lamps flicker on and off on a schedule. The plant grows at full speed,
then half speed, then full.
*Blocks:* the tray. *Task:* work out the harvest time with two growth rates (average
velocity). *Reward:* an electrician from Cargo "finds" better lamps (a crate).

**The Sprinkler Incident.** The irrigation valve sticks open partway through a grow. From that
point the plant grows twice as fast.
*Blocks:* the tray. *Task:* two-phase harvest timing. *Reward:* bonus yield from the
soaked-but-happy plant.

**The Wandering Tomato.** A tomato plant gets loose on its rolling tray and drifts down the
corridor at a steady speed. You start after it from the hydroponics door.
*Blocks:* the tray (it's gone). *Task:* when do you catch it? (relative velocity, 1D)
*Reward:* the tomato, and a crew member who saw the whole thing buys a drink.

**Fertilizer Mix-up.** The fertilizer Cargo "requisitioned" turns out to be rocket fuel additive.
The plant is accelerating.
*Blocks:* the tray. *Task:* harvest timing with constant acceleration. *Reward:* a huge
harvest, and a slightly singed ceiling.

**Ceiling Collision.** A tall plant is about to hit the ceiling and smash the lamp.
*Blocks:* the tray. *Task:* when does it reach the ceiling, given its height and rate?
Harvest just before. *Reward:* bonus yield.

**Gravity Flicker.** The hydroponics bay's gravity cuts out and comes back. Fruit that floated
up is now falling from the top of the grow frame.
*Blocks:* the tray. *Task:* time the catch: how long does a fruit take to fall from that height?
(free fall) *Reward:* bonus yield, fully intact.

**Mystery Seedling.** Something unknown sprouts in a tray: it came in a crate. Its growth is
logged on a position-time chart.
*Blocks:* the tray. *Task:* read the chart to find its growth rate and predict harvest
time. *Reward:* **unlocks a new plant**.

**The Hydroponics Derby.** Two crew bet on which plant reaches the top of the frame first. One
starts taller; the other grows faster.
*Blocks:* both trays (nobody's allowed to touch them). *Task:* when (and whether) does the
fast one overtake? *Reward:* you held the bets: a cut of the winnings.

**Root Breach.** Roots are growing down through the tray floor toward the air ducts. Root killer
slows them, but not instantly.
*Blocks:* the tray. *Task:* do the roots stop before the duct? (stopping distance with
deceleration) *Reward:* a sturdier tray (a machine upgrade).

---

## Cargo (Chapters 2 and 4: Vectors; Motion in 2D/3D)

**Autopilot Hijacked.** Cargo's anarchists reprogrammed the autopilot to fire leaflets at passing
ships instead of orders.
*Blocks:* the launcher. *Task:* aim the order by hand (angle from x and y offsets).
*Reward:* the leaflets are pretty good, actually. A crate, plus a cosmetic poster.

**Debris Field.** A cloud of debris drifts between the station and the receiving ship. The
package has to go via a relay buoy.
*Blocks:* the launcher. *Task:* vector sum: aim using the two legs of the route. *Reward:*
a rarer crate (the captain is impressed).

**Station Wobble.** The station's spin starts wobbling, giving every launch a sideways drift.
*Blocks:* the launcher. *Task:* subtract the drift vector to aim. *Reward:* engineering
fixes the wobble and owes you one (a machine upgrade).

**Coordinates in Polar.** The receiving ship sends its position as a distance and a bearing. The
autopilot only takes x and y.
*Blocks:* the launcher. *Task:* convert polar to components. *Reward:* crate.

**Fleeing Freighter.** The ship that placed the order gets spooked and starts burning away
before delivery.
*Blocks:* that order's launch. *Task:* lead a moving target (2D kinematics). *Reward:* they're
so relieved they double the payment.

**Return to Sender.** A rejected crate comes flying back at the station. Where do you put the
catch net?
*Blocks:* the launch bay (there's a crate incoming). *Task:* predict where the crate
crosses the bay line (2D motion). *Reward:* the crate itself, opened.

**Customs Raid.** Station security is coming to inspect the hold, and there's a crate in there
that definitely wasn't requisitioned. Get it onto the last departing ship before they arrive.
*Blocks:* the launcher (security has it). *Task:* hit a fast target within a time limit
(flight time). *Reward:* Cargo's eternal gratitude: a rare crate.

**Bay Ball.** The autopilot is down for maintenance, so crates have to be thrown into a
container across the hold, under the station's spin gravity.
*Blocks:* the launcher. *Task:* projectile motion: launch angle and speed to land in the
container. *Reward:* a crate, and the Cargo crew start a league.

**The Manifesto.** Cargo's crew refuse to launch anything until their manifesto reaches a
passing freighter. The autopilot refuses on principle.
*Blocks:* the launcher. *Task:* deliver the manifesto (a moving target, with drift).
*Reward:* the freighter crew agree with the manifesto and send a crate of their own.

---

## Lawyer's office (mini concepts, all chapters)

These follow the office's own loop (DESIGN.md §10.6): a case type with a precedent settles itself
until something reopens it.

**Precedent Overturned.** A judge on a passing circuit ship rules that your precedent on
significant figures was "sloppy". Every tab dispute is open again.
*Blocks:* that case type's idle permits. *Task:* win the appeal (a harder sig-fig case with
mixed precision). *Reward:* a stronger precedent: that cabinet files faster.

**The Class Action.** Everyone the Endless Hotdog inconvenienced sues at once.
*Blocks:* the docket. *Task:* Fermi estimate total damages to negotiate one settlement.
*Reward:* a settlement in your favor, and a lifetime supply of hotdog jokes.

**The Perpetual Motion Patent.** An engineer files a patent for a machine that "runs forever on
its own output" and threatens to sue when it's denied.
*Blocks:* the patent cabinet. *Task:* show the energy claim is impossible (later chapters; early
on, show the units in the claim don't even match). *Reward:* the engineer gives up and joins
the station crew, fixing things for free (a machine upgrade).

**Custody of the Kudzu.** Someone turns up claiming the space kudzu is their property and wants
damages for the cuttings.
*Blocks:* the kudzu tray (it's evidence). *Task:* show their growth-rate claim (in the
exhibit) has the wrong units. *Reward:* full custody: the kudzu is yours, at a higher grade.

**Cargo Crew on Trial.** Station security finally charges the Cargo crew over the crates. They
want you to defend them, and they're not subtle about what happens to your crates if you lose.
*Blocks:* Cargo's launcher (the crew are in court). *Task:* a cross-examination: the shipping
manifest's numbers don't add up to the precision claimed. *Reward:* acquittal, and a very rare
crate from the grateful defendants.
