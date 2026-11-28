import { useEffect, useRef, useState, type ReactNode } from 'react';

// Android back button: native code calls window.__dbtBack(); the newest handler wins.
const backStack: (() => void)[] = [];
(globalThis as unknown as { __dbtBack: () => boolean }).__dbtBack = () => { const h = backStack[backStack.length - 1]; if (!h) return false; h(); return true; };
export function useBack(handler: (() => void) | null) {
  const ref = useRef(handler); ref.current = handler;
  useEffect(() => {
    if (!handler) return;
    const fn = () => ref.current?.();
    backStack.push(fn);
    return () => { const i = backStack.lastIndexOf(fn); if (i >= 0) backStack.splice(i, 1); };
  }, [!!handler]);
}
import { useFx } from './fx';
import type { Condition } from '../engine/types';

export const art = (name?: string) => (!name ? '' : name.startsWith('data:image/') ? name : `art/${name}.webp`);

export function HpBar({ id, hp, max, temp = 0, small }: { id: string; hp: number; max: number; temp?: number; small?: boolean }) {
  const fx = useFx();
  const shown = fx.hp[id] ?? hp;
  const pct = Math.max(0, Math.min(100, (shown / Math.max(1, max)) * 100));
  const [lag, setLag] = useState(pct);
  useEffect(() => { const t = setTimeout(() => setLag(pct), 380); return () => clearTimeout(t); }, [pct]);
  const tone = pct <= 25 ? 'low' : pct <= 55 ? 'mid' : 'ok';
  return (
    <div className={`hpbar ${small ? 'small' : ''}`} aria-label={`HP ${shown} of ${max}`}>
      <div className="hp-lag" style={{ width: `${Math.max(lag, pct)}%` }} />
      <div className={`hp-fill ${tone}`} style={{ width: `${pct}%` }} />
      <span className="hp-text">{shown}{temp ? `+${temp}` : ''}/{max}</span>
    </div>
  );
}

const COND_ICON: Record<string, string> = { prone: '⤵️', poisoned: '🤢', frightened: '😱', paralyzed: '🧊', asleep: '💤', blessed: '✨', raging: '😤', dodging: '🌀', hidden: '👤', marked: '🎯', mocked: '🗯️', shielded: '🛡️', stunned: '💫', guided: '🌟', charmed: '💗', stable: '🩹', inspired: '🎵', reckless: '⚡', fireward: '🔥' };
export function CondChips({ list }: { list: Condition[] }) {
  if (!list.length) return null;
  return <div className="conds">{list.map((c) => <span key={c.id} className={`cond c-${c.id}`} title={c.id}>{COND_ICON[c.id] ?? '•'}<em>{c.id}</em></span>)}</div>;
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useBack(onClose);
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <header className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; disabled?: boolean }[] }) {
  return <div className="tabs">{items.map((t) => <button key={t.id} disabled={t.disabled} className={`tab ${value === t.id ? 'on' : ''}`} onClick={() => onChange(t.id)}>{t.label}</button>)}</div>;
}

/** Text that types in quickly (tap to complete). */
export function Reveal({ text, delay = 0 }: { text: string; delay?: number }) {
  const [n, setN] = useState(0);
  const ref = useRef(text);
  useEffect(() => {
    ref.current = text; setN(0);
    let i = 0; let raf = 0; const start = performance.now() + delay;
    const step = (t: number) => { if (t >= start) { i = Math.min(text.length, Math.floor((t - start) / 9)); setN(i); } if (i < text.length) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text, delay]);
  return <span onClick={() => setN(text.length)}>{text.slice(0, n)}<span className="unrevealed">{text.slice(n)}</span></span>;
}
