// The cargo hold (DESIGN.md §9, §11.3). Dark until its repair job (Chapter 1, what the Bar taught)
// is done; then Cargo: orders to fill, the launch minigame, crates, and the hold's materials. The
// launch tower's repair (Chapter 3, what Botany taught) later opens the Chapter 4 launches.
//   play area — a repair job, or the launch bay, the orders and the tower
//   side      — the hold (materials, autopilots)
//   shop      — the Cargo shop (materials): upgrades for the other departments
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { PLANTS } from '../content/botany.js';
import { MATERIAL_INFO, RARITY, TWIST_INFO, UPGRADE_INFO, CLIENTS, CARGO_JOB, TOWER_JOB, RECIPE_FLAVOR } from '../content/cargo.js';
import { RECIPES, RECIPE_ORDER } from '../content/bar.js';
import { unlockOpen, canUnlock, unlockRecipe, unlockPrice, soldIn } from '../game/bar.js';
import { startJob, canStartJob, jobProblem, answerStep, jobReady, JOBS } from '../game/restore.js';
import {
  MATERIALS, TWISTS, canFill, fillContract, contractCost, twistOpen, launchTask, launch, autoLaunch, autopilotRuns, launcherCalibrated, canBuyUpgrade, buyUpgrade, gradeLaunch,
} from '../game/cargo.js';
import { gradeName } from '../game/botany.js';
import { h, btn } from './dom.js';
import { answerBox, stepsList } from './answer.js';
import { act, cash, toast, costBtn, showTab } from './app.js';
import { nums, clickableMath } from './seat.js';
import { gradeBadge } from './hydro.js';
import { mystery } from './shops.js';
import { sfx } from './sfx.js';
import { pct, fmtNum } from '../lib/format.js';
import { permitOk } from '../game/office.js';
import { office } from './office.js';
import { juice } from './juice.js';

let jobs = {};       // repair job on screen, by id: { step, problem, missed }
let towerMode = false; // the launch tower's repair is on screen instead of the bay
let task = null;     // the launch on screen: { pendingId, ...launchTask }
let flying = null;   // { angle, start }

const matText = m => `${MATERIAL_INFO[m].icon} ${MATERIAL_INFO[m].name}`;
const costText = cost => Object.entries(cost).map(([m, n]) => `${n} ${MATERIAL_INFO[m].icon}`).join(' + ');

function ensureJob(s, id) {
  const j = s.restore[id], job = jobs[id];
  if (j.paid && !j.done && (!job || job.step !== j.step)) jobs[id] = { step: j.step, problem: jobProblem(s, id, G.rng), missed: false };
}
function ensureTask(s) {
  const L = s.cargo.pending[0];
  if (!L) { task = null; return; }
  if (!task || task.pendingId !== L.id) task = { pendingId: L.id, ...launchTask(L.twist, G.rng) };
}

export function cargoSig() {
  const s = G.s;
  ensureJob(s, 'cargo'); ensureJob(s, 'tower'); ensureTask(s);
  if (s.restore.tower.done) towerMode = false;
  return JSON.stringify([s.restore.cargo, s.restore.tower, s.office.granted, s.office.docket.map(c => c.job), jobReady(s, 'cargo'), jobReady(s, 'tower'), jobs.cargo?.step, jobs.cargo?.missed, jobs.tower?.step, jobs.tower?.missed,
    towerMode, s.cargo.open, s.cargo.ch4, task?.text, !!flying, TWISTS.map(t => [s.cargo.twists[t], canFill(s, t), autopilotRuns(s, t)]), Math.floor(Object.values(s.cargo.pantry).reduce((a, n) => a + n, 0) / 10)]);
}
export function cargoPanel() {
  const s = G.s;
  if (!s.restore.cargo.done) return repairView('cargo');
  return towerMode && !s.restore.tower.done ? repairView('tower') : bayView();
}

