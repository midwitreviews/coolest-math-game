// Boss screen (and Incident screen, which reuses it).
import { h, mount, bar, btn } from './dom.js';
import { G, now, markDirty, save, setProblem, pending } from '../game.js';
import { viewTitle, showTab } from './layout.js';
import { answerBox, stepsList } from './problem.js';
import { currentBoss, bossMaxHP, bossProblem, attemptBoss, ensureBoss, damageFor, bossType, bossWaitText, hitsToKill, activeBosses } from '../systems/boss.js';
import { incidentDef, incidentProblem, attemptIncident } from '../systems/incidents.js';
import { BOSSES } from '../content/bosses.js';
import { computeStats } from '../systems/stats.js';
import { PROBLEMS } from '../problems/registry.js';
import { fmtSI, fmtTime } from '../format.js';
import { modal, toast } from './modal.js';
import { remove } from '../systems/inventory.js';
import { quip } from '../content/cassie.js';
import { B } from '../balance.js';
import { manualPage } from './manual.js';
import { showEnding } from './ending.js';

export function openManualModal(type) {
  modal(`Training Manual: ${PROBLEMS[type].title}`, manualPage(type), [{ label: 'Close' }]);
}

function bossScreen(root, mode) {
  let problem = null, sheetSteps = 0, result = null;
  const isInc = mode === 'incident';
  const body = h('div');
  root.append(viewTitle(isInc ? 'incident' : 'boss', isInc ? '🚨 Incident' : '💀 Current Boss'), body);
  const next = () => {
    const s = G.state, a = s.incidents.active;
    problem = isInc
      ? (a ? pending('incident', () => incidentProblem(s, G.rng), `${a.id}:${a.expiresAt}:${a.attempts}`) : null)
      : (ensureBoss(s) && !bossWaitText(s) ? pending('boss', () => bossProblem(s, G.rng), `${s.boss.idx}:${s.boss.phase}:${s.boss.attempts ?? 0}`) : null);
    sheetSteps = 0; setProblem(problem); draw();
  };
  function submit(v) {
    const s = G.state;
    const p = problem;
    const r = isInc ? attemptIncident(s, p, v, G.rng, now()) : attemptBoss(s, p, v, G.rng, now());
    if (!r.valid) { toast('Enter a number.', 'bad'); return; }
    const ans = p.grade === 'sigfig' ? p.answerStr : (+p.answer.toPrecision(5)).toString();
    if (!r.correct) result = h('div.result.bad', `Incorrect. The answer was ${ans} ${p.unit}. `, h('span.cassie.dim', quip('bossFail', G.rng)));
    else result = h('div.result.good', `Correct! ${fmtSI(r.dmg, 'N')} damage${r.precisionMult > 1 ? ` (precision ×${r.precisionMult})` : ''}.`,
      r.phaseCleared ? ' Phase cleared!' : '', r.bonusLines?.length ? ` Overkill loot: ${r.bonusLines.join(', ')}.` : '');
    markDirty('stats', 'side', 'inv'); save();
    if (r.defeated) {
      if (isInc) { modal('Incident resolved', h('div', h('p', `Loot: ${r.lines.join(', ')}`), h('p.cassie', quip('bossClear', G.rng)))); markDirty('side'); showTab('boss'); return; }
      const b = BOSSES[s.boss.idx - 1];
      const nb = currentBoss(s), nwait = nb ? bossWaitText(s, nb) : '';
      modal(`Defeated: ${b.name}`, h('div', h('div.unlocked-banner', 'UNLOCKED'), h('p.big', b.unlockText + '.'),
        nb ? h('p.small', nwait || `Next: ${nb.name}.`) : null,
        r.rewardLines?.length ? h('p', `Rewards: ${r.rewardLines.join(', ')}`) : null,
        r.bonusLines?.length ? h('p', `Overkill loot: ${r.bonusLines.join(', ')}`) : null,
        h('p.cassie', `CASSIE: ${quip('bossClear', G.rng)}`)), [{ label: 'Continue', onClick: () => { if (!currentBoss(s) && !s.demoEndSeen) { s.demoEndSeen = true; save(); showEnding(); } } }]);
    }
    next();
  }
  function draw() {
    const s = G.state;
    let title, blurb, hp, max, phaseTxt = '', type;
    if (isInc) {
      const d = incidentDef(s), a = s.incidents.active;
      if (!d) { mount(body, h('p.dim', 'No incident right now. Enjoy the quiet; it never lasts.')); return; }
      title = d.name; blurb = d.blurb; hp = a.hp; max = a.max; type = problem?.type;
      phaseTxt = ` · resolves itself in ${fmtTime(a.expiresAt - now())}`;
    } else {
      const b = ensureBoss(s);
      if (!b) { mount(body, h('div.panel', h('h2', 'Chapter 2: coming soon'), h('p.good', 'Every chapter 1 evaluation is passed.'), btn('Show run stats', showEnding, 'primary'))); return; }
      const wait = bossWaitText(s, b);
      if (wait) { mount(body, h('div.panel', h('h2', `${b.section} · ${b.name}`), h('p.dim', b.blurb), h('p.warn', wait), h('p.small.dim', 'Some evaluations wait until a job has taught you their maths.')), bossList()); return; }
      title = `${b.section} · ${b.name}`; blurb = b.blurb; hp = s.boss.hp; max = bossMaxHP(b); type = bossType(b, s);
      if (b.cert) phaseTxt = ` · phase ${s.boss.phase + 1} of ${b.phases.length}`;
    }
    const force = computeStats(s, now()).force;
    const dmg = damageFor(force, max);
    const solves = hitsToKill(hp, force, max);
    const sheets = s.inv.cheat_sheet ?? 0;
    const ab = answerBox(problem, submit);
    mount(body,
      h('div.panel', h('h2', title + phaseTxt), h('p.dim', blurb),
        bar(hp / max, `${fmtSI(Math.max(0, hp), 'N')} / ${fmtSI(max, 'N')}`, 'hp'),
        bar(dmg / max, `one hit: ${fmtSI(dmg, 'N')}`, 'force'),
        h('p.small', `Your Force: ${fmtSI(force, 'N')}. Each correct answer deals ${fmtSI(dmg, 'N')}${dmg < force - 1e-9 ? ` (capped: no boss falls in fewer than ${B.boss.minHits} hits)` : ''}. Hits to kill: ${solves}.`,
          s.unlocks.precision ? ' Precision bonus: within 0.1% ×1.5, within 0.5% ×1.2.' : ''),
        h('p.small.dim', `Tolerance: ${problem.grade === 'angle' ? `±${B.boss.angleTolDeg}°` : problem.grade === 'log' ? `within ×${B.boss.fermiFactor}` : problem.grade === 'sigfig' ? 'exact value with the correct number of significant figures' : problem.grade === 'abs' ? 'exact' : `within ${B.boss.tolerance * 100}%`}. Wrong answers cost nothing; every attempt rerolls the numbers.`)),
      h('div.panel', h('div.small.dim', `Problem: ${PROBLEMS[problem.type].title} (OpenStax ${PROBLEMS[problem.type].section})`),
        h('div.prompt', problem.prompt), ab,
        h('div.row', { style: { marginTop: '8px' } },
          btn('📚 Study', () => openManualModal(problem.type)),
          sheets > 0 || sheetSteps > 0 ? btn(sheetSteps ? 'Next step' : `📝 Use Cheat Sheet (${sheets})`, () => {
            if (!sheetSteps) { if (!remove(s, 'cheat_sheet', 1)) return; markDirty('inv'); }
            sheetSteps = Math.min(sheetSteps + 1, problem.steps.length - 1); draw();
          }, '', { disabled: sheetSteps >= problem.steps.length - 1 }) : null),
        sheetSteps ? h('div', h('div.small.dim', 'Cheat Sheet (the final answer is yours to type):'), stepsList(problem.steps, sheetSteps)) : null,
        result));
    ab.focus();
    if (!isInc) body.append(bossList());
  }
  next();
  return {
    tick() { if (isInc && !G.state.incidents.active) draw(); },
    autoplay() { const p = problem; submit(p.grade === 'sigfig' ? p.answerStr : String(p.answer)); },
  };
}
function bossList() {
  const s = G.state;
  return h('div.panel', h('h3', 'Evaluation schedule'), h('table.t',
    activeBosses().map((b, i) => h('tr', { cls: i < s.boss.idx ? 'good' : i === s.boss.idx ? 'rare' : 'faint' },
      h('td', i < s.boss.idx ? '✓' : i === s.boss.idx ? '▶' : '·'), h('td', b.section), h('td', b.name),
      h('td.small', b.cert ? b.phases.join(' → ') : b.types.join(' / ')), h('td.small', i <= s.boss.idx ? b.unlockText : '???'), h('td.small.dim', i >= s.boss.idx && B.bossRequires[b.id] ? `waits for ${B.bossRequires[b.id].job} Lv ${B.bossRequires[b.id].level}` : '')))));
}
export const bossView = { render: root => bossScreen(root, 'boss') };
export const incidentView = { render: root => bossScreen(root, 'incident') };
