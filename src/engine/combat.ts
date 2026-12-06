import type { Ability, Character, CombatState, CombatantRef, ConditionId, DamageType, Difficulty, Encounter, FxEvent, GameState } from './types';
import { markRedoPoint } from './redo';
import { advLevel } from './state';
import { ITEMS, MONSTERS, SPELLS, type MonsterAttack, type SpellDef } from './srd';
import { COMPANIONS } from './companions';
import { d20, die, pick, rand, roll } from './dice';
import { armorClass, attackBonus, attacksPerTurn, cantripDice, damageMod, initiativeMod, knownSpells, mod, profBonus, saveMod, sneakDice, spellAbility, spellAttackBonus, spellDc, weaponOf } from './rules';
import { dm, evalCond, grantXp, log, party, removeItem } from './state';
import { dmLine } from '../dm/dm';

// ---------- helpers ----------
export function unit(s: GameState, id: string): CombatantRef | undefined { return s.combat?.units.find((u) => u.id === id); }
export function charOf(s: GameState, id: string): Character | undefined {
  if (id === 'hero') return s.hero;
  return s.companions[id]?.char;
}
const alive = (u: CombatantRef) => !u.down && !u.fled;
export function enemies(s: GameState) { return s.combat!.units.filter((u) => u.side === 'enemy'); }
export function allies(s: GameState) { return s.combat!.units.filter((u) => u.side === 'party'); }
const has = (u: CombatantRef, c: ConditionId) => u.conditions.some((x) => x.id === c);
function addCond(u: CombatantRef, id: ConditionId, rounds: number, ev: FxEvent[], value?: number, source?: string) {
  u.conditions = u.conditions.filter((c) => c.id !== id);
  u.conditions.push({ id, rounds, value, source });
  ev.push({ type: 'condition', target: u.id, cond: id, on: true });
}
function dropCond(u: CombatantRef, id: ConditionId, ev?: FxEvent[]) {
  if (!has(u, id)) return;
  u.conditions = u.conditions.filter((c) => c.id !== id);
  ev?.push({ type: 'condition', target: u.id, cond: id, on: false });
}

function monsterSaveMod(u: CombatantRef, a: Ability) { const m = MONSTERS[u.monster!]; return mod(m.scores[a]); }
function unitSaveMod(s: GameState, u: CombatantRef, a: Ability) { const ch = charOf(s, u.id); return ch ? saveMod(ch, a) : monsterSaveMod(u, a); }
function unitAc(s: GameState, u: CombatantRef) {
  const ch = charOf(s, u.id);
  let ac = ch ? armorClass({ ...ch, conditions: u.conditions }) : u.ac;
  if (!ch && has(u, 'shielded')) ac += 2;
  return ac;
}

function resistMult(s: GameState, u: CombatantRef, t: DamageType): number {
  const ch = charOf(s, u.id);
  if (ch) {
    if (has(u, 'raging') && (t === 'slashing' || t === 'piercing' || t === 'bludgeoning')) return 0.5;
    if (t === 'fire' && (ch.race === 'dragonborn' || ch.race === 'tiefling' || has(u, 'fireward'))) return 0.5;
    if (t === 'poison' && ch.race === 'dwarf') return 0.5;
    return 1;
  }
  const m = MONSTERS[u.monster!];
  if (m.immune?.includes(t)) return 0;
  if (m.vuln?.includes(t)) return 2;
  if (m.resist?.includes(t)) return 0.5;
  return 1;
}

export function applyDamage(s: GameState, target: CombatantRef, amount: number, t: DamageType, ev: FxEvent[], crit = false) {
  const mult = resistMult(s, target, t);
  if ((t === 'fire' || t === 'acid') && target.side === 'enemy') target.recharge = { ...(target.recharge ?? {}), burned: true };
  let dmg = Math.floor(amount * mult);
  if (target.side === 'party' && s.combat?.dmgMult && dmg > 0) dmg = Math.max(1, Math.round(dmg * s.combat.dmgMult));
  // A connecting hit always deals at least 1, even when the roll plus modifier is 0 or less (common table practice). Immunity still yields 0.
  if (mult > 0) dmg = Math.max(1, dmg);
  const ch = charOf(s, target.id);
  if (ch && ch.tempHp > 0 && dmg > 0) { const ab = Math.min(ch.tempHp, dmg); ch.tempHp -= ab; dmg -= ab; }
  if (target.down && target.id === 'hero' && dmg > 0) {
    s.hero.deathSaves.f += crit ? 2 : 1;
    ev.push({ type: 'damage', target: target.id, amount: dmg, hpAfter: 0, dtype: t, crit });
    ev.push({ type: 'toast', text: `Death save failure (${s.hero.deathSaves.f}/3)`, kind: 'bad' });
    return;
  }
  target.hp = Math.max(0, target.hp - dmg);
  if (ch) ch.hp = target.hp;
  log(s, `${target.name} takes ${dmg} ${t}${crit ? ' (critical)' : ''}.`, 'combat');
  ev.push({ type: 'damage', target: target.id, amount: dmg, hpAfter: target.hp, dtype: t + (mult === 2 ? ' (vulnerable!)' : mult === 0.5 ? ' (resisted)' : mult === 0 ? ' (immune)' : ''), crit });
  if (target.side === 'party' && dmg > 0) ev.push({ type: 'shake' });
  if (has(target, 'asleep') && dmg > 0) dropCond(target, 'asleep', ev);
  if (target.hp <= 0) {
    if (ch && ch.race === 'halforc' && (ch.resources.relentless ?? 0) > 0) {
      ch.resources.relentless = 0; target.hp = ch.hp = 1;
      ev.push({ type: 'heal', target: target.id, amount: 1, hpAfter: 1 });
      ev.push({ type: 'toast', text: `${target.name}: Relentless Endurance!`, kind: 'cond' });
      return;
    }
    target.down = true;
    ev.push({ type: 'down', target: target.id });
    log(s, `${target.name} is down!`, 'combat');
    if (target.id === 'hero') { s.hero.deathSaves = { s: 0, f: 0 }; dm(ev, 'lowHp'); }
    else if (target.side === 'party') { const c = COMPANIONS[target.id]; if (c) ev.push({ type: 'banter', who: target.id, text: c.downLine }); dm(ev, 'companionDown'); }
  } else if (target.id === 'hero' && target.hp <= target.maxHp * 0.25 && rand() < 0.5) dm(ev, 'lowHp');
}

