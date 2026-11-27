// Dice & randomness. RNG is swappable for deterministic tests.
let rng: () => number = Math.random;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function setRng(fn: () => number) { rng = fn; }
export function seedRng(seed: number) { rng = mulberry32(seed); }
export function resetRng() { rng = Math.random; }
export function rand(): number { return rng(); }

export function die(sides: number): number { return 1 + Math.floor(rng() * sides); }
export function pick<T>(arr: T[]): T { return arr[Math.floor(rng() * arr.length)]; }

export interface DiceExpr { count: number; sides: number; mod: number }

export function parseDice(expr: string): DiceExpr[] {
  // supports "2d6+3", "1d8", "3", "2d6+1d4+2", "4d4-1"
  const parts = expr.replace(/\s+/g, '').match(/[+-]?[^+-]+/g) || [];
  const out: DiceExpr[] = [];
  for (const p of parts) {
    const sign = p.startsWith('-') ? -1 : 1;
    const body = p.replace(/^[+-]/, '');
    const m = body.match(/^(\d*)d(\d+)$/i);
    if (m) out.push({ count: sign * (m[1] ? parseInt(m[1], 10) : 1), sides: parseInt(m[2], 10), mod: 0 });
    else if (/^\d+$/.test(body)) out.push({ count: 0, sides: 0, mod: sign * parseInt(body, 10) });
    else throw new Error('Bad dice expression: ' + expr);
  }
  return out;
}

export interface RollResult { total: number; rolls: number[]; mod: number }

/** Roll a dice expression. If crit, number of dice is doubled (SRD crit rule). */
export function roll(expr: string, opts: { crit?: boolean } = {}): RollResult {
  const parts = parseDice(expr);
  const rolls: number[] = [];
  let total = 0, mod = 0;
  for (const p of parts) {
    if (p.sides) {
      const n = Math.abs(p.count) * (opts.crit ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const r = die(p.sides);
        rolls.push(r);
        total += Math.sign(p.count) * r;
      }
    } else { mod += p.mod; total += p.mod; }
  }
  return { total: Math.max(0, total), rolls, mod };
}

export function avgDice(expr: string): number {
  return parseDice(expr).reduce((s, p) => s + (p.sides ? p.count * (p.sides + 1) / 2 : p.mod), 0);
}
export function maxDice(expr: string): number {
  return parseDice(expr).reduce((s, p) => s + (p.sides ? p.count * p.sides : p.mod), 0);
}

export interface D20Result { dice: number[]; kept: number; adv?: 'adv' | 'dis'; crit: boolean; fumble: boolean; rerolledOne?: boolean }

/** d20 with advantage/disadvantage. Both cancel out. lucky = halfling reroll natural 1s once. */
export function d20(adv = false, dis = false, lucky = false): D20Result {
  const mode: 'adv' | 'dis' | undefined = adv && !dis ? 'adv' : dis && !adv ? 'dis' : undefined;
  const r = () => {
    let v = die(20);
    let rr = false;
    if (lucky && v === 1) { v = die(20); rr = true; }
    return { v, rr };
  };
  const a = r();
  if (!mode) return { dice: [a.v], kept: a.v, crit: a.v === 20, fumble: a.v === 1, rerolledOne: a.rr };
  const b = r();
  const kept = mode === 'adv' ? Math.max(a.v, b.v) : Math.min(a.v, b.v);
  return { dice: [a.v, b.v], kept, adv: mode, crit: kept === 20, fumble: kept === 1, rerolledOne: a.rr || b.rr };
}
