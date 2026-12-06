import type { Adventure, Choice, FxEvent, GameState, StoryNode } from './types';
import { ABILITY_NAME, SKILL_NAME } from './srd';
import { abilityCheckMod, check, longRest, saveMod, skillMod } from './rules';
import { applyEffects, dm, ensureLevel, evalCond, hasItem, log, party, setAdvLevelResolver, setClockResolver, stats } from './state';
import { startCombat } from './combat';
import { COMPANIONS } from './companions';
import { ADVENTURES, MISSIONS } from '../stories';
import { rand, d20 } from './dice';
import { setDmScene } from '../dm/dm';
import { clearRedoPoint, grantRedo, killHero, markRedoPoint } from './redo';
import { shipSummary } from './ship';

const extra = new Map<string, Adventure>();
/** Register extra adventures (missions) so the story engine can run them. */
export function registerAdventures(list: Adventure[]) { for (const a of list) { extra.set(a.id, a); nodeCache.delete(a.id); } }
export function adventure(id: string): Adventure { const a = ADVENTURES.find((x) => x.id === id) ?? MISSIONS.find((x) => x.id === id) ?? extra.get(id); if (!a) throw new Error('No adventure ' + id); return a; }
export function hasAdventure(id: string) { return !!(ADVENTURES.find((x) => x.id === id) ?? MISSIONS.find((x) => x.id === id) ?? extra.get(id)); }
setAdvLevelResolver((s) => (s.adventure && hasAdventure(s.adventure) ? (adventure(s.adventure).mission?.minLevel ?? adventure(s.adventure).minLevel) : s.hero.level));
setClockResolver((s) => (s.adventure && hasAdventure(s.adventure) ? adventure(s.adventure).clock : undefined));
const nodeCache = new Map<string, Map<string, StoryNode>>();
export function getNode(advId: string, nodeId: string): StoryNode {
  let m = nodeCache.get(advId);
  if (!m) { m = new Map(adventure(advId).nodes.map((n) => [n.id, n])); nodeCache.set(advId, m); }
  const n = m.get(nodeId); if (!n) throw new Error(`Missing node ${advId}/${nodeId}`);
  return n;
}
export function currentNode(s: GameState): StoryNode | undefined { return s.adventure && s.node ? getNode(s.adventure, s.node) : undefined; }

export function fill(s: GameState, t: string): string {
  if (t.includes('{ship}')) t = t.replace(/\{ship\}/g, shipSummary(s));
  return t.replace(/\{name\}/g, s.hero.name).replace(/\{class\}/g, s.hero.cls).replace(/\{race\}/g, s.hero.race);
}
export function nodeText(s: GameState, n: StoryNode): string[] {
  const out = [...n.text];
  for (const v of n.variants ?? []) if (evalCond(s, v.if)) out.push(v.text);
  return out.map((t) => fill(s, t));
}

export function startAdventure(s: GameState, advId: string, ev: FxEvent[]) {
  const a = adventure(advId);
  s.adventure = advId;
  // clear visited flags for this adventure (replay)
  for (const k of Object.keys(s.visited)) if (k.startsWith(advId + ':')) delete s.visited[k];
  if (a.kind !== 'mission') ensureLevel(s, a.minLevel, ev);
  if (a.resetPrefix) {
    for (const k of Object.keys(s.flags)) if (k.startsWith(a.resetPrefix)) delete s.flags[k];
    for (const k of Object.keys(s.counters)) if (k.startsWith(a.resetPrefix)) delete s.counters[k];
  }
  if (a.clock) s.counters[a.clock.key] = 1;
  clearRedoPoint(s); s.dead = undefined;
  s.counters.advStartLevel = s.hero.level;
  s.counters.conseqStart = s.consequences.length;
  for (const ch of party(s)) longRest(ch);
  s.counters['rests_' + advId] = 0;
  log(s, `— ${a.title} —`, 'system');
  setDmScene(sceneTags(s, getNode(a.id, a.start)), { name: s.hero.name.split(' ')[0] });
  dm(ev, 'adventureStart');
  enterNode(s, a.start, ev);
}

