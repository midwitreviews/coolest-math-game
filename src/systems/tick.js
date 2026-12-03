// The 1 s logic tick and offline catch-up. Pure logic: runs in Node for tests.
import { B } from '../balance.js';
import { tickHydro } from './hydro.js';
import { tickBar } from './bar.js';
import { syncRoadmaps } from './roadmap.js';
import { tickShipping } from './shipping.js';
import { tickRefinery, tickFab } from './factory.js';
import { simulate } from './automation.js';
import { tickIncidents } from './incidents.js';
import { jobLevel } from './jobs.js';
import { chapterOn } from './content.js';

export function tick(state, rng, now = Date.now()) {
  const last = state.lastTick ?? now;
  tickHydro(state, rng, now);
  syncRoadmaps(state);
  tickBar(state, rng, now);
  tickShipping(state, rng, now);
  if (chapterOn(2)) { // shelved: refinery, fabricator, automation, incidents (SPEC §1.1)
    tickRefinery(state, now);
    tickFab(state, now);
    if (now > last) simulate(state, last, now, rng);
    tickIncidents(state, rng, now);
  }
  state.lastTick = now;
  state.lastSeen = now;
}

function snapshot(state) {
  const levels = {}; for (const j of Object.keys(state.jobs)) levels[j] = jobLevel(state, j);
  return { money: state.money, inv: { ...state.inv }, levels };
}
// Simulate time away (capped). Returns a summary for the "While you were away" popup.
export function catchUp(state, rng, now = Date.now()) {
  const from = state.lastTick ?? state.lastSeen ?? now;
  const elapsed = Math.max(0, now - from);
  const capped = Math.min(elapsed, B.loop.offlineCapMs);
  const before = snapshot(state);
  // automation only simulates the capped window
  state.lastTick = now - capped;
  // timestamp systems first (they don't depend on the cap); step through in chunks so
  // automation sees produce arriving from hydroponics/refinery in order
  const steps = Math.max(1, Math.ceil(capped / (5 * B.time.MIN)));
  for (let i = 1; i <= steps; i++) tick(state, rng, now - capped + (capped * i) / steps);
  tick(state, rng, now);
  const after = snapshot(state);
  const items = {};
  for (const k of new Set([...Object.keys(before.inv), ...Object.keys(after.inv)])) {
    const d = (after.inv[k] ?? 0) - (before.inv[k] ?? 0);
    if (d) items[k] = d;
  }
  const levels = {};
  for (const j of Object.keys(after.levels)) if (after.levels[j] > before.levels[j]) levels[j] = after.levels[j];
  return { elapsed, capped, money: after.money - before.money, items, levels };
}
