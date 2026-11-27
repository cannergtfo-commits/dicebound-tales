import { useEffect, useState } from 'react';
import { dmLine } from '../dm/dm';
import { DmBubble } from './Overlays';
import { setDm } from './fx';
import type { GameApi } from './App';
import { art, Tabs } from './common';
import { itemInfo } from '../engine/items';
import { SHOP, SHOP_CATS, buy, sell, sellPrice, type ShopCat } from '../engine/profile';
import { itemQty } from '../engine/state';
import { ITEMS } from '../engine/srd';

export function Shop({ api }: { api: GameApi }) {
  const s = api.s;
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  useEffect(() => { const l = dmLine('shop'); if (l) setDm(l.text, l.mood); }, []);
  const [cat, setCat] = useState<ShopCat>('Potions');
  const sellable = s.inventory.filter((i) => sellPrice(i.id) > 0 && ITEMS[i.id]?.kind !== 'quest');
  return (
    <div className="page shop" data-testid="shop">
      <header className="topbar"><button className="icon-btn" onClick={() => api.go('hub')} aria-label="Back">‹</button><h2>Outfitters</h2><span className="gold">🪙 {s.gold}</span></header>
      <div className="scroll">
        <div className="board-hero"><img src={art('scene_shop')} alt="" /><div className="board-caption"><b>Brisk & Daughters Outfitters</b><small>"If it is sharp, shiny or saves your life, we stock it."</small></div></div>
        <div className="pad">
          <DmBubble compact />
          <Tabs value={mode} onChange={setMode} items={[{ id: 'buy', label: 'Buy' }, { id: 'sell', label: `Sell (${sellable.length})` }]} />
          {mode === 'buy' && <>
            <div className="cat-row">{SHOP_CATS.map((c) => <button key={c} className={`chip ${c === cat ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
            <div className="items shop-items">
              {SHOP.filter((x) => x.cat === cat).map((x) => { const it = itemInfo(x.id); const locked = s.hero.level < x.minLevel; const owned = itemQty(s, x.id); return (
                <div className={`item ${locked ? 'locked' : ''}`} key={x.id}>
                  <span className="item-icon">{it.icon}</span>
                  <div className="item-body"><b>{it.name}{owned ? <em className="owned"> · own {owned}</em> : null}</b><small>{it.desc}</small>{locked && <small className="req">Requires level {x.minLevel}</small>}</div>
                  <div className="item-acts"><button className="btn tiny primary" disabled={locked || s.gold < x.price} onClick={() => api.act((g, ev) => { buy(g, x.id, ev); })}>🪙 {x.price}</button></div>
                </div>
              ); })}
            </div>
            <p className="hint">Bought gear goes to your pack. Equip it from Inventory.</p>
          </>}
          {mode === 'sell' && <div className="items shop-items">
            {sellable.length === 0 && <p className="hint">Nothing to sell. Equipped gear must be unequipped first; quest items cannot be sold.</p>}
            {sellable.map((i) => { const it = itemInfo(i.id); return (
              <div className="item" key={i.id}>
                <span className="item-icon">{it.icon}</span>
                <div className="item-body"><b>{it.name}{i.qty > 1 ? ` ×${i.qty}` : ''}</b><small>{it.desc}</small></div>
                <div className="item-acts"><button className="btn tiny" onClick={() => api.act((g, ev) => { sell(g, i.id, ev); })}>Sell +{sellPrice(i.id)}</button></div>
              </div>
            ); })}
          </div>}
        </div>
      </div>
    </div>
  );
}
