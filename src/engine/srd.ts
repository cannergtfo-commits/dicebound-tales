// Game data. Mechanics, monsters and spells adapted from the System Reference Document 5.1
// (CC-BY-4.0, Wizards of the Coast). Story names/places are original or from the user's Thalorin setting.
import type { Ability, ClassId, DamageType, RaceId, Scores, Skill } from './types';

export const SKILL_ABILITY: Record<Skill, Ability> = {
  acrobatics: 'dex', animal: 'wis', arcana: 'int', athletics: 'str', deception: 'cha', history: 'int',
  insight: 'wis', intimidation: 'cha', investigation: 'int', medicine: 'wis', nature: 'int', perception: 'wis',
  performance: 'cha', persuasion: 'cha', religion: 'int', sleight: 'dex', stealth: 'dex', survival: 'wis',
};
export const SKILL_NAME: Record<Skill, string> = {
  acrobatics: 'Acrobatics', animal: 'Animal Handling', arcana: 'Arcana', athletics: 'Athletics', deception: 'Deception',
  history: 'History', insight: 'Insight', intimidation: 'Intimidation', investigation: 'Investigation', medicine: 'Medicine',
  nature: 'Nature', perception: 'Perception', performance: 'Performance', persuasion: 'Persuasion', religion: 'Religion',
  sleight: 'Sleight of Hand', stealth: 'Stealth', survival: 'Survival',
};
export const ABILITY_NAME: Record<Ability, string> = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export const ABILITY_SHORT: Record<Ability, string> = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };

export interface RaceDef { id: RaceId; name: string; bonus: Partial<Scores>; speed: number; traits: string[]; skills?: Skill[]; desc: string }
export const RACES: Record<RaceId, RaceDef> = {
  human: { id: 'human', name: 'Human', bonus: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, speed: 30, traits: ['Versatile: +1 to every ability'], desc: 'Adaptable and ambitious. Emberhollow is mostly human.' },
  elf: { id: 'elf', name: 'Elf (High)', bonus: { dex: 2, int: 1 }, speed: 30, traits: ['Darkvision', 'Keen Senses: Perception proficiency', 'Fey Ancestry: advantage vs. charm'], skills: ['perception'], desc: 'Graceful, long-lived, quick-eyed.' },
  dwarf: { id: 'dwarf', name: 'Dwarf (Hill)', bonus: { con: 2, wis: 1 }, speed: 25, traits: ['Darkvision', 'Dwarven Resilience: advantage vs. poison, resist poison', 'Dwarven Toughness: +1 HP per level'], desc: 'Stout, stubborn, hard to kill.' },
  halfling: { id: 'halfling', name: 'Halfling (Lightfoot)', bonus: { dex: 2, cha: 1 }, speed: 25, traits: ['Lucky: reroll natural 1s', 'Brave: advantage vs. fear', 'Naturally Stealthy'], desc: 'Small, cheerful, and annoyingly lucky.' },
  halforc: { id: 'halforc', name: 'Half-Orc', bonus: { str: 2, con: 1 }, speed: 30, traits: ['Darkvision', 'Menacing: Intimidation proficiency', 'Relentless Endurance: drop to 1 HP instead of 0 (once per rest)', 'Savage Attacks: extra die on crits'], skills: ['intimidation'], desc: 'Fierce, enduring, often misjudged.' },
  dragonborn: { id: 'dragonborn', name: 'Dragonborn (Red)', bonus: { str: 2, cha: 1 }, speed: 30, traits: ['Breath Weapon: 2d6 fire cone (DEX save), once per rest', 'Fire Resistance'], desc: 'Proud draconic folk with fire in their lungs.' },
  tiefling: { id: 'tiefling', name: 'Tiefling', bonus: { int: 1, cha: 2 }, speed: 30, traits: ['Darkvision', 'Hellish Resistance: resist fire', 'Infernal Legacy: knows Thaumaturgy'], desc: 'Horned, clever, and used to stares.' },
};

