// Bar tab (SPEC §3, §4): Seats (always full; serve any one, dismiss costs the streak), then Fixtures with
// the renovation strip, then the Menu. Taking an order swaps the Seats panel for the order in the same place
// (a shooter first asks for the layer order), and the seats come back once it's served; the result pops up.
import { sfx, holdSound, stopHoldSound } from '../audio.js';
import { h, mount, btn, bar } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import {
  barState, seatCount, streakCap, needs, canAccept, accept, dismiss, serve, lineText, itemLabel, menu, recipeUnlocked, snackUnlocked,
  newCustomer, tierDef, nextTier, fixtureGrade, fixtureEffect, fixtureCost, fixtureMaxed, canBuyFixture, buyFixture, renovationReady,
  canRenovate, renovate, quote, mastered, canMuscleMemory, muscleMemory, signatureLevel, nextSignature,
  priceOf, shortfall, buyShortfall, miseDrop, vesselDef, pouredValue, FIXTURE_IDS, tickBar, onRollAccel,
  orderable, orderLocks, extraProblem, gradeExtra,
} from '../systems/bar.js';
import { recipeTeaches, snackTeaches } from '../content/teaches.js';
import { rhoGml } from '../problems/bar-twists.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { gearBonus, recipeFill, recipeBonus, ch1TolMult } from '../systems/stats.js';
import { itemDef } from '../content/items.js';
import { RECIPES, LAYER_COLOURS, FIXTURES, TIER_NAMES, CUSTOMER_TYPES } from '../content/recipes.js';
import { fmtMoney, fmtNum, pct } from '../format.js';
import { roadmapStrip, newTag } from '../ui/widgets.js';
import { isNew, clearNew } from '../systems/roadmap.js';
import { openManualModal } from '../ui/boss.js';
import { unitsButton } from '../ui/units.js';
import { answerBox } from '../ui/problem.js';
import { gradeBadge, gradeName } from '../ui/grades.js';
import { toast, modal, tooltip } from '../ui/modal.js';

