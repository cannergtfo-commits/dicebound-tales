# Arc: The Sleeping Star (lost-ship arc) — progress log

Brief: new tale from Emberhollow (Thalorin) to an abandoned star-ship in the Hushwood; hard-to-recruit
tsundere elf companion; ship departure with varying supplies/crew; planet hub (any order, level hints).
Rules: commit to local main after each stage, stage only our own files, never push/publish.
Do not touch the other agent's uncommitted android/ changes (build.gradle x2, MainActivity.java).

## Stages
- [x] (a) engine hooks + story skeleton + Emberhollow/pre-ship nodes
- [x] (b) elf companion + recruitment
- [x] (c) ship + departure outcomes (ship state persisted)
- [x] (d) planet hub + stubs
- [x] (e) art
- [x] (f) tests, playtests, version 1.2.0 (versionCode 6), APK

## Log
- Dec 05 17:44 PST: started; main at c34ae32, no arc files existed.
- Dec 05 PST: stage (a) done. Engine hooks (ship state, `add`/`ship` effects, `ship` cond, cliffhanger endings, levelHint/requires on tales), Kestra/monster/item defs, and 128 pre-ship nodes in src/stories/lostship/{town,routes,hushwood}.ts. Sim: 128/128 nodes, no stuck states. Known gaps: scene_hushwood + new foe art (stage e), ship endings (stage c; a5_ship_found is a placeholder).
- Dec 05 PST: stage (b) done. Kestra Thornvale meeting/glade/compass/Trial of Three Arrows in src/stories/lostship/kestra.ts; per-run a5_respect/a5_scorn counters (util.ts k()). Join needs compass returned + respect>=3 + scorn<3 + 2/3 trial arrows; keeping the compass, scorn>=3 or failing the trial sets a5_kestra_gone. Sim: 150/150 nodes.
- Dec 05 PST: stage (c) done. src/stories/lostship/ship.ts: hatch, bridge (Kestra's mother Ysolde alive among the stars), heart-engine (heart-stone/star-shard/Brannoc/siphon the tree), Hullwarden hold, infirmary, hull patching, crew, Kragg's siege, Kestra holding the door. Departure endings record GameState.ship: triumph, good, embers, kestra (she falls), stranded, ashes (lost), empty-handed; plus captured/lost-in-woods. New 'fall' effect. Sim 2000 runs: 200/200 nodes, all 9 endings (rarest: kestra 12).
- Dec 05 PST: stage (d) done. src/stories/starward.ts: 'Starward: The Lantern's Chart' (locked until the Lantern is launched), hub + 4 worlds in any order (Veridane Lv 3–4, Korrath Deep Lv 5–6, Ember Reach Lv 7–8, Hollowmere Lv 9–10), each intro -> 3 leads -> 3 approaches -> cliffhanger 'to be continued' (no Redo). Under-level warning text, no scaling. Sim: 35/35 nodes, 5/5 endings.
- Dec 05 PST: stage (e) done. New painterly WebP art: comp_kestra (480x640), foe_hobgoblin/foe_kragg/foe_hullwarden (640x640), scene_hushwood/ship/ship_inside/starchart/veridane/korrath/ember/hollowmere (1024x576). No Lyra in any. verify:stories ALL GOOD; vitest 147/147.
- Dec 05 PST: stage (f) part 1: tests/lostship.test.ts (20 tests: recruitment gating, ship persistence, departures, Kestra falling, death/defeat, Starward order-independence + lock + cliffhangers, Lyra lines lint). vitest 167/167.
- Dec 05 PST: stage (f) part 2: version 1.2.0 (package.json, About, README changelog; android/app/build.gradle versionCode 6/versionName 1.2.0 committed as a version-only change, the other agent's uncommitted signing/SDK edits left unstaged). Playtests (scripts/qa/arc_lostship.py, 390x844): recruit+triumph, failed trial+stranded, death vs Kragg, Starward. Fixes: hobgoblin name clipped in combat -> 'Hobgoblin'; raw reputation ids (mags/brannoc/ashby/corra) and raw world keys (ysolde, planet_*) on endings now labelled; cliffhanger endings say 'To be continued'.
- Dec 05 18:24 PST: APK built with npm run apk (other agent's SDK 36 changes did not break it): release-apk/DiceboundTales-debug.apk, versionCode 6 / 1.2.0, v2-signed. Not pushed or published.
