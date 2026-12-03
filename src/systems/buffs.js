// Drink buffs (one at a time) and concept-check job buffs.
import { B } from '../balance.js';

export function drinkBuff(state, now = Date.now()) {
  const b = state.buffs.drink;
  if (!b || b.expiresAt <= now) return null;
  return b;
}
// Returns { ok, reason }.
export function applyDrink(state, itemId, now = Date.now()) {
  const def = B.drinkBuffs[itemId];
  if (!def) return { ok: false, reason: 'No effect.' };
  const cur = drinkBuff(state, now);
  if (cur && cur.item !== itemId && cur.accel > def.accel) return { ok: false, reason: 'A stronger drink buff is active.' };
  state.buffs.drink = { item: itemId, accel: def.accel, expiresAt: now + def.ms };
  return { ok: true };
}
export function conceptBuff(state, job, now = Date.now()) {
  const t = state.buffs.concept?.[job];
  return t && t > now ? B.concepts.buffMult : 0;
}
export function grantConceptBuff(state, job, now = Date.now()) {
  state.buffs.concept = state.buffs.concept || {};
  state.buffs.concept[job] = now + B.concepts.buffMs;
}
