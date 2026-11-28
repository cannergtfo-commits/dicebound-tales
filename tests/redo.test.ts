import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assignByPriority, createCharacter, STANDARD_ARRAY } from '../src/engine/rules';
import { beginCampaign } from '../src/engine/state';
import { choicesFor, choose, enterNode, finishCombat, startAdventure } from '../src/engine/story';
import { buyRedo, canRedo, grantRedo, MAX_REDO, markRedoPoint, redoCount, redoPrice, spendRedo, killHero } from '../src/engine/redo';
import { archiveFallen, deleteFallen, deserialize, FALLEN_KEY, loadFallen, loadGame, saveGame, serialize } from '../src/engine/save';
import { resetRng, seedRng, setRng } from '../src/engine/dice';
import { MISSIONS } from '../src/stories';
import type { FxEvent, GameState } from '../src/engine/types';

class MemStore { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, String(v)); } removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); } key() { return null; } get length() { return this.m.size; } }
beforeEach(() => { (globalThis as unknown as { localStorage: MemStore }).localStorage = new MemStore(); });
afterEach(() => { resetRng(); delete (globalThis as unknown as { localStorage?: MemStore }).localStorage; });

const mk = (name = 'Redo Test', level = 1) => beginCampaign(createCharacter({ name, race: 'human', cls: 'fighter', background: 'soldier', portrait: 'portrait_fighter', base: assignByPriority(STANDARD_ARRAY, 'fighter'), level }));
const wolves = MISSIONS.find((m) => m.id === 'm_wolves_0')!;

/** Start the wolves mission and drop the party into the fight; returns once it's the hero's turn. */
function intoFight(s: GameState) {
  seedRng(7);
  const ev: FxEvent[] = [];
  startAdventure(s, wolves.id, ev);
  enterNode(s, 'm_wolves_0_fight', ev);
  expect(s.combat).toBeTruthy();
  expect(s.redoPoint?.label).toMatch(/start of your turn/);
}
/** Force the fight to end with the hero down and alone. */
function loseFight(s: GameState) {
  const c = s.combat!; const hu = c.units.find((u) => u.id === 'hero')!;
  hu.down = true; hu.hp = 0; s.hero.hp = 0; c.over = 'lose';
}

describe('redo charges', () => {
  it('new heroes start with 2 and the cap is a hard 2', () => {
    const s = mk(); const ev: FxEvent[] = [];
    expect(redoCount(s)).toBe(2);
    expect(MAX_REDO).toBe(2);
    s.gold = 10000;
    expect(buyRedo(s, ev)).toBe(false); // full
    expect(s.gold).toBe(10000);
    for (let i = 0; i < 5; i++) grantRedo(s, ev, 'test');
    expect(redoCount(s)).toBe(2);
    expect(s.gold).toBeGreaterThan(10000); // overflow converted to gold
  });
  it('buying a charge costs gold scaled with level and refuses when broke', () => {
    const s = mk('Buyer', 4); const ev: FxEvent[] = [];
    s.redo = 0; s.gold = redoPrice(4) - 1;
    expect(buyRedo(s, ev)).toBe(false);
    s.gold = redoPrice(4) * 3;
    expect(buyRedo(s, ev)).toBe(true);
    expect(buyRedo(s, ev)).toBe(true);
    expect(buyRedo(s, ev)).toBe(false);
    expect(redoCount(s)).toBe(2);
    expect(s.gold).toBe(redoPrice(4));
    expect(redoPrice(1)).toBeLessThan(redoPrice(10));
  });
  it('a Redo restores the exact state before the last choice and spends one charge', () => {
    seedRng(3);
    const s = mk(); const ev: FxEvent[] = [];
    startAdventure(s, 'gloamwood', ev);
    const before = JSON.parse(serialize(s)) as GameState;
    choose(s, choicesFor(s)[0].index, ev);
    expect(s.node).not.toBe(before.node);
    expect(canRedo(s)).toBe(true);
    expect(spendRedo(s, ev)).toBe(true);
    expect(s.node).toBe(before.node);
    expect(s.gold).toBe(before.gold);
    expect(s.flags).toEqual(before.flags);
    expect(s.hero).toEqual(before.hero);
    expect(redoCount(s)).toBe(1);
    expect(s.redoPoint).toBeUndefined();
    expect(spendRedo(s, ev)).toBe(false); // nothing to rewind until the next choice
  });
  it('no Redo with 0 charges, and rewinding never refunds charges gained later', () => {
    const s = mk(); const ev: FxEvent[] = [];
    startAdventure(s, 'gloamwood', ev);
    s.redo = 1; markRedoPoint(s, 'test');
    s.redo = 2; // e.g. a charge gained after the snapshot
    spendRedo(s, ev);
    expect(redoCount(s)).toBe(0);
    markRedoPoint(s, 'again');
    expect(canRedo(s)).toBe(false);
    expect(spendRedo(s, ev)).toBe(false);
  });
});