export function barTolMult(s) { return (1 + gearBonus(s, 'barTol')) * ch1TolMult(s); }
export function stars(fill) { const n = Math.round(fill * 5 - 1e-9); return '★'.repeat(n) + '☆'.repeat(5 - n); }
export function recipeStarsText(s, rid) {
  return `${stars(recipeFill(s, rid))} +${fmtNum(recipeBonus(s, rid), 2)} / ${B.recipes[rid].accel} m/s²`;
}
const cap = t => t[0].toUpperCase() + t.slice(1);
const fmtTip = x => (x < 10 ? `$${x.toFixed(2)}` : fmtMoney(x)); // small tips show cents
const colour = name => LAYER_COLOURS[name] ?? '#5ee8ff';
// The liquid's colour, lightened toward white just enough to read on the dark pour display (cold brew is nearly black).
function textColour(name) {
  const hex = colour(name), n = parseInt(hex.slice(1), 16);
  let [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, min = B.bar.readoutMinLum;
  if (lum < min) { const t = (min - lum) / (1 - lum); [r, g, b] = [r, g, b].map(c => Math.round(c + (255 - c) * t)); }
  return `rgb(${r},${g},${b})`;
}
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const targetMl = p => (p.unit === 'L' ? p.answer * 1000 : p.answer);
const fmtVessel = (ml, v) => (vesselDef(v).unit === 'L' ? `${(ml / 1000).toFixed(3)} L` : `${ml.toFixed(1)} mL`);
// What a customer wants, in words.
export function orderTitle(c) {
  if (c.kind === 'snack') return itemLabel('snack', c.id);
  const r = RECIPES[c.id];
  if (c.twist === 'round') return `${r.icon} Round of ${c.n} ${/(s|sh|ch|x)$/.test(r.name) ? r.name + 'es' : r.name + 's'}`;
  if (c.twist === 'shaken') return `${r.icon} ${r.name}, shaken`;
  if (c.tourist) return `${r.icon} ${r.name} in US units`;
  return `${r.icon} ${r.name}`;
}

export const barView = {
  render(root) {
    let result = null, holding = null, lastT = 0, holdStart = 0, raf = 0, miseMsg = null, seatPays = [];
    const body = h('div');
    const head = viewTitle('bar', '🍸 The Dive Bar', h('span.small.dim', 'Service · active job'));
    root.append(head, body);
    const st = () => barState(G.state);
    const order = () => st().order;

    // --- shared hold-to-pour / extrude loop ---
    function startHold(kind) {
      const o = order();
      if (!o || holding || (o.kind === 'drink' && o.stage !== 'pour')) return;
      holding = kind; holdStart = lastT = performance.now(); holdSound(kind);
      const loop = t => {
        if (!holding) return;
        const dt = (t - lastT) / 1000;
        if (o.kind === 'drink') {
          const v = vesselDef(o.vessel);
          const rate = holding === 'pour' ? v.pour : v.trickle;
          const l = o.lines[o.cur];
          const below = o.lines.slice(0, o.cur).reduce((a, x) => a + x.poured, 0);
          l.poured = Math.min(v.ml - below, l.poured + rate * dt); // stops at the brim
        } else {
          const v = B.extruder.startSpeed + B.extruder.accel * (t - holdStart) / 1000;
          o.length = Math.min(B.extruder.rulerMaxCm, o.length + v * dt);
        }
        lastT = t; updateLive();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop); updateHoldBtns();
    }
    function stopHold() { if (holding) stopHoldSound(); holding = null; cancelAnimationFrame(raf); updateHoldBtns(); }
    let holdBtns = [], live = null;
    function updateHoldBtns() { for (const [b, k] of holdBtns) b.classList.toggle('held', holding === k); }
    function holdBtn(label, kind, cls = '') {
      const b = h('button.btn.hold' + (cls ? '.' + cls : ''), label);
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startHold(kind); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stopHold);
      b.addEventListener('contextmenu', e => e.preventDefault());
      holdBtns.push([b, kind]);
      return b;
    }
    function updateLive() { live?.(); }

    // --- actions ---
    const commit = (...dirty) => { markDirty('inv', 'side', 'stats', ...dirty); save(); draw(); };
    function setLineProblem(o) { setProblem(o.kind === 'drink' ? (o.stage === 'pour' ? o.lines[o.cur].p : null) : o.problem); }
    function doAccept(i) {
      const o = accept(G.state, i, G.rng, now());
      if (!o) return;
      clearNew(G.state, `${o.kind === 'drink' ? 'recipe' : 'snack'}:${o.id}`);
      miseMsg = null;
      if (o.saved) toast(`The Press saved ${o.saved} produce.`, 'good');
      setLineProblem(o);
      commit();
    }
    function doDismiss(i) { dismiss(G.state, i, G.rng); commit(); }
    function doQuick(i) {
      const r = muscleMemory(G.state, i, G.rng);
      if (!r) return;
      toast(`⚡ Muscle Memory: ${RECIPES[r.id].name} for ${r.name}, ${fmtMoney(r.pay)}.`, 'good');
      commit();
    }
    function drop(name) {
      const r = miseDrop(G.state, name);
      miseMsg = r.ok ? null : r.msg;
      if (r.done) setLineProblem(order());
      save(); draw();
    }
    function nextLine() {
      const o = order(); if (!o || o.kind !== 'drink' || o.stage !== 'pour') return;
      stopHold();
      const l = o.lines[o.cur];
      l.grade = gradeMinigame(l.p, String(pouredValue(o, l)), barTolMult(G.state));
      recordSolve(G.state, l.p.type, l.grade.accuracy, (now() - o.startedAt) / 1000, now());
      o.cur++; o.startedAt = now();
      if (o.cur >= o.lines.length) {
        const q = o.lines.reduce((a, x) => a + x.grade.accuracy, 0) / o.lines.length;
        finish(q, o.lines.every(x => x.grade.perfect));
      } else { setProblem(o.lines[o.cur].p); save(); draw(); }
    }
    function extraScreen(o) {
      const p = o.extra.problem, receipt = p.type === 'receipt', T = B.bar.types[o.type ?? 'crew'];
      const box = answerBox(p, v => submitExtra(v), { label: receipt ? 'Hand over' : 'Answer', placeholder: receipt ? 'total, e.g. 125.4' : 'percent' });
      box.focus();
      return h('div.panel.orderpanel', h('h3', `${receipt ? '🧾 Receipt' : '⚖️ Precision Scale'} · ${orderTitle(o)} for ${o.name}`,
        h('span.note', receipt ? `right → pay ×${T.receiptPay ?? B.bar.receiptPay}` : `right → tip ×${B.bar.uncTipMult}`)),
        h('div.row.top', orderCard(o),
          h('div.col', { style: { flex: '1', minWidth: '260px' } },
            h('div.receipt-slip', h('div.small', p.prompt)), box,
            h('div.small.dim', receipt ? 'Sig figs count: type trailing zeros after the point if they belong (e.g. 120.0).' : 'Percent uncertainty = ± ÷ reading × 100. One significant figure is fine.'),
            h('div.row', btn('Skip (serve without the bonus)', () => submitExtra(null), 'small'),
              btn('📚 Manual', () => openManualModal(receipt ? 'receipt' : 'uncertainty'), 'small')))));
    }
    function serveSound(r) { sfx(r.perfect ? 'perfect' : r.quality >= B.bar.streakQuality ? 'good' : 'bad'); setTimeout(() => sfx('coin'), 180); }
    function serveSnack() {
      const o = order(); if (!o || o.kind !== 'snack') return;
      stopHold();
      const g = gradeMinigame(o.problem, String(o.length), ch1TolMult(G.state));
      recordSolve(G.state, 'unit-length', g.accuracy, (now() - o.startedAt) / 1000, now());
      o.grade = g;
      finish(g.accuracy, g.perfect);
    }
    function finish(quality, perfect) {
      const o = order();
      if (o.kind === 'drink' && (o.receipt || o.unc) && !o.extra) {
        const p = extraProblem(G.state, o, G.rng);
        if (p) { o.extra = { problem: p, quality, perfect }; o.stage = 'extra'; o.pouredAt = now(); setProblem(p); save(); draw(); return; }
      }
      result = serve(G.state, quality, perfect, G.rng, now());
      serveSound(result);
      serveNotice(result);
      setProblem(null);
      commit();
    }
    // The receipt or percent-uncertainty step (SPEC §4.2). Skipping serves without the bonus.
    function submitExtra(v) {
      const o = order(); if (!o?.extra) return;
      const ok = v != null && gradeExtra(o.extra.problem, v);
      result = serve(G.state, o.extra.quality, o.extra.perfect, G.rng, now(), { ok, given: v, problem: o.extra.problem });
      if (ok) sfx('receipt'); serveSound(result);
      serveNotice(result);
      setProblem(null);
      commit();
    }

    const typing = e => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable;
    const onKeyDown = e => {
      if (typing(e) || document.querySelector('.modal-back')) return;
      const o = order();
      if (!o) return;
      if (o.kind === 'drink') {
        if (o.stage !== 'pour') return;
        if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) startHold('pour'); }
        else if (e.key === 'Shift') { e.preventDefault(); if (!e.repeat) startHold('trickle'); }
        else if (e.key === 'Enter') { e.preventDefault(); nextLine(); }
        else if (e.key === 'Backspace') { e.preventDefault(); o.lines[o.cur].poured = 0; updateLive(); }
      } else {
        if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) startHold('extrude'); }
        else if (e.key === 'Enter') { e.preventDefault(); serveSnack(); }
        else if (e.key === 'Backspace') { e.preventDefault(); o.length = 0; updateLive(); }
      }
    };
    const onKeyUp = e => { if (e.code === 'Space' || e.key === 'Shift') stopHold(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // --- seats ---
    function streakBadge() {
      const b = st(), c = streakCap(G.state), roll = onRollAccel(G.state, now());
      return h('span.streak' + (b.streak > 1 ? '.on' : ''), { title: `Each serve at ${pct(B.bar.streakQuality)}+ quality adds ×${B.bar.streakStep} (cap ×${fmtNum(c, 3)}, raised by the Chalkboard). Dismissing a customer or a poor serve resets it. It multiplies money, XP and snack Mass.` },
        `🔥 Streak ×${b.streak.toFixed(2)}`, h('span.small.dim', ` / ×${fmtNum(c, 3)}`),
        roll > 0.0005 ? h('span.onroll', { title: `On a Roll: Accel from your streak, fading over ${B.bar.onRollFadeMin} min.` }, ` 🔥 On a Roll +${fmtNum(roll, 2)} m/s²`) : null);
    }
    function stockLine() {
      const s = G.state;
      const ids = Object.keys(s.inv).filter(id => s.inv[id] > 0 && ['produce', 'supply'].includes(itemDef(id).type)).sort();
      return h('div.stock.small', h('span.dim', 'Stock: '), ids.length ? ids.map(id => h('span.stockitem', { title: itemDef(id).name }, `${itemDef(id).icon}${s.inv[id]}`)) : h('span.dim', 'nothing yet'),
        h('span.dim', ' · 💧 water is free'));
    }
    function ingChips(c) {
      return needs(G.state, c).map(x => h('span.chip' + (x.have >= x.need ? '' : '.missing'), { title: x.have >= x.need ? `${x.have} in stock` : x.basic ? 'A basic: buy it right here' : 'Produce: grow it in Hydroponics' },
        `${itemDef(x.id).icon} ${itemDef(x.id).name}${x.need > 1 ? ' ×' + x.need : ''} (${x.have})`));
    }
    function seatCard(c, i) {
      const s = G.state;
      if (!c) return h('div.cust.empty', h('p.dim', 'Nobody here yet.'));
      const type = c.type ?? 'crew', T = CUSTOMER_TYPES[type];
      const q = quote(s, c);
      const payEl = h('div.pay');
      setPay(payEl, q);
      seatPays.push({ el: payEl, c });
      const nk = `${c.kind === 'drink' ? 'recipe' : 'snack'}:${c.id}`;
      const meta = [];
      if (T.note) meta.push(h('div.meta', T.note));
      if (c.kind === 'drink') {
        if (mastered(s, c.id)) meta.push(h('div.meta.stars', `${stars(1)} mastered${canMuscleMemory(s, i) ? ` · one-click at ${pct(B.bar.muscleMemoryPay)}` : ''}`));
        else meta.push(h('div.meta.stars', `${recipeStarsText(s, c.id)}${B.bar.types[type].stars > 1 ? ' · double ★ progress' : ''}`));
        if (c.receipt) meta.push(h('div.meta.amber', `🧾 Wants a receipt: total volume, right sig figs → pay ×${B.bar.types[type].receiptPay ?? B.bar.receiptPay}`));
        if (c.unc) meta.push(h('div.meta.amber', `⚖️ Will ask a mass line's % uncertainty → tip ×${B.bar.uncTipMult}`));
        const nx = nextSignature(s, c.id);
        if (nx) meta.push(h('div.meta.dim', `Signature: ${st().good[c.id] ?? 0}/${nx} good → price ×${B.bar.signatureMult}`));
      } else meta.push(h('div.meta.good', `+${fmtNum(B.snacks[c.id].mass, 2)} kg Mass at 100% (× streak)`));
      const sf = canAccept(s, i) ? null : shortfall(s, c);
      const busy = !!order();
      return h('div.cust' + (type === 'vip' ? '.hot' : ''), { 'data-seat': i },
        h('div.face', T.icon), h('div.who', cap(c.name)),
        h('span.cchip.c-' + type, type === 'table' ? `TABLE ×${c.n}` : T.name.toUpperCase()),
        h('div.order', orderTitle(c), isNew(s, nk) ? newTag() : null),
        payEl, meta, h('div.chips', ingChips(c)),
        h('div.act',
          canMuscleMemory(s, i) ? btn('⚡ Quick', () => doQuick(i), 'cyan', { title: `Muscle Memory: serve instantly at ${pct(B.bar.muscleMemoryPay)} pay, no XP`, 'data-quick': i }) : null,
          sf && sf.cost > 0 ? btn(`Buy ${fmtMoney(sf.cost)}`, () => { if (buyShortfall(s, c)) commit(); }, 'primary', { disabled: s.money < sf.cost, title: `Buy ${Object.entries(sf.items).map(([id, n]) => `${n} ${itemDef(id).name}`).join(', ')}`, 'data-buyfor': i }) : null,
          btn('Serve', () => doAccept(i), 'good', { disabled: !canAccept(s, i), title: busy ? 'Finish the open order first.' : !sf && !canAccept(s, i) ? 'Missing produce: grow it in Hydroponics.' : '', 'data-accept': i }),
          btn('✕', () => doDismiss(i), 'danger', { title: 'Dismiss: a new customer sits down, but your streak resets', 'data-dismiss': i })));
    }
    function seatsPanel() {
      const b = st();
      seatPays = [];
      return h('div.panel.seatspanel', h('h3', `Seats · ${seatCount(G.state)}`, h('span.note', 'serve any one · ✕ dismiss resets your streak')),
        h('div.row', streakBadge()), stockLine(),
        h('div.seats', b.seats.slice(0, seatCount(G.state)).map(seatCard)));
    }

    // --- the order: a shooter's layer order, then the pour ---
    function orderCard(o) {
      const vessel = vesselDef(o.vessel);
      const head = o.twist === 'round' ? `Round for a table of ${o.n}: pour each line for all ${o.n} into the pitcher (it reads L).`
        : o.twist === 'shaken' ? `Shaken: the finished drink is ${o.lines[0].p.params.V} ${o.lines[0].p.params.unit}, and shaking adds ${pct(B.bar.meltFrac)} meltwater.`
          : o.shooter ? 'Layered shooter: each layer by mass, densest at the bottom.'
            : o.tourist ? 'Earth tourist: US units, and they tip double.' : null;
      return h('div.order-card', h('div.small.dim', `${cap(o.name)} ordered:`), h('b', orderTitle(o)),
        head ? h('div.small', head) : null,
        o.lines.map((x, i) => h('div.ing' + (o.stage === 'pour' && i === o.cur ? '.cur' : (o.stage === 'pour' || o.stage === 'extra') && i < o.cur ? '.done' : ''),
          h('span.swatch-dot', { style: { background: colour(x.name) } }),
          `${o.stage === 'pour' ? (i === o.cur ? '▶ ' : i < o.cur ? '✓ ' : '· ') : o.stage === 'extra' ? '✓ ' : '· '}${lineText(x)}`,
          (o.stage === 'pour' || o.stage === 'extra') && i < o.cur ? h('span.small', ' (', h('b.lcdchip', { style: { color: textColour(x.name) } }, fmtVessel(x.poured, o.vessel)), `, ${pct(x.grade.accuracy)})`) : null)),
        h('div.small.dim', `Vessel: ${o.vessel} (${vessel.unit === 'L' ? `${vessel.ml / 1000} L` : `${vessel.ml} mL`}).`));
    }
    function bottleEl(b, o) {
      const used = o.dropped.includes(b.name);
      const el = h('div.bottle' + (used ? '.used' : ''), { draggable: used ? 'false' : 'true', 'data-bottle': b.name, title: o.shooter ? b.name : `${b.name}, ρ = ${b.rho} g/mL` },
        h('div.bottle-glass', h('i', { style: { background: colour(b.of ?? b.name) } })),
        h('div.bottle-name', b.name), o.shooter ? null : h('div.small.dim', `ρ ${b.rho} g/mL`));
      if (!used) {
        el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', b.name); el.classList.add('dragging'); });
        el.addEventListener('dragend', () => el.classList.remove('dragging'));
        el.addEventListener('click', () => drop(b.name));
      }
      return el;
    }
    function miseScreen(o) {
      const shaker = h('div.shaker.shotglass',
        h('div.shaker-title', 'Shot glass (bottom first)'),
        o.dropped.length ? h('ol.dropped', o.dropped.slice().reverse().map(n => h('li', h('span.swatch-dot', { style: { background: colour(n) } }), n)))
          : h('div.small.dim', 'Drag bottles here (or click them).'));
      shaker.addEventListener('dragover', e => { e.preventDefault(); shaker.classList.add('over'); });
      shaker.addEventListener('dragleave', () => shaker.classList.remove('over'));
      shaker.addEventListener('drop', e => { e.preventDefault(); shaker.classList.remove('over'); drop(e.dataTransfer.getData('text/plain')); });
      const need = new Set(o.lines.map(l => l.name)).size;
      return h('div.panel.orderpanel', h('h3', `Layer order · ${orderTitle(o)} for ${o.name}`, h('span.note', `${o.dropped.length}/${need} in`)),
        h('div.row.top', orderCard(o),
          h('div.col.misecol',
            h('p.small', 'Drop the layers in the order you will pour them: the first one is the bottom layer, so start with the densest. Compare the densities on the card, in the same units. Watch out for look-alikes on the shelf.'),
            h('div.bottles', o.shelf.map(b => bottleEl(b, o))),
            shaker,
            miseMsg ? h('div.result.bad.small', miseMsg) : null)));
    }
    function vesselGauge(o) {
      const v = vesselDef(o.vessel);
      const layers = o.lines.map((l, i) => h('div.layer', { style: { background: colour(l.name) }, 'data-i': i }));
      const ticks = [];
      for (let ml = v.tick; ml < v.ml; ml += v.tick) {
        const major = ml % v.major === 0;
        ticks.push(h('div.tick' + (major ? '.major' : ''), { style: { bottom: (ml / v.ml * 100) + '%' } }, major ? h('span', v.unit === 'L' ? (ml / 1000).toFixed(1) : ml) : null));
      }
      const el = h(`div.gauge.glass.v-${o.vessel}`, h('div.layers', layers), ticks);
      el.layers = layers;
      return el;
    }
    function pourScreen(o) {
      holdBtns = [];
      const v = vesselDef(o.vessel), l = o.lines[o.cur];
      const tc = textColour(l.name);
      const g = vesselGauge(o), readout = h('div.readout', { style: { color: tc, textShadow: `0 0 10px ${tc}` } }), total = h('div.small.dim');
      live = () => {
        o.lines.forEach((x, i) => { g.layers[i].style.height = (x.poured / v.ml * 100) + '%'; });
        readout.textContent = fmtVessel(o.lines[o.cur].poured, o.vessel);
        const sum = o.lines.reduce((a, x) => a + x.poured, 0);
        total.textContent = `${cap(o.vessel)}: ${fmtVessel(sum, o.vessel)} of ${fmtVessel(v.ml, o.vessel)}${sum >= v.ml - 0.05 ? ' (full to the brim)' : ''}`;
      };
      const rate = x => (v.unit === 'L' ? `${x / 1000} L/s` : `${x} mL/s`);
      return h('div.panel.orderpanel', h('h3', `Pouring · ${orderTitle(o)} for ${o.name}`, h('span.note', `line ${o.cur + 1} of ${o.lines.length}`)),
        h('div.row.top', g,
          h('div.col', { style: { flex: '1', minWidth: '260px' } }, orderCard(o),
            h('div.small.dim', `Now: ${lineText(l)}${o.twist === 'round' ? ` × ${o.n}` : ''}. The ${o.vessel} reads ${v.unit}; each line pours its own layer.`),
            readout, total,
            h('div.row', holdBtn(`POUR ${rate(v.pour)}`, 'pour', 'primary'), holdBtn(`TRICKLE ${rate(v.trickle)}`, 'trickle')),
            h('div.row', btn(o.cur === o.lines.length - 1 ? (o.twist === 'shaken' ? 'Shake & serve (Enter)' : 'Serve (Enter)') : 'Next line (Enter)', nextLine, 'good'),
              btn('Empty this layer (⌫)', () => { l.poured = 0; updateLive(); }, 'small'),
              btn('📚 Manual', () => openManualModal(l.p.type), 'small'), unitsButton(l.p)),
            h('div.small.dim', h('span.kbd', 'Space'), ' pour · ', h('span.kbd', 'Shift'), ' trickle · ', h('span.kbd', 'Enter'), ' next'))));
    }
    function extruderScreen(o) {
      holdBtns = [];
      const ticks = [];
      for (let c = 0; c <= B.extruder.rulerMaxCm; c += 5) ticks.push(h('div.rt', { style: { left: (c / B.extruder.rulerMaxCm * 100) + '%', height: c % 10 === 0 ? '14px' : '7px' } }, c % 10 === 0 ? h('span', c) : null));
      const snackEl = h('div.snack'), readEl = h('div.readout');
      live = () => { snackEl.style.width = (o.length / B.extruder.rulerMaxCm * 100) + '%'; readEl.textContent = `${o.length.toFixed(1)} cm`; };
      return h('div.panel.orderpanel', h('h3', `Kitchen · ${itemLabel('snack', o.id)} for ${o.name}`),
        h('div.order-card', h('div.small.dim', `${cap(o.name)} ordered:`), h('b', `a ${o.problem.display} ${itemLabel('snack', o.id)}`)),
        h('p.small.dim', 'The ruler is in centimetres. Extrusion speeds up the longer you hold.'),
        h('div.ruler', snackEl, ticks), readEl,
        h('div.row', holdBtn('EXTRUDE (hold)', 'extrude', 'primary'), btn('Serve (Enter)', serveSnack, 'good'), btn('Scrap & restart (⌫)', () => { o.length = 0; updateLive(); }, 'small'),
          btn('📚 Manual', () => openManualModal('unit-length'), 'small'), unitsButton(o.problem)),
        h('div.small.dim', h('span.kbd', 'Space'), ' extrude · ', h('span.kbd', 'Enter'), ' serve'));
    }
    // The serve result: a popup that fades on its own (hover keeps it), with the worked solutions one click away.
    function serveDetails(r) {
      const o = r.order;
      const rows = o.kind === 'drink'
        ? h('table.t', h('tr', h('th', 'Line'), h('th', 'Poured'), h('th', 'Correct'), h('th', 'Accuracy')),
          o.lines.map(x => h('tr', h('td', lineText(x)), h('td', fmtVessel(x.poured, o.vessel)), h('td', `${fmtNum(x.p.answer, 4)} ${x.p.unit}`),
            h('td', { cls: x.grade.perfect ? 'good' : x.grade.accuracy < 0.5 ? 'bad' : '' }, pct(x.grade.accuracy) + (x.grade.perfect ? ' ★' : '')))))
        : h('p', `Ordered ${o.problem.display} = ${fmtNum(o.problem.answer, 4)} cm. You made ${o.length.toFixed(1)} cm.`);
      const probs = o.kind === 'drink' ? [...o.lines.map(x => x.p), ...(r.extra ? [r.extra.problem] : [])] : [o.problem];
      modal(`${orderTitle(o)} for ${o.name}: ${pct(r.quality)}`, h('div', rows, mixNote(r),
        h('h3', 'Worked solutions'), probs.map(p => h('div', h('div.small.dim', p.prompt), h('ol.steps', p.steps.map(x => h('li', x)))))), [{ label: 'Close' }]);
    }
    function extraNote(x, type) {
      const p = x.problem, right = p.answerStr ?? `${fmtNum(p.answer, 3)}%`;
      if (p.type === 'receipt') return x.ok ? h('div.good', `🧾 Receipt right (${right} mL): pay ×${B.bar.types[type ?? 'crew'].receiptPay ?? B.bar.receiptPay}`)
        : h('div.bad', `🧾 Receipt: ${x.given == null ? 'skipped' : `you wrote ${x.given}`}; it's ${right} mL`);
      return x.ok ? h('div.good', `⚖️ Uncertainty right (${right}): tip ×${B.bar.uncTipMult}`) : h('div.bad', `⚖️ Uncertainty: ${x.given == null ? 'skipped' : `you said ${x.given}%`}; it's ${right}`);
    }
    function mixNote(r) {
      if (!r.mixed) return null;
      const o = r.order, i = o.lines.findIndex((l, k) => k > 0 && rhoGml(l.p.params) > rhoGml(o.lines[k - 1].p.params));
      const a = o.lines[i - 1], b = o.lines[i];
      return h('p.bad.small', `The layers mixed: ${b.name} (${fmtNum(rhoGml(b.p.params), 4)} g/mL) is denser than ${a.name} (${fmtNum(rhoGml(a.p.params), 4)} g/mL) below it, so it sank through. Quality ×${B.bar.shooterMixMult}.`);
    }
    function serveNotice(r) {
      const o = r.order;
      let host = document.getElementById('serve-notices');
      if (!host) { host = h('div#serve-notices', { 'aria-live': 'polite' }); document.body.appendChild(host); }
      while (host.children.length >= B.bar.noticeMax) host.firstChild.remove();
      const good = r.quality >= B.bar.streakQuality;
      const lines = [
        r.accelGain ? h('div.good', `+${fmtNum(r.accelGain, 2)} m/s² Accel · ${RECIPES[o.id].name} ${stars(recipeFill(G.state, o.id))}`) : null,
        r.signature ? h('div.amber', `Signature drink! ${r.signature} good serves: price ×${fmtNum(Math.pow(B.bar.signatureMult, signatureLevel(G.state, o.id)), 3)}`) : null,
        r.mass ? h('div.good', `+${fmtNum(r.mass, 2)} kg Mass for good`) : null,
        r.sheet ? h('div', 'They left you a 📝 Cheat Sheet') : null,
        r.extra ? extraNote(r.extra, r.type) : null,
        mixNote(r),
        good ? h('div.dim', `Streak ×${r.streak.toFixed(2)} · +${Math.round(r.xp)} XP`) : h('div.bad', `Below ${pct(B.bar.streakQuality)}: streak reset, no star progress`),
      ];
      let timer;
      const close = () => { clearTimeout(timer); el.classList.add('out'); setTimeout(() => el.remove(), reduced() ? 0 : 250); };
      const el = h('div.servenote' + (r.perfect ? '.perfect' : good ? '' : '.poor'),
        h('div.sn-head', h('b', `${orderTitle(o)} · ${pct(r.quality)}${r.perfect ? ' · PERFECT' : ''}`), btn('✕', close, 'small', { title: 'Dismiss' })),
        h('div.sn-money', h('span.sn-total', `+${fmtMoney(r.pay + r.tip)}`),
          h('span.sn-split', h('span', `drink ${fmtMoney(r.pay)}`), h('span.sn-tip', ` + tip ${fmtTip(r.tip)}`))),
        h('div.small.dim', `Tip: accuracy ${pct(r.tipAcc)} × speed ${pct(r.tipSpeed)} (${Math.round(r.sec)} s)`),
        lines, h('div.row', btn('Worked solutions', () => serveDetails(r), 'small')));
      const arm = () => { clearTimeout(timer); timer = setTimeout(close, B.bar.noticeMs); };
      el.addEventListener('mouseenter', () => clearTimeout(timer));
      el.addEventListener('mouseleave', arm);
      host.appendChild(el); arm();
    }

    // --- fixtures and the renovation ---
    function effectText(id, grade) {
      const e = fixtureEffect(G.state, id, grade);
      switch (id) {
        case 'glassware': return `drinks +${pct(e)}`;
        case 'tipjar': return `tips +${pct(e)}`;
        case 'neon': return `VIPs, tables, tourists ×${fmtNum(1 + e, 3)}`;
        case 'chalkboard': return `streak cap ×${fmtNum(B.bar.streakCapBase + e, 3)}`;
        case 'press': return `saves produce ${pct(e)}`;
        default: return '';
      }
    }
    // drink price and the best possible tip (perfect and fast) apart
    // Two fixed lines (drink, then tip) that never wrap, so a hover preview can't change the card's height.
    function setPay(el, q, q1 = null) {
      const part = (a, b, f) => (b == null || Math.abs(b - a) < 0.005 ? f(a) : `${f(a)} → ${f(b)}`);
      const drink = part(q.pay, q1?.pay, fmtMoney), tip = part(q.tip, q1?.tip, fmtTip);
      mount(el, h('div.p-drink' + (q1 && drink.includes('→') ? '.preview' : ''), drink),
        h('div.p-tip' + (q1 && tip.includes('→') ? '.preview' : ''), `+ up to ${tip} tip`));
      return drink.includes('→') || tip.includes('→');
    }
    function preview(fid) {
      const b = st();
      for (const { el, c } of seatPays) {
        const q0 = quote(G.state, c);
        if (!fid) { setPay(el, q0); continue; }
        b.fixtures[fid]++;
        const q1 = quote(G.state, c);
        b.fixtures[fid]--;
        setPay(el, q0, q1); // pay and tip apart, so a tip change in cents isn't lost in a rounded total
      }
    }
    function fixtureEl(id) {
      const s = G.state, F = FIXTURES[id], g = fixtureGrade(s, id), t = tierDef(s);
      const maxed = fixtureMaxed(s, id), cost = fixtureCost(s, id);
      const buy = btn(maxed ? `🔒 max for the ${TIER_NAMES[t.id]}` : fmtMoney(cost), () => { if (buyFixture(s, id)) { sfx('buy'); toast(`${F.name}: grade ${g + 1}.`, 'good'); commit(); } },
        maxed ? 'small' : 'primary', { disabled: maxed || !canBuyFixture(s, id), 'data-fixture': id,
          on: { mouseenter: () => preview(id), mouseleave: () => preview(null), focus: () => preview(id), blur: () => preview(null) } });
      return h('div.fx' + (maxed ? '.capped' : '') + `.fx-${id}`, { title: `${F.name}: ${F.does}.` },
        h('div.obj' + (id === 'neon' && g > 0 ? '.glow' : ''), F.icon), gradeName(g, F.name, 'div.nm'), gradeBadge(g, F.does),
        h('div.look', F.looks[g]),
        h('div.eff', h('b', effectText(id, g)), maxed ? h('div', `max for the ${TIER_NAMES[t.id]}`) : h('div', `→ ${effectText(id, g + 1)}`)),
        maxed ? null : h('div.nextlook', `next: ${F.looks[g + 1]}`),
        buy);
    }
    function fixturesPanel() {
      const s = G.state, t = tierDef(s), nt = nextTier(s);
      const done = FIXTURE_IDS.filter(f => fixtureMaxed(s, f)).length;
      const reno = nt ? h('div.reno', h('span.big', '🏗️'),
        h('div', h('b.renotitle', `Renovate: ${TIER_NAMES[nt.id]}`), h('div.pips', FIXTURE_IDS.map((f, i) => h('i' + (i < done ? '.on' : '')))),
          h('div.small.dim', 'all 5 fixtures at ', gradeBadge(t.maxGrade), ` · then +1 seat, every drink +${pct(nt.payMult / t.payMult - 1)}, grades up to `, gradeBadge(nt.maxGrade), ' open, and a new look')),
        btn(nt.later ? 'a later chapter' : fmtMoney(nt.cost), () => { if (renovate(s, G.rng)) { sfx('renovate'); toast(`Renovated: welcome to the ${TIER_NAMES[nt.id]}!`, 'good'); celebrate(); commit(); } },
          renovationReady(s) ? 'good' : 'small', { disabled: !canRenovate(s), 'data-renovate': 1, title: nt.later ? 'Not in the Chapter 1 demo' : '' })) : null;
      return h('div.panel.fixtures', h('h3', 'Fixtures', h('span.note', 'hover a price to preview pay on every seat')),
        h('div.counter', FIXTURE_IDS.map(fixtureEl)), reno);
    }
    function celebrate() {
      if (reduced()) return;
      root.classList.remove('renovated'); void root.offsetWidth; root.classList.add('renovated');
    }
    function menuPanel() {
      const s = G.state;
      const drinks = Object.keys(B.recipes).filter(r => recipeUnlocked(s, r));
      const snacks = Object.keys(B.snacks).filter(x => snackUnlocked(s, x));
      return h('div.panel.menupanel', h('h3', `Menu · ${drinks.length + snacks.length}`),
        h('p.small.dim', `Stars give Accel; ★5 is mastered (one-click serves for plain orders). Every ${B.bar.signatureAt.join(' / ')} good serves raise a recipe's price ×${B.bar.signatureMult}.`),
        h('p.small.dim', 'Hover a recipe to see what it teaches.'),
        h('table.t', drinks.map(r => menuRow('drink', r, h('td.small.stars', recipeStarsText(s, r)),
          h('td.small', fmtMoney(priceOf(s, 'drink', r))), h('td.small.dim', nextSignature(s, r) ? `${st().good[r] ?? 0}/${nextSignature(s, r)} to the next signature` : 'top signature'))),
        snacks.map(x => menuRow('snack', x, h('td.small.good', `+${B.snacks[x].mass} kg`), h('td.small', fmtMoney(B.snacks[x].price)), h('td')))));
    }
    // A menu row: dimmed with what's missing while customers can't order it yet; hover shows the concept it teaches.
    function menuRow(kind, id, ...cells) {
      const s = G.state, can = orderable(s, kind, id), locks = can ? [] : orderLocks(s, kind, id);
      const T = kind === 'drink' ? recipeTeaches(id) : snackTeaches(id);
      const row = h('tr.menurow' + (can ? '' : '.waiting'),
        h('td', itemLabel(kind, id), isNew(s, (kind === 'drink' ? 'recipe:' : 'snack:') + id) ? newTag() : null,
          locks.length ? h('div.small.dim', `not ordered yet · ${locks.join(' · ')}`) : null), ...cells);
      tooltip(row, () => [h('b', itemLabel(kind, id)), h('div.small.dim', `OpenStax §${T.section}`), h('div', T.text),
        locks.length ? h('div.small.bad', `Customers won't order it until you can get: ${locks.join(', ')}`) : null]);
      return row;
    }

    let sig = '';
    const signature = () => JSON.stringify(st().seats.map(c => c ? c.id + c.name : '-')) + '|' + !!order() + '|' + seatCount(G.state) + '|' + Math.floor(G.state.money);
    function draw() {
      live = null;
      const o = order(), s = G.state, t = tierDef(s);
      sig = signature();
      head.firstChild.textContent = `🍸 The ${TIER_NAMES[t.id]}`;
      for (const x of B.barTiers) root.classList.toggle(`bar-tier-${x.id}`, x === t);
      root.classList.add('barview');
      const main = o ? (o.kind === 'snack' ? extruderScreen(o) : o.stage === 'mise' ? miseScreen(o) : o.stage === 'extra' ? extraScreen(o) : pourScreen(o)) : seatsPanel();
      mount(body, roadmapStrip('bar'), main, fixturesPanel(), menuPanel());
      updateLive();
    }
    tickBar(G.state, G.rng);
    const o0 = order();
    if (o0) setLineProblem(o0);
    draw();
    return {
      tick() { if (!order() && signature() !== sig) draw(); },
      refresh() { if (!order()) draw(); },
      destroy() { stopHold(); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); save(); },
      autoplay() {
        const s = G.state, b = st();
        if (!order()) {
          tickBar(s, G.rng);
          let i = b.seats.findIndex(c => c);
          if (i < 0) { i = 0; b.seats[0] = newCustomer(s, G.rng); }
          for (const x of needs(s, b.seats[i])) if (x.have < x.need) s.inv[x.id] = x.need; // smoke test: stock what's missing
          doAccept(i);
        }
        const o = order();
        if (o.kind === 'drink') {
          if (o.stage === 'mise') {
            const names = [...new Set(o.lines.map(l => l.name))];
            if (o.shooter) names.sort((a, c) => rhoGml(o.lines.find(l => l.name === c).p.params) - rhoGml(o.lines.find(l => l.name === a).p.params));
            for (const n of names) miseDrop(s, n);
          }
          while (order() && order().stage === 'pour') { o.lines[o.cur].poured = targetMl(o.lines[o.cur].p); nextLine(); }
          if (order()?.stage === 'extra') { const p = order().extra.problem; submitExtra(p.answerStr ?? String(p.answer)); }
        } else { o.length = o.problem.answer; serveSnack(); }
        return result;
      },
    };
  },
};
