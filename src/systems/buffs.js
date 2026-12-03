// Concept-check job buffs. (Timed drink buffs were removed in save v2.)
import { B } from '../balance.js';

export function conceptBuff(state, job, now = Date.now()) {
  const t = state.buffs.concept?.[job];
  return t && t > now ? B.concepts.buffMult : 0;
}
export function grantConceptBuff(state, job, now = Date.now()) {
  state.buffs.concept = state.buffs.concept || {};
  state.buffs.concept[job] = now + B.concepts.buffMs;
}
