import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa, M, Q, MQ, MU, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';

export default {
  id: 'integrate-accel', title: 'Integrating acceleration and growth rates', section: '3.6',
  openstax: OS + '3-6-finding-velocity-and-displacement-from-acceleration', par: 50,
  generate(rng, difficulty = 1, opts = {}) {
    const variant = opts.variant ?? (difficulty === 1 ? 'vel' : rng.pick(['vel', 'pos', 'grow']));
    if (variant === 'grow') {
      const T0 = opts.targetMin ?? rng.float(5, 40);
      const a = roundSig(rng.float(0.5, 4), 2); // cm/min
      const b = roundSig(rng.float(0.05, 0.6), 2); // cm/min²
      const H = roundSig(a * T0 + b * T0 * T0 / 2, 3);
      const answer = (-a + Math.sqrt(a * a + 2 * b * H)) / b;
      const steps = [`Height ${M(`= \\int_0^T r\\,dt = aT + ${FR(1, 2)} bT^2`)}. Set it equal to ${M('H')}: ${M(`${FR(1, 2)} bT^2 + aT - H = 0`)}.`,
        `Quadratic formula (positive root): ${M(`T = ${FR('-a + \\sqrt{a^2 + 2bH}', 'b')} = ${FR(`-${a} + \\sqrt{${a}^2 + 2 \\times ${b} \\times ${H}}`, b)}`)}.`, ANS(answer, 'min', 'T')];
      const crop = opts.crop ?? 'A gravmelon';
      return { type: 'integrate-accel', prompt: `${crop} grows at ${M(`r(t) = ${a} + ${b}t`)} ${MU('cm/min')} (${M('t')} in minutes) and is ready at ${MQ(H, 'cm')}. How many minutes until it's ready?`,
        params: { variant, a, b, H }, answer, unit: 'min', tol: opts.tol ?? B.hydro.tol, grade: 'rel', steps };
    }
    const a0 = rng.int(1, 8), j = roundSig(rng.float(0.1, 2), 2), T = rng.int(2, 15);
    if (variant === 'vel') {
      const v0 = rng.int(0, 20);
      const answer = v0 + a0 * T + j * T * T / 2;
      const steps = [`${M(`v(T) = v_0 + \\int_0^T a(t)\\,dt = v_0 + a_0 T + ${FR(1, 2)} jT^2`)}.`, `${M(`v(${T}) = ${v0} + ${a0}(${T}) + ${FR(1, 2)}(${j})(${T})^2 = ${v0} + ${a0 * T} + ${fmtVal(j * T * T / 2, 6)}`)}.`, ANS(answer, 'm/s', `v(${T})`)];
      return { type: 'integrate-accel', prompt: `A sled starts at ${MQ(v0, 'm/s')} with acceleration ${M(`a(t) = ${a0} + ${j}t`)} ${MU('m/s²')}. What is its speed at ${M(`t = ${Q(T, 's')}`)}?`,
        params: { variant, a0, j, T, v0 }, answer, unit: 'm/s', tol: opts.tol ?? 0.05, grade: 'rel', steps };
    }
    const answer = a0 * T * T / 2 + j * T ** 3 / 6;
    const steps = [`From rest: ${M(`v(t) = a_0 t + ${FR(1, 2)} jt^2`)}, and ${M(`x(T) = \\int_0^T v\\,dt = ${FR(1, 2)} a_0 T^2 + ${FR('jT^3', 6)}`)}.`, `${M(`x(${T}) = ${FR(1, 2)}(${a0})(${T})^2 + ${FR(`(${j})(${T})^3`, 6)} = ${fmtVal(a0 * T * T / 2, 6)} + ${fmtVal(j * T ** 3 / 6, 6)}`)}.`, ANS(answer, 'm', `x(${T})`)];
    return { type: 'integrate-accel', prompt: `A sled starts from rest with acceleration ${M(`a(t) = ${a0} + ${j}t`)} ${MU('m/s²')}. How far has it gone at ${M(`t = ${Q(T, 's')}`)}?`,
      params: { variant: 'pos', a0, j, T }, answer, unit: 'm', tol: opts.tol ?? 0.05, grade: 'rel', steps };
  },
};
