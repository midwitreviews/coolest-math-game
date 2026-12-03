// Cargo (SPEC §4.4): Locker (paper doll, owned gear with stars, stat breakdown, gear shop, full inventory) and Supplies.
// There is no selling (SPEC §2.6).
import { h, mount, btn } from './dom.js';
import { G, now, markDirty, save } from '../game.js';
import { viewTitle, massBreakdown, accelBreakdown } from './layout.js';
import { B } from '../balance.js';
import { itemDef, slotAccepts } from '../content/items.js';
import { add, addMoney, equip, unequip } from '../systems/inventory.js';
import { computeStats, gearStars, gearMassPct, starMult } from '../systems/stats.js';
import { currentBoss, bossMaxHP, hitsToKill } from '../systems/boss.js';
import { fmtMoney, fmtNum, fmtSI } from '../format.js';
import { toast, tooltip } from './modal.js';
import { itemOn } from '../systems/content.js';
import { isShelfItem, shelfRoom, shelfCap, storage, shelvingPrice, holdTotal, holdCap } from '../systems/storage.js';
import { itemTip } from './inventory.js';

export const DOLL = ['head', 'suit', 'gloves', 'boots', 'back', 'trinket1', 'trinket2'];
const SLOT_LABEL = { head: 'Head', suit: 'Suit', gloves: 'Gloves', boots: 'Boots', back: 'Back', trinket1: 'Trinket', trinket2: 'Trinket' };
const tier2 = s => !!(s.unlocks.cargoTier2 || s.unlocks.shopTier2);
const owned = (s, id) => (s.inv[id] ?? 0) > 0 || Object.values(s.equip).includes(id);
const ownedGear = s => [...new Set([...Object.values(s.equip).filter(Boolean), ...Object.keys(s.inv).filter(id => s.inv[id] > 0 && itemDef(id).type === 'gear')])]
  .filter(id => itemOn(id) && id !== 'grey_jumpsuit');
const slotFor = (s, d) => d.slot === 'trinket' ? (!s.equip.trinket1 ? 'trinket1' : !s.equip.trinket2 ? 'trinket2' : 'trinket1') : d.slot;

// "+8% Mass" (at its stars) or "No stat boost · pour tolerance +5%".
export function gearEffect(s, id, stars = owned(s, id) ? gearStars(s, id) : 1) {
  const d = itemDef(id), parts = [];
  if (d.massPct) parts.push(`+${fmtNum(d.massPct * starMult(stars) * 100, 3)}% Mass`);
  if (d.desc) parts.push(d.desc);
  return d.massPct ? parts.join(' · ') : `No stat boost · ${d.desc ?? ''}`;
}
// What equipping it would change: "+4.9 kg, +5 N, hits to kill 6 → 5 (replaces Work Boots)".
export function gearPreview(s, id) {
  const t = now(), d = itemDef(id), slot = slotFor(s, d);
  if (s.equip[slot] === id) return 'equipped';
  const a = computeStats(s, t), b = computeStats(s, t, { ...s.equip, [slot]: id });
  const boss = currentBoss(s);
  const parts = [`${b.mass >= a.mass ? '+' : ''}${fmtNum(b.mass - a.mass, 2)} kg`, `${b.force >= a.force ? '+' : ''}${fmtSI(b.force - a.force, 'N')}`];
  if (boss) {
    const hp = s.boss.hp ?? bossMaxHP(boss), max = bossMaxHP(boss);
    const h1 = hitsToKill(hp, a.force, max), h2 = hitsToKill(hp, b.force, max);
    if (h1 !== h2) parts.push(`hits to kill ${h1} → ${h2}`);
  }
  const prev = s.equip[slot];
  return parts.join(', ') + (prev && prev !== 'grey_jumpsuit' ? ` (replaces ${itemDef(prev).name})` : '');
}
function act(fn) { fn(); markDirty('inv', 'stats', 'side'); save(); G.view?.refresh?.(); }

