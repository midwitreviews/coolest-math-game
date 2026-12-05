// The counter (DESIGN.md §7.6.1): open the bar for a shift, pick a customer, make their order.
// Outside shifts, the seat holds the crisis task, if any. Three stations, all hold-to-make:
//   pour    — fill a vessel line by line (markings in mL, cL or fl oz); stops at the brim
//   extrude — the snack extruder pushes a breadstick along a ruler in cm
//   press   — the pizza press grows a square pizza; its side doubles every so often, so holding too
//             long makes a tablecloth, then a carpet
import { B } from '../balance.js';
import { G } from '../game/context.js';
import { hasStock, stockItem, buyStock, serveCrisis, calibrated } from '../game/bar.js';
import { startShift, serveCustomer, seated, streakMult, doorsOpen } from '../game/shift.js';
import { gradeOrder, vesselOf, kindOf, inVessel, fmt, BASE } from '../game/orders.js';
import { RECIPES, COLOURS, CRISES, MACHINES, REACTIONS, STATIONS, PRESS_SIZES } from '../content/bar.js';
import { h, btn } from './dom.js';
import { unitsButton } from './units.js';
import { act, cash, toast } from './app.js';
import { sfx, sfxHold } from './sfx.js';
import { pct } from '../lib/format.js';

let holding = null, holdOrder = null, holdSound = null, raf = 0, lastT = 0, live = null, sel = null;
const DEC = { mL: 1, cL: 2, 'fl oz': 2, cm: 1 };
const LABELS = { pour: ['POUR', 'TRICKLE'], extrude: ['EXTRUDE', 'SLOW'], press: ['PRESS', 'NUDGE'] };
const colour = ing => COLOURS[ing] ?? '#9fd8ff';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const showIn = (base, o) => { const u = vesselOf(o).unit; return `${inVessel(base, o.vessel).toFixed(DEC[u] ?? 2)} ${u}`; };
const lineText = l => (l.shown ? `${l.shown} ${l.ing}` : l.ing);
const pressSays = side => [...PRESS_SIZES].reverse().find(([cm]) => side >= cm)?.[1] ?? null;

// The order being made: the selected customer during a shift, else the crisis task.
function current() {
  const s = G.s;
  if (s.shift) {
    const all = seated(s);
    if (!all.some(o => o.id === sel)) sel = all.sort((a, b) => a.id - b.id)[0]?.id ?? null;
    return all.find(o => o.id === sel) ?? null;
  }
  return s.seat.order;
}
const blockedBy = o => (o && o.kind !== 'crisis' && !hasStock(G.s, o.rid) ? stockItem(o.rid) : null);

export function seatSig() {
  const s = G.s, o = current();
  const seats = s.shift ? s.shift.seats.map(x => x && [x.id, hasStock(s, x.rid)]) : null;
  return JSON.stringify([seats, s.shift && doorsOpen(s.shift), o?.id ?? null, o?.cur ?? null, blockedBy(o), s.crisis, s.lastShift]);
}

// ---- making -------------------------------------------------------------------------------
// One step of holding a button: how the current line grows, by station.
function grow(o, mode, dt) {
  const v = vesselOf(o), l = o.lines[o.cur], slow = mode !== 'fast';
  if (v.kind === 'pour') {
    const below = o.lines.slice(0, o.cur).reduce((a, x) => a + x.poured, 0);
    l.poured = Math.min(v.max - below, l.poured + v.max / (slow ? B.bar.trickleSecToFill : B.bar.pourSecToFill) * dt);
    return (below + l.poured) / v.max;
  }
  if (v.kind === 'extrude') {
    l.poured = Math.min(v.hardMax, l.poured + v.max / (slow ? B.bar.extrudeTrickleSecToFill : B.bar.extrudeSecToFill) * dt);
    return l.poured / v.max;
  }
  const side0 = l.poured > 0 ? Math.sqrt(l.poured) : v.startSide;
  const side = Math.min(v.hardMax, side0 * Math.pow(2, dt / (slow ? B.bar.pressTrickleDoubleSec : B.bar.pressDoubleSec)));
  l.poured = side * side;
  return side / v.max;
}

