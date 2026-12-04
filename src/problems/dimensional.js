import { OS, M } from './common.js';

// [name, symbol, [M, L, T]]
export const QTY = {
  m: ['mass', 'm', [1, 0, 0]], x: ['distance', 'x', [0, 1, 0]], t: ['time', 't', [0, 0, 1]],
  v: ['speed', 'v', [0, 1, -1]], a: ['acceleration', 'a', [0, 1, -2]], F: ['force', 'F', [1, 1, -2]],
  E: ['energy', 'E', [1, 2, -2]], A: ['area', 'A', [0, 2, 0]], V: ['volume', 'V', [0, 3, 0]],
  rho: ['density', '\\rho', [1, -3, 0]], P: ['power', 'P', [1, 2, -3]], p: ['momentum', 'p', [1, 1, -1]],
  f: ['frequency', 'f', [0, 0, -1]],
};
const KEYS = Object.keys(QTY);
const NS = [-3, -2, -1, 1, 2, 3];
const AS = [1, 2, -1];
const eq = (u, w) => u.every((c, i) => c === w[i]);

// Enumerate every L = k · X^a · Y^n that balances (integer n).
export const COMBOS = [];
for (const L of KEYS) for (const X of KEYS) for (const Y of KEYS) {
  if (L === X || L === Y || X === Y) continue;
  for (const a of AS) for (const n of NS) {
    const lhs = QTY[L][2], dx = QTY[X][2], dy = QTY[Y][2];
    const rhs = dx.map((c, i) => a * c + n * dy[i]);
    if (eq(lhs, rhs)) COMBOS.push({ L, X, Y, a, n });
  }
}
const dimStr = d => ['M', 'L', 'T'].map((s, i) => d[i] === 0 ? '' : d[i] === 1 ? `\\mathrm{${s}}` : `\\mathrm{${s}}^{${d[i]}}`).join('') || '1';

export default {
  id: 'dimensional', title: 'Dimensional analysis', section: '1.4',
  openstax: OS + '1-4-dimensional-analysis', par: 40,
  generate(rng, difficulty = 1) {
    const d = Math.min(3, Math.max(1, difficulty));
    const pool = COMBOS.filter(c => d === 1 ? (c.a === 1 && c.n > 0 && c.n <= 2) : d === 2 ? Math.abs(c.n) <= 2 : true);
    const c = rng.pick(pool);
    const [Ln, Ls, Ld] = QTY[c.L], [Xn, Xs, Xd] = QTY[c.X], [Yn, Ys, Yd] = QTY[c.Y];
    const xa = c.a === 1 ? Xs : `${Xs}^{${c.a}}`;
    const prompt = `Find ${M('n')} so that ${M(`${Ls} = k \\cdot ${xa} \\cdot ${Ys}^{n}`)} is dimensionally consistent (${M('k')} has no units). ${M(Ls)} is ${Ln}, ${M(Xs)} is ${Xn}, ${M(Ys)} is ${Yn}.`;
    // pick a dimension where Y is nonzero to solve
    const i = Yd.findIndex(v => v !== 0);
    const dimName = ['M', 'L', 'T'][i];
    const steps = [
      `Dimensions: ${M(`[${Ls}] = ${dimStr(Ld)}`)}, ${M(`[${Xs}] = ${dimStr(Xd)}`)}, ${M(`[${Ys}] = ${dimStr(Yd)}`)}.`,
      `Match the power of ${dimName} on both sides: ${M(`${Ld[i]} = ${c.a} \\cdot (${Xd[i]}) + n \\cdot (${Yd[i]})`)}.`,
      `Solve: ${M(`n = ${'\\frac'}{${Ld[i]} - (${c.a * Xd[i]})}{${Yd[i]}}`)}. Check the other dimensions agree.`,
      `Answer: ${M(`n = ${c.n}`)}.`,
    ];
    return { type: 'dimensional', prompt, params: { L: c.L, X: c.X, Y: c.Y, a: c.a }, answer: c.n,
      unit: 'n =', tol: 0.5, grade: 'abs', steps, exponent: true };
  },
};
