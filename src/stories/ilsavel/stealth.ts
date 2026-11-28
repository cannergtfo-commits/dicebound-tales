import type { StoryNode } from '../../engine/types';
import { back, day, evidence } from './common';

// Two stealth paths: the manor and its crypts, and the old mine tunnels.
export const stealth: StoryNode[] = [
  {
    id: 'a4_manor_gate', scene: 'scene_manor', title: 'Vesper Ridge by Night',
    text: ['Morvaine Manor stands on the ridge above the city like a held breath. One window burns violet. A stair of mist winds down from the garden into the cliff, toward the old crypts. Guards in violet livery walk the walls, too slowly, too evenly.'],
    onEnter: [day(1)],
    banter: [
      { who: 'nyssa', text: 'The guards on the wall do not blink. Do not ask me how I know that.' },
      { who: 'caddoc', text: 'Sneaking into a lord\'s house at night. My old order would be appalled. I am quietly thrilled.' },
    ],
    choices: [
      { text: 'Walk in through the servants\' door with the violet signet.', if: { item: 'morvainering' }, tag: 'Signet', goto: 'a4_manor_study' },
      { text: 'Use the servants\' gate you heard about. (Stealth)', if: { flag: 'a4_servant_gate' }, check: { skill: 'stealth', dc: 13, adv: { flag: 'a4_servant_gate' }, advNote: 'You know the way', success: 'a4_manor_study', fail: 'a4_manor_caught' } },
      { text: 'Climb the cliff below the garden wall. (Athletics)', check: { skill: 'athletics', dc: 13, adv: { cls: ['barbarian', 'ranger'] }, advNote: 'Climber', success: 'a4_manor_study', fail: 'a4_manor_caught' } },
      { text: 'Creep along the shadow of the wall. (Stealth)', check: { skill: 'stealth', dc: 14, adv: { any: [{ race: ['halfling'] }, { inParty: 'nyssa' }, { flag: 'a4_unseen' }] }, advNote: 'Small, guided or unseen', success: 'a4_manor_study', fail: 'a4_manor_caught' } },
      { text: 'Go straight down the mist stair to the crypts. (Stealth)', check: { skill: 'stealth', dc: 15, adv: { race: ['halfling'] }, advNote: 'Small and quiet', success: 'a4_crypt', fail: 'a4_crypt_fight' } },
    ],
  },
  {
    id: 'a4_manor_caught', scene: 'scene_manor', title: 'A Lantern Turns',
    text: ['A lantern swings toward you. "Who is there?" The voice is flat, and the eyes behind it are faintly violet.'],
    choices: [
      { text: '"Delivery for the kitchens. Lamp oil." (Deception)', check: { skill: 'deception', dc: 14, adv: { flag: 'a4_kitchen_gossip' }, advNote: 'You know what they buy', success: 'a4_manor_study', fail: 'a4_manor_fight' } },
      { text: 'Drop off the wall and run. (lose the night)', effects: [{ set: 'a4_marked' }], goto: 'a4_city' },
      { text: 'Take the guard down before he shouts.', goto: 'a4_manor_fight' },
    ],
  },
  {
    id: 'a4_manor_fight', scene: 'scene_manor', title: 'Dead Men in Livery',
    text: ['The guards drop their lanterns and come at you with the dead, patient hunger of things that do not need to breathe.'],
    combat: { enemies: ['skeleton', 'skeleton', 'zombie'], win: 'a4_manor_study', lose: 'a4_captured', flee: 'a4_city', fleeDc: 12 },
  },
  {
    id: 'a4_manor_study', scene: 'scene_manor', title: 'Morvaine\'s Study',
    text: [
      'The study smells of lamp oil and lilies. On the desk: a portrait of a smiling elven woman and a small boy, wreathed in black ribbon. Beside it, on a velvet cushion, a green stone that hums faintly.',
      'A letter lies half-finished in Morvaine\'s elegant hand: "...and when the Gala is done, my teacher, I will open the Deepsilver Gate for your friends as agreed, and you will give me back my Lirael and my little Aren."',
    ],
    onEnter: [{ set: 'a4_know_stone' }, { set: 'a4_know_deal' }, { xp: 100 }],
    choices: [
      { text: 'Search the desk thoroughly. (Investigation)', check: { skill: 'investigation', dc: 12, adv: { cls: ['wizard'] }, advNote: 'You know where mages hide things', success: 'a4_study_found', fail: 'a4_study_rushed' } },
      { text: 'Pick up the green stone and listen.', goto: 'a4_stone_listen' },
      { text: 'Take the letter and go down to the crypts.', effects: evidence('a4_ev_letter'), goto: 'a4_crypt' },
    ],
  },
  {
    id: 'a4_stone_listen', scene: 'npc_snivvik', title: 'The Voice in the Stone',
    text: [
      'The stone is warm. A voice slides out of it, sweet as honey on a knife: "My lord? My lord, is that you? Is the gate ready? Snivvik waits, my lord. Snivvik is your humble servant."',
      'Then, to someone else, not meant for you, in Goblin: "The elf-lord thinks he is the master. Hee. Soon he will hold the door for Ghorza, and we will eat off silver plates."',
    ],
    variants: [{ if: { any: [{ race: ['halforc'] }, { cls: ['ranger'] }, { inParty: 'gorrash' }] }, text: 'You understand every word of the Goblin.' }],
    onEnter: [{ set: 'a4_know_snivvik' }, { xp: 100 }, { lyra: 'oh no. oh, the poor fool. he thinks HE is the one holding the strings. the goblins have been wearing him like a glove.', mood: 'smug' }],
    banter: [{ who: 'gorrash', text: 'Ghorza Ironjaw. Gorrash knows that name. She eats goblins for breakfast. Strange she lets one give orders.' }],
    choices: [
      { text: 'Answer in Morvaine\'s voice and learn the attack date. (Deception)', check: { skill: 'deception', dc: 14, adv: { cls: ['bard'] }, advNote: 'Mimicry', success: 'a4_stone_date', fail: 'a4_crypt', failEffects: [{ set: 'a4_snivvik_warned' }, { toast: 'The stone goes silent. Snivvik knows.' }] } },
      { text: 'Pocket the stone and head for the crypts.', effects: [{ item: 'whisperstone' }, ...evidence('a4_ev_stone')], goto: 'a4_crypt' },
    ],
  },
  {
    id: 'a4_stone_date', scene: 'npc_snivvik', title: 'The Day of the Horns',
    text: ['"Gala night plus one, my lord, just as we said! Ghorza comes over the high pass, Snivvik\'s little ones come up through the old mine. You open the Deepsilver Gate, and all your dear dead come home." The stone giggles and goes quiet.'],
    onEnter: [{ set: 'a4_know_date' }, { set: 'a4_know_warrens' }, { item: 'whisperstone' }, ...evidence('a4_ev_stone'), { xp: 100 }],
    next: 'a4_crypt',
  },
  {
    id: 'a4_study_found', scene: 'scene_manor', title: 'Hidden Drawer',
    text: ['A false bottom in the desk hides a map of the Deepsilver Mine with a tunnel marked in green ink, running from the goblin warrens to the foot of the city, and the letter you saw.'],
    onEnter: [{ set: 'a4_know_warrens' }, ...evidence('a4_ev_letter'), { xp: 50 }],
    next: 'a4_stone_listen',
  },
  {
    id: 'a4_study_rushed', scene: 'scene_manor', title: 'Footsteps',
    text: ['Footsteps on the stair. You grab the letter and slip out through the garden toward the mist stair.'],
    onEnter: evidence('a4_ev_letter'),
    next: 'a4_crypt',
  },
  {
    id: 'a4_crypt', scene: 'scene_crypt', title: 'The Crypts of Vesper Ridge',
    text: ['The mist stair ends in a vaulted crypt lit by a circle of violet sigils. Skeletal elven knights stand around it in rows, perfectly still, swords grounded. In the centre, on a plinth, hangs a lantern made of pale bone. Beside it lies a ledger bound in the same bone.'],
    variants: [
      { if: { counter: { key: 'a4_day', gte: 4 } }, text: 'There are many more of them than there should be. Some still wear the uniforms of this year\'s Guard.' },
      { if: { flag: 'a4_lantern_lore' }, text: 'The Lantern Canticle. Break the lantern and the dead fall, Lunareth said.' },
      { if: { flag: 'a4_nyssa_trust' }, text: 'Near the back stand four figures in dark coats. Nyssa\'s people.' },
    ],
    choices: [
      { text: 'Steal the bone ledger without waking the dead. (Sleight of Hand)', check: { skill: 'sleight', dc: 13, adv: { cls: ['rogue'] }, advNote: 'Light fingers', success: 'a4_crypt_ledger', fail: 'a4_crypt_fight' } },
      { text: 'Smash the bone lantern.', if: { flag: 'a4_lantern_lore' }, tag: 'Lore', goto: 'a4_crypt_lantern' },
      { text: 'Fight your way to the plinth.', goto: 'a4_crypt_fight' },
      { text: 'Back away and leave.', goto: 'a4_city' },
    ],
  },
  {
    id: 'a4_crypt_fight', scene: 'scene_crypt', title: 'The Dead Awaken',
    text: ['Every violet eye in the crypt opens at once.'],
    combat: { enemies: ['skeleton', 'skeleton', 'zombie', 'barrowknight'], weaken: { if: { counter: { key: 'a4_day', lt: 4 } }, hpPct: 0.7, note: 'Not all the dead are awake yet. (You came early.)' }, win: 'a4_crypt_ledger', lose: 'a4_captured', flee: 'a4_city', fleeDc: 13 },
  },
  {
    id: 'a4_crypt_lantern', scene: 'scene_crypt', title: 'The Lantern Breaks',
    text: ['The lantern shatters like ice. A sigh goes through the crypt, a thousand years long, and the knights fold gently to the floor. Some of them, you think, look relieved.'],
    onEnter: [{ set: 'a4_lantern_broken' }, { xp: 200 }, { consequence: 'You broke the Bone Lantern; the crypt dead of Vesper Ridge rest again.' }],
    banter: [{ who: 'nyssa', text: 'Thank you. They can be buried now.', if: { flag: 'a4_nyssa_trust' } }],
    next: 'a4_crypt_ledger',
  },
  {
    id: 'a4_crypt_ledger', scene: 'scene_crypt', title: 'The Bone Ledger',
    text: ['The ledger lists every dead elf Morvaine has raised, with dates, in his own hand. On the last page, a list of names that have not died yet: the members of the High Council.'],
    onEnter: [{ item: 'boneledger' }, ...evidence('a4_ev_ledger'), { set: 'a4_crypt_done' }, { xp: 200 }, { if: { flag: 'a4_nyssa_trust' }, approve: { id: 'nyssa', n: 2 } }],
    banter: [{ who: 'seraphine', text: 'The Council. All of them. Silver and stars. This is not grief any more. This is a coup.' }],
    next: 'a4_city',
  },
  {
    id: 'a4_captured', scene: 'npc_morvaine', title: 'Caught',
    text: ['You wake in chains in the manor cellar. Lord Morvaine is looking down at you: silver hair, violet doublet, a face that might have been kind once. "A grave-robber at my family crypt," he says sadly. "The Guard will be shocked."'],
    choices: [
      { text: 'Nyssa picks the lock.', if: { inParty: 'nyssa' }, effects: [day(1), { approve: { id: 'nyssa', n: 1 } }], goto: 'a4_city' },
      { text: 'Slip the chains. (DEX save)', check: { save: 'dex', dc: 13, adv: { race: ['halfling'] }, advNote: 'Small hands', success: 'a4_city', fail: 'a4_end_exiled', successEffects: [day(1), { set: 'a4_marked' }] } },
      { text: '"You are being used, my lord. The goblin in your stone laughs at you."', if: { flag: 'a4_know_snivvik' }, goto: 'a4_cellar_talk' },
    ],
  },
  {
    id: 'a4_cellar_talk', scene: 'npc_morvaine', title: 'In the Cellar',
    text: ['Morvaine goes still. "Snivvik is my servant. A clever little creature who knew the old words." He laughs, but it is thin. Then he leaves, taking the lantern. An hour later the cellar door is quietly unlocked.'],
    onEnter: [day(1), { set: 'a4_morvaine_doubts' }],
    next: 'a4_city',
  },
  // ---- the mine ----
  {
    id: 'a4_mine_entry', scene: 'scene_mine', title: 'The Old Deepsilver Mine',
    text: ['Below the city, behind an elven arch carved with dwarven runes, the Old Deepsilver Mine breathes cold air at you. Somewhere inside, water roars. Fresh goblin scratches mark the wall at child height.'],
    onEnter: [day(1)],
    variants: [{ if: { race: ['dwarf'] }, text: 'You can read the runes as easily as your own name. This was a dwarf-hold once.' }],
    banter: [{ who: 'borin', text: 'My great-grandda worked these seams. Mind the third gallery, the roof is rotten. Was rotten then too.' }],
    choices: [
      { text: 'Read the old dwarven survey runes on the arch.', if: { race: ['dwarf'] }, effects: [{ item: 'minemap' }, ...evidence('a4_ev_map')], goto: 'a4_mine_deep' },
      { text: 'Borin reads the runes for you.', if: { all: [{ inParty: 'borin' }, { not: { race: ['dwarf'] } }] }, effects: [{ item: 'minemap' }, ...evidence('a4_ev_map'), { approve: { id: 'borin', n: 1 } }], goto: 'a4_mine_deep' },
      { text: 'Decipher the runes. (History)', check: { skill: 'history', dc: 13, adv: { cls: ['wizard'] }, advNote: 'Runes', success: 'a4_mine_deep', fail: 'a4_mine_deep', successEffects: [{ item: 'minemap' }, ...evidence('a4_ev_map')] } },
      { text: 'Follow the goblin marks. (Survival)', check: { skill: 'survival', dc: 12, adv: { cls: ['ranger'] }, advNote: 'Tracker', success: 'a4_mine_deep', fail: 'a4_mine_ambush' } },
    ],
  },
  {
    id: 'a4_mine_deep', scene: 'scene_mine', title: 'The Rope Bridge',
    text: ['Deep in the mine, an underground waterfall drops into the dark. A rickety goblin rope bridge crosses the chasm. Two goblin sentries are dicing on the far side, and they are cheating each other.'],
    choices: [
      { text: 'Sneak across the bridge behind their backs. (Stealth)', check: { skill: 'stealth', dc: 13, adv: { any: [{ race: ['halfling'] }, { cls: ['rogue'] }] }, advNote: 'Born sneaky', dis: { cls: ['paladin', 'fighter'] }, disNote: 'Heavy armour', success: 'a4_mine_breach', fail: 'a4_mine_ambush' } },
      { text: 'Join the dice game in Goblin. (Deception)', if: { any: [{ race: ['halforc'] }, { inParty: 'gorrash' }, { cls: ['bard'] }] }, check: { skill: 'deception', dc: 12, success: 'a4_mine_breach', fail: 'a4_mine_ambush', successEffects: [{ set: 'a4_know_date' }, { toast: 'They brag: the attack comes the night after the Gala.' }] }, clever: true },
      { text: 'Cut the bridge from this side and charge.', goto: 'a4_mine_ambush' },
    ],
  },
  {
    id: 'a4_mine_ambush', scene: 'scene_mine', title: 'Ambush in the Deep',
    text: ['A whistle. Goblins pour out of the cracks in the walls, giggling, blades out.'],
    combat: { enemies: ['warrengoblin', 'warrengoblin', 'warrengoblin', 'goblinsneak'], win: 'a4_mine_breach', lose: 'a4_mine_lose', flee: 'a4_city', fleeDc: 11 },
  },
  {
    id: 'a4_mine_lose', scene: 'scene_mine', title: 'Dragged Out',
    text: ['The goblins rob you, laugh at you, and leave you at the mine mouth as a message. Miners find you at dawn.'],
    onEnter: [{ gold: -20 }, day(1), { set: 'a4_mine_done' }, { set: 'a4_know_warrens' }],
    next: 'a4_city',
  },
  {
    id: 'a4_mine_breach', scene: 'scene_mine', title: 'The Breach',
    text: ['Past the bridge, a new tunnel has been gnawed through the old dwarf-stone, shored with stolen elven silver. It runs uphill toward the city and downhill toward a distant green glow: the Gnawholes. On the uphill side, a single iron door: the back of the Deepsilver Gate.'],
    onEnter: [{ set: 'a4_know_warrens' }, { set: 'a4_mine_done' }, { xp: 150 }],
    choices: [
      { text: 'Collapse the tunnel with Alchemist\'s Fire.', if: { item: 'alchemistfire' }, effects: [{ removeItem: 'alchemistfire' }, { set: 'a4_tunnels_sealed' }, { consequence: 'You sealed the goblin breach under Ilsavel.' }, { xp: 150 }], goto: 'a4_mine_sealed' },
      { text: 'Knock out the shoring timbers. (Athletics)', check: { skill: 'athletics', dc: 15, adv: { any: [{ race: ['dwarf'] }, { inParty: 'borin' }, { inParty: 'gorrash' }] }, advNote: 'Knows stone / strong arms', success: 'a4_mine_sealed', fail: 'a4_mine_breach_fail', successEffects: [{ set: 'a4_tunnels_sealed' }, { consequence: 'You sealed the goblin breach under Ilsavel.' }, { xp: 150 }] } },
      { text: 'Follow the tunnel down into the Gnawholes.', goto: 'a4_warrens_entry' },
      back,
    ],
  },
  {
    id: 'a4_mine_breach_fail', scene: 'scene_mine', title: 'Too Solid',
    text: ['The goblins built it better than they look. The timbers do not budge, and you bruise a shoulder learning that.'],
    onEnter: [{ damage: '1d6' }],
    choices: [
      { text: 'Follow the tunnel down into the Gnawholes.', goto: 'a4_warrens_entry' },
      back,
    ],
  },
  {
    id: 'a4_mine_sealed', scene: 'scene_mine', title: 'The Tunnel Falls',
    text: ['With a roar louder than the falls, the goblin tunnel collapses. Dust rolls past you. Whatever Snivvik planned to bring up through the mine will have to find another way.'],
    onEnter: [{ lyra: 'you dropped a mountain on a goblin plan. somewhere under all that rock, Snivvik\'s tunnel is just a bad memory now.', mood: 'impressed' }],
    next: 'a4_city',
  },
];
