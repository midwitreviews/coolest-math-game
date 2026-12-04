// Can the player get an item yet? Used so customers and outposts only ask for things you can actually make or grow.
// Produce needs its crop planted-able (Hydroponics level and locks); imports need to have turned up in a crate.
// Basics and supplies are always buyable. Anything already in Cargo counts.
import { B } from '../balance.js';
import { CROPS } from '../content/crops.js';
import { itemDef } from '../content/items.js';
import { cropUnlocked } from './hydro.js';
import { BOSSES } from '../content/bosses.js';

const lockBoss = lock => BOSSES.find(b => [].concat(b.reward?.unlock ?? []).includes(lock));

export const cropOf = produce => Object.keys(CROPS).find(c => CROPS[c].produce === produce && c !== 'mutant_starfruit');
export function obtainable(state, id) {
  if ((state.inv[id] ?? 0) > 0) return true;
  const d = itemDef(id);
  if (d.type === 'produce') { const c = cropOf(id); return c ? cropUnlocked(state, c) : false; }
  if (d.type === 'import') return !!state.shipping?.seen?.[id];
  return true;
}
// Why an item can't be had yet, e.g. "Berries: Hydroponics Lv 4" (null if it can).
export function sourceLock(state, id) {
  if (obtainable(state, id)) return null;
  const d = itemDef(id), c = cropOf(id);
  if (c) {
    const cr = B.crops[c];
    if (cr.lock && !state.unlocks[cr.lock]) return `${d.icon} ${d.name}: beat ${lockBoss(cr.lock)?.name ?? cr.lock}, then Hydroponics Lv ${cr.level}`;
    return `${d.icon} ${d.name}: Hydroponics Lv ${cr.level}`;
  }
  return `${d.icon} ${d.name}: comes in Shipping Desk crates`;
}
export const allObtainable = (state, ids) => ids.every(id => obtainable(state, id));
