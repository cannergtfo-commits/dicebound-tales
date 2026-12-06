# Arc: The Sleeping Star (lost-ship arc) — progress log

Brief: new tale from Emberhollow (Thalorin) to an abandoned star-ship in the Hushwood; hard-to-recruit
tsundere elf companion; ship departure with varying supplies/crew; planet hub (any order, level hints).
Rules: commit to local main after each stage, stage only our own files, never push/publish.
Do not touch the other agent's uncommitted android/ changes (build.gradle x2, MainActivity.java).

## Stages
- [ ] (a) engine hooks + story skeleton + Emberhollow/pre-ship nodes
- [ ] (b) elf companion + recruitment
- [ ] (c) ship + departure outcomes (ship state persisted)
- [ ] (d) planet hub + stubs
- [ ] (e) art
- [ ] (f) tests, playtests, version 1.2.0 (versionCode 6), APK

## Log
- Dec 05 17:44 PST: started; main at c34ae32, no arc files existed.
- Dec 05 PST: stage (a) done. Engine hooks (ship state, `add`/`ship` effects, `ship` cond, cliffhanger endings, levelHint/requires on tales), Kestra/monster/item defs, and 128 pre-ship nodes in src/stories/lostship/{town,routes,hushwood}.ts. Sim: 128/128 nodes, no stuck states. Known gaps: scene_hushwood + new foe art (stage e), ship endings (stage c; a5_ship_found is a placeholder).
