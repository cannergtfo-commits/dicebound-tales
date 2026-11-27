# The Nine Falls of Ilsavel — Setting & Art References

Original setting written for this app. Rules content is SRD 5.1 only (CC-BY-4.0); every name below is original.
**Art direction:** match the painterly fantasy style of the earlier tales. Use soft, rich oil-painting brushwork with warm rim light and cinematic depth. Elves are elegant **adults** in European high-fantasy dress. Keep every image strictly SFW and fully clothed. New art was generated with the existing `scene_*` / `npc_*` webp files as style references. Sources are kept in `art-src/*.jpg` (gitignored), and the shipped files are `public/art/*.webp`.

## Locations

| Art key | Place | Look & mood | Used by nodes |
|---|---|---|---|
| `scene_ilsavel` | **Ilsavel, City of Nine Falls** | A white-marble city terraced into an alpine cliff. Nine waterfalls fall between silver-roofed towers and gold filigree bridges, with snow peaks and morning mist behind. | a4_intro, a4_gate, a4_city, good endings |
| `scene_palace` | **Palace of Nine Falls / Silverleaf Archive / High Council** | A moonstone throne hall with tall lancet windows, silver trees worked into the pillars and a waterfall behind glass. | a4_palace, a4_archive, a4_gala, a4_council, a4_final |
| `scene_moonwell` | **Moonwell Terrace and the Gilded Stair (market)** | A moonlit temple pool on a terrace with lantern-lit market stairs below. | a4_temple, a4_market, a4_market_incident |
| `scene_manor` | **Vesper Ridge, House Morvaine** | A noble manor on a dark ridge: violet lanterns, ivy, silver gates. It is beautiful but cold. | stealth path A: a4_manor_gate, a4_manor_study |
| `scene_crypt` | **Crypts beneath Vesper Ridge** | Vaulted family tombs, violet necromantic light and a broken lantern of souls. | a4_crypt, a4_crypt_ledger, defeat ending |
| `scene_mine` | **Old Deepsilver Mine** | An abandoned silver mine with glittering veins, a rope bridge over a chasm and goblin-dug tunnels breaching toward the city. | stealth path B: a4_mine_entry → a4_mine_sealed |
| `scene_whisperwood` | **Whisperpine Woods** | Ancient pines below the city, a mossy waystone and shafts of light. | a4_woods, a4_courier, a4_confession, exile ending |
| `scene_warrens` | **The Gnawholes (goblin warrens)** | Cramped tunnels, stolen elven silver, crude lanterns and a pinned map of the city. | a4_warrens_*, a4_snivvik_dead |
| `scene_ilsavel_sacked` | **Ilsavel burning** | The same skyline at dusk, with smoke, fire on the bridges and orc banners at the gate. | a4_siege_start, a4_gate_held, sacked ending |

## Characters

| Art key | Name | Role | Notes |
|---|---|---|---|
| `npc_queen` | **Queen Aerineth Vaelmoor** | Ruler of Ilsavel | Silver circlet, pale-blue and white gown, grave and wise. Hears the political paths: writ, council, justice. |
| `npc_morvaine` | **Lord Caelith Morvaine, Warden of the Deep Halls** | Renowned noble who dabbles in necromancy | Handsome, silver-haired, violet-black robes over armor, a faint violet glow. He believes he is in control. He can be exposed, redeemed, executed, exiled, or left a puppet. |
| `npc_seraphine` | **Seraphine Thalendra** | Captain of the Silver Guard; a companion (elf fighter) | Silver plate with gold trim, braided hair, disciplined and honorable. Approves of law and courage. |
| `npc_nyssa` | **Nyssa Duskwhisper** | Spy of the Veiled Court; a companion (elf rogue) | Dark leathers and a hooded cloak, sharp and witty. Approves of cleverness and discretion. |
| (text only) | **Loremaster Ithiel** | Archive keeper and witness | A timed testimony: lost if you are late (day ≥ 5). |
| `npc_snivvik` | **Snivvik Velvet-Tongue** | Goblin puppet-master who manipulates Morvaine | A small goblin in stolen silks, speaking through a whisperstone. He is the true villain. |
| `npc_ghorza` | **Ghorza Ironjaw** | Orc warlord massing at the pass | Scarred, pragmatic and proud. She can be parleyed with and turned, or fought. |
| `foe_warren_goblin` | Warren goblins / goblin sneaks | Raiders and couriers | |
| `foe_orc_raider` | Orc raiders | The siege wave | |
| `foe_undead` | Skeletons, zombies, ghouls and the barrow knight | Morvaine's dead household | |

## Clock (timeliness)
`a4_day` runs from 1 to 7 and is shown in the UI as "Day N". Travel, investigation and rests advance it. Stages fire at days 3, 4, 5 and 6 (goblin sightings → orc drums → tunnels breach → horns). From day 6, the city hub forces the siege.

## Paths
- **Political:** palace and Queen (writ) · temple and Archive testimony · gala exposure · High Council · private blackmail · Rite of Silver duel.
- **Stealth:** (A) the manor study and crypts beneath Vesper Ridge; (B) the Deepsilver Mine, where you seal the tunnels.
- **Fighting:** courier ambush in the woods · the goblin warrens and Snivvik · Ghorza's camp · the gate siege · the final throne fight.
- **Endings (8):** exposed, redeemed, executed, defended, puppet, sacked, exiled, defeat.

## Image prompt template (as used)
"Painterly high-fantasy oil painting, same style as reference images, [subject], beautiful adult European-style elves in elegant fully clothed attire, white stone and silver and gold, mountain waterfalls, cinematic warm rim light, no text, SFW."
