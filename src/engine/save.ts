import type { GameState } from './types';
import { ADVENTURES, MISSIONS } from '../stories';
import { migrateProfile } from './profile';
import { isCustomPortrait } from './portrait';
import { CLASSES } from './srd';

const PREFIX = 'dicebound.';
export const SLOTS = ['auto', '1', '2', '3'] as const;
export type SlotId = (typeof SLOTS)[number];
export interface SlotMeta { slot: SlotId; name: string; cls: string; level: number; where: string; updated: number }

function store(): Storage | null { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } }

export function serialize(s: GameState): string { return JSON.stringify(s); }
export function deserialize(raw: string): GameState | null {
  try {
    const s = JSON.parse(raw) as GameState;
    if (!s || s.version !== 1 || !s.hero) return null;
    s.log ??= []; s.flags ??= {}; s.world ??= {}; s.counters ??= {}; s.attitudes ??= {}; s.companions ??= {}; s.visited ??= {}; s.completed ??= {}; s.consequences ??= [];
    return migrateProfile(s);
  } catch { return null; }
}

export function saveGame(s: GameState, slot: SlotId): boolean {
  const st = store(); if (!st) return false;
  s.updated = Date.now();
  // keep log bounded so saves stay small
  if (s.log.length > 400) s.log = s.log.slice(-400);
  try { st.setItem(PREFIX + slot, serialize(s)); return true; } catch { /* quota: try smaller */ }
  // 1) shorter log
  s.log = s.log.slice(-80);
  if (s.redoPoint) { try { const snap = JSON.parse(s.redoPoint.snap); snap.log = (snap.log ?? []).slice(-40); s.redoPoint.snap = JSON.stringify(snap); } catch { /* keep */ } }
  try { st.setItem(PREFIX + slot, serialize(s)); return true; } catch { /* still full */ }
  // 2) give up the custom portrait for the class sample
  const custom = s.hero.portrait;
  if (isCustomPortrait(custom)) {
    const fallback = CLASSES[s.hero.cls]?.portrait ?? 'portrait_fighter';
    s.hero.portrait = fallback;
    if (s.redoPoint) s.redoPoint.snap = s.redoPoint.snap.split(custom).join(fallback);
    saveNotices.push('Storage is full, so your custom portrait was swapped for a sample portrait.');
    try { st.setItem(PREFIX + slot, serialize(s)); return true; } catch { /* give up */ }
  }
  saveNotices.push('Could not save: device storage is full.');
  return false;
}
const saveNotices: string[] = [];
/** Messages from saves that had to fall back (quota). The UI shows them as toasts. */
export function takeSaveNotices(): string[] { return saveNotices.splice(0); }
export function loadGame(slot: SlotId): GameState | null {
  const raw = store()?.getItem(PREFIX + slot); return raw ? deserialize(raw) : null;
}
export function deleteSave(slot: SlotId) { store()?.removeItem(PREFIX + slot); }
export function slotMeta(slot: SlotId): SlotMeta | null {
  const s = loadGame(slot); if (!s) return null;
  const adv = ADVENTURES.find((a) => a.id === s.adventure) ?? MISSIONS.find((a) => a.id === s.adventure);
  return { slot, name: s.hero.name, cls: s.hero.cls, level: s.hero.level, where: adv ? (adv.kind === 'mission' ? `Mission: ${adv.title}` : adv.title) : 'Between tales', updated: s.updated };
}
export function hasAnySave(): boolean { return SLOTS.some((k) => !!store()?.getItem(PREFIX + k)); }

const SETTINGS_KEY = PREFIX + 'settings';
export interface Settings { fxSpeed: 'normal' | 'fast'; shake: boolean }
export function loadSettings(): Settings {
  try { return { fxSpeed: 'normal', shake: true, ...JSON.parse(store()?.getItem(SETTINGS_KEY) ?? '{}') }; } catch { return { fxSpeed: 'normal', shake: true }; }
}
export function saveSettings(x: Settings) { store()?.setItem(SETTINGS_KEY, JSON.stringify(x)); }

// ---------------- Hall of the Fallen (read-only archive of dead heroes) ----------------
export const FALLEN_KEY = PREFIX + 'fallen';
export const FALLEN_VERSION = 1;
export interface FallenHero {
  v: number;
  id: string;
  hero: GameState['hero'];
  gold: number;
  inventory: GameState['inventory'];
  stats: NonNullable<GameState['stats']>;
  companions: { id: string; name: string; approval: number; inParty: boolean }[];
  completed: Record<string, string>;
  consequences: string[];
  difficulty: string;
  death: NonNullable<GameState['dead']>;
  archived: number;
}

