// Chapter 4 for the Lawyer's office (DESIGN.md §10.4): whose frame is the witness describing? A
// witness on a moving walkway saw someone move relative to the walkway; the question asks for the
// velocity relative to the station (v = u + w along one line, spinward positive). Level 2+ asks the
// other way: two velocities relative to the station, find one relative to the other.
// tests/problems.test.mjs rechecks the answer from the numbers in the prompt.
import { OS, M, Q, MQ, MU, ANS } from './common.js';

const P = (rng, lo, hi, step) => Number((lo + step * rng.int(0, Math.round((hi - lo) / step))).toFixed(6));
const dir = v => (v >= 0 ? 'spinward' : 'antispinward');

export default {
  id: 'frames', title: 'Relative motion', section: '4.5',
  openstax: OS + '4-5-relative-motion-in-one-and-two-dimensions', par: 40,
  generate(rng, difficulty = 1) {
    for (;;) {
      const kind = difficulty <= 1 ? 'walkway' : rng.pick(['walkway', 'relative']);
      const u = P(rng, 0.5, 4, 0.5);
      const w = P(rng, 0.5, 6, 0.5) * (rng.chance(0.5) ? 1 : -1);
      const answer = kind === 'walkway' ? u + w : w - u; // relative: the runner (w) as seen from the cart (u)
      if (Math.abs(answer) < 0.5) continue; // keep clear of zero, so a relative tolerance is fair
      const prompt = kind === 'walkway'
        ? `Exhibit C, a witness riding the walkway, which moves ${MQ(u, 'm/s')} spinward: "The suspect ran ${MQ(Math.abs(w), 'm/s')} ${dir(w)}, relative to me." What was the suspect's velocity relative to the station, in ${MU('m/s')}? Count spinward as positive (antispinward is negative).`
        : `Exhibit C, the station's motion log: a cart moving ${MQ(u, 'm/s')} spinward, and the suspect running ${MQ(Math.abs(w), 'm/s')} ${dir(w)}. The cart's driver testifies about the suspect's speed "as I saw it". What was the suspect's velocity relative to the cart, in ${MU('m/s')}? Count spinward as positive.`;
      const steps = kind === 'walkway'
        ? [`Velocities add along the line: suspect relative to the station = suspect relative to the walkway + walkway relative to the station.`,
          M(`v = (${Q(w, 'm/s')}) + ${Q(u, 'm/s')}`), ANS(answer, 'm/s', 'v')]
        : [`Relative to the cart, subtract the cart's velocity: ${M('v_{SC} = v_{S} - v_{C}')}.`,
          M(`v_{SC} = (${Q(w, 'm/s')}) - ${Q(u, 'm/s')}`), ANS(answer, 'm/s', 'v_{SC}')];
      return { type: 'frames', prompt, params: { kind, u, w }, answer, unit: 'm/s', tol: 0.05, grade: 'rel', steps };
    }
  },
};
