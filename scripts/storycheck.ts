// Story graph verification: static link check + randomized engine playthroughs.
import { ADVENTURES } from '../src/stories';
import type { Adventure, ClassId, Cond, Effect, GameState, RaceId, StoryNode } from '../src/engine/types';
import { CLASSES, ITEMS, MONSTERS, RACES, BACKGROUNDS, WEAPONS, ARMOR } from '../src/engine/srd';
import { COMPANIONS } from '../src/engine/companions';
import { createCharacter, assignByPriority, STANDARD_ARRAY } from '../src/engine/rules';
import { newGame, applyLevelUp } from '../src/engine/state';
import { canRedo, spendRedo } from '../src/engine/redo';
import { startAdventure, choicesFor, choose, finishCombat, currentNode, campRest } from '../src/engine/story';
import { isPlayerTurn, playerAct, enemies, allies, unit } from '../src/engine/combat';
import { knownSpells } from '../src/engine/rules';
import { itemQty } from '../src/engine/state';
import { mulberry32, setRng, resetRng } from '../src/engine/dice';
import type { FxEvent } from '../src/engine/types';

export interface StaticReport { id: string; nodes: number; endings: string[]; errors: string[]; unreachable: string[] }

function targets(n: StoryNode): string[] {
  const t: string[] = [];
  if (n.next) t.push(n.next);
  for (const c of n.choices ?? []) {
    if (c.goto) t.push(c.goto);
    if (c.check) t.push(c.check.success, c.check.fail);
  }
  if (n.combat) { t.push(n.combat.win, n.combat.lose); if (n.combat.flee) t.push(n.combat.flee); }
  return t;
}
function effectsOf(n: StoryNode): Effect[] {
  const e: Effect[] = [...(n.onEnter ?? [])];
  for (const c of n.choices ?? []) { e.push(...(c.effects ?? []), ...(c.check?.successEffects ?? []), ...(c.check?.failEffects ?? [])); }
  return e;
}
const knownItem = (id: string) => !!(ITEMS[id] || WEAPONS[id] || ARMOR[id]);

export function staticCheck(a: Adventure, artFiles?: Set<string>): StaticReport {
  const errors: string[] = [];
  const ids = new Map<string, StoryNode>();
  for (const n of a.nodes) { if (ids.has(n.id)) errors.push(`duplicate node ${n.id}`); ids.set(n.id, n); }
  if (!ids.has(a.start)) errors.push(`start node ${a.start} missing`);
  for (const n of a.nodes) {
    const t = targets(n);
    for (const x of t) if (!ids.has(x)) errors.push(`${n.id} → missing node "${x}"`);
    if (!n.ending && t.length === 0) errors.push(`dead end: ${n.id} has no exits`);
    if (n.ending && t.length) errors.push(`ending ${n.id} has exits`);
    if (n.combat) for (const m of [...n.combat.enemies, ...(n.combat.allies ?? []).map((x) => x.id)]) if (!MONSTERS[m]) errors.push(`${n.id}: unknown monster ${m}`);
    if (artFiles && n.scene && !artFiles.has(n.scene)) errors.push(`${n.id}: missing art ${n.scene}`);
    for (const e of effectsOf(n)) {
      if (e.item && !knownItem(e.item)) errors.push(`${n.id}: unknown item ${e.item}`);
      if (e.join && !COMPANIONS[e.join]) errors.push(`${n.id}: unknown companion ${e.join}`);
      if (e.approve && !COMPANIONS[e.approve.id]) errors.push(`${n.id}: unknown companion ${e.approve.id}`);
    }
    for (const b of n.banter ?? []) if (!COMPANIONS[b.who]) errors.push(`${n.id}: banter by unknown ${b.who}`);
  }
  const seen = new Set<string>([a.start]);
  const q = [a.start];
  while (q.length) { const id = q.shift()!; const n = ids.get(id); if (!n) continue; for (const t of targets(n)) if (!seen.has(t)) { seen.add(t); q.push(t); } }
  const unreachable = a.nodes.filter((n) => !seen.has(n.id)).map((n) => n.id);
  for (const u of unreachable) errors.push(`unreachable node ${u}`);
  const endings = a.nodes.filter((n) => n.ending).map((n) => n.id);
  if (endings.filter((e) => ids.get(e)!.ending!.tone !== 'defeat').length < 3) errors.push('fewer than 3 non-defeat endings');
  return { id: a.id, nodes: a.nodes.length, endings, errors, unreachable };
}

