// Nutrient Lab bag labels (SPEC §5.2, OpenStax 1.4 dimensional analysis): a formula with a constant k, e.g.
// D = k · V · t (D in g, V in L, t in days). Units of k? Difficulty 1–2: pick from 4. Difficulty 3 (Hydroponics Lv 7):
// k's units are written out with one exponent missing; type it.
import { OS, M, FR } from './common.js';

// Units are maps { symbol: power }. A factor's unit can be compound ('mL/min').
const u = (...pairs) => Object.fromEntries(pairs);
export const NUTRIENT_TEMPLATES = [
  { id: 'dose', what: 'feed dose', L: ['D', 'dose', u(['g', 1])], F: [['V', 'water volume', u(['L', 1]), 1], ['t', 'time', u(['day', 1]), 1]] },
  { id: 'uptake', what: 'root uptake', L: ['Q', 'water taken up', u(['mL', 1])], F: [['r', 'root radius', u(['cm', 1]), 2], ['t', 'time', u(['h', 1]), 1]] },
  { id: 'pump', what: 'pump setting', L: ['N', 'nutrient pumped', u(['g', 1])], F: [['V', 'tank volume', u(['L', 1]), 1], ['t', 'cycle time', u(['min', 1]), -1]] },
  { id: 'drag', what: 'fan setting', L: ['F', 'drag on a leaf', u(['N', 1])], F: [['v', 'air speed', u(['m', 1], ['s', -1]), 2]] },
  { id: 'light', what: 'lamp timer', L: ['E', 'light energy', u(['J', 1])], F: [['P', 'lamp power', u(['W', 1]), 1], ['t', 'time', u(['h', 1]), 1]] },
  { id: 'growth', what: 'growth booster', L: ['h', 'height gained', u(['cm', 1])], F: [['N', 'nutrient dose', u(['g', 1]), 1], ['t', 'time', u(['day', 1]), 2]] },
  { id: 'mist', what: 'mister', L: ['m', 'mist mass', u(['g', 1])], F: [['f', 'spray rate', u(['mL', 1], ['min', -1]), 1], ['t', 'spray time', u(['min', 1]), 1]] },
  { id: 'salt', what: 'salt mix', L: ['c', 'salt concentration', u(['mg', 1], ['L', -1])], F: [['m', 'salt added', u(['g', 1]), 1], ['V', 'water volume', u(['L', 1]), -1]] },
  { id: 'drip', what: 'drip line', L: ['R', 'drip rate', u(['mL', 1], ['h', -1])], F: [['p', 'pressure', u(['kPa', 1]), 1], ['d', 'tube length', u(['m', 1]), -1]] },
];

// --- unit maps --------------------------------------------------------------
const clean = m => Object.fromEntries(Object.entries(m).filter(([, p]) => p !== 0));
export function mul(a, b, s = 1) { const o = { ...a }; for (const [k, p] of Object.entries(b)) o[k] = (o[k] ?? 0) + s * p; return clean(o); }
export const pow = (a, n) => clean(Object.fromEntries(Object.entries(a).map(([k, p]) => [k, p * n])));
export const unitKey = m => Object.entries(clean(m)).sort(([a], [b]) => a.localeCompare(b)).map(([k, p]) => `${k}^${p}`).join(' ');
// Π factorᵖ: what multiplies k on the right-hand side.
export const rhsUnits = t => t.F.reduce((acc, [, , un, p]) => mul(acc, pow(un, p)), {});
// k = L ÷ (Π factorᵖ)
export const kUnits = t => mul(t.L[2], rhsUnits(t), -1);

const ORDER = ['mg', 'g', 'N', 'J', 'W', 'kPa', 'mL', 'L', 'm', 'cm', 'day', 'h', 'min', 's'];
const sorted = m => Object.entries(m).sort(([a], [b]) => ORDER.indexOf(a) - ORDER.indexOf(b));
const part = ([k, p]) => `\\unit{${k}}${Math.abs(p) === 1 ? '' : `^{${Math.abs(p)}}`}`;
// As a fraction: g·min over L.
export function unitTex(m) {
  const e = sorted(m), num = e.filter(([, p]) => p > 0).map(part).join(' \\cdot '), den = e.filter(([, p]) => p < 0).map(part).join(' \\cdot ');
  if (!num && !den) return '\\text{no units}';
  return den ? FR(num || '1', den) : num;
}
// As a product with signed powers, one of them blank: g · L^{?} · day^{-1}.
function productTex(m, blank) {
  return sorted(m).map(([k, p]) => `\\unit{${k}}${k === blank ? '^{\\,?}' : p === 1 ? '' : `^{${p}}`}`).join(' \\cdot ');
}
const unitText = un => sorted(un).map(([k, p]) => (p === 1 ? k : `${k}^${p}`)).join('·');
function formulaTex(t) {
  const num = t.F.filter(f => f[3] > 0).map(([s, , , p]) => (p === 1 ? s : `${s}^{${p}}`));
  const den = t.F.filter(f => f[3] < 0).map(([s, , , p]) => (p === -1 ? s : `${s}^{${-p}}`));
  const n = num.length ? num.join(' \\cdot ') : '1';
  return `${t.L[0]} = k \\cdot ${den.length ? FR(n, den.join(' \\cdot ')) : n}`;
}

