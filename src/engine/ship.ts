// The star-ship from 'The Sleeping Star'. During the tale its state lives in a5_* counters/flags
// (cleared on replay); the departure ending records it in s.ship, which persists for the planet tales.
import type { GameState, ShipState, ShipStatus } from './types';
import { COMPANIONS } from './companions';

export const SHIP_NAME = 'the Lantern';
/** hired hands who can sign on (flag a5_crew_<id>) */
export const HANDS: Record<string, string> = { mags: 'Mags Fernwhistle (cartographer)', brannoc: 'Brannoc Gearwhistle (tinker)', wynn: 'Wynn Ashby (cabin boy)', corra: 'Old Corra (river pilot)' };
const c = (s: GameState, k: string) => s.counters['a5_' + k] ?? 0;

export function shipFromTale(s: GameState, status: ShipStatus, outcome: string): ShipState {
  const companions = Object.values(s.companions).filter((x) => x.inParty).map((x) => x.id);
  const hands = Object.keys(HANDS).filter((h) => s.flags['a5_crew_' + h]);
  const aboard = status === 'launched';
  return {
    name: SHIP_NAME, status, outcome,
    hull: Math.max(0, Math.min(5, c(s, 'hull'))), power: Math.max(0, Math.min(3, c(s, 'power'))),
    supplies: aboard ? { food: c(s, 'food'), parts: c(s, 'parts'), potions: c(s, 'potions'), gold: c(s, 'cargo') } : { food: 0, parts: 0, potions: 0, gold: 0 },
    crew: aboard ? [...companions.map((id) => COMPANIONS[id]?.name ?? id), ...hands.map((h) => HANDS[h])] : [],
    companions: aboard ? companions : [],
    at: Date.now(),
  };
}

export function supplyScore(s: GameState) { return c(s, 'food') + c(s, 'parts') + c(s, 'potions'); }

const word = (n: number, w: [string, string, string, string]) => (n <= 0 ? w[0] : n === 1 ? w[1] : n <= 3 ? w[2] : w[3]);
/** Plain-language summary for story text ({ship}) and the ending card. Uses the saved ship, or the tale's live state. */
export function shipLines(s: GameState): string[] {
  // During The Sleeping Star (before departure) show the live state, not a ship saved by an earlier run.
  const live = s.adventure === 'lostship' && !s.flags.a5_departed;
  const sh = (!live && s.ship) || shipFromTale(s, 'launched', '');
  const hull = ['falling apart', 'patched and groaning', 'sound enough', 'sound and sealed', 'strong', 'gleaming'][sh.hull] ?? 'strong';
  const power = ['dark', 'flickering', 'humming steadily', 'singing'][sh.power] ?? 'singing';
  const out = [`Hull: ${hull}. Heart-engine: ${power}.`];
  const sp = sh.supplies;
  out.push(`Hold: ${word(sp.food, ['no food', 'a little food', 'some food', 'a full larder'])}, ${word(sp.parts, ['no spare parts', 'a few spare parts', 'spare parts', 'a hold full of salvage'])}, ${word(sp.potions, ['no medicine', 'one crate of medicine', 'medicine', 'a well-stocked infirmary'])}${sp.gold ? `, and ${sp.gold} gold in the strongbox` : ''}.`);
  out.push(sh.crew.length ? `Aboard: ${sh.crew.join(', ')}.` : 'Aboard: nobody but you.');
  return out;
}
export function shipSummary(s: GameState) { return shipLines(s).join(' '); }
