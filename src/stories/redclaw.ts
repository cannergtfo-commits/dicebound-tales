import type { Adventure, Choice } from '../engine/types';

const rejoin = (id: string, name: string): Choice => ({
  text: `Ask ${name} to come along again.`, tag: 'Companion',
  if: { all: [{ flag: 'met_' + id }, { notInParty: id }, { approval: { id, gte: 0 } }] },
  effects: [{ join: id }], goto: 'a2_start',
});

// Adventure 2 — original story set in Thalorin (Emberhollow, Grimfang Hold, the Black Crags).
export const redclaw: Adventure = {
  id: 'redclaw',
  title: 'The Red Claw Rising',
  blurb: 'Grimfang Hold has raised its red banners. Three days until the horde marches on Emberhollow. Prepare, recruit, and strike first.',
  cover: 'scene_grimfang',
  minLevel: 3,
  levelHint: 'Lv 3–5',
  start: 'a2_intro',
  nodes: [
    {
      id: 'a2_intro', scene: 'scene_emberhollow', title: 'Three Days',
      text: [
        'The arrow hits the Gilded Griffin\'s door at dawn, quivering, a strip of red cloth knotted to its shaft. Painted on the cloth in something that is hopefully paint: a claw, and three slashes. Three days.',
        'By noon the whole village knows. Warchief Skarn Redclaw of Grimfang Hold is coming, and he is bringing everything he has. Mayor Ansel Pell is wringing his hat into a rope. Hallam Brisk is already sharpening things.',
        '"Twelve years ago they burned the east quarter," Hallam tells you. "We don\'t have an army. We have farmers, a forge, a drunk, and you. Use your time well. You\'ve got maybe two good preparations before you have to march."',
      ],
      variants: [
        { if: { world: { key: 'gloamwood', eq: 'healed' } }, text: 'An owl-feather arrow arrives an hour later with a note in neat elvish hand: "The wardens watch the west road. Ysolde sends her regards. —S."' },
        { if: { world: { key: 'gloamwood', eq: 'wild' } }, text: 'You can feel the Gloamwood at your back, waiting for an order. It makes the villagers nervous. It makes you a little nervous too.' },
        { if: { world: { key: 'gloamwood', eq: 'burned' } }, text: 'No help will come from the west. The Gloamwood is a black scar, and the wardens are gone.' },
        { if: { flag: 'hag_lives' }, text: 'Somewhere in the forest, three humming notes. You try not to think about it.' },
      ],
      onEnter: [{ inc: 'defense', if: { world: { key: 'gloamwood', eq: 'healed' } } }, { set: 'sela_scouts', if: { world: { key: 'gloamwood', eq: 'healed' } } }],
      next: 'a2_start',
    },
    {
      id: 'a2_start', scene: 'scene_emberhollow', title: 'Emberhollow Prepares',
      text: ['The square is chaos: carts, crying children, a goat that has escaped twice. Every face turns to you when you pass. What will you do with the time you have?'],
      variants: [
        { if: { counter: { key: 'prep', gte: 2 } }, text: 'The sun is going down. There\'s no more time. You have to march.' },
        { if: { counter: { key: 'prep', lt: 2 } }, text: 'There\'s still time for something. Not much.' },
      ],
      choices: [
        { text: 'Go to Ironhart Forge.', if: { all: [{ counter: { key: 'prep', lt: 2 } }, { notFlag: 'forge_done' }] }, goto: 'a2_forge' },
        { text: 'Find the disgraced knight drinking at the Gilded Griffin.', if: { all: [{ counter: { key: 'prep', lt: 2 } }, { notFlag: 'knight_done' }] }, goto: 'a2_knight' },
        { text: 'See the orc prisoner in the town stocks.', if: { all: [{ counter: { key: 'prep', lt: 2 } }, { notFlag: 'stocks_done' }] }, goto: 'a2_stocks' },
        { text: 'Climb the well and rally the village yourself.', if: { all: [{ counter: { key: 'prep', lt: 2 } }, { notFlag: 'rally_done' }] }, effects: [{ set: 'rally_done' }, { inc: 'prep' }], check: { skill: 'persuasion', dc: 13, adv: { attitude: { npc: 'villagers', gte: 2 } }, advNote: 'The village trusts you', success: 'a2_rally_good', fail: 'a2_rally_bad' } },
        rejoin('posy', 'Posy'), rejoin('sela', 'Sela'),
        { text: 'March for Grimfang Hold.', goto: 'a2_march' },
      ],
    },
    {
      id: 'a2_rally_good', scene: 'scene_emberhollow',
      text: ['You stand on the well\'s rim and tell them the truth: that they are afraid, that so are you, and that fear is just courage that hasn\'t found its feet yet. By dusk, sixty farmers are drilling with pitchforks in the square, and Maren Tobbin is handing out pot-lids as shields.'],
      onEnter: [{ inc: 'defense' }, { set: 'militia_rallied' }, { attitude: { npc: 'villagers', n: 2 } }, { xp: 100 }, { consequence: 'You rallied the villagers of Emberhollow to defend their homes.' }],
      next: 'a2_start',
    },
    {
      id: 'a2_rally_bad', scene: 'scene_emberhollow',
      text: ['You climb the well. You open your mouth. A goat headbutts you off the rim. By the time you\'ve gotten up, the crowd has decided this was an omen. Not a good one.'],
      onEnter: [{ attitude: { npc: 'villagers', n: -1 } }],
      next: 'a2_start',
    },
    {
      id: 'a2_forge', scene: 'scene_emberhollow', title: 'Ironhart Forge',
      text: [
        'Ironhart Forge roars like a dragon with indigestion. Borin Ironhart, red beard braided and singed, hammers spearheads alone. His apprentices fled at noon.',
        '"Skarn took my da\'s hammer-sigil in the last raid. Took my da too." Clang. "The sigil hangs over his throne, they say. Like a trophy." Clang. "Well? You going to stand there or pump the bellows?"',
      ],
      onEnter: [{ set: 'forge_done' }, { inc: 'prep' }],
      choices: [
        { text: 'Roll up your sleeves and forge through the night.', check: { skill: 'athletics', dc: 12, success: 'a2_forge_good', fail: 'a2_forge_tired' } },
        { text: 'Ask Borin to march with you now.', goto: 'a2_forge_ask' },
      ],
    },
    {
      id: 'a2_forge_good', scene: 'scene_emberhollow',
      text: ['By dawn there are two hundred spearheads in the barrel and one blade on the anvil that Borin won\'t let anyone else touch. He finishes it, quenches it, and hands it to you hilt-first. "Good iron. Don\'t dent it on anything stupid."'],
      onEnter: [{ set: 'weapons_forged' }, { inc: 'defense' }, { item: 'longsword1' }, { approve: { id: 'borin', n: 2 } }, { xp: 100 }],
      next: 'a2_forge_ask',
    },
    {
      id: 'a2_forge_tired', scene: 'scene_emberhollow',
      text: ['You burn your hand twice and drop a hammer on your foot once. But the barrel fills with spearheads, and Borin grunts something that might be approval.'],
      onEnter: [{ set: 'weapons_forged' }, { inc: 'defense' }, { damage: '1d4' }, { approve: { id: 'borin', n: 1 } }],
      next: 'a2_forge_ask',
    },
    {
      id: 'a2_forge_ask', scene: 'scene_emberhollow',
      text: ['Borin wipes his hands on his apron and looks at the forge, then at you, then at the southern hills.'],
      choices: [
        { text: '"Your da\'s sigil is in Skarn\'s hall. Come and take it back."', check: { skill: 'persuasion', dc: 13, adv: { flag: 'weapons_forged' }, advNote: 'You\'ve earned his respect', success: 'a2_borin_join', fail: 'a2_borin_stays' } },
        { text: '"The village needs you here. Arm them. Hold the gate."', effects: [{ approve: { id: 'borin', n: 1 } }], goto: 'a2_borin_stays' },
      ],
    },
    {
      id: 'a2_borin_join', scene: 'scene_emberhollow',
      text: ['Borin hangs up his apron and takes down a warhammer that has clearly been waiting for this. "Twelve years I\'ve been making weapons for other people to be brave with."'],
      onEnter: [{ join: 'borin' }, { set: 'borin_quest' }],
      next: 'a2_start',
    },
    {
      id: 'a2_borin_stays', scene: 'scene_emberhollow',
      text: ['"Someone\'s got to keep the gate," Borin says. "I\'ll have it barred with iron by the time you\'re back. If you\'re back." He doesn\'t say it unkindly.'],
      onEnter: [{ set: 'borin_stays' }, { inc: 'defense' }],
      next: 'a2_start',
    },
    {
      id: 'a2_knight', scene: 'scene_guild', title: 'The Knight in the Corner',
      text: [
        'Sir Caddoc Vane sits in the darkest corner of the Gilded Griffin with a jug and a dented breastplate with the crest scratched off. He doesn\'t look up.',
        '"I know what you want. Twelve years ago I was captain of the east wall when Grimfang came. I ran. Six people died at that gate." He drinks. "Find someone braver. That should be easy."',
      ],
      onEnter: [{ set: 'knight_done' }, { inc: 'prep' }],
      choices: [
        { text: 'Look closer. Something about his story doesn\'t fit.', check: { skill: 'insight', dc: 12, success: 'a2_knight_truth', fail: 'a2_knight_drunk' } },
        { text: '"Then don\'t run this time." Stare him down.', check: { skill: 'intimidation', dc: 14, success: 'a2_caddoc_join_hard', fail: 'a2_knight_drunk' } },
        { text: 'Kneel and draw your own holy symbol. "Knight to knight."', if: { cls: ['paladin', 'cleric'] }, lockedHint: 'Only a fellow holy warrior could say this', clever: true, effects: [{ approve: { id: 'caddoc', n: 2 } }], goto: 'a2_caddoc_join' },
        { text: '"Then train the militia. You know how they\'ll come."', effects: [{ set: 'militia_trained' }, { inc: 'defense' }, { approve: { id: 'caddoc', n: 1 } }], goto: 'a2_knight_trains' },
      ],
    },
    {
      id: 'a2_knight_truth', scene: 'scene_guild',
      text: [
        'His hands. They shake, but not from drink. From memory. You ask him what he was carrying when he ran.',
        'For a long moment, silence. Then: "A girl. Eight years old. Her leg was crushed under a cart. I couldn\'t carry her and hold the gate." His voice breaks. "She lived. She\'s grown now. Hallam\'s daughter. Nobody saw. I never told."',
      ],
      onEnter: [{ xp: 100 }],
      choices: [
        { text: '"You didn\'t run. You saved a life. Tell them, or I will."', effects: [{ set: 'caddoc_honored' }, { attitude: { npc: 'guild', n: 1 } }, { approve: { id: 'caddoc', n: 3 } }, { consequence: 'You revealed what Sir Caddoc really did twelve years ago.' }], goto: 'a2_caddoc_join' },
        { text: '"Ride with me. Let this be the gate you hold."', effects: [{ approve: { id: 'caddoc', n: 1 } }], goto: 'a2_caddoc_join' },
        { text: '"Stay and train the militia. You know their tactics."', effects: [{ set: 'militia_trained' }, { inc: 'defense' }, { approve: { id: 'caddoc', n: 2 } }], goto: 'a2_knight_trains' },
      ],
    },
    {
      id: 'a2_knight_drunk', scene: 'scene_guild',
      text: ['Caddoc throws his cup at the wall and stalks out into the rain. Nobody stops him. Later, though, you see him in the square, sober and grim, showing two farmers how to brace a spear.'],
      onEnter: [{ set: 'militia_trained' }, { inc: 'defense' }, { approve: { id: 'caddoc', n: -1 } }],
      next: 'a2_start',
    },
    {
      id: 'a2_caddoc_join_hard', scene: 'scene_guild',
      text: ['Caddoc stands, and keeps standing, and you realize he\'s much taller than he looked hunched over a jug. "No," he says. "Not this time." He buckles on his sword.'],
      onEnter: [{ join: 'caddoc' }, { approve: { id: 'caddoc', n: -1 } }],
      next: 'a2_start',
    },
    {
      id: 'a2_caddoc_join', scene: 'scene_guild',
      text: ['Sir Caddoc pours the rest of the jug onto the floor. "One more ride, then." He straightens the scratched breastplate. "Let it count this time."'],
      onEnter: [{ join: 'caddoc' }],
      next: 'a2_start',
    },
    {
      id: 'a2_knight_trains', scene: 'scene_emberhollow',
      text: ['By sunset Caddoc has sixty farmers in three ranks and is bellowing at them in a voice nobody\'s heard in twelve years. "SPEARS UP. You, the goat is not a weapon."'],
      next: 'a2_start',
    },
    {
      id: 'a2_stocks', scene: 'scene_emberhollow', title: 'The Orc in the Stocks',
      text: [
        'In the town stocks, covered in rotten cabbage, sits an orc woman with black braids and a torn red-claw banner tied around her arm like a bandage. Mayor Pell hovers nearby. "Caught her skulking by the mill! A spy! She hangs at sunrise!"',
        'The orc spits out a cabbage leaf. "Gorrash is no spy. Gorrash deserted. Skarn put children in pens to make their parents fight. My brother Durg is in those pens." She looks at you. "You want into Grimfang? Gorrash knows the way."',
      ],
      onEnter: [{ set: 'stocks_done' }, { inc: 'prep' }],
      choices: [
        { text: 'Convince Mayor Pell to release her into your custody.', check: { skill: 'persuasion', dc: 13, adv: { attitude: { npc: 'villagers', gte: 2 } }, advNote: 'The village trusts you', success: 'a2_gorrash_free', fail: 'a2_mayor_refuses' } },
        { text: 'Lean in close. "Tell me everything. Now."', check: { skill: 'intimidation', dc: 12, success: 'a2_gorrash_talks', fail: 'a2_mayor_refuses' } },
        { text: 'Leave her to the mayor\'s justice.', effects: [{ set: 'gorrash_left' }, { consequence: 'You left Gorrash to the mayor\'s justice.' }], goto: 'a2_start' },
      ],
    },
    {
      id: 'a2_gorrash_talks', scene: 'scene_emberhollow',
      text: ['Gorrash glares, but talks. "Old drainage tunnel under the north wall. Comes up by the pens. Skarn forgot it. Gorrash did not." She looks away. "Now let me go, or don\'t. Gorrash has nothing else."'],
      onEnter: [{ set: 'knows_tunnel' }, { approve: { id: 'gorrash', n: -1 } }],
      choices: [
        { text: 'Cut her loose. She\'s coming with you.', effects: [{ attitude: { npc: 'mayor', n: -1 } }], goto: 'a2_gorrash_free' },
        { text: 'Leave her. You have what you need.', effects: [{ set: 'gorrash_left' }, { consequence: 'You took Gorrash\'s secret and left her in the stocks.' }], goto: 'a2_start' },
      ],
    },
    {
      id: 'a2_mayor_refuses', scene: 'scene_emberhollow',
      text: ['Mayor Pell plants himself in front of the stocks. "Absolutely not! I\'ll not have orcs walking free in my village!" Gorrash closes her eyes.'],
      choices: [
        { text: 'Come back at night and break her out.', check: { skill: 'stealth', dc: 12, success: 'a2_gorrash_free', fail: 'a2_gorrash_caught' } },
        { text: 'Let it go.', effects: [{ set: 'gorrash_left' }], goto: 'a2_start' },
      ],
    },
    {
      id: 'a2_gorrash_caught', scene: 'scene_emberhollow',
      text: ['The watch spots you just as the lock gives. Shouting, lanterns, the mayor in his nightshirt. You cut the last rope anyway and run with Gorrash into the dark. Emberhollow will remember this.'],
      onEnter: [{ attitude: { npc: 'villagers', n: -2 } }, { attitude: { npc: 'mayor', n: -2 } }, { set: 'mayor_angry' }, { consequence: 'You broke an orc out of the stocks in front of the town watch.' }],
      next: 'a2_gorrash_free',
    },
    {
      id: 'a2_gorrash_free', scene: 'scene_emberhollow',
      text: ['Gorrash rubs her wrists and rolls her shoulders with a crack. "You cut Gorrash\'s ropes. So Gorrash follows. Until the debt is paid." She grins, tusks and all. "And there is a tunnel. Skarn forgot it. Gorrash did not."'],
      onEnter: [{ join: 'gorrash' }, { set: 'knows_tunnel' }, { set: 'gorrash_freed' }, { approve: { id: 'gorrash', n: 2 } }],
      next: 'a2_start',
    },
    {
      id: 'a2_march', scene: 'scene_crags', title: 'The Road South',
      text: ['Two days\' march south and west, the green hills turn to broken rock. Grimfang Hold squats on its ridge ahead, and between you and it the land splits three ways.'],
      variants: [
        { if: { flag: 'sela_scouts' }, text: 'An arrow fletched with owl feathers lands at your feet. Wrapped round it: "Goblin outriders on the old road. —S."' },
        { if: { counter: { key: 'prep', lt: 2 } }, text: 'You marched early. Every hour you saved is an hour the horde hasn\'t had to prepare either.' },
      ],
      banter: [
        { who: 'gorrash', text: 'The crags are Stonehorn land. Bull-folk. Skarn bullies them. They hate him more than you.' },
        { who: 'caddoc', text: 'I remember this road. I ran down it once. Walking up it is better.' },
        { who: 'borin', text: 'My legs weren\'t made for hills. They were made for standing very firmly in one place.' },
      ],
      choices: [
        { text: 'Take the old road. Fast and straight.', goto: 'a2_road' },
        { text: 'Cut through the Black Crags. Stonehorn country.', goto: 'a2_crags' },
        { text: 'Use Gorrash\'s forgotten tunnel.', if: { flag: 'knows_tunnel' }, lockedHint: 'You\'d need someone who knows the Hold', goto: 'a2_tunnel' },
      ],
    },
    {
      id: 'a2_road', scene: 'scene_grimfang', title: 'The Old Road',
      text: ['The old road runs between two boulder-strewn slopes. A perfect place for an ambush. You know it. The goblins know you know it.'],
      choices: [
        { text: 'Scan the rocks before you walk in.', check: { skill: 'perception', dc: 13, adv: { flag: 'sela_scouts' }, advNote: "Sela's warning", success: 'a2_road_turned', fail: 'a2_road_fight' } },
        { text: 'Walk in loud and bold. Let them come.', goto: 'a2_road_fight' },
      ],
    },
    {
      id: 'a2_road_turned', scene: 'scene_grimfang',
      text: ['You spot the glint of a spearhead behind a boulder, then six more. You circle up the slope and come down on the ambushers from behind.'],
      combat: { enemies: ['goblin', 'goblin', 'worg'], win: 'a2_road_after', lose: 'a2_captured', flee: 'a2_crags' },
    },
    {
      id: 'a2_road_fight', scene: 'scene_grimfang',
      text: ['Goblins boil out of the rocks, howling, and a worg the size of a pony comes bounding down the slope with a goblin bouncing on its back.'],
      combat: { enemies: ['goblin', 'goblin', 'goblin', 'worg'], win: 'a2_road_after', lose: 'a2_captured', flee: 'a2_crags', fleeDc: 13 },
    },
    {
      id: 'a2_road_after', scene: 'scene_grimfang',
      text: ['One goblin survives: a skinny thing with one ear and enormous eyes, curled up behind a rock with his hands over his head. "Snik surrenders! Snik surrenders very hard!"'],
      choices: [
        { text: 'Spare him. Ask questions.', effects: [{ set: 'snik_spared' }, { approve: { id: 'gorrash', n: 1 } }, { approve: { id: 'caddoc', n: 1 } }], goto: 'a2_snik' },
        { text: 'Let Gorrash decide.', if: { inParty: 'gorrash' }, effects: [{ set: 'snik_spared' }, { approve: { id: 'gorrash', n: 2 } }], goto: 'a2_snik' },
        { text: 'No witnesses.', effects: [{ approve: { id: 'gorrash', n: -2 } }, { approve: { id: 'caddoc', n: -2 } }, { approve: { id: 'posy', n: -2 } }, { consequence: 'You executed a surrendering goblin.' }], goto: 'a2_hold_gate' },
      ],
    },
    {
      id: 'a2_snik', scene: 'scene_grimfang',
      text: ['Snik talks like a waterfall. "War-drums at dusk, then half the horde marches on the village with fire-pots! Skarn keeps the fire-pots in the great hall so nobody steals them, because everybody steals." He points. "Back gate is weak. Snik knows because Snik is the back gate guard. Was."'],
      onEnter: [{ set: 'knows_march' }, { xp: 100 }],
      next: 'a2_hold_gate',
    },
    {
      id: 'a2_crags', scene: 'scene_crags', title: 'The Black Crags',
      text: [
        'Horned skulls on poles mark the border of Stonehorn land. You get three steps past them before the ground shakes and a wall of fur and muscle steps out of a cave: a war-bull, ten feet tall, and behind her a dozen more.',
        'The one in front has an iron pauldron and a stone hammer bigger than you. "Hrolva Stonehorn," she rumbles. "Skarn has our calves in his pens. To make us break your gates. Give me a reason not to start with you."',
      ],
      choices: [
        { text: 'Challenge Hrolva to the ritual horn-wrestle.', check: { skill: 'athletics', dc: 15, adv: { any: [{ inParty: 'gorrash' }, { cls: ['barbarian', 'fighter'] }] }, advNote: 'You know the ritual stance', success: 'a2_crags_honor', fail: 'a2_crags_thrown' } },
        { text: '"We\'re going into Grimfang. We\'ll free your calves."', check: { skill: 'persuasion', dc: 13, success: 'a2_crags_pact', fail: 'a2_crags_fight' } },
        { text: 'Slip away and around the herd.', check: { skill: 'stealth', dc: 14, success: 'a2_hold_gate', fail: 'a2_crags_fight' } },
        { text: 'Raise your weapon.', goto: 'a2_crags_fight' },
      ],
    },
    {
      id: 'a2_crags_thrown', scene: 'scene_crags',
      text: ['You grab her horns. She lifts you off the ground and throws you a remarkable distance. When you land, the herd is roaring. With laughter. Hrolva offers a hand the size of a shield. "Brave. Stupid. Go. But bring the calves home."'],
      onEnter: [{ damage: '2d6' }, { set: 'calves_promise' }],
      next: 'a2_hold_gate',
    },
    {
      id: 'a2_crags_honor', scene: 'scene_crags',
      text: ['You lock horns (or forearms) with Hrolva and plant your feet, and for one long impossible moment you hold her. The herd goes silent. Then Hrolva snorts, steps back, and touches her forehead to yours. "Horn-friend." She snaps the tip off one horn and presses it into your hand.'],
      onEnter: [{ set: 'calves_promise' }, { set: 'stonehorn_respect' }, { item: 'hrolvatoken' }, { xp: 200 }, { attitude: { npc: 'stonehorn', n: 2 } }],
      next: 'a2_hold_gate',
    },
    {
      id: 'a2_crags_pact', scene: 'scene_crags',
      text: ['Hrolva stares at you for a long time. "Words are cheap. Calves are not." She steps aside. "Bring them home, and the Stonehorn will remember. Fail, and we will remember that too."'],
      onEnter: [{ set: 'calves_promise' }, { xp: 100 }],
      next: 'a2_hold_gate',
    },
    {
      id: 'a2_crags_fight', scene: 'scene_crags',
      text: ['Hrolva bellows, and a war-bull lowers its horns and charges.'],
      combat: { enemies: ['minotaur'], win: 'a2_crags_won', lose: 'a2_captured', flee: 'a2_road', fleeDc: 14 },
    },
    {
      id: 'a2_crags_won', scene: 'scene_crags',
      text: ['The war-bull crashes down. The herd doesn\'t charge. They just watch you go, every one of them, and you know you\'ve made enemies who remember.'],
      onEnter: [{ world: { key: 'stonehorn', val: 'hostile' } }, { set: 'stonehorn_hostile' }, { attitude: { npc: 'stonehorn', n: -3 } }, { consequence: 'You killed a Stonehorn war-bull. The herd will remember.' }],
      next: 'a2_hold_gate',
    },
    {
      id: 'a2_tunnel', scene: 'scene_grimfang', title: 'The Forgotten Tunnel',
      text: ['Gorrash leads you to a grate half-hidden in thistles below the north wall. The tunnel beyond is low, wet, and smells like every bad decision Grimfang ever flushed. Halfway in, the roof has partly collapsed.'],
      banter: [{ who: 'gorrash', text: 'Gorrash used to hide here as a child. It was smaller then. Gorrash was also smaller.' }],
      choices: [
        { text: 'Dig through the collapse.', check: { skill: 'athletics', dc: 12, success: 'a2_pens', fail: 'a2_tunnel_hurt' } },
        { text: 'Squeeze through the gap in the rubble.', check: { skill: 'acrobatics', dc: 13, success: 'a2_pens', fail: 'a2_tunnel_hurt' } },
      ],
    },
    {
      id: 'a2_tunnel_hurt', scene: 'scene_grimfang',
      text: ['A stone the size of a ham drops on your shoulder. You grit your teeth through it and crawl out into the dark under the Hold, right beside the pens.'],
      onEnter: [{ damage: '1d8' }],
      next: 'a2_pens',
    },
    {
      id: 'a2_hold_gate', scene: 'scene_grimfang', title: 'The Gates of Grimfang',
      text: ['Grimfang Hold looms: old stone patched with black iron spikes, red claw banners snapping in the wind, bonfires on every tower. War-drums are already thudding somewhere inside, slow, like a sleeping giant\'s heart.'],
      variants: [
        { if: { all: [{ notFlag: 'calves_promise' }, { notFlag: 'stonehorn_hostile' }] }, text: 'Chained by the gate is a Stonehorn war-bull, red-eyed and miserable: Skarn\'s gate-breaker.' },
        { if: { flag: 'snik_spared' }, text: 'Snik points eagerly at a smaller gate at the back. "Weak! Very weak! Snik oiled it himself."' },
      ],
      choices: [
        { text: 'Storm the main gate.', if: { any: [{ flag: 'calves_promise' }, { flag: 'stonehorn_hostile' }] }, goto: 'a2_gate_fight' },
        { text: 'Storm the main gate.', if: { all: [{ notFlag: 'calves_promise' }, { notFlag: 'stonehorn_hostile' }] }, goto: 'a2_gate_fight_bull' },
        { text: 'Take Snik\'s back gate.', if: { flag: 'snik_spared' }, clever: true, goto: 'a2_pens' },
        { text: 'Wrap yourselves in captured red-claw banners and walk in.', check: { skill: 'deception', dc: 14, adv: { inParty: 'gorrash' }, advNote: 'Gorrash knows the passwords', success: 'a2_pens', fail: 'a2_gate_fight' } },
        { text: 'Climb the crumbling east wall.', check: { skill: 'athletics', dc: 13, success: 'a2_pens', fail: 'a2_gate_fight', failEffects: [{ damage: '1d6' }] } },
      ],
    },
    {
      id: 'a2_gate_fight', scene: 'scene_grimfang',
      text: ['Horns blare from the towers. Orcs pour out of the gate with axes high.'],
      combat: { enemies: ['orc', 'orc', 'goblin'], win: 'a2_pens', lose: 'a2_captured' },
    },
    {
      id: 'a2_gate_fight_bull', scene: 'scene_grimfang',
      text: ['Orcs pour out of the gate, and someone unchains the war-bull and jabs it with a spear. It charges, eyes rolling.'],
      combat: { enemies: ['minotaur', 'orc', 'goblin'], win: 'a2_gate_bull_after', lose: 'a2_captured' },
    },
    {
      id: 'a2_gate_bull_after', scene: 'scene_grimfang',
      text: ['The war-bull lies still, a broken chain still around its neck. It never wanted to be here. Somewhere in the Black Crags, a herd will hear of this.'],
      onEnter: [{ world: { key: 'stonehorn', val: 'hostile' } }, { attitude: { npc: 'stonehorn', n: -2 } }, { consequence: 'A captive Stonehorn war-bull died at Grimfang\'s gate.' }],
      next: 'a2_pens',
    },
    {
      id: 'a2_pens', scene: 'scene_grimfang', title: 'The Pens',
      text: [
        'Below the Hold, in the stink of straw and smoke, are the pens. Behind the bars: orc children huddled together, two Stonehorn calves with stubby horns, and a farmhand from Goldenreach named Wil who bursts into tears when he sees a human face.',
        'Two goblin guards doze against the wall, spears across their knees.',
      ],
      banter: [{ who: 'gorrash', text: 'DURG. ...Durg is there. Little one, with the big ears. Gorrash\'s brother.' }],
      choices: [
        { text: 'Pick the locks and free everyone quietly.', check: { skill: 'sleight', dc: 13, adv: { item: 'thievestools' }, advNote: "Thieves' tools", success: 'a2_pens_freed', fail: 'a2_pens_alarm' } },
        { text: 'Knock out the guards first.', goto: 'a2_pens_fight' },
        { text: 'Leave them. Skarn is the target, and time is short.', effects: [{ approve: { id: 'gorrash', n: -4 } }, { approve: { id: 'caddoc', n: -2 } }, { approve: { id: 'posy', n: -2 } }, { consequence: 'You left the captives in Grimfang\'s pens.' }], goto: 'a2_council' },
      ],
    },
    {
      id: 'a2_pens_fight', scene: 'scene_grimfang',
      text: ['The guards wake up just in time to see you coming.'],
      combat: { enemies: ['goblin', 'goblin'], win: 'a2_pens_freed', lose: 'a2_captured' },
    },
    {
      id: 'a2_pens_alarm', scene: 'scene_grimfang',
      text: ['The lock snaps loudly. A guard leaps up, shrieking for help, and an orc thunders down the stairs.'],
      combat: { enemies: ['goblin', 'goblin', 'orc'], win: 'a2_pens_freed', lose: 'a2_captured' },
    },
    {
      id: 'a2_pens_freed', scene: 'scene_grimfang',
      text: ['The pens swing open. The orc children scatter into the tunnels like mice. The calves bolt for the crags, bawling. Wil hugs you and won\'t let go.'],
      variants: [
        { if: { inParty: 'gorrash' }, text: 'A small orc boy with enormous ears runs straight into Gorrash\'s arms. She holds him so tightly he complains. She doesn\'t let go. "Debt is paid," she says into his hair. "But Gorrash stays."' },
        { if: { flag: 'calves_promise' }, text: 'Far off, from the Black Crags, a deep bellow of joy echoes off the stone. The Stonehorn have their children back. They will remember.' },
      ],
      onEnter: [
        { set: 'durg_freed' }, { set: 'calves_freed' }, { xp: 200 }, { approve: { id: 'gorrash', n: 4 } }, { approve: { id: 'caddoc', n: 1 } }, { approve: { id: 'posy', n: 1 } },
        { world: { key: 'stonehorn', val: 'allied' }, if: { flag: 'calves_promise' } }, { set: 'stonehorn_allied', if: { flag: 'calves_promise' } },
        { consequence: 'You freed the captives in Grimfang\'s pens.' },
      ],
      next: 'a2_council',
    },
    {
      id: 'a2_council', scene: 'scene_grimfang', title: 'The War Council',
      text: [
        'From the rafters of the great hall you watch Skarn Redclaw address his captains. He is enormous, scarred, crowned with iron claws, and smarter than you\'d like. "At dusk the drums sound. Half of you march on Emberhollow with the fire-pots. Burn it all. The rest hold the Hold."',
        'Below you: crates of clay fire-pots stacked by the war table. On the table, beside a map of Emberhollow, a heavy signet ring stamped with a red claw.',
      ],
      choices: [
        { text: 'Sabotage the fire-pots. Water in the wicks, sand in the oil.', check: { skill: 'sleight', dc: 13, adv: { cls: ['rogue'] }, advNote: 'Fast Hands', success: 'a2_sabotaged', fail: 'a2_council_caught' } },
        { text: 'Steal the Red Claw signet off the war table.', check: { skill: 'stealth', dc: 15, adv: { cls: ['rogue'] }, advNote: 'Born for this', success: 'a2_signet', fail: 'a2_council_caught' } },
        { text: 'Drop from the rafters and confront Skarn now.', goto: 'a2_throne' },
      ],
    },
    {
      id: 'a2_sabotaged', scene: 'scene_grimfang',
      text: ['Crate by crate, while the captains argue, you ruin every fire-pot in the hall. When the war band marches at dusk, they\'ll be carrying very heavy pots of wet sand.'],
      onEnter: [{ set: 'sabotage' }, { xp: 150 }, { consequence: 'You sabotaged the Red Claw fire-pots.' }],
      next: 'a2_throne',
    },
    {
      id: 'a2_signet', scene: 'scene_grimfang',
      text: ['Your fingers close on the ring a heartbeat before a captain\'s hand slaps the table where it lay. He frowns at the empty spot, shrugs, and blames a goblin. Everyone always blames a goblin.'],
      onEnter: [{ item: 'redsignet' }, { xp: 150 }],
      next: 'a2_throne',
    },
    {
      id: 'a2_council_caught', scene: 'scene_grimfang',
      text: ['A beam creaks. Thirty heads look up. "THIEVES IN THE RAFTERS!"'],
      combat: { enemies: ['orc', 'orc', 'goblinboss'], win: 'a2_throne', lose: 'a2_captured' },
    },
    {
      id: 'a2_throne', scene: 'scene_grimfang', title: 'Skarn Redclaw',
      text: [
        'The great hall falls silent. Skarn Redclaw rises from a throne of nailed-together shields, axe in hand. Above him, hung like a trophy, is a dwarven hammer-sigil of black iron.',
        '"Emberhollow sends heroes," Skarn rumbles. "Good. I was afraid it would only send farmers." The clans crowd the walls of the hall: goblins, orcs, a few uneasy faces among them.',
      ],
      variants: [
        { if: { inParty: 'borin' }, text: 'Borin goes very still. "That\'s my da\'s sigil."' },
        { if: { all: [{ inParty: 'gorrash' }, { flag: 'durg_freed' }] }, text: 'Gorrash steps forward, and murmurs ripple through the hall. They know her. Some of them are glad to see her.' },
        { if: { flag: 'stonehorn_allied' }, text: 'Far below, something huge hits the main gate. The whole Hold shudders. Hrolva Stonehorn has come to collect a debt.' },
      ],
      choices: [
        { text: 'Raise the Red Claw signet. "By this seal, the clans stand down!"', if: { item: 'redsignet' }, lockedHint: "Skarn's signet could command the clans", clever: true, check: { skill: 'persuasion', dc: 15, adv: { any: [{ flag: 'durg_freed' }, { inParty: 'gorrash' }] }, advNote: 'The freed children are proof of his cruelty', success: 'a2_end_peace', fail: 'a2_skarn_fight' } },
        { text: 'Let Gorrash speak to her people.', if: { all: [{ inParty: 'gorrash' }, { flag: 'durg_freed' }] }, check: { skill: 'persuasion', dc: 14, adv: { approval: { id: 'gorrash', gte: 4 } }, advNote: 'Gorrash trusts you completely', success: 'a2_end_peace', fail: 'a2_skarn_fight' } },
        { text: 'Invoke Grimfang law: single combat, you and Skarn.', check: { skill: 'intimidation', dc: 14, adv: { inParty: 'gorrash' }, advNote: 'Gorrash names the ritual', success: 'a2_duel', fail: 'a2_skarn_fight' } },
        { text: 'Attack!', goto: 'a2_skarn_fight' },
      ],
    },
    {
      id: 'a2_skarn_fight', scene: 'scene_grimfang', title: 'Battle in the Great Hall',
      text: ['Skarn roars, and the hall explodes into motion.'],
      variants: [{ if: { flag: 'stonehorn_allied' }, text: 'The doors burst inward and Hrolva Stonehorn thunders in, hammer high, roaring a battle-cry that shakes dust from the rafters.' }],
      combat: { enemies: ['warchief', 'goblin', 'goblin'], boss: true, allies: [{ id: 'minotaurally', if: { flag: 'stonehorn_allied' } }], win: 'a2_skarn_down', lose: 'a2_captured' },
    },
    {
      id: 'a2_duel', scene: 'scene_grimfang', title: 'Single Combat',
      text: ['The clans form a ring of shields. Skarn grins and spits on his palms. "Old law. Good. No one helps you, little hero."', 'You step into the ring alone.'],
      combat: { enemies: ['warchief'], boss: true, win: 'a2_skarn_down', lose: 'a2_captured' },
    },
    {
      id: 'a2_skarn_down', scene: 'scene_grimfang', title: 'The Warchief Falls',
      text: ['Skarn Redclaw crashes to his knees, axe clattering across the floor. The iron-claw crown rolls to your feet. Every eye in Grimfang Hold is on you.'],
      variants: [{ if: { inParty: 'borin' }, text: 'Borin climbs the throne without a word and pries his father\'s sigil off the wall. He holds it for a long moment. Then he tucks it inside his shirt, over his heart.' }],
      onEnter: [{ set: 'sigil_recovered', if: { inParty: 'borin' } }, { approve: { id: 'borin', n: 3 } }, { xp: 200 }, { item: 'clawaxe' }],
      choices: [
        { text: 'Spare him. Exile him from Thalorin.', effects: [{ set: 'skarn_spared' }, { approve: { id: 'gorrash', n: 2 } }, { approve: { id: 'caddoc', n: 2 } }, { approve: { id: 'posy', n: 1 } }, { consequence: 'You spared Skarn Redclaw and sent him into exile.' }], goto: 'a2_aftermath' },
        { text: 'End him.', effects: [{ set: 'skarn_slain' }, { approve: { id: 'caddoc', n: -1 } }, { consequence: 'You executed Warchief Skarn Redclaw.' }], goto: 'a2_aftermath' },
        { text: 'Pick up the iron-claw crown and put it on.', effects: [{ set: 'claimed_claw' }, { approve: { id: 'caddoc', n: -5 } }, { approve: { id: 'borin', n: -4 } }, { approve: { id: 'gorrash', n: -3 } }, { approve: { id: 'posy', n: -4 } }], goto: 'a2_end_warchief' },
      ],
    },
    {
      id: 'a2_aftermath', scene: 'scene_grimfang',
      text: ['The clans of Grimfang lay down their axes one by one. It\'s over here. But as you step out onto the walls, you look north toward home.'],
      variants: [
        { if: { flag: 'sabotage' }, text: 'Far down the road, the war band that marched at dusk has stopped. Even from here you can hear them arguing about the sand.' },
        { if: { notFlag: 'sabotage' }, text: 'Far down the road, a line of torches snakes toward Emberhollow. The war band marched at dusk, fire-pots and all.' },
      ],
      choices: [
        { text: 'Ride home in triumph.', if: { flag: 'sabotage' }, goto: 'a2_end_victory' },
        { text: 'Race the war band back to Emberhollow!', if: { notFlag: 'sabotage' }, goto: 'a2_race' },
      ],
    },
    {
      id: 'a2_race', scene: 'scene_emberhollow', title: 'Emberhollow at Night',
      text: ['You ride through the night and reach Emberhollow with the dawn behind you and fire ahead of you. The war band has reached the walls.'],
      variants: [
        { if: { counter: { key: 'defense', gte: 2 } }, text: 'And the walls are holding! Borin\'s iron, Caddoc\'s drills, farmers with good spears and better reasons. They just need someone to break the war band\'s back.' },
        { if: { counter: { key: 'defense', lt: 2 } }, text: 'The east quarter is already burning. Villagers are fighting with rakes and buckets. They are losing.' },
      ],
      choices: [
        { text: 'Charge the war band from behind!', if: { counter: { key: 'defense', gte: 2 } }, goto: 'a2_village_fight' },
        { text: 'Plunge into the burning streets!', if: { counter: { key: 'defense', lt: 2 } }, goto: 'a2_village_fight_hard' },
      ],
    },
    {
      id: 'a2_village_fight', scene: 'scene_emberhollow',
      text: ['You hit the war band like a hammer hits an anvil, and the defenders on the wall roar and come down to meet you.'],
      combat: { enemies: ['orc', 'orc', 'goblin'], win: 'a2_end_victory', lose: 'a2_end_burns' },
    },
    {
      id: 'a2_village_fight_hard', scene: 'scene_emberhollow',
      text: ['Smoke, screaming, the crack of burning beams. Goblins dance in the firelight around their boss.'],
      combat: { enemies: ['orc', 'orc', 'goblinboss', 'goblin'], win: 'a2_end_burns', lose: 'a2_captured' },
    },
    {
      id: 'a2_captured', scene: 'scene_grimfang', title: 'Ending: Chains of Grimfang',
      ending: { id: 'chains', title: 'Chains of Grimfang', tone: 'defeat' },
      text: ['You wake in the pens you came to empty, in chains of your own. Above, the war-drums are beating. Through the bars you watch the torches march north toward Emberhollow, and there is nothing, nothing at all, you can do.'],
      onEnter: [{ world: { key: 'emberhollow', val: 'burned' } }, { world: { key: 'grimfang', val: 'rampant' } }],
    },
    {
      id: 'a2_end_peace', scene: 'scene_grimfang', title: 'Ending: The Broken Claw',
      ending: { id: 'peace', title: 'The Broken Claw', tone: 'triumph' },
      text: [
        'The hall is silent. Then an old goblin near the back drops his spear. Then another. Then an orc captain with a grey braid unbuckles her axe and lays it at your feet. "Skarn kept our children in pens," she says. "We were afraid of him. We are not afraid now."',
        'Skarn Redclaw, abandoned, walks out the gate alone and into the wastes. The war band never marches. Emberhollow wakes the next morning to find nothing on fire at all.',
      ],
      variants: [
        { if: { inParty: 'gorrash' }, text: 'Within the month the clans name Gorrash their speaker. She sends Emberhollow a cartload of iron ore and a note in careful, enormous letters: SHIELD-KIN.' },
        { if: { inParty: 'caddoc' }, text: 'Sir Caddoc rides home beside you, laughing at something Borin said. People at the Griffin say they haven\'t heard him laugh in twelve years.' },
      ],
      onEnter: [{ world: { key: 'grimfang', val: 'peace' } }, { world: { key: 'emberhollow', val: 'safe' } }, { xp: 500 }, { gold: 150 }, { attitude: { npc: 'villagers', n: 3 } }, { consequence: 'The Grimfang clans laid down their arms without a war.' }],
    },
    {
      id: 'a2_end_victory', scene: 'scene_emberhollow', title: 'Ending: Banners Over Emberhollow',
      ending: { id: 'victory', title: 'Banners Over Emberhollow', tone: 'good' },
      text: [
        'They ring the bells all morning. Every bell in Emberhollow, and a few pots. Grimfang is broken, the red banners are burning in the square (on purpose, this time), and every house is still standing.',
        'Hallam pays your bounty in front of the whole guild and then, to everyone\'s astonishment, hugs you.',
      ],
      variants: [
        { if: { flag: 'sigil_recovered' }, text: 'Borin mounts his father\'s sigil above the forge door, where it belongs.' },
        { if: { flag: 'caddoc_honored' }, text: 'Hallam\'s daughter finds Sir Caddoc in the square and says "thank you" for something that happened twelve years ago. He has to sit down.' },
        { if: { flag: 'skarn_spared' }, text: 'Skarn Redclaw is last seen walking east into the wastes, alone, without his crown.' },
      ],
      onEnter: [{ world: { key: 'grimfang', val: 'broken' } }, { world: { key: 'emberhollow', val: 'safe' } }, { xp: 300 }, { gold: 150 }, { attitude: { npc: 'villagers', n: 2 } }, { consequence: 'Emberhollow stood. Grimfang fell.' }],
    },
    {
      id: 'a2_end_burns', scene: 'scene_emberhollow', title: 'Ending: Emberhollow Burns',
      ending: { id: 'burns', title: 'Emberhollow Burns', tone: 'bitter' },
      text: [
        'By sunrise the raiders are dead or fled, and Skarn\'s horde is finished. But the east quarter of Emberhollow is gone: twenty houses, the old chapel, and the baker\'s with the blue door. Nobody died, this time. Everything else did.',
        'The village will rebuild. Villages do. But for years, when people say "the Red Claw", they will mean the night the east quarter burned.',
      ],
      variants: [{ if: { counter: { key: 'prep', lt: 2 } }, text: 'You can\'t stop wondering what another day of preparation might have saved.' }],
      onEnter: [{ world: { key: 'grimfang', val: 'broken' } }, { world: { key: 'emberhollow', val: 'burned' } }, { xp: 250 }, { gold: 75 }, { consequence: "Emberhollow's east quarter burned in the Red Claw raid." }],
    },
    {
      id: 'a2_end_warchief', scene: 'scene_grimfang', title: 'Ending: The New Warchief',
      ending: { id: 'warchief', title: 'The New Warchief', tone: 'dark' },
      text: [
        'The iron claws bite your scalp. For a moment, nothing. Then the clans of Grimfang raise their axes and roar your name, because that is the law here: strength rules, and you are strong.',
        'You call back the war band. Emberhollow is spared, because you say so. Everyone knows it is spared because you say so. The next time you walk into the Gilded Griffin, the room goes very quiet.',
      ],
      onEnter: [{ world: { key: 'grimfang', val: 'yours' } }, { world: { key: 'emberhollow', val: 'fearful' } }, { xp: 300 }, { gold: 300 }, { attitude: { npc: 'villagers', n: -3 } }, { consequence: 'You became Warchief of Grimfang Hold.' }],
    },
  ],
};
