import type { Adventure, StoryNode } from '../engine/types';

// Adventure 6 (hub). After The Sleeping Star: the Lantern's star chart. Four worlds, any order.
// Each world shows a suggested level up front, and nothing here scales with the order you visit them:
// a world's nodes never read another world's flags. Visit markers (world planet_<id>) are display-only.
// Every world ends in a 'to be continued' cliffhanger for now; their full tales come later.
type Planet = { id: string; name: string; lv: string; min: number; scene: string; pitch: string; intro: string[]; ways: [string, string, string][]; acts: { bold: string; careful: string; talk: string }; tbc: string };

const PLANETS: Planet[] = [
  {
    id: 'veridane', name: 'Veridane', lv: 'Lv 3–4', min: 3, scene: 'scene_veridane',
    pitch: 'a moon of singing glass jungles',
    intro: [
      'The Lantern sets down in a clearing of glass. Everything on Veridane is glass: the trees, the vines, the long blades of grass that chime around your ankles. When the wind blows, the whole jungle sings a chord so beautiful it hurts.',
      'Somewhere in the green, something is singing back, and it is not the wind.',
    ],
    ways: [
      ['Follow the answering song into the jungle.', 'a6_veridane_song', 'You follow the song through tunnels of green glass until you find its source: a ring of small crystal people, no taller than your knee, singing a cracked and broken tower back into shape. They stop, all at once, and turn to look at you.'],
      ['Climb the tallest glass tree to see what\'s here.', 'a6_veridane_climb', 'From the top of the tallest tree you can see the whole moon curving away. In the middle of the jungle stands a shattered glass city, and on its highest tower, a figure in a navigator\'s coat is waving a lantern at your ship.'],
      ['Stay by the ship and listen with the ship\'s voice.', 'a6_veridane_listen', '"It is a distress song," the Lantern says softly. "Very old. It says: the Choir is breaking. It says: help us. It says a name I know." She pauses. "Thornvale."'],
    ],
    acts: { bold: 'You stride straight in. The singing stops dead, and a thousand glass leaves turn toward you like ears. Then, very softly, the jungle starts to sing your name.', careful: 'You move slowly, matching your steps to the music. The glass grass parts for you. Something small and crystal falls in beside you and walks along, humming, as if you were old friends.', talk: 'You sing back. It is not a good song. The jungle goes quiet, considers it, and then, very politely, sings it back to you properly, in harmony.' },
    tbc: 'Veridane\'s song has only just begun.',
  },
  {
    id: 'korrath', name: 'Korrath Deep', lv: 'Lv 5–6', min: 5, scene: 'scene_korrath',
    pitch: 'a drowned world of endless ocean',
    intro: [
      'Korrath is all ocean, a blue so deep it is almost black, under three pale moons. The Lantern skims low over waves the size of hills. There is no land. There are, here and there, the tops of drowned towers sticking up out of the sea, with lights in their windows.',
      'Something enormous moves under the water, keeping pace with the ship.',
    ],
    ways: [
      ['Set down on the nearest lit tower.', 'a6_korrath_tower', 'The tower top is a market, crowded with fisher-folk in shell armor who trade in pearls and secrets. They go silent when you step off the ramp. An old woman with gills behind her ears says, "Sky-folk. You came. The Tide-Queen said you would. She wants you dead."'],
      ['Drop a line into the deep and see what bites.', 'a6_korrath_line', 'Something takes the line almost at once and nearly pulls the ship out of the sky. When it finally lets go, a single scale floats to the surface, as big as a door, and written on it, in the same script as the Lantern\'s name, is a warning: TURN BACK.'],
      ['Follow the shape under the water.', 'a6_korrath_follow', 'You follow it for hours, until it surfaces beside the ship: a whale made of coral and stone, with a city on its back, and an eye like a sunset that looks straight at you. A voice like a tide fills your head. "Little lantern. You are far from home."'],
    ],
    acts: { bold: 'You stand at the ramp and call out your name to the whole ocean. The ocean, after a long moment, answers with a wave that soaks you to the skin. It seems to be laughing.', careful: 'You keep the Lantern high and watch. In the deep, lights blink in patterns, tower to tower, like a conversation about you. One of the patterns is a warning. One of them is an invitation.', talk: 'You lean over the rail and speak to the water. A head breaks the surface, sleek and grey, with old, clever eyes. "Sky-folk talk too much," it says. "But we will listen. Once."' },
    tbc: 'The tides of Korrath Deep are turning.',
  },
  {
    id: 'ember', name: 'The Ember Reach', lv: 'Lv 7–8', min: 7, scene: 'scene_ember',
    pitch: 'a volcanic forge-world',
    intro: [
      'The Ember Reach glows red from orbit. Rivers of fire wind between black mountains, and on every peak there is a forge, hammering day and night, sending up sparks like stars. The air tastes of iron.',
      'A flight of fire-winged figures rises from the nearest peak and forms up around the Lantern. Escort or guard, it is hard to say.',
    ],
    ways: [
      ['Let the escort lead you down.', 'a6_ember_escort', 'They bring you to the greatest forge of all, where a giant in a mask of black glass looks up from an anvil the size of a house. "A star-ship," she rumbles. "I have not seen one since the Long Dark began. Who did you steal it from?"'],
      ['Break away and land in the ash fields alone.', 'a6_ember_ash', 'The ash fields are full of wrecks: star-ships, dozens of them, picked to the bone. In the cockpit of one you find a log that ends mid-sentence: "the forges are not making weapons, they are making a door, and something on the other side is knocking-"'],
      ['Hail the forges and offer to trade.', 'a6_ember_trade', 'A voice like a bellows answers. "Trade? You have nothing we need, little ship. Except your heart-engine. That, we would take very gladly." The escort draws closer.'],
    ],
    acts: { bold: 'You meet their stare and don\'t blink. The fire-winged figures exchange glances, then bow, very slightly. Here, it seems, nerve counts for something.', careful: 'You keep your hands visible and your weapons sheathed. The escort relaxes a fraction. One of them, a young one with soot on her wings, sneaks you a look of pure curiosity.', talk: 'You ask them their names. Nobody has asked them that in a very long time. The eldest tells you hers, slowly, as if remembering it.' },
    tbc: 'The forges of the Ember Reach are waiting for you.',
  },
  {
    id: 'hollowmere', name: 'Hollowmere', lv: 'Lv 9–10', min: 9, scene: 'scene_hollowmere',
    pitch: 'a frozen, silent dead world',
    intro: [
      'Hollowmere is white and silent. A world of ice, with a dead sun hanging over it like a coin. No wind. No sound. The Lantern\'s song goes quiet as you descend, as if she is afraid to wake something.',
      'Under the ice, very deep, there are lights. They are moving.',
    ],
    ways: [
      ['Land at the frozen city on the horizon.', 'a6_hollowmere_city', 'The city is perfect and empty, every street and window rimed in frost. In the central square stand ten thousand statues of ice, all looking up at the sky. All looking at you. One of them, very slowly, turns its head.'],
      ['Cut down through the ice toward the lights.', 'a6_hollowmere_dig', 'Three days of cutting brings you to a hollow under the ice, warm and green, where a garden grows around a sleeping figure on a stone bed. She has silver hair and an old navigator\'s coat, and a compass in her hand, and she is breathing.'],
      ['Ask the Lantern why she is afraid.', 'a6_hollowmere_ask', '"This is where the Long Dark began," the ship says, very quietly. "This is where my first crew went down into the ice, and did not come back up. I should not have brought you here. I am sorry. I could not help it. Something is calling me."'],
    ],
    acts: { bold: 'You crunch out onto the ice and shout. The sound goes out across the dead world and does not come back. Then, far away, something under the ice knocks three times.', careful: 'You tread softly and speak in whispers. The cold creeps through your boots. Frost writes words on the Lantern\'s hull while you watch: STAY. STAY. STAY.', talk: 'You kneel and lay your palm flat on the ice and speak to whatever is listening below. The lights beneath you gather, slowly, like fish to a hand. They are listening.' },
    tbc: 'Something in the ice of Hollowmere has noticed you.',
  },
];

