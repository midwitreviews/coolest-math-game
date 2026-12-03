// Cargo Shop: buy supplies, seeds and gear. There is no selling (SPEC §2.6).
import { h, mount, btn } from './dom.js';
import { G, now, markDirty, save } from '../game.js';
import { viewTitle } from './layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { add, addMoney } from '../systems/inventory.js';
import { itemTip } from './inventory.js';
import { fmtMoney } from '../format.js';
import { toast, tooltip } from './modal.js';
import { itemOn } from '../systems/content.js';
import { isShelfItem, shelfRoom, shelfCap } from '../systems/storage.js';

function stock(s) {
  const ids = [...B.shop.tier1];
  if (s.unlocks.snacks) ids.push(...B.shop.snackSupplies);
  if (s.unlocks.shopTier2) ids.push(...B.shop.tier2);
  if (s.unlocks.advancedCrops) ids.push('seed_gravmelon');
  return ids.filter(id => id === 'salvage_crate_buy' || itemOn(id));
}
export const shopView = {
  render(root) {
    const body = h('div');
    root.append(viewTitle('shop', '📦 Cargo Shop'), body);
    const draw = () => {
      const s = G.state;
      const buyRows = stock(s).map(id => {
        const crate = id === 'salvage_crate_buy';
        const iid = crate ? 'salvage_crate' : id;
        const price = crate ? B.shop.crateBuyPrice : itemDef(id).buy;
        const d = itemDef(iid);
        const room = isShelfItem(iid) ? shelfRoom(s, iid) : Infinity; // Cargo won't sell more than fits on the shelf
        const buy = n => { if (s.money < price * n || n > room) return; addMoney(s, -price * n); add(s, iid, n); markDirty('inv', 'stats'); save(); draw(); };
        const nameCell = h('td', `${d.icon} ${d.name}`); tooltip(nameCell, () => itemTip(iid));
        return h('tr', nameCell, h('td', fmtMoney(price)), h('td.dim', isShelfItem(iid) ? `${s.inv[iid] ?? 0}/${shelfCap(s, iid)}` : String(s.inv[iid] ?? 0)),
          h('td', btn('Buy 1', () => buy(1), 'small', { disabled: s.money < price || room < 1, 'data-buy': iid }), ' ', btn('×5', () => buy(5), 'small', { disabled: s.money < price * 5 || room < 5 })));
      });
      mount(body,
        h('div.grid2',
          h('div.panel', h('h3', 'Buy'), s.unlocks.shopTier2 ? null : h('p.small.dim', 'Tier 2 stock unlocks after the 1.5 boss.'),
            h('table.t', h('tr', h('th', 'Item'), h('th', 'Price'), h('th', 'Have'), h('th', '')), buyRows)),
          h('div.panel', h('h3', 'No selling'), h('p.small.dim', 'Cargo buys nothing (SPEC: money comes from the Bar). Surplus produce goes out through the Shipping Desk.'))));
    };
    draw();
    return { tick: () => {}, redraw: draw };
  },
};
