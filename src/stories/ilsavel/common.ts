import type { Choice, Cond, Effect } from '../../engine/types';

export const NOT_LATE: Cond = { counter: { key: 'a4_day', lt: 6 } };
export const LATE: Cond = { counter: { key: 'a4_day', gte: 6 } };
export const THREAT_DONE: Cond = { any: [{ flag: 'a4_snivvik_dead' }, { flag: 'a4_tunnels_sealed' }, { flag: 'a4_ghorza_turned' }] };
export const EV = (n: number): Cond => ({ counter: { key: 'a4_evidence', gte: n } });
export const evidence = (flag: string): Effect[] => [{ if: { notFlag: flag }, inc: 'a4_evidence' }, { if: { notFlag: flag }, toast: '🔎 Evidence +1' }, { set: flag }];
export const day = (n = 1): Effect => ({ time: n });

export const rejoin = (id: string, name: string): Choice => ({
  text: `Ask ${name} to come along again.`, tag: 'Companion',
  if: { all: [{ flag: 'met_' + id }, { notInParty: id }, { approval: { id, gte: 0 } }, NOT_LATE] },
  effects: [{ join: id }], goto: 'a4_city',
});
export const back: Choice = { text: 'Return to the city.', goto: 'a4_city' };
