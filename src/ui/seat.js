// The counter (DESIGN.md §7.4): open the bar for a shift, pick a customer, pour their drink.
// Outside shifts, the seat holds the crisis task, if any. The pour minigame is carried over from
// the earlier prototype: hold POUR or TRICKLE to fill the vessel line by line; each line is graded
// against its target. Vessels have their own markings (mL, cL or fl oz).
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { hasStock, stockItem, buyStock, serveCrisis, calibrated } from '../game/bar.js';
import { startShift, serveCustomer, handOrders, handlerOf, streakMult, doorsOpen, machineSecFor } from '../game/shift.js';
import { gradeOrder, vesselOf, inVessel, fmt, VOL_ML } from '../game/orders.js';
import { RECIPES, COLOURS, CRISES, MACHINES, REACTIONS } from '../content/bar.js';
import { h, btn } from './dom.js';
import { unitsButton } from './units.js';
import { act, cash, toast } from './app.js';
import { sfx } from './sfx.js';
import { pct } from '../lib/format.js';

let holding = null, holdOrder = null, raf = 0, lastT = 0, live = null, sel = null;
const DEC = { mL: 1, cL: 2, 'fl oz': 2 };
const colour = ing => COLOURS[ing] ?? '#9fd8ff';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const showIn = (ml, o) => { const u = vesselOf(o).unit; return `${inVessel(ml, o.vessel).toFixed(DEC[u] ?? 2)} ${u}`; };
const lineText = l => (l.shown ? `${l.shown} ${l.ing}` : l.ing);

// The order being poured: the selected customer during a shift, else the crisis task.
function current() {
  const s = G.s;
  if (s.shift) {
    const hand = handOrders(s);
    if (!hand.some(o => o.id === sel)) sel = hand.sort((a, b) => a.id - b.id)[0]?.id ?? null;
    return hand.find(o => o.id === sel) ?? null;
  }
  return s.seat.order;
}
const blockedBy = o => (o && o.kind === 'drink' && !hasStock(G.s, o.rid) ? stockItem(o.rid) : null);

export function seatSig() {
  const s = G.s, o = current();
  const seats = s.shift ? s.shift.seats.map(x => x && [x.id, handlerOf(s, x), hasStock(s, x.rid)]) : null;
  return JSON.stringify([seats, s.shift && doorsOpen(s.shift), o?.id ?? null, o?.cur ?? null, blockedBy(o), s.crisis, s.lastShift]);
}

