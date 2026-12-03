// Single choke point for drops, level-ups, boss clears and rare events. Feeds the Station Log.
// (Multiplayer would plug in here later.)
const listeners = new Set();
export const log = []; // { t, kind, text, rare }
let maxLines = 200;
export function setMaxLines(n) { maxLines = n; }

export function emit(kind, text, data = {}) {
  const entry = { t: Date.now(), kind, text, rare: !!data.rare, data };
  log.push(entry);
  if (log.length > maxLines) log.splice(0, log.length - maxLines);
  for (const fn of listeners) { try { fn(entry); } catch (e) { console.error(e); } }
  return entry;
}
export function on(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function clearListeners() { listeners.clear(); }
