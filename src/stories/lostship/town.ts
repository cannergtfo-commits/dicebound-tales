import type { StoryNode } from '../../engine/types';

// The Sleeping Star, part 1: Emberhollow (Thalorin). Hiring, rumors, favors, shopping, the East Gate.
// Ship state counters: a5_food, a5_parts, a5_potions, a5_cargo, a5_hull, a5_power (see engine/ship.ts).
const add = (key: string, n = 1) => ({ add: { key: 'a5_' + key, n } });

export const town: StoryNode[] = [
  {
    id: 'a5_start', scene: 'scene_guild', title: 'The Gilded Griffin',
    text: [
      'Forty nights ago a star fell over Starfall Meadow and did not burn out. It slid sideways across the sky like a thrown lantern, dipped behind the hills east of the meadow, and went quiet. Nobody in Emberhollow has stopped talking about it since.',
      'Tonight the Gilded Griffin is loud with it. At the quest board, a halfling with ink up to her elbows is pinning a map over three other people\'s notices. At the bar, Guildmistress Hallam Brisk is scowling at a ledger full of goblin raids.',
      '"The Hushwood," someone says, the way people say "the plague." "Past the meadow. Where the maps go blank."',
    ],
    variants: [
      { if: { bg: ['starfarer'] }, text: 'The halfling with the map stops mid-pin and stares at you. "You\'re the one who came down at Starfall, aren\'t you? Did it feel like that? Like the whole sky letting go?"' },
      { if: { flag: 'a5_returned' }, text: 'Hallam glances up. "Back again? The Hushwood doesn\'t give second chances, so try to make this one count."' },
    ],
    choices: [
      { text: 'Hear out the halfling with the map.', if: { notFlag: 'a5_mags_done' }, goto: 'a5_mags' },
      { text: 'Ask Hallam about the goblin raids.', if: { notFlag: 'a5_hallam_done' }, goto: 'a5_hallam' },
      { text: 'Buy a round (2 gold) and listen to the room.', if: { all: [{ gold: 2 }, { notFlag: 'a5_rumors_done' }] }, lockedHint: 'Costs 2 gold', effects: [{ gold: -2 }, { set: 'a5_rumors_done' }], check: { skill: 'perception', dc: 11, success: 'a5_rumors_good', fail: 'a5_rumors_bad' } },
      { text: 'Head out into the square.', goto: 'a5_square' },
    ],
  },
  {
    id: 'a5_mags', scene: 'scene_guild', title: 'Mags Fernwhistle',
    text: [
      '"Mags Fernwhistle. Cartographer. Best in Thalorin, ask anyone, they\'ll say \'who?\' and then I\'ll show them this." She slaps the map. Every road east of Starfall Meadow simply stops, as if the ink got scared.',
      '"I want the Hushwood on paper. And I want whatever fell in it. I can pay thirty gold and the only decent map of the approach. I need someone who can stab things while I draw them."',
    ],
    choices: [
      { text: '"Deal. You chart, I keep us alive."', effects: [{ set: 'a5_mags_deal' }, { set: 'a5_map' }, { attitude: { npc: 'mags', n: 1 } }], goto: 'a5_mags_deal' },
      { text: '"Thirty gold for walking into the place maps fear? Make it worth my while."', check: { skill: 'persuasion', dc: 13, success: 'a5_mags_more', fail: 'a5_mags_sour' } },
      { text: '"I\'ve been in the Hushwood before. I know the way." (a lie)', check: { skill: 'deception', dc: 12, success: 'a5_mags_lie_ok', fail: 'a5_mags_lie_bad' } },
      { text: '"Why do you really want to go?"', if: { notFlag: 'a5_mags_brother' }, check: { skill: 'insight', dc: 12, success: 'a5_mags_truth', fail: 'a5_mags_dodge' } },
      { text: '"Not my kind of job."', effects: [{ set: 'a5_mags_done' }], goto: 'a5_square' },
    ],
  },
  {
    id: 'a5_mags_truth', scene: 'scene_guild',
    text: [
      'Mags\'s grin slips. "My brother Tib went after the star the night it fell. Took a lantern, a sandwich, and no sense at all. A goblin came out of the Hushwood a week later wearing his boots."',
      '"So. Map, star, and I\'d like to know what happened to my idiot brother. In that order. Or the other order. Mostly the last one."',
    ],
    onEnter: [{ set: 'a5_mags_brother' }, { attitude: { npc: 'mags', n: 1 } }, { xp: 25 }],
    next: 'a5_mags',
  },
  {
    id: 'a5_mags_dodge', scene: 'scene_guild',
    text: ['"Cartography," Mags says, too fast. "Love of. Deep and abiding." She is lying, but she\'s also very good at changing the subject.'],
    next: 'a5_mags',
  },
  {
    id: 'a5_mags_more', scene: 'scene_guild',
    text: ['Mags sucks her teeth, counts on her fingers, then counts again on yours. "Fine. Fifteen now, the rest when I\'m holding a finished map. You drive a hard bargain for somebody who smells like road."'],
    onEnter: [{ gold: 15 }, { set: 'a5_mags_deal' }, { set: 'a5_map' }],
    next: 'a5_mags_deal',
  },
  {
    id: 'a5_mags_sour', scene: 'scene_guild',
    text: ['"Then find someone poorer to rob," Mags snaps. Then she sighs. "No. Fine. Thirty. And I\'m writing \'greedy\' next to your name on the map." She does. In small, neat letters.'],
    onEnter: [{ set: 'a5_mags_deal' }, { set: 'a5_map' }, { attitude: { npc: 'mags', n: -1 } }],
    next: 'a5_mags_deal',
  },
  {
    id: 'a5_mags_lie_ok', scene: 'scene_guild',
    text: ['Mags\'s eyes go round. "You\'ve been in? And come back with all your fingers?" She shakes your hand so hard your teeth click. "Then you\'re hired twice over. You can show me the good bits."', 'You will have to remember to know where the good bits are.'],
    onEnter: [{ set: 'a5_mags_deal' }, { set: 'a5_map' }, { set: 'a5_mags_lied' }, { attitude: { npc: 'mags', n: 1 } }],
    next: 'a5_mags_deal',
  },
  {
    id: 'a5_mags_lie_bad', scene: 'scene_guild',
    text: ['"Oh? Which way does the Hushwood\'s river run, then?" Mags waits. You guess. She rolls up her map. "It doesn\'t have a river. I don\'t hire liars, friend. I\'ll sell you a copy of the approach for ten gold, because I\'m practical, but I\'m not walking behind you."'],
    choices: [
      { text: 'Buy the map copy (10 gold).', if: { gold: 10 }, lockedHint: 'Costs 10 gold', effects: [{ gold: -10 }, { set: 'a5_map' }, { set: 'a5_mags_done' }], goto: 'a5_square' },
      { text: 'Apologize properly and tell her the truth.', check: { skill: 'persuasion', dc: 14, success: 'a5_mags_forgive', fail: 'a5_mags_cold' } },
      { text: 'Shrug and leave.', effects: [{ set: 'a5_mags_done' }, { attitude: { npc: 'mags', n: -1 } }], goto: 'a5_square' },
    ],
  },
  {
    id: 'a5_mags_forgive', scene: 'scene_guild',
    text: ['Mags studies you for a long moment. "Huh. A liar who can say sorry. Rarer than an honest one." She unrolls the map again. "Same deal. But if you lie to me in that forest, I\'m leaving you there."'],
    onEnter: [{ set: 'a5_mags_deal' }, { set: 'a5_map' }],
    next: 'a5_mags_deal',
  },
  {
    id: 'a5_mags_cold', scene: 'scene_guild',
    text: ['"Mm-hm." Mags has already turned back to her map. The conversation is over, and she is very good at ending them.'],
    onEnter: [{ set: 'a5_mags_done' }],
    next: 'a5_square',
  },
  {
    id: 'a5_mags_deal', scene: 'scene_guild',
    text: [
      'Mags presses a folded copy of her map into your hands. The Silverrun river, the East Road, the glassy rings of Starfall Meadow, and then a long ragged edge labeled, in her neat hand, HERE THE TREES STOP BEING POLITE.',
      '"I\'ll meet you at the East Gate at dawn. Don\'t make me wait. I get philosophical when I wait."',
    ],
    onEnter: [{ set: 'a5_mags_done' }, { set: 'a5_mags_with' }, { toast: '🗺 Mags\'s map: easier to find your way in the Hushwood' }],
    next: 'a5_square',
  },
  {
    id: 'a5_hallam', scene: 'scene_guild', title: 'Hallam Brisk',
    text: [
      'Hallam turns the ledger toward you. Six wagons in a month, all on the East Road. "Rustgut goblins. They\'ve got a bugbear for a chief now, Kragg Hollowjaw, and he\'s taught them discipline, which I hate."',
      '"Here\'s the strange part. They don\'t want the gold. They want metal. Nails, hinges, horseshoes. They pried the iron bands off a cartwheel and left the cart." She taps the page. "Forty gold for Kragg\'s jaw-ring. And keep your eyes open for the elf."',
      '"Wood-elf huntress. Brings in goblin ears, won\'t take the bounty, won\'t take a drink. Nearly put an arrow through Tobbin\'s nephew for calling her \'miss.\'"',
    ],
    onEnter: [{ set: 'a5_hallam_done' }, { set: 'a5_heard_kestra' }],
    choices: [
      { text: 'Take the bounty on Kragg.', effects: [{ set: 'a5_bounty' }, { attitude: { npc: 'hallam', n: 1 } }], goto: 'a5_hallam_bounty' },
      { text: '"What are goblins doing with all that metal?"', check: { skill: 'investigation', dc: 12, success: 'a5_hallam_metal', fail: 'a5_hallam_shrug' } },
      { text: '"Tell me about the elf."', goto: 'a5_hallam_elf' },
      { text: 'Ask for an advance on the bounty.', check: { skill: 'persuasion', dc: 15, success: 'a5_hallam_advance', fail: 'a5_hallam_no' } },
    ],
  },
  {
    id: 'a5_hallam_bounty', scene: 'scene_guild',
    text: ['Hallam writes your name under KRAGG in the ledger and underlines it twice. "Bring me the ring. Not the jaw. I said jaw-ring, people get confused."'],
    next: 'a5_start',
  },
  {
    id: 'a5_hallam_metal', scene: 'scene_guild',
    text: ['You run a finger down the ledger. Iron, copper, brass, always the soft fittings, never weapons. "They\'re not forging," you say. "They\'re patching something. Something big." Hallam stares at the page as if it bit her.'],
    onEnter: [{ set: 'a5_knows_metal' }, { xp: 25 }],
    next: 'a5_start',
  },
  {
    id: 'a5_hallam_shrug', scene: 'scene_guild',
    text: ['"Goblins like shiny things," Hallam says. "That\'s the whole of my scholarship." She goes back to her ledger.'],
    next: 'a5_start',
  },
  {
    id: 'a5_hallam_elf', scene: 'scene_guild',
    text: [
      '"Kestra, I think. Kestra Thornvale." Hallam snorts. "Prickly as a holly bush and twice as pretty, which she will shoot you for noticing. She lost something to those goblins. Won\'t say what. Hunts them alone."',
      '"If you meet her, be straight with her. She can smell a lie from across a river, and she holds a grudge like it owes her money."',
    ],
    onEnter: [{ set: 'a5_kestra_tip' }],
    next: 'a5_start',
  },
  {
    id: 'a5_hallam_advance', scene: 'scene_guild',
    text: ['Hallam considers you, then the ledger, then you again. She counts out ten gold. "That\'s an investment. Investments that die in the woods don\'t get to complain about the interest."'],
    onEnter: [{ gold: 10 }, { set: 'a5_bounty' }],
    next: 'a5_start',
  },
  {
    id: 'a5_hallam_no', scene: 'scene_guild',
    text: ['"The guild pays for jaws," Hallam says, "not for hopes." She does not look up.'],
    next: 'a5_start',
  },
  {
    id: 'a5_rumors_good', scene: 'scene_guild',
    text: [
      'With a round paid for, the room gets chatty. You hear three things worth keeping:',
      'Widow Ashby\'s grandson Wynn was snatched off the East Road by goblins. Brannoc the tinker pays good coin for "star-metal" and has been building a boat out of barrels in his barn, a boat, he says, for the sky. And Old Corra the ferrywoman swears the Silverrun has run warm ever since the star came down.',
    ],
    onEnter: [{ set: 'a5_rumor_wynn' }, { set: 'a5_rumor_brannoc' }, { set: 'a5_rumor_corra' }, { xp: 25 }],
    next: 'a5_start',
  },
  {
    id: 'a5_rumors_bad', scene: 'scene_guild',
    text: ['You lean in to hear better and tip an entire tankard into the lap of a dwarf the size of a wardrobe. Durnik Coalbeard rises slowly, dripping, and cracks his knuckles one by one.'],
    choices: [
      { text: 'Apologize, and mean it.', check: { skill: 'persuasion', dc: 11, success: 'a5_brawl_avoided', fail: 'a5_brawl' } },
      { text: 'Offer to settle it with an arm-wrestle.', check: { ability: 'str', dc: 13, success: 'a5_brawl_won', fail: 'a5_brawl_lost' } },
      { text: 'Hit him first.', effects: [{ set: 'a5_brawler' }], goto: 'a5_brawl' },
    ],
  },
  {
    id: 'a5_brawl_avoided', scene: 'scene_guild',
    text: ['Durnik squints at you, then laughs and wrings out his beard. "Polite AND clumsy. My favorite kind of fool." He tells you the only rumor he knows: the goblins in the Hushwood are afraid of something in the trees, something that "talks in a voice like a bell."'],
    onEnter: [{ set: 'a5_rumor_bell' }],
    next: 'a5_start',
  },
  {
    id: 'a5_brawl_won', scene: 'scene_guild',
    text: ['Your knuckles slam his to the table. The room roars. Durnik stares at his own hand in wounded disbelief, then pays for your supper and a sack of trail food "for whatever fool errand you\'re on."'],
    onEnter: [add('food')],
    next: 'a5_start',
  },
  {
    id: 'a5_brawl_lost', scene: 'scene_guild',
    text: ['Durnik pins your arm so hard the table cracks. "Better luck next life," he says kindly, and buys you a drink for the pain. Your wrist will remember this.'],
    onEnter: [{ damage: '1d4' }],
    next: 'a5_start',
  },
  {
    id: 'a5_brawl', scene: 'scene_guild',
    text: ['It is a short, loud, educational fight. When it ends, Hallam is standing over both of you with a ledger in one hand and the bill in the other. "Five gold for the chair. And the guild remembers brawlers."'],
    onEnter: [{ gold: -5 }, { damage: '1d6' }, { attitude: { npc: 'hallam', n: -1 } }, { consequence: 'You started a brawl in the Gilded Griffin.' }],
    next: 'a5_start',
  },
  {
    id: 'a5_square', scene: 'scene_emberhollow', title: 'Emberhollow Square',
    text: [
      'Emberhollow is waking up. Bakers, carters, a goat on a roof for reasons nobody will explain. To the east, past the last cottages, the road runs toward Starfall Meadow and the dark green line of the Hushwood beyond it.',
    ],
    variants: [
      { if: { flag: 'a5_mags_with' }, text: 'Mags waves from the fountain, already sketching the goat.' },
      { if: { flag: 'a5_thief_caught' }, text: 'A watchman follows you with his eyes. Word of your sticky fingers has gotten around.' },
    ],
    choices: [
      { text: 'Visit Brannoc the tinker\'s barn.', if: { notFlag: 'a5_tinker_done' }, goto: 'a5_tinker' },
      { text: 'Knock at Widow Ashby\'s cottage.', if: { notFlag: 'a5_ashby_done' }, goto: 'a5_ashby' },
      { text: 'Stock up at Tobbin\'s Provisions.', goto: 'a5_shop' },
      { text: 'Go back to the Gilded Griffin.', if: { any: [{ notFlag: 'a5_mags_done' }, { notFlag: 'a5_hallam_done' }, { notFlag: 'a5_rumors_done' }] }, goto: 'a5_start' },
      { text: 'Head for the East Gate.', goto: 'a5_gate' },
    ],
  },
  {
    id: 'a5_tinker', scene: 'scene_shop', title: 'Brannoc\'s Barn',
    text: [
      'Brannoc Gearwhistle\'s barn smells of hot brass and burnt eyebrow. In the middle of it sits a boat made of barrels, kite-silk, and optimism, tethered to the rafters by six very nervous ropes.',
      'The dwarf himself pushes his goggles up. "If you\'re here to laugh, there\'s a queue. If you\'re here about the star, sit down. Mind the sky-boat. She bites."',
    ],
    choices: [
      { text: '"If there\'s a ship in that forest, she\'ll need an engineer. Come with me."', if: { notFlag: 'a5_brannoc_promise' }, effects: [{ set: 'a5_brannoc_promise' }, { attitude: { npc: 'brannoc', n: 1 } }], goto: 'a5_tinker_promise' },
      { text: 'Buy his crate of spare fittings (10 gold).', if: { all: [{ gold: 10 }, { notFlag: 'a5_bought_fittings' }] }, lockedHint: 'Costs 10 gold', effects: [{ gold: -10 }, { set: 'a5_bought_fittings' }, add('parts'), { toast: '🔩 Spare parts for the ship' }], goto: 'a5_tinker' },
      { text: '"What do you know about star-metal?"', if: { notFlag: 'a5_core_lore_tried' }, effects: [{ set: 'a5_core_lore_tried' }], check: { skill: 'arcana', dc: 12, success: 'a5_tinker_lore', fail: 'a5_tinker_lecture' } },
      { text: '"A boat. For the sky. Made of barrels." Laugh.', effects: [{ set: 'a5_brannoc_mocked' }, { set: 'a5_tinker_done' }, { attitude: { npc: 'brannoc', n: -2 } }], goto: 'a5_tinker_mocked' },
      { text: 'Leave him to his work.', effects: [{ set: 'a5_tinker_done' }], goto: 'a5_square' },
    ],
  },
  {
    id: 'a5_tinker_promise', scene: 'scene_shop',
    text: [
      'Brannoc goes very still. Then he hugs you, which is like being hugged by an anvil that has feelings. "Send word when you find her. I\'ll come running. Well. Walking briskly."',
      'He presses a roll of tools into your hands. "For her. Not for you. Don\'t lose them."',
    ],
    onEnter: [add('parts'), { set: 'a5_tinker_done' }, { toast: '🔩 Brannoc\'s tools: spare parts for the ship' }],
    next: 'a5_square',
  },
  {
    id: 'a5_tinker_lore', scene: 'scene_shop',
    text: [
      'You and Brannoc trade theories until the candle drowns. Fallen-star metal is not ore. It is made, worked by hands nobody in Thalorin has. "And anything that flies on that stuff needs a heart," he says. "A crystal that remembers how to burn. A shard of the star itself might do. Or whatever the goblins have been stealing all that iron to feed."',
    ],
    onEnter: [{ set: 'a5_core_lore' }, { xp: 50 }],
    next: 'a5_tinker',
  },
  {
    id: 'a5_tinker_lecture', scene: 'scene_shop',
    text: ['Brannoc talks for an hour about "aetheric buoyancy." You understand the word "the." He seems very happy anyway.'],
    next: 'a5_tinker',
  },
  {
    id: 'a5_tinker_mocked', scene: 'scene_shop',
    text: ['Brannoc\'s face shuts like a forge door. "Out." The sky-boat creaks on its ropes, sounding wounded on his behalf. You will not be getting his help.'],
    onEnter: [{ consequence: 'You laughed at Brannoc\'s sky-boat. He will not help you.' }],
    next: 'a5_square',
  },
  {
    id: 'a5_ashby', scene: 'scene_emberhollow', title: 'Widow Ashby',
    text: [
      'Widow Ashby opens her door before you knock. Small, fierce, wrapped in three shawls. Behind her a kettle screams and she ignores it.',
      '"You\'re going east. Everybody going east has that look." Her voice cracks once and she makes it stop. "Goblins took my grandson Wynn off the road three days ago. He\'s twelve. Small enough to crawl through holes. That\'s why they wanted him."',
    ],
    choices: [
      { text: '"I\'ll bring Wynn home. I swear it."', effects: [{ set: 'a5_wynn_quest' }, { attitude: { npc: 'ashby', n: 1 } }], goto: 'a5_ashby_promise' },
      { text: 'Notice her cough, and the shake in her hands.', if: { notFlag: 'a5_ashby_healed' }, check: { skill: 'medicine', dc: 11, success: 'a5_ashby_healed', fail: 'a5_ashby' } },
      { text: '"What did you see the night the star fell?"', if: { notFlag: 'a5_ashby_star' }, goto: 'a5_ashby_star' },
      { text: '"Goblins don\'t keep children long. I\'m sorry, but he\'s probably gone."', effects: [{ set: 'a5_ashby_cruel' }, { set: 'a5_ashby_done' }, { attitude: { npc: 'ashby', n: -2 } }, { approve: { id: 'kestra', n: -1 } }], goto: 'a5_ashby_cruel' },
      { text: 'Leave quietly.', effects: [{ set: 'a5_ashby_done' }], goto: 'a5_square' },
    ],
  },
  {
    id: 'a5_ashby_promise', scene: 'scene_emberhollow',
    text: [
      'Widow Ashby takes your face in both hands as if checking it for cracks. Then she fetches a smoked ham the size of a small dog and puts it in your arms. "For the road. And bring him back hungry."',
    ],
    onEnter: [add('food'), { set: 'a5_ashby_done' }, { toast: '🍖 Smoked ham: food for the ship' }],
    next: 'a5_square',
  },
  {
    id: 'a5_ashby_healed', scene: 'scene_emberhollow',
    text: ['You sit her down, set the kettle off the fire, and mix willow bark into her tea. The shake in her hands slows. "Hm. Kind AND useful," she says. She gives you a stoppered vial from her late husband\'s chest. "He never needed it. Stubborn man. You might."'],
    onEnter: [{ set: 'a5_ashby_healed' }, { item: 'potion' }, { attitude: { npc: 'ashby', n: 1 } }],
    next: 'a5_ashby',
  },
  {
    id: 'a5_ashby_star', scene: 'scene_emberhollow',
    text: ['"It sang," she says. "Same note as my kettle, but bigger than the whole valley. Then it stopped. And three nights later the goblins started taking metal off the road." She looks east. "Something out there is hungry for iron. Wynn\'s small hands are just a tool to them."'],
    onEnter: [{ set: 'a5_ashby_star' }, { set: 'a5_rumor_bell' }],
    next: 'a5_ashby',
  },
  {
    id: 'a5_ashby_cruel', scene: 'scene_emberhollow',
    text: ['Widow Ashby looks at you for a long moment. Then she closes the door, very gently, which is worse than a slam. Somewhere down the lane, a neighbor who heard it all spits in the dirt.'],
    onEnter: [{ consequence: 'You told Widow Ashby her grandson was probably dead.' }],
    next: 'a5_square',
  },
  {
    id: 'a5_shop', scene: 'scene_shop', title: "Tobbin's Provisions",
    text: [
      'Maren Tobbin has a crate on her hip and a pencil behind her ear. "Going east? Then you want food that keeps, medicine that works, and rope. Everyone forgets rope."',
    ],
    variants: [{ if: { flag: 'a5_thief_caught' }, text: 'Maren keeps one hand on the counter and the other on a cudgel. "Look with your eyes."' }],
    choices: [
      { text: 'A crate of trail food that keeps for months (6 gold).', if: { all: [{ gold: 6 }, { notFlag: 'a5_buy_food' }] }, lockedHint: 'Costs 6 gold', effects: [{ gold: -6 }, { set: 'a5_buy_food' }, add('food'), { toast: '🍞 Trail food for the ship' }], goto: 'a5_shop' },
      { text: 'A bundle of healing draughts (12 gold).', if: { all: [{ gold: 12 }, { notFlag: 'a5_buy_pot' }] }, lockedHint: 'Costs 12 gold', effects: [{ gold: -12 }, { set: 'a5_buy_pot' }, { item: 'potion' }, add('potions'), { toast: '🧪 Medicine for the ship' }], goto: 'a5_shop' },
      { text: 'Rope, nails and lamp oil (4 gold).', if: { all: [{ gold: 4 }, { notFlag: 'a5_buy_rope' }] }, lockedHint: 'Costs 4 gold', effects: [{ gold: -4 }, { set: 'a5_buy_rope' }, { item: 'rope' }, add('parts')], goto: 'a5_shop' },
      { text: 'Haggle for a better price.', if: { notFlag: 'a5_haggled' }, effects: [{ set: 'a5_haggled' }], check: { skill: 'persuasion', dc: 13, success: 'a5_shop_deal', fail: 'a5_shop_nodeal' } },
      { text: 'Pocket a vial while she\'s turned around.', if: { notFlag: 'a5_stole' }, effects: [{ set: 'a5_stole' }], check: { skill: 'sleight', dc: 14, success: 'a5_shop_steal_ok', fail: 'a5_shop_steal_bad' } },
      { text: 'Back to the square.', goto: 'a5_square' },
    ],
  },
  {
    id: 'a5_shop_deal', scene: 'scene_shop',
    text: ['Maren rolls her eyes so hard it looks painful, then tosses a wrapped wheel of hard cheese on the counter. "Free. Because you made me laugh. Don\'t tell anyone, they\'ll all try it."'],
    onEnter: [add('food')],
    next: 'a5_shop',
  },
  {
    id: 'a5_shop_nodeal', scene: 'scene_shop',
    text: ['"No," says Maren, pleasantly, and that is the whole negotiation.'],
    next: 'a5_shop',
  },
  {
    id: 'a5_shop_steal_ok', scene: 'scene_shop',
    text: ['A red vial disappears up your sleeve. Maren never notices. You feel clever for exactly as long as it takes to walk out the door, and then you feel like someone who stole from a shopkeeper.'],
    onEnter: [{ item: 'potion' }, { set: 'a5_thief' }, { consequence: 'You stole from Tobbin\'s Provisions.' }],
    next: 'a5_square',
  },
  {
    id: 'a5_shop_steal_bad', scene: 'scene_shop',
    text: ['Maren\'s cudgel lands on the counter an inch from your fingers. "Put. It. Back." The watch is called. You pay a five-gold fine, and by noon half of Emberhollow knows your face.'],
    onEnter: [{ gold: -5 }, { set: 'a5_thief_caught' }, { attitude: { npc: 'mags', n: -1 } }, { consequence: 'You were caught stealing at Tobbin\'s Provisions.' }],
    next: 'a5_square',
  },
  {
    id: 'a5_gate', scene: 'scene_emberhollow', title: 'The East Gate',
    text: [
      'Dawn comes up grey over the East Gate. Sergeant Holt of the watch leans on his spear and watches you check your pack. "Three ways east," he says. "The Road\'s quickest and full of goblins. The river\'s slow and wet. The meadow\'s... strange, since the star."',
      'On the wall above the gate, a hooded figure with a longbow is watching the road. When you look up, there is nobody there.',
    ],
    variants: [
      { if: { flag: 'a5_mags_with' }, text: 'Mags arrives with a pack bigger than she is and four pencils in her hair. "Philosophy averted. Let\'s go."' },
      { if: { any: [{ flag: 'a5_heard_kestra' }, { flag: 'a5_kestra_tip' }] }, text: 'Holt follows your gaze. "That\'ll be the huntress. She does that."' },
    ],
    choices: [
      { text: 'The East Road: fastest, and where the goblins hunt.', effects: [{ set: 'a5_route_road' }], goto: 'a5_road1' },
      { text: 'The Silverrun river: longer, and river folk see everything.', effects: [{ set: 'a5_route_river' }], goto: 'a5_river1' },
      { text: 'Straight across Starfall Meadow, where the star came down.', effects: [{ set: 'a5_route_meadow' }], goto: 'a5_meadow1' },
      { text: 'Not yet. Back to the square.', goto: 'a5_square' },
    ],
  },
];
