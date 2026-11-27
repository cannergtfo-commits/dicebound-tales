import { ASI_LEVELS } from '../engine/srd';
import { useState } from 'react';
import type { GameApi } from './App';
import type { Ability } from '../engine/types';
import { ABILITIES } from '../engine/types';
import { ABILITY_SHORT, CLASSES } from '../engine/srd';
import { applyLevelUp } from '../engine/state';
import type { LevelUpResult } from '../engine/rules';
import { mod, fmtMod } from '../engine/rules';
import { Die } from './Dice';
import { pushToast } from './fx';

export function LevelUp({ api, onDone }: { api: GameApi; onDone: () => void }) {
  const s = api.s; const h = s.hero;
  const lvl = h.level + 1;
  const c = CLASSES[h.cls];
  const asiLevel = ASI_LEVELS.includes(lvl);
  const [asi, setAsi] = useState<Ability[]>([]);
  const [result, setResult] = useState<LevelUpResult | null>(null);
  const [rolling, setRolling] = useState(false);
  const toggle = (a: Ability) => {
    const cur = asi.filter((x) => x === a).length;
    if (asi.length < 2 && h.scores[a] + cur < 20) setAsi([...asi, a]);
    else if (cur) { const i = asi.lastIndexOf(a); setAsi(asi.filter((_, j) => j !== i)); }
  };
  const go = (mode: 'avg' | 'roll') => {
    if (asiLevel && asi.length < 2) return;
    if (mode === 'roll') setRolling(true);
    setTimeout(() => {
      const r = applyLevelUp(s, mode, asiLevel ? asi : undefined);
      setRolling(false); setResult(r);
      if (r) pushToast(`⭐ Level ${r.level}! +${r.hpGain} max HP`, 'level');
    }, mode === 'roll' ? 900 : 0);
  };
  return (
    <div className="modal-back levelup" data-testid="levelup">
      <div className="modal">
        <header className="modal-head"><h2>⭐ Level {result ? result.level : lvl}!</h2></header>
        <div className="modal-body">
          {!result ? (<>
            <p>New at level {lvl}: <b>{(c.features[lvl] ?? ['More hit points']).join(', ')}</b></p>
            {asiLevel && (<>
              <h4>Ability Score Improvement (pick 2 points)</h4>
              <div className="ability-grid">
                {ABILITIES.map((a) => { const add = asi.filter((x) => x === a).length; return (
                  <div key={a} className={`ab ${add ? 'sel' : ''}`} onClick={() => toggle(a)}>
                    <span className="ab-name">{ABILITY_SHORT[a]}</span><span className="ab-score">{h.scores[a] + add}</span><span className="ab-mod">{fmtMod(mod(h.scores[a] + add))}</span>{add > 0 && <small>+{add}</small>}
                  </div>); })}
              </div>
            </>)}
            <h4>Hit points (d{c.hitDie} {fmtMod(mod(h.scores.con))})</h4>
            {rolling ? <div className="center"><Die value={1} sides={c.hitDie} spinning size={90} /></div> : (
              <div className="row">
                <button className="btn primary" disabled={asiLevel && asi.length < 2} onClick={() => go('avg')}>Take average ({Math.floor(c.hitDie / 2) + 1})</button>
                <button className="btn" disabled={asiLevel && asi.length < 2} onClick={() => go('roll')}>🎲 Roll d{c.hitDie}</button>
              </div>
            )}
          </>) : (<>
            <p className="big-gain">+{result.hpGain} max HP{result.hpRoll !== undefined ? ` (rolled ${result.hpRoll})` : ''}</p>
            {result.features.length > 0 && <ul className="features">{result.features.map((f) => <li key={f}>{f}</li>)}</ul>}
            <button className="btn primary wide" onClick={() => { setResult(null); setAsi([]); onDone(); }}>{s.pendingLevels ? 'Next level ›' : 'Onward ›'}</button>
          </>)}
        </div>
      </div>
    </div>
  );
}
