import { useState } from 'react';
import type { Character, GameState, Difficulty } from '../engine/types';
import { ABILITIES } from '../engine/types';
import { ABILITY_SHORT, ATTITUDE_NAMES, BACKGROUNDS, CLASSES, RACES, SKILL_ABILITY, SKILL_NAME, ITEMS } from '../engine/srd';
import { armorClass, attackBonus, damageMod, fmtMod, initiativeMod, knownSpells, mod, nextLevelXp, profBonus, saveMod, skillMod, spellAttackBonus, spellDc, weaponOf, cantripDice, sneakDice } from '../engine/rules';
import { party } from '../engine/state';
import { COMPANIONS } from '../engine/companions';
import { itemInfo, equip, unequip, useItemOutside, equipSlotOf } from '../engine/items';
import { DIFFICULTY } from '../engine/combat';
import { XP_LEVELS } from '../engine/srd';
import type { GameApi } from './App';
import { whisperHistory } from '../dm/whisper';
import { art, CondChips, HpBar, Modal, Tabs } from './common';
import { SlotList } from './Title';
import { pushToast } from './fx';

export type PanelId = 'sheet' | 'bag' | 'party' | 'log' | 'menu';

export function PartyStrip({ s, onOpen }: { s: GameState; onOpen?: () => void }) {
  return (
    <div className="party-strip" onClick={onOpen}>
      {party(s).map((c) => (
        <div className="ps-member" key={c.id} data-fx={c.id}>
          <img src={art(c.portrait)} alt="" />
          <div className="ps-info"><b>{c.name.split(' ')[0]}</b><HpBar id={c.id} hp={c.hp} max={c.maxHp} temp={c.tempHp} small /></div>
        </div>
      ))}
    </div>
  );
}

const RES_NAME: Record<string, string> = { secondWind: 'Second Wind', actionSurge: 'Action Surge', rage: 'Rage', layOnHands: 'Lay on Hands (HP pool)', inspiration: 'Bardic Inspiration', arcaneRecovery: 'Arcane Recovery', breath: 'Breath Weapon', relentless: 'Relentless Endurance' };

