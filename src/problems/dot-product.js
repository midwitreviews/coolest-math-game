import { B as BAL } from '../balance.js';
import { OS, fa, rad, deg } from './common.js';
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
        return { type: 'dot-product', prompt: `A = (${ax}, ${ay}) N, B = (${bx}, ${by}) m. Find A · B.`,
          params: { mode, ax, ay, bx, by }, answer: ans, unit: 'J', tol: 0.05, grade: 'rel',
          steps: [`A · B = AₓBₓ + A_yB_y.`, `= (${ax})(${bx}) + (${ay})(${by}) = ${ax * bx} + ${ay * by}.`, `Answer: ${fa(ans)} J.`] };
      }
      if (mode === 'polar') {
        const A = rng.int(5, 60), Bm = rng.int(5, 60), phi = rng.int(0, 180);
        const ans = A * Bm * Math.cos(rad(phi));
        if (Math.abs(Math.cos(rad(phi))) < 0.1) continue;
        return { type: 'dot-product', prompt: `|A| = ${A} N, |B| = ${Bm} m, and the angle between them is ${phi}°. Find A · B.`,
          params: { mode, A, B: Bm, phi }, answer: ans, unit: 'J', tol: 0.05, grade: 'rel',
          steps: [`A · B = |A||B| cos φ.`, `= ${A} × ${Bm} × cos(${phi}°) = ${A * Bm} × ${fmtVal(Math.cos(rad(phi)), 5)}.`, `Answer: ${fa(ans)} J.`] };
      }
      if (mode === 'proj') {
        const vx = opts.vx ?? rng.int(-80, 80), vy = opts.vy ?? rng.int(-80, 80), th = opts.th ?? rng.int(0, 359);
        const ans = vx * Math.cos(rad(th)) + vy * Math.sin(rad(th));
        if (Math.abs(ans) < 0.1 * Math.hypot(vx, vy)) { if (opts.vx !== undefined) opts = {}; continue; }
        return { type: 'dot-product', prompt: `Debris velocity v = (${vx}, ${vy}) m/s. The shield's normal n̂ points at ${th}°. Find the component of v along n̂ (v · n̂).`,
          params: { mode, vx, vy, th }, answer: ans, unit: 'm/s', tol: opts.tol ?? BAL.turret.shieldTol, grade: 'rel',
          steps: [`n̂ = (cos ${th}°, sin ${th}°) = (${fmtVal(Math.cos(rad(th)), 5)}, ${fmtVal(Math.sin(rad(th)), 5)}).`,
            `v · n̂ = vₓ cos θ + v_y sin θ = (${vx})(${fmtVal(Math.cos(rad(th)), 5)}) + (${vy})(${fmtVal(Math.sin(rad(th)), 5)}).`, `Answer: ${fa(ans)} m/s.`] };
      }
      // angle between
      const ax = rng.int(-20, 20), ay = rng.int(-20, 20), bx = rng.int(-20, 20), by = rng.int(-20, 20);
      const ma = Math.hypot(ax, ay), mb = Math.hypot(bx, by);
      if (ma < 3 || mb < 3) continue;
      const c = (ax * bx + ay * by) / (ma * mb);
      const ans = deg(Math.acos(Math.max(-1, Math.min(1, c))));
      if (ans < 5 || ans > 175) continue;
      return { type: 'dot-product', prompt: `A = (${ax}, ${ay}), B = (${bx}, ${by}). Find the angle between A and B, in degrees.`,
        params: { mode: 'angle', ax, ay, bx, by }, answer: ans, unit: '°', tol: 8, grade: 'angle',
        steps: [`cos φ = (A · B) / (|A||B|).`, `A · B = ${ax * bx + ay * by}, |A| = ${fmtVal(ma, 5)}, |B| = ${fmtVal(mb, 5)}, so cos φ = ${fmtVal(c, 5)}.`, `Answer: φ = ${fa(ans)}°.`] };
    }
  },
};