export function healUnit(s: GameState, target: CombatantRef, amount: number, ev: FxEvent[]) {
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  const ch = charOf(s, target.id); if (ch) ch.hp = target.hp;
  if (target.down && target.hp > 0) { target.down = false; dropCond(target, 'stable'); if (target.id === 'hero') s.hero.deathSaves = { s: 0, f: 0 }; ev.push({ type: 'toast', text: `${target.name} is back up!`, kind: 'party' }); }
  ev.push({ type: 'heal', target: target.id, amount: target.hp - before, hpAfter: target.hp });
}

// ---------- start ----------
/** Solo-friendly tuning: SRD stat blocks assume a party of four; this scales foes to party size & chosen difficulty. */
export const DIFFICULTY: Record<Difficulty, { name: string; hp: number; dmg: number; desc: string }> = {
  story: { name: 'Story', hp: 0.6, dmg: 0.55, desc: 'Gentle fights; focus on the tale.' },
  normal: { name: 'Adventurer', hp: 0.8, dmg: 0.75, desc: 'Balanced for a small party.' },
  hard: { name: 'Heroic', hp: 1, dmg: 1, desc: 'Raw SRD numbers. Brutal solo.' },
};
export function difficultyScale(s: GameState, partySize: number) {
  const d = DIFFICULTY[s.difficulty ?? 'normal'];
  const p = partySize <= 1 ? 0.75 : partySize === 2 ? 0.9 : 1;
  const hard = s.difficulty === 'hard';
  // over-levelled heroes face tougher foes (tales can be replayed at any level up to 10)
  const over = Math.max(0, (s.counters.advStartLevel ?? s.hero.level) - (advLevel(s) + 1));
  const lv = { hp: 1 + 0.2 * over, dmg: 1 + 0.1 * over };
  return { hp: d.hp * (hard ? 1 : p) * lv.hp, dmg: d.dmg * (hard ? 1 : p) * lv.dmg, boss: hard ? 1 : 0.7 };
}

export function startCombat(s: GameState, enc: Encounter, nodeId: string, ev: FxEvent[]) {
  const units: CombatantRef[] = [];
  for (const ch of party(s)) {
    units.push({ id: ch.id, name: ch.name.split(' ')[0], side: 'party', kind: ch.id === 'hero' ? 'player' : 'companion', art: ch.portrait, hp: Math.max(ch.hp, ch.id === 'hero' ? 1 : Math.max(1, ch.hp)), maxHp: ch.maxHp, ac: armorClass(ch), init: 0, conditions: [] });
    ch.hp = Math.max(1, ch.hp); ch.deathSaves = { s: 0, f: 0 };
  }
  (enc.allies ?? []).forEach((a, i) => {
    if (!evalCond(s, a.if)) return;
    const m = MONSTERS[a.id];
    units.push({ id: `ally${i}`, name: m.name, side: 'party', kind: 'monster', monster: a.id, art: m.art, hp: m.hp, maxHp: m.hp, ac: m.ac, init: 0, conditions: [] });
  });
  const scale = difficultyScale(s, units.filter((u) => u.kind !== 'monster').length);
  const counts: Record<string, number> = {};
  enc.enemies.forEach((k) => (counts[k] = (counts[k] ?? 0) + 1));
  const seen: Record<string, number> = {};
  enc.enemies.forEach((k, i) => {
    const m = MONSTERS[k];
    seen[k] = (seen[k] ?? 0) + 1;
    let hp = Math.max(1, Math.round(m.hp * scale.hp * (m.hp >= 60 ? scale.boss : 1)));
    if (enc.weaken && evalCond(s, enc.weaken.if)) hp = Math.max(1, Math.round(hp * enc.weaken.hpPct));
    units.push({ id: `e${i}`, name: counts[k] > 1 ? `${m.name} ${seen[k]}` : m.name, side: 'enemy', kind: 'monster', monster: k, art: m.art, hp, maxHp: hp, ac: m.ac, init: 0, conditions: [], recharge: { breath: true } });
  });
  if (enc.weaken && evalCond(s, enc.weaken.if)) ev.push({ type: 'toast', text: enc.weaken.note, kind: 'info' });
  // initiative
  for (const u of units) {
    const ch = charOf(s, u.id);
    const m = ch ? initiativeMod(ch) : mod(MONSTERS[u.monster!].scores.dex);
    const r = d20(false, false, ch?.race === 'halfling');
    u.init = r.kept + m + rand() * 0.1;
    if (u.id === 'hero') ev.push({ type: 'roll', label: 'Initiative', dice: r.dice, kept: r.kept, mod: m, total: r.kept + m, crit: r.crit, fumble: r.fumble, who: 'hero' });
  }
  const order = [...units].sort((a, b) => b.init - a.init).map((u) => u.id);
  s.combat = { encounter: enc, nodeId, round: 1, order, turn: 0, units, dmgMult: scale.dmg, xp: enc.enemies.reduce((t, k) => t + MONSTERS[k].xp, 0) };
  log(s, `Combat! ${units.filter((u) => u.side === 'enemy').map((u) => u.name).join(', ')}`, 'combat');
  const foes = units.filter((u) => u.side === 'enemy');
  dm(ev, 'combatStart', { foe: foeName(foes[0]) }, { tags: [...new Set(foes.map((u) => foeKind(u.monster)))] });
  beginTurn(s, ev);
  advance(s, ev);
}

function current(s: GameState): CombatantRef { const c = s.combat!; return unit(s, c.order[c.turn])!; }
export function isPlayerTurn(s: GameState) { return !!s.combat && !s.combat.over && current(s).id === 'hero'; }

