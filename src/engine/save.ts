import type { GameState } from './types';
import { ADVENTURES, MISSIONS } from '../stories';
import { migrateProfile } from './profile';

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
  try { st.setItem(PREFIX + slot, serialize(s)); return true; } catch { return false; }
}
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