// Wrong answers students actually give: multiplying instead of dividing, flipping the fraction, forgetting a power or a factor.
function distractors(t, rng) {
  const right = kUnits(t), L = t.L[2], R = rhsUnits(t), out = [];
  out.push(mul(L, R));                          // multiplied instead of divided
  out.push(mul(R, L, -1));                      // the fraction upside down
  for (let i = 0; i < t.F.length; i++) {
    const [, , un, p] = t.F[i];
    out.push(mul(right, pow(un, p)));           // forgot that factor
    out.push(mul(right, pow(un, 2 * p)));       // that factor's power with the wrong sign
    if (Math.abs(p) === 2) out.push(mul(right, pow(un, p / 2))); // forgot the square
  }
  const seen = new Set([unitKey(right)]), uniq = [];
  for (const m of rng.shuffle(out)) { const k = unitKey(m); if (!seen.has(k) && Object.keys(m).length) { seen.add(k); uniq.push(m); } }
  return uniq.slice(0, 3);
}

export default {
  id: 'nutrient', title: 'Nutrient formulas (units of a constant)', section: '1.4',
  openstax: OS + '1-4-dimensional-analysis', par: 30,
  generate(rng, difficulty = 1, opts = {}) {
    const t = opts.template ? NUTRIENT_TEMPLATES.find(x => x.id === opts.template) : rng.pick(NUTRIENT_TEMPLATES);
    const right = kUnits(t);
    const given = [[t.L[0], t.L[1], t.L[2]], ...t.F.map(([s, n, un]) => [s, n, un])]
      .map(([s, n, un]) => `${M(s)} is the ${n} in ${M(unitTex(un))}`).join(', ');
    const label = `Nutrient bag (${t.what}): ${M(formulaTex(t))}, where ${given}.`;
    const solve = [
      `Every term must have the same units, so ${M(`[${t.L[0]}] = [k] \\cdot [${formulaTex(t).split('= k \\cdot ')[1]}]`)}.`,
      `The right-hand side without k is in ${M(unitTex(rhsUnits(t)))}.`,
      `So ${M(`[k] = ${FR(unitTex(t.L[2]), unitTex(rhsUnits(t)))} = ${unitTex(right)}`)}.`,
    ];
    if (difficulty >= 3) {
      const keys = Object.keys(right), hard = keys.filter(x => right[x] !== 1), blank = rng.pick(hard.length ? hard : keys), n = right[blank];
      return {
        type: 'nutrient', prompt: `${label} ${M('k')} is in ${M(productTex(right, blank))}. What is the missing power of ${M(`\\unit{${blank}}`)}?`,
        params: { template: t.id, mode: 'exponent', blank }, answer: n, unit: 'power', exponent: true, expLabel: 'power =', tol: 0.5, grade: 'abs',
        steps: [...solve, `Written as a product: ${M(productTex(right))}, so the power of ${M(`\\unit{${blank}}`)} is ${n}.`, `Answer: ${M(`${n}`)}`],
      };
    }
    const options = rng.shuffle([right, ...distractors(t, rng)]);
    const k = options.findIndex(m => unitKey(m) === unitKey(right));
    return {
      type: 'nutrient', prompt: `${label} What are the units of ${M('k')}?`,
      params: { template: t.id, mode: 'choice' }, choices: options.map(unitTex), choiceKeys: options.map(unitKey), choiceText: options.map(unitText),
      answer: k + 1, unit: '', tol: 0.5, grade: 'abs',
      steps: [...solve, `Answer: option ${k + 1}, ${M(unitTex(right))}`],
    };
  },
};
