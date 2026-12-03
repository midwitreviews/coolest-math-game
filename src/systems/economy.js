// Dynamic sell prices: each unit sold drops price 2% (floor 50%), recovering 1%/min.
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';

export function priceMult(state, id, now = Date.now()) {
  const m = state.market[id];
  if (!m) return 1;
  const mins = (now - m.t) / B.time.MIN;
  return Math.min(1, m.mult + B.economy.sellRecoverPerMin * mins);
}
export function sellPrice(state, id, now = Date.now()) { return itemDef(id).sell * priceMult(state, id, now); }
// Value of selling n units (each unit drops the price).
export function sellValue(state, id, n, now = Date.now()) {
  let mult = priceMult(state, id, now), total = 0;
  const base = itemDef(id).sell;
  for (let i = 0; i < n; i++) { total += base * mult; mult = Math.max(B.economy.sellFloor, mult - B.economy.sellDropPerUnit); }
  return { total, endMult: mult };
}
export function recordSale(state, id, n, now = Date.now()) {
  const { total, endMult } = sellValue(state, id, n, now);
  state.market[id] = { mult: endMult, t: now };
  return total;
}
