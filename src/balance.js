// Every tunable number in Force Station lives here. The owner tunes the game by editing
// this file only. Times are in milliseconds unless the name says otherwise.

const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const B = {
  time: { SEC, MIN, HOUR, DAY },

  // ---- Core loop -------------------------------------------------------------
  loop: {
    logicTickMs: 1 * SEC,      // 1 s logic tick
    autosaveMs: 10 * SEC,      // autosave cadence
    offlineCapMs: 8 * HOUR,    // offline catch-up cap
    offlineSummaryMinMs: 1 * MIN, // only show "while you were away" after this long
    logMaxLines: 200,
    levelBannerMs: 5000,       // level-up banner stays this long (click to dismiss)
    toastMs: 4 * SEC,
  },

  // ---- Stats ------------------------------------------------------
  stats: {
    // Force = Mass × Accel; Mass = (base + food Mass) × (1 + Σ gear Mass %); Accel = base + Σ recipe bonuses
    baseMass: 60,              // kg
    baseAccel: 1.0,            // m/s²
    levelAccel: 0.01,          // m/s² per job level above 1, every job
  },

  // ---- Gear -------------------------------------------------------
  gear: {
    maxStars: 5,               // duplicates raise an owned item's stars up to this
    starStep: 0.125,           // each star above ★1 adds this fraction of the base effect
  },

  // ---- Grading ----------------------------------------------------
  grading: {
    perfectThreshold: 0.02,    // e ≤ 2% is "perfect"
    nearZeroAbs: 1e-6,
    perfectFracNonRel: 0.1,    // angle/abs/log answers: perfect if e ≤ tol × this         // answers with |ans| below this use absolute error
  },

  // ---- Bosses -----------------------------------------------------
  boss: {
    tolerance: 0.01,           // 1% relative, unless a template sets its own
    fermiFactor: 2,            // estimates: within ×2 of the reference
    minHits: 2,                // damage per hit is capped at HP_max / minHits (SPEC §1); there is no floor
    maxTries: 3,               // wrong answers on one problem part before its solution is shown
    maxTriesGuessable: 2,      // the same, for ticking boxes, dimension exponents and estimates
    cheatSheetDamage: 0.5,     // a hit after using a Cheat Sheet deals this fraction
    precision: [               // after the Rounding Error (best matching row applies)
      { within: 0.001, mult: 1.5 },
      { within: 0.005, mult: 1.2 },
    ],
  },

  // ---- Mastery ----------------------------------------------------
  mastery: {
    window: 20,
    ranks: [ // rank index = position + 1
      { minSolves: 5, meanAcc: 0.50, speed: null },
      { minSolves: 10, meanAcc: 0.70, speed: null },
      { minSolves: 15, meanAcc: 0.80, speed: null },
      { minSolves: 20, meanAcc: 0.88, speed: 1.0 }, // median ≤ 1.0 × par
      { minSolves: 20, meanAcc: 0.95, speed: 0.7 }, // median ≤ 0.7 × par
    ],
  },

  // ---- Job levels -------------------------------------------------
  jobs: {
    // Chapter 1 jobs: levels 1–10, xpTables[job][L − 1] = total XP needed for level L.
    // Tuned so early levels take ~3–5 min and Lv 10 takes ~1.5–2 h of play overall.
    xpTables: {
      bar: [0, 25, 60, 110, 180, 270, 390, 540, 720, 950],
      hydro: [0, 35, 85, 160, 260, 390, 550, 750, 1000, 1300],
      shipping: [0, 50, 120, 210, 320, 450, 600, 780, 1000, 1250],
    },
    // generator difficulty by job level: [minLevel, difficulty]
    difficultyByLevel: [[1, 1], [4, 2], [8, 3]],
  },

  // ---- Roadmaps ------------------------------
  // Starters given when a node unlocks.
  starter: { seeds: 3, supplies: 3 },

  // ---- Bar: drinks and snacks, one job (SPEC §4) ----------------------
  bar: {
    recipePoints: 5,           // star progress to master a recipe (★5); a serve adds quality × the customer's star mult
    // customer types: w = odds weight, level = Bar level it starts at, pay/xp/stars = multipliers, tip = tip multiplier
    types: {
      crew: { w: 10, pay: 1, xp: 1, stars: 1 },
      intern: { w: 4, pay: 0.6, xp: 0.6, stars: 1 },
      table: { w: 3, level: 3, pay: 1, xp: 1.5, stars: 1, n: [2, 4] }, // pays for every drink in the round
      vip: { w: 1.5, level: 5, pay: 3, xp: 2, stars: 2 },
      tourist: { w: 2.5, level: 7, pay: 1, xp: 1.25, stars: 1, tip: 2 },
    },
    neonTypes: ['table', 'vip', 'tourist'], // the Neon Sign multiplies these weights
    snackShare: 0.4,           // once snacks are unlocked: chance a crew customer orders a snack
    shakenLevel: 9,            // Bar level for shaken drinks
    shakenChance: 0.3,         // from then: chance a crew drink order is shaken (VIPs always want the hardest twist)
    meltFrac: 0.2,             // shaking adds this fraction of the poured volume as meltwater
    shooterMixMult: 0.5,       // a shooter poured in the wrong density order: quality × this
    substitutes: { starfruit: ['mutant_starfruit'] }, // used when the real ingredient runs out
    // vessels: capacity (mL), pour and trickle rates (mL/s), the unit the readout shows, tick marks (mL)
    vessels: {
      glass: { ml: 300, pour: 25, trickle: 4, unit: 'mL', tick: 10, major: 50 },
      pitcher: { ml: 1200, pour: 100, trickle: 12, unit: 'L', tick: 50, major: 200 },
      shot: { ml: 60, pour: 6, trickle: 1.2, unit: 'mL', tick: 5, major: 20 },
    },
    glassFill: 0.85,           // an order's target volumes sum to at most this fraction of its vessel
    tol: 0.15,
    // rewards and streak
    // tip = price × tipFrac × customer pay × customer tip × Tip Jar/gear × streak × accuracy × speed
    tipFrac: 0.3,              // the most a customer tips, as a share of the price (fast and perfect)
    tipQuality: 0.7,           // accuracy part: 0 at this quality, rising linearly to 1 at 100%
    tipFastSec: 12,            // speed part: full if served within this many seconds per step (a line, or the layer order)
    tipSlowSec: 45,            // ... falling linearly to tipSpeedFloor at this many seconds per step
    tipSpeedFloor: 0.4,        // a slow but perfect serve still earns this share of the tip
    streakQuality: 0.7,        // serves at or above this extend the streak and fill star bars
    streakStep: 0.05,
    streakCapBase: 1.25,       // streak cap with no Chalkboard; the Chalkboard adds up to fixtures.chalkboard.A
    muscleMemoryPay: 0.6,      // ★5 recipes: one-click serve at this share of the pay, no XP
    signatureAt: [10, 25, 50, 100], // good serves of one recipe that raise its price
    signatureMult: 1.5,        // × price at each signature milestone
    onRollPerStreak: 0.2,      // On a Roll: Accel buff = (streak − 1) × this, right after a good serve
    onRollFadeMin: 10,         // and it fades to 0 over this many minutes
    cheatSheetTipChance: 0.08, // per perfect drink: the customer tips a Cheat Sheet
    rubberGlovesTolMult: 1.05,
    goldenJiggerTolMult: 1.25,
    xpPerServe: 10,            // base XP for a quality-1 serve (× recipe xp × type xp × streak)
    noticeMs: 6000,            // the serve popup fades after this long (hovering keeps it)
    noticeMax: 3,              // at most this many serve popups stacked
  },

  // ---- Snack extruder ---------------------------------------------
  extruder: {
    tol: 0.12,
    startSpeed: 4,             // cm/s when the hold starts
    accel: 6,                  // cm/s² while held
    rulerMaxCm: 120,
  },

  // ---- Quartermaster ----------------------------------------------
  fermi: {
    perfect: 0.15, good: 0.5, partial: 1.0, // |log10(guess/ref)| thresholds
    cratesPerfect: 2, cratesGood: 1, partialCrateChance: 0.3,
    spacebucks: { perfect: 25, good: 12, partial: 5, miss: 0 },
    xp: { perfect: 40, good: 25, partial: 12, miss: 4 },
    maxPerHour: 10,
    accuracyScale: 1.0,        // accuracy = clamp(1 − score / this) for mastery
  },

  // ---- Hydroponics ------------------------------------------------
  hydro: {
    // yield by relative timing error, graded the moment you plant (SPEC §5.1); seeds = [min, max] back at harvest
    yieldBands: [
      { maxErr: 0.02, mult: 1.5, seeds: [1, 2], label: 'perfect' },
      { maxErr: 0.10, mult: 1.0, seeds: [1, 2], label: 'good' },
      { maxErr: 0.25, mult: 0.6, seeds: [1, 1], label: 'off' },
      { maxErr: Infinity, mult: 0, seeds: [0, 0], label: 'withered' },   // the seed is lost, the tray empties at once
    ],
    maxGrowFactor: 3,          // an answer above this × the true time is refused as impossible
    tol: 0.25,                 // accuracy tolerance for mastery and XP
    growJitter: 0.2,           // ± fraction around the crop's grow time
    cropPoints: 8,             // good or perfect timers to fill a crop's star bar (★5 = Auto-Timer)
    transplantLevel: 3,        // from this level, some plantings are seedlings (SPEC §5.2)
    transplantChance: 0.5,
    twoPhaseLevel: 5,          // from this level, some plantings are two-phase crops
    twoPhaseChance: 0.35,
    twoPhaseYield: 2,          // × yield for a two-phase crop
    mutationLevel: 9,          // from this level, a perfect two-phase harvest can give a Mutant Starfruit seed
    mutationChance: 0.2,
    replantPrice: 40,          // Harvest All + Replant, a one-off (SPEC §5.3)
    strainBase: 3,             // breeding grade n costs strainBase × yield × 1.3ⁿ of that produce
    strainA: 1,                // drinks and snacks made with a bred crop pay +strainA × curve (+100% at ω)
  },

  // ---- Economy ------------------------------------------------------
  economy: {
    sellDropPerUnit: 0.02,     // each unit sold drops price 2%
    sellFloor: 0.5,
    sellRecoverPerMin: 0.01,
    buyMarkup: 1.0,
  },

  // ---- Cheat sheet ------------------------------------------------------------
  cheatSheet: { },
};

