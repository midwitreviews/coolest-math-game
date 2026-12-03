// Concept checks: 4% chance per minigame round (SPEC §2.8).
import { h, btn } from './dom.js';
import { G, now, save, markDirty } from '../game.js';
import { B } from '../balance.js';
import { CONCEPTS } from '../content/concepts.js';
import { modal } from './modal.js';
import { quip } from '../content/cassie.js';
import { currentBoss } from '../systems/boss.js';
import { JOB_NAMES, addXp } from '../systems/jobs.js';
import { emit } from '../events.js';

export function maybeConcept(job, force = false) {
  if (!force && !G.rng.chance(B.concepts.chancePerRound)) return false;
  const ch = Math.min(currentBoss(G.state)?.ch ?? 1, B.content.maxChapter);
  const pool = CONCEPTS.filter(c => c.ch <= ch);
  const c = G.rng.pick(pool);
  const order = G.rng.shuffle(c.c.map((t, i) => i));
  let m;
  const answer = i => {
    m.close();
    if (i === c.a) { addXp(G.state, job, B.concepts.xp); emit('concept', `Concept check passed: +${B.concepts.xp} ${JOB_NAMES[job]} XP.`); modal('Correct', h('div', h('p', `+${B.concepts.xp} ${JOB_NAMES[job]} XP.`), h('p.cassie', quip('conceptRight', G.rng)))); }
    else modal('Incorrect', h('div', h('p', `The answer was: ${c.c[c.a]}`), h('p.cassie', quip('conceptWrong', G.rng))));
    markDirty('stats'); save();
  };
  m = modal('CASSIE: Pop quiz', h('div', h('p.cassie', `Concept check. One try. Get it right for +${B.concepts.xp} ${JOB_NAMES[job]} XP.`),
    h('p', h('b', c.q)), h('div.choices', order.map(i => btn(c.c[i], () => answer(i))))), [], { locked: true });
  return true;
}
