// Concept checks: 4% chance per minigame round (SPEC §2.8).
import { h, btn } from './dom.js';
import { G, now, save, markDirty } from '../game.js';
import { B } from '../balance.js';
import { CONCEPTS } from '../content/concepts.js';
import { modal } from './modal.js';
import { quip } from '../content/cassie.js';
import { grantConceptBuff } from '../systems/buffs.js';
import { currentBoss } from '../systems/boss.js';
import { JOB_NAMES } from '../systems/jobs.js';
import { emit } from '../events.js';

export function maybeConcept(job, force = false) {
  if (!force && !G.rng.chance(B.concepts.chancePerRound)) return false;
  const ch = currentBoss(G.state)?.ch ?? 3;
  const pool = CONCEPTS.filter(c => c.ch <= ch);
  const c = G.rng.pick(pool);
  const order = G.rng.shuffle(c.c.map((t, i) => i));
  let m;
  const answer = i => {
    m.close();
    if (i === c.a) { grantConceptBuff(G.state, job, now()); emit('concept', `Concept check passed: +${B.concepts.buffMult * 100}% ${JOB_NAMES[job]} output for 10 min.`); modal('Correct', h('p.cassie', quip('conceptRight', G.rng))); }
    else modal('Incorrect', h('div', h('p', `The answer was: ${c.c[c.a]}`), h('p.cassie', quip('conceptWrong', G.rng))));
    markDirty('stats'); save();
  };
  m = modal('CASSIE: Pop quiz', h('div', h('p.cassie', 'Concept check. One try. Get it right for +10% output in this job for 10 minutes.'),
    h('p', h('b', c.q)), h('div.choices', order.map(i => btn(c.c[i], () => answer(i))))), [], { locked: true });
  return true;
}