describe('non-gold recharges', () => {
  it('every 3rd completed mission grants a charge; a good tale ending grants one', () => {
    const s = mk(); const ev: FxEvent[] = [];
    startAdventure(s, wolves.id, ev);
    s.redo = 0; s.stats!.missions = 2;
    enterNode(s, 'm_wolves_0_done', ev);
    expect(s.stats!.missions).toBe(3);
    expect(redoCount(s)).toBe(1);
    startAdventure(s, 'gloamwood', ev);
    const good = 'a1_end_dawn';
    enterNode(s, good, ev);
    expect(redoCount(s)).toBe(2);
    const gold = s.gold;
    startAdventure(s, 'gloamwood', ev);
    enterNode(s, good, ev); // full: converts to gold
    expect(redoCount(s)).toBe(2);
    expect(s.gold).toBeGreaterThan(gold);
  });
});

describe('death and Redo', () => {
  it('a lost fight while dying rolls the last death saves; failing them kills the hero', () => {
    const s = mk(); intoFight(s); loseFight(s);
    setRng(() => 0); // every d20 is a 1
    finishCombat(s, []);
    expect(s.dead).toBeTruthy();
    expect(s.dead!.cause).toMatch(/Slain by/);
    expect(s.dead!.mission).toBe(true);
  });
  it('surviving the death saves continues the story on the lose branch', () => {
    const s = mk(); intoFight(s); loseFight(s);
    setRng(() => 0.99); // natural 20
    finishCombat(s, []);
    expect(s.dead).toBeUndefined();
    expect(s.node).toBe(wolves.nodes.find((n) => n.id === 'm_wolves_0_fight')!.combat!.lose);
  });
  it('a Redo on the death screen rewinds the fatal turn (user requirement)', () => {
    const s = mk(); intoFight(s); loseFight(s);
    setRng(() => 0); finishCombat(s, []);
    expect(s.dead).toBeTruthy();
    expect(canRedo(s)).toBe(true);
    expect(spendRedo(s, [])).toBe(true);
    expect(s.dead).toBeUndefined();
    expect(s.combat).toBeTruthy();
    expect(s.combat!.over).toBeUndefined();
    expect(s.hero.hp).toBeGreaterThan(0);
    expect(redoCount(s)).toBe(1);
  });
  it('with 0 charges, death cannot be undone', () => {
    const s = mk(); intoFight(s); s.redo = 0; loseFight(s);
    setRng(() => 0); finishCombat(s, []);
    expect(s.dead).toBeTruthy();
    expect(canRedo(s)).toBe(false);
  });
});

