import { afterEach, describe, expect, it } from 'vitest';
import type { FxEvent } from '../src/engine/types';
import { assignByPriority, createCharacter, STANDARD_ARRAY } from '../src/engine/rules';
import { beginCampaign, joinCompanion, applyEffects } from '../src/engine/state';
import { startCombat, isPlayerTurn, playerAct, enemies, allies, difficultyScale, applyDamage } from '../src/engine/combat';
import { seedRng, resetRng, setRng, roll } from '../src/engine/dice';
import { MONSTERS } from '../src/engine/srd';

afterEach(() => resetRng());
const game = (cls: 'fighter' | 'wizard' | 'cleric' | 'rogue' = 'fighter') => beginCampaign(createCharacter({ name: 'T', race: 'human', cls, background: 'soldier', portrait: '', base: assignByPriority(STANDARD_ARRAY, cls) }));

describe('combat engine', () => {
  it('starts combat with initiative order and reaches the player turn', () => {
    seedRng(3);
    const s = game(); const ev: FxEvent[] = [];
    startCombat(s, { enemies: ['goblin', 'goblin'], win: 'w', lose: 'l' }, 'n', ev);
    expect(s.combat!.order.length).toBe(3);
    expect(enemies(s).map((u) => u.name)).toEqual(['Goblin Raider 1', 'Goblin Raider 2']);
    expect(isPlayerTurn(s) || !!s.combat!.over).toBe(true);
    expect(ev.some((e) => e.type === 'roll' && e.label === 'Initiative')).toBe(true);
  });
  it('scales enemy HP to party size and difficulty', () => {
    const s = game(); s.difficulty = 'hard';
    startCombat(s, { enemies: ['orc'], win: 'w', lose: 'l' }, 'n', []);
    expect(enemies(s)[0].maxHp).toBe(MONSTERS.orc.hp);
    const t = game(); t.difficulty = 'story';
    expect(difficultyScale(t, 1).hp).toBeLessThan(difficultyScale(t, 3).hp);
  });
  it('attacks emit roll + damage/miss events and damage reduces HP', () => {
    seedRng(11);
    const s = game(); let dmgSeen = false;
    for (let i = 0; i < 40 && !dmgSeen; i++) {
      const ev: FxEvent[] = [];
      s.combat = undefined; s.hero.hp = s.hero.maxHp;
      startCombat(s, { enemies: ['orc'], win: 'w', lose: 'l' }, 'n', ev);
      if (!isPlayerTurn(s)) continue;
      const t = enemies(s)[0]; const before = t.hp;
      const ev2: FxEvent[] = [];
      playerAct(s, { kind: 'attack', target: t.id }, ev2);
      expect(ev2.some((e) => e.type === 'roll' && e.who === 'hero')).toBe(true);
      const d = ev2.find((e) => e.type === 'damage' && e.target === t.id);
      if (d && d.type === 'damage') { dmgSeen = true; expect(d.hpAfter).toBe(Math.max(0, before - d.amount)); }
    }
    expect(dmgSeen).toBe(true);
  });
  it('fights resolve to win or lose', () => {
    seedRng(5);
    for (let i = 0; i < 30; i++) {
      const s = game('fighter'); const ev: FxEvent[] = [];
      startCombat(s, { enemies: ['kobold', 'kobold'], win: 'w', lose: 'l' }, 'n', ev);
      let g = 0;
      while (!s.combat!.over && g++ < 200) { const t = enemies(s).find((u) => !u.down && u.hp > 0)!; playerAct(s, { kind: 'attack', target: t.id }, ev); }
      expect(['win', 'lose']).toContain(s.combat!.over);
    }
  });
  it('healing potion in combat heals and is consumed', () => {
    seedRng(2);
    const s = game(); const ev: FxEvent[] = [];
    startCombat(s, { enemies: ['kobold'], win: 'w', lose: 'l' }, 'n', ev);
    if (!isPlayerTurn(s)) return;
    const u = allies(s).find((a) => a.id === 'hero')!; u.hp = 1; s.hero.hp = 1;
    const potions = s.inventory.find((i) => i.id === 'potion')!.qty;
    const ev2: FxEvent[] = [];
    playerAct(s, { kind: 'item', item: 'potion' }, ev2);
    expect(ev2.some((e) => e.type === 'heal' && e.target === 'hero' && e.amount >= 4)).toBe(true);
    expect(s.inventory.find((i) => i.id === 'potion')?.qty ?? 0).toBe(potions - 1);
  });
  it('wizard spends a slot on Magic Missile which never misses', () => {
    seedRng(9);
    const s = game('wizard'); const ev: FxEvent[] = [];
    startCombat(s, { enemies: ['orc'], win: 'w', lose: 'l' }, 'n', ev);
    if (!isPlayerTurn(s)) return;
    const t = enemies(s)[0];
    const ev2: FxEvent[] = [];
    playerAct(s, { kind: 'cast', spell: 'magicmissile', target: t.id, slot: 1 }, ev2);
    expect(s.hero.slots[0]).toBe(1);
    expect(ev2.filter((e) => e.type === 'damage' && e.target === t.id).length).toBeGreaterThanOrEqual(1);
  });
  it('companions join (max 3) and fight', () => {
    const s = game(); const ev: FxEvent[] = [];
    for (const c of ['posy', 'sela', 'borin', 'caddoc']) joinCompanion(s, c, ev);
    expect(Object.values(s.companions).filter((c) => c.inParty).length).toBe(3);
    expect(s.companions.posy.inParty).toBe(false); // earliest joined went home
    startCombat(s, { enemies: ['goblin'], win: 'w', lose: 'l' }, 'n', ev);
    expect(allies(s).length).toBe(4);
  });
  it('approval drop below -4 makes a companion leave and records a consequence', () => {
    const s = game(); const ev: FxEvent[] = [];
    joinCompanion(s, 'gorrash', ev);
    applyEffects(s, [{ approve: { id: 'gorrash', n: -5 } }], ev);
    expect(s.companions.gorrash.inParty).toBe(false);
    expect(s.companions.gorrash.left).toBe(true);
    expect(s.consequences.some((c) => c.includes('Gorrash'))).toBe(true);
  });
  it('story damage never kills outside combat', () => {
    const s = game(); s.hero.hp = 2;
    applyEffects(s, [{ damage: '10d10' }], []);
    expect(s.hero.hp).toBe(1);
  });
});