function startHold(mode) {
  const o = current();
  if (!o || holding || blockedBy(o)) return;
  holding = mode; holdOrder = o; lastT = performance.now();
  holdSound = sfxHold(kindOf(o), mode);
  holdSound?.set(grow(o, mode, 0));
  const loop = t => {
    if (!holding) return;
    holdSound?.set(grow(o, mode, (t - lastT) / 1000));
    lastT = t; live?.();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  live?.();
}
function stopHold() { holding = null; holdOrder = null; holdSound?.stop(); holdSound = null; cancelAnimationFrame(raf); live?.(); }

function nextLine() {
  const o = current();
  if (!o || blockedBy(o)) return;
  stopHold();
  document.dispatchEvent(new Event('answer-submitted')); // clears the calculator
  if (o.cur < o.lines.length - 1) { o.cur++; act(() => {}); return; }
  const lines = o.lines.map(x => ({ text: lineText(x), target: x.target, poured: x.poured }));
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
  if (o) { o.lines[o.cur].poured = o.lines[o.cur].target; live?.(); }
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
  const big = kindOf(o) === 'press' ? pressSays(Math.max(...o.lines.map(l => Math.sqrt(l.poured)))) : null;
  const say = res.kind === 'drink'
    ? h('div.small', `${cap(o.who)}: `, big && !res.good ? `"${big}"` : pick(REACTIONS[!res.good ? 'bad' : res.perfect ? 'perfect' : 'good']))
    : null;
  toast(h('div.result-card', head, say,
    h('div.small', `Accuracy ${pct(res.accuracy)}`, res.good ? '' : ` (needs ${pct(B.bar.goodPourAccuracy)})`, note),
    h('ul.small.lines', lines.map(l => h('li', `${l.text}: made ${showIn(l.poured, o)}, target ${showIn(l.target, o)} (${pct(l.grade.acc)})${l.grade.perfect ? ' ✨' : ''}`)))),
  res.good ? 'good' : 'bad', 4500);
  if (res.calibratedNow) toast(`${RECIPES[res.rid].name}: ${r.machine ? `the ${MACHINES[res.rid].toLowerCase()} is calibrated (quality ${pct(r.quality)}) and running!` : `calibrated: a machine bought now would work at ${pct(r.quality)} quality.`}`, 'good');
  if (res.kind === 'crisis' && res.good) toast(`Crisis resolved: ${CRISES[res.crisis].reward}`, 'good');
}

// Shift events from the live tick (main.js).
export function onShiftEvents(events) {
  for (const e of events) {
    if (e.type === 'arrive') sfx('arrive');
    else if (e.type === 'walkout') { sfx('walkout'); toast(`${cap(e.order.who)} ${pick(REACTIONS.walkout)} Streak lost.`, 'bad'); }
    else if (e.type === 'end') {
      sfx('end');
      const m = e.summary;
      toast(h('div', h('b', 'Shift over. '), `${m.served} served (${m.perfect} perfect), ${m.walkouts} walked out, ${m.sentBack} sent back. `,
        `Best streak ${m.best}. Earned ${cash(m.earned)}.`), 'good', 7000);
    }
  }
}

export function seatKeys(e) {
  if (e.target.matches?.('input, textarea, select')) return;
  const down = e.type === 'keydown';
  if (e.code === 'Space' || e.key === 'Shift') {
    e.preventDefault();
    if (down && !e.repeat) startHold(e.code === 'Space' ? 'fast' : 'slow');
    else if (!down) stopHold();
  } else if (down && e.key === 'Enter' && !e.target.matches?.('button')) { e.preventDefault(); nextLine(); }
  else if (down && e.key === 'Backspace') { e.preventDefault(); emptyLine(); }
  else if (down && /^[1-9]$/.test(e.key) && G.s.shift) {
    const o = G.s.shift.seats[Number(e.key) - 1];
    if (o) { stopHold(); sel = o.id; act(() => {}); }
  }
}

function holdBtn(label, mode, cls = '') {
  const b = h('button.btn.hold' + (cls ? '.' + cls : ''), { type: 'button' }, label);
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startHold(mode); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stopHold);
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
}

