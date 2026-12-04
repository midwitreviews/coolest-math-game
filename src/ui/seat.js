// The seat (DESIGN.md §7.3, §7.6): one customer at a time, ordering the newest recipe that isn't
// automated yet. The pour minigame is carried over from the earlier prototype: hold POUR or
// TRICKLE to fill the glass line by line; each line is graded against its converted target.
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { serve, frontier, orderBlockedBy, calibrated, buyStock } from '../game/bar.js';
import { RECIPES, COLOURS, CRISES, MACHINES } from '../content/bar.js';
import { gradeMinigame } from '../lib/grading.js';
import { h, btn } from './dom.js';
import { unitsButton } from './units.js';
import { act, cash, toast } from './app.js';
import { pct } from '../lib/format.js';

const V = B.bar.vessel;
let holding = null, raf = 0, lastT = 0, startedAt = null, live = null;

const order = () => G.s.seat.order;
const colour = ing => COLOURS[ing] ?? '#9fd8ff';
const lineText = l => `${l.amount} ${l.unit} ${l.ing}`;

export function seatSig() {
  const o = order(), s = G.s;
  return JSON.stringify([o?.id ?? null, o?.cur ?? null, orderBlockedBy(s, o), frontier(s), !!s.crisis]);
}

// ---- pouring ------------------------------------------------------------------------------
function startHold(kind) {
  const o = order();
  if (!o || holding || orderBlockedBy(G.s, o)) return;
  holding = kind; lastT = performance.now();
  startedAt ??= lastT;
  const loop = t => {
    if (!holding) return;
    const rate = holding === 'pour' ? V.pour : V.trickle;
    const l = o.lines[o.cur];
    const below = o.lines.slice(0, o.cur).reduce((a, x) => a + x.poured, 0);
    l.poured = Math.min(V.ml - below, l.poured + rate * (t - lastT) / 1000); // stops at the brim
    lastT = t; live?.();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  live?.();
}
function stopHold() { holding = null; cancelAnimationFrame(raf); live?.(); }

function nextLine() {
  const o = order();
  if (!o || orderBlockedBy(G.s, o)) return;
  stopHold();
  const l = o.lines[o.cur];
  l.grade = gradeMinigame(l.p, String(l.poured));
  o.cur++;
  document.dispatchEvent(new Event('answer-submitted')); // clears the calculator
  if (o.cur < o.lines.length) { act(() => {}); return; }
  const accuracy = o.lines.reduce((a, x) => a + x.grade.accuracy, 0) / o.lines.length;
  const seconds = startedAt ? (performance.now() - startedAt) / 1000 : 0;
  const lines = o.lines.map(x => ({ text: lineText(x), target: x.ml, poured: x.poured, acc: x.grade.accuracy }));
  const res = act(s => serve(s, { accuracy, seconds }));
  startedAt = null;
  toast(resultCard(res, lines), res.good ? 'good' : 'bad', 4500);
  if (res.calibratedNow) toast(`${RECIPES[res.rid].name}: ${G.s.recipes[res.rid].machine ? `the ${MACHINES[res.rid].toLowerCase()} is calibrated and running!` : 'enough runs to calibrate a machine.'}`, 'good');
  if (res.crisis) toast(`Crisis resolved: ${CRISES[res.crisis].reward}`, 'good');
  act(() => {});
}
function emptyLine() { const o = order(); if (o) { o.lines[o.cur].poured = 0; live?.(); } }

export function perfectPour() {
  const o = order();
  if (!o) return;
  o.lines[o.cur].poured = o.lines[o.cur].ml;
  startedAt ??= performance.now();
  live?.();
}

export function seatKeys(e) {
  if (e.target.matches?.('input, textarea, select')) return;
  const down = e.type === 'keydown';
  if (e.code === 'Space' || e.key === 'Shift') {
    e.preventDefault();
    if (down && !e.repeat) startHold(e.code === 'Space' ? 'pour' : 'trickle');
    else if (!down) stopHold();
  } else if (down && e.key === 'Enter' && !e.target.matches?.('button')) { e.preventDefault(); nextLine(); }
  else if (down && e.key === 'Backspace') { e.preventDefault(); emptyLine(); }
}

function holdBtn(label, kind, cls = '') {
  const b = h('button.btn.hold' + (cls ? '.' + cls : ''), { type: 'button' }, label);
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startHold(kind); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stopHold);
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.kind = kind;
  return b;
}

// ---- views --------------------------------------------------------------------------------
function gauge(o) {
  const layers = o.lines.map(l => h('div.layer', { style: { background: colour(l.ing) } }));
  const ticks = [];
  for (let ml = V.tick; ml < V.ml; ml += V.tick) {
    const major = ml % V.major === 0;
    ticks.push(h('div.tick' + (major ? '.major' : ''), { style: { bottom: (ml / V.ml * 100) + '%' } }, major ? h('span', String(ml)) : null));
  }
  const el = h('div.gauge.glass', h('div.layers', layers), ticks);
  el.layers = layers;
  return el;
}

