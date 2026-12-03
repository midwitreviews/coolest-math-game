import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa, M, Q, MQ, FR } from './common.js';
import { fmtVal } from '../format.js';

const LEN_MM = { mm: 1, cm: 10, m: 1000, in: 25.4 };
const TIME_MIN = { s: 1 / 60, min: 1, h: 60 };
const RATE_POOLS = {
  1: [['mm', 'min'], ['cm', 'min']],
  2: [['mm', 'min'], ['cm', 'min'], ['cm', 'h'], ['mm', 'h']],
  3: [['cm', 'h'], ['mm', 'h'], ['in', 'h'], ['mm', 's'], ['cm', 'min']],
};
const H_POOLS = { 1: ['cm', 'mm'], 2: ['cm', 'm'], 3: ['cm', 'm', 'in'] };

export default {
  id: 'unit-rate', title: 'Rates in mixed units', section: '1.3',
  openstax: OS + '1-3-unit-conversion', par: 30,
  generate(rng, difficulty = 1, opts = {}) {
    const d = Math.min(3, Math.max(1, difficulty));
    const T = opts.targetMin ?? Math.exp(rng.float(Math.log(2), Math.log(240)));
    const hUnit = rng.pick(H_POOLS[d]);
    const hMM = rng.float(opts.minHeightCm ?? 10, opts.maxHeightCm ?? 90) * 10;
    const height = roundSig(hMM / LEN_MM[hUnit], 2);
    const [rl, rt] = rng.pick(RATE_POOLS[d]);
    const hMMexact = height * LEN_MM[hUnit];
    const rateMMperMin = hMMexact / T;
    const rate = roundSig(rateMMperMin / LEN_MM[rl] * TIME_MIN[rt], 3);
    const rMMperMin = rate * LEN_MM[rl] / TIME_MIN[rt];
    const answer = hMMexact / rMMperMin;
    const steps = [
      `${M(`t = ${FR('h', 'r')}`)} (time = height ÷ rate). Put both in the same units first (mm and min).`,
      `Height: ${M(`${Q(height, hUnit)} = ${Q(fmtVal(hMMexact, 6), 'mm')}`)}.`,
      `Rate: ${M(`${Q(rate, `${rl}/${rt}`)} = ${Q(fmtVal(rMMperMin, 6), 'mm/min')}`)}.`,
      `Answer: ${M(`t = ${FR(Q(fmtVal(hMMexact, 6), 'mm'), Q(fmtVal(rMMperMin, 6), 'mm/min'))} = ${Q(fa(answer), 'min')}`)}`,
    ];
    const crop = opts.crop ?? 'The sample';
    return {
      type: 'unit-rate', prompt: `${crop} grows ${MQ(rate, `${rl}/${rt}`)} and is ready at ${MQ(height, hUnit)}. How many minutes until it's ready?`,
      params: { rate, rateUnit: `${rl}/${rt}`, rl, rt, height, hUnit }, answer, unit: 'min',
      tol: opts.tol ?? B.hydro.tol, grade: 'rel', steps,
    };
  },
};
