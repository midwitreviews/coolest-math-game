import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa } from './common.js';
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
      const steps = [`Height = ∫r dt = aT + ½bT². Set it equal to H: ½bT² + aT − H = 0.`,
        `Quadratic formula: T = (−a + √(a² + 2bH)) / b = (−${a} + √(${a}² + 2 × ${b} × ${H})) / ${b}.`, `Answer: ${fa(answer)} min.`];
      const crop = opts.crop ?? 'A gravmelon';
      return { type: 'integrate-accel', prompt: `${crop} grows at r(t) = ${a} + ${b}t cm/min (t in minutes) and is ready at ${H} cm. How many minutes until it's ready?`,
        params: { variant, a, b, H }, answer, unit: 'min', tol: opts.tol ?? B.hydro.tol, grade: 'rel', steps };
    }
    const a0 = rng.int(1, 8), j = roundSig(rng.float(0.1, 2), 2), T = rng.int(2, 15);
    if (variant === 'vel') {
      const v0 = rng.int(0, 20);
      const answer = v0 + a0 * T + j * T * T / 2;
      const steps = [`v(T) = v₀ + ∫₀ᵀ a(t) dt = v₀ + a₀T + ½jT².`, `= ${v0} + ${a0}(${T}) + ½(${j})(${T})² = ${v0} + ${a0 * T} + ${fmtVal(j * T * T / 2, 6)}.`, `Answer: ${fa(answer)} m/s.`];
      return { type: 'integrate-accel', prompt: `A sled starts at ${v0} m/s with acceleration a(t) = ${a0} + ${j}t m/s². What is its speed at t = ${T} s?`,
        params: { variant, a0, j, T, v0 }, answer, unit: 'm/s', tol: opts.tol ?? 0.05, grade: 'rel', steps };
    }
    const answer = a0 * T * T / 2 + j * T ** 3 / 6;
    const steps = [`From rest: v(t) = a₀t + ½jt², and x(T) = ∫₀ᵀ v dt = ½a₀T² + jT³/6.`, `= ½(${a0})(${T})² + (${j})(${T})³/6 = ${fmtVal(a0 * T * T / 2, 6)} + ${fmtVal(j * T ** 3 / 6, 6)}.`, `Answer: ${fa(answer)} m.`];
    return { type: 'integrate-accel', prompt: `A sled starts from rest with acceleration a(t) = ${a0} + ${j}t m/s². How far has it gone at t = ${T} s?`,
      params: { variant: 'pos', a0, j, T }, answer, unit: 'm', tol: opts.tol ?? 0.05, grade: 'rel', steps };
  },
};
