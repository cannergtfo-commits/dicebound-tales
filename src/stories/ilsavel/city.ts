import type { StoryNode } from '../../engine/types';
import { EV, back, evidence } from './common';

export const city: StoryNode[] = [
  {
    id: 'a4_palace', scene: 'scene_palace', title: 'The Palace of Nine Falls',
    text: ['The throne hall is carved like a birch forest turned to stone, with a moonstone throne at its heart and silver-blue banners bearing the gold waterfall-and-star of Ilsavel. A chamberlain with a very long staff asks your business with Her Majesty.'],
    variants: [
      { if: { race: ['elf'] }, text: '"Kin," he says, and inclines his head. "Her Majesty sees elves of every land on petition days."' },
      { if: { race: ['human'] }, text: '"Humans may petition with a sponsor of standing," he says, in a tone that suggests you do not have one.' },
      { if: { race: ['dwarf'] }, text: 'He glances at your beard. "The Treaty of the Deep Halls is... a sensitive subject this week," he murmurs.' },
      { if: { race: ['halforc', 'tiefling'] }, text: 'He takes a small, polite step backwards. "Her Majesty\'s calendar is very full."' },
    ],
    choices: [
      { text: 'As an elf, claim your right of audience.', if: { race: ['elf'] }, effects: [{ set: 'a4_audience' }], goto: 'a4_queen' },
      { text: 'As an envoy of the old treaties, request audience.', if: { any: [{ flag: 'a4_envoy' }, { race: ['dragonborn'] }] }, effects: [{ set: 'a4_audience' }], goto: 'a4_queen' },
      { text: 'Seraphine vouches for you.', if: { inParty: 'seraphine' }, effects: [{ set: 'a4_audience' }, { approve: { id: 'seraphine', n: 1 } }], goto: 'a4_queen' },
      { text: 'Lay your evidence before the chamberlain.', if: EV(2), effects: [{ set: 'a4_audience' }], goto: 'a4_queen' },
      { text: 'Cite the Treaty of the Deep Halls: dwarves cut these halls. (History)', if: { race: ['dwarf'] }, check: { skill: 'history', dc: 12, success: 'a4_queen', fail: 'a4_palace_refused', successEffects: [{ set: 'a4_audience' }, { attitude: { npc: 'council', n: 1 } }] } },
      { text: 'Perform a song of the Nine Falls in the anteroom until they let you in. (Performance)', if: { cls: ['bard'] }, check: { skill: 'performance', dc: 12, success: 'a4_queen', fail: 'a4_palace_refused', successEffects: [{ set: 'a4_audience' }, { set: 'a4_gala_invite' }] } },
      { text: 'Persuade the chamberlain. (Persuasion)', check: { skill: 'persuasion', dc: 15, adv: { bg: ['scholar', 'acolyte'] }, advNote: 'Letters of introduction', dis: { flag: 'a4_marked' }, disNote: 'The guards have talked', success: 'a4_queen', fail: 'a4_palace_refused', successEffects: [{ set: 'a4_audience' }] } },
      { text: 'Bribe the chamberlain (50 gold).', if: { gold: 50 }, effects: [{ gold: -50 }, { set: 'a4_audience' }, { attitude: { npc: 'council', n: -1 } }], goto: 'a4_queen' },
      back,
    ],
  },
  {
    id: 'a4_palace_refused', scene: 'scene_palace', title: 'Not Today',
    text: ['"Her Majesty regrets." The doors close with a soft, final, expensive sound. You will need another way in: a sponsor, the Guard, or proof too heavy to ignore.'],
    onEnter: [{ set: 'a4_palace_tried' }],
    next: 'a4_city',
  },
  {
    id: 'a4_queen', scene: 'npc_queen', title: 'Queen Aerineth Vaelmoor',
    text: [
      'Queen Aerineth is tall and still, with golden hair braided under a moonstone crown and a gown of white and silver that seems to hold its own light. She has ruled for three hundred years. She looks at you as if she is deciding which of several futures you belong in.',
      '"You found a violet thread on a dead man," she says. She already knows. "Caelith Morvaine held the Deep Halls against the goblins when I was young. He is my cousin. Bring me more than thread."',
    ],
    variants: [
      { if: EV(2), text: 'You lay out what you have. Her face does not change. Her hands, folded in her lap, go white at the knuckles.' },
      { if: { race: ['elf'] }, text: 'She speaks to you as kin: "If this is true, it is a wound to all of us. Be careful how you cut."' },
      { if: { race: ['dwarf'] }, text: '"A dwarf in my hall," she says. "The last one came to sign a treaty. I hope you bring better news."' },
    ],
    choices: [
      { text: 'Show her your proof and ask for her writ.', if: EV(2), effects: [{ item: 'queenwrit' }, { set: 'a4_queen_ally' }, { attitude: { npc: 'aerineth', n: 2 } }], goto: 'a4_queen_writ' },
      { text: 'Read her face: does she already suspect him? (Insight)', if: { notFlag: 'a4_grief_known' }, check: { skill: 'insight', dc: 13, success: 'a4_queen_suspects', fail: 'a4_city', failEffects: [{ toast: 'She dismisses you graciously.' }] } },
      { text: '"I will bring you proof, Majesty."', effects: [{ attitude: { npc: 'aerineth', n: 1 } }], goto: 'a4_city' },
    ],
  },
  {
    id: 'a4_queen_suspects', scene: 'npc_queen', title: 'A Queen\'s Fear',
    text: ['You see it: not disbelief, but fear. She has wondered too. "Caelith lost his wife and son in the goblin war," she says quietly. "He has never stopped trying to bring them home. Grief makes doors in people. Find out who has been walking through his." She gives you a moonstone pass to the Gala.'],
    onEnter: [{ set: 'a4_gala_invite' }, { set: 'a4_grief_known' }, { attitude: { npc: 'aerineth', n: 1 } }, { xp: 100 }],
    next: 'a4_city',
  },
  {
    id: 'a4_queen_writ', scene: 'npc_queen', title: 'The Queen\'s Writ',
    text: ['"Enough." Aerineth signs a writ in silver ink and seals it herself. "You act in my name. Arrest him quietly if you can. If you cannot..." She stops. "Bring him to me alive. I would like to ask him why."'],
    onEnter: [{ xp: 150 }, { lyra: 'a queen\'s writ in your hand, still warm from the wax. half the court would kill for that seal. do NOT spend it on cake.', mood: 'tease' }],
    next: 'a4_city',
  },
  {
    id: 'a4_temple', scene: 'scene_moonwell', title: 'Moonwell Terrace',
    text: ['The Moonwell is a round pool on a terrace of white marble, so still it holds the moon even at noon. High Priestess Lunareth, very old and very calm, is tending it.'],
    variants: [
      { if: { race: ['tiefling'] }, text: 'Two acolytes step into your path. "The well is not for your kind." Lunareth says nothing to stop them.' },
      { if: { any: [{ cls: ['cleric', 'paladin'] }, { bg: ['acolyte'] }] }, text: 'Lunareth sees your holy symbol and beckons you forward. "A servant of the light. Come. Speak."' },
    ],
    choices: [
      { text: 'Speak as one servant of the light to another.', if: { any: [{ cls: ['cleric', 'paladin'] }, { bg: ['acolyte'] }] }, goto: 'a4_temple_lore' },
      { text: '"The well is for everyone who needs it." Persuade the acolytes. (Persuasion)', if: { race: ['tiefling'] }, check: { skill: 'persuasion', dc: 14, adv: { inParty: 'thessaly' }, advNote: 'Thessaly sings a hymn', success: 'a4_temple_lore', fail: 'a4_temple_refused', successEffects: [{ consequence: 'A tiefling was welcomed at the Moonwell of Ilsavel.' }] } },
      { text: 'Describe the violet-eyed dead and ask what binds them. (Religion)', if: { not: { race: ['tiefling'] } }, check: { skill: 'religion', dc: 12, adv: { cls: ['wizard'] }, advNote: 'Arcane training', success: 'a4_temple_lore', fail: 'a4_temple_vague' } },
      back,
    ],
  },
  {
    id: 'a4_temple_refused', scene: 'scene_moonwell', title: 'Turned Away',
    text: ['The acolytes do not move. You leave. Behind you, quietly, Lunareth tells them they will be scrubbing the terrace steps for a month.'],
    onEnter: [{ set: 'a4_temple_done' }],
    next: 'a4_city',
  },
  {
    id: 'a4_temple_vague', scene: 'scene_moonwell', title: 'Old Stories',
    text: ['Lunareth tells you old stories about lanterns and the dead, but nothing you can use. She does press two flasks of Moonwell water into your hands. "For the restless ones."'],
    onEnter: [{ item: 'holywater', qty: 2 }, { set: 'a4_temple_done' }],
    next: 'a4_city',
  },
  {
    id: 'a4_temple_lore', scene: 'scene_moonwell', title: 'The Lantern Canticle',
    text: [
      '"Violet eyes," Lunareth says. "The Lantern Canticle. A forbidden rite: the necromancer binds the dead to a lantern of bone and they answer to whoever holds it. Break the lantern and the dead fall." She looks at the moon in the water. "Whoever taught him that rite did not love him."',
      'She blesses your weapons and gives you Moonwell water. "If you must go into the dark, the well will be with you."',
    ],
    onEnter: [{ set: 'a4_lantern_lore' }, { set: 'a4_temple_done' }, { item: 'holywater', qty: 3 }, { attitude: { npc: 'moonwell', n: 1 } }, { xp: 100 }],
    banter: [{ who: 'posy', text: 'Moonwell water. I am putting some in the soup. Do not tell the priestess.' }],
    next: 'a4_city',
  },
  {
    id: 'a4_archive', scene: 'scene_palace', title: 'The Silverleaf Archive',
    text: ['The Archive is a spiral of shelves around a waterfall, the books protected by a charm against damp.'],
    variants: [
      { if: { counter: { key: 'a4_day', lt: 3 } }, text: 'Loremaster Ithiel Venhar, thin and nervous, almost drops a stack of scrolls when you mention House Morvaine. "Not here," he whispers. "He has... people here."' },
      { if: { counter: { key: 'a4_day', gte: 3 } }, text: 'The Archive has been ransacked. Shelves are toppled. Loremaster Ithiel is gone, and there is violet thread caught on the broken door.' },
    ],
    choices: [
      { text: 'Escort Ithiel to sanctuary at the Moonwell and hear his testimony.', if: { counter: { key: 'a4_day', lt: 3 } }, goto: 'a4_ithiel' },
      { text: 'Search the ruined Archive. (Investigation)', if: { counter: { key: 'a4_day', gte: 3 } }, check: { skill: 'investigation', dc: 13, adv: { bg: ['scholar'] }, advNote: 'You know archives', success: 'a4_archive_late', fail: 'a4_archive_late_fail' } },
      back,
    ],
  },
  {
    id: 'a4_ithiel', scene: 'scene_moonwell', title: 'The Loremaster\'s Testimony',
    text: [
      'At the Moonwell, behind the priestesses, Ithiel finally talks. "Lord Morvaine borrowed the Lantern Canticle from the sealed shelves eleven months ago. He returned it last week. Pages are missing. And the margins..." He swallows. "The margins are annotated. In Goblin."',
      'He writes it all down and signs it with a shaking hand.',
    ],
    onEnter: [{ item: 'testimony' }, ...evidence('a4_ev_testimony'), { set: 'a4_ithiel_safe' }, { set: 'a4_archive_done' }, { set: 'a4_know_stone' }, { xp: 150 }, { consequence: 'Loremaster Ithiel survived to testify.' }],
    banter: [{ who: 'nyssa', text: 'Goblin annotations. Wonderful. So the necromancer has a tutor.' }],
    next: 'a4_city',
  },
  {
    id: 'a4_archive_late', scene: 'scene_palace', title: 'Too Late for Ithiel',
    text: ['Under a fallen shelf you find Ithiel\'s notebook. The last page: "Canticle margins written in Goblin. The teacher is not an elf. Must warn the Queen." The rest of the page is torn away. Of Ithiel himself there is no sign. In the days to come, there never will be.'],
    onEnter: [{ set: 'a4_archive_done' }, { set: 'a4_know_stone' }, { set: 'a4_ithiel_lost' }, { consequence: 'Loremaster Ithiel vanished before you could reach him.' }, { xp: 50 }],
    next: 'a4_city',
  },
  {
    id: 'a4_archive_late_fail', scene: 'scene_palace', title: 'Ashes and Paper',
    text: ['You find nothing but ash and torn pages. Whoever took Ithiel took his notes too.'],
    onEnter: [{ set: 'a4_archive_done' }, { set: 'a4_ithiel_lost' }, { consequence: 'Loremaster Ithiel vanished before you could reach him.' }],
    next: 'a4_city',
  },
  {
    id: 'a4_market', scene: 'scene_moonwell', title: 'The Gilded Stair',
    text: ['The market climbs the cliff in golden steps: silk, spices, silver filigree, singing birds in cages of glass. Everyone is gossiping about the Gala, and about the dead guardsman who sat up.'],
    choices: [
      { text: 'Listen to the gossip. (Perception)', if: { all: [{ notFlag: 'a4_gossip' }, { notFlag: 'a4_gossip_fail' }] }, check: { skill: 'perception', dc: 11, success: 'a4_gossip', fail: 'a4_market', successEffects: [{ set: 'a4_gossip' }], failEffects: [{ set: 'a4_gossip_fail' }, { toast: 'Nothing but Gala fashion.' }] } },
      { text: 'Find the people who move goods that "fell off a cart".', if: { all: [{ any: [{ cls: ['rogue'] }, { bg: ['shadow'] }, { inParty: 'nyssa' }] }, { notFlag: 'a4_servant_gate' }] }, effects: [{ set: 'a4_servant_gate' }, { toast: 'You learn about the servants\' gate on Vesper Ridge.' }], goto: 'a4_market' },
      { text: 'Chat with the cooks who shop for the manor kitchens.', if: { all: [{ any: [{ bg: ['hearthborn'] }, { inParty: 'posy' }] }, { notFlag: 'a4_kitchen_gossip' }] }, effects: [{ set: 'a4_kitchen_gossip' }, { set: 'a4_servant_gate' }, { toast: 'Cooks know everything: the manor buys meat for "guests" nobody sees.' }, { approve: { id: 'posy', n: 1 } }], goto: 'a4_market' },
      { text: 'Buy a Potion of Healing (50 gold).', if: { gold: 50 }, effects: [{ gold: -50 }, { item: 'potion' }], goto: 'a4_market' },
      { text: 'Buy a flask of Alchemist\'s Fire (40 gold).', if: { gold: 40 }, effects: [{ gold: -40 }, { item: 'alchemistfire' }], goto: 'a4_market' },
      back,
    ],
  },
  {
    id: 'a4_gossip', scene: 'scene_moonwell', title: 'Market Gossip',
    text: ['Three useful things: Morvaine Manor has bought a great deal of lamp oil and no wine. Miners say the old Deepsilver workings "breathe" at night. And a goblin was seen in the Whisperpine Woods carrying a letter sealed in violet wax.'],
    onEnter: [{ xp: 50 }],
    next: 'a4_market',
  },
];
