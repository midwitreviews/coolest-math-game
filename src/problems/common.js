// Shared helpers for problem generators.
import { fmtVal } from '../format.js';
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
