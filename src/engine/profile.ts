// Hero profile: persistent hero, guild missions board, and shop.
import type { Adventure, FxEvent, GameState } from './types';
import { ADVENTURES, BANDS, MISSIONS, bandFor } from '../stories';
import { addItem, itemQty, log, removeItem, stats } from './state';
import { itemInfo } from './items';
import { ITEMS } from './srd';
import { mulberry32 } from './dice';
import { isCustomPortrait } from './portrait';
import { CLASSES } from './srd';

export const PROFILE_VERSION = 3;

/** Bring an older save up to the profile format (stats, board). Safe to call repeatedly. */
export function migrateProfile(s: GameState): GameState {
  if ((s.profileVersion ?? 1) < 2) {
    const st = stats(s);
    for (const [adv, end] of Object.entries(s.completed)) {
      if (!ADVENTURES.find((x) => x.id === adv)) continue;
      const eid = `${adv}:${end}`;
      if (!st.endings.includes(eid)) { st.endings.push(eid); st.tales += 1; }
    }
    s.profileVersion = PROFILE_VERSION;
  }
  // v3: Redo charges (existing heroes start full), permadeath state
  if (typeof s.redo !== 'number' || Number.isNaN(s.redo)) s.redo = 2;
  s.redo = Math.max(0, Math.min(2, Math.floor(s.redo)));
  s.profileVersion = PROFILE_VERSION;
  // custom portraits: drop anything that isn't a valid small image (corrupt / oversized) for the class sample
  const pt = s.hero.portrait;
  if (!pt || (pt.startsWith('data:') && !isCustomPortrait(pt))) s.hero.portrait = CLASSES[s.hero.cls]?.portrait ?? PORTRAITS[0];
  stats(s);
  return s;
}

