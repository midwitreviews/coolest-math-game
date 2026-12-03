// Every tunable number in Force Station lives here. The owner tunes the game by editing
// this file only. Times are in milliseconds unless the name says otherwise.

const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const B = {
  time: { SEC, MIN, HOUR, DAY },

  // ---- Content (SPEC §1.1) ---------------------------------------------------
  content: {
    maxChapter: 1,             // chapters above this are shelved: no tabs, bosses, items, loot, debug, offline sim
  },

  // ---- Core loop -------------------------------------------------------------
  loop: {
    logicTickMs: 1 * SEC,      // 1 s logic tick
    autosaveMs: 10 * SEC,      // autosave cadence
    offlineCapMs: 8 * HOUR,    // offline catch-up cap
    offlineSummaryMinMs: 1 * MIN, // only show "while you were away" after this long
    logMaxLines: 200,
    toastMs: 4 * SEC,
    cassieIdleChance: 1 / 600, // per logic tick: CASSIE posts an idle remark (~every 10 min)
  },

  // ---- Stats (SPEC §2.1) ------------------------------------------------------
  stats: {
    // Force = Mass × Accel; Mass = (base + food Mass) × (1 + Σ gear Mass %); Accel = base + Σ recipe bonuses
    baseMass: 60,              // kg
    baseAccel: 1.0,            // m/s²
    exoticMassEach: 5,         // kg per absorbed exotic matter (shelved chapter 2 Refinery; not in the formula)
  },

  // ---- Gear (SPEC §4.5) -------------------------------------------------------
  gear: {
    maxStars: 5,               // duplicates raise an owned item's stars up to this
    starStep: 0.125,           // each star above ★1 adds this fraction of the base effect
  },

  // ---- Grading (SPEC §2.2) ----------------------------------------------------
  grading: {
    perfectThreshold: 0.02,    // e ≤ 2% is "perfect"
    nearZeroAbs: 1e-6,
    perfectFracNonRel: 0.1,    // angle/abs/log answers: perfect if e ≤ tol × this         // answers with |ans| below this use absolute error
  },

  // ---- Bosses (SPEC §2.3) -----------------------------------------------------
  boss: {
    tolerance: 0.01,           // 1% relative
    angleTolDeg: 1.0,          // absolute tolerance for angle answers
    absTol: 0.01,              // absolute tolerance for exponent-type answers
    fermiFactor: 2,            // fermi boss: within ×2 of reference
    minHits: 3,                // damage per hit is capped at HP_max / minHits; there is no floor
    difficulty: 2,             // generator difficulty for regular bosses
    certDifficulty: 3,         // generator difficulty for certification bosses
    precision: [               // from 1.6 onward (best matching row applies)
      { within: 0.001, mult: 1.5 },
      { within: 0.005, mult: 1.2 },
    ],
  },

  // ---- Mastery (SPEC §2.4) ----------------------------------------------------
  mastery: {
    window: 20,
    ranks: [ // rank index = position + 1
      { minSolves: 5, meanAcc: 0.50, speed: null },
      { minSolves: 10, meanAcc: 0.70, speed: null },
      { minSolves: 15, meanAcc: 0.80, speed: null },
      { minSolves: 20, meanAcc: 0.88, speed: 1.0 }, // median ≤ 1.0 × par
      { minSolves: 20, meanAcc: 0.95, speed: 0.7 }, // median ≤ 0.7 × par
    ],
    blueprintRank: 3,
  },

  // ---- Job levels (SPEC §2.5) -------------------------------------------------
  jobs: {
    maxLevel: 50,
    xpScale: 0.4,              // RuneScape curve × this
    automatedXpMult: 0.25,
    // difficulty by job level: [minLevel, difficulty]
    difficultyByLevel: [[1, 1], [5, 2], [12, 3]],
  },

  // ---- Concept checks (SPEC §2.8) ---------------------------------------------
  concepts: {
    chancePerRound: 0.04,
    buffMult: 0.10,            // +10% output for that job
    buffMs: 10 * MIN,
  },

  // ---- Bar (SPEC §4.1) --------------------------------------------------------
  bar: {
    recipePoints: 10,          // points to fill a recipe's Accel bonus (SPEC §4.1.5); a serve adds its quality
    pourRate: 25,              // mL/s
    trickleRate: 4,            // mL/s
    gaugeMaxML: 300,
    tol: 0.15,
    tipQuality: 0.9,
    tipFrac: 0.25,             // tip = price × this
    goodQuality: 0.7,          // a drink this good counts as "served well" for order weighting
    goldenJiggerChance: 1 / 400, // per perfect drink
    cheatSheetTipChance: 0.08, // per perfect drink: the customer tips a Cheat Sheet
    rubberGlovesTolMult: 1.05,
    goldenJiggerTolMult: 1.25, // all ch1 minigames
    // Order complexity tiers. Orders arrive at random; see `weights`.
    // ings: [min, max] ingredients; dense: [min, max] of them given by mass (density);
    // diff: generator difficulty (unit pool: 1 mL/cL/L, 2 + fl oz, 3 + cup/tbsp/tsp);
    // boss: unlock flag also needed; price: $ for a quality-1 drink.
    tiers: [
      { level: 1, ings: [1, 1], dense: [0, 0], diff: 1, price: 4, xp: 6 },
      { level: 1, ings: [2, 2], dense: [0, 0], diff: 1, price: 8, xp: 10 },
      { level: 3, ings: [2, 3], dense: [1, 1], diff: 1, price: 13, xp: 14 },
      { level: 5, ings: [3, 3], dense: [1, 1], diff: 2, price: 20, xp: 20, boss: 'barTier2' },
      { level: 8, ings: [3, 4], dense: [1, 1], diff: 2, price: 26, xp: 25, boss: 'barTier2' },
      { level: 12, ings: [3, 4], dense: [1, 2], diff: 3, price: 34, xp: 32, boss: 'barTier2' },
      { level: 15, ings: [4, 4], dense: [2, 2], diff: 3, price: 45, xp: 40, boss: 'barTier2' },
    ],
    // Order weighting: a tier's weight ramps from minWeight to 1 as you serve good drinks of the
    // tier below (rampServes), and fades toward fadeFloor as you serve the tier above (fadeServes).
    weights: { minWeight: 0.15, rampServes: 6, fadeServes: 15, fadeFloor: 0.1 },
    liquidML: [15, 120],       // target mL range for a liquid ingredient
    denseML: [8, 40],          // target mL range for an ingredient given by mass
  },

  // ---- Snack Extruder (SPEC §4.2) ---------------------------------------------
  extruder: {
    tol: 0.12,
    startSpeed: 4,             // cm/s when the hold starts
    accel: 6,                  // cm/s² while held
    rulerMaxCm: 120,
    xpPerSnack: 12,            // × accuracy × (1 + 0.5 × (difficulty − 1))
    tipQuality: 0.9,
    tipFrac: 0.25,
  },

  // ---- Quartermaster (SPEC §4.3) ----------------------------------------------
  fermi: {
    perfect: 0.15, good: 0.5, partial: 1.0, // |log10(guess/ref)| thresholds
    cratesPerfect: 2, cratesGood: 1, partialCrateChance: 0.3,
    spacebucks: { perfect: 25, good: 12, partial: 5, miss: 0 },
    xp: { perfect: 40, good: 25, partial: 12, miss: 4 },
    maxPerHour: 10,
    accuracyScale: 1.0,        // accuracy = clamp(1 − score / this) for mastery
  },

  // ---- Hydroponics (SPEC §4.4) ------------------------------------------------
  hydro: {
    trays: 4,
    extraTraysLevel: 10,
    extraTrays: 2,
    yieldBands: [              // by relative error, first match wins; seeds = [min, max] returned
      { maxErr: 0.02, mult: 1.5, seeds: [1, 2], label: 'perfect' },
      { maxErr: 0.10, mult: 1.0, seeds: [1, 2], label: 'good' },
      { maxErr: 0.25, mult: 0.6, seeds: [1, 1], label: 'early/late' },
      { maxErr: Infinity, mult: 0, seeds: [0, 0], label: 'withered' },   // nothing at all
    ],
    maxGrowFactor: 3,          // entered grow time may be at most this × the true time
    tol: 0.25,                 // accuracy tolerance for mastery
    perfectBonusSeedChance: 0.15,
    mutantSeedChance: 0.05,    // on perfect Starfruit harvest
    growJitter: 0.2,           // ± fraction around the crop's grow time
    tier2Level: 8,             // crops at/above this need the 1.3c boss
    autoAccuracy: 0.9,         // Hydro-Timer harvest accuracy
  },

  // ---- Refinery (SPEC §4.5) ---------------------------------------------------
  refinery: {
    pourDoubleAt: 0.9,         // Precision Pour accuracy that doubles output
    pourTol: 0.10,
    hardHatSpeed: 0.10,
    xpPerBatch: 10,
    secondQueueLevel: 10,      // Refinery level for 2nd fabricator queue
  },

  // ---- Turret (SPEC §5.1) -----------------------------------------------------
  turret: {
    asteroidsPerWave: 5,
    lifetimeMs: 20 * SEC,
    fieldRadius: 500,          // m, half-width of the grid
    minDist: 120,
    rockRadius: [12, 40],      // m
    tolDeg: 8,                 // mastery accuracy tolerance (degrees)
    rangeTol: 0.05,            // range focus within 5% doubles ore
    fastHitMs: 6 * SEC,        // hit within this of spawn → time bonus
    fastHitBonus: 1,           // +1 ore
    oreBase: 1,
    xpPerHit: 8, xpPerMiss: 1,
    deepDriftSpeed: 6,         // m/s while targeted in Deep Field
    cometHeartChance: 1 / 300,
    shieldTol: 0.05,
    shieldCoolant: 1,
    shieldCrateChance: 0.08,
    shieldXp: 12,
    visorWindowMult: 1.10,
    miningLaserOre: 0.15,
  },

  // ---- Fabricator (SPEC §5.2) -------------------------------------------------
  fabricator: { craftMsDefault: 20 * SEC, xpPerCraft: 8 },

  // ---- Pod Courier (SPEC §6.1, §6.2) ------------------------------------------
  pod: {
    tolA: 0.10, tolB: 0.10, tolC: 0.05, tolD: 0.05, tolDrop: 0.10,
    payA: 20, payB: 35, payC: 12, payD: 25, payDrop: 60, // § at accuracy 1, × engine tier pay
    engineTierPay: [1, 1.6, 2.5],
    xp: { A: 14, B: 20, C: 8, D: 16, drop: 30 },
    crateChance: 0.04,
    dropCrateChance: 0.05,
    animMs: 3 * SEC,           // a run's animation length (scaled)
  },

  // ---- Economy (SPEC §7) ------------------------------------------------------
  economy: {
    sellDropPerUnit: 0.02,     // each unit sold drops price 2%
    sellFloor: 0.5,
    sellRecoverPerMin: 0.01,
    buyMarkup: 1.0,
  },

  // ---- Automation (SPEC §2.6) -------------------------------------------------
  automation: {
    rankBase: 0.6, rankStep: 0.08, rankFrom: 3,
    manualRewardMult: 0.2,
    manualXpMult: 0.5,
    overclock: { streak: 5, minAcc: 0.8, bonus: 0.05, durMs: 60 * MIN, maxStacks: 5 },
    jamIntervals: [1 * DAY, 3 * DAY, 7 * DAY, 14 * DAY],
    jamPayoutMult: 8,
    jamRareRolls: 3,
    autoQuality: 0.8,          // Auto-Dispenser / Auto-Extruder quality
    slotsByCard: { id_assistant: 1, id_technician: 2, id_engineer: 3, id_quartermaster: 4 },
  },

  // ---- Incidents (SPEC §6.4) --------------------------------------------------
  incidents: {
    chancePerHour: 0.15,
    visibleMs: 45 * MIN,
    hpMult: 2,
    lootRolls: 3,
  },

  // ---- Cheat sheet ------------------------------------------------------------
  cheatSheet: { },
};