function migrateFallen(x: Partial<FallenHero>): FallenHero | null {
  if (!x || typeof x !== 'object' || !x.hero || !x.death) return null;
  if (typeof x.hero.portrait !== 'string' || (x.hero.portrait.startsWith('data:') && !isCustomPortrait(x.hero.portrait))) x.hero = { ...x.hero, portrait: CLASSES[x.hero.cls]?.portrait ?? 'portrait_fighter' };
  return {
    v: FALLEN_VERSION, id: x.id ?? `fallen-${x.archived ?? Date.now()}`, hero: x.hero, gold: x.gold ?? 0, inventory: x.inventory ?? [],
    stats: { missions: 0, tales: 0, foes: 0, goldEarned: 0, endings: [], missionsDone: {}, ...(x.stats ?? {}) },
    companions: x.companions ?? [], completed: x.completed ?? {}, consequences: x.consequences ?? [], difficulty: x.difficulty ?? 'normal',
    death: x.death, archived: x.archived ?? x.death.at ?? Date.now(),
  };
}
export function loadFallen(): FallenHero[] {
  try {
    const raw = JSON.parse(store()?.getItem(FALLEN_KEY) ?? '[]');
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.heroes) ? raw.heroes : [];
    return list.map(migrateFallen).filter((x: FallenHero | null): x is FallenHero => !!x).sort((a: FallenHero, b: FallenHero) => b.archived - a.archived);
  } catch { return []; }
}
function writeFallen(list: FallenHero[]): boolean {
  const st = store(); if (!st) return false;
  try { st.setItem(FALLEN_KEY, JSON.stringify(list)); return true; } catch { /* quota */ }
  // storage full: keep the names, swap custom portraits (oldest first) for samples until it fits
  const copy = list.map((f) => ({ ...f, hero: { ...f.hero } }));
  for (let i = copy.length - 1; i >= 0; i--) {
    if (!isCustomPortrait(copy[i].hero.portrait)) continue;
    copy[i].hero.portrait = CLASSES[copy[i].hero.cls]?.portrait ?? 'portrait_fighter';
    try { st.setItem(FALLEN_KEY, JSON.stringify(copy)); saveNotices.push('Storage is full: some fallen heroes now show a sample portrait.'); return true; } catch { /* keep going */ }
  }
  saveNotices.push('Could not update the Hall of the Fallen: device storage is full.');
  return false;
}

/** Snapshot the dead hero into the archive (read-only from then on). */
export function fallenRecord(s: GameState): FallenHero {
  return {
    v: FALLEN_VERSION, id: `${s.id}-${s.dead?.at ?? Date.now()}`,
    hero: JSON.parse(JSON.stringify(s.hero)), gold: s.gold, inventory: JSON.parse(JSON.stringify(s.inventory)),
    stats: JSON.parse(JSON.stringify(s.stats ?? { missions: 0, tales: 0, foes: 0, goldEarned: 0, endings: [], missionsDone: {} })),
    companions: Object.values(s.companions).filter((c) => c.met).map((c) => ({ id: c.id, name: c.char?.name ?? c.id, approval: c.approval, inParty: c.inParty })),
    completed: { ...s.completed }, consequences: s.consequences.slice(-12), difficulty: s.difficulty ?? 'normal',
    death: s.dead ?? { cause: 'Unknown', place: 'Unknown', tale: '', taleId: '', node: '', at: Date.now(), mission: false },
    archived: Date.now(),
  };
}
/** Permadeath: move the hero into the Hall of the Fallen and wipe every save slot holding them. */
export function archiveFallen(s: GameState): FallenHero {
  const rec = fallenRecord(s);
  const list = loadFallen().filter((x) => x.id !== rec.id);
  // the dead hero's saves are erased first, which also frees room for the archive copy
  const slots = SLOTS.filter((slot) => loadGame(slot)?.id === s.id);
  for (const slot of slots) deleteSave(slot);
  writeFallen([rec, ...list]);
  return rec;
}
export function deleteFallen(id: string) { writeFallen(loadFallen().filter((x) => x.id !== id)); }
