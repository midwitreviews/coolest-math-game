import { OS, fa, rad, deg, norm360, M, Q, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';
import { angleOf } from './vec-angle.js';

export default {
  id: 'vec-add', title: 'Adding and subtracting vectors', section: '2.3',
  openstax: OS + '2-3-algebra-of-vectors', par: 40,
  generate(rng, difficulty = 1, opts = {}) {
    const mode = opts.mode ?? rng.pick(['mag', 'angle', 'diffmag', 'aim']);
    if (mode === 'aim') {
      const P = opts.turret ?? { x: rng.int(-200, 200), y: rng.int(-200, 200) };
      let T = opts.target;
      while (!T || Math.hypot(T.x - P.x, T.y - P.y) < 50) T = { x: rng.int(-500, 500), y: rng.int(-500, 500) };
      const dx = T.x - P.x, dy = T.y - P.y;
      const answer = angleOf(dx, dy);
      const steps = [`Aim vector = target − turret: ${M(`(${T.x} - (${P.x}),\\ ${T.y} - (${P.y})) = (${dx}, ${dy})\\,\\unit{m}`)}.`,
        `Angle of ${M(`(${dx}, ${dy})`)}: ${M(`\\arctan ${FR(`|${dy}|`, `|${dx}|`)}`)}, then fix the quadrant.`, ANS(answer, '°', '\\theta')];
      return { type: 'vec-add', prompt: opts.prompt ?? `A turret is mounted at ${M(`(${P.x}, ${P.y})\\,\\unit{m}`)}. A target is at ${M(`(${T.x}, ${T.y})\\,\\unit{m}`)}. At what angle (CCW from +x) should the turret aim?`,
        params: { mode, P, T }, answer, unit: '°', tol: opts.tol ?? 8, grade: 'angle', steps };
    }
    for (;;) {
      const polar = difficulty >= 2;
      let ax, ay, bx, by, desc, A, B, ta, tb;
      if (polar) {
        A = rng.int(20, 300); B = rng.int(20, 300); ta = rng.int(0, 359); tb = rng.int(0, 359);
        ax = A * Math.cos(rad(ta)); ay = A * Math.sin(rad(ta)); bx = B * Math.cos(rad(tb)); by = B * Math.sin(rad(tb));
        desc = `${M(`\\vec{A} = ${Q(A, 'm')}`)} at ${M(`${ta}°`)}, ${M(`\\vec{B} = ${Q(B, 'm')}`)} at ${M(`${tb}°`)} (angles CCW from +x)`;
      } else {
        ax = rng.int(-300, 300); ay = rng.int(-300, 300); bx = rng.int(-300, 300); by = rng.int(-300, 300);
        desc = `${M(`\\vec{A} = (${ax}, ${ay})\\,\\unit{m}`)}, ${M(`\\vec{B} = (${bx}, ${by})\\,\\unit{m}`)}`;
      }
      const s = mode === 'diffmag' ? -1 : 1;
      const rx = ax + s * bx, ry = ay + s * by;
      const mag = Math.hypot(rx, ry);
      if (mag < 20) continue;
      const answer = mode === 'angle' ? angleOf(rx, ry) : mag;
      const lab = mode === 'diffmag' ? '\\vec{A} - \\vec{B}' : '\\vec{A} + \\vec{B}';
      const steps = [];
      if (polar) steps.push(`Components (${M('x = r\\cos\\theta,\\ y = r\\sin\\theta')}): ${M(`\\vec{A} = (${fmtVal(ax, 5)}, ${fmtVal(ay, 5)})`)}, ${M(`\\vec{B} = (${fmtVal(bx, 5)}, ${fmtVal(by, 5)})`)}.`);
      steps.push(`Add component by component: ${M(`${lab} = (${fmtVal(rx, 5)}, ${fmtVal(ry, 5)})\\,\\unit{m}`)}.`);
      steps.push(mode === 'angle' ? `Angle ${M(`= \\arctan ${FR('|y|', '|x|')}`)}, adjusted for the quadrant.` : `Magnitude ${M('= \\sqrt{x^2 + y^2}')}.`);
      steps.push(ANS(answer, mode === 'angle' ? '°' : 'm'));
      const what = mode === 'angle' ? `the direction of ${M(lab)} (degrees CCW from +x)` : `the magnitude of ${M(lab)}`;
      return { type: 'vec-add', prompt: `${desc}. Find ${what}.`, params: { mode, ax, ay, bx, by, A, B, ta, tb, polar },
        answer, unit: mode === 'angle' ? '°' : 'm', tol: mode === 'angle' ? 8 : 0.05, grade: mode === 'angle' ? 'angle' : 'rel', steps };
    }
  },
};
