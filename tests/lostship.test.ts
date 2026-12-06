import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Cond, Effect, FxEvent, GameState, StoryNode } from '../src/engine/types';
import { assignByPriority, createCharacter, STANDARD_ARRAY } from '../src/engine/rules';
import { beginCampaign, evalCond } from '../src/engine/state';
import { choicesFor, choose, enterNode, finishCombat, startAdventure } from '../src/engine/story';
import { resetRng, seedRng, setRng } from '../src/engine/dice';
import { serialize, deserialize } from '../src/engine/save';
import { COMPANIONS } from '../src/engine/companions';
import { MONSTERS } from '../src/engine/srd';
import { lostship } from '../src/stories/lostship';
import { starward, STARWARD_PLANETS } from '../src/stories/starward';
import { ADVENTURES } from '../src/stories';

afterEach(() => resetRng());

function mk(): GameState {
  return beginCampaign(createCharacter({ name: 'Arc Test', race: 'human', cls: 'fighter', background: 'soldier', portrait: '', base: assignByPriority(STANDARD_ARRAY, 'fighter') }));
}
const ev = (): FxEvent[] => [];
function labels(s: GameState) { return choicesFor(s).map((c) => `${c.enabled ? '' : '[locked] '}${c.label}`); }
/** choose the first enabled choice whose label contains `text` */
function pick(s: GameState, text: string) {
  const c = choicesFor(s).find((x) => x.enabled && x.label.includes(text));
  if (!c) throw new Error(`no enabled choice "${text}" at ${s.node}: ${labels(s).join(' | ')}`);
  choose(s, c.index, ev());
}
const win = () => setRng(() => 0.99); // every d20 is a 20
const lose = () => setRng(() => 0); // every d20 is a 1
const cnt = (s: GameState, k: string) => s.counters['a5_' + k] ?? 0;
function atGlade(s: GameState) { startAdventure(s, 'lostship', ev()); s.flags.a5_k_met = true; enterNode(s, 'a5_kestra_glade', ev()); }

describe('The Sleeping Star: Kestra is hard to recruit', () => {
  it('is registered as tale 5 with a suggested level and Kestra is a strong-but-fair companion', () => {
    expect(ADVENTURES.map((a) => a.id)).toContain('lostship');
    expect(lostship.levelHint).toBe('Lv 2–4');
    const sum = (id: string) => Object.values(COMPANIONS[id].base).reduce((a, b) => a + b, 0);
    expect(sum('kestra')).toBeGreaterThan(sum('sela'));
    expect(sum('kestra')).toBeLessThanOrEqual(80);
    expect(COMPANIONS.kestra.race).toBe('elf');
    expect(COMPANIONS.kestra.personality).toMatch(/twenty-four/);
  });
  it('without her mother\'s compass she will not even offer the trial', () => {
    const s = mk(); atGlade(s);
    s.counters.a5_respect = 5;
    const prove = choicesFor(s).find((c) => c.label.includes('prove myself'))!;
    expect(prove.enabled).toBe(false);
    pick(s, 'Come with us');
    expect(s.node).toBe('a5_kestra_refuse');
    expect(s.companions.kestra?.inParty ?? false).toBe(false);
  });
  it('returning the compass is not enough on its own: respect must be earned too', () => {
    const s = mk(); atGlade(s);
    s.inventory.push({ id: 'starcompass', qty: 1 });
    pick(s, 'Hold out her mother');
    expect(s.node).toBe('a5_kestra_compass');
    expect(cnt(s, 'respect')).toBe(2);
    expect(choicesFor(s).some((c) => c.label.includes('come with us'))).toBe(false);
    pick(s, 'right thing');
    enterNode(s, 'a5_kestra_glade', ev());
    expect(choicesFor(s).find((c) => c.label.includes('prove myself'))!.enabled).toBe(false);
  });
  it('compass + respect + passing 2 of 3 trial arrows makes her join', () => {
    const s = mk(); atGlade(s);
    s.counters.a5_respect = 1;
    s.inventory.push({ id: 'starcompass', qty: 1 });
    pick(s, 'Hold out her mother');
    pick(s, 'come with us');
    expect(s.node).toBe('a5_trial');
    pick(s, 'ready');
    win(); pick(s, 'Stand dead still');
    win(); pick(s, 'stem of one pod');
    lose(); pick(s, 'Listen to what');
    expect(cnt(s, 'trial_pts')).toBe(2);
    pick(s, 'Wait for her answer');
    expect(s.node).toBe('a5_kestra_joins');
    expect(s.companions.kestra.inParty).toBe(true);
  });
  it('failing the trial loses her for good this tale', () => {
    const s = mk(); atGlade(s);
    s.counters.a5_respect = 3; s.flags.a5_k_returned = true;
    pick(s, 'prove myself');
    pick(s, 'ready');
    lose(); pick(s, 'Stand dead still');
    lose(); pick(s, 'stem of one pod');
    win(); pick(s, 'Listen to what');
    pick(s, 'Wait for her answer');
    expect(s.node).toBe('a5_kestra_fail');
    expect(s.flags.a5_kestra_gone).toBe(true);
    pick(s, 'Continue');
    expect(s.node).toBe('a5_hush_crossing');
    expect(labels(s).some((l) => l.includes('Kestra\'s glade'))).toBe(false);
  });
  it('keeping the compass, or too much scorn, also loses her', () => {
    const a = mk(); atGlade(a);
    a.inventory.push({ id: 'starcompass', qty: 1 });
    pick(a, 'I\'m keeping it');
    expect(a.flags.a5_kestra_gone).toBe(true);
    const b = mk(); atGlade(b);
    b.counters.a5_scorn = 3; b.counters.a5_respect = 9; b.flags.a5_k_returned = true;
    expect(choicesFor(b).filter((c) => c.enabled).map((c) => c.label)).not.toContain('"Let me prove myself. Whatever test you want."');
    pick(b, 'arrow nocked');
    expect(b.flags.a5_kestra_gone).toBe(true);
  });
});

