import { h } from './dom.js';
import { on, log } from '../events.js';
import { toast } from './modal.js';
import { quip } from '../content/cassie.js';
import { G } from '../game.js';

let el;
function line(e) {
  const d = new Date(e.t);
  const ts = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return h('div.logline.' + e.kind + (e.rare ? '.rare' : ''), h('span.t', ts), e.text);
}
const QUIP_KIND = { levelup: 'levelup', boss: 'bossClear', rare: 'rare', jam: 'jam', mastery: 'mastery' };
export function initLog() {
  el = document.getElementById('log');
  for (const e of log) el.prepend(line(e));
  on(e => {
    el.prepend(line(e));
    while (el.children.length > 200) el.lastChild.remove();
    if (e.rare) toast(e.text, 'rare');
    // CASSIE chimes in on some events
    const qk = QUIP_KIND[e.kind];
    if (qk && e.kind !== 'cassie' && (e.rare || Math.random() < 0.35) && !(e.kind === 'boss' && !e.data.boss)) {
      setTimeout(() => cassie(qk), 400);
    }
  });
}
export function cassie(kind) {
  const q = quip(kind, G.rng);
  if (!q) return;
  el.prepend(line({ t: Date.now(), kind: 'cassie', text: `CASSIE: ${q}` }));
}
