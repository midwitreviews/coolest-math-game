// Right column: paper doll + inventory grid. Drag-and-drop or click-to-equip.
import { h, mount, btn } from './dom.js';
import { G, now, markDirty, save } from '../game.js';
import { itemDef, SLOTS, slotAccepts } from '../content/items.js';
import { equip, unequip, remove } from '../systems/inventory.js';
import { computeStats, deltaForce } from '../systems/stats.js';
import { useItem, useAction, foodMassOf } from '../systems/use.js';
import { sellPrice, recordSale } from '../systems/economy.js';
import { addMoney } from '../systems/inventory.js';
import { fmtSI, fmtNum, fmtMoney } from '../format.js';
import { tooltip, toast, hideTip } from './modal.js';
import { B } from '../balance.js';

let selected = null;
const SLOT_LABEL = { head: 'head', suit: 'suit', gloves: 'gloves', boots: 'boots', back: 'back', tool: 'tool', id: 'ID', trinket1: 'trinket', trinket2: 'trinket' };
const TYPE_ORDER = ['gear', 'module', 'engine', 'consumable', 'drink', 'food', 'crate', 'blueprint', 'ingredient', 'produce', 'seed', 'ore', 'material'];

export function itemTip(id) {
  const d = itemDef(id), s = G.state;
  const lines = [h('div', h('b', `${d.icon} ${d.name}`), d.rare ? h('span.rare', ' (rare)') : '')];
  lines.push(h('div.dim.small', d.type + (d.slot ? ` · ${d.slot}` : '')));
  if (d.mass || d.accel) lines.push(h('div', `${d.mass ? `+${d.mass} kg` : ''} ${d.accel ? `+${d.accel} m/s²` : ''}`));
  if (d.desc) lines.push(h('div', d.desc));
  if (d.type === 'gear') {
    const df = deltaForce(s, id, null, now());
    if (df !== null) lines.push(h('div', { cls: df >= 0 ? 'good' : 'bad' }, `ΔForce if equipped: ${df >= 0 ? '+' : ''}${fmtSI(df, 'N')}`));
  }
  if (B.drinkBuffs[d.baseId ?? id]) { const b = B.drinkBuffs[d.baseId ?? id]; lines.push(h('div', `Drink: +${b.accel * 100}% Accel for ${b.ms / 60000} min`)); }
  if (d.type === 'food') lines.push(h('div', `Eat: +${foodMassOf(s, id).toFixed(3)} kg permanent Mass`));
  if (d.sell > 0) lines.push(h('div.dim.small', `Sells for ${fmtMoney(sellPrice(s, id, now()))} each`));
  return lines;
}

function doAct(fn) { fn(); markDirty('inv', 'stats', 'side'); save(); }

export function renderInventory() {
  const s = G.state, root = document.getElementById('right');
  if (selected && !(s.inv[selected] > 0)) selected = null;
  const st = computeStats(s, now());
  const doll = h('div.doll', SLOTS.map(slot => {
    const id = s.equip[slot];
    const d = id ? itemDef(id) : null;
    const el = h('div.slot' + (id ? '.filled' : ''), { 'data-slot': slot,
      on: {
        click: () => {
          if (selected && slotAccepts(slot, itemDef(selected))) doAct(() => { equip(s, selected, slot); selected = null; });
          else if (id) doAct(() => { if (!unequip(s, slot)) toast('You must always wear an ID card. Equip another to swap.'); });
        },
        dragover: e => { e.preventDefault(); el.classList.add('drop'); },
        dragleave: () => el.classList.remove('drop'),
        drop: e => { e.preventDefault(); el.classList.remove('drop'); const iid = e.dataTransfer.getData('text/plain');
          if (iid && slotAccepts(slot, itemDef(iid))) doAct(() => equip(s, iid, slot)); else toast('That does not go there.'); },
      } }, d ? d.icon : '', h('span.lbl', SLOT_LABEL[slot]));
    if (id) tooltip(el, () => itemTip(id));
    return el;
  }));
  const ids = Object.keys(s.inv).filter(k => s.inv[k] > 0).sort((a, b) => {
    const da = itemDef(a), db = itemDef(b);
    return (TYPE_ORDER.indexOf(da.type) - TYPE_ORDER.indexOf(db.type)) || da.name.localeCompare(db.name);
  });
  const grid = h('div.items', ids.map(id => {
    const d = itemDef(id);
    const el = h('div.item' + (d.rare ? '.rare' : '') + (selected === id ? '.sel' : ''), { draggable: d.type === 'gear' ? 'true' : 'false', 'data-item': id,
      on: { click: () => { selected = selected === id ? null : id; hideTip(); markDirty('inv'); },
        dragstart: e => { e.dataTransfer.setData('text/plain', id); hideTip(); } } },
      d.icon, d.quality !== undefined ? h('span.q', Math.round(d.quality * 100)) : null, h('span.n', fmtNum(s.inv[id], 4)));
    tooltip(el, () => itemTip(id));
    return el;
  }));
  let actions = h('div.item-actions.dim.small', ids.length ? 'Click an item for actions. Drag gear onto the doll.' : 'Inventory empty.');
  if (selected) {
    const d = itemDef(selected), ua = useAction(s, selected);
    actions = h('div.item-actions',
      h('span.small', `${d.icon} ${d.name} ×${s.inv[selected]}`),
      d.type === 'gear' ? btn('Equip', () => doAct(() => { equip(s, selected); selected = null; }), 'small primary') : null,
      ua ? btn(ua, () => doAct(() => { const r = useItem(s, selected, G.rng, now()); toast(r.msg, r.ok ? '' : 'bad'); }), 'small good') : null,
      d.sell > 0 && G.tab === 'shop' ? btn(`Sell 1 (${fmtMoney(sellPrice(s, selected, now()))})`, () => doAct(() => sellItem(selected, 1)), 'small') : null,
      d.sell > 0 && G.tab !== 'shop' ? h('span.small.dim', 'Sell at Cargo') : null);
  }
  const foodCap = B.stats.foodMassCap;
  mount(root,
    h('div.panel', h('h3', 'Equipment'), doll,
      h('div.small.dim', `Gear: +${fmtNum(st.gearMass, 4)} kg, +${fmtNum(st.gearAccel, 3)} m/s² · Food Mass ${s.permMass.food.toFixed(2)} / ${foodCap} kg${s.permMass.exotic ? ` · Exotic +${s.permMass.exotic} kg` : ''}`)),
    h('div.panel', h('h3', `Inventory (${ids.length})`), actions, grid));
}
export function sellItem(id, n) {
  const s = G.state;
  n = Math.min(n, s.inv[id] ?? 0);
  if (n <= 0) return 0;
  const total = recordSale(s, id, n, now());
  remove(s, id, n); addMoney(s, total);
  toast(`Sold ${n} ${itemDef(id).name} for ${fmtMoney(total)}.`);
  return total;
}
export function getSelected() { return selected; }
