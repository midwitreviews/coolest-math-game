import { B } from '../balance.js';
import { roundSig } from '../rng.js';
import { OS, fa } from './common.js';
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
    const gStr = `${pl.g} ${pl.unit}`;
    const steps = [];
    if (pl.unit === 'ft/s²') steps.push(`Convert g: ${pl.g} ft/s² × 0.3048 m/ft = ${fmtVal(gSI, 6)} m/s².`);
    let prompt, answer, unit, params;
    if (variant === 'height') {
      const t = rng.int(2, 20);
      answer = 0.5 * gSI * t * t; unit = 'm'; params = { variant, g: pl.g, gUnit: pl.unit, t };
      prompt = `On ${pl.name} (g = ${gStr}), a crate falls from rest for ${t} s. How far does it fall?`;
      steps.push(`h = ½·g·t² = 0.5 × ${fmtVal(gSI, 6)} × ${t}².`, `Answer: ${fa(answer)} m.`);
    } else {
      const h = opts.h ?? roundSig(rng.float(50, 3000), 2);
      const tf = Math.sqrt(2 * h / gSI);
      if (variant === 'time') {
        answer = tf; unit = 's'; params = { variant, g: pl.g, gUnit: pl.unit, h };
        prompt = `On ${pl.name} (g = ${gStr}), a crate drops from rest at ${h} m. How long until it lands?`;
        steps.push(`h = ½·g·t², so t = √(2h / g) = √(2 × ${h} / ${fmtVal(gSI, 6)}).`, `Answer: ${fa(answer)} s.`);
      } else {
        const T = opts.T ?? Math.ceil(tf + rng.int(3, 30));
        answer = T - tf; unit = 's'; params = { variant, g: pl.g, gUnit: pl.unit, h, T };
        prompt = `Drop pod at ${h} m above ${pl.name} (g = ${gStr}). The landing target passes directly below in ${T} s. How many seconds should you wait before releasing?`;
        steps.push(`Fall time: t = √(2h / g) = √(2 × ${h} / ${fmtVal(gSI, 6)}) = ${fmtVal(tf, 6)} s.`, `Release delay = T − t = ${T} − ${fmtVal(tf, 6)}.`, `Answer: ${fa(answer)} s.`);
      }
    }
    return { type: 'free-fall', prompt, params, answer, unit, tol: opts.tol ?? B.pod.tolDrop, grade: 'rel', steps };
  },
};
