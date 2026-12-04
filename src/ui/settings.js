import { h, btn } from './dom.js';
import { G, save } from '../game.js';
import { viewTitle } from './layout.js';
import { exportSave, importSave, clearLocal, defaultState } from '../state.js';
import { setScientific } from '../format.js';
import { modal, toast } from './modal.js';
import { configureAudio, sfx } from '../audio.js';
import { VERSION } from '../version.js';

export const settingsView = {
  render(root) {
    const s = G.state;
    const ta = h('textarea', { rows: 4, style: { width: '100%', background: 'var(--inset)', color: 'var(--text)', border: '1px solid var(--line2)' } });
    root.append(viewTitle('settings', '⚙ Settings'),
      h('div.panel', h('h3', 'Display'),
        h('label.row', h('input', { type: 'checkbox', checked: !!s.settings.scientific, on: { change: e => { s.settings.scientific = e.target.checked; setScientific(e.target.checked); save(); location.reload(); } } }),
          'Scientific notation instead of SI prefixes'),
        h('label.row', h('input', { type: 'checkbox', checked: s.settings.keypad !== false, on: { change: e => { s.settings.keypad = e.target.checked; save(); } } }),
          'Show the number pad under answer boxes')),
      h('div.panel', h('h3', 'Sound'),
        h('label.row', h('input', { type: 'checkbox', checked: !!s.settings.mute, 'data-mute': 1, on: { change: e => { s.settings.mute = e.target.checked; configureAudio(s.settings); save(); } } }),
          'Mute all sounds'),
        h('label.row', 'Volume ', h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s.settings.volume ?? 0.5,
          on: { input: e => { s.settings.volume = Number(e.target.value); configureAudio(s.settings); }, change: () => { save(); sfx('coin'); } } })),
        h('p.small.dim', 'Every sound is synthesized in your browser; there are no audio files.')),
      h('div.panel', h('h3', 'Save'), h('p.small.dim', 'The game autosaves every 10 seconds and when you leave the page.'),
        h('div.row', btn('Save now', () => { save(); toast('Saved.'); }), btn('Export', () => { ta.value = exportSave(s); ta.select(); toast('Save string ready: copy it somewhere safe.'); }),
          btn('Import', () => {
            try { const ns = importSave(ta.value); G.state = ns; save(); location.reload(); } catch (e) { toast('That save string did not work: ' + e.message, 'bad'); }
          })), ta),
      h('div.panel', h('h3', 'Danger zone'),
        btn('Hard reset', () => modal('Hard reset?', h('p', 'This deletes your save permanently. CASSIE will pretend not to remember you.'),
          [{ label: 'Cancel' }, { label: 'Delete everything', cls: 'danger', onClick: () => { G.resetting = true; clearLocal(); G.state = defaultState(); location.reload(); } }]), 'danger')),
      h('div.panel.small.dim', h('b', `Force Station v${VERSION}`), ' · Chapter 1 demo. Physics content adapted from OpenStax University Physics Vol. 1 (CC BY 4.0). Sounds are synthesized in the browser; no network calls. Press ` (backtick) for the debug panel.'));
  },
};
