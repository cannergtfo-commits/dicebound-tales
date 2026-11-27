import { ADVENTURES } from '../src/stories';
import { simulate } from './storycheck';
for (const a of ADVENTURES) {
  const r = simulate(a, Number(process.env.RUNS ?? 1500), 99, 0);
  console.log(`\n== ${a.id} ==`);
  for (const [n, f] of Object.entries(r.fights)) { const t = f.win + f.lose + f.fled; console.log(`${n.padEnd(26)} n=${String(t).padStart(4)} win ${(100 * f.win / t).toFixed(0).padStart(3)}%  lose ${(100 * f.lose / t).toFixed(0).padStart(3)}%  party ${(f.party / t).toFixed(1)}`); }
  console.log(Object.entries(r.endingsHit).map(([k, v]) => `${k}:${v}`).join('  '));
  if (r.errors.length) console.log(r.errors.slice(0, 3));
}
