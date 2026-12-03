import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa, M, Q, MQ, FR, ANS } from './common.js';
import { fmtVal } from '../format.js';

export const PLANETS = [
  { name: 'Halcyon Prime', g: 9.8, unit: 'm/s²' }, { name: 'Rustmoon', g: 3.7, unit: 'm/s²' },
  { name: 'Pale Luna', g: 1.62, unit: 'm/s²' }, { name: 'Brimstone', g: 24.8, unit: 'm/s²' },
  { name: 'Old Meridian', g: 32.2, unit: 'ft/s²' }, { name: 'Kessler IV', g: 12.1, unit: 'ft/s²' },
  { name: 'Greywater', g: 11.2, unit: 'm/s²' },
];
const FT = 0.3048;

export default {
  id: 'free-fall', title: 'Free fall', section: '3.5',
  openstax: OS + '3-5-free-fall', par: 35,
  generate(rng, difficulty = 1, opts = {}) {
    const variant = opts.variant ?? (difficulty === 1 ? 'time' : rng.pick(['time', 'delay', 'delay', 'height']));
    const pool = difficulty === 1 ? PLANETS.filter(p => p.unit === 'm/s²') : PLANETS;
    const pl = opts.planet ?? rng.pick(pool);
    const gSI = pl.unit === 'ft/s²' ? pl.g * FT : pl.g;
    const gStr = M(`g = ${Q(pl.g, pl.unit)}`);
    const gq = Q(fmtVal(gSI, 6), 'm/s²');
    const steps = [];
    if (pl.unit === 'ft/s²') steps.push(`Convert g to SI (${M(`1\\,\\unit{ft} = ${Q(FT, 'm')}`)}): ${M(`${Q(pl.g, 'ft/s²')} \\times ${FR(Q(FT, 'm'), Q(1, 'ft'))} = ${gq}`)}.`);
    let prompt, answer, unit, params;
    if (variant === 'height') {
      const t = rng.int(2, 20);
      answer = 0.5 * gSI * t * t; unit = 'm'; params = { variant, g: pl.g, gUnit: pl.unit, t };
      prompt = `On ${pl.name} (${gStr}), a crate falls from rest for ${MQ(t, 's')}. How far does it fall?`;
      steps.push(`${M(`h = ${FR(1, 2)} g t^2 = 0.5 \\times ${gq} \\times (${Q(t, 's')})^2`)}.`, ANS(answer, 'm', 'h'));
    } else {
      const h = opts.h ?? roundSig(rng.float(50, 3000), 2);
      const tf = Math.sqrt(2 * h / gSI);
      if (variant === 'time') {
        answer = tf; unit = 's'; params = { variant, g: pl.g, gUnit: pl.unit, h };
        prompt = `On ${pl.name} (${gStr}), a crate drops from rest at ${MQ(h, 'm')}. How long until it lands?`;
        steps.push(`${M(`h = ${FR(1, 2)} g t^2`)}, so ${M(`t = \\sqrt{${FR('2h', 'g')}} = \\sqrt{${FR(`2 \\times ${Q(h, 'm')}`, gq)}}`)}.`, ANS(answer, 's', 't'));
      } else {
        const T = opts.T ?? Math.ceil(tf + rng.int(3, 30));
        answer = T - tf; unit = 's'; params = { variant, g: pl.g, gUnit: pl.unit, h, T };
        prompt = `Drop pod at ${MQ(h, 'm')} above ${pl.name} (${gStr}). The landing target passes directly below in ${MQ(T, 's')}. How many seconds should you wait before releasing?`;
        steps.push(`Fall time: ${M(`t = \\sqrt{${FR('2h', 'g')}} = \\sqrt{${FR(`2 \\times ${Q(h, 'm')}`, gq)}} = ${Q(fmtVal(tf, 6), 's')}`)}.`, `Release delay ${M(`= T - t = ${T} - ${fmtVal(tf, 6)}`)}.`, ANS(answer, 's', '\\text{delay}'));
      }
    }
    return { type: 'free-fall', prompt, params, answer, unit, tol: opts.tol ?? B.pod.tolDrop, grade: 'rel', steps };
  },
};
