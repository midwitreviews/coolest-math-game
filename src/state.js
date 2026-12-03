// State shape, versioned save/load, migrations, export/import.
import { B } from './balance.js';

export const SAVE_KEY = 'forceStation.save';
export const VERSION = 2;
export const JOBS = ['bar', 'kitchen', 'quartermaster', 'hydro', 'refinery', 'turret', 'courier'];

export function defaultState(now = Date.now()) {
  const jobs = {}; for (const j of JOBS) jobs[j] = { xp: 0 };
  return {
    version: VERSION,
    createdAt: now, lastSeen: now, playMs: 0,
    seed: (now ^ 0x5eed) >>> 0,
    money: B.start.spacebucks,
    inv: { ...B.start.inv },
    equip: { head: null, suit: null, gloves: null, boots: null, back: null, tool: null, id: null, trinket1: null, trinket2: null, ...B.start.equip },
    permMass: { food: 0, exotic: 0 },
    buffs: { drink: null, concept: {} },
    jobs,
    mastery: {},
    boss: { idx: 0, phase: 0, hp: null, attempts: 0 },
    unlocks: {},
    blueprints: {},
    market: {},
    bar: { served: [] },
    hydro: { trays: [] },
    fermi: { guesses: [] },
    refinery: { queue: [] },
    fab: { queues: [[], []] },
    turret: { field: 'near', mode: 'basic' },
    pod: { engine: 'engine_mk1' },
    automation: { slots: [], modules: {} },
    incidents: { active: null, lastCheck: now, cleared: 0 },
    rares: [],
    tutorialsSeen: {},
    pending: {},
    settings: { scientific: false },
    unitsSeen: [],
    demoEndSeen: false,
    stats: { bossesCleared: 0, drinks: 0, harvests: 0 },
  };
}

// Migration functions: MIGRATIONS[n] upgrades a version-n save to n+1.
export const MIGRATIONS = {
  // v2 (owner feedback 2026-12): Bar/Kitchen serve customers directly. Bar ingredients, drinks and
  // food no longer exist: refund them in $, drop the timed drink buff, reset in-progress orders.
  1: s => {
    for (const id of Object.keys(s.inv ?? {})) {
      const [base, q] = id.split('@');
      if (B.legacySell[base] === undefined) continue;
      s.money = (s.money ?? 0) + B.legacySell[base] * (q === undefined ? 1 : Number(q)) * s.inv[id];
      delete s.inv[id];
    }
    if (s.buffs) s.buffs.drink = null;
    s.bar = { served: [] };
    s.version = 2; return s;
  },
};

export function migrate(s) {
  if (!s || typeof s !== 'object') throw new Error('Bad save');
  if (s.version === undefined) s.version = 0;
  if (s.version === 0) s.version = 1; // pre-release saves: same shape
  while (s.version < VERSION) {
    const fn = MIGRATIONS[s.version];
    if (!fn) throw new Error('No migration from v' + s.version);
    s = fn(s);
  }
  // fill any missing keys from defaults (forward-compatible additions)
  const d = defaultState(s.createdAt ?? Date.now());
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  for (const j of JOBS) if (!s.jobs[j]) s.jobs[j] = { xp: 0 };
  for (const k of Object.keys(d.equip)) if (!(k in s.equip)) s.equip[k] = null;
  return s;
}

export function serialize(s) { return JSON.stringify(s); }
export function deserialize(str) { return migrate(JSON.parse(str)); }

function b64encode(str) {
  if (typeof btoa === 'function') return btoa(unescape(encodeURIComponent(str)));
  return Buffer.from(str, 'utf8').toString('base64');
}
function b64decode(b) {
  if (typeof atob === 'function') return decodeURIComponent(escape(atob(b)));
  return Buffer.from(b, 'base64').toString('utf8');
}
export function exportSave(s) { return b64encode(serialize(s)); }
export function importSave(str) { return deserialize(b64decode(str.trim())); }

export function saveLocal(s, storage = globalThis.localStorage) {
  if (!storage) return false;
  try { storage.setItem(SAVE_KEY, serialize(s)); return true; } catch { return false; }
}
export function loadLocal(storage = globalThis.localStorage) {
  if (!storage) return null;
  try { const raw = storage.getItem(SAVE_KEY); return raw ? deserialize(raw) : null; } catch (e) { console.error('Save load failed', e); return null; }
}
export function clearLocal(storage = globalThis.localStorage) { try { storage?.removeItem(SAVE_KEY); } catch { /* ignore */ } }
