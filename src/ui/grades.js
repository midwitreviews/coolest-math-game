// Grade badges α → ω (SPEC §9.3): ROYGBIV by grade, ω glows gold, hover shows the name.
import { h } from './dom.js';
import { gradeCurve } from '../systems/bar.js';

export const GRADE_LETTERS = 'αβγδεζηθικλμνξοπρστυφχψω';
export const GRADE_NAMES = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi',
  'omicron', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'chi', 'psi', 'omega'];
export const gradeLetter = n => (n > 0 ? GRADE_LETTERS[n - 1] : '–');
export function gradeTitle(n, what = '') {
  if (n <= 0) return `no grade yet${what ? ' · ' + what : ''}`;
  return `${GRADE_LETTERS[n - 1]} · ${GRADE_NAMES[n - 1]} · grade ${n} of 24 · ${Math.round(100 * gradeCurve(n))}% of max${what ? ' · ' + what : ''}`;
}
// Red (α) through violet (ψ); ω is gold.
export const gradeHue = n => Math.round((n - 1) * 275 / 23);
export function gradeBadge(n, what = '') {
  if (n <= 0) return h('span.gr.none', { title: gradeTitle(0, what) }, '–');
  const hue = gradeHue(n), dark = hue >= 30 && hue <= 190;
  return h('span.gr' + (n === 24 ? '.omega' : '') + (dark ? '.dark' : ''),
    { style: { background: `hsl(${hue},90%,${dark ? 55 : 50}%)` }, title: gradeTitle(n, what) }, GRADE_LETTERS[n - 1]);
}
// A name in its grade's colour, glowing brighter as the grade climbs (ω is gold and shimmers).
export function gradeName(n, text, tag = 'span') {
  if (n <= 0) return h(tag + '.gname', text);
  const f = n / 24;
  const col = n === 24 ? 'hsl(45,100%,62%)' : `hsl(${gradeHue(n)},95%,68%)`;
  const glow = n === 24 ? 'hsla(45,100%,60%,' : `hsla(${gradeHue(n)},100%,60%,`;
  return h(tag + '.gname' + (n === 24 ? '.omega' : ''), {
    style: { color: col, textShadow: `0 0 ${(2 + 14 * f).toFixed(1)}px ${glow}${(0.25 + 0.65 * f).toFixed(2)}), 0 0 ${(6 * f).toFixed(1)}px ${glow}${(0.5 * f).toFixed(2)})` },
  }, text);
}
