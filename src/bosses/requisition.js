// The Supply Requisition: OpenStax 1.5 estimates and Fermi calculations (#16, #56, #57, #58).
// Graded within ×B.boss.fermiFactor of a reference estimate whose assumptions are shown afterwards.
import { M, Q, MQ, tn, w, sci, est } from './common.js';

const ROOMS = [
  { name: 'crew cabins', one: 'a two-bunk crew cabin', vol: 3 * 3 * 2.5, dims: '3 m × 3 m × 2.5 m', n: [12, 80] },
  { name: 'mess halls', one: 'a mess hall that seats 60 crew at long tables', vol: 12 * 10 * 3, dims: '12 m × 10 m × 3 m', n: [2, 6] },
  { name: 'cargo bays', one: 'a cargo bay big enough to park two shuttles', vol: 30 * 20 * 10, dims: '30 m × 20 m × 10 m', n: [2, 5] },
];

export default [
  {
    id: 'requisition.beer', title: 'The beer order', openstax: 'estimates (1.5), like problem 65',
    generate(rng) {
      const N = 10 * rng.int(12, 40), days = rng.pick([7, 14, 30, 60, 90]);
      const answer = N * days * 0.3;
      return {
        intro: `Corporate needs next quarter's requisition. The Bar must estimate how much Wheat Beer the station's ${N} crew drink in ${days} days. Not everyone drinks it; some drink a lot.`,
        params: { N, days },
        parts: [est(answer, 'L', [
          'Assume the average crew member drinks about 0.3 L a day: a pint (about 0.5 L) for some, nothing for others.',
          `${M(`${N}\\,\\text{crew} \\times ${days}\\,\\text{days} \\times 0.3\\,\\unit{L} = ${w(answer)}\\,\\unit{L}`)}.`,
          'Anything within a factor of 2 of this passes: the form only needs the order of magnitude and the first digit roughly right.'],
        { q: `Estimate the litres of Wheat Beer.` })],
      };
    },
  },
  {
    id: 'requisition.air', title: 'Air for the air scrubbers', openstax: 'problem 58',
    generate(rng) {
      const room = rng.pick(ROOMS), n = rng.int(room.n[0], room.n[1]);
      const answer = n * room.vol * 1.2;
      return {
        intro: `Life support is sizing the scrubber filters by the mass of air they have to clean. Estimate the mass of air in the station's ${n} ${room.name}: each one is ${room.one}. Air here has a density of about ${MQ('1.2', 'kg/m³')}.`,
        params: { room: room.name, n },
        parts: [est(answer, 'kg', [
          `Assume each is about ${room.dims}: ${M(`${w(room.vol)}\\,\\unit{m³}`)}.`,
          `Mass of air in one: ${M(`${w(room.vol)}\\,\\unit{m³} \\times 1.2\\,\\unit{kg/m³} = ${w(room.vol * 1.2)}\\,\\unit{kg}`)}.`,
          `In all ${n}: ${M(`${w(answer)}\\,\\unit{kg}`)}.`],
        { q: `Estimate the total mass of air, in ${M('\\unit{kg}')}.` })],
      };
    },
  },
  {
    id: 'requisition.molecules', title: 'Molecules on the manifest', openstax: 'problems 56, 57',
    generate(rng) {
      const crew = rng.chance(0.5) ? 1 : 10 * rng.int(3, 30);
      const m = 5 * rng.int(11, 22);
      const perPerson = m * 0.7 * 1000 / 18 * 6.0e23;
      const answer = perPerson * crew;
      const who = crew === 1 ? `one ${m} kg crew member` : `the station's ${crew} crew (average mass ${m} kg)`;
      return {
        intro: `A Meridian accountant wants the medical bay's "inventory" in molecules. Estimate the number of water molecules in ${who}. A body is mostly water; water is ${MQ('18', 'g/mol')}, and a mole is about ${M('6 \\times 10^{23}')} molecules.`,
        params: { crew, m },
        parts: [est(answer, 'molecules', [
          `Assume a body is about 70% water: ${M(`0.7 \\times ${m}\\,\\unit{kg} = ${w(0.7 * m)}\\,\\unit{kg} = ${w(0.7 * m * 1000)}\\,\\unit{g}`)}.`,
          `Moles: ${M(`${w(0.7 * m * 1000)} / 18 = ${w(0.7 * m * 1000 / 18)}`)}; molecules: ${M(`\\times 6 \\times 10^{23} = ${w(perPerson)}`)}${crew > 1 ? `, and for ${crew} crew ${M(w(answer))}` : ''}.`,
          'Assuming 100% water instead gives an answer only 1.4 times bigger: still within the ×2 band.'],
        { q: 'Estimate the number of water molecules.' })],
      };
    },
  },
  {
    id: 'requisition.heartbeats', title: 'The contract clause', openstax: 'problem 16',
    generate(rng) {
      const years = rng.int(2, 9), crew = rng.chance(0.5) ? 1 : 10 * rng.int(5, 40);
      const answer = 70 * 60 * 24 * 365 * years * crew;
      return {
        intro: `A clause in the Meridian employment contract charges a "cardiac maintenance fee" per heartbeat. Estimate the heartbeats of ${crew === 1 ? 'one crew member' : `all ${crew} crew`} over a ${years}-year contract.`,
        params: { years, crew },
        parts: [est(answer, 'heartbeats', [
          'Assume a resting heart rate of about 70 beats per minute (60–100 is normal).',
          `Minutes in ${years} years: ${M(`${years} \\times 365 \\times 24 \\times 60 = ${w(years * 525600)}`)}.`,
          `${M(`70 \\times ${w(years * 525600)}${crew > 1 ? ` \\times ${crew}` : ''} = ${w(answer)}`)} beats.`],
        { q: 'Estimate the number of heartbeats.' })],
      };
    },
  },
  {
    id: 'requisition.pod', title: 'Sizing the escape pods', openstax: 'problem 56',
    generate(rng) {
      const crew = 10 * rng.int(4, 40);
      const answer = crew * 0.07;
      return {
        intro: `The escape pods' ballast tanks are sized by the volume of the people inside. Estimate the total body volume of the station's ${crew} crew. Bodies are mostly water, and water is ${MQ('1000', 'kg/m³')}.`,
        params: { crew },
        parts: [est(answer, 'm³', [
          'Assume a typical crew member is about 70 kg and has about the density of water.',
          `Volume each: ${M('70\\,\\unit{kg} / 1000\\,\\unit{kg/m³} = 0.07\\,\\unit{m³}')}.`,
          `${M(`${crew} \\times 0.07\\,\\unit{m³} = ${w(answer)}\\,\\unit{m³}`)}.`],
        { q: `Estimate the total volume, in ${M('\\unit{m³}')}.` })],
      };
    },
  },
];
