import { ABILITIES, type Ability, type Character, type ClassId, type RaceId, type Scores, type Skill } from './types';
import { ARMOR, BACKGROUNDS, CLASSES, ASI_LEVELS, FULL_SLOTS, HALF_SLOTS, ITEMS, MAX_LEVEL, RACES, SKILL_ABILITY, SPELLS, WEAPONS, XP_LEVELS, type SpellDef, type WeaponDef } from './srd';
import { d20, die, roll } from './dice';

export const mod = (score: number) => Math.floor((score - 10) / 2);
export const fmtMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
export const profBonus = (level: number) => 2 + Math.floor((Math.max(1, level) - 1) / 4);

export const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUDGET = 27;
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export function pointBuyCost(s: Scores): number { return ABILITIES.reduce((t, a) => t + (POINT_COST[s[a]] ?? 99), 0); }

export function roll4d6(): { dice: number[]; total: number } {
  const dice = [die(6), die(6), die(6), die(6)];
  const sorted = [...dice].sort((a, b) => b - a);
  return { dice, total: sorted[0] + sorted[1] + sorted[2] };
}

export function assignByPriority(values: number[], cls: ClassId): Scores {
  const sorted = [...values].sort((a, b) => b - a);
  const out = {} as Scores;
  CLASSES[cls].priority.forEach((a, i) => (out[a] = sorted[i] ?? 8));
  return out;
}

export function applyRace(base: Scores, race: RaceId): Scores {
  const out = { ...base };
  const b = RACES[race].bonus;
  for (const a of ABILITIES) out[a] = Math.min(20, out[a] + (b[a] ?? 0));
  return out;
}

export function slotsFor(cls: ClassId, level: number): number[] {
  const c = CLASSES[cls].caster;
  if (!c) return [];
  return [...(c === 'full' ? FULL_SLOTS : HALF_SLOTS)[Math.min(level, MAX_LEVEL)]];
}

export function resourcesFor(ch: Pick<Character, 'cls' | 'level' | 'race' | 'scores'>): Record<string, number> {
  const r: Record<string, number> = {};
  if (ch.cls === 'fighter') { r.secondWind = 1; if (ch.level >= 2) r.actionSurge = 1; }
  if (ch.cls === 'barbarian') r.rage = ch.level >= 6 ? 4 : ch.level >= 3 ? 3 : 2;
  if (ch.cls === 'paladin') r.layOnHands = 5 * ch.level;
  if (ch.cls === 'bard') r.inspiration = Math.max(1, mod(ch.scores.cha));
  if (ch.cls === 'wizard') r.arcaneRecovery = 1;
  if (ch.race === 'dragonborn') r.breath = 1;
  if (ch.race === 'halforc') r.relentless = 1;
  return r;
}

export function hpForLevel1(cls: ClassId, scores: Scores, race: RaceId) {
  return CLASSES[cls].hitDie + mod(scores.con) + (race === 'dwarf' ? 1 : 0);
}
export function avgHpPerLevel(cls: ClassId, scores: Scores, race: RaceId) {
  return Math.floor(CLASSES[cls].hitDie / 2) + 1 + mod(scores.con) + (race === 'dwarf' ? 1 : 0);
}

export interface NewCharOpts { id?: string; name: string; race: RaceId; cls: ClassId; background: string; portrait: string; base: Scores; level?: number; isCompanion?: boolean; weapon?: string }

export function createCharacter(o: NewCharOpts): Character {
  const scores = applyRace(o.base, o.race);
  const c = CLASSES[o.cls];
  const bg = BACKGROUNDS.find((b) => b.id === o.background);
  const skills = Array.from(new Set<Skill>([...c.skills, ...(RACES[o.race].skills ?? []), ...(bg?.skills ?? [])]));
  const ch: Character = {
    id: o.id ?? 'hero', name: o.name, race: o.race, cls: o.cls, background: o.background, portrait: o.portrait,
    level: 1, xp: 0, base: { ...o.base }, scores, maxHp: 1, hp: 1, tempHp: 0, skills, saves: [...c.saves],
    equipped: { weapon: o.weapon ?? c.weapon, armor: c.armor, shield: c.shield ? 'shield' : undefined },
    slots: [], maxSlots: [], resources: {}, conditions: [], deathSaves: { s: 0, f: 0 }, isCompanion: o.isCompanion,
  };
  ch.maxHp = Math.max(1, hpForLevel1(o.cls, scores, o.race));
  ch.hp = ch.maxHp;
  ch.maxSlots = slotsFor(o.cls, 1); ch.slots = [...ch.maxSlots];
  ch.resources = resourcesFor(ch);
  const target = o.level ?? 1;
  while (ch.level < target) levelUp(ch, 'avg');
  ch.xp = XP_LEVELS[ch.level];
  return ch;
}

