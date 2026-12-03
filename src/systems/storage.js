// Storage (SPEC §2.6): every Bar ingredient has a shelf cap; produce that doesn't fit goes to the
// Cargo hold (export only); if the hold is full too, the excess is composted.
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { jobLevel } from './jobs.js';
import { emit } from '../events.js';

export const SHELF_TYPES = ['produce', 'supply', 'import'];
export function isShelfItem(id) { return SHELF_TYPES.includes(itemDef(id).type); }
export function storage(state) {
  if (!state.storage) state.storage = { shelving: 0, hold: {} };
  if (!state.storage.hold) state.storage.hold = {};
  return state.storage;
}
// Roadmap shelf bonuses (B.roadmapShelf): [{ job, level, add, types? }]
export function shelfCap(state, id) {
  let cap = B.storage.shelfBase + B.storage.shelvingStep * (storage(state).shelving ?? 0);
  const type = itemDef(id).type;
  for (const r of B.storage.roadmapBonuses ?? []) if (jobLevel(state, r.job) >= r.level && (!r.types || r.types.includes(type))) cap += r.add;
  return cap;
}
export function shelfStock(state, id) { return state.inv[id] ?? 0; }
export function shelfRoom(state, id) { return Math.max(0, shelfCap(state, id) - shelfStock(state, id)); }
export function holdTotal(state) { return Object.values(storage(state).hold).reduce((a, b) => a + b, 0); }
export function holdCap(state) {
  let cap = B.storage.holdBase + B.shipping.holdUpgrade * (storage(state).holdUpg ?? 0);
  for (const r of B.storage.holdBonuses ?? []) if (jobLevel(state, r.job) >= r.level) cap = Math.round(cap * r.mult);
  return cap;
}
// Put n units of an ingredient away: shelf first, then the hold, then compost. Returns the split.
export function store(state, id, n, { log = true } = {}) {
  const st = storage(state);
  const shelf = Math.min(n, shelfRoom(state, id));
  if (shelf) state.inv[id] = (state.inv[id] ?? 0) + shelf;
  const hold = Math.min(n - shelf, Math.max(0, holdCap(state) - holdTotal(state)));
  if (hold) st.hold[id] = (st.hold[id] ?? 0) + hold;
  const compost = n - shelf - hold;
  if (compost > 0 && log) emit('compost', `Shelf and hold are full: ${compost} ${itemDef(id).name} composted.`);
  return { shelf, hold, compost };
}
// Amount available for export (Shipping Desk): shelf + hold.
export function available(state, id) { return shelfStock(state, id) + (storage(state).hold[id] ?? 0); }
// Take n units for export, hold first (it's export-only), then the shelf.
export function takeForExport(state, id, n) {
  if (available(state, id) < n) return false;
  const st = storage(state);
  const fromHold = Math.min(n, st.hold[id] ?? 0);
  st.hold[id] = (st.hold[id] ?? 0) - fromHold; if (!st.hold[id]) delete st.hold[id];
  state.inv[id] -= n - fromHold; if (!state.inv[id]) delete state.inv[id];
  return true;
}
export function shelvingPrice(state) { return Math.round(B.storage.shelvingPrice * Math.pow(B.storage.shelvingGrowth, storage(state).shelving ?? 0)); }
