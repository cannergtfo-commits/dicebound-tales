import type { StoryNode } from '../../engine/types';

// The Sleeping Star, part 2: three ways east (East Road, Silverrun river, Starfall Meadow), and the goblin cage.
const add = (key: string, n = 1) => ({ add: { key: 'a5_' + key, n } });

export const routes: StoryNode[] = [
  // ---------------- East Road ----------------
  {
    id: 'a5_road1', scene: 'scene_gloamwood', title: 'The East Road',
    text: [
      'Two hours out, you find the wagon. It lies on its side in the ditch with every nail pried out of it, the boards fallen apart like a dropped book. A mule lies dead in the traces.',
      'Under the wreck, someone groans. A merchant woman, pinned by the leg, grey with pain. "Goblins," she whispers. "Took the iron. Left me." Small clawed tracks lead north off the road.',
    ],
    variants: [{ if: { flag: 'a5_mags_with' }, text: 'Mags is already kneeling by the merchant, her pencils forgotten.' }],
    choices: [
      { text: 'Free the merchant and tend her leg.', check: { skill: 'medicine', dc: 12, success: 'a5_road_gessa_ok', fail: 'a5_road_gessa_bad' }, effects: [{ approve: { id: 'kestra', n: 1 } }] },
      { text: 'Search what\'s left of the wagon.', check: { skill: 'investigation', dc: 11, success: 'a5_road_loot', fail: 'a5_road_noise' } },
      { text: 'Leave her. Follow the tracks while they\'re fresh.', effects: [{ approve: { id: 'kestra', n: -1 } }, { consequence: 'You left a wounded merchant in a ditch on the East Road.' }], goto: 'a5_road_ambush' },
    ],
  },
  {
    id: 'a5_road_gessa_ok', scene: 'scene_gloamwood',
    text: [
      'You lever the wagon up, splint the leg with a cart-slat, and get water into her. Gessa Cobb, tinware merchant out of Goldenreach. "They didn\'t even want my pots," she says, offended through the pain. "Just the rivets."',
      'She points north. "Their camp\'s at the Split Oak, past the meadow\'s end. And there\'s a back way into their chief\'s hole. I heard them arguing about who had to use it. Under the roots, where the stream goes in." She presses a sack into your hands. "Copper fittings. They missed them. Take them."',
    ],
    onEnter: [{ set: 'a5_gessa_saved' }, { set: 'a5_know_backdoor' }, { set: 'a5_know_lair' }, add('parts'), { xp: 50 }, { consequence: 'You saved Gessa Cobb on the East Road.' }],
    next: 'a5_road_ambush',
  },
  {
    id: 'a5_road_gessa_bad', scene: 'scene_gloamwood',
    text: ['You get the wagon off her, but the leg is worse than it looked and the blood will not stop. Gessa holds your hand, tells you her name, and stops talking. You cover her with her own canvas.'],
    onEnter: [{ consequence: 'Gessa Cobb died on the East Road despite your help.' }],
    next: 'a5_road_ambush',
  },
  {
    id: 'a5_road_loot', scene: 'scene_gloamwood',
    text: ['Under the driver\'s bench is a hidden box: a healing draught, a strip of jerky, and a letter to someone named Gessa\'s sister. The goblins missed it. You hear a small sound behind you and turn.'],
    onEnter: [{ item: 'potion' }, add('food')],
    next: 'a5_road_ambush',
  },
  {
    id: 'a5_road_noise', scene: 'scene_gloamwood',
    text: ['A loose board slips and the whole wreck shifts with a crash that echoes down the road. Something in the ditch giggles.'],
    next: 'a5_road_ambush',
  },
  {
    id: 'a5_road_ambush', scene: 'scene_gloamwood', title: 'Ambush',
    text: [
      'Goblins boil out of the ditch: rust-red war paint, scrap-iron helmets, and behind them a tall hobgoblin in real armor who barks orders like a drill-master. "Metal! Take the metal! Leave the meat!"',
    ],
    choices: [
      { text: 'Fight them.', goto: 'a5_road_fight' },
      { text: 'Drop into the tall grass and slip away. Follow them home instead.', check: { skill: 'stealth', dc: 13, success: 'a5_road_slip', fail: 'a5_road_fight' } },
      { text: 'Roar at them like you\'ve killed a hundred goblins this week.', check: { skill: 'intimidation', dc: 14, success: 'a5_road_scare', fail: 'a5_road_fight' } },
    ],
  },
  {
    id: 'a5_road_fight', scene: 'scene_gloamwood',
    text: ['The hobgoblin lowers his longsword. "Discipline!" he snarls, and the goblins spread out to flank you.'],
    combat: { enemies: ['goblin', 'goblin', 'hobgoblin'], win: 'a5_road_won', lose: 'a5_captured', flee: 'a5_road_fled', fleeDc: 12 },
  },
  {
    id: 'a5_road_won', scene: 'scene_gloamwood',
    text: [
      'The last goblin goes down. Their sacks are full of hinges, horseshoes and a church bell\'s clapper. One small goblin is still alive, clutching a cut arm, eyes huge. "Snik surrenders! Snik very surrenders!"',
    ],
    onEnter: [add('parts'), { gold: 8 }],
    next: 'a5_snik',
  },
  {
    id: 'a5_snik', scene: 'scene_gloamwood', title: 'Snik',
    text: ['Snik is maybe three feet of nerves and ears. He watches your weapon the way a mouse watches a cat\'s tail.'],
    choices: [
      { text: 'Bandage his arm and ask him nicely about the camp.', effects: [{ approve: { id: 'kestra', n: 1 } }], check: { skill: 'persuasion', dc: 11, success: 'a5_snik_talks', fail: 'a5_snik_silent' } },
      { text: 'Put a blade to his throat and ask.', check: { skill: 'intimidation', dc: 12, success: 'a5_snik_scared', fail: 'a5_snik_silent' } },
      { text: 'Let him run. Goblins are people too, sort of.', effects: [{ set: 'a5_camp_alert' }], goto: 'a5_snik_free' },
      { text: 'Finish him. He\'d have done the same.', effects: [{ set: 'a5_snik_dead' }, { approve: { id: 'kestra', n: -1 } }, { consequence: 'You killed a goblin who had surrendered.' }], goto: 'a5_road2' },
    ],
  },
  {
    id: 'a5_snik_talks', scene: 'scene_gloamwood',
    text: [
      'Snik sniffles while you wrap his arm. Then he talks, fast. "Camp at Split Oak. Boss Kragg lives in the Rotroot under the big dead tree. Back door is where the stream goes in, nobody guards it because it\'s wet." He lowers his voice. "Kragg found a sky-boat. A big one. He\'s feeding it iron. Says when it wakes up, goblins rule the sky."',
      '"Snik doesn\'t want the sky. Sky is very high." He bows three times and scurries into the grass. Something tells you that you haven\'t seen the last of him.',
    ],
    onEnter: [{ set: 'a5_snik_friend' }, { set: 'a5_know_lair' }, { set: 'a5_know_backdoor' }, { set: 'a5_knows_ship' }, { xp: 50 }],
    next: 'a5_road2',
  },
  {
    id: 'a5_snik_scared', scene: 'scene_gloamwood',
    text: ['Snik squeaks out everything he knows at once: Split Oak camp, Kragg in the Rotroot, a back door by the stream, and "a sky-boat, big, Kragg feeds it iron!" Then he faints. When he wakes he runs, and he will be telling every goblin in the Hushwood about you.'],
    onEnter: [{ set: 'a5_know_lair' }, { set: 'a5_know_backdoor' }, { set: 'a5_knows_ship' }, { set: 'a5_camp_alert' }],
    next: 'a5_road2',
  },
  {
    id: 'a5_snik_silent', scene: 'scene_gloamwood',
    text: ['Snik clamps his mouth shut, then bites you, then is gone into the grass like a rabbit with opinions. You learned nothing except that his teeth are sharp.'],
    onEnter: [{ damage: '1' }, { set: 'a5_camp_alert' }],
    next: 'a5_road2',
  },
  {
    id: 'a5_snik_free', scene: 'scene_gloamwood',
    text: ['You step aside. Snik stares, waits for the trick, and when it doesn\'t come he bolts. At the edge of the grass he turns back, just once, and nods.'],
    onEnter: [{ set: 'a5_snik_owes' }],
    next: 'a5_road2',
  },
  {
    id: 'a5_road_slip', scene: 'scene_gloamwood',
    text: ['You melt into the grass. The goblins strip the wagon, argue over a horseshoe, and march north singing a song about how much they love iron. You follow at a distance, all the way to the edge of the Hushwood.'],
    onEnter: [{ set: 'a5_followed' }, { set: 'a5_know_camp' }, { xp: 50 }],
    next: 'a5_road2',
  },
  {
    id: 'a5_road_scare', scene: 'scene_gloamwood',
    text: ['Your roar hits them like a thrown bucket. The goblins scatter. The hobgoblin holds his ground for one long second, then decides discipline can wait, and runs. They leave a sack behind: hinges, copper wire, and a healing draught still in its wax.'],
    onEnter: [add('parts'), { item: 'potion' }, { set: 'a5_camp_alert' }, { xp: 50 }],
    next: 'a5_road2',
  },
  {
    id: 'a5_road_fled', scene: 'scene_gloamwood',
    text: ['You break away into the hedgerows with arrows hissing past. By the time you stop running you are scratched, winded and a mile off the road. At least you\'re still heading east.'],
    onEnter: [{ damage: '1d4' }, { set: 'a5_camp_alert' }],
    next: 'a5_road2',
  },
  {
    id: 'a5_road2', scene: 'scene_gloamwood',
    text: ['The East Road narrows to a cart track, then a footpath, then a suggestion. Ahead, the trees change. The bark turns pale and silvery, the leaves hang still with no wind, and the birdsong stops as if someone shut a door.'],
    next: 'a5_hushwood_edge',
  },

  // ---------------- The Silverrun ----------------
  {
    id: 'a5_river1', scene: 'scene_moonwell', title: 'The Silverrun',
    text: [
      'The Silverrun runs fast and clear, and when you dip a hand in it, it is warm as bathwater. At the crossing, Old Corra the ferrywoman sits on her flatboat smoking a pipe that smells like burnt apples.',
      '"Five gold to cross," she says. "Or swim. The river\'s in a good mood since the star fell. Mostly."',
    ],
    choices: [
      { text: 'Pay the five gold.', if: { gold: 5 }, lockedHint: 'Costs 5 gold', effects: [{ gold: -5 }], goto: 'a5_river_ferry' },
      { text: 'Talk her into a free crossing.', check: { skill: 'persuasion', dc: 12, success: 'a5_river_ferry', fail: 'a5_river_swim_forced' }, effects: [{ attitude: { npc: 'corra', n: 1 } }] },
      { text: 'Swim it.', check: { skill: 'athletics', dc: 12, success: 'a5_river_swum', fail: 'a5_river_swim_bad' } },
    ],
  },
  {
    id: 'a5_river_swim_forced', scene: 'scene_moonwell',
    text: ['Corra blows a smoke ring. "Charming. Still five gold." You can pay, or swim.'],
    choices: [
      { text: 'Pay the five gold.', if: { gold: 5 }, lockedHint: 'Costs 5 gold', effects: [{ gold: -5 }], goto: 'a5_river_ferry' },
      { text: 'Swim it.', check: { skill: 'athletics', dc: 12, success: 'a5_river_swum', fail: 'a5_river_swim_bad' } },
    ],
  },
  {
    id: 'a5_river_swum', scene: 'scene_moonwell',
    text: ['You wade in and strike out. The current is strong and strangely warm, and something silver flickers far below you, too big to be a fish. You haul out on the far bank, dripping and pleased with yourself. Corra applauds slowly from her boat.'],
    next: 'a5_river_mill',
  },
  {
    id: 'a5_river_swim_bad', scene: 'scene_moonwell',
    text: ['The current takes you like a hand and slams you into a snag. You come up gasping, half your pack gone downstream. Corra fishes you out with a boathook and a sigh. "Five gold would\'ve been cheaper."'],
    onEnter: [{ damage: '1d6' }, { add: { key: 'a5_food', n: -1 } }, { removeItem: 'rations' }],
    next: 'a5_river_ferry',
  },
  {
    id: 'a5_river_ferry', scene: 'scene_moonwell', title: 'Corra\'s Ferry',
    text: [
      'Corra poles you upstream, past the crossing, because "you\'re going to the Hushwood, nobody walks it from here unless they enjoy ankle-deep misery." She talks while she poles.',
      '"Night the star fell, the river lit up silver for a mile. Something big went over, low, singing. Since then the water\'s warm and the fish are stupid." She squints at you. "If there\'s a boat out there that sails on sky, I\'d give my last tooth to pilot her. Sixty years on every water in Thalorin. Never on that one."',
    ],
    choices: [
      { text: '"If I find her, you\'ll have a berth. My word on it."', effects: [{ set: 'a5_corra_promise' }, { attitude: { npc: 'corra', n: 2 } }], goto: 'a5_river_mill' },
      { text: '"What else have you seen on the river?"', check: { skill: 'insight', dc: 11, success: 'a5_corra_tells', fail: 'a5_river_mill' } },
      { text: '"Sky-boats. Sure, grandmother."', effects: [{ attitude: { npc: 'corra', n: -1 } }], goto: 'a5_river_mill' },
    ],
  },
  {
    id: 'a5_corra_tells', scene: 'scene_moonwell',
    text: ['"Goblins on rafts, poling iron upstream. And an elf girl on the bank, shooting them off the rafts one by one like she was angry at the river. Never missed." Corra grins around her pipe. "Pretty thing. I told her so. She told me where I could put my pipe."'],
    onEnter: [{ set: 'a5_heard_kestra' }, { set: 'a5_know_camp' }],
    next: 'a5_river_mill',
  },
  {
    id: 'a5_river_mill', scene: 'scene_mine', title: 'The Drowned Mill',
    text: [
      'Where the Silverrun bends into the trees, an old watermill stands half sunk in the shallows, its wheel jammed. Grey webs as thick as sailcloth hang from the windows. In the doorway lies a goblin raft, loaded with scrap iron, abandoned.',
    ],
    choices: [
      { text: 'Search the mill for salvage.', goto: 'a5_mill_spider' },
      { text: 'Burn the webs out first.', if: { any: [{ item: 'torch' }, { item: 'alchemistfire' }, { cls: ['wizard'] }] }, lockedHint: 'Needs fire', goto: 'a5_mill_burn' },
      { text: 'Take only the goblin raft\'s iron, and go.', check: { skill: 'stealth', dc: 12, success: 'a5_mill_raft', fail: 'a5_mill_spider' } },
      { text: 'Leave it. Webs that size mean nothing good.', goto: 'a5_river2' },
    ],
  },
  {
    id: 'a5_mill_spider', scene: 'scene_mine',
    text: ['The webs shiver. Something the size of a cart drops from the rafters on a silk line, eight eyes catching the light.'],
    combat: { enemies: ['spider'], win: 'a5_mill_loot', lose: 'a5_mill_dragged', flee: 'a5_river2', fleeDc: 11 },
  },
  {
    id: 'a5_mill_burn', scene: 'scene_mine',
    text: ['The webs go up like paper lanterns. Something screams in the rafters and flees through the roof. The fire burns itself out on the wet stone. The mill is yours, though half the salvage is now charcoal.'],
    onEnter: [add('parts')],
    next: 'a5_river2',
  },
  {
    id: 'a5_mill_raft', scene: 'scene_mine',
    text: ['You slide the raft out of the doorway without touching a single web. Iron bars, copper sheet, a goblin\'s lunch you decide not to investigate.'],
    onEnter: [add('parts')],
    next: 'a5_river2',
  },
  {
    id: 'a5_mill_loot', scene: 'scene_mine',
    text: [
      'The spider dies curled in its own web. Inside the mill you find the goblins\' cache: iron bars, copper sheet, a coil of good rope, and a cocooned shape that turns out to be a goblin, long dead, wearing a bracelet of blue metal that is warm to the touch.',
    ],
    onEnter: [add('parts', 2), { item: 'potion' }, { set: 'a5_knows_metal' }],
    next: 'a5_river2',
  },
  {
    id: 'a5_mill_dragged', scene: 'scene_mine',
    text: ['The world goes grey and sticky. Then a boathook catches your collar and Corra hauls you out of the web, swearing magnificently. "Sixty years," she says, "and I\'m still pulling fools out of mills." She leaves you on the bank to recover and poles away.'],
    onEnter: [{ attitude: { npc: 'corra', n: 1 } }],
    next: 'a5_river2',
  },
  {
    id: 'a5_river2', scene: 'scene_moonwell', title: 'Fisherfolk Camp',
    text: [
      'A camp of river folk sits on the last dry bank before the trees: three tents, a smokehouse, children who stare. They trade smoked fish for almost anything and gossip for free.',
    ],
    choices: [
      { text: 'Trade a ration for a string of smoked fish.', if: { all: [{ item: 'rations' }, { notFlag: 'a5_fish' }] }, lockedHint: 'Needs rations', effects: [{ removeItem: 'rations' }, { set: 'a5_fish' }, add('food', 2)], goto: 'a5_river2' },
      { text: 'Ask about the elf huntress.', if: { notFlag: 'a5_fish_gossip' }, effects: [{ set: 'a5_fish_gossip' }, { set: 'a5_heard_kestra' }], goto: 'a5_fish_gossip' },
      { text: 'Lift a fish when nobody\'s looking.', if: { notFlag: 'a5_fish_stole' }, effects: [{ set: 'a5_fish_stole' }], check: { skill: 'sleight', dc: 12, success: 'a5_fish_stolen', fail: 'a5_fish_caught' } },
      { text: 'Walk on into the Hushwood.', goto: 'a5_hushwood_edge' },
    ],
  },
  {
    id: 'a5_fish_gossip', scene: 'scene_moonwell',
    text: ['"Kestra," says the eldest fisherwoman. "Lives alone in a glade past the white stones. Goblins burned her camp in the spring and took something of her mother\'s. Since then she\'s been taking it out of them one goblin at a time." She pauses. "She brought us a deer when our boy was sick. Didn\'t stay to be thanked. Ran off like we\'d insulted her."'],
    onEnter: [{ set: 'a5_kestra_tip' }],
    next: 'a5_river2',
  },
  {
    id: 'a5_fish_stolen', scene: 'scene_moonwell',
    text: ['A fat smoked trout slides into your pack. Nobody notices. One of the children does, actually, and decides not to say anything, which is somehow worse.'],
    onEnter: [add('food')],
    next: 'a5_river2',
  },
  {
    id: 'a5_fish_caught', scene: 'scene_moonwell',
    text: ['"Oi!" Three fisherfolk and a very angry goose chase you out of camp. You lose the fish, your dignity, and a little blood to the goose.'],
    onEnter: [{ damage: '1d4' }, { consequence: 'The river folk chased you off for stealing.' }],
    next: 'a5_hushwood_edge',
  },

  // ---------------- Starfall Meadow ----------------
  {
    id: 'a5_meadow1', scene: 'scene_whisperwood', title: 'Starfall Meadow',
    text: [
      'Starfall Meadow is wrong in a beautiful way. Rings of grass have melted into green glass, and the glass hums when the wind crosses it. Splinters of something pale and bright lie scattered through the turf like dropped stars.',
      'A long scorched line runs east across the meadow, straight as a ruler, into the Hushwood.',
    ],
    variants: [{ if: { bg: ['starfarer'] }, text: 'Your chest aches. You have stood in a ring like this before, the morning you woke in it with no memory of falling. The hum knows you.' }],
    choices: [
      { text: 'Pry a star-shard out of the glass.', if: { notItem: 'starshard' }, check: { skill: 'arcana', dc: 13, adv: { bg: ['starfarer'] }, advNote: 'The hum knows you', success: 'a5_meadow_shard', fail: 'a5_meadow_shock' } },
      { text: 'Lie down in the glass ring and listen to the hum.', if: { notFlag: 'a5_vision' }, check: { skill: 'insight', dc: 12, adv: { bg: ['starfarer'] }, advNote: 'The hum knows you', success: 'a5_meadow_vision', fail: 'a5_meadow_dizzy' } },
      { text: 'Follow the scorched line east.', goto: 'a5_meadow2' },
    ],
  },
  {
    id: 'a5_meadow_shard', scene: 'scene_whisperwood',
    text: ['You work a splinter loose with your knife. It is warm, it hums against your palm, and when you hold it to your ear you hear something like a far-off choir holding one note. A star-shard. Brannoc would weep.'],
    onEnter: [{ item: 'starshard' }, { xp: 50 }],
    next: 'a5_meadow1',
  },
  {
    id: 'a5_meadow_shock', scene: 'scene_whisperwood',
    text: ['The shard does not want to leave. A jolt runs up your arm and throws you flat on your back in the grass, hair standing on end. The glass hums, amused.'],
    onEnter: [{ damage: '1d6' }],
    next: 'a5_meadow2',
  },
  {
    id: 'a5_meadow_vision', scene: 'scene_whisperwood',
    text: [
      'The hum fills your head. For a moment you are looking down from very high: a forest of silver trees, a hollow where the roots have grown over something long and dark and smooth, like a sleeping whale. A light inside it, very faint, like a heart that has forgotten how to beat.',
      'Then you are lying in the grass with dew in your ears. But you know which way to walk.',
    ],
    onEnter: [{ set: 'a5_vision' }, { set: 'a5_knows_ship' }, { xp: 50 }],
    next: 'a5_meadow1',
  },
  {
    id: 'a5_meadow_dizzy', scene: 'scene_whisperwood',
    text: ['The hum gets inside your teeth and stays there. You stagger up with a headache and a strong sense of having been laughed at by a meadow.'],
    onEnter: [{ set: 'a5_vision' }],
    next: 'a5_meadow2',
  },
  {
    id: 'a5_meadow2', scene: 'scene_whisperwood', title: 'Shard-Hunters',
    text: ['Where the scorched line meets the trees, two figures are digging in the glass: a goblin with a sack of shards, and a worg the size of a pony, chained to a stake, its muzzle grey with ash. The worg smells you first.'],
    choices: [
      { text: 'Attack before the goblin can get the worg loose.', goto: 'a5_meadow_fight' },
      { text: 'Duck into a glass crater and wait for them to leave.', check: { skill: 'stealth', dc: 13, success: 'a5_meadow_hidden', fail: 'a5_meadow_fight' } },
      { text: 'Toss the starving worg a ration and talk to it softly.', if: { item: 'rations' }, lockedHint: 'Needs rations', clever: true, effects: [{ removeItem: 'rations' }], check: { skill: 'animal', dc: 12, success: 'a5_meadow_worg', fail: 'a5_meadow_fight' } },
    ],
  },
  {
    id: 'a5_meadow_fight', scene: 'scene_whisperwood',
    text: ['The goblin yanks the chain free and the worg comes at you low and fast.'],
    combat: { enemies: ['worg', 'goblin'], win: 'a5_meadow_won', lose: 'a5_captured', flee: 'a5_meadow_fled', fleeDc: 13 },
  },
  {
    id: 'a5_meadow_won', scene: 'scene_whisperwood',
    text: ['The worg falls. The goblin\'s sack spills star-shards across the glass, most of them cracked and dull, but enough of the good ones still warm to be worth something to a tinker, or a ship.'],
    onEnter: [add('parts'), { gold: 6 }],
    next: 'a5_hushwood_edge',
  },
  {
    id: 'a5_meadow_hidden', scene: 'scene_whisperwood',
    text: ['You press into the glass crater and breathe through your nose. The worg sniffs the air, whines, and lets itself be dragged away into the trees. The goblin leaves a sack of half-sorted shards behind. Careless.'],
    onEnter: [add('parts')],
    next: 'a5_hushwood_edge',
  },
  {
    id: 'a5_meadow_worg', scene: 'scene_whisperwood',
    text: ['The worg eats the ration in one gulp, looks at you, looks at the goblin who has been starving it, and makes a decision. The goblin runs screaming into the Hushwood with the worg loping happily after him. You inherit the sack of shards.'],
    onEnter: [add('parts'), { xp: 75 }, { approve: { id: 'kestra', n: 1 } }],
    next: 'a5_hushwood_edge',
  },
  {
    id: 'a5_meadow_fled', scene: 'scene_whisperwood',
    text: ['You sprint for the treeline with the worg\'s breath on your heels. A low branch takes it across the nose and it yelps and gives up. You are in the Hushwood now, scratched and bleeding, whether you are ready or not.'],
    onEnter: [{ damage: '1d4' }],
    next: 'a5_hushwood_edge',
  },

  // ---------------- Captured ----------------
  {
    id: 'a5_captured', scene: 'scene_warrens', title: 'The Rustgut Cage',
    text: [
      'You wake in a cage made of cartwheels and bed-frames, in a camp that smells of smoke and hot iron. Your gear is in a heap by the fire. A goblin guard is asleep on it.',
      'In the next cage, a skinny human boy with soot on his face is watching you. "You\'re new," he whispers. "I\'m Wynn. Don\'t eat the soup."',
    ],
    onEnter: [{ set: 'a5_was_captured' }, { set: 'a5_met_wynn' }, { set: 'a5_know_camp' }],
    choices: [
      { text: 'Pick the lock with a bent nail.', check: { skill: 'sleight', dc: 13, adv: { item: 'thievestools' }, advNote: 'Your tools are hidden in your boot', success: 'a5_escape', fail: 'a5_cage_wait' } },
      { text: 'Bend the bars.', check: { ability: 'str', dc: 14, success: 'a5_escape', fail: 'a5_cage_wait' } },
      { text: 'Convince the guard you\'re Kragg\'s cousin.', check: { skill: 'deception', dc: 13, success: 'a5_escape', fail: 'a5_cage_wait' } },
      { text: 'Wait, rest, and watch for a chance.', goto: 'a5_cage_wait' },
    ],
  },
  {
    id: 'a5_cage_wait', scene: 'scene_warrens',
    text: ['Night falls, then morning. The goblins drag you to a muddy pit ringed with jeering faces. "Pit-fight!" they chant. "Iron for the winner!" A hobgoblin climbs in with you, grinning. Wynn watches from his cage, fists white.'],
    variants: [{ if: { flag: 'a5_snik_friend' }, text: 'At the pit\'s edge, Snik catches your eye and mimes dropping something. A few seconds later your own weapon lands in the mud at your feet.' }],
    combat: { enemies: ['hobgoblin', 'goblin'], win: 'a5_escape', lose: 'a5_end_captured' },
  },
  {
    id: 'a5_escape', scene: 'scene_warrens', title: 'Out of the Cage',
    text: ['In the noise and confusion you grab your gear and run. Wynn is rattling his cage door. Goblins are already shouting.'],
    choices: [
      { text: 'Break Wynn out and take him with you.', effects: [{ set: 'a5_wynn_freed' }, { approve: { id: 'kestra', n: 1 } }], goto: 'a5_escape_wynn' },
      { text: 'No time. Run, and come back for him.', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_escape_wynn', scene: 'scene_warrens',
    text: ['One kick and the cartwheel door falls off. Wynn grabs your hand and you both dive into the bracken. Goblin feet thunder past and away. "I know where the back door to Kragg\'s hole is," Wynn pants. "I\'ve been through it. I\'m the only one who fits."'],
    onEnter: [{ set: 'a5_know_lair' }, { set: 'a5_know_backdoor' }, { xp: 50 }],
    next: 'a5_wynn_choice',
  },
  {
    id: 'a5_end_captured', scene: 'scene_warrens',
    title: 'Iron for the Winner',
    text: [
      'You go down in the mud. When you wake, there is an iron collar on your neck and a goblin teaching you a new name, which is "Ours."',
      'Some seasons later, a tinker in Emberhollow hears a story about a human pit-fighter in the Hushwood who never loses anymore, and never smiles, and asks every stranger which way the river runs. Nobody goes to look.',
    ],
    ending: { id: 'captured', title: 'Iron for the Winner', tone: 'defeat' },
  },
];