function locker() {
  const s = G.state, st = computeStats(s, now());
  const doll = h('div.doll.ch1', DOLL.map(slot => {
    const id = s.equip[slot], d = id ? itemDef(id) : null;
    const el = h('div.slot' + (id ? '.filled' : ''), { 'data-slot': slot,
      on: { click: () => { if (id && id !== 'grey_jumpsuit') act(() => unequip(s, slot)); },
        dragover: e => { e.preventDefault(); el.classList.add('drop'); }, dragleave: () => el.classList.remove('drop'),
        drop: e => { e.preventDefault(); el.classList.remove('drop'); const iid = e.dataTransfer.getData('text/plain');
          if (iid && slotAccepts(slot, itemDef(iid))) act(() => equip(s, iid, slot)); else toast('That does not go there.'); } } },
      d ? d.icon : '', id && id !== 'grey_jumpsuit' && gearStars(s, id) > 1 ? h('span.q', '★' + gearStars(s, id)) : null, h('span.lbl', SLOT_LABEL[slot]));
    if (id) tooltip(el, () => [h('b', `${d.icon} ${d.name}`), h('div', gearEffect(s, id)), id !== 'grey_jumpsuit' ? h('div.dim.small', 'Click to take off.') : null]);
    return el;
  }));
  const mine = ownedGear(s);
  const gearCards = mine.map(id => {
    const d = itemDef(id), on = Object.values(s.equip).includes(id), n = gearStars(s, id);
    const card = h('div.gearcard' + (on ? '.on' : ''), { draggable: on ? 'false' : 'true', 'data-gear': id,
      on: { dragstart: e => e.dataTransfer.setData('text/plain', id) } },
      h('div', h('b', `${d.icon} ${d.name} `), h('span.stars', '★'.repeat(n) + '☆'.repeat(B.gear.maxStars - n))),
      h('div.small', gearEffect(s, id)),
      on ? h('div.small.good', 'Equipped') : h('div.small.dim', gearPreview(s, id)),
      on ? btn('Take off', () => act(() => unequip(s, Object.keys(s.equip).find(k => s.equip[k] === id))), 'small')
        : btn('Equip', () => act(() => equip(s, id)), 'small primary', { 'data-equip': id }));
    return card;
  });
  const shopIds = [...B.shop.gear, ...(tier2(s) ? B.shop.gearTier2 : [])].filter(itemOn);
  const shopRows = shopIds.map(id => {
    const d = itemDef(id), have = owned(s, id);
    const buy = () => act(() => { if (s.money < d.buy || owned(s, id)) return; addMoney(s, -d.buy); add(s, id, 1, { silent: true }); if (!s.equip[slotFor(s, d)] || s.equip[slotFor(s, d)] === 'grey_jumpsuit') equip(s, id); toast(`Bought ${d.name}.`); });
    return h('tr', h('td', `${d.icon} ${d.name}`), h('td.small', gearEffect(s, id, 1)), h('td.small.dim', have ? '' : gearPreview(s, id)),
      h('td', have ? h('span.small.good', `Owned ★${gearStars(s, id)}`) : btn(`Buy ${fmtMoney(d.buy)}`, buy, 'small', { disabled: s.money < d.buy, 'data-buy': id })));
  });
  const others = Object.keys(s.inv).filter(id => s.inv[id] > 0 && itemDef(id).type !== 'gear' && itemOn(id))
    .sort((a, b) => itemDef(a).type.localeCompare(itemDef(b).type) || itemDef(a).name.localeCompare(itemDef(b).name));
  const hold = Object.entries(storage(s).hold).filter(([, n]) => n > 0);
  const unequippedPct = mine.filter(id => !Object.values(s.equip).includes(id) && itemDef(id).massPct)
    .map(id => `${itemDef(id).name}${gearStars(s, id) > 1 ? ' ★' + gearStars(s, id) : ''} +${fmtNum(gearMassPct(s, id) * 100, 3)}% (not equipped)`);
  return [
    h('div.grid2',
      h('div.panel', h('h3', '👕 You'), doll, h('p.small.dim', 'Click a slot to take gear off; drag or press Equip to wear it. One copy of each item: duplicates add a star.')),
      h('div.panel', h('h3', '📊 Stats'),
        h('pre.breakdown', `Force ${fmtSI(st.force, 'N')} = Mass × Accel\n\n${massBreakdown(s, st)}${unequippedPct.length ? `\n  ${unequippedPct.join(', ')}` : ''}\n\n${accelBreakdown(s, st)}`))),
    h('div.panel', h('h3', `🎒 Your gear (${mine.length})`), mine.length ? h('div.gearcards', gearCards) : h('p.dim', 'Nothing yet. Buy some below, or earn it from Shipping Desk outposts.')),
    h('div.panel', h('h3', '🛒 Gear shop'), tier2(s) ? null : h('p.small.dim', 'More gear after the 1.5 boss.'),
      h('table.t', h('tr', h('th', 'Item'), h('th', 'Effect'), h('th', 'If you wear it'), h('th', '')), shopRows)),
    h('div.panel', h('h3', '📦 Everything else'),
      others.length ? h('div.chips.inv', others.map(id => { const c = h('span.chip', `${itemDef(id).icon} ${itemDef(id).name} ×${s.inv[id]}`); tooltip(c, () => itemTip(id)); return c; })) : h('p.dim', 'Nothing.'),
      h('p.small.dim', `Cargo hold (export only, ${holdTotal(s)}/${holdCap(s)}): `, hold.length ? hold.map(([id, n]) => `${itemDef(id).icon} ${n}`).join(' ') : 'empty')),
  ];
}
function supplies() {
  const s = G.state;
  const ids = [...B.shop.tier1, ...(s.unlocks.snacks ? B.shop.snackSupplies : []), ...(tier2(s) ? B.shop.tier2 : [])].filter(itemOn);
  const rows = ids.map(id => {
    const d = itemDef(id), price = d.buy;
    const room = isShelfItem(id) ? shelfRoom(s, id) : Infinity; // Cargo won't sell more than fits on the shelf
    const buy = (n, each) => act(() => { if (s.money < each * n || n > room) return; addMoney(s, -each * n); add(s, id, n); });
    const pack = B.shop.bulkPack, packEach = price * B.shop.bulkDiscount;
    return h('tr', h('td', `${d.icon} ${d.name}`), h('td', fmtMoney(price)),
      h('td.dim', isShelfItem(id) ? `${s.inv[id] ?? 0}/${shelfCap(s, id)}` : String(s.inv[id] ?? 0)),
      h('td', btn('Buy 1', () => buy(1, price), 'small', { disabled: s.money < price || room < 1, 'data-buy': id }), ' ',
        tier2(s) ? btn(`×${pack} pack ${fmtMoney(Math.round(packEach * pack))}`, () => buy(pack, Math.round(packEach * pack) / pack), 'small', { disabled: s.money < Math.round(packEach * pack) || room < pack, title: `${Math.round((1 - B.shop.bulkDiscount) * 100)}% off` })
          : btn(`×${pack}`, () => buy(pack, price), 'small', { disabled: s.money < price * pack || room < pack })));
  });
  const sp = shelvingPrice(s), sv = storage(s).shelving ?? 0;
  return [
    h('div.panel', h('h3', '🧺 Supplies'), h('p.small.dim', 'Ingredients go on the Bar shelf; Cargo only sells what fits.'),
      h('table.t', h('tr', h('th', 'Item'), h('th', 'Price'), h('th', 'Shelf'), h('th', '')), rows),
      tier2(s) ? null : h('p.small.dim', `Bulk packs (×${B.shop.bulkPack}, ${Math.round((1 - B.shop.bulkDiscount) * 100)}% off) after the 1.5 boss.`)),
    h('div.panel', h('h3', '🗄️ Shelving'), h('p', `+${B.storage.shelvingStep} to every shelf cap. Owned: ${sv} (every cap +${sv * B.storage.shelvingStep}).`),
      btn(`Buy Shelving ${fmtMoney(sp)}`, () => act(() => { if (s.money < sp) return; addMoney(s, -sp); storage(s).shelving = sv + 1; toast(`Shelving ${sv + 1}: every shelf holds ${B.storage.shelvingStep} more.`); }), 'primary', { disabled: s.money < sp, 'data-shelving': 1 })),
    h('div.panel', h('h3', 'No selling'), h('p.small.dim', 'Cargo buys nothing. Money comes from the Bar; surplus produce goes out through the Shipping Desk.')),
  ];
}
export const shopView = {
  render(root) {
    let sub = 'locker';
    const body = h('div');
    const tabs = h('div.subtabs');
    root.append(viewTitle('shop', '📦 Cargo'), tabs, body);
    const draw = () => {
      mount(tabs, [['locker', '👕 Locker'], ['supplies', '🧺 Supplies']].map(([id, label]) => btn(label, () => { sub = id; draw(); }, sub === id ? 'primary' : '', { 'data-sub': id })));
      mount(body, sub === 'locker' ? locker() : supplies());
    };
    draw();
    return { tick: () => {}, refresh: draw, redraw: draw };
  },
};
