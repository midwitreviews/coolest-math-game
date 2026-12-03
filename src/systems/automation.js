// Automation modules (SPEC §2.6): slots, rates, jams, overclock, offline simulation.
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { DRINKS } from '../content/drinks.js';
import { CROPS } from '../content/crops.js';
import { add, remove, has, hasAll, addMoney, count } from './inventory.js';
import { addXp, jobLevel } from './jobs.js';
import { peakRank, getM } from './mastery.js';
import { conceptBuff } from './buffs.js';
import { overclockMult, overclockStacks } from './modifiers.js';
import { roll } from './loot.js';
import { grantDrops } from './boss.js';
import { emit } from '../events.js';
import { drinkUnlocked, drinkIngredients } from './bar.js';
import { ensureTrays, plant, cropUnlocked } from './hydro.js';
import { generate } from '../problems/registry.js';

export function slotCount(state) { return itemDef(state.equip.id ?? 'id_assistant').bonus?.autoSlots ?? 1; }
export function ensureSlots(state) {
  const a = state.automation;
  const n = slotCount(state);
  while (a.slots.length < n) a.slots.push(null);
  // if slots shrank (different card), return extra modules to inventory
  while (a.slots.length > n) { const m = a.slots.pop(); if (m) add(state, m, 1, { silent: true }); }
  return a.slots;
}
export function modState(state, id) {
  const ms = state.automation.modules;
  if (!ms[id]) ms[id] = { progress: 0, jamStep: 0, jamBase: 0, jammed: false, running: true, installedAt: 0 };
  return ms[id];
}
export function install(state, id, slot, now = Date.now()) {
  ensureSlots(state);
  if (state.automation.slots.includes(id)) return false; // one of each
  if (state.automation.slots[slot]) return false;
  if (!remove(state, id, 1)) return false;
  state.automation.slots[slot] = id;
  const m = modState(state, id);
  Object.assign(m, { progress: 0, jammed: false, running: true, installedAt: now, jamBase: now });
  emit('auto', `${itemDef(id).name} installed.`);
  return true;
}
export function uninstall(state, slot) {
  const id = state.automation.slots[slot];
  if (!id) return false;
  state.automation.slots[slot] = null;
  add(state, id, 1, { silent: true });
  return true;
}
export function rankFactor(rank) { return B.automation.rankBase + B.automation.rankStep * Math.max(0, rank - B.automation.rankFrom); }
export function moduleRate(state, id, now = Date.now()) {
  const def = B.modules[id];
  return def.baseRate * rankFactor(peakRank(state, def.type)) * overclockMult(state, def.type, now) * (1 + conceptBuff(state, def.job, now));
}
export function nextJamAt(state, id) {
  const m = modState(state, id), def = B.modules[id];
  const last = Math.max(m.jamBase ?? 0, getM(state, def.type).lastManual ?? 0);
  const iv = B.automation.jamIntervals;
  return last + iv[Math.min(m.jamStep, iv.length - 1)];
}

// --- module actions: return true if it produced something ---
function cheapestDrink(state) {
  const opts = DRINKS.filter(d => drinkUnlocked(state, d) && d.id !== 'station_water' && d.id !== 'study_coffee' && hasAll(state, drinkIngredients(d)))
    .sort((a, b) => B.drinkPrice[a.id] - B.drinkPrice[b.id]);
  return opts[0] ?? DRINKS[0];
}
const ACTIONS = {
  mod_auto_dispenser(state) {
    const d = cheapestDrink(state);
    const req = drinkIngredients(d);
    if (!hasAll(state, req)) return false;
    for (const [i, n] of Object.entries(req)) remove(state, i, n);
    addMoney(state, B.drinkPrice[d.id] * B.automation.autoQuality);
    addXp(state, 'bar', B.bar.xpPerDrink * B.automation.autoQuality * B.jobs.automatedXpMult);
    return true;
  },
  mod_auto_extruder(state) {
    if (!has(state, 'wheat')) return false;
    const meat = has(state, 'synthmeat');
    const snack = meat ? 'hotdog' : 'pretzel';
    remove(state, 'wheat', 1); if (meat) remove(state, 'synthmeat', 1);
    add(state, `food_${snack}@${B.automation.autoQuality}`, 1, { silent: true });
    addXp(state, 'kitchen', B.extruder.xpPerSnack * B.automation.autoQuality * B.jobs.automatedXpMult);
    return true;
  },
  mod_hydro_timer(state, rng, now) {
    ensureTrays(state);
    const last = state.hydro.lastCrop || {};
    for (let i = 0; i < state.hydro.trays.length; i++) {
      if (state.hydro.trays[i]) continue;
      const crop = last[i];
      if (!crop || !cropUnlocked(state, crop) || !has(state, CROPS[crop].seed)) continue;
      const type = B.crops[crop].advanced ? 'integrate-accel' : 'unit-rate';
      const p = generate(type, rng, 1, type === 'unit-rate' ? { targetMin: B.crops[crop].growMin } : { variant: 'grow', targetMin: B.crops[crop].growMin });
      if (plant(state, i, crop, p, p.answer, 0, now, true)) return true;
    }
    return false;
  },
  mod_targeting(state, rng) {
    const f = B.fields[state.turret.field] ?? B.fields.near;
    const ore = rng.weighted(Object.entries(f.ore))[0];
    add(state, ore, 1, { silent: ore !== 'exotic_matter' });
    addXp(state, 'turret', B.turret.xpPerHit * B.jobs.automatedXpMult);
    return true;
  },
  mod_autopilot(state) {
    const tier = B.engines[state.pod.engine].tier;
    addMoney(state, B.pod.payB * B.pod.engineTierPay[tier - 1] * B.automation.autoQuality);
    addXp(state, 'courier', B.pod.xp.B * B.jobs.automatedXpMult);
    return true;
  },
};
// One normal round's payout, for jam clears (×8).
function roundPayout(state, id, rng) {
  switch (id) {
    case 'mod_auto_dispenser': return { '§': B.drinkPrice[cheapestDrink(state).id] };
    case 'mod_auto_extruder': return { 'food_sandwich@1': 1 };
    case 'mod_hydro_timer': return { lime: 3 };
    case 'mod_targeting': return { [rng.weighted(Object.entries((B.fields[state.turret.field] ?? B.fields.near).ore))[0]]: 1 };
    case 'mod_autopilot': return { '§': B.pod.payB * B.pod.engineTierPay[B.engines[state.pod.engine].tier - 1] };
  }
  return {};
}

