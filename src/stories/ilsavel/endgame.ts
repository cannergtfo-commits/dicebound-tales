import type { StoryNode } from '../../engine/types';
import { EV, THREAT_DONE, day } from './common';

export const endgame: StoryNode[] = [
  {
    id: 'a4_move', scene: 'scene_palace', title: 'Make Your Move',
    text: ['You have learned what you can. Time to act. How do you bring down Lord Caelith Morvaine?'],
    variants: [
      { if: { counter: { key: 'a4_evidence', lt: 1 } }, text: 'You have no hard evidence. Whatever you do, it will be your word against the hero of the Deep Halls.' },
      { if: EV(3), text: 'Your evidence is overwhelming. The trick now is to use it well.' },
      { if: { flag: 'a4_know_snivvik' }, text: 'You know something nobody else does: Morvaine is not the master here. He is the puppet.' },
    ],
    choices: [
      { text: 'Expose him before all Ilsavel at the Moonfall Gala.', if: { any: [{ flag: 'a4_gala_invite' }, { flag: 'a4_audience' }, { inParty: 'nyssa' }, { race: ['elf'] }] }, tag: 'Politics · Public', goto: 'a4_gala' },
      { text: 'Bring formal charges before the High Council. (1 day)', if: { notFlag: 'a4_outlaw' }, tag: 'Politics · Trial', goto: 'a4_council' },
      { text: 'Arrest him tonight with the Queen\'s writ.', if: { item: 'queenwrit' }, tag: 'Politics · Queen', goto: 'a4_arrest' },
      { text: 'Visit him privately with your proof.', if: { any: [{ item: 'boneledger' }, { item: 'whisperstone' }, { item: 'testimony' }] }, tag: 'Politics · Blackmail', goto: 'a4_blackmail' },
      { text: 'Invoke the Rite of Silver: challenge him to a duel.', if: { any: [{ race: ['elf'] }, { inParty: 'seraphine' }, { item: 'queenwrit' }] }, tag: 'Fight · Duel', goto: 'a4_duel_challenge' },
      { text: 'Not yet. Return to the city.', goto: 'a4_city' },
    ],
  },
  {
    id: 'a4_gala', scene: 'scene_palace', title: 'The Moonfall Gala',
    text: ['The palace terraces are a sea of silver lanterns. Elves in silks the colour of moonlight dance beside the falls. Lord Morvaine, elegant in violet, is giving a toast to the Queen. Every eye in Ilsavel is on him.'],
    banter: [
      { who: 'thessaly', text: 'Darling. A gala, a villain, a dramatic reveal. I have waited my WHOLE LIFE for this.' },
      { who: 'caddoc', text: 'I used to dread these things. Now I only dread the speeches.' },
      { who: 'sela', text: 'Three different people have asked if I am "the help". I am going to shoot someone.' },
      { who: 'posy', text: 'The canapés are tiny. TINY. How does anyone fight a necromancer on this?' },
    ],
    choices: [
      { text: 'Lay out the evidence before the Queen and the Houses.', if: EV(3), goto: 'a4_reveal' },
      { text: 'Hold up the whisper-stone and let the Gala hear Snivvik laugh.', if: { item: 'whisperstone' }, tag: 'Clever', clever: true, effects: [{ set: 'a4_stone_heard' }], goto: 'a4_reveal' },
      { text: 'Sing the truth to the whole Gala. (Performance)', if: { all: [{ cls: ['bard'] }, EV(1)] }, check: { skill: 'performance', dc: 14, adv: { inParty: 'thessaly' }, advNote: 'Duet with Thessaly', success: 'a4_reveal', fail: 'a4_framed' }, clever: true },
      { text: 'Accuse him with what you have. (Persuasion)', if: { counter: { key: 'a4_evidence', lt: 3 } }, check: { skill: 'persuasion', dc: 17, adv: EV(2), advNote: 'Some proof', dis: { counter: { key: 'a4_evidence', lt: 1 } }, disNote: 'No proof at all', success: 'a4_reveal', fail: 'a4_framed' } },
    ],
  },
  {
    id: 'a4_council', scene: 'scene_palace', title: 'Before the High Council',
    text: ['The High Council of Five Houses sits in a crescent of silver chairs. Morvaine sits in the fifth, perfectly calm. "Speak, visitor," says the eldest. The hearing will take all day.'],
    onEnter: [day(1)],
    variants: [
      { if: { flag: 'a4_ithiel_safe' }, text: 'Loremaster Ithiel stands beside you, shaking but upright, ready to testify.' },
      { if: { inParty: 'seraphine' }, text: 'Captain Seraphine stands at your shoulder in full silver. The Guard is watching.' },
      { if: { race: ['halforc', 'tiefling'] }, text: 'Two councillors whisper behind their hands as you step forward. You can guess what they are saying.' },
      { if: { race: ['elf'] }, text: 'The eldest councillor nods to you as kin. It counts for something here.' },
    ],
    choices: [
      { text: 'Present your case. (Persuasion)', check: { skill: 'persuasion', dc: 16, adv: { any: [EV(3), { all: [EV(2), { any: [{ inParty: 'seraphine' }, { race: ['elf'] }, { flag: 'a4_ithiel_safe' }] }] }] }, advNote: 'Strong case', dis: { any: [{ counter: { key: 'a4_evidence', lt: 1 } }, { race: ['halforc', 'tiefling'] }] }, disNote: 'Prejudice or no proof', success: 'a4_reveal', fail: 'a4_framed' } },
      { text: 'Recite the precedents of the Treaty of Nine Falls. (History)', if: EV(2), check: { skill: 'history', dc: 14, adv: { bg: ['scholar'] }, advNote: 'Scholar', success: 'a4_reveal', fail: 'a4_framed' } },
    ],
  },
  {
    id: 'a4_framed', scene: 'npc_morvaine', title: 'The Hero of the Deep Halls',
    text: ['Morvaine rises, sorrowful and splendid. "This stranger was seen skulking near my family crypt. Now they come here with fantasies, on the eve of our Gala. Who sent you, visitor? Goblins?" Laughter. The guards step closer. It is your word against a legend, and the legend is winning.'],
    choices: [
      { text: 'Submit to the Queen\'s judgement.', goto: 'a4_end_exiled' },
      { text: 'Bolt through the crowd. (Acrobatics)', check: { skill: 'acrobatics', dc: 14, adv: { inParty: 'nyssa' }, advNote: 'Nyssa clears a path', success: 'a4_outlaw', fail: 'a4_end_exiled' } },
    ],
  },
  {
    id: 'a4_outlaw', scene: 'scene_ilsavel', title: 'Outlaw in Silver',
    text: ['You escape over the rooftops. By morning, your face is on posters on the Gilded Stair. The palace is closed to you. Whatever you do now, you do in the shadows.'],
    onEnter: [{ set: 'a4_outlaw' }, { set: 'a4_marked' }, day(1)],
    next: 'a4_city',
  },
  {
    id: 'a4_reveal', scene: 'npc_morvaine', title: 'The Mask Slips',
    text: ['The hall goes silent. Morvaine looks at the proof, and at the faces turning away from him, and his own face falls apart.'],
    variants: [
      { if: { flag: 'a4_stone_heard' }, text: 'From the whisper-stone, Snivvik\'s voice giggles across the hall: "...the elf-lord thinks he is the master. Hee." Morvaine flinches as if struck.' },
      { if: { flag: 'a4_know_lie' }, text: 'You tell him what Snivvik said: there is no bringing back the dead. Lirael and Aren are gone. They were always gone.' },
      { if: { flag: 'a4_grief_known' }, text: 'The Queen whispers his wife\'s name. "Caelith. Oh, Caelith."' },
    ],
    onEnter: [{ xp: 300 }],
    choices: [
      { text: '"You were used, my lord. Help us stop the goblin, and start making amends." (Persuasion)', if: { flag: 'a4_know_snivvik' }, check: { skill: 'persuasion', dc: 14, adv: { any: [{ item: 'whisperstone' }, { flag: 'a4_know_lie' }, { flag: 'a4_morvaine_doubts' }] }, advNote: 'He knows you are right', success: 'a4_redeem', fail: 'a4_justice' } },
      { text: 'Let the Queen\'s justice take its course.', goto: 'a4_justice' },
      { text: 'Demand his execution for the dead he raised.', effects: [{ set: 'a4_demand_death' }, { approve: { id: 'caddoc', n: -1 } }], goto: 'a4_justice' },
    ],
  },
  {
    id: 'a4_justice', scene: 'npc_queen', title: 'Justice',
    text: ['Silver Guards close around Morvaine. He does not resist. The Queen\'s voice does not shake. Only her hands do.'],
    variants: [{ if: { not: THREAT_DONE }, text: 'But as the guards lead him out, a horn sounds from the lower city. Then another. Snivvik is not waiting for his puppet any more.' }],
    choices: [
      { text: 'Let him face the Queen\'s judgement in full.', if: { all: [THREAT_DONE, { notFlag: 'a4_demand_death' }] }, goto: 'a4_end_exposed' },
      { text: 'See the sentence carried out.', if: { all: [THREAT_DONE, { flag: 'a4_demand_death' }] }, goto: 'a4_end_executed' },
      { text: 'The horns! To the Deepsilver Gate!', if: { not: THREAT_DONE }, effects: [{ set: 'a4_morvaine_jailed' }], goto: 'a4_siege_start' },
    ],
  },
  {
    id: 'a4_redeem', scene: 'npc_morvaine', title: 'The Penitent Lord',
    text: ['Morvaine kneels before the Queen. "I wanted my family back. A goblin promised me the impossible, and I believed it because I wanted to." He looks up at you. "Let me undo it. I can take you to him. The dead will answer me one last time, and this time they will fight for Ilsavel."'],
    onEnter: [{ set: 'a4_redeemed' }, { xp: 200 }, { lyra: 'he kneels in the mist of the falls and weeps for what he did. I may be crying too. it\'s the waterfall mist. shut up.', mood: 'sincere' }],
    banter: [{ who: 'caddoc', text: 'I know that look. Let him try. Someone let me try, once.' }],
    choices: [
      { text: 'Go with him to end Snivvik.', if: { notFlag: 'a4_snivvik_dead' }, goto: 'a4_final_snivvik' },
      { text: 'Snivvik is already dead. Let him make amends in peace.', if: { flag: 'a4_snivvik_dead' }, goto: 'a4_end_redeemed' },
    ],
  },
  {
    id: 'a4_final_snivvik', scene: 'scene_warrens', title: 'The Last Lantern',
    text: ['Morvaine raises the bone lantern for the last time. Behind you, the crypt dead march into the Gnawholes, and Snivvik\'s junk throne is suddenly surrounded by very old, very angry elven knights. "My LORD!" Snivvik squeals. "My dear lord, Snivvik can explain!"'],
    combat: { enemies: ['snivvik', 'warrengoblin', 'warrengoblin', 'goblinsneak'], boss: true, allies: [{ id: 'morvaineally' }, { id: 'silverguard', if: { flag: 'a4_ally_guard' } }], win: 'a4_end_redeemed', lose: 'a4_end_defeat' },
  },
  {
    id: 'a4_arrest', scene: 'scene_manor', title: 'The Queen\'s Writ',
    text: ['You climb Vesper Ridge with a squad of the Silver Guard and the Queen\'s writ. Morvaine meets you in his garden. He reads the writ, folds it neatly, and raises the bone lantern. "I am sorry," he says, and means it. "I cannot stop now. I am so close."'],
    combat: { enemies: ['morvaine', 'skeleton', 'skeleton'], boss: true, allies: [{ id: 'silverguard' }], weaken: { if: { flag: 'a4_lantern_broken' }, hpPct: 0.7, note: 'His lantern is broken. His dead are few.' }, win: 'a4_reveal', lose: 'a4_end_defeat', flee: 'a4_city', fleeDc: 12 },
  },
  {
    id: 'a4_blackmail', scene: 'npc_morvaine', title: 'A Private Audience',
    text: ['Morvaine receives you in his study, alone, by violet lamplight. He looks at your proof for a long time. "What do you want?" he asks.'],
    banter: [{ who: 'nyssa', text: 'Careful. Men like this pay well, and then they pay you back.' }],
    choices: [
      { text: '"Five hundred gold, and I forget I was ever here."', effects: [{ gold: 500 }, { set: 'a4_bribed' }], goto: 'a4_end_puppet' },
      { text: '"Call off whatever you are planning. Now." (Intimidation)', check: { skill: 'intimidation', dc: 15, adv: EV(3), advNote: 'Overwhelming proof', success: 'a4_blackmail_win', fail: 'a4_duel_fight' } },
      { text: '"The goblin is lying to you. Nothing he has can bring them back." (Insight)', if: { any: [{ flag: 'a4_know_lie' }, { flag: 'a4_grief_known' }, { flag: 'a4_know_snivvik' }] }, check: { skill: 'insight', dc: 13, adv: { item: 'whisperstone' }, advNote: 'You can let him hear it', success: 'a4_redeem', fail: 'a4_duel_fight' } },
    ],
  },
  {
    id: 'a4_blackmail_win', scene: 'npc_morvaine', title: 'Checkmate',
    text: ['Morvaine sags. "Very well. The gate stays shut." He writes a confession in his own hand and gives it to you. "Take it to my cousin. I will be here."'],
    onEnter: [{ xp: 200 }],
    next: 'a4_justice',
  },
  {
    id: 'a4_duel_challenge', scene: 'scene_palace', title: 'The Rite of Silver',
    text: ['By the oldest law of Ilsavel, any elf may challenge another to the Rite of Silver, and outsiders may fight with a sponsor\'s blessing. You throw your glove at Morvaine\'s feet on the palace steps. A crowd gathers. He smiles, almost relieved. "At last. Something honest."'],
    variants: [{ if: { not: { race: ['elf'] } }, text: 'Your sponsor stands beside you. A non-elf invoking the Rite is a scandal. The crowd loves it.' }],
    next: 'a4_duel_fight',
  },
  {
    id: 'a4_duel_fight', scene: 'npc_morvaine', title: 'Duel with the Warden',
    text: ['Morvaine lifts the bone lantern and violet fire curls around his hand. "Then let us end it."'],
    combat: { enemies: ['morvaine'], boss: true, weaken: { if: { flag: 'a4_lantern_broken' }, hpPct: 0.75, note: 'Without his lantern, he is only a mage.' }, win: 'a4_duel_won', lose: 'a4_duel_lost' },
  },
  {
    id: 'a4_duel_won', scene: 'npc_morvaine', title: 'The Warden Falls',
    text: ['Morvaine drops to one knee, the lantern rolling away from his hand. "Finish it," he says.'],
    onEnter: [{ xp: 250 }],
    choices: [
      { text: 'Spare him and hand him to the Queen.', goto: 'a4_reveal' },
      { text: 'Finish it.', effects: [{ set: 'a4_demand_death' }, { approve: { id: 'seraphine', n: -1 } }, { approve: { id: 'caddoc', n: -1 } }], goto: 'a4_justice' },
    ],
  },
  {
    id: 'a4_duel_lost', scene: 'npc_morvaine', title: 'Beaten',
    text: ['You fall. Morvaine stands over you, breathing hard. "I will not kill a guest," he says. "But I will see you gone."'],
    next: 'a4_end_exiled',
  },
  // ---- the siege ----
  {
    id: 'a4_siege_start', scene: 'scene_ilsavel_sacked', title: 'The Horns of Ilsavel',
    text: ['Fire on the lower terraces. The Deepsilver Gate stands open, and goblins and orcs are pouring up the white stairs.'],
    variants: [
      { if: { flag: 'a4_tunnels_sealed' }, text: 'Thanks to the collapsed tunnel, the goblins are few: most of them are stuck in the dark, digging.' },
      { if: { flag: 'a4_ghorza_turned' }, text: 'No orc war-drums. Ghorza kept her word: only a few greedy raiders came.' },
      { if: { flag: 'a4_defense_ready' }, text: 'The walls are lined with defenders: you prepared Ilsavel well.' },
      { if: { counter: { key: 'a4_day', gte: 7 } }, text: 'You are late. The lower city is already burning.' },
      { if: { world: { key: 'dragon', eq: 'ally' } }, text: 'A roar splits the sky. Cindermaw is diving out of the clouds toward the orc lines.' },
      { if: { world: { key: 'stonehorn', eq: 'allied' } }, text: 'Hrolva Stonehorn and her bulls come thundering up the mountain road. They heard the horns.' },
    ],
    onEnter: [{ lyra: 'the horns sound, the gate groans, and the first torches crest the ridge. hold the line. I believe in you. mostly.', mood: 'sincere' }],
    choices: [
      { text: 'Hold the Deepsilver Gate!', goto: 'a4_gate_fight' },
      { text: 'It is too late. Help the people escape up the falls.', if: { counter: { key: 'a4_day', gte: 7 } }, goto: 'a4_end_sacked' },
    ],
  },
  {
    id: 'a4_gate_fight', scene: 'foe_orc_raider', title: 'Battle at the Deepsilver Gate',
    text: ['The white stair is slick with mist and worse. Raiders and goblins come up it in a howling wave.'],
    combat: {
      enemies: ['orcraider', 'orcraider', 'warrengoblin', 'warrengoblin'],
      allies: [{ id: 'silverguard', if: { flag: 'a4_ally_guard' } }, { id: 'minotaurally', if: { world: { key: 'stonehorn', eq: 'allied' } } }, { id: 'orcally', if: { world: { key: 'grimfang', eq: 'yours' } } }],
      weaken: { if: { any: [{ flag: 'a4_tunnels_sealed' }, { flag: 'a4_defense_ready' }, { flag: 'a4_ghorza_turned' }, { world: { key: 'dragon', eq: 'ally' } }] }, hpPct: 0.65, note: 'Your preparations thin the wave.' },
      win: 'a4_gate_held', lose: 'a4_end_sacked', flee: 'a4_end_sacked', fleeDc: 12,
    },
  },
  {
    id: 'a4_gate_held', scene: 'scene_ilsavel_sacked', title: 'The Gate Holds',
    text: ['The first wave breaks on the stair.'],
    variants: [{ if: { notFlag: 'a4_ghorza_turned' }, text: 'Then the war-drums. Ghorza Ironjaw herself comes up the stair, cleaver-axe on her shoulder.' }],
    choices: [
      { text: 'Face the warlord.', if: { notFlag: 'a4_ghorza_turned' }, goto: 'a4_ghorza_fight' },
      { text: 'Climb to the palace. Find the puppet-master.', if: { flag: 'a4_ghorza_turned' }, goto: 'a4_final' },
    ],
  },
  {
    id: 'a4_ghorza_fight', scene: 'npc_ghorza', title: 'Ghorza Ironjaw',
    text: ['"Little defender," Ghorza laughs. "Let us see if you are worth a song."'],
    combat: { enemies: ['ghorza', 'orcraider'], boss: true, allies: [{ id: 'silverguard', if: { flag: 'a4_ally_guard' } }], weaken: { if: { any: [{ world: { key: 'dragon', eq: 'ally' } }, { flag: 'a4_ally_miners' }] }, hpPct: 0.65, note: 'Dragonfire or dwarven hammers have already scattered her guard.' }, win: 'a4_final', lose: 'a4_end_sacked', flee: 'a4_end_sacked', fleeDc: 14 },
  },
  {
    id: 'a4_final', scene: 'scene_palace', title: 'The Puppet-Master\'s Gambit',
    text: ['In the throne hall, among silver and birch-stone, you find the last of them: risen elven knights around the moonstone throne, and the Queen backed against it with her sword drawn.'],
    variants: [
      { if: { notFlag: 'a4_snivvik_dead' }, text: 'On the throne itself sits Snivvik in his stolen purple robes. "Too late, too late!" he sings. "Snivvik will sit in the pretty chair!"' },
      { if: { flag: 'a4_snivvik_dead' }, text: 'Leading them is Grizzik, Snivvik\'s apprentice, wearing his dead master\'s robes and his master\'s smile.' },
      { if: { flag: 'a4_morvaine_jailed' }, text: 'Morvaine is in chains in the corner. "I am sorry," he whispers. "He never needed me at all."' },
    ],
    choices: [
      { text: 'Strike down the puppet-master!', if: { notFlag: 'a4_snivvik_dead' }, goto: 'a4_final_fight' },
      { text: 'End the apprentice and his dead!', if: { flag: 'a4_snivvik_dead' }, goto: 'a4_final_fight2' },
    ],
  },
  {
    id: 'a4_final_fight', scene: 'npc_snivvik', title: 'Snivvik on the Moonstone Throne',
    text: ['Snivvik raises his staff. The green strings pull taut, and the dead knights march.'],
    combat: { enemies: ['snivvik', 'barrowknight', 'skeleton'], boss: true, allies: [{ id: 'silverguard', if: { flag: 'a4_ally_guard' } }], weaken: { if: { any: [{ flag: 'a4_lantern_broken' }, { flag: 'a4_ally_temple' }] }, hpPct: 0.7, note: 'Moonwell light and the broken lantern weaken the dead.' }, win: 'a4_end_defended', lose: 'a4_end_defeat' },
  },
  {
    id: 'a4_final_fight2', scene: 'scene_palace', title: 'The Apprentice',
    text: ['"Master is dead, so Grizzik is master now!" The apprentice cackles, and the dead knights march.'],
    combat: { enemies: ['grizzik', 'barrowknight', 'skeleton'], boss: true, allies: [{ id: 'silverguard', if: { flag: 'a4_ally_guard' } }], weaken: { if: { any: [{ flag: 'a4_lantern_broken' }, { flag: 'a4_ally_temple' }] }, hpPct: 0.7, note: 'Moonwell light and the broken lantern weaken the dead.' }, win: 'a4_end_defended', lose: 'a4_end_defeat' },
  },
  // ---- endings ----
  {
    id: 'a4_end_exposed', scene: 'scene_ilsavel', title: 'The Silver Truth',
    text: [
      'Lord Morvaine is tried in the open, before the Council and the Queen, and confesses everything. The dead of Vesper Ridge are laid to rest with silver bells. The goblin plot dies in the dark where it was born, without a single arrow fired at the city walls.',
      'On the last night of the Gala, Queen Aerineth names you Friend of the Nine Falls, and the city sings a song about a visitor who would not look away.',
    ],
    onEnter: [{ world: { key: 'ilsavel', val: 'saved' } }, { world: { key: 'morvaine', val: 'imprisoned' } }, { xp: 900 }, { gold: 300 }, { item: 'cloakprot2' }, { attitude: { npc: 'aerineth', n: 3 } }, { consequence: 'You exposed Lord Morvaine peacefully; Ilsavel never knew how close it came.' }, { if: { flag: 'a4_ithiel_safe' }, consequence: 'Loremaster Ithiel wrote the history of the plot.' }],
    ending: { id: 'exposed', title: 'The Silver Truth', tone: 'triumph' },
  },
  {
    id: 'a4_end_redeemed', scene: 'scene_ilsavel', title: 'The Penitent Lord',
    text: [
      'Snivvik\'s strings are cut. Lord Morvaine lays the bone lantern on the Moonwell steps and breaks it with his own hands. His dead lie down. He gives up his House, his title and his lands, and goes to tend the graves of Vesper Ridge for as long as elves live, which is a very long time.',
      'Sometimes, they say, he talks to two graves at the end of the row, and he is not sad when he does it.',
    ],
    onEnter: [{ world: { key: 'ilsavel', val: 'redeemed' } }, { world: { key: 'morvaine', val: 'redeemed' } }, { xp: 1000 }, { gold: 250 }, { item: 'moonsilver' }, { attitude: { npc: 'aerineth', n: 3 } }, { consequence: 'Lord Morvaine was redeemed and atoned for his crimes.' }],
    ending: { id: 'redeemed', title: 'The Penitent Lord', tone: 'triumph' },
  },
  {
    id: 'a4_end_executed', scene: 'scene_palace', title: 'Justice at Nine Falls',
    text: [
      'Lord Caelith Morvaine is executed at dawn by the old law, with the Queen present and not looking away. The city is safe. The Gala goes on, a little quieter.',
      'Ilsavel remembers you as the visitor who brought justice. Some remember you as the visitor who brought only justice.',
    ],
    onEnter: [{ world: { key: 'ilsavel', val: 'justice' } }, { world: { key: 'morvaine', val: 'executed' } }, { xp: 800 }, { gold: 250 }, { consequence: 'Lord Morvaine was executed for necromancy and treason.' }],
    ending: { id: 'executed', title: 'Justice at Nine Falls', tone: 'bitter' },
  },
  {
    id: 'a4_end_defended', scene: 'scene_ilsavel', title: 'The Gates Held',
    text: [
      'The shaman falls at the foot of the moonstone throne, and every risen knight in Ilsavel collapses with him. By dawn, the warband is running for the passes. The lower terraces are scorched, but the falls still sing.',
      'The Queen knights you on the broken stair, in front of the soldiers who fought beside you. "You were a guest," she says. "Now you are ours."',
    ],
    onEnter: [{ world: { key: 'ilsavel', val: 'defended' } }, { if: { notFlag: 'a4_morvaine_jailed' }, world: { key: 'morvaine', val: 'fled' } }, { if: { flag: 'a4_morvaine_jailed' }, world: { key: 'morvaine', val: 'imprisoned' } }, { xp: 1000 }, { gold: 300 }, { item: 'silverplate' }, { attitude: { npc: 'aerineth', n: 2 } }, { consequence: 'You held the Deepsilver Gate when Ilsavel was attacked.' }],
    ending: { id: 'defended', title: 'The Gates Held', tone: 'good' },
  },
  {
    id: 'a4_end_puppet', scene: 'npc_snivvik', title: 'The Puppet Throne',
    text: ['You leave Ilsavel five hundred gold richer. A month later, news reaches you on the road: the Deepsilver Gate was opened on Gala night. The Queen is "resting". Lord Morvaine rules as Regent, with violet eyes, and at his side, in purple robes, sits a goblin advisor whom everyone is very careful to call "my lord".'],
    onEnter: [{ world: { key: 'ilsavel', val: 'puppet' } }, { world: { key: 'morvaine', val: 'regent' } }, { xp: 300 }, { approve: { id: 'seraphine', n: -5 } }, { approve: { id: 'nyssa', n: -3 } }, { approve: { id: 'caddoc', n: -3 } }, { consequence: 'You took Morvaine\'s gold. A goblin now pulls the strings of Ilsavel.' }],
    ending: { id: 'puppet', title: 'The Puppet Throne', tone: 'dark' },
  },
  {
    id: 'a4_end_sacked', scene: 'scene_ilsavel_sacked', title: 'Silverfall Burns',
    text: [
      'Ilsavel burns. You fight a retreat up the falls, carrying who you can, while orcs loot the silver halls and goblins dance on the moonstone throne. The Queen escapes with a few hundred of her people into the high snows.',
      'The nine falls run grey with ash for a season. Elves will sing about this night for a thousand years, and they will not sing it kindly.',
    ],
    onEnter: [{ world: { key: 'ilsavel', val: 'burned' } }, { xp: 400 }, { consequence: 'Ilsavel, City of Nine Falls, was sacked by goblins and orcs.' }],
    ending: { id: 'sacked', title: 'Silverfall Burns', tone: 'bitter' },
  },
  {
    id: 'a4_end_exiled', scene: 'scene_whisperwood', title: 'Exile in Silver Chains',
    text: ['The Silver Guard escorts you to the edge of the Whisperpine Woods in silver chains and leaves you there, banished on pain of death. You never learn exactly what happened on Gala night. Rumours drift down the mountain: a regent, a goblin, a city with violet eyes.'],
    onEnter: [{ world: { key: 'ilsavel', val: 'exiled' } }, { xp: 200 }, { consequence: 'You were framed and exiled from Ilsavel.' }],
    ending: { id: 'exiled', title: 'Exile in Silver Chains', tone: 'dark' },
  },
  {
    id: 'a4_end_defeat', scene: 'scene_crypt', title: 'The Last Lantern',
    text: ['You fall in the City of Nine Falls. Somewhere a bone lantern burns a little brighter. The story of Ilsavel ends here, for now.'],
    onEnter: [{ world: { key: 'ilsavel', val: 'fallen' } }],
    ending: { id: 'defeat', title: 'The Last Lantern', tone: 'defeat' },
  },
];
