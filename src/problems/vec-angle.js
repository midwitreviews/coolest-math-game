import { B } from '../balance.js';
import { OS, fa, deg, norm360, M, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';

export function angleOf(x, y) { return norm360(deg(Math.atan2(y, x))); }

export default {
  id: 'vec-angle', title: 'Vector angle from components', section: '2.2',
  openstax: OS + '2-2-coordinate-systems-and-components-of-a-vector', par: 25,
  generate(rng, difficulty = 1, opts = {}) {
    let x = opts.x, y = opts.y;
    if (x === undefined) {
      const big = 500;
      for (;;) {
        x = rng.int(20, big) * (difficulty === 1 ? 1 : rng.sign());
        y = rng.int(20, big) * (difficulty === 1 ? 1 : rng.sign());
        if (difficulty === 3) { x = Math.round(x * 0.37 * 10) / 10; y = Math.round(y * 0.41 * 10) / 10; }
        if (Math.abs(x) > 1 && Math.abs(y) > 1) break;
      }
    }
    const answer = angleOf(x, y);
    const ref = deg(Math.atan(Math.abs(y) / Math.abs(x)));
    const quad = x >= 0 ? (y >= 0 ? 'I' : 'IV') : (y >= 0 ? 'II' : 'III');
    const fix = { I: '\\theta = \\theta_{\\text{ref}}', II: '\\theta = 180° - \\theta_{\\text{ref}}', III: '\\theta = 180° + \\theta_{\\text{ref}}', IV: '\\theta = 360° - \\theta_{\\text{ref}}' }[quad];
    const steps = [
      `Reference angle: ${M(`\\theta_{\\text{ref}} = \\arctan ${FR('|y|', '|x|')} = \\arctan ${FR(fmtVal(Math.abs(y)), fmtVal(Math.abs(x)))} = ${fmtVal(ref, 5)}°`)}.`,
      `The vector points into quadrant ${quad}, so ${M(fix)}.`,
      `${ANS(answer, '°', '\\theta')} (counter-clockwise from +x).`,
    ];
    return { type: 'vec-angle', prompt: opts.prompt ?? `A vector has components ${M(`(${fmtVal(x)}, ${fmtVal(y)})\\,\\unit{m}`)}. What is its direction, in degrees counter-clockwise from +x?`,
      params: { x, y }, answer, unit: '°', tol: opts.tol ?? B.turret.tolDeg, grade: 'angle', steps };
  },
};
