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
- `src/stories`: three data-driven story graphs.
- `src/dm/persona.lyra.json`: the swappable DM persona. It holds line categories and mood portraits. To use another persona, call `setPersona()`.
- `src/ui`: the React UI (FX player, dice overlay, combat, sheet, panels).
- `android/`: a plain Java WebView shell (no Capacitor, because Capacitor 7 needs JDK 21 and the box has JDK 17). It loads `dist/` from the APK assets.
- `public/art`: 33 generated WebP images. The source JPGs are in `art-src/` (gitignored).

## Notes
- Difficulty can be Story, Adventurer or Heroic. Foes are scaled to party size, because SRD stat blocks assume a party of four. Heroic uses the raw SRD numbers.
- Sela and Thessaly share portraits with the ranger and bard player picks.
- `window.__dbt` is a test hook used by the screenshot script.