export function Sheet({ ch }: { ch: Character }) {
  const c = CLASSES[ch.cls]; const w = weaponOf(ch);
  const nxt = nextLevelXp(ch.level);
  const xpPct = nxt ? ((ch.xp - XP_LEVELS[ch.level]) / (nxt - XP_LEVELS[ch.level])) * 100 : 100;
  const spells = knownSpells(ch).filter((sp) => sp.level === 0 || (ch.maxSlots[sp.level - 1] ?? 0) > 0);
  const features = Object.entries(c.features).filter(([l]) => Number(l) <= ch.level).flatMap(([l, f]) => f.map((x) => `${x} (Lv ${l})`));
  return (
    <div className="sheet" data-testid="sheet">
      <div className="sheet-head">
        <img src={art(ch.portrait)} alt="" />
        <div>
          <h3>{ch.name}</h3>
          <p>Level {ch.level} {RACES[ch.race].name} {c.name}</p>
          <p className="small">{BACKGROUNDS.find((b) => b.id === ch.background)?.name ?? ''}</p>
          {!ch.isCompanion && <div className="xpbar"><div style={{ width: `${Math.max(0, Math.min(100, xpPct))}%` }} /><span>XP {ch.xp}{nxt ? ` / ${nxt}` : ' (max level)'}</span></div>}
        </div>
      </div>
      <HpBar id={ch.id} hp={ch.hp} max={ch.maxHp} temp={ch.tempHp} />
      <div className="stat-row">
        <div><span>AC</span><b>{armorClass(ch)}</b></div>
        <div><span>Prof</span><b>{fmtMod(profBonus(ch.level))}</b></div>
        <div><span>Init</span><b>{fmtMod(initiativeMod(ch))}</b></div>
        <div><span>Speed</span><b>{RACES[ch.race].speed}</b></div>
        <div><span>Hit Die</span><b>d{c.hitDie}</b></div>
      </div>
      <CondChips list={ch.conditions} />
      <h4>Abilities</h4>
      <div className="ability-grid sheet-ab">
        {ABILITIES.map((a) => (
          <div className={`ab ${c.primary.includes(a) ? 'primary' : ''}`} key={a}>
            <span className="ab-name">{ABILITY_SHORT[a]}</span><span className="ab-score">{ch.scores[a]}</span><span className="ab-mod">{fmtMod(mod(ch.scores[a]))}</span>
            <small className={ch.saves.includes(a) ? 'prof' : ''}>save {fmtMod(saveMod(ch, a))}{ch.saves.includes(a) ? ' ●' : ''}</small>
          </div>
        ))}
      </div>
      <h4>Attack</h4>
      <div className="kv"><span>{w.name}</span><b>{fmtMod(attackBonus(ch, w))} to hit · {w.dice}{fmtMod(damageMod(ch, w))} {w.type}</b></div>
      {ch.cls === 'rogue' && <div className="kv"><span>Sneak Attack</span><b>+{sneakDice(ch)}</b></div>}
      {(ch.equipped.armor || ch.equipped.shield || ch.equipped.trinket) && <div className="kv"><span>Gear</span><b>{[ch.equipped.armor, ch.equipped.shield, ch.equipped.trinket].filter(Boolean).map((x) => itemInfo(x!).name).join(', ')}</b></div>}
      <h4>Skills</h4>
      <div className="skills">
        {(Object.keys(SKILL_NAME) as (keyof typeof SKILL_NAME)[]).map((k) => (
          <div key={k} className={`skill ${ch.skills.includes(k) ? 'prof' : ''}`}><span className="dot">{ch.skills.includes(k) ? '●' : '○'}</span><span>{SKILL_NAME[k]} <em>{ABILITY_SHORT[SKILL_ABILITY[k]]}</em></span><b>{fmtMod(skillMod(ch, k))}</b></div>
        ))}
      </div>
      {spells.length > 0 && (<>
        <h4>Spells <small>DC {spellDc(ch)} · attack {fmtMod(spellAttackBonus(ch))}</small></h4>
        <div className="slots-row">{ch.maxSlots.map((m, i) => m > 0 && <div key={i} className="slot-pips"><span>Lv {i + 1}</span>{Array.from({ length: m }).map((_, j) => <i key={j} className={j < (ch.slots[i] ?? 0) ? 'full' : ''} />)}</div>)}</div>
        <div className="spell-list">{spells.map((sp) => <div key={sp.id} className="spell"><b>{sp.name}</b> <em>{sp.level === 0 ? 'cantrip' : `level ${sp.level}`}</em><small>{sp.level === 0 && sp.dice ? sp.desc.replace(sp.dice, cantripDice(ch, sp)) : sp.desc}</small></div>)}</div>
      </>)}
      <h4>Features & traits</h4>
      <ul className="features">{features.map((f) => <li key={f}>{f}</li>)}{RACES[ch.race].traits.map((t) => <li key={t} className="race">{t}</li>)}</ul>
      {Object.keys(ch.resources).length > 0 && (<><h4>Resources</h4><div className="res">{Object.entries(ch.resources).map(([k, v]) => <span key={k} className="chip">{RES_NAME[k] ?? k}: {v}</span>)}</div></>)}
    </div>
  );
}

function SheetPanel({ s }: { s: GameState }) {
  const members = party(s);
  const [who, setWho] = useState('hero');
  const ch = members.find((m) => m.id === who) ?? s.hero;
  return (<>
    {members.length > 1 && <Tabs value={ch.id} onChange={setWho} items={members.map((m) => ({ id: m.id, label: m.name.split(' ')[0] }))} />}
    <Sheet ch={ch} />
  </>);
}

