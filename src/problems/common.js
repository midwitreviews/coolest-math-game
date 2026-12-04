// Shared helpers for problem generators.
import { fmtVal } from '../lib/format.js';
export const OS = 'https://openstax.org/books/university-physics-volume-1/pages/';
// The canonical way an answer is written in the final step (tests check for it).
export function fa(x) { return fmtVal(x, 4); }
export function sup(n) {
  const map = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return String(n).split('').map(c => map[c] ?? c).join('');
}
export function deg(r) { return r * 180 / Math.PI; }
export function rad(d) { return d * Math.PI / 180; }
export function norm360(d) { return ((d % 360) + 360) % 360; }

// ---- math markup helpers (rendered by src/tex.js; see its header for the syntax) ----
// tn: a number as TeX (e-notation becomes a × 10^b). Accepts numbers or numeric strings.
export function tn(x) {
  const s = typeof x === 'number' ? String(x) : String(x);
  const m = /^(-?[\d.]+)e([+-]?\d+)$/i.exec(s);
  return m ? `${m[1]} \\times 10^{${Number(m[2])}}` : s;
}
export const M = s => `\\(${s}\\)`;                                  // inline math in prose
export const U = unit => `\\unit{${unit}}`;                          // a unit (inside math)
export const Q = (v, unit) => `${tn(v)}\\,\\unit{${unit}}`;          // quantity (inside math)
export const MQ = (v, unit) => M(Q(v, unit));                        // quantity in prose
export const MU = unit => M(U(unit));                                // bare unit in prose
export const FR = (a, b) => `\\frac{${a}}{${b}}`;
// The final step's answer, "Answer: 12.5 mL", as math.
export const ANS = (x, unit, lhs = '') => `Answer: ${M(`${lhs ? lhs + ' = ' : ''}${unit ? Q(fa(x), unit) : tn(fa(x))}`)}`;
