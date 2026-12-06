import type { Adventure, Choice } from '../engine/types';

const rejoin = (id: string, name: string): Choice => ({
  text: `Ask ${name} to come along again.`, tag: 'Companion',
  if: { all: [{ flag: 'met_' + id }, { notInParty: id }, { approval: { id, gte: 0 } }] },
  effects: [{ join: id }], goto: 'a3_start',
});

// Adventure 3 — original story set in Thalorin (Mount Drakenspire, the Black Crags).
export const drakenspire: Adventure = {
  id: 'drakenspire',
  title: 'Fire on Drakenspire',
  blurb: 'A dragon is burning the farms of Emberhollow, and nobody knows why. Climb the smoking mountain, and find out who lit the match.',
  cover: 'scene_drakenspire',
  minLevel: 4,
  levelHint: 'Lv 4–6',
  start: 'a3_intro',
  nodes: [
    {
      id: 'a3_intro', scene: 'scene_emberhollow', title: 'Smoke on the Wind',
      text: [
        'The first farm burned on a Tuesday. By Friday it was four. Every night a great shape crosses the stars above Mount Drakenspire, and in the morning there is a black circle where a barn used to be.',
        'The Gilded Griffin is packed. Mayor Pell wants to send tribute up the mountain: gold, cattle, "whatever dragons like". Hallam Brisk wants the dragon dead. "Cindermaw," she says. "Young, as dragons go. Big as a mill, as everything else goes. Two hundred gold to whoever ends this."',
      ],
      variants: [
        { if: { world: { key: 'emberhollow', eq: 'burned' } }, text: 'Half the east quarter is still scaffolding from the Red Claw raid. "Tribute with what?" someone shouts at the mayor. "Our ashes?"' },
        { if: { world: { key: 'emberhollow', eq: 'fearful' } }, text: 'People step aside for you in the street. Your Grimfang banner hangs over the guild door now. Nobody asked you to put it there.' },
        { if: { world: { key: 'grimfang', eq: 'yours' } }, text: 'A band of your orcs waits outside the walls, axes ready, awaiting your word.' },
        { if: { world: { key: 'grimfang', eq: 'peace' } }, text: 'A message arrives from Grimfang in enormous letters: GORRASH SAYS DRAGONS ARE BAD. GOOD LUCK, SHIELD-KIN.' },
        { if: { world: { key: 'stonehorn', eq: 'allied' } }, text: 'A carved horn-tip sits on the guild counter with your name scratched beside it. The Stonehorn know where you\'re going.' },
      ],
      next: 'a3_start',
    },
    {
      id: 'a3_start', scene: 'scene_emberhollow', title: 'Emberhollow Square',
      text: ['In the square, a tiefling bard in crimson velvet is singing about dragons to a crowd that keeps glancing at the mountain. Out at the edge of town, smoke still rises from the latest burned farm.'],
      choices: [
        { text: 'Listen to the bard.', if: { notFlag: 'met_bard' }, effects: [{ set: 'met_bard' }], goto: 'a3_thessaly' },
        { text: 'Examine the burned farm.', if: { notFlag: 'scorch_done' }, effects: [{ set: 'scorch_done' }], goto: 'a3_scorch' },
        { text: 'Accept Hallam\'s contract to slay the dragon.', if: { notFlag: 'contract_slay' }, effects: [{ set: 'contract_slay' }, { gold: 25 }, { attitude: { npc: 'hallam', n: 1 } }], goto: 'a3_contract' },
        rejoin('posy', 'Posy'), rejoin('sela', 'Sela'), rejoin('borin', 'Borin'), rejoin('caddoc', 'Sir Caddoc'), rejoin('gorrash', 'Gorrash'),
        { text: 'Set out for Mount Drakenspire.', goto: 'a3_road' },
      ],
    },
    {
      id: 'a3_contract', scene: 'scene_guild',
      text: ['Hallam slaps twenty-five gold on the counter. "Advance. The rest when you bring me a tooth." She hesitates. "Or proof it\'s over. Whatever that looks like."'],
      next: 'a3_start',
    },
    {
      id: 'a3_thessaly', scene: 'scene_emberhollow', title: 'The Song-Hunter',
      text: [
        'The bard finishes her verse with a flourish and a wink, then hops down beside you. "Thessaly Quill, collector of songs. You have the look of someone climbing a mountain soon."',
        '"Here\'s what bothers me, darling. A dragon doesn\'t waste fire on cabbages. Dragons are proud. Dragons bargain. Dragons do not set barns on fire at random like a drunk with a lantern." She tunes a string. "Something made her angry. I\'d very much like to know what. And there\'s a song only a living dragon can teach. I\'ve been hunting it for years."',
      ],
      choices: [
        { text: '"Come with me. Let\'s find out together."', effects: [{ join: 'thessaly' }], goto: 'a3_start' },
        { text: 'Ask what she knows about dragons.', check: { skill: 'history', dc: 12, adv: { cls: ['bard', 'wizard'] }, advNote: 'You\'ve read the old bestiaries', success: 'a3_dragonlore', fail: 'a3_start' } },
        { text: '"Dragons are dragons. I\'m going to kill it."', effects: [{ approve: { id: 'thessaly', n: -1 } }], goto: 'a3_start' },
      ],
    },
    {
      id: 'a3_dragonlore', scene: 'scene_emberhollow',
      text: ['You and Thessaly trade everything you know. Red dragons nest once a century. A mother red will burn a kingdom for a stolen egg. And a dragon\'s word, once given, binds tighter than any chain. Thessaly\'s eyes light up. "You\'re fun. Come on. I\'m coming with you."'],
      onEnter: [{ set: 'knows_dragonlore' }, { xp: 100 }, { join: 'thessaly' }, { approve: { id: 'thessaly', n: 2 } }],
      next: 'a3_start',
    },
    {
      id: 'a3_scorch', scene: 'scene_emberhollow', title: 'The Burned Farm',
      text: ['The Haddow farm is a ring of black ash around the stub of a chimney. The family is staying with neighbors. A dragon did this, everyone says. The ground is still warm.'],
      choices: [
        { text: 'Search the ashes carefully.', check: { skill: 'investigation', dc: 13, success: 'a3_scorch_clue', fail: 'a3_scorch_nothing' } },
        { text: 'Read the tracks around the farm.', check: { skill: 'survival', dc: 13, success: 'a3_scorch_clue', fail: 'a3_scorch_nothing' } },
      ],
    },
    {
      id: 'a3_scorch_clue', scene: 'scene_emberhollow',
      text: ['Dragon fire doesn\'t leave oil stains. These ashes are greasy with it. Half-buried by the well you find a clay flask stamped with a flame sigil, and all around it: small, clawed, three-toed footprints. Kobolds. Someone set this fire, and they wanted it to look like a dragon\'s work.'],
      onEnter: [{ set: 'knows_cult' }, { item: 'oilflask' }, { xp: 150 }],
      next: 'a3_start',
    },
    {
      id: 'a3_scorch_nothing', scene: 'scene_emberhollow',
      text: ['Ash, more ash, and a very sad chicken. If there\'s something to find here, it isn\'t finding you.'],
      next: 'a3_start',
    },
    {
      id: 'a3_road', scene: 'scene_crags', title: 'The Black Crags',
      text: ['The road to Drakenspire climbs through the Black Crags. The air turns cold and thin, the stone black and glassy. Somewhere above, very faintly, something enormous is breathing.'],
      variants: [
        { if: { world: { key: 'stonehorn', eq: 'allied' } }, text: 'At the first switchback, Hrolva Stonehorn is waiting, stone hammer on her shoulder. "Horn-friend. You go up the dragon\'s mountain. The herd goes with you."' },
        { if: { world: { key: 'stonehorn', eq: 'hostile' } }, text: 'At the first switchback, a war-bull blocks the path, and the herd is watching from the cliffs. They remember Grimfang.' },
        { if: { flag: 'claimed_claw' }, text: 'Your orc escort grumbles about the cold. They grumble about everything. They also go where you point.' },
      ],
      choices: [
        { text: 'March up with the Stonehorn herd.', if: { world: { key: 'stonehorn', eq: 'allied' } }, effects: [{ set: 'hrolva_escort' }], goto: 'a3_tower_approach' },
        { text: 'Pay the Stonehorn toll (20 gold).', if: { all: [{ world: { key: 'stonehorn', ne: 'allied' } }, { world: { key: 'stonehorn', ne: 'hostile' } }, { gold: 20 }] }, effects: [{ gold: -20 }], goto: 'a3_tower_approach' },
        { text: 'Talk your way past the herd.', if: { world: { key: 'stonehorn', ne: 'allied' } }, check: { skill: 'persuasion', dc: 14, adv: { item: 'hrolvatoken' }, advNote: 'Horn-friend token', success: 'a3_tower_approach', fail: 'a3_crag_fight' } },
        { text: 'Climb the sheer cliff path instead.', check: { skill: 'athletics', dc: 14, success: 'a3_tower_approach', fail: 'a3_cliff_fall' } },
        { text: 'Fight your way through.', if: { world: { key: 'stonehorn', eq: 'hostile' } }, goto: 'a3_crag_fight' },
      ],
    },
    {
      id: 'a3_cliff_fall', scene: 'scene_crags',
      text: ['A handhold crumbles. You slide twenty feet down black glass-stone before you catch a ledge, bleeding and furious. Eventually, you reach the top anyway.'],
      onEnter: [{ damage: '2d6' }],
      next: 'a3_tower_approach',
    },
    {
      id: 'a3_crag_fight', scene: 'scene_crags',
      text: ['A war-bull lowers its horns.'],
      combat: { enemies: ['minotaur'], win: 'a3_tower_approach', lose: 'a3_end_burned', flee: 'a3_cliff_fall', fleeDc: 14 },
    },
    {
      id: 'a3_tower_approach', scene: 'scene_drakenspire', title: 'The Ember Tongue',
      text: [
        'Halfway up Drakenspire, a ruined watchtower clings to a ridge, hung with banners painted with a flame sigil. The same sigil as the oil flask, if you found it. Kobolds swarm the walls, chanting "Cin-der-MAW, Cin-der-MAW" and waving spears. Winged ones circle above.',
        'At the foot of the tower, alone, a small kobold is gathering firewood and sniffling.',
      ],
      variants: [{ if: { flag: 'hrolva_escort' }, text: 'Hrolva cracks her neck. "Little lizards. Loud. Say the word."' }],
      banter: [{ who: 'thessaly', text: 'A cult. Of course it\'s a cult. It\'s always a cult. I\'ll write a song about it. It\'ll be called "It\'s Always a Cult."' }],
      choices: [
        { text: 'Talk to the lonely kobold.', goto: 'a3_kib' },
        { text: 'Sneak in through the collapsed side wall.', check: { skill: 'stealth', dc: 14, success: 'a3_tower_in', fail: 'a3_tower_fight' } },
        { text: 'Have Thessaly cover your approach with a song.', if: { inParty: 'thessaly' }, check: { skill: 'performance', dc: 12, adv: { inParty: 'thessaly' }, advNote: 'Thessaly harmonizes', success: 'a3_tower_in', fail: 'a3_tower_fight' } },
        { text: 'Storm the tower.', goto: 'a3_tower_fight' },
      ],
    },
    {
      id: 'a3_kib', scene: 'scene_drakenspire', title: 'Kib',
      text: [
        'The kobold drops his firewood and points a stick at you, trembling. "K-Kib is very dangerous!" He is not. He is about two feet tall and wearing a helmet that keeps falling over his eyes.',
        'When you don\'t attack, he deflates. "Kib serves the Great Mother. Cindermaw. Kib loves her. But Kib does not love Vesk." He spits. "Vesk is the big-person who talks for the Mother. Vesk says many things."',
      ],
      choices: [
        { text: 'Kneel down to his level. "Tell me about Vesk."', check: { skill: 'persuasion', dc: 12, adv: { inParty: 'thessaly' }, advNote: 'Thessaly charms him', success: 'a3_kib_ally', fail: 'a3_kib_flee' } },
        { text: '"Talk, lizard, or you\'re kindling."', check: { skill: 'intimidation', dc: 11, success: 'a3_kib_scared', fail: 'a3_kib_flee' }, effects: [{ approve: { id: 'thessaly', n: -1 } }] },
        { text: 'Give him some of your rations.', if: { item: 'rations' }, clever: true, effects: [{ removeItem: 'rations' }], goto: 'a3_kib_ally' },
      ],
    },
    {
      id: 'a3_kib_ally', scene: 'scene_drakenspire',
      text: [
        'Kib lowers his voice. "Vesk stole the Mother\'s egg. From her nest! Kib saw. Vesk told the Mother the village people took it, so she burns villages. And Vesk\'s kobolds burn more villages with oil-pots and say it was the Mother. And then Vesk takes everything from the burned farms."',
        '"The egg is in the vault under this tower. Kib knows the back way." He tugs your sleeve. "Please. Kib wants the Mother to be happy again."',
      ],
      onEnter: [{ set: 'kib_ally' }, { set: 'knows_egg' }, { set: 'knows_cult' }, { xp: 150 }, { attitude: { npc: 'kib', n: 2 } }, { approve: { id: 'thessaly', n: 1 } }],
      next: 'a3_tower_in',
    },
    {
      id: 'a3_kib_scared', scene: 'scene_drakenspire',
      text: ['Kib squeaks out the whole story in one breath: Vesk stole the dragon\'s egg, blamed the village, burns farms and calls it dragon-fire. Then he bolts. You hope he doesn\'t raise the alarm. He absolutely raises the alarm.'],
      onEnter: [{ set: 'knows_egg' }, { set: 'knows_cult' }, { attitude: { npc: 'kib', n: -2 } }],
      next: 'a3_tower_fight',
    },
    {
      id: 'a3_kib_flee', scene: 'scene_drakenspire',
      text: ['Kib panics, flings his firewood at your face, and runs up the tower steps screaming "INTRUDERS! TALL INTRUDERS!"'],
      next: 'a3_tower_fight',
    },
    {
      id: 'a3_tower_fight', scene: 'scene_drakenspire',
      text: ['Kobolds pour out of every arrow-slit. A rock whistles down from a winged one overhead.'],
      variants: [{ if: { flag: 'hrolva_escort' }, text: 'Hrolva roars and wades in, scattering kobolds like ninepins.' }],
      combat: { enemies: ['kobold', 'kobold', 'kobold', 'wingedkobold', 'cultist'], allies: [{ id: 'minotaurally', if: { flag: 'hrolva_escort' } }, { id: 'orcally', if: { world: { key: 'grimfang', eq: 'yours' } } }], win: 'a3_tower_in', lose: 'a3_end_burned' },
    },
    {
      id: 'a3_tower_in', scene: 'scene_drakenspire', title: 'Inside the Watchtower',
      text: ['Inside, the tower is a shrine: dragon scales nailed to the walls, candles everywhere, and a mural of a huge red dragon with a tiny painted man standing proudly on its head. A stair leads down into warm darkness. Another leads up to a study lit by a single lamp.'],
      choices: [
        { text: 'Search the study.', if: { notFlag: 'searched_study' }, effects: [{ set: 'searched_study' }], check: { skill: 'investigation', dc: 12, success: 'a3_ledger', fail: 'a3_tower_in' } },
        { text: 'Go down to the vault.', goto: 'a3_vault' },
      ],
    },
    {
      id: 'a3_ledger', scene: 'scene_drakenspire',
      text: ['Under a loose floorboard: a ledger in neat, smug handwriting. Every burned farm, every barrel of oil, every cart of stolen goods, and a note at the bottom: "When the valley is ash and the beast is spent, the Ashspeaker shall rule what remains." It\'s signed. With a flourish. Vesk really should not have signed it.'],
      onEnter: [{ item: 'veskledger' }, { set: 'has_ledger' }, { xp: 150 }],
      next: 'a3_tower_in',
    },
    {
      id: 'a3_vault', scene: 'scene_lair', title: 'The Vault',
      text: ['The vault is hot as an oven. In a nest of glowing coals sits an egg the size of a barrel, red-bronze and veined with gold. It rocks, gently, as you watch. Something inside is knocking.'],
      variants: [
        { if: { flag: 'kib_ally' }, text: 'Kib leads you past the guards by a crawlway that smells strongly of kobold. "Gently," he whispers. "Gently with the Mother\'s baby."' },
      ],
      banter: [{ who: 'thessaly', text: '(very quietly) Oh. Oh, that changes everything.' }, { who: 'posy', text: 'Poor thing\'s mother must be frantic.' }],
      choices: [
        { text: 'Wrap the egg in your cloak and take it.', effects: [{ item: 'dragonegg' }, { set: 'has_egg' }, { approve: { id: 'thessaly', n: 1 } }], goto: 'a3_vesk' },
        { text: 'Smash it. No more dragons on this mountain.', effects: [{ set: 'egg_destroyed' }, { approve: { id: 'thessaly', n: -5 } }, { approve: { id: 'posy', n: -3 } }, { approve: { id: 'sela', n: -3 } }, { consequence: "You destroyed Cindermaw's egg." }], goto: 'a3_vesk' },
        { text: 'Leave it. It\'s probably a trap.', goto: 'a3_vesk' },
      ],
    },
    {
      id: 'a3_vesk', scene: 'scene_drakenspire', title: 'Vesk the Ashspeaker',
      text: [
        'You climb out onto the tower roof and he\'s waiting for you: a gaunt man in ash-grey robes, a necklace of dragon teeth, a dagger in each hand. Behind him, a ring of kobolds and hooded cultists.',
        '"Thieves," Vesk purrs. "How fitting. The Great Mother will burn this whole valley looking for her child, and when it is ash, I will rule the ashes." He smiles. "You\'ll simply be ash a little sooner."',
      ],
      variants: [{ if: { flag: 'egg_destroyed' }, text: 'Far above, from the peak of Drakenspire, comes a scream that shakes snow off every ridge in the valley. Vesk\'s smile falters. "What... what did you do?"' }],
      choices: [
        { text: 'Turn to the kobolds. "He stole your Mother\'s egg. He\'s lied to you all."', check: { skill: 'persuasion', dc: 14, adv: { any: [{ flag: 'kib_ally' }, { item: 'dragonegg' }] }, advNote: 'You have proof', success: 'a3_vesk_alone', fail: 'a3_vesk_fight' }, clever: true },
        { text: 'Bluff: "Cindermaw already knows. She\'s coming for YOU."', check: { skill: 'deception', dc: 15, success: 'a3_vesk_alone', fail: 'a3_vesk_fight' } },
        { text: 'Fight.', goto: 'a3_vesk_fight' },
      ],
    },
    {
      id: 'a3_vesk_alone', scene: 'scene_drakenspire',
      text: ['The kobolds look at each other. Then at Vesk. Then they lower their spears, slowly, and back away. Even the cultists edge toward the stairs. Vesk shrieks and lunges at you alone.'],
      combat: { enemies: ['fanatic'], win: 'a3_vesk_down', lose: 'a3_end_burned' },
    },
    {
      id: 'a3_vesk_fight', scene: 'scene_drakenspire',
      text: ['"Burn them!" Vesk howls, and the roof erupts.'],
      combat: { enemies: ['fanatic', 'cultist', 'kobold', 'kobold'], allies: [{ id: 'minotaurally', if: { flag: 'hrolva_escort' } }], win: 'a3_vesk_down', lose: 'a3_end_burned' },
    },
    {
      id: 'a3_vesk_down', scene: 'scene_drakenspire',
      text: ['Vesk collapses against the parapet, robes smoking, all his purring gone. "It wasn\'t... the valley was always going to burn someday. I just... wanted to be the one holding the torch."'],
      onEnter: [{ xp: 150 }],
      choices: [
        { text: 'Bind him. Cindermaw deserves to hear the truth from his own mouth.', effects: [{ set: 'vesk_prisoner' }, { approve: { id: 'thessaly', n: 1 } }, { approve: { id: 'caddoc', n: 1 } }], goto: 'a3_ascent' },
        { text: 'Send him down the mountain in chains for Hallam\'s justice.', effects: [{ set: 'vesk_jailed' }, { approve: { id: 'caddoc', n: 2 } }, { consequence: 'Vesk the Ashspeaker was sent to Emberhollow in chains.' }], goto: 'a3_ascent' },
        { text: 'Throw him off the tower.', effects: [{ set: 'vesk_dead' }, { approve: { id: 'caddoc', n: -2 } }, { approve: { id: 'posy', n: -2 } }, { approve: { id: 'thessaly', n: -1 } }, { consequence: 'You threw Vesk off the tower.' }], goto: 'a3_ascent' },
      ],
    },
    {
      id: 'a3_ascent', scene: 'scene_drakenspire', title: 'The High Stair',
      text: ['Above the tower, an ancient stair is cut into the mountain\'s flank: dwarf-work, older than Emberhollow. Wind screams across it. Snow on one side, a smoking vent on the other. At the top, a cave mouth glows red.'],
      banter: [
        { who: 'thessaly', text: 'If we meet her... let me sing first. Please. Just one verse. Then you can do the stabbing, if there\'s stabbing.' },
        { who: 'borin', text: 'Dwarf stair. Good stair. I\'d know my grandmother\'s chisel marks anywhere. Probably not hers. But good ones.' },
        { who: 'gorrash', text: 'Gorrash is not afraid of dragons. Gorrash is just cold. That is a different thing.' },
      ],
      choices: [
        { text: 'Promise Thessaly she can sing first.', if: { inParty: 'thessaly' }, effects: [{ set: 'thessaly_first' }, { approve: { id: 'thessaly', n: 2 } }], goto: 'a3_ascent_climb' },
        { text: 'Push on up the stair.', goto: 'a3_ascent_climb' },
      ],
    },
    {
      id: 'a3_ascent_climb', scene: 'scene_drakenspire',
      text: ['The cold bites through everything you\'re wearing. The last hundred steps are coated in ice.'],
      choices: [{ text: 'Grit your teeth and climb.', check: { save: 'con', dc: 12, success: 'a3_lair_gate', fail: 'a3_lair_gate', failEffects: [{ damage: '2d6' }] } }],
    },
    {
      id: 'a3_lair_gate', scene: 'scene_lair', title: 'Cindermaw',
      text: [
        'The cavern is a cathedral of black stone lit by rivers of lava. A hoard spills across the floor: coins, crowns, armor, a rocking horse. And on top of it, uncoiling, is Cindermaw.',
        'She is the color of a forge at full heat, and she is barely grown, which still makes her bigger than the Gilded Griffin. Her eye, gold and slit, opens. "THIEVES," she says, and the word is heat. "You smell of the valley."',
      ],
      variants: [
        { if: { flag: 'has_egg' }, text: 'Her nostrils flare. Then her whole body goes still. "...You smell of my child."' },
        { if: { flag: 'egg_destroyed' }, text: 'Her nostrils flare. Then her eyes go from gold to white. "You smell of broken shell." There is no more talking after that.' },
      ],
      choices: [
        { text: 'Kneel, unwrap the egg, and set it before her.', if: { all: [{ flag: 'has_egg' }, { notFlag: 'egg_destroyed' }] }, goto: 'a3_return_egg' },
        { text: 'Show her the proof: it was Vesk, not the village.', if: { all: [{ notFlag: 'egg_destroyed' }, { any: [{ flag: 'has_ledger' }, { flag: 'vesk_prisoner' }, { item: 'oilflask' }] }] }, lockedHint: 'You need proof of who set the fires', clever: true, check: { skill: 'persuasion', dc: 15, adv: { any: [{ flag: 'thessaly_first' }, { flag: 'knows_dragonlore' }, { flag: 'vesk_prisoner' }] }, advNote: 'You speak to her properly', success: 'a3_dragon_listens', fail: 'a3_dragon_fight' } },
        { text: 'Let Thessaly sing.', if: { all: [{ inParty: 'thessaly' }, { notFlag: 'egg_destroyed' }] }, check: { skill: 'performance', dc: 14, adv: { flag: 'thessaly_first' }, advNote: 'You kept your promise to her', success: 'a3_dragon_listens', fail: 'a3_dragon_fight' } },
        { text: 'Offer Emberhollow\'s tribute for peace.', if: { notFlag: 'egg_destroyed' }, goto: 'a3_end_tribute' },
        { text: 'Hold the egg over the lava. "Swear to obey me."', if: { all: [{ flag: 'has_egg' }, { notFlag: 'egg_destroyed' }] }, check: { skill: 'intimidation', dc: 16, success: 'a3_end_tyrant', fail: 'a3_dragon_fight' } },
        { text: 'Attack!', goto: 'a3_dragon_fight' },
      ],
    },
    {
      id: 'a3_return_egg', scene: 'scene_lair',
      text: ['Cindermaw lowers her head until her eye is level with you and the heat of her breath makes your eyes water. She noses the egg toward her with a delicacy you would not have believed. Then she curls around it, completely, and for a long moment she doesn\'t look at you at all.', '"Speak, then," she says at last, very quietly. "Tell me who took her."'],
      onEnter: [{ removeItem: 'dragonegg' }, { set: 'egg_returned' }, { xp: 300 }, { attitude: { npc: 'cindermaw', n: 3 } }],
      next: 'a3_dragon_listens',
    },
    {
      id: 'a3_dragon_listens', scene: 'scene_lair', title: 'The Dragon Listens',
      text: ['You tell her everything: the cult, the oil-pots, the stolen egg, the lie. Cindermaw is silent for a long time. Smoke curls from her nostrils. "I burned four farms for a lie," she says. "Dragons do not apologize." A pause. "...But dragons pay their debts. What do you ask, little thief-catcher?"'],
      variants: [{ if: { flag: 'vesk_prisoner' }, text: 'Vesk, bound at your feet, confesses everything in a voice that keeps cracking. Cindermaw does not eat him. She simply looks at him until he faints, which may be worse.' }],
      choices: [
        { text: '"Swear to guard Emberhollow instead of burning it."', check: { skill: 'persuasion', dc: 13, adv: { flag: 'egg_returned' }, advNote: 'You returned her child', success: 'a3_end_pact', fail: 'a3_end_truce' } },
        { text: '"Teach Thessaly the dragon song."', if: { inParty: 'thessaly' }, effects: [{ set: 'dragon_song' }, { approve: { id: 'thessaly', n: 4 } }], goto: 'a3_end_pact' },
        { text: '"Pay us. Gold. A lot of it."', effects: [{ item: 'emberblade' }, { gold: 300 }], goto: 'a3_end_truce' },
      ],
    },
    {
      id: 'a3_dragon_fight', scene: 'scene_lair', title: 'Battle with Cindermaw',
      text: ['Cindermaw rears up, wings scraping the cavern roof, and the air turns to fire.'],
      variants: [{ if: { flag: 'hrolva_escort' }, text: 'Hrolva Stonehorn bellows a war-cry and charges the dragon\'s flank. Of course she does.' }],
      combat: { enemies: ['dragon', 'kobold', 'kobold'], boss: true, allies: [{ id: 'minotaurally', if: { flag: 'hrolva_escort' } }, { id: 'orcally', if: { world: { key: 'grimfang', eq: 'yours' } } }], win: 'a3_dragon_slain', lose: 'a3_end_burned' },
    },
    {
      id: 'a3_dragon_slain', scene: 'scene_lair', title: 'The Fallen Dragon',
      text: ['Cindermaw falls across her hoard with a sound like a collapsing house. The lava rivers dim. Her eye stays open a long time, gold fading to amber, looking at something only she can see.'],
      choices: [
        { text: 'Take the egg home and raise the hatchling yourself.', if: { flag: 'has_egg' }, effects: [{ set: 'raised_hatchling' }, { consequence: 'You carried a dragon egg home to Emberhollow.' }], goto: 'a3_end_slayer' },
        { text: 'Take a tooth for Hallam and go home.', goto: 'a3_end_slayer' },
      ],
    },
    // ---------------- endings ----------------
    {
      id: 'a3_end_pact', scene: 'scene_drakenspire', title: 'Ending: The Ember Pact',
      ending: { id: 'pact', title: 'The Ember Pact', tone: 'triumph' },
      text: [
        'Cindermaw swears it on her fire, which for a dragon is the only oath that counts: no flame of hers will touch Emberhollow, and no enemy of Emberhollow will come within sight of Drakenspire and live. She seals it by breathing a thin, careful line of fire across the cave floor between you. It glows for a week.',
        'You walk down the mountain at dawn. That night a great shape crosses the stars above Emberhollow, and nobody screams. Children point. Old Odo raises his pitchfork in salute.',
      ],
      variants: [
        { if: { flag: 'dragon_song' }, text: 'Cindermaw teaches Thessaly the song. It takes three days and it is mostly one note held for an hour. When Thessaly finally sings it in the Gilded Griffin, every candle in the room lights itself at once. She cries. She will deny this.' },
        { if: { flag: 'egg_returned' }, text: 'In spring, a tiny red-bronze dragon is seen chasing sheep across Goldenreach. The sheep are fine. The dragon is very embarrassed.' },
      ],
      onEnter: [{ world: { key: 'dragon', val: 'ally' } }, { xp: 800 }, { gold: 200 }, { item: 'emberblade' }, { attitude: { npc: 'villagers', n: 3 } }, { consequence: 'Cindermaw swore to guard Emberhollow.' }],
    },
    {
      id: 'a3_end_truce', scene: 'scene_drakenspire', title: 'Ending: Smoke on the Horizon',
      ending: { id: 'truce', title: 'Smoke on the Horizon', tone: 'good' },
      text: [
        'Cindermaw makes no oath. She simply says, "The debt is paid," and turns her back on you, which from a dragon is a kind of courtesy. The burning stops. The farms rebuild.',
        'But on some nights, the great shape still crosses the stars, and people still look up, and wonder.',
      ],
      onEnter: [{ world: { key: 'dragon', val: 'truce' } }, { xp: 600 }, { gold: 150 }, { consequence: 'The dragon stopped burning Emberhollow, but swore nothing.' }],
    },
    {
      id: 'a3_end_slayer', scene: 'scene_emberhollow', title: 'Ending: Dragonslayer',
      ending: { id: 'slayer', title: 'Dragonslayer', tone: 'good' },
      text: [
        'You come down the mountain with a tooth as long as your arm, and Emberhollow loses its mind. There is a feast. There is a parade. There is a terrible statue, commissioned by Mayor Pell, that looks nothing like you. They call you Dragonslayer, and the name follows you for the rest of your life.',
        'The farms are safe. The mountain is quiet. Too quiet, some nights.',
      ],
      variants: [
        { if: { flag: 'raised_hatchling' }, text: 'The egg hatches by your hearth in midwinter. The hatchling looks at you with its mother\'s gold eyes, and decides you are its mother. You have no idea what you\'re doing. Nobody does, with dragons.' },
        { if: { any: [{ flag: 'knows_cult' }, { flag: 'has_ledger' }] }, text: 'You know the truth: she burned those farms for a lie. You tell it at the feast. Some people listen.' },
        { if: { flag: 'egg_destroyed' }, text: 'You never tell anyone about the egg. You never stop thinking about it either.' },
      ],
      onEnter: [{ world: { key: 'dragon', val: 'slain' } }, { xp: 600 }, { gold: 200 }, { item: 'emberblade' }, { attitude: { npc: 'villagers', n: 2 } }, { consequence: 'You slew Cindermaw, the dragon of Drakenspire.' }],
    },
    {
      id: 'a3_end_tribute', scene: 'scene_emberhollow', title: 'Ending: The Tribute Road',
      ending: { id: 'tribute', title: 'The Tribute Road', tone: 'bitter' },
      text: [
        'Cindermaw considers your offer the way a cat considers a mouse that has offered to pay rent. "Every harvest," she says. "A tenth of everything. Brought up the stair by your own people."',
        'And so the Tribute Road is built. Every autumn a line of carts climbs Drakenspire, and every autumn Emberhollow is a little poorer, and the dragon is a little fatter. The farms don\'t burn anymore. It is a kind of peace. It is not the kind anyone sings about.',
      ],
      variants: [{ if: { notFlag: 'knows_cult' }, text: 'You never learn why she started burning in the first place.' }],
      onEnter: [{ world: { key: 'dragon', val: 'tribute' } }, { xp: 400 }, { attitude: { npc: 'villagers', n: -1 } }, { consequence: 'Emberhollow pays tribute to the dragon every harvest.' }],
    },
    {
      id: 'a3_end_tyrant', scene: 'scene_lair', title: "Ending: The Dragon's Leash",
      ending: { id: 'tyrant', title: "The Dragon's Leash", tone: 'dark' },
      text: [
        'Cindermaw\'s eyes go from you to the egg to the lava and back. Every muscle in her enormous body is shaking. Then, slowly, she lowers her head to the stone. "...I swear," she says, and the words cost her more than any wound.',
        'You come down from Drakenspire with a dragon\'s oath in your pocket and her child in your arms, as a hostage. Nobody in Thalorin will ever threaten Emberhollow again. Nobody in Emberhollow will ever look you in the eye again either.',
      ],
      onEnter: [{ world: { key: 'dragon', val: 'leashed' } }, { xp: 600 }, { gold: 500 }, { approve: { id: 'thessaly', n: -6 } }, { approve: { id: 'posy', n: -4 } }, { approve: { id: 'caddoc', n: -4 } }, { attitude: { npc: 'villagers', n: -2 } }, { consequence: "You hold Cindermaw's egg hostage, and the dragon obeys you." }],
    },
    {
      id: 'a3_end_burned', scene: 'scene_lair', title: 'Ending: Ashes on Drakenspire',
      ending: { id: 'burned', title: 'Ashes on Drakenspire', tone: 'defeat' },
      text: ['Fire, and then nothing. Weeks later, a shepherd on the Black Crags finds a scorched helmet on the high stair and carries it down to the Gilded Griffin. Hallam hangs it on the wall over the quest board, where everyone can see it.'],
      onEnter: [{ world: { key: 'dragon', val: 'raging' } }],
    },
  ],
};
