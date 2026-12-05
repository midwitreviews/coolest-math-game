// Game state: creating, saving and loading. The state is plain JSON.
import { B } from '../balance.js';
import { RECIPE_ORDER } from '../content/bar.js';
import { newCounter, resetCounter } from './counter.js';
import { newBotany } from './botany.js';
import { newRestore } from './restore.js';
import { PLANT_ORDER } from '../content/botany.js';
import { newCargo } from './cargo.js';
import { newOffice } from './office.js';

export const SAVE_VERSION = 11;

export function newState(now = Date.now()) {
  const recipes = {};
  for (const id of RECIPE_ORDER) recipes[id] = {
    unlocked: id === 'water', machine: false, speed: 1, // the rest are unlocked along B.paths
    learned: 0,      // order it was learned in (0: from the start), for which recipes are newest
    made: 0,         // good hand-made runs
    recent: [],      // accuracy of the last N good runs
    quality: 0,      // best average accuracy over N runs in a row: sets the machine's value
  };
  const stock = {};
  for (const s of Object.values(B.stock)) stock[s.item] = 0;
  return {
    v: SAVE_VERSION,
    time: 0,                       // game seconds simulated so far
    savedAt: now,                  // real time (ms) of the last save, for offline progress
    money: B.bar.startMoney,
    owned: {},                     // shop items and restored departments (slot3, hydroponics, ...)
    recipes,
    stock,
    produce: Object.fromEntries(PLANT_ORDER.map(p => [p, 0])), // plants harvested, by plant
    botany: newBotany(),           // trays, plant grades, auto-harvesters (see botany.js)
    restore: newRestore(),         // repair jobs (see restore.js)
    cargo: newCargo(),             // orders, launches, crates, materials (see cargo.js)
    office: newOffice(),           // the Lawyer's office: docket, permits, precedents (see office.js)
    menu: Array(B.bar.startSlots).fill(null), // recipes whose machines serve customers
    progress: {},                  // away: fraction of the next order each machine has made, by recipe
    seat: { order: null },         // the crisis task, made at the counter like an order
    counter: newCounter(),         // customers at the counter (see counter.js); emptied on reload
    learnSeq: 0,                   // recipes learned so far (see recipes[*].learned)
    orderSeq: 0,                   // id of the last order, so the UI can tell orders apart
    crisis: null,                  // { id, rid } while a crisis is on
    crisisCount: 0,
    lastCrisis: null,              // the last crisis resolved, for its lawsuit
    nextCrisisAt: null,            // game time of the next crisis; set once a machine is running
    stats: { handServed: 0, handEarned: 0, machineServed: 0, machineEarned: 0, walkouts: 0 },
    log: [],
  };
}

export function save(state, storage = globalThis.localStorage, now = Date.now()) {
  state.savedAt = now;
  try { storage?.setItem(B.save.key, JSON.stringify(state)); } catch { /* storage full or unavailable */ }
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(B.save.key);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (s?.v !== SAVE_VERSION) return null; // older saves are dropped while prototyping
    resetCounter(s); // customers don't survive closing the page: they went home
    return s;
  } catch { return null; }
}

export function clearSave(storage = globalThis.localStorage) {
  try { storage?.removeItem(B.save.key); } catch { /* ignore */ }
}
