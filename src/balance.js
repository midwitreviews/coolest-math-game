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
    levelBannerMs: 5000,       // level-up banner stays this long (click to dismiss)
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
    // Chapter 1 jobs (SPEC §2.5): levels 1–10, xpTables[job][L − 1] = total XP needed for level L.
    // Tuned so early levels take ~3–5 min and Lv 10 takes ~1.5–2 h of play overall.
    xpTables: {
      bar: [0, 25, 60, 110, 180, 270, 390, 540, 720, 950],
      hydro: [0, 35, 85, 160, 260, 390, 550, 750, 1000, 1300],
      shipping: [0, 50, 120, 210, 320, 450, 600, 780, 1000, 1250],
    },
    // shelved chapter 2–3 jobs keep the old curve
    maxLevel: 50,
    xpScale: 0.4,              // RuneScape curve × this
    automatedXpMult: 0.25,
    // generator difficulty by job level: [minLevel, difficulty]
    difficultyByLevel: [[1, 1], [4, 2], [8, 3]],
  },

  // ---- Roadmaps (SPEC §2.5, §4.1.7, §4.2.1, §4.3.3) ------------------------------
  // Starters given when a node unlocks (SPEC §2.5).
  starter: { seeds: 3, supplies: 3 },

  // ---- Concept checks (SPEC §2.8) ---------------------------------------------
  concepts: {
    chancePerRound: 0.04,
    xp: 25,                    // job XP for a right answer (SPEC §2.8)
    buffMult: 0.10,            // +10% output for that job
    buffMs: 10 * MIN,
  },

  // ---- Bar (SPEC §4.1): drinks and snacks, one job -----------------------------
  bar: {
    recipePoints: 5,           // points to fill a recipe's Accel bonus (SPEC §4.1.5); a serve adds its quality
    // seats and customers
    seatsAtLevel: { 1: 1, 3: 2, 7: 3 }, // Bar level → seats (highest reached applies)
    substitutes: { starfruit: ['mutant_starfruit'] }, // used when the real ingredient runs out
    arrivalSec: 40,            // an empty seat fills with a new customer every this many seconds (also offline)
    touristChance: 0.25,       // after the 1.3b boss: share of drink customers who are Earth tourists (US units)
    touristTipMult: 2,
    regularsLevel: 9,          // Bar level: 1 in 5 customers is a Regular who tips double
    regularChance: 0.2,
    regularTipMult: 2,
    snackShare: 0.4,           // once snacks are unlocked: chance a customer orders a snack (else a drink)
    // the pour
    pourRate: 25,              // mL/s
    trickleRate: 4,            // mL/s
    glassMl: 300,              // glass capacity; pouring stops at the brim
    glassFill: 0.85,           // a recipe's target volumes sum to at most this fraction of the glass
    tol: 0.15,
    // rewards and streak
    tipQuality: 0.9,
    tipFrac: 0.25,             // tip = price × this (× tourist/regular multipliers)
    streakQuality: 0.7,        // serves at or above this extend the streak and fill recipe bonuses
    streakStep: 0.05,
    streakCap: 1.25,
    streakCapHigh: 1.5,        // from streakCapLevel
    streakCapLevel: 5,
    cheatSheetTipChance: 0.08, // per perfect drink: the customer tips a Cheat Sheet
    rubberGlovesTolMult: 1.05,
    goldenJiggerTolMult: 1.25,
    xpPerServe: 10,            // base XP for a quality-1 serve (× recipe xpMult)
    // shelved first-build tiers: still read by the chapter 2 Auto-Dispenser
    tiers: [{ level: 1, ings: [1, 1], dense: [0, 0], diff: 1, price: 4, xp: 6 }],
  },

  // ---- Storage (SPEC §2.6) -----------------------------------------------------
  storage: {
    shelfBase: 10,             // starting cap per Bar ingredient
    shelvingStep: 5,           // each Shelving bought adds this to every cap
    shelvingPrice: 40,         // × 1.5^n
    shelvingGrowth: 1.5,
    holdBase: 40,              // Cargo hold total capacity (produce overflow; export only)
    // roadmap shelf bonuses (SPEC §4.1.7 Bar Lv 4; §4.2.1 Hydroponics Lv 9, produce only)
    roadmapBonuses: [{ job: 'bar', level: 4, add: 5 }, { job: 'hydro', level: 9, add: 5, types: ['produce'] }],
    holdBonuses: [{ job: 'shipping', level: 7, mult: 1.5 }], // SPEC §4.3.3 Lv 7: hold +50%
  },

  // ---- Snack extruder (SPEC §4.1.3) ---------------------------------------------
  extruder: {
    tol: 0.12,
    startSpeed: 4,             // cm/s when the hold starts
    accel: 6,                  // cm/s² while held
    rulerMaxCm: 120,
    xpPerSnack: 12,            // shelved Auto-Extruder only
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
    trays: 2,                  // at the start
    traysAtLevel: { 3: 1, 7: 1 }, // Hydroponics level → extra trays (roadmap)
    greenhouseTrays: 2,        // the 1.3c boss's Greenhouse wing
    perfectLevel: 5,           // from this level, perfect harvests give perfectMultHigh and perfectSeedChanceHigh
    perfectMultHigh: 1.75,
    perfectSeedChanceHigh: 0.25,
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
  'cert1': 550,                // per phase (R8: 650 → 550, learners reach the Gala at ~110 N)
  'b2.2a': 400, 'b2.2b': 460, 'b2.3': 520, 'b2.4': 580, 'cert2': 650,
  'b3.1': 750, 'b3.2': 850, 'b3.4': 950, 'b3.5': 1050, 'b3.6': 1150, 'cert3': 1250,
};

