// Redo charges ("Hourglass" rewinds) and permadeath.
import type { DeathInfo, FxEvent, GameState } from './types';
import { dm, log } from './state';

export const MAX_REDO = 2;
export const START_REDO = 2;

export function redoCount(s: GameState): number { return Math.max(0, Math.min(MAX_REDO, s.redo ?? 0)); }

/** Price in gold of one charge at the Outfitters: scales with level. */
export function redoPrice(level: number): number { return 50 + 25 * Math.max(1, level); }
/** Gold paid instead when a charge would overflow the cap of 2. */
export function overflowGold(level: number): number { return 15 * Math.max(1, level); }

/** Remember the state just before a choice / combat turn so a Redo can rewind it. */
export function markRedoPoint(s: GameState, label: string) {
  if (s.dead) return;
  const { redoPoint: _old, ...rest } = s;
  s.redoPoint = { snap: JSON.stringify(rest), label, at: Date.now() };
}
export function clearRedoPoint(s: GameState) { s.redoPoint = undefined; }
export function canRedo(s: GameState): boolean { return redoCount(s) > 0 && !!s.redoPoint; }
/** The in-play Redo button: a point we're already standing on (just rewound to) would be a wasted charge. */
export function canRedoNow(s: GameState): boolean { return canRedo(s) && (!s.redoPoint!.restored || !!s.dead); }

/** Rewind to the last redo point, spending one charge. Mutates s in place. */
export function spendRedo(s: GameState, ev: FxEvent[]): boolean {
  if (!canRedo(s)) return false;
  let back: GameState;
  try { back = JSON.parse(s.redoPoint!.snap) as GameState; } catch { return false; }
  const point = s.redoPoint!;
  const label = point.label;
  const wasDead = !!s.dead;
  // you keep what you had at that moment, minus the charge spent (no farming charges via rewinds)
  const left = Math.min(redoCount(s), redoCount(back)) - 1;
  for (const k of Object.keys(s)) delete (s as unknown as Record<string, unknown>)[k];
  Object.assign(s, back);
  s.redo = Math.max(0, left);
  // In a fight the next redo point is only made at the start of your next turn, and a downed hero
  // never gets one. Keep this point (marked as "restored") so a later death in the same stretch can
  // still spend a remaining charge. The voluntary Redo button ignores restored points (no-op rewinds).
  s.redoPoint = s.combat ? { ...point, restored: true } : undefined;
  s.dead = undefined;
  log(s, `⏪ Redo: time unwinds to ${label}. (${s.redo}/${MAX_REDO} left)`, 'system');
  ev.push({ type: 'toast', text: `⏪ Time unwinds… ${s.redo}/${MAX_REDO} Redo left`, kind: 'info' });
  dm(ev, wasDead ? 'redoDeath' : 'redoUsed', {}, { urgent: wasDead });
  return true;
}

/** Add a charge from play (not the shop). Overflow above the cap becomes gold. */
export function grantRedo(s: GameState, ev: FxEvent[], why: string): boolean {
  if (redoCount(s) >= MAX_REDO) {
    const g = overflowGold(s.hero.level);
    s.gold += g;
    ev.push({ type: 'toast', text: `⏳ ${why}: hourglass already full (2/2), so you get 🪙 ${g} instead`, kind: 'gold' });
    log(s, `${why}: Redo charges full, +${g} gold instead.`, 'loot');
    return false;
  }
  s.redo = redoCount(s) + 1;
  ev.push({ type: 'toast', text: `⏳ ${why}: +1 Redo (${s.redo}/${MAX_REDO})`, kind: 'level' });
  log(s, `${why}: gained a Redo charge (${s.redo}/${MAX_REDO}).`, 'loot');
  return true;
}

/** Buy one charge with gold. Refuses when full or too poor. */
export function buyRedo(s: GameState, ev: FxEvent[]): boolean {
  const price = redoPrice(s.hero.level);
  if (redoCount(s) >= MAX_REDO) { ev.push({ type: 'toast', text: 'Your hourglass is already full (2/2)', kind: 'bad' }); return false; }
  if (s.gold < price) { ev.push({ type: 'toast', text: `Need ${price} gold`, kind: 'bad' }); return false; }
  s.gold -= price;
  s.redo = redoCount(s) + 1;
  ev.push({ type: 'toast', text: `⏳ Hourglass turned: ${s.redo}/${MAX_REDO} Redo (−${price} gold)`, kind: 'gold' });
  log(s, `Bought a Redo charge for ${price} gold.`, 'loot');
  return true;
}

/** The hero dies. The UI shows the death screen; a Redo can still undo it. */
export function killHero(s: GameState, info: Omit<DeathInfo, 'at'>, ev: FxEvent[]) {
  s.dead = { ...info, at: Date.now() };
  s.hero.hp = 0;
  log(s, `☠ ${s.hero.name} has died: ${info.cause} (${info.place}).`, 'system');
  ev.push({ type: 'shake' });
  dm(ev, 'heroDeath', { name: s.hero.name.split(' ')[0] }, { urgent: true });
}
