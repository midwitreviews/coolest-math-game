// Balance report (DESIGN.md §15): runs the simulated player (tests/balance/player.mjs) for each
// profile and session shape over several seeds, and prints the median time to every landmark,
// in minutes of active play (and wall-clock time for on/off sessions), against B.sim.targets.
//   node tests/balance.mjs                 all profiles, continuous play
//   node tests/balance.mjs --casual        on/off sessions too
//   node tests/balance.mjs --trace average one run's purchase log
// Exits non-zero if the average player, playing continuously, lands a stage outside its window.
import { B } from '../src/balance.js';
import { play, LANDMARKS } from './balance/player.mjs';

const args = process.argv.slice(2);
const SEEDS = Array.from({ length: 15 }, (_, i) => i + 1); // exam luck is noisy: 15 runs per profile
// A run that never reached the landmark counts as never (Infinity), so the median is honest.
const median = xs => { const a = xs.map(x => x ?? Infinity).sort((p, q) => p - q), m = a[Math.floor(a.length / 2)]; return m === Infinity ? undefined : m; };
const fmt = sec => (sec === undefined ? '  —  ' : (sec / 60).toFixed(0).padStart(5));

if (args[0] === '--trace') {
  const r = play({ profile: args[1] ?? 'average', trace: true });
  console.log(r.log.join('\n'));
  process.exit(0);
}

const profiles = Object.keys(B.sim.profiles), sessions = args.includes('--casual') ? ['active', 'casual'] : ['active'];
const runs = {};
for (const session of sessions) for (const profile of profiles) runs[`${profile}/${session}`] = SEEDS.map(seed => play({ profile, session, seed }));

const cols = Object.keys(runs);
console.log(`Median minutes of active play to each landmark (${SEEDS.length} seeds; casual also shows wall-clock hours)\n`);
console.log('landmark'.padEnd(18) + cols.map(c => c.padStart(18)).join('') + '   target (average/active)');
for (const [name] of LANDMARKS) {
  const cells = cols.map(c => {
    const a = median(runs[c].map(r => r.hit[name]?.active)), w = median(runs[c].map(r => r.hit[name]?.wall));
    return (c.endsWith('casual') && w !== undefined ? `${fmt(a)} (${(w / 3600).toFixed(1)}h)` : fmt(a)).padStart(18);
  });
  const t = B.sim.targets[name];
  console.log(name.padEnd(18) + cells.join('') + (t ? `   ${t[0]}–${t[1]}` : ''));
}

// Income over time for the average player (orders of magnitude, DESIGN.md §3.1).
const avg = runs['average/active'][0];
console.log('\nAverage player, seed 1: money and idle income by active time');
for (const m of [5, 15, 30, 60, 90, 120, 180, 240].filter(m => avg.snaps[m])) {
  const sn = avg.snaps[m];
  console.log(`  ${String(m).padStart(3)} min   $${sn.money.toFixed(0).padStart(8)}   idle $${sn.income.toFixed(2)}/s`);
}
const st = avg.s.stats;
console.log(`  hand served ${st.handServed} ($${st.handEarned.toFixed(0)}), machines ${st.machineServed} ($${st.machineEarned.toFixed(0)}), walkouts ${st.walkouts}, crates ${avg.s.cargo.crates}`);

let bad = 0;
console.log('\nTarget check (average player, continuous play):');
for (const [name, [lo, hi]] of Object.entries(B.sim.targets)) {
  const m = median(runs['average/active'].map(r => r.hit[name]?.active));
  const mins = m === undefined ? Infinity : m / 60, ok = mins >= lo && mins <= hi;
  if (!ok) bad++;
  console.log(`  ${ok ? '✓' : '✗'} ${name.padEnd(12)} ${m === undefined ? 'never' : mins.toFixed(0).padStart(4) + ' min'}   target ${lo}–${hi}`);
}
process.exit(bad ? 1 : 0);
