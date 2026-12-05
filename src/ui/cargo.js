// The cargo hold (DESIGN.md §9, §11.3). Dark until its repair job (an exam on what Botany taught)
// is done; then Cargo: orders to fill, the launch minigame, crates, and the hold's materials.
//   play area — the repair job, or the launch bay and the orders
//   side      — the hold (materials, autopilots)
//   shop      — the Cargo shop (materials): upgrades for the other departments
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { PLANTS } from '../content/botany.js';
import { MATERIAL_INFO, RARITY, TWIST_INFO, UPGRADE_INFO, CLIENTS, CARGO_JOB } from '../content/cargo.js';
import { startJob, canStartJob, jobProblem, answerStep, jobReady, JOBS } from '../game/restore.js';
import {
  MATERIALS, TWISTS, canFill, fillOrder, launchTask, launch, autoLaunch, autopilotRuns, launcherCalibrated, canBuyUpgrade, buyUpgrade, gradeLaunch,
} from '../game/cargo.js';
import { gradeName } from '../game/botany.js';
import { h, btn } from './dom.js';
import { answerBox, stepsList } from './answer.js';
import { act, cash, toast, costBtn } from './app.js';
import { nums, clickableMath } from './seat.js';
import { gradeBadge } from './hydro.js';
import { mystery } from './shops.js';
import { sfx } from './sfx.js';
import { pct, fmtNum } from '../lib/format.js';

let job = null;      // { step, problem, missed }
let task = null;     // the launch on screen: { pendingId, ...launchTask }
let flying = null;   // { angle, start }

const matText = m => `${MATERIAL_INFO[m].icon} ${MATERIAL_INFO[m].name}`;
const costText = cost => Object.entries(cost).map(([m, n]) => `${n} ${MATERIAL_INFO[m].icon}`).join(' + ');

function ensureJob(s) {
  const j = s.restore.cargo;
  if (j.paid && !j.done && (!job || job.step !== j.step)) job = { step: j.step, problem: jobProblem(s, 'cargo', G.rng), missed: false };
}
function ensureTask(s) {
  const L = s.cargo.pending[0];
  if (!L) { task = null; return; }
  if (!task || task.pendingId !== L.id) task = { pendingId: L.id, ...launchTask(L.twist, G.rng) };
}

export function cargoSig() {
  const s = G.s, j = s.restore.cargo;
  ensureJob(s); ensureTask(s);
  return JSON.stringify([j, jobReady(s, 'cargo'), job?.step, job?.missed, s.cargo.open, task?.text, !!flying,
    s.cargo.orders.map(o => [o.id, canFill(s, o)]), TWISTS.map(t => autopilotRuns(s, t))]);
}
export function cargoPanel() { return G.s.restore.cargo.done ? bayView() : repairView(); }

// ---- the repair job ------------------------------------------------------------------------
function repairView() {
  const s = G.s, j = s.restore.cargo, cost = JOBS.cargo.cost();
  const steps = h('ol.job-steps', CARGO_JOB.steps.map((st, i) => h('li' + (i < j.step ? '.done' : i === j.step && j.paid ? '.cur' : ''),
    h('span.mark', i < j.step ? '✓' : i === j.step && j.paid ? '▶' : '·'), h('b', st.system), i < j.step ? h('span.small.dim', ` · ${st.done}`) : null)));
  const hero = h('div.dept-hero.dark.cargo-hero', h('h2', '🌑 Cargo hold ', h('span.small.dim', '(offline)')), h('p', CARGO_JOB.story), steps);
  if (!j.paid) {
    return [hero, h('div.panel.job', h('p', `A full exam on what the hydroponics bay taught you: six systems, one word problem each (growth rates, two readings, slopes and ramps, speeding up, position graphs). Get each within ${pct(B.restore.cargo.passErr)}. A miss shows the worked solution and gives fresh numbers; progress is kept.`),
      jobReady(s, 'cargo')
        ? costBtn('Start the repair', cost, st => startJob(st, 'cargo'), 'primary big', !canStartJob({ ...s, money: Infinity }, 'cargo'))
        : h('p.warn', `The exam asks about every plant's growth. Grow ${PLANTS[B.restore.cargo.needsPlant].name} in the hydroponics bay first (seedlings are in the Bar shop).`))];
  }
  ensureJob(s);
  const p = job.problem, sys = CARGO_JOB.steps[j.step];
  let body;
  if (job.missed) {
    body = [h('p.bad', 'Not quite. Here is how it goes:'), clickableMath(stepsList(p.steps)),
      btn('Try again with new numbers', () => { job = null; act(() => {}); }, 'primary')];
  } else {
    const box = answerBox(p, v => {
      const r = act(st => answerStep(st, 'cargo', p, v, G.rng));
      if (!r) return;
      if (r.pass) {
        sfx('perfect');
        toast(h('div', h('b', `✓ ${sys.system} online`), h('div.small', sys.done)), 'good', 4000);
        if (r.done) toast(h('div.result-card', h('div.big', '📦 Cargo hold restored!'), h('div.small', 'Orders are waiting. Fill one, launch it, and see what\'s in the crate. Cargo now supplies the Bar\'s dough, coffee and syrup.')), 'good', 7000);
        job = null;
      } else { sfx('bad'); job.missed = true; }
      act(() => {});
    }, { label: 'Fix it' });
    box.focus();
    body = [clickableMath(h('div.prompt', p.prompt)), box];
  }
  return [hero, h('div.panel.job', h('h3', `Step ${j.step + 1} of ${CARGO_JOB.steps.length}: ${sys.system}`), body)];
}