const CLS = Object.keys(CLASSES) as ClassId[];
const RCS = Object.keys(RACES) as RaceId[];
const WORLD_OPTIONS: Record<string, string[]> = {
  gloamwood: ['healed', 'wild', 'burned', 'bound'], emberhollow: ['safe', 'burned', 'fearful'], grimfang: ['peace', 'broken', 'yours', 'rampant'], stonehorn: ['allied', 'hostile'], dragon: ['ally', 'truce', 'slain', 'tribute'],
};

/** A reasonable 'average player' policy used for simulation & balance stats. */
export function autoTurn(s: GameState, ev: FxEvent[]) {
  const c = s.combat!; const h = s.hero; const u = unit(s, 'hero')!;
  const foes = enemies(s).filter((x) => !x.down && x.hp > 0);
  if (!foes.length) return;
  const target = [...foes].sort((a, b) => a.hp - b.hp)[0];
  const before = c.turn; const n0 = ev.length;
  const acted = () => !isPlayerTurn(s) || c.turn !== before || ev.length !== n0;
  if (!c.bonusUsed) {
    if (h.cls === 'barbarian' && h.resources.rage && !u.conditions.some((x) => x.id === 'raging')) playerAct(s, { kind: 'feature', id: 'rage' }, ev);
    else if (h.cls === 'fighter' && h.resources.secondWind && u.hp < u.maxHp / 2) playerAct(s, { kind: 'feature', id: 'secondWind' }, ev);
    else if (h.cls === 'rogue' && h.level >= 2) playerAct(s, { kind: 'feature', id: 'hide' }, ev);
    if (!isPlayerTurn(s)) return;
  }
  if (u.hp < u.maxHp * 0.35 && itemQty(s, 'potion') > 0) { playerAct(s, { kind: 'item', item: 'potion' }, ev); return; }
  const spells = knownSpells(h);
  const slot = (lvl: number) => { for (let i = lvl; i <= h.slots.length; i++) if ((h.slots[i - 1] ?? 0) > 0) return i; return 0; };
  const hurt = allies(s).filter((a) => a.kind !== 'monster' && (a.down || a.hp < a.maxHp * 0.35));
  const heal = spells.find((sp) => sp.kind === 'heal' && slot(sp.level));
  if (hurt.length && heal) { playerAct(s, { kind: 'cast', spell: heal.id, target: hurt[0].id, slot: slot(heal.level) }, ev); if (acted()) return; }
  const dmg = spells.filter((sp) => sp.level > 0 && ['attack', 'save', 'auto', 'control'].includes(sp.kind) && slot(sp.level)).sort((a, b) => b.level - a.level);
  const aoe = dmg.find((sp) => sp.aoe || sp.kind === 'control');
  const pick = foes.length >= 2 && aoe ? aoe : dmg[0];
  if (pick && Math.random() < 0.7) { playerAct(s, { kind: 'cast', spell: pick.id, target: target.id, slot: slot(pick.level) }, ev); if (acted()) return; }
  if (['wizard'].includes(h.cls) || (h.cls === 'cleric' && Math.random() < 0.5) || (h.cls === 'bard' && Math.random() < 0.3)) {
    const cant = spells.find((sp) => sp.level === 0);
    if (cant) { playerAct(s, { kind: 'cast', spell: cant.id, target: target.id, slot: 0 }, ev); if (acted()) return; }
  }
  const smite = h.cls === 'paladin' && (target.hp > 10) ? slot(1) : 0;
  playerAct(s, { kind: 'attack', target: target.id, reckless: h.cls === 'barbarian', smite: smite || undefined }, ev);
  if (isPlayerTurn(s) && c.turn === before && ev.length === n0) playerAct(s, { kind: 'dodge' }, ev);
}

export interface SimReport { id: string; runs: number; endingsHit: Record<string, number>; nodesHit: Set<string>; stuck: string[]; loops: number; errors: string[]; deaths: number; redos: number; fights: Record<string, { win: number; lose: number; fled: number; party: number }> }

