import type { StoryNode } from '../../engine/types';
import { back, day, evidence } from './common';

// The woods, the orc camp, the goblin warrens, and rallying the city.
export const wilds: StoryNode[] = [
  {
    id: 'a4_woods', scene: 'scene_whisperwood', title: 'The Whisperpine Woods',
    text: ['Silver pines and white birches whisper above a carpet of needles. An old star-carved waystone stands at a crossing. Beside it, a trampled goblin trail heads up toward the high pass.'],
    onEnter: [day(1), { set: 'a4_woods_done' }],
    variants: [{ if: { bg: ['starfarer'] }, text: 'The star-carvings on the waystone match the constellation over Starfall Meadow. You do not know why that makes your skin prickle.' }],
    banter: [{ who: 'sela', text: 'These trees are older than the city. And they are angry. Goblins have been cutting them for shoring.' }],
    choices: [
      { text: 'Track the goblin courier. (Survival)', check: { skill: 'survival', dc: 12, adv: { any: [{ cls: ['ranger'] }, { race: ['elf'] }, { inParty: 'sela' }] }, advNote: 'Woodwise', success: 'a4_courier', fail: 'a4_courier_fight' } },
      { text: 'Follow the trail up to the high pass.', goto: 'a4_orc_camp' },
    ],
  },
  {
    id: 'a4_courier', scene: 'scene_whisperwood', title: 'The Courier',
    text: ['You catch the goblin courier napping under a birch, a letter sealed in violet wax tucked into his belt. He wakes up with your hand on his collar and immediately starts negotiating.'],
    choices: [
      { text: 'Scare a full confession out of him. (Intimidation)', check: { skill: 'intimidation', dc: 12, adv: { race: ['halforc'] }, advNote: 'He is terrified of orcs', success: 'a4_confession', fail: 'a4_courier_fight' } },
      { text: 'Offer him a better deal: gold and freedom. (Persuasion, 20 gold)', if: { gold: 20 }, effects: [{ gold: -20 }], check: { skill: 'persuasion', dc: 11, success: 'a4_confession', fail: 'a4_courier_fight' }, clever: true },
      { text: 'Let him go, and follow him home.', effects: [{ set: 'a4_know_warrens' }, { toast: 'He runs straight to the Gnawholes.' }], goto: 'a4_orc_camp' },
    ],
  },
  {
    id: 'a4_courier_fight', scene: 'foe_warren_goblin', title: 'Ambush at the Waystone',
    text: ['The courier is not alone. His escorts burst out of the bracken, one of them riding a worg.'],
    combat: { enemies: ['warrengoblin', 'warrengoblin', 'worg'], win: 'a4_confession', lose: 'a4_woods_lose', flee: 'a4_city', fleeDc: 11 },
  },
  {
    id: 'a4_woods_lose', scene: 'scene_whisperwood', title: 'Left in the Needles',
    text: ['You come to among the pine needles, sore and robbed. Elven foresters help you back to the city.'],
    onEnter: [{ gold: -15 }],
    next: 'a4_city',
  },
  {
    id: 'a4_confession', scene: 'scene_whisperwood', title: 'A Goblin Confession',
    text: ['"Snivvik is the boss! Not the elf-lord. Snivvik tells the elf-lord what to do and the elf-lord thinks it is his idea! Ghorza brings the orcs over the pass on the night after the Gala, and the elf opens the door, and everybody gets silver!" He signs the confession with a muddy pawprint.'],
    onEnter: [{ item: 'confession' }, ...evidence('a4_ev_confession'), { set: 'a4_know_snivvik' }, { set: 'a4_know_date' }, { set: 'a4_know_warrens' }, { xp: 150 }],
    choices: [
      { text: 'Scout the orc camp at the high pass.', goto: 'a4_orc_camp' },
      back,
    ],
  },
  {
    id: 'a4_orc_camp', scene: 'npc_ghorza', title: 'Ghorza\'s Camp',
    text: ['From a ridge above the high pass you see the Ironjaw warband: hundreds of orcs around red fires. In the middle, a towering orc with an iron jaw-plate and a red cloak is sharpening a cleaver-axe the size of a door: Warlord Ghorza Ironjaw.'],
    variants: [
      { if: { world: { key: 'grimfang', eq: 'rampant' } }, text: 'Grimfang banners fly among them too. The clans you failed to stop at Redclaw have joined her.' },
      { if: { world: { key: 'grimfang', eq: 'peace' } }, text: 'You see no Grimfang banners. Word of the Redclaw peace has reached even here.' },
    ],
    choices: [
      { text: 'Walk into camp under a peace sign and speak with Ghorza.', if: { any: [{ race: ['halforc'] }, { inParty: 'gorrash' }, { world: { key: 'grimfang', eq: 'peace' } }, { world: { key: 'grimfang', eq: 'yours' } }] }, goto: 'a4_ghorza_parley' },
      { text: 'Walk into camp anyway and demand to speak with her. (Intimidation)', if: { not: { any: [{ race: ['halforc'] }, { inParty: 'gorrash' }, { world: { key: 'grimfang', eq: 'peace' } }, { world: { key: 'grimfang', eq: 'yours' } }] } }, check: { skill: 'intimidation', dc: 15, adv: { race: ['dragonborn'] }, advNote: 'Dragon-blood', success: 'a4_ghorza_parley', fail: 'a4_city', failEffects: [{ damage: '2d6' }, { toast: 'Chased off with spears.' }] } },
      { text: 'Count their strength and slip away. (Stealth)', check: { skill: 'stealth', dc: 12, success: 'a4_city', fail: 'a4_city', successEffects: [{ set: 'a4_orc_count' }, { xp: 50 }, { toast: 'You know their numbers and their path.' }], failEffects: [{ damage: '1d8' }, { toast: 'An arrow grazes you as you run.' }] } },
    ],
  },
  {
    id: 'a4_ghorza_parley', scene: 'npc_ghorza', title: 'Parley with the Warlord',
    text: ['Ghorza looks down at you from a height that is mostly orc and partly attitude. "A talker. Talk fast."'],
    banter: [{ who: 'gorrash', text: 'Ghorza. Gorrash of Grimfang greets you. This one is shield-kin to Gorrash. Hear them.' }],
    choices: [
      { text: '"Snivvik is using you too. When the city falls, his goblins keep the silver." (Persuasion)', if: { flag: 'a4_know_snivvik' }, check: { skill: 'persuasion', dc: 13, adv: { any: [{ item: 'confession' }, { inParty: 'gorrash' }] }, advNote: 'Proof / kin', success: 'a4_ghorza_turned', fail: 'a4_ghorza_insult' } },
      { text: '"The elves will be waiting. You will die on that stair." (Intimidation)', check: { skill: 'intimidation', dc: 15, adv: { any: [{ race: ['halforc'] }, { world: { key: 'grimfang', eq: 'yours' } }, { flag: 'a4_defense_ready' }] }, advNote: 'Respected / city ready', success: 'a4_ghorza_turned', fail: 'a4_ghorza_insult' } },
      { text: 'Leave before she changes her mind.', goto: 'a4_city' },
    ],
  },
  {
    id: 'a4_ghorza_turned', scene: 'npc_ghorza', title: 'The Warlord Thinks',
    text: ['Ghorza spits into the fire. "Goblins. Always goblins." She stands. "The Ironjaw do not hold doors for goblin rats. When the horn blows, we will not be at your gate. Maybe we will be at Snivvik\'s." She grins. It is not a nice grin, but it is not aimed at you.'],
    onEnter: [{ set: 'a4_ghorza_turned' }, { xp: 250 }, { attitude: { npc: 'ghorza', n: 2 } }, { consequence: 'Warlord Ghorza turned her warband away from Ilsavel.' }, { lyra: 'you talked an orc warlord out of a war. with WORDS. Ghorza is still staring at you like you grew a second head.', mood: 'impressed' }],
    next: 'a4_city',
  },
  {
    id: 'a4_ghorza_insult', scene: 'npc_ghorza', title: 'Not Convinced',
    text: ['"Words," Ghorza says. "Elves are full of them. Go, before I decide you are breakfast." You leave with your dignity mostly intact.'],
    onEnter: [{ attitude: { npc: 'ghorza', n: -1 } }],
    next: 'a4_city',
  },
  {
    id: 'a4_warrens_entry', scene: 'scene_warrens', title: 'The Gnawholes',
    text: ['The goblin warrens are a maze of burrows lit by green braziers, full of stolen elven treasure: silver goblets, a harp, half a statue. At the heart of it, on a junk throne, sits a goblin in stolen purple robes, holding a staff topped with a green stone. Thin green threads of light run from his fingers up into the dark, like puppet strings.'],
    onEnter: [{ if: { notFlag: 'a4_mine_done' }, time: 1 }, { set: 'a4_warrens_done' }, { set: 'a4_know_snivvik' }],
    variants: [{ if: { flag: 'a4_snivvik_warned' }, text: 'He is expecting you. "Ah! The voice in the stone! Welcome, welcome!"' }],
    choices: [
      { text: 'Sneak closer and steal his whisper-stone. (Stealth)', if: { notFlag: 'a4_snivvik_warned' }, check: { skill: 'stealth', dc: 14, adv: { any: [{ race: ['halfling'] }, { cls: ['rogue'] }, { inParty: 'nyssa' }] }, advNote: 'Shadow-quiet', success: 'a4_warrens_steal', fail: 'a4_snivvik_fight' } },
      { text: 'Pose as Morvaine\'s envoy. (Deception)', check: { skill: 'deception', dc: 15, adv: { item: 'morvainering' }, advNote: 'The violet signet', dis: { flag: 'a4_snivvik_warned' }, disNote: 'He was warned', success: 'a4_warrens_envoy', fail: 'a4_snivvik_fight' } },
      { text: 'Attack the puppet-master now.', goto: 'a4_snivvik_fight' },
      { text: 'Withdraw to the city.', goto: 'a4_city' },
    ],
  },
  {
    id: 'a4_warrens_steal', scene: 'scene_warrens', title: 'Light Fingers',
    text: ['You lift the stone from the staff while Snivvik is busy bossing three goblins about a goblet. The green strings flicker. Far away, up in the city, a man in a violet doublet suddenly feels very alone.'],
    onEnter: [{ item: 'whisperstone' }, ...evidence('a4_ev_stone'), { set: 'a4_morvaine_doubts' }, { xp: 200 }],
    next: 'a4_city',
  },
  {
    id: 'a4_warrens_envoy', scene: 'npc_snivvik', title: 'Snivvik Velvet-Tongue',
    text: ['"An envoy! From my dear lord!" Snivvik bows so low his nose touches the floor. "Tell him: the night after the Gala. The gate, the gate, the GATE. And tell him Snivvik has his wife and boy all ready to wake up." He laughs. "Tell him that especially."'],
    onEnter: [{ set: 'a4_know_date' }, { set: 'a4_know_lie' }, { xp: 150 }],
    variants: [{ if: { cls: ['cleric', 'paladin', 'wizard'] }, text: 'You know enough about death to know the truth: nothing Snivvik has can bring anyone back. He has been lying to Morvaine all along.' }],
    choices: [
      { text: 'Strike now, while he is close and smug.', goto: 'a4_snivvik_fight' },
      { text: 'Bow, leave, and take the truth to Morvaine.', goto: 'a4_city' },
    ],
  },
  {
    id: 'a4_snivvik_fight', scene: 'npc_snivvik', title: 'The Puppet-Master',
    text: ['"No, no, no, NO." Snivvik shrieks, and green flame blooms around his staff. Goblins pour out of the burrows.'],
    combat: { enemies: ['snivvik', 'warrengoblin', 'warrengoblin'], boss: true, allies: [{ id: 'orcally', if: { flag: 'a4_ghorza_turned' } }], win: 'a4_snivvik_dead', lose: 'a4_warrens_lose', flee: 'a4_city', fleeDc: 13 },
  },
  {
    id: 'a4_warrens_lose', scene: 'scene_warrens', title: 'Thrown Out',
    text: ['The goblins drag you through the burrows and dump you in a ravine with your pockets emptied. Snivvik will move faster now.'],
    onEnter: [{ gold: -25 }, day(1)],
    next: 'a4_city',
  },
  {
    id: 'a4_snivvik_dead', scene: 'scene_warrens', title: 'The Strings Are Cut',
    text: ['Snivvik falls off his junk throne in a clatter of stolen silver. The green strings snap and fade. The goblins of the Gnawholes look at each other, at you, and run.'],
    onEnter: [{ set: 'a4_snivvik_dead' }, { item: 'whisperstone' }, ...evidence('a4_ev_stone'), { set: 'a4_morvaine_doubts' }, { xp: 400 }, { gold: 120 }, { consequence: 'You slew Snivvik Velvet-Tongue, the goblin puppet-master.' }],
    next: 'a4_city',
  },
  // ---- rallying factions ----
  {
    id: 'a4_factions', scene: 'npc_seraphine', title: 'Rallying Ilsavel',
    text: ['If the worst happens, the city needs more than one hero. First, the Silver Guard.'],
    onEnter: [{ set: 'a4_factions_done' }],
    choices: [
      { text: 'Ask Captain Seraphine to drill the gate garrison.', if: { any: [{ inParty: 'seraphine' }, { attitude: { npc: 'silverguard', gte: 1 } }] }, effects: [{ set: 'a4_ally_guard' }, { inc: 'a4_allies' }, { toast: 'The Silver Guard will stand with you.' }], goto: 'a4_factions2' },
      { text: 'Convince the watch-sergeants. (Persuasion)', if: { not: { any: [{ inParty: 'seraphine' }, { attitude: { npc: 'silverguard', gte: 1 } }] } }, check: { skill: 'persuasion', dc: 14, adv: { bg: ['soldier'] }, advNote: 'Old soldier', dis: { flag: 'a4_marked' }, disNote: 'They remember you', success: 'a4_factions2', fail: 'a4_factions2', successEffects: [{ set: 'a4_ally_guard' }, { inc: 'a4_allies' }] } },
    ],
  },
  {
    id: 'a4_factions2', scene: 'scene_moonwell', title: 'Temple and Deep',
    text: ['Next: the Moonwell priestesses, and the miners of the lower city, half of them dwarves whose families stayed after the old treaty.'],
    choices: [
      { text: 'Ask Lunareth to bless the walls.', if: { attitude: { npc: 'moonwell', gte: 1 } }, effects: [{ set: 'a4_ally_temple' }, { inc: 'a4_allies' }, { toast: 'The Moonwell will light the walls against the dead.' }], goto: 'a4_factions3' },
      { text: 'Rouse the dwarven miners: "This was our hall before it was theirs."', if: { any: [{ race: ['dwarf'] }, { inParty: 'borin' }] }, effects: [{ set: 'a4_ally_miners' }, { inc: 'a4_allies' }, { toast: 'Dwarven picks and hammers join the defence.' }], goto: 'a4_factions3' },
      { text: 'Rouse the miners with a speech. (Performance)', check: { skill: 'performance', dc: 13, adv: { cls: ['bard'] }, advNote: 'Born for it', success: 'a4_factions3', fail: 'a4_factions3', successEffects: [{ set: 'a4_ally_miners' }, { inc: 'a4_allies' }] } },
    ],
  },
  {
    id: 'a4_factions3', scene: 'scene_palace', title: 'The Houses',
    text: ['Last, the great elven Houses, who would rather die than agree with each other, and might.'],
    choices: [
      { text: 'Speak as kin to the Houses of Ilsavel. (Persuasion)', if: { race: ['elf'] }, check: { skill: 'persuasion', dc: 13, adv: { race: ['elf'] }, advNote: 'Elven kin', success: 'a4_factions_done', fail: 'a4_factions_done', successEffects: [{ set: 'a4_ally_houses' }, { inc: 'a4_allies' }] } },
      { text: 'Show the Houses their names on Morvaine\'s list.', if: { item: 'boneledger' }, effects: [{ set: 'a4_ally_houses' }, { inc: 'a4_allies' }, { attitude: { npc: 'council', n: 2 } }], goto: 'a4_factions_done' },
      { text: 'Skip the Houses. They would only argue.', goto: 'a4_factions_done' },
    ],
  },
  {
    id: 'a4_factions_done', scene: 'scene_ilsavel', title: 'A City Ready',
    text: ['By evening, there are more lanterns on the walls than on the Gala terraces.'],
    variants: [
      { if: { counter: { key: 'a4_allies', gte: 3 } }, text: 'Guard, temple, miners and Houses: for once, all of Ilsavel is pulling the same way.' },
      { if: { counter: { key: 'a4_allies', lt: 2 } }, text: 'It is not much. It may be enough.' },
    ],
    onEnter: [day(1), { xp: 100 }, { if: { counter: { key: 'a4_allies', gte: 2 } }, set: 'a4_defense_ready' }],
    next: 'a4_city',
  },
];
