// Shared helpers for boss word-problem templates (SPEC §7).
//
// A template is { id, title, openstax: 'problems 24, 26, 28', generate(rng) → problem }.
// A problem is plain JSON (it is saved while on screen):
//   { template, title, openstax, intro, params, parts: [part, ...] }
// A part is one answer box. Every part has: q (its question, may be ''), kind, steps (worked
// solution, the last step states the answer), answerText (the answer as shown when revealed),
// and per kind:
//   num:    answer, unit, tol (relative) or tolAbs, alts (other accepted values), mistakes [{ v, hint }]
//   sig:    answer, answerStr, sigfigs, unit, mistakes [{ v, hint }]
//   log:    answer, unit (an estimate, graded within ×B.boss.fermiFactor)
//   qty:    answer (in base units), units [{ u, f }] (pick one), answerUnit, base, mistakes [{ v, hint }] (v in base units)
//   fields: fields [{ label, answer, tol | tolAbs, alts }], unit (shown after), fieldHints [hint per field], mistakes [{ vals, hint }]
//   pick:   options [{ tex, ok, why }] (tick every true one)
import { B } from '../balance.js';
import { fmtVal } from '../format.js';
import { tn } from '../problems/common.js';

export const OS1 = 'https://openstax.org/books/university-physics-volume-1/pages/1-problems';
export { tn };
export const M = s => `\\(${s}\\)`;
export const U = u => `\\unit{${u}}`;
export const Q = (v, u) => `${tn(v)}\\,\\unit{${u}}`;
export const MQ = (v, u) => M(Q(v, u));
export const MU = u => M(U(u));
export const FR = (a, b) => `\\frac{${a}}{${b}}`;

// Metric prefixes (powers of ten).
export const PREFIX = { P: 15, T: 12, G: 9, M: 6, k: 3, '': 0, c: -2, m: -3, 'μ': -6, n: -9, p: -12, f: -15 };
export const ENG_PREFIXES = ['f', 'p', 'n', 'μ', 'm', '', 'k', 'M', 'G', 'T', 'P']; // powers of 1000

// x with exactly sf significant figures, as a string; e-notation when |x| ≥ 1e4 or < 1e-3.
export function sfStr(x, sf) {
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e4 || ax < 1e-3) {
    const [m, e] = x.toExponential(sf - 1).split('e');
    return `${m}e${Number(e)}`;
  }
  const s = x.toPrecision(sf);
  return s.includes('e') ? `${Number(s)}` : s;
}
// Always scientific: "5.77e-4".
export function sci(x, sf) {
  const [m, e] = x.toExponential(sf - 1).split('e');
  return `${m}e${Number(e)}`;
}
export function rnd(x, sf) { return Number(x.toPrecision(sf)); }
// A number for working shown in steps (4 significant figures, e-notation when needed).
export const w = x => tn(fmtVal(x, 4));

// ---- part constructors -----------------------------------------------------------
const fin = (part) => { part.steps = [...part.steps, `Answer: ${part.answerText}`]; return part; };
export function num(answer, unit, steps, opts = {}) {
  const shown = opts.shown ?? fmtVal(answer, 4);
  return fin({ kind: 'num', q: opts.q ?? '', answer, unit, steps, tol: opts.tol ?? B.boss.tolerance, tolAbs: opts.tolAbs,
    alts: opts.alts ?? [], mistakes: (opts.mistakes ?? []).filter(m => isFinite(m.v)),
    answerText: opts.answerText ?? M(unit ? Q(shown, unit) : tn(shown)) });
}
export function sig(answerStr, sigfigs, unit, steps, opts = {}) {
  return fin({ kind: 'sig', q: opts.q ?? '', answer: Number(answerStr), answerStr, sigfigs, unit, steps,
    mistakes: opts.mistakes ?? [], answerText: M(unit ? Q(answerStr, unit) : tn(answerStr)) });
}
export function est(answer, unit, steps, opts = {}) {
  return fin({ kind: 'log', q: opts.q ?? '', answer, unit, steps, maxTries: B.boss.maxTriesGuessable,
    answerText: `about ${M(tn(sfStr(answer, 2)))} ${unit}` });
}
// Pick-a-prefix: answer is in base units; the player types a number and picks a unit.
export function qty(answer, base, prefixes, steps, opts = {}) {
  const units = prefixes.map(p => ({ u: p + base, f: Math.pow(10, PREFIX[p]) }));
  const best = units.find(x => { const v = Math.abs(answer) / x.f; return v >= 1 - 1e-9 && v < 1000 - 1e-9; });
  return fin({ kind: 'qty', q: opts.q ?? '', answer, base, units, answerUnit: best.u, steps,
    mistakes: (opts.mistakes ?? []).filter(m => isFinite(m.v)),
    answerText: M(Q(opts.shown ?? fmtVal(answer / best.f, 4), best.u)) });
}
export function fields(list, steps, opts = {}) {
  return fin({ kind: 'fields', q: opts.q ?? '', unit: opts.unit ?? '', layout: opts.layout ?? 'list',
    fields: list.map(f => ({ alts: [], ...f, tol: f.tolAbs === undefined ? (f.tol ?? B.boss.tolerance) : undefined })),
    fieldHints: opts.fieldHints ?? [], mistakes: opts.mistakes ?? [], steps, maxTries: opts.maxTries,
    answerText: opts.answerText ?? list.map(f => `${f.label} ${M(tn(fmtVal(f.answer, 4)))}`).join(', ') });
}
export function pick(options, steps, opts = {}) {
  return fin({ kind: 'pick', q: opts.q ?? '', options, steps, maxTries: B.boss.maxTriesGuessable,
    answerText: options.filter(o => o.ok).map(o => M(o.tex)).join(', ') || 'none of them' });
}

// ---- dimensions ------------------------------------------------------------------
// A dimension is { M, L, T } exponents.
export const D = (M = 0, L = 0, T = 0) => ({ M, L, T });
export const dmul = (a, b) => D(a.M + b.M, a.L + b.L, a.T + b.T);
export const dpow = (a, n) => D(a.M * n, a.L * n, a.T * n);
export const deq = (a, b) => a.M === b.M && a.L === b.L && a.T === b.T;
export function dimTex(d) {
  const parts = [];
  for (const k of ['M', 'L', 'T']) if (d[k]) parts.push(d[k] === 1 ? k : `${k}^{${d[k]}}`);
  return parts.length ? parts.join('\\,') : '1';
}
// SI unit exponents { kg, m, s } as TeX.
export function siTex(e) {
  const parts = [];
  for (const k of ['kg', 'm', 's']) if (e[k]) parts.push(e[k] === 1 ? `\\unit{${k}}` : `\\unit{${k}}^{${e[k]}}`);
  return parts.length ? parts.join('\\,') : '1';
}

// Pick n distinct items.
export function pickN(rng, arr, n) { return rng.shuffle(arr).slice(0, n); }