// ---- pouring ------------------------------------------------------------------------------
function startHold(kind) {
  const o = current();
  if (!o || holding || blockedBy(o)) return;
  holding = kind; holdOrder = o; lastT = performance.now();
  const v = vesselOf(o);
  const loop = t => {
    if (!holding) return;
    const rate = v.ml / (holding === 'pour' ? B.bar.pourSecToFill : B.bar.trickleSecToFill);
    const l = o.lines[o.cur];
    const below = o.lines.slice(0, o.cur).reduce((a, x) => a + x.poured, 0);
    l.poured = Math.min(v.ml - below, l.poured + rate * (t - lastT) / 1000); // stops at the brim
    lastT = t; live?.();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  live?.();
}
function stopHold() { holding = null; holdOrder = null; cancelAnimationFrame(raf); live?.(); }

function nextLine() {
  const o = current();
  if (!o || blockedBy(o)) return;
  stopHold();
  document.dispatchEvent(new Event('answer-submitted')); // clears the calculator
  if (o.cur < o.lines.length - 1) { o.cur++; act(() => {}); return; }
  const lines = o.lines.map(x => ({ text: lineText(x), target: x.ml, poured: x.poured }));
  let res;
  if (o.kind === 'crisis') { const g = gradeOrder(o); res = act(s => serveCrisis(s, g)); }
  else res = act(s => serveCustomer(s, o.id));
  if (!res) return;
  lines.forEach((l, i) => { l.grade = o.lines[i].grade; });
  report(res, lines, o);
}
function emptyLine() { const o = current(); if (o) { o.lines[o.cur].poured = 0; live?.(); } }

export function perfectPour() {
  const o = current();
  if (o) { o.lines[o.cur].poured = o.lines[o.cur].ml; live?.(); }
}

function report(res, lines, o) {
  const s = G.s;
  sfx(!res.good ? 'bad' : res.perfect ? 'perfect' : 'good');
  const parts = [];
  if (res.value) parts.push(cash(res.value));
  if (res.tip) parts.push(`tip ${cash(res.tip)}`);
  if (res.bonus) parts.push(`bonus ${cash(res.bonus)}`);
  const mult = res.good && res.mult > 1 ? ` × ${res.mult.toFixed(1)} streak` : '';
  const head = res.good
    ? h('div.big', res.perfect ? '✨ Perfect! ' : '', `+${cash(res.pay)}`, h('span.small', parts.length > 1 || mult ? ` (${parts.join(' + ')}${mult})` : ''))
    : h('div.big.bad', res.kind === 'crisis' ? 'Not good enough: try again' : 'Sent back: no pay');
  const r = s.recipes[res.rid];
  const note = res.kind === 'drink' && res.good
    ? (!calibrated(s, res.rid) ? ` · calibration ${Math.min(r.made, B.bar.calibrateRuns)}/${B.bar.calibrateRuns}`
      : res.improved ? ` · ${MACHINES[res.rid].toLowerCase()} quality up to ${pct(r.quality)}` : '')
    : '';
  const say = res.kind === 'drink' ? h('div.small', `${cap(o.who)}: ${pick(REACTIONS[!res.good ? 'bad' : res.perfect ? 'perfect' : 'good'])}`) : null;
  toast(h('div.result-card', head, say,
    h('div.small', `Accuracy ${pct(res.accuracy)}`, res.good ? '' : ` (needs ${pct(B.bar.goodPourAccuracy)})`, note),
    h('ul.small.lines', lines.map(l => h('li', `${l.text}: poured ${showIn(l.poured, o)}, target ${showIn(l.target, o)} (${pct(l.grade.acc)})${l.grade.perfect ? ' ✨' : ''}`)))),
  res.good ? 'good' : 'bad', 4500);
  if (res.calibratedNow) toast(`${RECIPES[res.rid].name}: ${r.machine ? `the ${MACHINES[res.rid].toLowerCase()} is calibrated (quality ${pct(r.quality)}) and running!` : `calibrated: a machine bought now would make drinks at ${pct(r.quality)} quality.`}`, 'good');
  if (res.kind === 'crisis' && res.good) toast(`Crisis resolved: ${CRISES[res.crisis].reward}`, 'good');
}

// Shift events from the live tick (main.js).
export function onShiftEvents(events) {
  for (const e of events) {
    if (e.type === 'arrive') sfx('arrive');
    else if (e.type === 'machine') sfx('machine');
    else if (e.type === 'walkout') { sfx('walkout'); toast(`${cap(e.order.who)} ${pick(REACTIONS.walkout)} Streak lost.`, 'bad'); }
    else if (e.type === 'end') {
      sfx('end');
      const m = e.summary;
      toast(h('div', h('b', 'Shift over. '), `${m.served} served (${m.byMachine} by machines), ${m.walkouts} walked out, ${m.sentBack} sent back. `,
        `Best streak ${m.best}. Earned ${cash(m.earned)}.`), 'good', 7000);
    }
  }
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
  else if (down && /^[1-9]$/.test(e.key) && G.s.shift) {
    const o = G.s.shift.seats[Number(e.key) - 1];
    if (o && handlerOf(G.s, o) === 'hand') { stopHold(); sel = o.id; act(() => {}); }
  }
}

function holdBtn(label, kind, cls = '') {
  const b = h('button.btn.hold' + (cls ? '.' + cls : ''), { type: 'button' }, label);
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startHold(kind); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stopHold);
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
}

