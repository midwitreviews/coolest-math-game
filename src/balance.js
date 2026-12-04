// Every tunable number lives here. No magic numbers in game code.
// For now this only holds what the reused problem/grading code needs. Game numbers get
// added as the design doc (docs/DESIGN.md) settles them.
export const B = {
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
