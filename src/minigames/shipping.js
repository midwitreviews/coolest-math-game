// Shipping Desk (SPEC §6): the order board → a customs form (an estimate) → crates you open here; the Dock's fixtures and
// tiers; what each outpost's crates can hold.
import { sfx } from '../audio.js';
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { DOCK_FIXTURES, DOCK_TIER_NAMES, CRATE_LOOK, RARITY_NAMES } from '../content/dock.js';
import { parseNumber } from '../systems/grading.js';
import { fmtNum, fmtTime, fmtMoney, pct } from '../format.js';
import { roadmapStrip, newTag } from '../ui/widgets.js';
import { answerBox } from '../ui/problem.js';
import { available } from '../systems/storage.js';
import { isNew, clearNew } from '../systems/roadmap.js';
import {
  shipState, slotCount, openOutposts, canShip, ship, dismissOrder, starsFor, openCrate, chooseGear, owns, gearOdds, scanner,
  dockTier, nextDockTier, dockGrade, dockEffect, dockCost, dockMaxed, canBuyDock, buyDock, dockRenovationReady, canDockRenovate, dockRenovate,
  DOCK_FIXTURE_IDS, strainBump, pityAt,
} from '../systems/shipping.js';
import { gearStars } from '../systems/stats.js';
import { toast, modal } from '../ui/modal.js';
import { gradeBadge, gradeName } from '../ui/grades.js';

const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const chip = (id, n, have) => h('span.chip' + (have === undefined || have >= n ? '' : '.missing'), `${itemDef(id).icon} ${n} ${itemDef(id).name}${have === undefined ? '' : ` (${have})`}`);
const bandText = kind => (kind === 'fermi' ? B.shipping.fermiStars : B.shipping.oomStars).filter(b => b.stars > 0)
  .map(b => `${starStr(b.stars)} within ×${fmtNum(Math.pow(10, b.max), 2)}`).join(' · ');
const gearName = (s, id) => `${itemDef(id).icon} ${itemDef(id).name}${owns(s, id) ? ` ★${gearStars(s, id)}` : ''}`;