// Boss HP (N). Certification bosses list HP per phase.
B.bossHP = {
  // about 3.5 correct answers at the Force a learner has when the boss arrives (tests/balance-sim.mjs)
  inspector: 210, smuggler: 250, overgrown: 285, auditor: 300, requisition: 330, rounding: 350,
  gala: 630,                   // about 6 correct parts (each Gala problem has 3–4 parts)
};
B.bossMinHits = { gala: 4 }; // overrides B.boss.minHits

// Bosses that wait for practice: the boss appears once the job level is reached.
B.bossRequires = {
  smuggler: { job: 'bar', level: 4 },
  overgrown: { job: 'hydro', level: 3 },
  requisition: { job: 'shipping', level: 2 },
};

// Drink recipes. accel: full Accel bonus (m/s²) once filled; price: $ per quality-1 serve;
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
  irish_coffee: { level: 8, lock: 'greenhouse', accel: 0.10, price: 18, xp: 2.2, ingredients: ['coffee_beans', 'sugarcane', 'whiskey_essence'], units: VOL1, massLines: [1, 2],
    lines: [{ ing: 'coffee_beans', name: 'cold brew', by: 'vol', canMass: { name: 'ground coffee', rho: 0.40 }, ml: [60, 120] },
      { ing: 'sugarcane', name: 'cane syrup', by: 'mass', rho: 1.33, ml: [15, 40] },
      { ing: 'whiskey_essence', name: 'whiskey essence', by: 'vol', ml: [20, 50] }] },
  starfruit_sling: { level: 10, accel: 0.12, price: 25, xp: 2.6, ingredients: ['starfruit', 'vacuum_vanilla', 'ice'], units: VOL1,
    lines: [{ ing: 'starfruit', name: 'starfruit pulp', by: 'mass', rho: 1.08, ml: [40, 90] }, { ing: 'vacuum_vanilla', name: 'vanilla cream', by: 'mass', rho: 1.02, ml: [15, 40] },
      { ing: 'ice', name: 'crushed ice', by: 'vol', ml: [20, 50] }, { ing: 'water', name: 'station water', by: 'vol', ml: [20, 60], opt: true }] },
  layered_shooter: { level: 5, accel: 0.08, price: 12, xp: 1.8, ingredients: ['berries', 'liqueur_set'], shooter: true, layers: 3,
    // a layered shot: berry purée plus (layers − 1) of these, each poured by mass, densest at the bottom. ml: per-layer target.
    lines: [{ ing: 'berries', name: 'berry purée', by: 'mass', rho: 1.05, ml: [12, 17] }],
    pool: [{ ing: 'liqueur_set', name: 'grenadine', rho: 1.27 }, { ing: 'liqueur_set', name: 'coffee liqueur', rho: 1.16 },
      { ing: 'liqueur_set', name: 'reactor-blue curaçao', rho: 1.09 }, { ing: 'liqueur_set', name: 'cream liqueur', rho: 0.99 },
      { ing: 'liqueur_set', name: 'space whiskey', rho: 0.94 }] },
};
B.touristUnits = ['fl oz', 'cup', 'tbsp', 'tsp']; // Earth tourists order any drink in these
// Bar basics: bought right on the seat card when you're out (SPEC §4.1). Produce comes from Hydroponics.
B.barBasics = ['ice', 'liqueur_set', 'whiskey_essence', 'vacuum_vanilla'];

