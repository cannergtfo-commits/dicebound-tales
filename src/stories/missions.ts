import type { Adventure, Cond, Effect, Skill, StoryNode } from '../engine/types';

// Guild missions: short, repeatable jobs from the Gilded Griffin notice board in Emberhollow.
// Each mission is generated from a template for a level band and runs on the same story engine.

export const BANDS = [
  { min: 1, max: 2, name: 'Copper' },
  { min: 3, max: 4, name: 'Silver' },
  { min: 5, max: 6, name: 'Gold' },
  { min: 7, max: 8, name: 'Platinum' },
  { min: 9, max: 10, name: 'Mithral' },
];
export function bandFor(level: number) { return Math.max(0, BANDS.findIndex((b) => level >= b.min && level <= b.max)); }

const XP = [180, 700, 2200, 3600, 5200];
const GOLD = [35, 90, 220, 420, 700];

interface Template {
  id: string; title: string; icon: string; giver: string; scene: string; foeArt: string;
  repeatable: boolean;
  blurb: string; brief: string;
  enemies: (string[] | null)[]; // per band, null = not offered
  talk?: { skill: Skill; text: string; ok: string }; // non-violent option
  scout: { skill: Skill; text: string };
  sneak: { skill: Skill; text: string };
  loot: string; lootItems: (string | undefined)[]; // per band bonus item on a good search
  uniqueReward?: string[]; // per band for contracts
  hint: string;
}

