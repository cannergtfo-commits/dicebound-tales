import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import lyra from '../src/dm/persona.lyra.json';
import { ADVENTURES, MISSIONS } from '../src/stories';
import type { Effect, StoryNode } from '../src/engine/types';
import { dismissWhisper, FADE_IN_MS, FADE_OUT_MS, FADE_OUT_REDUCED_MS, getWhisperState, holdFor, MAX_HOLD_MS, MAX_PENDING, MIN_HOLD_MS, resetWhispers, setReducedMotion, whisper, whisperHistory } from '../src/dm/whisper';
import { dmLine, setDmScene } from '../src/dm/dm';
import { seedRng, resetRng } from '../src/engine/dice';

/** Words that break the fourth wall: dice/mechanics/UI/saves/"the player"/"the game". */
export const BANNED = /\b(roll(s|ed|ing)?|re-?roll|dice|die roll|d4|d6|d8|d10|d12|d20|nat(ural)?\s*(1|20|one|twenty)|crit(s|ical)?|button(s)?|tap(ped)?|click(ed)?|screen|menu|sav(e|ed|es|ing)|saving throw|player(s)?|gam(e|es|ing)|ui|stat(s)?|hp|hit points|xp|level(s|ed)?(\s*up)?|inventory|initiative|redo|options?|dm|dungeon master|character sheet|log this|hearth|reload|checkpoint|respawn|achievement|unlock(ed)?|npc|turn order|modifier|bonus|dc)\b/i;

function storyLyraLines(): string[] {
  const out: string[] = [];
  const eff = (list?: Effect[]) => { for (const e of list ?? []) if (e.lyra) out.push(e.lyra); };
  for (const a of [...ADVENTURES, ...MISSIONS]) for (const n of a.nodes as StoryNode[]) {
    eff(n.onEnter);
    for (const c of n.choices ?? []) { eff(c.effects); eff(c.check?.successEffects); eff(c.check?.failEffects); }
  }
  return out;
}

describe('Lyra stays in the story (no meta words)', () => {
  const lines = (lyra as { lines: Record<string, { text: string }[]> }).lines;
  it('persona lines contain no fourth-wall words', () => {
    const bad = Object.entries(lines).flatMap(([cat, ls]) => ls.filter((l) => BANNED.test(l.text)).map((l) => `${cat}: ${l.text} [${l.text.match(BANNED)![0]}]`));
    expect(bad).toEqual([]);
  });
  it('scripted story asides contain no fourth-wall words', () => {
    const all = storyLyraLines();
    expect(all.length).toBeGreaterThan(5);
    expect(all.filter((t) => BANNED.test(t))).toEqual([]);
  });
  it('the lint actually catches meta lines', () => {
    for (const t of ['nice roll!', 'the dice love you', 'NATURAL TWENTY', 'press the button', 'save your game', 'the player chose', 'low HP', 'LEVEL UP', 'roll initiative', 'use a redo', 'Hearth, log this'])
      expect(BANNED.test(t), t).toBe(true);
    for (const t of ['the blade slips past his guard', 'rain on the white stone', 'the dead lie still']) expect(BANNED.test(t), t).toBe(false);
  });
  it('every category used by the engine has lines, and context variants have a base', () => {
    for (const k of ['greeting', 'adventureStart', 'checkSuccess', 'checkFail', 'checkCrit', 'checkFumble', 'combatStart', 'playerHit', 'playerMiss', 'crit', 'fumble', 'lowHp', 'victory', 'heroDeath', 'redoUsed', 'redoDeath', 'shop', 'missionStart'])
      expect(lines[k]?.length ?? 0, k).toBeGreaterThan(0);
    for (const k of Object.keys(lines)) if (k.includes('@')) expect(lines[k.split('@')[0]], k).toBeTruthy();
  });
  it('context-aware lines are chosen for the current place and event', () => {
    seedRng(1);
    setDmScene(['ilsavel', 'tale'], { name: 'Seren' });
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) seen.add(dmLine('adventureStart')!.text);
    expect([...seen].some((t) => /Ilsavel|Moonfall/.test(t))).toBe(true);
    const undead = new Set<string>(); for (let i = 0; i < 40; i++) undead.add(dmLine('combatStart', { foe: 'the skeleton' }, ['undead'])!.text);
    expect([...undead].some((t) => /dead|bones/.test(t))).toBe(true);
    // lines needing a value we don't have are skipped, never shown with a hole
    setDmScene([], {});
    for (let i = 0; i < 30; i++) expect(dmLine('lowHp')!.text).not.toMatch(/\{|\}/);
    resetRng();
  });
});