function Bag({ api }: { api: GameApi }) {
  const s = api.s; const members = party(s);
  const [who, setWho] = useState('hero');
  const target = members.find((m) => m.id === who) ?? s.hero;
  const inCombat = !!s.combat;
  return (
    <div className="bag" data-testid="bag">
      <div className="bag-top"><span className="gold">🪙 {s.gold} gold</span>{members.length > 1 && <label className="who">for <select value={who} onChange={(e) => setWho(e.target.value)}>{members.map((m) => <option key={m.id} value={m.id}>{m.name.split(' ')[0]}</option>)}</select></label>}</div>
      <h4>Equipped ({target.name.split(' ')[0]})</h4>
      <div className="equip-grid">
        {(['weapon', 'armor', 'shield', 'trinket'] as const).map((slot) => { const id = target.equipped[slot]; const it = id ? itemInfo(id) : null; return (
          <div className="eq" key={slot}><span className="eq-slot">{slot}</span>{it ? <><b>{it.icon} {it.name}</b><small>{it.desc}</small>{!inCombat && <button className="btn tiny" onClick={() => api.act((g, ev) => unequip(g, target.id, slot, ev))}>Unequip</button>}</> : <small className="dim-text">empty</small>}</div>
        ); })}
      </div>
      <h4>Pack</h4>
      {s.inventory.length === 0 && <p className="hint">Your pack is empty.</p>}
      <div className="items">
        {s.inventory.map((i) => { const it = itemInfo(i.id); const slot = equipSlotOf(i.id); const usable = !!ITEMS[i.id]?.heal; return (
          <div className={`item k-${it.kind}`} key={i.id}>
            <span className="item-icon">{it.icon}</span>
            <div className="item-body"><b>{it.name}{i.qty > 1 ? ` ×${i.qty}` : ''}</b><small>{it.desc}</small></div>
            <div className="item-acts">
              {slot && !inCombat && <button className="btn tiny" onClick={() => api.act((g, ev) => equip(g, target.id, i.id, ev))}>Equip</button>}
              {usable && !inCombat && <button className="btn tiny" disabled={target.hp >= target.maxHp} onClick={() => api.act((g, ev) => useItemOutside(g, target.id, i.id, ev))}>Use</button>}
            </div>
          </div>
        ); })}
      </div>
      {inCombat && <p className="hint">Use items from the combat menu. Gear can't be swapped mid-fight.</p>}
    </div>
  );
}

function approvalLabel(n: number) { return n >= 6 ? 'Devoted' : n >= 3 ? 'Friendly' : n >= 1 ? 'Warm' : n <= -3 ? 'Hostile' : n <= -1 ? 'Wary' : 'Neutral'; }

function PartyPanel({ s }: { s: GameState }) {
  const met = Object.values(s.companions).filter((c) => c.met);
  const atts = Object.entries(s.attitudes);
  return (
    <div className="party-panel" data-testid="party">
      {met.length === 0 && <p className="hint">No companions yet. Keep your eyes open: Thalorin is full of people worth knowing.</p>}
      {met.map((c) => { const d = COMPANIONS[c.id]; const pct = Math.max(0, Math.min(100, ((c.approval + 4) / 12) * 100)); return (
        <div key={c.id} className={`comp-card ${c.inParty ? 'in' : ''} ${c.left ? 'left' : ''}`}>
          <img src={art(d.portrait)} alt="" />
          <div className="comp-body">
            <b>{d.name}</b> <small>{d.title}</small>
            <div className="comp-status">{c.left ? 'Left you' : c.inParty ? 'In party' : 'Not travelling with you'} · Lv {c.char.level} {CLASSES[c.char.cls].name}{c.inParty && <> · HP {c.char.hp}/{c.char.maxHp}</>}</div>
            <div className="approval"><span>Approval: {approvalLabel(c.approval)} ({c.approval > 0 ? '+' : ''}{c.approval})</span><div className="ap-bar"><div style={{ width: `${pct}%` }} /></div></div>
            <p className="small">{d.personality}</p>
            <p className="small"><b>Likes:</b> {d.likes} · <b>Dislikes:</b> {d.dislikes}</p>
            <p className="small quest">🗝 {d.quest}</p>
          </div>
        </div>
      ); })}
      {atts.length > 0 && (<>
        <h4>Reputation</h4>
        <div className="atts">{atts.map(([k, v]) => <div key={k} className="kv"><span>{ATTITUDE_NAMES[k] ?? k}</span><b className={v > 0 ? 'pos' : v < 0 ? 'neg' : ''}>{v > 0 ? '+' : ''}{v}</b></div>)}</div>
      </>)}
    </div>
  );
}

function LogPanel({ s }: { s: GameState }) {
  const [filter, setFilter] = useState<'all' | 'roll' | 'combat' | 'story' | 'lyra'>('all');
  const asides = filter === 'lyra' ? [...whisperHistory()].reverse() : [];
  const list = [...s.log].reverse().filter((l) => filter === 'all' || l.kind === filter || (filter === 'story' && (l.kind === 'party' || l.kind === 'system')));
  return (<div data-testid="log">
    <Tabs value={filter} onChange={setFilter} items={[{ id: 'all', label: 'All' }, { id: 'story', label: 'Story' }, { id: 'roll', label: 'Rolls' }, { id: 'combat', label: 'Combat' }, { id: 'lyra', label: 'Lyra' }]} />
    {filter === 'lyra' ? <div className="log">{asides.length ? asides.map((h, i) => <div key={i} className="log-line k-lyra">“{h.text}”</div>) : <div className="log-line k-system">Lyra has been quiet so far.</div>}</div> :
    <div className="log">{list.slice(0, 300).map((l, i) => <div key={i} className={`log-line k-${l.kind}`}>{l.t}</div>)}</div>}
  </div>);
}

function Menu({ api, close }: { api: GameApi; close: () => void }) {
  const [mode, setMode] = useState<'main' | 'save' | 'load'>('main');
  const st = api.settings;
  if (mode === 'save') return <><SlotList mode="save" onPick={(slot) => { if (api.save(slot)) pushToast(`💾 Saved to slot ${slot}`, 'info'); else pushToast('Save failed', 'bad'); }} /><button className="btn ghost wide" onClick={() => setMode('main')}>‹ Back</button></>;
  if (mode === 'load') return <><SlotList mode="load" onPick={(slot) => { if (api.load(slot)) { pushToast('Loaded', 'info'); close(); } }} /><button className="btn ghost wide" onClick={() => setMode('main')}>‹ Back</button></>;
  return (
    <div className="menu">
      <button className="btn wide" onClick={() => setMode('save')} disabled={!!api.s.combat}>💾 Save game{api.s.combat ? ' (not during combat)' : ''}</button>
      <button className="btn wide" onClick={() => setMode('load')}>📂 Load game</button>
      <h4>Settings</h4>
      <div className="setting"><span>Effects speed</span><Tabs value={st.fxSpeed} onChange={(v) => api.setSettings({ ...st, fxSpeed: v })} items={[{ id: 'normal', label: 'Normal' }, { id: 'fast', label: 'Fast' }]} /></div>
      <div className="setting"><span>Screen shake</span><Tabs value={st.shake ? 'on' : 'off'} onChange={(v) => api.setSettings({ ...st, shake: v === 'on' })} items={[{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }]} /></div>
      <div className="setting"><span>Difficulty</span><Tabs value={api.s.difficulty ?? 'normal'} onChange={(v: Difficulty) => { api.s.difficulty = v; api.refresh(); }} items={(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => ({ id: d, label: DIFFICULTY[d].name }))} /></div>
      <p className="hint">Autosave is on: progress is saved after every choice.</p>
      {api.s.adventure && !api.s.combat && <button className="btn wide" onClick={() => { api.s.adventure = undefined; api.s.node = undefined; api.s.combat = undefined; api.s.redoPoint = undefined; api.save('auto'); api.go('hub'); close(); }}>🗺 Abandon (back to Hero Profile)</button>}
      <button className="btn wide" onClick={() => { api.go('about'); close(); }}>📜 About & Credits</button>
      <button className="btn ghost wide" onClick={() => { api.save('auto'); api.go('title'); close(); }}>⏏ Title screen</button>
    </div>
  );
}

export function Panels({ api, panel, setPanel }: { api: GameApi; panel: PanelId | null; setPanel: (p: PanelId | null) => void }) {
  if (!panel) return null;
  const close = () => setPanel(null);
  const titles: Record<PanelId, string> = { sheet: 'Character Sheet', bag: 'Inventory', party: 'Companions', log: 'Adventure Log', menu: 'Menu' };
  return (
    <Modal title={titles[panel]} onClose={close} wide>
      {panel === 'sheet' && <SheetPanel s={api.s} />}
      {panel === 'bag' && <Bag api={api} />}
      {panel === 'party' && <PartyPanel s={api.s} />}
      {panel === 'log' && <LogPanel s={api.s} />}
      {panel === 'menu' && <Menu api={api} close={close} />}
    </Modal>
  );
}

export function BottomNav({ setPanel }: { setPanel: (p: PanelId) => void }) {
  return (
    <nav className="bottom-nav">
      <button onClick={() => setPanel('sheet')}><span>📜</span>Sheet</button>
      <button onClick={() => setPanel('bag')}><span>🎒</span>Bag</button>
      <button onClick={() => setPanel('party')}><span>🤝</span>Party</button>
      <button onClick={() => setPanel('log')}><span>📖</span>Log</button>
    </nav>
  );
}