// Bosses that wait for practice (SPEC §2.3, §4.6): the boss appears once the job level is reached.
B.bossRequires = {
  'b1.3b': { job: 'bar', level: 4 },
  'b1.3c': { job: 'hydro', level: 3 },
  'b1.5': { job: 'shipping', level: 2 },
};

// Drink recipes (SPEC §4.1.6). accel: full Accel bonus (m/s²) once filled; price: $ per quality-1 serve;
// xp: × B.bar.xpPerServe. ingredients: stock units used (water is free). lines: what gets poured, each from
// one ingredient: by 'vol' (unit-volume) or 'mass' (density, ρ in g/mL), ml: target range in mL, opt: line
// appears half the time. massLines: [min, max] of the `canMass` lines given by mass. units: volume units.
// lock: extra unlock flag. rare: rare ingredient that unlocks it and must be held for it to be ordered.
const VOL1 = ['mL', 'cL', 'L'];
B.recipes = {
  wheat_beer: { level: 1, accel: 0.04, price: 4, xp: 1, ingredients: ['wheat', 'water'], units: VOL1,
    lines: [{ ing: 'wheat', name: 'wheat mash', by: 'vol', ml: [60, 140] }, { ing: 'water', name: 'station water', by: 'vol', ml: [40, 100] }] },
  margarita: { level: 2, accel: 0.06, price: 7, xp: 1.3, ingredients: ['lime', 'ice', 'water'], units: VOL1,
    lines: [{ ing: 'lime', name: 'lime juice', by: 'vol', ml: [30, 90] }, { ing: 'water', name: 'station water', by: 'vol', ml: [40, 100] },
      { ing: 'ice', name: 'crushed ice', by: 'vol', ml: [20, 60], opt: true }] },
  berry_smash: { level: 4, accel: 0.08, price: 10, xp: 1.6, ingredients: ['berries', 'lime', 'ice'], units: VOL1,
    lines: [{ ing: 'berries', name: 'berry purée', by: 'mass', rho: 1.05, ml: [40, 100] }, { ing: 'lime', name: 'lime juice', by: 'vol', ml: [20, 60] },
      { ing: 'ice', name: 'crushed ice', by: 'vol', ml: [20, 60] }] },
  sugar_rush: { level: 6, lock: 'greenhouse', accel: 0.09, price: 13, xp: 1.9, ingredients: ['sugarcane', 'lime', 'water'], units: VOL1, rhoUnits: ['kg/m³'],
    lines: [{ ing: 'sugarcane', name: 'cane syrup', by: 'mass', rho: 1.33, ml: [30, 80] }, { ing: 'lime', name: 'lime juice', by: 'vol', ml: [20, 60] },
      { ing: 'water', name: 'station water', by: 'vol', ml: [40, 100] }] },
  irish_coffee: { level: 8, accel: 0.10, price: 18, xp: 2.2, ingredients: ['coffee_beans', 'sugarcane', 'whiskey_essence'], units: VOL1, massLines: [1, 2],
    lines: [{ ing: 'coffee_beans', name: 'cold brew', by: 'vol', canMass: { name: 'ground coffee', rho: 0.40 }, ml: [60, 120] },
      { ing: 'sugarcane', name: 'cane syrup', by: 'mass', rho: 1.33, ml: [15, 40] },
      { ing: 'whiskey_essence', name: 'whiskey essence', by: 'vol', ml: [20, 50] }] },
  starfruit_sling: { level: 10, accel: 0.12, price: 25, xp: 2.6, ingredients: ['starfruit', 'vacuum_vanilla', 'ice'], units: VOL1,
    lines: [{ ing: 'starfruit', name: 'starfruit pulp', by: 'mass', rho: 1.08, ml: [40, 90] }, { ing: 'vacuum_vanilla', name: 'vanilla cream', by: 'mass', rho: 1.02, ml: [15, 40] },
      { ing: 'ice', name: 'crushed ice', by: 'vol', ml: [20, 50] }, { ing: 'water', name: 'station water', by: 'vol', ml: [20, 60], opt: true }] },
  comet_cooler: { rare: 'comet_ice', accel: 0.10, price: 30, xp: 2.8, ingredients: ['comet_ice', 'lime', 'ice'], units: VOL1,
    lines: [{ ing: 'comet_ice', name: 'comet meltwater', by: 'vol', ml: [50, 110] }, { ing: 'lime', name: 'lime juice', by: 'vol', ml: [20, 60] },
      { ing: 'ice', name: 'crushed ice', by: 'vol', ml: [20, 60] }] },
  nebula_nectar: { rare: 'nebula_syrup', accel: 0.11, price: 35, xp: 3, ingredients: ['nebula_syrup', 'berries', 'water'], units: VOL1,
    lines: [{ ing: 'nebula_syrup', name: 'nebula syrup', by: 'mass', rho: 1.6, ml: [25, 70] }, { ing: 'berries', name: 'berry juice', by: 'vol', ml: [30, 80] },
      { ing: 'water', name: 'station water', by: 'vol', ml: [40, 90] }] },
  void_float: { rare: 'vacuum_vanilla', rareCount: 2, lock: 'tourists', accel: 0.11, price: 35, xp: 3, ingredients: ['vacuum_vanilla', 'vacuum_vanilla', 'ice'], units: ['tbsp', 'tsp'],
    lines: [{ ing: 'vacuum_vanilla', name: 'vanilla extract', by: 'vol', ml: [10, 45] }, { ing: 'vacuum_vanilla', name: 'vacuum cream', by: 'vol', ml: [30, 90] },
      { ing: 'ice', name: 'crushed ice', by: 'vol', ml: [15, 45] }] },
};
B.touristUnits = ['fl oz', 'cup', 'tbsp', 'tsp']; // Earth tourists order any drink in these

