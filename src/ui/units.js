// "New unit" card: the first time a unit shows up in a problem, explain it (owner feedback
// 2026-12-03). Seen units are remembered in state.unitsSeen; all of them are in the
// Units glossary page of the Training Manuals.
import { h, mount, btn } from './dom.js';
import { G, save } from '../game.js';
import { UNITS, unitKeys } from '../content/units.js';
import { unitsIn } from '../tex.js';

let card = null, shown = [], reopened = false;

// Glossary keys a problem introduces: \unit{...} in its prompt plus its answer unit.
export function problemUnits(p) {
  const raw = [...unitsIn(p.prompt ?? ''), p.unit ?? '', String(p.prompt ?? '').includes('°') ? '°' : ''];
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
  shown = [...(reopened ? [] : shown.filter(k => !fresh.includes(k))), ...fresh];
  reopened = false;
  draw();
}
export function onProblemUnits(p) { introduceUnits(problemUnits(p)); }
// Reopen the card for these units, seen or not (the 📏 Units button next to a problem).
export function showUnits(keys) {
  const ks = keys.filter(k => UNITS[k]);
  if (!ks.length) return;
  shown = ks; reopened = true;
  draw();
  card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
// 📏 Units button for a problem (or a list of unit strings); null when nothing to explain.
export function unitsButton(src) {
  const keys = Array.isArray(src) ? [...new Set(src.flatMap(u => unitKeys(u) ?? []))] : src ? problemUnits(src) : [];
  if (!keys.length) return null;
  return btn('📏 Units', () => showUnits(keys), 'small', { title: 'What do the units in this problem mean?' });
}

function draw() {
  // In the right column's flow (above the tool tabs), so it never covers an answer box.
  if (!card) { card = h('div#unit-note.panel', { role: 'status' }); (document.getElementById('right') ?? document.body).prepend(card); }
  mount(card,
    h('div.row', { style: { justifyContent: 'space-between', alignItems: 'center' } },
      h('b', `📏 ${reopened ? 'Units' : 'New unit'}${shown.length > 1 ? 's' : ''}`.replace('Unitss', 'Units')),
      btn('Got it', close, 'small primary')),
    shown.map(k => h('div.unit-entry',
      h('span.usym', `\\(\\unit{${k}}\\)`),
      h('div', h('b', UNITS[k].name), h('span.small.dim', ` · ${UNITS[k].kind}`), h('div.small', UNITS[k].what)))),
    h('div.small.dim', 'All units: Training Manuals → 📏 Units.'));
}
function close() { shown = []; reopened = false; card?.remove(); card = null; }
