// The Gala: OpenStax 1.7 multi-part problems, chained like #83 (marathon) and #88 (Trinity test).
// Each part is a hit. Later parts use the exact values of earlier ones (shown if you miss a part).
import { M, Q, MQ, MU, FR, tn, w, rnd, num, sig, fields } from './common.js';
import { sigStr } from './rounding.js';

const pct = x => `${w(x)}\\,\\%`;

export default [
  {
    id: 'gala.punch', title: 'The punch bowl', openstax: 'problems 71, 79 and 83, chained',
    generate(rng) {
      for (;;) {
        const guests = rng.int(25, 90);
        const vStr = String(rng.pick([145, 165, 175, 185, 195, 215, 235, 245, 265]));
        const sPct = rng.pick([12, 14, 15, 16, 18, 22, 24, 25]);
        const rho = 1.33, dm = rng.pick([0.02, 0.05, 0.1]);
        const VL = guests * Number(vStr) / 1000;
        const syrupL = VL * sPct / 100;
        const mkg = syrupL * rho;                       // 1 L at 1.33 g/cm³ = 1.33 kg
        const pu = dm / mkg * 100;
        const mag = Math.floor(Math.log10(mkg)), y = mkg * Math.pow(10, 1 - mag);
        if (Math.abs(y - Math.floor(y) - 0.5) < 1e-6) continue;
        const repStr = sigStr(mkg, 2);
        return {
          intro: `The Station Gala. Meridian executives are aboard and you are running the punch bowl. There are ${guests} guests and each gets ${MQ(vStr, 'mL')} of punch. The punch is ${sPct}% syrup by volume, and syrup is ${MQ('1.33', 'g/cm³')}. The syrup is weighed on a scale that reads to ${M(`\\pm ${dm}\\,\\unit{kg}`)}.`,
          params: { guests, v: vStr, sPct, dm },
          parts: [
            num(VL, 'L', [`${M(`${guests} \\times ${vStr}\\,\\unit{mL} = ${w(guests * Number(vStr))}\\,\\unit{mL}`)}, and ${M('1000\\,\\unit{mL} = 1\\,\\unit{L}')}.`],
              { q: `(a) How much punch do you need, in ${MU('L')}?`, mistakes: [{ v: VL * 1000, hint: 'That is in mL. 1 L = 1000 mL.' }, { v: VL / 10, hint: '1 L = 1000 mL, not 10 000.' }] }),
            num(mkg, 'kg', [`Syrup volume: ${M(`${FR(sPct, 100)} \\times ${w(VL)}\\,\\unit{L} = ${w(syrupL)}\\,\\unit{L} = ${w(syrupL * 1000)}\\,\\unit{cm³}`)}.`,
              `Mass: ${M(`${w(syrupL * 1000)}\\,\\unit{cm³} \\times 1.33\\,\\unit{g/cm³} = ${w(mkg * 1000)}\\,\\unit{g} = ${w(mkg)}\\,\\unit{kg}`)}.`],
              { q: `(b) What mass of syrup goes in, in ${MU('kg')}?`, mistakes: [
                { v: VL * rho, hint: 'Only part of the punch is syrup: take the percentage first.' },
                { v: syrupL, hint: 'That is the syrup volume in litres. Multiply by the density for the mass.' },
                { v: mkg * 1000, hint: 'That is in grams.' }] }),
            num(pu, '%', [`${M(`${FR(dm, w(mkg))} \\times 100\\,\\% = ${pct(pu)}`)}.`],
              { q: '(c) What is the percent uncertainty in that mass?', tol: 0.02, mistakes: [{ v: pu / 100, hint: 'That is the fraction; multiply by 100 for a percent.' }] }),
            sig(repStr, 2, 'kg', [`The guest count is exact; ${vStr} mL has 3 significant figures, ${sPct}% has 2 and 1.33 has 3.`,
              `A product keeps the fewest: 2. So ${M(`${tn(mkg.toPrecision(6))}\\,\\unit{kg}`)} is reported as ${MQ(repStr, 'kg')}.`],
              { q: `(d) Report the syrup mass from (b) with the correct number of significant figures, in ${MU('kg')}.` }),
          ],
        };
      }
    },
  },
  {
    id: 'gala.run', title: 'The Gala Fun Run', openstax: 'problem 83',
    generate(rng) {
      const Dkm = Number(rng.float(8, 45).toFixed(3)), dD = rng.pick([10, 15, 20, 25]);
      const tS = rng.int(40 * 60, 4 * 3600), dt = 1;
      const hh = Math.floor(tS / 3600), mm = Math.floor(tS % 3600 / 60), ss = tS % 60;
      const pD = dD / (Dkm * 1000) * 100, pT = dt / tS * 100;
      const v = Dkm * 1000 / tS, dv = v * (pD + pT) / 100;
      const tTxt = `${hh ? `${hh} h ` : ''}${mm} min ${ss} s`;
      return {
        intro: `The executives run the Gala Fun Run around the habitat ring: ${MQ(Dkm.toFixed(3), 'km')} (measured to ${M(`\\pm ${dD}\\,\\unit{m}`)}) in ${tTxt} (timed to ${M('\\pm 1\\,\\unit{s}')}). The winner wants the official numbers.`,
        params: { Dkm, dD, tS },
        parts: [
          num(pD, '%', [`${M(`${FR(`${dD}\\,\\unit{m}`, `${w(Dkm * 1000)}\\,\\unit{m}`)} \\times 100\\,\\% = ${pct(pD)}`)}.`],
            { q: '(a) What is the percent uncertainty in the distance?', tol: 0.02, mistakes: [{ v: dD / Dkm * 100, hint: 'Put both in the same unit: 1 km = 1000 m.' }, { v: pD / 100, hint: 'Multiply the fraction by 100 for a percent.' }] }),
          num(pT, '%', [`${M(`${tTxt.replace(/ /g, '\\ ')} = ${tS}\\,\\unit{s}`)}.`, `${M(`${FR(1, tS)} \\times 100\\,\\% = ${pct(pT)}`)}.`],
            { q: '(b) What is the percent uncertainty in the time?', tol: 0.02, mistakes: [{ v: 1 / (tS / 60) * 100, hint: 'Convert the whole time to seconds first.' }] }),
          num(v, 'm/s', [`${M(`v = ${FR(`${w(Dkm * 1000)}\\,\\unit{m}`, `${tS}\\,\\unit{s}`)} = ${w(v)}\\,\\unit{m/s}`)}.`],
            { q: `(c) What was the average speed, in ${MU('m/s')}?`, mistakes: [{ v: Dkm / tS, hint: 'That is km/s.' }, { v: Dkm * 1000 / (tS / 60), hint: 'Use seconds, not minutes.' }] }),
          fields([{ label: '±', answer: dv, tol: 0.2, alts: [rnd(dv, 1)] }],
            [`For a quotient, add the percent uncertainties: ${M(`${pct(pD)} + ${pct(pT)} = ${pct(pD + pT)}`)}.`, `${M(`${pct(pD + pT)} \\times ${w(v)} = ${w(dv)}\\,\\unit{m/s}`)}.`],
            { q: `(d) What is the uncertainty in that speed, in ${MU('m/s')}?`, unit: 'm/s', answerText: M(`\\pm ${tn(rnd(dv, 1))}\\,\\unit{m/s}`),
              mistakes: [{ vals: [v * pD / 100], hint: 'The time is uncertain too: add both percent uncertainties.' }].filter(m => Math.abs(m.vals[0] - dv) > 0.3 * dv) }),
        ],
      };
    },
  },
  {
    id: 'gala.fireworks', title: 'The fireworks finale', openstax: 'problem 88',
    generate(rng) {
      const k = 1.03, rho = 1.20;
      const r = rnd(rng.float(6, 16), 3), tms = rnd(rng.float(10, 40), 3);
      const t = tms / 1000;
      const E = Math.pow(r / k, 5) * rho / (t * t);
      const kgTNT = E / 4.2e6;
      return {
        intro: `The Gala's fireworks finale goes off a little too close to the hull, and the safety officer films it. The fireball's radius follows ${M('r = k\\,E^{a}\\rho^{b}t^{c}')}, where ${M('E')} is the energy released, ${M('\\rho')} the air density, ${M('t')} the time, and ${M('k')} a dimensionless number. (${M('[E] = \\text{M}\\,\\text{L}^{2}\\,\\text{T}^{-2}')}.)`,
        params: { r, tms },
        parts: [
          fields([{ label: 'a', answer: 1 / 5, tolAbs: 0.01 }, { label: 'b', answer: -1 / 5, tolAbs: 0.01 }, { label: 'c', answer: 2 / 5, tolAbs: 0.01 }],
            [`${M('\\text{L} = (\\text{M}\\,\\text{L}^{2}\\,\\text{T}^{-2})^{a} (\\text{M}\\,\\text{L}^{-3})^{b} \\text{T}^{c}')}.`,
              `M: ${M('a + b = 0')}. L: ${M('2a - 3b = 1')}. T: ${M('-2a + c = 0')}.`, `So ${M('a = 1/5')}, ${M('b = -1/5')}, ${M('c = 2/5')}.`],
            { q: '(a) Find the exponents a, b and c for the formula to be dimensionally consistent.', maxTries: 3, answerText: `${M('a = 1/5')}, ${M('b = -1/5')}, ${M('c = 2/5')}`,
              fieldHints: ['Match M, L and T on both sides: three equations for a, b and c.', 'Match M, L and T on both sides: three equations for a, b and c.', 'Match M, L and T on both sides: three equations for a, b and c.'] }),
          num(E, 'J', [`Solve for ${M('E')}: ${M(`E = \\left(${FR('r', 'k')}\\right)^{5} ${FR('\\rho', 't^{2}')}`)}.`,
            `${M(`E = \\left(${FR(`${tn(r)}`, '1.03')}\\right)^{5} ${FR('1.20', `(${tn(t)})^{2}`)} = ${w(E)}\\,\\unit{J}`)}.`],
            { q: `(b) With ${M('k = 1.03')}, ${M('\\rho = 1.20\\,\\unit{kg/m³}')}, and the film showing ${M(`r = ${tn(r)}\\,\\unit{m}`)} at ${M(`t = ${tn(tms)}\\,\\unit{ms}`)}, how much energy was released, in ${MU('J')}?`,
              mistakes: [{ v: Math.pow(r / k, 5) * rho / (tms * tms), hint: 'Convert the time to seconds: 1 ms = 10⁻³ s.' }, { v: Math.pow(r, 5) * rho / (t * t), hint: 'Divide r by k before raising to the 5th power.' }] }),
          num(kgTNT, 'kg', [`${M('1\\,\\text{t TNT} \\approx 4.2 \\times 10^{9}\\,\\unit{J}')}, so ${M('1\\,\\unit{kg} \\approx 4.2 \\times 10^{6}\\,\\unit{J}')}.`,
            `${M(`${FR(w(E), '4.2 \\times 10^{6}')} = ${w(kgTNT)}\\,\\unit{kg}`)} of TNT.`],
            { q: `(c) A tonne of TNT releases about ${M('4.2\\,\\unit{GJ}')}. How many ${MU('kg')} of TNT was the finale equal to?`,
              mistakes: [{ v: E / 4.2e9, hint: 'That is in tonnes. 1 t = 1000 kg.' }, { v: E / 4.2e3, hint: 'G (giga) is 10⁹: 4.2 GJ = 4.2 × 10⁹ J.' }] }),
        ],
      };
    },
  },
];
