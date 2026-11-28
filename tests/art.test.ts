import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../src/engine/srd';

describe('every monster has its own art file', () => {
  const dir = join(__dirname, '../public/art');
  it('each monster points at a unique existing WebP, and no two share a file', () => {
    const used = new Map<string, string>();
    const missing: string[] = [];
    const shared: string[] = [];
    for (const m of Object.values(MONSTERS)) {
      const file = join(dir, `${m.art}.webp`);
      if (!existsSync(file)) missing.push(`${m.id} -> ${m.art}`);
      if (used.has(m.art)) shared.push(`${m.id} and ${used.get(m.art)} both use ${m.art}`);
      else used.set(m.art, m.id);
    }
    expect(missing).toEqual([]);
    expect(shared).toEqual([]);
    expect(used.size).toBe(Object.keys(MONSTERS).length);
  });
  it('the four originally borrowed portraits now have dedicated files', () => {
    expect(MONSTERS.spider.art).toBe('foe_spider');
    expect(MONSTERS.fanatic.art).toBe('foe_vesk');
    expect(MONSTERS.cultist.art).toBe('foe_cultist');
    expect(MONSTERS.twigblight.art).toBe('foe_twigblight');
    expect(MONSTERS.spider.art).not.toBe(MONSTERS.slime.art);
    expect(MONSTERS.fanatic.art).not.toBe(MONSTERS.kobold.art);
    expect(MONSTERS.cultist.art).not.toBe(MONSTERS.kobold.art);
    expect(MONSTERS.twigblight.art).not.toBe(MONSTERS.hag.art);
  });
});