// Grades α → ω (SPEC §9.3): one curve for every graded thing.
//   cost of grade n = base × growth^n;  benefit at grade n = A × ln(1 + n) / ln(1 + 24)
B.grades = { growth: 1.3, max: 24 };
// Bar fixtures (SPEC §4.3). base: cost curve base ($); A: benefit at ω. looks: what it looks like per tier.
B.fixtures = {
  glassware: { base: 12, A: 1.5 },   // every drink pays +A × curve
  tipjar: { base: 10, A: 2 },        // tips +A × curve
  neon: { base: 15, A: 2 },          // good customer types: odds × (1 + A × curve)
  chalkboard: { base: 10, A: 1.75 }, // streak cap = streakCapBase + A × curve
  press: { base: 14, A: 0.6 },       // chance a drink doesn't use up its produce
};
// Bar tiers. maxGrade: fixture grade cap; seats; payMult: × every drink; cost: renovation price. later: not in the demo.
B.barTiers = [
  { id: 'dive', maxGrade: 6, seats: 2, payMult: 1, cost: 0 },
  { id: 'lounge', maxGrade: 12, seats: 3, payMult: 1.25, cost: 2000 },
  { id: 'cocktail', maxGrade: 18, seats: 4, payMult: 1.5625, cost: 25000, later: true },
  { id: 'orbital', maxGrade: 24, seats: 5, payMult: 1.953125, cost: 300000, later: true },
];

