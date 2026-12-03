// Force = Mass × Accel × multipliers (SPEC §2.1).
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { totalRanks } from './mastery.js';
import { drinkBuff } from './buffs.js';

export function gearBonus(state, key) {
  let s = 0;
  for (const id of Object.values(state.equip)) if (id) s += itemDef(id).bonus?.[key] ?? 0;
  return s;
}
export function anyModuleRunning(state) {
  return (state.automation?.slots ?? []).some(id => id && !state.automation.modules[id]?.jammed && state.automation.modules[id]?.running !== false);
}
export function computeStats(state, now = Date.now(), equipOverride = null) {
  const equip = equipOverride ?? state.equip;
  let gearMass = 0, gearAccel = 0, mults = [];
  for (const id of Object.values(equip)) {
    if (!id) continue;
    const d = itemDef(id);
    gearMass += d.mass ?? 0; gearAccel += d.accel ?? 0;
    if (d.bonus?.forceMult) mults.push(1 + d.bonus.forceMult);
    if (d.bonus?.forceMultAuto && anyModuleRunning(state)) mults.push(1 + d.bonus.forceMultAuto);
  }
  const mass = B.stats.baseMass + gearMass + Math.min(state.permMass.food, B.stats.foodMassCap) + state.permMass.exotic;
  const ranks = totalRanks(state);
  const drink = drinkBuff(state, now)?.accel ?? 0;
  const accel = (B.stats.baseAccel + gearAccel) * (1 + B.stats.accelPerMasteryRank * ranks) * (1 + drink);
  const mult = mults.reduce((p, m) => p * m, 1);
  return { mass, accel, mult, force: mass * accel * mult, gearMass, gearAccel, ranks, drink };
}
// ΔForce if `itemId` were equipped (in its natural slot, or `slot`).
export function deltaForce(state, itemId, slot, now = Date.now()) {
  const d = itemDef(itemId);
  if (d.type !== 'gear') return null;
  if (!slot) slot = d.slot === 'trinket' ? (!state.equip.trinket1 ? 'trinket1' : !state.equip.trinket2 ? 'trinket2' : 'trinket1') : d.slot;
  const base = computeStats(state, now).force;
  const eq = { ...state.equip, [slot]: itemId };
  return computeStats(state, now, eq).force - base;
}