// Module base rates (actions per minute) and their job.
B.modules = {
  mod_auto_dispenser: { baseRate: 2, job: 'bar', type: 'unit-volume' },
  mod_auto_extruder: { baseRate: 2, job: 'kitchen', type: 'unit-length' },
  mod_hydro_timer: { baseRate: 1, job: 'hydro', type: 'unit-rate' },
  mod_targeting: { baseRate: 4, job: 'turret', type: 'vec-angle' },
  mod_autopilot: { baseRate: 1.5, job: 'courier', type: 'kinematics' },
};

// Boss HP (N). Certification bosses list HP per phase.
B.bossHP = {
  'b1.3a': 325, 'b1.3b': 400, 'b1.3c': 450, 'b1.4': 500, 'b1.5': 600, 'b1.6': 700,
  'cert1': 650,                // per phase
  'b2.2a': 400, 'b2.2b': 460, 'b2.3': 520, 'b2.4': 580, 'cert2': 650,
  'b3.1': 750, 'b3.2': 850, 'b3.4': 950, 'b3.5': 1050, 'b3.6': 1150, 'cert3': 1250,
};

// Bosses that wait for practice (SPEC §2.3, §4.6): the boss appears once the job level is reached.
B.bossRequires = {
  'b1.3b': { job: 'bar', level: 4 },
  'b1.3c': { job: 'hydro', level: 3 },
  'b1.5': { job: 'shipping', level: 2 },
};

