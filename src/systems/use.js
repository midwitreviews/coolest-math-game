// Using items from the inventory.
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { add, remove } from './inventory.js';
import { applyDrink } from './buffs.js';
import { gearBonus } from './stats.js';
import { roll } from './loot.js';
import { grantDrops } from './boss.js';
import { emit } from '../events.js';

export function useAction(state, id) {
  const d = itemDef(id);
  switch (d.type) {
    case 'drink': return 'Drink';
    case 'food': return 'Eat';
    case 'crate': return 'Open';
    case 'blueprint': return 'Learn';
    case 'ore': return d.id === 'exotic_matter' && state.unlocks.refinery ? 'Absorb' : null;
    default: return null;
  }
}
export function foodMassOf(state, id) {
  const d = itemDef(id);
  const snack = B.snacks[d.snack];
  return snack ? snack.mass * (d.quality ?? 1) * (1 + gearBonus(state, 'foodMass')) : 0;
}
export function useItem(state, id, rng, now = Date.now()) {
  const d = itemDef(id);
  if ((state.inv[id] ?? 0) < 1) return { ok: false, msg: 'You have none.' };
  if (d.type === 'drink') {
    const r = applyDrink(state, d.baseId ?? id, now);
    if (!B.drinkBuffs[id]) { remove(state, id, 1); return { ok: true, msg: 'Refreshing. No effect.' }; }
    if (!r.ok) return { ok: false, msg: r.reason };
    remove(state, id, 1);
    return { ok: true, msg: `+${Math.round(B.drinkBuffs[id].accel * 100)}% Accel.` };
  }
  if (d.type === 'food') {
    const cap = B.stats.foodMassCap;
    if (state.permMass.food >= cap) return { ok: false, msg: `Food Mass cap reached (${cap} kg). Sell it instead.` };
    const gain = Math.min(foodMassOf(state, id), cap - state.permMass.food);
    state.permMass.food += gain;
    remove(state, id, 1);
    return { ok: true, msg: `+${gain.toFixed(3)} kg permanent Mass (${state.permMass.food.toFixed(2)} / ${cap} kg).` };
  }
  if (d.type === 'crate') {
    remove(state, id, 1);
    const lines = grantDrops(state, roll('salvage_crate', rng, { extraRolls: gearBonus(state, 'crateRolls') }));
    emit('drop', `Salvage crate: ${lines.join(', ')}.`);
    return { ok: true, msg: lines.join(', ') };
  }
  if (d.type === 'blueprint') {
    if (state.blueprints[d.recipe]) return { ok: false, msg: 'You already know this recipe. Sell it.' };
    state.blueprints[d.recipe] = true; remove(state, id, 1);
    emit('blueprint', `Learned blueprint: ${itemDef(d.recipe).name}.`);
    return { ok: true, msg: `Recipe learned: ${itemDef(d.recipe).name}.` };
  }
  if (id === 'exotic_matter' && state.unlocks.refinery) {
    remove(state, id, 1); state.permMass.exotic += B.stats.exoticMassEach;
    emit('drop', `Absorbed exotic matter: +${B.stats.exoticMassEach} kg permanent Mass.`);
    return { ok: true, msg: `+${B.stats.exoticMassEach} kg permanent Mass.` };
  }
  return { ok: false, msg: 'Nothing to do with that here.' };
}
