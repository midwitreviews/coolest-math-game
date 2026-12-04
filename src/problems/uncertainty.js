// The Precision Scale (OpenStax 1.6): a mass reading "212 ± 2 g". Percent uncertainty = δm ÷ m × 100%.
import { OS, M, Q, FR, fa } from './common.js';
import { B } from '../balance.js';

// The scale's ± for a reading: coarser for heavier loads (B.problems.scaleUnc: [[upTo g, ± g], …]).
export function scaleUnc(m) { return B.problems.scaleUnc.find(([upTo]) => m <= upTo)[1]; }

export default {
  id: 'uncertainty', title: 'Percent uncertainty', section: '1.6',
  openstax: OS + '1-6-significant-figures', par: 20,
  // opts: { mass (g), unc (g), name }
  generate(rng, difficulty = 1, opts = {}) {
    const m = opts.mass ?? rng.int(12, 400), dm = opts.unc ?? scaleUnc(m), name = opts.name ?? 'the syrup';
    const answer = dm / m * 100;
    return {
      type: 'uncertainty', prompt: `The Precision Scale read ${M(`${Q(m, 'g')} \\pm ${Q(dm, 'g')}`)} for ${name}. What is the percent uncertainty?`,
      params: { mass: m, unc: dm }, answer, unit: '%', tol: B.problems.tol.uncertainty, grade: 'rel',
      steps: [
        `Percent uncertainty = ${M(`${FR('\\delta m', 'm')} \\times 100\\%`)}.`,
        `${M(`${FR(Q(dm, 'g'), Q(m, 'g'))} \\times 100\\% = ${fa(answer)}\\%`)}.`,
        `Answer: ${M(`${fa(answer)}\\%`)} (one significant figure, ${Number(answer.toPrecision(1))}%, is fine too).`,
      ],
    };
  },
};