// Drink recipes (SPEC §4.1.6). accel: full Accel bonus (m/s²) once the recipe is filled; price: $ per serve.
// lock: unlock flag also needed; rare: unlocked by receiving `rareItem` from a contract.
B.recipes = {
  wheat_beer: { level: 1, accel: 0.02, price: 4, ingredients: ['wheat', 'water'] },
  margarita: { level: 2, accel: 0.03, price: 7, ingredients: ['lime', 'ice', 'water'] },
  berry_smash: { level: 4, accel: 0.04, price: 10, ingredients: ['berries', 'lime', 'ice'] },
  sugar_rush: { level: 6, lock: 'greenhouse', accel: 0.04, price: 13, ingredients: ['sugarcane', 'lime', 'water'] },
  irish_coffee: { level: 8, accel: 0.05, price: 18, ingredients: ['coffee_beans', 'sugarcane', 'whiskey_essence'] },
  starfruit_sling: { level: 10, accel: 0.06, price: 25, ingredients: ['starfruit', 'vacuum_vanilla', 'ice'] },
  comet_cooler: { rare: 'comet_ice', accel: 0.06, price: 30, ingredients: ['comet_ice', 'lime', 'ice'] },
  nebula_nectar: { rare: 'nebula_syrup', accel: 0.07, price: 35, ingredients: ['nebula_syrup', 'berries', 'water'] },
  void_float: { rare: 'vacuum_vanilla', rareCount: 2, lock: 'tourists', accel: 0.07, price: 35, ingredients: ['vacuum_vanilla', 'vacuum_vanilla', 'ice'] },
};

