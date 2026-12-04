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
export function gradeBadge(n, what = '') {
  if (n <= 0) return h('span.gr.none', { title: gradeTitle(0, what) }, '–');
  const hue = Math.round((n - 1) * 275 / 23), dark = hue >= 30 && hue <= 190;
  return h('span.gr' + (n === 24 ? '.omega' : '') + (dark ? '.dark' : ''),
    { style: { background: `hsl(${hue},90%,${dark ? 55 : 50}%)` }, title: gradeTitle(n, what) }, GRADE_LETTERS[n - 1]);
}
