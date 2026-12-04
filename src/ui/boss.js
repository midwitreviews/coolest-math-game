// Boss screen (SPEC §7): the boss card with its HP, an OpenStax-style word problem (one or more parts),
// mistake diagnosis, Cheat Sheets, Study (a worked example from another template), and hit juice.
import { sfx } from '../audio.js';
import { h, mount, bar, btn } from './dom.js';
import { G, now, markDirty, save, setProblem } from '../game.js';
import { viewTitle } from './layout.js';
import { stepsList } from './problem.js';
import { bossAnswer } from './bossanswer.js';
import { currentBoss, bossMaxHP, bossMinHits, bossProblem, newBossProblem, attemptBoss, ensureBoss, damageFor, bossWaitText,
  hitsToKill, activeBosses, useCheatSheet } from '../systems/boss.js';
import { correctInput, maxTriesOf } from '../systems/bossgrade.js';
import { generateBossProblem, OPENSTAX_PROBLEMS } from '../bosses/index.js';
import { BOSSES } from '../content/bosses.js';
import { computeStats } from '../systems/stats.js';
import { PROBLEMS } from '../problems/registry.js';
import { fmtSI } from '../format.js';
import { modal, toast } from './modal.js';
import { quip } from '../content/cassie.js';
import { B } from '../balance.js';
import { manualPage } from './manual.js';
import { showEnding } from './ending.js';

