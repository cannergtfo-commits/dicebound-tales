import { useState } from 'react';
import { art, Modal } from './common';
import { DmBubble } from './Overlays';
import { slotMeta, SLOTS, type SlotId, loadGame } from '../engine/save';
import { CLASSES } from '../engine/srd';

export const GAME_NAME = 'Dicebound Tales';

export function SlotList({ mode, onPick }: { mode: 'load' | 'save'; onPick: (slot: SlotId) => void }) {
  const [, setT] = useState(0);
  return (
    <div className="slots">
      {SLOTS.filter((s) => mode === 'load' || s !== 'auto').map((slot) => {
        const m = slotMeta(slot);
        return (
          <button key={slot} className={`slot ${m ? '' : 'empty'}`} disabled={mode === 'load' && !m} onClick={() => { onPick(slot); setT((x) => x + 1); }}>
            <span className="slot-id">{slot === 'auto' ? 'Autosave' : `Slot ${slot}`}</span>
            {m ? <span className="slot-meta">{m.name} · Lv {m.level} {CLASSES[m.cls as keyof typeof CLASSES]?.name}<br /><small>{m.where} · {new Date(m.updated).toLocaleString()}</small></span> : <span className="slot-meta"><small>empty</small></span>}
          </button>
        );
      })}
    </div>
  );
}

export function Title({ onNew, onLoad, onAbout }: { onNew: () => void; onLoad: (s: SlotId) => boolean; onAbout: () => void }) {
  const [loading, setLoading] = useState(false);
  const hasAuto = !!loadGame('auto');
  return (
    <div className="title-screen" data-testid="title">
      <img className="title-bg" src={art('cover')} alt="" />
      <div className="title-shade" />
      <div className="title-content">
        <div className="logo">
          <div className="logo-d20">⬢</div>
          <h1>{GAME_NAME}</h1>
          <p className="tagline">Tales of Thalorin · narrated by Lyra</p>
        </div>
        <DmBubble />
        <div className="title-buttons">
          {hasAuto && <button className="btn primary" onClick={() => onLoad('auto')}>Continue</button>}
          <button className={`btn ${hasAuto ? '' : 'primary'}`} onClick={onNew}>New Hero</button>
          <button className="btn" onClick={() => setLoading(true)}>Load Game</button>
          <button className="btn ghost" onClick={onAbout}>About & Credits</button>
        </div>
      </div>
      {loading && <Modal title="Load game" onClose={() => setLoading(false)}><SlotList mode="load" onPick={(s) => { onLoad(s); }} /></Modal>}
    </div>
  );
}