// ---- the repair jobs: the hold (Chapter 1) and the launch tower (Chapter 3) -------------------
const JOB_TEXT = { cargo: CARGO_JOB, tower: TOWER_JOB };
// A restoration needs the Lawyer's office's permit once the office is open (DESIGN.md §11.1).
export function permitNote(s, id) {
  if (permitOk(s, id)) return null;
  const c = s.office.docket.find(x => x.job === id);
  return h('p.warn', '🏗️ The station needs a restoration permit first: an easy case at the Lawyer\'s office. ',
    btn(c ? 'Argue it' : 'Go to the office', () => { if (c) office.caseId = c.id; showTab('office'); act(() => {}); }, 'small'));
}
const JOB_INTRO = {
  cargo: () => `A short exam on what the Bar taught you: four systems, one problem each (unit conversions and density). Get each within ${pct(B.restore.cargo.passErr)}. A miss shows the worked solution and gives fresh numbers; progress is kept.`,
  tower: () => `A full exam on what the hydroponics bay taught you: six systems, one word problem each (growth rates, two readings, slopes and ramps, speeding up, position graphs). Get each within ${pct(B.restore.tower.passErr)}. Restoring it opens Chapter 4 launches: moving ships and cross-currents.`,
};
const JOB_NEEDS = {
  cargo: () => `The fuel mixer measures by mass and density. Learn the ${RECIPES[B.restore.cargo.needs].name} at the bar first (in the Bar shop): it teaches density.`,
  tower: () => `The exam asks about every plant's growth. Grow ${PLANTS[B.restore.tower.needsPlant].name} in the hydroponics bay first (seedlings are in the Bar shop).`,
};
const JOB_DONE = {
  cargo: () => h('div.result-card', h('div.big', '📦 Cargo hold restored!'), h('div.small', 'Orders are waiting: Bar dishes your idle machines pack, plus money. Fill one, launch it, and open the crate. Cargo now supplies the Bar\'s dough, coffee and syrup.')),
  tower: () => h('div.result-card', h('div.big', '🗼 Launch tower restored!'), h('div.small', 'Chapter 4 contracts are for sale in the Hydroponics shop: the Rendezvous (moving ships, and Puffball seeds) and the Cross-current convoy.')),
};

function repairView(id) {
  const s = G.s, j = s.restore[id], cost = JOBS[id].cost(), T = JOB_TEXT[id];
  const steps = h('ol.job-steps', T.steps.map((st, i) => h('li' + (i < j.step ? '.done' : i === j.step && j.paid ? '.cur' : ''),
    h('span.mark', i < j.step ? '✓' : i === j.step && j.paid ? '▶' : '·'), h('b', st.system), i < j.step ? h('span.small.dim', ` · ${st.done}`) : null)));
  const back = id === 'tower' ? btn('← Back to the launch bay', () => { towerMode = false; act(() => {}); }, 'small') : null;
  const hero = h('div.dept-hero.dark.cargo-hero', back, h('h2', id === 'tower' ? '🗼 Launch tower ' : '🌑 Cargo hold ', h('span.small.dim', '(offline)')), h('p', T.story), steps);
  if (!j.paid) {
    return [hero, h('div.panel.job', h('p', JOB_INTRO[id]()),
      jobReady(s, id)
        ? [permitNote(s, id), costBtn('Start the repair', cost, st => startJob(st, id), 'primary big', !canStartJob({ ...s, money: Infinity }, id))]
        : h('p.warn', JOB_NEEDS[id]()))];
  }
  ensureJob(s, id);
  const job = jobs[id], p = job.problem, sys = T.steps[j.step];
  let body;
  if (job.missed) {
    body = [h('p.bad', 'Not quite. Here is how it goes:'), clickableMath(stepsList(p.steps)),
      btn('Try again with new numbers', () => { delete jobs[id]; act(() => {}); }, 'primary')];
  } else {
    const box = answerBox(p, v => {
      const r = act(st => answerStep(st, id, p, v, G.rng));
      if (!r) return;
      if (r.pass) {
        sfx('perfect');
        toast(h('div', h('b', `✓ ${sys.system} online`), h('div.small', sys.done)), 'good', 4000);
        if (r.done) { toast(JOB_DONE[id](), 'good', 8000); sfx('fanfare'); juice.confetti(); }
        delete jobs[id];
      } else { sfx('bad'); job.missed = true; }
      act(() => {});
    }, { label: 'Fix it' });
    box.focus();
    body = [clickableMath(h('div.prompt', p.prompt)), box];
  }
  return [hero, h('div.panel.job', h('h3', `Step ${j.step + 1} of ${T.steps.length}: ${sys.system}`), body)];
}

