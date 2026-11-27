import { CLASSES } from '../src/engine/srd';
import type { ClassId, FxEvent } from '../src/engine/types';
import { createCharacter, assignByPriority, STANDARD_ARRAY } from '../src/engine/rules';
import { newGame, joinCompanion, ensureLevel } from '../src/engine/state';
import { startCombat } from '../src/engine/combat';
import { isPlayerTurn } from '../src/engine/combat';
import { autoTurn } from './storycheck';
import { seedRng } from '../src/engine/dice';
const [enemiesArg, lvl, comps] = [process.argv[2] ?? 'wolf,wolf,wolf', Number(process.argv[3] ?? 1), (process.argv[4] ?? '').split(',').filter(Boolean)];
seedRng(7);
for (const cls of Object.keys(CLASSES) as ClassId[]) {
  let w = 0, rounds = 0, hpLeft = 0; const N = 400;
  for (let i = 0; i < N; i++) {
    const s = newGame(createCharacter({ name: 'T', race: 'human', cls, background: 'soldier', portrait: '', base: assignByPriority(STANDARD_ARRAY, cls) }));
    const ev: FxEvent[] = [];
    ensureLevel(s, lvl, ev); while (s.pendingLevels) { const { applyLevelUp } = require('../src/engine/state'); applyLevelUp(s, 'avg'); }
    for (const c of comps) joinCompanion(s, c, ev);
    startCombat(s, { enemies: enemiesArg.split(','), win: 'x', lose: 'y' }, 'n', ev);
    let g = 0; while (!s.combat!.over && g++ < 200) { if (isPlayerTurn(s)) autoTurn(s, ev); else break; }
    if (s.combat!.over === 'win') { w++; hpLeft += s.hero.hp / s.hero.maxHp; }
    rounds += s.combat!.round ?? 0;
  }
  console.log(`${cls.padEnd(10)} win ${(100 * w / N).toFixed(0)}%  avgRounds ${(rounds / N).toFixed(1)}  hp% on win ${(100 * hpLeft / Math.max(1, w)).toFixed(0)}`);
}
