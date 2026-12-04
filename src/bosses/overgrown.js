// The Overgrown Lab: OpenStax 1.3 rates and unit conversion (#30, 31, 35, 39, 40, 44), plus hours and length.
import { M, U, Q, MQ, MU, FR, tn, w, sci, rnd, num } from './common.js';

export default [
  {
    id: 'overgrown.vine', title: 'The vine and the vent', openstax: 'rates (1.3), problem 39',
    generate(rng) {
      for (;;) {
        const h = rnd(rng.float(40, 150), 2), r = rnd(rng.float(0.5, 3), 2), H = rnd(rng.float(1.8, 3.6), 2);
        const gap = H * 1000 - h * 10;
        if (gap < 300) continue;
        const answer = gap / r / 60;
        const plant = rng.pick(['strangler vine', 'mutant bean stalk', 'glow-ivy', 'creeping melon vine']);
        return {
          intro: `A ${plant} in the Overgrown Lab is ${MQ(h, 'cm')} tall and grows ${MQ(r, 'mm/min')}. The air vent above it is ${MQ(H, 'm')} off the floor, and if the vine reaches it, it clogs the station's air.`,
          params: { h, r, H },
          parts: [num(answer, 'h', [
            `Everything in mm: the vent is at ${M(`${tn(H)}\\,\\unit{m} = ${w(H * 1000)}\\,\\unit{mm}`)} and the vine is ${M(`${tn(h)}\\,\\unit{cm} = ${w(h * 10)}\\,\\unit{mm}`)}.`,
            `It has ${M(`${w(H * 1000)} - ${w(h * 10)} = ${w(gap)}\\,\\unit{mm}`)} to grow.`,
            `Time: ${M(`${FR(`${w(gap)}\\,\\unit{mm}`, `${tn(r)}\\,\\unit{mm/min}`)} = ${w(gap / r)}\\,\\unit{min} = ${w(answer)}\\,\\unit{h}`)}.`],
          { q: `How many ${MU('h')} until it reaches the vent?`, mistakes: [
            { v: H * 1000 / r / 60, hint: 'The vine is already partway up. Subtract its height first.' },
            { v: gap / r, hint: 'That is in minutes. Divide by 60 for hours.' },
            { v: (H * 1000 - h) / r / 60, hint: 'The vine height is in cm: 1 cm = 10 mm.' }] })],
        };
      }
    },
  },
  {
    id: 'overgrown.creep', title: 'The creeping mould', openstax: 'problems 39, 44',
    generate(rng) {
      const kind = rng.pick(['fortnight', 'nm', 'myr']);
      if (kind === 'fortnight') {
        const v = rnd(rng.float(60, 450), 2);
        const answer = v * 0.9144 * 1000 / (14 * 86400);
        return {
          intro: `The old maintenance log measures how fast the floor mould spreads in the units of whoever wrote it: ${MQ(v, 'yd')} per fortnight. (${M('1\\,\\unit{yd} = 0.9144\\,\\unit{m}')}; a fortnight is 2 weeks.)`,
          params: { kind, v },
          parts: [num(answer, 'mm/s', [
            `Distance: ${M(`${tn(v)}\\,\\unit{yd} \\times 0.9144\\,\\unit{m/yd} \\times 1000\\,\\unit{mm/m} = ${w(v * 914.4)}\\,\\unit{mm}`)}.`,
            `Time: ${M('14\\,\\text{days} \\times 24\\,\\unit{h} \\times 3600\\,\\unit{s/h} = 1.2096 \\times 10^{6}\\,\\unit{s}')}.`,
            `Speed: ${M(`${FR(`${w(v * 914.4)}\\,\\unit{mm}`, '1.2096 \\times 10^{6}\\,\\unit{s}')} = ${w(answer)}\\,\\unit{mm/s}`)}.`],
          { q: `How fast is that, in ${MU('mm/s')}?`, mistakes: [
            { v: answer * 2, hint: 'A fortnight is two weeks: 14 days, not 7.' },
            { v: answer * 14, hint: 'Don\'t forget the 14 days in a fortnight.' },
            { v: answer / 0.9144, hint: 'A yard is 0.9144 m, not 1 m.' },
            { v: answer * 24, hint: 'Each day has 24 hours of 3600 s.' }] })],
        };
      }
      const v = rnd(rng.float(1.5, 9.5), 2);
      if (kind === 'nm') {
        const answer = v * 0.01 / (365.25 * 86400) * 1e9;
        return {
          intro: `A root mat under the deck plates pushes them up ${MQ(v, 'cm')} per year (use ${M('1\\,\\text{yr} = 365.25\\,\\text{days}')}).`,
          params: { kind, v },
          parts: [num(answer, 'nm', [
            `${M(`1\\,\\text{yr} = 365.25 \\times 24 \\times 3600\\,\\unit{s} = 3.156 \\times 10^{7}\\,\\unit{s}`)}.`,
            `${M(`${tn(v)}\\,\\unit{cm} = ${tn(v)} \\times 10^{-2}\\,\\unit{m} = ${tn(v)} \\times 10^{7}\\,\\unit{nm}`)}.`,
            `In one second: ${M(`${FR(`${tn(v)} \\times 10^{7}\\,\\unit{nm}`, '3.156 \\times 10^{7}')} = ${w(answer)}\\,\\unit{nm}`)}.`],
          { q: `How far does it push them in ${MQ('1.0', 's')}, in ${MU('nm')}?`, mistakes: [
            { v: answer / 1000, hint: 'Check the prefixes: 1 m = 10⁹ nm, 1 cm = 10⁷ nm.' },
            { v: answer * 1000, hint: 'Check the prefixes: 1 m = 10⁹ nm, 1 cm = 10⁷ nm.' },
            { v: answer * 60, hint: 'One second, not one minute.' }] })],
        };
      }
      const answer = v * 1e-5 * 1e6;
      return {
        intro: `A root mat under the deck plates pushes them sideways ${MQ(v, 'cm')} per year. The station engineer wants it in geological units for the insurance form.`,
        params: { kind, v },
        parts: [num(answer, 'km', [
          `${M('1\\,\\unit{cm} = 10^{-5}\\,\\unit{km}')}, so ${M(`${tn(v)}\\,\\unit{cm/yr} = ${tn(v)} \\times 10^{-5}\\,\\unit{km/yr}`)}.`,
          `In a million years: ${M(`${tn(v)} \\times 10^{-5}\\,\\unit{km/yr} \\times 10^{6}\\,\\text{yr} = ${w(answer)}\\,\\unit{km}`)}.`],
        { q: `How far does it move in a million years, in ${MU('km')}?`, mistakes: [
          { v: answer * 1000, hint: 'That is metres. 1 km = 1000 m.' }, { v: answer / 1000, hint: '1 km = 10⁵ cm.' },
          { v: answer * 100, hint: '1 km = 10⁵ cm, not 10³ cm.' }] })],
      };
    },
  },
  {
    id: 'overgrown.drum', title: 'Spinning things', openstax: 'problems 31, 40',
    generate(rng) {
      if (rng.chance(0.5)) {
        const r = rnd(rng.float(0.5, 2.0), 2), T = rnd(rng.float(1.5, 6), 2);
        const answer = 2 * Math.PI * r / (T * 60) * 100;
        return {
          intro: `The lab's rotating grow-drum (radius ${MQ(r, 'm')}) turns once every ${MQ(T, 'min')} so the lettuce gets even light. The vines are snagging on its rim.`,
          params: { kind: 'drum', r, T },
          parts: [num(answer, 'cm/s', [
            `In one turn the rim travels the circumference: ${M(`2\\pi r = 2\\pi(${tn(r)}\\,\\unit{m}) = ${w(2 * Math.PI * r)}\\,\\unit{m}`)}.`,
            `${M(`${tn(T)}\\,\\unit{min} = ${w(T * 60)}\\,\\unit{s}`)}, so the speed is ${M(`${FR(`${w(2 * Math.PI * r)}\\,\\unit{m}`, `${w(T * 60)}\\,\\unit{s}`)} = ${w(answer / 100)}\\,\\unit{m/s}`)}.`,
            `${M(`${w(answer / 100)}\\,\\unit{m/s} \\times 100\\,\\unit{cm/m} = ${w(answer)}\\,\\unit{cm/s}`)}.`],
          { q: `How fast does the rim move, in ${MU('cm/s')}?`, mistakes: [
            { v: answer / 2, hint: 'The circumference is 2πr: r is the radius, not the diameter.' },
            { v: answer / (2 * Math.PI), hint: 'In one turn the rim goes once round the circle: 2πr.' },
            { v: answer * 60, hint: 'Convert minutes to seconds.' }, { v: answer / 100, hint: 'That is m/s; the question wants cm/s.' }] })],
        };
      }
      const R = rnd(rng.float(0.4, 2.5), 2), T = rnd(rng.float(40, 120), 2);
      const kms = 2 * Math.PI * R / T;
      const answer = kms * 3600 / 1.609;
      return {
        intro: `Spores from the lab drift out to the habitat ring, which has radius ${MQ(R, 'km')} and turns once every ${MQ(T, 's')}. The tourists' brochure wants the rim speed in miles per hour (${M('1\\,\\unit{mi} = 1.609\\,\\unit{km}')}).`,
        params: { kind: 'ring', R, T },
        parts: [num(answer, 'mi/h', [
          `Circumference: ${M(`2\\pi(${tn(R)}\\,\\unit{km}) = ${w(2 * Math.PI * R)}\\,\\unit{km}`)}, covered in ${MQ(T, 's')}: ${M(`${w(kms)}\\,\\unit{km/s}`)}.`,
          `${M(`${w(kms)}\\,\\unit{km/s} \\times 3600\\,\\unit{s/h} = ${w(kms * 3600)}\\,\\unit{km/h}`)}.`,
          `${M(`${FR(`${w(kms * 3600)}\\,\\unit{km/h}`, '1.609\\,\\unit{km/mi}')} = ${w(answer)}\\,\\unit{mi/h}`)}.`],
        { q: `What is the rim speed, in ${MU('mi/h')}?`, mistakes: [
          { v: kms * 3600, hint: 'That is km/h. Divide by 1.609 km per mile.' },
          { v: kms * 3600 * 1.609, hint: 'A mile is longer than a kilometre, so there are fewer miles: divide by 1.609.' },
          { v: answer / (2 * Math.PI), hint: 'One turn is the whole circumference, 2πR.' }, { v: answer / 2, hint: 'R is the radius: the circumference is 2πR.' }] })],
      };
    },
  },
  {
    id: 'overgrown.area', title: 'Beds and tanks', openstax: 'problems 30, 35',
    generate(rng) {
      const kind = rng.pick(['bed', 'tank', 'reserve']);
      if (kind === 'bed') {
        const a = rnd(rng.float(8, 20), 3), b = rnd(rng.float(3, 9.5), 3);
        const answer = a * b * 3.281 * 3.281;
        return {
          intro: `The lab is replacing an overgrown grow bed ${MQ(a, 'm')} by ${MQ(b, 'm')}. The replacement mats are sold by the square foot (${M('1\\,\\unit{m} = 3.281\\,\\unit{ft}')}).`,
          params: { kind, a, b },
          parts: [num(answer, 'ft²', [
            `Area: ${M(`${tn(a)} \\times ${tn(b)} = ${w(a * b)}\\,\\unit{m²}`)}.`,
            `${M('1\\,\\unit{m²} = (3.281\\,\\unit{ft})^2 = 10.76\\,\\unit{ft²}')}.`,
            `${M(`${w(a * b)}\\,\\unit{m²} \\times 10.76\\,\\unit{ft²/m²} = ${w(answer)}\\,\\unit{ft²}`)}.`],
          { q: `What is its area, in ${MU('ft²')}?`, mistakes: [
            { v: a * b * 3.281, hint: 'Square feet: square the conversion factor too, (3.281)².' },
            { v: a * b / 3.281 / 3.281, hint: 'A foot is shorter than a metre, so there are more square feet than square metres.' }] })],
        };
      }
      if (kind === 'tank') {
        const a = rnd(rng.float(2, 6), 2), b = rnd(rng.float(1.5, 4), 2), c = rnd(rng.float(1, 3), 2);
        const answer = a * b * c * Math.pow(0.3048, 3) * 1000;
        return {
          intro: `A salvaged nutrient tank is stamped ${MQ(a, 'ft')} × ${MQ(b, 'ft')} × ${MQ(c, 'ft')} (${M('1\\,\\unit{ft} = 0.3048\\,\\unit{m}')}). The nutrient recipe is per litre.`,
          params: { kind, a, b, c },
          parts: [num(answer, 'L', [
            `Volume: ${M(`${tn(a)} \\times ${tn(b)} \\times ${tn(c)} = ${w(a * b * c)}\\,\\unit{ft³}`)}.`,
            `${M('1\\,\\unit{ft³} = (0.3048\\,\\unit{m})^3 = 0.02832\\,\\unit{m³}')} and ${M('1\\,\\unit{m³} = 1000\\,\\unit{L}')}.`,
            `${M(`${w(a * b * c)} \\times 0.02832 \\times 1000 = ${w(answer)}\\,\\unit{L}`)}.`],
          { q: `How many ${MU('L')} does it hold?`, mistakes: [
            { v: a * b * c * 0.3048 * 1000, hint: 'Cubic feet: cube the 0.3048 m per ft.' },
            { v: answer / 1000, hint: 'That is m³. 1 m³ = 1000 L.' }] })],
        };
      }
      const k = rnd(rng.float(1.1, 9.9), 2), e = rng.int(2, 4);
      const V = k * Math.pow(10, e);
      const toCm = rng.chance(0.5);
      const answer = toCm ? V * 1e6 : V * 1e-9;
      return {
        intro: `The station's irrigation reserve holds ${MQ(sci(V, 2), 'm³')} of water.`,
        params: { kind, V, toCm },
        parts: [num(answer, toCm ? 'cm³' : 'km³', [
          toCm ? `${M('1\\,\\unit{m} = 10^{2}\\,\\unit{cm}')}, so ${M('1\\,\\unit{m³} = (10^{2})^3\\,\\unit{cm³} = 10^{6}\\,\\unit{cm³}')}.`
               : `${M('1\\,\\unit{km} = 10^{3}\\,\\unit{m}')}, so ${M('1\\,\\unit{km³} = (10^{3})^3\\,\\unit{m³} = 10^{9}\\,\\unit{m³}')}.`,
          `${M(`${tn(sci(V, 2))}\\,\\unit{m³} = ${tn(sci(answer, 2))}\\,\\unit{${toCm ? 'cm³' : 'km³'}}`)}.`],
        { q: `What is that in ${MU(toCm ? 'cm³' : 'km³')}?`, shown: sci(answer, 2), mistakes: toCm
          ? [{ v: V * 100, hint: 'Cube the length factor: 1 m³ = (100 cm)³ = 10⁶ cm³.' }, { v: V * 1e-6, hint: 'A cubic centimetre is tiny, so there are many of them in a cubic metre.' }]
          : [{ v: V * 1e-3, hint: 'Cube the length factor: 1 km³ = (1000 m)³ = 10⁹ m³.' }, { v: V * 1e9, hint: 'A cubic kilometre is huge, so the number should get much smaller.' }] })],
      };
    },
  },
];
