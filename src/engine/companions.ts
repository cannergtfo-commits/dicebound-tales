import type { Character, ClassId, RaceId, Scores } from './types';
import { createCharacter } from './rules';

export interface CompanionDef {
  id: string; name: string; title: string; race: RaceId; cls: ClassId; portrait: string; weapon?: string;
  base: Scores; personality: string; likes: string; dislikes: string; quest: string;
  joinLine: string; leaveLine: string; lowApproval: string; highApproval: string;
  combatLines: string[]; downLine: string;
}

const S = (str: number, dex: number, con: number, int: number, wis: number, cha: number): Scores => ({ str, dex, con, int, wis, cha });

export const COMPANIONS: Record<string, CompanionDef> = {
  posy: {
    id: 'posy', name: 'Posy Merriweather', title: 'Halfling cook & hedge-healer', race: 'halfling', cls: 'cleric', portrait: 'comp_posy', weapon: 'pan',
    base: S(10, 13, 14, 10, 15, 12), personality: 'Warm, bossy, brave in a way that surprises everyone, including her.',
    likes: 'Mercy, feeding people, keeping promises.', dislikes: 'Cruelty, waste, anyone who skips breakfast.',
    quest: 'Find her nephew Tam, lost in the Gloamwood.',
    joinLine: "Right. I'm coming. Somebody has to make sure you eat.",
    leaveLine: "No. I won't stand next to that. Find your own supper.",
    lowApproval: 'Posy is quiet around you now. That is never good.',
    highApproval: 'Posy has started saving you the crispy bits.',
    combatLines: ['Have a PAN!', 'Mind your manners!', 'Stay behind me, dear!', 'That one has a lot of nerve.'],
    downLine: 'Oof... tell Tam... the good ladle is... mine...',
  },
  sela: {
    id: 'sela', name: 'Sela Windmere', title: 'Elf warden of the Gloamwood', race: 'elf', cls: 'ranger', portrait: 'portrait_ranger', weapon: 'longbow',
    base: S(11, 15, 13, 10, 14, 9), personality: 'Quiet, watchful, dry. Talks more to trees than people.',
    likes: 'Respect for the wild, patience, clean shots.', dislikes: 'Fire in the forest, greed, noise.',
    quest: 'Free Ysolde, the heart-dryad she is bonded to.',
    joinLine: "Fine. Keep up, and don't step on anything that's breathing.",
    leaveLine: 'You burn what you do not understand. We are done.',
    lowApproval: 'Sela walks ten paces ahead of you now.',
    highApproval: 'Sela points out a moonflower to you. She does not do that.',
    combatLines: ['Down.', 'Mark.', 'Too slow.', 'For the Gloam.'],
    downLine: 'The trees... are louder... from down here.',
  },
  borin: {
    id: 'borin', name: 'Borin Ironhart', title: 'Dwarf smith of Ironhart Forge', race: 'dwarf', cls: 'fighter', portrait: 'comp_borin', weapon: 'warhammer',
    base: S(15, 10, 15, 10, 12, 8), personality: 'Gruff, practical, secretly sentimental about every blade he ever made.',
    likes: 'Good work, plain talk, protecting the village.', dislikes: 'Cowardice, waste, elves who correct his grammar.',
    quest: 'Recover the Ironhart hammer-sigil the orcs took from his father.',
    joinLine: "Bah. Fine. Somebody's got to keep my swords from getting dented by amateurs.",
    leaveLine: "I forge for honest folk. You're on your own.",
    lowApproval: 'Borin grunts at you. More than usual.',
    highApproval: "Borin sharpened your weapon while you slept. He'll deny it.",
    combatLines: ['Hah! Good iron!', 'Come on, then!', 'Anvil and hammer!', "That's for my da!"],
    downLine: "Not... the beard...",
  },
  caddoc: {
    id: 'caddoc', name: 'Sir Caddoc Vane', title: 'Disgraced knight of the Griffin', race: 'human', cls: 'paladin', portrait: 'comp_caddoc', weapon: 'longsword',
    base: S(15, 10, 14, 10, 12, 13), personality: 'Tired, honorable, funny when he forgets to be ashamed.',
    likes: 'Mercy, courage, protecting the weak.', dislikes: 'Cruelty, abandoning people, being called "Sir" too loudly.',
    quest: 'Redeem himself: he fled the last Grimfang raid and people died.',
    joinLine: 'One more ride, then. Let it count this time.',
    leaveLine: 'I ran once. I will not stand beside the thing I ran from.',
    lowApproval: 'Caddoc watches you the way he watched Skarn.',
    highApproval: "Caddoc's laugh is back. Folk at the guild noticed.",
    combatLines: ['For Emberhollow!', 'Stand fast!', 'Not this time!', 'By the Griffin!'],
    downLine: 'Not... running... this time...',
  },
  gorrash: {
    id: 'gorrash', name: 'Gorrash', title: 'Orc deserter of Grimfang', race: 'halforc', cls: 'barbarian', portrait: 'comp_gorrash', weapon: 'greataxe',
    base: S(16, 12, 15, 9, 11, 10), personality: 'Blunt, fierce, loyal once earned, surprisingly gentle with children.',
    likes: 'Honesty, strength used for others, mercy for the beaten.', dislikes: 'Cruelty to captives, lies, Skarn.',
    quest: 'Free her little brother Durg from the Grimfang pens.',
    joinLine: 'You cut my ropes. So. I follow, until the debt is paid.',
    leaveLine: 'You are no better than Skarn. Gorrash goes.',
    lowApproval: 'Gorrash sharpens her axe while staring at you.',
    highApproval: 'Gorrash taught you an orc word. It means "shield-kin".',
    combatLines: ['RAAAH!', 'Skarn sends weaklings!', 'Gorrash is here!', 'Fall down.'],
    downLine: 'Gorrash... only... resting...',
  },
  thessaly: {
    id: 'thessaly', name: 'Thessaly Quill', title: 'Tiefling bard, song-hunter', race: 'tiefling', cls: 'bard', portrait: 'portrait_bard', weapon: 'rapier',
    base: S(9, 14, 12, 12, 10, 15), personality: 'Charming, theatrical, braver than she sounds and kinder than she admits.',
    likes: 'Clever solutions, stories worth singing, talking to monsters.', dislikes: 'Pointless killing, boring endings, bad tuning.',
    quest: 'Find the last true dragon song, which only a living dragon can teach.',
    joinLine: 'A dragon, a mystery, and a stranger with a face like a ballad? Darling, I am already packed.',
    leaveLine: "I don't sing about butchers. Goodbye.",
    lowApproval: 'Thessaly has stopped humming when you are near.',
    highApproval: 'Thessaly wrote you a verse. It rhymes "brave" with "nearly a grave".',
    combatLines: ['Your mother was a goblin!', 'Encore!', 'Ooh, that was off-key.', 'Take a bow. Permanently.'],
    downLine: 'Tell them... I hit the high note...',
  },
  seraphine: {
    id: 'seraphine', name: 'Seraphine Thalendra', title: 'Captain of the Silver Guard', race: 'elf', cls: 'fighter', portrait: 'npc_seraphine', weapon: 'longsword',
    base: S(15, 13, 14, 10, 12, 12), personality: 'Stern, honest to a fault, quietly funny once the gate is shut and the wine is poured.',
    likes: 'Duty, plain truth, protecting the lower city.', dislikes: 'Nobles above the law, cowardice, being called "my lady".',
    quest: 'Prove the Silver Guard answers to the city, not to the Houses.',
    joinLine: 'The Guard does not take orders from visitors. Fortunately, I am off duty. Lead on.',
    leaveLine: 'I swore an oath to this city. You just broke it. Go.',
    lowApproval: 'Seraphine addresses you by your full name now. Every time.',
    highApproval: 'Seraphine had your name entered in the Guard rolls as "honorary". She will say it was paperwork.',
    combatLines: ['Silver and steel!', 'Hold the line!', 'For Ilsavel!', 'Yield, or fall.'],
    downLine: 'Tell the Guard... I held...',
  },
  nyssa: {
    id: 'nyssa', name: 'Nyssa Duskwhisper', title: 'Elven spy of the Veiled Court', race: 'elf', cls: 'rogue', portrait: 'npc_nyssa', weapon: 'rapier',
    base: S(9, 16, 12, 13, 13, 14), personality: 'Wry, guarded, collects secrets the way others collect coins. Loyal only to people who earn it.',
    likes: 'Cleverness, quiet solutions, letters that should not exist.', dislikes: 'Blunt force, loud heroes, being underestimated.',
    quest: 'Find out who burned her network on Vesper Ridge.',
    joinLine: 'You are noisy, obvious, and somehow still alive. Fascinating. I will come along.',
    leaveLine: 'I do not stay with people who sell their friends. Goodbye, and do not look for me.',
    lowApproval: 'Nyssa has started keeping her letters in her boot when you are near.',
    highApproval: 'Nyssa told you her real name. Then said she was joking. She was not.',
    combatLines: ['Behind you. No, the other behind.', 'Shh.', 'Too slow, darling.', 'That was a secret.'],
    downLine: 'Well... this... was not in the plan...',
  },
  kestra: {
    id: 'kestra', name: 'Kestra Thornvale', title: 'Wood-elf huntress of the Hushwood', race: 'elf', cls: 'ranger', portrait: 'comp_kestra', weapon: 'starbow',
    base: S(12, 17, 14, 11, 15, 11), personality: 'Proud, prickly and blunt, twenty-four and sick of being called young. Warms up slowly and denies every second of it.',
    likes: 'Competence, honesty, people who keep their word, the forest left whole.', dislikes: 'Flattery, liars, cruelty, being rescued, anyone who calls her cute.',
    quest: 'Take back her mother\'s Starglass Compass from the Rustgut goblins, and find the sleeping star it points to.',
    joinLine: "D-don't misunderstand. I'm only coming because you'd get yourself killed without me. That's all. Hmph.",
    leaveLine: 'I knew it. You are exactly like the rest of them. Do not follow me.',
    lowApproval: 'Kestra has stopped insulting you. Somehow that is worse.',
    highApproval: 'Kestra left a fletched arrow by your bedroll with your initial carved on it. She says it was an accident.',
    combatLines: ['Hmph. Too easy.', "Out of my line, idiot!", "I wasn't worried. Shut up.", 'Stay behind me. Not because I care!'],
    downLine: "Don't... you dare... look at me like that...",
  },
};

export function buildCompanion(id: string, level: number): Character {
  const d = COMPANIONS[id];
  return createCharacter({ id, name: d.name, race: d.race, cls: d.cls, background: 'hearthborn', portrait: d.portrait, base: { ...d.base }, level, isCompanion: true, weapon: d.weapon });
}
