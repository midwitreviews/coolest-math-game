// Bar tab (SPEC §4.1): seats with customers, the ingredient shelf, the layered pour for drinks and the
// extruder for snacks. Bar and Kitchen are one job. Open orders live in the save until served.
import { h, mount, btn, bar } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { barState, seatCount, streakCap, needs, canAccept, accept, turnAway, serve, lineText, itemLabel, menu, recipeUnlocked, snackUnlocked, newCustomer } from '../systems/bar.js';
import { shelfCap, holdTotal, holdCap, isShelfItem } from '../systems/storage.js';
import { gradeMinigame } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { ch1TolMult } from '../systems/modifiers.js';
import { gearBonus, recipeFill, recipeBonus } from '../systems/stats.js';
import { itemDef } from '../content/items.js';
import { RECIPES, LAYER_COLOURS } from '../content/recipes.js';
import { fmtMoney, fmtNum, pct } from '../format.js';
import { roadmapStrip, newTag } from '../ui/widgets.js';
import { isNew, clearNew } from '../systems/roadmap.js';
import { maybeConcept } from '../ui/concept.js';
import { openManualModal } from '../ui/boss.js';
import { unitsButton } from '../ui/units.js';

export function barTolMult(s) { return (1 + gearBonus(s, 'barTol')) * ch1TolMult(s); }
export function stars(fill) { const n = Math.round(fill * 5 - 1e-9); return '★'.repeat(n) + '☆'.repeat(5 - n); }
export function recipeStarsText(s, rid) {
  return `${stars(recipeFill(s, rid))} +${fmtNum(recipeBonus(s, rid), 2)} / ${B.recipes[rid].accel} m/s²`;
}
const cap = t => t[0].toUpperCase() + t.slice(1);

