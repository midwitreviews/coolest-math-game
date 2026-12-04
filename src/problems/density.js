import { B } from '../balance.js';
import { roundSig } from '../lib/rng.js';
import { OS, fa, M, U, Q, MQ, MU, FR, ANS } from './common.js';
import { fmtVal } from '../lib/format.js';
import { scaleUnc } from './uncertainty.js';

export const SUBSTANCES = [
  { name: 'syrup', rho: 1.33 }, { name: 'honey', rho: 1.42 }, { name: 'ethanol', rho: 0.789 },
  { name: 'olive oil', rho: 0.92 }, { name: 'seawater', rho: 1.025 }, { name: 'molten iron', rho: 7.87 },
  { name: 'copper', rho: 8.96 }, { name: 'gold', rho: 19.3 }, { name: 'glass', rho: 2.5 },
  { name: 'mercury', rho: 13.6 }, { name: 'coolant gel', rho: 1.11 },
];
// SI factors
const MASS_KG = { g: 1e-3, kg: 1 };
const VOL_M3 = { mL: 1e-6, 'cm³': 1e-6, L: 1e-3 };
const RHO_SI = { 'g/mL': 1000, 'g/cm³': 1000, 'kg/m³': 1 };

export default {
  id: 'density', title: 'Density: mass ↔ volume', section: '1.3',
  openstax: OS + '1-3-unit-conversion', par: 25,
  generate(rng, difficulty = 1, opts = {}) {
    const d = Math.min(3, Math.max(1, difficulty));
    const mode = opts.mode ?? rng.pick(['m2v', 'v2m']);
    const sub = opts.substance ?? rng.pick(SUBSTANCES);
    const rhoGml = opts.rho ?? sub.rho;
    const rhoUnit = opts.rhoUnit ?? (d === 1 ? 'g/mL' : d === 2 ? rng.pick(['g/mL', 'g/cm³']) : rng.pick(['g/cm³', 'kg/m³', 'g/mL']));
    const rhoVal = rhoUnit === 'kg/m³' ? roundSig(rhoGml * 1000, 4) : rhoGml;
    const rhoSI = rhoVal * RHO_SI[rhoUnit];
    let massUnit = opts.massUnit ?? (d >= 2 && rng.chance(0.4) ? 'kg' : 'g');
    let volUnit = opts.volUnit ?? (d === 1 ? 'mL' : rng.pick(d === 2 ? ['mL', 'cm³'] : ['mL', 'cm³', 'L']));
    let prompt, answer, unit, params, steps;
    if (mode === 'm2v') {
      // given mass, find volume
      const targetML = opts.targetVolML ?? Math.exp(rng.float(Math.log(5), Math.log(2000)));
      const gramsRaw = targetML * rhoSI / 1000; // g (since rhoSI kg/m³ = rho g/L... compute exactly below)
      let mass = massUnit === 'kg' ? roundSig(gramsRaw / 1000, 2) : roundSig(gramsRaw, 2);
      if (mass <= 0) mass = 1;
      const mSI = mass * MASS_KG[massUnit];
      const vSI = mSI / rhoSI;
      answer = vSI / VOL_M3[volUnit]; unit = volUnit;
      const unc = opts.massUnc && massUnit === 'g' ? scaleUnc(mass) : null; // the Precision Scale's reading, e.g. 63 ± 2 g
      params = { mode, mass, massUnit, rho: rhoVal, rhoUnit, volUnit, substance: sub.name, ...(unc ? { massUnc: unc } : {}) };
      prompt = `${unc ? M(`${Q(mass, 'g')} \\pm ${Q(unc, 'g')}`) : MQ(mass, massUnit)} of ${sub.name} (${M(`\\rho = ${Q(rhoVal, rhoUnit)}`)}). What volume is that, in ${MU(volUnit)}?`;
      steps = [
        `Volume = mass ÷ density: ${M(`V = ${FR('m', '\\rho')}`)}.`,
        `In SI units: ${M(`m = ${Q(fmtVal(mSI, 6), 'kg')}`)} and ${M(`\\rho = ${Q(fmtVal(rhoSI, 6), 'kg/m³')}`)}, so ${M(`V = ${FR(Q(fmtVal(mSI, 6), 'kg'), Q(fmtVal(rhoSI, 6), 'kg/m³'))} = ${Q(fmtVal(vSI, 6), 'm³')}`)}.`,
        `${M(`1\\,${U(volUnit)} = ${Q(VOL_M3[volUnit], 'm³')}`)}, so ${M(`V = ${FR(Q(fmtVal(vSI, 6), 'm³'), Q(VOL_M3[volUnit], `m³/${volUnit}`))}`)}.`,
        ANS(answer, volUnit),
      ];
    } else {
      const vol = opts.volume ?? roundSig(Math.exp(rng.float(Math.log(10), Math.log(1500))), 2);
      if (opts.volUnit === undefined && d < 3) volUnit = rng.pick(['mL', 'cm³']);
      const vSI = vol * VOL_M3[volUnit];
      const mSI = rhoSI * vSI;
      answer = mSI / MASS_KG[massUnit]; unit = massUnit;
      params = { mode, volume: vol, volUnit, rho: rhoVal, rhoUnit, massUnit, substance: sub.name };
      prompt = opts.prompt ?? `Fill a ${MQ(vol, volUnit)} mold with ${sub.name} (${M(`\\rho = ${Q(rhoVal, rhoUnit)}`)}). What mass is that, in ${MU(massUnit)}?`;
      steps = [
        `Mass = density × volume: ${M('m = \\rho V')}.`,
        `In SI units: ${M(`V = ${Q(fmtVal(vSI, 6), 'm³')}`)} and ${M(`\\rho = ${Q(fmtVal(rhoSI, 6), 'kg/m³')}`)}, so ${M(`m = ${Q(fmtVal(rhoSI, 6), 'kg/m³')} \\times ${Q(fmtVal(vSI, 6), 'm³')} = ${Q(fmtVal(mSI, 6), 'kg')}`)}.`,
        `${M(`1\\,${U(massUnit)} = ${Q(MASS_KG[massUnit], 'kg')}`)}, so ${M(`m = ${FR(Q(fmtVal(mSI, 6), 'kg'), Q(MASS_KG[massUnit], `kg/${massUnit}`))}`)}.`,
        ANS(answer, massUnit),
      ];
    }
    return { type: 'density', prompt, params, answer, unit, tol: opts.tol ?? B.problems.tol.density, grade: 'rel', steps };
  },
};
