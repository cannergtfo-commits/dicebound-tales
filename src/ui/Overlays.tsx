import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { dismissWhisper, getWhisperState, subscribeWhispers } from '../dm/whisper';
import { useFx, skipFx } from './fx';
import { Die } from './Dice';
import { art } from './common';
import { portraitFor } from '../dm/dm';
import { COMPANIONS } from '../engine/companions';

const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function DiceOverlay() {
  const { dice } = useFx();
  if (!dice) return null;
  const spinning = dice.phase === 'spin';
  const landed = !spinning;
  const tone = dice.crit ? 'crit' : dice.fumble ? 'fumble' : dice.success ? 'ok' : 'bad';
  const dropped = dice.dice.length > 1 ? dice.dice.findIndex((d) => d !== dice.kept) : -1;
  const droppedIdx = dice.dice.length > 1 ? (dropped === -1 ? 1 : dropped) : -1;
  return (
    <div className="dice-overlay" onClick={skipFx} data-testid="dice-overlay">
      <div className={`dice-card ${landed ? 'landed ' + tone : ''}`} key={dice.key}>
        <div className="dice-label">{dice.label}{dice.adv && <span className={`advtag ${dice.adv}`}>{dice.adv === 'adv' ? 'ADVANTAGE' : 'DISADVANTAGE'}</span>}</div>
        <div className="dice-row">
          {dice.dice.map((v, i) => <Die key={i} value={v} spinning={spinning} dim={landed && i === droppedIdx} tone={landed && i !== droppedIdx ? (tone as never) : undefined} size={dice.dice.length > 1 ? 86 : 110} />)}
        </div>
        <div className={`dice-math ${landed ? 'show' : ''}`}>
          <span className="k">{dice.kept}</span>
          <span className="m">{fmt(dice.mod)}</span>
          <span className="equals">=</span>
          <span className="t">{dice.total}</span>
          {dice.dc !== undefined && <span className="vs">vs {dice.vsLabel ?? 'DC'} {dice.dc}</span>}
        </div>
        {dice.notes && dice.notes.length > 0 && <div className={`dice-notes ${landed ? 'show' : ''}`}>{dice.notes.join(' · ')}</div>}
        <div className={`dice-verdict ${landed ? 'show' : ''} ${tone}`}>
          {dice.crit ? 'CRITICAL!' : dice.fumble ? 'FUMBLE!' : dice.success === undefined ? '' : dice.success ? (dice.vsLabel === 'AC' ? 'HIT' : 'SUCCESS') : dice.vsLabel === 'AC' ? 'MISS' : 'FAIL'}
        </div>
        <div className="tap-hint">tap to skip</div>
      </div>
    </div>
  );
}

export function MiniRoll() {
  const { mini } = useFx();
  if (!mini) return null;
  return (
    <div className="mini-roll" key={mini.key}>
      <span className="mr-d">🎲 {mini.kept}</span> <span className="mr-l">{mini.label}</span> <b>{mini.total}</b>{mini.dc !== undefined && <> vs {mini.vsLabel} {mini.dc}</>}
      <span className={`mr-v ${mini.success ? 'ok' : 'bad'}`}>{mini.crit ? 'CRIT' : mini.success ? 'hit' : 'miss'}</span>
    </div>
  );
}

export function Floats() {
  const { floats } = useFx();
  return <div className="floats">{floats.map((f) => <div key={f.id} className={`float ${f.cls}`} style={{ left: f.x, top: f.y }}>{f.text}</div>)}</div>;
}

export function Toasts() {
  const { toasts } = useFx();
  return <div className="toasts">{toasts.map((t) => <div key={t.id} className={`toast t-${t.kind}`}>{t.text}</div>)}</div>;
}

export function SpellFlash() {
  const { flash } = useFx();
  if (!flash) return null;
  return <div className={`spell-flash s-${flash.school}`} key={flash.key}><div className="spell-name">✦ {flash.name} ✦</div></div>;
}

/** Kept for compatibility: Lyra's lines now show in the global <DmWhisper /> overlay. */
export function DmBubble(_: { compact?: boolean }) { return null; }

/** Lyra's aside: floats in, lingers 3-5 s, then dissolves into wisps. Tap to dismiss. Never blocks input. */
export function DmWhisper() {
  const { current } = useSyncExternalStore(subscribeWhispers, getWhisperState);
  const ref = useRef<HTMLDivElement>(null);
  // The aside is fully click-through so it never blocks a choice, a target or a button under it.
  // A tap that lands on it still dismisses it (and still reaches whatever is underneath).
  useEffect(() => {
    if (!current) return;
    const onDown = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) dismissWhisper();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [current?.id]);
  // Publish the aside's height so toasts can sit just below it instead of on top of it.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!current || !el) { root.style.setProperty('--whisper-h', '0px'); return; }
    const set = () => root.style.setProperty('--whisper-h', `${Math.ceil(el.getBoundingClientRect().height) + 8}px`);
    set();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null;
    ro?.observe(el);
    return () => { ro?.disconnect(); root.style.setProperty('--whisper-h', '0px'); };
  }, [current?.id]);
  if (!current) return null;
  const words = current.text.split(/(\s+)/);
  let wi = 0;
  return (
    <div className="dm-whisper-wrap" aria-live="polite">
      <div ref={ref} role="status" className={`dm-whisper mood-${current.mood} ${current.phase}`} key={current.id} data-testid="dm-bubble" aria-label={`Lyra: ${current.text}`}>
        <img className="dm-face" src={art(portraitFor(current.mood))} alt="" />
        <span className="dm-text"><b>Lyra</b><span>{words.map((w, i) => /^\s+$/.test(w) ? w : <span key={i} className="wisp-word" style={{ ['--i' as string]: Math.min(16, wi++) }}>{w}</span>)}</span></span>
        <i className="wisp-motes" aria-hidden />
      </div>
    </div>
  );
}

export function Banter() {
  const { banter } = useFx();
  return <>{banter.map((b) => { const c = COMPANIONS[b.who]; return (
    <div className="banter" key={b.key}><img src={art(c?.portrait)} alt="" /><div><b>{c?.name.split(' ')[0] ?? b.who}</b> {b.text}</div></div>
  ); })}</>;
}
