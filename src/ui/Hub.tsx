import { useState } from 'react';
import type { GameApi } from './App';
import { art, Modal } from './common';
import { DmBubble } from './Overlays';
import { RedoPips } from './Redo';
import { MAX_REDO, redoCount } from '../engine/redo';
import { loadFallen } from '../engine/save';
import { Panels, PartyStrip, type PanelId } from './Panels';
import { WorldChips } from './Ending';
import { CLASSES, RACES, XP_LEVELS, MAX_LEVEL } from '../engine/srd';
import { armorClass, nextLevelXp } from '../engine/rules';
import { stats } from '../engine/state';
import { itemInfo } from '../engine/items';
import { PORTRAITS, endingsProgress, renameHero, setPortrait, ensureBoard } from '../engine/profile';
import { ADVENTURES } from '../stories';
import { GAME_NAME } from './Title';

/** The Hero Profile: the persistent home screen between tales and missions. */
export function Hub({ api }: { api: GameApi }) {
  const s = api.s; const h = s.hero; const st = stats(s);
  const fallenN = loadFallen().length;
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [edit, setEdit] = useState(false);
  const [showEnds, setShowEnds] = useState(false);
  const nxt = nextLevelXp(h.level);
  const xpPct = nxt ? Math.min(100, ((h.xp - XP_LEVELS[h.level]) / (nxt - XP_LEVELS[h.level])) * 100) : 100;
  const ends = endingsProgress(s);
  const board = ensureBoard(s);
  return (
    <div className="page hub" data-testid="hub">
      <header className="topbar"><button className="icon-btn" onClick={() => setPanel('menu')} aria-label="Menu">☰</button><h2>Hero Profile</h2><span className="gold">🪙 {s.gold}</span></header>
      <div className="scroll pad">
        <div className="profile-card">
          <button className="profile-portrait" onClick={() => setEdit(true)} aria-label="Edit hero">
            <img src={art(h.portrait)} alt="" />
            <span className="lvl-badge">{h.level}</span>
          </button>
          <div className="profile-main">
            <h2 className="profile-name">{h.name} <button className="link-btn" onClick={() => setEdit(true)}>✎</button></h2>
            <div className="profile-sub">{RACES[h.race].name} {CLASSES[h.cls].name} · Level {h.level}{h.level >= MAX_LEVEL ? ' (max)' : ''}</div>
            <div className="xpbar"><i style={{ width: `${xpPct}%` }} /><span>{nxt ? `${h.xp} / ${nxt} XP` : `${h.xp} XP · max level`}</span></div>
            <div className="profile-vitals"><span>❤️ {h.hp}/{h.maxHp}</span><span>🛡 AC {armorClass(h)}</span><span>🪙 {s.gold}</span><span className="hub-redo" data-testid="hub-redo">⏪ <RedoPips n={redoCount(s)} /> {redoCount(s)}/{MAX_REDO}</span></div>
          </div>
        </div>
        <div className="equip-strip">
          {(['weapon', 'armor', 'shield', 'trinket'] as const).map((slot) => { const id = h.equipped[slot]; const it = id ? itemInfo(id) : null; return (
            <button key={slot} className="eq-chip" onClick={() => setPanel('bag')}><small>{slot}</small><b>{it ? `${it.icon} ${it.name}` : '—'}</b></button>
          ); })}
        </div>
        <DmBubble compact />
        <div className="hub-actions">
          <button className="hub-tile tales" onClick={() => api.go('select')} data-testid="go-tales"><img src={art('cover')} alt="" /><span><b>📖 Tales</b><small>{ADVENTURES.length} stories · {ends.count}/{ends.all.length} endings</small></span></button>
          <button className="hub-tile missions" onClick={() => api.go('missions')} data-testid="go-missions"><img src={art('scene_missions')} alt="" /><span><b>📜 Missions Board</b><small>{board.offers.length} notices posted · {st.missions} done</small></span></button>
          <button className="hub-tile shop" onClick={() => api.go('shop')} data-testid="go-shop"><img src={art('scene_shop')} alt="" /><span><b>⚖️ Brisk & Daughters Outfitters</b><small>Gear, potions & wonders</small></span></button>
        </div>
        <div className="hub-row">
          <button className="btn" onClick={() => setPanel('sheet')}>📋 Sheet</button>
          <button className="btn" onClick={() => setPanel('bag')}>🎒 Inventory</button>
          <button className="btn" onClick={() => setPanel('party')}>👥 Party</button>
        </div>
        <button className="btn wide fallen-btn" onClick={() => api.go('fallen')} data-testid="go-fallen">🕯 Hall of the Fallen{fallenN ? ` (${fallenN})` : ''}<small>Heroes who did not come home. Death is permanent here.</small></button>
        <h3 className="sec-title">Deeds</h3>
        <div className="stat-grid" data-testid="stats">
          <div><b>{st.missions}</b><small>Missions completed</small></div>
          <div><b>{st.tales}</b><small>Tales finished</small></div>
          <div><b>{ends.count}<em>/{ends.all.length}</em></b><small>Endings found</small></div>
          <div><b>{st.foes}</b><small>Foes defeated</small></div>
          <div><b>{st.goldEarned}</b><small>Gold earned</small></div>
          <div><b>{Object.values(s.companions).filter((c) => c.met).length}</b><small>Companions met</small></div>
        </div>
        <button className="btn wide" onClick={() => setShowEnds((x) => !x)}>{showEnds ? 'Hide' : 'Show'} endings collection</button>
        {showEnds && (
          <div className="endings-list">
            {ADVENTURES.map((a) => (
              <div key={a.id} className="end-group"><h4>{a.title}</h4>
                {ends.all.filter((e) => e.adv.id === a.id).map((e) => ends.found.has(e.key)
                  ? <span key={e.key} className={`ending-badge tone-${e.node.ending!.tone}`}>✓ {e.node.ending!.title}</span>
                  : <span key={e.key} className="ending-badge unknown">??? </span>)}
              </div>
            ))}
          </div>
        )}
        <WorldChips s={s} />
        <PartyStrip s={s} onOpen={() => setPanel('party')} />
        <p className="hint center">{GAME_NAME} · your hero is saved automatically on this device.</p>
      </div>
      <Panels api={api} panel={panel} setPanel={setPanel} />
      {edit && <EditHero api={api} onClose={() => setEdit(false)} />}
    </div>
  );
}

function EditHero({ api, onClose }: { api: GameApi; onClose: () => void }) {
  const s = api.s;
  const [name, setName] = useState(s.hero.name);
  const [portrait, setP] = useState(s.hero.portrait);
  return (
    <Modal title="Edit hero" onClose={onClose}>
      <div className="edit-hero" data-testid="edit-hero">
        <label className="field">Name<input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /></label>
        <div className="portrait-grid">
          {PORTRAITS.map((p) => <button key={p} className={`pg ${p === portrait ? 'on' : ''}`} onClick={() => setP(p)}><img src={art(p)} alt={p} /></button>)}
        </div>
        <p className="hint">Race, class and ability scores are part of your hero's story. To play a different one, start a New Hero from the title screen (use a save slot to keep this one).</p>
        <button className="btn primary wide" onClick={() => { renameHero(s, name); setPortrait(s, portrait); api.save('auto'); api.refresh(); onClose(); }}>Save</button>
      </div>
    </Modal>
  );
}
