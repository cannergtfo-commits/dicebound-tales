import { useEffect, useRef, useState } from 'react';
import type { GameApi } from './App';
import { useFx, setDm } from './fx';
import { art, Reveal } from './common';
import { Banter } from './Overlays';
import { Panels, PartyStrip, BottomNav, type PanelId } from './Panels';
import { adventure, choicesFor, choose, currentNode, nodeText, campRest, restsLeft } from '../engine/story';
import { evalCond } from '../engine/state';
import { EndingCard } from './Ending';
import { Combat } from './Combat';
import { LevelUp } from './LevelUp';
import { dmLine } from '../dm/dm';
import { RedoBar } from './Redo';
import { clearRedoPoint } from '../engine/redo';

export function Play({ api }: { api: GameApi }) {
  const s = api.s;
  const fx = useFx();
  const [panel, setPanel] = useState<PanelId | null>(null);
  const node = currentNode(s);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [node?.id]);
  useEffect(() => { if (!node) api.go('hub'); }, [node, api]);
  // All hooks must run before the early return below (React hook order).
  const showLevelUp = !fx.busy && !!s.pendingLevels && !s.combat;
  const [lvlOpen, setLvlOpen] = useState(false);
  useEffect(() => { if (showLevelUp) setLvlOpen(true); }, [showLevelUp]);
  if (!node || !s.adventure) return null;
  const adv = adventure(s.adventure);

  const backToTales = () => {
    s.adventure = undefined; s.node = undefined; clearRedoPoint(s); api.save('auto');
    const l = dmLine('outro'); if (l) setDm(l.text, l.mood);
    api.go(adv.kind === 'mission' ? 'missions' : 'hub');
  };
  const clock = adv.clock;
  const day = clock ? (s.counters[clock.key] ?? 1) : 0;
  const stage = clock ? [...clock.stages].reverse().find((st) => day >= st.at) : undefined;

  return (
    <div className="page play" data-testid="play">
      <header className="topbar">
        <button className="icon-btn" onClick={() => setPanel('menu')} aria-label="Menu">☰</button>
        <h2 className="adv-title">{adv.title}</h2>
        <span className="gold">🪙 {s.gold}</span>
      </header>
      {clock && (
        <div className={`clock-bar ${day >= clock.max - 2 ? 'urgent' : ''}`} data-testid="clock">
          <span className="clock-label">⏳ {clock.label} {day}<small>/{clock.max}</small></span>
          <span className="clock-pips">{Array.from({ length: clock.max }).map((_, i) => <i key={i} className={i < day ? 'on' : ''} />)}</span>
          {stage && <span className="clock-stage">{stage.text}</span>}
        </div>
      )}
      {adv.kind === 'mission' && <div className="clock-bar mission-bar">📜 Mission · {adv.mission?.giver}</div>}
      <div className="redo-row"><RedoBar api={api} /></div>
      {s.combat ? (
        <Combat api={api} />
      ) : (
        <div className="scroll story" ref={scroller}>
          <div className="scene" key={node.scene ?? adv.cover}>
            <img src={art(node.scene ?? adv.cover)} alt="" />
            {node.title && <div className="scene-title">{node.title}</div>}
          </div>
          <div className="narration pad">
            {nodeText(s, node).map((p, i) => <p key={node.id + i} className="para"><Reveal text={p} delay={i * 250} /></p>)}
            <Banter />
            {node.ending ? (
              <EndingCard s={s} node={node} onNext={backToTales} onTitle={() => { backToTales(); api.go('title'); }} />
            ) : (
              <div className="choices" data-testid="choices">
                {choicesFor(s).map((c) => {
                  const k = c.choice.check;
                  const adv = k?.adv && evalCond(s, k.adv);
                  const dis = k?.dis && evalCond(s, k.dis);
                  return (
                    <button key={c.index} className={`choice ${c.enabled ? '' : 'locked'} ${k ? 'has-check' : ''}`} disabled={!c.enabled || fx.busy}
                      onClick={() => api.act((g, ev) => choose(g, c.index, ev))}>
                      <span className="choice-text">{c.enabled ? '' : '🔒 '}{c.label}</span>
                      {c.tag && <span className="choice-tag">{k ? '🎲 ' : '◆ '}{c.tag}{adv && <em className="adv"> ADV</em>}{dis && <em className="dis"> DIS</em>}</span>}
                      {c.hint && <span className="choice-hint">{c.hint}</span>}
                    </button>
                  );
                })}
                {restsLeft(s) > 0 && s.hero.hp < s.hero.maxHp && (
                  <button className="choice rest" disabled={fx.busy} onClick={() => api.act((g, ev) => campRest(g, ev))}>
                    <span className="choice-text">🔥 Make camp: short rest</span><span className="choice-tag">{restsLeft(s)} left this tale · heal half HP, recover some abilities</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      <PartyStrip s={s} onOpen={() => setPanel('party')} />
      <BottomNav setPanel={setPanel} />
      <Panels api={api} panel={panel} setPanel={setPanel} />
      {lvlOpen && <LevelUp api={api} onDone={() => { setLvlOpen(!!s.pendingLevels); api.refresh(); }} />}
    </div>
  );
}
