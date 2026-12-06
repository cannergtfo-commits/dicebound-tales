# Dicebound Tales

An offline text RPG for Android with an automated narrator (Lyra). Roll dice, keep a character sheet, pick companions, and play branching stories in the original world of Thalorin.

Download the latest APK from [Releases](https://github.com/cannergtfo-commits/dicebound-tales/releases/latest). It is also listed on [Blazar Apps](https://blazarforce.net/blazar-apps.html#dicebound-tales).

## Features

- **Six branching tales** with choices that matter, companions who can join you, and multiple endings. Each shows a suggested level:
  - *The Gloamwood Bargain*
  - *Red Claw's Due*
  - *The Ascent of Drakenspire*
  - *The Nine Falls of Ilsavel* — a mountain elven kingdom, political, stealth, and fight paths, and a day clock
  - *The Sleeping Star* — from Emberhollow into the silent Hushwood, goblins, a hard-won elf companion, and an abandoned star-ship
  - *Starward: The Lantern's Chart* — fly the ship you launched to four worlds in any order (first chapters; to be continued)
- **Hero profile** saved on the device. One hero carries level (cap 10), XP, gold, and gear across tales, guild missions, and the shop.
- **Guild missions** that rotate daily, scaled to your level, with gold, items, and XP rewards.
- **SRD 5.1 rules**: ability checks, attacks, damage, death saves, and a character sheet with skills and inventory.
- **Lots of UI feedback**: spinning dice, floating damage numbers, item use, level-up rolls, and combat turns.
- **Redo charges** (max 2). A Redo rewinds the last story choice or combat turn — including a fatal one. Buy an Hourglass in the shop, or earn charges from good tale endings and every 3rd mission. Extra charges over the cap become gold.
- **Permadeath.** If you run out of Redos (or decline one) after failed death saves, that hero moves to the read-only **Hall of the Fallen** and you create a new hero.
- **Custom portraits.** On create or Edit hero, upload a PNG, JPEG, or WebP (up to 5 MB). It is cropped and resized on the device and stored only in the hero save — never uploaded.
- **Difficulty**: Story, Adventurer, or Heroic. Works fully offline. No account and no wallet.

## Screenshots

<p>
  <img src="docs/screenshots/title.jpg" alt="Title screen" width="180" />
  <img src="docs/screenshots/hero-profile.jpg" alt="Hero profile" width="180" />
  <img src="docs/screenshots/tale-select.jpg" alt="Tale select" width="180" />
  <img src="docs/screenshots/story.jpg" alt="Story and dialogue" width="180" />
  <img src="docs/screenshots/combat.jpg" alt="Combat with damage numbers" width="180" />
  <img src="docs/screenshots/missions.jpg" alt="Guild missions board" width="180" />
  <img src="docs/screenshots/portrait-upload.jpg" alt="Custom portrait upload" width="180" />
  <img src="docs/screenshots/hub-custom-portrait.jpg" alt="Hero profile with a custom portrait" width="180" />
</p>

## Install the APK (Android)

The published build is a debug-signed APK (`tales.dicebound.game`). It is not on the Play Store, so you sideload it:

1. On your phone, download [DiceboundTales-1.1.apk](https://github.com/cannergtfo-commits/dicebound-tales/releases/download/v1.1.0/DiceboundTales-1.1.apk) from the latest release (about 4.0 MB).
2. If Android blocks the install, allow installs from your browser or files app when prompted (Settings → Apps → Special app access → Install unknown apps).
3. Open the APK and install. The first launch starts at the hero profile, where you create a character.

SHA-256 of the v1.1.0 APK:

```
51609519dd05f8f179d99b8073e325662e244a00930db33b63a531e5d9247b4d
```

Saves stay on the device (local storage). Uninstalling the app removes them.


## Changelog

### 1.2.0 — December 5, 2026 (not yet released)

- New tale, **The Sleeping Star** (suggested Lv 2–4). Set out from Emberhollow by the East Road, the Silverrun or across Starfall Meadow; fight or outwit the Rustgut goblins, loot their camp and their chief's lair, and talk your way through the locals, whose favors and grudges change what happens later. Deep in the Hushwood lies an abandoned star-ship, the Lantern. Wake her heart, patch her hull, stock her hold and sign on a crew, then leave with whatever you managed to gather. There are seven different departures, from a triumphant launch to a burned wreck. You can also be captured, get lost, or die.
- New companion, **Kestra Thornvale**, a proud wood-elf huntress and a strong archer. She is hard to win over: earn her respect, bring back her mother's compass, and pass her Trial of Three Arrows. Lie to her, cross her, or fail the trial and she's gone.
- New tale, **Starward: The Lantern's Chart**. It opens once you have launched the Lantern and remembers the supplies and crew you left with. Four worlds, each marked with a suggested level (Lv 3–4, 5–6, 7–8, 9–10). Visit them in any order; none get harder or easier because of the order. Each world's first chapter ends on "to be continued".
- Tale select now shows each tale's suggested level range.
- New art: Kestra's portrait, the Lantern inside and out, the Hushwood, four planets, and three new foes (Rustgut hobgoblin, Kragg Hollowjaw, the Hullwarden).

### 1.1.3 — November 28, 2026 (not yet released)

- Victory and Defeat wait until the fight's dice and animations have finished, so the dialog no longer covers death saves or leftover swings, and those animations don't replay after it closes.
- A hit always deals at least 1 damage (a 1 on the die with a −1 modifier no longer shows −0).
- The health bar on the Defeated screen shows the hero's final HP.

### 1.1.2 — November 28, 2026
- Every monster now has its own portrait. The Giant Spider, Vesk the Ashspeaker, Ember Tongue cultists and twig blights no longer borrow the slime, kobold or hag pictures, and the other shared portraits (worgs, dire wolves, vine blights, hill giants, undead kinds, goblin bosses, Skarn, Hrolva, bandit captains and the rest) each have dedicated art in the same painterly style.

### 1.1.1 — November 27, 2026 (not yet released)

- Lyra's asides no longer stay on screen. Each one floats in, lingers 3–5 s (longer lines stay longer), then dissolves into drifting wisps. Tap it to dismiss early. Asides queue instead of stacking, never block taps, and use a plain quick fade when the device asks for reduced motion. The last 30 are kept under Log → Lyra.
- Lyra's combat-start lines now describe the scene instead of the mechanics, and successful sneaking gets its own in-world lines. Combat-start lines also match the kind of foe (undead, goblins, dragons and so on). The rest of her lines are unchanged.
- QA fixes: toasts no longer cover Lyra's aside; Vesk the Ashspeaker casts Inflict Wounds at most twice a fight (SRD spell slots) instead of every round; the quiet Gloamwood route reaches the final fight at level 2 or higher; a second death in the same fight can still use a remaining Redo; a latent React hook-order crash in the story screen is fixed.

### 1.1.0 — November 27, 2026
- Custom hero portraits: upload a photo when you create or edit a hero. The image stays on the device.
- Redo charges (max 2) can rewind a story choice, a combat turn, or a death. Buy them back with gold, or earn them from good endings and every 3rd mission.
- Permadeath: if you are out of Redos (or decline one), the hero moves to the read-only Hall of the Fallen and you start a new hero.

### 1.0.0 — November 27, 2026
- First public release: four branching tales, hero profile, guild missions, shop, and SRD 5.1 rules.

## Build from source

You need Node.js 20+, JDK 17, and the Android SDK (for the APK).

```
npm install
npm run typecheck        # tsc --noEmit
npm test                 # vitest: dice, rules, combat, story graphs, saves, persona
npm run verify:stories   # static link/reachability check + 2000 simulated playthroughs per tale
python3 scripts/shots.py # headless screenshots (after npm run build)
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
- `public/art`: 81 generated WebP images. The source JPGs are in `art-src/` (gitignored). Setting references for tale 4 are in `art-src/elven-city/REFERENCES.md` (also copied to `docs/`).

## Notes
- **Custom portraits:** hero creation and Edit hero have an "Upload your own" tile. Only PNG, JPEG and WebP files up to 5 MB are accepted. The image is center-cropped to a square and shrunk to 256×256 in the browser (canvas). It is encoded as WebP, or JPEG where WebP isn't available, with the quality lowered until it fits under about 100 KB (usually 10–30 KB). The result is stored as a data URL in the hero save (localStorage) and is never uploaded. The Hall of the Fallen keeps its own copy. If storage is full, saves fall back to the class sample portrait and show a message. On Android, `MainActivity` sends `<input type=file>` to the system picker (`ACTION_GET_CONTENT`), so no storage permission is needed.

- **Redo and permadeath:** each hero holds up to 2 Redo charges (⏳). A Redo rewinds to just before the last story choice or combat turn, including a fatal one. If the party falls while the hero is dying, the hero rolls the remaining death saves alone. Failing them kills the hero, in tales and guild missions alike. The death screen offers **Use Redo** while a charge remains; otherwise (or if you decline) the hero is moved to the read-only **Hall of the Fallen** (`dicebound.fallen` in localStorage), every save slot holding that hero is erased, and you create a new hero. Charges come from the Outfitters (50 + 25×level gold), from finishing a tale with a good or triumphant ending, and from guild favour (every 3rd completed mission). Charges that would go over the cap of 2 become gold instead (15×level).
- The main menu is the **Hero Profile** hub. One hero carries their level (cap 10), XP, gold and gear through tales, guild missions (Copper → Mithral bands; bounties can be repeated, contracts are one-time) and the Outfitters shop. Deeds and endings found are tracked there. Older saves are migrated on load.
- Difficulty can be Story, Adventurer or Heroic. Foes are scaled to party size, because SRD stat blocks assume a party of four. Heroic uses the raw SRD numbers.
- Sela and Thessaly share portraits with the ranger and bard player picks.
- `window.__dbt` is a test hook used by the screenshot script.
- The published APK is debug-signed and has not been run on a wide range of phones. There is no sound yet.

## Credits

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Mechanics, monster stat blocks, and spells used here are drawn from the SRD 5.1 and adapted (for example, encounters are scaled for a small party). Dicebound Tales is an independent fan-made game. It is not affiliated with, endorsed, sponsored, or specifically approved by Wizards of the Coast LLC. Product names from the SRD are used only as required for attribution; the setting, stories, and characters are original.

The world of Thalorin (Emberhollow, the Gloamwood, Mount Drakenspire, Grimfang Hold, the Black Crags, Ilsavel, and their people) and the narrator Lyra are original creations. Character portraits, companions, monsters, and scenes were generated for this game and compressed to WebP.
