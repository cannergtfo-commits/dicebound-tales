export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export const ABILITIES: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export type Scores = Record<Ability, number>;

export type Skill =
  | 'acrobatics' | 'animal' | 'arcana' | 'athletics' | 'deception' | 'history'
  | 'insight' | 'intimidation' | 'investigation' | 'medicine' | 'nature' | 'perception'
  | 'performance' | 'persuasion' | 'religion' | 'sleight' | 'stealth' | 'survival';

export type ClassId = 'fighter' | 'barbarian' | 'rogue' | 'paladin' | 'ranger' | 'cleric' | 'wizard' | 'bard';
export type RaceId = 'human' | 'elf' | 'dwarf' | 'halfling' | 'halforc' | 'dragonborn' | 'tiefling';
export type DamageType = 'slashing' | 'piercing' | 'bludgeoning' | 'fire' | 'cold' | 'radiant' | 'necrotic' | 'poison' | 'acid' | 'psychic' | 'thunder' | 'force' | 'lightning';

export type ConditionId = 'prone' | 'poisoned' | 'frightened' | 'paralyzed' | 'asleep' | 'blessed' | 'raging' | 'dodging' | 'hidden' | 'marked' | 'mocked' | 'shielded' | 'stunned' | 'guided' | 'charmed' | 'stable' | 'inspired' | 'reckless' | 'fireward';
export interface Condition { id: ConditionId; rounds: number; source?: string; value?: number }

export interface InvItem { id: string; qty: number }

export interface Character {
  id: string;
  name: string;
  race: RaceId;
  cls: ClassId;
  background: string;
  portrait: string;
  level: number;
  xp: number;
  base: Scores; // before racial bonus
  scores: Scores; // final
  maxHp: number;
  hp: number;
  tempHp: number;
  skills: Skill[];
  saves: Ability[];
  equipped: { weapon?: string; armor?: string; shield?: string; trinket?: string };
  slots: number[]; // current slots per level index 0 = 1st
  maxSlots: number[];
  resources: Record<string, number>; // secondWind, rage, layOnHands, actionSurge, inspiration, breath
  conditions: Condition[];
  deathSaves: { s: number; f: number };
  isCompanion?: boolean;
}

export type Cond = {
  flag?: string; notFlag?: string;
  item?: string; notItem?: string;
  cls?: ClassId[]; race?: RaceId[]; bg?: string[];
  inParty?: string; notInParty?: string;
  approval?: { id: string; gte?: number; lte?: number };
  attitude?: { npc: string; gte?: number; lte?: number };
  world?: { key: string; eq?: string; ne?: string };
  counter?: { key: string; lt?: number; gte?: number };
  gold?: number; minLevel?: number; skill?: Skill;
  ability?: { a: Ability; gte: number }; // hero ability score
  ship?: ShipStatus; // the persisted star-ship (see engine/ship.ts) has this status
  all?: Cond[]; any?: Cond[]; not?: Cond;
};

export type Effect = {
  if?: Cond;
  set?: string; unset?: string;
  item?: string; qty?: number; removeItem?: string;
  gold?: number; xp?: number;
  minLevel?: number; // catch-up: raise the hero to at least this level (quiet/clever paths that skipped fights)
  heal?: number | 'full'; damage?: string; // dice expr
  approve?: { id: string; n: number };
  attitude?: { npc: string; n: number };
  world?: { key: string; val: string };
  inc?: string; // counter +1
  add?: { key: string; n: number }; // counter += n (may be negative; never below 0)
  ship?: { status: ShipStatus; outcome: string }; // record the star-ship for later tales (engine/ship.ts)
  join?: string; leave?: string;
  fall?: string; // a companion dies in the story: leaves the party for good (never rejoins)
  condition?: ConditionId;
  rest?: 'short' | 'long';
  consequence?: string; // recorded for summary
  toast?: string;
  time?: number; // advance the adventure clock (days)
  lyra?: string; mood?: Mood; // a scripted line from the DM
};

export interface CheckSpec {
  skill?: Skill; ability?: Ability; save?: Ability;
  dc: number;
  adv?: Cond; advNote?: string; // when cond true -> advantage
  dis?: Cond; disNote?: string;
  success: string; fail: string;
  successEffects?: Effect[]; failEffects?: Effect[];
}

export interface Choice {
  text: string;
  if?: Cond;
  lockedHint?: string; // if provided, show disabled when cond fails
  tag?: string;
  check?: CheckSpec;
  effects?: Effect[];
  goto?: string;
  clever?: boolean; // DM reacts with admiration
}

export interface Encounter {
  enemies: string[];
  allies?: { id: string; if?: Cond }[];
  weaken?: { if: Cond; hpPct: number; note: string };
  win: string; lose: string; flee?: string;
  fleeDc?: number;
  boss?: boolean;
}

export interface Ending { id: string; title: string; tone: 'triumph' | 'good' | 'bitter' | 'dark' | 'defeat'; /** a 'to be continued' stop: no Redo reward, not counted as a finished tale */ cliffhanger?: boolean }

export interface Banter { who: string; text: string; if?: Cond }

export interface StoryNode {
  id: string;
  scene?: string;
  title?: string;
  text: string[];
  variants?: { if: Cond; text: string }[];
  onEnter?: Effect[];
  banter?: Banter[];
  choices?: Choice[];
  combat?: Encounter;
  ending?: Ending;
  next?: string; // simple continue
}

