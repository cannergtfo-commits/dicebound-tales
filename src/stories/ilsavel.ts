import type { Adventure } from '../engine/types';
import { arrival } from './ilsavel/arrival';
import { city } from './ilsavel/city';
import { stealth } from './ilsavel/stealth';
import { wilds } from './ilsavel/wilds';
import { endgame } from './ilsavel/endgame';

// Adventure 4. Original story set in Thalorin: Ilsavel, the elven City of Nine Falls in the Silverspine Mountains.
// All names are original. Monsters use SRD 5.1 stat blocks (see srd.ts).
export const ilsavel: Adventure = {
  id: 'ilsavel',
  title: 'The Nine Falls of Ilsavel',
  blurb: 'High in the Silverspine Mountains, the elven City of Nine Falls prepares for the Moonfall Gala. Someone in its brightest House is raising the dead. Someone much smaller is pulling his strings.',
  cover: 'scene_ilsavel',
  minLevel: 3,
  levelHint: 'Lv 3–5',
  start: 'a4_intro',
  resetPrefix: 'a4_',
  kind: 'tale',
  clock: {
    key: 'a4_day', label: 'Day', max: 7,
    stages: [
      { at: 3, text: 'Loremaster Ithiel has vanished from the Silverleaf Archive.' },
      { at: 4, text: 'More graves stand empty on Vesper Ridge. The crypts grow crowded.' },
      { at: 5, text: 'War-horns echo in the Silverspine passes. The warband is close.' },
      { at: 6, text: 'The Deepsilver Gate has been opened from inside. Ilsavel is under attack!' },
    ],
  },
  nodes: [...arrival, ...city, ...stealth, ...wilds, ...endgame],
};
