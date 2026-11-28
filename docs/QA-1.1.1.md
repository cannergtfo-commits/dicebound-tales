# QA pass: Dicebound Tales 1.1.1 (pre-release)

Driven with headless Chrome (Playwright) against the real built UI (`dist/index.html`), using phone
viewports 390x844, 360x640 and 320x568. The bot (`scripts/qa/qalib.py`) plays like a player: it makes
choices, fights, drinks potions, camps, levels up, uses Redo on death, and after every step checks for
JS errors, unfilled `{placeholders}`, `undefined`/`NaN`, horizontal overflow, clipped text, broken images,
dead ends, softlocks, choices that change nothing, and Lyra/toast overlap.
Raw results: `docs/qa-1.1.1-data/*.json`. Screenshots: `/workspace/dnd-quest-shots/qa_*`.

## Status (updated as we go)
- [x] Runs 1-13 played (see table)
- [x] Missions, daily board, shop and hourglass, bag items, Redo (story, combat, death), reloads, permadeath and Hall, new hero
- [x] Installing over real 1.0.0 (first), 1.0.0 (release) and 1.1.0 saves
- [x] Screen tour at 360x640 and 320x568
- [x] Fixes 1-5 committed (see bug list)
- [x] Extra runs: Red Claw and Drakenspire good-ending routes (14, 15) and a UI check of fix 5 (`scripts/qa/double_death.py`: die → Redo → die → Redo → die with 0 left, as expected)
- [x] APK rebuilt as 1.1.1 (versionCode 3), since 1.1.1 was never published. v2 signature verified. 4,216,790 bytes, SHA-256 f79e5f4be757be9b03f2315e933ffba19af24629619cfd5e59602706d0ccab30 (Nov 28, 12:26 AM PST). Tests 136/136, story check ALL GOOD.

## Runs
| # | Hero | Viewport | Tale | Route | Ending |
|---|------|----------|------|-------|--------|
| 1 | Corin Ashdown, Human Fighter | 390 | Gloamwood | fights, turned Sela away | Lost in the Gloam (defeat) |
| 1 | same hero (reload between tales) | 390 | Red Claw | storm the gate | Chains of Grimfang (defeat) |
| 1 | same hero | 390 | Drakenspire | storm the tower, fight Vesk | Ashes on Drakenspire (defeat) |
| 2 | Ilyria Moonquill, Elf Wizard, custom uploaded portrait | 360x640 | Red Claw | talk; walked loud into the road ambush | Chains of Grimfang (defeat) |
| 3 | Pip Tumbleburr, Halfling Rogue | 390 | Ilsavel | stealth and blackmail | The Puppet Throne (dark) |
| 4 | Vorrak Emberscale, Dragonborn Paladin | 390 | Ilsavel | fight-first; charges before the Council | Exile in Silver Chains (dark) |
| 5 | Sable Verity, Tiefling Bard | 390 | Ilsavel | politics, Seraphine joins | Exile in Silver Chains (dark) |
| 6 | Hilda Stonebrew, Dwarf Cleric | 390 | Ilsavel | slow, wandering | Exile in Silver Chains (dark) |
| 7 | Grusk Ironhide, Half-Orc Barbarian | 390 | Drakenspire, then Gloamwood | fights | Ashes on Drakenspire (defeat); Dawn in the Gloamwood (triumph) |
| 8 | Taren Windfall, Elf Ranger, normal FX speed | 390 | Gloamwood, then Ilsavel | quiet route, companions | Lost in the Gloam at level 1 (led to fix 4); The Gates Held (good) |
| 9 | Mira Thistlewood, Human Cleric | 390 | 4 missions (ranks 1-2) | | Mission Complete, Declined, Mission Failed (death, then Redo) |
| 10 | Wren Halloway, Human Rogue | 390 | Ilsavel | stalling until time runs out | 2 deaths rewound with Redo; Silverfall Burns (timeout, bittersweet) |
| 11 | Tamsin Reedwhistle, Halfling Bard | 390 | Gloamwood, then Ilsavel | recruits everyone | The Thorn Crown (dark); The Gates Held (good) |
| 12 | Taren Windfall (fix check) | 390 | Gloamwood | quiet route | caught up to level 2 at the Hollow Heart; The Hag's Bargain |
| 13 | Odile Fenwick, Human Wizard (fix check) | 390 | Drakenspire | fight Vesk with his gang | first try: 2 deaths, the 2nd could not use the last charge (led to fix 5); rerun: Ashes on Drakenspire |
| 14 | Brenna Ironvow, Dwarf Paladin | 390 | Red Claw | careful, spare and recruit | Emberhollow Burns (bittersweet), level 3→4, 3 fights won |
| 15 | Aldric Dawnmere, Human Cleric | 390 | Drakenspire | Thessaly joins, diplomacy | The Ember Pact (triumph) |
| old | "Old Timer" made in 1.0.0 (first build), 1.0.0 release and 1.1.0 | 390 | Gloamwood | resumed mid-tale after installing over | resumed at the same node, then Dawn in the Gloamwood x3 |