export interface Adventure {
  id: string;
  title: string;
  blurb: string;
  cover: string;
  minLevel: number;
  start: string;
  nodes: StoryNode[];
  kind?: 'tale' | 'mission';
  /** flags/counters with this prefix are cleared when the adventure starts (replays) */
  resetPrefix?: string;
  /** a visible day/doom counter */
  clock?: { key: string; label: string; max: number; stages: { at: number; text: string }[] };
  mission?: MissionMeta;
  /** shown on the tale card, e.g. 'Lv 2–4' */
  levelHint?: string;
  /** the tale is locked until this holds */
  requires?: { if: Cond; hint: string };
}

export interface MissionMeta {
  band: number; // level band index 0..4 (1-2,3-4,5-6,7-8,9-10)
  minLevel: number; maxLevel: number;
  repeatable: boolean;
  reward: { xp: number; gold: number; items?: string[] };
  giver: string; icon: string;
}

export interface ProfileStats {
  missions: number; tales: number; foes: number; goldEarned: number;
  endings: string[]; // "adv:ending" ids discovered
  missionsDone: Record<string, number>;
}

export interface LogEntry { t: string; kind: 'story' | 'roll' | 'combat' | 'loot' | 'dm' | 'party' | 'system' }

export interface CompanionState { id: string; approval: number; inParty: boolean; met: boolean; left?: boolean; joinedAt?: number; char: Character }

export interface CombatantRef {
  id: string; name: string; side: 'party' | 'enemy'; kind: 'player' | 'companion' | 'monster';
  monster?: string; art: string;
  hp: number; maxHp: number; ac: number; init: number;
  conditions: Condition[];
  recharge?: Record<string, boolean>;
  uses?: Record<string, number>; // limited monster attacks used this fight (MonsterAttack.perFight)
  down?: boolean; fled?: boolean;
}

export interface CombatState {
  encounter: Encounter;
  nodeId: string;
  round: number;
  order: string[];
  turn: number; // index in order
  units: CombatantRef[];
  over?: 'win' | 'lose' | 'fled';
  actionSurge?: boolean;
  pipUsed?: boolean;
  bonusUsed?: boolean;
  actionsLeft?: number;
  xp?: number;
  dmgMult?: number;
  snapKey?: string;
}

export type Difficulty = 'story' | 'normal' | 'hard';
export interface GameState {
  version: 1;
  id: string;
  created: number;
  updated: number;
  hero: Character;
  gold: number;
  inventory: InvItem[];
  companions: Record<string, CompanionState>;
  flags: Record<string, boolean>;
  counters: Record<string, number>;
  attitudes: Record<string, number>;
  world: Record<string, string>;
  adventure?: string;
  node?: string;
  combat?: CombatState;
  log: LogEntry[];
  consequences: string[];
  completed: Record<string, string>; // adventure -> ending id
  visited: Record<string, boolean>;
  rngSeed?: number;
  difficulty?: Difficulty;
  pendingLevels?: number;
  stats?: ProfileStats;
  board?: { offers: string[]; seed: number; refreshes: number; day: string };
  profileVersion?: number;
  /** Redo charges (0..2). */
  redo?: number;
  /** Snapshot taken just before the last choice / combat turn; restored by a Redo. */
  redoPoint?: { snap: string; label: string; at: number; restored?: boolean }; // restored: we're standing on this point after a rewind
  /** Set when the hero has died; the UI shows the death screen until a Redo or the archive. */
  dead?: DeathInfo;
  /** The star-ship from 'The Sleeping Star', kept for the planet tales. */
  ship?: ShipState;
}

export type ShipStatus = 'launched' | 'stranded' | 'lost';
export interface ShipState {
  name: string; status: ShipStatus; outcome: string;
  hull: number; power: number;
  supplies: { food: number; parts: number; potions: number; gold: number };
  crew: string[]; // display names of everyone aboard (companions and hired hands)
  companions: string[]; // companion ids aboard
  at: number;
}

export interface DeathInfo { cause: string; place: string; tale: string; taleId: string; node: string; at: number; mission: boolean }

// UI events emitted by the engine
export type FxEvent =
  | { type: 'roll'; label: string; dice: number[]; kept: number; mod: number; total: number; dc?: number; vsLabel?: string; success?: boolean; crit?: boolean; fumble?: boolean; adv?: 'adv' | 'dis'; notes?: string[]; who?: string }
  | { type: 'damage'; target: string; amount: number; hpAfter: number; dtype?: string; crit?: boolean }
  | { type: 'heal'; target: string; amount: number; hpAfter: number }
  | { type: 'miss'; target: string; by?: string }
  | { type: 'spell'; caster: string; name: string; school: string; targets: string[] }
  | { type: 'item'; who: string; name: string }
  | { type: 'toast'; text: string; kind?: 'item' | 'xp' | 'cond' | 'party' | 'gold' | 'level' | 'info' | 'bad' }
  | { type: 'dm'; text: string; mood: Mood; urgent?: boolean }
  | { type: 'banter'; who: string; text: string }
  | { type: 'shake' }
  | { type: 'down'; target: string }
  | { type: 'condition'; target: string; cond: ConditionId; on: boolean }
  | { type: 'levelup'; level: number }
  | { type: 'turn'; who: string; name: string };

export type Mood = 'smug' | 'impressed' | 'tease' | 'sincere';
