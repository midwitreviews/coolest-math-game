// The Health Inspector: OpenStax 1.2 (prefixes, scientific notation), plus adding lines (1.6 #71).
import { M, U, Q, MQ, MU, tn, w, PREFIX, ENG_PREFIXES, sci, sfStr, rnd, num, qty } from './common.js';

const QTYS = [
  { base: 's', si: 's', what: 'a sterilise-cycle timer reading', pre: ['P', 'T', 'G', 'M', 'k', 'm', 'μ', 'n', 'p', 'f'] },
  { base: 'm', si: 'm', what: 'a measured gap', pre: ['P', 'T', 'G', 'M', 'k', 'm', 'μ', 'n', 'p', 'f'] },
  { base: 'g', si: 'kg', what: 'a weighed sample', pre: ['P', 'T', 'G', 'M', 'm', 'μ', 'n', 'p', 'f'] },
];
const randValue = rng => rng.pick([
  () => rnd(rng.float(11, 999), rng.int(2, 3)),
  () => rnd(rng.float(1.1, 9.9), 2),
  () => rnd(rng.float(0.11, 0.99), 2),
])();
const sfOf = v => String(v).replace('.', '').replace(/^0+/, '').length;

export default [
  {
    id: 'inspector.to-si', title: 'Form 27-B: SI base units', openstax: 'problems 24, 26, 28',
    generate(rng) {
      const qd = rng.pick(QTYS), p = rng.pick(qd.pre), v = randValue(rng);
      const P = PREFIX[p], isMass = qd.base === 'g';
      const exp = P - (isMass ? 3 : 0);
      const answer = v * Math.pow(10, exp);
      const sf = Math.max(1, sfOf(v));
      const mistakes = [
        { v: v * Math.pow(10, -P - (isMass ? 3 : 0)), hint: `The prefix ${p} means ${M(`\\times 10^{${P}}`)}: multiply by that power of ten, don't divide by it.` },
      ];
      if (isMass) {
        mistakes.push({ v: v * Math.pow(10, P), hint: 'That is the mass in grams. The SI base unit of mass is the kilogram: 1 g = 10⁻³ kg.' });
        mistakes.push({ v: v * Math.pow(10, P + 3), hint: 'Grams → kilograms divides by 1000 (1 kg = 1000 g), it doesn\'t multiply.' });
      } else {
        mistakes.push({ v: v * Math.pow(10, P + 3), hint: `Check the power of ten for ${p}: it is ${M(`10^{${P}}`)}.` });
        mistakes.push({ v: v * Math.pow(10, P - 3), hint: `Check the power of ten for ${p}: it is ${M(`10^{${P}}`)}.` });
      }
      const steps = [
        `${p} means ${M(`10^{${P}}`)}, so ${M(`1\\,${U(p + qd.base)} = 10^{${P}}\\,${U(qd.base)}`)}.`,
        ...(isMass ? [`The SI base unit of mass is the kilogram: ${M('1\\,\\unit{g} = 10^{-3}\\,\\unit{kg}')}, so ${M(`1\\,${U(p + 'g')} = 10^{${P}} \\times 10^{-3}\\,\\unit{kg} = 10^{${exp}}\\,\\unit{kg}`)}.`] : []),
        `${MQ(v, p + qd.base)} ${M(`= ${tn(v)} \\times 10^{${exp}}\\,${U(qd.si)}`)}; move the decimal point so one digit is in front of it.`,
      ];
      return {
        intro: `Meridian Form 27-B wants every reading in SI base units, written in scientific notation. The inspector's clipboard lists ${qd.what} of ${MQ(v, p + qd.base)}.`,
        params: { v, p, base: qd.base },
        parts: [num(answer, qd.si, steps, { q: `Rewrite it in ${MU(qd.si)}, in scientific notation.`, mistakes, shown: sci(answer, sf) })],
      };
    },
  },
  {
    id: 'inspector.prefix', title: 'The label printer', openstax: 'problems 25, 27, 29',
    generate(rng) {
      const qd = rng.pick(QTYS);
      const isMass = qd.base === 'g';
      const p = rng.pick(ENG_PREFIXES.filter(x => x !== '' && !(isMass && x === 'k')));
      const sf = rng.int(2, 3);
      const mant = rnd(rng.float(1.1, 980), sf);
      const answer = mant * Math.pow(10, PREFIX[p]);            // in base units (s, m or g)
      const shownVal = isMass ? answer / 1000 : answer;           // given in s, m or kg
      const shownStr = sci(shownVal, sf);
      const mistakes = [];
      if (isMass) mistakes.push({ v: answer / 1000, hint: 'The prefixes attach to the gram, not the kilogram. Convert to grams first: 1 kg = 10³ g.' });
      mistakes.push({ v: answer * 1000, hint: 'Check the power of ten your prefix stands for.' }, { v: answer / 1000, hint: 'Check the power of ten your prefix stands for.' });
      const e = Math.round(Math.log10(answer / mant));
      const steps = [
        ...(isMass ? [`Prefixes go on the gram: ${MQ(shownStr, 'kg')} ${M(`= ${tn(shownStr)} \\times 10^{3}\\,\\unit{g} = ${tn(sci(answer, sf))}\\,\\unit{g}`)}.`] : []),
        `Split the power of ten into a multiple of 3 and a number between 1 and 1000: ${M(`${tn(sci(answer, sf))} = ${tn(sfStr(mant, sf))} \\times 10^{${e}}`)}.`,
        `${M(`10^{${e}}`)} is the prefix ${p} (${p === 'μ' ? 'micro' : { f: 'femto', p: 'pico', n: 'nano', m: 'milli', k: 'kilo', M: 'mega', G: 'giga', T: 'tera', P: 'peta' }[p]}).`,
      ];
      return {
        intro: `The inspector's new label printer only accepts a number between 1 and 1000 followed by a metric prefix. A label currently reads ${MQ(shownStr, qd.si)}.`,
        params: { shown: shownStr, unit: qd.si, base: qd.base, answer },
        parts: [qty(answer, qd.base, ENG_PREFIXES, steps, { q: 'Reprint it: type the number and pick the unit.', mistakes, shown: sfStr(mant, sf) })],
      };
    },
  },
  {
    id: 'inspector.room-left', title: 'Glass regulations', openstax: 'problem 71, with prefixes',
    generate(rng) {
      for (;;) {
        const capMl = rng.pick([200, 250, 300, 350, 400, 450, 500]);
        const left = 5 * rng.int(2, 16);
        const l1 = 5 * rng.int(6, 18), l2 = 5 * rng.int(4, 16);
        const l3 = capMl - left - l1 - l2;
        if (l3 < 50) continue;
        const drink = rng.pick(['Margarita', 'Nebula Fizz', 'Berry Smash', 'Orbital Sour', 'Comet Cooler']);
        const ings = rng.shuffle(['lime juice', 'ice', 'water', 'syrup', 'soda', 'berry purée', 'tonic']).slice(0, 3);
        const lines = rng.shuffle([
          { txt: `${MQ(String(l1 / 10), 'cL')} ${ings[0]}` },
          { txt: `${MQ(String(l2), 'mL')} ${ings[1]}` },
          { txt: `${MQ(String(l3 / 1000), 'L')} ${ings[2]}` },
        ]);
        const capStr = sci(capMl / 1000, 2);
        const total = l1 + l2 + l3;
        const mistakes = [
          { v: capMl - l1 / 10 - l2 - l3, hint: 'A centilitre is 10 mL, not 1 mL.' },
          { v: capMl - l1 - l2 - l3 / 10, hint: 'A litre is 1000 mL: 0.1 L is 100 mL.' },
          { v: total, hint: 'That is how much is in the glass. The question asks how much room is left under the cap.' },
          { v: capMl * 10 - total, hint: `Check the cap: ${M(`10^{-1}`)} moves the decimal point one place left.` },
        ];
        const steps = [
          `Put everything in mL: ${M(`${tn(capStr)}\\,\\unit{L} = ${capMl}\\,\\unit{mL}`)}; ${M(`${l1 / 10}\\,\\unit{cL} = ${l1}\\,\\unit{mL}`)}; ${M(`${l3 / 1000}\\,\\unit{L} = ${l3}\\,\\unit{mL}`)}.`,
          `In the glass: ${M(`${l1} + ${l2} + ${l3} = ${total}\\,\\unit{mL}`)}.`,
          `Room left: ${M(`${capMl} - ${total} = ${left}\\,\\unit{mL}`)}.`,
        ];
        return {
          intro: `Station regulations cap a ${drink} at ${MQ(capStr, 'L')}. Your recipe card says: ${lines.map(l => l.txt).join('; ')}.`,
          params: { capMl, l1, l2, l3 },
          parts: [num(left, 'mL', steps, { q: `How many ${MU('mL')} of room are left under the cap?`, mistakes })],
        };
      }
    },
  },
  {
    id: 'inspector.ratio', title: 'Swabs and signals', openstax: 'problems 15, 19, 46, 48',
    generate(rng) {
      if (rng.chance(0.5)) {
        const a = rnd(rng.float(0.5, 5), 2), b = rnd(rng.float(2, 90), 2);
        const answer = (b * 1e-6) / (a * 1e-12);
        const steps = [
          `Same units first: ${M(`${tn(b)}\\,\\unit{μg} = ${tn(b)} \\times 10^{-6}\\,\\unit{g}`)} and ${M(`${tn(a)}\\,\\unit{pg} = ${tn(a)} \\times 10^{-12}\\,\\unit{g}`)}.`,
          `Number of bacteria = total mass ÷ mass of one: ${M(`${FRs(`${tn(b)} \\times 10^{-6}`, `${tn(a)} \\times 10^{-12}`)} = ${w(answer)}`)}.`,
        ];
        return {
          intro: `The inspector swabs the drip tray. The lab reports ${MQ(b, 'μg')} of bacteria, and one bacterium of this kind has a mass of about ${MQ(a, 'pg')}.`,
          params: { kind: 'bacteria', a, b },
          parts: [num(answer, 'bacteria', steps, { q: 'About how many bacteria were on the swab?', shown: sci(answer, 2),
            mistakes: [
              { v: answer * 1000, hint: 'μ (micro) is 10⁻⁶, not 10⁻³.' }, { v: answer / 1000, hint: 'p (pico) is 10⁻¹², and μ (micro) is 10⁻⁶.' },
              { v: a / b * 1e-6, hint: 'Divide the total mass by the mass of one bacterium, not the other way round.' }] })],
        };
      }
      const giga = rng.chance(0.6);
      const d = giga ? rnd(rng.float(40, 900), 2) : rnd(rng.float(1.1, 6), 2);
      const dm = d * (giga ? 1e9 : 1e12);
      const c = 3.00e8;
      const answer = dm / c / 60;
      const unit = giga ? 'Gm' : 'Tm';
      const steps = [
        `${MQ(d, unit)} ${M(`= ${tn(d)} \\times 10^{${giga ? 9 : 12}}\\,\\unit{m}`)}.`,
        `A light-minute is the distance light goes in one minute: ${M(`(3.00 \\times 10^{8}\\,\\unit{m/s})(60\\,\\unit{s}) = 1.80 \\times 10^{10}\\,\\unit{m}`)}.`,
        `Distance in light-minutes: ${M(`${FRs(w(dm), '1.80 \\times 10^{10}')} = ${w(answer)}`)}.`,
      ];
      return {
        intro: `The inspector wants to know how stale the health bulletins are. They are relayed from a Meridian office ${MQ(d, unit)} away, and light (and radio) travels at ${MQ('3.00e8', 'm/s')}.`,
        params: { kind: 'light', d, unit },
        parts: [num(answer, 'light-minutes', steps, { q: 'How far away is the office, in light-minutes?',
          mistakes: [
            { v: answer * 60, hint: 'That is in light-seconds. A light-minute is 60 light-seconds.' },
            { v: answer / 1000, hint: `Check the prefix: ${unit === 'Gm' ? 'G (giga) is 10⁹' : 'T (tera) is 10¹²'}.` },
            { v: answer * 1000, hint: `Check the prefix: ${unit === 'Gm' ? 'G (giga) is 10⁹' : 'T (tera) is 10¹²'}.` }] })],
      };
    },
  },
];
const FRs = (a, b) => `\\frac{${a}}{${b}}`;
