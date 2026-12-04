import { B } from '../balance.js';
import { OS, fa, sup } from './common.js';
import { FERMI, OOM } from '../content/fermi.js';

export default {
  id: 'fermi', title: 'Fermi estimates', section: '1.5',
  openstax: OS + '1-5-estimates-and-fermi-calculations', par: 45,
  generate(rng, difficulty = 1, opts = {}) {
    // opts.ship: a customs form for a shipment ({ outpost, noun, crew }): only shipment templates, filled from it.
    // opts.oom: 1 or 2, an order-of-magnitude form (one or two steps) instead of a Fermi estimate.
    const pool = opts.oom ? OOM.filter(f => f.oom <= opts.oom) : opts.ship ? FERMI.filter(f => f.ship) : FERMI.filter(f => !f.ship);
    const t = opts.template ? [...FERMI, ...OOM].find(f => f.id === opts.template) : rng.pick(pool);
    const params = t.p(rng, opts.ship ?? { outpost: 'Kepler Mining', noun: 'miners', crew: 60 });
    const answer = t.ref(params);
    const steps = [...t.assume.map(a => `Assume: ${a}`), `Multiply it out (keep one or two significant figures).`,
      opts.oom ? `Reference: ${fa(answer)} ${t.unit}. An order of magnitude is the nearest power of ten: about 10${sup(Math.round(Math.log10(answer)))}.` : `Reference: ${fa(answer)} ${t.unit}. Within a factor of 2 to 3 is a good estimate.`];
    // Order-of-magnitude forms are about powers of ten, not trivia: their facts are printed on the form ("station data").
    // Fermi forms leave the assumptions to you (SPEC §6); the reference shows them afterwards.
    return { type: 'fermi', oom: opts.oom ? t.oom : undefined, prompt: t.q(params), data: opts.oom ? t.assume : undefined, params: { template: t.id, ...params }, answer,
      unit: t.unit, tol: B.fermi.accuracyScale, grade: 'log', steps };
  },
};
