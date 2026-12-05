// Every tunable number lives here. No magic numbers in game code.
// Game numbers are first guesses for the milestone 2 prototype: tune them by playing.
export const B = {
  save: { key: 'station-save-v13', everySec: 5 },
  tickMs: 250,                 // live simulation step

  // ---- The Bar (DESIGN.md §7) ----------------------------------------
  bar: {
    startMoney: 0,
    pourSecToFill: 6,          // holding POUR fills an empty vessel in this many seconds
    trickleSecToFill: 40,      // ...and TRICKLE in this many
    extrudeSecToFill: 5,       // the snack extruder covers its whole ruler in this many seconds...
    extrudeTrickleSecToFill: 40, // ...or this many, slowly
    pressDoubleSec: 1.4,       // the pizza press doubles the pizza's side every this many seconds (it accelerates)...
    pressTrickleDoubleSec: 10, // ...or this many, gently
    fillMax: 0.85,             // an order's lines add up to at most this share of the vessel
    lineTol: 0.2,              // relative error at which a line's accuracy reaches 0 (balance test: 0.15 sent back a third of an average player's drinks)
    perfectErr: 0.02,          // a line within this relative error is "perfect"
    goodPourAccuracy: 0.7,     // a drink at or above this average accuracy is paid for and counts toward
                               // calibration; below it the customer sends it back (pays nothing). 0.7 = 6% off.
    tipMax: 0.25,              // best possible tip, as a share of the drink's value
    tipSlowFloor: 0.4,         // a drink served just before the customer gives up still earns this share of the tip
    calibrateRuns: 3,          // N: good hand-made runs a machine needs before it runs (DESIGN.md §6.2)
    qualityFloor: 0.5,         // machine quality: a machine trained at exactly goodPourAccuracy makes drinks worth
                               // this share of the value; trained at 100% accuracy, the full value (linear between)
    newestWeight: 2,           // at the counter, the newest recipes are this many times as likely to be ordered
    machineSec: 6,             // a calibrated machine on the menu makes one order for a customer every this many seconds
    startSlots: 2,             // menu slots at the start: only machines on the menu serve customers
  },

  // The counter (DESIGN.md §7.6.1): customers keep coming while you play.
  counter: {
    seats: 3,                  // customers at the counter at once
    firstAfterSec: 0.5,        // the first customer sits down after this long
    arriveSec: [4, 9],         // then one every this many seconds (random), while a seat is free
    patienceBase: 30,          // a customer waits this many seconds...
    patiencePerLine: 12,       // ...plus this many per line, then wanders off
    streakStep: 0.1,           // each customer served in a row adds this to the pay multiplier...
    streakMax: 2,              // ...up to this
  },
  // Customer types (DESIGN.md §7.6.2). w: how often they turn up; pay: × the item's price;
  // patience: × the usual patience; pass: the accuracy they accept (at least goodPourAccuracy);
  // tip: × the usual tip.
  customers: {
    crew: { w: 5, pay: 1, patience: 1, pass: 0.7, tip: 1 },
    cadet: { w: 2, pay: 0.6, patience: 1.7, pass: 0.7, tip: 1 },
    engineer: { w: 2, pay: 1.1, patience: 0.9, pass: 0.7, tip: 3 },
    tourist: { w: 1.5, pay: 1.6, patience: 1.3, pass: 0.7, tip: 1.5 },
    officer: { w: 0.8, pay: 2.5, patience: 0.8, pass: 0.9, tip: 1 },
  },

  // Stations (DESIGN.md §7.2, §7.7): what an order is made in or on, and what its markings read.
  // kind: pour | extrude | press. max: capacity in mL (pour), the ruler's length in cm (extrude), or the
  // board's side in cm (press). hardMax: how far you can overdo it. unit: markings and readout;
  // tick/major: marking spacing in that unit. tolMult: grading tolerance multiplier.
  vessels: {
    glass: { kind: 'pour', max: 300, unit: 'mL', tick: 10, major: 50 },
    mug: { kind: 'pour', max: 350, unit: 'cL', tick: 1, major: 5 },
    tumbler: { kind: 'pour', max: 12 * 29.5735, unit: 'fl oz', tick: 0.5, major: 2 },
    ruler: { kind: 'extrude', max: 60, hardMax: 400, unit: 'cm', tick: 1, major: 5 },
    board: { kind: 'press', max: 50, hardMax: 600, startSide: 4, unit: 'cm', tick: 1, major: 10, tolMult: 2 },
  },

  // Recipes (DESIGN.md §7.2). value: $ per order (hand-made orders add a tip); machine: $ for its
  // machine. Each recipe teaches its own move; the ranges below shape its orders (see
  // src/game/orders.js). Names live in src/content/bar.js. Only water is known at the start; the rest
  // come along the machines' paths (B.paths).
  recipes: {
    water: { value: 1, machine: 5, vessel: 'glass',
      ml: [120, 250, 10], fractionChance: 0.5, fractions: [[1, 3], [1, 2], [2, 3], [3, 4]] },
    breadstick: { value: 1.6, machine: 10, vessel: 'ruler',
      cm: [12, 48, 0.5], units: { cm: 4, mm: 3, m: 3 } },
    coffee: { value: 2.5, machine: 15, vessel: 'mug',
      concParts: [1, 2], waterParts: [3, 6], partCL: [2, 7], minTotalCL: 16 },
    pizza: { value: 6, machine: 40, vessel: 'board',
      side: [12, 40], units: { 'cm²': 7, 'm²': 3 } },
    fizz: { value: 4, machine: 35, vessel: 'glass', // density: soda syrup by mass, ρ in g/mL
      syrupML: [20, 60, 5], rho: [1.2, 1.25, 1.3, 1.35, 1.4], rhoUnit: 'g/mL', totalML: [180, 250, 10] },
    licorice: { value: 9, machine: 70, vessel: 'ruler', // imperial lengths on a metric ruler
      inch: [4, 20, 0.5], ft: [0.5, 1.5, 0.25], units: { in: 3, ft: 2 } },
    // Produce recipes (DESIGN.md §8): use one of the plant per serving, and the plant's grade
    // multiplies their value.
    cordial: { value: 9, plant: 'berry', machine: 100, vessel: 'tumbler', // a metric recipe into a tumbler marked in fl oz
      syrupCL: [2, 6], waterML: [150, 220, 10] },
    herbpizza: { value: 13, plant: 'basil', machine: 160, vessel: 'board',
      side: [16, 40], minSide: 8, maxSide: 48, mmChance: 0.3 },
    firestick: { value: 18, plant: 'chili', machine: 260, vessel: 'ruler', // a length in scientific notation
      cm: [12, 48, 0.5], units: { m: 3, mm: 3, cm: 1 } },
    tea: { value: 17, plant: 'tea', machine: 260, vessel: 'glass', // cubic units: cm³, dm³, m³
      extractML: [20, 60, 5], totalML: [180, 250, 10] },
    // Chapter 3 at the bar: a tap pours at a steady rate; volume = rate × time. rate in mL/s.
    tonic: { value: 26, machine: 400, vessel: 'glass', rate: [10, 40, 2.5], sec: [2, 8, 0.5], maxML: 280, cLChance: 0.4 },
    cooler: { value: 13, plant: 'mint', machine: 160, vessel: 'glass', // density again, ρ in kg/m³
      syrupML: [20, 60, 5], rho: [1200, 1250, 1300, 1350, 1400], rhoUnit: 'kg/m³', totalML: [180, 250, 10] },
  },
  // Recipe paths (DESIGN.md §7.2.1): the drink machine and the snack machine each learn their
  // recipes in this order. Unlocks come from other departments' shops (§5.4): `money` is paid in the
  // Bar's own shop only for the first few (before any other department is open); `plant`/`n` is paid
  // in plants in the Hydroponics shop. A produce recipe also needs its plant growing.
  paths: {
    drink: ['water', 'coffee', 'fizz', 'cordial', 'cooler', 'tea', 'tonic'],
    snack: ['breadstick', 'pizza', 'licorice', 'herbpizza', 'firestick'],
  },
  unlocks: {
    breadstick: { money: 10 },          // the snack machine itself, which comes making breadsticks
    coffee: { money: 10 },
    fizz: { money: 25 },                // density, before the hydroponics repair needs it
    pizza: { mats: { scrap: 6, wire: 4 } },     // Cargo sells these, for materials: the snack
    licorice: { mats: { scrap: 8, gears: 6 } }, // machine grows while Hydroponics is still dark
    herbpizza: { plant: 'basil', n: 25 },
    firestick: { plant: 'chili', n: 20 },
    cordial: { plant: 'berry', n: 12 },
    cooler: { plant: 'mint', n: 25 },
    tea: { plant: 'tea', n: 20 },
    tonic: { plant: 'tea', n: 30 },     // Chapter 3's recipe, sold by Botany
  },
  // Ingredient stock: what an order uses up (water is free; produce comes from Botany). pack:
  // servings per purchase, cost: $, starter: free servings that come with learning the recipe.
  // Snack dough and soda syrup will come from Cargo (DESIGN.md §9); bought here until then.
  stock: {
    breadstick: { starter: 10, item: 'snack dough', pack: 20, cost: 5 },
    pizza: { starter: 10, item: 'snack dough', pack: 20, cost: 5 },
    licorice: { starter: 10, item: 'snack dough', pack: 20, cost: 5 },
    coffee: { starter: 10, item: 'coffee concentrate', pack: 20, cost: 8 },
    fizz: { starter: 10, item: 'soda syrup', pack: 20, cost: 12 },
    tonic: { starter: 20, item: 'tonic syrup', pack: 20, cost: 15 }, // Cargo's Drift haul brings more
  },
  // Other shop items. cost: $.
  shop: {
    slot3: { cost: 40 },       // a third menu slot (permits replace this in milestone 5)
    slot4: { cost: 150, needs: 'slot3' },
  },

  // ---- Botany (DESIGN.md §8) ------------------------------------------
  botany: {
    trays: [0, 80, 200, 450], // $ for each tray (the first is free with the bay), bought in the Bar's shop
    // New plants, bought with money in the Bar's shop, each after the one before (mint comes with the bay).
    plantCost: { basil: 100, berry: 180, chili: 250, tea: 300 },
    ch4Plants: ['puffball'],   // these need the launch tower restored (Chapter 4)
    fromCargo: { puffball: 'moving' }, // plants whose seeds only come in a Cargo contract's crates
    harvestTol: 0.1,           // relative timer error at which a harvest's accuracy reaches 0
    perfectErr: 0.02,          // within this, a perfect harvest
    growAnimSec: 3,            // a manual grow plays out in this many real seconds, whatever the timer
    gradeBase: 5,              // upgrading a plant from grade n to n + 1 costs gradeBase × gradeGrowth^n of that plant
    gradeGrowth: 1.3,
    gradeBenefit: 2,           // value × (1 + gradeBenefit × (n/24)^gradeCurve): n = 0 (no grade), 1 (α) … 24 (ω);
    gradeCurve: 0.8,           // ω makes produce dishes 3× as valuable; α adds about 16%, each grade a little less than the last
  },
  // Plants. yield: per harvest (a manual harvest adds up to as much again for accuracy); growSec: an
  // automated tray's cycle; harvester: $ for its auto-harvester. Harvest tasks (see botany.js):
  // rate [lo, hi, step] in rateUnit, start height h0 and harvest height in heightUnit.
  plants: {
    mint: { yield: 4, growSec: 30, harvester: 40, rate: [0.5, 3, 0.5], rateUnit: 'cm/s', h0: [2, 6, 1], height: [15, 40, 1], heightUnit: 'cm' },
    // Two readings (average velocity): it was `a` cm tall dt ago and `a + rise` cm now. dt in s or min.
    basil: { kind: 'avg', yield: 4, growSec: 40, harvester: 60, a: [2, 8, 1], rise: [3, 12, 1], dtSec: [10, 15, 20, 30], dtMin: [1, 2, 3],
      minChance: 0.4, more: [6, 25], height: [15, 45] },
    // Climbs a slanted trellis (Chapter 2, vector components): v along the vine, at an angle from the
    // floor or from upright; only the upward part counts. v in mm/s.
    berry: { kind: 'vine', yield: 4, growSec: 50, harvester: 80, v: [10, 40, 5], angle: [30, 40, 45, 50, 60, 70], uprightChance: 0.5,
      h0: [2, 6, 1], height: [18, 42, 1] },
    // Fertilized (Chapter 3, constant acceleration): h = h0 + v0·t + ½·a·t². fromRest: share of tags
    // that start from rest (then t = √(2Δh/a)). t: the harvest time in whole seconds, from which the
    // harvest height is worked out, so answers come out clean.
    chili: { kind: 'accel', yield: 4, growSec: 60, harvester: 120, v0: [0.5, 2, 0.5], a: [0.4, 2, 0.2], t: [3, 9], fromRest: 0.5,
      h0: [2, 5, 1], height: [15, 45] },
    // Growth graph (Chapter 3, reading x–t graphs): two straight pieces; the lamps change at the kink.
    // v1, v2 in cm/s; t1 (the kink) and the graph's end, in s.
    tea: { kind: 'graph', yield: 4, growSec: 70, harvester: 150, v1: [1, 4, 0.5], v2: [0.5, 4, 0.5], t1: [3, 8], span: [4, 10],
      h0: [2, 6, 1], height: [15, 45] },
    // Chapter 4 (projectiles): the pod fires seeds sideways from height h; they land after
    // t = √(2h ÷ g) whatever their sideways speed; or, given where they land, t = d ÷ v.
    puffball: { kind: 'pod', yield: 4, growSec: 90, harvester: 250, h: [20, 45, 1], g: [20, 120, 10], v: [5, 30, 5], distChance: 0.4, d: [10, 40, 1] },
  },

  // ---- Restoration (DESIGN.md §11) ------------------------------------
  restore: {
    // cost: $ to start; a step passes within passErr (relative). Each job tests what came before it.
    cargo: { cost: 25, passErr: 0.02, needs: 'fizz' },         // Chapter 1; the fuel is mixed by mass, so the Fizz (density) first
    hydroponics: { cost: 80, passErr: 0.02, needsTwist: 'drift' }, // Chapter 2: halfway through Cargo, once both Chapter 2 twists are met
    tower: { cost: 350, passErr: 0.02, needsPlant: 'tea' },     // Chapter 3: once every plant is growing (Tea is the last)
  },

  // ---- Cargo (DESIGN.md §9) --------------------------------------------
  cargo: {
    // The launch (Chapter 2): set the angle, measured from east toward north. km offsets.
    ship: { x: [150, 900, 10], y: [80, 800, 10] },
    relayLeg: [80, 450, 10],   // each leg of a relay route, per axis
    drift: [20, 140, 5],       // how far the station drifts during the flight, per axis
    launchTolDeg: 4,           // angle error at which a launch's accuracy reaches 0 (a miss still delivers)
    perfectDeg: 0.3,
    // Contracts (DESIGN.md §9.1): a fixed catalog of shipments, one per launch twist, each unlocked
    // like a recipe. The player picks which to fill. A harder contract has a harder launch, costs
    // more and brings things the easier ones don't. Chapter 2 contracts are bought with money in the
    // Bar shop; Chapter 4 ones (after the launch tower) with plants in the Hydroponics shop.
    //   cost.dishes: packed Bar dishes from the pantry, by recipe; `any` takes any dishes on top
    //   brings.stock: Bar ingredients; brings.mats: [lo, hi] parts, drawn from brings.kinds;
    //   brings.seeds: a plant this contract supplies (the first crate makes it yours);
    //   brings.produce: plants in every crate. All × the crate's rarity × the launch's accuracy.
    twists: {
      fixed: { ch: 2, cost: { money: 10, dishes: { any: 10 } },
        brings: { stock: { 'snack dough': 60, 'coffee concentrate': 40 }, mats: [3, 5], kinds: ['scrap', 'wire'] } },
      relay: { ch: 2, unlock: { money: 80 }, cost: { money: 20, dishes: { coffee: 12, any: 10 } },
        brings: { stock: { 'snack dough': 100, 'coffee concentrate': 80, 'soda syrup': 80 }, mats: [5, 8], kinds: ['scrap', 'wire', 'gears'] } },
      drift: { ch: 2, unlock: { money: 130 }, cost: { money: 40, dishes: { fizz: 15, any: 15 } },
        brings: { stock: { 'soda syrup': 120, 'tonic syrup': 60, 'coffee concentrate': 60 }, mats: [6, 10], kinds: ['wire', 'gears', 'circuits'] } },
      moving: { ch: 4, unlock: { plant: 'berry', n: 60 }, cost: { money: 150, plants: { berry: 30, basil: 20 }, dishes: { any: 20 } },
        brings: { seeds: 'puffball', produce: { puffball: 12 }, stock: { 'snack dough': 150, 'tonic syrup': 80 }, mats: [8, 12], kinds: ['gears', 'circuits'] } },
      current: { ch: 4, unlock: { plant: 'puffball', n: 40 }, cost: { money: 300, plants: { puffball: 20, tea: 20 }, dishes: { any: 30 } },
        brings: { stock: { 'soda syrup': 150, 'tonic syrup': 120, 'coffee concentrate': 120, 'snack dough': 150 }, mats: [8, 14], kinds: ['circuits', 'cells'] } },
    },
    moving: { u: [5, 30, 1], T: [8, 30, 1] },      // the ship's speed (km/s) and the flight time (s)
    current: { D: [300, 900, 10], v: [10, 25, 1], w: [2, 9, 1] }, // ship due east (km); package and station speeds (km/s)
    // The pantry: Bar dishes packed by idle machines, for contracts.
    pantryCap: 300,            // a machine stops packing its dish once the pantry holds this many
    // Autopilot launchers: Cargo's machines, one per twist, bought in the Bar shop. Calibrated by
    // calibrateRuns good hand launches; then they launch that twist's filled orders on their own.
    autopilot: { fixed: 80, relay: 200, drift: 400, moving: 1000, current: 2000 },
    // Crates. Rarity is a random roll; the grade of what went in (plants, and dishes made with
    // plants) tilts the odds toward rarer crates: weight × e^(gradeTilt × grade share × tier).
    // Each rarity multiplies the contents.
    rarity: [
      { w: 60, mult: 1 },      // common
      { w: 28, mult: 1.5 },    // uncommon
      { w: 10, mult: 2.2 },    // rare
      { w: 2, mult: 3.5 },     // epic
    ],
    gradeTilt: 2.5,            // at ω, epic is e^7.5 ≈ 1800× likelier relative to common than ungraded
    accFloor: 0.6,             // a wide launch still brings this share of the crate; a perfect one, all of it
  },
  // Cargo's shop (materials): mechanical upgrades that make other departments better (DESIGN.md §9.1).
  cargoShop: {
    servos: { cost: { scrap: 8, gears: 4 }, machineSpeed: 0.8 },   // Bar machines take this × as long per order
    coldtap: { cost: { wire: 6, circuits: 2 }, qualityFloor: 0.15 }, // + to the machine quality floor
    foil: { cost: { scrap: 6, wire: 6 }, growSpeed: 0.8 },          // auto-harvested trays grow this × as long
    hopper: { cost: { gears: 6, circuits: 2 }, autoYield: 1 },      // + plants per automatic harvest
    cryo: { cost: { cells: 6, circuits: 6 }, crateStock: 1.5 },     // crates bring this × the Bar ingredients
  },

  // ---- The Lawyer's office (DESIGN.md §10) -----------------------------
  // Opens when the first crisis is resolved (its lawsuit is the first case). Cases are short quizzes
  // on mini concepts; winning pays permits, which buy "more" of things in every department.
  office: {
    firstCaseSec: 30,          // game seconds after opening before the docket's first ordinary case
    caseSec: [300, 600],       // then a new case every this many seconds (random), also while away...
    docketMax: 3,              // ...while the docket holds fewer than this many ordinary cases
    passErr: 0.02,             // a numeric answer within this relative error wins
    fermiLog: 1,               // a Fermi estimate wins within this many orders of magnitude (×10)
    oomLog: 0.5,               // an order-of-magnitude answer wins within this (the nearest power of ten)
    settleFrac: 0.5,           // settling a lost case pays this share of its reward, and closes it
    precedentWins: 3,          // cases of one type won by hand to set a precedent (the office's automation)
    cabinetSec: 900,           // each standing precedent's filing cabinet makes one permit every this many seconds
    overturnGapSec: [1500, 3000], // "Precedent overturned!" (the office's crisis), once a precedent stands
    // Which case types are on the docket: Chapter 1 from the start, then each chapter once the
    // department that teaches it is open (2: Cargo, 3: Hydroponics, 4: the launch tower).
    types: {
      sigfigs: { ch: 1, diff: 1 }, uncertainty: { ch: 1, diff: 1 }, dimensional: { ch: 1, diff: 1 },
      oom: { ch: 1, diff: 1 }, fermi: { ch: 1, diff: 1 },
      displacement: { ch: 2, diff: 2 }, speeding: { ch: 3, diff: 2 }, frames: { ch: 4, diff: 2 },
    },
    restoreTypes: ['uncertainty', 'sigfigs'], // mandatory restoration permits: approachable cases only (§10.9)
    // Where cases come from, how often (w), and what winning pays. A lawsuit (from a crisis) is a
    // cross-examination of `questions` questions. Crew defences pay a Courier crate; patents and
    // health inspections pay a waiver (a timed boost).
    sources: {
      claim: { w: 3, reward: { permits: 1 } },
      crew: { w: 1.5, needs: 'cargo', reward: { permits: 1, crate: 'fixed' } },
      patent: { w: 1, needs: 'botany', reward: { permits: 1, waiver: 'safety' } },
      inspection: { w: 1, reward: { permits: 1, waiver: 'health' } },
      lawsuit: { w: 0, questions: 2, reward: { permits: 3 } },
      appeal: { w: 0, reward: { permits: 1 } },
      restore: { w: 0, reward: {} },
    },
    waivers: {
      health: { sec: 600, pass: 0.6 },       // customers accept a pour down to this accuracy
      safety: { sec: 600, machineSpeed: 0.8 }, // Bar machines take this × as long per order
    },
  },
  // The Lawyer's shop (permits): "more" of things in every department (DESIGN.md §10.5).
  officeShop: {
    seat4: { permits: 2, seats: 1 },                      // a fourth seat at the counter
    concourse: { permits: 3, arrive: 0.85 },              // a busier concourse: customers arrive this × as far apart
    slot5: { permits: 4, slots: 1, needs: 'slot4' },      // a fifth menu slot (after the Bar's own two)
    seat5: { permits: 6, seats: 1, needs: 'seat4' },
    tray: { permits: 5, trays: 1, dept: 'botany' },       // a hydroponics tray beyond the Bar shop's
    rail2: { permits: 8, crates: 2, dept: 'cargo' },      // a second launch rail: every launch brings two crates
    concourse2: { permits: 10, arrive: 0.85, needs: 'concourse' },
    slot6: { permits: 12, slots: 1, needs: 'slot5' },
  },

  // ---- Crises (DESIGN.md §6.3, CRISES.md) -----------------------------
  crisis: {
    firstAfterSec: 120,        // game seconds of having a calibrated machine before the first crisis
    gapSec: [180, 360],        // then a random gap in this range...
    gapGrowth: 1.5,            // ...that grows by this factor after each crisis
    firmwareSpeedup: 0.85,     // Firmware Update reward: that machine's period × this
    puristTipMult: 8,          // The Purist pays this many drinks' worth on top
    sampleML: [40, 80, 5],     // Firmware Update: each calibration sample's size (drinks, mL)...
    sampleCM: [10, 50, 1],     // ...(breadsticks, cm)...
    sampleSide: [12, 35, 1],   // ...(pizzas, side in cm)
    puristFlOz: [1, 4, 0.5],   // The Purist: each line, in fl oz (one-line drinks get twice this)
  },

  // ---- Answer grading -----------------------------------------------
  grading: {
    perfectThreshold: 0.02,    // relative error ≤ 2% counts as "perfect"
    nearZeroAbs: 1e-6,         // answers with |answer| below this are graded by absolute error
    perfectFracNonRel: 0.1,    // angle/abs/log answers: perfect if error ≤ tol × this
  },

  // ---- Problem generators -------------------------------------------
  problems: {
    tol: {                     // relative error at which accuracy reaches 0
      volume: 0.15,
      density: 0.15,
      length: 0.12,
      rate: 0.25,
      uncertainty: 0.1,
    },
    fermiAccuracyScale: 1.0,   // Fermi: accuracy = clamp(1 − |log10(guess/ref)| / this)
    scaleUnc: [[30, 1], [100, 2], [Infinity, 5]], // a scale's ± (g) for readings up to that many g
  },

  // ---- The balance test (DESIGN.md §3, §15; tests/balance/) ----------------
  // A simulated player plays the real rules. Times are seconds of the player's attention.
  sim: {
    act: {
      serveBase: 8, servePerLine: 7, // making a counter order by hand: reading + holding the pour
      crisis: 25,
      examStep: 110, examMiss: 50,  // one repair-job word problem; reading the worked solution after a miss
      harvest: 30, launch: 35,      // working out a harvest timer / a launch angle (plus their animations)
      fill: 3, buy: 2, idle: 1,
      case: 60,                     // one Lawyer's office question: reading the case file + working it out
    },
    // Player profiles. think: multiplies every working-out time. pour/harvest: relative error (sd);
    // launchDeg: angle error (sd); blunder: chance of a badly wrong answer; exam: chance a step passes; cases: chance an office answer wins.
    profiles: {
      strong: { think: 0.7, pour: 0.02, harvest: 0.02, launchDeg: 0.4, blunder: 0.03, exam: 0.9, cases: 0.9 },
      average: { think: 1, pour: 0.04, harvest: 0.04, launchDeg: 1, blunder: 0.08, exam: 0.7, cases: 0.75 },
      struggling: { think: 1.5, pour: 0.07, harvest: 0.07, launchDeg: 2, blunder: 0.15, exam: 0.45, cases: 0.55 },
    },
    // Session shapes: continuous active play, or on/off (minutes away are offline catch-up).
    sessions: { active: null, casual: { on: 20 * 60, off: 60 * 60 } },
    maxSec: 8 * 3600,        // give up after this much active play
    // Target windows in active minutes for the average player playing continuously (DESIGN.md §3.3,
    // placeholder numbers until the owner sets them). Each stage ≈ 1.3–1.5 × the one before.
    targets: {
      // Revised 2026-12-05 (Proposed): each repair exam is 4–6 worked word problems, about 10–20
      // active minutes for an average player, so the first windows can't be shorter than that.
      cargo: [15, 30],        // the opening: Bar → the cargo hold (about 10 of it is the exam)
      hydroponics: [45, 80],  // stage 1: halfway through Cargo, the bay
      tower: [90, 160],       // stage 2: every plant growing, the launch tower (Chapter 4)
      everything: [120, 200], // stage 3: every recipe, plant and launch contract so far
    },
    // Reserved for the Lawyer's office (Milestone 7): active minutes it may add before 'tower'.
    lawyerBudget: 15,
  },
};
