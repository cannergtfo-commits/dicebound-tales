import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// React requires hooks to run in the same order on every render. A hook placed after an early
// `return` (e.g. `if (!node) return null;`) crashes when that condition flips. QA 1.1.1 found one in Play.
describe('UI components never call hooks after an early return', () => {
  const dir = join(__dirname, '../src/ui');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.tsx'))) {
    it(f, () => {
      const lines = readFileSync(join(dir, f), 'utf8').split('\n');
      const bad: string[] = [];
      let returned = false;
      for (const [i, l] of lines.entries()) {
        if (/^(export )?function [A-Z]/.test(l)) { returned = false; continue; }
        if (/^ {2}if \(.*\) return [^;]*;\s*$/.test(l)) returned = true;
        else if (returned && /^ {2}(const|let|\[|)[^/]*\buse[A-Z]\w*\(/.test(l)) bad.push(`${f}:${i + 1}: ${l.trim()}`);
        if (/^}/.test(l)) returned = false;
      }
      expect(bad).toEqual([]);
    });
  }
});
