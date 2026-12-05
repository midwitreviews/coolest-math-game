// Chapter 2 for the Lawyer's office (DESIGN.md §10.4): "the distance claimed can't be the
// displacement". Someone walked two straight legs; the claim adds the lengths. The question asks
// for the displacement's magnitude. Level 1: the legs are at right angles; level 2+: the second
// leg turns by some angle, so the components are needed. tests/problems.test.mjs rechecks every
// answer with the law of cosines.
import { OS, M, Q, MQ, MU, ANS } from './common.js';

const D = Math.PI / 180;
const P = (rng, lo, hi, step) => Number((lo + step * rng.int(0, Math.round((hi - lo) / step))).toFixed(6));

export default {
  id: 'displacement', title: 'Distance vs displacement', section: '2.1',
  openstax: OS + '2-1-scalars-and-vectors', par: 40,
  generate(rng, difficulty = 1) {
    const a = P(rng, 20, 300, 5), b = P(rng, 20, 300, 5);
    // turn: the angle between the first leg (east) and the second, measured toward north
    const turn = difficulty <= 1 ? 90 : rng.pick([30, 40, 50, 60, 120, 130, 140, 150]);
    const x = a + b * Math.cos(turn * D), y = b * Math.sin(turn * D), answer = Math.hypot(x, y);
    const second = turn === 90 ? 'due north' : turn < 90 ? `${turn}° north of east` : `${180 - turn}° north of west`;
    const prompt = `Exhibit A, the defendant's step log: ${MQ(a, 'm')} due east, then ${MQ(b, 'm')} ${second}. The prosecution says the defendant ended up ${MQ(a + b, 'm')} from the airlock. How far from the airlock did the defendant really end up (the magnitude of the displacement), in ${MU('m')}?`;
    const steps = turn === 90
      ? [`Distance walked is ${MQ(a + b, 'm')}, but the legs are at right angles, so the displacement is the hypotenuse.`,
        M(`d = \\sqrt{(${Q(a, 'm')})^2 + (${Q(b, 'm')})^2}`), ANS(answer, 'm', 'd')]
      : [`Take east as ${M('+x')} and north as ${M('+y')}. The second leg points ${M(`${turn}\\degree`)} from east.`,
        `${M(`x = ${Q(a, 'm')} + ${Q(b, 'm')}\\cos ${turn}\\degree = ${Q(Number(x.toFixed(2)), 'm')}`)}, ${M(`y = ${Q(b, 'm')}\\sin ${turn}\\degree = ${Q(Number(y.toFixed(2)), 'm')}`)}.`,
        M(`d = \\sqrt{x^2 + y^2}`), ANS(answer, 'm', 'd')];
    return { type: 'displacement', prompt, params: { a, b, turn }, answer, unit: 'm', tol: 0.05, grade: 'rel', steps };
  },
};
