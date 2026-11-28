import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { play, fxState, resetFx, setFxOptions } from '../src/ui/fx';
import { combatOverReady } from '../src/ui/Combat';
import type { FxEvent } from '../src/engine/types';

beforeEach(() => {
  const el = { getBoundingClientRect: () => ({ left: 10, top: 10, width: 40, height: 40 }) };
  (globalThis as unknown as { document: unknown }).document = { querySelector: () => el };
  (globalThis as unknown as { window: unknown }).window = { innerWidth: 400, innerHeight: 800 };
  setFxOptions({ fast: true, shake: false });
  resetFx();
  vi.useFakeTimers();
});
afterEach(() => {
  resetFx();
  vi.useRealTimers();
});

describe('end-of-combat waits for the FX queue (QA 1.1.3)', () => {
  it('hides Victory/Defeat while the action queue is still playing, then shows it once idle with HP overlay cleared', async () => {
    const ev: FxEvent[] = [
      { type: 'damage', target: 'hero', amount: 2, hpAfter: 0, dtype: 'piercing', crit: false },
      { type: 'down', target: 'hero' },
    ];
    play(ev, { hero: 2 });
    await Promise.resolve();
    expect(fxState().busy).toBe(true);
    expect(fxState().hp.hero).toBeDefined();
    // displayed HP is the pre-action snapshot (2) until the damage event lands, never the premature "already 0"
    expect(combatOverReady('lose', fxState().busy)).toBe(false);

    await vi.runAllTimersAsync();
    expect(fxState().busy).toBe(false);
    expect(fxState().hp).toEqual({});
    expect(fxState().floats).toEqual([]);
    expect(combatOverReady('lose', fxState().busy)).toBe(true);
    expect(combatOverReady('win', false)).toBe(true);
    expect(combatOverReady(undefined, false)).toBe(false);
  });

  it('does not replay queued animations after the queue has drained', async () => {
    play([{ type: 'miss', target: 'e0' }], { e0: 4 });
    await Promise.resolve();
    await vi.runAllTimersAsync();
    expect(fxState().busy).toBe(false);
    expect(fxState().floats).toEqual([]);
    const snap = { ...fxState(), floats: [...fxState().floats] };
    await vi.runAllTimersAsync();
    await Promise.resolve();
    expect(fxState().busy).toBe(false);
    expect(fxState().floats).toEqual([]);
    expect(fxState().hp).toEqual(snap.hp);
  });
});