// Item prices: buy (shop) and base sell value.
B.prices = {
  lime: { sell: 3 }, wheat: { sell: 3 }, berries: { sell: 5 }, coffee_beans: { sell: 8 },
  starfruit: { sell: 12 }, mutant_starfruit: { sell: 60 }, gravmelon: { sell: 45 },
  seed_lime: { buy: 3, sell: 1 }, seed_wheat: { buy: 3, sell: 1 }, seed_berries: { buy: 6, sell: 2 },
  seed_coffee: { buy: 10, sell: 3 }, seed_starfruit: { buy: 16, sell: 5 },
  seed_mutant_starfruit: { sell: 40 }, seed_gravmelon: { buy: 40, sell: 10 },
  cheat_sheet: { sell: 10 },
  rubber_gloves: { buy: 60, sell: 20 }, work_boots: { buy: 60, sell: 20 }, oxygen_tank: { buy: 150, sell: 50 }, hard_hat: { buy: 120 }, padded_vest: { buy: 350 },
  // Bar supplies (SPEC §4.4.2): snack prices roughly break even against these
  ice: { buy: 1, sell: 3 }, dough: { buy: 2 }, salt: { buy: 1 }, bun: { buy: 2 }, synthmeat: { buy: 3 }, cheese: { buy: 3 },
  salvage_crate: { sell: 15 },
  iron_ore: { sell: 2 }, copper_ore: { sell: 3 }, silicate: { sell: 2 },
  gold_ore: { sell: 8 }, exotic_matter: { sell: 50 },
  iron_ingot: { sell: 8 }, copper_wire: { sell: 6 }, glass: { sell: 8 }, coolant: { sell: 7 },
  gold_leaf: { sell: 30 },
  plating: { sell: 18 }, circuit: { sell: 25 }, fuel_cell: { sell: 25 },
};

