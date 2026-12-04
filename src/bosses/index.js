// Boss word-problem templates by boss id (SPEC §7).
import inspector from './inspector.js';
import smuggler from './smuggler.js';
import overgrown from './overgrown.js';
import auditor from './auditor.js';
import requisition from './requisition.js';
import rounding from './rounding.js';
import gala from './gala.js';
import { OS1 } from './common.js';

export const TEMPLATES = { inspector, smuggler, overgrown, auditor, requisition, rounding, gala };
export const ALL_TEMPLATES = Object.values(TEMPLATES).flat();
export const OPENSTAX_PROBLEMS = OS1;

// A fresh problem for a boss, from a template other than `avoid` when the boss has more than one.
// Runtime fields: part (current part index), tries (wrong answers on it), sheet (Cheat Sheet steps shown),
// results ('hit' | 'half' | 'missed' per finished part).
export function generateBossProblem(bossId, rng, avoid = null, templateId = null) {
  const list = TEMPLATES[bossId];
  if (!list) throw new Error('No templates for boss ' + bossId);
  const pool = templateId ? list.filter(t => t.id === templateId) : list.length > 1 ? list.filter(t => t.id !== avoid) : list;
  const t = rng.pick(pool);
  const p = t.generate(rng);
  return { boss: bossId, template: t.id, title: t.title, openstax: t.openstax, ...p, part: 0, tries: 0, sheet: 0, results: [] };
}
