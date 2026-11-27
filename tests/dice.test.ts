import { afterEach, describe, expect, it } from 'vitest';
import { avgDice, d20, maxDice, parseDice, roll, seedRng, resetRng, setRng } from '../src/engine/dice';

afterEach(() => resetRng());
const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };
const forDie = (face: number, sides: number) => (face - 1) / sides + 1e-9; // rng value that yields `face`

describe('dice', () => {
  it('parses compound expressions', () => {
    expect(parseDice('2d6+1d4+2')).toEqual([{ count: 2, sides: 6, mod: 0 }, { count: 1, sides: 4, mod: 0 }, { count: 0, sides: 0, mod: 2 }]);
    expect(avgDice('2d6+3')).toBe(10);
    expect(maxDice('1d8+1d6+1')).toBe(15);
  });
  it('rolls stay in range over many trials', () => {
    seedRng(42);
    for (let i = 0; i < 2000; i++) { const r = roll('3d6+2'); expect(r.total).toBeGreaterThanOrEqual(5); expect(r.total).toBeLessThanOrEqual(20); }
  });
  it('crits double the dice but not the modifier', () => {
    setRng(() => 0.999999); // every die max
    expect(roll('1d8+3').total).toBe(11);
    expect(roll('1d8+3', { crit: true }).total).toBe(19);
  });
  it('d20 advantage keeps the higher, disadvantage the lower', () => {
    setRng(seq([forDie(5, 20), forDie(17, 20)]));
    const a = d20(true); expect(a.dice).toEqual([5, 17]); expect(a.kept).toBe(17); expect(a.adv).toBe('adv');
    setRng(seq([forDie(5, 20), forDie(17, 20)]));
    const d = d20(false, true); expect(d.kept).toBe(5); expect(d.adv).toBe('dis');
  });
  it('advantage and disadvantage cancel out', () => {
    setRng(seq([forDie(12, 20)]));
    const r = d20(true, true); expect(r.dice.length).toBe(1); expect(r.adv).toBeUndefined();
  });
  it('flags natural 20 and natural 1', () => {
    setRng(seq([forDie(20, 20)])); expect(d20().crit).toBe(true);
    setRng(seq([forDie(1, 20)])); expect(d20().fumble).toBe(true);
  });
  it('halfling luck rerolls a natural 1', () => {
    setRng(seq([forDie(1, 20), forDie(14, 20)]));
    const r = d20(false, false, true); expect(r.kept).toBe(14); expect(r.rerolledOne).toBe(true); expect(r.fumble).toBe(false);
  });
  it('seeded RNG is deterministic', () => {
    seedRng(7); const a = [roll('1d20').total, roll('1d20').total, roll('1d20').total];
    seedRng(7); const b = [roll('1d20').total, roll('1d20').total, roll('1d20').total];
    expect(a).toEqual(b);
  });
});