export function sceneTags(s: GameState, n?: StoryNode): string[] {
  const a = s.adventure && hasAdventure(s.adventure) ? adventure(s.adventure) : undefined;
  return [a?.id.replace(/_\d+$/, ''), a?.kind === 'mission' ? 'mission' : a ? 'tale' : undefined, n?.scene].filter((t): t is string => !!t);
}
export function enterNode(s: GameState, id: string, ev: FxEvent[]) {
  const n = getNode(s.adventure!, id);
  setDmScene(sceneTags(s, n), { name: s.hero.name.split(' ')[0] });
  s.node = id;
  const key = `${s.adventure}:${id}`;
  const first = !s.visited[key];
  s.visited[key] = true;
  if (n.title) log(s, n.title, 'system');
  log(s, nodeText(s, n).join(' '), 'story');
  if (first) applyEffects(s, n.onEnter, ev);
  for (const b of n.banter ?? []) {
    if (s.companions[b.who]?.inParty && evalCond(s, b.if)) ev.push({ type: 'banter', who: b.who, text: fill(s, b.text) });
  }
  if (n.ending && n.ending.cliffhanger) {
    s.completed[s.adventure!] = n.ending.id;
    dm(ev, 'endingGood');
  } else if (n.ending) {
    s.completed[s.adventure!] = n.ending.id;
    const st = stats(s); const eid = `${s.adventure}:${n.ending.id}`;
    const a = adventure(s.adventure!);
    const good = n.ending.tone === 'triumph' || n.ending.tone === 'good';
    if (a.kind === 'mission') {
      if (good) {
        st.missions += 1; st.missionsDone[a.id] = (st.missionsDone[a.id] ?? 0) + 1;
        if (st.missions % 3 === 0) grantRedo(s, ev, 'Guild favour (every 3rd mission)');
      }
    } else {
      st.tales += 1; if (!st.endings.includes(eid)) st.endings.push(eid);
      if (good) grantRedo(s, ev, 'A tale well told');
    }
    const cat = n.ending.tone === 'defeat' ? 'death' : n.ending.tone === 'dark' ? 'endingDark' : n.ending.tone === 'bitter' ? 'endingBitter' : 'endingGood';
    dm(ev, cat);
  }
  if (n.combat) startCombat(s, n.combat, id, ev);
}

export interface ChoiceView { choice: Choice; index: number; enabled: boolean; label: string; tag?: string; hint?: string }
export function choicesFor(s: GameState): ChoiceView[] {
  const n = currentNode(s); if (!n || s.combat) return [];
  const list = n.choices ?? (n.next ? [{ text: 'Continue', goto: n.next }] : []);
  const out: ChoiceView[] = [];
  list.forEach((c, i) => {
    const ok = evalCond(s, c.if);
    if (!ok && !c.lockedHint) return;
    out.push({ choice: c, index: i, enabled: ok, label: fill(s, c.text), tag: c.tag ?? checkTag(s, c), hint: ok ? undefined : c.lockedHint });
  });
  return out;
}

export function checkTag(s: GameState, c: Choice): string | undefined {
  if (!c.check) return undefined;
  const k = c.check;
  const name = k.skill ? SKILL_NAME[k.skill] : k.save ? `${ABILITY_NAME[k.save]} save` : ABILITY_NAME[k.ability!];
  const m = checkMod(s, c);
  return `${name} ${m >= 0 ? '+' : ''}${m} · DC ${k.dc}`;
}
function checkMod(s: GameState, c: Choice) {
  const k = c.check!;
  return k.skill ? skillMod(s.hero, k.skill) : k.save ? saveMod(s.hero, k.save) : abilityCheckMod(s.hero, k.ability!);
}

export function choose(s: GameState, index: number, ev: FxEvent[]) {
  const n = currentNode(s)!;
  const list = n.choices ?? (n.next ? [{ text: 'Continue', goto: n.next }] : []);
  const c = list[index];
  if (!c || !evalCond(s, c.if)) return;
  markRedoPoint(s, `before “${fill(s, c.text)}”`);
  log(s, `▸ ${fill(s, c.text)}`, 'party');
  applyEffects(s, c.effects, ev);
  let goto = c.goto;
  if (c.check) {
    const k = c.check;
    const adv = !!k.adv && evalCond(s, k.adv);
    const dis = !!k.dis && evalCond(s, k.dis);
    const bootsAdv = k.skill === 'stealth' && hasItem(s, 'elvenboots');
    const m = checkMod(s, c);
    const r = check(m, k.dc, adv || bootsAdv, dis, s.hero.race === 'halfling');
    const notes: string[] = [];
    if (adv && k.advNote) notes.push(fill(s, k.advNote));
    if (bootsAdv) notes.push('Boots of Elvenkind');
    if (dis && k.disNote) notes.push(fill(s, k.disNote));
    if (r.d.rerolledOne) notes.push('Lucky! rerolled a 1');
    const label = k.skill ? SKILL_NAME[k.skill] : k.save ? `${ABILITY_NAME[k.save]} save` : `${ABILITY_NAME[k.ability!]} check`;
    ev.push({ type: 'roll', label, dice: r.d.dice, kept: r.d.kept, mod: m, total: r.total, dc: k.dc, vsLabel: 'DC', success: r.success, crit: r.crit, fumble: r.fumble, adv: r.d.adv, notes, who: 'hero' });
    log(s, `${label}: ${r.d.kept}${m >= 0 ? '+' : ''}${m} = ${r.total} vs DC ${k.dc} → ${r.success ? 'success' : 'fail'}`, 'roll');
    const ctag = [k.skill ?? (k.save ? 'save_' + k.save : k.ability)];
    if (r.crit) dm(ev, 'crit', {}, { tags: ctag });
    else if (r.fumble) { dm(ev, 'fumble', {}, { tags: ctag }); dm(ev, 'fumbleSave'); }
    else if (c.clever && r.success) dm(ev, 'clever', {}, { tags: ctag });
    else if (rand() < 0.55) dm(ev, r.success ? 'checkSuccess' : 'checkFail', {}, { tags: ctag });
    applyEffects(s, r.success ? k.successEffects : k.failEffects, ev);
    goto = r.success ? k.success : k.fail;
  } else if (c.clever) dm(ev, 'clever');
  else if (list.length > 1 && rand() < 0.18) dm(ev, 'choice');
  if (goto) enterNode(s, goto, ev);
}

