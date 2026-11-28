import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkUpload, encodeUnderCap, isCustomPortrait, MAX_PORTRAIT_CHARS, MAX_UPLOAD_BYTES, squareCrop } from '../src/engine/portrait';
import { assignByPriority, createCharacter, STANDARD_ARRAY } from '../src/engine/rules';
import { beginCampaign } from '../src/engine/state';
import { setPortrait } from '../src/engine/profile';
import { archiveFallen, deserialize, loadFallen, loadGame, saveGame, serialize, takeSaveNotices } from '../src/engine/save';
import { killHero } from '../src/engine/redo';

class MemStore { cap = Infinity; m = new Map<string, string>(); used() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { const before = this.m.get(k); this.m.set(k, String(v)); if (this.used() > this.cap) { if (before === undefined) this.m.delete(k); else this.m.set(k, before); throw new DOMException('full', 'QuotaExceededError'); } }
  removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); } key() { return null; } get length() { return this.m.size; } }
let mem: MemStore;
beforeEach(() => { mem = new MemStore(); (globalThis as unknown as { localStorage: MemStore }).localStorage = mem; takeSaveNotices(); });
afterEach(() => { delete (globalThis as unknown as { localStorage?: MemStore }).localStorage; });

const b64 = (n: number) => 'A'.repeat(n);
const fakePortrait = (chars = 20000) => `data:image/webp;base64,${b64(chars)}`;
const hero = () => beginCampaign(createCharacter({ name: 'Pic Test', race: 'elf', cls: 'wizard', background: 'scholar', portrait: 'portrait_wizard', base: assignByPriority(STANDARD_ARRAY, 'wizard') }));

describe('upload checks', () => {
  it('rejects files over 5 MB with a friendly message', () => {
    const e = checkUpload({ size: MAX_UPLOAD_BYTES + 1, type: 'image/jpeg', name: 'huge.jpg' });
    expect(e).toMatch(/under 5 MB/);
    expect(e).toMatch(/5\.0 MB/);
    expect(checkUpload({ size: MAX_UPLOAD_BYTES, type: 'image/jpeg' })).toBeNull();
  });
  it('accepts only png / jpeg / webp', () => {
    expect(checkUpload({ size: 1000, type: 'image/png' })).toBeNull();
    expect(checkUpload({ size: 1000, type: 'image/webp' })).toBeNull();
    expect(checkUpload({ size: 1000, type: 'image/gif' })).toMatch(/PNG, JPEG or WebP/);
    expect(checkUpload({ size: 1000, type: 'application/pdf' })).toMatch(/PNG/);
    expect(checkUpload({ size: 1000, type: '', name: 'me.JPG' })).toBeNull();
    expect(checkUpload({ size: 0, type: 'image/png' })).toMatch(/empty/);
  });
  it('center-crops to a square', () => {
    expect(squareCrop(400, 300)).toEqual({ sx: 50, sy: 0, size: 300 });
    expect(squareCrop(300, 500)).toEqual({ sx: 0, sy: 100, size: 300 });
    expect(squareCrop(256, 256)).toEqual({ sx: 0, sy: 0, size: 256 });
  });
});

describe('encoding stays under the cap', () => {
  it('lowers quality until the output fits ~100 KB', () => {
    const calls: [string, number][] = [];
    const out = encodeUnderCap((type, q) => { calls.push([type, q]); return `data:${type};base64,` + b64(Math.round(q * 160000)); });
    expect(out).not.toBeNull();
    expect(out!.length).toBeLessThanOrEqual(MAX_PORTRAIT_CHARS);
    expect(calls.length).toBeGreaterThan(1);
    expect(isCustomPortrait(out)).toBe(true);
  });
  it('falls back to JPEG when WebP encoding is unsupported (browser returns PNG)', () => {
    const out = encodeUnderCap((type, q) => (type === 'image/webp' ? 'data:image/png;base64,' + b64(500000) : `data:${type};base64,` + b64(Math.round(q * 50000))));
    expect(out!.startsWith('data:image/jpeg;')).toBe(true);
  });
  it('returns null if nothing fits', () => {
    expect(encodeUnderCap((type) => `data:${type};base64,` + b64(MAX_PORTRAIT_CHARS * 2))).toBeNull();
  });
  it('only small base64 png/jpeg/webp data URLs count as portraits', () => {
    expect(isCustomPortrait(fakePortrait())).toBe(true);
    expect(isCustomPortrait(fakePortrait(MAX_PORTRAIT_CHARS))).toBe(false);
    expect(isCustomPortrait('data:image/svg+xml;base64,AAAA')).toBe(false);
    expect(isCustomPortrait('https://example.com/a.png')).toBe(false);
    expect(isCustomPortrait('portrait_wizard')).toBe(false);
  });
});

describe('persistence', () => {
  it('a custom portrait is saved with the hero and survives reload', () => {
    const s = hero(); const p = fakePortrait();
    setPortrait(s, p);
    expect(s.hero.portrait).toBe(p);
    setPortrait(s, 'javascript:alert(1)');
    expect(s.hero.portrait).toBe(p);
    expect(saveGame(s, 'auto')).toBe(true);
    expect(loadGame('auto')!.hero.portrait).toBe(p);
  });
  it('migration replaces a corrupt or oversized portrait with the class sample', () => {
    const s = hero(); s.hero.portrait = fakePortrait(MAX_PORTRAIT_CHARS + 10);
    expect(deserialize(serialize(s))!.hero.portrait).toBe('portrait_wizard');
    s.hero.portrait = 'data:image/png;base64,<script>';
    expect(deserialize(serialize(s))!.hero.portrait).toBe('portrait_wizard');
    s.hero.portrait = '';
    expect(deserialize(serialize(s))!.hero.portrait).toBe('portrait_wizard');
    const ok = hero(); ok.hero.portrait = fakePortrait();
    expect(deserialize(serialize(ok))!.hero.portrait).toBe(ok.hero.portrait);
  });
  it('when storage is full, the save falls back to a sample portrait instead of failing', () => {
    const s = hero(); s.hero.portrait = fakePortrait(90000);
    const plain = serialize({ ...s, hero: { ...s.hero, portrait: 'portrait_wizard' } }).length;
    mem.cap = plain + 2000; // room for the hero, not for the picture
    expect(saveGame(s, 'auto')).toBe(true);
    expect(s.hero.portrait).toBe('portrait_wizard');
    expect(loadGame('auto')!.hero.portrait).toBe('portrait_wizard');
    expect(takeSaveNotices().join(' ')).toMatch(/sample portrait/);
  });
  it('the Hall of the Fallen keeps its own copy of the custom portrait', () => {
    const s = hero(); const p = fakePortrait(); s.hero.portrait = p;
    saveGame(s, 'auto');
    killHero(s, { cause: 'Slain by test', place: 'Here', tale: 'T', taleId: 't', node: 'n', mission: false }, []);
    archiveFallen(s);
    expect(loadGame('auto')).toBeNull();
    expect(loadFallen()[0].hero.portrait).toBe(p);
  });
});