export function checkOver(s: GameState, ev: FxEvent[]): boolean {
  const c = s.combat!;
  if (c.over) return true;
  if (enemies(s).every((u) => !alive(u))) {
    c.over = 'win';
    for (const u of allies(s)) { const ch = charOf(s, u.id); if (ch) { if (u.down) { u.down = false; u.hp = 1; } ch.hp = Math.max(1, u.hp); ch.deathSaves = { s: 0, f: 0 }; ch.tempHp = 0; } }
    log(s, 'Victory!', 'combat');
    dm(ev, 'victory', {}, { tags: [...new Set(enemies(s).map((u) => foeKind(u.monster)))] });
    grantXp(s, c.xp ?? 0, ev);
    return true;
  }
  const heroDead = s.hero.deathSaves.f >= 3;
  const partyAlive = allies(s).filter((u) => u.kind !== 'monster' || true).some(alive);
  if (heroDead || !partyAlive) {
    c.over = 'lose';
    log(s, 'Defeat...', 'combat');
    return true;
  }
  return false;
}

function beginTurn(s: GameState, ev: FxEvent[]) {
  const c = s.combat!;
  const u = current(s);
  c.bonusUsed = false; c.actionsLeft = 1; c.actionSurge = false;
  // tick conditions owned by this unit
  for (const cd of [...u.conditions]) {
    if (cd.id === 'stable') continue;
    cd.rounds -= 1;
    if (cd.rounds <= 0) dropCond(u, cd.id, ev);
  }
  if (u.recharge && u.monster === 'dragon' && !u.recharge.breath && die(6) >= 5) u.recharge.breath = true;
  ev.push({ type: 'turn', who: u.id, name: u.name });
}

function endTurn(s: GameState, ev: FxEvent[]) {
  const c = s.combat!;
  if (checkOver(s, ev)) return;
  c.turn += 1;
  if (c.turn >= c.order.length) { c.turn = 0; c.round += 1; }
  beginTurn(s, ev);
}

/** Run non-player turns until it's the player's turn or combat ends. */
export function advance(s: GameState, ev: FxEvent[]) {
  let guard = 0;
  while (s.combat && !s.combat.over && guard++ < 200) {
    const u = current(s);
    if (checkOver(s, ev)) return;
    if (u.id === 'hero') {
      if (u.down) { deathSave(s, u, ev); if (checkOver(s, ev)) return; endTurn(s, ev); continue; }
      if (has(u, 'paralyzed') || has(u, 'stunned') || has(u, 'asleep')) { ev.push({ type: 'toast', text: `${u.name} can't act!`, kind: 'cond' }); endTurn(s, ev); continue; }
      const key = `${s.combat.round}:${s.combat.turn}`;
      if (s.combat.snapKey !== key) { s.combat.snapKey = key; markRedoPoint(s, `the start of your turn (round ${s.combat.round})`); }
      return; // wait for player input
    }
    if (!alive(u) || has(u, 'paralyzed') || has(u, 'stunned') || has(u, 'asleep')) { endTurn(s, ev); continue; }
    if (u.side === 'enemy') enemyTurn(s, u, ev);
    else if (u.kind === 'companion') companionTurn(s, u, ev);
    else allyMonsterTurn(s, u, ev);
    endTurn(s, ev);
  }
}

function deathSave(s: GameState, u: CombatantRef, ev: FxEvent[]) {
  if (has(u, 'stable')) return;
  const r = d20(false, false, s.hero.race === 'halfling');
  const ds = s.hero.deathSaves;
  if (r.kept === 20) { ev.push({ type: 'roll', label: 'Death Save', dice: r.dice, kept: r.kept, mod: 0, total: 20, dc: 10, success: true, crit: true, who: 'hero' }); healUnit(s, u, 1, ev); dm(ev, 'crit'); return; }
  if (r.kept === 1) ds.f += 2; else if (r.kept >= 10) ds.s += 1; else ds.f += 1;
  ev.push({ type: 'roll', label: `Death Save (✔${ds.s} ✖${ds.f})`, dice: r.dice, kept: r.kept, mod: 0, total: r.kept, dc: 10, success: r.kept >= 10, fumble: r.kept === 1, who: 'hero' });
  dm(ev, r.kept >= 10 ? 'deathSaveSuccess' : 'deathSaveFail');
  if (ds.s >= 3) { addCond(u, 'stable', 99, ev); ev.push({ type: 'toast', text: 'You are stable', kind: 'cond' }); }
}

// ---------- attacks ----------
interface AtkOpts { adv?: boolean; dis?: boolean; bonus: number; dice: string; type: DamageType; label: string; critRange?: number; extraOnHit?: (crit: boolean) => { dice: string; type: DamageType; label: string } | null; savage?: boolean; melee?: boolean; showRoll?: boolean }

