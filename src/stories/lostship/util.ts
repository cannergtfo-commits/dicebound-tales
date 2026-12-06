import type { Effect } from '../../engine/types';

/** counter a5_<key> += n (never below 0). Ship counters: food, parts, potions, cargo, hull, power. */
export const add = (key: string, n = 1): Effect => ({ add: { key: 'a5_' + key, n } });

/**
 * Kestra's opinion of you this run. Positive moves raise a5_respect, negative ones raise a5_scorn,
 * and both also move her companion approval (which drives the party toasts and her leaving).
 * Recruitment reads the per-run counters so a replay starts fresh.
 */
export const k = (n: number): Effect[] => [
  { approve: { id: 'kestra', n } },
  n > 0 ? { add: { key: 'a5_respect', n } } : { add: { key: 'a5_scorn', n: -n } },
];
