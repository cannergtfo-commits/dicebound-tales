import { useEffect, useState } from 'react';
import type { GameApi } from './App';
import { art, Modal } from './common';
import { DmBubble } from './Overlays';
import { RedoPips, doRedo } from './Redo';
import { canRedo, redoCount } from '../engine/redo';
import { CLASSES, RACES } from '../engine/srd';
import { useFx } from './fx';

/** Shown when the hero dies. A Redo undoes the fatal turn; otherwise permadeath. */
export function Death({ api }: { api: GameApi }) {
  const s = api.s; const d = s.dead!; const h = s.hero;
  const fx = useFx();
  const [confirm, setConfirm] = useState(false);
  const [lit, setLit] = useState(false);
  useEffect(() => { if (fx.busy) return; const t = window.setTimeout(() => setLit(true), 400); return () => window.clearTimeout(t); }, [fx.busy]);
  const n = redoCount(s); const can = canRedo(s);
  return (
    <div className="page death" data-testid="death">
      <div className="death-bg"><img src={art(h.portrait)} alt="" /></div>
      <div className={`scroll pad death-body ${fx.busy ? 'pending' : ''}`}>
        <div className={`death-candle ${lit ? 'out' : ''}`}>🕯</div>
        <h1 className="death-title">{h.name} has fallen</h1>
        <p className="death-sub">Level {h.level} {RACES[h.race].name} {CLASSES[h.cls].name}</p>
        <div className="death-card">
          <p><b>☠ {d.cause}</b></p>
          <p className="small">{d.place && d.place !== d.tale ? `${d.place} · ` : ''}{d.tale}{d.mission ? ' (guild mission)' : ''}</p>
          <p className="small">Three death saves failed. No one was left standing to help.</p>
        </div>
        <DmBubble />
        {can ? (
          <div className="death-redo">
            <p className="hint center">The hourglass still has sand in it. <RedoPips n={n} big /></p>
            <button className="btn primary wide redo-glow" disabled={fx.busy} onClick={() => doRedo(api)} data-testid="death-redo">⏪ Use Redo: rewind to {s.redoPoint!.label}</button>
            <p className="hint center small">{n - 1} Redo left afterwards.</p>
          </div>
        ) : (
          <p className="hint center">{n === 0 ? 'No Redo charges left. The hourglass is empty.' : 'There is nothing left to rewind.'}</p>
        )}
        <button className={`btn ${can ? 'ghost' : 'danger'} wide`} disabled={fx.busy} onClick={() => setConfirm(true)} data-testid="accept-fate">🕯 {can ? 'Decline the Redo and accept fate' : 'Accept fate'}</button>
        <p className="hint center small">A fallen hero goes to the Hall of the Fallen (read-only). You will create a new hero.</p>
      </div>
      {confirm && (
        <Modal title="Accept fate?" onClose={() => setConfirm(false)}>
          <div className="redo-confirm" data-testid="fate-confirm">
            <p><b>{h.name}</b> will be laid to rest in the Hall of the Fallen. Their saves are erased, and this cannot be undone.</p>
            <div className="ending-buttons">
              <button className="btn danger" onClick={() => { setConfirm(false); api.endHero(); }} data-testid="fate-yes">Lay {h.name.split(' ')[0]} to rest</button>
              <button className="btn ghost" onClick={() => setConfirm(false)}>Wait</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
