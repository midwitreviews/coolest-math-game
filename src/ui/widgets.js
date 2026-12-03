// Shared widgets: job level bar and the roadmap strip (SPEC §2.5).
import { h, bar } from './dom.js';
import { G } from '../game.js';
import { jobLevel, xpForLevel, maxLevelOf, JOB_NAMES } from '../systems/jobs.js';
import { ROADMAP_JOBS, roadmapNodes, nodeUnlocked, nodeText, nodeLockBoss, crossLinks, upcoming } from '../systems/roadmap.js';

function levelBar(job) {
  const s = G.state;
  const L = jobLevel(s, job), xp = s.jobs[job].xp, a = xpForLevel(L, job), b = xpForLevel(L + 1, job);
  const max = L >= maxLevelOf(job);
  return h('div', { style: { flex: 1 } }, bar(max ? 1 : (xp - a) / Math.max(1, b - a), max ? 'max level' : `${Math.floor(xp)} / ${b} xp`, 'xp'));
}
// Mastery is recorded but hidden in chapter 1 (SPEC §2.4): views only show the job level bar.
export function masteryPanel(types, job) {
  if (!job) return null;
  if (ROADMAP_JOBS.includes(job)) return roadmapStrip(job);
  return h('div.panel', h('div.row', h('span.small', `${JOB_NAMES[job]} Lv ${jobLevel(G.state, job)}`), levelBar(job)));
}
const lockText = n => { const b = nodeLockBoss(n); return b ? `🔒 beat ${b.name}` : ''; };
// Level, XP bar, next nodes; clicking unrolls the full roadmap.
export function roadmapStrip(job) {
  const s = G.state, L = jobLevel(s, job);
  const next = upcoming(s, job, 3);
  const nodeEl = n => {
    const ok = nodeUnlocked(s, n), reached = L >= n.level;
    const links = crossLinks(n);
    return h('li.rmnode' + (ok ? '.done' : reached ? '.locked' : ''), { 'data-node': n.key },
      h('span.small.dim', `Lv ${n.level} `), nodeText(n),
      !ok && n.lock ? h('span.small.bad', ` ${lockText(n)}`) : null,
      links.length ? h('div.small.dim', `→ used in ${links.join('; ')}`) : null);
  };
  const levels = [...new Set(roadmapNodes(job).map(n => n.level))];
  return h('details.panel.roadmap', { 'data-roadmap': job },
    h('summary', h('div.row', h('b', `${JOB_NAMES[job]} Lv ${L}`), levelBar(job)),
      h('div.small.rmnext', next.length ? ['Next: ', next.map(n => `Lv ${n.level}: ${nodeText(n)}${n.lock && L >= n.level ? ` (${lockText(n)})` : ''}`).join(' · '), ' ▾'] : 'Roadmap complete ▾')),
    h('ol.rmlist', levels.map(lv => roadmapNodes(job).filter(n => n.level === lv).map(nodeEl))));
}
export const newTag = () => h('span.tag.new', 'NEW');
