import { afterEach, describe, expect, it } from 'vitest';
import { applyRace, armorClass, assignByPriority, check, createCharacter, levelForXp, levelUp, mod, pointBuyCost, profBonus, skillMod, slotsFor, STANDARD_ARRAY, attacksPerTurn, saveMod } from '../src/engine/rules';
import { resetRng, setRng } from '../src/engine/dice';
import type { ClassId } from '../src/engine/types';

afterEach(() => resetRng());
const hero = (cls: ClassId, race: 'human' | 'elf' | 'dwarf' | 'halfling' = 'human') => createCharacter({ name: 'T', race, cls, background: 'soldier', portrait: '', base: assignByPriority(STANDARD_ARRAY, cls) });

describe('ability math', () => {
  it('modifiers follow the SRD table', () => {
    expect([1, 8, 9, 10, 11, 12, 15, 20].map(mod)).toEqual([-5, -1, -1, 0, 0, 1, 2, 5]);
    expect([1, 4, 5, 8, 9].map(profBonus)).toEqual([2, 2, 3, 3, 4]);
  });
  it('point buy costs 27 for the standard spread', () => {
    expect(pointBuyCost({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(27);
    expect(pointBuyCost({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 })).toBe(0);
  });
  it('racial bonuses apply', () => {
    const b = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    expect(applyRace(b, 'elf').dex).toBe(12);
    expect(applyRace(b, 'human').cha).toBe(11);
  });
  it('class priority puts the best score in the key ability', () => {
    expect(assignByPriority(STANDARD_ARRAY, 'wizard').int).toBe(15);
    expect(assignByPriority(STANDARD_ARRAY, 'rogue').dex).toBe(15);
  });
});

describe('characters', () => {
  it('level 1 HP = max hit die + CON', () => {
    const f = hero('fighter'); // CON 14+1 = 15 -> +2
    expect(f.maxHp).toBe(10 + mod(f.scores.con));
    const d = hero('wizard', 'dwarf');
    expect(d.maxHp).toBe(6 + mod(d.scores.con) + 1); // dwarven toughness
  });
  it('AC: fighter defense style, barbarian unarmored defense', () => {
    const f = hero('fighter');
    expect(armorClass(f)).toBe(16 + 2 + 1); // chain mail + shield + Defense
    const b = hero('barbarian');
    expect(armorClass(b)).toBe(10 + mod(b.scores.dex) + mod(b.scores.con));
  });
  it('rogue expertise doubles proficiency in stealth', () => {
    const r = hero('rogue');
    expect(skillMod(r, 'stealth')).toBe(mod(r.scores.dex) + 2 * profBonus(1));
  });
  it('saving throw proficiencies', () => {
    const w = hero('wizard');
    expect(saveMod(w, 'int')).toBe(mod(w.scores.int) + 2);
    expect(saveMod(w, 'str')).toBe(mod(w.scores.str));
  });
  it('spell slots follow full and half caster tables', () => {
    expect(slotsFor('wizard', 1)).toEqual([2]);
    expect(slotsFor('wizard', 5)).toEqual([4, 3, 2]);
    expect(slotsFor('paladin', 1)).toEqual([]);
    expect(slotsFor('paladin', 2)).toEqual([2]);
    expect(slotsFor('fighter', 5)).toEqual([]);
  });
  it('XP thresholds and level up', () => {
    expect([0, 299, 300, 900, 2700, 6500, 14000, 63999, 64000, 999999].map(levelForXp)).toEqual([1, 1, 2, 3, 4, 5, 6, 9, 10, 10]);
    const w = hero('wizard'); const hp = w.maxHp;
    const r = levelUp(w, 'avg');
    expect(r.level).toBe(2); expect(w.maxHp).toBe(hp + 4 + mod(w.scores.con));
    expect(w.maxSlots).toEqual([3]);
  });
  it('ASI at level 4 raises abilities (max 20)', () => {
    const f = createCharacter({ name: 'T', race: 'human', cls: 'fighter', background: 'soldier', portrait: '', base: assignByPriority(STANDARD_ARRAY, 'fighter'), level: 3 });
    const before = f.scores.str;
    levelUp(f, 'avg', ['str', 'str']);
    expect(f.scores.str).toBe(Math.min(20, before + 2));
  });
  it('extra attack at level 5 for martial classes', () => {
    const f = createCharacter({ name: 'T', race: 'human', cls: 'fighter', background: 'soldier', portrait: '', base: assignByPriority(STANDARD_ARRAY, 'fighter'), level: 5 });
    expect(attacksPerTurn(f)).toBe(2);
    expect(attacksPerTurn(hero('wizard'))).toBe(1);
  });
});

describe('checks', () => {
  const at = (face: number) => () => (face - 1) / 20 + 1e-9;
  it('total vs DC', () => { setRng(at(10)); const r = check(3, 13); expect(r.total).toBe(13); expect(r.success).toBe(true); setRng(at(9)); expect(check(3, 13).success).toBe(false); });
  it('natural 20 always succeeds, natural 1 always fails', () => {
    setRng(at(20)); expect(check(-5, 30).success).toBe(true);
    setRng(at(1)); expect(check(15, 5).success).toBe(false);
  });
});
