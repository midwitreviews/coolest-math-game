// Shipping Desk (SPEC §4.3): contracts, the customs form (Fermi), imports and gear rolls.
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { parseNumber } from '../systems/grading.js';
import { fmtNum, fmtTime } from '../format.js';
import { roadmapStrip, newTag } from '../ui/widgets.js';
import { answerBox } from '../ui/problem.js';
import { maybeConcept } from '../ui/concept.js';
import { jobLevel } from '../systems/jobs.js';
import { available } from '../systems/storage.js';
import { isNew, clearNew } from '../systems/roadmap.js';
import { shipState, slotCount, openOutposts, canShip, ship, pin, starsFor } from '../systems/shipping.js';
import { gearStars } from '../systems/stats.js';
import { toast } from '../ui/modal.js';

const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const chip = (id, n, have) => h('span.chip' + (have === undefined || have >= n ? '' : '.missing'), `${itemDef(id).icon} ${n} ${itemDef(id).name}${have === undefined ? '' : ` (${have})`}`);
const UPG = { shelving: n => `🗄️ Shelving +${n} (+${n * B.storage.shelvingStep} to every shelf)`, hold: n => `📦 Cargo hold +${n * B.shipping.holdUpgrade}` };

export const shippingView = {
  render(root) {
    let open = null, result = null, shownAt = 0; // open: slot index whose customs form is showing
    const body = h('div');
    root.append(viewTitle('shipping', '🚚 Shipping Desk', h('span.small.dim', 'Supply · fermi')), body);
    function startShip(i) {
      open = i; result = null; shownAt = now();
      setProblem(shipState(G.state).slots[i].problem); draw();
    }
    function submit(v) {
      const g = parseNumber(v);
      if (!(g > 0)) { toast('Estimates must be positive.', 'bad'); return; }
      const c = shipState(G.state).slots[open];
      const r = ship(G.state, open, g, G.rng, now(), (now() - shownAt) / 1000);
      if (!r) return;
      clearNew(G.state, 'outpost:' + c.outpost);
      result = r; open = null; setProblem(null);
      markDirty('inv', 'stats', 'side'); save(); draw();
      maybeConcept('shipping');
    }
    function contractCard(c, i) {
      const s = G.state, sh = shipState(s);
      if (!c) {
        const at = sh.nextAt[i];
        return h('div.seat.empty', h('b', `Slot ${i + 1}`), h('p.small.dim', at ? ['Next contract in ', h('span', { 'data-eta': i }, fmtTime(at - now())), '.'] : 'Waiting for an outpost with something you can supply.'));
      }
      const o = B.outposts[c.outpost];
      const ok = canShip(s, c);
      const offers = [...Object.entries(c.offers).map(([id, n]) => chip(id, n)), ...Object.entries(c.upgrades).map(([u, n]) => h('span.chip', UPG[u](n)))];
      return h('div.seat.contract', h('b', `${o.name}${c.rush ? ' ⏱️ RUSH' : ''}`), isNew(s, 'outpost:' + c.outpost) ? newTag() : null,
        c.rush ? h('div.small.bad', ['Rush: imports ×', B.shipping.rushMult, ', expires in ', h('span', { 'data-rush': i }, fmtTime(c.expiresAt - now()))]) : null,
        h('div.small', 'Wants:'), h('div.chips', Object.entries(c.wants).map(([id, n]) => chip(id, n, available(s, id)))),
        h('div.small', 'Offers:'), h('div.chips', offers),
        h('div.small.dim', `★★★ customs form: imports ×${B.shipping.stars[0].mult} + a gear roll (${o.gear.map(g => itemDef(g).name).join(', ')}).`),
        h('div.row', btn('Ship', () => startShip(i), 'primary', { disabled: !ok || open !== null, title: ok ? '' : 'You need everything it wants (shelf or hold).', 'data-ship': i }),
          jobLevel(s, 'shipping') >= B.shipping.standingLevel ? btn(sh.pinned === i ? '📌 Standing order' : 'Pin as standing order', () => { pin(s, i); save(); draw(); }, 'small') : null));
    }
    function customsForm(i) {
      const c = shipState(G.state).slots[i], o = B.outposts[c.outpost];
      const ab = answerBox(c.problem, submit, { label: 'File form', placeholder: 'estimate' });
      setTimeout(() => ab.focus?.(), 0);
      return h('div.panel', h('h3', `📝 Customs form: ${o.name}`),
        h('p.small.dim', `Score = |log₁₀(guess / reference)|: ≤${B.shipping.stars[0].max} ★★★ (imports ×${B.shipping.stars[0].mult} + gear roll) · ≤${B.shipping.stars[1].max} ★★ (×${B.shipping.stars[1].mult}, ${B.shipping.stars[1].gear * 100}% gear roll) · ≤${B.shipping.stars[2].max} ★ (×${B.shipping.stars[2].mult}) · worse: ×1. The goods go either way.`),
        h('div.prompt', c.problem.prompt), ab, h('div.row', btn('Cancel', () => { open = null; setProblem(null); draw(); }, 'small')));
    }
    function resultPanel(r) {
      const lines = r.got.map(g => `${itemDef(g.id).icon} ${g.n} ${itemDef(g.id).name}${g.hold ? ` (${g.hold} to the hold)` : ''}${g.compost ? ` (${g.compost} composted)` : ''}`)
        .concat(Object.entries(r.upgrades).map(([u, n]) => UPG[u](n)))
        .concat(r.gear.map(g => g.dup ? (g.maxed ? `${itemDef(g.id).icon} ${itemDef(g.id).name} (already ★${B.gear.maxStars})` : `${itemDef(g.id).icon} ${itemDef(g.id).name} ★${g.stars}!`) : `🎁 ${itemDef(g.id).icon} ${itemDef(g.id).name}!`));
      return h('div.result.' + (r.stars ? 'good' : 'bad'), h('div.big.stars', stars(r.stars)),
        h('div', `You said ${fmtNum(r.guess, 3)}, reference ${fmtNum(r.problem.answer, 3)} ${r.problem.unit} (off by ×${fmtNum(Math.pow(10, r.score), 3)}). Imports ×${fmtNum(r.mult, 3)}. +${r.xp} Shipping XP.`),
        h('ul', lines.map(x => h('li', x))),
        h('details', h('summary.small', 'Worked estimate'), h('div.small.dim', r.problem.prompt), h('ol.steps', r.problem.steps.map(x => h('li', x)))));
    }
    function draw() {
      const s = G.state, sh = shipState(s), n = slotCount(s);
      const outs = openOutposts(s);
      mount(body, roadmapStrip('shipping'),
        result ? resultPanel(result) : null,
        open !== null && sh.slots[open] ? customsForm(open) : null,
        h('div.panel', h('h3', `📜 Contracts (${n} slot${n > 1 ? 's' : ''})`),
          h('p.small.dim', `Ship surplus produce for imports. An empty slot gets a contract every ${fmtNum(B.shipping.refreshMin * (jobLevel(s, 'shipping') >= B.shipping.fasterLevel ? B.shipping.fasterMult : 1), 2)} min, also while you're away.`),
          h('div.seats', sh.slots.slice(0, n).map(contractCard))),
        h('div.panel', h('h3', '🛰️ Outposts'), h('ul', outs.map(id => h('li', h('b', B.outposts[id].name), isNew(s, 'outpost:' + id) ? newTag() : null,
          h('span.small.dim', ` wants ${B.outposts[id].wants.map(w => itemDef(w).icon).join(' ')} · offers ${[...new Set(B.outposts[id].offers.map(x => x.id ? itemDef(x.id).icon : x.bundle ? Object.keys(x.bundle).map(b => itemDef(b).icon).join('') : x.upgrade === 'shelving' ? '🗄️' : '📦'))].join(' ')} · gear: ${B.outposts[id].gear.map(g => `${itemDef(g).icon} ${itemDef(g).name}${(s.inv[g] || Object.values(s.equip).includes(g)) ? ` ★${gearStars(s, g)}` : ''}`).join(', ')}`))))));
    }
    let sig = '';
    const signature = () => { const sh = shipState(G.state); return sh.slots.map(c => c ? c.at + (canShip(G.state, c) ? 'y' : 'n') : '-').join(',') + slotCount(G.state); };
    draw(); sig = signature();
    return {
      tick() {
        if (signature() !== sig) { sig = signature(); if (open === null) draw(); return; }
        const sh = shipState(G.state);
        for (const el of body.querySelectorAll('[data-eta]')) el.textContent = fmtTime(sh.nextAt[+el.dataset.eta] - now());
        for (const el of body.querySelectorAll('[data-rush]')) el.textContent = fmtTime(sh.slots[+el.dataset.rush]?.expiresAt - now());
      },
      refresh() { if (open === null) draw(); },
      autoplay() {
        const s = G.state, sh = shipState(s);
        let i = sh.slots.findIndex(c => canShip(s, c));
        if (i < 0) { // smoke test: stock the first contract's wants in the hold
          i = sh.slots.findIndex(Boolean); if (i < 0) return false;
          for (const [id, n] of Object.entries(sh.slots[i].wants)) s.storage.hold[id] = (s.storage.hold[id] ?? 0) + n;
        }
        startShip(i); submit(String(sh.slots[i].problem.answer));
        return !!result && result.stars === 3;
      },
    };
  },
};
