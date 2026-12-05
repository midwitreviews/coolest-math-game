// Game state: creating, saving and loading. The state is plain JSON.
import { B } from '../balance.js';
import { RECIPE_ORDER } from '../content/bar.js';

export const SAVE_VERSION = 2;

export function newState(now = Date.now()) {
  const recipes = {};
  for (const id of RECIPE_ORDER) recipes[id] = {
    unlocked: B.recipes[id].unlock === 0, machine: false, speed: 1,
    made: 0,         // good hand-made runs
    recent: [],      // accuracy of the last N good runs
    quality: 0,      // best average accuracy over N runs in a row: sets the machine's value
    training: false, // retraining: counter orders for it come to you instead of its machine
  };
  const stock = {};
  for (const s of Object.values(B.stock)) stock[s.item] = 0;
  return {
    v: SAVE_VERSION,
    time: 0,                       // game seconds simulated so far
    savedAt: now,                  // real time (ms) of the last save, for offline progress
    money: B.bar.startMoney,
    owned: {},                     // shop items bought (glasses, slot3, ...)
    recipes,
    stock,
    menu: Array(B.bar.startSlots).fill(null),
    progress: {},                  // machine progress toward the next drink, in seconds, by recipe
    seat: { order: null },         // the crisis task, poured outside shifts
    shift: null,                   // the shift in progress (see shift.js); never kept across a reload
    lastShift: null,               // summary of the last shift
    orderSeq: 0,                   // id of the last order, so the UI can tell orders apart
    crisis: null,                  // { id, rid } while a crisis is on
    crisisCount: 0,
    nextCrisisAt: null,            // game time of the next crisis; set once a machine is running
    stats: { handServed: 0, handEarned: 0, menuServed: 0, menuEarned: 0, shifts: 0 },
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
    s.shift = null; // a shift doesn't survive closing the page: its customers went home
    return s;
  } catch { return null; }
}

export function clearSave(storage = globalThis.localStorage) {
  try { storage?.removeItem(B.save.key); } catch { /* ignore */ }
}
