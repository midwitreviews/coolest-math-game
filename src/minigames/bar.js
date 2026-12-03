// Bar minigame (SPEC §4.1): random orders in mixed units, hold-to-pour into an mL gauge.
// Drinks are served to the customer (paid in $), never stored in the inventory.
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, pending, clearPending } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { makeOrder, ingText, recordServed, tierWeights, tierUnlocked, tierLockText } from '../systems/bar.js';
import { add, addMoney } from '../systems/inventory.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { addXp } from '../systems/jobs.js';
import { manualMult, ch1TolMult } from '../systems/modifiers.js';
import { gearBonus } from '../systems/stats.js';
import { conceptBuff } from '../systems/buffs.js';
import { fmtMoney, fmtNum, pct } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { maybeConcept } from '../ui/concept.js';
import { emit } from '../events.js';
import { openManualModal } from '../ui/boss.js';
import { unitsButton } from '../ui/units.js';

export function barTolMult(s) { return (1 + gearBonus(s, 'barTol')) * ch1TolMult(s); }

export const barView = {
  render(root) {
    // The order (and pour progress) lives in the save until served, so a reload can't reroll it.
    let order = null, result = null, holding = null, lastT = 0, raf = 0;
    const body = h('div');
    root.append(viewTitle('bar', '🍸 Bar', h('span.small.dim', 'Service · unit-volume, density')), body);

    function load() {
      order = pending('bar', () => ({ ...makeOrder(G.state, G.rng), cur: 0, startedAt: now() }));
      setProblem(order.ings[order.cur]?.p ?? null);
    }
    function nextIngredient() {
      const it = order.ings[order.cur];
      it.secs = (now() - order.startedAt) / 1000;
      it.grade = gradeMinigame(it.p, String(it.poured), barTolMult(G.state));
      recordSolve(G.state, it.p.type, it.grade.accuracy, it.secs, now());
      order.cur++; order.startedAt = now();
      if (order.cur >= order.ings.length) finish();
      else { setProblem(order.ings[order.cur].p); save(); draw(); }
    }
    function finish() {
      const s = G.state, t = B.bar.tiers[order.tier];
      const quality = order.ings.reduce((a, o) => a + o.grade.accuracy, 0) / order.ings.length;
      const perfect = order.ings.every(o => o.grade.perfect);
      const mm = manualMult(s, 'unit-volume');
      const boost = 1 + conceptBuff(s, 'bar', now());
      const pay = t.price * quality * mm.reward * boost;
      const tip = quality >= B.bar.tipQuality ? t.price * B.bar.tipFrac * mm.reward * boost : 0;
      addMoney(s, pay + tip);
      addXp(s, 'bar', Math.round(t.xp * quality * mm.xp));
      recordServed(s, order.tier, quality);
      s.stats.drinks = (s.stats.drinks ?? 0) + 1;
      let jigger = false, sheet = false;
      if (perfect && G.rng.chance(B.bar.goldenJiggerChance)) { add(s, 'golden_jigger', 1); jigger = true; }
      if (perfect && G.rng.chance(B.bar.cheatSheetTipChance)) { add(s, 'cheat_sheet', 1); sheet = true; emit('drop', `${order.customer[0].toUpperCase() + order.customer.slice(1)} tipped you a 📝 Cheat Sheet.`); }
      result = { quality, perfect, pay, tip, jigger, sheet, order };
      clearPending('bar'); order = null; setProblem(null);
      markDirty('inv', 'stats', 'side'); save(); draw();
      maybeConcept('bar');
    }
    // --- pouring ---
    function startHold(kind) {
      if (!order || holding) return;
      holding = kind; lastT = performance.now();
      const loop = t => {
        if (!holding) return;
        const rate = holding === 'pour' ? B.bar.pourRate : B.bar.trickleRate;
        const it = order.ings[order.cur];
        it.poured = Math.min(B.bar.gaugeMaxML, it.poured + rate * (t - lastT) / 1000);
        lastT = t; updateGauge();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop); updateHoldBtns();
    }
    function stopHold() { holding = null; cancelAnimationFrame(raf); updateHoldBtns(); }
    let gaugeFill, readout, pourBtn, trickleBtn;
    function updateGauge() {
      if (!gaugeFill || !order) return;
      const it = order.ings[order.cur];
      gaugeFill.style.height = (it.poured / B.bar.gaugeMaxML * 100) + '%';
      readout.textContent = `${it.poured.toFixed(1)} mL`;
    }
    function updateHoldBtns() { pourBtn?.classList.toggle('held', holding === 'pour'); trickleBtn?.classList.toggle('held', holding === 'trickle'); }
    function holdBtn(label, kind) {
      const b = h('button.btn.hold', label);
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startHold(kind); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stopHold);
      b.addEventListener('contextmenu', e => e.preventDefault());
      return b;
    }
    const typing = e => ['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable;
    const onKeyDown = e => {
      if (typing(e) || document.querySelector('.modal-back')) return;
      if (!order) { if (e.key === 'Enter' && result) { e.preventDefault(); nextOrder(); } return; }
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) startHold('pour'); }
      else if (e.key === 'Shift') { e.preventDefault(); if (!e.repeat) startHold('trickle'); }
      else if (e.key === 'Enter') { e.preventDefault(); stopHold(); nextIngredient(); }
      else if (e.key === 'Backspace') { e.preventDefault(); order.ings[order.cur].poured = 0; updateGauge(); }
    };
    const onKeyUp = e => { if (e.code === 'Space' || e.key === 'Shift') stopHold(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function gauge() {
      const ticks = [];
      for (let ml = 10; ml < B.bar.gaugeMaxML; ml += 10) {
        const major = ml % 50 === 0;
        ticks.push(h('div.tick' + (major ? '.major' : ''), { style: { bottom: (ml / B.bar.gaugeMaxML * 100) + '%' } }, major ? h('span', ml) : null));
      }
      gaugeFill = h('div.fill');
      return h('div.gauge', gaugeFill, ticks);
    }
    function nextOrder() { result = null; load(); draw(); }
    function pourScreen() {
      const it = order.ings[order.cur];
      readout = h('div.readout');
      pourBtn = holdBtn(`POUR ${B.bar.pourRate} mL/s`, 'pour'); trickleBtn = holdBtn(`TRICKLE ${B.bar.trickleRate} mL/s`, 'trickle');
      const card = h('div.order-card', h('div.small.dim', `Order from ${order.customer}:`), h('b', order.name),
        order.ings.map((o, i) => h('div.ing' + (i === order.cur ? '.cur' : i < order.cur ? '.done' : ''), `${i === order.cur ? '▶ ' : i < order.cur ? '✓ ' : '· '}${ingText(o)}`,
          i < order.cur ? h('span.small', ` — poured ${o.poured.toFixed(1)} mL (${pct(o.grade.accuracy)})`) : null)));
      return h('div.panel', h('div.row', { style: { alignItems: 'flex-start', gap: '20px' } },
        gauge(),
        h('div.col', { style: { flex: '1', minWidth: '240px' } }, card,
          h('div.small.dim', `Ingredient ${order.cur + 1} of ${order.ings.length}: ${ingText(it)}. The gauge reads mL.`),
          readout,
          h('div.row', pourBtn, trickleBtn),
          h('div.row', btn(order.cur === order.ings.length - 1 ? 'Serve (Enter)' : 'Next ingredient (Enter)', () => { stopHold(); nextIngredient(); }, 'good'),
            btn('Empty (⌫)', () => { it.poured = 0; updateGauge(); }, 'small'),
            btn('📚 Manual', () => openManualModal(it.p.type), 'small'), unitsButton(it.p)),
          h('div.small.dim', h('span.kbd', 'Space'), ' pour · ', h('span.kbd', 'Shift'), ' trickle · ', h('span.kbd', 'Enter'), ' next'))));
    }
    function resultScreen() {
      const r = result, o = r.order;
      return h('div.panel', h('h3', `${o.name} for ${o.customer}: quality ${pct(r.quality)}${r.perfect ? ' — PERFECT!' : ''}`),
        h('table.t', h('tr', h('th', 'Ingredient'), h('th', 'Poured'), h('th', 'Correct'), h('th', 'Accuracy')),
          o.ings.map(x => h('tr', h('td', ingText(x)), h('td', `${x.poured.toFixed(1)} mL`), h('td', `${fmtNum(x.p.answer, 4)} mL`),
            h('td', { cls: x.grade.perfect ? 'good' : x.grade.accuracy < 0.5 ? 'bad' : '' }, pct(x.grade.accuracy) + (x.grade.perfect ? ' ★' : ''))))),
        h('p', `Paid ${fmtMoney(r.pay)}${r.tip ? ` + tip ${fmtMoney(r.tip)}` : ''}.`, r.sheet ? ' They also left you a 📝 Cheat Sheet.' : '',
          r.jigger ? h('b.rare', ' GOLDEN JIGGER!') : null),
        h('details', h('summary.small', 'Worked solutions'), o.ings.map(x => h('div', h('div.small.dim', x.p.prompt), h('ol.steps', x.p.steps.map(st => h('li', st)))))),
        h('div.row', btn('Next customer (Enter)', nextOrder, 'primary')));
    }
    function ordersInfo() {
      const s = G.state, ws = tierWeights(s), tot = ws.reduce((a, b) => a + b, 0);
      return h('details.panel', h('summary', h('b', 'Order mix')),
        h('p.small.dim', 'Customers order at random. As you serve a kind of order well, harder orders come in more often.'),
        h('table.t', h('tr', h('th', 'Tier'), h('th', 'Ingredients'), h('th', 'Pays'), h('th', 'Chance')),
          B.bar.tiers.map((t, i) => h('tr', { cls: tierUnlocked(s, i) ? '' : 'faint' }, h('td', String(i + 1)),
            h('td.small', `${t.ings[0] === t.ings[1] ? t.ings[0] : t.ings.join('–')}${t.dense[1] ? `, ${t.dense[0] === t.dense[1] ? t.dense[0] : t.dense.join('–')} by mass` : ''}`),
            h('td.small', fmtMoney(t.price)), h('td.small', tierUnlocked(s, i) ? pct(ws[i] / tot) : tierLockText(s, i))))));
    }
    function draw() {
      gaugeFill = null;
      if (order) { mount(body, pourScreen(), ordersInfo(), masteryPanel(['unit-volume', 'density'], 'bar')); updateGauge(); }
      else mount(body, resultScreen(), ordersInfo(), masteryPanel(['unit-volume', 'density'], 'bar'));
    }
    load(); draw();
    return {
      destroy() { stopHold(); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); save(); },
      autoplay() {
        if (!order) nextOrder();
        while (order) { order.ings[order.cur].poured = order.ings[order.cur].p.answer; nextIngredient(); }
        return result;
      },
    };
  },
};
