// Answer parsing and grading (SPEC §2.2).
import { B } from '../balance.js';

const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
export function parseNumber(str) {
  if (typeof str === 'number') return isFinite(str) ? str : null;
  if (str == null) return null;
  const s = String(str).trim().replace(/−/g, '-').replace(/,/g, '');
  if (!NUM_RE.test(s)) return null;
  const v = Number(s);
  return isFinite(v) ? v : null;
}

// Significant figures in a typed number string. Trailing zeros in a number without a
// decimal point are not significant ("520" → 2, "520." → 3).
export function countSigFigs(str) {
  let s = String(str).trim().replace(/−/g, '-').replace(/^[+-]/, '');
  s = s.split(/[eE]/)[0];
  if (s.includes('.')) {
    const digits = s.replace('.', '').replace(/^0+/, '');
    return digits.length || 1;
  }
  const d = s.replace(/^0+/, '').replace(/0+$/, '');
  return d.length || 1;
}

export function angleDiff(a, b) {
  let d = ((a - b) % 360 + 360) % 360;
  return d > 180 ? 360 - d : d;
}

// Error of a numeric value against a problem, in the problem's own error space.
export function errorOf(problem, value) {
  const a = problem.answer;
  switch (problem.grade) {
    case 'angle': return angleDiff(value, a);
    case 'abs': return Math.abs(value - a);
    case 'log': return value > 0 ? Math.abs(Math.log10(value / a)) : Infinity;
    default:
      if (Math.abs(a) < B.grading.nearZeroAbs) return Math.abs(value - a);
      return Math.abs(value - a) / Math.abs(a);
  }
}

export function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
export function accuracyFromError(e, tol) { return clamp(1 - e / tol, 0, 1); }

// Minigame grading: continuous accuracy. tolMult widens the tolerance (gear).
export function gradeMinigame(problem, input, tolMult = 1) {
  if (problem.grade === 'sigfig') return gradeSigfig(problem, input);
  const v = parseNumber(input);
  if (v === null) return { valid: false, accuracy: 0, e: Infinity, perfect: false };
  const e = errorOf(problem, v);
  const tol = problem.tol * tolMult;
  const perfectThr = problem.grade === 'rel' || !problem.grade ? B.grading.perfectThreshold : tol * B.grading.perfectFracNonRel;
  return { valid: true, value: v, e, accuracy: accuracyFromError(e, tol), perfect: e <= perfectThr };
}

function gradeSigfig(problem, input) {
  const v = parseNumber(input);
  if (v === null) return { valid: false, accuracy: 0, e: Infinity, perfect: false, correct: false };
  const valueOk = Math.abs(v - problem.answer) <= 1e-9 * Math.max(1, Math.abs(problem.answer));
  const sfOk = countSigFigs(input) === problem.sigfigs;
  const close = Math.abs(v - problem.answer) / Math.abs(problem.answer) < 0.01;
  const correct = valueOk && sfOk;
  return { valid: true, value: v, e: correct ? 0 : 1, correct, valueOk, sfOk,
    accuracy: correct ? 1 : close ? 0.3 : 0, perfect: correct };
}

// Boss grading: pass/fail at the boss tolerance. Returns { correct, precisionMult }.
export function gradeBoss(problem, input, precisionOn = false) {
  if (problem.grade === 'sigfig') {
    const g = gradeSigfig(problem, input);
    return { valid: g.valid, correct: g.correct, precisionMult: 1, g };
  }
  const v = parseNumber(input);
  if (v === null) return { valid: false, correct: false, precisionMult: 1 };
  const e = errorOf(problem, v);
  let limit, relLike;
  switch (problem.grade) {
    case 'angle': limit = B.boss.angleTolDeg; relLike = e / 100; break; // 0.1° counts like 0.1%
    case 'abs': limit = B.boss.absTol; relLike = null; break;
    case 'log': limit = Math.log10(B.boss.fermiFactor); relLike = null; break;
    default: limit = B.boss.tolerance; relLike = e;
  }
  const correct = e <= limit + 1e-12;
  let precisionMult = 1;
  if (correct && precisionOn && relLike !== null) {
    for (const row of B.boss.precision) if (relLike <= row.within) { precisionMult = row.mult; break; }
  }
  return { valid: true, correct, precisionMult, e, value: v };
}