// ---- stations -----------------------------------------------------------------------------
function ticks(v, along) {
  const out = [];
  for (let k = 1; k * v.tick < v.max / (v.kind === 'pour' ? BASE[v.unit] : 1) - 1e-9; k++) {
    const u = Number((k * v.tick).toFixed(6)), major = Math.abs(u / v.major - Math.round(u / v.major)) < 1e-9;
    const at = u / (v.kind === 'pour' ? v.max / BASE[v.unit] : v.max) * 100;
    out.push(h('div.tick' + (major ? '.major' : ''), { style: { [along]: at + '%' } }, major ? h('span', fmt(u)) : null));
  }
  return out;
}

// Each view returns { el, update(o) }.
function pourView(o) {
  const v = vesselOf(o);
  const layers = o.lines.map(l => h('div.layer', { style: { background: colour(l.ing) } }));
  const el = h('div.gauge.glass.v-' + o.vessel, h('div.layers', layers), ticks(v, 'bottom'));
  return { el, update: () => o.lines.forEach((x, i) => { layers[i].style.height = (x.poured / v.max * 100) + '%'; }) };
}
function extrudeView(o) {
  const v = vesselOf(o);
  const stick = h('div.stick', { style: { background: colour(o.lines[o.cur].ing) } });
  const off = h('div.small.warn.offnote');
  const el = h('div.extruder', h('div.nozzle', '⏵'), h('div.track', stick, h('div.ruler', ticks(v, 'left'))), off);
  return { el, update: () => {
    const len = o.lines[o.cur].poured;
    stick.style.width = Math.min(len / v.max, 1.08) * 100 + '%';
    off.textContent = len > v.max ? `It's off the end of the counter: ${fmt(Math.round(len))} cm and counting.` : '';
  } };
}
function pressView(o) {
  const v = vesselOf(o);
  const pizza = h('div.pizza'), board = h('div.board', ticks(v, 'left'));
  const frame = h('div.press-frame', board, pizza), say = h('div.small.warn.offnote');
  return { el: h('div.press', frame, say), update: () => {
    const p = o.lines[o.cur].poured, side = p > 0 ? Math.sqrt(p) : 0;
    const view = Math.max(v.max, side * 1.08); // zoom out once the pizza outgrows the board
    board.style.width = board.style.height = (v.max / view * 100) + '%';
    pizza.style.width = pizza.style.height = (side / view * 100) + '%';
    const tile = Math.max(3, 100 / Math.max(1, side / 8)); // a pepperoni every ~8 cm
    pizza.style.backgroundSize = `${tile}% ${tile}%`;
    say.textContent = pressSays(side) ?? '';
  } };
}
const VIEWS = { pour: pourView, extrude: extrudeView, press: pressView };

function stationNote(o) {
  const v = vesselOf(o), name = STATIONS[o.vessel];
  if (v.kind === 'pour') return `${cap(name)}: ${fmt(v.max / BASE[v.unit])} ${v.unit}, marked in ${v.unit}.`;
  if (v.kind === 'extrude') return `The ${name}'s ruler is marked in cm (${v.max} cm long).`;
  return `The ${name}'s ruler reads the pizza's side in cm. It grows faster the bigger it gets: let go in time.`;
}