// Simulate all installed modules from `from` to `to` (ms timestamps).
export function simulate(state, from, to, rng) {
  ensureSlots(state);
  const produced = {};
  for (const id of state.automation.slots) {
    if (!id) continue;
    const m = modState(state, id);
    if (m.jammed) continue;
    const jamAt = nextJamAt(state, id);
    const end = Math.min(to, jamAt);
    if (end > from) {
      m.progress += (end - from) / B.time.MIN * moduleRate(state, id, from);
      let guard = 0;
      while (m.progress >= 1 && guard++ < 5000) {
        if (!ACTIONS[id](state, rng, end)) { m.running = false; m.progress = Math.min(m.progress, 1); break; }
        m.running = true; m.progress -= 1; produced[id] = (produced[id] ?? 0) + 1;
      }
      if (m.progress < 1 && m.running === false && end > from) {
        // inputs may have arrived; try again next tick
        m.running = ACTIONS_CAN_RUN(state, id);
      }
    }
    if (to >= jamAt && !m.jammed) {
      m.jammed = true; m.running = false;
      emit('jam', `${itemDef(id).name} has JAMMED. Clear it by solving one problem.`, { rare: true, id });
    }
  }
  return produced;
}
function ACTIONS_CAN_RUN(state, id) {
  if (id === 'mod_auto_dispenser') return hasAll(state, drinkIngredients(cheapestDrink(state)));
  if (id === 'mod_auto_extruder') return has(state, 'wheat');
  return true;
}
export function jamProblem(state, id, rng) { return generate(B.modules[id].type, rng, 2); }
export function clearJam(state, id, rng, now = Date.now()) {
  const m = modState(state, id);
  if (!m.jammed) return null;
  m.jammed = false; m.running = true; m.progress = 0;
  m.jamStep = Math.min(m.jamStep + 1, B.automation.jamIntervals.length - 1);
  m.jamBase = now;
  const pay = roundPayout(state, id, rng);
  const lines = [];
  for (const [k, v] of Object.entries(pay)) {
    const n = v * B.automation.jamPayoutMult;
    if (k === '§') { addMoney(state, n); lines.push(`${Math.round(n)} §`); } else { add(state, k, n, { silent: true }); lines.push(`${itemDef(k).name} ×${n}`); }
  }
  const drops = roll('rare_roll', rng, { extraRolls: B.automation.jamRareRolls - 1 });
  lines.push(...grantDrops(state, drops));
  emit('jam', `${itemDef(id).name} unjammed. Payout: ${lines.join(', ')}.`);
  return lines;
}
export function addOverclock(state, type, now = Date.now()) {
  const oc = B.automation.overclock;
  state.automation.overclock = state.automation.overclock || {};
  const arr = (state.automation.overclock[type] || []).filter(t => t > now);
  if (arr.length >= oc.maxStacks) arr.sort((a, b) => a - b).shift();
  arr.push(now + oc.durMs);
  state.automation.overclock[type] = arr;
  emit('auto', `Overclock! ${type} automation +${oc.bonus * 100}% for 60 min (${arr.length} stack${arr.length > 1 ? 's' : ''}).`);
}
export function jammedCount(state) { return (state.automation.slots ?? []).filter(id => id && state.automation.modules[id]?.jammed).length; }
export { count, jobLevel, overclockStacks };