// Item prices: buy (shop) and base sell value.
B.prices = {
  lime: { sell: 3 }, wheat: { sell: 3 }, berries: { sell: 5 }, coffee_beans: { sell: 8 },
  starfruit: { sell: 12 }, mutant_starfruit: { sell: 60 }, gravmelon: { sell: 45 },
  seed_lime: { buy: 3, sell: 1 }, seed_wheat: { buy: 3, sell: 1 }, seed_berries: { buy: 6, sell: 2 },
  seed_coffee: { buy: 10, sell: 3 }, seed_starfruit: { buy: 16, sell: 5 },
  seed_mutant_starfruit: { sell: 40 }, seed_gravmelon: { buy: 40, sell: 10 },
  cheat_sheet: { sell: 10 },
  rubber_gloves: { buy: 60, sell: 20 }, work_boots: { buy: 120, sell: 40 }, oxygen_tank: { buy: 90, sell: 30 },
  salvage_crate: { sell: 15 },
  iron_ore: { sell: 2 }, copper_ore: { sell: 3 }, silicate: { sell: 2 }, ice: { sell: 3 },
  gold_ore: { sell: 8 }, exotic_matter: { sell: 50 },
  iron_ingot: { sell: 8 }, copper_wire: { sell: 6 }, glass: { sell: 8 }, coolant: { sell: 7 },
  gold_leaf: { sell: 30 },
  plating: { sell: 18 }, circuit: { sell: 25 }, fuel_cell: { sell: 25 },
};

