// "New unit" card: the first time a unit shows up in a problem, explain it (owner feedback
// 2026-12-03). Seen units are remembered in state.unitsSeen; all of them are in the
// Units glossary page of the Training Manuals.
import { h, mount, btn } from './dom.js';
import { G, save } from '../game.js';
import { UNITS, unitKeys } from '../content/units.js';
import { unitsIn } from '../tex.js';

let card = null, shown = [];

// Glossary keys a problem introduces: \unit{...} in its prompt plus its answer unit.
export function problemUnits(p) {
  const raw = [...unitsIn(p.prompt ?? ''), p.unit ?? ''];
  return [...new Set(raw.flatMap(u => unitKeys(u) ?? []))];
}
export function introduceUnits(keys) {
  const s = G.state;
  if (!s) return;
  s.unitsSeen = s.unitsSeen ?? [];
  const fresh = keys.filter(k => UNITS[k] && !s.unitsSeen.includes(k));
  if (!fresh.length) return;
  s.unitsSeen.push(...fresh);
  save();
  shown = [...shown.filter(k => !fresh.includes(k)), ...fresh];
  draw();
}
export function onProblemUnits(p) { introduceUnits(problemUnits(p)); }

function draw() {
  // In the right column's flow (above the tool tabs), so it never covers an answer box.
  if (!card) { card = h('div#unit-note.panel', { role: 'status' }); (document.getElementById('right') ?? document.body).prepend(card); }
  mount(card,
    h('div.row', { style: { justifyContent: 'space-between', alignItems: 'center' } },
      h('b', shown.length > 1 ? '📏 New units' : '📏 New unit'),
      btn('Got it', close, 'small primary')),
    shown.map(k => h('div.unit-entry',
      h('span.usym', `\\(\\unit{${k}}\\)`),
      h('div', h('b', UNITS[k].name), h('span.small.dim', ` · ${UNITS[k].kind}`), h('div.small', UNITS[k].what)))),
    h('div.small.dim', 'All units: Training Manuals → 📏 Units.'));
}
function close() { shown = []; card?.remove(); card = null; }
