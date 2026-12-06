import type { Adventure, Character, Cond, Effect, FxEvent, GameState, LogEntry, ProfileStats } from './types';
import { BACKGROUNDS, CLASSES, MAX_LEVEL, RACES, XP_LEVELS } from './srd';
import { itemInfo } from './items';
import { COMPANIONS, buildCompanion } from './companions';
import { levelForXp, levelUp, longRest, shortRest } from './rules';
import { roll } from './dice';
import { dmLine } from '../dm/dm';
import type { Ability } from './types';
import { shipFromTale } from './ship';

export const MAX_PARTY = 3;

export function newGame(hero: Character, gold = 15): GameState {
  const now = Date.now();
  const inv: Record<string, number> = {};
  return {
    version: 1, id: 'g' + now.toString(36) + Math.floor(Math.random() * 1e6).toString(36), created: now, updated: now, hero, gold,
    inventory: Object.entries(inv).map(([id, qty]) => ({ id, qty })),
    companions: {}, flags: {}, counters: {}, attitudes: {}, world: {}, log: [], consequences: [], completed: {}, visited: {},
    profileVersion: 3, redo: 2, stats: { missions: 0, tales: 0, foes: 0, goldEarned: 0, endings: [], missionsDone: {} },
  };
}

export function log(s: GameState, t: string, kind: LogEntry['kind'] = 'story') {
  s.log.push({ t, kind });
  if (s.log.length > 400) s.log.splice(0, s.log.length - 400);
}

export function itemQty(s: GameState, id: string): number { return s.inventory.find((i) => i.id === id)?.qty ?? 0; }
export function addItem(s: GameState, id: string, qty = 1) {
  const it = s.inventory.find((i) => i.id === id);
  if (it) it.qty += qty; else s.inventory.push({ id, qty });
  s.inventory = s.inventory.filter((i) => i.qty > 0);
}
export function removeItem(s: GameState, id: string, qty = 1): boolean {
  const it = s.inventory.find((i) => i.id === id);
  if (!it || it.qty < qty) return false;
  it.qty -= qty; s.inventory = s.inventory.filter((i) => i.qty > 0);
  return true;
}
export function hasItem(s: GameState, id: string): boolean {
  if (itemQty(s, id) > 0) return true;
  const e = s.hero.equipped; return e.weapon === id || e.armor === id || e.trinket === id || e.shield === id;
}

export function party(s: GameState): Character[] {
  return [s.hero, ...Object.values(s.companions).filter((c) => c.inParty).map((c) => c.char)];
}
export function inParty(s: GameState, id: string) { return !!s.companions[id]?.inParty; }

export function evalCond(s: GameState, c?: Cond): boolean {
  if (!c) return true;
  if (c.flag && !s.flags[c.flag]) return false;
  if (c.notFlag && s.flags[c.notFlag]) return false;
  if (c.item && !hasItem(s, c.item)) return false;
  if (c.notItem && hasItem(s, c.notItem)) return false;
  if (c.cls && !c.cls.includes(s.hero.cls)) return false;
  if (c.race && !c.race.includes(s.hero.race)) return false;
  if (c.bg && !c.bg.includes(s.hero.background)) return false;
  if (c.inParty && !inParty(s, c.inParty)) return false;
  if (c.notInParty && inParty(s, c.notInParty)) return false;
  if (c.approval) { const a = s.companions[c.approval.id]?.approval ?? 0; if (c.approval.gte !== undefined && a < c.approval.gte) return false; if (c.approval.lte !== undefined && a > c.approval.lte) return false; }
  if (c.attitude) { const a = s.attitudes[c.attitude.npc] ?? 0; if (c.attitude.gte !== undefined && a < c.attitude.gte) return false; if (c.attitude.lte !== undefined && a > c.attitude.lte) return false; }
  if (c.world) { const v = s.world[c.world.key]; if (c.world.eq !== undefined && v !== c.world.eq) return false; if (c.world.ne !== undefined && v === c.world.ne) return false; }
  if (c.counter) { const v = s.counters[c.counter.key] ?? 0; if (c.counter.lt !== undefined && !(v < c.counter.lt)) return false; if (c.counter.gte !== undefined && !(v >= c.counter.gte)) return false; }
  if (c.gold !== undefined && s.gold < c.gold) return false;
  if (c.minLevel !== undefined && s.hero.level < c.minLevel) return false;
  if (c.skill && !s.hero.skills.includes(c.skill)) return false;
  if (c.ability && s.hero.scores[c.ability.a] < c.ability.gte) return false;
  if (c.ship && s.ship?.status !== c.ship) return false;
  if (c.all && !c.all.every((x) => evalCond(s, x))) return false;
  if (c.any && !c.any.some((x) => evalCond(s, x))) return false;
  if (c.not && evalCond(s, c.not)) return false;
  return true;
}

