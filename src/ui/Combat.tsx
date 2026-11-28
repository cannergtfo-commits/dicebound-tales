import { useEffect, useMemo, useState } from 'react';
import type { GameApi } from './App';
import type { CombatantRef } from '../engine/types';
import { useFx } from './fx';
import { art, CondChips, HpBar, Tabs } from './common';
import { allies, enemies, isPlayerTurn, playerAct, endPlayerTurn, type PlayerAction } from '../engine/combat';
import { finishCombat } from '../engine/story';
import { ITEMS, MONSTERS, SPELLS } from '../engine/srd';
import { attackBonus, fmtMod, knownSpells, weaponOf, attacksPerTurn, spellDc, spellAttackBonus } from '../engine/rules';

type Tab = 'attack' | 'spells' | 'items' | 'abilities' | 'other';
const alive = (u: CombatantRef) => !u.down && u.hp > 0;

/** End-of-combat dialogs wait until the FX queue has drained, so they don't cover in-progress rounds. */
export function combatOverReady(over: string | undefined, busy: boolean) {
  return !!over && !busy;
}

function UnitCard({ u, selected, onClick, active, fxHit, shownHp }: { u: CombatantRef; selected?: boolean; onClick?: () => void; active?: boolean; fxHit?: number; shownHp?: number }) {
  const dead = shownHp !== undefined ? shownHp <= 0 : !alive(u);
  const m = u.monster ? MONSTERS[u.monster] : undefined;
  return (
    <button className={`unit ${u.side} ${dead ? 'dead' : ''} ${selected ? 'sel' : ''} ${active ? 'active' : ''}`} onClick={onClick} disabled={!onClick} data-fx={u.id}>
      <div className={`unit-art ${fxHit ? 'hit' : ''}`} key={fxHit}><img src={art(u.art)} alt="" />{selected && <span className="target-ring">🎯</span>}{dead && <span className="skull">{u.side === 'enemy' ? '☠' : '✚'}</span>}</div>
      <div className="unit-name">{u.name}</div>
      <HpBar id={u.id} hp={u.hp} max={u.maxHp} small />
      <div className="unit-meta">AC {u.ac}{m && m.hp >= 60 ? ' · BOSS' : ''}</div>
      <CondChips list={u.conditions} />
    </button>
  );
}