function makeArea(o) {
  const v = vesselOf(o);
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
    h('div.small.dim', `${stationNote(o)} Below ${pct(B.bar.goodPourAccuracy)} accuracy it's sent back.`));
  const missing = blockedBy(o);
  if (missing) {
    return [title, card, h('div.panel.warnbox', h('p', `Out of ${missing}.`),
      btn(`Buy ${B.stock[o.rid].pack} ${missing} · ${cash(B.stock[o.rid].cost)}`, () => act(st => buyStock(st, o.rid)), 'primary', { 'data-cost': B.stock[o.rid].cost }))];
  }
  const view = VIEWS[v.kind](o), readout = h('div.readout'), total = h('div.small.dim');
  const [fast, slow] = LABELS[v.kind];
  const fastBtn = holdBtn(fast, 'fast', 'primary'), slowBtn = holdBtn(slow, 'slow');
  live = () => {
    view.update(o);
    const l = o.lines[o.cur];
    readout.textContent = showIn(l.poured, o);
    readout.style.color = colour(l.ing);
    if (v.kind === 'pour') {
      const sum = o.lines.reduce((a, x) => a + x.poured, 0);
      total.textContent = `In the ${STATIONS[o.vessel]}: ${showIn(sum, o)}${sum >= v.max - 0.05 ? ' (full to the brim)' : ''}`;
    } else total.textContent = v.kind === 'press' ? 'Side of the pizza' : 'Length of the breadstick';
    fastBtn.classList.toggle('held', holding === 'fast');
    slowBtn.classList.toggle('held', holding === 'slow');
  };
  live();
  const last = o.cur === o.lines.length - 1;
  const stack = v.kind === 'pour';
  const side = h('div.pour-side', card,
    h('div', h('span.small.dim', 'Now: '), h('b', lineText(o.lines[o.cur])), ' ', unitsButton(o.units)),
    readout, total,
    h('div.row', fastBtn, slowBtn),
    h('div.row', btn(last ? 'Serve (Enter)' : 'Next (Enter)', nextLine, 'good'), btn('Start over (⌫)', emptyLine, 'small')),
    h('div.small.dim', 'Space: fast · Shift: slow · Enter: next · 1–3: pick a customer.'));
  return [title, stack ? h('div.pour', view.el, side) : h('div.pour.wide', view.el, side)];
}

function seatCard(o, i) {
  const s = G.s;
  if (!o) return h('div.cust.empty', h('div.small.dim', `Seat ${i + 1}`), h('div.dim', s.shift && doorsOpen(s.shift) ? '…' : 'closed'));
  const bar = h('div.patience', h('i')), status = h('div.small');
  const el = h('button.cust' + (o.id === sel ? '.sel' : ''), {
    type: 'button', 'data-live': '1',
    on: { click: () => { stopHold(); sel = o.id; act(() => {}); } },
  },
  h('div.small.dim', `${i + 1} · ${o.who}`),
  h('div', h('b', `${RECIPES[o.rid].icon} ${RECIPES[o.rid].name}`)),
  status, bar);
  el.live = () => {
    const left = Math.max(0, 1 - o.waited / o.patience);
    bar.firstChild.style.width = (left * 100).toFixed(1) + '%';
    bar.classList.toggle('low', left < 0.3);
    status.textContent = !hasStock(s, o.rid) ? `⚠ out of ${stockItem(o.rid)}` : o.id === sel ? '▶ yours now' : 'waiting';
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
    const body = o ? makeArea(o) : h('div.panel.empty.wait', h('p', doorsOpen(sh) ? 'Waiting for the next customer…' : 'Closing up…'));
    return [head, counter, h('div.pour-wrap', body)];
  }
  const head = h('h3', '🪑 The counter');
  if (o) return [head, h('div.pour-wrap', makeArea(o))];
  const L = s.lastShift;
  return [head, h('div.panel.open-bar',
    h('p', 'The bar is closed. Open it for a ', h('b', `${B.shift.sec}-second shift`), `: up to ${B.shift.seats} customers at a time, each with limited patience. `,
      'Everything at the counter is made by hand; machines on the menu work while the bar is closed. Serve people in a row to build a streak that multiplies pay.'),
    btn('🍸 Open the bar', () => { act(st => startShift(st)); sfx('arrive'); }, 'primary big'),
    L ? h('p.small.dim', `Last shift: ${L.served} served, ${L.perfect} perfect, ${L.walkouts} walked out, best streak ${L.best}, earned ${cash(L.earned)}.`) : null,
    s.crisis ? h('p.small.warn', 'A crisis is waiting here once the shift is over.') : null)];
}
