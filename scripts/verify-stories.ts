import { readdirSync } from 'node:fs';
import { ADVENTURES, MISSIONS } from '../src/stories';
import { simulate, staticCheck } from './storycheck';

const art = new Set(readdirSync(new URL('../public/art', import.meta.url)).map((f) => f.replace(/\.webp$/, '')));
let fail = false;
const runs = Number(process.env.RUNS ?? 2000);
const missionStats: string[] = [];
for (const a of [...ADVENTURES, ...MISSIONS]) {
  const st = staticCheck(a, art);
  const isMission = a.kind === 'mission';
  const sim = simulate(a, isMission ? Math.max(200, Math.floor(runs / 5)) : runs);
  if (isMission) {
    const f = Object.values(sim.fights)[0];
    const missedM = st.endings.filter((e) => !sim.endingsHit[e]);
    const unv = a.nodes.map((n) => n.id).filter((id) => !sim.nodesHit.has(id));
    const tot = f ? f.win + f.lose + f.fled : 0;
    missionStats.push(`  ${a.id.padEnd(16)} Lv ${a.mission!.minLevel}-${a.mission!.maxLevel}  static ${st.errors.length ? 'X' : 'ok'}  endings ${st.endings.length - missedM.length}/${st.endings.length}  nodes ${sim.nodesHit.size}/${st.nodes}  fight win ${tot ? Math.round((f!.win / tot) * 100) : 0}%  deaths ${sim.deaths}/${sim.runs} redos ${sim.redos}`);
    st.errors.forEach((e) => missionStats.push('    X ' + e));
    if (st.errors.length || missedM.length || sim.stuck.length || sim.errors.length || sim.loops || unv.length) { fail = true; missionStats.push(`    X missed: ${missedM.join(',')} unvisited: ${unv.join(',')} stuck: ${sim.stuck.length} errors: ${sim.errors.slice(0, 2).join(' | ')}`); }
    continue;
  }
  const missed = st.endings.filter((e) => !sim.endingsHit[e]);
  const unvisited = a.nodes.map((n) => n.id).filter((id) => !sim.nodesHit.has(id));
  console.log(`\n=== ${a.title} (${a.id}) ===`);
  console.log(`nodes: ${st.nodes}  endings: ${st.endings.length} (${st.endings.join(', ')})`);
  console.log(`static errors: ${st.errors.length}`); st.errors.forEach((e) => console.log('  ✖ ' + e));
  console.log(`simulated runs: ${runs}; endings reached:`);
  for (const e of st.endings) console.log(`  ${sim.endingsHit[e] ? '✔' : '✖'} ${e}: ${sim.endingsHit[e] ?? 0}`);
  console.log(`nodes visited in simulation: ${sim.nodesHit.size}/${st.nodes}${unvisited.length ? '  (never visited: ' + unvisited.join(', ') + ')' : ''}`);
  console.log(`stuck states: ${sim.stuck.length}${sim.stuck.length ? ' ' + [...new Set(sim.stuck)].join(', ') : ''}; loops: ${sim.loops}; runtime errors: ${sim.errors.length}; hero deaths (permadeath): ${sim.deaths}; redos used: ${sim.redos}`);
  sim.errors.slice(0, 5).forEach((e) => console.log('  ✖ ' + e));
  if (st.errors.length || missed.length || sim.stuck.length || sim.errors.length || sim.loops || unvisited.length) fail = true;
}
console.log(`\n=== Guild missions (${MISSIONS.length}) ===`);
missionStats.forEach((l) => console.log(l));
console.log(fail ? '\nSTORY CHECK: FAILED' : '\nSTORY CHECK: ALL GOOD');
process.exit(fail ? 1 : 0);
