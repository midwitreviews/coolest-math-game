import { B } from '../balance.js';
import { OS, fa, rad, M, MQ, ANS } from './common.js';
import { fmtVal } from '../format.js';

export default {
  id: 'vec-components', title: 'Vector components and magnitude', section: '2.2',
  openstax: OS + '2-2-coordinate-systems-and-components-of-a-vector', par: 25,
  generate(rng, difficulty = 1, opts = {}) {
    const mode = opts.mode ?? rng.pick(['x', 'y', 'mag']);
    if (mode === 'mag') {
      let x = opts.x, y = opts.y;
      if (x === undefined) { x = rng.int(10, 500) * rng.sign(); y = rng.int(10, 500) * rng.sign(); }
      const answer = Math.hypot(x, y);
      const steps = [`Magnitude (Pythagoras): ${M('|\\vec{A}| = \\sqrt{A_x^2 + A_y^2}')}.`, `${M(`|\\vec{A}| = \\sqrt{(${fmtVal(x)})^2 + (${fmtVal(y)})^2} = \\sqrt{${fmtVal(x * x + y * y, 8)}}`)}.`, ANS(answer, 'm', '|\\vec{A}|')];
      return { type: 'vec-components', prompt: opts.prompt ?? `A vector has components ${M(`(${fmtVal(x)}, ${fmtVal(y)})\\,\\unit{m}`)}. What is its magnitude?`,
        params: { mode, x, y }, answer, unit: 'm', tol: opts.tol ?? B.turret.rangeTol, grade: 'rel', steps };
    }
    for (;;) {
      const A = rng.int(20, 600);
      const th = difficulty === 1 ? rng.int(5, 85) : rng.int(0, 359);
      const comp = mode === 'x' ? A * Math.cos(rad(th)) : A * Math.sin(rad(th));
      if (Math.abs(comp) < 0.08 * A) continue;
      const fn = mode === 'x' ? 'cos' : 'sin';
      const lhs = mode === 'x' ? 'A_x' : 'A_y';
      const steps = [`${M(`${lhs} = A \\${fn} \\theta`)}.`, `${M(`${lhs} = ${A} \\times \\${fn}(${th}°) = ${A} \\times ${fmtVal(comp / A, 5)}`)}.`, ANS(comp, 'm', lhs)];
      return { type: 'vec-components', prompt: `A vector has magnitude ${MQ(A, 'm')} at ${M(`${th}°`)} counter-clockwise from +x. What is its ${mode}-component?`,
        params: { mode, A, th }, answer: comp, unit: 'm', tol: opts.tol ?? 0.05, grade: 'rel', steps };
    }
  },
};
