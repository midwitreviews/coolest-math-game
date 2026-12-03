// Inventory and equipment.
import { itemDef, SLOTS, slotAccepts } from '../content/items.js';
import { emit } from '../events.js';

export function count(state, id) { return state.inv[id] ?? 0; }
export function has(state, id, n = 1) { return itemDef(id).free || count(state, id) >= n; }
export function hasAll(state, req) { return Object.entries(req).every(([id, n]) => has(state, id, n)); }
export function add(state, id, n = 1, opts = {}) {
  if (n <= 0) return;
  if (itemDef(id).free) return;
  state.inv[id] = (state.inv[id] ?? 0) + n;
  const d = itemDef(id);
  if (d.rare && !opts.silent) {
    if (!state.rares.includes(d.baseId ?? id)) state.rares.push(d.baseId ?? id);
    emit('rare', `RARE: ${d.icon} ${d.name}${n > 1 ? ' ×' + n : ''}!`, { rare: true, id });
  } else if (opts.log) emit('drop', `+${n} ${d.icon} ${d.name}`, { id, n });
  _changed();
}
export function remove(state, id, n = 1) {
  if (itemDef(id).free) return true;
  if (count(state, id) < n) return false;
  state.inv[id] -= n;
  if (state.inv[id] <= 0) delete state.inv[id];
  _changed();
  return true;
}
export function removeAll(state, req) {
  if (!hasAll(state, req)) return false;
  for (const [id, n] of Object.entries(req)) remove(state, id, n);
  return true;
}
export function equip(state, id, slot) {
  const d = itemDef(id);
  if (!slot) slot = d.slot === 'trinket' ? (state.equip.trinket1 ? (state.equip.trinket2 ? 'trinket1' : 'trinket2') : 'trinket1') : d.slot;
  if (!SLOTS.includes(slot) || !slotAccepts(slot, d)) return false;
  if (!remove(state, id, 1)) return false;
  const prev = state.equip[slot];
  if (prev) add(state, prev, 1, { silent: true });
  state.equip[slot] = id;
  _changed();
  return true;
}
export function unequip(state, slot) {
  const prev = state.equip[slot];
  if (!prev) return false;
  if (slot === 'id') return false; // always wear an ID card (it sets automation slots)
  state.equip[slot] = null;
  add(state, prev, 1, { silent: true });
  _changed();
  return true;
}
export function equipped(state) { return Object.values(state.equip).filter(Boolean); }
export function addMoney(state, x) { state.money = Math.max(0, state.money + x); _changed(); }

let changeHook = null;
export function setChangeHook(fn) { changeHook = fn; }
function _changed() { changeHook?.(); }