function attackRoll(s: GameState, att: CombatantRef, tgt: CombatantRef, o: AtkOpts, ev: FxEvent[]): boolean {
  const notes: string[] = [];
  let adv = !!o.adv, dis = !!o.dis;
  if (has(tgt, 'guided')) { adv = true; notes.push('Guiding Bolt'); dropCond(tgt, 'guided', ev); }
  if (has(tgt, 'paralyzed') || has(tgt, 'asleep') || has(tgt, 'stunned')) { adv = true; notes.push('helpless'); }
  if (has(tgt, 'prone') && o.melee) { adv = true; notes.push('prone'); }
  if (has(tgt, 'dodging')) { dis = true; notes.push('dodging'); }
  if (has(att, 'hidden')) { adv = true; notes.push('hidden'); dropCond(att, 'hidden', ev); }
  if (has(att, 'mocked')) { dis = true; notes.push('mocked'); dropCond(att, 'mocked', ev); }
  if (has(att, 'frightened')) { dis = true; notes.push('frightened'); }
  if (has(att, 'poisoned')) { dis = true; notes.push('poisoned'); }
  if (has(tgt, 'reckless')) { adv = true; notes.push('reckless target'); }
  const attCh = charOf(s, att.id);
  const r = d20(adv, dis, attCh?.race === 'halfling');
  let bonus = o.bonus;
  if (has(att, 'blessed')) { const b = die(4); bonus += b; notes.push(`Bless +${b}`); }
  if (has(att, 'inspired')) { const b = die(6); bonus += b; notes.push(`Inspiration +${b}`); dropCond(att, 'inspired', ev); }
  const ac = unitAc(s, tgt);
  const critRange = o.critRange ?? 20;
  const crit = r.kept >= critRange || ((has(tgt, 'paralyzed') || has(tgt, 'asleep')) && !!o.melee && r.kept !== 1);
  const hit = r.kept !== 1 && (crit || r.kept + bonus >= ac);
  if (o.showRoll !== false) ev.push({ type: 'roll', label: `${att.name}: ${o.label}`, dice: r.dice, kept: r.kept, mod: bonus, total: r.kept + bonus, dc: ac, vsLabel: 'AC', success: hit, crit: crit && hit, fumble: r.kept === 1, adv: r.adv, notes, who: att.id });
  log(s, `${att.name} → ${tgt.name} (${o.label}): ${r.kept}${bonus >= 0 ? '+' : ''}${bonus} = ${r.kept + bonus} vs AC ${ac}: ${crit && hit ? 'CRIT!' : hit ? 'hit' : 'miss'}`, 'roll');
  if (!hit) { ev.push({ type: 'miss', target: tgt.id, by: att.id }); return false; }
  let dmg = roll(o.dice, { crit }).total;
  if (crit && o.savage) dmg += roll(o.dice.replace(/^(\d*)d(\d+).*/, '1d$2')).total;
  applyDamage(s, tgt, dmg, o.type, ev, crit);
  const extra = o.extraOnHit?.(crit);
  if (extra && alive(tgt)) { const x = roll(extra.dice, { crit }).total; ev.push({ type: 'toast', text: extra.label, kind: 'cond' }); applyDamage(s, tgt, x, extra.type, ev, crit); }
  return true;
}

function charWeaponAttack(s: GameState, att: CombatantRef, tgt: CombatantRef, ev: FxEvent[], opts: { reckless?: boolean; smite?: number; sneakUsed?: { v: boolean } } = {}) {
  const ch = charOf(s, att.id)!;
  const w = weaponOf(ch);
  let dmgMod = damageMod(ch, w);
  if (has(att, 'raging') && !w.ranged) dmgMod += 2;
  const dice = `${w.dice}${dmgMod >= 0 ? '+' : ''}${dmgMod}`;
  const allyNear = allies(s).some((u) => u.id !== att.id && alive(u));
  const wasHidden = has(att, 'hidden');
  const hit = attackRoll(s, att, tgt, {
    bonus: attackBonus(ch, w), dice, type: w.type, label: w.name, melee: !w.ranged, adv: opts.reckless,
    critRange: ch.cls === 'fighter' && ch.level >= 3 ? 19 : 20, savage: ch.race === 'halforc',
    extraOnHit: (crit) => {
      const parts: string[] = []; const labels: string[] = [];
      if (ch.cls === 'rogue' && opts.sneakUsed && !opts.sneakUsed.v && (allyNear || wasHidden || opts.reckless)) { parts.push(sneakDice(ch)); labels.push('Sneak Attack!'); opts.sneakUsed.v = true; }
      if (has(tgt, 'marked') && tgt.conditions.find((c) => c.id === 'marked')?.source === att.id) { parts.push('1d6'); labels.push("Hunter's Mark"); }
      if (opts.smite) { const undead = MONSTERS[tgt.monster ?? '']?.id === 'hag'; parts.push(`${1 + opts.smite + (undead ? 1 : 0)}d8`); labels.push('Divine Smite!'); }
      return parts.length ? { dice: parts.join('+'), type: opts.smite ? 'radiant' : w.type, label: labels.join(' + ') } : null;
    },
  }, ev);
  return hit;
}

function monsterAttack(s: GameState, att: CombatantRef, tgt: CombatantRef, a: MonsterAttack, ev: FxEvent[], adv = false, extraDice?: string) {
  const hit = attackRoll(s, att, tgt, { bonus: a.bonus, dice: a.dice + (extraDice ? '+' + extraDice : ''), type: a.type, label: a.name, adv, melee: true, showRoll: tgt.id === 'hero' }, ev);
  if (tgt.id !== 'hero' && !hit) { /* miss already emitted */ }
  if (hit && a.save && alive(tgt)) {
    const sv = a.save;
    const m = unitSaveMod(s, tgt, sv.ability);
    const r = d20(sv.type === 'poison' && charOf(s, tgt.id)?.race === 'dwarf');
    const ok = r.kept + m >= sv.dc;
    if (tgt.id === 'hero') ev.push({ type: 'roll', label: `${sv.ability.toUpperCase()} save`, dice: r.dice, kept: r.kept, mod: m, total: r.kept + m, dc: sv.dc, vsLabel: 'DC', success: ok, who: 'hero' });
    if (!ok) {
      if (sv.dice !== '0') applyDamage(s, tgt, roll(sv.dice).total, sv.type, ev);
      if (sv.cond && alive(tgt)) addCond(tgt, sv.cond, 1, ev);
    } else if (sv.half && sv.dice !== '0') applyDamage(s, tgt, Math.floor(roll(sv.dice).total / 2), sv.type, ev);
  }
  return hit;
}

function pickTarget(s: GameState, att: CombatantRef): CombatantRef | undefined {
  const foes = (att.side === 'enemy' ? allies(s) : enemies(s)).filter(alive);
  if (!foes.length) return undefined;
  if (rand() < 0.35) return pick(foes);
  return [...foes].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
}