export function dm(ev: FxEvent[], cat: string, vars: Record<string, string> = {}, opts: { tags?: (string | undefined)[]; urgent?: boolean } = {}) {
  const l = dmLine(cat, vars, opts.tags);
  if (l) ev.push({ type: 'dm', text: l.text, mood: l.mood, urgent: opts.urgent });
}

export function grantXp(s: GameState, n: number, ev: FxEvent[]) {
  if (n <= 0) return;
  s.hero.xp += n;
  ev.push({ type: 'toast', text: `+${n} XP`, kind: 'xp' });
  log(s, `Gained ${n} XP.`, 'loot');
  const target = Math.min(MAX_LEVEL, levelForXp(s.hero.xp));
  const pending = target - s.hero.level;
  if (pending > 0 && pending !== (s.pendingLevels ?? 0)) {
    s.pendingLevels = pending;
    ev.push({ type: 'levelup', level: s.hero.level + 1 });
    dm(ev, 'levelUp');
  }
}

/** Apply one pending level-up (called by UI after the player picks HP mode / ASI). */
export function applyLevelUp(s: GameState, mode: 'avg' | 'roll', asi?: Ability[]) {
  if (!s.pendingLevels) return null;
  const r = levelUp(s.hero, mode, asi);
  s.pendingLevels -= 1;
  syncCompanionLevels(s);
  log(s, `${s.hero.name} reached level ${r.level}! (+${r.hpGain} HP)`, 'system');
  return r;
}

export function syncCompanionLevels(s: GameState) {
  for (const c of Object.values(s.companions)) {
    while (c.char.level < s.hero.level) levelUp(c.char, 'avg');
  }
}

export function ensureLevel(s: GameState, min: number, ev: FxEvent[]) {
  if (s.hero.level >= min) return;
  while (s.hero.level < min) levelUp(s.hero, 'avg');
  s.hero.xp = Math.max(s.hero.xp, XP_LEVELS[s.hero.level]);
  s.pendingLevels = 0;
  syncCompanionLevels(s);
  ev.push({ type: 'toast', text: `Raised to level ${s.hero.level} for this tale`, kind: 'level' });
}

export function joinCompanion(s: GameState, id: string, ev: FxEvent[]) {
  const def = COMPANIONS[id];
  if (!def) return;
  let c = s.companions[id];
  if (!c) c = s.companions[id] = { id, approval: 0, inParty: false, met: true, char: buildCompanion(id, s.hero.level) };
  if (c.inParty || c.left) return;
  const active = Object.values(s.companions).filter((x) => x.inParty).sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0));
  if (active.length >= MAX_PARTY) {
    const out = active[0]; out.inParty = false;
    ev.push({ type: 'banter', who: out.id, text: 'Party\'s getting crowded. I\'ll mind the home front. Shout if you need me.' });
    ev.push({ type: 'toast', text: `${COMPANIONS[out.id].name} heads home (party max ${MAX_PARTY})`, kind: 'party' });
  }
  s.flags['met_' + id] = true;
  c.inParty = true; c.met = true; c.joinedAt = Date.now() + Object.keys(s.companions).length;
  while (c.char.level < s.hero.level) levelUp(c.char, 'avg');
  ev.push({ type: 'toast', text: `${def.name} joined the party`, kind: 'party' });
  ev.push({ type: 'banter', who: id, text: def.joinLine });
  log(s, `${def.name} joined the party.`, 'party');
  dm(ev, 'companionJoin', { companion: COMPANIONS[id]?.name.split(' ')[0] ?? '' }, { tags: [id] });
}
export function leaveCompanion(s: GameState, id: string, ev: FxEvent[], angry = false) {
  const c = s.companions[id]; const def = COMPANIONS[id];
  if (!c || !c.inParty) return;
  c.inParty = false; if (angry) c.left = true;
  if (angry) ev.push({ type: 'banter', who: id, text: def.leaveLine });
  ev.push({ type: 'toast', text: `${def.name} left the party`, kind: 'bad' });
  log(s, `${def.name} left the party.`, 'party');
  if (angry) { s.consequences.push(`${def.name} walked away from you.`); dm(ev, 'companionLeave', { companion: def.name.split(' ')[0] }, { tags: [id] }); }
}

