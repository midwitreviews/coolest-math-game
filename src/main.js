// Boot, game loop (requestAnimationFrame render + 1 s logic tick), autosave.
import { B } from './balance.js';
import { G, now, markDirty, save, fastForward } from './game.js';
import { loadLocal } from './state.js';
import { newGame } from './systems/newgame.js';
import { tabById } from './ui/tabs.js';
import { setScientific, fmtTime, fmtMoney } from './format.js';
import { setMaxLines, emit } from './events.js';
import { tick, catchUp } from './systems/tick.js';
import { setChangeHook } from './systems/inventory.js';
import { renderStatbar, renderSidebar, showTab } from './ui/layout.js';
import { renderInventory } from './ui/inventory.js';
import { initTools } from './ui/tools.js';
import { onProblemUnits, introduceUnits } from './ui/units.js';
import { initLog } from './ui/log.js';
import { initDebug, renderDebug, unlockEverything, skipToBoss, setRank, setLevel } from './ui/debug.js';
import { modal, hideTip } from './ui/modal.js';
import { h } from './ui/dom.js';
import { itemDef } from './content/items.js';
import { JOB_NAMES } from './systems/jobs.js';
import { quip } from './content/cassie.js';
import { registerViews } from './ui/views.js';
import { barView } from './minigames/bar.js';
import { shopView } from './ui/shop.js';
import { bossView } from './ui/boss.js';
import { manualsView } from './ui/manual.js';
import { settingsView } from './ui/settings.js';
import { hydroView } from './minigames/hydroponics.js';
import { shippingView } from './minigames/shipping.js';
import { initLevelBanner } from './ui/levelup.js';
import { initAudio, configureAudio, sfx } from './audio.js';
import { on } from './events.js';

registerViews({ bar: barView, shop: shopView, boss: bossView, hydro: hydroView, shipping: shippingView, manuals: manualsView, settings: settingsView });

function showSummary(sum) {
  const items = Object.entries(sum.items).filter(([, n]) => n > 0);
  const lost = Object.entries(sum.items).filter(([, n]) => n < 0);
  modal('While you were away', h('div',
    h('p.cassie', `CASSIE: ${quip('idleReturn', G.rng)}`),
    h('p', `Away for ${fmtTime(sum.elapsed)}${sum.elapsed > sum.capped ? ` (only the first ${fmtTime(sum.capped)} counted)` : ''}.`),
    sum.money ? h('p', `Spacebucks: ${sum.money > 0 ? '+' : ''}${fmtMoney(sum.money)}`) : null,
    items.length ? h('p', 'Gained: ' + items.map(([id, n]) => `${itemDef(id).icon} ${itemDef(id).name} ×${n}`).join(', ')) : h('p.dim', 'Nothing was produced.'),
    lost.length ? h('p.dim.small', 'Used: ' + lost.map(([id, n]) => `${itemDef(id).name} ×${-n}`).join(', ')) : null,
    Object.keys(sum.levels).length ? h('p', 'Level ups: ' + Object.entries(sum.levels).map(([j, l]) => `${JOB_NAMES[j]} ${l}`).join(', ')) : null));
}

function boot() {
  setMaxLines(B.loop.logMaxLines);
  let s = loadLocal();
  const fresh = !s || s.refurbished;
  if (!s || s.refurbished) { const wiped = !!s?.refurbished; s = newGame(now(), G.rng); if (wiped) G.ui.refurbished = true; }
  G.state = s;
  setScientific(s.settings.scientific);
  setChangeHook(() => markDirty('inv', 'stats'));
  initLog();
  // Sounds (synthesized, muted from Settings): most come from game events, the rest from the minigames.
  s.settings.mute ??= false; s.settings.volume ??= B.audio.volume;
  configureAudio(s.settings); initAudio();
  const EVENT_SOUNDS = { levelup: 'levelup', boss: 'bossDown', unlock: 'unlock', recipe: 'star', harvest: 'harvest', rare: 'star', mastery: 'star' };
  let lastLevel = 0; // a level-up also unlocks its roadmap node: one sound, not two
  on(e => { if (e.kind === 'levelup') lastLevel = Date.now(); else if (e.kind === 'unlock' && Date.now() - lastLevel < 500) return; if (EVENT_SOUNDS[e.kind]) sfx(EVENT_SOUNDS[e.kind]); });
  initLevelBanner();
  if (!fresh) {
    const sum = catchUp(s, G.rng, now());
    if (sum.elapsed >= B.loop.offlineSummaryMinMs) showSummary(sum);
  } else {
    s.lastTick = now();
    emit('cassie', 'CASSIE: Welcome aboard Halcyon Relay. Your first evaluation is already scheduled. Start at the Bar.');
  }
  G.ui.onFastForward = ms => { const sum = catchUp(G.state, G.rng, now()); showSummary(sum); markDirty('stats', 'side', 'inv'); };
  G.ui.rerenderView = () => showTab(G.tab);
  G.ui.onProblem = onProblemUnits;
  initDebug();
  initTools();
  renderStatbar(); renderSidebar(); renderInventory();
  introduceUnits(['N', 'kg', 'm/s²']); // the stat bar's units, explained on first launch
  const start = tabById(s.lastTab)?.unlocked(s) ? s.lastTab : 'bar';
  showTab(start);
  if (G.ui.refurbished) { delete G.ui.refurbished; modal('Station refurbished', h('p.cassie', 'CASSIE: The station has been refurbished. Your save was reset. Please do not ask where your belongings went.'), [{ label: 'OK' }]); save(); }
  if (!G.state.tabsUnlockedSeen) G.state.tabsUnlockedSeen = {};

  let lastLogic = performance.now();
  setInterval(() => {
    const t = now();
    const real = performance.now();
    G.state.playMs += Math.min(5000, real - lastLogic);
    lastLogic = real;
    tick(G.state, G.rng, t);
    G.state.lastTab = G.tab;
    markDirty('stats', 'side');
    try { G.view?.tick?.(t); } catch (e) { console.error(e); }
  }, B.loop.logicTickMs);
  setInterval(save, B.loop.autosaveMs);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  window.addEventListener('beforeunload', () => { if (!G.resetting) save(); });
  document.getElementById('right').addEventListener('dragstart', () => { G.dragging = true; });
  document.addEventListener('dragend', () => { G.dragging = false; markDirty('inv'); });

  const frame = () => {
    if (G.dirty.has('stats')) { G.dirty.delete('stats'); renderStatbar(); }
    if (G.dirty.has('side')) { G.dirty.delete('side'); renderSidebar(); }
    if (G.dirty.has('inv') && !G.dragging) { G.dirty.delete('inv'); hideTip(); renderInventory(); G.view?.refresh?.(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Test/debug handle (used by tests/smoke.mjs).
  window.FS = { G, showTab, save, autoplay: (...a) => G.view?.autoplay?.(...a), renderDebug,
    bossTemplates: () => import('./bosses/index.js'),
    debug: { unlockEverything, skipToBoss, setRank, setLevel, fastForward: min => fastForward(min * B.time.MIN), refresh: () => { markDirty('stats', 'side', 'inv'); showTab(G.tab); } } };
}
boot();