function toLaunch(s: GameState, c: Record<string, number>, kestra = false) {
  startAdventure(s, 'lostship', ev());
  for (const [k, v] of Object.entries(c)) s.counters['a5_' + k] = v;
  s.flags.a5_kragg_dead = true;
  if (kestra) { s.flags.a5_kestra_joined = true; enterNode(s, 'a5_kestra_joins', ev()); }
  s.flags.a5_crew_mags = true;
  enterNode(s, 'a5_launch', ev());
}

describe('The Sleeping Star: the ship you leave with is saved', () => {
  it('a strong launch with Kestra gives the triumph ending and records supplies and crew', () => {
    const s = mk();
    toLaunch(s, { power: 2, hull: 3, food: 3, parts: 2, potions: 2, cargo: 30 }, true);
    pick(s, 'Pull the lever');
    expect(s.node).toBe('a5_end_triumph');
    expect(s.ship).toMatchObject({ name: 'the Lantern', status: 'launched', hull: 3, power: 2, supplies: { food: 3, parts: 2, potions: 2, gold: 30 } });
    expect(s.ship!.crew).toContain('Kestra Thornvale');
    expect(s.ship!.crew.some((c) => c.startsWith('Mags'))).toBe(true);
    expect(s.ship!.companions).toEqual(['kestra']);
    const back = deserialize(serialize(s))!;
    expect(back.ship).toEqual(s.ship);
    expect(evalCond(back, starward.requires!.if)).toBe(true);
  });
  it('different supplies give different departures', () => {
    const good = mk(); toLaunch(good, { power: 2, hull: 2, food: 0 });
    pick(good, 'Pull the lever'); expect(good.node).toBe('a5_end_good');
    const embers = mk(); toLaunch(embers, { power: 1, hull: 1 });
    pick(embers, 'Pull the lever'); expect(embers.node).toBe('a5_end_embers');
    expect(embers.ship!.power).toBe(1);
    const ashes = mk(); toLaunch(ashes, { power: 2, hull: 0 });
    pick(ashes, 'Pull the lever'); expect(ashes.node).toBe('a5_end_ashes');
    expect(ashes.ship!.status).toBe('lost');
  });
  it('a dead heart-engine strands you: nothing aboard, and Starward stays locked', () => {
    const s = mk(); toLaunch(s, { power: 0, hull: 4, food: 5 });
    pick(s, 'Pull the lever');
    expect(s.node).toBe('a5_end_stranded');
    expect(s.ship).toMatchObject({ status: 'stranded', supplies: { food: 0, parts: 0, potions: 0, gold: 0 }, crew: [] });
    expect(evalCond(s, starward.requires!.if)).toBe(false);
  });
  it('a later replay that ends stranded replaces an earlier launched ship', () => {
    const s = mk(); toLaunch(s, { power: 2, hull: 3 });
    pick(s, 'Pull the lever'); expect(s.ship!.status).toBe('launched');
    toLaunch(s, { power: 0 }); pick(s, 'Pull the lever');
    expect(s.ship!.status).toBe('stranded');
  });
  it('Kestra can fall holding the door, and never rejoins', () => {
    const s = mk(); toLaunch(s, { power: 2, hull: 3 }, true);
    delete s.flags.a5_kragg_dead; s.flags.a5_kragg_hunting = true;
    enterNode(s, 'a5_launch', ev());
    pick(s, 'war-horns');
    pick(s, 'Kestra steps into the hatchway');
    lose(); pick(s, 'Get the engine going');
    expect(s.node).toBe('a5_end_kestra');
    expect(s.companions.kestra.inParty).toBe(false);
    expect(s.companions.kestra.left).toBe(true);
    expect(s.ship!.crew).not.toContain('Kestra Thornvale');
    expect(s.ship!.status).toBe('launched');
  });
});

