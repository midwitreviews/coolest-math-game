// Boot: load (or start) a game, catch up on offline time, then run the live tick.
import { B } from './balance.js';
import { newState, load, save } from './game/state.js';
import { simulate } from './game/bar.js';
import { tickCounter } from './game/counter.js';
import { onShiftEvents, busyId } from './ui/seat.js';
import { G } from './game/context.js';
import { initApp, refresh, awayNote, ui } from './ui/app.js';

function boot() {
  G.s = load() ?? newState();
  const away = (Date.now() - G.s.savedAt) / 1000;
  if (away > 5) {
    const before = { money: G.s.money, drinks: G.s.stats.menuServed };
    simulate(G.s, away, G.rng);
    awayNote(away, G.s.money - before.money, G.s.stats.menuServed - before.drinks);
  }
  simulate(G.s, 0, G.rng);
  initApp();
  let last = performance.now(), lastSave = Date.now();
  setInterval(() => {
    const t = performance.now();
    const dt = (t - last) / 1000;
    // While you're watching, machines serve the customers at the counter; while the page is hidden,
    // they serve in the background (simulate's away mode). The counter never catches up on a gap.
    simulate(G.s, dt, G.rng, document.hidden);
    const ev = document.hidden ? [] : tickCounter(G.s, Math.min(dt, 1), G.rng, busyId(), ui.tab !== 'bar');
    last = t;
    if (ev.length) onShiftEvents(ev);
    if (Date.now() - lastSave > B.save.everySec * 1000) { save(G.s); lastSave = Date.now(); }
    refresh();
  }, B.tickMs);
  addEventListener('pagehide', () => save(G.s));
  addEventListener('visibilitychange', () => { if (document.hidden) save(G.s); });
}

boot();
