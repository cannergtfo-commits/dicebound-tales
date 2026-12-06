import type { Cond, StoryNode } from '../../engine/types';
import { add, k } from './util';

// The Sleeping Star, part 5: the Lantern. Getting in, waking her (power), patching her (hull), stocking her
// (food/parts/potions/cargo), signing crew, Kragg's siege, and the departure endings. Each departure ending
// records the ship in GameState.ship ({ ship } effect) so the Starward tales know what you left with.
const c = (key: string, gte?: number, lt?: number): Cond => ({ counter: { key: 'a5_' + key, ...(gte !== undefined ? { gte } : {}), ...(lt !== undefined ? { lt } : {}) } });
// Kragg (alive, either untouched in his lair or robbed/bargained with) comes for the ship if he is hunting you,
// his work crew saw you, or you spent a day waiting for crew.
const siegePending: Cond = { all: [{ notFlag: 'a5_kragg_dead' }, { notFlag: 'a5_siege_done' }, { any: [{ flag: 'a5_kragg_hunting' }, { flag: 'a5_goblins_at_ship' }, { flag: 'a5_waited' }] }] };
// Kestra met you, isn't done with you, but didn't join: she turns up anyway when the goblins come.
const kestraNearby: Cond = { all: [{ notInParty: 'kestra' }, { flag: 'a5_k_met' }, { notFlag: 'a5_kestra_gone' }, { counter: { key: 'a5_scorn', lt: 3 } }] };
const noSiege: Cond = { not: siegePending };
const triumph: Cond = { all: [c('power', 2), c('hull', 3), c('food', 2), c('potions', 1), { any: [{ inParty: 'kestra' }, { flag: 'a5_crew_mags' }, { flag: 'a5_crew_brannoc' }, { flag: 'a5_crew_wynn' }, { flag: 'a5_crew_corra' }] }] };
const good: Cond = { all: [c('power', 2), c('hull', 2)] };
const depart = (outcome: string, status: 'launched' | 'stranded' | 'lost' = 'launched') => [{ ship: { status, outcome } }, { set: 'a5_departed' }];

