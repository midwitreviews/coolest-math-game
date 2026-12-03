import { on } from '../events.js';
import { toast } from './modal.js';

// The Station Log footer is gone (owner, 2026-12-03). Events are still recorded in the save;
// rare ones still pop a toast.
export function initLog() {
  on(e => { if (e.rare) toast(e.text, 'rare'); });
}