export interface ClassDef {
  id: ClassId; name: string; hitDie: number; saves: Ability[]; skills: Skill[];
  primary: Ability[]; priority: Ability[]; caster?: 'full' | 'half'; castAbility?: Ability;
  weapon: string; armor?: string; shield?: boolean; kit: string[];
  features: Record<number, string[]>; desc: string; portrait: string;
}
export const CLASSES: Record<ClassId, ClassDef> = {
  fighter: { id: 'fighter', name: 'Fighter', hitDie: 10, saves: ['str', 'con'], skills: ['athletics', 'intimidation', 'perception'], primary: ['str'], priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'], weapon: 'longsword', armor: 'chainmail', shield: true, kit: ['potion', 'potion', 'rations'], features: { 1: ['Fighting Style: Defense (+1 AC)', 'Second Wind'], 2: ['Action Surge'], 3: ['Improved Critical (19-20)'], 4: ['Ability Score Improvement'], 5: ['Extra Attack'] }, desc: 'Master of arms and armor. Tough, simple, deadly.', portrait: 'portrait_fighter' },
  barbarian: { id: 'barbarian', name: 'Barbarian', hitDie: 12, saves: ['str', 'con'], skills: ['athletics', 'survival', 'intimidation'], primary: ['str'], priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'], weapon: 'greataxe', kit: ['potion', 'rations', 'javelin'], features: { 1: ['Rage', 'Unarmored Defense'], 2: ['Reckless Attack'], 3: ['Frenzy'], 4: ['Ability Score Improvement'], 5: ['Extra Attack'] }, desc: 'A storm of fury. Huge HP, huge axe.', portrait: 'portrait_barbarian' },
  rogue: { id: 'rogue', name: 'Rogue', hitDie: 8, saves: ['dex', 'int'], skills: ['stealth', 'sleight', 'acrobatics', 'deception', 'investigation', 'perception'], primary: ['dex'], priority: ['dex', 'con', 'wis', 'cha', 'int', 'str'], weapon: 'rapier', armor: 'leather', kit: ['potion', 'thievestools', 'rations'], features: { 1: ['Sneak Attack', 'Expertise'], 2: ['Cunning Action: Hide'], 3: ['Fast Hands'], 4: ['Ability Score Improvement'], 5: ['Uncanny Dodge'] }, desc: 'Sneaky, skilled, devastating from the shadows.', portrait: 'portrait_rogue' },
  paladin: { id: 'paladin', name: 'Paladin', hitDie: 10, saves: ['wis', 'cha'], skills: ['athletics', 'persuasion', 'religion', 'insight'], primary: ['str', 'cha'], priority: ['str', 'cha', 'con', 'wis', 'dex', 'int'], caster: 'half', castAbility: 'cha', weapon: 'longsword', armor: 'chainmail', shield: true, kit: ['potion', 'holywater', 'rations'], features: { 1: ['Lay on Hands', 'Divine Sense'], 2: ['Divine Smite', 'Spellcasting'], 3: ['Divine Health'], 4: ['Ability Score Improvement'], 5: ['Extra Attack'] }, desc: 'Holy knight. Heals, smites, inspires.', portrait: 'portrait_paladin' },
  ranger: { id: 'ranger', name: 'Ranger', hitDie: 10, saves: ['str', 'dex'], skills: ['survival', 'stealth', 'nature', 'perception', 'animal'], primary: ['dex', 'wis'], priority: ['dex', 'wis', 'con', 'str', 'int', 'cha'], caster: 'half', castAbility: 'wis', weapon: 'longbow', armor: 'leather', kit: ['potion', 'rations', 'shortsword'], features: { 1: ['Favored Enemy', 'Natural Explorer'], 2: ['Spellcasting', 'Fighting Style: Archery (+2 ranged)'], 3: ['Hunter: Colossus Slayer'], 4: ['Ability Score Improvement'], 5: ['Extra Attack'] }, desc: 'Hunter of the wilds. Bow, tracking, beast-sense.', portrait: 'portrait_ranger' },
  cleric: { id: 'cleric', name: 'Cleric', hitDie: 8, saves: ['wis', 'cha'], skills: ['insight', 'medicine', 'religion', 'history'], primary: ['wis'], priority: ['wis', 'con', 'str', 'cha', 'dex', 'int'], caster: 'full', castAbility: 'wis', weapon: 'mace', armor: 'scalemail', shield: true, kit: ['potion', 'holywater', 'rations'], features: { 1: ['Spellcasting', 'Divine Domain: Life (stronger heals)'], 2: ['Channel Divinity: Preserve Life'], 3: ['2nd-level spells'], 4: ['Ability Score Improvement'], 5: ['3rd-level spells'] }, desc: 'Divine healer and warrior-priest.', portrait: 'portrait_cleric' },
  wizard: { id: 'wizard', name: 'Wizard', hitDie: 6, saves: ['int', 'wis'], skills: ['arcana', 'history', 'investigation', 'insight'], primary: ['int'], priority: ['int', 'con', 'dex', 'wis', 'cha', 'str'], caster: 'full', castAbility: 'int', weapon: 'quarterstaff', kit: ['potion', 'potion', 'rations'], features: { 1: ['Spellcasting', 'Arcane Recovery'], 2: ['School of Evocation'], 3: ['2nd-level spells'], 4: ['Ability Score Improvement'], 5: ['3rd-level spells (Fireball!)'] }, desc: 'Scholar of the arcane. Fragile, explosive.', portrait: 'portrait_wizard' },
  bard: { id: 'bard', name: 'Bard', hitDie: 8, saves: ['dex', 'cha'], skills: ['persuasion', 'performance', 'deception', 'insight', 'history'], primary: ['cha'], priority: ['cha', 'dex', 'con', 'wis', 'int', 'str'], caster: 'full', castAbility: 'cha', weapon: 'rapier', armor: 'leather', kit: ['potion', 'lute', 'rations'], features: { 1: ['Spellcasting', 'Bardic Inspiration'], 2: ['Jack of All Trades', 'Song of Rest'], 3: ['College of Lore: Cutting Words'], 4: ['Ability Score Improvement'], 5: ['Font of Inspiration'] }, desc: 'Silver-tongued spellsinger. Buffs, charms, mocks.', portrait: 'portrait_bard' },
};

export interface BackgroundDef { id: string; name: string; skills: Skill[]; desc: string; gold: number }
export const BACKGROUNDS: BackgroundDef[] = [
  { id: 'hearthborn', name: 'Hearth-Born', skills: ['animal', 'survival'], gold: 10, desc: 'Raised on an Emberhollow farm. Villagers trust you.' },
  { id: 'soldier', name: 'Old Soldier', skills: ['athletics', 'intimidation'], gold: 12, desc: 'You stood on a wall when Grimfang last came.' },
  { id: 'scholar', name: 'Wandering Scholar', skills: ['arcana', 'history'], gold: 8, desc: 'Books, ruins, and too many questions.' },
  { id: 'shadow', name: 'Street Shadow', skills: ['stealth', 'sleight'], gold: 15, desc: 'Locks and pockets were never a problem.' },
  { id: 'acolyte', name: 'Acolyte', skills: ['insight', 'religion'], gold: 10, desc: 'You served at a shrine (SRD background).' },
  { id: 'starfarer', name: 'Starfall Wanderer', skills: ['perception', 'nature'], gold: 10, desc: 'You came down at Starfall Meadow. Nobody knows from where.' },
];

export interface WeaponDef { id: string; name: string; dice: string; type: DamageType; finesse?: boolean; ranged?: boolean; heavy?: boolean; bonus?: number; desc?: string }
export const WEAPONS: Record<string, WeaponDef> = {
  unarmed: { id: 'unarmed', name: 'Unarmed', dice: '1', type: 'bludgeoning' },
  dagger: { id: 'dagger', name: 'Dagger', dice: '1d4', type: 'piercing', finesse: true },
  shortsword: { id: 'shortsword', name: 'Shortsword', dice: '1d6', type: 'piercing', finesse: true },
  rapier: { id: 'rapier', name: 'Rapier', dice: '1d8', type: 'piercing', finesse: true },
  longsword: { id: 'longsword', name: 'Longsword', dice: '1d8', type: 'slashing' },
  greataxe: { id: 'greataxe', name: 'Greataxe', dice: '1d12', type: 'slashing', heavy: true },
  greatsword: { id: 'greatsword', name: 'Greatsword', dice: '2d6', type: 'slashing', heavy: true },
  warhammer: { id: 'warhammer', name: 'Warhammer', dice: '1d8', type: 'bludgeoning' },
  mace: { id: 'mace', name: 'Mace', dice: '1d6', type: 'bludgeoning' },
  quarterstaff: { id: 'quarterstaff', name: 'Quarterstaff', dice: '1d6', type: 'bludgeoning' },
  longbow: { id: 'longbow', name: 'Longbow', dice: '1d8', type: 'piercing', ranged: true },
  shortbow: { id: 'shortbow', name: 'Shortbow', dice: '1d6', type: 'piercing', ranged: true },
  handaxe: { id: 'handaxe', name: 'Handaxe', dice: '1d6', type: 'slashing' },
  javelin: { id: 'javelin', name: 'Javelin', dice: '1d6', type: 'piercing' },
  pan: { id: 'pan', name: 'Cast-Iron Pan', dice: '1d6', type: 'bludgeoning', finesse: true },
  // magic
  longsword1: { id: 'longsword1', name: 'Ironhart Longsword +1', dice: '1d8', type: 'slashing', bonus: 1, desc: 'Forged by Borin Ironhart. +1 to hit and damage.' },
  thornbow: { id: 'thornbow', name: 'Thornwood Bow +1', dice: '1d8', type: 'piercing', ranged: true, bonus: 1, desc: 'Living yew that still buds in spring.' },
  emberblade: { id: 'emberblade', name: 'Emberblade', dice: '1d8+1d6', type: 'fire', finesse: true, bonus: 1, desc: 'A dragon-forged blade. +1, deals extra fire.' },
  clawaxe: { id: 'clawaxe', name: 'Red Claw Axe +1', dice: '1d12', type: 'slashing', heavy: true, bonus: 1, desc: 'Skarn\'s own axe. Heavy with history.' },
};

export interface ArmorDef { id: string; name: string; base: number; dexCap?: number; shield?: boolean; stealthDis?: boolean }
export const ARMOR: Record<string, ArmorDef> = {
  leather: { id: 'leather', name: 'Leather Armor', base: 11 },
  studded: { id: 'studded', name: 'Studded Leather', base: 12 },
  chainshirt: { id: 'chainshirt', name: 'Chain Shirt', base: 13, dexCap: 2 },
  scalemail: { id: 'scalemail', name: 'Scale Mail', base: 14, dexCap: 2, stealthDis: true },
  chainmail: { id: 'chainmail', name: 'Chain Mail', base: 16, dexCap: 0, stealthDis: true },
  splint: { id: 'splint', name: 'Splint Armor', base: 17, dexCap: 0, stealthDis: true },
  elvenchain: { id: 'elvenchain', name: 'Elven Chain', base: 14, dexCap: 2 },
  shield: { id: 'shield', name: 'Shield', base: 2, shield: true },
};

export interface ItemDef {
  id: string; name: string; kind: 'potion' | 'gear' | 'quest' | 'weapon' | 'armor' | 'trinket' | 'thrown';
  desc: string; heal?: string; dmg?: string; dtype?: DamageType; combat?: boolean; value?: number;
  acBonus?: number; saveBonus?: number; tempHp?: number; icon: string;
}
export const ITEMS: Record<string, ItemDef> = {
  potion: { id: 'potion', name: 'Potion of Healing', kind: 'potion', heal: '2d4+2', combat: true, value: 50, icon: '🧪', desc: 'Restores 2d4+2 HP.' },
  greaterpotion: { id: 'greaterpotion', name: 'Potion of Greater Healing', kind: 'potion', heal: '4d4+4', combat: true, value: 150, icon: '⚗️', desc: 'Restores 4d4+4 HP.' },
  heroism: { id: 'heroism', name: 'Potion of Heroism', kind: 'potion', tempHp: 10, combat: true, value: 180, icon: '✨', desc: '10 temporary HP and Bless for the fight.' },
  firepotion: { id: 'firepotion', name: 'Potion of Fire Resistance', kind: 'potion', combat: true, value: 150, icon: '🔥', desc: 'Resist fire for the fight.' },
  alchemistfire: { id: 'alchemistfire', name: "Alchemist's Fire", kind: 'thrown', dmg: '2d4', dtype: 'fire', combat: true, value: 50, icon: '💥', desc: 'Throw at a foe: 2d4 fire (DEX check to hit).' },
  holywater: { id: 'holywater', name: 'Holy Water', kind: 'thrown', dmg: '2d6', dtype: 'radiant', combat: true, value: 25, icon: '💧', desc: '2d6 radiant to fiends, undead, and hags.' },
  rations: { id: 'rations', name: 'Rations', kind: 'gear', value: 1, icon: '🍞', desc: 'Dry bread, hard cheese. Animals like it too.' },
  rope: { id: 'rope', name: 'Hempen Rope (50 ft)', kind: 'gear', value: 1, icon: '🪢', desc: 'Always bring rope.' },
  torch: { id: 'torch', name: 'Torch', kind: 'gear', value: 1, icon: '🔦', desc: 'Light, and something that burns.' },
  thievestools: { id: 'thievestools', name: "Thieves' Tools", kind: 'gear', value: 25, icon: '🗝️', desc: 'Picks and files.' },
  lute: { id: 'lute', name: 'Lute', kind: 'gear', value: 35, icon: '🪕', desc: 'Slightly out of tune.' },
  javelin: { id: 'javelin', name: 'Javelin', kind: 'weapon', value: 1, icon: '🗡️', desc: 'A throwing spear (1d6).' },
  shortsword: { id: 'shortsword', name: 'Shortsword', kind: 'weapon', value: 10, icon: '🗡️', desc: '1d6 piercing, finesse.' },
  // trinkets / magic
  cloakprot: { id: 'cloakprot', name: 'Cloak of Protection', kind: 'trinket', acBonus: 1, saveBonus: 1, value: 500, icon: '🧥', desc: '+1 AC and saving throws.' },
  ringprot: { id: 'ringprot', name: 'Ring of Protection', kind: 'trinket', acBonus: 1, saveBonus: 1, value: 500, icon: '💍', desc: '+1 AC and saving throws.' },
  elvenboots: { id: 'elvenboots', name: 'Boots of Elvenkind', kind: 'trinket', value: 300, icon: '🥾', desc: 'Advantage on Stealth checks.' },
  // quest items
  coldiron: { id: 'coldiron', name: 'Cold-Iron Horseshoe', kind: 'quest', icon: '🧲', desc: 'Hags and fey hate cold iron. Odo swears by it.' },
  tamscarf: { id: 'tamscarf', name: "Tam's Scarf", kind: 'quest', icon: '🧣', desc: 'Blue wool, hand-knitted by Posy.' },
  heartseed: { id: 'heartseed', name: 'Heart-Seed of the Gloamwood', kind: 'trinket', value: 0, icon: '🌰', desc: 'Pulses like a heartbeat. +1 AC, and the forest knows you.', acBonus: 1 },
  redsignet: { id: 'redsignet', name: 'Red Claw Signet', kind: 'quest', icon: '💠', desc: "Skarn's seal. Orcs obey whoever bears it." },
  hrolvatoken: { id: 'hrolvatoken', name: 'Stonehorn Token', kind: 'quest', icon: '🐂', desc: 'A carved horn tip. Proof of friendship with the herd.' },
  dragonegg: { id: 'dragonegg', name: "Cindermaw's Egg", kind: 'quest', icon: '🥚', desc: 'Warm as a hearthstone. Something inside is moving.' },
  oilflask: { id: 'oilflask', name: 'Cultist Oil Flask', kind: 'quest', icon: '🛢️', desc: 'Lamp oil stamped with a flame sigil. Proof the fires were set.' },
  veskledger: { id: 'veskledger', name: "Vesk's Ledger", kind: 'quest', icon: '📒', desc: 'Lists every farm the cult burned "in Cindermaw\'s name".' },
};

export interface SpellDef {
  id: string; name: string; level: number; classes: ClassId[]; school: string;
  kind: 'attack' | 'save' | 'auto' | 'heal' | 'buff' | 'control' | 'healAll';
  dice?: string; dtype?: DamageType; save?: Ability; half?: boolean; aoe?: boolean;
  bolts?: number; cond?: 'paralyzed' | 'asleep' | 'mocked' | 'stunned' | 'guided' | 'blessed' | 'marked' | 'shielded';
  desc: string; scaling?: string; // cantrip dice at level 5
}
export const SPELLS: Record<string, SpellDef> = {
  firebolt: { id: 'firebolt', name: 'Fire Bolt', level: 0, classes: ['wizard'], school: 'fire', kind: 'attack', dice: '1d10', scaling: '2d10', dtype: 'fire', desc: 'Ranged spell attack, 1d10 fire.' },
  rayoffrost: { id: 'rayoffrost', name: 'Ray of Frost', level: 0, classes: ['wizard'], school: 'frost', kind: 'attack', dice: '1d8', scaling: '2d8', dtype: 'cold', desc: 'Ranged spell attack, 1d8 cold.' },
  sacredflame: { id: 'sacredflame', name: 'Sacred Flame', level: 0, classes: ['cleric'], school: 'holy', kind: 'save', save: 'dex', dice: '1d8', scaling: '2d8', dtype: 'radiant', desc: 'DEX save or 1d8 radiant.' },
  viciousmockery: { id: 'viciousmockery', name: 'Vicious Mockery', level: 0, classes: ['bard'], school: 'psychic', kind: 'save', save: 'wis', dice: '1d4', scaling: '2d4', dtype: 'psychic', cond: 'mocked', desc: 'WIS save or 1d4 psychic and disadvantage on next attack.' },
  magicmissile: { id: 'magicmissile', name: 'Magic Missile', level: 1, classes: ['wizard'], school: 'arcane', kind: 'auto', dice: '1d4+1', bolts: 3, dtype: 'force', desc: 'Three darts, 1d4+1 force each. Never miss.' },
  burninghands: { id: 'burninghands', name: 'Burning Hands', level: 1, classes: ['wizard'], school: 'fire', kind: 'save', save: 'dex', dice: '3d6', dtype: 'fire', half: true, aoe: true, desc: 'All foes: DEX save, 3d6 fire (half on save).' },
  sleep: { id: 'sleep', name: 'Sleep', level: 1, classes: ['wizard', 'bard'], school: 'arcane', kind: 'control', dice: '5d8', cond: 'asleep', desc: 'Puts 5d8 HP worth of foes to sleep, weakest first.' },
  curewounds: { id: 'curewounds', name: 'Cure Wounds', level: 1, classes: ['cleric', 'paladin', 'ranger', 'bard'], school: 'holy', kind: 'heal', dice: '1d8', desc: 'Heal an ally 1d8 + modifier.' },
  healingword: { id: 'healingword', name: 'Healing Word', level: 1, classes: ['cleric', 'bard'], school: 'holy', kind: 'heal', dice: '1d4', desc: 'Heal an ally 1d4 + modifier, at range.' },
  guidingbolt: { id: 'guidingbolt', name: 'Guiding Bolt', level: 1, classes: ['cleric'], school: 'holy', kind: 'attack', dice: '4d6', dtype: 'radiant', cond: 'guided', desc: 'Spell attack, 4d6 radiant; next attack on target has advantage.' },
  bless: { id: 'bless', name: 'Bless', level: 1, classes: ['cleric', 'paladin'], school: 'holy', kind: 'buff', cond: 'blessed', desc: 'Party adds 1d4 to attacks and saves for 3 rounds.' },
  huntersmark: { id: 'huntersmark', name: "Hunter's Mark", level: 1, classes: ['ranger'], school: 'nature', kind: 'buff', cond: 'marked', dice: '1d6', desc: 'Mark a foe: your hits deal +1d6.' },
  dissonantwhispers: { id: 'dissonantwhispers', name: 'Dissonant Whispers', level: 1, classes: ['bard'], school: 'psychic', kind: 'save', save: 'wis', dice: '3d6', dtype: 'psychic', half: true, desc: 'WIS save, 3d6 psychic (half on save).' },
  shieldoffaith: { id: 'shieldoffaith', name: 'Shield of Faith', level: 1, classes: ['cleric', 'paladin'], school: 'holy', kind: 'buff', cond: 'shielded', desc: '+2 AC to yourself for the fight.' },
  scorchingray: { id: 'scorchingray', name: 'Scorching Ray', level: 2, classes: ['wizard'], school: 'fire', kind: 'attack', dice: '2d6', bolts: 3, dtype: 'fire', desc: 'Three rays, spell attack each, 2d6 fire.' },
  holdperson: { id: 'holdperson', name: 'Hold Person', level: 2, classes: ['cleric', 'wizard', 'bard', 'paladin'], school: 'arcane', kind: 'control', save: 'wis', cond: 'paralyzed', desc: 'WIS save or paralyzed (humanoids). Hits on it are critical.' },
  shatter: { id: 'shatter', name: 'Shatter', level: 2, classes: ['wizard', 'bard'], school: 'thunder', kind: 'save', save: 'con', dice: '3d8', dtype: 'thunder', half: true, aoe: true, desc: 'All foes: CON save, 3d8 thunder (half).' },
  prayerheal: { id: 'prayerheal', name: 'Prayer of Healing', level: 2, classes: ['cleric', 'paladin'], school: 'holy', kind: 'healAll', dice: '2d8', desc: 'Heal every ally 2d8 + modifier.' },
  fireball: { id: 'fireball', name: 'Fireball', level: 3, classes: ['wizard'], school: 'fire', kind: 'save', save: 'dex', dice: '8d6', dtype: 'fire', half: true, aoe: true, desc: 'All foes: DEX save, 8d6 fire (half).' },
  spiritguardians: { id: 'spiritguardians', name: 'Spirit Guardians', level: 3, classes: ['cleric'], school: 'holy', kind: 'save', save: 'wis', dice: '3d8', dtype: 'radiant', half: true, aoe: true, desc: 'All foes: WIS save, 3d8 radiant (half).' },
  hypnoticpattern: { id: 'hypnoticpattern', name: 'Hypnotic Pattern', level: 3, classes: ['bard'], school: 'arcane', kind: 'control', save: 'wis', cond: 'stunned', aoe: true, desc: 'All foes: WIS save or stunned for 2 rounds.' },
  masshealingword: { id: 'masshealingword', name: 'Mass Healing Word', level: 3, classes: ['cleric', 'bard'], school: 'holy', kind: 'healAll', dice: '1d4', desc: 'Heal every ally 1d4 + modifier.' },
};

// Spell slot tables (SRD)
export const FULL_SLOTS: number[][] = [[], [2], [3], [4, 2], [4, 3], [4, 3, 2]];
export const HALF_SLOTS: number[][] = [[], [], [2], [3], [3], [4, 2]];
export const XP_LEVELS = [0, 0, 300, 900, 2700, 6500];
export const MAX_LEVEL = 5;

export interface MonsterAttack { name: string; bonus: number; dice: string; type: DamageType; save?: { ability: Ability; dc: number; dice: string; type: DamageType; half?: boolean; cond?: 'prone' | 'poisoned' | 'frightened' }; }
export interface MonsterDef {
  id: string; name: string; art: string; ac: number; hp: number; cr: string; xp: number;
  scores: Scores; attacks: MonsterAttack[]; multi?: number;
  special?: ('pack' | 'aggressive' | 'breath' | 'charge' | 'illusion' | 'nimble' | 'undeadish' | 'fiendish' | 'battlecry' | 'engulf' | 'regrowth' | 'heal')[];
  breath?: { name: string; dc: number; dice: string; type: DamageType; ability: Ability };
  resist?: DamageType[]; vuln?: DamageType[]; immune?: DamageType[];
  humanoid?: boolean; srd: boolean; desc: string;
}
const S = (str: number, dex: number, con: number, int: number, wis: number, cha: number): Scores => ({ str, dex, con, int, wis, cha });
export const MONSTERS: Record<string, MonsterDef> = {
  wolf: { id: 'wolf', name: 'Bewitched Wolf', art: 'foe_wolf', ac: 13, hp: 11, cr: '1/4', xp: 50, scores: S(12, 15, 12, 3, 12, 6), attacks: [{ name: 'Bite', bonus: 4, dice: '2d4+2', type: 'piercing', save: { ability: 'str', dc: 11, dice: '0', type: 'piercing', cond: 'prone' } }], special: ['pack'], srd: true, desc: 'SRD Wolf. Pack Tactics: advantage when an ally is near.' },
  worg: { id: 'worg', name: 'Worg', art: 'foe_wolf', ac: 13, hp: 26, cr: '1/2', xp: 100, scores: S(16, 13, 13, 7, 11, 8), attacks: [{ name: 'Bite', bonus: 5, dice: '2d6+3', type: 'piercing' }], srd: true, desc: 'SRD Worg. A goblin\'s war-mount.' },
  slime: { id: 'slime', name: 'Gloam Slime', art: 'foe_slime', ac: 8, hp: 16, cr: '1/4', xp: 50, scores: S(12, 6, 14, 1, 6, 1), attacks: [{ name: 'Pseudopod', bonus: 3, dice: '1d6+1', type: 'acid' }], special: ['engulf'], resist: ['acid', 'slashing'], srd: false, desc: 'A small jelly (homebrew, built on SRD ooze rules). Cute dot eyes. Still acid.' },
  twigblight: { id: 'twigblight', name: 'Twig Blight', art: 'foe_hag', ac: 13, hp: 4, cr: '1/8', xp: 25, scores: S(6, 13, 12, 4, 8, 3), attacks: [{ name: 'Claws', bonus: 3, dice: '1d4+1', type: 'piercing' }], vuln: ['fire'], srd: true, desc: 'SRD Twig Blight. A walking bundle of sticks.' },
  vineblight: { id: 'vineblight', name: 'Vine Blight', art: 'foe_hag', ac: 12, hp: 26, cr: '1/2', xp: 100, scores: S(15, 8, 14, 5, 10, 3), attacks: [{ name: 'Constrict', bonus: 4, dice: '2d6+2', type: 'bludgeoning' }], srd: true, desc: 'SRD Vine Blight. Strangling creeper.' },
  spider: { id: 'spider', name: 'Giant Spider', art: 'foe_slime', ac: 14, hp: 26, cr: '1', xp: 200, scores: S(14, 16, 12, 2, 11, 4), attacks: [{ name: 'Bite', bonus: 5, dice: '1d8+3', type: 'piercing', save: { ability: 'con', dc: 11, dice: '2d8', type: 'poison', half: true } }], srd: true, desc: 'SRD Giant Spider. Poison bite.' },
  hag: { id: 'hag', name: 'Mother Thornskin', art: 'foe_hag', ac: 17, hp: 82, cr: '3', xp: 700, scores: S(18, 12, 16, 13, 14, 14), attacks: [{ name: 'Claws', bonus: 6, dice: '2d8+4', type: 'slashing' }], special: ['illusion'], humanoid: false, srd: true, desc: 'Green Hag (SRD). Illusions and vicious claws.' },
  goblin: { id: 'goblin', name: 'Goblin Raider', art: 'foe_goblin', ac: 15, hp: 7, cr: '1/4', xp: 50, scores: S(8, 14, 10, 10, 8, 8), attacks: [{ name: 'Scimitar', bonus: 4, dice: '1d6+2', type: 'slashing' }], special: ['nimble'], humanoid: true, srd: true, desc: 'SRD Goblin. Nimble Escape.' },
  goblinboss: { id: 'goblinboss', name: 'Goblin Boss Snagtooth', art: 'foe_goblin', ac: 17, hp: 21, cr: '1', xp: 200, scores: S(10, 14, 10, 10, 8, 10), attacks: [{ name: 'Scimitar', bonus: 4, dice: '1d6+2', type: 'slashing' }], multi: 2, humanoid: true, srd: true, desc: 'SRD Goblin Boss.' },
  orc: { id: 'orc', name: 'Grimfang Orc', art: 'foe_orc', ac: 13, hp: 15, cr: '1/2', xp: 100, scores: S(16, 12, 16, 7, 11, 10), attacks: [{ name: 'Greataxe', bonus: 5, dice: '1d12+3', type: 'slashing' }], special: ['aggressive'], humanoid: true, srd: true, desc: 'SRD Orc. Aggressive.' },
  orcally: { id: 'orcally', name: 'Grimfang Ally', art: 'foe_orc', ac: 13, hp: 15, cr: '1/2', xp: 0, scores: S(16, 12, 16, 7, 11, 10), attacks: [{ name: 'Greataxe', bonus: 5, dice: '1d12+3', type: 'slashing' }], humanoid: true, srd: true, desc: 'An orc who now follows you.' },
  warchief: { id: 'warchief', name: 'Warchief Skarn Redclaw', art: 'foe_orc', ac: 16, hp: 93, cr: '4', xp: 1100, scores: S(18, 12, 18, 11, 11, 16), attacks: [{ name: 'Greataxe', bonus: 6, dice: '1d12+4', type: 'slashing' }], multi: 2, special: ['aggressive', 'battlecry'], humanoid: true, srd: true, desc: 'Orc War Chief (SRD). Two axe swings a turn.' },
  minotaur: { id: 'minotaur', name: 'Stonehorn War-Bull', art: 'foe_minotaur', ac: 14, hp: 76, cr: '3', xp: 700, scores: S(18, 11, 16, 6, 16, 9), attacks: [{ name: 'Stone Hammer', bonus: 6, dice: '2d12+4', type: 'bludgeoning' }, { name: 'Gore', bonus: 6, dice: '2d8+4', type: 'piercing' }], special: ['charge'], srd: true, desc: 'Minotaur (SRD). Charges for extra damage.' },
  minotaurally: { id: 'minotaurally', name: 'Hrolva Stonehorn', art: 'foe_minotaur', ac: 14, hp: 76, cr: '3', xp: 0, scores: S(18, 11, 16, 6, 16, 9), attacks: [{ name: 'Stone Hammer', bonus: 6, dice: '2d12+4', type: 'bludgeoning' }], srd: true, desc: 'Chieftain of the Stonehorn herd, fighting at your side.' },
  kobold: { id: 'kobold', name: 'Ember Tongue Kobold', art: 'foe_kobold', ac: 12, hp: 5, cr: '1/8', xp: 25, scores: S(7, 15, 9, 8, 7, 8), attacks: [{ name: 'Spear', bonus: 4, dice: '1d4+2', type: 'piercing' }], special: ['pack'], humanoid: true, srd: true, desc: 'SRD Kobold. Pack Tactics.' },
  wingedkobold: { id: 'wingedkobold', name: 'Winged Kobold', art: 'foe_kobold', ac: 13, hp: 7, cr: '1/4', xp: 50, scores: S(7, 16, 9, 8, 7, 8), attacks: [{ name: 'Dropped Rock', bonus: 5, dice: '1d6+3', type: 'bludgeoning' }], humanoid: true, srd: true, desc: 'SRD Winged Kobold. Drops rocks from above.' },
  cultist: { id: 'cultist', name: 'Ember Tongue Cultist', art: 'foe_kobold', ac: 12, hp: 9, cr: '1/8', xp: 25, scores: S(11, 12, 10, 10, 11, 10), attacks: [{ name: 'Scimitar', bonus: 3, dice: '1d6+1', type: 'slashing' }], humanoid: true, srd: true, desc: 'SRD Cultist.' },
  fanatic: { id: 'fanatic', name: 'Vesk the Ashspeaker', art: 'foe_kobold', ac: 13, hp: 33, cr: '2', xp: 450, scores: S(11, 14, 12, 10, 13, 14), attacks: [{ name: 'Dagger', bonus: 4, dice: '1d4+2', type: 'piercing' }, { name: 'Inflict Wounds', bonus: 4, dice: '3d10', type: 'necrotic' }], multi: 2, special: ['heal'], humanoid: true, srd: true, desc: 'Cult Fanatic (SRD).' },
  dragon: { id: 'dragon', name: 'Cindermaw', art: 'foe_dragon', ac: 17, hp: 110, cr: '4+', xp: 1800, scores: S(19, 10, 17, 12, 11, 15), attacks: [{ name: 'Bite', bonus: 6, dice: '1d10+4+1d6', type: 'piercing' }], special: ['breath'], breath: { name: 'Fire Breath', dc: 13, dice: '7d6', type: 'fire', ability: 'dex' }, immune: ['fire'], srd: true, desc: 'Red Dragon Wyrmling (SRD) with boosted HP: a young dragon, barely grown.' },
};

export const ATTITUDE_NAMES: Record<string, string> = {
  villagers: 'Emberhollow villagers', guild: 'The Gilded Griffin', stonehorn: 'Stonehorn herd', grimfang: 'Grimfang clans', sela: 'Sela', hallam: 'Guildmistress Hallam', mayor: 'Mayor Pell', odo: 'Farmer Odo', kib: 'Kib the kobold', cindermaw: 'Cindermaw',
};
