import type { StoryNode } from '../../engine/types';
import { LATE, NOT_LATE, day, rejoin } from './common';

export const arrival: StoryNode[] = [
  {
    id: 'a4_intro', scene: 'scene_ilsavel', title: 'The City of Nine Falls',
    text: [
      'The mountain road ends at a bridge of white stone, and the bridge ends at a city that looks like it was poured out of moonlight. Ilsavel climbs the cliffs of the Silverspine in terraces of marble, silver and gold, and nine waterfalls fall through it, spraying rainbows over the rooftops.',
      'You came for the Moonfall Gala, the great elven festival held once a decade. Half the realm has come to see it. Lanterns are already strung across the falls.',
    ],
    variants: [
      { if: { race: ['elf'] }, text: 'Something in your chest loosens. Every elf is taught the songs of Ilsavel as a child. You never thought you would hear the falls for yourself.' },
      { if: { race: ['dwarf'] }, text: 'You can see the old dwarven arches under the elven marble. Your people cut the first tunnels here, long ago. The elves rarely mention it.' },
      { if: { race: ['halforc'] }, text: 'A pair of elven travellers pull their children closer as you pass. You have been in friendlier places. Also worse ones.' },
      { if: { race: ['human'] }, text: 'Humans are rare here. Elves glance at you the way people glance at a cheerful dog in a library.' },
      { if: { world: { key: 'grimfang', eq: 'rampant' } }, text: 'On the road you passed burned waystations bearing the Grimfang mark. The orcs have been roaming far since Redclaw.' },
      { if: { world: { key: 'dragon', eq: 'ally' } }, text: 'A red speck circles the far peaks. Cindermaw is keeping an eye on you, as promised.' },
    ],
    onEnter: [{ lyra: 'nine waterfalls, silver bridges, and elves who are far too good-looking. breathe it in. and try not to set anything on fire, {name}.', mood: 'smug' }],
    next: 'a4_gate',
  },
  {
    id: 'a4_gate', scene: 'scene_ilsavel', title: 'The Gate of Nine Falls',
    text: [
      'At the city gate, the Silver Guard checks every traveller. Their captain is an elf in silver plate with a winged helm under her arm and the patient, tired face of someone who has said "no weapons drawn inside the walls" four hundred times today.',
      '"Name and purpose," says Captain Seraphine Thalendra.',
    ],
    variants: [
      { if: { race: ['elf'] }, text: 'She switches to Elvish the moment she sees your ears. Her voice warms a little.' },
      { if: { race: ['halforc'] }, text: 'A young guard steps in front of you and puts a hand on his sword. "Orc-blood waits at the side gate," he says.' },
      { if: { race: ['tiefling'] }, text: 'A guard makes the sign against evil. Seraphine sees it and gives him a look that could freeze a waterfall.' },
      { if: { race: ['dragonborn'] }, text: 'The guards bow slightly. Dragonborn envoys have been honoured guests of Ilsavel since the old treaties.' },
      { if: { race: ['halfling'] }, text: 'Nobody looks at you at all. Halflings are invisible to elves who are looking for trouble.' },
    ],
    choices: [
      { text: 'Answer in the old Elvish greeting: "Starlight on your road."', if: { race: ['elf'] }, effects: [{ attitude: { npc: 'silverguard', n: 1 } }, { set: 'a4_guard_friend' }], goto: 'a4_gate_ok' },
      { text: 'Present yourself as an envoy of the old dragon treaties.', if: { race: ['dragonborn'] }, effects: [{ attitude: { npc: 'council', n: 1 } }, { set: 'a4_envoy' }], goto: 'a4_gate_ok' },
      { text: '"I wait at no side gate." Stare the young guard down.', if: { race: ['halforc'] }, check: { skill: 'intimidation', dc: 13, success: 'a4_gate_ok', fail: 'a4_gate_ok', successEffects: [{ attitude: { npc: 'silverguard', n: 1 } }, { toast: 'Seraphine hides a smile.' }], failEffects: [{ set: 'a4_marked' }, { toast: 'The guards will remember you.' }] } },
      { text: 'Slip through with the crowd of merchants.', if: { race: ['halfling'] }, check: { skill: 'stealth', dc: 10, success: 'a4_gate_ok', fail: 'a4_gate_ok', successEffects: [{ set: 'a4_unseen' }, { toast: 'Unseen: the city does not know you are here.' }] } },
      { text: 'Explain politely that you have come for the Gala.', check: { skill: 'persuasion', dc: 12, adv: { bg: ['soldier', 'acolyte'] }, advNote: 'Your background', success: 'a4_gate_ok', fail: 'a4_gate_ok', successEffects: [{ attitude: { npc: 'silverguard', n: 1 } }], failEffects: [{ toast: 'Waved through, eventually.' }] } },
      { text: 'Show your Gilded Griffin guild token.', if: { any: [{ world: { key: 'emberhollow', ne: 'burned' } }, { bg: ['soldier'] }] }, goto: 'a4_gate_ok' },
    ],
  },
  {
    id: 'a4_gate_ok', scene: 'npc_seraphine', title: 'Inside the Walls',
    text: [
      'Seraphine walks with you a few steps, which is apparently what passes for warmth in the Silver Guard. "A word, visitor. Three graves on Vesper Ridge were opened this month. Nobody in the Houses wants it investigated. And my rangers found goblin tracks in the Whisperpine Woods, where no goblin has walked in two hundred years."',
      '"I am telling you this because you are not from here, and nobody you could tell would believe you." She almost smiles. "Enjoy the Gala."',
    ],
    variants: [
      { if: { flag: 'a4_marked' }, text: 'She adds, quietly: "And keep your head down. Young Corlen will be watching you all week. I apologise for him."' },
    ],
    banter: [
      { who: 'sela', text: 'High elves. They will look at my boots, then at my bow, then at my boots again. Watch.' },
      { who: 'borin', text: 'Those arches under the gate? Dwarf-cut. Bet you a silver nobody here says thank you.' },
      { who: 'gorrash', text: 'They look at Gorrash like Gorrash is weather. Bad weather.' },
    ],
    next: 'a4_market_incident',
  },
  {
    id: 'a4_market_incident', scene: 'scene_moonwell', title: 'A Funeral on the Gilded Stair',
    text: [
      'On the Gilded Stair, the great market terrace, a funeral procession is carrying a guardsman to the Moonwell. Halfway up the steps, the body sits up. Its eyes are violet. Its hands go for the nearest throat.',
      'The crowd screams. A second shape climbs out of the canal below, wearing the rusted silver of a guardsman dead a thousand years.',
    ],
    combat: { enemies: ['zombie', 'skeleton'], win: 'a4_after_incident', lose: 'a4_incident_lose', flee: 'a4_incident_lose', fleeDc: 10 },
  },
  {
    id: 'a4_incident_lose', scene: 'scene_moonwell', title: 'Waking at the Moonwell',
    text: ['You wake on a marble bench by the Moonwell with a priestess pressing cold water to your forehead. The Silver Guard finished the dead off. You lost a day, and the market is talking about the visitor who fell over.'],
    onEnter: [day(1), { heal: 'full' }],
    next: 'a4_after_incident',
  },
  {
    id: 'a4_after_incident', scene: 'scene_moonwell', title: 'Violet Thread',
    text: [
      'On the risen guardsman\'s wrist you find a thread of violet silk tied in a binding knot. Seraphine kneels beside you and goes very still. "That colour. Only one House wears that colour." She does not say the name. She does not have to: every banner on Vesper Ridge is violet. House Morvaine.',
      'Lord Caelith Morvaine is the Warden of the Deep Halls, the hero of the last goblin war, and the Queen\'s favourite cousin. He is hosting the Gala.',
    ],
    onEnter: [{ xp: 150 }, { set: 'a4_thread' }, { lyra: 'a renowned, handsome, beloved noble, and violet light behind his shutters at midnight. the oldest tale in Ilsavel, told again.', mood: 'tease' }],
    choices: [
      { text: '"Then let us find out quietly. Will you help?" (Seraphine joins)', effects: [{ join: 'seraphine' }, { attitude: { npc: 'silverguard', n: 1 } }], goto: 'a4_note' },
      { text: '"Better if the Guard keeps its hands clean. I will work alone for now."', effects: [{ set: 'met_seraphine' }, { approve: { id: 'seraphine', n: 1 } }], goto: 'a4_note' },
    ],
  },
  {
    id: 'a4_note', scene: 'scene_ilsavel', title: 'A Note in Your Pocket',
    text: ['That evening, at the inn, you find a folded note in a pocket you are certain was empty. The handwriting is elegant and impatient: "You touched the thread. So did my people, and now they are gone. The Lantern Bridge at the third bell. Come quietly. N."'],
    onEnter: [{ set: 'a4_nyssa_note' }],
    banter: [{ who: 'seraphine', text: '"N." There is a spy in this city they call the Duskwhisper. The Houses have been trying to catch her for years. If she wants to meet you, you are either very lucky or about to be very dead.' }],
    next: 'a4_city',
  },
  {
    id: 'a4_city', scene: 'scene_ilsavel', title: 'Ilsavel, City of Nine Falls',
    text: ['Waterfalls thunder between the terraces. Lanterns are being hung for the Gala. Where do you go?'],
    variants: [
      { if: { counter: { key: 'a4_evidence', gte: 1 } }, text: 'Your satchel holds proof now. Somebody in Ilsavel will want it back.' },
      { if: { counter: { key: 'a4_day', gte: 4 } }, text: 'Funeral bells ring on Vesper Ridge more often than they should. People are starting to whisper.' },
      { if: { counter: { key: 'a4_day', gte: 5 } }, text: 'Horns sound faintly from the high passes. The Silver Guard has doubled the watch on the walls.' },
      { if: LATE, text: 'A horn sounds INSIDE the city. Then screaming, far below, near the Deepsilver Gate.' },
    ],
    choices: [
      { text: 'The horns! Run to the Deepsilver Gate!', if: LATE, goto: 'a4_siege_start' },
      { text: 'Meet the mysterious "N" at the Lantern Bridge.', if: { all: [{ flag: 'a4_nyssa_note' }, { notFlag: 'a4_nyssa_met' }, NOT_LATE] }, goto: 'a4_nyssa' },
      { text: 'The Palace of Nine Falls (seek an audience).', if: { all: [{ notFlag: 'a4_audience' }, { notFlag: 'a4_outlaw' }, { any: [{ notFlag: 'a4_palace_tried' }, { inParty: 'seraphine' }, { counter: { key: 'a4_evidence', gte: 2 } }] }, NOT_LATE] }, tag: 'Politics', goto: 'a4_palace' },
      { text: 'Return to the Queen with what you have found.', if: { all: [{ flag: 'a4_audience' }, { notFlag: 'a4_queen_ally' }, { notFlag: 'a4_outlaw' }, NOT_LATE, { counter: { key: 'a4_evidence', gte: 2 } }] }, tag: 'Politics', goto: 'a4_queen' },
      { text: 'Moonwell Terrace (the temple).', if: { all: [{ notFlag: 'a4_temple_done' }, NOT_LATE] }, goto: 'a4_temple' },
      { text: 'The Silverleaf Archive (the loremaster).', if: { all: [{ notFlag: 'a4_archive_done' }, NOT_LATE] }, goto: 'a4_archive' },
      { text: 'The Gilded Stair market (rumours and supplies).', if: NOT_LATE, goto: 'a4_market' },
      { text: 'Vesper Ridge: Morvaine Manor, by night. (1 day)', if: { all: [{ notFlag: 'a4_crypt_done' }, NOT_LATE] }, tag: 'Stealth · 1 day', goto: 'a4_manor_gate' },
      { text: 'The Old Deepsilver Mine. (1 day)', if: { all: [{ notFlag: 'a4_mine_done' }, NOT_LATE] }, tag: 'Stealth · 1 day', goto: 'a4_mine_entry' },
      { text: 'The Whisperpine Woods: the goblin tracks. (1 day)', if: { all: [{ notFlag: 'a4_woods_done' }, NOT_LATE] }, tag: '1 day', goto: 'a4_woods' },
      { text: 'The Gnawholes: the goblin warrens. (1 day)', if: { all: [{ flag: 'a4_know_warrens' }, { notFlag: 'a4_warrens_done' }, NOT_LATE] }, tag: 'Danger · 1 day', goto: 'a4_warrens_entry' },
      { text: 'Rally the city: the Guard, the temple, the miners. (1 day)', if: { all: [{ notFlag: 'a4_factions_done' }, { notFlag: 'a4_outlaw' }, NOT_LATE] }, tag: 'Politics · 1 day', goto: 'a4_factions' },
      { text: 'Make your move against Morvaine.', if: NOT_LATE, tag: 'Endgame', goto: 'a4_move' },
      rejoin('seraphine', 'Seraphine'), rejoin('nyssa', 'Nyssa'),
      rejoin('posy', 'Posy'), rejoin('sela', 'Sela'), rejoin('borin', 'Borin'), rejoin('caddoc', 'Sir Caddoc'), rejoin('gorrash', 'Gorrash'), rejoin('thessaly', 'Thessaly'),
    ],
  },
  {
    id: 'a4_nyssa', scene: 'npc_nyssa', title: 'The Lantern Bridge',
    text: [
      'Under the third bell, a woman in a dark hooded coat is leaning on the bridge rail as if she has been there for hours. She has an auburn braid, a dagger she is not hiding very hard, and the expression of someone who has already read your diary.',
      '"Nyssa Duskwhisper," she says. "Spy, liar, very good company. Four of my people were watching Morvaine Manor. This week they stopped writing. I think they are in his crypt, standing up."',
      '"Here is the strange part. Morvaine is not alone in there. He talks to a green stone at night, and the stone talks back in Goblin."',
    ],
    onEnter: [{ set: 'a4_nyssa_met' }, { set: 'a4_know_stone' }],
    variants: [{ if: { cls: ['rogue'] }, text: 'She glances at your hands, then at your boots. "Oh, you are one of us. Good. Fewer explanations."' }],
    choices: [
      { text: '"Come with me. We find your people together." (Nyssa joins)', effects: [{ join: 'nyssa' }, { item: 'morvainering' }, { toast: 'She hands you a violet signet "borrowed" from the manor.' }], goto: 'a4_city' },
      { text: '"What do you want in return?" (Insight)', check: { skill: 'insight', dc: 13, success: 'a4_nyssa_truth', fail: 'a4_city', failEffects: [{ item: 'morvainering' }, { set: 'met_nyssa' }, { toast: 'She smiles, gives you a signet ring, and is gone.' }] } },
      { text: '"I do not work with spies."', effects: [{ set: 'met_nyssa' }, { approve: { id: 'nyssa', n: -1 } }], goto: 'a4_city' },
    ],
  },
  {
    id: 'a4_nyssa_truth', scene: 'npc_nyssa', title: 'What the Spy Wants',
    text: ['"Revenge," she says, too lightly. Then, quieter: "No. I want them buried properly. They were my friends." She presses a violet signet ring into your palm. "Morvaine\'s. Doors on Vesper Ridge open for it. I would like it back, eventually."'],
    onEnter: [{ item: 'morvainering' }, { approve: { id: 'nyssa', n: 2 } }, { set: 'a4_nyssa_trust' }],
    choices: [
      { text: '"Then come along. Let us bury them properly." (Nyssa joins)', effects: [{ join: 'nyssa' }], goto: 'a4_city' },
      { text: '"I will find them. Wait for word."', effects: [{ set: 'met_nyssa' }], goto: 'a4_city' },
    ],
  },
];