export function openManualModal(type) {
  modal(`Training Manual: ${PROBLEMS[type].title}`, manualPage(type), [{ label: 'Close' }]);
}
const LETTERS = 'abcdefgh';
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function replay(el, cls) { if (!el || reduced()) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function floater(host, text, cls = '') {
  if (!host) return;
  const f = h('div.dmgpop' + (cls ? '.' + cls : ''), text);
  host.appendChild(f);
  setTimeout(() => f.remove(), 1300);
}
const partLabel = (p, i) => (p.parts.length > 1 ? `(${LETTERS[i]})` : '');

// A finished or example problem, all parts with their worked solutions.
function solutionView(p) {
  return h('div.solution', h('div.prompt.small-prompt', p.intro),
    p.parts.map((pt, i) => h('div.solpart', pt.q ? h('div.partq', pt.q) : null, stepsList(pt.steps),
      p.results?.[i] ? h('div.small', p.results[i] === 'missed' ? h('span.bad', '✗ missed') : h('span.good', p.results[i] === 'half' ? '✓ hit (half damage)' : '✓ hit')) : null)));
}

function bossScreen(root) {
  const body = h('div');
  root.append(viewTitle('boss', '💀 Current Boss'), body);
  let feedback = null, lastFinished = null, juice = null;

  function openStudy(b, p) {
    const ex = generateBossProblem(b.id, G.rng.fork(), p?.template);
    modal(`Study: ${ex.title}`, h('div.study',
      h('p.small.dim', `A worked example of another kind of problem this boss asks. Modelled on OpenStax Chapter 1 ${ex.openstax}.`),
      solutionView({ ...ex, results: [] }),
      h('div.row', btn(`📚 Training Manual: ${PROBLEMS[b.manual]?.title ?? b.manual}`, () => openManualModal(b.manual)),
        h('a', { href: OPENSTAX_PROBLEMS, target: '_blank', rel: 'noopener' }, 'OpenStax Chapter 1 problems ↗'))),
    [{ label: 'Close' }]);
  }

  function submit(input) {
    const s = G.state;
    const r = attemptBoss(s, input, G.rng, now());
    if (!r.valid) { toast(r.msg, 'bad'); return; }
    if (r.correct) {
      feedback = h('div.result.good.hitbanner', h('b', 'HIT! '), `${fmtSI(r.dmg, 'N')} damage`,
        r.half ? ' (Cheat Sheet: half damage)' : '', r.precisionMult > 1 ? ` · precision ×${r.precisionMult}` : '',
        r.problemDone && !r.defeated ? h('span.dim', ' · Next problem below.') : '');
      juice = { kind: 'hit', text: `−${fmtSI(r.dmg, 'N')}`, crit: r.precisionMult > 1 };
    } else if (!r.revealed) {
      feedback = h('div.result.bad', h('b', 'Not accepted. '), r.hint, h('div.small.dim', `${r.triesLeft} ${r.triesLeft === 1 ? 'try' : 'tries'} left on this ${r.part && G.state.boss.problem?.parts.length > 1 ? 'part' : 'problem'}.`));
      juice = { kind: 'miss' };
    } else {
      feedback = h('div.result.bad', h('b', 'Out of tries. '), r.hint, h('div', 'The answer was ', h('b', r.part.answerText), '. Worked solution:'),
        stepsList(r.part.steps), r.problemDone ? h('div.small.dim', 'No damage this time. A new problem is below.') : h('div.small.dim', 'On to the next part.'));
      juice = { kind: 'miss' };
    }
    if (r.finished) lastFinished = r.finished;
    markDirty('stats', 'side', 'inv'); save();
    if (r.defeated) {
      const b = BOSSES[s.boss.idx - 1];
      const nb = currentBoss(s), nwait = nb ? bossWaitText(s, nb) : '';
      draw();
      modal(`Defeated: ${b.name}`, h('div.defeat',
        h('div.stamp', 'EVALUATION PASSED'), h('div.bigicon', b.icon),
        h('div.unlocked-banner', 'UNLOCKED'), h('p.big', b.unlockText + '.'),
        nb ? h('p.small', nwait || `Next: ${nb.icon} ${nb.name}.`) : null,
        r.rewardLines?.length ? h('p', `Rewards: ${r.rewardLines.join(', ')}`) : null,
        h('p.cassie', `CASSIE: ${quip('bossClear', G.rng)}`)),
      [{ label: 'Continue', onClick: () => { if (!currentBoss(s) && !s.demoEndSeen) { s.demoEndSeen = true; save(); showEnding(); } } }]);
      return;
    }
    draw();
  }

  function draw() {
    const s = G.state;
    const b = ensureBoss(s);
    if (!b) { setProblem(null); mount(body, h('div.panel', h('h2', 'Chapter 2: coming soon'), h('p.good', 'Every chapter 1 evaluation is passed.'), btn('Show run stats', showEnding, 'primary')), schedule()); return; }
    const wait = bossWaitText(s, b);
    if (wait) {
      setProblem(null);
      mount(body, h('div.panel.bosscard.waiting', h('div.bossportrait', b.icon),
        h('div.bossinfo', h('div.bosssec', `§${b.section} · ${b.topic}`), h('h2.bossname', b.name), h('p.dim', b.blurb), h('p.warn', wait),
          h('p.small.dim', 'Some evaluations wait until a job has taught you their maths.'))), schedule());
      return;
    }
    const p = bossProblem(s, G.rng); save();
    const part = p.parts[p.part];
    setProblem({ ...part, prompt: `${p.intro} ${part.q}` });
    const force = computeStats(s, now()).force, max = bossMaxHP(b), mh = bossMinHits(b), hp = Math.max(0, s.boss.hp);
    const dmg = damageFor(force, max, 1, mh), solves = hitsToKill(hp, force, max, mh);
    const sheets = s.inv.cheat_sheet ?? 0, maxSheet = part.steps.length - 1;
    const tries = maxTriesOf(part);
    const ans = bossAnswer(part, p, submit);
    const card = h('div.panel.bosscard',
      h('div.bossportrait', b.icon),
      h('div.bossinfo',
        h('div.bosssec', `§${b.section} · ${b.topic}`), h('h2.bossname', b.name),
        h('div.bosstaunt', `“${b.taunt}”`),
        bar(hp / max, `${fmtSI(hp, 'N')} / ${fmtSI(max, 'N')}`, 'hp.big'),
        h('div.bossstats', h('span', 'Force ', h('b.amber', fmtSI(force, 'N'))), h('span', 'per hit ', h('b', fmtSI(dmg, 'N')), dmg < force - 1e-9 ? h('span.dim', ` (cap: at least ${mh} hits)`) : ''),
          h('span', 'hits to kill ', h('b.hitsbig', String(solves))), s.unlocks.precision ? h('span.dim', 'precision: within 0.1% ×1.5, 0.5% ×1.2') : null)));
    const multi = p.parts.length > 1;
    const probCard = h('div.panel.probcard',
      h('div.probhead', h('span.probtitle', p.title), h('a.ostag', { href: OPENSTAX_PROBLEMS, target: '_blank', rel: 'noopener', title: 'This problem is modelled on these OpenStax end-of-chapter problems' }, `OpenStax Ch. 1 · ${p.openstax}`)),
      h('div.prompt', p.intro),
      multi ? h('div.partlist', p.parts.map((pt, i) => h('div.partline' + (i < p.part ? '.done' : i === p.part ? '.now' : '.later'),
        h('span.partq', pt.q), i < p.part ? h('span.partres', p.results[i] === 'missed' ? h('span.bad', '✗ ') : h('span.good', '✓ '), pt.answerText) : null))) : h('div.partq.lead', part.q),
      multi ? h('div.small.dim', `Part ${partLabel(p, p.part)}: every correct part is a hit. Later parts use the exact values of earlier ones.`) : null,
      ans,
      h('div.row.probtools',
        h('span.tries', 'tries ', Array.from({ length: tries }, (_, i) => h('i' + (i < tries - p.tries ? '.on' : '')))),
        btn('📚 Study', () => openStudy(b, p)),
        sheets > 0 || p.sheet > 0 ? btn(p.sheet ? 'Next step' : `📝 Cheat Sheet (${sheets})`, () => { if (useCheatSheet(s)) { markDirty('inv'); save(); draw(); } }, '', { disabled: p.sheet >= maxSheet, title: 'Reveals the next step. This hit then deals half damage.' }) : null,
        btn('🔄 New problem', () => { newBossProblem(s, G.rng); feedback = null; save(); draw(); }, '', { title: 'Swap for a different problem. No penalty.' })),
      p.sheet ? h('div.sheet', h('div.small.dim', 'Cheat Sheet (this hit will deal half damage; the final answer is yours to type):'), stepsList(part.steps, p.sheet)) : null,
      feedback);
    mount(body, card, probCard,
      lastFinished ? h('details.panel.inset.prevsol', h('summary', `Worked solution: the previous problem (${lastFinished.title})`), solutionView(lastFinished)) : null,
      schedule());
    if (juice?.kind) sfx(juice.kind);
    if (juice?.kind === 'hit') { replay(card, 'hit'); floater(card, juice.text, juice.crit ? 'crit' : ''); replay(card.querySelector('.bar.hp'), 'drain'); }
    else if (juice?.kind === 'miss') replay(ans, 'shake');
    juice = null;
    ans.focus();
  }
  draw();
  return {
    autoplay() { const part = G.state.boss.problem?.parts[G.state.boss.problem.part]; if (part) submit(correctInput(part)); },
  };
}
function schedule() {
  const s = G.state;
  return h('div.panel', h('h3', 'Evaluation schedule'), h('table.t.schedule',
    activeBosses().map((b, i) => h('tr', { cls: i < s.boss.idx ? 'good' : i === s.boss.idx ? 'rare' : 'faint' },
      h('td', i < s.boss.idx ? '✓' : i === s.boss.idx ? '▶' : '·'), h('td', b.icon), h('td', `§${b.section}`), h('td', h('b', b.name)),
      h('td.small', b.topic), h('td.small', i <= s.boss.idx ? b.unlockText : '???'),
      h('td.small.dim', i >= s.boss.idx && B.bossRequires[b.id] ? `waits for ${B.bossRequires[b.id].job} Lv ${B.bossRequires[b.id].level}` : '')))));
}
export const bossView = { render: root => bossScreen(root) };
