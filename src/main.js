// Boot, game loop (requestAnimationFrame render + 1 s logic tick), autosave.
import { B } from './balance.js';
import { G, now, markDirty, save, fastForward } from './game.js';
import { loadLocal } from './state.js';
import { newGame } from './systems/newgame.js';
import { tabById } from './ui/tabs.js';
import { setScientific, fmtTime, fmtMoney } from './format.js';
import { setMaxLines, emit } from './events.js';
import { initHooks } from './systems/hooks.js';
import { tick, catchUp } from './systems/tick.js';
import { setChangeHook } from './systems/inventory.js';
import { renderStatbar, renderSidebar, showTab } from './ui/layout.js';
import { renderInventory } from './ui/inventory.js';
import { initTools } from './ui/tools.js';
import { onProblemUnits, introduceUnits } from './ui/units.js';
import { initLog, cassie } from './ui/log.js';
import { initDebug, renderDebug, unlockEverything, skipToBoss, setRank, setLevel } from './ui/debug.js';
import { modal, hideTip } from './ui/modal.js';
import { h } from './ui/dom.js';
import { itemDef } from './content/items.js';
import { JOB_NAMES } from './systems/jobs.js';
import { quip } from './content/cassie.js';
import { registerViews } from './ui/views.js';
import { barView } from './minigames/bar.js';
import { shopView } from './ui/shop.js';
import { bossView, incidentView } from './ui/boss.js';
import { manualsView } from './ui/manual.js';
import { crewView } from './ui/crew.js';
import { settingsView } from './ui/settings.js';
import { extraViews } from './ui/extra-views.js';
import { initLevelBanner } from './ui/levelup.js';

registerViews({ bar: barView, shop: shopView, boss: bossView, incident: incidentView, manuals: manualsView, crew: crewView, settings: settingsView, ...extraViews });

function showSummary(sum) {
  const items = Object.entries(sum.items).filter(([, n]) => n > 0);
  const lost = Object.entries(sum.items).filter(([, n]) => n < 0);
  modal('While you were away', h('div',
    h('p.cassie', `CASSIE: ${quip('idleReturn', G.rng)}`),
    h('p', `Away for ${fmtTime(sum.elapsed)}${sum.elapsed > sum.capped ? ` (automation simulated for the ${fmtTime(sum.capped)} cap)` : ''}.`),
    sum.money ? h('p', `Spacebucks: ${sum.money > 0 ? '+' : ''}${fmtMoney(sum.money)}`) : null,
    items.length ? h('p', 'Gained: ' + items.map(([id, n]) => `${itemDef(id).icon} ${itemDef(id).name} ×${n}`).join(', ')) : h('p.dim', 'Nothing was produced.'),
    lost.length ? h('p.dim.small', 'Used: ' + lost.map(([id, n]) => `${itemDef(id).name} ×${-n}`).join(', ')) : null,
    Object.keys(sum.levels).length ? h('p', 'Level ups: ' + Object.entries(sum.levels).map(([j, l]) => `${JOB_NAMES[j]} ${l}`).join(', ')) : null));
}

function boot() {
  setMaxLines(B.loop.logMaxLines);
  initHooks();
  let s = loadLocal();
  const fresh = !s || s.refurbished;
  if (!s || s.refurbished) { const wiped = !!s?.refurbished; s = newGame(now(), G.rng); if (wiped) G.ui.refurbished = true; }
  G.state = s;
  setScientific(s.settings.scientific);
  setChangeHook(() => markDirty('inv', 'stats'));
  initLog();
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
    if (G.rng.chance(B.loop.cassieIdleChance)) cassie('misc');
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
  window.FS = { G, showTab, save, autoplay: (...a) => G.view?.autoplay?.(...a), renderDebug, cassie,
    debug: { unlockEverything, skipToBoss, setRank, setLevel, fastForward: min => fastForward(min * B.time.MIN), refresh: () => { markDirty('stats', 'side', 'inv'); showTab(G.tab); } } };
}
boot();
