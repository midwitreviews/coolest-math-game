// Storage: no caps (SPEC §10 cut shelf caps, the cargo hold and compost). Everything goes in the inventory.
// The hold stays readable for saves that still have one (export only), until N5 rebuilds Shipping.
import { itemDef } from '../content/items.js';

export const SHELF_TYPES = ['produce', 'supply', 'import'];
export function isShelfItem(id) { return SHELF_TYPES.includes(itemDef(id).type); }
export function storage(state) {
  if (!state.storage) state.storage = { hold: {} };
  if (!state.storage.hold) state.storage.hold = {};
  return state.storage;
}
export function store(state, id, n) {
  if (n > 0) state.inv[id] = (state.inv[id] ?? 0) + n;
  return { shelf: n, hold: 0, compost: 0 };
}
// Amount available for export (Shipping Desk).
export function available(state, id) { return (state.inv[id] ?? 0) + (storage(state).hold[id] ?? 0); }
// Take n units for export, hold first, then the inventory.
export function takeForExport(state, id, n) {
  if (available(state, id) < n) return false;
  const st = storage(state);
  const fromHold = Math.min(n, st.hold[id] ?? 0);
  st.hold[id] = (st.hold[id] ?? 0) - fromHold; if (!st.hold[id]) delete st.hold[id];
  state.inv[id] -= n - fromHold; if (!state.inv[id]) delete state.inv[id];
  return true;
}
