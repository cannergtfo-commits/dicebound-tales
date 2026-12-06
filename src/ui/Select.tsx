import { ADVENTURES } from '../stories';
import type { GameApi } from './App';
import { art } from './common';
import { startAdventure } from '../engine/story';
import { evalCond } from '../engine/state';
import { CLASSES, RACES } from '../engine/srd';
import { useState } from 'react';
import { Panels, type PanelId, PartyStrip } from './Panels';
import { WorldChips } from './Ending';

export function Select({ api }: { api: GameApi }) {
  const s = api.s;
  const [panel, setPanel] = useState<PanelId | null>(null);
  const begin = (id: string) => { api.act((g, ev) => startAdventure(g, id, ev)); api.go('play'); };
  return (
    <div className="page select" data-testid="select">
      <header className="topbar"><button className="icon-btn" onClick={() => api.go('hub')} aria-label="Back">‹</button><h2>Choose a tale</h2><span className="gold">🪙 {s.gold}</span></header>
      <div className="scroll pad">
        <div className="hero-mini" onClick={() => setPanel('sheet')}>
          <img src={art(s.hero.portrait)} alt="" />
          <div><b>{s.hero.name}</b><small>Level {s.hero.level} {RACES[s.hero.race].name} {CLASSES[s.hero.cls].name}</small></div>
          <span className="chev">Sheet ›</span>
        </div>
        <WorldChips s={s} />
        {ADVENTURES.map((a, i) => {
          const done = s.completed[a.id];
          const end = done ? a.nodes.find((n) => n.ending?.id === done || n.id === done)?.ending : undefined;
          const locked = !!a.requires && !evalCond(s, a.requires.if);
          return (
            <div key={a.id} className="adv-card">
              <img src={art(a.cover)} alt="" />
              <div className="adv-body">
                <span className="adv-num">Tale {i + 1} · {a.levelHint ? `Suggested ${a.levelHint}` : `Level ${a.minLevel}+`}{a.clock ? ' · ⏳ timed' : ''}</span>
                <h3>{a.title}</h3>
                <p>{a.blurb}</p>
                {end && <span className={`ending-badge tone-${end.tone}`}>Last ending: {end.title}</span>}
                {locked ? <p className="hint" data-testid={`locked-${a.id}`}>🔒 {a.requires!.hint}</p> : <button className="btn primary" onClick={() => begin(a.id)}>{done ? 'Play again' : 'Begin'}</button>}
              </div>
            </div>
          );
        })}
        <PartyStrip s={s} onOpen={() => setPanel('party')} />
      </div>
      <Panels api={api} panel={panel} setPanel={setPanel} />
    </div>
  );
}