// ---- the launch bay ------------------------------------------------------------------------
function bayView() {
  const s = G.s;
  const head = h('div.dept-hero.cargo-hero', h('h2', '📦 Cargo hold ', h('span.small.dim', 'restored · grade '), gradeBadge(gradeIndex(s.restore.cargo.grade))),
    h('p.small', 'Fill an order, then launch it. Type the launch angle, measured from east toward north. A miss still arrives (the ship chases it down), just with a worse crate.'));
  return [head, launchCard(), ordersCard()];
}
const gradeIndex = g => (g ? ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω'].indexOf(g) + 1 : 0);

// Space, seen from above: the station at the origin, east to the right, north up, 100 km grid.
function scene(t, angle = null) {
  const W = 460, H = 300, L = 40, Bm = 34, ext = Math.max(t.ship?.[0] ?? t.x, t.x, ...(t.legs ? [t.legs[0][0]] : []), 300) * 1.12;
  const ey = Math.max(t.ship?.[1] ?? t.y, t.y, ...(t.legs ? [t.legs[0][1]] : []), 250) * 1.15;
  const k = Math.min((W - L - 16) / ext, (H - Bm - 16) / ey);
  const X = x => L + x * k, Y = y => H - Bm - y * k;
  let g = '';
  for (let x = 0; x <= ext; x += 100) g += `<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(ey)}" class="gl"/><text x="${X(x)}" y="${H - 16}" class="ax" text-anchor="middle">${x}</text>`;
  for (let y = 100; y <= ey; y += 100) g += `<line x1="${X(0)}" y1="${Y(y)}" x2="${X(ext)}" y2="${Y(y)}" class="gl"/><text x="${L - 6}" y="${Y(y) + 5}" class="ax" text-anchor="end">${y}</text>`;
  const [sx, sy] = t.ship ?? [t.x, t.y];
  let extra = '';
  if (t.legs) {
    const [[ax, ay]] = t.legs;
    extra += `<polyline points="${X(0)},${Y(0)} ${X(ax)},${Y(ay)} ${X(sx)},${Y(sy)}" class="leg"/><text x="${X(ax)}" y="${Y(ay) + 8}" class="emo" text-anchor="middle">📡</text>`;
  }
  if (t.drift) extra += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(t.drift[0])}" y2="${Y(t.drift[1])}" class="drift"/><text x="${X(t.drift[0]) + 6}" y="${Y(t.drift[1])}" class="ax">drift</text>`;
  let shot = '';
  if (angle !== null) {
    const r = Math.hypot(t.x, t.y), a = angle * Math.PI / 180, ex = r * Math.cos(a) + (t.drift?.[0] ?? 0), ey2 = r * Math.sin(a) + (t.drift?.[1] ?? 0);
    shot = `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(ex)}" y2="${Y(ey2)}" class="shot"/><text class="emo pkg" x="${X(ex)}" y="${Y(ey2) + 8}" text-anchor="middle" data-x0="${X(0)}" data-y0="${Y(0) + 8}">📦</text>`;
  }
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="space" role="img" aria-label="${t.text}">${g}
    <text x="${W - 8}" y="${Y(0) - 8}" class="ax" text-anchor="end">east (km) →</text><text x="${L + 4}" y="14" class="ax">↑ north (km)</text>
    ${extra}<text x="${X(sx)}" y="${Y(sy) + 9}" class="emo ship" text-anchor="middle">🚀</text><text x="${X(0)}" y="${Y(0) + 9}" class="emo" text-anchor="middle">🛰️</text>${shot}</svg>`;
  return h('div.space-box', { html: svg });
}

function launchCard() {
  const s = G.s;
  ensureTask(s);
  if (!task) return h('div.panel.launch.idle', h('h3', '🚀 Launch rail'), h('p.small.dim', 'Nothing to launch. Fill an order below.'),
    s.cargo.pending.length ? null : null);
  const tw = TWIST_INFO[task.twist], left = s.cargo.pending.length;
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
  return h('div.panel.launch', h('div.tray-head', h('h3', `🚀 Launch rail ${left > 1 ? `(${left} waiting)` : ''}`), h('span.small', `${tw.icon} ${tw.name}`)),
    h('div.tag', h('div.small.dim', `${tw.icon} ${tw.name} · flight plan`), h('div', nums(t.text))),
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
    toast(h('div.result-card', h('div.big', `${r.perfect ? '✨ ' : ''}${r.acc > 0 ? 'Caught!' : 'Wide! The ship chased it down.'}`),
      h('div.small.dim', `You aimed ${fmtNum(angle, 4)}°, best ${fmtNum(t.answer, 4)}° · accuracy ${pct(r.acc)}`), crateLine(r.crate)), r.good ? 'good' : '', 6000);
    if (r.calibratedNow) toast(`${TWIST_INFO[t.twist].name} autopilot: ${G.s.cargo.launchers[t.twist].owned ? 'calibrated and launching on its own!' : 'calibrated: an autopilot bought now would run straight away.'}`, 'good');
  }, 1500);
}

function crateLine(c) {
  const R = RARITY[c.rarity];
  const mats = MATERIALS.filter(m => c.materials[m]).map(m => `${c.materials[m]} ${MATERIAL_INFO[m].icon}`).join(' · ');
  return h('div.crate', h('b', { style: { color: R.colour } }, `📦 ${R.name} crate`), h('div.small', mats || 'no materials'),
    h('div.small.dim', Object.entries(c.stock).map(([it, n]) => `+${n} ${it}`).join(' · ')));
}

function ordersCard() {
  const s = G.s;
  return h('div.panel.orders', h('h3', '📋 Orders ', h('span.small.dim', '(they never expire; filling one brings another)')),
    h('div.order-list', s.cargo.orders.map(o => {
      const tw = TWIST_INFO[o.twist], ok = canFill(s, o);
      const b = btn('Fill & launch', () => {
        const L = act(st => fillOrder(st, o.id, G.rng));
        if (!L) return;
        sfx('good');
        const auto = act(st => autoLaunch(st, G.rng));
        for (const a of auto) toast(h('div.result-card', h('div.big', `🤖 Autopilot launched it`), crateLine(a.crate)), 'good', 5000);
      }, 'primary');
      b.disabled = !ok;
      return h('div.order' + (ok ? '.ready' : ''),
        h('div.small.dim', `${tw.icon} ${tw.name} · for ${CLIENTS[o.id % CLIENTS.length]}`),
        h('div.order-needs', Object.entries(o.plants).map(([p, n]) => h('span.need' + (s.produce[p] >= n ? '.ok' : ''), `${n} ${PLANTS[p].icon}`)),
          h('span.need' + (s.money >= o.money ? '.ok' : ''), cash(o.money))),
        b);
    })));
}

// ---- side panel: the hold ------------------------------------------------------------------
export function holdSig() {
  const s = G.s;
  return JSON.stringify([s.cargo.open, s.cargo.materials, s.cargo.crates, s.cargo.launchers, s.cargo.twists]);
}
export function holdPanel() {
  const s = G.s;
  if (!s.cargo.open) return [h('h3', '🌑 The hold'), h('p.small.dim', 'Empty and dark. Restore it to start trading.')];
  return [h('h3', '📦 The hold ', h('span.small.dim', `(${s.cargo.crates} crate${s.cargo.crates === 1 ? '' : 's'} opened)`)),
    h('div.mats', MATERIALS.map(m => h('div.mat', h('span.mat-icon', MATERIAL_INFO[m].icon), h('b', String(s.cargo.materials[m])), h('span.small.dim', ` ${MATERIAL_INFO[m].name}`)))),
    h('p.small.dim', 'Materials buy upgrades in the Cargo shop. Every crate also brings the Bar\'s dough, coffee concentrate and soda syrup.'),
    h('h4', 'Autopilots'),
    TWISTS.filter(t => s.cargo.twists[t]).map(t => {
      const L = s.cargo.launchers[t], tw = TWIST_INFO[t];
      return h('div.small', `${tw.icon} ${tw.name}: `, !L.owned ? h('span.dim', 'none (the Bar shop sells them)')
        : !launcherCalibrated(s, t) ? h('span.warn', `calibrating ${L.made}/${B.bar.calibrateRuns} good launches by hand`)
          : h('span.ok', `✓ launches ${tw.name.toLowerCase()} orders on its own (accuracy ${pct(L.quality)})`));
    })];
}

// ---- the Cargo shop (materials) ---------------------------------------------------------------
export function cargoShopSig() { const s = G.s; return JSON.stringify([s.cargo.open, s.cargo.materials, s.owned]); }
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
    h('div.shop-sec', h('h4.sec', '🍸 For the Bar'), ids.filter(id => UPGRADE_INFO[id].dept === 'bar').map(item)),
    h('div.shop-sec', h('h4.sec', '🌱 For Hydroponics'), ids.filter(id => UPGRADE_INFO[id].dept === 'hydro').map(item))];
}

// Debug panel: type the right answers into the repair step and the launch.
export function cargoDebugSolve() {
  const box = document.querySelector('.job input.ans');
  if (box && job && G.s.restore.cargo.paid && !G.s.restore.cargo.done) box.value = String(Number(job.problem.answer.toPrecision(10)));
  const inp = document.querySelector('.launch input.ans');
  if (inp && task) inp.value = String(Number(task.answer.toPrecision(10)));
}
export { matText, gradeLaunch, gradeName };