// Item prices: buy (shop) and base sell value.
B.prices = {
  lime: { sell: 3 }, wheat: { sell: 3 }, berries: { sell: 5 }, coffee_beans: { sell: 8 },
  starfruit: { sell: 12 }, mutant_starfruit: { sell: 60 },
  seed_lime: { buy: 3, sell: 1 }, seed_wheat: { buy: 3, sell: 1 }, seed_berries: { buy: 6, sell: 2 },
  seed_sugarcane: { buy: 8, sell: 2 }, seed_coffee: { buy: 10, sell: 3 }, seed_starfruit: { buy: 16, sell: 5 }, sugarcane: { sell: 6 },
  seed_mutant_starfruit: { sell: 40 },
  cheat_sheet: { sell: 10 },
  rubber_gloves: { buy: 60, sell: 20 }, work_boots: { buy: 60, sell: 20 }, oxygen_tank: { buy: 150, sell: 50 }, hard_hat: { buy: 120 }, padded_vest: { buy: 350 },
  // Bar supplies: snack prices roughly break even against these
  ice: { buy: 1, sell: 3 }, liqueur_set: { buy: 3 }, whiskey_essence: { buy: 4 }, vacuum_vanilla: { buy: 5 }, dough: { buy: 2 }, salt: { buy: 1 }, bun: { buy: 2 }, synthmeat: { buy: 3 }, cheese: { buy: 3 },
  salvage_crate: { sell: 15 },
};

