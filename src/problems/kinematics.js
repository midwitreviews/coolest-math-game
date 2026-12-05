// Chapter 2–3 word problems for the cargo hold repair (DESIGN.md §11.3). Each kind is one move
// Botany taught (DESIGN.md §8.5), now asked as a word problem in the hold:
//   rate        — constant velocity: t = d ÷ v                         (mint)
//   avg         — average velocity from two readings: v = Δx ÷ Δt      (basil)
//   components  — a vector's components: L·sin θ, L·cos θ              (berries)
//   accel       — acceleration: a = Δv ÷ Δt                             (chili)
//   kinematics  — x = v₀t + ½at²                                         (chili)
//   graph       — a straight x–t graph: slope, then extend it           (tea)
// tests/cargo.test.mjs rechecks every answer from the numbers in the prompt.
import { M, Q, MQ, MU, FR, ANS } from './common.js';

const P = (rng, lo, hi, step) => Number((lo + step * rng.int(0, Math.round((hi - lo) / step))).toFixed(6));
const f = x => String(Number(x.toFixed(6)));
const TOL = 0.05;

const KINDS = {
  rate(rng) {
    const cm = rng.chance(0.5), v = cm ? P(rng, 20, 90, 5) : P(rng, 0.3, 1.8, 0.1), d = P(rng, 6, 40, 0.5);
    const vSI = cm ? v / 100 : v, answer = d / vSI;
    return { answer, unit: 's', params: { v, vUnit: cm ? 'cm/s' : 'm/s', d },
      prompt: `The hold's conveyor belt moves at ${MQ(v, cm ? 'cm/s' : 'm/s')}. A crate rides it ${MQ(d, 'm')} from the airlock to the bay doors. How long does the trip take, in ${MU('s')}?`,
      steps: [
        cm ? `In metres per second: ${M(`${Q(v, 'cm/s')} = ${Q(f(vSI), 'm/s')}`)}.` : `The speed is already in ${MU('m/s')}.`,
        `Time = distance ÷ speed: ${M(`t = ${FR(Q(d, 'm'), Q(f(vSI), 'm/s'))}`)}.`,
        ANS(answer, 's', 't')] };
  },
  avg(rng) {
    for (;;) {
      const t1 = P(rng, 1, 6, 0.5), t2 = t1 + P(rng, 2, 10, 0.5), x1 = P(rng, 0.5, 8, 0.1), x2 = x1 + P(rng, 2, 20, 0.1);
      const answer = (x2 - x1) / (t2 - t1);
      if (answer < 0.2) continue;
      return { answer, unit: 'm/s', params: { t1, t2, x1, x2 },
        prompt: `A loose crate slides along the deck. At ${M(`t = ${Q(t1, 's')}`)} it is ${MQ(x1, 'm')} from the bulkhead; at ${M(`t = ${Q(t2, 's')}`)} it is ${MQ(x2, 'm')} from it. What is its average velocity, in ${MU('m/s')}?`,
        steps: [
          `Average velocity = displacement ÷ time taken: ${M(`\\bar{v} = ${FR('x_2 - x_1', 't_2 - t_1')}`)}.`,
          `${M(`\\bar{v} = ${FR(`${Q(x2, 'm')} - ${Q(x1, 'm')}`, `${Q(t2, 's')} - ${Q(t1, 's')}`)} = ${FR(Q(f(x2 - x1), 'm'), Q(f(t2 - t1), 's'))}`)}.`,
          ANS(answer, 'm/s', '\\bar{v}')] };
    }
  },
  components(rng) {
    const L = P(rng, 2, 12, 0.5), th = rng.pick([15, 20, 25, 30, 35, 40, 50, 55, 60]), up = rng.chance(0.5);
    const r = th * Math.PI / 180, answer = up ? L * Math.sin(r) : L * Math.cos(r);
    return { answer, unit: 'm', params: { L, th, up },
      prompt: `A loading ramp is ${MQ(L, 'm')} long and rises at ${M(`${th}\\degree`)} above the deck. ${up ? 'How high above the deck is its top end' : 'How far along the deck does it reach (its horizontal length)'}, in ${MU('m')}?`,
      steps: [
        `The ramp is the hypotenuse; the ${up ? 'height is the side opposite' : 'horizontal length is the side next to'} the ${M(`${th}\\degree`)} angle.`,
        up ? `${M(`h = L \\sin\\theta = ${Q(L, 'm')} \\times \\sin ${th}\\degree`)}.` : `${M(`x = L \\cos\\theta = ${Q(L, 'm')} \\times \\cos ${th}\\degree`)}.`,
        ANS(answer, 'm', up ? 'h' : 'x')] };
  },
  accel(rng) {
    for (;;) {
      const v1 = P(rng, 0, 2, 0.1), v2 = v1 + P(rng, 0.5, 4, 0.1), t = P(rng, 1.5, 9, 0.5);
      const answer = (v2 - v1) / t;
      return { answer, unit: 'm/s²', params: { v1, v2, t },
        prompt: `When the hold powers up, the conveyor speeds up from ${MQ(v1, 'm/s')} to ${MQ(v2, 'm/s')} in ${MQ(t, 's')}. What is its acceleration, in ${MU('m/s²')}?`,
        steps: [
          `Acceleration = change in velocity ÷ time: ${M(`a = ${FR('v - v_0', 't')}`)}.`,
          `${M(`a = ${FR(`${Q(v2, 'm/s')} - ${Q(v1, 'm/s')}`, Q(t, 's'))}`)}.`,
          ANS(answer, 'm/s²', 'a')] };
    }
  },
  kinematics(rng) {
    const rest = rng.chance(0.5), v0 = rest ? 0 : P(rng, 0.5, 3, 0.1), a = P(rng, 0.2, 2.5, 0.1), t = P(rng, 2, 10, 0.5);
    const answer = v0 * t + 0.5 * a * t * t;
    return { answer, unit: 'm', params: { v0, a, t },
      prompt: `A crate ${rest ? 'starts from rest' : `starts at ${MQ(v0, 'm/s')}`} on the launch rail and speeds up at ${MQ(a, 'm/s²')} for ${MQ(t, 's')}. How far along the rail does it travel in that time, in ${MU('m')}?`,
      steps: [
        `Constant acceleration: ${M('x = v_0 t + \\frac{1}{2} a t^2')}.`,
        `${M(`x = ${Q(v0, 'm/s')} \\times ${Q(t, 's')} + \\frac{1}{2} \\times ${Q(a, 'm/s²')} \\times (${Q(t, 's')})^2`)}.`,
        ANS(answer, 'm', 'x')] };
  },
  graph(rng) {
    for (;;) {
      const t1 = rng.int(0, 4), t2 = t1 + rng.int(3, 8), x1 = P(rng, 0, 6, 0.5), x2 = x1 + P(rng, 3, 18, 0.5), t3 = t2 + rng.int(2, 6);
      const slope = (x2 - x1) / (t2 - t1), answer = x1 + slope * (t3 - t1);
      return { answer, unit: 'm', params: { t1, x1, t2, x2, t3 },
        prompt: `A cargo drone's position–time graph is a straight line through ${M(`(${Q(t1, 's')},\\ ${Q(x1, 'm')})`)} and ${M(`(${Q(t2, 's')},\\ ${Q(x2, 'm')})`)}. If it keeps moving the same way, where is it at ${M(`t = ${Q(t3, 's')}`)}, in ${MU('m')}?`,
        steps: [
          `A straight x–t graph means constant velocity, equal to its slope: ${M(`v = ${FR(`${Q(x2, 'm')} - ${Q(x1, 'm')}`, `${Q(t2, 's')} - ${Q(t1, 's')}`)} = ${Q(f(slope), 'm/s')}`)}.`,
          `Extend the line: ${M(`x = ${Q(x1, 'm')} + ${Q(f(slope), 'm/s')} \\times (${Q(t3, 's')} - ${Q(t1, 's')})`)}.`,
          ANS(answer, 'm', 'x')] };
    }
  },
};
export const KINEMATICS_KINDS = Object.keys(KINDS);

export default {
  id: 'kinematics', title: 'Motion along a line, in the cargo hold', section: '3',
  generate(rng, difficulty = 1, opts = {}) {
    const kind = opts.kind ?? rng.pick(KINEMATICS_KINDS);
    const p = KINDS[kind](rng);
    return { type: 'kinematics', kind, tol: TOL, grade: 'rel', ...p };
  },
};
