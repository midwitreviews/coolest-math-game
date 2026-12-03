import { OS, fa, rad, deg, norm360 } from './common.js';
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
      const steps = [`Aim vector = target − turret = (${T.x} − (${P.x}), ${T.y} − (${P.y})) = (${dx}, ${dy}) m.`,
        `Angle of (${dx}, ${dy}): arctan(|${dy}| / |${dx}|) then fix the quadrant.`, `Answer: ${fa(answer)}°.`];
      return { type: 'vec-add', prompt: opts.prompt ?? `A turret is mounted at (${P.x}, ${P.y}) m. A target is at (${T.x}, ${T.y}) m. At what angle (CCW from +x) should the turret aim?`,
        params: { mode, P, T }, answer, unit: '°', tol: opts.tol ?? 8, grade: 'angle', steps };
    }
    for (;;) {
      const polar = difficulty >= 2;
      let ax, ay, bx, by, desc, A, B, ta, tb;
      if (polar) {
        A = rng.int(20, 300); B = rng.int(20, 300); ta = rng.int(0, 359); tb = rng.int(0, 359);
        ax = A * Math.cos(rad(ta)); ay = A * Math.sin(rad(ta)); bx = B * Math.cos(rad(tb)); by = B * Math.sin(rad(tb));
        desc = `A = ${A} m at ${ta}°, B = ${B} m at ${tb}° (angles CCW from +x)`;
      } else {
        ax = rng.int(-300, 300); ay = rng.int(-300, 300); bx = rng.int(-300, 300); by = rng.int(-300, 300);
        desc = `A = (${ax}, ${ay}) m, B = (${bx}, ${by}) m`;
      }
      const s = mode === 'diffmag' ? -1 : 1;
      const rx = ax + s * bx, ry = ay + s * by;
      const mag = Math.hypot(rx, ry);
      if (mag < 20) continue;
      const answer = mode === 'angle' ? angleOf(rx, ry) : mag;
      const label = mode === 'diffmag' ? 'A − B' : 'A + B';
      const steps = [];
      if (polar) steps.push(`Components: A = (${fmtVal(ax, 5)}, ${fmtVal(ay, 5)}), B = (${fmtVal(bx, 5)}, ${fmtVal(by, 5)}).`);
      steps.push(`${label} = (${fmtVal(rx, 5)}, ${fmtVal(ry, 5)}) m.`);
      steps.push(mode === 'angle' ? `Angle = arctan(|y|/|x|), adjusted for the quadrant.` : `Magnitude = √(x² + y²).`);
      steps.push(`Answer: ${fa(answer)} ${mode === 'angle' ? '°' : 'm'}.`);
      const what = mode === 'angle' ? `the direction of ${label} (degrees CCW from +x)` : `the magnitude of ${label}`;
      return { type: 'vec-add', prompt: `${desc}. Find ${what}.`, params: { mode, ax, ay, bx, by, A, B, ta, tb, polar },
        answer, unit: mode === 'angle' ? '°' : 'm', tol: mode === 'angle' ? 8 : 0.05, grade: mode === 'angle' ? 'angle' : 'rel', steps };
    }
  },
};
