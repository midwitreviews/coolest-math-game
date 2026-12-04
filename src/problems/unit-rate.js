// Rates in mixed units (OpenStax 1.3): time = height ÷ rate, after putting both in the same units.
// Hydroponics passes per-crop options:
//   rateUnits / hUnits / heightCm   the crop's units and size
//   transplant   the seedling already stands h₀ tall, so only the rest grows: t = (H − h₀) / r
//   twoPhase     rate A up to h₁, then rate B: t = h₁ / r_A + (H − h₁) / r_B
// Without options it keeps the difficulty pools (bosses and manuals use those).
import { B } from '../balance.js';
import { roundSig } from '../lib/rng.js';
import { OS, fa, M, Q, MQ, FR } from './common.js';
import { fmtVal } from '../lib/format.js';

export const LEN_MM = { mm: 1, cm: 10, m: 1000, in: 25.4 };
export const TIME_MIN = { s: 1 / 60, min: 1, h: 60, day: 1440 };
const RATE_POOLS = {
  1: [['mm', 'min'], ['cm', 'min']],
  2: [['mm', 'min'], ['cm', 'min'], ['cm', 'h'], ['mm', 'h']],
  3: [['cm', 'h'], ['mm', 'h'], ['in', 'h'], ['mm', 's'], ['cm', 'min']],
};
const H_POOLS = { 1: ['cm', 'mm'], 2: ['cm', 'm'], 3: ['cm', 'm', 'in'] };
const fv = x => fmtVal(x, 6);
const mmPerMin = (rate, rl, rt) => rate * LEN_MM[rl] / TIME_MIN[rt];
const rateStep = (label, rate, rl, rt) => {
  const r = mmPerMin(rate, rl, rt);
  return { r, text: `${label}: ${M(`${Q(rate, `${rl}/${rt}`)} = ${Q(fv(r), 'mm/min')}`)}.` };
};
const lenStep = (label, v, u) => `${label}: ${M(`${Q(v, u)} = ${Q(fv(v * LEN_MM[u]), 'mm')}`)}.`;