function enemyTurn(s: GameState, u: CombatantRef, ev: FxEvent[]) {
  const m = MONSTERS[u.monster!];
  const c = s.combat!;
  // Pip chaos, once per fight
  if (!c.pipUsed && rand() < 0.07) {
    c.pipUsed = true; const l = dmLine('pip'); if (l) ev.push({ type: 'dm', text: l.text, mood: l.mood });
    addCond(u, 'mocked', 2, ev);
  }
  const partyAlive = allies(s).filter(alive);
  // troll regeneration (stopped by fire or acid)
  if (m.special?.includes('regrowth') && u.hp > 0 && u.hp < u.maxHp) {
    if (u.recharge?.burned) u.recharge.burned = false;
    else { healUnit(s, u, s.difficulty === 'hard' ? 10 : 6, ev); log(s, `${u.name} regenerates.`, 'combat'); }
  }
  // dragon breath
  if (m.special?.includes('breath') && u.recharge?.breath && m.breath) {
    u.recharge.breath = false;
    ev.push({ type: 'spell', caster: u.id, name: m.breath.name, school: 'fire', targets: partyAlive.map((p) => p.id) });
    log(s, `${u.name} uses ${m.breath.name}!`, 'combat');
    const dmg = roll(m.breath.dice).total;
    for (const t of partyAlive) {
      const sm = unitSaveMod(s, t, m.breath.ability); const r = d20(); const ok = r.kept + sm >= m.breath.dc;
      if (t.id === 'hero') ev.push({ type: 'roll', label: `DEX save vs ${m.breath.name}`, dice: r.dice, kept: r.kept, mod: sm, total: r.kept + sm, dc: m.breath.dc, vsLabel: 'DC', success: ok, who: 'hero' });
      applyDamage(s, t, ok ? Math.floor(dmg / 2) : dmg, m.breath.type, ev);
    }
    return;
  }
  // fanatic self-heal
  if (m.special?.includes('heal') && u.hp < u.maxHp * 0.4 && !u.recharge?.healed) {
    u.recharge = { ...(u.recharge ?? {}), healed: true };
    ev.push({ type: 'spell', caster: u.id, name: 'Cure Wounds', school: 'necrotic', targets: [u.id] });
    healUnit(s, u, roll('2d8+2').total, ev); return;
  }
  // hag illusion
  if (m.special?.includes('illusion') && rand() < 0.3) {
    const t = pickTarget(s, u); if (!t) return;
    ev.push({ type: 'spell', caster: u.id, name: 'Horrid Illusion', school: 'psychic', targets: [t.id] });
    const sm = unitSaveMod(s, t, 'wis'); const ch = charOf(s, t.id); const r = d20(ch?.race === 'elf'); const ok = r.kept + sm >= 12;
    if (t.id === 'hero') ev.push({ type: 'roll', label: 'WIS save vs illusion', dice: r.dice, kept: r.kept, mod: sm, total: r.kept + sm, dc: 12, vsLabel: 'DC', success: ok, who: 'hero' });
    if (!ok) addCond(t, 'frightened', 2, ev);
    return;
  }
  const n = m.multi ?? 1;
  for (let i = 0; i < n; i++) {
    const t = pickTarget(s, u); if (!t) return;
    let a = m.attacks.length > 1 && m.multi ? m.attacks[i % m.attacks.length] : pick(m.attacks);
    if (a.perFight !== undefined) {
      const used = u.uses?.[a.name] ?? 0;
      if (used >= a.perFight) a = m.attacks[0];
      else u.uses = { ...(u.uses ?? {}), [a.name]: used + 1 };
    }
    const packAdv = !!m.special?.includes('pack') && enemies(s).filter(alive).length > 1 && rand() < 0.5;
    let extra: string | undefined;
    if (m.special?.includes('charge') && !u.recharge?.charged) { u.recharge = { ...(u.recharge ?? {}), charged: true }; extra = '2d8'; ev.push({ type: 'toast', text: `${u.name} CHARGES!`, kind: 'bad' }); }
    monsterAttack(s, u, t, a, ev, packAdv, extra);
  }
}

function allyMonsterTurn(s: GameState, u: CombatantRef, ev: FxEvent[]) {
  const m = MONSTERS[u.monster!];
  const t = pickTarget(s, u); if (!t) return;
  monsterAttack(s, u, t, m.attacks[0], ev);
}

