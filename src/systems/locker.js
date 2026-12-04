// The Locker (SPEC §6, §9.3): Tempering burns Scrap to raise one gear item's effect; dismantling gear gives Scrap.
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { gradeCost } from './grades.js';
import { temperGrade } from './stats.js';
import { add, remove } from './inventory.js';
import { owns } from './shipping.js';

export { temperGrade };
export const temperCost = (state, id) => gradeCost(B.temper.base, temperGrade(state, id) + 1);
export const temperable = id => itemDef(id).type === 'gear' && id !== 'grey_jumpsuit';
export const canTemper = (state, id) => temperable(id) && owns(state, id) && temperGrade(state, id) < B.grades.max && (state.inv.scrap ?? 0) >= temperCost(state, id);
export function temper(state, id) {
  if (!canTemper(state, id)) return false;
  remove(state, 'scrap', temperCost(state, id));
  state.temper ??= {}; state.temper[id] = temperGrade(state, id) + 1;
  return true;
}
// Scrap for dismantling an item: by rarity, and once more per star above ★1.
export function dismantleValue(state, id) {
  const base = B.temper.dismantle[itemDef(id).rarity ?? 'common'];
  return base * (state.gearStars?.[id] ?? 1);
}
// Only gear you aren't wearing. Its stars and Tempering go with it.
export function dismantle(state, id) {
  if (!temperable(id) || !((state.inv[id] ?? 0) > 0) || Object.values(state.equip).includes(id)) return 0;
  const n = dismantleValue(state, id);
  remove(state, id, 1);
  if (state.gearStars) delete state.gearStars[id];
  if (state.temper) delete state.temper[id];
  add(state, 'scrap', n, { silent: true });
  return n;
}