export interface LevelUpResult { level: number; hpGain: number; hpRoll?: number; features: string[]; asi: boolean }
export function levelUp(ch: Character, hpMode: 'avg' | 'roll' = 'avg', asi?: Ability[]): LevelUpResult {
  if (ch.level >= MAX_LEVEL) return { level: ch.level, hpGain: 0, features: [], asi: false };
  ch.level += 1;
  if (ASI_LEVELS.includes(ch.level)) {
    const picks = asi && asi.length ? asi : [CLASSES[ch.cls].priority[0], CLASSES[ch.cls].priority[0]];
    for (const a of picks) { ch.base[a] += 1; ch.scores[a] = Math.min(20, ch.scores[a] + 1); }
  }
  const hd = CLASSES[ch.cls].hitDie;
  const r = hpMode === 'roll' ? die(hd) : Math.floor(hd / 2) + 1;
  const gain = Math.max(1, r + mod(ch.scores.con) + (ch.race === 'dwarf' ? 1 : 0));
  ch.maxHp += gain; ch.hp += gain;
  ch.maxSlots = slotsFor(ch.cls, ch.level);
  ch.slots = [...ch.maxSlots];
  const old = ch.resources; ch.resources = { ...resourcesFor(ch) };
  for (const k of Object.keys(old)) if (k in ch.resources && k !== 'layOnHands') ch.resources[k] = Math.min(ch.resources[k], Math.max(old[k], ch.resources[k]));
  return { level: ch.level, hpGain: gain, hpRoll: hpMode === 'roll' ? r : undefined, features: CLASSES[ch.cls].features[ch.level] ?? [], asi: ASI_LEVELS.includes(ch.level) };
}

export function levelForXp(xp: number): number {
  let lvl = 1;
  for (let l = 1; l <= MAX_LEVEL; l++) if (xp >= XP_LEVELS[l]) lvl = l;
  return lvl;
}
export function nextLevelXp(level: number): number | null { return level >= MAX_LEVEL ? null : XP_LEVELS[level + 1]; }

export function armorClass(ch: Character, trinketAc = 0): number {
  const dex = mod(ch.scores.dex);
  let ac: number;
  const armor = ch.equipped.armor ? ARMOR[ch.equipped.armor] : undefined;
  if (armor) ac = armor.base + (armor.dexCap === undefined ? dex : Math.min(dex, armor.dexCap));
  else if (ch.cls === 'barbarian') ac = 10 + dex + mod(ch.scores.con);
  else ac = 10 + dex;
  if (ch.equipped.shield) ac += 2;
  if (ch.cls === 'fighter' && armor) ac += 1; // Defense style
  if (ch.cls === 'fighter' && ch.level >= 10) ac += 1; // second style
  const t = ch.equipped.trinket ? ITEMS[ch.equipped.trinket] : undefined;
  if (t?.acBonus) ac += t.acBonus;
  if (ch.conditions.some((c) => c.id === 'shielded')) ac += 2;
  return ac + trinketAc;
}

export function weaponOf(ch: Character): WeaponDef { return WEAPONS[ch.equipped.weapon ?? 'unarmed'] ?? WEAPONS.unarmed; }
export function attackAbility(ch: Character, w = weaponOf(ch)): Ability {
  if (w.ranged) return 'dex';
  if (w.finesse) return mod(ch.scores.dex) > mod(ch.scores.str) ? 'dex' : 'str';
  return 'str';
}
export function attackBonus(ch: Character, w = weaponOf(ch)): number {
  const a = attackAbility(ch, w);
  let b = mod(ch.scores[a]) + profBonus(ch.level) + (w.bonus ?? 0);
  if (w.ranged && ch.cls === 'ranger' && ch.level >= 2) b += 2;
  if ((ch.cls === 'fighter' && ch.level >= 6) || (ch.cls === 'rogue' && ch.level >= 10)) b += 1;
  return b;
}
export function damageMod(ch: Character, w = weaponOf(ch)): number { return mod(ch.scores[attackAbility(ch, w)]) + (w.bonus ?? 0); }
export function attacksPerTurn(ch: Character): number { return ch.level >= 5 && ['fighter', 'barbarian', 'paladin', 'ranger'].includes(ch.cls) ? 2 : 1; }

