// The hydroponics bay (DESIGN.md §8, §11.3). Dark until the repair job is done; then Botany: trays,
// the harvest timer, plant grades and auto-harvesters.
//   main area  — the repair job, or the trays
//   side panels — plants (stock, grade, auto-harvester) and the tray shop
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { PLANTS, PLANT_ORDER, GRADES, HARVEST_SAYS, HYDRO_JOB } from '../content/botany.js';
import { RECIPES, RECIPE_ORDER } from '../content/bar.js';
import { startJob, canStartJob, jobProblem, answerStep, jobReady, JOBS } from '../game/restore.js';
import {
  harvestTask, harvest, heightAt, harvesterRuns, calibratedPlant, setTrayPlant, trayCost, buyTray, canBuyHarvester, buyHarvester,
  gradeMult, gradeCost, gradeName, canUpgradeGrade, upgradeGrade, MAX_GRADE, producePerSec,
} from '../game/botany.js';
import { h, btn } from './dom.js';
import { answerBox, stepsList } from './answer.js';
import { act, cash, toast, costBtn } from './app.js';
import { nums, clickableMath } from './seat.js';
import { sfx } from './sfx.js';
import { pct, fmtNum } from '../lib/format.js';

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const TANK_CM = 50; // the tray's ruler
let job = null;            // { step, problem, missed }
const tasks = {};          // tray index → harvest task on its tag
const growing = {};        // tray index → { task, t, start, els }

// Grade colours run through the rainbow, red at α to violet at ψ; ω is gold. The glow grows with
// the grade. --hue and --glow are read by .grade and .graded in the CSS.
// n: 0 = no grade (grey), 1 = α (red) … 23 = ψ (violet), 24 = ω (gold).
const gradeStyle = n => (n >= MAX_GRADE ? {} : n === 0 ? { '--hue': '0', '--sat': '0%', '--glow': '0px' }
  : { '--hue': String(Math.round((n - 1) / (MAX_GRADE - 2) * 275)), '--sat': '90%', '--glow': `${(2 + n * 0.7).toFixed(1)}px` });
const boost = n => `+${Math.round((gradeMult(n) - 1) * 100)}%`;
export function gradeBadge(n) {
  const omega = n >= MAX_GRADE;
  return h('span.grade' + (omega ? '.omega' : ''), { title: n ? `Grade ${gradeName(n)} (${n} of ${MAX_GRADE}): ${boost(n)} value` : 'No grade yet', style: gradeStyle(n) }, gradeName(n));
}
// A plant's name in its grade's colour, glowing.
export function gradedName(pid, n, text = PLANTS[pid].name) {
  return h('span.graded' + (n >= MAX_GRADE ? '.omega' : ''), { style: gradeStyle(n) }, text);
}
// For a Bar recipe that uses a plant: its grade and the boost it gives.
export function gradeLine(s, pid) {
  const n = s.botany.plants[pid].grade;
  return h('div.small.grade-line', `${PLANTS[pid].icon} `, gradedName(pid, n, n ? `${gradeName(n)}-grade ${PLANTS[pid].name.toLowerCase()}` : `ungraded ${PLANTS[pid].name.toLowerCase()}`), ' ', gradeBadge(n),
    h('span', n ? ` ${boost(n)} value` : ' (upgrade it in Hydroponics)'));
}

// The current repair step's problem. Made before the signature is read, so drawing the view never
// changes the signature (which would redraw it a tick later and wipe a typed answer).
function ensureJob(s) {
  const j = s.restore.hydroponics;
  if (j.paid && !j.done && (!job || job.step !== j.step)) job = { step: j.step, problem: jobProblem(s, 'hydroponics', G.rng), missed: false };
}

// Likewise each tray's tag (a new one after every harvest, or when the plant changes).
function ensureTasks(s) {
  s.botany.trays.forEach((tr, i) => { if (!tasks[i] || tasks[i].pid !== tr.plant) tasks[i] = harvestTask(tr.plant, G.rng); });
}