export function Combat({ api }: { api: GameApi }) {
  const s = api.s; const c = s.combat!; const fx = useFx();
  const h = s.hero;
  const foes = enemies(s); const friends = allies(s);
  const living = foes.filter(alive);
  const [target, setTarget] = useState<string>(living[0]?.id ?? '');
  const [ally, setAlly] = useState<string>('hero');
  const [tab, setTab] = useState<Tab>('attack');
  const [reckless, setReckless] = useState(false);
  const [smite, setSmite] = useState(0);
  useEffect(() => { if (!living.find((u) => u.id === target) && living[0]) setTarget(living[0].id); }, [living, target]);
  const myTurn = isPlayerTurn(s) && !fx.busy;
  const act = (a: PlayerAction) => api.act((g, ev) => playerAct(g, a, ev));
  const order = c.order.map((id) => c.units.find((u) => u.id === id)!).filter(Boolean);
  const current = c.order[c.turn];
  const recent = s.log.filter((l) => l.kind === 'combat' || l.kind === 'roll').slice(-5);

  const spells = useMemo(() => knownSpells(h).filter((sp) => sp.level === 0 || (h.maxSlots[sp.level - 1] ?? 0) > 0), [h]);
  const slotFor = (lvl: number) => { for (let i = lvl; i <= h.slots.length; i++) if ((h.slots[i - 1] ?? 0) > 0) return i; return 0; };
  const items = s.inventory.filter((i) => ITEMS[i.id]?.combat);
  const w = weaponOf(h);
  const feats: { id: Extract<PlayerAction, { kind: 'feature' }>['id']; label: string; ok: boolean; note: string; needsAlly?: boolean }[] = [];
  const r = h.resources;
  if (h.cls === 'fighter') { feats.push({ id: 'secondWind', label: 'Second Wind', ok: !!r.secondWind && !c.bonusUsed, note: 'Bonus action: heal 1d10 + level' }); if (h.level >= 2) feats.push({ id: 'actionSurge', label: 'Action Surge', ok: !!r.actionSurge, note: 'One extra action this turn' }); }
  if (h.cls === 'barbarian') feats.push({ id: 'rage', label: 'Rage', ok: !!r.rage && !c.bonusUsed && !c.units.find((u) => u.id === 'hero')?.conditions.some((x) => x.id === 'raging'), note: `Bonus action: +2 damage, resist physical (${r.rage ?? 0} left)` });
  if (h.cls === 'rogue') feats.push({ id: 'hide', label: 'Hide', ok: h.level >= 2 ? !c.bonusUsed : true, note: 'Stealth vs DC 12; next attack has advantage + Sneak Attack' });
  if (h.cls === 'paladin') feats.push({ id: 'layOnHands', label: 'Lay on Hands', ok: (r.layOnHands ?? 0) > 0, note: `Heal an ally from a pool of ${r.layOnHands ?? 0} HP`, needsAlly: true });
  if (h.cls === 'bard') feats.push({ id: 'inspire', label: 'Bardic Inspiration', ok: (r.inspiration ?? 0) > 0 && !c.bonusUsed && friends.length > 1, note: `Bonus action: an ally adds a d6 (${r.inspiration ?? 0} left)`, needsAlly: true });
  if (h.race === 'dragonborn') feats.push({ id: 'breath', label: 'Dragon Breath', ok: !!r.breath, note: '2d6 fire to all foes (DEX save half)' });

  const tName = c.units.find((u) => u.id === target)?.name ?? 'target';
  const aName = c.units.find((u) => u.id === ally)?.name ?? 'ally';

  return (
    <div className="combat scroll" data-testid="combat">
      <div className="init-strip">
        <span className="round">Round {c.round}</span>
        {order.map((u) => <img key={u.id} className={`init ${u.side} ${(fx.activeTurn ?? current) === u.id ? 'now' : ''} ${alive(u) ? '' : 'gone'}`} src={art(u.art)} alt={u.name} title={u.name} />)}
      </div>
      <div className="foes">{foes.map((u) => <UnitCard key={u.id} u={u} selected={u.id === target && alive(u)} onClick={alive(u) ? () => setTarget(u.id) : undefined} active={(fx.activeTurn ?? current) === u.id} fxHit={fx.hit[u.id]} shownHp={fx.hp[u.id]} />)}</div>
      <div className="vs-line"><span>⚔</span></div>
      <div className="friends">{friends.map((u) => <UnitCard key={u.id} u={u} selected={tab !== 'attack' && u.id === ally} onClick={() => setAlly(u.id)} active={(fx.activeTurn ?? current) === u.id} fxHit={fx.hit[u.id]} shownHp={fx.hp[u.id]} />)}</div>
      <div className="combat-log">{recent.map((l, i) => <div key={i} className={`log-line k-${l.kind}`}>{l.t}</div>)}</div>

      {combatOverReady(c.over, fx.busy) ? (
        <div className={`combat-over ${c.over}`} data-testid="combat-over">
          <h3>{c.over === 'win' ? '🏆 Victory!' : c.over === 'fled' ? '🏃 You escaped' : '💀 Defeated...'}</h3>
          {c.over === 'win' && <p>+{c.xp ?? 0} XP</p>}
          <button className="btn primary wide" disabled={fx.busy} onClick={() => api.act((g, ev) => finishCombat(g, ev))}>Continue ›</button>
        </div>
      ) : (
        <div className={`action-panel ${myTurn ? '' : 'waiting'}`} data-testid="actions">
          <div className="turn-banner">{fx.busy ? '…' : isPlayerTurn(s) ? <>Your turn{(c.actionsLeft ?? 1) > 1 ? ` · ${c.actionsLeft} actions` : ''}{c.bonusUsed ? '' : ' · bonus action ready'}</> : h.hp <= 0 ? 'You are down! Death saves…' : 'Enemy turn…'}</div>
          <Tabs value={tab} onChange={setTab} items={[{ id: 'attack', label: '⚔ Attack' }, { id: 'spells', label: '✨ Spells', disabled: !spells.length }, { id: 'items', label: '🧪 Items' }, { id: 'abilities', label: '💪 Skills', disabled: !feats.length }, { id: 'other', label: '…' }]} />
          <div className="actions">
            {tab === 'attack' && (<>
              <button className="act primary" disabled={!myTurn || !target} onClick={() => act({ kind: 'attack', target, reckless: reckless || undefined, smite: smite || undefined })} data-testid="attack-btn">
                <b>{w.name} → {tName}</b><small>{fmtMod(attackBonus(h, w))} to hit · {w.dice} {w.type}{attacksPerTurn(h) > 1 ? ` · ${attacksPerTurn(h)} attacks` : ''}</small>
              </button>
              {h.cls === 'barbarian' && <label className="toggle"><input type="checkbox" checked={reckless} onChange={(e) => setReckless(e.target.checked)} /> Reckless (advantage for you and against you)</label>}
              {h.cls === 'paladin' && h.level >= 2 && <label className="toggle">Divine Smite: <select value={smite} onChange={(e) => setSmite(+e.target.value)}><option value={0}>off</option>{h.slots.map((n, i) => n > 0 && <option key={i} value={i + 1}>level {i + 1} slot (+{i + 2}d8)</option>)}</select></label>}
            </>)}
            {tab === 'spells' && (<>
              <div className="slots-row">{h.maxSlots.map((m, i) => m > 0 && <div key={i} className="slot-pips"><span>Lv {i + 1}</span>{Array.from({ length: m }).map((_, j) => <i key={j} className={j < (h.slots[i] ?? 0) ? 'full' : ''} />)}</div>)}<small>DC {spellDc(h)} · atk {fmtMod(spellAttackBonus(h))}</small></div>
              {spells.map((sp) => {
                const slot = sp.level === 0 ? 0 : slotFor(sp.level);
                const onAlly = sp.kind === 'heal' || (sp.kind === 'buff' && sp.cond !== 'marked');
                const tgt = sp.kind === 'healAll' || sp.aoe || sp.cond === 'blessed' || sp.cond === 'shielded' || sp.cond === 'asleep' ? undefined : onAlly ? ally : target;
                const who = sp.kind === 'healAll' || sp.cond === 'blessed' ? 'party' : sp.aoe || sp.cond === 'asleep' ? 'all foes' : sp.cond === 'shielded' ? 'you' : onAlly ? aName : tName;
                return (
                  <button key={sp.id} className="act" disabled={!myTurn || (sp.level > 0 && !slot)} onClick={() => act({ kind: 'cast', spell: sp.id, target: tgt, slot: slot || sp.level })}>
                    <b>{sp.name} → {who}</b><small>{sp.level === 0 ? 'cantrip' : slot ? `uses level ${slot} slot` : 'no slots left'} · {sp.desc}</small>
                  </button>
                );
              })}
              <p className="hint">Healing and buffs go to the selected ally (tap a party card).</p>
            </>)}
            {tab === 'items' && (<>
              {items.length === 0 && <p className="hint">No combat items in your pack.</p>}
              {items.map((i) => { const it = ITEMS[i.id]; const thrown = !!it.dmg; return (
                <button key={i.id} className="act" disabled={!myTurn} onClick={() => act({ kind: 'item', item: i.id, target: thrown ? target : ally })}>
                  <b>{it.icon} {it.name} ×{i.qty} → {thrown ? tName : aName}</b><small>{it.desc}</small>
                </button>
              ); })}
            </>)}
            {tab === 'abilities' && feats.map((f) => (
              <button key={f.id} className="act" disabled={!myTurn || !f.ok} onClick={() => act({ kind: 'feature', id: f.id, target: f.needsAlly ? ally : undefined })}>
                <b>{f.label}{f.needsAlly ? ` → ${aName}` : ''}</b><small>{f.note}</small>
              </button>
            ))}
            {tab === 'other' && (<>
              <button className="act" disabled={!myTurn} onClick={() => act({ kind: 'dodge' })}><b>🌀 Dodge</b><small>Attacks against you have disadvantage until your next turn</small></button>
              <button className="act" disabled={!myTurn || !c.encounter.flee} onClick={() => act({ kind: 'flee' })}><b>🏃 Flee</b><small>{c.encounter.flee ? `Escape check DC ${c.encounter.fleeDc ?? 12}` : 'No escape from this fight!'}</small></button>
              <button className="act" disabled={!myTurn} onClick={() => api.act((g, ev) => endPlayerTurn(g, ev))}><b>⏭ End turn</b><small>Skip the rest of your turn</small></button>
            </>)}
          </div>
        </div>
      )}
    </div>
  );
}