// ---------- companion AI ----------
function companionTurn(s: GameState, u: CombatantRef, ev: FxEvent[]) {
  const ch = charOf(s, u.id)!;
  const def = COMPANIONS[u.id];
  const c = s.combat!;
  if (def && rand() < 0.3) ev.push({ type: 'banter', who: u.id, text: pick(def.combatLines) });
  const hurt = allies(s).filter((a) => a.kind !== 'monster' && (a.down || a.hp < a.maxHp * 0.4)).sort((a, b) => a.hp - b.hp)[0];
  const foes = enemies(s).filter(alive);
  const boss = foes.find((f) => (MONSTERS[f.monster!].xp ?? 0) >= 450);
  const focus = boss && rand() < 0.6 ? boss : [...foes].sort((a, b) => a.hp - b.hp)[0];
  if (!focus) return;
  const slot = (lvl: number) => ch.slots.findIndex((v, i) => i + 1 >= lvl && v > 0);
  // healers
  if (hurt && (ch.cls === 'cleric' || ch.cls === 'bard')) {
    const si = slot(1);
    if (si >= 0) { castSpell(s, u, ch.cls === 'cleric' ? 'curewounds' : 'healingword', hurt.id, si + 1, ev); return; }
  }
  if (hurt && ch.cls === 'paladin' && (ch.resources.layOnHands ?? 0) > 0) { layOnHands(s, u, hurt, ev); return; }
  if (ch.cls === 'fighter' && u.hp < u.maxHp * 0.4 && ch.resources.secondWind) { ch.resources.secondWind = 0; ev.push({ type: 'item', who: u.id, name: 'Second Wind' }); healUnit(s, u, roll(`1d10+${ch.level}`).total, ev); }
  if (ch.cls === 'barbarian' && !has(u, 'raging') && (ch.resources.rage ?? 0) > 0) { ch.resources.rage--; addCond(u, 'raging', 10, ev, ch.level >= 2 ? 2 : 1); ev.push({ type: 'toast', text: `${u.name} RAGES!`, kind: 'cond' }); }
  if (ch.cls === 'cleric' && c.round === 1 && slot(1) >= 0 && allies(s).length >= 3) { castSpell(s, u, 'bless', undefined, slot(1) + 1, ev); return; }
  if (ch.cls === 'ranger' && boss && !has(boss, 'marked') && slot(1) >= 0) { castSpell(s, u, 'huntersmark', boss.id, slot(1) + 1, ev, true); }
  if (ch.cls === 'bard') {
    if (foes.length >= 3 && ch.slots[2] > 0) { castSpell(s, u, 'hypnoticpattern', undefined, 3, ev); return; }
    if ((ch.resources.inspiration ?? 0) > 0 && !has(unit(s, 'hero')!, 'inspired') && rand() < 0.5) { ch.resources.inspiration--; addCond(unit(s, 'hero')!, 'inspired', 10, ev); ev.push({ type: 'toast', text: `${u.name} inspires you! (+1d6)`, kind: 'party' }); }
    if (slot(1) >= 0 && rand() < 0.4) { castSpell(s, u, 'dissonantwhispers', focus.id, slot(1) + 1, ev); return; }
    castSpell(s, u, 'viciousmockery', focus.id, 0, ev); return;
  }
  if (ch.cls === 'cleric' && rand() < 0.4) { castSpell(s, u, 'sacredflame', focus.id, 0, ev); return; }
  const n = attacksPerTurn(ch);
  const sneak = { v: false };
  for (let i = 0; i < n; i++) {
    const t = alive(focus) ? focus : enemies(s).find(alive); if (!t) break;
    const smite = ch.cls === 'paladin' && ch.level >= 2 && boss === t && slot(1) >= 0 && rand() < 0.5 ? slot(1) + 1 : 0;
    const reckless = ch.cls === 'barbarian' && ch.level >= 2;
    if (reckless) addCond(u, 'reckless', 1, ev);
    const hit = charWeaponAttack(s, u, t, ev, { reckless, smite, sneakUsed: sneak });
    if (hit && smite) ch.slots[smite - 1]--;
  }
}

// ---------- spells ----------
export function castSpell(s: GameState, casterU: CombatantRef, spellId: string, targetId: string | undefined, slotLevel: number, ev: FxEvent[], free = false) {
  const ch = charOf(s, casterU.id)!;
  const sp: SpellDef = SPELLS[spellId];
  if (sp.level > 0 && !free) { if ((ch.slots[slotLevel - 1] ?? 0) <= 0) return false; ch.slots[slotLevel - 1]--; }
  else if (sp.level > 0 && free) { if ((ch.slots[slotLevel - 1] ?? 0) > 0) ch.slots[slotLevel - 1]--; }
  const upcast = Math.max(0, slotLevel - sp.level);
  const foes = enemies(s).filter(alive);
  const tgt = targetId ? unit(s, targetId) : undefined;
  const targets = sp.aoe ? foes : tgt ? [tgt] : sp.kind === 'buff' || sp.kind === 'healAll' ? allies(s) : [];
  ev.push({ type: 'spell', caster: casterU.id, name: sp.name, school: sp.school, targets: targets.map((t) => t.id) });
  log(s, `${casterU.name} casts ${sp.name}.`, 'combat');
  const castMod = mod(ch.scores[spellAbility(ch) ?? 'wis']);
  const dice = sp.level === 0 ? cantripDice(ch, sp) : sp.dice ? addDice(sp.dice, upcast) : '0';
  switch (sp.kind) {
    case 'attack': {
      const bolts = (sp.bolts ?? 1) + (sp.bolts ? upcast : 0);
      for (let i = 0; i < bolts; i++) {
        const t = tgt && alive(tgt) ? tgt : foes.find(alive); if (!t) break;
        const hit = attackRoll(s, casterU, t, { bonus: spellAttackBonus(ch), dice, type: sp.dtype!, label: sp.name }, ev);
        if (hit && sp.cond === 'guided' && alive(t)) addCond(t, 'guided', 2, ev);
      }
      break;
    }
    case 'auto': {
      const bolts = (sp.bolts ?? 1) + upcast;
      for (let i = 0; i < bolts; i++) { const t = tgt && alive(tgt) ? tgt : foes.find(alive); if (!t) break; applyDamage(s, t, roll(sp.dice!).total, sp.dtype!, ev); }
      break;
    }
    case 'save': {
      const dc = spellDc(ch);
      const dmg = roll(dice).total;
      for (const t of targets) {
        if (!alive(t)) continue;
        const r = d20(); const sm = unitSaveMod(s, t, sp.save!); const ok = r.kept + sm >= dc;
        ev.push({ type: 'toast', text: `${t.name} ${ok ? 'resists' : 'fails'} the ${sp.save!.toUpperCase()} save (${r.kept + sm} vs ${dc})`, kind: ok ? 'info' : 'cond' });
        if (!ok) { applyDamage(s, t, dmg, sp.dtype!, ev); if (sp.cond && alive(t)) addCond(t, sp.cond, 2, ev); }
        else if (sp.half) applyDamage(s, t, Math.floor(dmg / 2), sp.dtype!, ev);
        else ev.push({ type: 'miss', target: t.id, by: casterU.id });
      }
      break;
    }
    case 'heal': {
      const t = tgt ?? casterU;
      const life = ch.cls === 'cleric' ? 2 + sp.level + upcast : 0; // Disciple of Life
      healUnit(s, t, roll(dice).total + castMod + life, ev);
      break;
    }
    case 'healAll': {
      const life = ch.cls === 'cleric' ? 2 + sp.level : 0;
      for (const t of allies(s).filter((a) => a.kind !== 'monster')) healUnit(s, t, roll(dice).total + castMod + life, ev);
      break;
    }
    case 'buff': {
      if (sp.cond === 'blessed') for (const t of allies(s).filter(alive).slice(0, 3 + upcast)) addCond(t, 'blessed', 4, ev);
      if (sp.cond === 'shielded') addCond(casterU, 'shielded', 10, ev);
      if (sp.cond === 'marked' && tgt) addCond(tgt, 'marked', 10, ev, 0, casterU.id);
      break;
    }
    case 'control': {
      if (sp.cond === 'asleep') {
        let pool = roll(addDice('5d8', upcast * 2)).total;
        ev.push({ type: 'toast', text: `Sleep: ${pool} HP of foes`, kind: 'info' });
        for (const t of [...foes].sort((a, b) => a.hp - b.hp)) { if (t.hp <= pool && MONSTERS[t.monster!].id !== 'dragon') { pool -= t.hp; addCond(t, 'asleep', 3, ev); } }
      } else {
        const dc = spellDc(ch);
        for (const t of targets) {
          if (!alive(t)) continue;
          if (sp.cond === 'paralyzed' && !MONSTERS[t.monster!]?.humanoid) { ev.push({ type: 'toast', text: `${t.name} is not humanoid. No effect!`, kind: 'bad' }); continue; }
          const r = d20(); const sm = unitSaveMod(s, t, sp.save!); const ok = r.kept + sm >= dc;
          ev.push({ type: 'toast', text: `${t.name} ${ok ? 'resists' : 'is ' + sp.cond + '!'} (${r.kept + sm} vs DC ${dc})`, kind: ok ? 'info' : 'cond' });
          if (!ok) addCond(t, sp.cond!, 2, ev);
        }
      }
      break;
    }
  }
  return true;
}
function addDice(d: string, extra: number) { if (!extra) return d; const m = d.match(/^(\d+)d(\d+)(.*)$/); return m ? `${+m[1] + extra}d${m[2]}${m[3]}` : d; }

