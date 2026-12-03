// All drops go through roll(tableId, rng, modifiers).
import { B } from '../balance.js';
import { itemOn } from './content.js';

export function roll(tableId, rng, modifiers = {}) {
  if (!B.loot[tableId]) throw new Error('No loot table ' + tableId);
  const table = B.loot[tableId].filter(e => itemOn(e[0])); // shelved chapters never drop (SPEC §1.1)
  const rolls = 1 + (modifiers.extraRolls ?? 0);
  const out = [];
  for (let i = 0; i < rolls; i++) {
    const [id, , min, max] = rng.weighted(table.map(e => [e, e[1]]))[0];
    out.push({ id, n: rng.int(min, max) });
  }
  return out;
}
// Merge drops into {id: n}.
export function merge(drops) { const m = {}; for (const d of drops) m[d.id] = (m[d.id] ?? 0) + d.n; return m; }
