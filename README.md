# Dicebound Tales

An offline text RPG for Android with an automated narrator (Lyra). It uses SRD 5.1 rules and is set in the owner's world of Thalorin.

## Build & test
```
npm install
npm run typecheck        # tsc --noEmit
npm test                 # vitest: dice, rules, combat, story graphs, saves, persona
npm run verify:stories   # static link/reachability check + 2000 simulated playthroughs per tale
python3 scripts/shots.py # headless screenshots to /workspace/dnd-quest-shots (after npm run build)
npm run apk              # web build + Gradle assembleDebug + aapt/apksigner checks -> release-apk/
```
Balance tools: `npx vite-node scripts/balance.ts` (win rate per encounter) and `scripts/arena.ts <foes> <level> [companions]`.

## Layout
- `src/engine`: dice, SRD data, rules, combat AI, the story runner, companions, saves and items. The engine emits `FxEvent`s, which the UI animates.
- `src/stories`: four data-driven tales (Gloamwood, Red Claw, Drakenspire, and *The Nine Falls of Ilsavel*: 96 nodes and 8 endings, with a day clock) plus `missions.ts`, which holds 29 generated guild missions across 5 level bands.
- `src/engine/profile.ts`: the persistent hero profile. It covers save migration (v2), the missions board (daily rotation and refresh), the shop (buy/sell) and hero edits.
- `src/dm/persona.lyra.json`: the swappable DM persona. It holds line categories and mood portraits. To use another persona, call `setPersona()`.
- `src/ui`: the React UI (FX player, dice overlay, combat, sheet, panels).
- `android/`: a plain Java WebView shell (no Capacitor, because Capacitor 7 needs JDK 21 and the box has JDK 17). It loads `dist/` from the APK assets.
- `public/art`: 57 generated WebP images. The source JPGs are in `art-src/` (gitignored). Setting references for tale 4 are in `art-src/elven-city/REFERENCES.md` (also copied to `docs/`).

## Notes
- **Redo and permadeath:** each hero holds up to 2 Redo charges (⏳). A Redo rewinds to just before the last story choice or combat turn, including a fatal one. If the party falls while the hero is dying, the hero rolls the remaining death saves alone. Failing them kills the hero, in tales and guild missions alike. The death screen offers **Use Redo** while a charge remains; otherwise (or if you decline) the hero is moved to the read-only **Hall of the Fallen** (`dicebound.fallen` in localStorage), every save slot holding that hero is erased, and you create a new hero. Charges come from the Outfitters (50 + 25×level gold), from finishing a tale with a good or triumphant ending, and from guild favour (every 3rd completed mission). Charges that would go over the cap of 2 become gold instead (15×level).
- The main menu is the **Hero Profile** hub. One hero carries their level (cap 10), XP, gold and gear through tales, guild missions (Copper → Mithral bands; bounties can be repeated, contracts are one-time) and the Outfitters shop. Deeds and endings found are tracked there. Older saves are migrated on load.
- Difficulty can be Story, Adventurer or Heroic. Foes are scaled to party size, because SRD stat blocks assume a party of four. Heroic uses the raw SRD numbers.
- Sela and Thessaly share portraits with the ranger and bard player picks.
- `window.__dbt` is a test hook used by the screenshot script.