// ---- views --------------------------------------------------------------------------------
function gauge(o) {
  const v = vesselOf(o), f = VOL_ML[v.unit], capU = v.ml / f;
  const layers = o.lines.map(l => h('div.layer', { style: { background: colour(l.ing) } }));
  const ticks = [];
  for (let k = 1; k * v.tick < capU - 1e-9; k++) {
    const u = Number((k * v.tick).toFixed(6)), major = Math.abs(u / v.major - Math.round(u / v.major)) < 1e-9;
    ticks.push(h('div.tick' + (major ? '.major' : ''), { style: { bottom: (u / capU * 100) + '%' } }, major ? h('span', fmt(u)) : null));
  }
  const el = h('div.gauge.glass.v-' + o.vessel, h('div.layers', layers), ticks);
  el.layers = layers;
  return el;
}

function pourArea(o) {
  const s = G.s, v = vesselOf(o);
  const crisis = o.kind === 'crisis' ? CRISES[o.crisis] : null;
  const title = crisis
    ? h('div.crisis', h('b', `⚠ Crisis: ${crisis.name}`), h('p.small', crisis.story(MACHINES[o.rid].toLowerCase())), h('p.small', h('b', 'Task: '), crisis.task))
    : h('div.who', h('span.dim', `${cap(o.who)} orders `), h('b', `${RECIPES[o.rid].icon} ${RECIPES[o.rid].name}`));
  const card = h('div.order-card',
    o.text ? h('div.order-text', o.text) : null,
    o.lines.map((l, i) => h('div.ing' + (i === o.cur ? '.cur' : i < o.cur ? '.done' : ''),
      h('span.swatch-dot', { style: { background: colour(l.ing) } }),
      `${i === o.cur ? '▶ ' : i < o.cur ? '✓ ' : '· '}${lineText(l)}`,
      i < o.cur ? h('span.small.dim', ` (${showIn(l.poured, o)})`) : null)),
    h('div.small.dim', `${cap(o.vessel)}: ${fmt(v.ml / VOL_ML[v.unit])} ${v.unit}, marked in ${v.unit}. Below ${pct(B.bar.goodPourAccuracy)} accuracy it's sent back.`));
  const missing = blockedBy(o);
  if (missing) {
    return [title, card, h('div.panel.warnbox', h('p', `Out of ${missing}.`),
      btn(`Buy ${B.stock[o.rid].pack} ${missing} · ${cash(B.stock[o.rid].cost)}`, () => act(st => buyStock(st, o.rid)), 'primary', { 'data-cost': B.stock[o.rid].cost }))];
  }
  const g = gauge(o), readout = h('div.readout'), total = h('div.small.dim');
  const pourBtn = holdBtn('POUR', 'pour', 'primary'), trickleBtn = holdBtn('TRICKLE', 'trickle');
  const now = h('b');
  live = () => {
    o.lines.forEach((x, i) => { g.layers[i].style.height = (x.poured / v.ml * 100) + '%'; });
    const l = o.lines[o.cur];
    readout.textContent = showIn(l.poured, o);
    readout.style.color = colour(l.ing);
    const sum = o.lines.reduce((a, x) => a + x.poured, 0);
    total.textContent = `In the ${o.vessel}: ${showIn(sum, o)}${sum >= v.ml - 0.05 ? ' (full to the brim)' : ''}`;
    pourBtn.classList.toggle('held', holding === 'pour');
    trickleBtn.classList.toggle('held', holding === 'trickle');
  };
  now.textContent = lineText(o.lines[o.cur]);
  live();
  const last = o.cur === o.lines.length - 1;
  return [title,
    h('div.pour', g,
      h('div.pour-side', card,
        h('div', h('span.small.dim', 'Now: '), now, ' ', unitsButton(o.units)),
        readout, total,
        h('div.row', pourBtn, trickleBtn),
        h('div.row', btn(last ? 'Serve (Enter)' : 'Next line (Enter)', nextLine, 'good'), btn('Empty this line (⌫)', emptyLine, 'small')),
        h('div.small.dim', 'Space: pour · Shift: trickle · Enter: next · 1–3: pick a customer.')))];
}

