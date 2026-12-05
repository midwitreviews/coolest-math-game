// Chapter 3 for the Lawyer's office (DESIGN.md §10.4): a speeding ticket. A cart went out along the
// corridor and part of the way back. The ticket is for average speed (total distance ÷ time) or for
// average velocity (displacement ÷ time), and they aren't the same thing. tests/problems.test.mjs
// rechecks the answer from the exhibit's numbers.
import { OS, M, Q, MQ, MU, FR, ANS } from './common.js';

export default {
  id: 'speeding', title: 'Average speed vs average velocity', section: '3.1',
  openstax: OS + '3-1-position-displacement-and-average-velocity', par: 40,
  generate(rng, difficulty = 1) {
    const out = 10 * rng.int(12, 90), t1 = rng.int(20, 90);
    const back = 10 * rng.int(2, Math.floor(out / 10) - 2), t2 = rng.int(15, 80);
    const ask = difficulty <= 1 ? 'speed' : rng.pick(['speed', 'velocity']);
    const T = t1 + t2, dist = out + back, disp = out - back;
    const answer = ask === 'speed' ? dist / T : disp / T;
    const what = ask === 'speed' ? 'average speed' : 'magnitude of the average velocity';
    const prompt = `Exhibit B, the corridor camera: the cart rolled ${MQ(out, 'm')} spinward in ${MQ(t1, 's')}, then ${MQ(back, 'm')} back in ${MQ(t2, 's')}. The ticket is for its ${what} over the whole trip. What was it, in ${MU('m/s')}?`;
    const steps = ask === 'speed'
      ? [`Average speed is total distance over total time, whichever way it went.`,
        M(`\\bar{s} = ${FR(`${Q(out, 'm')} + ${Q(back, 'm')}`, `${Q(t1, 's')} + ${Q(t2, 's')}`)} = ${FR(Q(dist, 'm'), Q(T, 's'))}`), ANS(answer, 'm/s', '\\bar{s}')]
      : [`Average velocity is displacement over total time: coming back cancels part of the way out.`,
        M(`|\\bar{v}| = ${FR(`${Q(out, 'm')} - ${Q(back, 'm')}`, `${Q(t1, 's')} + ${Q(t2, 's')}`)} = ${FR(Q(disp, 'm'), Q(T, 's'))}`), ANS(answer, 'm/s', '|\\bar{v}|')];
    return { type: 'speeding', prompt, params: { out, t1, back, t2, ask }, answer, unit: 'm/s', tol: 0.05, grade: 'rel', steps };
  },
};