function resultCard(res, lines) {
  const s = G.s, rid = res.rid;
  const parts = [];
  if (res.value) parts.push(cash(res.value));
  if (res.tip) parts.push(`tip ${cash(res.tip)}`);
  if (res.bonus) parts.push(`bonus ${cash(res.bonus)}`);
  const cal = s.recipes[rid];
  const head = res.good
    ? h('div.big', `+${cash(res.pay)}`, h('span.small', parts.length > 1 ? ` (${parts.join(' + ')})` : ''))
    : h('div.big.bad', res.kind === 'crisis' ? 'Not good enough: try again' : 'Sent back: no pay');
  return h('div.result-card',
    head,
    h('div.small', `Accuracy ${pct(res.accuracy)}`, res.good ? '' : ` (needs ${pct(B.bar.goodPourAccuracy)})`,
      res.kind === 'drink' && !calibrated(s, rid) && res.good ? ` · calibration ${Math.min(cal.made, B.bar.calibrateRuns)}/${B.bar.calibrateRuns}` : ''),
    h('ul.small.lines', lines.map(l => h('li', `${l.text}: poured ${l.poured.toFixed(1)} mL, target ${l.target.toFixed(1)} mL (${pct(l.acc)})`))));
}

export function seatPanel() {
  live = null;
  const s = G.s, o = order();
  const head = h('h3', '🪑 The seat');
  if (!o) {
    const f = frontier(s);
    return [head, h('div.panel.empty', f
      ? h('p', 'A customer is on their way…')
      : h('p', 'The seat is empty. Everything you know how to make is automated. Learn a new recipe to get customers again.'))];
  }
  const missing = orderBlockedBy(s, o);
  const crisis = o.kind === 'crisis' ? CRISES[o.crisis] : null;
  const title = crisis
    ? h('div.crisis', h('b', `⚠ Crisis: ${crisis.name}`), h('p.small', crisis.story(MACHINES[o.rid].toLowerCase())), h('p.small', h('b', 'Task: '), crisis.task))
    : h('div', h('span.dim', `${o.who[0].toUpperCase()}${o.who.slice(1)} orders `), h('b', `${RECIPES[o.rid].icon} ${RECIPES[o.rid].name}`));
  const card = h('div.order-card',
    o.lines.map((l, i) => h('div.ing' + (i === o.cur ? '.cur' : i < o.cur ? '.done' : ''),
      h('span.swatch-dot', { style: { background: colour(l.ing) } }),
      `${i === o.cur ? '▶ ' : i < o.cur ? '✓ ' : '· '}${lineText(l)}`,
      i < o.cur ? h('span.small.dim', ` (${l.poured.toFixed(1)} mL, ${pct(l.grade.accuracy)})`) : null)),
    h('div.small.dim', `Glass: ${V.ml} mL, marked in mL. A drink needs ${pct(B.bar.goodPourAccuracy)} accuracy or it's sent back.`));
  if (missing) {
    return [head, title, card, h('div.panel.warnbox', h('p', `Out of ${missing}.`),
      btn(`Buy ${B.stock[o.rid].pack} ${missing} · ${cash(B.stock[o.rid].cost)}`, () => act(st => buyStock(st, o.rid)), 'primary', { 'data-cost': B.stock[o.rid].cost }))];
  }
  const l = o.lines[o.cur];
  const g = gauge(o), readout = h('div.readout'), total = h('div.small.dim');
  const pourBtn = holdBtn(`POUR ${V.pour} mL/s`, 'pour', 'primary'), trickleBtn = holdBtn(`TRICKLE ${V.trickle} mL/s`, 'trickle');
  live = () => {
    o.lines.forEach((x, i) => { g.layers[i].style.height = (x.poured / V.ml * 100) + '%'; });
    readout.textContent = `${o.lines[o.cur].poured.toFixed(1)} mL`;
    readout.style.color = colour(o.lines[o.cur].ing);
    const sum = o.lines.reduce((a, x) => a + x.poured, 0);
    total.textContent = `Glass: ${sum.toFixed(1)} of ${V.ml} mL${sum >= V.ml - 0.05 ? ' (full to the brim)' : ''}`;
    pourBtn.classList.toggle('held', holding === 'pour');
    trickleBtn.classList.toggle('held', holding === 'trickle');
  };
  live();
  const last = o.cur === o.lines.length - 1;
  return [head, title,
    h('div.pour', g,
      h('div.pour-side', card,
        h('div', h('span.small.dim', 'Now: '), h('b', lineText(l)), ' ', unitsButton(l.p)),
        readout, total,
        h('div.row', pourBtn, trickleBtn),
        h('div.row', btn(last ? 'Serve (Enter)' : 'Next line (Enter)', nextLine, 'good'), btn('Empty this line (⌫)', emptyLine, 'small')),
        h('div.small.dim', 'Space: pour · Shift: trickle · Enter: next · the calculator is on the left.')))];
}