export default {
  id: 'unit-rate', title: 'Rates in mixed units', section: '1.3',
  openstax: OS + '1-3-unit-conversion', par: 30,
  generate(rng, difficulty = 1, opts = {}) {
    const d = Math.min(3, Math.max(1, difficulty));
    const T = opts.targetMin ?? Math.exp(rng.float(Math.log(2), Math.log(240)));
    const hUnit = rng.pick(opts.hUnits ?? H_POOLS[d]);
    const pool = opts.rateUnits ?? RATE_POOLS[d];
    const [hMin, hMax] = opts.heightCm ?? [opts.minHeightCm ?? 10, opts.maxHeightCm ?? 90];
    const height = roundSig(rng.float(hMin, hMax) * 10 / LEN_MM[hUnit], 2);
    const H = height * LEN_MM[hUnit]; // mm, exact from the shown value
    const crop = opts.crop ?? 'The sample';
    const base = { type: 'unit-rate', unit: 'min', tol: opts.tol ?? B.problems.tol.rate, grade: 'rel' };

    if (opts.twoPhase) {
      const h1Unit = rng.pick(opts.hUnits ?? H_POOLS[d]);
      const h1 = roundSig(H * rng.float(0.3, 0.6) / LEN_MM[h1Unit], 2);
      const H1 = h1 * LEN_MM[h1Unit];
      const T1 = T * rng.float(0.3, 0.7);
      const [al, at] = rng.pick(pool), [bl, bt] = rng.pick(pool);
      const rateA = roundSig(H1 / T1 / LEN_MM[al] * TIME_MIN[at], 3);
      const rateB = roundSig((H - H1) / (T - T1) / LEN_MM[bl] * TIME_MIN[bt], 3);
      const A = rateStep('Rate A', rateA, al, at), Bs = rateStep('Rate B', rateB, bl, bt);
      const t1 = H1 / A.r, t2 = (H - H1) / Bs.r, answer = t1 + t2;
      const steps = [
        `Two phases: ${M(`t = ${FR('h_1', 'r_A')} + ${FR('H - h_1', 'r_B')}`)}. Put everything in mm and min first.`,
        lenStep('Switch height', h1, h1Unit), lenStep('Ready height', height, hUnit), A.text, Bs.text,
        `Phase A: ${M(`${FR(Q(fv(H1), 'mm'), Q(fv(A.r), 'mm/min'))} = ${Q(fv(t1), 'min')}`)}. Phase B: ${M(`${FR(Q(fv(H - H1), 'mm'), Q(fv(Bs.r), 'mm/min'))} = ${Q(fv(t2), 'min')}`)}.`,
        `Answer: ${M(`t = ${Q(fv(t1), 'min')} + ${Q(fv(t2), 'min')} = ${Q(fa(answer), 'min')}`)}`,
      ];
      return { ...base, twist: 'twoPhase', steps, answer,
        prompt: `${crop} grows ${MQ(rateA, `${al}/${at}`)} until it is ${MQ(h1, h1Unit)} tall, then ${MQ(rateB, `${bl}/${bt}`)} until it's ready at ${MQ(height, hUnit)}. How many minutes until it's ready?`,
        params: { twoPhase: true, height, hUnit, h1, h1Unit, rateA, al, at, rateB, bl, bt } };
    }

    let h0 = 0, h0Unit = null, H0 = 0;
    if (opts.transplant) {
      h0Unit = rng.pick(opts.h0Units ?? ['cm', 'mm']);
      h0 = roundSig(rng.float(2, 8) * 10 / LEN_MM[h0Unit], 2);
      H0 = h0 * LEN_MM[h0Unit];
    }
    const [rl, rt] = rng.pick(pool);
    const rate = roundSig((H - H0) / T / LEN_MM[rl] * TIME_MIN[rt], 3);
    const R = rateStep('Rate', rate, rl, rt);
    const answer = (H - H0) / R.r;
    const steps = opts.transplant
      ? [
        `The seedling is already ${MQ(h0, h0Unit)} tall, so it only grows the rest: ${M(`t = ${FR('H - h_0', 'r')}`)}. Put everything in mm and min first.`,
        lenStep('Ready height', height, hUnit), lenStep('Seedling', h0, h0Unit),
        `Still to grow: ${M(`${Q(fv(H), 'mm')} - ${Q(fv(H0), 'mm')} = ${Q(fv(H - H0), 'mm')}`)}.`, R.text,
        `Answer: ${M(`t = ${FR(Q(fv(H - H0), 'mm'), Q(fv(R.r), 'mm/min'))} = ${Q(fa(answer), 'min')}`)}`,
      ]
      : [
        `${M(`t = ${FR('h', 'r')}`)} (time = height ÷ rate). Put both in the same units first (mm and min).`,
        `Height: ${M(`${Q(height, hUnit)} = ${Q(fv(H), 'mm')}`)}.`, R.text,
        `Answer: ${M(`t = ${FR(Q(fv(H), 'mm'), Q(fv(R.r), 'mm/min'))} = ${Q(fa(answer), 'min')}`)}`,
      ];
    const prompt = opts.transplant
      ? `${crop} goes in as a seedling already ${MQ(h0, h0Unit)} tall. It grows ${MQ(rate, `${rl}/${rt}`)} and is ready at ${MQ(height, hUnit)}. How many minutes until it's ready?`
      : `${crop} grows ${MQ(rate, `${rl}/${rt}`)} and is ready at ${MQ(height, hUnit)}. How many minutes until it's ready?`;
    return { ...base, twist: opts.transplant ? 'transplant' : undefined, prompt, steps, answer,
      params: { rate, rateUnit: `${rl}/${rt}`, rl, rt, height, hUnit, h0, h0Unit } };
  },
};