function planetNodes(p: Planet): StoryNode[] {
  const tbc = `a6_${p.id}_tbc`;
  return [
    {
      id: `a6_${p.id}`, scene: p.scene, title: `${p.name} (${p.lv})`,
      text: [`Suggested level: ${p.lv}.`, ...p.intro],
      variants: [{ if: { not: { minLevel: p.min } }, text: 'A cold feeling settles in your stomach. This place is dangerous, more than you are ready for yet. You can still go on, but nobody will make it easier for you.' }],
      choices: [
        ...p.ways.map(([text, id]) => ({ text, goto: id })),
        { text: 'Back to the star chart.', goto: 'a6_chart' },
      ],
    },
    ...p.ways.map(([, id, body]) => ({
      id, scene: p.scene, text: [body],
      choices: [
        { text: 'Step forward boldly.', goto: `a6_${p.id}_bold` },
        { text: 'Hang back and watch carefully.', goto: `a6_${p.id}_careful` },
        { text: 'Try to talk.', goto: `a6_${p.id}_talk` },
      ],
    })),
    ...(['bold', 'careful', 'talk'] as const).map((a) => ({ id: `a6_${p.id}_${a}`, scene: p.scene, text: [p.acts[a]], onEnter: [{ set: `a6_${p.id}_${a}` }], next: tbc })),
    {
      id: tbc, scene: p.scene, title: 'To Be Continued',
      text: [p.tbc, 'Your tale on this world will continue in a future chapter. You can return to the star chart and choose another world, in any order you like.'],
      onEnter: [{ world: { key: `planet_${p.id}`, val: 'visited' } }],
      ending: { id: p.id, title: `${p.name}: To Be Continued`, tone: 'good', cliffhanger: true },
    },
  ];
}

