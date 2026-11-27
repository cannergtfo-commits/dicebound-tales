import { describe, expect, it } from 'vitest';
import { MISSIONS, BANDS, bandFor } from '../src/stories';
import { simulate, staticCheck } from '../scripts/storycheck';
import { assignByPriority, createCharacter, STANDARD_ARRAY } from '../src/engine/rules';
import { beginCampaign, stats } from '../src/engine/state';
import { serialize, deserialize } from '../src/engine/save';
import { startAdventure } from '../src/engine/story';
import { itemInfo } from '../src/engine/items';
import { BOARD_SIZE, PROFILE_VERSION, SHOP, buy, ensureBoard, missionById, refreshBoard, refreshCost, renameHero, sell, sellPrice, setPortrait } from '../src/engine/profile';
import type { FxEvent, GameState } from '../src/engine/types';

const hero = (level = 1) => beginCampaign(createCharacter({ name: 'Profile Test', race: 'human', cls: 'fighter', background: 'soldier', portrait: 'portrait_fighter', base: assignByPriority(STANDARD_ARRAY, 'fighter'), level }));

describe('guild missions', () => {
  it('every band has at least 3 missions and bandFor covers levels 1-10', () => {
    BANDS.forEach((_, b) => expect(MISSIONS.filter((m) => m.mission!.band === b).length).toBeGreaterThanOrEqual(3));
    for (let l = 1; l <= 10; l++) expect(bandFor(l)).toBe(Math.floor((l - 1) / 2));
    expect(MISSIONS.some((m) => m.mission!.repeatable)).toBe(true);
    expect(MISSIONS.some((m) => !m.mission!.repeatable)).toBe(true);
  });
  for (const m of MISSIONS) {
    it(`${m.id}: static graph ok and every ending reachable in simulation`, () => {
      const st = staticCheck(m);
      expect(st.errors).toEqual([]);
      const r = simulate(m, 500, 11);
      expect(r.errors).toEqual([]);
      expect(r.stuck).toEqual([]);
      for (const e of st.endings) expect(r.endingsHit[e] ?? 0, e).toBeGreaterThan(0);
    });
  }
  it('starting a mission keeps the hero level and resets mission flags', () => {
    const s = hero(1);
    s.flags['m_old'] = true;
    startAdventure(s, MISSIONS[0].id, []);
    expect(s.hero.level).toBe(1);
    expect(s.flags['m_old']).toBeFalsy();
  });
});

describe('missions board', () => {
  it('offers level-appropriate missions and rotates', () => {
    for (const lvl of [1, 4, 7, 10]) {
      const s = hero(lvl);
      const b = ensureBoard(s);
      expect(b.offers.length).toBeGreaterThan(0);
      expect(b.offers.length).toBeLessThanOrEqual(BOARD_SIZE);
      for (const id of b.offers) {
        const m = missionById(id)!;
        expect(m.mission!.minLevel).toBeLessThanOrEqual(lvl);
        expect(m.mission!.band).toBeGreaterThanOrEqual(bandFor(lvl) - 1);
      }
    }
  });
  it('first refresh each day is free, later ones cost gold', () => {
    const s = hero(3); s.gold = 0; ensureBoard(s);
    expect(refreshCost(s)).toBe(0);
    expect(refreshBoard(s, [])).toBe(true);
    expect(refreshCost(s)).toBeGreaterThan(0);
    expect(refreshBoard(s, [])).toBe(false);
    s.gold = 100;
    expect(refreshBoard(s, [])).toBe(true);
    expect(s.gold).toBe(100 - 10 * (bandFor(3) + 1));
  });
  it('finished one-time contracts leave the board', () => {
    const s = hero(5);
    const c = MISSIONS.find((m) => !m.mission!.repeatable && m.mission!.band === bandFor(5))!;
    stats(s).missionsDone[c.id] = 1;
    s.board = { offers: [c.id], seed: 1, refreshes: 0, day: 'x' };
    expect(ensureBoard(s).offers).not.toContain(c.id);
  });
});

describe('shop', () => {
  it('every shop item resolves to a real SRD item', () => {
    for (const it of SHOP) expect(itemInfo(it.id).name, it.id).not.toBe(it.id);
  });
  it('buy and sell move gold and items', () => {
    const s = hero(1); s.gold = 60;
    const ev: FxEvent[] = [];
    expect(buy(s, 'potion', ev)).toBe(true);
    expect(s.gold).toBe(10);
    expect(buy(s, 'potion', ev)).toBe(false);
    expect(buy(s, 'plate', ev)).toBe(false); // level-gated
    const before = s.gold;
    expect(sell(s, 'potion', ev)).toBe(true);
    expect(s.gold).toBe(before + 25);
    expect(sellPrice('tamscarf')).toBe(0);
  });
});

describe('hero profile', () => {
  it('migrates an old save: fills stats and endings from completed tales', () => {
    const s = hero(2) as GameState & Record<string, unknown>;
    delete (s as Partial<GameState>).stats; delete (s as Partial<GameState>).profileVersion; delete (s as Partial<GameState>).board;
    s.completed = { gloamwood: 'a1_end_rescue' } as GameState['completed'];
    const back = deserialize(serialize(s))!;
    expect(back.profileVersion).toBe(PROFILE_VERSION);
    expect(stats(back).tales).toBe(1);
    expect(stats(back).endings).toContain('gloamwood:a1_end_rescue');
    expect(back.hero.level).toBe(2);
  });
  it('rename and portrait edits are validated', () => {
    const s = hero();
    renameHero(s, '   '); expect(s.hero.name).toBe('Profile Test');
    renameHero(s, 'Aeloria Swiftbrook'); expect(s.hero.name).toBe('Aeloria Swiftbrook');
    setPortrait(s, 'nope'); expect(s.hero.portrait).toBe('portrait_fighter');
    setPortrait(s, 'portrait_wizard'); expect(s.hero.portrait).toBe('portrait_wizard');
  });
});