export function simulate(a: Adventure, runs = 1500, seed = 1234, forced = 0.3): SimReport {
  const rep: SimReport = { id: a.id, runs, endingsHit: {}, nodesHit: new Set(), stuck: [], loops: 0, errors: [], deaths: 0, redos: 0, fights: {} };
  const master = mulberry32(seed);
  for (let r = 0; r < runs; r++) {
    const rng = mulberry32(Math.floor(master() * 2 ** 31));
    setRng(rng);
    try {
      const cls = CLS[Math.floor(rng() * CLS.length)], race = RCS[Math.floor(rng() * RCS.length)];
      const bg = BACKGROUNDS[Math.floor(rng() * BACKGROUNDS.length)].id;
      const mm = a.mission;
      const lvl = mm ? mm.minLevel + Math.floor(rng() * (mm.maxLevel - mm.minLevel + 1)) : 1;
      const hero = createCharacter({ name: 'Sim', race, cls, background: bg, portrait: CLASSES[cls].portrait, base: assignByPriority(STANDARD_ARRAY, cls), level: lvl });
      const s: GameState = newGame(hero, Math.floor(rng() * 60));
      for (const it of CLASSES[cls].kit) s.inventory.push({ id: it, qty: 1 });
      if (rng() < 0.5) s.inventory.push({ id: 'torch', qty: 1 });
      // randomize prior campaign state
      for (const [k, vals] of Object.entries(WORLD_OPTIONS)) if (rng() < 0.6) s.world[k] = vals[Math.floor(rng() * vals.length)];
      if (rng() < 0.3) s.flags.hag_lives = true;
      if (s.world.grimfang === 'yours') s.flags.claimed_claw = true;
      for (const c of Object.keys(COMPANIONS)) if (rng() < 0.25) { s.flags['met_' + c] = true; s.companions[c] = { id: c, approval: Math.floor(rng() * 6) - 1, inParty: false, met: true, char: createCharacter({ id: c, name: c, race: COMPANIONS[c].race, cls: COMPANIONS[c].cls, background: 'hearthborn', portrait: '', base: { ...COMPANIONS[c].base }, isCompanion: true }) }; }
      if (rng() < 0.3) s.inventory.push({ id: 'hrolvatoken', qty: 1 });
      const ev: FxEvent[] = [];
      startAdventure(s, a.id, ev);
      let steps = 0;
      while (steps++ < 600) {
        rep.nodesHit.add(s.node!);
        while (s.pendingLevels) applyLevelUp(s, rng() < 0.5 ? 'avg' : 'roll');
        const node = currentNode(s)!;
        if (s.combat) {
          const roll = rng() / forced;
          let natural = false;
          if (roll < 0.5) s.combat.over = 'win';
          else if (roll < 0.83) s.combat.over = 'lose';
          else if (roll < 1 && s.combat.encounter.flee) s.combat.over = 'fled';
          else natural = true;
          const fnode = s.node!; const psize = allies(s).length;
          let g = 0;
          while (!s.combat.over && g++ < 300) {
            if (isPlayerTurn(s)) autoTurn(s, ev);
            else break;
          }
          if (!s.combat.over) { rep.errors.push(`${a.id}: combat stalled at ${s.node}`); break; }
          if (natural) { const f = (rep.fights[fnode] ??= { win: 0, lose: 0, fled: 0, party: 0 }); f[s.combat.over]++; f.party += psize; }
          finishCombat(s, ev);
          if (s.dead) {
            if (canRedo(s)) { spendRedo(s, ev); rep.redos++; continue; }
            rep.deaths++; break;
          }
          continue;
        }
        if (node.ending) { rep.endingsHit[node.id] = (rep.endingsHit[node.id] ?? 0) + 1; break; }
        if (s.hero.hp < s.hero.maxHp / 2) campRest(s, ev);
        const ch = choicesFor(s).filter((c) => c.enabled);
        if (!ch.length) { rep.stuck.push(`${a.id}:${s.node}`); break; }
        const pick = ch[Math.floor(rng() * ch.length)];
        choose(s, pick.index, ev);
        if (!s.combat && s.hero.hp < 1) rep.errors.push(`${a.id}: hero hp < 1 outside combat at ${s.node}`);
      }
      if (steps >= 600) rep.loops++;
    } catch (e) {
      rep.errors.push(`${a.id} run ${r}: ${(e as Error).stack?.split('\n').slice(0, 3).join(' | ')}`);
    }
  }
  resetRng();
  return rep;
}

export function runAll(runs = 1500) {
  return ADVENTURES.map((a) => ({ a, st: staticCheck(a), sim: simulate(a, runs) }));
}
