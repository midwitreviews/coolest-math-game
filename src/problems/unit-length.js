import { B } from '../balance.js';
import { roundSig } from '../lib/rng.js';
import { OS, fa, M, U, Q, MQ, MU, FR, ANS } from './common.js';
import { fmtVal } from '../lib/format.js';

export const LEN_CM = { mm: 0.1, cm: 1, m: 100, in: 2.54, ft: 30.48, yd: 91.44 };
export const LENGTH_POOLS = { 1: ['mm', 'cm', 'm'], 2: ['mm', 'cm', 'm', 'in', 'ft'], 3: ['mm', 'cm', 'm', 'in', 'ft', 'yd'] };

export default {
  id: 'unit-length', title: 'Length unit conversion', section: '1.3',
  openstax: OS + '1-3-unit-conversion', par: 15,
  generate(rng, difficulty = 1, opts = {}) {
    const pool = LENGTH_POOLS[Math.min(3, Math.max(1, difficulty))];
    let from, to, value;
    if (opts.targetCm) {
      to = 'cm';
      const choices = opts.fromUnits ?? pool.filter(u => u !== 'cm'); // the Kitchen orders in in/ft/yd
      from = rng.pick(choices);
      value = roundSig(opts.targetCm / LEN_CM[from], 2);
    } else {
      from = rng.pick(pool);
      to = rng.pick(pool.filter(u => u !== from));
      const cm = Math.exp(rng.float(Math.log(1), Math.log(5000)));
      value = roundSig(cm / LEN_CM[from], 2);
    }
    const cm = value * LEN_CM[from];
    const answer = cm / LEN_CM[to];
    const steps = [];
    if (from !== 'cm') steps.push(`${M(`1\\,${U(from)} = ${Q(LEN_CM[from], 'cm')}`)}, so ${M(`${Q(value, from)} \\times ${FR(Q(LEN_CM[from], 'cm'), Q(1, from))} = ${Q(fmtVal(cm, 6), 'cm')}`)}.`);
    if (to !== 'cm') steps.push(`${M(`1\\,${U(to)} = ${Q(LEN_CM[to], 'cm')}`)}, so ${M(`${Q(fmtVal(cm, 6), 'cm')} \\times ${FR(Q(1, to), Q(LEN_CM[to], 'cm'))}`)}.`);
    steps.push(ANS(answer, to));
    return { type: 'unit-length', prompt: `Convert ${MQ(value, from)} to ${MU(to)}.`, params: { value, from, to },
      answer, unit: to, tol: opts.tol ?? B.problems.tol.length, grade: 'rel', steps, display: `${value} ${from}` };
  },
};