// Crops (SPEC §4.4). growMin: real minutes; yield: produce per harvest at ×1.0.
B.crops = {
  lime: { level: 1, growMin: 3, yield: 3, xp: 15 },
  wheat: { level: 1, growMin: 4, yield: 3, xp: 18 },
  berries: { level: 4, growMin: 6, yield: 3, xp: 25 },
  coffee: { level: 8, growMin: 10, yield: 3, xp: 40 },
  starfruit: { level: 12, growMin: 15, yield: 2, xp: 60 },
  mutant_starfruit: { level: 12, growMin: 15, yield: 1, xp: 90 },
  gravmelon: { level: 1, growMin: 12, yield: 1, xp: 80, advanced: true },
};

// Snacks (SPEC §4.2): length range (cm), Kitchen level needed, $ for a perfect snack.
// Orders arrive at random from the unlocked snacks. The Gravmelon Tart needs the 3.6 boss.
B.snacks = {
  pretzel: { cm: [20, 45], level: 1, price: 5 },
  hotdog: { cm: [15, 40], level: 1, price: 7 },
  sandwich: { cm: [20, 80], level: 4, price: 10 },
  sub: { cm: [40, 100], level: 8, price: 15 },
  gravmelon_tart: { cm: [10, 30], level: 1, price: 40, unlock: 'advancedCrops' },
};

// Refinery recipes (SPEC §4.5).
B.refinery.recipes = {
  iron: { input: 'iron_ore', inQty: 3, output: 'iron_ingot', outQty: 1, ms: 20 * SEC, rho: 7.87, label: 'molten iron' },
  copper: { input: 'copper_ore', inQty: 3, output: 'copper_wire', outQty: 2, ms: 20 * SEC, rho: 8.96, label: 'molten copper' },
  glass: { input: 'silicate', inQty: 4, output: 'glass', outQty: 1, ms: 25 * SEC, rho: 2.5, label: 'molten glass' },
  coolant: { input: 'ice', inQty: 2, output: 'coolant', outQty: 1, ms: 15 * SEC, rho: 1.0, label: 'meltwater' },
  gold: { input: 'gold_ore', inQty: 3, output: 'gold_leaf', outQty: 1, ms: 40 * SEC, rho: 19.3, label: 'molten gold' },
};

// Asteroid fields (SPEC §5.1).
B.fields = {
  near: { name: 'Near Belt', engine: 1, ore: { iron_ore: 70, silicate: 25, copper_ore: 5 } },
  ice: { name: 'Ice Ring', engine: 2, ore: { copper_ore: 35, ice: 35, iron_ore: 20, gold_ore: 8, exotic_matter: 2 } },
  deep: { name: 'Deep Field', engine: 3, ore: { gold_ore: 30, copper_ore: 25, ice: 20, exotic_matter: 10, iron_ore: 15 }, drift: true },
};

// Pod engines (SPEC §6.1).
B.engines = {
  engine_mk1: { tier: 1, v: 20, a: 2 },
  engine_mk2: { tier: 2, v: 60, a: 6 },
  engine_mk3: { tier: 3, v: 150, a: 15 },
};

// Loot tables: weights. Entries: [itemId | '§', weight, min, max].
B.loot = {
  salvage_crate: [
    ['§', 30, 20, 80],
    ['iron_ore', 12, 2, 6], ['copper_ore', 8, 2, 5], ['silicate', 8, 2, 6], ['ice', 6, 2, 4],
    ['seed_lime', 6, 1, 3], ['seed_wheat', 6, 1, 3], ['seed_berries', 5, 1, 2], ['seed_coffee', 3, 1, 2],
    ['seed_starfruit', 2, 1, 1],
    ['iron_ingot', 4, 1, 2], ['copper_wire', 3, 1, 2],
    ['bp_eva_suit', 2, 1, 1], ['bp_chefs_apron', 2, 1, 1], ['bp_mag_boots', 2, 1, 1],
    ['chefs_apron', 1, 1, 1],
  ],
  boss_bonus: [
    ['§', 40, 30, 120], ['salvage_crate', 30, 1, 1], ['cheat_sheet', 10, 1, 1],
    ['iron_ingot', 10, 1, 3], ['copper_wire', 10, 1, 3],
  ],
  rare_roll: [ // jam payouts and incidents
    ['salvage_crate', 50, 1, 2], ['§', 30, 50, 150], ['exotic_matter', 8, 1, 1],
    ['gold_leaf', 8, 1, 1], ['cheat_sheet', 4, 1, 1],
  ],
  incident: [
    ['salvage_crate', 40, 1, 3], ['§', 30, 100, 300], ['exotic_matter', 15, 1, 2],
    ['gold_leaf', 10, 1, 2], ['lucky_dice', 5, 1, 1],
  ],
};