export function hydroSig() {
  const s = G.s, j = s.restore.hydroponics;
  ensureJob(s); ensureTasks(s);
  return JSON.stringify([j, jobReady(s, 'hydroponics'), job?.step, job?.missed, s.botany.open, s.botany.trays.map(t => t.plant), Object.values(tasks).map(t => t.text), Object.keys(growing),
    PLANT_ORDER.map(p => [harvesterRuns(s, p), s.botany.plants[p].made])]);
}

export function hydroPanel() {
  return G.s.restore.hydroponics.done ? botanyView() : repairView();
}

// ---- the repair job ------------------------------------------------------------------------
function repairView() {
  const s = G.s, j = s.restore.hydroponics, cost = JOBS.hydroponics.cost();
  const steps = h('ol.job-steps', HYDRO_JOB.steps.map((st, i) => h('li' + (i < j.step ? '.done' : i === j.step && j.paid ? '.cur' : ''),
    h('span.mark', i < j.step ? '✓' : i === j.step && j.paid ? '▶' : '·'), h('b', st.system), i < j.step ? h('span.small.dim', ` · ${st.done}`) : null)));
  const hero = h('div.dept-hero.dark', h('h2', '🌑 Hydroponics bay ', h('span.small.dim', '(offline)')), h('p', HYDRO_JOB.story), steps);
  if (!j.paid) {
    return [hero, h('div.panel.job', h('p', `Three systems to bring back, one problem each. Get each within ${pct(B.restore.hydroponics.passErr)}. A miss shows the worked solution and gives you fresh numbers; progress is kept.`),
      jobReady(s, 'hydroponics')
        ? costBtn('Start the repair', cost, st => startJob(st, 'hydroponics'), 'primary big', !canStartJob({ ...s, money: Infinity }, 'hydroponics'))
        : h('p.warn', `The nutrient doser measures by mass and density. Learn the ${RECIPES[B.restore.hydroponics.needs].name} at the bar first: it teaches density.`))];
  }
  ensureJob(s);
  const p = job.problem, sys = HYDRO_JOB.steps[j.step];
  let body;
  if (job.missed) {
    body = [h('p.bad', 'Not quite. Here is how it goes:'), clickableMath(stepsList(p.steps)),
      btn('Try again with new numbers', () => { job = null; act(() => {}); }, 'primary')];
  } else {
    const box = answerBox(p, v => {
      const r = act(st => answerStep(st, 'hydroponics', p, v));
      if (!r) return;
      if (r.pass) {
        sfx('perfect');
        toast(h('div', h('b', `✓ ${sys.system} online`), h('div.small', sys.done)), 'good', 4000);
        if (r.done) {
          toast(h('div.result-card', h('div.big', '🌱 Hydroponics bay restored!'), h('div', 'Repair grade ', gradeBadge(GRADES.indexOf(s.restore.hydroponics.grade) + 1)),
            h('div.small', 'Mint is growing in tray 1. New recipes can be learned at the bar: Licorice Rope and Berry Cordial, then Herb Pizza and Mint Cooler.')), 'good', 7000);
        }
        job = null;
      } else { sfx('bad'); job.missed = true; }
      act(() => {});
    }, { label: 'Fix it' });
    box.focus();
    body = [clickableMath(h('div.prompt', p.prompt)), box];
  }
  return [hero, h('div.panel.job', h('h3', `Step ${j.step + 1} of ${HYDRO_JOB.steps.length}: ${sys.system}`), body)];
}

// ---- Botany: the trays -----------------------------------------------------------------------
function botanyView() {
  const s = G.s, j = s.restore.hydroponics;
  const head = h('div.dept-hero', h('h2', '🌱 Hydroponics bay ', h('span.small.dim', 'restored · grade '), gradeBadge(GRADES.indexOf(j.grade) + 1)),
    h('p.small', 'Each tag says how fast its plant grows. Set the timer so it is harvested right at the line: time = height to grow ÷ growth rate. A harvest never fails; a good timer adds a bonus bunch.'));
  return [head, h('div.trays', s.botany.trays.map((tr, i) => trayCard(tr, i)))];
}

