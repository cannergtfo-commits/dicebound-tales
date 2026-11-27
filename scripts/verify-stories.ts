import { readdirSync } from 'node:fs';
import { ADVENTURES } from '../src/stories';
import { simulate, staticCheck } from './storycheck';

const art = new Set(readdirSync(new URL('../public/art', import.meta.url)).map((f) => f.replace(/\.webp$/, '')));
let fail = false;
const runs = Number(process.env.RUNS ?? 2000);
for (const a of ADVENTURES) {
  const st = staticCheck(a, art);
  const sim = simulate(a, runs);
  const missed = st.endings.filter((e) => !sim.endingsHit[e]);
  const unvisited = a.nodes.map((n) => n.id).filter((id) => !sim.nodesHit.has(id));
  console.log(`\n=== ${a.title} (${a.id}) ===`);
  console.log(`nodes: ${st.nodes}  endings: ${st.endings.length} (${st.endings.join(', ')})`);
  console.log(`static errors: ${st.errors.length}`); st.errors.forEach((e) => console.log('  ✖ ' + e));
  console.log(`simulated runs: ${runs}; endings reached:`);
  for (const e of st.endings) console.log(`  ${sim.endingsHit[e] ? '✔' : '✖'} ${e}: ${sim.endingsHit[e] ?? 0}`);
  console.log(`nodes visited in simulation: ${sim.nodesHit.size}/${st.nodes}${unvisited.length ? '  (never visited: ' + unvisited.join(', ') + ')' : ''}`);
  console.log(`stuck states: ${sim.stuck.length}${sim.stuck.length ? ' ' + [...new Set(sim.stuck)].join(', ') : ''}; loops: ${sim.loops}; runtime errors: ${sim.errors.length}`);
  sim.errors.slice(0, 5).forEach((e) => console.log('  ✖ ' + e));
  if (st.errors.length || missed.length || sim.stuck.length || sim.errors.length || sim.loops || unvisited.length) fail = true;
}
console.log(fail ? '\nSTORY CHECK: FAILED' : '\nSTORY CHECK: ALL GOOD');
process.exit(fail ? 1 : 0);
