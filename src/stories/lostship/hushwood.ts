import type { StoryNode } from '../../engine/types';
import { add, k } from './util';

// The Sleeping Star, part 3: the Hushwood. The crossing hub, the Rustgut camp at the Split Oak,
// Kragg's lair in Rotroot Hollow, and the search for the ship.

export const hushwood: StoryNode[] = [
  {
    id: 'a5_hushwood_edge', scene: 'scene_hushwood', title: 'The Hushwood',
    text: [
      'The Hushwood swallows sound. Your footsteps land soft as if on felt. The trees are tall and pale, their bark smooth and faintly silver, and their leaves hang perfectly still. Now and then something chimes far off, like a spoon tapped on a glass.',
      'Paths fork and fork again. Mags\'s map stops here, and so does every other map in Thalorin.',
    ],
    variants: [
      { if: { flag: 'a5_mags_with' }, text: 'Mags unrolls a fresh sheet and starts drawing, whispering because it feels rude not to.' },
      { if: { flag: 'a5_followed' }, text: 'Fresh goblin tracks lead deeper in. You know exactly where they went.' },
    ],
    choices: [
      { text: 'Use Mags\'s map to find the old ranger paths.', if: { flag: 'a5_map' }, lockedHint: 'Needs Mags\'s map', goto: 'a5_hush_meet' },
      { text: 'Follow the goblin tracks.', if: { any: [{ flag: 'a5_followed' }, { flag: 'a5_know_camp' }] }, lockedHint: 'You don\'t know where the goblins went', goto: 'a5_hush_meet' },
      { text: 'Read the forest yourself.', check: { skill: 'survival', dc: 12, success: 'a5_hush_meet', fail: 'a5_hush_bramble' } },
    ],
  },
  {
    id: 'a5_hush_bramble', scene: 'scene_hushwood',
    text: ['You walk in a wide, patient circle for an hour before you recognize your own footprints. Then you walk through a stand of silver thorn that chimes as it cuts you. Eventually the path makes sense again, mostly out of pity.'],
    onEnter: [{ damage: '1d4' }, { time: 1 }],
    next: 'a5_hush_meet',
  },
  {
    id: 'a5_hush_crossing', scene: 'scene_hushwood', title: 'The White Stones',
    text: [
      'A ring of white standing stones marks a crossing of three deer-paths. It is the only place in the Hushwood where birds sing.',
      'North, smoke rises from the Split Oak where the Rustgut goblins camp. West, the ground sinks into Rotroot Hollow under a dead tree the size of a castle. East, the scorched line from the meadow runs on into the deep wood.',
    ],
    variants: [
      { if: { flag: 'a5_camp_done' }, text: 'The smoke over the Split Oak has thinned. The goblins there have bigger problems now, mostly you.' },
      { if: { flag: 'a5_lair_done' }, text: 'Rotroot Hollow is quiet.' },
    ],
    banter: [
      { who: 'kestra', text: 'The birds sing here because the stones are older than the goblins. Older than my family. Don\'t touch them with your boots.' },
    ],
    choices: [
      { text: 'Scout the goblin camp at the Split Oak.', if: { notFlag: 'a5_camp_done' }, goto: 'a5_camp' },
      { text: 'Go down into Rotroot Hollow, Kragg\'s lair.', if: { all: [{ notFlag: 'a5_lair_done' }, { any: [{ flag: 'a5_know_lair' }, { flag: 'a5_camp_done' }] }] }, lockedHint: 'You don\'t know where the boss lairs yet', goto: 'a5_lair' },
      { text: 'Visit Kestra\'s glade past the stones.', if: { all: [{ flag: 'a5_k_met' }, { notFlag: 'a5_kestra_gone' }, { notInParty: 'kestra' }] }, goto: 'a5_kestra_glade' },
      { text: 'Rest a while inside the white stones.', if: { notFlag: 'a5_rested' }, effects: [{ set: 'a5_rested' }, { rest: 'short' }], goto: 'a5_stones_rest' },
      { text: 'Follow the scorched line east to find what fell.', goto: 'a5_ship_search' },
    ],
  },
  {
    id: 'a5_stones_rest', scene: 'scene_hushwood',
    text: ['You sit with your back to a warm white stone. A thrush lands on your boot, considers you, and leaves. Something in the stones hums very low, almost the same note as the meadow. You get up feeling steadier.'],
    onEnter: [{ heal: 4 }],
    next: 'a5_hush_crossing',
  },

  // ---------------- The Split Oak camp ----------------
  {
    id: 'a5_camp', scene: 'scene_warrens', title: 'The Split Oak',
    text: [
      'A huge oak, split by lightning long ago, has a goblin camp in its cleft: hide tents, a forge glowing red, and heaps of stolen iron sorted with surprising care. Goblins hammer, argue, and eat. A hobgoblin walks the edge with a longbow.',
    ],
    variants: [
      { if: { flag: 'a5_camp_alert' }, text: 'They know you\'re coming. Extra sentries crouch on the oak\'s branches, peering into the trees.' },
      { if: { not: { any: [{ flag: 'a5_wynn_freed' }, { flag: 'a5_wynn_home' }] } }, text: 'In a cage made of cartwheels by the forge, a skinny human boy is pumping the bellows with a chain on his ankle.' },
    ],
    choices: [
      { text: 'Creep in under cover of the forge smoke.', check: { skill: 'stealth', dc: 13, dis: { flag: 'a5_camp_alert' }, disNote: 'Extra sentries', success: 'a5_camp_sneak', fail: 'a5_camp_spotted' } },
      { text: 'Charge the camp.', if: { notFlag: 'a5_camp_alert' }, goto: 'a5_camp_fight' },
      { text: 'Charge the camp.', if: { flag: 'a5_camp_alert' }, goto: 'a5_camp_fight_hard' },
      { text: 'Walk in openly as an envoy "from Kragg\'s cousin in the hills."', check: { skill: 'deception', dc: 14, adv: { flag: 'a5_snik_friend' }, advNote: 'Snik vouches for you', success: 'a5_camp_bluff', fail: 'a5_camp_spotted' } },
      { text: 'Set the dry bracken around the camp alight.', if: { any: [{ item: 'torch' }, { item: 'alchemistfire' }, { cls: ['wizard'] }] }, lockedHint: 'Needs fire', goto: 'a5_camp_fire' },
      { text: 'Back off to the white stones.', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_camp_spotted', scene: 'scene_warrens',
    text: ['A sentry shrieks. Every hammer stops at once. Then every goblin picks one up.'],
    next: 'a5_camp_fight_hard',
  },
  {
    id: 'a5_camp_fight', scene: 'scene_warrens',
    text: ['You hit the camp before they can grab their weapons.'],
    combat: { enemies: ['goblin', 'goblin', 'hobgoblin'], win: 'a5_camp_won', lose: 'a5_captured', flee: 'a5_hush_crossing', fleeDc: 12 },
  },
  {
    id: 'a5_camp_fight_hard', scene: 'scene_warrens',
    text: ['They were ready. Goblins drop from the oak, the hobgoblin nocks an arrow, and the forge-boss comes at you swinging tongs.'],
    combat: { enemies: ['goblin', 'goblin', 'goblin', 'hobgoblin'], win: 'a5_camp_won', lose: 'a5_captured', flee: 'a5_hush_crossing', fleeDc: 13 },
  },
  {
    id: 'a5_camp_won', scene: 'scene_warrens',
    text: [
      'The camp is yours. Sacks of sorted iron, copper and glass. A crate of salt pork. A goblin ledger, which turns out to be pictures: a big bugbear, a dead tree, and a long fish-shaped thing with a star inside it.',
    ],
    variants: [{ if: { flag: 'a5_mags_brother' }, text: 'In the forge-boss\'s tent you find a battered journal with "TIB FERNWHISTLE" scratched inside the cover. The last pages are a map, drawn by a frightened hand, of a path through the roots to "THE BIG SHIP!!!".' }],
    onEnter: [{ set: 'a5_camp_done' }, { set: 'a5_know_lair' }, add('parts', 2), add('food'), { gold: 12 }, { if: { flag: 'a5_mags_brother' }, set: 'a5_tib_journal' }],
    choices: [
      { text: 'Break open the boy\'s cage.', if: { not: { any: [{ flag: 'a5_wynn_freed' }, { flag: 'a5_wynn_home' }] } }, effects: [{ set: 'a5_wynn_freed' }, { set: 'a5_met_wynn' }], goto: 'a5_wynn_choice' },
      { text: 'Back to the white stones.', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_camp_sneak', scene: 'scene_warrens', title: 'In the Smoke',
    text: ['You slip between tents in the forge smoke. Nobody looks up. You have time for one thing before the smoke shifts.'],
    choices: [
      { text: 'Pick the boy\'s cage and get him out.', if: { not: { any: [{ flag: 'a5_wynn_freed' }, { flag: 'a5_wynn_home' }] } }, effects: [{ set: 'a5_wynn_freed' }, { set: 'a5_met_wynn' }, { set: 'a5_camp_done' }, { set: 'a5_know_lair' }], goto: 'a5_wynn_choice' },
      { text: 'Grab a crate of salt pork and hardtack.', effects: [add('food', 2), { set: 'a5_camp_done' }], goto: 'a5_camp_slipped' },
      { text: 'Grab a sack of the best sorted metal.', effects: [add('parts', 2), { set: 'a5_camp_done' }], goto: 'a5_camp_slipped' },
    ],
  },
  {
    id: 'a5_camp_slipped', scene: 'scene_warrens',
    text: ['You are back in the trees before anyone counts the crates. On the way out you hear two goblins arguing about whose turn it is to carry iron to "the boss under the dead tree."'],
    onEnter: [{ set: 'a5_know_lair' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_camp_bluff', scene: 'scene_warrens',
    text: [
      'You stroll in like you own the forest. The hobgoblin squints, decides you are above his pay grade, and waves you through. The forge-boss shows you the iron with great pride, and gives you the password for the Rotroot so you can "tell the cousin how good we work." It is "Shiny-Shiny-Bang."',
    ],
    onEnter: [{ set: 'a5_lair_pass' }, { set: 'a5_know_lair' }, { set: 'a5_camp_done' }, add('parts'), { xp: 75 }],
    choices: [
      { text: '"The cousin wants the slave boy. Hand him over."', if: { not: { any: [{ flag: 'a5_wynn_freed' }, { flag: 'a5_wynn_home' }] } }, clever: true, effects: [{ set: 'a5_wynn_freed' }, { set: 'a5_met_wynn' }], goto: 'a5_wynn_choice' },
      { text: 'Leave before your luck runs out.', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_camp_fire', scene: 'scene_warrens',
    text: [
      'The bracken goes up with a roar. Goblins scatter screaming into the trees. So do deer, birds, and a family of foxes with their fur smoking. By the time the fire burns out against the wet ground, the camp is ash, the iron is slag, and a long black scar runs through the silver trees.',
    ],
    variants: [{ if: { not: { any: [{ flag: 'a5_wynn_freed' }, { flag: 'a5_wynn_home' }] } }, text: 'You find the boy\'s cage open. Small footprints run away into the wood. You hope they kept running.' }],
    onEnter: [{ set: 'a5_camp_done' }, { set: 'a5_forest_burned' }, { set: 'a5_know_lair' }, ...k(-2), { consequence: 'You set the Hushwood on fire to burn out a goblin camp.' }, { if: { not: { any: [{ flag: 'a5_wynn_freed' }, { flag: 'a5_wynn_home' }] } }, set: 'a5_wynn_lost' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_wynn_choice', scene: 'scene_hushwood', title: 'Wynn',
    text: [
      'Wynn rubs his ankle where the chain was. He is maybe fifteen, all elbows and soot. "They had me pumping bellows for the iron. They\'re feeding it to something. A ship, a real one, in the roots." His eyes shine. "I\'ve seen her. She\'s beautiful."',
      '"Gran\'s going to kill me. Then hug me. Then kill me again."',
    ],
    choices: [
      { text: '"Go home to your grandmother. Here\'s the way back."', effects: [{ set: 'a5_wynn_home' }, { unset: 'a5_wynn_freed' }, { xp: 50 }, { consequence: 'You sent Wynn Ashby home to his grandmother.' }, ...k(1)], goto: 'a5_wynn_home' },
      { text: '"Stay with me. If that ship is real, she\'ll need a cabin boy."', effects: [{ set: 'a5_wynn_with' }], goto: 'a5_wynn_stays' },
    ],
  },
  {
    id: 'a5_wynn_home', scene: 'scene_hushwood',
    text: ['Wynn argues for a while, loses, and goes. At the edge of the trees he turns and shouts, "Second star on the left! Remember me when you go!" Then he runs for Emberhollow.'],
    variants: [{ if: { flag: 'a5_wynn_quest' }, text: 'You kept your promise to Widow Ashby, and somewhere a kettle is going to scream unattended for a very long time.' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_wynn_stays', scene: 'scene_hushwood',
    text: ['Wynn whoops, then remembers to be quiet. He sticks to your heels like a burr and tells you everything he knows about goblins, ships and the correct way to pump a bellows.'],
    variants: [{ if: { flag: 'a5_wynn_quest' }, text: 'You think of Widow Ashby\'s door, and the ham, and the promise. Well. He\'s with you. That\'s nearly home.' }],
    next: 'a5_hush_crossing',
  },

  // ---------------- Rotroot Hollow ----------------
  {
    id: 'a5_lair', scene: 'scene_lair', title: 'Rotroot Hollow',
    banter: [{ who: 'kestra', text: 'That bell on the trophy pole is from the shrine at Ferngate. I want it back too. Not for me. For the shrine.' }],
    text: [
      'The dead tree is the size of a keep. Its roots plunge into a hollow where a cave mouth gapes, hung with goblin trophies: kettles, shovel blades, a church bell. Two hobgoblins guard it, leaning on spears, bored.',
    ],
    variants: [{ if: { flag: 'a5_know_backdoor' }, text: 'Off to one side, a stream slips in under the roots. The back door.' }],
    choices: [
      { text: 'Fight your way in through the front.', goto: 'a5_lair_guards' },
      { text: 'Wade in by the stream under the roots.', if: { flag: 'a5_know_backdoor' }, lockedHint: 'You don\'t know another way in', check: { skill: 'stealth', dc: 12, success: 'a5_kragg_sneak', fail: 'a5_lair_guards' } },
      { text: 'Walk up and give the password.', if: { flag: 'a5_lair_pass' }, lockedHint: 'You don\'t know the password', goto: 'a5_kragg_audience' },
      { text: 'Bellow a challenge: you will fight Kragg, one on one.', check: { skill: 'intimidation', dc: 13, success: 'a5_kragg_duel', fail: 'a5_lair_guards' } },
      { text: 'Not yet. Back to the white stones.', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_lair_guards', scene: 'scene_lair',
    text: ['The guards lower their spears and yell for help. Goblins pour out of the roots.'],
    combat: { enemies: ['hobgoblin', 'goblin', 'goblin'], win: 'a5_kragg', lose: 'a5_captured', flee: 'a5_hush_crossing', fleeDc: 13 },
  },
  {
    id: 'a5_kragg', scene: 'scene_lair', title: 'Kragg Hollowjaw',
    text: [
      'The throne room is a cave of roots, lit by a lump of blue metal pulsing on a stand like a slow heart. Kragg Hollowjaw rises from a throne of welded shields: a bugbear twice your height, one jaw-tusk broken off. Around his neck, on a leather thong, hangs a brass compass whose needle glows.',
      '"Little thief," he rumbles. "Kragg is going to the sky. You are going in the soup."',
    ],
    choices: [
      { text: 'Fight him.', goto: 'a5_kragg_fight' },
      { text: '"The sky\'s big enough for both of us. Give me the compass and keep your heart-stone."', check: { skill: 'persuasion', dc: 14, success: 'a5_kragg_deal', fail: 'a5_kragg_fight' } },
      { text: 'Throw him a bag of gold and run while he counts it.', if: { gold: 20 }, lockedHint: 'Needs 20 gold', effects: [{ gold: -20 }], check: { skill: 'deception', dc: 12, success: 'a5_kragg_fled', fail: 'a5_kragg_fight' } },
    ],
  },
  {
    id: 'a5_kragg_fight', scene: 'scene_lair',
    text: ['Kragg pulls a morningstar from behind the throne. It is made of an anvil.'],
    combat: { enemies: ['kragg', 'goblin'], win: 'a5_kragg_won', lose: 'a5_captured', boss: true },
  },
  {
    id: 'a5_kragg_duel', scene: 'scene_lair',
    text: ['Your voice booms down into the roots. A silence, then laughter, and Kragg himself shoulders out of the cave mouth, waving his guards back. "One on one! Kragg likes this! Nobody help, or Kragg eats you after."'],
    combat: { enemies: ['kragg'], win: 'a5_kragg_won', lose: 'a5_captured', boss: true },
  },
  {
    id: 'a5_kragg_sneak', scene: 'scene_lair', title: 'Under the Roots',
    text: ['You come up dripping in a root-cellar behind the throne room. Kragg is asleep on his throne of shields, snoring like a rockslide. The compass hangs from his neck. The pulsing blue heart-stone sits on its stand, an arm\'s length from his hand.'],
    choices: [
      { text: 'Lift the compass off his neck and the stone off the stand.', check: { skill: 'sleight', dc: 15, success: 'a5_kragg_stolen', fail: 'a5_kragg_wakes' } },
      { text: 'Strike while he sleeps.', goto: 'a5_kragg_ambush' },
      { text: 'Take only the heart-stone; it\'s further from his hand.', check: { skill: 'stealth', dc: 11, success: 'a5_kragg_stone', fail: 'a5_kragg_wakes' } },
    ],
  },
  {
    id: 'a5_kragg_wakes', scene: 'scene_lair',
    text: ['One eye opens. It is yellow, and it is looking right at you. "Thief," Kragg says, almost pleased.'],
    next: 'a5_kragg_fight',
  },
  {
    id: 'a5_kragg_ambush', scene: 'scene_lair',
    text: ['Your first blow lands before he is awake. He roars up out of the throne bleeding and furious.'],
    combat: { enemies: ['kragg'], weaken: { if: { flag: 'a5_know_backdoor' }, hpPct: 60, note: 'Kragg was caught asleep' }, win: 'a5_kragg_won', lose: 'a5_captured', boss: true },
  },
  {
    id: 'a5_kragg_stolen', scene: 'scene_lair',
    text: ['The thong slides over his head. The stone is warm as a loaf in your hands. Kragg snores on. You are back in the stream and gone before he wakes, and then the whole Hushwood hears him wake.'],
    onEnter: [{ item: 'starcompass' }, { item: 'skyheart' }, { set: 'a5_lair_done' }, { set: 'a5_kragg_alive' }, { set: 'a5_kragg_hunting' }, { xp: 150 }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kragg_stone', scene: 'scene_lair',
    text: ['You lift the heart-stone and slip away. Kragg sleeps on with the compass still around his neck. When he wakes, he will be very angry, and he will know exactly where you are going.'],
    onEnter: [{ item: 'skyheart' }, { set: 'a5_lair_done' }, { set: 'a5_kragg_alive' }, { set: 'a5_kragg_hunting' }, { xp: 100 }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kragg_deal', scene: 'scene_lair',
    text: ['Kragg thinks about it so hard you can hear it. Then he yanks the compass off and throws it at your head. "Stupid needle only points at the boat anyway. Kragg knows where the boat is. Kragg will be there first." The heart-stone stays on its stand.'],
    onEnter: [{ item: 'starcompass' }, { set: 'a5_lair_done' }, { set: 'a5_kragg_alive' }, { set: 'a5_goblins_at_ship' }, { xp: 100 }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kragg_fled', scene: 'scene_lair',
    text: ['Gold bursts across the floor. Kragg drops to his knees counting, then loses count, then starts over. You are out of the hollow before he gets past eleven. You take nothing with you but your skin.'],
    onEnter: [{ set: 'a5_lair_done' }, { set: 'a5_kragg_alive' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kragg_audience', scene: 'scene_lair',
    text: ['"Shiny-Shiny-Bang," you say. The guards stand aside, and you are led into a throne room of roots before Kragg Hollowjaw himself, a bugbear twice your height, a glowing compass around his neck. "Envoy," he rumbles. "Kragg is listening."'],
    choices: [
      { text: '"The cousin will carry the heart-stone to the ship for you, where it\'s safe."', check: { skill: 'deception', dc: 13, success: 'a5_kragg_conned', fail: 'a5_kragg_fight' } },
      { text: 'Drop the act and attack while the guards are outside.', goto: 'a5_kragg_ambush' },
      { text: 'Bargain honestly for the compass.', check: { skill: 'persuasion', dc: 13, success: 'a5_kragg_deal', fail: 'a5_kragg_fight' } },
    ],
  },
  {
    id: 'a5_kragg_conned', scene: 'scene_lair',
    text: ['Kragg nods solemnly and hands you the heart-stone, then the compass "so you don\'t get lost." He even gives you a goblin escort for the first mile. When he finds out, and he will, the roar will shake leaves off trees a league away.'],
    onEnter: [{ item: 'starcompass' }, { item: 'skyheart' }, { set: 'a5_lair_done' }, { set: 'a5_kragg_alive' }, { set: 'a5_kragg_hunting' }, { xp: 150 }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kragg_won', scene: 'scene_lair', title: 'The Hollow Is Yours',
    banter: [{ who: 'kestra', text: 'Six months I hunted him. Six months. And you just... walk in.' }, { who: 'kestra', text: '...Good work. I mean it. Don\'t look at me like that.' }],
    text: ['Kragg Hollowjaw falls like a tree, and the throne of shields collapses under him. The surviving goblins flee squealing. You take the glowing compass from his neck and the warm blue heart-stone from its stand. Behind the throne is the tribe\'s hoard: coins, copper, and good steel.'],
    onEnter: [{ item: 'starcompass' }, { item: 'skyheart' }, { gold: 40 }, add('parts'), add('cargo', 20), { set: 'a5_lair_done' }, { set: 'a5_kragg_dead' }, { consequence: 'You killed Kragg Hollowjaw, chief of the Rustgut goblins.' }],
    next: 'a5_hush_crossing',
  },

  // ---------------- Finding the ship ----------------
  {
    id: 'a5_ship_search', scene: 'scene_hushwood', title: 'The Scorched Line',
    banter: [{ who: 'kestra', text: 'Mother\'s compass is pulling so hard I can feel it in my teeth. We\'re close.', if: { flag: 'a5_k_returned' } }],
    text: ['The scorched line runs east through the silver trees, but the forest has started healing over it: new growth, fallen trunks, ferns as tall as you. The trail comes and goes.'],
    choices: [
      { text: 'Let Kestra lead.', if: { inParty: 'kestra' }, goto: 'a5_ship_found' },
      { text: 'Follow the compass needle.', if: { item: 'starcompass' }, lockedHint: 'Needs a compass that points at the ship', goto: 'a5_ship_found' },
      { text: 'Trust what you know: the meadow vision, Tib\'s journal, or Kestra\'s directions.', if: { any: [{ flag: 'a5_vision' }, { flag: 'a5_tib_journal' }, { flag: 'a5_k_directions' }] }, lockedHint: 'You have no vision or map of the place', check: { skill: 'survival', dc: 12, adv: { any: [{ flag: 'a5_vision' }, { flag: 'a5_k_directions' }] }, advNote: 'You know the way', success: 'a5_ship_found', fail: 'a5_lost_woods' } },
      { text: 'Follow the goblin iron-carriers\' trail.', if: { any: [{ flag: 'a5_know_camp' }, { flag: 'a5_camp_done' }] }, lockedHint: 'You don\'t know their routes', effects: [{ set: 'a5_goblins_at_ship' }], goto: 'a5_ship_found' },
      { text: 'Push on by instinct.', check: { skill: 'survival', dc: 15, success: 'a5_ship_found', fail: 'a5_lost_woods' } },
      { text: 'Go back to the white stones.', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_lost_woods', scene: 'scene_hushwood', title: 'Lost',
    text: ['The silver trees all look the same. The chiming stops. The light goes grey and stays grey. You have been walking a long time and you are no longer sure which way is east, or how long ago you ate.'],
    onEnter: [{ time: 1 }, { set: 'a5_lost_once' }],
    choices: [
      { text: 'Keep walking. Something has to change.', check: { save: 'con', dc: 12, success: 'a5_ship_found', fail: 'a5_lost_deeper' } },
      { text: 'Climb a tree to look over the canopy.', check: { skill: 'athletics', dc: 12, success: 'a5_ship_found', fail: 'a5_lost_fall' } },
      { text: 'Retrace your steps to the white stones.', check: { skill: 'survival', dc: 10, success: 'a5_hush_crossing', fail: 'a5_lost_deeper' } },
    ],
  },
  {
    id: 'a5_lost_fall', scene: 'scene_hushwood',
    text: ['A silver branch snaps with a sound like a bell, and you fall a long way through leaves. When you can breathe again, you limp on.'],
    onEnter: [{ damage: '1d6' }],
    next: 'a5_lost_deeper',
  },
  {
    id: 'a5_lost_deeper', scene: 'scene_hushwood', title: 'Where the Maps Go Blank',
    text: ['Night, and then another. Your food runs low. Once you hear chiming close by, and once something that might have been a ship\'s bell, very far off and very sad.'],
    choices: [
      { text: 'Follow the bell.', check: { skill: 'perception', dc: 13, success: 'a5_ship_found', fail: 'a5_end_lost' } },
      { text: 'Eat the last of your food and keep a straight line.', if: { counter: { key: 'a5_food', gte: 1 } }, lockedHint: 'You have no food left', effects: [{ add: { key: 'a5_food', n: -1 } }], goto: 'a5_ship_found' },
      { text: 'Lie down under the silver trees. Just for a moment.', goto: 'a5_end_lost' },
    ],
  },
  {
    id: 'a5_end_lost', scene: 'scene_hushwood',
    title: 'Where the Maps Go Blank',
    text: [
      'The Hushwood keeps you. Not cruelly. It is simply very large, and very quiet, and you are very tired.',
      'Years later, a cartographer from Emberhollow draws a map of the deep Hushwood, and in its very center, where the silver trees are tallest, she writes a small note: "Somebody\'s camp. Old. Nobody came back for it."',
    ],
    ending: { id: 'lost', title: 'Where the Maps Go Blank', tone: 'dark' },
  },
  {
    // Stage (c) replaces this with the ship itself.
    id: 'a5_ship_found', scene: 'scene_hushwood', title: 'The Lantern',
    text: [
      'The roots part, and there she is. A ship, long as a street, dark and smooth as a river stone, lying in a hollow where the Hushwood has grown over her like a blanket. Silver roots wrap her hull. Letters run along her side in a script you shouldn\'t be able to read, and somehow can: LANTERN OF THE LONG DARK.',
    ],
    ending: { id: 'found', title: 'The Sleeping Star', tone: 'good' },
  },
];