describe('The Sleeping Star: you can fail or die', () => {
  it('losing the goblin pit-fight is a defeat ending', () => {
    const lose = lostship.nodes.find((n) => n.id === 'a5_cage_wait')!.combat!.lose;
    const end = lostship.nodes.find((n) => n.id === lose)!;
    expect(end.ending?.tone).toBe('defeat');
  });
  it('dying against Kragg is permadeath (unless a Redo is spent)', () => {
    const s = mk(); seedRng(3);
    startAdventure(s, 'lostship', ev());
    enterNode(s, 'a5_kragg_fight', ev());
    expect(s.combat).toBeTruthy();
    const c = s.combat!; const hu = c.units.find((u) => u.id === 'hero')!;
    hu.down = true; hu.hp = 0; s.hero.hp = 0; c.over = 'lose';
    lose(); finishCombat(s, ev());
    expect(s.dead).toBeTruthy();
    expect(s.dead!.tale).toMatch(/Sleeping Star/);
  });
  it('has bad endings: lost in the woods, captured, stranded, ship lost, empty-handed, companion dies', () => {
    const tones = Object.fromEntries(lostship.nodes.filter((n) => n.ending).map((n) => [n.id, n.ending!.tone]));
    expect(tones).toMatchObject({ a5_end_lost: 'dark', a5_end_captured: 'defeat', a5_end_stranded: 'dark', a5_end_ashes: 'dark', a5_end_empty: 'dark', a5_end_kestra: 'bitter', a5_end_triumph: 'triumph', a5_end_good: 'good', a5_end_embers: 'bitter' });
  });
  it('the new monsters each have their own art', () => {
    expect(new Set([MONSTERS.hobgoblin.art, MONSTERS.kragg.art, MONSTERS.hullwarden.art]).size).toBe(3);
  });
});

// ---------- Starward ----------
function condRefs(x: unknown, out: string[] = []): string[] {
  if (Array.isArray(x)) x.forEach((y) => condRefs(y, out));
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { if (typeof v === 'string' && ['flag', 'notFlag', 'set', 'key', 'goto', 'next', 'success', 'fail'].includes(k)) out.push(v); condRefs(v, out); }
  return out;
}

