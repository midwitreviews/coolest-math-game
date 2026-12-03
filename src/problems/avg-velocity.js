import { B } from '../balance.js';
import { OS, fa } from './common.js';

export default {
  id: 'avg-velocity', title: 'Average velocity vs average speed', section: '3.1',
  openstax: OS + '3-1-position-displacement-and-average-velocity', par: 30,
  generate(rng, difficulty = 1, opts = {}) {
    const mode = opts.mode ?? (difficulty === 1 ? 'vel' : rng.pick(['vel', 'speed']));
    for (;;) {
      const n = difficulty === 1 ? 3 : rng.int(3, 4);
      const legs = [];
      for (let i = 0; i < n; i++) {
        const wait = difficulty >= 2 && rng.chance(0.2);
        legs.push({ dx: wait ? 0 : rng.int(10, 400) * (i === 0 ? 1 : rng.sign()), dt: rng.int(5, 60) });
      }
      const D = legs.reduce((s, l) => s + l.dx, 0), T = legs.reduce((s, l) => s + l.dt, 0);
      const S = legs.reduce((s, l) => s + Math.abs(l.dx), 0);
      if (mode === 'vel' && Math.abs(D) < 0.1 * S) continue;
      const answer = mode === 'vel' ? D / T : S / T;
      const desc = legs.map((l, i) => l.dx === 0 ? `${i + 1}) holds position for ${l.dt} s` :
        `${i + 1}) moves ${Math.abs(l.dx)} m ${l.dx > 0 ? 'forward (+x)' : 'backward (−x)'} in ${l.dt} s`).join('; ');
      const steps = mode === 'vel'
        ? [`Average velocity = total displacement ÷ total time (signs matter).`, `Displacement = ${legs.map(l => `(${l.dx})`).join(' + ')} = ${D} m. Time = ${T} s.`, `Answer: ${D} ÷ ${T} = ${fa(answer)} m/s.`]
        : [`Average speed = total distance ÷ total time (no signs).`, `Distance = ${legs.map(l => Math.abs(l.dx)).join(' + ')} = ${S} m. Time = ${T} s.`, `Answer: ${S} ÷ ${T} = ${fa(answer)} m/s.`];
      return { type: 'avg-velocity', prompt: `Trip log: ${desc}. What is the ${mode === 'vel' ? 'average velocity (signed, +x forward)' : 'average speed'}?`,
        params: { mode, legs }, answer, unit: 'm/s', tol: opts.tol ?? B.pod.tolC, grade: 'rel', steps };
    }
  },
};