function seatCard(o, i) {
  const s = G.s;
  if (!o) return h('div.cust.empty', h('div.small.dim', `Seat ${i + 1}`), h('div.dim', s.shift && doorsOpen(s.shift) ? '…' : 'closed'));
  const mine = handlerOf(s, o) === 'hand';
  const bar = h('div.patience', h('i')), status = h('div.small');
  const el = h('button.cust' + (o.id === sel ? '.sel' : '') + (mine ? '' : '.machine'), {
    type: 'button', 'data-live': '1',
    on: { click: () => { if (mine) { stopHold(); sel = o.id; act(() => {}); } } },
  },
  h('div.small.dim', `${i + 1} · ${o.who}`),
  h('div', h('b', `${RECIPES[o.rid].icon} ${RECIPES[o.rid].name}`)),
  status, bar);
  el.live = () => {
    const left = Math.max(0, 1 - o.waited / o.patience);
    bar.firstChild.style.width = (left * 100).toFixed(1) + '%';
    bar.classList.toggle('low', left < 0.3);
    if (mine) status.textContent = !hasStock(s, o.rid) ? `⚠ out of ${stockItem(o.rid)}` : o.id === sel ? '▶ pouring' : 'yours';
    else {
      const p = Math.min(1, (s.shift.mprog[o.rid] ?? 0) / machineSecFor(s, o.rid));
      const first = !s.shift.seats.some(x => x && x !== o && x.rid === o.rid && handlerOf(s, x) === 'machine' && x.id < o.id);
      status.textContent = !hasStock(s, o.rid) ? `🤖 out of ${stockItem(o.rid)}` : first ? `🤖 ${MACHINES[o.rid].toLowerCase()} ${Math.round(p * 100)}%` : '🤖 queued';
    }
  };
  el.live();
  return el;
}

export function seatPanel() {
  live = null;
  const s = G.s, o = current();
  if (holding && holdOrder !== o) stopHold();
  if (s.shift) {
    const sh = s.shift;
    const clock = h('span.clock'), streak = h('span.streak'), earned = h('span.dim');
    const head = h('div.shift-head', { 'data-live': '1' }, h('b', '🍸 Shift'), clock, streak, earned);
    head.live = () => {
      clock.textContent = doorsOpen(sh) ? `doors close in ${Math.ceil(B.shift.sec - sh.t)} s` : 'last orders';
      streak.textContent = `streak ${sh.streak} · ×${streakMult(sh.streak).toFixed(1)}`;
      streak.classList.toggle('hot', sh.streak >= 5);
      earned.textContent = `earned ${cash(sh.earned)}`;
    };
    head.live();
    const counter = h('div.counter', sh.seats.map(seatCard));
    const body = o ? pourArea(o)
      : h('div.panel.empty.wait', h('p', sh.seats.some(Boolean) ? 'The machines are pouring. Nothing for you right now.' : doorsOpen(sh) ? 'Waiting for the next customer…' : 'Closing up…'));
    return [head, counter, h('div.pour-wrap', body)];
  }
  const head = h('h3', '🪑 The counter');
  if (o) return [head, h('div.pour-wrap', pourArea(o))];
  const L = s.lastShift;
  return [head, h('div.panel.open-bar',
    h('p', 'The bar is closed. Open it for a ', h('b', `${B.shift.sec}-second shift`), `: up to ${B.shift.seats} customers at a time, each with limited patience. `,
      'Drinks with a machine on the menu are poured by the machine; the rest are yours. Serve people in a row to build a streak that multiplies pay.'),
    btn('🍸 Open the bar', () => { act(st => startShift(st)); sfx('arrive'); }, 'primary big'),
    L ? h('p.small.dim', `Last shift: ${L.served} served (${L.byMachine} by machines), ${L.perfect} perfect, ${L.walkouts} walked out, best streak ${L.best}, earned ${cash(L.earned)}.`) : null,
    s.crisis ? h('p.small.warn', 'A crisis is waiting here once the shift is over.') : null)];
}