// Crops (SPEC §5.1). level: Hydroponics level; lock: unlock flag also needed; growMin: real minutes (± growJitter);
// yield: produce per harvest at ×1.0; xp: Hydroponics XP for a perfect timer; mass: kg of permanent Mass at ★5;
// rateUnits / hUnits / heightCm: how its packet is written (SPEC §5.2).
B.crops = {
  wheat: { level: 1, growMin: 2, yield: 3, xp: 12, mass: 1, rateUnits: [['mm', 'min'], ['cm', 'min']], hUnits: ['cm'], heightCm: [20, 90] },
  lime: { level: 2, growMin: 5, yield: 3, xp: 16, mass: 1.5, rateUnits: [['cm', 'h']], hUnits: ['mm'], heightCm: [20, 80] },
  berries: { level: 4, growMin: 15, yield: 5, xp: 24, mass: 2.5, rateUnits: [['in', 'h']], hUnits: ['cm', 'in'], heightCm: [30, 120] },
  sugarcane: { level: 6, lock: 'greenhouse', growMin: 30, yield: 6, xp: 32, mass: 3.5, rateUnits: [['cm', 'h'], ['mm', 'min']], hUnits: ['m'], heightCm: [150, 400] },
  coffee: { level: 8, growMin: 60, yield: 8, xp: 42, mass: 5, rateUnits: [['m', 'day']], hUnits: ['mm'], heightCm: [40, 150] },
  starfruit: { level: 10, growMin: 180, yield: 10, xp: 60, mass: 7, rateUnits: [['cm', 'day'], ['mm', 'h']], hUnits: ['m', 'cm'], heightCm: [100, 300] },
  // rare seed (Lv 9 mutations): plantable while you hold one; counts as starfruit at the Bar
  mutant_starfruit: { level: 1, growMin: 60, yield: 4, xp: 80, mass: 0, rateUnits: [['cm', 'day'], ['mm', 'h']], hUnits: ['m', 'cm'], heightCm: [100, 300] },
};

// Greenhouse fixtures (SPEC §5.3), on the §9.3 grade curve: cost = base × 1.3ⁿ, effect = A × curve.
B.ghFixtures = {
  lamps: { base: 12, A: 1 },         // crops grow ×(1 + effect) faster (2× at ω)
  soil: { base: 14, A: 1.5 },        // produce per harvest +effect (+150% at ω)
  seedbank: { base: 10, A: 0.9 },    // chance a harvest refunds one more seed (90% at ω)
};
// Greenhouse tiers: maxGrade caps every fixture; renovating needs all 3 at the cap.
B.ghTiers = [
  { id: 'bench', maxGrade: 6, trays: 3, cost: 0 },
  { id: 'wing', maxGrade: 12, trays: 5, cost: 1500 },
  { id: 'deck', maxGrade: 18, trays: 7, cost: 20000, later: true },
  { id: 'farm', maxGrade: 24, trays: 9, cost: 250000, later: true },
];