// Crops (SPEC §4.2). level: Hydroponics level; lock: unlock flag also needed; growMin: real minutes (± growJitter);
// yield: produce per harvest at ×1.0; xp: Hydroponics XP for a perfect harvest.
B.crops = {
  wheat: { level: 1, growMin: 2, yield: 3, xp: 12 },
  lime: { level: 2, growMin: 3, yield: 3, xp: 15 },
  berries: { level: 4, growMin: 5, yield: 3, xp: 22 },
  sugarcane: { level: 6, lock: 'greenhouse', growMin: 7, yield: 3, xp: 30 },
  coffee: { level: 8, growMin: 10, yield: 2, xp: 40 },
  starfruit: { level: 10, growMin: 15, yield: 2, xp: 55 },
  mutant_starfruit: { level: 10, growMin: 15, yield: 2, xp: 80 }, // rare seed: counts as starfruit at the Bar
  gravmelon: { level: 1, growMin: 12, yield: 1, xp: 80, advanced: true },
};

// Job roadmaps: what each level unlocks. Nodes: { t: type, id?, lock?, text? }. Types: recipe, snack, crop, seat, tray,
// shelf, perk, outpost, slot. `lock` = unlock flag (boss) also needed; the level is still gained. The numbers the
// nodes describe live in their own tables above (tested to agree: tests/roadmap.test.mjs).
B.roadmaps = {
  bar: {
    1: [{ t: 'recipe', id: 'wheat_beer' }, { t: 'seat', n: 1 }, { t: 'snack', id: 'pretzel', lock: 'snacks' }],
    2: [{ t: 'recipe', id: 'margarita' }],
    3: [{ t: 'seat', n: 2 }, { t: 'snack', id: 'hotdog', lock: 'snacks' }],
    4: [{ t: 'recipe', id: 'berry_smash' }, { t: 'shelf', text: 'Shelf +5 for every ingredient' }],
    5: [{ t: 'perk', text: 'Streak cap ×1.5' }, { t: 'snack', id: 'sandwich', lock: 'snacks' }],
    6: [{ t: 'recipe', id: 'sugar_rush', lock: 'greenhouse' }],
    7: [{ t: 'seat', n: 3 }],
    8: [{ t: 'recipe', id: 'irish_coffee' }, { t: 'snack', id: 'sub', lock: 'snacks' }],
    9: [{ t: 'perk', text: 'Regulars: 1 in 5 customers tips double' }],
    10: [{ t: 'recipe', id: 'starfruit_sling' }],
  },
  hydro: {
    1: [{ t: 'crop', id: 'wheat' }, { t: 'tray', n: 2 }],
    2: [{ t: 'crop', id: 'lime' }],
    3: [{ t: 'tray', n: 3 }],
    4: [{ t: 'crop', id: 'berries' }],
    5: [{ t: 'perk', text: 'Perfect harvests ×1.75 produce and a 25% bonus seed' }],
    6: [{ t: 'crop', id: 'sugarcane', lock: 'greenhouse' }],
    7: [{ t: 'tray', n: 4 }],
    8: [{ t: 'crop', id: 'coffee' }],
    9: [{ t: 'shelf', text: 'Shelf +5 for all produce' }],
    10: [{ t: 'crop', id: 'starfruit' }, { t: 'perk', text: 'Mutant Starfruit seeds (rare, 5% on a perfect starfruit harvest)' }],
  },
  shipping: {
    1: [{ t: 'outpost', id: 'kepler' }, { t: 'slot', n: 1 }],
    2: [{ t: 'slot', n: 2 }],
    3: [{ t: 'outpost', id: 'verdant' }],
    4: [{ t: 'perk', text: 'Contracts refresh 25% faster' }],
    5: [{ t: 'outpost', id: 'rigel' }],
    6: [{ t: 'slot', n: 3 }],
    7: [{ t: 'perk', text: 'Cargo hold +50%' }],
    8: [{ t: 'perk', text: 'Rush contracts: optional, 10-minute timer, double imports' }],
    9: [{ t: 'perk', text: '★★★ shipments roll the gear table twice' }],
    10: [{ t: 'perk', text: 'Standing order: pin one contract to repeat when filled' }],
  },
};
// Shipping Desk (SPEC §4.3).
B.shipping = {
  refreshMin: 8,               // an empty slot gets a new contract every this many minutes (also offline)
  fasterLevel: 4, fasterMult: 0.75, // from this level, refreshes take × this
  slotsAtLevel: { 1: 1, 2: 2, 6: 3 }, // Shipping level → contract slots (highest reached applies)
  wantKinds: [1, 3],           // produce kinds wanted per contract (capped by what the outpost wants and you can grow)
  wantBase: 5,                 // units per wanted kind at Lv 1 (× 0.75–1.25)
  wantPerLevel: 0.12,          // +12% per Shipping level above 1
  offerPerKind: 1,             // offer rolls per wanted kind
  stars: [                     // customs form: |log10(guess / reference)| → stars, imports ×, gear-roll chance
    { max: 0.15, stars: 3, mult: 2, gear: 1 },
    { max: 0.5, stars: 2, mult: 1.5, gear: 0.25 },
    { max: 1.0, stars: 1, mult: 1.25, gear: 0 },
    { max: Infinity, stars: 0, mult: 1, gear: 0 },
  ],
  xp: [12, 25, 40, 60],        // Shipping XP by stars (0–3)
  rushLevel: 8, rushChance: 0.25, rushMin: 10, rushMult: 2, // optional Rush contracts: timer, imports × this
  doubleGearLevel: 9,          // ★★★ rolls the gear table twice
  standingLevel: 10,           // pin one contract to repeat when filled
  rareWantMult: 3,             // a rare import wanted by Cantina Rigel counts as this many offer rolls
  customsMult: 2,              // Customs Office contracts: wants and offer rolls × this
  holdUpgrade: 10,             // Customs Office hold upgrade: + this many hold slots
};
// Outposts (SPEC §4.3.2). level: Shipping level (lock: boss flag instead); wants: produce (and imports for Rigel);
// offers: weighted rolls { id, n: [min, max] } or { bundle: {id: n} } or { upgrade }; gear: the gear-roll table.
B.outposts = {
  kepler: { name: 'Kepler Mining', crew: [40, 120], noun: 'miners', level: 1, wants: ['wheat', 'lime'],
    offers: [{ id: 'whiskey_essence', n: [2, 4], w: 5 }, { id: 'moon_salt', n: [1, 2], w: 2 }, { bundle: { salt: 4, dough: 4 }, w: 3 }],
    gear: ['lead_apron', 'miners_helmet', 'chefs_hat'] },
  verdant: { name: 'Verdant Botany Lab', crew: [10, 40], noun: 'botanists', level: 3, wants: ['berries', 'sugarcane', 'coffee_beans'],
    offers: [{ id: 'vacuum_vanilla', n: [2, 4], w: 5 }, { id: 'seed_coffee', n: [2, 3], w: 2 }, { id: 'seed_starfruit', n: [1, 2], w: 1 }],
    gear: ['green_thumb_gloves', 'watering_pack'] },
  rigel: { name: 'Cantina Rigel', crew: [80, 300], noun: 'regulars', level: 5, wants: ['starfruit', 'coffee_beans', 'whiskey_essence', 'vacuum_vanilla', 'moon_salt', 'comet_ice', 'nebula_syrup'],
    offers: [{ id: 'comet_ice', n: [1, 2], w: 3 }, { id: 'nebula_syrup', n: [1, 2], w: 3 }, { id: 'vacuum_vanilla', n: [2, 4], w: 2 }],
    gear: ['golden_jigger', 'bartenders_vest'] },
  customs: { name: 'Customs Office', crew: [200, 600], noun: 'inspectors', lock: 'customsOffice', wants: ['wheat', 'lime', 'berries', 'sugarcane', 'coffee_beans', 'starfruit'],
    offers: [{ upgrade: 'shelving', w: 2 }, { upgrade: 'hold', w: 2 }, { id: 'cheat_sheet', n: [1, 2], w: 2 },
      { id: 'whiskey_essence', n: [2, 4], w: 1 }, { id: 'vacuum_vanilla', n: [2, 4], w: 1 }, { id: 'moon_salt', n: [1, 2], w: 1 },
      { id: 'comet_ice', n: [1, 2], w: 1 }, { id: 'nebula_syrup', n: [1, 2], w: 1 }],
    gear: ['lucky_dice'] },
};
B.roadmapLocks = { snacks: 'b1.3a', greenhouse: 'b1.3c', tourists: 'b1.3b', shipping: 'b1.4', customsOffice: 'b1.5' };
B.roadmaps.shipping[1].push({ t: 'outpost', id: 'customs', lock: 'customsOffice' });

