// FX player: plays engine FxEvents sequentially as UI feedback (dice, numbers, shake, flashes, toasts, DM lines).
import { useSyncExternalStore } from 'react';
import type { FxEvent, GameState, Mood } from '../engine/types';
import { party } from '../engine/state';
import { whisper } from '../dm/whisper';

export type RollEv = Extract<FxEvent, { type: 'roll' }>;
export interface Float { id: number; x: number; y: number; text: string; cls: string }
export interface Toast { id: number; text: string; kind: string }
export interface FxView {
  dice?: RollEv & { phase: 'spin' | 'land'; key: number };
  mini?: RollEv & { key: number };
  floats: Float[];
  toasts: Toast[];
  flash?: { name: string; school: string; key: number };
  shake: number; // increments trigger shake
  hp: Record<string, number>;
  banter: { who: string; text: string; key: number }[];
  busy: boolean;
  activeTurn?: string;
  hit: Record<string, number>; // id -> key, flash unit card
}

let uid = 1;
const listeners = new Set<() => void>();
let view: FxView = { floats: [], toasts: [], shake: 0, hp: {}, banter: [], busy: false, hit: {} };
function set(p: Partial<FxView>) { view = { ...view, ...p }; listeners.forEach((l) => l()); }
export function useFx(): FxView { return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => view); }
export function fxState() { return view; }
export function resetFx() {
  queue.length = 0;
  playing = false;
  skipWait = null;
  skipBatch = false;
  view = { floats: [], toasts: [], shake: 0, hp: {}, banter: [], busy: false, hit: {} };
  listeners.forEach((l) => l());
}


let queue: FxEvent[] = [];
let playing = false;
let skipWait: (() => void) | null = null;
let fast = false;
let skipBatch = false;
let shakeOn = true;
const idle: (() => void)[] = [];
export function setFxOptions(o: { fast?: boolean; shake?: boolean }) { if (o.fast !== undefined) fast = o.fast; if (o.shake !== undefined) shakeOn = o.shake; }
export function onIdle(cb: () => void) { if (!playing) cb(); else idle.push(cb); }

/** Tap anywhere during FX: finish the current wait and fast-forward the rest of this batch. */
export function skipFx() { skipBatch = true; skipWait?.(); }

function wait(ms: number) {
  if (skipBatch) ms = Math.min(ms, 40);
  else if (fast) ms *= 0.5;
  return new Promise<void>((res) => { const t = setTimeout(() => { skipWait = null; res(); }, ms); skipWait = () => { clearTimeout(t); skipWait = null; res(); }; });
}

export function hpSnapshot(s: GameState): Record<string, number> {
  const r: Record<string, number> = {};
  for (const c of party(s)) r[c.id] = c.hp;
  for (const u of s.combat?.units ?? []) r[u.id] = u.hp;
  return r;
}

export function resetBanter() { set({ banter: [] }); }
/** Lyra aside: queued, lingers a few seconds, then dissipates (see dm/whisper.ts). */
export function setDm(text: string, mood: Mood, urgent = false) { whisper(text, mood, { urgent }); }
export function pushToast(text: string, kind = 'info') {
  const t = { id: uid++, text, kind };
  set({ toasts: [...view.toasts, t].slice(-4) });
  setTimeout(() => set({ toasts: view.toasts.filter((x) => x.id !== t.id) }), 2800);
}

function anchor(id: string): { x: number; y: number } {
  const el = document.querySelector(`[data-fx="${id}"]`) as HTMLElement | null;
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight * 0.4 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height * 0.35 };
}
function float(id: string, text: string, cls: string) {
  const a = anchor(id);
  const f: Float = { id: uid++, x: a.x + (Math.random() * 24 - 12), y: a.y, text, cls };
  set({ floats: [...view.floats, f] });
  setTimeout(() => set({ floats: view.floats.filter((x) => x.id !== f.id) }), 1300);
}
function shake() { if (shakeOn) set({ shake: view.shake + 1 }); }

export function play(events: FxEvent[], before: Record<string, number>) {
  if (!events.length) return;
  if (!playing) set({ hp: { ...before } });
  queue.push(...events);
  if (!playing) void run();
}

async function run() {
  playing = true; skipBatch = false; set({ busy: true });
  while (queue.length) {
    const e = queue.shift()!;
    try { await handle(e); } catch { /* never block the game on FX */ }
  }
  playing = false; skipBatch = false;
  set({ busy: false, hp: {}, dice: undefined, mini: undefined, flash: undefined, activeTurn: undefined, floats: [] });
  const cbs = idle.splice(0); cbs.forEach((c) => c());
}

async function handle(e: FxEvent) {
  switch (e.type) {
    case 'roll': {
      if (e.who === 'hero') {
        const key = uid++;
        set({ dice: { ...e, phase: 'spin', key }, mini: undefined });
        await wait(700);
        set({ dice: { ...e, phase: 'land', key } });
        if (e.crit) shake();
        await wait(e.crit || e.fumble ? 1300 : 1000);
        set({ dice: undefined });
        await wait(80);
      } else {
        set({ mini: { ...e, key: uid++ } });
        await wait(520);
      }
      break;
    }
    case 'damage': {
      set({ hp: { ...view.hp, [e.target]: e.hpAfter }, hit: { ...view.hit, [e.target]: uid++ } });
      float(e.target, `-${e.amount}${e.crit ? '!' : ''}`, e.crit ? 'dmg crit' : 'dmg');
      if (e.crit || e.amount >= 12) shake();
      await wait(420);
      break;
    }
    case 'heal': set({ hp: { ...view.hp, [e.target]: e.hpAfter } }); if (e.amount > 0) float(e.target, `+${e.amount}`, 'heal'); await wait(360); break;
    case 'miss': float(e.target, 'MISS', 'miss'); await wait(300); break;
    case 'spell': set({ flash: { name: e.name, school: e.school, key: uid++ } }); await wait(720); set({ flash: undefined }); break;
    case 'item': float(e.who, `✦ ${e.name}`, 'item'); await wait(420); break;
    case 'toast': pushToast(e.text, e.kind); await wait(140); break;
    case 'dm': whisper(e.text, e.mood, { urgent: !!e.urgent }); await wait(120); break;
    case 'banter': set({ banter: [...view.banter, { who: e.who, text: e.text, key: uid++ }] }); await wait(200); break;
    case 'shake': shake(); await wait(250); break;
    case 'down': float(e.target, 'DOWN', 'down'); shake(); await wait(450); break;
    case 'condition': if (e.on) float(e.target, e.cond.toUpperCase(), 'cond'); await wait(160); break;
    case 'levelup': pushToast(`⭐ LEVEL UP! Level ${e.level}`, 'level'); await wait(300); break;
    case 'turn': set({ activeTurn: e.who }); await wait(e.who === 'hero' ? 150 : 260); break;
  }
}