// Job roadmaps: what each level unlocks. Nodes: { t: type, id?, lock?, text? }. Types: recipe, snack, crop, seat, tray,
// shelf, perk, outpost, slot. `lock` = unlock flag (boss) also needed; the level is still gained. The numbers the
// nodes describe live in their own tables above (tested to agree: tests/roadmap.test.mjs).
B.roadmaps = {
  bar: {
    1: [{ t: 'recipe', id: 'wheat_beer' }, { t: 'snack', id: 'pretzel', lock: 'snacks' }],
    2: [{ t: 'recipe', id: 'margarita' }],
    3: [{ t: 'twist', id: 'table', text: 'Rounds: tables of 2–4 order one drink each' }, { t: 'snack', id: 'hotdog', lock: 'snacks' }],
    4: [{ t: 'recipe', id: 'berry_smash' }],
    5: [{ t: 'recipe', id: 'layered_shooter' }, { t: 'twist', id: 'vip', text: 'VIPs: ×3 pay for the hardest twist you have' }, { t: 'snack', id: 'sandwich', lock: 'snacks' }],
    6: [{ t: 'recipe', id: 'sugar_rush', lock: 'greenhouse' }],
    7: [{ t: 'twist', id: 'tourist', text: 'Earth tourists: fl oz, cup, tbsp, tsp; tips ×2' }],
    8: [{ t: 'recipe', id: 'irish_coffee', lock: 'greenhouse' }, { t: 'snack', id: 'sub', lock: 'snacks' }],
    9: [{ t: 'twist', id: 'shaken', text: 'Shaken drinks: +20% meltwater' }],
    10: [{ t: 'recipe', id: 'starfruit_sling' }],
  },
  hydro: {
    1: [{ t: 'crop', id: 'wheat' }],
    2: [{ t: 'crop', id: 'lime' }],
    3: [{ t: 'twist', id: 'transplant', text: 'Transplants: seedlings start 2–8 cm tall, so you grow only the rest' }],
    4: [{ t: 'crop', id: 'berries' }],
    5: [{ t: 'twist', id: 'twoPhase', text: 'Two-phase crops: rate A up to a height, then rate B; ×2 yield' }],
    6: [{ t: 'crop', id: 'sugarcane', lock: 'greenhouse' }],
    7: [{ t: 'perk', id: 'nutrients', lock: 'nutrientLab', text: 'Nutrient formulas with exponents (with the Nutrient Lab)' }],
    8: [{ t: 'crop', id: 'coffee' }],
    9: [{ t: 'perk', id: 'mutations', text: 'Mutations: a perfect two-phase harvest can drop a Mutant Starfruit seed' }],
    10: [{ t: 'crop', id: 'starfruit' }],
  },
  shipping: {
    1: [{ t: 'outpost', id: 'kepler' }, { t: 'slot', n: 1 }],
    2: [{ t: 'slot', n: 2 }],
    3: [{ t: 'outpost', id: 'verdant' }],
    4: [{ t: 'perk', text: 'Contracts refresh 25% faster' }],
    5: [{ t: 'outpost', id: 'rigel' }],
    6: [{ t: 'slot', n: 3 }],
    7: [{ t: 'perk', text: 'Bigger contracts: outposts want more at every level' }],
    8: [{ t: 'perk', text: 'Rush contracts: optional, 10-minute timer, double imports' }],
    9: [{ t: 'perk', text: '★★★ shipments roll the gear table twice' }],
    10: [{ t: 'perk', text: 'Standing order: pin one contract to repeat when filled' }],
  },
};
// Shipping Desk.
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
};
// Outposts. level: Shipping level (lock: boss flag instead); wants: produce (and imports for Rigel);
// offers: weighted rolls { id, n: [min, max] } or { bundle: {id: n} } or { upgrade }; gear: the gear-roll table.
B.outposts = {
  kepler: { name: 'Kepler Mining', crew: [40, 120], noun: 'miners', level: 1, wants: ['wheat', 'lime'],
    offers: [{ id: 'whiskey_essence', n: [2, 4], w: 5 }, { id: 'moon_salt', n: [1, 2], w: 2 }, { bundle: { salt: 4, dough: 4 }, w: 3 }],
    gear: ['lead_apron', 'miners_helmet', 'chefs_hat'] },
  verdant: { name: 'Verdant Botany Lab', crew: [10, 40], noun: 'botanists', level: 3, wants: ['berries', 'sugarcane', 'coffee_beans'],
    offers: [{ id: 'vacuum_vanilla', n: [2, 4], w: 5 }, { id: 'seed_coffee', n: [2, 3], w: 2 }, { id: 'seed_starfruit', n: [1, 2], w: 1 }],
    gear: ['green_thumb_gloves', 'watering_pack'] },
  rigel: { name: 'Cantina Rigel', crew: [80, 300], noun: 'regulars', level: 5, wants: ['starfruit', 'coffee_beans', 'moon_salt', 'comet_ice', 'nebula_syrup'],
    offers: [{ id: 'comet_ice', n: [1, 2], w: 3 }, { id: 'nebula_syrup', n: [1, 2], w: 3 }, { id: 'vacuum_vanilla', n: [2, 4], w: 2 }],
    gear: ['golden_jigger', 'bartenders_vest'] },
  customs: { name: 'Customs Office', crew: [200, 600], noun: 'inspectors', lock: 'customsOffice', wants: ['wheat', 'lime', 'berries', 'sugarcane', 'coffee_beans', 'starfruit'],
    offers: [{ id: 'cheat_sheet', n: [1, 2], w: 4 },
      { id: 'whiskey_essence', n: [2, 4], w: 1 }, { id: 'vacuum_vanilla', n: [2, 4], w: 1 }, { id: 'moon_salt', n: [1, 2], w: 1 },
      { id: 'comet_ice', n: [1, 2], w: 1 }, { id: 'nebula_syrup', n: [1, 2], w: 1 }],
    gear: ['lucky_dice'] },
};
B.roadmapLocks = { shipping: 'inspector', snacks: 'smuggler', greenhouse: 'overgrown', nutrientLab: 'overgrown', customsOffice: 'auditor' };
B.roadmaps.shipping[1].push({ t: 'outpost', id: 'customs', lock: 'customsOffice' });

