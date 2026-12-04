// State shape, versioned save/load, migrations, export/import.
import { B } from './balance.js';

export const SAVE_KEY = 'forceStation.save';
export const VERSION = 7;
// Saves older than this are wiped on load (the redesign), with a one-time notice.
export const WIPE_BELOW = 4;
export const JOBS = ['bar', 'hydro', 'shipping'];

export function defaultState(now = Date.now()) {
  const jobs = {}; for (const j of JOBS) jobs[j] = { xp: 0 };
  return {
    version: VERSION,
    createdAt: now, lastSeen: now, playMs: 0,
    seed: (now ^ 0x5eed) >>> 0,
    money: B.start.spacebucks,
    inv: { ...B.start.inv },
    equip: { head: null, suit: null, gloves: null, boots: null, back: null, trinket1: null, trinket2: null, ...B.start.equip },
    permMass: { food: 0 },
    gearStars: {},
    storage: { hold: {} },
    shipping: { slots: [], nextAt: [], seen: {}, pinned: null, shipped: 0 },
    roadmapDone: {},
    newBadges: {},
    buffs: { drink: null },
    jobs,
    mastery: {},
    boss: { idx: 0, phase: 0, hp: null, attempts: 0 },
    unlocks: {},
    market: {},
    bar: { served: {}, recipePoints: {} },
    hydro: { trays: [] },
    rares: [],
    tutorialsSeen: {},
    pending: {},
    settings: { scientific: false },
    unitsSeen: [],
    demoEndSeen: false,
    stats: { bossesCleared: 0, drinks: 0, harvests: 0 },
  };
}

// Migration functions: MIGRATIONS[n] upgrades a version-n save to n+1. Versions below WIPE_BELOW
// are not migrated: the rework changed every system, so the save is reset instead.
export const MIGRATIONS = {
  // v4 → v5 (N3): the Bar was rebuilt (customer types, fixtures, tiers). Its state starts fresh; the rest is kept.
  4: s => { s.bar = { recipePoints: s.bar?.recipePoints ?? {}, served: {}, seats: [] }; delete s.storage?.shelving; s.version = 5; return s; },
  // v5 → v6 (N4): trays are graded at planting. A growing tray keeps its crop and timer, graded from its old entry.
  5: s => {
    const trays = (s.hydro?.trays ?? []).map(t => {
      if (!t || !t.trueMin) return null;
      const err = Math.abs(t.enteredMin - t.trueMin) / t.trueMin, band = B.hydro.yieldBands.find(b => err <= b.maxErr);
      return band.mult ? { stage: 'grow', crop: t.crop, plantedAt: t.plantedAt, harvestAt: t.harvestAt, trueMin: t.trueMin, enteredMin: t.enteredMin,
        band: band.label, mult: band.mult, twoPhase: false, prompt: t.prompt ?? '', tutorial: t.tutorial } : null;
    });
    s.hydro = { trays, lastCrop: s.hydro?.lastCrop ?? {} }; s.version = 6; return s;
  },
  // v6 → v7 (N5): contracts became orders that ship for crates. Open contracts are dropped; what you've seen is kept.
  6: s => { s.shipping = { seen: s.shipping?.seen ?? {}, shipped: s.shipping?.shipped ?? 0 }; s.version = 7; return s; },
};

export function migrate(s) {
  if (!s || typeof s !== 'object') throw new Error('Bad save');
  if (s.version === undefined) s.version = 0;
  if (s.version < WIPE_BELOW) return { ...defaultState(Date.now()), refurbished: true };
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
