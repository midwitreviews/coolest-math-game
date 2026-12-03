// Wires cross-system hooks (kept out of module top-levels to avoid import cycles).
import { B } from '../balance.js';
import { setRank3Hook, setStreakHook } from './mastery.js';
import { moduleForType, isAutomated } from './modifiers.js';
import { addOverclock } from './automation.js';
import { emit } from '../events.js';
import { itemDef } from '../content/items.js';

export function initHooks() {
  setRank3Hook((state, type) => {
    const mod = moduleForType(type);
    if (mod && !state.blueprints[mod]) {
      state.blueprints[mod] = true;
      emit('blueprint', `Blueprint unlocked: ${itemDef(mod).name} (craft it at the Fabricator).`, { rare: true });
    }
  });
  setStreakHook((state, type, now) => { if (isAutomated(state, type)) addOverclock(state, type, now); });
}
export { B };
