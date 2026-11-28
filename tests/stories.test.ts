import { describe, expect, it } from 'vitest';
import { ADVENTURES } from '../src/stories';
import { simulate, staticCheck } from '../scripts/storycheck';
import { serialize, deserialize } from '../src/engine/save';
import { assignByPriority, createCharacter, STANDARD_ARRAY } from '../src/engine/rules';
import { beginCampaign } from '../src/engine/state';
import { startAdventure, choose, choicesFor } from '../src/engine/story';
import lyra from '../src/dm/persona.lyra.json';

describe('story graphs', () => {
  for (const a of ADVENTURES) {
    it(`${a.title}: no dead links, every node reachable, >= 3 endings`, () => {
      const r = staticCheck(a);
      expect(r.errors).toEqual([]);
      expect(r.endings.length).toBeGreaterThanOrEqual(3);
      expect(a.nodes.length).toBeGreaterThanOrEqual(30);
    });
    it(`${a.title}: simulated playthroughs hit every ending without getting stuck`, () => {
      const r = simulate(a, 800, 77);
      expect(r.errors).toEqual([]);
      expect(r.stuck).toEqual([]);
      for (const e of r.endingsHit ? a.nodes.filter((n) => n.ending) : []) expect(r.endingsHit[e.id] ?? 0, e.id).toBeGreaterThan(0);
    });
  }
});

describe('saves & persona', () => {
  it('round-trips a game mid-adventure', () => {
    const s = beginCampaign(createCharacter({ name: 'Save Test', race: 'elf', cls: 'wizard', background: 'scholar', portrait: '', base: assignByPriority(STANDARD_ARRAY, 'wizard') }));
    startAdventure(s, 'gloamwood', []);
    choose(s, choicesFor(s)[0].index, []);
    const back = deserialize(serialize(s))!;
    expect(back.hero.name).toBe('Save Test');
    expect(back.node).toBe(s.node);
    expect(deserialize('{"nope":1}')).toBeNull();
    expect(deserialize('garbage')).toBeNull();
  });
  it('Lyra persona has lines for every DM category the engine uses', () => {
    const needed = ['greeting', 'creation', 'statsRolled', 'adventureStart', 'checkSuccess', 'checkFail', 'crit', 'fumble', 'fumbleSave', 'clever', 'choice', 'combatStart', 'playerHit', 'playerMiss', 'playerHurt', 'lowHp', 'victory', 'flee', 'levelUp', 'companionJoin', 'companionLeave', 'companionDown', 'itemUse', 'loot', 'death', 'deathSaveSuccess', 'deathSaveFail', 'endingGood', 'endingBitter', 'endingDark', 'outro', 'pip', 'rest'];
    const lines = (lyra as { lines: Record<string, unknown[]> }).lines;
    for (const k of needed) expect(lines[k]?.length ?? 0, k).toBeGreaterThan(0);
  });
});

describe('QA 1.1.1 balance guard', () => {
  it('a quiet route still reaches Mother Thornskin at level 2 or higher', async () => {
    const { enterNode } = await import('../src/engine/story');
    const s = beginCampaign(createCharacter({ name: 'Q', race: 'elf', cls: 'ranger', background: 'soldier', portrait: '', base: assignByPriority(STANDARD_ARRAY, 'ranger') }));
    startAdventure(s, 'gloamwood', []);
    expect(s.hero.level).toBe(1);
    enterNode(s, 'a1_approach', []);
    expect(s.hero.level).toBeGreaterThanOrEqual(2);
    expect(s.hero.hp).toBe(s.hero.maxHp);
  });
});
