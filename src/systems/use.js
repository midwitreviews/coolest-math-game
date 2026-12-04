// Using items from the inventory.
import { itemDef } from '../content/items.js';
import { add, remove } from './inventory.js';
import { gearBonus } from './stats.js';
import { roll } from './loot.js';
import { grantDrops } from './boss.js';
import { emit } from '../events.js';

export function useAction(state, id) {
  const d = itemDef(id);
  switch (d.type) {
    case 'crate': return 'Open';
    default: return null;
  }
}
export function useItem(state, id, rng, now = Date.now()) {
  const d = itemDef(id);
  if ((state.inv[id] ?? 0) < 1) return { ok: false, msg: 'You have none.' };
  if (d.type === 'crate') {
    remove(state, id, 1);
    const lines = grantDrops(state, roll('salvage_crate', rng, { extraRolls: gearBonus(state, 'crateRolls') }));
    emit('drop', `Salvage crate: ${lines.join(', ')}.`);
    return { ok: true, msg: lines.join(', ') };
  }
  return { ok: false, msg: 'Nothing to do with that here.' };
}
