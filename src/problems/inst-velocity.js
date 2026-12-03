import { B } from '../balance.js';
import { OS, fa, M, Q, MU, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';

export function polyStr(c) { // c = [c3, c2, c1, c0]
  const terms = [];
  const pw = ['t^3', 't^2', 't', ''];
  c.forEach((k, i) => {
    if (k === 0) return;
    const sign = k < 0 ? '−' : '+';
    const mag = Math.abs(k);
    const coef = (mag === 1 && pw[i]) ? '' : fmtVal(mag);
    terms.push({ sign, s: `${coef}${pw[i]}` });
  });
  if (!terms.length) return '0';
  return terms.map((t, i) => i === 0 ? (t.sign === '−' ? '-' : '') + t.s : ` ${t.sign === '−' ? '-' : '+'} ${t.s}`).join(''); // TeX
}

export default {
  id: 'inst-velocity', title: 'Instantaneous velocity (derivative)', section: '3.2',
  openstax: OS + '3-2-instantaneous-velocity-and-speed', par: 35,
  generate(rng, difficulty = 1, opts = {}) {
    for (;;) {
      const dec = difficulty === 3;
      const r = (lo, hi) => dec ? Math.round(rng.float(lo, hi) * 10) / 10 : rng.int(lo, hi);
      const c3 = difficulty === 1 ? 0 : r(-2, 2);
      const c2 = r(-6, 6), c1 = r(-12, 12), c0 = rng.int(0, 50);
      if (c3 === 0 && c2 === 0) continue;
      const t = rng.int(1, 8);
      const answer = 3 * c3 * t * t + 2 * c2 * t + c1;
      if (Math.abs(answer) < 0.5) continue;
      const c = [c3, c2, c1, c0];
      const dcoef = [0, 3 * c3, 2 * c2, c1];
      const steps = [`${M(`v(t) = ${FR('dx', 'dt')}`)}. Differentiate term by term: ${M(`${FR('d', 'dt')} t^n = n t^{n-1}`)}.`,
        `${M(`v(t) = ${polyStr(dcoef)}`)} (in ${MU('m/s')}).`, `${M(`v(${t}) = ${fmtVal(3 * c3)}(${t})^2 + (${fmtVal(2 * c2)})(${t}) + (${fmtVal(c1)})`)}.`,
        ANS(answer, 'm/s', `v(${t})`)];
      return { type: 'inst-velocity', prompt: `The docking ring's position is ${M(`x(t) = ${polyStr(c)}`)} (${MU('m')}, ${M('t')} in ${MU('s')}). What is its velocity at ${M(`t = ${Q(t, 's')}`)}?`,
        params: { c, t }, answer, unit: 'm/s', tol: opts.tol ?? B.pod.tolD, grade: 'rel', steps };
    }
  },
};