export const shipNodes: StoryNode[] = [
  {
    id: 'a5_ship_found', scene: 'scene_ship', title: 'The Lantern',
    text: [
      'The roots part, and there she is. A ship, long as a street, dark and smooth as a river stone, lying in a hollow where the Hushwood has grown over her like a blanket. Silver roots wrap her hull. A great pale tree grows out of the ground beside her, its roots threaded through a crack in her side, glowing faintly where they touch.',
      'Letters run along her flank in a script you shouldn\'t be able to read, and somehow can: LANTERN OF THE LONG DARK.',
    ],
    variants: [
      { if: { flag: 'a5_goblins_at_ship' }, text: 'Goblins swarm her flank with crowbars and ropes, prying at the plates and arguing. A hobgoblin with a whip keeps them at it.' },
      { if: { inParty: 'kestra' }, text: 'Kestra has stopped walking. "Mother," she says, so quietly you almost miss it. Then, louder and much too fast: "It\'s- it\'s big. That\'s all. I wasn\'t expecting it to be so big."' },
      { if: { bg: ['starfarer'] }, text: 'Your heart is pounding. The hum in your chest is the same note the ship is humming. Whatever brought you to Thalorin, it sounded like this.' },
    ],
    onEnter: [add('hull', 2), { xp: 100 }, { lyra: 'there she is. go on. say hello. she\'s been waiting a long, long time.', mood: 'sincere' }],
    choices: [
      { text: 'Drive the goblin work crew off her hull.', if: { flag: 'a5_goblins_at_ship' }, goto: 'a5_ship_goblins' },
      { text: 'Slip past the goblins to the hatch.', if: { flag: 'a5_goblins_at_ship' }, check: { skill: 'stealth', dc: 13, success: 'a5_ship_hatch', fail: 'a5_ship_goblins' } },
      { text: 'Shout that Kragg is coming and he\'s furious.', if: { flag: 'a5_goblins_at_ship' }, check: { skill: 'deception', dc: 12, success: 'a5_ship_goblins_fled', fail: 'a5_ship_goblins' } },
      { text: 'Climb down through the roots to the hatch.', if: { notFlag: 'a5_goblins_at_ship' }, goto: 'a5_ship_hatch' },
      { text: 'Walk around her first and look her over.', if: { all: [{ notFlag: 'a5_goblins_at_ship' }, { notFlag: 'a5_walked_round' }] }, effects: [{ set: 'a5_walked_round' }], check: { skill: 'investigation', dc: 11, success: 'a5_ship_walkround', fail: 'a5_ship_hatch' } },
    ],
  },
  {
    id: 'a5_ship_walkround', scene: 'scene_ship',
    text: ['Under a fold of roots you find a goblin stash: crates of the iron they\'ve stolen from half of Thalorin, sorted and stacked, as if they meant to feed it to her. Also a crate of hard tack and a barrel of something that smells like apples and regret.'],
    onEnter: [add('parts', 2), add('food')],
    next: 'a5_ship_hatch',
  },
  {
    id: 'a5_ship_goblins', scene: 'scene_ship',
    text: ['The hobgoblin cracks his whip. "Iron-thieves! Kill them!" The goblins drop their crowbars and pick up knives.'],
    combat: { enemies: ['goblin', 'goblin', 'hobgoblin'], win: 'a5_ship_goblins_won', lose: 'a5_captured', flee: 'a5_hush_crossing', fleeDc: 12 },
  },
  {
    id: 'a5_ship_goblins_won', scene: 'scene_ship',
    text: ['The work crew scatters into the roots. They leave their tools and a pile of salvage they had already pried off. You\'ll put it back where it belongs.'],
    onEnter: [add('parts'), { unset: 'a5_goblins_at_ship' }, { set: 'a5_ship_cleared' }],
    next: 'a5_ship_hatch',
  },
  {
    id: 'a5_ship_goblins_fled', scene: 'scene_ship',
    text: ['"KRAGG IS COMING AND HE IS VERY ANGRY!" you bellow. Every goblin on the hull freezes, looks at every other goblin, and runs. The hobgoblin runs fastest.'],
    onEnter: [{ unset: 'a5_goblins_at_ship' }, { set: 'a5_ship_cleared' }],
    next: 'a5_ship_hatch',
  },
  {
    id: 'a5_ship_hatch', scene: 'scene_ship', title: 'The Hatch',
    text: ['The hatch is a seamless oval of dark metal with a socket in its center shaped like an eight-pointed star. Faint script glows around the rim, pulsing slowly, like breathing.'],
    choices: [
      { text: 'Hold the Starglass Compass to the socket.', if: { item: 'starcompass' }, lockedHint: 'It looks like a key would fit', goto: 'a5_ship_open' },
      { text: 'Ask Kestra to use her mother\'s compass.', if: { all: [{ inParty: 'kestra' }, { flag: 'a5_k_returned' }] }, effects: [...k(1)], goto: 'a5_ship_open_kestra' },
      { text: 'Read the glowing script.', if: { notFlag: 'a5_hatch_tried' }, effects: [{ set: 'a5_hatch_tried' }], check: { skill: 'arcana', dc: 13, adv: { bg: ['starfarer'] }, advNote: 'The script feels familiar', success: 'a5_ship_open', fail: 'a5_hatch_shock' } },
      { text: 'Force it open.', check: { skill: 'athletics', dc: 13, success: 'a5_ship_forced', fail: 'a5_ship_forced_bad' } },
    ],
  },
  {
    id: 'a5_hatch_shock', scene: 'scene_ship',
    text: ['The script flares and a crackle of blue light knocks you on your back. The hatch stays shut, glowing smugly.'],
    onEnter: [{ damage: '1d6' }],
    next: 'a5_ship_hatch',
  },
  {
    id: 'a5_ship_open_kestra', scene: 'scene_ship',
    text: ['Kestra presses the compass into the socket with shaking fingers. It fits perfectly. The hatch sighs open, and a breath of warm air rolls out that smells like rain on stone. "She was here," Kestra whispers. "My mother made this key for this door."'],
    onEnter: [{ set: 'a5_k_mother' }],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_ship_open', scene: 'scene_ship',
    text: ['The script flows like water, and the hatch slides open with a sigh, as though it is relieved. Warm air rolls out. Somewhere deep inside, very faintly, a bell chimes once.'],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_ship_forced', scene: 'scene_ship',
    text: ['You get a crowbar into the seam and heave. Metal groans, then gives. The hatch is open, but it will never seal quite right again.'],
    onEnter: [add('hull', -1)],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_ship_forced_bad', scene: 'scene_ship',
    text: ['The crowbar slips, takes skin off your knuckles, and you try again, and again, until the hatch finally tears open with a shriek. Something inside the ship goes dark that was lit before.'],
    onEnter: [add('hull', -2), { damage: '1d4' }],
    next: 'a5_ship_deck',
  },

  // ---------------- On board ----------------
  {
    id: 'a5_ship_deck', scene: 'scene_ship_inside', title: 'Aboard the Lantern',
    text: [
      'The main corridor curves away in both directions, ribbed like the inside of a shell. Lights wake under your feet as you walk. Doors lead forward to the bridge, aft to the engine, and down to the hold and the infirmary.',
      'As things stand: {ship}',
    ],
    variants: [{ if: siegePending, text: 'Far off in the forest, a goblin war-horn blows. Then another, closer.' }],
    banter: [{ who: 'kestra', text: 'Don\'t touch anything. ...Fine, touch things. Carefully. If you break my mother\'s ship I will never forgive you.' }],
    choices: [
      { text: 'Go forward to the bridge.', if: { notFlag: 'a5_bridge_done' }, goto: 'a5_bridge' },
      { text: 'Go aft to the cold engine.', if: { notFlag: 'a5_engine_done' }, goto: 'a5_engine' },
      { text: 'Go down to the sealed cargo hold.', if: { notFlag: 'a5_hold_done' }, goto: 'a5_hold' },
      { text: 'Search the infirmary.', if: { notFlag: 'a5_med_done' }, goto: 'a5_medbay' },
      { text: 'Patch the cracked hull with salvage.', if: { all: [c('parts', 1), c('hull', undefined, 5)] }, lockedHint: 'Needs spare parts', goto: 'a5_patch' },
      { text: 'Sort out who\'s coming with you.', if: { notFlag: 'a5_crew_done' }, goto: 'a5_crew' },
      { text: 'Make ready to launch.', if: { any: [{ flag: 'a5_engine_done' }, c('power', 1)] }, lockedHint: 'Look at the engine first', goto: 'a5_launch' },
    ],
  },
  {
    id: 'a5_bridge', scene: 'scene_ship_inside', title: 'The Bridge',
    text: ['The bridge is a dome of dark glass. As you step in, stars bloom across it, thousands of them, and a soft voice speaks from everywhere at once. "Lantern of the Long Dark. Crew absent. Heart cold. Hull breached. Who... are you?"'],
    choices: [
      { text: '"Friends. We want to help you fly again."', check: { skill: 'persuasion', dc: 12, success: 'a5_bridge_voice', fail: 'a5_bridge_wary' } },
      { text: 'Lay a hand on the glass and reach for it with your mind.', check: { skill: 'arcana', dc: 13, adv: { bg: ['starfarer'] }, advNote: 'You know this hum', success: 'a5_bridge_voice', fail: 'a5_bridge_wary' } },
      { text: 'Kestra steps forward with her mother\'s compass.', if: { all: [{ inParty: 'kestra' }, { flag: 'a5_k_returned' }] }, goto: 'a5_bridge_kestra' },
      { text: 'Pull the big brass lever and see what happens.', check: { skill: 'investigation', dc: 12, success: 'a5_bridge_lever_ok', fail: 'a5_bridge_lever_bad' } },
    ],
  },
  {
    id: 'a5_bridge_voice', scene: 'scene_ship_inside',
    text: [
      '"Friends." The voice tries the word like a new taste. "Accepted. I am the Lantern. I fell a long way to come home, and then I fell asleep." The stars on the dome rearrange into a chart: four bright points, far away, each with a name you will never forget once you have heard it. "I can take you to them. Wake my heart. Close my wounds. Fill my hold."',
    ],
    onEnter: [{ set: 'a5_bridge_done' }, { set: 'a5_ship_voice' }, { xp: 75 }],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_bridge_wary', scene: 'scene_ship_inside',
    text: ['The voice goes quiet. The stars dim. "Unknown," it says at last. "I will watch you." It will help, but grudgingly, like a cat that hasn\'t decided about you.'],
    onEnter: [{ set: 'a5_bridge_done' }],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_bridge_kestra', scene: 'scene_ship_inside', title: 'Navigator Thornvale',
    text: [
      '"Navigator\'s key recognized," says the voice, and something like joy comes into it. "Navigator Ysolde Thornvale. No. You are younger. You are... her daughter. She told me about you. She sent me home to find you."',
      'Kestra\'s bow clatters to the floor. "She\'s- she\'s alive?" "She was, at the far stars, when I left her. She said: tell Kestra I\'m sorry it took so long." For once, Kestra doesn\'t say anything at all. When you put a hand on her shoulder, she doesn\'t shake it off.',
    ],
    onEnter: [{ set: 'a5_bridge_done' }, { set: 'a5_ship_voice' }, { set: 'a5_k_mother' }, { world: { key: 'ysolde', val: 'alive' } }, ...k(2), { xp: 100 }, { lyra: 'I\'m fine. you\'re crying. I\'m fine.', mood: 'sincere' }],
    banter: [{ who: 'kestra', text: '...If you tell anyone about this, I\'ll deny everything. Thank you.' }],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_bridge_lever_ok', scene: 'scene_ship_inside',
    text: ['You find the lever is labeled, in that script you can somehow read, "EMERGENCY STORES." A panel slides open: sealed packets of something that tastes like bread and honey, enough for weeks.'],
    onEnter: [{ set: 'a5_bridge_done' }, add('food', 2)],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_bridge_lever_bad', scene: 'scene_ship_inside',
    text: ['Every alarm in the ship goes off at once. A bulkhead slams down on your foot. Somewhere a seam tears with a long metal scream. "PLEASE," says the voice, "DO NOT DO THAT."'],
    onEnter: [{ set: 'a5_bridge_done' }, { set: 'a5_ship_voice' }, add('hull', -1), { damage: '1d4' }],
    next: 'a5_ship_deck',
  },

  // ---------------- The heart-engine ----------------
  {
    id: 'a5_engine', scene: 'scene_ship_inside', title: 'The Heart-Engine',
    text: ['The engine room is a cathedral of curved crystal pipes around an empty cradle the size of a cartwheel. The cradle is cold. Through a crack in the wall, the silver roots of the great tree outside have pushed in, and they pulse with soft light.'],
    variants: [{ if: c('power', 1), text: 'The cradle glows now, and the pipes ring faintly, like a choir humming.' }],
    choices: [
      { text: 'Set the Sky-Iron heart-stone into the cradle.', if: { item: 'skyheart' }, lockedHint: 'Something the size of a heart would fit', effects: [{ removeItem: 'skyheart' }, add('power', 2)], goto: 'a5_engine_heart' },
      { text: 'Fit the meadow star-shard into a socket.', if: { item: 'starshard' }, lockedHint: 'A socket the size of a shard', effects: [{ removeItem: 'starshard' }, add('power')], goto: 'a5_engine_shard' },
      { text: 'Have Brannoc jury-rig the cradle with salvage.', if: { all: [{ flag: 'a5_crew_brannoc' }, c('parts', 2), { notFlag: 'a5_jury' }] }, lockedHint: 'Needs a tinker and 2 parts', effects: [{ set: 'a5_jury' }, add('parts', -2), add('power')], goto: 'a5_engine_jury' },
      { text: 'Splice the glowing roots of the tree into the pipes.', if: { notFlag: 'a5_tree_siphoned' }, effects: [{ set: 'a5_tree_siphoned' }, add('power', 2), ...k(-3), { consequence: 'You drained the Hushwood\'s great silver tree to power the ship.' }], goto: 'a5_engine_tree' },
      { text: 'That\'s all you can do here for now.', effects: [{ set: 'a5_engine_done' }], goto: 'a5_ship_deck' },
    ],
  },
  {
    id: 'a5_engine_heart', scene: 'scene_ship_inside',
    text: ['The heart-stone settles into the cradle with a sound like a deep breath. Light runs up every pipe at once. The whole ship shivers, and the hum becomes a song. "Oh," says the voice, from everywhere. "Oh, that is better."'],
    onEnter: [{ xp: 100 }],
    next: 'a5_engine',
  },
  {
    id: 'a5_engine_shard', scene: 'scene_ship_inside',
    text: ['The shard clicks into place and glows. A few pipes light up and ring, thin and sweet. It\'s not much. It\'s more than nothing.'],
    next: 'a5_engine',
  },
  {
    id: 'a5_engine_jury', scene: 'scene_ship_inside',
    text: ['Brannoc rolls up his sleeves, mutters "don\'t look, don\'t look," and does something with copper wire and a frying pan that should not work. It works. "I\'m a genius," he says, faintly. "Nobody tell my wife."'],
    next: 'a5_engine',
  },
  {
    id: 'a5_engine_tree', scene: 'scene_ship_inside',
    text: ['You splice the roots into the crystal pipes. Light floods the cradle. Outside, the great silver tree shudders, and its leaves begin to fall, all at once, like snow.'],
    variants: [{ if: { inParty: 'kestra' }, text: 'Kestra watches the leaves fall through the crack in the wall and says nothing. Her hands are fists.' }],
    banter: [{ who: 'kestra', text: 'That tree was older than Emberhollow. You didn\'t even ask.' }],
    next: 'a5_engine',
  },

  // ---------------- The hold ----------------
  {
    id: 'a5_hold', scene: 'scene_ship_inside', title: 'The Sealed Hold',
    text: ['The hold door opens onto a long dark bay stacked with sealed crates. Between you and them stands a figure of dark metal and pale light, eight feet tall, that was not moving a moment ago and now is. "Cargo is sealed," it says. "Leave, or be removed."'],
    choices: [
      { text: 'Fight the guardian.', goto: 'a5_hold_fight' },
      { text: 'Speak its own language back to it.', check: { skill: 'arcana', dc: 14, adv: { flag: 'a5_ship_voice' }, advNote: 'The ship vouches for you', success: 'a5_hold_calm', fail: 'a5_hold_fight' } },
      { text: 'Back away. It\'s only cargo.', effects: [{ set: 'a5_hold_done' }], goto: 'a5_ship_deck' },
    ],
  },
  {
    id: 'a5_hold_fight', scene: 'scene_ship_inside',
    text: ['The Hullwarden raises two fists like anvils, and comes on.'],
    combat: { enemies: ['hullwarden'], win: 'a5_hold_loot', lose: 'a5_hold_thrown', flee: 'a5_ship_deck', fleeDc: 12 },
  },
  {
    id: 'a5_hold_calm', scene: 'scene_ship_inside',
    text: ['The words come strange in your mouth, but they come. The guardian\'s light softens from white to blue. "Crew," it says, and steps aside, and folds itself neatly into an alcove. You think it is pleased.'],
    onEnter: [{ set: 'a5_warden_friend' }, { xp: 150 }],
    next: 'a5_hold_loot',
  },
  {
    id: 'a5_hold_loot', scene: 'scene_ship_inside',
    text: ['The crates hold things from very far away: sealed food that never spoils, coils of silver wire, plates of a metal lighter than wood, and a strongbox of coins stamped with stars.'],
    onEnter: [{ set: 'a5_hold_done' }, add('food', 2), add('parts', 2), add('cargo', 30), { gold: 20 }],
    next: 'a5_ship_deck',
  },
  {
    id: 'a5_hold_thrown', scene: 'scene_ship_inside',
    text: ['The guardian throws you bodily out of the hold and seals the door behind you. You lie in the corridor counting your teeth. All there. Probably.'],
    onEnter: [{ set: 'a5_hold_done' }],
    next: 'a5_ship_deck',
  },

  // ---------------- Infirmary ----------------
  {
    id: 'a5_medbay', scene: 'scene_ship_inside', title: 'The Infirmary',
    text: ['A small white room with a bed of soft light and a cabinet of vials glowing red. Enough medicine for one choice, and not two.'],
    choices: [
      { text: 'Pocket the vials for yourself.', effects: [{ set: 'a5_med_done' }, { item: 'potion', qty: 2 }], goto: 'a5_ship_deck' },
      { text: 'Leave them racked in the infirmary for the voyage.', effects: [{ set: 'a5_med_done' }, add('potions', 2)], goto: 'a5_ship_deck' },
      { text: 'Lie down in the bed of light and let it heal you.', effects: [{ set: 'a5_med_done' }, { heal: 'full' }, add('potions')], goto: 'a5_medbay_heal' },
      { text: 'Add your own healing draught to the rack.', if: { all: [{ item: 'potion' }, { notFlag: 'a5_med_gave' }] }, lockedHint: 'Needs a Potion of Healing', effects: [{ set: 'a5_med_gave' }, { removeItem: 'potion' }, add('potions')], goto: 'a5_medbay' },
    ],
  },
  {
    id: 'a5_medbay_heal', scene: 'scene_ship_inside',
    text: ['The light hums through you. Every bruise from the Hushwood fades. You stand up feeling new. The bed has spent most of what it had, but one vial still glows in the rack.'],
    next: 'a5_ship_deck',
  },

  // ---------------- Patching ----------------
  {
    id: 'a5_patch', scene: 'scene_ship_inside', title: 'Patching the Hull',
    text: ['You find the worst of the cracks, where the tree roots broke through. With salvage, sweat and stubbornness, you can close some of them.'],
    choices: [
      { text: 'Patch carefully with one load of salvage.', check: { skill: 'athletics', dc: 10, success: 'a5_ship_deck', fail: 'a5_ship_deck', successEffects: [add('parts', -1), add('hull')], failEffects: [add('parts', -1), { toast: 'The patch tears loose' }] } },
      { text: 'Have Brannoc do it properly.', if: { all: [{ flag: 'a5_crew_brannoc' }, c('parts', 1)] }, lockedHint: 'Needs a tinker', effects: [add('parts', -1), add('hull', 2)], goto: 'a5_ship_deck' },
      { text: 'Pour in everything you\'ve got.', if: c('parts', 3), lockedHint: 'Needs 3 parts', effects: [add('parts', -3), add('hull', 2)], goto: 'a5_ship_deck' },
      { text: 'Leave it.', goto: 'a5_ship_deck' },
    ],
  },

  // ---------------- Crew ----------------
  {
    id: 'a5_crew', scene: 'scene_ship_inside', title: 'Who Comes Along',
    text: ['A ship this size wants hands. Some of the people you met on the road might come, if you asked them, and if you can wait for them.'],
    variants: [{ if: { flag: 'a5_kragg_alive' }, text: 'Waiting means giving Kragg time to find you.' }],
    choices: [
      { text: 'Ask Mags to sign on as cartographer.', if: { all: [{ flag: 'a5_mags_with' }, { notFlag: 'a5_crew_mags' }] }, effects: [{ set: 'a5_crew_mags' }, { attitude: { npc: 'mags', n: 1 } }], goto: 'a5_crew_mags' },
      { text: 'Sign Wynn on as cabin boy.', if: { all: [{ flag: 'a5_wynn_with' }, { notFlag: 'a5_crew_wynn' }, { notFlag: 'a5_wynn_sent' }] }, effects: [{ set: 'a5_crew_wynn' }], goto: 'a5_crew_wynn' },
      { text: 'Send Wynn home after all. His grandmother is waiting.', if: { all: [{ flag: 'a5_wynn_with' }, { notFlag: 'a5_crew_wynn' }, { notFlag: 'a5_wynn_sent' }] }, effects: [{ set: 'a5_wynn_sent' }, { set: 'a5_wynn_home' }, ...k(1)], goto: 'a5_crew' },
      { text: 'Send a runner to Emberhollow for Brannoc the tinker.', if: { all: [{ flag: 'a5_brannoc_promise' }, { notFlag: 'a5_crew_brannoc' }] }, effects: [{ set: 'a5_crew_brannoc' }, { set: 'a5_waited' }, add('parts', 2), { time: 1 }], goto: 'a5_crew_brannoc' },
      { text: 'Send word down the Silverrun for Old Corra.', if: { all: [{ flag: 'a5_corra_promise' }, { notFlag: 'a5_crew_corra' }] }, effects: [{ set: 'a5_crew_corra' }, { set: 'a5_waited' }, add('food'), { time: 1 }], goto: 'a5_crew_corra' },
      { text: 'That\'s everyone.', effects: [{ set: 'a5_crew_done' }], goto: 'a5_ship_deck' },
    ],
  },
  {
    id: 'a5_crew_mags', scene: 'scene_ship_inside',
    text: ['Mags is already on the bridge with her nose against the star dome, drawing frantically. "Cartographer? Of THIS? Try and stop me." She doesn\'t look up.'],
    variants: [{ if: { flag: 'a5_tib_journal' }, text: 'She holds Tib\'s journal against her chest. "He saw her. He actually saw her. He\'d have loved this. ...Let\'s go find out what else is out there. For both of us."' }],
    next: 'a5_crew',
  },
  {
    id: 'a5_crew_wynn', scene: 'scene_ship_inside',
    text: ['Wynn salutes so hard he hits himself in the eye. "Cabin boy Ashby reporting! What does a cabin boy do? I\'ll do it! All of it!"'],
    variants: [{ if: { flag: 'a5_wynn_quest' }, text: 'You think of Widow Ashby, and the promise, and the ham. Somehow you will have to make this right.' }],
    onEnter: [{ if: { flag: 'a5_wynn_quest' }, consequence: 'You broke your promise to Widow Ashby and took Wynn to the stars.' }],
    next: 'a5_crew',
  },
  {
    id: 'a5_crew_brannoc', scene: 'scene_ship_inside',
    text: ['A day later Brannoc arrives on a mule, towing a cart of tools and barrels, weeping openly at the first sight of the hull. "Look at her welds," he sobs. "Look at her WELDS."'],
    next: 'a5_crew',
  },
  {
    id: 'a5_crew_corra', scene: 'scene_ship_inside',
    text: ['Old Corra arrives the next morning with her pipe, a sack of smoked fish, and no luggage at all. She walks once around the bridge, sits in the pilot\'s seat as if it was made for her, and says, "Well. Where are we going?"'],
    next: 'a5_crew',
  },

  // ---------------- Launch ----------------
  {
    id: 'a5_launch', scene: 'scene_ship_inside', title: 'Make Ready',
    text: ['You stand on the bridge with your hand on the launch lever. Everything you\'ve done comes down to this. {ship}'],
    choices: [
      { text: 'The goblin war-horns are right outside!', if: siegePending, goto: 'a5_siege' },
      { text: 'Pull the lever.', if: { all: [noSiege, c('power', undefined, 1)] }, goto: 'a5_end_stranded' },
      { text: 'Pull the lever.', if: { all: [noSiege, c('power', 1), c('hull', undefined, 1)] }, goto: 'a5_end_ashes' },
      { text: 'Pull the lever.', if: { all: [noSiege, c('hull', 1), triumph] }, goto: 'a5_end_triumph' },
      { text: 'Pull the lever.', if: { all: [noSiege, c('hull', 1), good, { not: triumph }] }, goto: 'a5_end_good' },
      { text: 'Pull the lever.', if: { all: [noSiege, c('power', 1), c('hull', 1), { not: good }] }, goto: 'a5_end_embers' },
      { text: 'Not yet. There\'s more to do.', if: noSiege, goto: 'a5_ship_deck' },
      { text: 'Walk away. She\'ll never fly like this. Leave her to the forest and go home.', if: { all: [noSiege, { not: good }] }, goto: 'a5_end_empty' },
    ],
  },
  {
    id: 'a5_siege', scene: 'scene_ship', title: 'Kragg\'s Last Charge',
    text: [
      'Goblins pour into the hollow from every side, a hundred at least, with torches and ropes and grappling hooks. At their head, Kragg Hollowjaw swings his anvil-headed morningstar and roars: "MY BOAT! KRAGG\'S SKY! GET THEM!"',
    ],
    variants: [
      { if: kestraNearby, text: 'An arrow with white owl fletching drops a goblin at the edge of the hollow, then another. Kestra skids down the roots to the ramp, already nocking a third. "Don\'t look at me like that! I was in the area! I\'m not here for you!"' },
      { if: { flag: 'a5_snik_friend' }, text: 'Among the goblins you spot Snik, who very deliberately trips the goblin next to him and then looks innocent.' },
    ],
    banter: [{ who: 'kestra', text: 'There are too many. Somebody has to hold the hatch while the engine warms.' }],
    choices: [
      { text: 'Meet Kragg at the hatch and end this.', goto: 'a5_siege_fight' },
      { text: 'Launch now, under fire, whatever it costs.', effects: [{ set: 'a5_siege_done' }, add('hull', -2), add('food', -1)], goto: 'a5_siege_run' },
      { text: '"Kragg! You want the sky? Come and see it. As crew."', check: { skill: 'persuasion', dc: 15, adv: { any: [{ flag: 'a5_snik_friend' }, { flag: 'a5_snik_owes' }] }, advNote: 'Snik speaks up for you', success: 'a5_siege_parley', fail: 'a5_siege_fight' } },
      { text: 'Kestra steps into the hatchway with her bow.', if: { any: [{ inParty: 'kestra' }, kestraNearby] }, goto: 'a5_kestra_holds' },
    ],
  },
  {
    id: 'a5_siege_fight', scene: 'scene_ship',
    text: ['Kragg comes up the ramp with two of his biggest warriors at his back.'],
    combat: { enemies: ['kragg', 'goblin', 'goblin'], win: 'a5_siege_won', lose: 'a5_end_ashes', boss: true },
  },
  {
    id: 'a5_siege_won', scene: 'scene_ship',
    text: ['Kragg Hollowjaw falls on the ramp of the ship he wanted so badly. The goblins see it, wail, and break, streaming back into the Hushwood. The engine thrums behind you, ready.'],
    onEnter: [{ set: 'a5_siege_done' }, { set: 'a5_kragg_dead' }, { unset: 'a5_kragg_alive' }, { xp: 200 }, { consequence: 'You killed Kragg Hollowjaw on the ramp of the Lantern.' }],
    next: 'a5_launch',
  },
  {
    id: 'a5_siege_run', scene: 'scene_ship',
    text: ['You slam the lever. The ship rips free of the roots with grappling hooks still hanging off her and goblins still clinging to her flanks, then dropping off, one by one, into the trees. Torches hit her hull. Something breaks below decks.'],
    next: 'a5_launch',
  },
  {
    id: 'a5_siege_parley', scene: 'scene_ship',
    text: [
      'Kragg stops. The whole horde stops. "...Crew?" he says. "Kragg? On the sky-boat?" His one good tusk trembles. "Kragg would need a hat."',
      'It takes a while to explain that he can\'t come this time, but that the Lantern will remember the Rustgut, and that you will bring back a hat. In the end he sends the goblins home with the iron, and solemnly shakes your hand, nearly breaking it.',
    ],
    onEnter: [{ set: 'a5_siege_done' }, { set: 'a5_kragg_friend' }, { xp: 250 }, { consequence: 'You talked Kragg Hollowjaw out of his siege and promised him a hat.' }, { lyra: 'you promised a bugbear a hat. you\'re going to have to find him a hat now. a good one.', mood: 'impressed' }],
    next: 'a5_launch',
  },
  {
    id: 'a5_kestra_holds', scene: 'scene_ship', title: 'Her Arrows Held the Door',
    text: [
      'Kestra plants her feet in the hatchway. "Go. Start the engine. I\'ll hold them." When you open your mouth she snaps, "Don\'t argue! For once in your life, don\'t argue with me!"',
      'You run for the bridge. Behind you, her bowstring sings, and sings, and keeps on singing, faster than you would have believed anyone could shoot.',
    ],
    choices: [
      { text: 'Get the engine going as fast as humanly possible.', check: { skill: 'arcana', dc: 14, adv: { flag: 'a5_ship_voice' }, advNote: 'The ship helps', success: 'a5_kestra_saved', fail: 'a5_end_kestra' } },
      { text: 'Turn back. You are not leaving her.', check: { skill: 'athletics', dc: 15, success: 'a5_kestra_saved', fail: 'a5_end_kestra' } },
    ],
  },
  {
    id: 'a5_kestra_saved', scene: 'scene_ship',
    text: [
      'The engine roars. You reach Kestra just as the last goblin rush breaks on the ramp, a goblin arrow in her shoulder and her quiver completely empty. She is laughing and shaking at the same time. "I told you not to argue," she says.',
    ],
    variants: [
      { if: { inParty: 'kestra' }, text: 'You haul her back through the hatch by her collar as the ramp slams up. She hugs you, very hard and very briefly, and shoves you away. "That didn\'t happen. Say it didn\'t happen."' },
      { if: { notInParty: 'kestra' }, text: 'She doesn\'t come aboard. She jumps down off the ramp into the roots, and looks back up at you with her bow over her shoulder. "Don\'t misunderstand. My forest still needs me. ...Bring my mother\'s ship back in one piece. Or else." Then she is gone into the silver trees.' },
    ],
    onEnter: [{ set: 'a5_siege_done' }, ...k(2), { xp: 200 }],
    next: 'a5_launch',
  },

  // ---------------- Departures ----------------
  {
    id: 'a5_end_triumph', scene: 'scene_starchart', title: 'The Lantern Rises',
    text: [
      'The Lantern rises out of the Hushwood like a held breath let go. Silver leaves swirl around her. The heart-engine sings, and the whole forest seems to sing back. Below, the white stones, the Split Oak, the Silverrun shining in the dawn, Emberhollow\'s chimneys, all of Thalorin laid out like one of Mags\'s maps. Then the sky turns deep blue, then black, and the stars come out all around you, close enough to touch.',
      '{ship}',
    ],
    variants: [
      { if: { inParty: 'kestra' }, text: 'Kestra stands at the dome with her mother\'s compass in her hand, watching the needle swing toward the far stars. "Don\'t get any ideas," she says, without looking at you. "I\'m only here for the view." She doesn\'t move away when you stand next to her.' },
      { if: { flag: 'a5_kragg_friend' }, text: 'Far below, a very large goblin is waving.' },
    ],
    onEnter: [...depart('The Lantern rose whole, well stocked and well crewed.'), { lyra: 'look at that. look at all of that. where to first, {name}?', mood: 'impressed' }],
    ending: { id: 'triumph', title: 'The Lantern Rises', tone: 'triumph' },
  },
  {
    id: 'a5_end_good', scene: 'scene_starchart', title: 'Into the Dark, Together',
    text: [
      'The Lantern shakes free of the roots and climbs, groaning a little, singing a little. The Hushwood falls away, then Thalorin, then the sky itself. She isn\'t perfect. She doesn\'t need to be. She is flying.',
      '{ship}',
    ],
    variants: [
      { if: { inParty: 'kestra' }, text: '"Not bad," Kestra admits, arms folded, watching the stars. "For a first try."' },
      { if: { all: [{ notInParty: 'kestra' }, { flag: 'a5_kestra_gone' }] }, text: 'As you rise over the Hushwood, you think you see a figure with a bow on the highest branch of a silver tree, watching. Then it is gone.' },
    ],
    onEnter: [...depart('The Lantern flew, patched but sound.')],
    ending: { id: 'good', title: 'Into the Dark, Together', tone: 'good' },
  },
  {
    id: 'a5_end_embers', scene: 'scene_starchart', title: 'Running on Embers',
    text: [
      'The Lantern lurches into the air, coughing light. She makes it above the trees, then above the clouds, and then she is out among the stars, flickering like a candle in a draft. Every so often something falls off. You decide not to look at what.',
      '{ship}',
      'You\'re flying. Barely. It\'ll have to do.',
    ],
    variants: [{ if: { flag: 'a5_tree_siphoned' }, text: 'Behind you, in the middle of the Hushwood, a great silver tree stands bare and grey. It may grow back. It may not.' }],
    onEnter: [...depart('The Lantern limped into the sky on a failing heart.')],
    ending: { id: 'embers', title: 'Running on Embers', tone: 'bitter' },
  },
  {
    id: 'a5_end_kestra', scene: 'scene_ship', title: 'Her Arrows Held the Door',
    text: [
      'The engine catches. The ramp rises. Through the closing gap you see Kestra in the hatchway, her quiver empty, her bow broken, a dozen goblins between her and the ship. She looks back at you once. She is smiling, which you have never seen her do properly before.',
      '"D-don\'t misunderstand," she says. "I just didn\'t want my mother\'s ship to be stolen by idiots." The hatch seals. The Lantern rises. The Hushwood closes over the place where she stood.',
      '{ship}',
    ],
    onEnter: [{ fall: 'kestra' }, { set: 'a5_kestra_died' }, ...depart('The Lantern rose, but Kestra Thornvale stayed behind to hold the door.'), { lyra: 'some people are braver than they ever let you see. she was one of them.', mood: 'sincere' }],
    ending: { id: 'kestra', title: 'Her Arrows Held the Door', tone: 'bitter' },
  },
  {
    id: 'a5_end_stranded', scene: 'scene_ship', title: 'The Star That Would Not Rise',
    text: [
      'You pull the lever. Nothing happens. You pull it again. The ship sighs, a long tired sound, and the lights go out one by one, all the way down her length, until you are standing in the dark.',
      'Without a heart, the Lantern will not fly. You walk out of the Hushwood with nothing but the story, and nobody in Emberhollow quite believes it. Some nights you look east, past Starfall Meadow, and wonder if she is still waiting.',
    ],
    onEnter: [...depart('Without a heart, the Lantern would not wake. She sleeps on in the Hushwood.', 'stranded')],
    ending: { id: 'stranded', title: 'The Star That Would Not Rise', tone: 'dark' },
  },
  {
    id: 'a5_end_ashes', scene: 'scene_ship', title: 'Ashes in the Hushwood',
    text: [
      'It happens fast. Her cracked hull cannot hold the song of the engine, or the goblins\' torches find her heart, or both. Light pours out through every seam. You are thrown clear, rolling through the ferns, as the Lantern of the Long Dark burns white in the hollow where she slept.',
      'By morning there is nothing left but a glassy scar and a ring of scorched silver trees. Whatever she could have shown you, out there among the stars, is ash.',
    ],
    onEnter: [{ damage: '1d6' }, ...depart('The Lantern burned in the Hushwood.', 'lost'), { consequence: 'The Lantern of the Long Dark was destroyed.' }],
    ending: { id: 'ashes', title: 'Ashes in the Hushwood', tone: 'dark' },
  },
  {
    id: 'a5_end_empty', scene: 'scene_hushwood', title: 'Empty-Handed',
    text: [
      'You stand on the bridge a long time. Then you walk down the ramp and out of the hollow and back the way you came. Behind you, the Lantern\'s lights go out one by one.',
      'In Emberhollow they ask what you found in the Hushwood. "Nothing," you say. "Trees." Nobody believes you, but nobody asks again.',
    ],
    onEnter: [...depart('You walked away. The Lantern sleeps on in the Hushwood.', 'stranded')],
    ending: { id: 'empty', title: 'Empty-Handed', tone: 'dark' },
  },
];
