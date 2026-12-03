// Refinery and Fabricator queues (timestamp-based; run offline).
import { B } from '../balance.js';
import { add, removeAll, hasAll } from './inventory.js';
import { addXp, jobLevel } from './jobs.js';
import { gearBonus } from './stats.js';
import { emit } from '../events.js';
import { itemDef } from '../content/items.js';

export function refineryMs(state, key) { return B.refinery.recipes[key].ms / (1 + gearBonus(state, 'refinerySpeed')); }
export function queueRefine(state, key, outMult = 1, extra = 0, now = Date.now()) {
  const r = B.refinery.recipes[key];
  if (!removeAll(state, { [r.input]: r.inQty })) return false;
  const q = state.refinery.queue;
  const start = Math.max(now, q.length ? q[q.length - 1].endAt : now);
  q.push({ key, startAt: start, endAt: start + refineryMs(state, key), outQty: r.outQty * outMult + extra });
  return true;
}
export function tickRefinery(state, now = Date.now()) {
  const q = state.refinery.queue;
  while (q.length && q[0].endAt <= now) {
    const j = q.shift(); const r = B.refinery.recipes[j.key];
    add(state, r.output, j.outQty);
    addXp(state, 'refinery', B.refinery.xpPerBatch * (j.outQty > r.outQty ? 1.5 : 1));
    emit('refine', `Refinery: +${j.outQty} ${itemDef(r.output).icon} ${itemDef(r.output).name}.`);
  }
}

export function fabQueueCount(state) { return jobLevel(state, 'refinery') >= B.refinery.secondQueueLevel ? 2 : 1; }
export function recipeKnown(state, id) {
  const r = B.fabRecipes[id];
  return !!r && (!r.bp || !!state.blueprints[id]);
}
export function queueCraft(state, id, qi = 0, now = Date.now()) {
  const r = B.fabRecipes[id];
  if (!r || !recipeKnown(state, id) || qi >= fabQueueCount(state)) return false;
  if (!hasAll(state, r.in)) return false;
  removeAll(state, r.in);
  const q = state.fab.queues[qi] ?? (state.fab.queues[qi] = []);
  const start = Math.max(now, q.length ? q[q.length - 1].endAt : now);
  q.push({ id, startAt: start, endAt: start + r.ms });
  return true;
}
export function tickFab(state, now = Date.now()) {
  for (const q of state.fab.queues) {
    while (q.length && q[0].endAt <= now) {
      const j = q.shift();
      add(state, j.id, B.fabRecipes[j.id].out);
      addXp(state, 'refinery', B.fabricator.xpPerCraft);
      emit('craft', `Fabricator: ${itemDef(j.id).icon} ${itemDef(j.id).name} ready.`);
    }
  }
}