export function approve(s: GameState, id: string, n: number, ev: FxEvent[]) {
  const c = s.companions[id];
  if (!c) { // track approval even before meeting
    s.companions[id] = { id, approval: n, inParty: false, met: false, char: buildCompanion(id, s.hero.level) };
    return;
  }
  c.approval += n;
  if (c.inParty) {
    const def = COMPANIONS[id];
    ev.push({ type: 'toast', text: `${def.name.split(' ')[0]} ${n > 0 ? 'approves' : 'disapproves'} ${n > 0 ? '▲'.repeat(Math.min(3, n)) : '▼'.repeat(Math.min(3, -n))}`, kind: n > 0 ? 'party' : 'bad' });
    if (c.approval <= -4) leaveCompanion(s, id, ev, true);
  }
}

export function applyEffects(s: GameState, effects: Effect[] | undefined, ev: FxEvent[]) {
  if (!effects) return;
  for (const e of effects) {
    if (e.if && !evalCond(s, e.if)) continue;
    if (e.set) s.flags[e.set] = true;
    if (e.unset) delete s.flags[e.unset];
    if (e.item) {
      const q = e.qty ?? 1; addItem(s, e.item, q);
      const it = itemInfo(e.item);
      ev.push({ type: 'toast', text: `${it.icon} ${it.name}${q > 1 ? ' ×' + q : ''}`, kind: 'item' });
      log(s, `Got ${it.name}${q > 1 ? ' ×' + q : ''}.`, 'loot');
    }
    if (e.removeItem) { if (removeItem(s, e.removeItem)) ev.push({ type: 'toast', text: `Lost ${itemInfo(e.removeItem).name}`, kind: 'bad' }); }
    if (e.gold) { if (e.gold > 0) stats(s).goldEarned += e.gold; s.gold = Math.max(0, s.gold + e.gold); ev.push({ type: 'toast', text: `${e.gold > 0 ? '+' : ''}${e.gold} gold`, kind: 'gold' }); log(s, `${e.gold > 0 ? 'Gained' : 'Spent'} ${Math.abs(e.gold)} gold.`, 'loot'); }
    if (e.heal !== undefined) {
      for (const ch of party(s)) {
        const amt = e.heal === 'full' ? ch.maxHp - ch.hp : Math.min(e.heal, ch.maxHp - ch.hp);
        if (amt > 0) { ch.hp += amt; ev.push({ type: 'heal', target: ch.id, amount: amt, hpAfter: ch.hp }); }
      }
    }
    if (e.damage) {
      const r = roll(e.damage);
      const h = s.hero;
      h.hp = Math.max(1, h.hp - r.total); // story damage never kills outright
      ev.push({ type: 'damage', target: 'hero', amount: r.total, hpAfter: h.hp }); ev.push({ type: 'shake' });
      log(s, `${h.name} took ${r.total} damage.`, 'combat');
    }
    if (e.approve) approve(s, e.approve.id, e.approve.n, ev);
    if (e.attitude) {
      s.attitudes[e.attitude.npc] = (s.attitudes[e.attitude.npc] ?? 0) + e.attitude.n;
    }
    if (e.world) { s.world[e.world.key] = e.world.val; }
    if (e.inc) s.counters[e.inc] = (s.counters[e.inc] ?? 0) + 1;
    if (e.add) s.counters[e.add.key] = Math.max(0, (s.counters[e.add.key] ?? 0) + e.add.n);
    if (e.ship) { s.ship = shipFromTale(s, e.ship.status, e.ship.outcome); s.world.ship = e.ship.status; log(s, `The ship: ${e.ship.status}.`, 'system'); }
    if (e.join) joinCompanion(s, e.join, ev);
    if (e.leave) leaveCompanion(s, e.leave, ev, false);
    if (e.fall && s.companions[e.fall]) {
      const c = s.companions[e.fall]; const nm = COMPANIONS[e.fall]?.name ?? e.fall;
      c.inParty = false; c.left = true; s.flags['fallen_' + e.fall] = true;
      ev.push({ type: 'toast', text: `${nm} has fallen`, kind: 'bad' });
      log(s, `${nm} fell.`, 'party'); s.consequences.push(`${nm} gave everything for the party.`);
    }
    if (e.condition) { s.hero.conditions.push({ id: e.condition, rounds: 3 }); ev.push({ type: 'toast', text: `Condition: ${e.condition}`, kind: 'cond' }); }
    if (e.rest === 'short') { for (const ch of party(s)) { const before = ch.hp; shortRest(ch); if (ch.hp > before) ev.push({ type: 'heal', target: ch.id, amount: ch.hp - before, hpAfter: ch.hp }); } ev.push({ type: 'toast', text: '🔥 Short rest: HP and some abilities restored', kind: 'info' }); log(s, 'The party took a short rest.', 'system'); }
    if (e.rest === 'long') { for (const ch of party(s)) { const before = ch.hp; longRest(ch); if (ch.hp > before) ev.push({ type: 'heal', target: ch.id, amount: ch.hp - before, hpAfter: ch.hp }); } ev.push({ type: 'toast', text: '🌙 Long rest: fully restored', kind: 'info' }); log(s, 'The party took a long rest.', 'system'); }
    if (e.consequence) { s.consequences.push(e.consequence); }
    if (e.toast) ev.push({ type: 'toast', text: e.toast, kind: 'info' });
    if (e.time) advanceClock(s, e.time, ev);
    if (e.lyra) ev.push({ type: 'dm', text: fill2(s, e.lyra), mood: e.mood ?? 'smug' });
    if (e.xp) grantXp(s, e.xp, ev);
    if (e.minLevel && s.hero.level + (s.pendingLevels ?? 0) < e.minLevel) ensureLevel(s, e.minLevel, ev);
  }
}

