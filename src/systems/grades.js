// The one grade curve (SPEC §9.3): grade n costs base × growthⁿ and gives A × ln(1 + n) / ln(1 + max) of its maximum.
import { B } from '../balance.js';

export function gradeCurve(n) { return n <= 0 ? 0 : Math.log(1 + n) / Math.log(1 + B.grades.max); }
export function gradeCost(base, n) { return Math.round(base * Math.pow(B.grades.growth, n)); }