export function skillMod(ch: Character, s: Skill): number {
  const base = mod(ch.scores[SKILL_ABILITY[s]]);
  const prof = ch.skills.includes(s);
  let m = base + (prof ? profBonus(ch.level) : 0);
  if (prof && ch.cls === 'rogue' && (s === 'stealth' || s === 'sleight' || (ch.level >= 6 && (s === 'perception' || s === 'deception')))) m += profBonus(ch.level); // Expertise
  if (!prof && ch.cls === 'bard' && ch.level >= 2) m += Math.floor(profBonus(ch.level) / 2); // Jack of all trades
  return m;
}
export function saveMod(ch: Character, a: Ability): number {
  let m = mod(ch.scores[a]) + (ch.saves.includes(a) ? profBonus(ch.level) : 0);
  const t = ch.equipped.trinket ? ITEMS[ch.equipped.trinket] : undefined;
  if (t?.saveBonus) m += t.saveBonus;
  if (ch.cls === 'fighter' && ch.level >= 9) m += 2;
  if (ch.cls === 'paladin' && ch.level >= 6) m += Math.max(1, mod(ch.scores.cha));
  return m;
}
export function abilityCheckMod(ch: Character, a: Ability): number { return mod(ch.scores[a]); }

export function spellAbility(ch: Character): Ability | undefined { return CLASSES[ch.cls].castAbility; }
export function spellAttackBonus(ch: Character): number { const a = spellAbility(ch); return a ? mod(ch.scores[a]) + profBonus(ch.level) : 0; }
export function spellDc(ch: Character): number { const a = spellAbility(ch); return a ? 8 + mod(ch.scores[a]) + profBonus(ch.level) : 10; }
export function knownSpells(ch: Character): SpellDef[] {
  const maxLvl = ch.maxSlots.length;
  return Object.values(SPELLS).filter((s) => s.classes.includes(ch.cls) && s.level <= maxLvl && (s.level > 0 || CLASSES[ch.cls].caster === 'full'));
}
export function cantripDice(ch: Character, s: SpellDef): string { return ch.level >= 5 && s.scaling ? s.scaling : s.dice ?? '0'; }
export function sneakDice(ch: Character): string { return `${Math.ceil(ch.level / 2)}d6`; }

export function initiativeMod(ch: Character) { return mod(ch.scores.dex); }

export function shortRest(ch: Character) {
  const heal = Math.ceil(ch.maxHp / 2);
  ch.hp = Math.min(ch.maxHp, ch.hp + heal);
  if (ch.cls === 'fighter') { ch.resources.secondWind = 1; if (ch.level >= 2) ch.resources.actionSurge = 1; }
  if (ch.cls === 'wizard' && ch.resources.arcaneRecovery) { // recover one lowest spent slot
    const i = ch.slots.findIndex((v, idx) => v < ch.maxSlots[idx]);
    if (i >= 0) { ch.slots[i]++; ch.resources.arcaneRecovery = 0; }
  }
  if (ch.race === 'dragonborn') ch.resources.breath = 1;
  ch.conditions = ch.conditions.filter((c) => c.id === 'poisoned' ? false : true);
  ch.deathSaves = { s: 0, f: 0 };
  return heal;
}
export function longRest(ch: Character) {
  ch.hp = ch.maxHp; ch.tempHp = 0; ch.slots = [...ch.maxSlots];
  ch.resources = resourcesFor(ch); ch.conditions = []; ch.deathSaves = { s: 0, f: 0 };
}

export interface CheckResult { d: ReturnType<typeof d20>; mod: number; total: number; success: boolean; crit: boolean; fumble: boolean; bless?: number }
/** Generic d20 check. Natural 20 always succeeds; natural 1 always fails (DM flourish for checks). */
export function check(modifier: number, dc: number, adv = false, dis = false, lucky = false, blessDie = false): CheckResult {
  const d = d20(adv, dis, lucky);
  const bless = blessDie ? roll('1d4').total : 0;
  const total = d.kept + modifier + bless;
  const success = d.crit ? true : d.fumble ? false : total >= dc;
  return { d, mod: modifier + bless, total, success, crit: d.crit, fumble: d.fumble, bless: blessDie ? bless : undefined };
}

export { ABILITIES };