/** New campaign with the class starting kit and background purse. */
export function beginCampaign(hero: Character, difficulty: GameState['difficulty'] = 'normal'): GameState {
  const bg = BACKGROUNDS.find((b) => b.id === hero.background);
  const s = newGame(hero, 10 + (bg?.gold ?? 5));
  for (const it of CLASSES[hero.cls].kit) addItem(s, it);
  addItem(s, 'potion');
  s.difficulty = difficulty;
  log(s, `${hero.name} the ${RACES[hero.race].name} ${CLASSES[hero.cls].name} sets out.`, 'system');
  return s;
}

// ---------- adventure clock ----------
let clockResolver: (s: GameState) => Adventure['clock'] | undefined = () => undefined;
export function setClockResolver(f: typeof clockResolver) { clockResolver = f; }
export function clockOf(s: GameState) { return clockResolver(s); }
export function advanceClock(s: GameState, n: number, ev: FxEvent[]) {
  const c = clockResolver(s); if (!c || n <= 0) return;
  const before = s.counters[c.key] ?? 1;
  const after = Math.min(c.max, before + n);
  s.counters[c.key] = after;
  ev.push({ type: 'toast', text: `⏳ ${c.label} ${after}${n > 1 ? ` (+${n})` : ''}`, kind: 'bad' });
  log(s, `Time passes: ${c.label} ${after}.`, 'system');
  for (const st of c.stages) if (before < st.at && after >= st.at) { ev.push({ type: 'toast', text: `⚠️ ${st.text}`, kind: 'bad' }); log(s, st.text, 'system'); }
}

// ---------- profile stats ----------
export function stats(s: GameState): ProfileStats {
  if (!s.stats) s.stats = { missions: 0, tales: 0, foes: 0, goldEarned: 0, endings: [], missionsDone: {} };
  return s.stats;
}

let levelResolver: (s: GameState) => number = (s) => s.hero.level;
export function setAdvLevelResolver(f: typeof levelResolver) { levelResolver = f; }
/** The level an adventure is designed for (used to scale foes for over-levelled heroes). */
export function advLevel(s: GameState) { return levelResolver(s); }
function fill2(s: GameState, t: string) { return t.replace(/\{name\}/g, s.hero.name); }