// Snacks (SPEC §4.1.6): all need the 1.3a boss. cm: ordered length range; mass: kg of permanent food Mass for a
// quality-1 serve (× streak); price: $; xp: × B.bar.xpPerServe; diff: unit-length pool (1 mm/cm/m, 2 + in/ft, 3 + yd);
// rare: held ingredient needed for it to be ordered.
B.snacks = {
  pretzel: { level: 1, ingredients: ['dough', 'salt'], cm: [20, 45], mass: 0.9, price: 4, xp: 1, diff: 1 },
  hotdog: { level: 3, ingredients: ['synthmeat', 'bun'], cm: [15, 40], mass: 1.5, price: 6, xp: 1.2, diff: 2 },
  sandwich: { level: 5, ingredients: ['wheat', 'cheese', 'synthmeat'], cm: [20, 80], mass: 2.4, price: 9, xp: 1.5, diff: 3 },
  sub: { level: 8, ingredients: ['bun', 'synthmeat', 'cheese', 'lime'], cm: [40, 100], mass: 3.6, price: 13, xp: 1.8, diff: 3 },
  lunar_pretzel: { rare: 'moon_salt', ingredients: ['dough', 'moon_salt'], cm: [20, 60], mass: 6, price: 20, xp: 2.5, diff: 3 },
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
  tier1: ['ice', 'seed_wheat', 'seed_lime'],        // Supplies (SPEC §4.4.2)
  gear: ['rubber_gloves', 'work_boots', 'oxygen_tank'], // the Locker's gear shop
  gearTier2: ['hard_hat', 'padded_vest'],
  bulkPack: 5, bulkDiscount: 0.8, // Cargo tier 2: ×5 packs at this fraction of the price
  snackSupplies: ['dough', 'salt', 'bun', 'synthmeat', 'cheese'], // after the 1.3a boss
  tier2: [],                    // coffee and starfruit seeds come from Verdant Botany Lab (SPEC §4.4.2)
  crateBuyPrice: 120,
  gravmelonSeedAfter: 'b3.6',
};

// Starting state.
B.start = {
  spacebucks: 20,
  inv: { wheat: 5, seed_wheat: 3 },
  equip: { suit: 'grey_jumpsuit' },
  firstCrop: 'wheat',
  firstGrowMin: 1,
  firstRecipe: 'wheat_beer',   // the customer already seated             // the pre-planted tray's grow time (its answer is filled in by CASSIE)
};