function rulerTicks() {
  const out = [];
  for (let cm = 5; cm < TANK_CM; cm += 5) out.push(h('div.tick' + (cm % 10 ? '' : '.major'), { style: { bottom: (cm / TANK_CM * 100) + '%' } }, cm % 10 ? null : h('span', String(cm))));
  return out;
}

// A tea plant's x–t growth graph: two straight pieces with their corner points labelled, the
// harvest line dashed. (SVG, so it scales; built as markup because h() makes HTML elements.)
function growthGraph(task) {
  const W = 300, H = 180, L = 34, R = 12, T = 18, Bm = 34;
  const [, , [t2, h2]] = task.pts, tmax = Math.ceil((t2 + 2) / 2) * 2, hmax = 50;
  const X = t => L + t / tmax * (W - L - R), Y = x => H - Bm - x / hmax * (H - T - Bm);
  let g = '';
  for (let t = 0; t <= tmax; t += 2) g += `<line x1="${X(t)}" y1="${Y(0)}" x2="${X(t)}" y2="${Y(hmax)}" class="gl"/>` + (t % 4 === 0 ? `<text x="${X(t)}" y="${H - 20}" class="ax" text-anchor="middle">${t}</text>` : '');
  for (let x = 0; x <= hmax; x += 10) g += `<line x1="${X(0)}" y1="${Y(x)}" x2="${X(tmax)}" y2="${Y(x)}" class="gl"/><text x="${L - 5}" y="${Y(x) + 4}" class="ax" text-anchor="end">${x}</text>`;
  const slope = (h2 - task.pts[1][1]) / (t2 - task.pts[1][0]), tEnd = Math.min(tmax, t2 + (hmax - h2) / slope);
  const line = task.pts.map(([t, x]) => `${X(t)},${Y(x)}`).join(' ');
  const dots = task.pts.map(([t, x], k) => `<circle cx="${X(t)}" cy="${Y(x)}" r="3.5" class="pt"/><text x="${X(t) + (k === 2 ? -6 : 6)}" y="${Y(x) - 7}" class="lbl" text-anchor="${k === 2 ? 'end' : 'start'}">(${t} s, ${x} cm)</text>`).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="growth" role="img" aria-label="${task.text}">${g}
    <line x1="${X(0)}" y1="${Y(task.H)}" x2="${X(tmax)}" y2="${Y(task.H)}" class="hl"/><text x="${X(tmax) - 2}" y="${Y(task.H) + 12}" class="hlt" text-anchor="end">harvest ${task.H} cm</text>
    <polyline points="${line}" class="gr"/><line x1="${X(t2)}" y1="${Y(h2)}" x2="${X(tEnd)}" y2="${Y(h2 + slope * (tEnd - t2))}" class="gr dash"/>${dots}
    <text x="${(L + W - R) / 2}" y="${H - 4}" class="ax" text-anchor="middle">time (s)</text><text x="2" y="${T - 7}" class="ax">height (cm)</text></svg>`;
  return h('div.graph-box', { html: svg });
}

function trayCard(tr, i) {
  const s = G.s, P = PLANTS[tr.plant];
  ensureTasks(s);
  const task = tasks[i], g = growing[i];
  const plant = h('div.plant', { style: { '--c': P.colour } }, h('i.leaf.l1'), h('i.leaf.l2'), h('i.leaf.l3'));
  const target = h('div.target', { style: { bottom: (task.H / TANK_CM * 100) + '%' } }, h('span', `${task.H} cm`));
  const tank = h('div.tank', rulerTicks(), target, plant);
  const clock = h('div.clock');
  const setHeight = cm => { plant.style.height = (Math.min(cm, TANK_CM * 1.05) / TANK_CM * 100) + '%'; };
  setHeight(task.h0);
  const select = h('select', { 'aria-label': `tray ${i + 1} plant`, disabled: !!g, on: { change: e => act(st => setTrayPlant(st, i, e.target.value)) } },
    PLANT_ORDER.map(p => h('option', { value: p, selected: p === tr.plant }, `${PLANTS[p].icon} ${PLANTS[p].name}`)));
  const auto = harvesterRuns(s, tr.plant);
  const autoBar = h('div.prog', h('i')), autoRow = auto ? h('div.small.dim', { 'data-live': '1' }, `Auto-harvester: +${B.plants[tr.plant].yield} every ${B.plants[tr.plant].growSec} s`, autoBar) : null;
  if (autoRow) autoRow.live = () => { autoBar.firstChild.style.width = Math.min(100, tr.prog / B.plants[tr.plant].growSec * 100) + '%'; };
  autoRow?.live();

  let controls;
  if (g) {
    g.els = { setHeight, clock };
    controls = h('div.small.dim', 'Growing…');
  } else {
    const input = h('input.ans', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'timer', 'aria-label': `tray ${i + 1} timer in seconds` });
    const go = () => {
      const t = Number(input.value.replace(',', '.'));
      if (!(t > 0) || !Number.isFinite(t)) { input.classList.remove('flash'); void input.offsetWidth; input.classList.add('flash'); return; }
      document.dispatchEvent(new Event('answer-submitted'));
      startGrow(i, task, t);
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } });
    controls = h('div.row', input, h('span.unit', 's'), btn('Start timer', go, 'primary'));
  }
  return h('div.tray', h('div.tray-head', h('b', `Tray ${i + 1}`), select),
    h('div.tray-body', tank, h('div.tray-side',
      h('div.tag', h('div.small.dim', `${P.icon} ${P.name} · tag${task.kind === 'accel' ? ' · fertilized' : ''}`), h('div', nums(task.kind === 'graph' ? `Read its growth graph. Harvest it at ${task.H} cm.` : task.text))),
      task.kind === 'graph' ? growthGraph(task) : null,
      clock, controls, autoRow)));
}

// The timer runs in fast-forward: the whole wait plays out in growAnimSec, then the plant is cut.
function startGrow(i, task, t) {
  growing[i] = { task, t, start: performance.now(), els: null };
  act(() => {});
  sfx('arrive');
  const anim = B.botany.growAnimSec * 1000;
  const frame = now => {
    const g = growing[i];
    if (!g) return;
    const f = Math.min(1, (now - g.start) / anim);
    g.els?.setHeight(heightAt(task, t * f));
    if (g.els) g.els.clock.textContent = `⏱ ${(t * f).toFixed(1)} s · ${heightAt(task, t * f).toFixed(1)} cm`;
    if (f < 1) requestAnimationFrame(frame);
    else setTimeout(() => finish(i), 700);
  };
  requestAnimationFrame(frame);
}

function finish(i) {
  const g = growing[i];
  if (!g) return;
  const r = act(s => harvest(s, g.task, g.t));
  delete growing[i]; delete tasks[i];
  const P = PLANTS[g.task.pid];
  sfx(r.perfect ? 'perfect' : r.good ? 'good' : 'bad');
  const say = pick(HARVEST_SAYS[r.perfect ? 'perfect' : r.good ? 'good' : r.early ? 'early' : 'late']);
  toast(h('div.result-card', h('div.big', `${r.perfect ? '✨ ' : ''}+${r.yield} ${P.name.toLowerCase()}`),
    h('div.small', say),
    h('div.small.dim', `Cut at ${r.height.toFixed(1)} cm (line ${g.task.H} cm) · timer ${fmtNum(g.t, 4)} s, best ${fmtNum(g.task.answer, 4)} s · accuracy ${pct(r.acc)}${r.bonus ? ` · bonus +${r.bonus}` : ''}`)),
  r.good ? 'good' : '', 5000);
  if (r.calibratedNow) toast(`${P.name}: ${G.s.botany.plants[g.task.pid].harvester ? 'the auto-harvester is calibrated and running!' : 'calibrated: an auto-harvester bought now would run straight away.'}`, 'good');
  act(() => {});
}

// ---- side panels ---------------------------------------------------------------------------
export function plantsSig() {
  const s = G.s;
  return JSON.stringify([s.botany.open, PLANT_ORDER.map(p => [Math.floor(s.produce[p]), s.botany.plants[p]]), s.botany.trays.map(t => t.plant)]);
}
export function plantsPanel() {
  const s = G.s;
  if (!s.botany.open) return [h('h3', '🌑 Plants'), h('p.small.dim', 'Nothing grows in the dark. Restore the bay to start growing mint and basil.')];
  return [h('h3', '🌿 Plants ', h('span.small.dim', '(grades cost the plant itself: reinvest or sell)')),
    PLANT_ORDER.map(pid => {
      const P = PLANTS[pid], p = s.botany.plants[pid], d = B.plants[pid];
      const uses = RECIPE_ORDER.filter(r => B.recipes[r].plant === pid);
      const next = p.grade < MAX_GRADE ? gradeCost(p.grade) : null;
      const up = btn(next === null ? 'ω: the best there is' : `Upgrade to ${gradeName(p.grade + 1)} (${boost(p.grade + 1)}) · ${next} ${P.name.toLowerCase()}`, () => act(st => upgradeGrade(st, pid)), 'small');
      up.disabled = !canUpgradeGrade(s, pid);
      const trays = s.botany.trays.filter(t => t.plant === pid).length;
      const harvester = !p.harvester
        ? costBtn('Buy auto-harvester', d.harvester, st => buyHarvester(st, pid), 'small', !canBuyHarvester({ ...s, money: Infinity }, pid))
        : !calibratedPlant(s, pid)
          ? h('span.small.warn', `Auto-harvester calibrating: ${p.made}/${B.bar.calibrateRuns} good harvests by hand`)
          : h('span.small.ok', `✓ Auto-harvester: +${fmtNum(producePerSec(s, pid) * 60, 3)}/min from ${trays} tray${trays === 1 ? '' : 's'}`);
      return h('div.plant-row',
        h('div.plant-name', h('span.plant-icon', P.icon), h('div', h('b', gradedName(pid, p.grade)), ' ', gradeBadge(p.grade), p.grade ? h('b.boost', ` ${boost(p.grade)} value`) : h('span.small.dim', ' ungraded'),
          h('div.small.dim', `${Math.floor(s.produce[pid])} in stock · ${uses.map(r => `${RECIPES[r].name}: ${cash(B.recipes[r].value)} → ${cash(B.recipes[r].value * gradeMult(p.grade))}`).join(', ')}`))),
        h('div.row', up, harvester));
    })];
}
export function traysSig() { return JSON.stringify([G.s.botany.open, G.s.botany.trays.length]); }
export function traysPanel() {
  const s = G.s, c = trayCost(s);
  if (!s.botany.open) return null;
  return [h('h3', '🌱 Trays'), h('div.shopitem', h('div', `${s.botany.trays.length} tray${s.botany.trays.length === 1 ? '' : 's'}`, h('div.small.dim', 'Each tray grows one plant. Automated trays harvest on their own, even while you\'re away.')),
    c === null ? h('span.small.dim', 'All trays installed') : costBtn('Install a tray', c, st => buyTray(st), 'primary'))];
}

// Debug panel: type the right answers into the repair step and every idle tray timer.
export function debugSolve() {
  const box = document.querySelector('.job input.ans');
  if (box && job) box.value = String(Number(job.problem.answer.toPrecision(10)));
  document.querySelectorAll('.tray').forEach((el, i) => {
    const inp = el.querySelector('input.ans');
    if (inp && tasks[i]) inp.value = String(Number(tasks[i].answer.toPrecision(10)));
  });
}
