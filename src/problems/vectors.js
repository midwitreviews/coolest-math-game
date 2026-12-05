// Chapter 2 word problems for the hydroponics repair (DESIGN.md §11.3): the vector moves Cargo's
// launches taught (DESIGN.md §9.1), asked as word problems in the bay.
//   components  — a vector's components: A·cos θ, A·sin θ
//   magnitude   — from components: √(x² + y²)
//   direction   — from components: θ = arctan(y ÷ x)
//   addition    — two vectors given by length and angle: magnitude of the sum
//   subtraction — displacement between two points: B − A, its magnitude
//   heading     — direction of a sum of two vectors
// Angles are measured from the +x axis (east, or along the bench) toward +y. tests/cargo.test.mjs
// rechecks every answer from the numbers in the prompt.
import { M, Q, MQ, MU, FR, ANS } from './common.js';

const P = (rng, lo, hi, step) => Number((lo + step * rng.int(0, Math.round((hi - lo) / step))).toFixed(6));
const f = x => String(Number(x.toFixed(4)));
const D = Math.PI / 180;
const TOL = 0.05;
const ang = th => M(`${th}\\degree`);

const KINDS = {
  components(rng) {
    const A = P(rng, 1.5, 9, 0.5), th = rng.pick([20, 25, 30, 35, 40, 50, 55, 60, 65, 70]), along = rng.chance(0.5);
    const answer = along ? A * Math.cos(th * D) : A * Math.sin(th * D);
    return { answer, unit: 'm', params: { A, th, along },
      prompt: `A new irrigation pipe runs ${MQ(A, 'm')} from the pump at ${ang(th)} above the bench. ${along ? 'How far along the bench does it reach' : 'How high above the bench does it end'}, in ${MU('m')}?`,
      steps: [`Split the pipe into components: ${M(`A_x = A\\cos\\theta`)}, ${M(`A_y = A\\sin\\theta`)}.`,
        along ? M(`A_x = ${Q(A, 'm')} \\times \\cos ${th}\\degree`) : M(`A_y = ${Q(A, 'm')} \\times \\sin ${th}\\degree`),
        ANS(answer, 'm', along ? 'A_x' : 'A_y')] };
  },
  magnitude(rng) {
    const x = P(rng, 1, 8, 0.5), y = P(rng, 1, 8, 0.5), answer = Math.hypot(x, y);
    return { answer, unit: 'm', params: { x, y },
      prompt: `The pollinator drone flies ${MQ(x, 'm')} along the trays, then ${MQ(y, 'm')} across them, at a right angle. How far is it from where it started, in ${MU('m')}?`,
      steps: [`The two legs are perpendicular components, so the distance is the magnitude: ${M('d = \\sqrt{x^2 + y^2}')}.`,
        M(`d = \\sqrt{(${Q(x, 'm')})^2 + (${Q(y, 'm')})^2}`), ANS(answer, 'm', 'd')] };
  },
  direction(rng) {
    const x = P(rng, 1, 8, 0.5), y = P(rng, 1, 8, 0.5), answer = Math.atan(y / x) / D;
    return { answer, unit: '°', params: { x, y },
      prompt: `A grow lamp has to point at a seedling ${MQ(x, 'm')} along the bench and ${MQ(y, 'm')} up from the lamp's pivot. At what angle above the bench should it point, in degrees?`,
      steps: [`The angle above the bench has ${M('\\tan\\theta = y \\div x')}.`, M(`\\theta = \\arctan ${FR(Q(y, 'm'), Q(x, 'm'))}`), ANS(answer, '°', '\\theta')] };
  },
  addition(rng) {
    const A = P(rng, 2, 8, 0.5), a = rng.pick([0, 10, 20, 30, 40]), B = P(rng, 2, 8, 0.5), b = rng.pick([60, 75, 90, 110, 120, 135]);
    const x = A * Math.cos(a * D) + B * Math.cos(b * D), y = A * Math.sin(a * D) + B * Math.sin(b * D), answer = Math.hypot(x, y);
    return { answer, unit: 'm', params: { A, a, B, b },
      prompt: `The nutrient line runs ${MQ(A, 'm')} at ${ang(a)}, then ${MQ(B, 'm')} at ${ang(b)} (angles from the bench's long edge). How far is its end from its start, in a straight line, in ${MU('m')}?`,
      steps: [`Add the components: ${M(`R_x = A\\cos ${a}\\degree + B\\cos ${b}\\degree = ${Q(f(x), 'm')}`)}, ${M(`R_y = A\\sin ${a}\\degree + B\\sin ${b}\\degree = ${Q(f(y), 'm')}`)}.`,
        M(`R = \\sqrt{R_x^2 + R_y^2}`), ANS(answer, 'm', 'R')] };
  },
  subtraction(rng) {
    for (;;) {
      const x1 = P(rng, 0, 6, 0.5), y1 = P(rng, 0, 6, 0.5), x2 = P(rng, 0, 9, 0.5), y2 = P(rng, 0, 9, 0.5);
      const answer = Math.hypot(x2 - x1, y2 - y1);
      if (answer < 1.5) continue;
      return { answer, unit: 'm', params: { x1, y1, x2, y2 },
        prompt: `On the bay's floor grid, the water sensor is at ${M(`(${Q(x1, 'm')},\\ ${Q(y1, 'm')})`)} and the leak is at ${M(`(${Q(x2, 'm')},\\ ${Q(y2, 'm')})`)}. How far is the leak from the sensor, in ${MU('m')}?`,
        steps: [`The displacement is the difference of the position vectors: ${M(`\\Delta\\vec{r} = (${f(x2 - x1)},\\ ${f(y2 - y1)})\\,\\unit{m}`)}.`,
          M(`|\\Delta\\vec{r}| = \\sqrt{(${f(x2 - x1)})^2 + (${f(y2 - y1)})^2}\\,\\unit{m}`), ANS(answer, 'm')] };
    }
  },
  heading(rng) {
    for (;;) {
      const ax = P(rng, 1, 6, 0.5), ay = P(rng, 0, 5, 0.5), bx = P(rng, -3, 5, 0.5), by = P(rng, 1, 6, 0.5);
      const x = ax + bx, y = ay + by;
      if (x < 0.5) continue;
      const answer = Math.atan(y / x) / D;
      return { answer, unit: '°', params: { ax, ay, bx, by },
        prompt: `A cleaning bot moves ${M(`\\vec{A} = (${Q(ax, 'm')},\\ ${Q(ay, 'm')})`)}, then ${M(`\\vec{B} = (${Q(bx, 'm')},\\ ${Q(by, 'm')})`)}. One straight move would have done the same. At what angle from the x-axis, in degrees?`,
        steps: [`Add the vectors: ${M(`\\vec{A} + \\vec{B} = (${f(x)},\\ ${f(y)})\\,\\unit{m}`)}.`, M(`\\theta = \\arctan ${FR(f(y), f(x))}`), ANS(answer, '°', '\\theta')] };
    }
  },
};
export const VECTOR_KINDS = Object.keys(KINDS);

export default {
  id: 'vectors', title: 'Vectors, in the hydroponics bay', section: '2',
  generate(rng, difficulty = 1, opts = {}) {
    const kind = opts.kind ?? rng.pick(VECTOR_KINDS);
    return { type: 'vectors', kind, tol: TOL, grade: 'rel', ...KINDS[kind](rng) };
  },
};
