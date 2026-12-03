// Cargo Shop: buy and sell with dynamic sell prices.
import { h, mount, btn } from './dom.js';
import { G, now, markDirty, save } from '../game.js';
import { viewTitle } from './layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { add, addMoney } from '../systems/inventory.js';
import { sellPrice, priceMult } from '../systems/economy.js';
import { sellItem, itemTip } from './inventory.js';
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
      const sellIds = Object.keys(s.inv).filter(id => s.inv[id] > 0 && itemDef(id).sell > 0).sort((a, b) => itemDef(a).name.localeCompare(itemDef(b).name));
      const sellRows = sellIds.map(id => {
        const d = itemDef(id), pm = priceMult(s, id, now());
        const nameCell = h('td', `${d.icon} ${d.name}`); tooltip(nameCell, () => itemTip(id));
        return h('tr', nameCell, h('td', fmtMoney(sellPrice(s, id, now())), pm < 0.999 ? h('span.small.warn', ` (${Math.round(pm * 100)}%)`) : null),
          h('td.dim', String(s.inv[id])),
          h('td', btn('Sell 1', () => { sellItem(id, 1); markDirty('inv', 'stats'); save(); draw(); }, 'small'), ' ',
            btn('Sell all', () => { sellItem(id, s.inv[id]); markDirty('inv', 'stats'); save(); draw(); }, 'small')));
      });
      mount(body,
        h('div.grid2',
          h('div.panel', h('h3', 'Buy'), s.unlocks.shopTier2 ? null : h('p.small.dim', 'Tier 2 stock unlocks after the 1.5 boss.'),
            h('table.t', h('tr', h('th', 'Item'), h('th', 'Price'), h('th', 'Have'), h('th', '')), buyRows)),
          h('div.panel', h('h3', 'Sell'), h('p.small.dim', `Each unit sold drops that item's price ${B.economy.sellDropPerUnit * 100}% (floor ${B.economy.sellFloor * 100}%); it recovers ${B.economy.sellRecoverPerMin * 100}% per minute.`),
            sellRows.length ? h('table.t', h('tr', h('th', 'Item'), h('th', 'Each'), h('th', 'Have'), h('th', '')), sellRows) : h('p.dim', 'Nothing to sell.'))));
    };
    draw();
    return { tick: () => {}, redraw: draw };
  },
};
