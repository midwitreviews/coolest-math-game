// A fresh game: the default state plus a first tray of wheat already planted,
// with its answer filled in by CASSIE as the tutorial step.
import { B } from '../balance.js';
import { defaultState } from '../state.js';
import { generate } from '../problems/registry.js';
import { CROPS } from '../content/crops.js';
import { add } from './inventory.js';
import { startPlanting, answer, ensureTrays } from './hydro.js';
import { tickBar, newCustomer, barState } from './bar.js';
import { syncRoadmaps } from './roadmap.js';

export function newGame(now, rng) {
  const s = defaultState(now);
  syncRoadmaps(s, { silent: true }); // level 1 nodes are simply there
  const crop = B.start.firstCrop;
  ensureTrays(s);
  const c = B.crops[crop];
  const p = generate('unit-rate', rng, 1, { targetMin: B.start.firstGrowMin, crop: `The ${CROPS[crop].name.toLowerCase()}`, rateUnits: c.rateUnits, hUnits: c.hUnits, heightCm: c.heightCm });
  add(s, CROPS[crop].seed, 1, { silent: true });  // the planted seed is extra to the starting packet
  startPlanting(s, 0, crop, rng, now, p);
  answer(s, 0, p.answer, now, { auto: true }); // CASSIE's answer: no XP or stars for it
  s.hydro.trays[0].tutorial = true;
  tickBar(s, rng);
  barState(s).seats[0] = newCustomer(s, rng, { recipe: B.start.firstRecipe }); // the first customer orders the first recipe
  return s;
}