// ---------------- missions board ----------------
export function todayKey(d = new Date()) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
export function missionById(id: string) { return MISSIONS.find((m) => m.id === id); }
export function missionDone(s: GameState, id: string) { return stats(s).missionsDone[id] ?? 0; }
export function missionAvailable(s: GameState, m: Adventure) {
  const mm = m.mission!; return s.hero.level >= mm.minLevel && (mm.repeatable || !missionDone(s, m.id));
}
function shuffle<T>(arr: T[], seed: number): T[] {
  const r = mulberry32(seed); const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const BOARD_SIZE = 4;
export function rollBoard(s: GameState, seed: number) {
  const band = bandFor(s.hero.level);
  const avail = MISSIONS.filter((m) => missionAvailable(s, m) && m.mission!.band <= band && m.mission!.band >= band - 1);
  const mine = shuffle(avail.filter((m) => m.mission!.band === band), seed);
  const lower = shuffle(avail.filter((m) => m.mission!.band !== band), seed + 7);
  const offers = [...mine.slice(0, 3), ...lower.slice(0, 1)];
  for (const m of [...mine.slice(3), ...lower.slice(1)]) if (offers.length < BOARD_SIZE) offers.push(m);
  const prev = s.board;
  s.board = { offers: offers.map((m) => m.id), seed, refreshes: prev && prev.day === todayKey() ? prev.refreshes : 0, day: todayKey() };
}
/** Rotate daily, and drop finished contracts / out-of-band jobs. */
export function ensureBoard(s: GameState) {
  const band = bandFor(s.hero.level);
  const stale = !s.board || s.board.day !== todayKey() || s.board.offers.some((id) => { const m = missionById(id); return !m || !missionAvailable(s, m) || m.mission!.band < band - 1; }) || s.board.offers.length === 0;
  if (stale) rollBoard(s, (s.board?.seed ?? 1) * 31 + Date.now() % 100000);
  return s.board!;
}
export function refreshCost(s: GameState) { const b = s.board; return b && b.refreshes === 0 ? 0 : 10 * (bandFor(s.hero.level) + 1); }
export function refreshBoard(s: GameState, ev: FxEvent[]): boolean {
  ensureBoard(s);
  const cost = refreshCost(s);
  if (s.gold < cost) { ev.push({ type: 'toast', text: `Need ${cost} gold to post new notices`, kind: 'bad' }); return false; }
  s.gold -= cost;
  const n = s.board!.refreshes + 1;
  rollBoard(s, s.board!.seed + 101 * n + Date.now() % 997);
  s.board!.refreshes = n;
  ev.push({ type: 'toast', text: cost ? `📜 New notices posted (−${cost} gold)` : '📜 New notices posted', kind: 'info' });
  return true;
}
/** Higher-band jobs shown locked on the board as a teaser. */
export function lockedTeasers(s: GameState) {
  const band = bandFor(s.hero.level);
  return MISSIONS.filter((m) => m.mission!.band === band + 1).slice(0, 2);
}
export { BANDS, bandFor };

// ---------------- shop ----------------
export type ShopCat = 'Potions' | 'Weapons' | 'Armor' | 'Wonders' | 'Gear';
export interface ShopItem { id: string; price: number; minLevel: number; cat: ShopCat }
export const SHOP: ShopItem[] = [
  { id: 'potion', price: 50, minLevel: 1, cat: 'Potions' },
  { id: 'greaterpotion', price: 150, minLevel: 3, cat: 'Potions' },
  { id: 'superiorpotion', price: 450, minLevel: 6, cat: 'Potions' },
  { id: 'heroism', price: 180, minLevel: 3, cat: 'Potions' },
  { id: 'firepotion', price: 150, minLevel: 4, cat: 'Potions' },
  { id: 'alchemistfire', price: 50, minLevel: 1, cat: 'Gear' },
  { id: 'holywater', price: 25, minLevel: 1, cat: 'Gear' },
  { id: 'rations', price: 1, minLevel: 1, cat: 'Gear' },
  { id: 'rope', price: 1, minLevel: 1, cat: 'Gear' },
  { id: 'thievestools', price: 25, minLevel: 1, cat: 'Gear' },
  { id: 'dagger', price: 2, minLevel: 1, cat: 'Weapons' },
  { id: 'shortsword', price: 10, minLevel: 1, cat: 'Weapons' },
  { id: 'rapier', price: 25, minLevel: 1, cat: 'Weapons' },
  { id: 'longsword', price: 15, minLevel: 1, cat: 'Weapons' },
  { id: 'warhammer', price: 15, minLevel: 1, cat: 'Weapons' },
  { id: 'greataxe', price: 30, minLevel: 1, cat: 'Weapons' },
  { id: 'greatsword', price: 50, minLevel: 1, cat: 'Weapons' },
  { id: 'longbow', price: 50, minLevel: 1, cat: 'Weapons' },
  { id: 'longsword1', price: 500, minLevel: 4, cat: 'Weapons' },
  { id: 'rapier1', price: 500, minLevel: 4, cat: 'Weapons' },
  { id: 'mace1', price: 600, minLevel: 5, cat: 'Weapons' },
  { id: 'staff1', price: 450, minLevel: 4, cat: 'Weapons' },
  { id: 'greatsword1', price: 650, minLevel: 6, cat: 'Weapons' },
  { id: 'warhammer1', price: 550, minLevel: 5, cat: 'Weapons' },
  { id: 'longbow2', price: 2000, minLevel: 8, cat: 'Weapons' },
  { id: 'leather', price: 10, minLevel: 1, cat: 'Armor' },
  { id: 'studded', price: 45, minLevel: 1, cat: 'Armor' },
  { id: 'chainshirt', price: 50, minLevel: 1, cat: 'Armor' },
  { id: 'scalemail', price: 50, minLevel: 1, cat: 'Armor' },
  { id: 'chainmail', price: 75, minLevel: 1, cat: 'Armor' },
  { id: 'shield', price: 10, minLevel: 1, cat: 'Armor' },
  { id: 'breastplate', price: 400, minLevel: 3, cat: 'Armor' },
  { id: 'splint', price: 200, minLevel: 3, cat: 'Armor' },
  { id: 'halfplate', price: 750, minLevel: 5, cat: 'Armor' },
  { id: 'elvenchain', price: 900, minLevel: 5, cat: 'Armor' },
  { id: 'plate', price: 1500, minLevel: 7, cat: 'Armor' },
  { id: 'cloakprot', price: 500, minLevel: 4, cat: 'Wonders' },
  { id: 'ringprot', price: 550, minLevel: 5, cat: 'Wonders' },
  { id: 'elvenboots', price: 300, minLevel: 3, cat: 'Wonders' },
  { id: 'amuletvigor', price: 900, minLevel: 7, cat: 'Wonders' },
];
export const SHOP_CATS: ShopCat[] = ['Potions', 'Weapons', 'Armor', 'Wonders', 'Gear'];
export function shopItem(id: string) { return SHOP.find((x) => x.id === id); }
export function sellPrice(id: string): number {
  const it = ITEMS[id];
  if (it?.kind === 'quest') return 0;
  const base = shopItem(id)?.price ?? it?.value ?? 0;
  return Math.max(base > 0 ? 1 : 0, Math.floor(base / 2));
}
export function buy(s: GameState, id: string, ev: FxEvent[]): boolean {
  const it = shopItem(id); if (!it) return false;
  if (s.hero.level < it.minLevel) { ev.push({ type: 'toast', text: `Requires level ${it.minLevel}`, kind: 'bad' }); return false; }
  if (s.gold < it.price) { ev.push({ type: 'toast', text: 'Not enough gold', kind: 'bad' }); return false; }
  s.gold -= it.price; addItem(s, id);
  const info = itemInfo(id);
  ev.push({ type: 'item', who: 'hero', name: info.name });
  ev.push({ type: 'toast', text: `${info.icon} Bought ${info.name} (−${it.price} gold)`, kind: 'gold' });
  log(s, `Bought ${info.name} for ${it.price} gold.`, 'loot');
  return true;
}
export function sell(s: GameState, id: string, ev: FxEvent[]): boolean {
  const p = sellPrice(id);
  if (p <= 0 || itemQty(s, id) <= 0) return false;
  removeItem(s, id); s.gold += p;
  const info = itemInfo(id);
  ev.push({ type: 'toast', text: `🪙 Sold ${info.name} (+${p} gold)`, kind: 'gold' });
  log(s, `Sold ${info.name} for ${p} gold.`, 'loot');
  return true;
}

// ---------------- hero edits ----------------
export const PORTRAITS = ['portrait_fighter', 'portrait_wizard', 'portrait_rogue', 'portrait_cleric', 'portrait_ranger', 'portrait_paladin', 'portrait_barbarian', 'portrait_bard'];
export function renameHero(s: GameState, name: string) { const n = name.trim().slice(0, 24); if (n) s.hero.name = n; }
export function setPortrait(s: GameState, p: string) { if (PORTRAITS.includes(p) || isCustomPortrait(p)) s.hero.portrait = p; }

/** Total distinct tale endings available, and found. */
export function endingsProgress(s: GameState) {
  const all = ADVENTURES.flatMap((a) => a.nodes.filter((n) => n.ending).map((n) => ({ adv: a, node: n, key: `${a.id}:${n.ending!.id}` })));
  const found = new Set(stats(s).endings);
  return { all, found, count: all.filter((e) => found.has(e.key)).length };
}
