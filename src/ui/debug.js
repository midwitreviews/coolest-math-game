// Debug panel (SPEC §10.4): backtick or ?debug=1.
import { h, mount, btn } from './dom.js';
import { G, now, markDirty, save, fastForward } from '../game.js';
import { ITEMS } from '../content/items.js';
import { TYPE_IDS, PROBLEMS } from '../problems/registry.js';
import { JOB_NAMES, xpForLevel } from '../systems/jobs.js';
import { BOSSES } from '../content/bosses.js';
import { grantReward, ensureBoss } from '../systems/boss.js';
import { getM } from '../systems/mastery.js';
import { add, addMoney } from '../systems/inventory.js';
import { spawnIncident } from '../systems/incidents.js';
import { moduleForType } from '../systems/modifiers.js';
import { emit } from '../events.js';
import { B } from '../balance.js';
import { toast } from './modal.js';
import { chapterOn, itemOn } from '../systems/content.js';
import { activeBosses } from '../systems/boss.js';
import { TABS } from './tabs.js';

const sel = (opts, cls = '') => h('select' + cls, opts.map(([v, l]) => h('option', { value: v }, l)));
const num = (v, w = 70) => h('input', { type: 'number', value: v, style: { width: w + 'px' } });

export function skipToBoss(idx) {
  const s = G.state;
  idx = Math.min(idx, activeBosses().length);
  while (s.boss.idx < idx && s.boss.idx < BOSSES.length) {
    grantReward(s, BOSSES[s.boss.idx].reward);
    s.boss.idx++; s.stats.bossesCleared = (s.stats.bossesCleared ?? 0) + 1;
  }
  s.boss.phase = 0; s.boss.hp = null; s.boss.attempts = 0;
  ensureBoss(s);
}
export function setRank(type, rank) {
  const m = getM(G.state, type);
  m.peak = rank;
  const mod = moduleForType(type);
  if (rank >= B.mastery.blueprintRank && mod) G.state.blueprints[mod] = true;
}
export function setLevel(job, L) { G.state.jobs[job].xp = xpForLevel(L, job); }
// Only content of active chapters (SPEC §1.1).
const activeJobs = () => Object.keys(JOB_NAMES).filter(j => TABS.some(t => t.job === j));
export function unlockEverything() {
  skipToBoss(activeBosses().length);
  for (const j of activeJobs()) setLevel(j, 20);
  addMoney(G.state, 5000);
  for (const id of ['iron_ingot', 'copper_wire', 'glass', 'coolant', 'plating', 'circuit', 'fuel_cell', 'gold_leaf']) if (itemOn(id)) add(G.state, id, 20, { silent: true });
  for (const id of ['lime', 'berries', 'coffee_beans', 'starfruit', 'wheat', 'seed_lime', 'seed_wheat', 'seed_berries', 'seed_coffee', 'seed_starfruit', 'iron_ore', 'silicate', 'copper_ore', 'ice', 'gold_ore'])
    if (itemOn(id)) add(G.state, id, 20, { silent: true });
  if (itemOn('exotic_matter')) add(G.state, 'exotic_matter', 2, { silent: true });
  for (const id of Object.keys(B.modules)) if (itemOn(id)) add(G.state, id, 1, { silent: true });
  G.state.demoEndSeen = true;
}

export function initDebug() {
  if (new URLSearchParams(location.search).get('debug') === '1') G.debug = true;
  window.addEventListener('keydown', e => {
    if (e.key === '`' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') { G.debug = !G.debug; renderDebug(); }
  });
  G.ui.debugRefresh = () => { if (G.debug) updateAnswer(); };
  renderDebug();
}
let ansEl = null;
function updateAnswer() {
  if (!ansEl) return;
  const p = G.currentProblem;
  ansEl.textContent = p ? `${p.grade === 'sigfig' ? p.answerStr : +p.answer.toPrecision(6)} ${p.unit ?? ''}` : '(no problem on screen)';
}
function done(msg) { markDirty('stats', 'side', 'inv'); save(); if (msg) toast(msg); G.ui.rerenderView?.(); }

export function renderDebug() {
  const root = document.getElementById('debug-root');
  if (!G.debug) { mount(root); ansEl = null; return; }
  const s = G.state;
  ansEl = h('b.rare');
  const money = num(1000, 80);
  const itemSel = sel(Object.values(ITEMS).filter(i => chapterOn(i.ch)).map(i => [i.id, `${i.icon} ${i.name}`])); const itemN = num(10, 50);
  const typeSel = sel(TYPE_IDS.filter(t => chapterOn(Math.floor(parseFloat(PROBLEMS[t].section)))).map(t => [t, t])); const rankN = num(3, 40);
  const jobSel = sel(Object.entries(JOB_NAMES).filter(([j]) => activeJobs().includes(j))); const lvlN = num(10, 40);
  const bossSel = sel(activeBosses().map((b, i) => [i, `${b.section} ${b.name}`]).concat([[activeBosses().length, 'All cleared']]));
  bossSel.value = String(s.boss.idx);
  const ffN = num(60, 60);
  const modSel = sel((s.automation.slots ?? []).filter(Boolean).map(id => [id, id]));
  mount(root, h('div.dbg',
    h('div.row', h('b', 'DEBUG'), h('span.dim.small', '(` to close)'), h('span', { style: { marginLeft: 'auto' } }, btn('×', () => { G.debug = false; renderDebug(); }, 'small'))),
    h('h3', 'Current answer'), ansEl,
    h('h3', 'Grant'),
    h('div.row', money, btn('$', () => { addMoney(s, +money.value); done(); }, 'small')),
    h('div.row', itemSel, itemN, btn('Give', () => { add(s, itemSel.value, +itemN.value); done(); }, 'small')),
    h('h3', 'Mastery / levels'),
    h('div.row', typeSel, rankN, btn('Set rank', () => { setRank(typeSel.value, Math.max(0, Math.min(5, +rankN.value))); done(); }, 'small')),
    h('div.row', jobSel, lvlN, btn('Set level', () => { setLevel(jobSel.value, Math.max(1, Math.min(50, +lvlN.value))); done(); }, 'small')),
    h('h3', 'Bosses'),
    h('div.row', bossSel, btn('Skip to', () => { skipToBoss(+bossSel.value); done('Skipped (rewards of skipped bosses granted).'); }, 'small')),
    h('div.row', btn('Unlock everything', () => { unlockEverything(); done('Everything unlocked.'); renderDebug(); }, 'small danger')),
    h('h3', 'Events'),
    chapterOn(2) ? h('div.row', modSel, btn('Force jam', () => { const m = s.automation.modules[modSel.value]; if (m) { m.jammed = true; m.running = false; emit('jam', `${modSel.value} jammed (debug).`, { rare: true }); done(); } }, 'small')) : null,
    h('div.row', chapterOn(2) ? btn('Force incident', () => { spawnIncident(s, G.rng, now()); done(); }, 'small') : null,
      btn('Concept check', () => import('./concept.js').then(m => m.maybeConcept('bar', true)), 'small')),
    h('h3', 'Time'),
    h('div.row', ffN, h('span.small', 'min'), btn('Fast-forward', () => { fastForward(+ffN.value * B.time.MIN); done(); }, 'small'))));
  updateAnswer();
}
