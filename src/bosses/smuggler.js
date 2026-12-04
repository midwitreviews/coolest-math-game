// The Syrup Smuggler: OpenStax 1.3 density conversions (#41–43), plus prefixes and subtracting a container.
import { M, U, Q, MQ, MU, FR, tn, w, sci, rnd, num } from './common.js';

const MATERIALS = [
  { name: 'aluminium hull plate', rho: 2.70 }, { name: 'titanium bolts', rho: 4.51 }, { name: 'syrup', rho: 1.33 },
  { name: 'honey', rho: 1.42 }, { name: 'coolant gel', rho: 1.11 }, { name: 'lead shielding', rho: 11.3 },
  { name: 'olive oil', rho: 0.920 }, { name: 'copper wire', rho: 8.96 },
];
const METALS = [{ name: 'gold', rho: 19.3 }, { name: 'silver', rho: 10.5 }, { name: 'platinum', rho: 21.4 }];

export default [
  {
    id: 'smuggler.convert', title: 'The customs manifest', openstax: 'problems 41, 42, 43',
    generate(rng) {
      const kind = rng.pick(['toSI', 'fromSI', 'lbm', 'exotic']);
      const mat = rng.pick(MATERIALS);
      const intro = what => `Customs flagged a crate of ${what} in the smuggler's cargo. The manifest has to list its density in one specific unit.`;
      if (kind === 'toSI') {
        const r = mat.rho, answer = r * 1000;
        return { intro: intro(mat.name) + ` The lab measured ${MQ(r, 'g/cm³')}.`, params: { kind, r },
          parts: [num(answer, 'kg/m³', [
            `${M('1\\,\\unit{g} = 10^{-3}\\,\\unit{kg}')} and ${M('1\\,\\unit{cm} = 10^{-2}\\,\\unit{m}')}, so ${M('1\\,\\unit{cm³} = (10^{-2}\\,\\unit{m})^3 = 10^{-6}\\,\\unit{m³}')}.`,
            `${M(`${tn(r)}\\,\\unit{g/cm³} = ${tn(r)} \\times ${FR('10^{-3}\\,\\unit{kg}', '10^{-6}\\,\\unit{m³}')} = ${w(answer)}\\,\\unit{kg/m³}`)}.`],
          { q: `Write it in ${MU('kg/m³')}.`, mistakes: [
            { v: r * 10, hint: 'cm³ → m³: cube the length factor. 1 cm³ = (10⁻² m)³ = 10⁻⁶ m³, not 10⁻² m³.' },
            { v: r / 1000, hint: 'Going to bigger units (kg, m³) for the same density: is a cubic metre heavier or lighter than a cubic centimetre?' }] })] };
      }
      if (kind === 'fromSI') {
        const r = rnd(mat.rho * 1000, 3), answer = r / 1000;
        return { intro: intro(mat.name) + ` The lab measured ${MQ(r, 'kg/m³')}.`, params: { kind, r },
          parts: [num(answer, 'g/cm³', [
            `${M('1\\,\\unit{kg} = 10^{3}\\,\\unit{g}')} and ${M('1\\,\\unit{m³} = (10^{2}\\,\\unit{cm})^3 = 10^{6}\\,\\unit{cm³}')}.`,
            `${M(`${tn(r)}\\,\\unit{kg/m³} = ${tn(r)} \\times ${FR('10^{3}\\,\\unit{g}', '10^{6}\\,\\unit{cm³}')} = ${w(answer)}\\,\\unit{g/cm³}`)}.`],
          { q: `Write it in ${MU('g/cm³')}.`, mistakes: [
            { v: r / 10, hint: 'm³ → cm³: cube the length factor. 1 m³ = (100 cm)³ = 10⁶ cm³.' },
            { v: r * 1000, hint: 'A cubic centimetre holds far less than a cubic metre, so the number should get smaller.' }] })] };
      }
      if (kind === 'lbm') {
        const r = mat.rho, answer = r * 1000 / 0.454 * Math.pow(0.3048, 3);
        return { intro: intro(mat.name) + ` The lab measured ${MQ(r, 'g/cm³')}, but this manifest goes to an old Earth depot that uses pound-mass and feet: ${M('1\\,\\unit{lbm} = 0.454\\,\\unit{kg}')}, ${M('1\\,\\unit{ft} = 0.3048\\,\\unit{m}')}.`,
          params: { kind, r },
          parts: [num(answer, 'lbm/ft³', [
            `First to SI: ${M(`${tn(r)}\\,\\unit{g/cm³} = ${w(r * 1000)}\\,\\unit{kg/m³}`)}.`,
            `${M('1\\,\\unit{ft³} = (0.3048\\,\\unit{m})^3 = 0.02832\\,\\unit{m³}')} and ${M('1\\,\\unit{kg} = 1/0.454\\,\\unit{lbm}')}.`,
            `${M(`${w(r * 1000)}\\,\\unit{kg/m³} \\times ${FR('1\\,\\unit{lbm}', '0.454\\,\\unit{kg}')} \\times ${FR('0.02832\\,\\unit{m³}', '1\\,\\unit{ft³}')} = ${w(answer)}\\,\\unit{lbm/ft³}`)}.`],
          { q: `Write it in ${MU('lbm/ft³')}.`, mistakes: [
            { v: r * 1000 / 0.454 * 0.3048, hint: 'ft³ is a volume: cube the 0.3048 m per ft.' },
            { v: r * 1000 * 0.454 * Math.pow(0.3048, 3), hint: 'A pound-mass is less than a kilogram, so there are more lbm than kg: divide by 0.454.' },
            { v: r / 0.454 * Math.pow(0.3048, 3), hint: 'Convert g/cm³ to kg/m³ first (×1000).' }] })] };
      }
      const k = rnd(rng.float(1.1, 9.9), 2), r = k * 1e17, answer = r * 1e-12;
      return { intro: `Customs flagged a lead-lined flask labelled "degenerate matter, souvenir". The scanner says it has the density of nuclear matter, ${MQ(sci(r, 2), 'kg/m³')}. Note ${M('1\\,\\unit{mL} = 1\\,\\unit{cm³}')}.`,
        params: { kind, r },
        parts: [num(answer, 'Mg/μL', [
          `${M('1\\,\\unit{Mg} = 10^{6}\\,\\unit{g} = 10^{3}\\,\\unit{kg}')}, so ${M('1\\,\\unit{kg} = 10^{-3}\\,\\unit{Mg}')}.`,
          `${M('1\\,\\unit{μL} = 10^{-3}\\,\\unit{mL} = 10^{-3}\\,\\unit{cm³} = 10^{-3} \\times 10^{-6}\\,\\unit{m³} = 10^{-9}\\,\\unit{m³}')}.`,
          `${M(`${tn(sci(r, 2))}\\,\\unit{kg/m³} \\times ${FR('10^{-3}\\,\\unit{Mg/kg}', '10^{9}\\,\\unit{μL/m³}')} = ${w(answer)}\\,\\unit{Mg/μL}`)}.`],
        { q: `What is that in ${MU('Mg/μL')}?`, shown: sci(answer, 2), mistakes: [
          { v: r * 1e-9, hint: 'Check both prefixes: 1 Mg = 10³ kg and 1 μL = 10⁻⁹ m³.' },
          { v: r * 1e-15, hint: 'Check both prefixes: 1 Mg = 10³ kg and 1 μL = 10⁻⁹ m³.' },
          { v: r * 1e-6, hint: 'A microlitre is 10⁻⁹ m³ (10⁻⁶ L).' }] })] };
    },
  },
  {
    id: 'smuggler.jug', title: 'Weighing the jug', openstax: 'density (1.3) with problem 71',
    generate(rng) {
      const V = rng.pick([1.5, 2.0, 2.5, 3.0, 4.0]);
      const rho = rng.float(1.05, 1.40);
      const jugG = 5 * rng.int(50, 120);
      const Mk = rnd(rho * V + jugG / 1000, 3);
      const answer = (Mk - jugG / 1000) / V;
      return {
        intro: `A ${MQ(V.toFixed(1), 'L')} jug of "syrup" from the smuggler's locker weighs ${MQ(Mk, 'kg')} full. The empty jug weighs ${MQ(jugG, 'g')}.`,
        params: { V, Mk, jugG },
        parts: [num(answer, 'g/cm³', [
          `Mass of the liquid: ${M(`${tn(Mk)}\\,\\unit{kg} - ${jugG / 1000}\\,\\unit{kg} = ${w(Mk - jugG / 1000)}\\,\\unit{kg}`)}.`,
          `${M(`${V.toFixed(1)}\\,\\unit{L} = ${V * 1000}\\,\\unit{cm³}`)} and ${M(`${w(Mk - jugG / 1000)}\\,\\unit{kg} = ${w((Mk - jugG / 1000) * 1000)}\\,\\unit{g}`)}.`,
          `${M(`\\rho = ${FR('m', 'V')} = ${FR(`${w((Mk - jugG / 1000) * 1000)}\\,\\unit{g}`, `${V * 1000}\\,\\unit{cm³}`)} = ${w(answer)}\\,\\unit{g/cm³}`)}.`],
        { q: `What is the density of the liquid, in ${MU('g/cm³')}?`, mistakes: [
          { v: Mk / V, hint: 'Subtract the empty jug first: you want the density of what is inside it.' },
          { v: answer * 1000, hint: 'That is in kg/m³. The question wants g/cm³.' }] })],
      };
    },
  },
  {
    id: 'smuggler.water', title: 'Watered down', openstax: 'density (1.3) with problem 71',
    generate(rng) {
      for (;;) {
        const x0 = rng.int(8, 40);
        const V = rng.pick([1.5, 2.0, 2.5, 3.0]);
        const jug = rnd(rng.float(0.25, 0.45), 2);
        const Mk = rnd((1.33 - 0.33 * x0 / 100) * V + jug, 3);
        const rho = (Mk - jug) / V;
        const answer = (1.33 - rho) / 0.33 * 100;
        if (answer < 4 || answer > 55) continue;
        const massPct = (answer / 100 * V * 1.00) / (Mk - jug) * 100;
        const noJug = (1.33 - Mk / V) / 0.33 * 100;
        const mistakes = [
          { v: 100 - answer, hint: 'That is the syrup share. The question asks for the water.' },
          { v: massPct, hint: 'That is the share by mass. The question asks for the share of the volume.' },
          { v: noJug, hint: 'Subtract the empty jug before working out the density.' },
        ].filter(m => Math.abs(m.v - answer) > 2.5);
        return {
          intro: `The smuggler swears this ${MQ(V.toFixed(1), 'L')} jug is pure syrup. Full, it weighs ${MQ(Mk, 'kg')}; the empty jug weighs ${MQ(jug.toFixed(2), 'kg')}. Pure syrup is ${MQ('1.33', 'g/cm³')} and water ${MQ('1.00', 'g/cm³')}. Assume the volumes simply add.`,
          params: { V, Mk, jug },
          parts: [num(answer, '%', [
            `Density of the liquid: ${M(`${FR(`${tn(Mk)} - ${jug.toFixed(2)}\\,\\unit{kg}`, `${V.toFixed(1)}\\,\\unit{L}`)} = ${w(rho)}\\,\\unit{kg/L} = ${w(rho)}\\,\\unit{g/cm³}`)}.`,
            `Let ${M('x')} be the water fraction by volume: ${M(`\\rho = 1.00\\,x + 1.33\\,(1 - x)`)}, so ${M(`x = ${FR('1.33 - \\rho', '0.33')}`)}.`,
            `${M(`x = ${FR(`1.33 - ${w(rho)}`, '0.33')} = ${w(answer / 100)}`)}, that is ${M(`${w(answer)}\\,\\%`)}.`],
          { q: 'What percent of the liquid, by volume, is water?', tolAbs: 1.0, mistakes })],
        };
      }
    },
  },
  {
    id: 'smuggler.bar', title: 'The hollow bar', openstax: 'density (1.3), problems 42, 35',
    generate(rng) {
      const met = rng.pick(METALS);
      const a = rnd(rng.float(3, 12), 2), b = rnd(rng.float(3, 12), 2);
      const t0 = rng.float(3, 25);
      const m = rnd(met.rho * a * b * t0 / 10 / 1000, 3);
      const vol = m * 1000 / met.rho;           // cm³
      const answer = vol / (a * b) * 10;        // mm
      return {
        intro: `Hidden in a syrup crate: a ${met.name} bar, ${MQ(a, 'cm')} by ${MQ(b, 'cm')}, mass ${MQ(m, 'kg')}. ${met.name[0].toUpperCase() + met.name.slice(1)} is ${MQ(met.rho, 'g/cm³')}. If it is solid, it has to be a certain thickness.`,
        params: { rho: met.rho, a, b, m },
        parts: [num(answer, 'mm', [
          `Volume from density: ${M(`V = ${FR('m', '\\rho')} = ${FR(`${w(m * 1000)}\\,\\unit{g}`, `${met.rho}\\,\\unit{g/cm³}`)} = ${w(vol)}\\,\\unit{cm³}`)}.`,
          `Thickness = volume ÷ face area: ${M(`${FR(`${w(vol)}\\,\\unit{cm³}`, `${tn(a)} \\times ${tn(b)}\\,\\unit{cm²}`)} = ${w(vol / (a * b))}\\,\\unit{cm}`)}.`,
          `${M(`1\\,\\unit{cm} = 10\\,\\unit{mm}`)}, so the thickness is ${MQ(w(answer), 'mm')}.`],
        { q: `How thick must a solid bar be, in ${MU('mm')}?`, mistakes: [
          { v: answer / 10, hint: 'That is in centimetres. The question wants millimetres.' },
          { v: answer / 1000, hint: 'Convert the mass to grams before dividing by a density in g/cm³.' }] })],
      };
    },
  },
];
