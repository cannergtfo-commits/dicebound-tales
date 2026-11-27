import { useEffect, useState } from 'react';
import { art, Modal } from './common';
import { DmBubble } from './Overlays';
import { Sheet } from './Panels';
import { deleteFallen, loadFallen, type FallenHero } from '../engine/save';
import { CLASSES, RACES } from '../engine/srd';
import { itemInfo } from '../engine/items';
import { dmLine } from '../dm/dm';
import { setDm } from './fx';
import { ADVENTURES } from '../stories';

const when = (t: number) => new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

/** Hall of the Fallen: read-only archive of dead heroes. */
export function Fallen({ onBack }: { onBack: () => void }) {
  const [list, setList] = useState<FallenHero[]>(loadFallen);
  const [open, setOpen] = useState<FallenHero | null>(null);
  const [del, setDel] = useState<FallenHero | null>(null);
  useEffect(() => { const l = dmLine('fallen'); if (l) setDm(l.text, l.mood); }, []);
  return (
    <div className="page fallen" data-testid="fallen">
      <header className="topbar"><button className="icon-btn" onClick={onBack} aria-label="Back">‹</button><h2>Hall of the Fallen</h2><span className="gold">🕯 {list.length}</span></header>
      <div className="scroll pad">
        <DmBubble compact />
        {list.length === 0 && <p className="hint center">No names on the wall yet. Long may it stay that way.</p>}
        <div className="fallen-list">
          {list.map((f) => (
            <button key={f.id} className="fallen-card" onClick={() => setOpen(f)} data-testid="fallen-card">
              <img src={art(f.hero.portrait)} alt="" />
              <span><b>{f.hero.name}</b><small>Lv {f.hero.level} {RACES[f.hero.race]?.name} {CLASSES[f.hero.cls]?.name}</small><small className="epitaph">☠ {f.death.cause}{f.death.place && f.death.place !== f.death.tale ? ` · ${f.death.place}` : ''}</small><small>{f.death.tale} · {when(f.death.at)}</small></span>
            </button>
          ))}
        </div>
        <p className="hint center small">Fallen heroes are kept on this device. They can be read but never played again.</p>
      </div>
      {open && (
        <Modal title={`In memory of ${open.hero.name}`} onClose={() => setOpen(null)} wide>
          <div className="fallen-view" data-testid="fallen-view">
            <div className="death-card">
              <p><b>☠ {open.death.cause}</b></p>
              <p className="small">{open.death.place && open.death.place !== open.death.tale ? `${open.death.place} · ` : ''}{open.death.tale}{open.death.mission ? ' (guild mission)' : ''} · {when(open.death.at)}</p>
            </div>
            <div className="stat-grid">
              <div><b>{open.stats.missions}</b><small>Missions</small></div>
              <div><b>{open.stats.tales}</b><small>Tales finished</small></div>
              <div><b>{open.stats.endings.length}</b><small>Endings found</small></div>
              <div><b>{open.stats.foes}</b><small>Foes defeated</small></div>
              <div><b>{open.gold}</b><small>Gold at death</small></div>
              <div><b>{open.companions.length}</b><small>Companions</small></div>
            </div>
            <Sheet ch={{ ...open.hero, hp: 0 }} />
            <h4>Gear carried</h4>
            <ul className="conseq">{Object.entries(open.hero.equipped).filter(([, id]) => id).map(([slot, id]) => <li key={slot}>{itemInfo(id!).icon} {itemInfo(id!).name} <small>({slot})</small></li>)}
              {open.inventory.map((i) => <li key={i.id}>{itemInfo(i.id).icon} {itemInfo(i.id).name}{i.qty > 1 ? ` ×${i.qty}` : ''}</li>)}</ul>
            {open.companions.length > 0 && <><h4>Companions</h4><ul className="conseq">{open.companions.map((c) => <li key={c.id}>{c.name}{c.inParty ? ' (fell beside them)' : ''}</li>)}</ul></>}
            {open.stats.endings.length > 0 && <><h4>Endings found</h4><ul className="conseq">{open.stats.endings.map((e) => { const [a, id] = e.split(':'); const adv = ADVENTURES.find((x) => x.id === a); const n = adv?.nodes.find((x) => x.ending?.id === id); return <li key={e}>{adv?.title ?? a}: {n?.ending?.title ?? id}</li>; })}</ul></>}
            {open.consequences.length > 0 && <><h4>Deeds remembered</h4><ul className="conseq">{open.consequences.map((c, i) => <li key={i}>{c}</li>)}</ul></>}
            <p className="hint center small">Read-only. This hero cannot be played or edited.</p>
            <button className="btn ghost wide danger-text" onClick={() => setDel(open)}>Remove from the Hall…</button>
          </div>
        </Modal>
      )}
      {del && (
        <Modal title="Remove this name?" onClose={() => setDel(null)}>
          <p>Remove <b>{del.hero.name}</b> from the Hall of the Fallen for good?</p>
          <div className="ending-buttons">
            <button className="btn danger" onClick={() => { deleteFallen(del.id); setList(loadFallen()); setDel(null); setOpen(null); }}>Remove</button>
            <button className="btn ghost" onClick={() => setDel(null)}>Keep</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