const hub: StoryNode[] = [
  {
    id: 'a6_start', scene: 'scene_starchart', title: 'Above Thalorin',
    text: [
      'The Lantern hangs in the dark above Thalorin. Below, the world is a blue-green marble streaked with cloud. You can just make out the silver smudge of the Hushwood. Above, there are more stars than there is black between them.',
      '{ship}',
    ],
    variants: [
      { if: { inParty: 'kestra' }, text: 'Kestra stands at the dome, her mother\'s compass in her hand. The needle points outward, toward the far stars. "Well?" she says, not looking at you. "Pick one. I don\'t care which. ...Hurry up."' },
      { if: { world: { key: 'ysolde', eq: 'alive' } }, text: 'Somewhere out there, Ysolde Thornvale is waiting.' },
    ],
    onEnter: [{ lyra: 'four worlds. one ship. no wrong answers, just different stories. where to?', mood: 'sincere' }],
    next: 'a6_chart',
  },
  {
    id: 'a6_chart', scene: 'scene_starchart', title: 'The Star Chart',
    text: [
      'The Lantern spreads her chart across the dome: four bright worlds, each with a warning in the ship\'s soft voice of how dangerous it is. You may go to any of them, in any order.',
      ...PLANETS.map((p) => `${p.name}, ${p.pitch}. Suggested ${p.lv}.`),
    ],
    variants: PLANETS.map((p) => ({ if: { world: { key: `planet_${p.id}`, eq: 'visited' } }, text: `You have been to ${p.name} before.` })),
    choices: [
      ...PLANETS.map((p) => ({ text: `Set a course for ${p.name} (${p.lv}).`, goto: `a6_${p.id}` })),
      { text: 'Turn back to Thalorin for now.', goto: 'a6_home' },
    ],
  },
  {
    id: 'a6_home', scene: 'scene_starchart', title: 'Homeward',
    text: ['You bring the Lantern down to the Hushwood and let her rest among the silver trees. The stars will still be there tomorrow.'],
    ending: { id: 'home', title: 'The Stars Can Wait', tone: 'good', cliffhanger: true },
  },
];

export const STARWARD_PLANETS = PLANETS.map((p) => ({ id: p.id, name: p.name, levelHint: p.lv, minLevel: p.min, start: `a6_${p.id}` }));

export const starward: Adventure = {
  id: 'starward',
  title: 'Starward: The Lantern\'s Chart',
  blurb: 'The Lantern flies. Four worlds glitter on her star chart: a singing glass moon, a drowned ocean, a forge-world of fire, and a dead world of ice. Go where you like, in any order. Each warns you how dangerous it is.',
  cover: 'scene_starchart',
  minLevel: 3,
  levelHint: 'Lv 3–10',
  requires: { if: { ship: 'launched' }, hint: 'Launch the Lantern in The Sleeping Star first.' },
  start: 'a6_start',
  resetPrefix: 'a6_',
  kind: 'tale',
  nodes: [...hub, ...PLANETS.flatMap(planetNodes)],
};
