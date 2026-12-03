import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa, M, Q, MQ, MU, FR } from './common.js';
import { fmtVal } from '../format.js';

export default {
  id: 'const-velocity', title: 'Constant velocity: t = d / v', section: '3.1',
  openstax: OS + '3-1-position-displacement-and-average-velocity', par: 15,
  generate(rng, difficulty = 1, opts = {}) {
    const d = Math.min(3, Math.max(1, difficulty));
    const vSI = opts.v ?? rng.int(5, 200);
    const variant = opts.variant ?? (d === 1 ? 'm' : d === 2 ? 'km' : rng.pick(['km', 'kmh']));
    let dist, dUnit, v, vUnit, dSI, vUsed;
    if (variant === 'kmh') {
      v = roundSig(vSI * 3.6, 3); vUnit = 'km/h'; vUsed = v / 3.6;
      dist = roundSig(vUsed * rng.float(20, 200) / 1000, 2); dUnit = 'km'; dSI = dist * 1000;
    } else if (variant === 'km') {
      v = vSI; vUnit = 'm/s'; vUsed = v;
      dist = roundSig(v * rng.float(20, 200) / 1000, 2); dUnit = 'km'; dSI = dist * 1000;
    } else {
      v = vSI; vUnit = 'm/s'; vUsed = v;
      dist = opts.d ?? roundSig(v * rng.float(5, 60), 2); dUnit = 'm'; dSI = dist;
    }
    const answer = dSI / vUsed;
    const steps = [`${M(`t = ${FR('d', 'v')}`)}, with both in SI units (${MU('m')} and ${MU('m/s')}).`];
    if (dUnit !== 'm') steps.push(`${M(`d = ${Q(dist, 'km')} = ${Q(fmtVal(dSI, 6), 'm')}`)} (1 km = 1000 m).`);
    if (vUnit !== 'm/s') steps.push(`${M(`v = ${FR(Q(v, 'km/h'), '3.6')} = ${Q(fmtVal(vUsed, 6), 'm/s')}`)} (1 m/s = 3.6 km/h).`);
    steps.push(`Answer: ${M(`t = ${FR(Q(fmtVal(dSI, 6), 'm'), Q(fmtVal(vUsed, 6), 'm/s'))} = ${Q(fa(answer), 's')}`)}`);
    return { type: 'const-velocity', prompt: opts.prompt ?? `A pod cruises at ${MQ(v, vUnit)}. How many seconds to cover ${MQ(dist, dUnit)}?`,
      params: { dist, dUnit, v, vUnit }, answer, unit: 's', tol: opts.tol ?? B.pod.tolA, grade: 'rel', steps };
  },
};
