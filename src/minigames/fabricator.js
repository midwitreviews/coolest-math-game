// Fabricator (SPEC §5.2): recipe list by group, craft queues.
import { h, mount, btn, bar } from '../ui/dom.js';
import { G, now, markDirty, save } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { queueCraft, recipeKnown, fabQueueCount } from '../systems/factory.js';
import { hasAll } from '../systems/inventory.js';
import { fmtTime } from '../format.js';
import { tooltip } from '../ui/modal.js';
import { itemTip } from '../ui/inventory.js';

const GROUPS = ['Gear', 'Components', 'Automation', 'Pod'];
export const fabricatorView = {
  render(root) {
    const body = h('div');
    root.append(viewTitle('fabricator', '🏗️ Fabricator', h('span.small.dim', 'Engineering')), body);
    function draw() {
      const s = G.state, t = now(), nq = fabQueueCount(s);
      const groups = GROUPS.map(g => {
        const all = Object.entries(B.fabRecipes).filter(([, r]) => r.group === g);
        const known = all.filter(([id]) => recipeKnown(s, id));
        const rows = known.map(([id, r]) => {
          const d = itemDef(id), ok = hasAll(s, r.in);
          const name = h('td', `${d.icon} ${d.name}`); tooltip(name, () => itemTip(id));
          return h('tr', name, h('td.small', Object.entries(r.in).map(([i, n]) => h('span', { cls: (s.inv[i] ?? 0) >= n ? '' : 'bad' }, `${n}×${itemDef(i).icon} (${s.inv[i] ?? 0}) `))),
            h('td.small.dim', fmtTime(r.ms)),
            h('td', Array.from({ length: nq }, (_, qi) => btn(nq > 1 ? `Q${qi + 1}` : 'Craft', () => { if (queueCraft(s, id, qi, now())) { markDirty('inv'); save(); draw(); } }, 'small primary', { disabled: !ok, 'data-craft': id }))));
        });
        return h('div.panel', h('h3', g), rows.length ? h('table.t', rows) : h('p.dim.small', 'No known recipes yet.'),
          all.length > known.length ? h('p.small.faint', `${all.length - known.length} more recipe${all.length - known.length > 1 ? 's' : ''} need a blueprint (crates, bosses, mastery rank 3).`) : null);
      });
      const queues = s.fab.queues.slice(0, nq).map((q, qi) => h('div', h('b.small', `Queue ${qi + 1}`), q.length ? q.map(j => h('div.row', h('span.small', itemDef(j.id).name), h('div', { style: { flex: 1 } },
        bar(t < j.startAt ? 0 : (t - j.startAt) / (j.endAt - j.startAt), t < j.startAt ? 'queued' : fmtTime(j.endAt - t), 'time')))) : h('p.dim.small', 'idle')));
      mount(body, h('div.panel', h('h3', 'Craft queues'), queues, nq < 2 ? h('p.small.faint', `A 2nd queue opens at Refinery level ${B.refinery.secondQueueLevel}.`) : null), groups);
    }
    draw();
    return {
      tick: draw, refresh: draw,
      autoplay() {
        const id = Object.keys(B.fabRecipes).find(id => recipeKnown(G.state, id) && hasAll(G.state, B.fabRecipes[id].in));
        return id ? queueCraft(G.state, id, 0, now()) : false;
      },
    };
  },
};
