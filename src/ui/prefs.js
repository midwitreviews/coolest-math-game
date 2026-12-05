// UI preferences the reusable widgets need (keypad on/off, last tool tab, units already
// explained). Kept apart from game state so the widgets don't depend on any game design.
const KEY = 'ui-prefs';
export const prefs = load();
function load() {
  try { return { keypad: true, tool: 'calc', unitsSeen: [], sound: true, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; }
  catch { return { keypad: true, tool: 'calc', unitsSeen: [], sound: true }; }
}
export function savePrefs() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* storage unavailable */ } }
