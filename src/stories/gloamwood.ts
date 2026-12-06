import type { Adventure } from '../engine/types';

// Adventure 1 — original story set in the user's Thalorin setting (Emberhollow, the Gloamwood).
export const gloamwood: Adventure = {
  id: 'gloamwood',
  title: 'The Hunger in the Gloamwood',
  blurb: 'Briars strangle the farms, the wolves weep green tears, and a boy is missing. Something under the Hollow Heart is hungry.',
  cover: 'scene_gloamwood',
  minLevel: 1,
  levelHint: 'Lv 1–3',
  start: 'a1_start',
  nodes: [
    {
      id: 'a1_start', scene: 'scene_guild', title: 'The Gilded Griffin',
      text: [
        'Rain ticks on the leaded windows of the Gilded Griffin. Guildmistress Hallam Brisk, grey braid and ink-stained fingers, pins a fresh notice to the quest board and stabs it with a dagger for emphasis.',
        '"Fifty gold to whoever stops the Gloamwood hunger. Briars are crawling into Goldenreach. The wolves have gone strange. And Posy Merriweather\'s nephew walked into the trees yesterday and didn\'t walk out."',
        'Every head in the room turns toward the door. Then, one by one, toward you.',
      ],
      variants: [
        { if: { bg: ['hearthborn'] }, text: '"You\'re the Goldenreach kid, aren\'t you?" Hallam adds, softer. "Your mum\'s cabbage rows are under thorns too."' },
        { if: { bg: ['starfarer'] }, text: 'Someone mutters about Starfall Meadow. "The stars came down again," says another, and they mean you.' },
        { if: { bg: ['soldier'] }, text: 'Hallam eyes your old scars. "Good. Somebody who doesn\'t faint at teeth."' },
      ],
      choices: [
        { text: 'Ask Hallam what she isn\'t saying.', check: { skill: 'insight', dc: 12, success: 'a1_hallam_truth', fail: 'a1_hallam_shrug' } },
        { text: 'Take the notice and head into the village.', goto: 'a1_crossroads' },
      ],
    },
    {
      id: 'a1_hallam_truth', scene: 'scene_guild',
      text: [
        'Hallam\'s jaw works. Then she leans close. "My grandmother bargained with something under the Hollow Heart, once. Called it Mother Thornskin. Got her heart\'s wish."',
        '"Cost her the memory of her own wedding day. She used to cry at weddings and never knew why." Hallam straightens. "If it\'s woken, don\'t make deals. Don\'t eat anything. And don\'t give it your name."',
      ],
      onEnter: [{ set: 'knows_hag' }, { xp: 25 }, { attitude: { npc: 'hallam', n: 1 } }],
      next: 'a1_crossroads',
    },
    {
      id: 'a1_hallam_shrug', scene: 'scene_guild',
      text: ['Hallam taps the notice. "Fifty gold. Ask the forest, not me." She is lying, or scared, or both. Either way, she\'s done talking.'],
      next: 'a1_crossroads',
    },
    {
      id: 'a1_crossroads', scene: 'scene_emberhollow', title: 'Emberhollow Square',
      text: [
        'The market square steams in the evening drizzle. Smoke curls from Merriweather\'s Spit & Stew. Beyond the rooftops, Mount Drakenspire breathes its thin grey plume, and to the west the Gloamwood waits like a held breath.',
      ],
      variants: [
        { if: { inParty: 'posy' }, text: 'Posy marches beside you, frying pan holstered like a sword.' },
        { if: { flag: 'visited_farm' }, text: 'Your boots are still muddy from Goldenreach.' },
      ],
      choices: [
        { text: 'Visit Merriweather\'s stall. Posy is the missing boy\'s aunt.', if: { notFlag: 'visited_market' }, goto: 'a1_market' },
        { text: 'Walk out to Goldenreach Farms to see the briars.', if: { notFlag: 'visited_farm' }, goto: 'a1_farm' },
        { text: 'Stop by Tobbin\'s Provisions.', goto: 'a1_shop' },
        { text: 'Set out for the Gloamwood.', goto: 'a1_edge' },
      ],
    },
    {
      id: 'a1_market', scene: 'scene_emberhollow', title: "Merriweather's Spit & Stew",
      text: [
        'Posy Merriweather is stirring a pot that no longer needs stirring. Her eyes are red. When she sees the guild notice in your hand she drops the ladle.',
        '"Tam. He\'s ten. He said he saw a glowing deer at the edge of the trees and he went to pet it, because of course he did." She grips your sleeve. "You\'re going in there? Bring him back. Please."',
      ],
      onEnter: [{ set: 'visited_market' }],
      choices: [
        { text: '"Come with me. Tam will need a face he knows."', effects: [{ set: 'promised_tam' }, { join: 'posy' }, { approve: { id: 'posy', n: 2 } }], goto: 'a1_market_after' },
        { text: '"I\'ll find him. Stay here where it\'s safe."', effects: [{ set: 'promised_tam' }, { approve: { id: 'posy', n: 1 } }, { attitude: { npc: 'villagers', n: 1 } }], goto: 'a1_market_after' },
        { text: 'Ask about the glowing deer.', if: { notFlag: 'asked_deer' }, effects: [{ set: 'asked_deer' }], check: { skill: 'nature', dc: 11, success: 'a1_deer_truth', fail: 'a1_market' } },
        { text: '"Fifty gold is fifty gold. I\'ll see what I find."', effects: [{ approve: { id: 'posy', n: -1 } }], goto: 'a1_crossroads' },
      ],
    },
    {
      id: 'a1_deer_truth', scene: 'scene_emberhollow',
      text: ['No deer glows. Not a real one. You remember the old stories: a lure, a light shaped like something lovely, and a hungry thing on the other end of it. Posy goes pale as flour.'],
      onEnter: [{ set: 'knows_lure' }, { xp: 25 }],
      next: 'a1_market',
    },
    {
      id: 'a1_market_after', scene: 'scene_emberhollow',
      text: ['Posy presses a cloth bundle into your hands: still-warm bread and a stoppered red vial. "Healing draught. My own recipe. Tastes like burnt cherries. Drink it anyway."'],
      variants: [{ if: { inParty: 'posy' }, text: 'Then she unhooks her biggest cast-iron pan from the stall. "Right. Let\'s go get my boy."' }],
      onEnter: [{ item: 'potion' }, { item: 'rations' }],
      next: 'a1_crossroads',
    },
    {
      id: 'a1_shop', scene: 'scene_emberhollow', title: "Tobbin's Provisions",
      text: [
        'Tobbin\'s Provisions smells of cheese, lamp oil, and dust. Maren Tobbin, soot on her cheek and a crate on her hip, sizes you up in one glance. "Gloamwood job? You\'ll want potions. Everyone wants potions after."',
      ],
      choices: [
        { text: 'Buy a Potion of Healing (15 gold).', if: { gold: 15 }, lockedHint: 'Not enough gold', effects: [{ gold: -15 }, { item: 'potion' }], goto: 'a1_shop' },
        { text: "Buy Alchemist's Fire (10 gold).", if: { gold: 10 }, lockedHint: 'Not enough gold', effects: [{ gold: -10 }, { item: 'alchemistfire' }], goto: 'a1_shop' },
        { text: 'Buy a torch and rope (2 gold).', if: { all: [{ gold: 2 }, { notItem: 'rope' }] }, effects: [{ gold: -2 }, { item: 'torch' }, { item: 'rope' }], goto: 'a1_shop' },
        { text: 'Haggle. You\'re doing this for Tam, after all.', if: { notFlag: 'haggled' }, effects: [{ set: 'haggled' }], check: { skill: 'persuasion', dc: 13, adv: { flag: 'promised_tam' }, advNote: 'Maren knows Tam', success: 'a1_shop_haggle', fail: 'a1_shop_nohaggle' } },
        { text: 'Head back out.', goto: 'a1_crossroads' },
      ],
    },
    {
      id: 'a1_shop_haggle', scene: 'scene_emberhollow',
      text: ['Maren sighs and slides a potion across the counter. "For Tam. Not for you. Don\'t get used to it."'],
      onEnter: [{ item: 'potion' }, { attitude: { npc: 'villagers', n: 1 } }],
      next: 'a1_shop',
    },
    {
      id: 'a1_shop_nohaggle', scene: 'scene_emberhollow',
      text: ['Maren laughs so hard she has to put the crate down. "That was adorable. Prices stay where they are."'],
      next: 'a1_shop',
    },
    {
      id: 'a1_farm', scene: 'scene_emberhollow', title: 'Goldenreach Farms',
      text: [
        'The briars have swallowed half of Goldenreach. Thorns as thick as your arm coil around the red barn and squeeze until the beams groan. Farmer Odo Gale stands in his cabbage rows with a pitchfork, glaring at a hedge that is glaring back.',
        'Little stick-figures skitter in the hedge. Twig blights, bundles of thorn walking on root-legs, rattling like dry laughter.',
      ],
      onEnter: [{ set: 'visited_farm' }],
      choices: [
        { text: 'Fight the twig blights.', goto: 'a1_farm_fight' },
        { text: 'Burn the briars back.', if: { any: [{ item: 'torch' }, { item: 'alchemistfire' }, { cls: ['wizard'] }, { race: ['dragonborn'] }] }, lockedHint: 'Needs a torch, fire magic, or dragon breath', effects: [{ set: 'burned_briars' }, { approve: { id: 'sela', n: -2 } }, { attitude: { npc: 'odo', n: 1 } }, { consequence: 'You burned the briars at Goldenreach. The smoke drifted into the Gloamwood.' }], goto: 'a1_farm_burned' },
        { text: 'Study the briars before touching anything.', check: { skill: 'nature', dc: 12, adv: { flag: 'knows_hag' }, advNote: "Hallam's warning", success: 'a1_farm_study', fail: 'a1_farm_fight' } },
      ],
    },
    {
      id: 'a1_farm_fight', scene: 'scene_emberhollow',
      text: ['The blights pour out of the hedge, clacking, all knees and thorns.'],
      combat: { enemies: ['twigblight', 'twigblight', 'twigblight'], win: 'a1_farm_saved', lose: 'a1_farm_rescued' },
    },
    {
      id: 'a1_farm_rescued', scene: 'scene_emberhollow',
      text: ['You go down under a pile of thorns. Odo wades in, pitchfork swinging, and drags you out by your collar. "Not on my cabbages, you don\'t." The blights scatter when the village bell rings.'],
      next: 'a1_farm_saved',
    },
    {
      id: 'a1_farm_burned', scene: 'scene_emberhollow',
      text: [
        'The briars catch with a sound like a scream. Not like a scream. An actual scream, thin and far away, as if the hedge has a throat somewhere deep in the Gloamwood.',
        'The barn is saved. Odo whoops. But the smoke drifts west into the trees, and something out there howls.',
      ],
      next: 'a1_farm_saved',
    },
    {
      id: 'a1_farm_study', scene: 'scene_emberhollow',
      text: ['Knotted into the thorns you find a sigil: three hooks and a spiral, drawn in sap. The briars aren\'t growing at random. They\'re pulling. Feeding something deep in the forest. A hag\'s mark, and you\'ve read enough to know what that means.', 'You trace the knot backward and the twig blights, robbed of their tether, fall apart into kindling.'],
      onEnter: [{ set: 'knows_hag' }, { set: 'knows_crown' }, { xp: 75 }],
      next: 'a1_farm_saved',
    },
    {
      id: 'a1_farm_saved', scene: 'scene_emberhollow',
      text: ['Odo shakes your hand like he\'s working a pump. Then he pries a rusty horseshoe from his barn door. "Cold iron. My granny swore hags can\'t abide it. Take it. Barn\'s got seven more."'],
      onEnter: [{ item: 'coldiron' }, { xp: 50 }, { attitude: { npc: 'odo', n: 1 } }],
      next: 'a1_crossroads',
    },
    {
      id: 'a1_edge', scene: 'scene_gloamwood', title: 'The Edge of the Gloamwood',
      text: [
        'The Gloamwood begins all at once: one step you\'re in the meadow, the next the oaks close over you like a cathedral roof. Pale blue mushrooms glow along the roots. Mist hangs at knee height.',
        'Three jelly slimes, emerald, aqua and amber, wobble in the middle of the trail. They have little dot eyes. They are also, unmistakably, digesting a boot.',
      ],
      banter: [{ who: 'posy', text: 'Oh, they\'re sweet! ...They\'re eating a boot. Why are they eating a boot.' }],
      choices: [
        { text: 'Sneak around them.', check: { skill: 'stealth', dc: 12, success: 'a1_trail', fail: 'a1_slime_fight' } },
        { text: 'Let Posy feed them a ladle of stew.', if: { inParty: 'posy' }, clever: true, effects: [{ set: 'slime_friends' }, { approve: { id: 'posy', n: 1 } }], goto: 'a1_slime_friends' },
        { text: 'Toss them your rations.', if: { all: [{ item: 'rations' }, { notInParty: 'posy' }] }, clever: true, effects: [{ removeItem: 'rations' }, { set: 'slime_friends' }], goto: 'a1_slime_friends' },
        { text: 'Clear the path by force.', goto: 'a1_slime_fight' },
      ],
    },
    {
      id: 'a1_slime_fight', scene: 'scene_gloamwood',
      text: ['The slimes pull themselves up to full height (about knee-high) and charge, bubbling with fury.'],
      combat: { enemies: ['slime', 'slime'], win: 'a1_trail', lose: 'a1_ko_edge', flee: 'a1_trail', fleeDc: 10 },
    },
    {
      id: 'a1_ko_edge', scene: 'scene_gloamwood',
      text: ['You wake hours later, sticky, bruised, and missing a sock. The slimes are gone. So is a little of your dignity.'],
      onEnter: [{ heal: 4 }],
      next: 'a1_trail',
    },
    {
      id: 'a1_slime_friends', scene: 'scene_gloamwood',
      text: ['The slimes quiver with delight, slurp the offering, and go a happier shade. Then they ooze off the trail, and the amber one waits, bobbing, beside a gap in the ferns you would never have noticed. A path. They\'re showing you a path.'],
      onEnter: [{ set: 'slime_path' }, { xp: 50 }],
      next: 'a1_trail',
    },
    {
      id: 'a1_trail', scene: 'scene_gloamwood', title: 'The Forked Trail',
      text: [
        'Deeper in, the trail splits three ways. To the north, wolves are howling, and the sound is wrong, almost sobbing. To the east, small lantern-lights bob between the trees and a child\'s laugh drifts on the mist. On an oak beside you, someone has carved a fresh mark: an arrow and a leaf.',
      ],
      choices: [
        { text: 'Follow the howling north.', goto: 'a1_wolves' },
        { text: 'Follow the lanterns and the laughter east.', goto: 'a1_lanterns' },
        { text: 'Follow the carved ranger\'s mark.', check: { skill: 'survival', dc: 12, adv: { any: [{ cls: ['ranger'] }, { flag: 'slime_path' }] }, advNote: 'You know the signs', success: 'a1_sela', fail: 'a1_lost_trail' } },
      ],
    },
    {
      id: 'a1_lost_trail', scene: 'scene_gloamwood',
      text: ['The marks loop, double back, and vanish. A briar snare snaps around your ankle and drags you through a bramble before you hack free. When you limp out, you hear the wolves very close.'],
      onEnter: [{ damage: '1d4' }],
      next: 'a1_wolves',
    },
    {
      id: 'a1_wolves', scene: 'scene_gloamwood', title: 'The Weeping Pack',
      text: [
        'Four grey wolves step out of the mist and circle you. Their eyes glow the sick green of rotten moss, and wet green tears streak their muzzles. Each wears a collar of living briar that has dug into its fur.',
        'They don\'t growl. They whimper. And then they lower their heads to charge.',
      ],
      banter: [{ who: 'posy', text: 'Oh, the poor things... they\'re being made to do this.' }],
      choices: [
        { text: 'Kneel, lower your weapon, and calm them.', check: { skill: 'animal', dc: 14, adv: { any: [{ cls: ['ranger'] }, { race: ['elf'] }, { inParty: 'sela' }] }, advNote: 'You speak the wild\'s language', success: 'a1_wolves_calm', fail: 'a1_wolf_fight' } },
        { text: 'Cut the briar collars with the cold-iron horseshoe.', if: { item: 'coldiron' }, lockedHint: 'Something hags fear might break those collars', clever: true, check: { skill: 'sleight', dc: 11, success: 'a1_wolves_calm', fail: 'a1_wolf_fight' } },
        { text: 'Roar. Make yourself the scariest thing in this forest.', check: { skill: 'intimidation', dc: 13, success: 'a1_wolves_flee', fail: 'a1_wolf_fight' } },
        { text: 'Draw steel and fight.', goto: 'a1_wolf_fight' },
      ],
    },
    {
      id: 'a1_wolf_fight', scene: 'scene_gloamwood',
      text: ['The pack lunges as one.'],
      combat: { enemies: ['wolf', 'wolf'], win: 'a1_wolf_after', lose: 'a1_ko_wolves', flee: 'a1_lanterns', fleeDc: 13 },
    },
    {
      id: 'a1_wolves_calm', scene: 'scene_gloamwood',
      text: [
        'The briar collars snap and wither. The green fades from the wolves\' eyes like a fever breaking. The largest, a scarred she-wolf, presses her forehead to your hand. Then she trots away and looks back, waiting.',
        'She leads you to a den under an oak. Inside, snagged on a root, is a blue knitted scarf, small enough for a child.',
      ],
      onEnter: [{ set: 'wolves_spared' }, { xp: 100 }, { item: 'tamscarf' }, { approve: { id: 'sela', n: 2 } }, { approve: { id: 'posy', n: 1 }, if: { inParty: 'posy' } }, { consequence: 'You freed the Gloamwood wolves from the hag\'s collars.' }],
      next: 'a1_sela',
    },
    {
      id: 'a1_wolves_flee', scene: 'scene_gloamwood',
      text: ['Your roar shakes leaves from the branches. The wolves scatter, yelping, collars and all. Where they stood, trampled in the mud, is a small blue knitted scarf.'],
      onEnter: [{ xp: 50 }, { item: 'tamscarf' }],
      next: 'a1_sela',
    },
    {
      id: 'a1_wolf_after', scene: 'scene_gloamwood',
      text: ['The last wolf falls. As it dies, its briar collar shrivels to black dust and its eyes go plain amber again, as if it had been somewhere else and only just come home. Nearby, snagged on a root, is a small blue scarf.'],
      onEnter: [{ item: 'tamscarf' }, { approve: { id: 'sela', n: -1 } }, { set: 'wolves_killed' }, { consequence: 'You killed the bewitched wolves of the Gloamwood.' }],
      banter: [{ who: 'posy', text: '...That\'s Tam\'s scarf. I knitted that. Oh, gods.' }],
      next: 'a1_sela',
    },
    {
      id: 'a1_ko_wolves', scene: 'scene_gloamwood',
      text: ['Teeth, mud, darkness. You wake to the smell of crushed ferns and an arrow-point hovering an inch from your eye.'],
      onEnter: [{ heal: 3 }, { item: 'tamscarf' }],
      next: 'a1_sela',
    },
    {
      id: 'a1_lanterns', scene: 'scene_gloamwood', title: 'The Lantern Lights',
      text: [
        'The lights bob just out of reach, always one more tree ahead. The laughter turns into a voice: "Help! Help me, it\'s dark, I want Aunt Posy!" It sounds like a boy. It sounds exactly like a boy. A little too exactly.',
      ],
      banter: [{ who: 'posy', text: 'TAM! Tam, I\'m coming. Wait, wait. Tam doesn\'t say "Aunt Posy". He calls me Pozzy.' }],
      choices: [
        { text: 'Listen closely. Is this real?', check: { skill: 'insight', dc: 13, adv: { any: [{ flag: 'knows_lure' }, { flag: 'knows_hag' }, { inParty: 'posy' }] }, advNote: 'You know it\'s a lure', success: 'a1_lantern_truth', fail: 'a1_spider_pit' } },
        { text: 'Throw light at the nearest lantern.', if: { any: [{ item: 'torch' }, { item: 'alchemistfire' }, { cls: ['wizard', 'cleric'] }] }, lockedHint: 'Needs a torch or light magic', clever: true, goto: 'a1_lantern_truth' },
        { text: 'Run toward the voice!', goto: 'a1_spider_pit' },
      ],
    },
    {
      id: 'a1_spider_pit', scene: 'scene_gloamwood',
      text: ['The ground gives way. You slide down a funnel of silk into a pit lined with bones and old lanterns. Above you, something big and hairy unfolds its legs from the dark.'],
      combat: { enemies: ['spider'], win: 'a1_peddler', lose: 'a1_ko_spider' },
    },
    {
      id: 'a1_ko_spider', scene: 'scene_gloamwood',
      text: ['Venom fogs your sight. The last thing you see is an arrow punching through the spider\'s eye, and someone dragging you up a rope.'],
      onEnter: [{ heal: 3 }],
      next: 'a1_sela',
    },
    {
      id: 'a1_peddler', scene: 'scene_gloamwood',
      text: [
        'One of the silk cocoons in the pit is moving. You cut it open and a thin man in a patched coat gasps out of it. "Thank you, thank you. I\'m... I\'m..." His face crumples. "I don\'t know my name. I gave it to her for a lantern that would lead me home."',
        '"The hag. Mother Thornskin. She\'s put a crown of briars on the forest\'s heart, the dryad Ysolde. Starving her, feeding on her. That\'s why the whole Gloamwood\'s gone hungry." He fumbles a potion from his pack. "Here. Cold iron cuts her briars. I heard her complain of it."',
      ],
      onEnter: [{ set: 'knows_crown' }, { item: 'potion' }, { xp: 75 }, { attitude: { npc: 'villagers', n: 1 } }, { consequence: 'You rescued a nameless peddler from the spider pit.' }],
      next: 'a1_sela',
    },
    {
      id: 'a1_lantern_truth', scene: 'scene_gloamwood',
      text: [
        'The lights flinch. Under the glow you see what\'s holding them: twig blights, each cradling a glowing mushroom, puppeted on threads of briar. The voice was never a boy. It was a recording of one, played back by a forest that\'s learned to lie.',
        'The briar-threads all run the same way, deeper in. Toward the Hollow Heart.',
      ],
      onEnter: [{ set: 'knows_path' }, { set: 'knows_lure' }, { xp: 75 }],
      next: 'a1_sela',
    },
    {
      id: 'a1_sela', scene: 'scene_gloamwood', title: 'The Warden',
      text: [
        'An arrow thunks into the oak an inch from your ear. A woman steps from the mist with a second arrow already drawn: an elf in a moss-green cloak, eyes like cold rain. "Sela Windmere. Warden of this wood. Talk."',
        'When you do, she lowers the bow, but only a little. "The heart of the Gloamwood is a dryad named Ysolde. Mother Thornskin has crowned her with briars and is draining her. The forest feeds the hag, the hag feeds on the forest, and your boy is in a cage at the Hollow Heart. Payment, she\'d call it."',
      ],
      variants: [
        { if: { flag: 'burned_briars' }, text: 'Her nostrils flare. "I smelled the smoke from Goldenreach. That was you. Ysolde felt every leaf of it."' },
        { if: { flag: 'wolves_killed' }, text: '"And the wolves." Her voice is flat. "They were mine to save."' },
        { if: { flag: 'wolves_spared' }, text: 'She glances at the wolf hair on your sleeves. "You spared my wolves." A pause. "...Thank you."' },
        { if: { cls: ['ranger'] }, text: 'She notices your bow, your boots, the way you stand. "Ranger. Good. Maybe you won\'t step on everything."' },
      ],
      choices: [
        { text: '"Walk with us, Sela. We want the same thing."', if: { approval: { id: 'sela', gte: -1 } }, lockedHint: 'Sela doesn\'t trust you enough', effects: [{ join: 'sela' }], goto: 'a1_camp' },
        { text: '"I made mistakes. Let me fix them, with you."', if: { approval: { id: 'sela', lte: -2 } }, check: { skill: 'persuasion', dc: 14, adv: { flag: 'wolves_spared' }, advNote: 'You spared her wolves', success: 'a1_sela_won', fail: 'a1_sela_cold' } },
        { text: 'Lie: "Goblins set that fire, not me."', if: { flag: 'burned_briars' }, check: { skill: 'deception', dc: 13, success: 'a1_sela_lied', fail: 'a1_sela_cold' } },
        { text: '"We\'ll manage without you."', goto: 'a1_camp' },
      ],
    },
    {
      id: 'a1_sela_won', scene: 'scene_gloamwood',
      text: ['Sela studies you for a long, uncomfortable time. "Fine. Prove it." She slings her bow and falls in beside you.'],
      onEnter: [{ approve: { id: 'sela', n: 3 } }, { join: 'sela' }],
      next: 'a1_camp',
    },
    {
      id: 'a1_sela_lied', scene: 'scene_gloamwood',
      text: ['"Goblins," Sela repeats. She doesn\'t look convinced, but she wants to be. "Then we\'ll find them after." She falls in beside you, and you carry the lie like a stone in your pack.'],
      onEnter: [{ set: 'lied_to_sela' }, { approve: { id: 'sela', n: 3 } }, { join: 'sela' }, { consequence: 'You lied to Sela about the fire.' }],
      next: 'a1_camp',
    },
    {
      id: 'a1_sela_cold', scene: 'scene_gloamwood',
      text: ['"No." Sela melts back into the mist. You have the uncomfortable feeling she\'s still watching. Probably along an arrow.'],
      onEnter: [{ set: 'sela_shadow' }],
      next: 'a1_camp',
    },
    {
      id: 'a1_camp', scene: 'scene_gloamwood', title: 'Camp Among the Roots',
      text: ['Night falls fast in the Gloamwood. You make camp in the hollow of a fallen oak and risk a small fire. The mushrooms glow brighter in the dark, and something far off keeps humming the same three notes.'],
      onEnter: [{ rest: 'short' }],
      banter: [
        { who: 'posy', text: 'Eat. No, more than that. You can\'t fight a hag on half a bowl.' },
        { who: 'sela', if: { inParty: 'posy' }, text: '...This stew is good. Don\'t tell anyone I said that.' },
      ],
      choices: [
        { text: 'Sit with Posy.', if: { all: [{ inParty: 'posy' }, { notFlag: 'talked_posy' }] }, effects: [{ set: 'talked_posy' }], goto: 'a1_camp_posy' },
        { text: 'Sit with Sela.', if: { all: [{ inParty: 'sela' }, { notFlag: 'talked_sela' }] }, effects: [{ set: 'talked_sela' }], goto: 'a1_camp_sela' },
        { text: 'Take the first watch.', check: { skill: 'perception', dc: 12, adv: { inParty: 'sela' }, advNote: 'Sela keeps watch with you', success: 'a1_watch_spy', fail: 'a1_ambush' } },
        { text: 'Get some sleep.', goto: 'a1_bridge' },
      ],
    },
    {
      id: 'a1_camp_posy', scene: 'scene_gloamwood',
      text: ['Posy talks to the fire, not to you. "His mum and dad went in the river fever two winters back. I was meant to watch him. I was making pie." She laughs wetly. "If we lose him, I\'ll have lost everything twice."'],
      choices: [
        { text: 'Put an arm around her and just listen.', effects: [{ approve: { id: 'posy', n: 1 } }], goto: 'a1_camp' },
        { text: '"We bring him home. That\'s a vow."', effects: [{ approve: { id: 'posy', n: 2 } }, { set: 'posy_vow' }], goto: 'a1_camp' },
        { text: '"Pie is a reasonable thing to be making."', effects: [{ approve: { id: 'posy', n: 1 } }], goto: 'a1_camp' },
      ],
    },
    {
      id: 'a1_camp_sela', scene: 'scene_gloamwood',
      text: ['Sela sharpens arrowheads that are already sharp. "Ysolde was a sapling when I was a girl. I sang to her. She sang back." She pauses. "I can hear her now. She isn\'t singing. If it comes to it, I\'d trade myself for her."'],
      choices: [
        { text: '"No trades. We free her. I promise."', effects: [{ set: 'promise_ysolde' }, { approve: { id: 'sela', n: 2 } }], goto: 'a1_camp' },
        { text: '"The boy comes first. Then the dryad."', effects: [{ approve: { id: 'sela', n: -1 } }, { approve: { id: 'posy', n: 1 } }], goto: 'a1_camp' },
        { text: 'Ask her to sing the song now.', effects: [{ approve: { id: 'sela', n: 1 } }], goto: 'a1_camp' },
      ],
    },
    {
      id: 'a1_watch_spy', scene: 'scene_gloamwood',
      text: ['Past midnight you spot it: a crow on a low branch with eyes like green glass, watching the camp without blinking. You move before it does. It bursts into a puff of dry leaves, and its master is now blind to your coming.'],
      onEnter: [{ set: 'spy_caught' }, { xp: 50 }],
      next: 'a1_bridge',
    },
    {
      id: 'a1_ambush', scene: 'scene_gloamwood',
      text: ['You hear the clicking too late. Twig blights boil out of the dark, thorns first.'],
      combat: { enemies: ['twigblight', 'twigblight', 'twigblight', 'twigblight'], win: 'a1_bridge', lose: 'a1_ko_camp' },
    },
    {
      id: 'a1_ko_camp', scene: 'scene_gloamwood',
      text: ['Scratched and bleeding, you wake at dawn to find the blights gone, and your fire stamped out in a neat spiral. A message. She knows you\'re coming.'],
      onEnter: [{ heal: 4 }],
      next: 'a1_bridge',
    },
    {
      id: 'a1_bridge', scene: 'scene_gloamwood', title: 'The Gloam Cut',
      text: ['The path ends at a ravine so deep the mist pools in it like milk. A rope bridge sags across it, half its planks rotted through. On the other side, the trees are black and the air smells of rot and honey.'],
      choices: [
        { text: 'Cross carefully, plank by plank.', check: { skill: 'acrobatics', dc: 12, success: 'a1_approach', fail: 'a1_bridge_fall' } },
        { text: 'Ask Sela for another way.', if: { inParty: 'sela' }, effects: [{ approve: { id: 'sela', n: 1 } }], goto: 'a1_sela_path' },
        { text: 'Follow the amber slime\'s secret path.', if: { flag: 'slime_path' }, clever: true, goto: 'a1_approach' },
        { text: 'Tie off your rope as a safety line first.', if: { item: 'rope' }, lockedHint: 'Needs rope', goto: 'a1_approach' },
      ],
    },
    {
      id: 'a1_sela_path', scene: 'scene_gloamwood',
      text: ['Sela leads you a hundred paces down the ravine to an ancient fallen oak spanning it like a bridge, moss-soft and solid. "Ysolde grew this one for me. A long time ago."'],
      next: 'a1_approach',
    },
    {
      id: 'a1_bridge_fall', scene: 'scene_gloamwood',
      text: ['A plank snaps. You drop, grab a rope, swing into the cliff face hard enough to see stars, and haul yourself up the far side, swearing in at least two languages.'],
      onEnter: [{ damage: '1d6' }],
      next: 'a1_approach',
    },
    {
      id: 'a1_approach', scene: 'scene_hollowheart', title: 'The Hollow Heart',
      // a quiet, clever route can arrive with almost no XP; make sure the boss is fightable
      onEnter: [{ minLevel: 2 }],
      text: [
        'The Hollow Heart is a sunken clearing around a colossal dead oak strangled in black briars. A crooked hut is built into its roots, hung with bone charms and green lanterns. Bound to the trunk by a crown of thorns is a woman of bark and leaf: Ysolde, the dryad, eyes closed, sap weeping from her brow.',
        'Over the black pool hangs a cage of thorns. Inside, a freckled boy clutches the bars. Tam. And by a cauldron, humming the same three notes, stoops Mother Thornskin: moss-green skin, twig-tangled hair, and a smile with too many corners.',
      ],
      variants: [
        { if: { flag: 'spy_caught' }, text: 'She hasn\'t seen you. Her spy never came home.' },
        { if: { notFlag: 'spy_caught' }, text: 'Without looking up she croons: "Come out, little candles. I\'ve laid the table."' },
      ],
      banter: [
        { who: 'posy', text: '(whispering) That\'s him. That\'s my Tam. Nobody do anything stupid. Unless it works.' },
        { who: 'sela', text: '(barely a breath) Ysolde...' },
      ],
      choices: [
        { text: 'Sneak to the cage and free Tam.', check: { skill: 'stealth', dc: 13, adv: { flag: 'spy_caught' }, advNote: 'The hag is blind to you', success: 'a1_free_tam', fail: 'a1_confront', failEffects: [{ set: 'hag_alerted' }] } },
        { text: 'Creep to Ysolde and cut her briar crown with cold iron.', if: { item: 'coldiron' }, lockedHint: 'You need something hags fear', check: { skill: 'stealth', dc: 12, adv: { flag: 'spy_caught' }, advNote: 'The hag is blind to you', success: 'a1_crown', fail: 'a1_confront' } },
        { text: 'Step into the open and parley.', goto: 'a1_parley' },
        { text: 'Charge!', goto: 'a1_confront' },
      ],
    },
    {
      id: 'a1_free_tam', scene: 'scene_hollowheart',
      text: ['You reach the cage on silent feet and pry the thorns apart. Tam tumbles into your arms, all elbows and tears. "I knew someone would come. Aunt Pozzy always says someone comes."', 'Behind you, the humming stops.'],
      onEnter: [{ set: 'tam_saved' }, { xp: 100 }, { approve: { id: 'posy', n: 2 } }, { consequence: 'You freed Tam from the thorn cage.' }],
      banter: [{ who: 'posy', text: 'TAM! Oh, my darling. Get behind me. Get behind the pan.' }],
      choices: [
        { text: 'Send Tam running for the bridge and turn to face her.', goto: 'a1_confront' },
        { text: 'While she\'s distracted, cut Ysolde\'s crown too.', if: { item: 'coldiron' }, lockedHint: 'You need cold iron', check: { skill: 'acrobatics', dc: 13, success: 'a1_crown', fail: 'a1_confront' } },
        { text: 'Try to talk your way out now that Tam is safe.', goto: 'a1_parley' },
      ],
    },
    {
      id: 'a1_crown', scene: 'scene_hollowheart',
      text: ['The cold iron bites the briar crown and it shrieks, a sound like a kettle and a fox at once. Thorns unravel. Ysolde gasps her first breath in weeks and her eyes open, deep green and furious.', 'Mother Thornskin staggers, clutching her chest as if you\'d cut her instead.'],
      onEnter: [{ set: 'crown_cut' }, { xp: 100 }, { approve: { id: 'sela', n: 2 } }, { consequence: "You cut the briar crown from Ysolde's brow." }],
      banter: [{ who: 'sela', text: 'You did it. You actually... Now let\'s end her.' }],
      next: 'a1_confront',
    },
    {
      id: 'a1_parley', scene: 'scene_hollowheart', title: 'Mother Thornskin',
      text: [
        'Mother Thornskin turns, and her voice is honey poured over broken glass. "Manners! How rare. The boy came to me willing, chasing a pretty light. Fair is fair, candle."',
        '"But I\'m not unreasonable." She leans close and smells of wet leaves and old pennies. "Give me one memory. Your sweetest. And the boy walks home."',
      ],
      variants: [{ if: { flag: 'knows_hag' }, text: 'You remember Hallam\'s warning: don\'t make deals. Don\'t give it your name.' }],
      choices: [
        { text: 'Agree. Give her a memory.', effects: [{ set: 'bargain_memory' }, { set: 'tam_saved' }, { approve: { id: 'posy', n: 1 } }, { approve: { id: 'sela', n: -1 } }, { consequence: 'You traded a memory to Mother Thornskin.' }], goto: 'a1_end_bargain' },
        { text: '"Hags love games. A riddle-game: if I win, you free them."', clever: true, check: { ability: 'int', dc: 14, adv: { cls: ['wizard', 'bard'] }, advNote: 'You know a thousand riddles', success: 'a1_tricked', fail: 'a1_confront' } },
        { text: 'Raise the cold iron. "Let them go, or taste this."', if: { item: 'coldiron' }, lockedHint: 'You need something she fears', check: { skill: 'intimidation', dc: 13, adv: { flag: 'crown_cut' }, advNote: 'She is already weakened', success: 'a1_tricked', fail: 'a1_confront' } },
        { text: '"No deals." Draw your weapon.', goto: 'a1_confront' },
      ],
    },
    {
      id: 'a1_tricked', scene: 'scene_hollowheart',
      text: ['Mother Thornskin\'s smile cracks. A hag\'s word is a chain, even on a hag. With a hiss she flicks her fingers and the thorn cage spills Tam onto the moss.', '"The boy, then. The boy and not one leaf more."'],
      onEnter: [{ set: 'tam_saved' }, { xp: 150 }],
      choices: [
        { text: '"And the dryad. Free Ysolde, and leave this forest forever."', check: { skill: 'persuasion', dc: 15, adv: { any: [{ inParty: 'sela' }, { flag: 'crown_cut' }] }, advNote: 'You hold the upper hand', success: 'a1_end_exile', fail: 'a1_confront' } },
        { text: 'Take Tam and go while you\'re ahead.', effects: [{ approve: { id: 'sela', n: -3 } }], goto: 'a1_end_halfdawn' },
        { text: '"You\'ve kept your word. Now I break your neck."', effects: [{ approve: { id: 'posy', n: -1 } }], goto: 'a1_confront' },
      ],
    },
    {
      id: 'a1_confront', scene: 'scene_hollowheart', title: 'Battle at the Hollow Heart',
      text: ['Mother Thornskin unfolds to her full height, taller than any woman should be, and the briars rise around her like an army.', '"Then I\'ll take the price myself."'],
      variants: [{ if: { notFlag: 'tam_saved' }, text: 'Tam screams from the cage above the pool.' }],
      combat: { enemies: ['hag', 'twigblight'], boss: true, weaken: { if: { flag: 'crown_cut' }, hpPct: 0.6, note: 'Ysolde is free: Mother Thornskin is weakened!' }, win: 'a1_victory', lose: 'a1_end_lost' },
    },
    {
      id: 'a1_victory', scene: 'scene_hollowheart', title: 'The Heart-Seed',
      text: [
        'Mother Thornskin topples into the black pool with a shriek that shakes every leaf in the Gloamwood. Bubbles. Then stillness. Hags never die clean, the stories say, but this one will be a long time coming back.',
        'Where the dead oak\'s roots split, something pulses with green-gold light: the Heart-Seed, the forest\'s own life, swollen with everything the hag stole. Ysolde, still half-bound, reaches toward it and can\'t quite touch it.',
      ],
      onEnter: [{ set: 'tam_saved' }, { xp: 150 }],
      choices: [
        { text: 'Return the Heart-Seed to Ysolde and free her.', effects: [{ approve: { id: 'sela', n: 3 } }, { approve: { id: 'posy', n: 1 } }], goto: 'a1_end_dawn' },
        { text: 'Take the Heart-Seed. That power shouldn\'t go to waste.', effects: [{ item: 'heartseed' }, { approve: { id: 'posy', n: -2 } }, { leave: 'sela' }, { set: 'took_seed' }, { consequence: 'You took the Heart-Seed of the Gloamwood for yourself.' }], goto: 'a1_end_thorn' },
        { text: 'Burn the Hollow Heart so nothing like her ever returns.', if: { any: [{ item: 'torch' }, { item: 'alchemistfire' }, { cls: ['wizard'] }, { race: ['dragonborn'] }] }, lockedHint: 'Needs fire', effects: [{ approve: { id: 'sela', n: -6 } }, { set: 'burned_hollow' }, { consequence: 'You burned the Hollow Heart, and Ysolde with it.' }], goto: 'a1_end_ash' },
      ],
    },
    // ---------------- endings ----------------
    {
      id: 'a1_end_dawn', scene: 'scene_gloamwood', title: 'Ending: Dawn in the Gloamwood',
      ending: { id: 'dawn', title: 'Dawn in the Gloamwood', tone: 'triumph' },
      text: [
        'Ysolde takes the Heart-Seed and the dead oak breathes. Green runs up its bark like fire running up a fuse. The briars around Goldenreach crumble to compost overnight, the wolves come home with plain amber eyes, and the mushrooms glow a little brighter for a week, as if the forest is showing off.',
        'You walk Tam out of the trees at sunrise. Half of Emberhollow is waiting at the edge of the meadow.',
      ],
      variants: [
        { if: { inParty: 'posy' }, text: 'Posy doesn\'t let go of Tam for an hour. Then she doesn\'t let go of you. The next week, a new dish appears on the Spit & Stew board: the {name} Special. It is mostly paprika.' },
        { if: { inParty: 'sela' }, text: 'Sela kneels before Ysolde, and for the first time you hear the dryad sing back. Later Sela finds you and presses a bow of living yew into your hands. "It still buds in spring. Look after it."' },
        { if: { flag: 'lied_to_sela' }, text: 'You never do tell Sela about the fire. Some nights you think she knows.' },
      ],
      onEnter: [{ world: { key: 'gloamwood', val: 'healed' } }, { gold: 50 }, { xp: 150 }, { attitude: { npc: 'villagers', n: 2 } }, { item: 'thornbow', if: { approval: { id: 'sela', gte: 3 } } }, { consequence: 'The Gloamwood is healed and Ysolde is free.' }],
    },
    {
      id: 'a1_end_exile', scene: 'scene_gloamwood', title: "Ending: The Hag's Exile",
      ending: { id: 'exile', title: "The Hag's Exile", tone: 'triumph' },
      text: [
        'Mother Thornskin\'s face twists through six expressions, none of them human. But a hag\'s word is a chain. She snaps her fingers: the briar crown falls from Ysolde\'s brow, and the hag walks into the black pool and does not come up. Bound by her own bargain, she can never set foot in the Gloamwood again.',
        'No blood. No fire. Just a forest drawing its first full breath in a month, and a boy who will tell this story badly for the rest of his life.',
      ],
      variants: [
        { if: { inParty: 'sela' }, text: 'Sela stares at you as if you\'ve grown antlers. "You talked a hag out of her own home." She laughs, a real laugh, rusty from disuse.' },
        { if: { inParty: 'posy' }, text: 'Posy hugs Tam so hard he squeaks.' },
      ],
      onEnter: [{ world: { key: 'gloamwood', val: 'healed' } }, { gold: 50 }, { xp: 250 }, { attitude: { npc: 'villagers', n: 2 } }, { approve: { id: 'sela', n: 3 } }, { item: 'thornbow', if: { approval: { id: 'sela', gte: 3 } } }, { consequence: 'You banished Mother Thornskin without a single blow.' }],
    },
    {
      id: 'a1_end_halfdawn', scene: 'scene_emberhollow', title: 'Ending: Half a Dawn',
      ending: { id: 'halfdawn', title: 'Half a Dawn', tone: 'bitter' },
      text: [
        'You carry Tam home through a forest that still hungers. Emberhollow cheers. The briars at Goldenreach stop growing, but they don\'t retreat, and the wolves still weep on moonless nights.',
        'Ysolde is still out there under her crown of thorns. You saved the boy. You left the heart.',
      ],
      variants: [{ if: { inParty: 'sela' }, text: 'Sela walks you to the treeline and no further. "You had the chance." She doesn\'t say anything else. She doesn\'t have to.' }],
      onEnter: [{ world: { key: 'gloamwood', val: 'bound' } }, { set: 'hag_lives' }, { gold: 50 }, { xp: 100 }, { leave: 'sela' }, { consequence: 'Tam is home, but Ysolde is still bound and the hag still lives.' }],
    },
    {
      id: 'a1_end_bargain', scene: 'scene_emberhollow', title: "Ending: The Hag's Bargain",
      ending: { id: 'bargain', title: "The Hag's Bargain", tone: 'bitter' },
      text: [
        'Mother Thornskin touches two cold fingers to your temple and something is gone. You check yourself all the way home: name, friends, the way to Emberhollow. All there. Only later, at the Spit & Stew, when someone asks about the first snow you ever saw, do you realize you can\'t remember it. You can\'t remember anything about it at all.',
        'Tam is home. The hag is satisfied. The Gloamwood is quieter, but it is still hungry.',
      ],
      variants: [{ if: { inParty: 'posy' }, text: 'Posy notices you staring at nothing sometimes. She starts leaving extra pie on your table and never says why.' }],
      onEnter: [{ world: { key: 'gloamwood', val: 'bound' } }, { set: 'hag_lives' }, { gold: 50 }, { xp: 100 }, { consequence: 'You lost a memory to the hag. Tam is safe.' }],
    },
    {
      id: 'a1_end_thorn', scene: 'scene_hollowheart', title: 'Ending: The Thorn Crown',
      ending: { id: 'thorn', title: 'The Thorn Crown', tone: 'dark' },
      text: [
        'The Heart-Seed beats in your hand, then in your chest, in time with your own heart. The forest goes silent around you. Not peaceful. Attentive. Every root and leaf turns toward you like a field of sunflowers toward a cold sun.',
        'Ysolde withers back into the oak with a sigh. The briars stop at Goldenreach because you tell them to. The wolves bow when you pass. Emberhollow calls you a hero and doesn\'t quite meet your eyes.',
      ],
      variants: [{ if: { flag: 'tam_saved' }, text: 'Tam is home. He doesn\'t come to the Spit & Stew when you\'re there.' }],
      onEnter: [{ world: { key: 'gloamwood', val: 'wild' } }, { gold: 50 }, { xp: 150 }, { attitude: { npc: 'villagers', n: -1 } }, { consequence: 'The Gloamwood obeys you now, and fears you.' }],
    },
    {
      id: 'a1_end_ash', scene: 'scene_hollowheart', title: 'Ending: Ash and Embers',
      ending: { id: 'ash', title: 'Ash and Embers', tone: 'bitter' },
      text: [
        'The Hollow Heart burns for three days. The smoke turns the sunsets over Emberhollow the color of a wound. When it\'s done, there is no hag, no hut, no briar crown, and no dryad. Only a black scar in the middle of the Gloamwood where nothing grows.',
        'Goldenreach is safe. The wolves are gone. Children are warned away from the western trees now, not because of what lives there, but because of what doesn\'t.',
      ],
      variants: [{ if: { flag: 'tam_saved' }, text: 'Tam is home. That much, at least, is clean.' }],
      onEnter: [{ world: { key: 'gloamwood', val: 'burned' } }, { gold: 50 }, { xp: 100 }, { leave: 'sela' }, { consequence: 'The heart of the Gloamwood is ash.' }],
    },
    {
      id: 'a1_end_lost', scene: 'scene_hollowheart', title: 'Ending: Lost in the Gloam',
      ending: { id: 'lost', title: 'Lost in the Gloam', tone: 'defeat' },
      text: [
        'The briars close over you like a blanket. Mother Thornskin hums her three notes, and the last thing you hear is her voice, almost tender: "There, there. Fair is fair."',
        'Emberhollow posts a new notice at the Gilded Griffin a week later. It has your name on it.',
      ],
      onEnter: [{ world: { key: 'gloamwood', val: 'bound' } }, { set: 'hag_lives' }],
    },
  ],
};