function layOnHands(s: GameState, u: CombatantRef, t: CombatantRef, ev: FxEvent[]) {
  const ch = charOf(s, u.id)!;
  const amt = Math.min(ch.resources.layOnHands ?? 0, Math.max(1, t.maxHp - t.hp));
  ch.resources.layOnHands -= amt;
  ev.push({ type: 'spell', caster: u.id, name: 'Lay on Hands', school: 'holy', targets: [t.id] });
  healUnit(s, t, amt, ev);
}

// ---------- player actions ----------
export type PlayerAction =
  | { kind: 'attack'; target: string; reckless?: boolean; smite?: number }
  | { kind: 'cast'; spell: string; target?: string; slot: number }
  | { kind: 'item'; item: string; target?: string }
  | { kind: 'feature'; id: 'secondWind' | 'rage' | 'hide' | 'actionSurge' | 'breath' | 'layOnHands' | 'inspire'; target?: string }
  | { kind: 'dodge' }
  | { kind: 'flee' };

const BONUS_ACTIONS = new Set(['secondWind', 'rage', 'actionSurge', 'inspire']);

export function playerAct(s: GameState, a: PlayerAction, ev: FxEvent[]) {
  if (!isPlayerTurn(s)) return;
  const c = s.combat!;
  const u = unit(s, 'hero')!;
  const ch = s.hero;
  let usesAction = true;
  switch (a.kind) {
    case 'attack': {
      const t = unit(s, a.target); if (!t || !alive(t)) return;
      if (a.reckless) addCond(u, 'reckless', 1, ev);
      const sneak = { v: false };
      const n = attacksPerTurn(ch);
      let smiteUsed = false;
      for (let i = 0; i < n; i++) {
        const tt = alive(t) ? t : enemies(s).find(alive); if (!tt) break;
        const smite = a.smite && !smiteUsed && (ch.slots[a.smite - 1] ?? 0) > 0 ? a.smite : 0;
        const hit = charWeaponAttack(s, u, tt, ev, { reckless: a.reckless, smite, sneakUsed: sneak });
        if (hit && smite) { ch.slots[smite - 1]--; smiteUsed = true; }
      }
      const last = ev.filter((e) => e.type === 'roll').pop();
      const fv = { foe: foeName(t) }; const ft = { tags: [foeKind(t.monster)] };
      if (last && last.type === 'roll' && !last.crit && !last.fumble && rand() < 0.35) dm(ev, last.success ? 'playerHit' : 'playerMiss', fv, ft);
      if (last && last.type === 'roll' && last.crit) dm(ev, 'crit', fv, ft);
      if (last && last.type === 'roll' && last.fumble) { dm(ev, 'fumble', fv, ft); }
      break;
    }
    case 'cast': {
      const sp = SPELLS[a.spell]; if (!sp) return;
      if (!knownSpells(ch).some((k) => k.id === sp.id)) return;
      if (sp.level > 0 && (ch.slots[a.slot - 1] ?? 0) <= 0) return;
      castSpell(s, u, a.spell, a.target, sp.level === 0 ? 0 : a.slot, ev);
      if (sp.id === 'huntersmark') usesAction = false;
      break;
    }
    case 'item': {
      const it = ITEMS[a.item]; if (!it || !removeItem(s, a.item)) return;
      const t = a.target ? unit(s, a.target)! : u;
      ev.push({ type: 'item', who: 'hero', name: it.name });
      log(s, `${u.name} uses ${it.name}.`, 'combat');
      if (it.heal) healUnit(s, t.side === 'party' ? t : u, roll(it.heal).total, ev);
      if (it.tempHp) { ch.tempHp = Math.max(ch.tempHp, it.tempHp); addCond(u, 'blessed', 10, ev); ev.push({ type: 'toast', text: `+${it.tempHp} temp HP`, kind: 'cond' }); }
      if (it.id === 'firepotion') addCond(u, 'fireward', 99, ev);
      if (it.dmg && t.side === 'enemy') {
        attackRoll(s, u, t, { bonus: mod(ch.scores.dex) + profBonus(ch.level), dice: it.dmg, type: it.dtype!, label: it.name }, ev);
      }
      dm(ev, 'itemUse');
      break;
    }
    case 'feature': {
      if (BONUS_ACTIONS.has(a.id)) { if (c.bonusUsed) return; c.bonusUsed = true; usesAction = false; }
      if (a.id === 'secondWind') { if (!ch.resources.secondWind) return; ch.resources.secondWind = 0; ev.push({ type: 'item', who: 'hero', name: 'Second Wind' }); healUnit(s, u, roll(`1d10+${ch.level}`).total, ev); }
      if (a.id === 'rage') { if (!ch.resources.rage || has(u, 'raging')) return; ch.resources.rage--; addCond(u, 'raging', 10, ev, 1); ev.push({ type: 'toast', text: 'RAGE! +2 damage, resist physical', kind: 'cond' }); }
      if (a.id === 'actionSurge') { if (!ch.resources.actionSurge) return; ch.resources.actionSurge = 0; c.actionsLeft = (c.actionsLeft ?? 1) + 1; ev.push({ type: 'toast', text: 'Action Surge! Extra action', kind: 'cond' }); }
      if (a.id === 'inspire') { if (!ch.resources.inspiration) return; const t = a.target ? unit(s, a.target) : allies(s).find((x) => x.id !== 'hero' && alive(x)); if (!t) return; ch.resources.inspiration--; addCond(t, 'inspired', 10, ev); }
      if (a.id === 'hide') {
        if (ch.cls !== 'rogue') return;
        if (ch.level >= 2) { if (c.bonusUsed) return; c.bonusUsed = true; usesAction = false; }
        const r = d20(); const m = mod(ch.scores.dex) + profBonus(ch.level) * 2; const ok = r.kept + m >= 12;
        ev.push({ type: 'roll', label: 'Stealth (Hide)', dice: r.dice, kept: r.kept, mod: m, total: r.kept + m, dc: 12, vsLabel: 'DC', success: ok, who: 'hero' });
        if (ok) addCond(u, 'hidden', 2, ev);
      }
      if (a.id === 'breath') {
        if (!ch.resources.breath) return; ch.resources.breath = 0;
        const dc = 8 + mod(ch.scores.con) + profBonus(ch.level); const dmg = roll('2d6').total;
        ev.push({ type: 'spell', caster: 'hero', name: 'Dragon Breath', school: 'fire', targets: enemies(s).filter(alive).map((e) => e.id) });
        for (const t of enemies(s).filter(alive)) { const r = d20(); const ok = r.kept + unitSaveMod(s, t, 'dex') >= dc; applyDamage(s, t, ok ? Math.floor(dmg / 2) : dmg, 'fire', ev); }
      }
      if (a.id === 'layOnHands') { const t = a.target ? unit(s, a.target)! : u; if (!ch.resources.layOnHands) return; layOnHands(s, u, t, ev); }
      break;
    }
    case 'dodge': addCond(u, 'dodging', 1, ev); ev.push({ type: 'toast', text: 'Dodging: attacks against you have disadvantage', kind: 'cond' }); break;
    case 'flee': {
      const enc = c.encounter;
      if (!enc.flee) { ev.push({ type: 'toast', text: "There's no escape from this fight!", kind: 'bad' }); return; }
      const m = Math.max(mod(ch.scores.dex), mod(ch.scores.str)) + (ch.skills.includes('acrobatics') || ch.skills.includes('athletics') ? profBonus(ch.level) : 0);
      const r = d20(false, false, ch.race === 'halfling'); const dc = enc.fleeDc ?? 12; const ok = r.kept + m >= dc;
      ev.push({ type: 'roll', label: 'Escape', dice: r.dice, kept: r.kept, mod: m, total: r.kept + m, dc, vsLabel: 'DC', success: ok, who: 'hero' });
      if (ok) { c.over = 'fled'; dm(ev, 'flee'); for (const x of allies(s)) { const xc = charOf(s, x.id); if (xc) xc.hp = Math.max(1, x.hp); } return; }
      break;
    }
  }
  if (checkOver(s, ev)) return;
  if (usesAction) c.actionsLeft = (c.actionsLeft ?? 1) - 1;
  if ((c.actionsLeft ?? 0) <= 0) { endTurn(s, ev); advance(s, ev); }
}