const T: Template[] = [
  {
    id: 'wolves', title: 'Howls at the Fold', icon: '🐺', giver: 'Farmer Odo', scene: 'scene_gloamwood', foeArt: 'foe_wolf', repeatable: true,
    blurb: 'Something is taking sheep from the high pastures. Odo wants it gone.',
    brief: 'Farmer Odo twists his hat in his hands. "Three ewes this week. Tracks as big as my hand. Bigger. Please."',
    enemies: [['wolf', 'wolf'], ['direwolf', 'wolf'], ['direwolf', 'direwolf', 'worg'], ['owlbear', 'direwolf'], ['owlbear', 'owlbear']],
    scout: { skill: 'survival', text: 'Track the beasts to their den.' }, sneak: { skill: 'stealth', text: 'Wait downwind for them to come to the fold.' },
    loot: 'In the den, among old bones, something glints.', lootItems: ['potion', 'potion', 'greaterpotion', 'greaterpotion', 'superiorpotion'], hint: 'Beasts: track or ambush them.',
  },
  {
    id: 'bandits', title: 'Trouble on the Old Road', icon: '🗡️', giver: 'Guildmistress Hallam', scene: 'scene_guild', foeArt: 'foe_bandit', repeatable: true,
    blurb: 'A merchant wagon was robbed on the Old Road. Recover the goods.',
    brief: 'Hallam slaps a wanted poster on the counter. "Bandits on the Old Road. They took a wagon of cloth and a merchant\'s pride. Get the cloth back. The pride is optional."',
    enemies: [['bandit', 'bandit', 'bandit'], ['thug', 'bandit'], ['banditcaptain', 'thug'], ['banditcaptain', 'thug', 'thug'], ['banditcaptain', 'banditcaptain', 'thug']],
    talk: { skill: 'intimidation', text: 'Walk into their camp and tell them to give it back.', ok: 'The bandits look at you, at each other, and decide cloth is not worth dying for.' },
    scout: { skill: 'perception', text: 'Find their camp from the smoke.' }, sneak: { skill: 'stealth', text: 'Sneak up on the camp at dusk.' },
    loot: 'Their strongbox is heavier than it looks.', lootItems: ['alchemistfire', 'potion', 'greaterpotion', 'heroism', 'superiorpotion'], hint: 'Humans: talk, sneak or fight.',
  },
  {
    id: 'goblins', title: 'Goblin Raiders', icon: '👺', giver: 'Mayor Pell', scene: 'scene_emberhollow', foeArt: 'foe_goblin', repeatable: true,
    blurb: 'Raiders keep hitting the outlying farms. Find their camp.',
    brief: 'Mayor Pell mops his brow. "Raiders. Again. Chickens, pies, a whole cartwheel. Who steals a cartwheel?"',
    enemies: [['goblin', 'goblin', 'goblin'], ['goblinboss', 'goblin'], ['goblinboss', 'orc', 'orc'], ['orcraider', 'orcraider', 'goblinsneak', 'warrengoblin'], ['warchief', 'orcraider', 'goblinsneak']],
    talk: { skill: 'deception', text: 'Convince them a much bigger army is coming.', ok: 'The raiders flee in a clatter of stolen pans, leaving their loot behind.' },
    scout: { skill: 'survival', text: 'Follow the cartwheel ruts.' }, sneak: { skill: 'stealth', text: 'Slip into their camp while they feast.' },
    loot: 'Their stolen hoard is mostly pies. Mostly.', lootItems: ['potion', 'alchemistfire', 'greaterpotion', 'heroism', 'superiorpotion'], hint: 'Goblinoids: trick, sneak or fight.',
  },
  {
    id: 'barrow', title: 'The Restless Barrow', icon: '💀', giver: 'Posy Merriweather', scene: 'scene_crypt', foeArt: 'foe_undead', repeatable: true,
    blurb: 'Lights in the old barrow on the hill. The dead are walking.',
    brief: 'Posy hands you a covered basket and a worried look. "There are lights in the old barrow. My cousin saw a skeleton buy turnips. That is NOT normal, dear."',
    enemies: [['skeleton', 'skeleton', 'zombie'], ['ghoul', 'skeleton', 'skeleton'], ['wight', 'skeleton', 'zombie'], ['wight', 'ghoul', 'ghoul'], ['barrowknight', 'wight', 'ghoul']],
    scout: { skill: 'religion', text: 'Read the barrow runes to find the source.' }, sneak: { skill: 'stealth', text: 'Slip past the restless dead.' },
    loot: 'An old grave-gift lies by the coffin, offered freely by the grateful dead.', lootItems: ['holywater', 'potion', 'greaterpotion', 'greaterpotion', 'superiorpotion'], hint: 'Undead: holy water helps.',
  },
  {
    id: 'ogre', title: 'The Ogre\'s Toll Bridge', icon: '🌉', giver: 'Borin Ironhart', scene: 'scene_crags', foeArt: 'foe_ogre', repeatable: false,
    blurb: 'Something huge is charging "tolls" on the river bridge. In sheep.',
    brief: 'Borin bangs a hammer on the anvil. "Ore wagons can\'t cross the river. There\'s an ogre sat on the bridge charging tolls. In SHEEP. Sort it out and I\'ll make it worth your while."',
    enemies: [null, ['ogre'], ['ogre', 'goblin', 'goblin'], ['ogre', 'ogre'], ['hillgiant']],
    talk: { skill: 'persuasion', text: 'Offer the ogre a better deal: a cartload of turnips.', ok: 'The ogre considers the turnips for a very long time, takes them, and wanders off happy.' },
    scout: { skill: 'athletics', text: 'Climb the gorge and drop on it from above.' }, sneak: { skill: 'stealth', text: 'Cross under the bridge while it naps.' },
    loot: 'Under the bridge: the ogre\'s "toll" pile.', lootItems: [undefined, 'heroism', 'greaterpotion', 'superiorpotion', 'superiorpotion'],
    uniqueReward: ['', 'warhammer1', 'warhammer1', 'greatsword1', 'greatsword1'], hint: 'Giants: brains beat brawn.',
  },
  {
    id: 'troll', title: 'The Troll of Blackwater Ford', icon: '🧌', giver: 'Sela Windmere', scene: 'scene_gloamwood', foeArt: 'foe_troll', repeatable: false,
    blurb: 'A troll has moved into the ford. Bring fire.',
    brief: 'Sela is sharpening arrows. "A troll at Blackwater Ford. It heals faster than I can shoot it. Fire or acid stops that. Bring both, if you are wise."',
    enemies: [null, null, null, ['troll'], ['troll', 'direwolf']],
    scout: { skill: 'nature', text: 'Study the troll\'s habits and find its weakness.' }, sneak: { skill: 'stealth', text: 'Ambush it as it wades.' },
    loot: 'The troll\'s hoard is half river-weed, half treasure.', lootItems: [undefined, undefined, 'superiorpotion', 'superiorpotion', 'superiorpotion'],
    uniqueReward: ['', '', '', 'longbow2', 'amuletvigor'], hint: 'Regenerates. Fire and acid stop it.',
  },
  {
    id: 'spiders', title: 'The Cellar Below the Mill', icon: '🕷️', giver: 'Miller Agna', scene: 'scene_lair', foeArt: 'foe_spider', repeatable: true,
    blurb: 'The mill cellar is full of webs, and something is wriggling in them.',
    brief: 'Miller Agna will not go near her own cellar door. "Webs. Thick as rope. And something is singing down there. Spiders do not sing, do they?"',
    enemies: [['slime', 'slime'], ['spider', 'slime'], ['spider', 'spider', 'spider'], null, null],
    scout: { skill: 'investigation', text: 'Search the mill for another way down.' }, sneak: { skill: 'stealth', text: 'Creep down the stairs without touching a strand.' },
    loot: 'A web-wrapped bundle holds a lost traveller\'s pack.', lootItems: ['potion', 'potion', 'greaterpotion', undefined, undefined], hint: 'Poison: bring potions.',
  },
];

