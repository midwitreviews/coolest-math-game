// Job roadmaps (SPEC §2.5): what each level unlocks, starters, NEW badges. The node list is B.roadmaps;
// the rules a node describes live in their own tables (recipes, crops, seats...).
import { B } from '../balance.js';
import { jobLevel } from './jobs.js';
import { itemDef } from '../content/items.js';
import { CROPS } from '../content/crops.js';
import { RECIPES, SNACKS } from '../content/recipes.js';
import { BOSSES } from '../content/bosses.js';
import { store } from './storage.js';
import { add } from './inventory.js';
import { emit } from '../events.js';

export const ROADMAP_JOBS = ['bar', 'hydro', 'shipping'];
export function roadmapNodes(job) {
  const out = [];
  for (const [lvl, nodes] of Object.entries(B.roadmaps[job] ?? {})) nodes.forEach((n, i) => out.push({ ...n, job, level: +lvl, key: `${job}:${lvl}:${i}` }));
  return out.sort((a, b) => a.level - b.level);
}
export function nodeLockBoss(node) { const id = node.lock && B.roadmapLocks[node.lock]; return id ? BOSSES.find(b => b.id === id) : null; }
export function nodeUnlocked(state, node) { return jobLevel(state, node.job) >= node.level && (!node.lock || !!state.unlocks[node.lock]); }
// Plain text for a node.
export function nodeText(node) {
  switch (node.t) {
    case 'recipe': return `${RECIPES[node.id].icon} ${RECIPES[node.id].name}`;
    case 'snack': return `${SNACKS[node.id].icon} ${SNACKS[node.id].name}`;
    case 'crop': return `${itemDef(CROPS[node.id].produce).icon} ${CROPS[node.id].name}`;
    case 'seat': return node.n === 1 ? '1 seat' : `+1 seat (${node.n})`;
    case 'tray': return node.level === 1 ? `${node.n} trays` : `+1 tray (${node.n})`;
    case 'slot': return node.n === 1 ? '1 contract slot' : `+1 contract slot (${node.n})`;
    case 'outpost': return `🛰️ ${B.outposts?.[node.id]?.name ?? node.id}`;
    default: return node.text;
  }
}
// Where a node's content is used elsewhere ("Limes → used in Margarita, Bar Lv 2").
export function crossLinks(node) {
  if (node.t !== 'crop') return [];
  const prod = CROPS[node.id].produce;
  const out = [];
  for (const [rid, r] of Object.entries(B.recipes)) if (r.ingredients.includes(prod)) out.push(`${RECIPES[rid].name}${r.level ? `, Bar Lv ${r.level}` : ' (rare)'}`);
  for (const [sid, d] of Object.entries(B.snacks)) if (d.ingredients.includes(prod)) out.push(`${SNACKS[sid].name}${d.level ? `, Bar Lv ${d.level}` : ' (rare)'}`);
  return out;
}
// NEW badge key for the thing a node unlocks (shown where it lives until seen).
export function newKey(node) { return ['recipe', 'snack', 'crop', 'outpost'].includes(node.t) ? `${node.t}:${node.id}` : null; }
export function isNew(state, key) { return !!state.newBadges?.[key]; }
export function clearNew(state, key) { if (state.newBadges?.[key]) { delete state.newBadges[key]; return true; } return false; }

function starter(state, node) {
  const got = [];
  if (node.t === 'crop') { const seed = CROPS[node.id].seed; add(state, seed, B.starter.seeds, { silent: true }); got.push(`${B.starter.seeds} ${itemDef(seed).name}s`); }
  if (node.t === 'recipe' || node.t === 'snack') {
    const def = node.t === 'recipe' ? B.recipes[node.id] : B.snacks[node.id];
    for (const id of new Set(def.ingredients)) if (itemDef(id).type === 'supply') { store(state, id, B.starter.supplies, { log: false }); got.push(`${B.starter.supplies} ${itemDef(id).name}`); }
  }
  return got;
}
// Marks newly reached nodes done: starters, NEW badges, an 'unlock' event each. `silent` (new game) skips all that.
export function syncRoadmaps(state, { silent = false } = {}) {
  state.roadmapDone ??= {}; state.newBadges ??= {};
  const fresh = [];
  for (const job of ROADMAP_JOBS) for (const node of roadmapNodes(job)) {
    if (state.roadmapDone[node.key] || !nodeUnlocked(state, node)) continue;
    state.roadmapDone[node.key] = true;
    if (silent) continue;
    const got = starter(state, node);
    const k = newKey(node); if (k) state.newBadges[k] = true;
    fresh.push(node);
    emit('unlock', `Unlocked: ${nodeText(node)}${got.length ? ` (starter: ${got.join(', ')})` : ''}.`, { job: node.job, node: node.key });
  }
  return fresh;
}
// The next few locked nodes of a job (for the roadmap strip).
export function upcoming(state, job, n = 3) { return roadmapNodes(job).filter(x => !nodeUnlocked(state, x)).slice(0, n); }