export function endPlayerTurn(s: GameState, ev: FxEvent[]) { if (!isPlayerTurn(s)) return; endTurn(s, ev); advance(s, ev); }

/** Narration helpers: "the gloam slime" from "Gloam Slime 2", and a broad kind for context lines. */
export function foeName(u?: CombatantRef): string { return u ? 'the ' + u.name.replace(/ \d+$/, '').toLowerCase() : 'the enemy'; }
const KIND: Record<string, string> = {
  skeleton: 'undead', zombie: 'undead', ghoul: 'undead', barrowknight: 'undead', wight: 'undead', morvaine: 'undead', morvaineally: 'undead',
  goblin: 'goblin', goblinboss: 'goblin', hobgoblin: 'goblin', bugbear: 'goblin', kragg: 'goblin', warrengoblin: 'goblin', goblinsneak: 'goblin', snivvik: 'goblin', grizzik: 'goblin', kobold: 'goblin', wingedkobold: 'goblin',
  orc: 'orc', orcally: 'orc', warchief: 'orc', orcraider: 'orc', ghorza: 'orc',
  wolf: 'beast', worg: 'beast', direwolf: 'beast', spider: 'beast', owlbear: 'beast',
  ogre: 'giant', troll: 'giant', hillgiant: 'giant', minotaur: 'giant', minotaurally: 'giant',
  dragon: 'dragon', hag: 'fey', twigblight: 'fey', vineblight: 'fey', slime: 'ooze',
  bandit: 'outlaw', thug: 'outlaw', banditcaptain: 'outlaw', cultist: 'outlaw', fanatic: 'outlaw', silverguard: 'outlaw',
};
export function foeKind(monster?: string): string { return (monster && KIND[monster]) || 'foe'; }
