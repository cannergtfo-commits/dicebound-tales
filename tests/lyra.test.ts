import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import lyra from '../src/dm/persona.lyra.json';
import { dismissWhisper, FADE_IN_MS, FADE_OUT_MS, FADE_OUT_REDUCED_MS, getWhisperState, holdFor, MAX_HOLD_MS, MAX_PENDING, MIN_HOLD_MS, resetWhispers, setReducedMotion, whisper, whisperHistory } from '../src/dm/whisper';
import { dmLine, setDmScene } from '../src/dm/dm';
import { seedRng, resetRng } from '../src/engine/dice';

/** Words that break the fourth wall: dice/mechanics/UI/saves/"the player"/"the game". */
export const BANNED = /\b(roll(s|ed|ing)?|re-?roll|dice|die roll|d4|d6|d8|d10|d12|d20|nat(ural)?\s*(1|20|one|twenty)|crit(s|ical)?|button(s)?|tap(ped)?|click(ed)?|screen|menu|sav(e|ed|es|ing)|saving throw|player(s)?|gam(e|es|ing)|ui|stat(s)?|hp|hit points|xp|level(s|ed)?(\s*up)?|inventory|initiative|redo|options?|dm|dungeon master|character sheet|log this|hearth|reload|checkpoint|respawn|achievement|unlock(ed)?|npc|turn order|modifier|bonus|dc)\b/i;

describe('in-story Lyra lines (combat start + stealth) stay free of meta words', () => {
  const lines = (lyra as { lines: Record<string, { text: string }[]> }).lines;
  // Only these categories were rewritten to be diegetic; the rest keep Lyra's original playful meta voice by design.
  const linted = Object.keys(lines).filter((k) => k === 'combatStart' || k.startsWith('combatStart@') || k === 'checkSuccess@stealth');
  it('lints the right categories', () => {
    expect(linted).toContain('combatStart');
    expect(linted).toContain('checkSuccess@stealth');
    expect(linted.length).toBeGreaterThan(5);
  });
  it('combat-start and stealth-success lines contain no fourth-wall words', () => {
    const bad = linted.flatMap((cat) => lines[cat].filter((l) => BANNED.test(l.text)).map((l) => `${cat}: ${l.text} [${l.text.match(BANNED)![0]}]`));
    expect(bad).toEqual([]);
  });
  it('the lint actually catches meta lines', () => {
    for (const t of ['nice roll!', 'the dice love you', 'NATURAL TWENTY', 'press the button', 'save your game', 'the player chose', 'low HP', 'LEVEL UP', 'roll initiative', 'use a redo', 'Hearth, log this'])
      expect(BANNED.test(t), t).toBe(true);
    for (const t of ['the blade slips past his guard', 'rain on the white stone', 'the dead lie still']) expect(BANNED.test(t), t).toBe(false);
  });
  it('every category used by the engine has lines, and context variants have a base', () => {
    for (const k of ['greeting', 'adventureStart', 'checkSuccess', 'checkFail', 'combatStart', 'playerHit', 'playerMiss', 'crit', 'fumble', 'fumbleSave', 'lowHp', 'victory', 'heroDeath', 'redoUsed', 'redoDeath', 'shop', 'missionStart'])
      expect(lines[k]?.length ?? 0, k).toBeGreaterThan(0);
    for (const k of Object.keys(lines)) if (k.includes('@')) expect(lines[k.split('@')[0]], k).toBeTruthy();
  });
  it('context-aware lines are chosen for the current foe and skill', () => {
    seedRng(1);
    setDmScene(['ilsavel', 'tale'], { name: 'Seren' });
    const undead = new Set<string>(); for (let i = 0; i < 40; i++) undead.add(dmLine('combatStart', { foe: 'the skeleton' }, ['undead'])!.text);
    expect([...undead].some((t) => /dead|bones/.test(t))).toBe(true);
    const sneak = new Set<string>(); for (let i = 0; i < 40; i++) sneak.add(dmLine('checkSuccess', {}, ['stealth'])!.text);
    expect([...sneak].some((t) => /creak|ghost-quiet/.test(t))).toBe(true);
    // lines needing a value we don't have are skipped, never shown with a hole
    setDmScene([], {});
    for (let i = 0; i < 30; i++) expect(dmLine('combatStart')!.text).not.toMatch(/\{|\}/);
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
