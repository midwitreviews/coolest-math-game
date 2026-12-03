import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa, M, Q, MQ, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';

export default {
  id: 'kinematics', title: 'Constant acceleration', section: '3.4',
  openstax: OS + '3-4-motion-with-constant-acceleration', par: 35,
  generate(rng, difficulty = 1, opts = {}) {
    const variant = opts.variant ?? (difficulty === 1 ? rng.pick(['flip', 'distance']) : rng.pick(['flip', 'brake', 'distance', 'final']));
    const a = opts.a ?? roundSig(rng.float(0.5, 20), 2);
    let prompt, answer, unit, params, steps;
    if (variant === 'flip') {
      const d = opts.d ?? roundSig(a * rng.float(9, 900), 2);
      answer = Math.sqrt(d / a); unit = 's'; params = { variant, a, d };
      prompt = `Burn-flip-brake: from rest, accelerate at ${MQ(a, 'm/s²')}, flip, then brake at ${MQ(a, 'm/s²')} to stop exactly at a dock ${MQ(d, 'm')} away. At what time should you flip?`;
      steps = [`Each half covers ${M(`${FR(1, 2)} a t_f^2`)}, so the total is ${M('d = a t_f^2')}.`, `${M(`t_f = \\sqrt{${FR('d', 'a')}} = \\sqrt{${FR(Q(d, 'm'), Q(a, 'm/s²'))}} = \\sqrt{${Q(fmtVal(d / a, 6), 's²')}}`)}.`, ANS(answer, 's', 't_f')];
    } else if (variant === 'brake') {
      const v0 = opts.v0 ?? rng.int(5, 120);
      answer = v0 * v0 / (2 * a); unit = 'm'; params = { variant, a, v0 };
      prompt = `A pod arrives at ${MQ(v0, 'm/s')} and brakes at ${MQ(a, 'm/s²')}. How far does it travel before stopping?`;
      steps = [`${M('v^2 = v_0^2 - 2ax')} with ${M('v = 0')}, so ${M(`x = ${FR('v_0^2', '2a')}`)}.`, `${M(`x = ${FR(`(${v0})^2`, `2 \\times ${a}`)} = ${FR(v0 * v0, fmtVal(2 * a, 6))}`)}.`, ANS(answer, 'm', 'x')];
    } else if (variant === 'distance') {
      const t = rng.int(2, 40);
      answer = 0.5 * a * t * t; unit = 'm'; params = { variant, a, t };
      prompt = `Starting from rest, a cargo sled accelerates at ${MQ(a, 'm/s²')} for ${MQ(t, 's')}. How far does it go?`;
      steps = [`From rest: ${M(`x = ${FR(1, 2)} a t^2`)}.`, `${M(`x = ${FR(1, 2)} \\times ${a} \\times ${t}^2 = 0.5 \\times ${a} \\times ${t * t}`)}.`, ANS(answer, 'm', 'x')];
    } else {
      const v0 = rng.int(0, 40), x = rng.int(20, 600);
      answer = Math.sqrt(v0 * v0 + 2 * a * x); unit = 'm/s'; params = { variant: 'final', a, v0, x };
      prompt = `A train moving at ${MQ(v0, 'm/s')} accelerates at ${MQ(a, 'm/s²')} over ${MQ(x, 'm')}. What is its final speed?`;
      steps = [`${M('v^2 = v_0^2 + 2ax')}, so ${M('v = \\sqrt{v_0^2 + 2ax}')}.`, `${M(`v^2 = ${v0}^2 + 2 \\times ${a} \\times ${x} = ${Q(fmtVal(v0 * v0 + 2 * a * x, 7), 'm²/s²')}`)}.`, ANS(answer, 'm/s', 'v')];
    }
    return { type: 'kinematics', prompt: opts.prompt ?? prompt, params, answer, unit, tol: opts.tol ?? B.pod.tolB, grade: 'rel', steps };
  },
};