// Snacks: all need the 1.3a boss. cm: ordered length range; mass: kg of permanent food Mass for a
// quality-1 serve (× streak); price: $; xp: × B.bar.xpPerServe; diff: unit-length pool (1 mm/cm/m, 2 + in/ft, 3 + yd);
// rare: held ingredient needed for it to be ordered.
B.snacks = {
  pretzel: { level: 1, ingredients: ['dough', 'salt'], cm: [20, 45], mass: 0.9, price: 4, xp: 1, diff: 1 },
  hotdog: { level: 3, ingredients: ['synthmeat', 'bun'], cm: [15, 40], mass: 1.5, price: 6, xp: 1.2, diff: 2 },
  sandwich: { level: 5, ingredients: ['wheat', 'cheese', 'synthmeat'], cm: [20, 80], mass: 2.4, price: 9, xp: 1.5, diff: 3 },
  sub: { level: 8, ingredients: ['bun', 'synthmeat', 'cheese', 'lime'], cm: [40, 100], mass: 3.6, price: 13, xp: 1.8, diff: 3 },
  lunar_pretzel: { rare: 'moon_salt', ingredients: ['dough', 'moon_salt'], cm: [20, 60], mass: 6, price: 20, xp: 2.5, diff: 3 },
};

// Loot tables: weights. Entries: [itemId | '§', weight, min, max].
B.loot = {
  salvage_crate: [
    ['§', 30, 20, 80],
    ['ice', 6, 2, 4],
    ['seed_lime', 6, 1, 3], ['seed_wheat', 6, 1, 3], ['seed_berries', 5, 1, 2], ['seed_coffee', 3, 1, 2],
    ['seed_starfruit', 2, 1, 1],
  ],
  boss_bonus: [
    ['§', 40, 30, 120], ['salvage_crate', 30, 1, 1], ['cheat_sheet', 10, 1, 1],
  ],
};

// Cargo Shop stock: tier 1 at start, tier 2 after boss 1.5.
B.shop = {
  tier1: ['ice', 'seed_wheat', 'seed_lime'],        // Supplies
  gear: ['rubber_gloves', 'work_boots', 'oxygen_tank'], // the Locker's gear shop
  gearTier2: ['hard_hat', 'padded_vest'],
  bulkPack: 5, bulkDiscount: 0.8, // Cargo tier 2: ×5 packs at this fraction of the price
  snackSupplies: ['dough', 'salt', 'bun', 'synthmeat', 'cheese'], // after the 1.3a boss
  tier2: [],                    // coffee and starfruit seeds come from Verdant Botany Lab
  crateBuyPrice: 120,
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
