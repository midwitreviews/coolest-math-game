import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa } from './common.js';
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
      prompt = `Burn-flip-brake: from rest, accelerate at ${a} m/s², flip, then brake at ${a} m/s² to stop exactly at a dock ${d} m away. At what time should you flip?`;
      steps = [`Each half covers ½·a·t_f², so the total is d = a·t_f².`, `t_f = √(d / a) = √(${d} / ${a}) = √${fmtVal(d / a, 6)}.`, `Answer: ${fa(answer)} s.`];
    } else if (variant === 'brake') {
      const v0 = opts.v0 ?? rng.int(5, 120);
      answer = v0 * v0 / (2 * a); unit = 'm'; params = { variant, a, v0 };
      prompt = `A pod arrives at ${v0} m/s and brakes at ${a} m/s². How far does it travel before stopping?`;
      steps = [`v² = v₀² − 2ax with v = 0, so x = v₀² / (2a).`, `x = ${v0}² / (2 × ${a}) = ${v0 * v0} / ${fmtVal(2 * a, 6)}.`, `Answer: ${fa(answer)} m.`];
    } else if (variant === 'distance') {
      const t = rng.int(2, 40);
      answer = 0.5 * a * t * t; unit = 'm'; params = { variant, a, t };
      prompt = `Starting from rest, a cargo sled accelerates at ${a} m/s² for ${t} s. How far does it go?`;
      steps = [`x = ½·a·t² (from rest).`, `x = 0.5 × ${a} × ${t}² = 0.5 × ${a} × ${t * t}.`, `Answer: ${fa(answer)} m.`];
    } else {
      const v0 = rng.int(0, 40), x = rng.int(20, 600);
      answer = Math.sqrt(v0 * v0 + 2 * a * x); unit = 'm/s'; params = { variant: 'final', a, v0, x };
      prompt = `A train moving at ${v0} m/s accelerates at ${a} m/s² over ${x} m. What is its final speed?`;
      steps = [`v² = v₀² + 2ax.`, `v² = ${v0}² + 2 × ${a} × ${x} = ${fmtVal(v0 * v0 + 2 * a * x, 7)}.`, `Answer: v = ${fa(answer)} m/s.`];
    }
    return { type: 'kinematics', prompt: opts.prompt ?? prompt, params, answer, unit, tol: opts.tol ?? B.pod.tolB, grade: 'rel', steps };
  },
};