function makeMission(t: Template, band: number): Adventure | null {
  const enemies = t.enemies[band]; if (!enemies) return null;
  const B = BANDS[band]; const id = `m_${t.id}_${band}`; const p = (x: string) => `${id}_${x}`;
  const dc = 10 + band * 2 + (band >= 3 ? 1 : 0);
  const xp = XP[band] + (t.repeatable ? 0 : Math.round(XP[band] * 0.5));
  const gold = GOLD[band] + (t.repeatable ? 0 : GOLD[band]);
  const edge: Cond = { flag: 'm_edge' };
  const reward: Effect[] = [{ xp }, { gold }];
  if (t.uniqueReward?.[band]) reward.push({ item: t.uniqueReward[band] });
  const nodes: StoryNode[] = [
    {
      id: p('brief'), scene: 'scene_missions', title: t.title,
      text: [t.brief, `The notice is stamped with the Gilded Griffin seal: ${B.name} rank, level ${B.min}-${B.max}. Reward: ${gold} gold${t.uniqueReward?.[band] ? ' and something special' : ''}.`],
      variants: [{ if: { minLevel: B.max + 1 }, text: 'This job is a little beneath you now, and the guild will pay accordingly. The monsters, however, have not heard.' }],
      choices: [
        { text: 'Take the job and set out.', goto: p('approach') },
        { text: 'Leave it on the board.', goto: p('decline') },
      ],
    },
    {
      id: p('approach'), scene: t.scene, title: 'On the Job',
      text: [`You reach the place. ${t.hint}`],
      choices: [
        { text: t.scout.text, check: { skill: t.scout.skill, dc, success: p('edge'), fail: p('fight') } },
        { text: t.sneak.text, check: { skill: t.sneak.skill, dc: dc + 1, adv: { race: ['halfling'] }, advNote: 'Small and quiet', success: p('edge'), fail: p('fight') } },
        ...(t.talk ? [{ text: t.talk.text, check: { skill: t.talk.skill, dc: dc + 3, success: p('talked'), fail: p('fight') }, clever: true }] : []),
        { text: 'Charge straight in.', goto: p('fight') },
      ],
    },
    {
      id: p('edge'), scene: t.foeArt, title: 'The Upper Hand',
      text: ['You catch them unprepared. The first blow is yours.'],
      onEnter: [{ set: 'm_edge' }],
      next: p('fight'),
    },
    {
      id: p('fight'), scene: t.foeArt, title: 'Fight!',
      text: ['Steel, teeth and noise.'],
      combat: { enemies, boss: enemies.length === 1, weaken: { if: edge, hpPct: 0.75, note: 'Ambush! Foes start wounded.' }, win: p('after'), lose: p('fail'), flee: p('fled'), fleeDc: 10 + band },
    },
    {
      id: p('after'), scene: t.scene, title: 'Job Done',
      text: [t.loot],
      choices: [
        { text: 'Search carefully. (Investigation)', check: { skill: 'investigation', dc: dc - 1, success: p('loot'), fail: p('done'), successEffects: [{ set: 'm_loot' }] } },
        { text: 'Head back to the guild.', goto: p('done') },
      ],
    },
    {
      id: p('loot'), scene: t.scene, title: 'Found Something',
      text: ['Your search pays off.'],
      onEnter: [...(t.lootItems[band] ? [{ item: t.lootItems[band]! }] : []), { gold: Math.round(gold / 3) }],
      next: p('done'),
    },
    ...(t.talk ? [{
      id: p('talked'), scene: 'scene_missions', title: 'No Blood Spilled',
      text: [t.talk.ok, 'The guild pays in full, and adds a little extra "for not breaking anything".'],
      onEnter: [...reward, { gold: Math.round(gold / 4) }, { attitude: { npc: 'guild', n: 1 } }],
      ending: { id: 'talked', title: 'Done Without a Fight', tone: 'good' as const },
    }] : []),
    {
      id: p('done'), scene: 'scene_missions', title: 'Paid in Full',
      text: [`Back at the Gilded Griffin, ${t.giver} pays you, and the notice comes down off the board${t.repeatable ? '. Until next time.' : ' for good.'}`],
      onEnter: [...reward, { attitude: { npc: 'guild', n: 1 } }],
      ending: { id: 'done', title: 'Mission Complete', tone: 'triumph' },
    },
    {
      id: p('fled'), scene: 'scene_missions', title: 'Retreat',
      text: ['You get out alive. The notice stays on the board, and Hallam gives you a look. "Try again when you are ready."'],
      ending: { id: 'fled', title: 'Retreat', tone: 'bitter' },
    },
    {
      id: p('fail'), scene: 'scene_missions', title: 'Carried Home',
      text: ['You wake up in the back room of the Gilded Griffin, bandaged by Posy, with no reward and a story nobody believes. The job is still open.'],
      ending: { id: 'fail', title: 'Mission Failed', tone: 'defeat' },
    },
    {
      id: p('decline'), scene: 'scene_missions', title: 'Not This One',
      text: ['You leave the notice where it is. Somebody else will take it. Probably.'],
      ending: { id: 'declined', title: 'Declined', tone: 'bitter' },
    },
  ];
  return {
    id, title: t.title, blurb: t.blurb, cover: t.foeArt, minLevel: B.min, start: p('brief'), nodes, kind: 'mission', resetPrefix: 'm_',
    mission: { band, minLevel: B.min, maxLevel: B.max, repeatable: t.repeatable, reward: { xp, gold, items: t.uniqueReward?.[band] ? [t.uniqueReward[band]] : undefined }, giver: t.giver, icon: t.icon },
  };
}

export const MISSIONS: Adventure[] = T.flatMap((t) => BANDS.map((_, b) => makeMission(t, b)).filter((x): x is Adventure => !!x));