describe('Hall of the Fallen', () => {
  it('permadeath moves the full hero record to the archive and erases their saves', () => {
    const s = mk('Doomed Dana', 3); s.gold = 321; s.stats!.endings.push('gloamwood:dawn');
    const other = mk('Lucky Lou');
    saveGame(s, 'auto'); saveGame(s, '2'); saveGame(other, '3');
    killHero(s, { cause: 'Slain by Dire Wolf', place: 'The Fold', tale: 'Howls at the Fold', taleId: 'm_wolves_0', node: 'm_wolves_0_fight', mission: true }, []);
    const rec = archiveFallen(s);
    const hall = loadFallen();
    expect(hall).toHaveLength(1);
    expect(hall[0].hero.name).toBe('Doomed Dana');
    expect(hall[0].hero.level).toBe(3);
    expect(hall[0].gold).toBe(321);
    expect(hall[0].stats.endings).toContain('gloamwood:dawn');
    expect(hall[0].death.cause).toBe('Slain by Dire Wolf');
    expect(hall[0].hero.equipped).toEqual(s.hero.equipped);
    expect(loadGame('auto')).toBeNull();
    expect(loadGame('2')).toBeNull();
    expect(loadGame('3')?.hero.name).toBe('Lucky Lou');
    deleteFallen(rec.id);
    expect(loadFallen()).toHaveLength(0);
  });
  it('old archive formats are migrated and junk is ignored', () => {
    const s = mk('Old Timer');
    localStorage.setItem(FALLEN_KEY, JSON.stringify({ heroes: [{ hero: s.hero, death: { cause: 'Old age', place: 'Home', tale: '', taleId: '', node: '', at: 5, mission: false } }, { nope: 1 }] }));
    const hall = loadFallen();
    expect(hall).toHaveLength(1);
    expect(hall[0].stats.missions).toBe(0);
    expect(hall[0].inventory).toEqual([]);
    localStorage.setItem(FALLEN_KEY, 'garbage');
    expect(loadFallen()).toEqual([]);
  });
});

describe('save migration (v2 -> v3)', () => {
  it('existing heroes get 2 Redo charges; bad values are clamped', () => {
    const s = mk() as GameState;
    delete s.redo; s.profileVersion = 2;
    const back = deserialize(serialize(s))!;
    expect(back.redo).toBe(2);
    expect(back.profileVersion).toBe(3);
    const s2 = mk(); s2.redo = 9;
    expect(deserialize(serialize(s2))!.redo).toBe(2);
    const s3 = mk(); s3.redo = 0;
    expect(deserialize(serialize(s3))!.redo).toBe(0);
  });
  it('a dead hero stays dead after reload (no escaping permadeath by restarting)', () => {
    const s = mk(); intoFight(s); loseFight(s);
    setRng(() => 0); finishCombat(s, []);
    const back = deserialize(serialize(s))!;
    expect(back.dead).toBeTruthy();
    expect(canRedo(back)).toBe(true);
  });
});

describe('QA 1.1.1: a second death in the same fight can still use a remaining charge', () => {
  it('keeps the combat redo point after a death rewind', async () => {
    const { startCombat, isPlayerTurn } = await import('../src/engine/combat');
    const { canRedoNow } = await import('../src/engine/redo');
    seedRng(5);
    const s = mk(); const ev: FxEvent[] = [];
    startAdventure(s, 'gloamwood', ev);
    startCombat(s, { enemies: ['goblin'], win: 'a1_crossroads', lose: 'a1_crossroads' }, s.node!, ev);
    expect(isPlayerTurn(s)).toBe(true);
    const die = () => {
      const hu = s.combat!.units.find((u) => u.id === 'hero')!;
      hu.hp = 0; hu.down = true; s.hero.hp = 0; s.hero.deathSaves = { s: 0, f: 3 }; s.combat!.over = 'lose';
      finishCombat(s, ev);
    };
    die();
    expect(s.dead).toBeTruthy();
    expect(redoCount(s)).toBe(2);
    expect(spendRedo(s, ev)).toBe(true);
    expect(s.combat).toBeTruthy();
    expect(redoCount(s)).toBe(1);
    expect(canRedoNow(s)).toBe(false); // standing on the point: the normal Redo button stays off
    die(); // killed again before the next turn starts
    expect(s.dead).toBeTruthy();
    expect(canRedo(s)).toBe(true); // ...but the death screen can still spend the last charge
    expect(spendRedo(s, ev)).toBe(true);
    expect(redoCount(s)).toBe(0);
    expect(s.dead).toBeFalsy();
  });
});