// ---- the launch bay ------------------------------------------------------------------------
function bayView() {
  const s = G.s;
  const head = h('div.dept-hero.cargo-hero', h('h2', '📦 Cargo hold ', h('span.small.dim', 'restored · grade '), gradeBadge(gradeIndex(s.restore.cargo.grade))),
    h('p.small', 'Fill a contract, then launch it. Type the launch angle, measured from east toward north. A wide launch still arrives (the ship chases it down), just with less in the crate. Better-graded goods make a rarer crate likelier.'));
  return [head, launchCard(), contractsCard(), towerCard()];
}
// The launch tower: offline until its repair (Chapter 3), which opens Chapter 4 launches.
function towerCard() {
  const s = G.s, j = s.restore.tower;
  if (j.done) return null;
  return h('div.panel.tower', h('h3', '🗼 Launch tower ', h('span.small.dim', '(offline)')),
    h('p.small', 'The tower that can hit a moving ship. Its tracking runs on motion along a line, what the hydroponics bay teaches.'),
    jobReady(s, 'tower') || j.paid ? btn(j.paid ? `Back to the repair (step ${j.step + 1} of ${TOWER_JOB.steps.length})` : 'Look at the repair', () => { towerMode = true; act(() => {}); }, 'primary')
      : h('p.small.dim', `🔒 ${s.botany.open ? `Grow ${PLANTS[B.restore.tower.needsPlant].name} first: the exam asks about every plant.` : 'Its tracking was calibrated on plants. Restore the hydroponics bay first.'}`));
}
const gradeIndex = g => (g ? ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω'].indexOf(g) + 1 : 0);

// Space, seen from above: the station at the origin, east to the right, north up, 100 km grid.
// Handles drift below the x-axis (cross-currents) and a moving ship (where it is, where it will be).
function scene(t, angle = null) {
  const W = 460, H = 300, L = 40, Bm = 34;
  const pts = [[t.x, t.y], t.ship ?? [0, 0], ...(t.legs ?? []), t.drift ?? [0, 0]];
  const ext = Math.max(...pts.map(p => p[0]), 300) * 1.12;
  const top = Math.max(...pts.map(p => p[1]), 250) * 1.15, bot = Math.min(0, ...pts.map(p => p[1])) * 1.25;
  const k = Math.min((W - L - 16) / ext, (H - Bm - 16) / (top - bot));
  const X = x => L + x * k, Y = y => H - Bm - (y - bot) * k;
  let g = '';
  for (let x = 0; x <= ext; x += 100) g += `<line x1="${X(x)}" y1="${Y(bot)}" x2="${X(x)}" y2="${Y(top)}" class="gl"/><text x="${X(x)}" y="${H - 16}" class="ax" text-anchor="middle">${x}</text>`;
  for (let y = Math.ceil(bot / 100) * 100; y <= top; y += 100) if (y) g += `<line x1="${X(0)}" y1="${Y(y)}" x2="${X(ext)}" y2="${Y(y)}" class="gl"/><text x="${L - 6}" y="${Y(y) + 5}" class="ax" text-anchor="end">${y}</text>`;
  g += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(ext)}" y2="${Y(0)}" class="gl axis"/>`;
  const [sx, sy] = t.ship ?? [t.x, t.y];
  let extra = '';
  if (t.legs) {
    const [[ax, ay]] = t.legs;
    extra += `<polyline points="${X(0)},${Y(0)} ${X(ax)},${Y(ay)} ${X(sx)},${Y(sy)}" class="leg"/><text x="${X(ax)}" y="${Y(ay) + 8}" class="emo" text-anchor="middle">📡</text>`;
  }
  if (t.drift) extra += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(t.drift[0])}" y2="${Y(t.drift[1])}" class="drift"/><text x="${X(t.drift[0]) + 6}" y="${Y(t.drift[1]) + (t.drift[1] < 0 ? 14 : 0)}" class="ax">drift</text>`;
  // a moving ship: a dashed track to where it will be when the package arrives
  if (t.vel) extra += `<line x1="${X(sx)}" y1="${Y(sy)}" x2="${X(t.x)}" y2="${Y(t.y)}" class="leg track"/><text x="${X(t.x)}" y="${Y(t.y) + 6}" class="ax ghost" text-anchor="middle">◎</text>`;
  let shot = '';
  if (angle !== null) {
    const r = Math.hypot(t.x, t.y), a = angle * Math.PI / 180, ex = r * Math.cos(a) + (t.drift?.[0] ?? 0), ey = r * Math.sin(a) + (t.drift?.[1] ?? 0);
    shot = `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(ex)}" y2="${Y(ey)}" class="shot"/><text class="emo pkg" x="${X(ex)}" y="${Y(ey) + 8}" text-anchor="middle" data-x0="${X(0)}" data-y0="${Y(0) + 8}">📦</text>`;
  }
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="space" role="img" aria-label="${t.text}">${g}
    <text x="${W - 8}" y="${Y(0) - 8}" class="ax" text-anchor="end">east (km) →</text><text x="${L + 4}" y="14" class="ax">↑ north (km)</text>
    ${extra}<text x="${X(sx)}" y="${Y(sy) + 9}" class="emo ship" text-anchor="middle">🚀</text><text x="${X(0)}" y="${Y(0) + 9}" class="emo" text-anchor="middle">🛰️</text>${shot}</svg>`;
  return h('div.space-box', { html: svg });
}

function launchCard() {
  const s = G.s;
  ensureTask(s);
  if (!task) return h('div.panel.launch.idle', h('h3', '🚀 Launch rail'), h('p.small.dim', 'Nothing to launch. Fill a contract below.'),
    s.cargo.pending.length ? null : null);
  const tw = TWIST_INFO[task.twist], left = s.cargo.pending.length;
  const label = `${tw.contract} · ${tw.name.toLowerCase()}`;
  const input = h('input.ans', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'angle', 'aria-label': 'launch angle in degrees' });
  const t = task;
  const go = () => {
    const a = Number(input.value.replace(',', '.'));
    if (!Number.isFinite(a) || input.value.trim() === '') { input.classList.remove('flash'); void input.offsetWidth; input.classList.add('flash'); return; }
    document.dispatchEvent(new Event('answer-submitted'));
    fly(t, a);
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } });
  const sceneEl = scene(t, flying ? flying.angle : null);
  return h('div.panel.launch', h('div.tray-head', h('h3', `🚀 Launch rail ${left > 1 ? `(${left} waiting)` : ''}`), h('span.small', `${tw.icon} ${label}`)),
    h('div.tag', h('div.small.dim', `${tw.icon} ${label} · flight plan`), h('div', nums(t.text))),
    sceneEl,
    flying ? h('div.small.dim', 'In flight…') : h('div.row', input, h('span.unit', '°'), btn('Launch', go, 'primary'), h('span.small.dim', 'from east, toward north')));
}

function fly(t, angle) {
  flying = { angle, start: performance.now() };
  sfx('whirr');
  act(() => {});
  const pkg = document.querySelector('.space .pkg');
  if (pkg) {
    const x1 = Number(pkg.getAttribute('x')), y1 = Number(pkg.getAttribute('y')), x0 = Number(pkg.dataset.x0), y0 = Number(pkg.dataset.y0);
    const frame = now => {
      const f = Math.min(1, (now - flying.start) / 1300);
      pkg.setAttribute('x', x0 + (x1 - x0) * f); pkg.setAttribute('y', y0 + (y1 - y0) * f);
      if (f < 1) requestAnimationFrame(frame);
    };
    pkg.setAttribute('x', x0); pkg.setAttribute('y', y0);
    requestAnimationFrame(frame);
  }
  setTimeout(() => {
    flying = null;
    const r = act(s => launch(s, t, angle, G.rng));
    task = null;
    if (!r) return;
    sfx(r.perfect ? 'perfect' : r.good ? 'good' : 'bad');
    crateOverlay(r.crate, `${r.perfect ? '✨ ' : ''}${r.acc > 0 ? 'Caught!' : 'Wide! The ship chased it down.'}`,
      `You aimed ${fmtNum(angle, 4)}°, best ${fmtNum(t.answer, 4)}° · accuracy ${pct(r.acc)}`);
    if (r.calibratedNow) toast(`${TWIST_INFO[t.twist].contract} mastered! Autopilot: ${G.s.cargo.launchers[t.twist].owned ? 'calibrated and launching on its own!' : 'calibrated: an autopilot bought now would run straight away.'}`, 'good');
  }, 1500);
}

// The crate from a hand launch: it arrives shaking; click to pop the lid; the loot comes out one
// piece at a time, glowing in the crate's rarity colour. (Autopilot crates just get a toast.)
function crateOverlay(c, headline, sub) {
  document.querySelector('.crate-overlay')?.remove();
  const R = RARITY[c.rarity];
  const loot = [...MATERIALS.filter(m => c.materials[m]).map(m => [MATERIAL_INFO[m].icon, `${c.materials[m]} ${MATERIAL_INFO[m].name}`]),
    ...Object.entries(c.stock).map(([it, n]) => ['🥫', `${n} ${it}`]),
    ...Object.entries(c.produce ?? {}).map(([p, n]) => [PLANTS[p].icon, `${n} ${PLANTS[p].name.toLowerCase()}`]),
    ...(c.seeds ? [['🌱', `${PLANTS[c.seeds].name} seeds! It grows in the hydroponics bay now.`]] : [])];
  const list = h('div.loot-list'), box = h('button.crate-box', { type: 'button', 'aria-label': 'Open the crate' }, h('span.crate-lid', '📦'));
  const collect = btn('Collect', () => close(), 'primary');
  collect.hidden = true;
  const ov = h('div.crate-overlay', { style: { '--rar': R.colour } },
    h('div.crate-card', h('div.big', headline), h('div.small.dim', sub), h('div.rarity', `${R.name} crate`), box, h('div.small.dim.hint', 'Click the crate to open it'), list, collect));
  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true; ov.classList.add('opened'); sfx('perfect');
    ov.querySelector('.hint').textContent = '';
    loot.forEach(([icon, text], i) => setTimeout(() => {
      list.append(h('div.loot', { style: { '--i': i } }, h('span.loot-icon', icon), h('span', text)));
      sfx('arrive');
    }, 450 + i * 280));
    setTimeout(() => { collect.hidden = false; collect.focus(); }, 500 + loot.length * 280);
  };
  const close = () => { ov.remove(); document.removeEventListener('keydown', keys, true); };
  const keys = e => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!opened && e.key !== 'Escape') open(); else close(); }
  };
  box.addEventListener('click', open);
  ov.addEventListener('click', e => { if (e.target === ov && opened) close(); });
  document.addEventListener('keydown', keys, true);
  document.body.append(ov);
  box.focus();
}

function crateLine(c) {
  const R = RARITY[c.rarity];
  const mats = MATERIALS.filter(m => c.materials[m]).map(m => `${c.materials[m]} ${MATERIAL_INFO[m].icon}`).join(' · ');
  return h('div.crate', h('b', { style: { color: R.colour } }, `📦 ${R.name} crate`), h('div.small', mats || 'no materials'),
    h('div.small.dim', [...Object.entries(c.stock).map(([it, n]) => `+${n} ${it}`), ...Object.entries(c.produce ?? {}).map(([p, n]) => `+${n} ${PLANTS[p].icon}`), c.seeds ? `🌱 ${PLANTS[c.seeds].name} seeds!` : null].filter(Boolean).join(' · ')));
}

// The contracts: a fixed catalog of shipments. Pick one to fill; harder ones bring more and newer
// things. Locked ones show as ??? with where they're sold.
const dishName = r => (r === 'any' ? 'dishes (any)' : RECIPES[r].name);
const dishIcon = r => (r === 'any' ? '🥡' : RECIPES[r].icon);
function contractsCard() {
  const s = G.s, total = Object.values(s.cargo.pantry).reduce((a, n) => a + Math.floor(n), 0);
  const card = t => {
    const tw = TWIST_INFO[t], d = B.cargo.twists[t], c = contractCost(t), ok = canFill(s, t);
    if (!s.cargo.twists[t]) {
      const where = d.unlock?.plant ? '🌱 Hydroponics shop' : '🍸 Bar shop';
      return h('div.contract.locked', mystery(d.ch >= 4 && !s.cargo.ch4 ? 'Needs the launch tower restored.' : twistOpen(s, t) ? `Sold in the ${where}.` : 'Unlock the contract before it first.', tw.icon));
    }
    const b = btn(autopilotRuns(s, t) ? 'Fill & auto-launch' : 'Fill & launch', () => {
      const L = act(st => fillContract(st, t));
      if (!L) return;
      sfx('good');
      const auto = act(st => autoLaunch(st, G.rng));
      for (const a of auto) toast(h('div.result-card', h('div.big', `🤖 Autopilot launched it`), crateLine(a.crate)), 'good', 5000);
    }, 'primary');
    b.disabled = !ok;
    const need = [
      ...Object.entries(c.dishes ?? {}).map(([r, n]) => h('span.need' + ((r === 'any' ? total : s.cargo.pantry[r] ?? 0) >= n ? '.ok' : ''), { title: `${n} packed ${dishName(r)}` }, `${n} ${dishIcon(r)}`)),
      ...Object.entries(c.plants ?? {}).map(([p, n]) => h('span.need' + (s.produce[p] >= n ? '.ok' : ''), { title: PLANTS[p].name }, `${n} ${PLANTS[p].icon}`)),
      c.money ? h('span.need' + (s.money >= c.money ? '.ok' : ''), cash(c.money)) : null];
    const br = d.brings, gets = [...Object.keys(br.stock ?? {}), ...(br.seeds ? [`${PLANTS[br.seeds].name} seeds`] : []), ...Object.keys(br.produce ?? {}).map(p => PLANTS[p].name.toLowerCase()),
      ...[...new Set(br.kinds)].map(m => MATERIAL_INFO[m].name)];
    return h('div.contract' + (ok ? '.ready' : ''),
      h('div', h('b', `${tw.icon} ${tw.contract}`), h('span.small.dim', ` · ${tw.name.toLowerCase()} launch · shipped ${s.cargo.shipped[t]}`)),
      h('div.small.dim', tw.pitch),
      h('div.small', 'Brings: ', gets.join(', ')),
      h('div.order-needs', need), b);
  };
  return h('div.panel.orders', h('h3', '📋 Contracts ', h('span.small.dim', '(pick one to fill; dishes come from the pantry)')),
    h('div.order-list', TWISTS.map(card)));
}

// ---- side panel: the hold ------------------------------------------------------------------
export function holdSig() {
  const s = G.s;
  return JSON.stringify([s.cargo.open, s.cargo.materials, s.cargo.crates, s.cargo.launchers, s.cargo.twists, Object.entries(s.cargo.pantry).map(([r, n]) => [r, Math.floor(n)])]);
}
export function holdPanel() {
  const s = G.s;
  if (!s.cargo.open) return [h('h3', '🌑 The hold'), h('p.small.dim', 'Empty and dark. Restore it to start trading.')];
  return [h('h3', '📦 The hold ', h('span.small.dim', `(${s.cargo.crates} crate${s.cargo.crates === 1 ? '' : 's'} opened)`)),
    h('div.mats', MATERIALS.map(m => h('div.mat', h('span.mat-icon', MATERIAL_INFO[m].icon), h('b', String(s.cargo.materials[m])), h('span.small.dim', ` ${MATERIAL_INFO[m].name}`)))),
    h('p.small.dim', 'Parts buy upgrades in the Cargo shop. Crates also bring the Bar\'s ingredients: which ones depends on the contract.'),
    h('h4', '🥡 Pantry ', h('span.small.dim', `(packed Bar dishes, up to ${B.cargo.pantryCap} each)`)),
    h('p.small.dim', 'Machines on the menu pack a spare dish whenever no customer is waiting for them. Orders take them.'),
    h('div.mats', RECIPE_ORDER.filter(r => s.recipes[r].unlocked).map(r => h('div.mat', h('span.mat-icon', RECIPES[r].icon), h('b', String(Math.floor(s.cargo.pantry[r] ?? 0))), h('span.small.dim', ` ${RECIPES[r].name}`)))),
    h('h4', 'Autopilots'),
    TWISTS.filter(t => s.cargo.twists[t]).map(t => {
      const L = s.cargo.launchers[t], tw = TWIST_INFO[t];
      return h('div.small', `${tw.icon} ${tw.contract}: `, !L.owned ? h('span.dim', 'none (the Bar shop sells them)')
        : !launcherCalibrated(s, t) ? h('span.warn', `calibrating ${L.made}/${B.bar.calibrateRuns} good launches by hand`)
          : h('span.ok', `✓ launches ${tw.contract} shipments on its own (accuracy ${pct(L.quality)})`));
    })];
}

// ---- the Cargo shop (materials) ---------------------------------------------------------------
export function cargoShopSig() { const s = G.s; return JSON.stringify([s.cargo.open, s.cargo.materials, s.owned, Object.values(s.recipes).map(r => r.unlocked)]); }
// Bar recipes Cargo sells for materials: the next one on a machine's path, if it's Cargo's to sell.
function recipesFor() {
  const s = G.s;
  const list = Object.keys(B.paths).map(path => B.paths[path].find(r => !s.recipes[r].unlocked)).filter(r => r && soldIn(r) === 'cargo').map(r => {
    const b = btn(`Learn · ${costText(unlockPrice(r).mats)}`, () => act(st => unlockRecipe(st, r)), 'primary');
    b.disabled = !canUnlock(s, r);
    return h('div.shopitem', h('div', h('b', `${RECIPES[r].icon} ${RECIPES[r].name}`), h('div.small', RECIPES[r].blurb),
      h('div.small.dim.flavor', RECIPE_FLAVOR[r] ?? '')), unlockOpen(s, r) ? b : mystery(null, RECIPES[r].icon));
  });
  return list.length ? list : [h('div.small.dim', Object.keys(B.unlocks).some(r => soldIn(r) === 'cargo' && !s.recipes[r].unlocked) ? '➜ Learn the recipe before it on its machine first.' : '✓ Nothing more for the Bar here, for now.')];
}
export function cargoShop() {
  const s = G.s;
  const head = h('div.shop-head', h('h3', '🛒 Cargo shop'), h('div.small', h('span.pays', '🔩 Pays in materials'), ' ', h('span.dim', '· mechanical upgrades for every department, no questions asked')));
  if (!s.cargo.open) return [head, mystery('Restore the hold to open this shop.', '📦'), mystery(null, '⚙️')];
  const item = id => {
    const u = UPGRADE_INFO[id];
    if (s.owned[id]) return h('div.shopitem', h('div', h('b', `${u.icon} ${u.name}`), h('div.small.ok', `✓ Installed. ${u.blurb}`)));
    const b = btn(`Buy · ${costText(B.cargoShop[id].cost)}`, () => act(st => buyUpgrade(st, id)), 'primary');
    b.disabled = !canBuyUpgrade(s, id);
    return h('div.shopitem', h('div', h('b', `${u.icon} ${u.name}`), h('div.small', u.blurb), h('div.small.dim.flavor', u.flavor)), b);
  };
  const ids = Object.keys(B.cargoShop);
  return [head,
    h('div.shop-sec', h('h4.sec', '🍸 For the Bar'), recipesFor(), ids.filter(id => UPGRADE_INFO[id].dept === 'bar').map(item)),
    h('div.shop-sec', h('h4.sec', '🌱 For Hydroponics'), ids.filter(id => UPGRADE_INFO[id].dept === 'hydro').map(item))];
}

// Debug panel: type the right answers into the repair step and the launch.
export function cargoDebugSolve() {
  const box = document.querySelector('.job input.ans');
  const id = !G.s.restore.cargo.done ? 'cargo' : 'tower', job = jobs[id];
  if (box && job && G.s.restore[id].paid && !G.s.restore[id].done) box.value = String(Number(job.problem.answer.toPrecision(10)));
  const inp = document.querySelector('.launch input.ans');
  if (inp && task) inp.value = String(Number(task.answer.toPrecision(10)));
}
export { matText, gradeLaunch, gradeName };
