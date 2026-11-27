import { ARMOR, ITEMS, WEAPONS } from './srd';
export interface ItemInfo { id: string; name: string; icon: string; desc: string; slot?: 'weapon' | 'armor' | 'shield' | 'trinket'; kind: string }
export function itemInfo(id: string): ItemInfo {
  const w = WEAPONS[id];
  if (w) return { id, name: w.name, icon: w.ranged ? '🏹' : '⚔️', desc: w.desc ?? `${w.dice} ${w.type}${w.finesse ? ', finesse' : ''}${w.ranged ? ', ranged' : ''}${w.heavy ? ', heavy' : ''}`, slot: 'weapon', kind: 'weapon' };
  const a = ARMOR[id];
  if (a) return { id, name: a.name, icon: a.shield ? '🛡️' : '🥋', desc: a.shield ? '+2 AC' : `AC ${a.base}${a.dexCap === undefined ? ' + DEX' : a.dexCap ? ` + DEX (max ${a.dexCap})` : ''}`, slot: a.shield ? 'shield' : 'armor', kind: 'armor' };
  const it = ITEMS[id];
  if (it) return { id, name: it.name, icon: it.icon, desc: it.desc, slot: it.kind === 'trinket' ? 'trinket' : undefined, kind: it.kind };
  return { id, name: id, icon: '🎁', desc: '', kind: 'gear' };
}

import type { FxEvent, GameState } from './types';
import { addItem, log, party, removeItem } from './state';
import { roll } from './dice';

export function equipSlotOf(id: string): 'weapon' | 'armor' | 'shield' | 'trinket' | undefined { return itemInfo(id).slot; }

/** Equip an inventory item on the hero or a companion (by character id). Old gear goes back to the bag. */
export function equip(s: GameState, charId: string, id: string, ev: FxEvent[]): boolean {
  const ch = party(s).find((c) => c.id === charId); const slot = equipSlotOf(id);
  if (!ch || !slot || !removeItem(s, id)) return false;
  const old = ch.equipped[slot];
  if (old) addItem(s, old);
  ch.equipped[slot] = id;
  const it = itemInfo(id);
  ev.push({ type: 'item', who: ch.id, name: `Equipped ${it.name}` });
  ev.push({ type: 'toast', text: `${it.icon} ${ch.name.split(' ')[0]} equipped ${it.name}`, kind: 'item' });
  log(s, `${ch.name} equipped ${it.name}.`, 'loot');
  return true;
}
export function unequip(s: GameState, charId: string, slot: 'weapon' | 'armor' | 'shield' | 'trinket', ev: FxEvent[]) {
  const ch = party(s).find((c) => c.id === charId); if (!ch) return;
  const old = ch.equipped[slot]; if (!old) return;
  ch.equipped[slot] = undefined; addItem(s, old);
  ev.push({ type: 'toast', text: `Unequipped ${itemInfo(old).name}`, kind: 'item' });
}
/** Use a consumable outside combat (healing potions etc.). */
export function useItemOutside(s: GameState, charId: string, id: string, ev: FxEvent[]): boolean {
  const ch = party(s).find((c) => c.id === charId);
  const it = ITEMS[id];
  if (!ch || !it || !it.heal) return false;
  if (!removeItem(s, id)) return false;
  const amt = roll(it.heal).total; const before = ch.hp;
  ch.hp = Math.min(ch.maxHp, ch.hp + amt);
  ev.push({ type: 'item', who: ch.id, name: it.name });
  ev.push({ type: 'heal', target: ch.id, amount: ch.hp - before, hpAfter: ch.hp });
  log(s, `${ch.name} drank ${it.name} (+${ch.hp - before} HP).`, 'loot');
  return true;
}