describe('limited monster attacks (QA 1.1.1)', () => {
  it("Vesk casts Inflict Wounds at most twice per fight, then uses his dagger", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      seedRng(seed);
      const s = game('fighter'); const ev: FxEvent[] = [];
      s.hero.maxHp = 999; s.hero.hp = 999;
      startCombat(s, { enemies: ['fanatic'], win: 'w', lose: 'l' }, 'n', ev);
      const hero = s.combat!.units.find((u) => u.id === 'hero')!; hero.maxHp = 999; hero.hp = 999;
      const foe = enemies(s)[0]; foe.hp = foe.maxHp = 999;
      for (let i = 0; i < 12 && !s.combat!.over; i++) if (isPlayerTurn(s)) playerAct(s, { kind: 'dodge' }, ev);
      expect(s.combat!.round).toBeGreaterThanOrEqual(6);
      const casts = ev.filter((e) => e.type === 'roll' && String((e as { label?: string }).label).includes('Inflict Wounds')).length;
      expect(casts).toBeGreaterThan(0);
      expect(casts).toBeLessThanOrEqual(2);
      expect(foe.uses?.['Inflict Wounds']).toBe(casts);
    }
  });
});

describe('minimum damage on a hit (QA 1.1.3)', () => {
  it('deals at least 1 damage when the roll plus modifier is 0 or less, for heroes and monsters', () => {
    seedRng(1);
    const s = game(); const ev0: FxEvent[] = [];
    startCombat(s, { enemies: ['kobold'], win: 'w', lose: 'l' }, 'n', ev0);
    const foe = enemies(s)[0];
    const beforeFoe = foe.hp;
    const ev: FxEvent[] = [];
    applyDamage(s, foe, 0, 'bludgeoning', ev);
    expect(foe.hp).toBe(beforeFoe - 1);
    const dmg = ev.find((e) => e.type === 'damage' && e.target === foe.id);
    expect(dmg && dmg.type === 'damage' ? dmg.amount : -1).toBe(1);

    const hero = s.combat!.units.find((u) => u.id === 'hero')!;
    const beforeHero = hero.hp;
    const ev2: FxEvent[] = [];
    applyDamage(s, hero, 0, 'slashing', ev2);
    expect(hero.hp).toBe(beforeHero - 1);
    expect(s.hero.hp).toBe(beforeHero - 1);
    const dmg2 = ev2.find((e) => e.type === 'damage' && e.target === 'hero');
    expect(dmg2 && dmg2.type === 'damage' ? dmg2.amount : -1).toBe(1);
  });

  it('still deals 0 when the target is immune', () => {
    seedRng(1);
    const s = game();
    startCombat(s, { enemies: ['skeleton'], win: 'w', lose: 'l' }, 'n', []);
    const foe = enemies(s)[0];
    const before = foe.hp;
    const ev: FxEvent[] = [];
    applyDamage(s, foe, 8, 'poison', ev);
    expect(foe.hp).toBe(before);
    const dmg = ev.find((e) => e.type === 'damage' && e.target === foe.id);
    expect(dmg && dmg.type === 'damage' ? dmg.amount : -1).toBe(0);
  });

  it('a 1 on 1d6 with a −1 modifier still deals 1', () => {
    setRng(() => (1 - 1) / 6 + 1e-9); // force a 1 on d6
    expect(roll('1d6-1').total).toBe(0);
    const s = game();
    startCombat(s, { enemies: ['slime'], win: 'w', lose: 'l' }, 'n', []);
    const foe = enemies(s)[0];
    const before = foe.hp;
    const ev: FxEvent[] = [];
    applyDamage(s, foe, roll('1d6-1').total, 'bludgeoning', ev);
    expect(foe.hp).toBe(before - 1);
  });
});