export const barView = {
  render(root) {
    let result = null, holding = null, lastT = 0, holdStart = 0, raf = 0;
    const body = h('div');
    root.append(viewTitle('bar', '🍸 Bar', h('span.small.dim', 'Service · unit-volume, density, unit-length')), body);
    const st = () => barState(G.state);
    const order = () => st().order;

    // --- shared hold-to-pour / extrude loop ---
    function startHold(kind) {
      const o = order();
      if (!o || holding) return;
      holding = kind; holdStart = lastT = performance.now();
      const loop = t => {
        if (!holding) return;
        const dt = (t - lastT) / 1000;
        if (o.kind === 'drink') {
          const rate = holding === 'pour' ? B.bar.pourRate : B.bar.trickleRate;
          const l = o.lines[o.cur];
          const below = o.lines.slice(0, o.cur).reduce((a, x) => a + x.poured, 0);
          l.poured = Math.min(B.bar.glassMl - below, l.poured + rate * dt); // stops at the brim
        } else {
          const v = B.extruder.startSpeed + B.extruder.accel * (t - holdStart) / 1000;
          o.length = Math.min(B.extruder.rulerMaxCm, o.length + v * dt);
        }
        lastT = t; updateLive();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop); updateHoldBtns();
    }
    function stopHold() { holding = null; cancelAnimationFrame(raf); updateHoldBtns(); }
    let holdBtns = [], live = null;
    function updateHoldBtns() { for (const [b, k] of holdBtns) b.classList.toggle('held', holding === k); }
    function holdBtn(label, kind) {
      const b = h('button.btn.hold', label);
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startHold(kind); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stopHold);
      b.addEventListener('contextmenu', e => e.preventDefault());
      holdBtns.push([b, kind]);
      return b;
    }
    function updateLive() { live?.(); }

    // --- actions ---
    function doAccept(i) {
      const o = accept(G.state, i, G.rng, now());
      if (!o) return;
      clearNew(G.state, `${o.kind === 'drink' ? 'recipe' : 'snack'}:${o.id}`);
      result = null;
      setProblem(o.kind === 'drink' ? o.lines[0].p : o.problem);
      markDirty('inv', 'side'); save(); draw();
    }
    function doTurnAway(i) { turnAway(G.state, i, now()); markDirty('side'); save(); draw(); }
    function nextLine() {
      const o = order(); if (!o || o.kind !== 'drink') return;
      stopHold();
      const l = o.lines[o.cur];
      l.grade = gradeMinigame(l.p, String(l.poured), barTolMult(G.state));
      recordSolve(G.state, l.p.type, l.grade.accuracy, (now() - o.startedAt) / 1000, now());
      o.cur++; o.startedAt = now();
      if (o.cur >= o.lines.length) {
        const q = o.lines.reduce((a, x) => a + x.grade.accuracy, 0) / o.lines.length;
        finish(q, o.lines.every(x => x.grade.perfect));
      } else { setProblem(o.lines[o.cur].p); save(); draw(); }
    }
    function serveSnack() {
      const o = order(); if (!o || o.kind !== 'snack') return;
      stopHold();
      const g = gradeMinigame(o.problem, String(o.length), ch1TolMult(G.state));
      recordSolve(G.state, 'unit-length', g.accuracy, (now() - o.startedAt) / 1000, now());
      o.grade = g;
      finish(g.accuracy, g.perfect);
    }
    function finish(quality, perfect) {
      result = serve(G.state, quality, perfect, G.rng, now());
      setProblem(null);
      markDirty('inv', 'stats', 'side'); save(); draw();
      maybeConcept('bar');
    }

    const typing = e => ['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable;
    const onKeyDown = e => {
      if (typing(e) || document.querySelector('.modal-back')) return;
      const o = order();
      if (!o) return;
      if (o.kind === 'drink') {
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

    // --- pieces ---
    function streakBadge() {
      const b = st(), c = streakCap(G.state);
      return h('span.streak' + (b.streak > 1 ? '.on' : ''), { title: `Each serve at ${pct(B.bar.streakQuality)}+ quality adds ×${B.bar.streakStep} (cap ×${c}). Turning a customer away or a poor serve resets it. It multiplies money, XP and snack Mass.` },
        `🔥 Streak ×${b.streak.toFixed(2)}`, h('span.small.dim', ` / ×${c}`));
    }
    function shelfPanel() {
      const s = G.state;
      const ids = Object.keys(s.inv).filter(id => s.inv[id] > 0 && isShelfItem(id));
      const ht = holdTotal(s), hc = holdCap(s);
      return h('div.panel.shelf', h('h3', '🗄️ Ingredient shelf'),
        ids.length ? h('div.shelf-grid', ids.sort().map(id => {
          const d = itemDef(id), n = s.inv[id], c = shelfCap(s, id);
          return h('div.shelf-item', { title: `${d.name}: ${n} / ${c} on the shelf` }, h('span.shelf-ic', d.icon), h('span.small', d.name),
            bar(n / c, `${n}/${c}`, n >= c ? 'full' : 'xp'));
        })) : h('p.small.dim', 'Empty. Grow produce in Hydroponics and buy supplies at Cargo.'),
        h('p.small.dim', '💧 Station Water: free and unlimited. ', `Cargo hold: ${ht}/${hc} (surplus produce, for export).`));
    }
    function ingChips(c) {
      return needs(G.state, c).map(x => h('span.chip' + (x.have >= x.need ? '' : '.missing'), `${itemDef(x.id).icon} ${itemDef(x.id).name}${x.need > 1 ? ' ×' + x.need : ''} (${x.have})`))
        .concat(B[c.kind === 'drink' ? 'recipes' : 'snacks'][c.id].ingredients.includes('water') ? [h('span.chip', '💧 water (free)')] : []);
    }
    function seatCard(c, i) {
      if (!c) return h('div.seat.empty', h('b', `Seat ${i + 1}`), h('p.small.dim', `Empty. Someone sits down every ~${B.bar.arrivalSec} s.`));
      const s = G.state;
      const tags = [c.tourist ? h('span.tag.tourist', '🌍 Earth tourist: US units, tips ×2') : null, c.regular ? h('span.tag', '⭐ Regular: tips ×2') : null];
      const extra = c.kind === 'drink' ? h('div.small.stars', recipeStarsText(s, c.id))
        : h('div.small.good', `+${fmtNum(B.snacks[c.id].mass, 2)} kg Mass at 100% (× streak)`);
      const busy = !!order();
      const nk = `${c.kind === 'drink' ? 'recipe' : 'snack'}:${c.id}`;
      return h('div.seat', h('b', `Seat ${i + 1}: ${cap(c.name)}`), h('div.want', `wants a ${itemLabel(c.kind, c.id)} `, isNew(s, nk) ? newTag() : null), extra, ...tags,
        h('div.chips', ingChips(c)),
        h('div.row', btn('Accept', () => doAccept(i), 'primary', { disabled: !canAccept(s, i), title: busy ? 'Finish the open order first.' : '', 'data-accept': i }),
          btn('Turn away', () => doTurnAway(i), 'small danger', { 'data-turnaway': i, title: 'Resets your streak' })));
    }
    function seatsPanel() {
      const b = st();
      return h('div.panel', h('div.row', h('h3', '🛎️ Customers'), streakBadge()),
        h('div.seats', b.seats.slice(0, seatCount(G.state)).map(seatCard)));
    }
    function menuPanel() {
      const s = G.state;
      const drinks = Object.keys(B.recipes).filter(r => recipeUnlocked(s, r));
      const snacks = Object.keys(B.snacks).filter(x => snackUnlocked(s, x));
      const m = menu(s);
      return h('details.panel', h('summary', h('b', `📜 Menu (${drinks.length + snacks.length})`)),
        h('p.small.dim', 'Customers order evenly from what you can serve. Filled recipes still pay; unfilled ones are where Accel is.'),
        h('table.t', drinks.map(r => h('tr', h('td', itemLabel('drink', r), isNew(s, 'recipe:' + r) ? newTag() : null), h('td.small.stars', recipeStarsText(s, r)), h('td.small', fmtMoney(B.recipes[r].price)),
          h('td.small.dim', m.drinks.includes(r) ? '' : B.recipes[r].rare ? 'needs its rare ingredient' : 'opens with the Shipping Desk'))),
          snacks.map(x => h('tr', h('td', itemLabel('snack', x), isNew(s, 'snack:' + x) ? newTag() : null), h('td.small.good', `+${B.snacks[x].mass} kg`), h('td.small', fmtMoney(B.snacks[x].price)), h('td')))));
    }
    function glass(o) {
      const layers = o.lines.map((l, i) => h('div.layer', { style: { background: LAYER_COLOURS[l.name] ?? '#5ee8ff' }, 'data-i': i }));
      const ticks = [];
      for (let ml = 10; ml < B.bar.glassMl; ml += 10) {
        const major = ml % 50 === 0;
        ticks.push(h('div.tick' + (major ? '.major' : ''), { style: { bottom: (ml / B.bar.glassMl * 100) + '%' } }, major ? h('span', ml) : null));
      }
      const el = h('div.gauge.glass', h('div.layers', layers), ticks);
      el.layers = layers;
      return el;
    }
    function pourScreen(o) {
      holdBtns = [];
      const l = o.lines[o.cur];
      const g = glass(o), readout = h('div.readout'), total = h('div.small.dim');
      live = () => {
        o.lines.forEach((x, i) => { g.layers[i].style.height = (x.poured / B.bar.glassMl * 100) + '%'; });
        readout.textContent = `${o.lines[o.cur].poured.toFixed(1)} mL`;
        const sum = o.lines.reduce((a, x) => a + x.poured, 0);
        total.textContent = `Glass: ${sum.toFixed(0)} / ${B.bar.glassMl} mL${sum >= B.bar.glassMl - 0.05 ? ' (full to the brim)' : ''}`;
      };
      const card = h('div.order-card', h('div.small.dim', `${cap(o.name)} ordered:`), h('b', itemLabel('drink', o.id)),
        o.tourist ? h('div.small', '🌍 Earth tourist (US units)') : null,
        o.lines.map((x, i) => h('div.ing' + (i === o.cur ? '.cur' : i < o.cur ? '.done' : ''),
          h('span.swatch-dot', { style: { background: LAYER_COLOURS[x.name] ?? '#5ee8ff' } }), `${i === o.cur ? '▶ ' : i < o.cur ? '✓ ' : '· '}${lineText(x)}`,
          i < o.cur ? h('span.small', ` — ${x.poured.toFixed(1)} mL (${pct(x.grade.accuracy)})`) : null)));
      return h('div.panel', h('div.row', { style: { alignItems: 'flex-start', gap: '20px' } }, g,
        h('div.col', { style: { flex: '1', minWidth: '240px' } }, card,
          h('div.small.dim', `Line ${o.cur + 1} of ${o.lines.length}: ${lineText(l)}. The glass reads mL; each line pours its own layer.`),
          readout, total,
          h('div.row', holdBtn(`POUR ${B.bar.pourRate} mL/s`, 'pour'), holdBtn(`TRICKLE ${B.bar.trickleRate} mL/s`, 'trickle')),
          h('div.row', btn(o.cur === o.lines.length - 1 ? 'Serve (Enter)' : 'Next line (Enter)', nextLine, 'good'),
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
      return h('div.panel', h('div.order-card', h('div.small.dim', `${cap(o.name)} ordered:`), h('b', `a ${o.problem.display} ${itemLabel('snack', o.id)}`)),
        h('p.small.dim', 'The ruler is in centimetres. Extrusion speeds up the longer you hold.'),
        h('div.ruler', snackEl, ticks), readEl,
        h('div.row', holdBtn('EXTRUDE (hold)', 'extrude'), btn('Serve (Enter)', serveSnack, 'good'), btn('Scrap & restart (⌫)', () => { o.length = 0; updateLive(); }, 'small'),
          btn('📚 Manual', () => openManualModal('unit-length'), 'small'), unitsButton(o.problem)),
        h('div.small.dim', h('span.kbd', 'Space'), ' extrude · ', h('span.kbd', 'Enter'), ' serve'));
    }
    function resultPanel() {
      const r = result, o = r.order;
      const rows = o.kind === 'drink'
        ? h('table.t', h('tr', h('th', 'Line'), h('th', 'Poured'), h('th', 'Correct'), h('th', 'Accuracy')),
          o.lines.map(x => h('tr', h('td', lineText(x)), h('td', `${x.poured.toFixed(1)} mL`), h('td', `${fmtNum(x.p.answer, 4)} mL`),
            h('td', { cls: x.grade.perfect ? 'good' : x.grade.accuracy < 0.5 ? 'bad' : '' }, pct(x.grade.accuracy) + (x.grade.perfect ? ' ★' : '')))))
        : h('p', `Ordered ${o.problem.display} = ${fmtNum(o.problem.answer, 4)} cm. You made ${o.length.toFixed(1)} cm.`);
      const probs = o.kind === 'drink' ? o.lines.map(x => x.p) : [o.problem];
      return h('div.panel.result-panel', h('h3', `${itemLabel(o.kind, o.id)} for ${o.name}: ${pct(r.quality)}${r.perfect ? ' — PERFECT!' : ''}`), rows,
        h('p', `Paid ${fmtMoney(r.pay)}${r.tip ? ` + tip ${fmtMoney(r.tip)}` : ''}${r.streakUsed > 1 ? ` (streak ×${r.streakUsed.toFixed(2)})` : ''}. +${Math.round(r.xp)} Bar XP.`,
          r.accelGain ? h('b.good', ` +${fmtNum(r.accelGain, 2)} m/s² Accel (${RECIPES[o.id].name} ${stars(recipeFill(G.state, o.id))}).`) : null,
          o.kind === 'drink' && !r.accelGain && r.quality >= B.bar.streakQuality ? h('span.dim', ` ${RECIPES[o.id].name} is already full.`) : null,
          r.mass ? h('b.good', ` +${fmtNum(r.mass, 2)} kg Mass for good.`) : null,
          r.sheet ? ' They also left you a 📝 Cheat Sheet.' : '',
          r.quality < B.bar.streakQuality ? h('span.bad', ` Below ${pct(B.bar.streakQuality)}: no recipe progress, streak reset.`) : h('span', ` Streak now ×${r.streak.toFixed(2)}.`)),
        h('details', h('summary.small', 'Worked solutions'), probs.map(p => h('div', h('div.small.dim', p.prompt), h('ol.steps', p.steps.map(x => h('li', x)))))),
        h('div.row', btn('OK', () => { result = null; draw(); }, 'small')));
    }
    let sig = '';
    const signature = () => JSON.stringify(st().seats.map(c => c ? c.id + c.name : '-')) + '|' + !!order() + '|' + seatCount(G.state);
    function draw() {
      live = null;
      const o = order();
      sig = signature();
      if (o) mount(body, roadmapStrip('bar'), o.kind === 'drink' ? pourScreen(o) : extruderScreen(o), shelfPanel());
      else mount(body, roadmapStrip('bar'), result ? resultPanel() : null, seatsPanel(), shelfPanel(), menuPanel());
      updateLive();
    }
    const o0 = order();
    if (o0) setProblem(o0.kind === 'drink' ? o0.lines[o0.cur].p : o0.problem);
    draw();
    return {
      tick() { if (!order() && signature() !== sig) draw(); },
      refresh() { if (!order()) draw(); },
      destroy() { stopHold(); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); save(); },
      autoplay() {
        const s = G.state, b = st();
        if (!order()) {
          let i = b.seats.findIndex(c => c);
          if (i < 0) { i = 0; b.seats[0] = newCustomer(s, G.rng); } // smoke test: don't wait for an arrival
          for (const x of needs(s, b.seats[i])) if (x.have < x.need) s.inv[x.id] = x.need; // smoke test: stock what's missing
          doAccept(i);
        }
        const o = order();
        if (o.kind === 'drink') while (order()) { o.lines[o.cur].poured = o.lines[o.cur].p.answer; nextLine(); }
        else { o.length = o.problem.answer; serveSnack(); }
        return result;
      },
    };
  },
};