No JS console errors in any run. No dead ends, softlocks, choices that did nothing, unfilled placeholders or broken images.

## Bugs
1. **FIXED**: Toasts were drawn on top of a long (3-line) Lyra aside, e.g. "Raised to level 3", "+100 XP",
   "joined the party". Toasts now sit just below the aside, using a `--whisper-h` CSS variable that the aside sets.
2. **FIXED (latent)**: `Play` called `useState`/`useEffect` after an early `return null`, which breaks
   React's hook order and crashes when the node goes from missing to present. Regression test: `tests/ui-hooks.test.ts`.
3. **FIXED (balance spike / SRD)**: Vesk the Ashspeaker (Cult Fanatic) cast Inflict Wounds (3d10) on every
   multiattack, every round. SRD's fanatic attacks twice with daggers and only casts it from limited slots.
   Added `perFight: 2` limited attacks. Full rooftop fight win rate at level 4 with Thessaly: wizard 51%→85%,
   bard 32%→90%, cleric 65%→99%. Test in `tests/combat.test.ts`.
4. **FIXED (balance spike)**: The quiet, clever Gloamwood route (sneak, talk, recruit) could reach Mother
   Thornskin (82 HP, AC 17) still at level 1 (run 8). Ranger with Sela at level 1 won 32%, at level 2 won 89%.
   Added a `minLevel` catch-up effect: you reach the Hollow Heart at level 2 or higher. Test in `tests/stories.test.ts`.
5. **FIXED**: After a death Redo inside a fight, dying again before your next turn showed no Redo option even
   with a charge left: the redo point was cleared and a downed hero never gets a new one. The combat point is now
   kept (marked `restored`). The death screen can spend the remaining charge; the normal Redo button stays off
   while you're standing on that point. Test in `tests/redo.test.ts`.
6. **NOT FIXED (art)**: Giant Spider (Gloamwood, spider missions) uses the slime picture. Vesk (described as a
   gaunt man) and the cultists use the kobold picture. Twig blights use the hag picture. Needs new art if wanted.
7. **NOT A BUG / minor**: At 320 px wide the combat "…" tab and the last shop category chip sit just past the edge.
   Both rows scroll sideways. The long tale title is shortened with "…". 360 px and up is clean.

## Balance notes (not changed)
- Solo heroes struggle at bosses. Gloamwood boss at level 2 with no companions: bard 1%, cleric 20%, ranger 23%.
  With Sela or Posy, 70-99%. Turning companions away is effectively hard mode.
- Red Claw: choosing "walk in loud and bold" at the road ambush (3 goblins and a worg) at level 3: wizard 7%,
  cleric 9%, bard 2%. A loss sends you straight to the "Chains of Grimfang" ending. Random-choice sims end
  there 67% of the time.
- Drakenspire: the rooftop fight against Vesk and his gang is still hard for solo casters (wizard 2%, bard 4%
  without a companion). Talking the kobolds down avoids it. Random-choice sims end in "Ashes" 48% of the time.
- Ilsavel: "Exile in Silver Chains" came up in 3 of 7 runs: the Council case is DC 16 with disadvantage unless you
  have proof. Fair, but harsh.
- Combat Redo rewinds to the start of your *current* turn. If the enemies already acted, the rewind may change little.
- Missions: rank-2 jobs right after a jump to level 5 can kill (run 9). Repeatable bounties are by design, not an exploit.
- Old 1.0/1.1 saves resume cleanly and get 2 Redo charges.
