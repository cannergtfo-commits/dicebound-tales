import { useState } from 'react';
import type { GameApi } from './App';
import { art } from './common';
import { DmBubble } from './Overlays';
import { Panels, type PanelId } from './Panels';
import { startAdventure } from '../engine/story';
import { BANDS, bandFor, ensureBoard, lockedTeasers, missionById, missionDone, refreshBoard, refreshCost } from '../engine/profile';
import { itemInfo } from '../engine/items';
import { dmLine } from '../dm/dm';
import { setDm } from './fx';

export function Missions({ api }: { api: GameApi }) {
  const s = api.s;
  const [panel, setPanel] = useState<PanelId | null>(null);
  const board = ensureBoard(s);
  const band = bandFor(s.hero.level);
  const begin = (id: string) => { const l = dmLine('missionStart'); if (l) setDm(l.text, l.mood); api.act((g, ev) => startAdventure(g, id, ev)); api.go('play'); };
  const cost = refreshCost(s);
  return (
    <div className="page missions" data-testid="missions">
      <header className="topbar"><button className="icon-btn" onClick={() => api.go('hub')} aria-label="Back">‹</button><h2>Missions Board</h2><span className="gold">🪙 {s.gold}</span></header>
      <div className="scroll">
        <div className="board-hero"><img src={art('scene_missions')} alt="" /><div className="board-caption"><b>The Gilded Griffin · Notice Board</b><small>{BANDS[band].name} rank (levels {BANDS[band].min}-{BANDS[band].max}) · new notices every day</small></div></div>
        <div className="pad">
          <DmBubble compact />
          <div className="notices">
            {board.offers.map((id) => { const m = missionById(id); if (!m) return null; const mm = m.mission!; const done = missionDone(s, id); return (
              <div key={id} className={`notice band-${mm.band}`} data-testid="notice">
                <div className="notice-pin" />
                <div className="notice-head"><span className="notice-icon">{mm.icon}</span><div><h3>{m.title}</h3><small>{BANDS[mm.band].name} · Lv {mm.minLevel}-{mm.maxLevel} · from {mm.giver}</small></div></div>
                <p>{m.blurb}</p>
                <div className="notice-reward"><span>⭐ {mm.reward.xp} XP</span><span>🪙 {mm.reward.gold}</span>{mm.reward.items?.map((i) => <span key={i}>{itemInfo(i).icon} {itemInfo(i).name}</span>)}<span className={`tag ${mm.repeatable ? 'rep' : 'once'}`}>{mm.repeatable ? `Bounty${done ? ` · done ×${done}` : ''}` : 'Contract · once'}</span></div>
                <button className="btn primary" onClick={() => begin(id)}>Take the job</button>
              </div>
            ); })}
            {board.offers.length === 0 && <p className="hint">The board is empty. Check back tomorrow, or post new notices.</p>}
            {lockedTeasers(s).map((m) => (
              <div key={m.id} className="notice locked"><div className="notice-head"><span className="notice-icon">🔒</span><div><h3>{m.title}</h3><small>Requires level {m.mission!.minLevel}</small></div></div><p>{m.blurb}</p></div>
            ))}
          </div>
          <button className="btn wide" onClick={() => api.act((g, ev) => { refreshBoard(g, ev); })} data-testid="refresh-board">📜 Post new notices {cost ? `(${cost} gold)` : '(free today)'}</button>
          <p className="hint center">Bounties can be repeated. Contracts pay more, once. Rewards and foes scale with rank.</p>
        </div>
      </div>
      <Panels api={api} panel={panel} setPanel={setPanel} />
    </div>
  );
}
