import { B } from '../balance.js';
import { roundSig } from '../lib/rng.js';
import { OS, fa, M, U, Q, MQ, MU, FR, ANS } from './common.js';
import { fmtVal } from '../lib/format.js';

// mL per unit (US customary for fl oz / cup / tsp / tbsp).
export const VOL_ML = { mL: 1, cL: 10, L: 1000, 'fl oz': 29.5735, cup: 236.588, tbsp: 14.7868, tsp: 4.92892 };
const POOLS = { 1: ['mL', 'cL', 'L'], 2: ['mL', 'cL', 'L', 'fl oz'], 3: ['mL', 'cL', 'L', 'fl oz', 'cup', 'tbsp', 'tsp'] };

// Round a displayed amount so it reads naturally in that unit.
function niceAmount(x, unit) {
  if (unit === 'cup' || unit === 'fl oz' || unit === 'tbsp' || unit === 'tsp') {
    const q = Math.round(x * 4) / 4; // quarters
    return q > 0 ? q : 0.25;
  }
  return roundSig(x, 2);
}

export default {
  id: 'unit-volume', title: 'Volume unit conversion', section: '1.3',
  openstax: OS + '1-3-unit-conversion', par: 20,
  generate(rng, difficulty = 1, opts = {}) {
    const pool = opts.units ?? POOLS[Math.min(3, Math.max(1, difficulty))]; // opts.units: a recipe's unit list
    let from, to, value;
    if (opts.targetML) {
      to = 'mL';
      const choices = pool.filter(u => u !== 'mL' && opts.targetML / VOL_ML[u] >= 0.25 && opts.targetML / VOL_ML[u] <= 500);
      from = choices.length ? rng.pick(choices) : opts.units ? pool[pool.length - 1] : 'cL';
      value = niceAmount(opts.targetML / VOL_ML[from], from);
    } else {
      from = rng.pick(pool);
      to = rng.pick(pool.filter(u => u !== from));
      const ml = Math.exp(rng.float(Math.log(5), Math.log(2000)));
      value = niceAmount(ml / VOL_ML[from], from);
    }
    const ml = value * VOL_ML[from];
    const answer = ml / VOL_ML[to];
    const steps = [];
    if (from !== 'mL') steps.push(`${M(`1\\,${U(from)} = ${Q(VOL_ML[from], 'mL')}`)}, so multiply by that conversion factor: ${M(`${Q(value, from)} \\times ${FR(Q(VOL_ML[from], 'mL'), Q(1, from))} = ${Q(fmtVal(ml, 6), 'mL')}`)}.`);
    if (to !== 'mL') steps.push(`${M(`1\\,${U(to)} = ${Q(VOL_ML[to], 'mL')}`)}, so multiply by the flipped factor: ${M(`${Q(fmtVal(ml, 6), 'mL')} \\times ${FR(Q(1, to), Q(VOL_ML[to], 'mL'))}`)}.`);
    steps.push(ANS(answer, to));
    return {
      type: 'unit-volume', prompt: `Convert ${MQ(value, from)} to ${MU(to)}.`,
      params: { value, from, to }, answer, unit: to, tol: opts.tol ?? B.problems.tol.volume, grade: 'rel', steps,
      display: `${value} ${from}`,
    };
  },
};
