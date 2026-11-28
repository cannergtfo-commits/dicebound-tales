// Lyra's asides ("whispers"): shown one at a time, linger 3-5 s (scaled by length), then dissipate.
// Pure module with plain timers so it can be tested with fake timers; the UI subscribes to it.
import type { Mood } from '../engine/types';

export const FADE_IN_MS = 380;
export const FADE_OUT_MS = 1100;
export const FADE_OUT_REDUCED_MS = 250;
export const MIN_HOLD_MS = 3000;
export const MAX_HOLD_MS = 5000;
export const MAX_PENDING = 2;
export const HISTORY_SIZE = 30;

export interface Whisper { id: number; text: string; mood: Mood; phase: 'in' | 'out' }
export interface WhisperState { current: Whisper | null; pending: number }

/** How long a line stays fully visible: 3 s for short lines, up to 5 s for long ones. */
export function holdFor(text: string): number {
  return Math.round(Math.max(MIN_HOLD_MS, Math.min(MAX_HOLD_MS, 2200 + text.length * 30)));
}

let uid = 1;
let current: Whisper | null = null;
let pending: Whisper[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let reduced = false;
const history: { text: string; mood: Mood; at: number }[] = [];
const listeners = new Set<() => void>();
let snapshot: WhisperState = { current: null, pending: 0 };

function emit() { snapshot = { current, pending: pending.length }; listeners.forEach((l) => l()); }
function clear() { if (timer) { clearTimeout(timer); timer = null; } }

function show(w: Whisper) {
  clear();
  current = { ...w, phase: 'in' };
  emit();
  timer = setTimeout(beginOut, FADE_IN_MS + holdFor(w.text));
}
function beginOut() {
  clear();
  if (!current) return;
  current = { ...current, phase: 'out' };
  emit();
  timer = setTimeout(finish, reduced ? FADE_OUT_REDUCED_MS : FADE_OUT_MS);
}
function finish() {
  clear();
  current = null;
  const next = pending.shift();
  if (next) show(next); else emit();
}

/** Queue a line. `urgent` (e.g. a death) replaces whatever is showing and clears the queue. */
export function whisper(text: string, mood: Mood, opts: { urgent?: boolean } = {}) {
  const t = text.trim(); if (!t) return;
  if (current?.text === t || pending.some((p) => p.text === t)) return;
  history.push({ text: t, mood, at: Date.now() }); if (history.length > HISTORY_SIZE) history.shift();
  const w: Whisper = { id: uid++, text: t, mood, phase: 'in' };
  if (opts.urgent) { pending = []; show(w); return; }
  if (!current) { show(w); return; }
  pending.push(w);
  if (pending.length > MAX_PENDING) pending.shift(); // never let a backlog build: drop the stalest
  emit();
}
/** Tap to dismiss: start dissolving now. */
export function dismissWhisper() { if (current && current.phase !== 'out') beginOut(); }
export function setReducedMotion(v: boolean) { reduced = v; }
export function resetWhispers() { clear(); current = null; pending = []; history.length = 0; emit(); }
export function whisperHistory() { return [...history]; }
export function getWhisperState(): WhisperState { return snapshot; }
export function subscribeWhispers(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