// Fabricator recipes: inputs, craft time.
B.fabRecipes = {
  plating: { in: { iron_ingot: 2 }, out: 1, ms: 10 * SEC, group: 'Components' },
  circuit: { in: { copper_wire: 2, glass: 1 }, out: 1, ms: 15 * SEC, group: 'Components' },
  fuel_cell: { in: { coolant: 2, copper_wire: 1 }, out: 1, ms: 15 * SEC, group: 'Components' },
  hard_hat: { in: { iron_ingot: 3 }, out: 1, ms: 20 * SEC, group: 'Gear' },
  mag_boots: { in: { iron_ingot: 4, copper_wire: 2, circuit: 1 }, out: 1, ms: 30 * SEC, group: 'Gear', bp: 'bp_mag_boots' },
  mining_laser: { in: { iron_ingot: 3, circuit: 2 }, out: 1, ms: 30 * SEC, group: 'Gear', bp: 'bp_mining_laser' },
  welding_visor: { in: { glass: 2, iron_ingot: 2 }, out: 1, ms: 25 * SEC, group: 'Gear', bp: 'bp_welding_visor' },
  eva_suit: { in: { plating: 4, glass: 2 }, out: 1, ms: 40 * SEC, group: 'Gear', bp: 'bp_eva_suit' },
  jetpack: { in: { iron_ingot: 6, copper_wire: 3, circuit: 2, fuel_cell: 2 }, out: 1, ms: 45 * SEC, group: 'Gear', bp: 'bp_jetpack' },
  chefs_apron: { in: { glass: 1, copper_wire: 1 }, out: 1, ms: 20 * SEC, group: 'Gear', bp: 'bp_chefs_apron' },
  mod_auto_dispenser: { in: { iron_ingot: 2, circuit: 1 }, out: 1, ms: 30 * SEC, group: 'Automation', bp: 'bp_mod_auto_dispenser' },
  mod_auto_extruder: { in: { iron_ingot: 2, circuit: 1 }, out: 1, ms: 30 * SEC, group: 'Automation', bp: 'bp_mod_auto_extruder' },
  mod_hydro_timer: { in: { circuit: 1, glass: 2 }, out: 1, ms: 30 * SEC, group: 'Automation', bp: 'bp_mod_hydro_timer' },
  mod_targeting: { in: { circuit: 2, plating: 2 }, out: 1, ms: 40 * SEC, group: 'Automation', bp: 'bp_mod_targeting' },
  mod_autopilot: { in: { circuit: 3, plating: 2, fuel_cell: 1 }, out: 1, ms: 45 * SEC, group: 'Automation', bp: 'bp_mod_autopilot' },
  engine_mk2: { in: { plating: 4, circuit: 2, fuel_cell: 1 }, out: 1, ms: 45 * SEC, group: 'Pod' },
  engine_mk3: { in: { plating: 6, circuit: 4, fuel_cell: 3, gold_leaf: 2 }, out: 1, ms: 60 * SEC, group: 'Pod' },
};

// Cargo Shop stock: tier 1 at start, tier 2 after boss 1.5.
B.shop = {
  tier1: ['seed_lime', 'seed_wheat', 'seed_berries', 'rubber_gloves', 'work_boots', 'oxygen_tank'],
  tier2: ['seed_coffee', 'seed_starfruit', 'salvage_crate_buy'],
  crateBuyPrice: 120,
  gravmelonSeedAfter: 'b3.6',
};

// Starting state.
B.start = {
  spacebucks: 20,
  inv: { wheat: 5, seed_wheat: 3 },
  equip: { suit: 'grey_jumpsuit' },
  firstCrop: 'wheat',
  firstGrowMin: 1,             // the pre-planted tray's grow time (its answer is filled in by CASSIE)
};
