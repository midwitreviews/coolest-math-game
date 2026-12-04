// Every tunable number lives here. No magic numbers in game code.
// Game numbers are first guesses for the milestone 2 prototype: tune them by playing.
export const B = {
  save: { key: 'station-save-v1', everySec: 5 },
  tickMs: 250,                 // live simulation step

  // ---- The Bar (DESIGN.md §7) ----------------------------------------
  bar: {
    startMoney: 0,
    vessel: { ml: 300, pour: 50, trickle: 8, tick: 10, major: 50 }, // mL, mL/s, mL/s, mL, mL
    fillMax: 0.85,             // an order's lines add up to at most this share of the vessel
    tipMax: 0.25,              // best possible tip, as a share of the drink's value
    tipParSecPerLine: 6,       // at or under this many seconds per line, the speed part of the tip is full
    tipSlowFloor: 0.4,         // a slow but accurate pour still earns this share of the tip
    tipSlowAtPar: 3,           // ...reached at this many × par
    calibrateRuns: 3,          // N: good hand-made runs a machine needs before it runs (DESIGN.md §6.2)
    goodPourAccuracy: 0.7,     // a drink at or above this average accuracy is paid for and counts toward
                               // calibration; below it the customer sends it back (pays nothing). 0.7 ≈ 4.5% off.
    newestWeight: 2,           // the seat picks among unautomated recipes; the newest is this many times as likely
    customerDelaySec: 1,       // pause between one customer leaving and the next sitting down
    machineSec: 6,             // a machine makes one drink every this many seconds
    startSlots: 2,             // menu slots at the start
  },

  // Recipes. value: $ per drink (hand-made drinks add a tip); unlock: $ for the recipe card
  // (0 = known from the start); machine: $ for its machine. lines: [ingredient, min mL, max mL,
  // units the recipe may write that line in]. Names and colours live in src/content/bar.js.
  recipes: {
    water: { value: 1, unlock: 0, machine: 8, lines: [['water', 150, 250, ['mL']]] },
    coffee: { value: 3, unlock: 8, needs: 'glasses', machine: 45,
      lines: [['hot water', 140, 200, ['cL']], ['coffee concentrate', 20, 40, ['mL', 'cL']]] },
    juice: { value: 5, unlock: 40, machine: 120,
      lines: [['juice concentrate', 30, 60, ['cL', 'mL']], ['water', 100, 180, ['L']]] },
    fizz: { value: 8, unlock: 150, machine: 300,
      lines: [['ration syrup', 30, 60, ['fl oz']], ['soda water', 110, 170, ['fl oz', 'cup']]] },
  },
  // Ingredient stock: what a drink uses up (water is free). pack: servings per purchase, cost: $,
  // starter: free servings that come with learning the recipe.
  stock: {
    coffee: { starter: 10, item: 'coffee concentrate', pack: 20, cost: 8 },
    juice: { starter: 10, item: 'juice concentrate', pack: 20, cost: 15 },
    fizz: { starter: 10, item: 'ration syrup', pack: 20, cost: 25 },
  },
  // Other shop items. cost: $.
  shop: {
    glasses: { cost: 4 },      // real glasses: needed before any recipe beyond water
    slot3: { cost: 60 },       // a third menu slot (permits replace this in milestone 5)
    slot4: { cost: 250, needs: 'slot3' },
  },

  // ---- Crises (DESIGN.md §6.3, CRISES.md) -----------------------------
  crisis: {
    firstAfterSec: 120,        // game seconds of having a machine on the menu before the first crisis
    gapSec: [180, 360],        // then a random gap in this range...
    gapGrowth: 1.5,            // ...that grows by this factor after each crisis
    firmwareSpeedup: 0.85,     // Firmware Update reward: that machine's period × this
    puristTipMult: 8,          // The Purist pays this many drinks' worth on top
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
};
