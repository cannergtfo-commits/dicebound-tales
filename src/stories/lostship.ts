import type { Adventure } from '../engine/types';
import { town } from './lostship/town';
import { routes } from './lostship/routes';
import { hushwood } from './lostship/hushwood';
import { kestraNodes } from './lostship/kestra';
import { shipNodes } from './lostship/ship';

// Adventure 5. Original story set in Thalorin: from Emberhollow, across Starfall Meadow, into the Hushwood,
// where a star-faring ship lies asleep. The ship you leave with (supplies, crew, companions) is saved
// in GameState.ship (engine/ship.ts) for the Starward tales.
export const lostship: Adventure = {
  id: 'lostship',
  title: 'The Sleeping Star',
  blurb: 'Forty nights ago a star fell beyond Starfall Meadow and did not burn out. Goblins are stealing every nail in Thalorin, a prickly huntress is hunting the goblins, and somewhere in the silent Hushwood, something very old is waiting to wake.',
  cover: 'scene_hushwood',
  minLevel: 2,
  levelHint: 'Lv 2–4',
  start: 'a5_start',
  resetPrefix: 'a5_',
  kind: 'tale',
  nodes: [...town, ...routes, ...hushwood, ...kestraNodes, ...shipNodes],
};