export const shippingView = {
  render(root) {
    let open = null, shownAt = 0, last = null; // open: slot index whose customs form is showing
    const body = h('div');
    root.classList.add('shipview');
    root.append(viewTitle('shipping', '🚚 Shipping Desk', h('span.small.dim', 'Supply · estimates')), body);
    const commit = () => { markDirty('inv', 'stats', 'side'); save(); draw(); };
    function startShip(i) { open = i; shownAt = now(); setProblem(shipState(G.state).slots[i].problem); draw(); }
    function submit(v) {
      const g = parseNumber(v);
      if (!(g > 0)) { toast('Estimates must be positive.', 'bad'); return; }
      const c = shipState(G.state).slots[open];
      const r = ship(G.state, open, g, G.rng, now(), (now() - shownAt) / 1000);
      if (!r) return;
      clearNew(G.state, 'outpost:' + c.outpost);
      last = r; open = null; setProblem(null);
      toast(`${starStr(r.stars)} · a ${CRATE_LOOK[r.crate.tier].name}${r.bumped ? ' (your bred crop lifted it!)' : ''}`, r.stars >= 2 ? 'good' : '');
      commit();
    }

    // --- crate opening: shake, rarity flash, contents (two picks with a top-grade Scanner) ---
    function opening(res) {
      const s = G.state, look = CRATE_LOOK[res.tier];
      const best = [...(res.got ? [res.got.id] : res.options), ...res.extra.map(x => x.id)].map(id => itemDef(id).rarity ?? 'common')
        .reduce((a, r) => (B.rarities.indexOf(r) > B.rarities.indexOf(a) ? r : a), 'common');
      const box = h(`div.crateopen.t-${res.tier}`, h('div.crate-icon.shake', look.icon), h('div.small.dim', `${look.name} from ${B.outposts[res.outpost].name}`));
      const contents = h('div.cratecontents');
      box.append(contents);
      const goods = h('div.chips', Object.entries(res.imports).map(([id, n]) => chip(id, n)), chip('scrap', res.scrap),
        res.seed ? chip('seed_mutant_starfruit', 1) : null, res.sheet ? chip('cheat_sheet', 1) : null);
      const gearCard = (got) => h(`div.gearpop.r-${itemDef(got.id).rarity ?? 'common'}`,
        h('div.big', itemDef(got.id).icon), h('b', itemDef(got.id).name), h('div.small', RARITY_NAMES[itemDef(got.id).rarity ?? 'common']),
        h('div.small', got.dup ? (got.maxed ? `already ★${B.gear.maxStars}` : `duplicate: ★${got.stars}`) : 'NEW'), h('div.small.dim', itemDef(got.id).desc ?? (itemDef(got.id).massPct ? `+${pct(itemDef(got.id).massPct)} Mass` : '')));
      const reveal = () => {
        sfx('crate', ['common', 'uncommon', 'rare', 'legendary'].indexOf(best));
        box.querySelector('.crate-icon').classList.remove('shake');
        box.classList.add('flash', `r-${best}`);
        mount(contents,
          res.got ? gearCard(res.got) : h('div', h('p', 'The Scanner found two items. Take one:'), h('div.row.picks', res.options.map((id, k) => h(`div.gearpop.r-${itemDef(id).rarity ?? 'common'}`,
            h('div.big', itemDef(id).icon), h('b', itemDef(id).name), h('div.small', `${RARITY_NAMES[itemDef(id).rarity ?? 'common']}${owns(s, id) ? ` · you have ★${gearStars(s, id)}` : ' · NEW'}`),
            btn('Take it', () => { const r = chooseGear(G.state, k); toast(`${itemDef(r.got.id).icon} ${itemDef(r.got.id).name}${r.got.dup ? ` ★${r.got.stars}` : ' (new)'}`, 'good'); m.close(); commit(); }, 'primary small', { 'data-pick': k }))))),
          res.extra.length ? h('div', h('div.small.dim', 'Lucky Dice:'), h('div.row', res.extra.map(gearCard))) : null,
          res.pity ? h('div.small.amber', 'Pity: a new item, guaranteed.') : null, goods);
      };
      const m = modal(`Opening a ${look.name}`, box, res.got ? [{ label: 'Nice' }] : [], { locked: !res.got, onClose: () => commit() });
      if (reduced()) reveal(); else { sfx('rattle'); setTimeout(() => sfx('rattle'), 450); setTimeout(reveal, 900); }
    }
    function doOpen() {
      const sh = shipState(G.state);
      const res = sh.opening ?? openCrate(G.state, G.rng);
      if (res) opening(res);
    }

    // --- panels ---
    function cratesPanel() {
      const sh = shipState(G.state);
      if (!sh.crates.length && !sh.opening && !last) return null;
      return h('div.panel.crates', h('h3', `Crates · ${sh.crates.length}`, h('span.note', `a new item at least every ${pityAt(G.state)} crates`)),
        h('div.crate-row', sh.crates.map(c => h(`div.crate.t-${c.tier}`, { title: `${CRATE_LOOK[c.tier].name} from ${B.outposts[c.outpost].name}` }, CRATE_LOOK[c.tier].icon, h('span', starStr(CRATE_LOOK[c.tier].stars)))),
          sh.crates.length || sh.opening ? btn(sh.opening ? 'Choose your item' : '📦 Open a crate', doOpen, 'good', { 'data-open': 1 }) : null),
        last ? h('div.small', `Last form: ${starStr(last.stars)} · you said ${fmtNum(last.guess, 3)} ${last.problem.unit}, reference ${fmtNum(last.problem.answer, 3)} (×${fmtNum(Math.pow(10, last.score), 3)} off) `,
          btn('Worked solution', () => modal('Worked solution', h('div', h('p', last.problem.prompt), h('ol.steps', last.problem.steps.map(x => h('li', x)))), [{ label: 'Close' }]), 'small')) : null);
    }
    function orderCard(c, i) {
      const s = G.state, sh = shipState(s);
      if (!c) {
        const until = sh.blockedUntil[i] ?? 0;
        return h('div.order.empty', h('b', `Slot ${i + 1}`), until > now() ? h('div.small.dim', 'Next order in ', h('span', { 'data-block': i }, fmtTime(until - now()))) : h('div.small.dim', 'No outpost wants what you can grow yet.'));
      }
      const o = B.outposts[c.outpost];
      const head = h('div.orderhead', h('b', o.name), isNew(s, 'outpost:' + c.outpost) ? newTag() : null,
        c.rush ? h('span.chip.rush', 'RUSH ', h('span', { 'data-rush': i }, fmtTime(c.expiresAt - now()))) : null);
      const wants = h('div.chips', Object.entries(c.wants).map(([id, n]) => chip(id, n, available(s, id))));
      const bump = strainBump(s, c.wants);
      const sc = scanner(s);
      const preview = sc.table ? h('div.small.dim', 'Crate can hold: ', o.gear.map(([id], k) => [k ? ', ' : '', gearName(s, id)])) : h('div.small.dim', `Crate: one gear roll from ${o.name}, imports, Scrap.`);
      if (open === i) {
        return h('div.order.form', head, h('div.small.dim', c.kind === 'fermi' ? 'Customs form: a Fermi estimate.' : 'Customs form: an order-of-magnitude estimate.'),
          h('div.prompt', c.problem.prompt),
          c.problem.data ? h('div.formdata', h('b', '📋 Station data: '), c.problem.data.join(' ')) : null,
          answerBox(c.problem, v => submit(v), { label: 'Ship', placeholder: 'estimate' }),
          h('div.small.dim', bandText(c.kind) + (c.rush ? ` · Rush: ${starStr(B.shipping.rushStars)} or better gives a Gold crate` : '')),
          h('div.row', btn('Cancel', () => { open = null; setProblem(null); draw(); }, 'small')));
      }
      return h('div.order' + (canShip(s, c) ? '.ready' : ''), head, wants, preview,
        bump ? h('div.small.good', `Bred crop: ${pct(bump)} chance of a better crate`) : null,
        h('div.row', btn('Fill & ship', () => startShip(i), 'primary', { disabled: !canShip(s, c), 'data-ship': i }),
          btn('✕', () => { dismissOrder(s, i, now()); commit(); }, 'small danger', { title: `Dismiss: this slot stays empty for ${B.shipping.dismissMin} min`, 'data-dismiss': i })));
    }
    function boardPanel() {
      const s = G.state, sh = shipState(s), n = slotCount(s);
      return h('div.panel', h('h3', `Order board · ${n}`, h('span.note', 'fill an order → customs form → a crate')),
        h('div.grid2.orders', Array.from({ length: n }, (_, i) => orderCard(sh.slots[i], i))));
    }
    function effectText(id, g) {
      if (id === 'seal') return `Gold crates: ${pct(dockEffect(G.state, id, g))} chance of +1 rarity`;
      return g >= B.scanner.picks ? 'two picks to choose from' : g >= B.scanner.odds ? 'shows the odds' : g >= B.scanner.table ? 'shows what a crate can hold' : 'shows nothing yet';
    }
    function fixtureEl(id) {
      const s = G.state, F = DOCK_FIXTURES[id], g = dockGrade(s, id), t = dockTier(s), maxed = dockMaxed(s, id);
      const buy = btn(maxed ? `🔒 max for the ${DOCK_TIER_NAMES[t.id]}` : fmtMoney(dockCost(s, id)), () => { if (buyDock(s, id)) { sfx('buy'); toast(`${F.name}: grade ${g + 1}.`, 'good'); commit(); } },
        maxed ? 'small' : 'primary', { disabled: maxed || !canBuyDock(s, id), 'data-dock': id });
      return h('div.fx' + (maxed ? '.capped' : ''), { title: `${F.name}: ${F.does}.` }, h('div.obj', F.icon), gradeName(g, F.name, 'div.nm'), gradeBadge(g, F.does),
        h('div.look', F.looks[g]), h('div.eff', h('b', effectText(id, g)), maxed ? h('div', `max for the ${DOCK_TIER_NAMES[t.id]}`) : h('div', `→ ${effectText(id, g + 1)}`)),
        maxed ? null : h('div.nextlook', `next: ${F.looks[g + 1]}`), buy);
    }
    function dockPanel() {
      const s = G.state, t = dockTier(s), nt = nextDockTier(s);
      const done = DOCK_FIXTURE_IDS.filter(f => dockMaxed(s, f)).length;
      const reno = nt ? h('div.reno', h('span.big', '🏗️'),
        h('div', h('b.renotitle', `Build: ${DOCK_TIER_NAMES[nt.id]}`), h('div.pips', DOCK_FIXTURE_IDS.map((f, i) => h('i' + (i < done ? '.on' : '')))),
          h('div.small.dim', 'both fixtures at ', gradeBadge(t.maxGrade), ` · then ${nt.slots} order slots, grades up to `, gradeBadge(nt.maxGrade), ' open')),
        btn(nt.later ? 'a later chapter' : fmtMoney(nt.cost), () => { if (dockRenovate(s)) { sfx('renovate'); toast(`Built: the ${DOCK_TIER_NAMES[nt.id]}!`, 'good'); commit(); } },
          dockRenovationReady(s) ? 'good' : 'small', { disabled: !canDockRenovate(s), 'data-dockrenovate': 1 })) : null;
      return h('div.panel', h('h3', DOCK_TIER_NAMES[t.id], h('span.note', 'Dock fixtures')), h('div.counter.dock', DOCK_FIXTURE_IDS.map(fixtureEl)), reno);
    }
    function outpostsPanel() {
      const s = G.state, sc = scanner(s);
      return h('div.panel', h('h3', 'Outposts'), h('table.t.outposts', openOutposts(s).map(id => {
        const o = B.outposts[id], odds = sc.odds ? gearOdds(id, 'gold') : null;
        return h('tr', h('td', h('b', o.name), isNew(s, 'outpost:' + id) ? newTag() : null),
          h('td.small', 'wants ', o.wants.map(w => itemDef(w).icon).join(' '), ' · crates hold ', o.imports.map(w => itemDef(w).icon).join(' ')),
          h('td.small', o.gear.map(([gid, r], k) => [k ? ', ' : '', h(`span.r-${r}`, gearName(s, gid)), odds ? ` ${pct(odds[gid])}` : ''])));
      })), sc.odds ? h('p.small.dim', 'Odds shown for a Gold crate (Scanner).') : null);
    }

    let sig = '';
    const signature = () => { const sh = shipState(G.state); return sh.slots.map(c => c ? c.at + (canShip(G.state, c) ? 'y' : 'n') : '-').join(',') + slotCount(G.state) + '|' + sh.crates.length + (sh.opening ? 'o' : ''); };
    function draw() { mount(body, roadmapStrip('shipping'), cratesPanel(), boardPanel(), dockPanel(), outpostsPanel()); sig = signature(); }
    draw();
    return {
      tick() {
        if (signature() !== sig) { if (open === null) draw(); return; }
        const sh = shipState(G.state);
        for (const el of body.querySelectorAll('[data-block]')) el.textContent = fmtTime((sh.blockedUntil[+el.dataset.block] ?? 0) - now());
        for (const el of body.querySelectorAll('[data-rush]')) el.textContent = fmtTime(sh.slots[+el.dataset.rush]?.expiresAt - now());
      },
      refresh() { if (open === null) draw(); },
      autoplay() {
        const s = G.state, sh = shipState(s);
        let i = sh.slots.findIndex(c => canShip(s, c));
        if (i < 0) { // smoke test: stock the first order's wants
          i = sh.slots.findIndex(Boolean); if (i < 0) return false;
          for (const [id, n] of Object.entries(sh.slots[i].wants)) s.inv[id] = (s.inv[id] ?? 0) + n;
        }
        startShip(i); submit(String(sh.slots[i].problem.answer));
        return !!last && last.stars === 3;
      },
    };
  },
};