/** Called by the UI once combat events have been shown. */
export function finishCombat(s: GameState, ev: FxEvent[]) {
  const c = s.combat; if (!c || !c.over) return;
  const enc = c.encounter;
  const heroUnit = c.units.find((u) => u.id === 'hero');
  const dying = c.over === 'lose' && (s.hero.deathSaves.f >= 3 || (!!heroUnit?.down && !heroUnit.conditions.some((x) => x.id === 'stable')));
  if (dying && !fateRolls(s, ev)) {
    const foes = c.units.filter((u) => u.side === 'enemy' && u.hp > 0).map((u) => u.name.replace(/ \d+$/, ''));
    const by = foes.length ? [...new Set(foes)].join(', ') : 'wounds';
    const a = adventure(s.adventure!); const n = getNode(s.adventure!, c.nodeId);
    s.combat = undefined;
    killHero(s, { cause: `Slain by ${by}`, place: n.title ?? a.title, tale: a.title, taleId: a.id, node: c.nodeId, mission: a.kind === 'mission' }, ev);
    return;
  }
  s.combat = undefined;
  for (const ch of party(s)) { ch.hp = Math.max(1, ch.hp); ch.conditions = []; }
  if (c.over === 'win') {
    // catch your breath: a quarter of max HP back after a victory
    for (const ch of party(s)) { const b = ch.hp; ch.hp = Math.min(ch.maxHp, ch.hp + Math.ceil(ch.maxHp / 4)); if (ch.hp > b) ev.push({ type: 'heal', target: ch.id, amount: ch.hp - b, hpAfter: ch.hp }); }
  }
  if (c.over === 'win') { stats(s).foes += c.units.filter((u) => u.side === 'enemy').length; enterNode(s, enc.win, ev); }
  else if (c.over === 'fled') enterNode(s, enc.flee ?? enc.lose, ev);
  else { s.hero.hp = 1; enterNode(s, enc.lose, ev); }
}

/**
 * The party fell while the hero was dying: nobody is left to help, so the hero rolls the
 * remaining death saves alone (SRD rules). Returns true if they live (stable / nat 20).
 */
export function fateRolls(s: GameState, ev: FxEvent[]): boolean {
  const ds = s.hero.deathSaves;
  let guard = 0;
  while (ds.f < 3 && ds.s < 3 && guard++ < 10) {
    const r = d20(false, false, s.hero.race === 'halfling');
    if (r.kept === 20) { ds.s = 3; ev.push({ type: 'roll', label: 'Death Save: a miracle!', dice: r.dice, kept: 20, mod: 0, total: 20, dc: 10, success: true, crit: true, who: 'hero' }); break; }
    if (r.kept === 1) ds.f += 2; else if (r.kept >= 10) ds.s += 1; else ds.f += 1;
    ev.push({ type: 'roll', label: `Death Save, alone (✔${ds.s} ✖${Math.min(3, ds.f)})`, dice: r.dice, kept: r.kept, mod: 0, total: r.kept, dc: 10, success: r.kept >= 10, fumble: r.kept === 1, who: 'hero' });
  }
  const lived = ds.f < 3;
  log(s, lived ? 'Left for dead, you cling to life.' : 'The last death save fails.', 'roll');
  if (lived) { s.hero.deathSaves = { s: 0, f: 0 }; ev.push({ type: 'toast', text: '💓 You cling to life', kind: 'party' }); }
  return lived;
}

export const RESTS_PER_ADVENTURE = 2;
export function restsLeft(s: GameState): number { return s.adventure ? RESTS_PER_ADVENTURE - (s.counters['rests_' + s.adventure] ?? 0) : 0; }
/** Player-initiated short rest (limited per adventure; not allowed in combat or at endings). */
export function campRest(s: GameState, ev: FxEvent[]): boolean {
  const n = currentNode(s);
  if (s.combat || !n || n.ending || restsLeft(s) <= 0) return false;
  s.counters['rests_' + s.adventure] = (s.counters['rests_' + s.adventure] ?? 0) + 1;
  applyEffects(s, [{ rest: 'short' }], ev);
  dm(ev, 'rest');
  return true;
}

export function companionsSummary(s: GameState): string[] {
  return Object.values(s.companions).filter((c) => c.met).map((c) => {
    const d = COMPANIONS[c.id];
    const mood = c.left ? 'left you' : c.approval >= 5 ? 'devoted' : c.approval >= 2 ? 'friendly' : c.approval <= -2 ? 'wary' : 'neutral';
    return `${d.name}: ${mood}${c.inParty ? ' (in party)' : ''}`;
  });
}