describe('Starward: worlds in any order, no scaling', () => {
  it('is locked until the Lantern is launched, and shows suggested levels', () => {
    const s = mk();
    expect(evalCond(s, starward.requires!.if)).toBe(false);
    expect(STARWARD_PLANETS.map((p) => p.levelHint)).toEqual(['Lv 3–4', 'Lv 5–6', 'Lv 7–8', 'Lv 9–10']);
    s.ship = { name: 'the Lantern', status: 'launched', outcome: '', hull: 3, power: 2, supplies: { food: 1, parts: 1, potions: 1, gold: 0 }, crew: [], companions: [], at: 0 };
    expect(evalCond(s, starward.requires!.if)).toBe(true);
    startAdventure(s, 'starward', ev());
    pick(s, 'Continue');
    for (const p of STARWARD_PLANETS) expect(labels(s).some((l) => l.includes(p.name) && l.includes(p.levelHint))).toBe(true);
  });
  it('no world\'s nodes read or write another world\'s state', () => {
    for (const p of STARWARD_PLANETS) {
      const mine = starward.nodes.filter((n) => n.id.startsWith(`a6_${p.id}`));
      expect(mine.length).toBe(8);
      const refs = condRefs(mine);
      for (const other of STARWARD_PLANETS.filter((o) => o.id !== p.id)) expect(refs.filter((r) => r.includes(other.id)), `${p.id} refs ${other.id}`).toEqual([]);
      for (const n of mine) expect(n.combat, n.id).toBeUndefined();
    }
  });
  it('each world plays the same whatever order you visit them in', () => {
    const walk = (order: string[]) => {
      const s = mk(); s.ship = { name: 'the Lantern', status: 'launched', outcome: '', hull: 3, power: 2, supplies: { food: 1, parts: 1, potions: 1, gold: 0 }, crew: [], companions: [], at: 0 };
      const seen: Record<string, string[]> = {};
      for (const id of order) {
        startAdventure(s, 'starward', ev());
        pick(s, 'Continue');
        const p = STARWARD_PLANETS.find((x) => x.id === id)!;
        pick(s, `Set a course for ${p.name}`);
        const trail = [s.node!, ...labels(s)];
        choose(s, choicesFor(s)[0].index, ev()); trail.push(s.node!, ...labels(s));
        choose(s, choicesFor(s)[0].index, ev()); trail.push(s.node!);
        choose(s, choicesFor(s)[0].index, ev()); trail.push(s.node!);
        expect(s.node).toBe(`a6_${id}_tbc`);
        seen[id] = trail;
      }
      return seen;
    };
    const a = walk(['veridane', 'korrath', 'ember', 'hollowmere']);
    const b = walk(['hollowmere', 'ember', 'korrath', 'veridane']);
    for (const p of STARWARD_PLANETS) expect(b[p.id]).toEqual(a[p.id]);
  });
  it('world endings are cliffhangers: no Redo farming', () => {
    const s = mk(); s.redo = 1;
    s.ship = { name: 'the Lantern', status: 'launched', outcome: '', hull: 3, power: 2, supplies: { food: 1, parts: 1, potions: 1, gold: 0 }, crew: [], companions: [], at: 0 };
    startAdventure(s, 'starward', ev());
    enterNode(s, 'a6_veridane_tbc', ev());
    expect(s.redo).toBe(1);
    expect(starward.nodes.filter((n) => n.ending).every((n) => n.ending!.cliffhanger)).toBe(true);
  });
});

describe('Lyra stays in-world in the new tales', () => {
  const src = readFileSync(join(__dirname, 'lyra.test.ts'), 'utf8');
  const m = src.match(/export const BANNED = \/(.+)\/i;/)!;
  const BANNED = new RegExp(m[1], 'i');
  const lines = (nodes: StoryNode[]) => nodes.flatMap((n) => [...(n.onEnter ?? []), ...(n.choices ?? []).flatMap((c) => c.effects ?? [])]).filter((e: Effect) => e.lyra).map((e) => e.lyra!);
  it('scripted Lyra lines contain no fourth-wall words', () => {
    const all = [...lines(lostship.nodes), ...lines(starward.nodes)];
    expect(all.length).toBeGreaterThan(8);
    expect(all.filter((l) => BANNED.test(l))).toEqual([]);
  });
});

// keep the Cond import used for type-checking helper signatures
export type _C = Cond;