describe('Lyra asides fade on their own', () => {
  beforeEach(() => { vi.useFakeTimers(); resetWhispers(); setReducedMotion(false); });
  afterEach(() => { resetWhispers(); vi.useRealTimers(); });

  it('hold time scales with length and stays within 3-5 s', () => {
    expect(holdFor('hi')).toBe(MIN_HOLD_MS);
    expect(holdFor('x'.repeat(500))).toBe(MAX_HOLD_MS);
    const mid = holdFor('x'.repeat(40));
    expect(mid).toBeGreaterThanOrEqual(MIN_HOLD_MS); expect(mid).toBeLessThanOrEqual(MAX_HOLD_MS);
    expect(holdFor('x'.repeat(80))).toBeGreaterThan(holdFor('x'.repeat(30)));
  });
  it('appears, lingers, dissolves, then disappears', () => {
    const text = 'rain hisses on the white stone.';
    whisper(text, 'smug');
    expect(getWhisperState().current?.phase).toBe('in');
    vi.advanceTimersByTime(FADE_IN_MS + holdFor(text) - 1);
    expect(getWhisperState().current?.phase).toBe('in');
    vi.advanceTimersByTime(1);
    expect(getWhisperState().current?.phase).toBe('out');
    vi.advanceTimersByTime(FADE_OUT_MS);
    expect(getWhisperState().current).toBeNull();
  });
  it('queues instead of stacking, keeps at most a short backlog, plays in order', () => {
    whisper('one', 'smug'); whisper('two', 'smug'); whisper('three', 'smug'); whisper('four', 'smug');
    expect(getWhisperState().current?.text).toBe('one');
    expect(getWhisperState().pending).toBe(MAX_PENDING);
    const shown: string[] = [];
    for (let i = 0; i < 3; i++) { shown.push(getWhisperState().current!.text); vi.advanceTimersByTime(FADE_IN_MS + MAX_HOLD_MS + FADE_OUT_MS); }
    expect(shown).toEqual(['one', 'three', 'four']); // 'two' was the stalest and got dropped
    expect(getWhisperState().current).toBeNull();
  });
  it('tap dismisses early; duplicates are ignored; urgent lines jump the queue', () => {
    whisper('a', 'smug'); whisper('a', 'smug');
    expect(getWhisperState().pending).toBe(0);
    dismissWhisper();
    expect(getWhisperState().current?.phase).toBe('out');
    vi.advanceTimersByTime(FADE_OUT_MS);
    expect(getWhisperState().current).toBeNull();
    whisper('b', 'smug'); whisper('c', 'smug');
    whisper('the candle goes out.', 'sincere', { urgent: true });
    expect(getWhisperState().current?.text).toBe('the candle goes out.');
    expect(getWhisperState().pending).toBe(0);
    expect(whisperHistory().map((h) => h.text)).toContain('b');
  });
  it('reduced motion uses a short plain fade', () => {
    setReducedMotion(true);
    whisper('x', 'smug'); dismissWhisper();
    vi.advanceTimersByTime(FADE_OUT_REDUCED_MS);
    expect(getWhisperState().current).toBeNull();
  });
});
