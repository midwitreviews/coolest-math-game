import { B as BAL } from '../balance.js';
import { OS, fa, rad, deg, M, Q, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';

export default {
  id: 'dot-product', title: 'Scalar (dot) product', section: '2.4',
  openstax: OS + '2-4-products-of-vectors', par: 40,
  generate(rng, difficulty = 1, opts = {}) {
    const mode = opts.mode ?? (difficulty === 1 ? 'comp' : rng.pick(['comp', 'polar', 'proj', 'angle']));
    for (;;) {
      if (mode === 'comp') {
        const ax = rng.int(-20, 20), ay = rng.int(-20, 20), bx = rng.int(-20, 20), by = rng.int(-20, 20);
        const ans = ax * bx + ay * by;
        if (Math.abs(ans) < 0.1 * Math.hypot(ax, ay) * Math.hypot(bx, by) || ans === 0) continue;
        return { type: 'dot-product', prompt: `${M(`\\vec{A} = (${ax}, ${ay})\\,\\unit{N}`)}, ${M(`\\vec{B} = (${bx}, ${by})\\,\\unit{m}`)}. Find ${M('\\vec{A} \\cdot \\vec{B}')}.`,
          params: { mode, ax, ay, bx, by }, answer: ans, unit: 'J', tol: 0.05, grade: 'rel',
          steps: [`${M('\\vec{A} \\cdot \\vec{B} = A_x B_x + A_y B_y')}.`, `${M(`= (${ax})(${bx}) + (${ay})(${by}) = ${ax * bx} + ${ay * by}`)}.`, ANS(ans, 'J', '\\vec{A} \\cdot \\vec{B}')] };
      }
      if (mode === 'polar') {
        const A = rng.int(5, 60), Bm = rng.int(5, 60), phi = rng.int(0, 180);
        const ans = A * Bm * Math.cos(rad(phi));
        if (Math.abs(Math.cos(rad(phi))) < 0.1) continue;
        return { type: 'dot-product', prompt: `${M(`|\\vec{A}| = ${Q(A, 'N')}`)}, ${M(`|\\vec{B}| = ${Q(Bm, 'm')}`)}, and the angle between them is ${M(`${phi}°`)}. Find ${M('\\vec{A} \\cdot \\vec{B}')}.`,
          params: { mode, A, B: Bm, phi }, answer: ans, unit: 'J', tol: 0.05, grade: 'rel',
          steps: [`${M('\\vec{A} \\cdot \\vec{B} = |\\vec{A}||\\vec{B}| \\cos\\varphi')}.`, `${M(`= ${A} \\times ${Bm} \\times \\cos(${phi}°) = ${A * Bm} \\times ${fmtVal(Math.cos(rad(phi)), 5)}`)}.`, ANS(ans, 'J', '\\vec{A} \\cdot \\vec{B}')] };
      }
      if (mode === 'proj') {
        const vx = opts.vx ?? rng.int(-80, 80), vy = opts.vy ?? rng.int(-80, 80), th = opts.th ?? rng.int(0, 359);
        const ans = vx * Math.cos(rad(th)) + vy * Math.sin(rad(th));
        if (Math.abs(ans) < 0.1 * Math.hypot(vx, vy)) { if (opts.vx !== undefined) opts = {}; continue; }
        return { type: 'dot-product', prompt: `Debris velocity ${M(`\\vec{v} = (${vx}, ${vy})\\,\\unit{m/s}`)}. The shield's normal ${M('\\hat{n}')} points at ${M(`${th}°`)}. Find the component of ${M('\\vec{v}')} along ${M('\\hat{n}')} (that is, ${M('\\vec{v} \\cdot \\hat{n}')}).`,
          params: { mode, vx, vy, th }, answer: ans, unit: 'm/s', tol: opts.tol ?? BAL.turret.shieldTol, grade: 'rel',
          steps: [`${M(`\\hat{n} = (\\cos ${th}°, \\sin ${th}°) = (${fmtVal(Math.cos(rad(th)), 5)}, ${fmtVal(Math.sin(rad(th)), 5)})`)}.`,
            `${M(`\\vec{v} \\cdot \\hat{n} = v_x \\cos\\theta + v_y \\sin\\theta = (${vx})(${fmtVal(Math.cos(rad(th)), 5)}) + (${vy})(${fmtVal(Math.sin(rad(th)), 5)})`)}.`, ANS(ans, 'm/s', '\\vec{v} \\cdot \\hat{n}')] };
      }
      // angle between
      const ax = rng.int(-20, 20), ay = rng.int(-20, 20), bx = rng.int(-20, 20), by = rng.int(-20, 20);
      const ma = Math.hypot(ax, ay), mb = Math.hypot(bx, by);
      if (ma < 3 || mb < 3) continue;
      const c = (ax * bx + ay * by) / (ma * mb);
      const ans = deg(Math.acos(Math.max(-1, Math.min(1, c))));
      if (ans < 5 || ans > 175) continue;
      return { type: 'dot-product', prompt: `${M(`\\vec{A} = (${ax}, ${ay})`)}, ${M(`\\vec{B} = (${bx}, ${by})`)}. Find the angle between ${M('\\vec{A}')} and ${M('\\vec{B}')}, in degrees.`,
        params: { mode: 'angle', ax, ay, bx, by }, answer: ans, unit: '°', tol: 8, grade: 'angle',
        steps: [`${M(`\\cos\\varphi = ${FR('\\vec{A} \\cdot \\vec{B}', '|\\vec{A}||\\vec{B}|')}`)}.`, `${M(`\\vec{A} \\cdot \\vec{B} = ${ax * bx + ay * by}`)}, ${M(`|\\vec{A}| = ${fmtVal(ma, 5)}`)}, ${M(`|\\vec{B}| = ${fmtVal(mb, 5)}`)}, so ${M(`\\cos\\varphi = ${fmtVal(c, 5)}`)}.`, ANS(ans, '°', '\\varphi')] };
    }
  },
};
