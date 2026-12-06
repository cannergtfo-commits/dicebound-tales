import type { Cond, StoryNode } from '../../engine/types';
import { add, k } from './util';

// The Sleeping Star, part 4: Kestra Thornvale. Meeting, her glade, the compass, and the Trial of Three Arrows.
// Recruiting her needs ALL of: her mother's compass returned, respect >= 3, scorn < 3, and 2 of 3 trial arrows.
// Keeping the compass, scorn >= 3, or failing the trial loses her for this tale (a5_kestra_gone).
const fresh: Cond = { all: [{ notInParty: 'kestra' }, { notFlag: 'a5_kestra_gone' }] };
const scorned: Cond = { counter: { key: 'a5_scorn', gte: 3 } };
const notScorned: Cond = { counter: { key: 'a5_scorn', lt: 3 } };

export const kestraNodes: StoryNode[] = [
  {
    id: 'a5_hush_meet', scene: 'scene_hushwood', title: 'An Arrow in the Bark',
    text: [
      'An arrow thunks into the tree beside your head, close enough to part your hair. The fletching is white owl feather.',
      '"That was a warning." The voice comes from above. On a silver branch crouches a wood-elf woman in green and grey leathers, a longbow already drawn again, copper-red hair braided back from a face that would be lovely if it were not scowling quite so hard. "You\'re loud. You stomp. And you\'re in my forest. Explain yourself."',
    ],
    variants: [
      { if: { inParty: 'kestra' }, text: 'Kestra drops down from the branch beside you, unimpressed. "Relax. That was me reminding you to walk quieter. Again."' },
      { if: { all: [{ notInParty: 'kestra' }, { counter: { key: 'a5_respect', gte: 2 } }] }, text: 'Her eyes narrow, but less. "...I watched you on the way here. You\'re not completely useless. Don\'t let it go to your head."' },
      { if: { all: [{ notInParty: 'kestra' }, { counter: { key: 'a5_scorn', gte: 1 } }] }, text: 'Her lip curls. "I watched you on the way here, too. I wasn\'t impressed."' },
    ],
    onEnter: [{ set: 'a5_k_met' }, { if: { notInParty: 'kestra' }, lyra: 'oh, she\'s going to be trouble. the good kind. probably. keep your hands where she can see them.', mood: 'tease' }],
    choices: [
      { text: 'Walk on with her. She\'s with you already.', if: { inParty: 'kestra' }, effects: [{ set: 'a5_kestra_joined' }], goto: 'a5_hush_crossing' },
      { text: '"We mean no harm. We\'re after the goblins who\'ve been stealing iron."', if: fresh, effects: [...k(1)], goto: 'a5_kestra_talk' },
      { text: '"Do you always say hello with arrows? Because it\'s working. You\'re stunning."', if: fresh, effects: [{ set: 'a5_k_flirt' }], goto: 'a5_kestra_flustered' },
      { text: '"Point that somewhere else or I\'ll take it off you."', if: fresh, effects: [...k(-2)], goto: 'a5_kestra_cold' },
      { text: 'Say nothing. Study her instead.', if: fresh, check: { skill: 'insight', dc: 12, success: 'a5_kestra_wound', fail: 'a5_kestra_talk' } },
      { text: 'Hold up Mags\'s map. "We\'re trying to chart this place. Help us not get lost?"', if: { all: [fresh, { flag: 'a5_map' }] }, effects: [...k(1)], goto: 'a5_kestra_talk' },
    ],
  },
  {
    id: 'a5_kestra_flustered', scene: 'scene_hushwood',
    text: [
      'The bow wobbles. "W-what? I- you- that\'s not- " Her ears, which are long and pointed and currently scarlet, give her away completely. "Shut up! Nobody asked you! I\'m not- that\'s not how you talk to someone holding a bow!"',
      'She glares, which would be more effective if she weren\'t still blushing. "Fine. Talk. Quickly. And no more of... that."',
    ],
    next: 'a5_kestra_talk',
  },
  {
    id: 'a5_kestra_cold', scene: 'scene_hushwood',
    text: ['Her eyes go flat. "Try it." For a long moment neither of you moves. Then she is simply gone, the branch swaying, and a second arrow pins your sleeve to the tree. "Stay out of my way, and I\'ll stay out of yours. Mostly."'],
    onEnter: [{ damage: '1' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kestra_wound', scene: 'scene_hushwood',
    text: ['She holds the bow steady, but her left sleeve is dark and wet, and she keeps her weight off that side. Goblin arrow, by the look of the tear. She\'s been hurt for a day at least, and she\'d sooner die than mention it.'],
    onEnter: [{ set: 'a5_k_wound_seen' }],
    next: 'a5_kestra_talk',
  },
  {
    id: 'a5_kestra_talk', scene: 'scene_hushwood', title: 'Kestra Thornvale',
    text: [
      'She drops to the forest floor without a sound. Up close she is tall, lean as a bowstave, maybe twenty-four, with a scatter of freckles and eyes the green of deep water. "Kestra Thornvale," she says, as if daring you to make something of it. "This has been my family\'s wood for six hundred years."',
      '"The Rustgut goblins burned my camp in the spring. Their chief, Kragg, took my mother\'s compass. Starglass. She made it. It\'s the last thing of hers I had." Her jaw tightens. "I don\'t need help getting it back. I just haven\'t gotten it back yet."',
    ],
    choices: [
      { text: '"Then let\'s help each other. I\'ll get your mother\'s compass back."', if: { notFlag: 'a5_k_offer' }, effects: [{ set: 'a5_k_offer' }, ...k(1)], goto: 'a5_kestra_offer' },
      { text: '"What does the compass point to?"', if: { notFlag: 'a5_k_lore' }, effects: [{ set: 'a5_k_lore' }], goto: 'a5_kestra_lore' },
      { text: '"You\'re bleeding. Let me see that arm."', if: { all: [{ flag: 'a5_k_wound_seen' }, { notFlag: 'a5_k_healed' }] }, effects: [{ set: 'a5_k_healed' }], check: { skill: 'medicine', dc: 11, success: 'a5_kestra_healed', fail: 'a5_kestra_handsoff' } },
      { text: '"The guild sent us to find you. You\'re needed." (a lie)', if: { notFlag: 'a5_k_lied' }, effects: [{ set: 'a5_k_lied' }], check: { skill: 'deception', dc: 15, success: 'a5_kestra_talk', fail: 'a5_kestra_liar', successEffects: [...k(1)] } },
      { text: '"Fine. Stay out of our way."', effects: [...k(-1)], goto: 'a5_kestra_parting' },
    ],
  },
  {
    id: 'a5_kestra_lore', scene: 'scene_hushwood',
    text: [
      '"Up. Always up, at the same star, my whole life. My mother said our family came down from that star a long time ago, and one day it would come back for us." Kestra looks away. "She went looking for it when I was a child. She didn\'t come back."',
      '"Forty nights ago the needle moved. It points into the deep wood now. Down, not up. Something came back." She scowls at you. "That\'s more than I meant to say. Forget it."',
    ],
    onEnter: [{ set: 'a5_knows_ship' }],
    next: 'a5_kestra_talk',
  },
  {
    id: 'a5_kestra_healed', scene: 'scene_hushwood',
    text: ['She hisses, swears in Elvish, and lets you clean and bind it. "...It\'s fine. It was always fine." A pause. "Thank you. Don\'t make it weird."'],
    onEnter: [...k(1), { xp: 25 }],
    next: 'a5_kestra_talk',
  },
  {
    id: 'a5_kestra_handsoff', scene: 'scene_hushwood',
    text: ['You fumble the bandage and she yanks her arm back. "Hands off! I\'ve had worse from brambles." She binds it herself, one-handed and furious, faster than you could have.'],
    onEnter: [...k(-1)],
    next: 'a5_kestra_talk',
  },
  {
    id: 'a5_kestra_liar', scene: 'scene_hushwood',
    text: ['"The guild." Kestra\'s voice could frost glass. "The guild doesn\'t know I exist. Liars get one warning in my forest. That was it."'],
    onEnter: [...k(-2)],
    next: 'a5_kestra_talk',
  },
  {
    id: 'a5_kestra_offer', scene: 'scene_hushwood',
    text: [
      'Kestra studies you for a long time. "Kragg lairs in Rotroot Hollow, west of the white stones. If you get my compass back, actually back, in my hand, then... maybe I won\'t shoot you." She turns away. "My glade is past the stones. Not that I\'ll be waiting."',
      'She disappears into the trees. You get the distinct impression she will, in fact, be waiting.',
    ],
    onEnter: [{ set: 'a5_know_lair' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kestra_parting', scene: 'scene_hushwood',
    text: ['"Gladly." She\'s gone into the silver trees before you finish turning around. "My glade\'s past the white stones," floats back, grudgingly, "in case you get yourselves killed and need someone to tell your families."'],
    next: 'a5_hush_crossing',
  },

  // ---------------- Her glade ----------------
  {
    id: 'a5_kestra_glade', scene: 'scene_hushwood', title: 'Kestra\'s Glade',
    text: ['Past the white stones, in a glade of ferns, Kestra has built a camp that would be invisible from ten paces: a hammock, a fire pit lined with river stones, and a row of goblin helmets nailed to a tree like trophies. She is fletching arrows and doesn\'t look up.'],
    variants: [
      { if: { item: 'starcompass' }, text: 'Her eyes flick to the brass compass in your hand, and stay there. Her fingers stop moving.' },
      { if: { flag: 'a5_forest_burned' }, text: '"You burned my forest." She still doesn\'t look up. "I could smell it for a mile."' },
      { if: { flag: 'a5_k_flirt' }, text: '"Oh. It\'s you." She finds something very interesting about her arrow.' },
    ],
    choices: [
      { text: 'She stands as you approach, with an arrow nocked and her mind made up.', if: scorned, goto: 'a5_kestra_scorned' },
      { text: 'Hold out her mother\'s compass.', if: { all: [{ item: 'starcompass' }, notScorned] }, effects: [{ removeItem: 'starcompass' }, { set: 'a5_k_returned' }, { set: 'a5_k_directions' }, ...k(2)], goto: 'a5_kestra_compass' },
      { text: '"I need the compass to find the ship. I\'m keeping it."', if: { all: [{ item: 'starcompass' }, notScorned] }, goto: 'a5_kestra_betrayed' },
      { text: '"Let me prove myself. Whatever test you want."', if: { all: [{ flag: 'a5_k_returned' }, { counter: { key: 'a5_respect', gte: 3 } }, notScorned] }, lockedHint: 'She hasn\'t decided you\'re worth testing', goto: 'a5_trial' },
      { text: '"Come with us."', if: { all: [notScorned, { not: { all: [{ flag: 'a5_k_returned' }, { counter: { key: 'a5_respect', gte: 3 } }] } }] }, goto: 'a5_kestra_refuse' },
      { text: 'Leave her to her arrows.', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_kestra_refuse', scene: 'scene_hushwood',
    text: ['"With you?" Kestra snorts. "I don\'t even know you."'],
    variants: [
      { if: { notFlag: 'a5_k_returned' }, text: '"Bring me my mother\'s compass. Then we\'ll see. Maybe."' },
      { if: { all: [{ flag: 'a5_k_returned' }, { counter: { key: 'a5_respect', lt: 3 } }] }, text: '"You gave it back. That was... decent. It isn\'t enough. I\'ve watched you. I\'m not trusting my back to someone I don\'t respect."' },
    ],
    onEnter: [{ set: 'a5_k_refused' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kestra_compass', scene: 'scene_hushwood', title: 'Starglass',
    text: [
      'Kestra takes the compass in both hands, very carefully, as if it might break or vanish. The needle swings, steadies, and points east and down into the deep wood. For a moment her face is completely unguarded.',
      '"...You actually did it." She clears her throat, hard. "I mean. Obviously. It\'s not like it was difficult. For you. Probably." She turns her back on you, and her shoulders shake once. When she turns round again she is scowling, and her eyes are only a little red. "The ship is east, past the root-falls. Follow the stream where it runs warm. Don\'t get lost. It would be embarrassing for both of us."',
    ],
    onEnter: [{ xp: 100 }, { consequence: 'You returned Kestra Thornvale\'s Starglass Compass.' }, { lyra: 'she\'s not crying. there\'s something in her eye. it\'s a forest. there are a lot of things in a forest.', mood: 'sincere' }],
    choices: [
      { text: '"You could come with us. See where it points."', if: { counter: { key: 'a5_respect', gte: 3 } }, goto: 'a5_trial' },
      { text: '"It was the right thing to do."', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_kestra_betrayed', scene: 'scene_hushwood', title: 'Thief',
    text: [
      'Kestra goes very still. "That is my mother\'s." Her voice is perfectly quiet. "You got it back for me, and now you\'re keeping it. That makes you exactly the same as Kragg."',
      'She doesn\'t draw. That\'s somehow worse. "Get out of my glade. If I see you in my forest again, I won\'t aim for the tree."',
    ],
    onEnter: [{ set: 'a5_kestra_gone' }, ...k(-3), { consequence: 'You kept Kestra\'s mother\'s compass. She will never forgive you.' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kestra_scorned', scene: 'scene_hushwood',
    text: ['"I\'ve seen enough," Kestra says. "The way you treat people. The way you treat my forest." The arrow points at the ground between your feet. "Leave. Don\'t come back. I mean it."'],
    onEnter: [{ set: 'a5_kestra_gone' }, { consequence: 'Kestra Thornvale turned you out of her glade for good.' }],
    next: 'a5_hush_crossing',
  },

  // ---------------- Trial of Three Arrows ----------------
  {
    id: 'a5_trial', scene: 'scene_hushwood', title: 'The Trial of Three Arrows',
    text: [
      'Kestra pulls three white-fletched arrows from her quiver and pushes them point-down into the earth. "My mother\'s people had a custom. You don\'t walk with someone until they\'ve passed the three arrows: eyes, hands, heart. Fail two, and you leave my forest and never come back."',
      '"And don\'t think this means I like you. It means I\'m bored."',
    ],
    choices: [
      { text: '"I\'m ready."', goto: 'a5_trial1' },
      { text: '"Not today."', goto: 'a5_hush_crossing' },
    ],
  },
  {
    id: 'a5_trial1', scene: 'scene_hushwood', title: 'The First Arrow: Eyes',
    text: ['"There\'s a white stag in this wood. He\'s within two hundred paces of us right now. Find him before I count to a hundred." She starts counting. Loudly.'],
    choices: [
      { text: 'Stand dead still and look for the one thing that isn\'t a tree.', check: { skill: 'perception', dc: 13, success: 'a5_trial2', fail: 'a5_trial2', successEffects: [add('trial_pts'), { set: 'a5_t1' }], failEffects: [{ toast: 'The stag slips away' }] } },
      { text: 'Look for tracks and bent ferns.', check: { skill: 'survival', dc: 13, success: 'a5_trial2', fail: 'a5_trial2', successEffects: [add('trial_pts'), { set: 'a5_t1' }], failEffects: [{ toast: 'The stag slips away' }] } },
      { text: 'Watch her eyes instead. She knows where he is.', clever: true, check: { skill: 'insight', dc: 14, success: 'a5_trial2', fail: 'a5_trial2', successEffects: [add('trial_pts'), { set: 'a5_t1' }, { set: 'a5_t1_cheeky' }], failEffects: [{ toast: 'She keeps her eyes on you' }] } },
    ],
  },
  {
    id: 'a5_trial2', scene: 'scene_hushwood', title: 'The Second Arrow: Hands',
    text: ['Kestra points up at a silver branch hung with bell-shaped seed pods. "Hands. Cut one pod down without making the others ring. Or cross the branch end to end without a sound. Your choice."'],
    variants: [
      { if: { flag: 'a5_t1_cheeky' }, text: '"You watched ME to find him. That\'s cheating." A pause. "...It\'s also what I would have done. One arrow."' },
      { if: { all: [{ flag: 'a5_t1' }, { notFlag: 'a5_t1_cheeky' }] }, text: '"Hm. You found him. Lucky." She pulls up the first arrow and hands it to you.' },
      { if: { notFlag: 'a5_t1' }, text: '"Ninety-nine, a hundred. Too slow." She leaves the first arrow in the earth.' },
    ],
    choices: [
      { text: 'Take a shot at the stem of one pod.', check: { ability: 'dex', dc: 13, success: 'a5_trial3', fail: 'a5_trial3', successEffects: [add('trial_pts'), { set: 'a5_t2' }], failEffects: [{ toast: 'The pods chime' }] } },
      { text: 'Climb up and walk the branch, silent.', check: { skill: 'acrobatics', dc: 13, success: 'a5_trial3', fail: 'a5_trial3', successEffects: [add('trial_pts'), { set: 'a5_t2' }], failEffects: [{ toast: 'The pods chime' }] } },
      { text: '"Hands? Fine. Arm-wrestle me."', check: { skill: 'athletics', dc: 14, success: 'a5_trial3', fail: 'a5_trial3', successEffects: [add('trial_pts'), { set: 'a5_t2' }, { set: 'a5_t2_wrestle' }], failEffects: [{ toast: 'She slams your hand down' }] } },
    ],
  },
  {
    id: 'a5_trial3', scene: 'scene_hushwood', title: 'The Third Arrow: Heart',
    text: [
      'The light is going gold. Kestra sits down on a root and doesn\'t look at you. "Last one. Tell me why I should leave my forest. My mother left it. She never came back. Give me a reason that isn\'t stupid."',
    ],
    variants: [
      { if: { flag: 'a5_t2_wrestle' }, text: 'She\'s still rubbing her wrist. "That was a fluke," she mutters. "A complete fluke. One arrow."' },
      { if: { all: [{ flag: 'a5_t2' }, { notFlag: 'a5_t2_wrestle' }] }, text: '"Not one chime," she admits. "Fine. One arrow."' },
      { if: { notFlag: 'a5_t2' }, text: '"Everything in the forest heard that," she says. "Everything."' },
    ],
    choices: [
      { text: 'Listen to what she\'s really asking.', check: { skill: 'insight', dc: 13, success: 'a5_trial_end', fail: 'a5_trial_end', successEffects: [add('trial_pts'), { set: 'a5_t3' }, { set: 'a5_t3_insight' }] } },
      { text: '"Because your mother didn\'t find it alone. You won\'t be alone."', check: { skill: 'persuasion', dc: 13, success: 'a5_trial_end', fail: 'a5_trial_end', successEffects: [add('trial_pts'), { set: 'a5_t3' }] } },
      { text: '"Because I\'m asking. Because I want you there."', check: { ability: 'cha', dc: 15, success: 'a5_trial_end', fail: 'a5_trial_end', successEffects: [add('trial_pts'), { set: 'a5_t3' }, { set: 'a5_t3_bold' }] } },
      { text: '"Because someone as beautiful as you shouldn\'t hide in a forest."', effects: [...k(-1)], goto: 'a5_trial_end' },
    ],
  },
  {
    id: 'a5_trial_end', scene: 'scene_hushwood', title: 'The Verdict',
    text: ['Kestra stands. The arrows you earned are in her hand. The rest are still in the earth.'],
    variants: [
      { if: { flag: 'a5_t3_insight' }, text: '"You\'re not asking me to leave home," you say. "You\'re asking whether, if you go, someone will come back for you." She opens her mouth, shuts it, and turns bright red to the ears.' },
      { if: { flag: 'a5_t3_bold' }, text: 'She stares at you like you\'ve slapped her. Then, very quietly: "...Idiot. You can\'t just say things like that."' },
      { if: { all: [{ flag: 'a5_t3' }, { notFlag: 'a5_t3_insight' }, { notFlag: 'a5_t3_bold' }] }, text: 'She is quiet a long time. "...That\'s not stupid," she finally says. "I hate that it\'s not stupid."' },
      { if: { notFlag: 'a5_t3' }, text: '"That\'s it?" She looks away. "That\'s what I thought."' },
    ],
    choices: [
      { text: 'Wait for her answer.', if: { counter: { key: 'a5_trial_pts', gte: 2 } }, goto: 'a5_kestra_joins' },
      { text: 'Wait for her answer.', if: { counter: { key: 'a5_trial_pts', lt: 2 } }, goto: 'a5_kestra_fail' },
    ],
  },
  {
    id: 'a5_kestra_joins', scene: 'scene_hushwood', title: 'Kestra Joins',
    text: [
      'Kestra shoves the arrows into her quiver, shoulders her bow, and kicks dirt over her fire. "Well? Are we going or not? Honestly. You\'re so slow."',
      '"And d-don\'t misunderstand! I\'m coming because my mother\'s compass points that way and you\'d get yourself killed without me. That\'s all. That\'s the entire reason."',
    ],
    onEnter: [{ set: 'a5_kestra_joined' }, { set: 'a5_k_directions' }, { join: 'kestra' }, { xp: 150 }, { consequence: 'Kestra Thornvale passed you through the Trial of Three Arrows and joined you.' }, { lyra: 'she said "don\'t misunderstand." we all heard it. nobody misunderstood.', mood: 'smug' }],
    next: 'a5_hush_crossing',
  },
  {
    id: 'a5_kestra_fail', scene: 'scene_hushwood', title: 'The Arrows Stay in the Earth',
    text: [
      '"No." Kestra says it gently, which is the worst part. "You\'re not bad. You\'re just not ready, and I won\'t bury anyone else who wasn\'t ready." She pulls the last arrows out of the earth and puts them away.',
      '"Go find your ship. Don\'t come back to my glade." She turns away before you can see her face. "...Try not to die. It would be annoying."',
    ],
    onEnter: [{ set: 'a5_kestra_gone' }, { set: 'a5_kestra_failed' }, { consequence: 'You failed Kestra\'s Trial of Three Arrows. She will not walk with you.' }, { lyra: 'some doors only open once. this one\'s closed. walk on, and keep your chin up.', mood: 'sincere' }],
    next: 'a5_hush_crossing',
  },
];
