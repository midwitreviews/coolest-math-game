import { B } from '../balance.js';
import { OS, fa } from './common.js';
import { FERMI } from '../content/fermi.js';

export default {
  id: 'fermi', title: 'Fermi estimates', section: '1.5',
  openstax: OS + '1-5-estimates-and-fermi-calculations', par: 45,
  generate(rng, difficulty = 1, opts = {}) {
    // opts.ship: a customs form for a shipment ({ outpost, noun, crew }): only shipment templates, filled from it.
    const pool = opts.ship ? FERMI.filter(f => f.ship) : FERMI.filter(f => !f.ship);
    const t = opts.template ? FERMI.find(f => f.id === opts.template) : rng.pick(pool);
    const params = t.p(rng, opts.ship ?? { outpost: 'Kepler Mining', noun: 'miners', crew: 60 });
    const answer = t.ref(params);
    const steps = [...t.assume.map(a => `Assume: ${a}`), `Multiply it out (keep one or two significant figures).`,
      `Reference: ${fa(answer)} ${t.unit}. Within a factor of 2 to 3 is a good estimate.`];
    return { type: 'fermi', prompt: t.q(params), params: { template: t.id, ...params }, answer,
      unit: t.unit, tol: B.fermi.accuracyScale, grade: 'log', steps };
  },
};
