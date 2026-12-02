# SloppyMon

An unofficial Kanto adventure inspired by the English Game Boy Pokémon Yellow. The game name changes; Pokémon names, items, places and the existing save slot do not.

A single-player, open-world 3D fan adventure for the browser. Walk out of Pallet Town with Pikachu, deliver Oak’s parcel, build a team, earn all eight Kanto badges, and face the Elite Four and Champion Blue. This combined edition is a private campaign-test candidate, not a release approval. Do not carry forward a Hall of Fame playthrough from earlier bytes.

![Pallet Town in daylight, rendered inside the game](docs/pallet.jpg)

## Play

Requires a browser with **WebGL 2**. No account, ROM, API key, CDN, or game download is needed after the page loads. Sound starts after a user gesture. If the browser reports that it cannot create a WebGL context, enable hardware acceleration and reload.

```sh
# Inside a fresh private extraction of THIS source archive:
bun install --frozen-lockfile
bun run package:review ../new-static
```

For local development, use a new private origin: `PORT=5000 bun start` binds to loopback. Never use the player's save origin for QA. See [the combined release contract](docs/COMBINED-CANDIDATE.md).

**Portable edition:** `bun run build` produces both a static site in `dist/` and **`dist/Pokemon-Yellow.html`**, a single self-contained file with the entire game, art, sound, CSS, and renderer. Open it in a browser without running a server. For the most predictable save behavior use the local server; browsers handle storage for downloaded files differently.

## Your first five minutes

1. **NEW GAME** starts upstairs at home in Pallet, without a Pokémon. The PC holds an optional Potion. Go downstairs, leave the house and walk north to the grass. Oak catches Pikachu and escorts you to his lab. **OPENING MOVIE** is only a preview; **CONTINUE** resumes your own save.
2. At the lab, examine the offered ball. After Blue takes Eevee, speak to Oak for Pikachu, then walk toward the exit. Win or lose the match, Pikachu follows you. Follow Route 1 north to **Viridian City**. The Trainer Card’s **Adventure notes** show your objective.
3. Enter the **blue-roofed Mart** and talk to the clerk. Carry the parcel back to Oak for the Pokédex and your first Poké Balls. Discovered towns become return stops on the map.
4. Watch the individual Pokémon on the trail: a bold one may turn, pause and give chase; a curious one follows at a distance; a timid one backs away; a calm one stays put to watch. A sprint outruns a pursuit. Contact doesn’t force a fight: use **Interact** to meet it, or step into tall grass for a random encounter. A visible Pokémon keeps its field temperament in **Party → Summary** if caught; this does not change its battle stats. Weaken it, throw a ball, and make room in your party. **A Route 2 Mankey with Low Kick** is a much better plan for Brock than Pikachu’s electricity.

**Wildlife notebook:** open **Trainer Card → Wildlife notebook** (J opens the card). Keep an individual in view during a pursuit, follow, retreat or watch. The first note for each disposition records the actual species and place; seeing one never counts as catching it. Return all four notes to Oak in Pallet with your Pokédex to receive his field stamp.

## What’s in Kanto

This is a fan adaptation, not a scene-for-scene reproduction. [The Yellow-specific story audit](docs/YELLOW-SCENE-COVERAGE.md) distinguishes the patched opening from the later missing, changed and optional events. Existing saves keep their prior opening history.

- **One connected exterior:** 11 settlements and destinations, 31 named trail sections, 72 enterable buildings, 11 encounter habitats. Viridian Forest, Mt. Moon, Nugget Bridge, Rock Tunnel, the S.S. Anne harbour, Seafoam, Victory Road and the Indigo Plateau all have physical places on the map. Trails are graded like roads: none is steeper than 24°, bridges ramp gently from bank to bank, and every building stands on level ground.
- **Rooms from the games:** the towns have furnished homes, shops, gyms and landmarks drawn from Yellow. A Pokémon Center has its counter, healing machine and PC; a Mart its shelves; Oak’s lab its Poké Ball table; Red’s house its kitchen, television and stairs. Each of the eight gyms has its own hall, from Pewter’s rock garden and Cerulean’s pool to Viridian’s arrow floor, and the museum, Pokémon Tower, Silph Co., the Department Store and the Pokémon Mansion are furnished as themselves.
- **Route 5 Day Care:** leave one partner with the keeper while you walk. Each two metres earns it 1 EXP. It learns moves but does not evolve there. Pickup costs ₽100 plus ₽100 per level gained, up to ₽500. Keep a battle-ready partner with you and an open party slot for pickup. Nearby, the Underground Paths connect **Routes 5 ↔ 6** and **7 ↔ 8**; follow the signs at the stairs and leave through the far station’s front door.
- **Battles where you stand:** a wild Pokémon, a trainer on the trail or a legendary at its shrine is fought on the spot when its full cast has a clear floor and sightline (otherwise in a biome-matched clearing): the same trees, shore, weather and time of day, with Red behind his Pokémon and the camera swinging round to frame both sides. Gym and League battles cut to their halls.
- **The original 151:** each has its own articulated 3D design in its canon colours, battle data, moves and types. The field, encounters and specimen viewer share a metre scale: Pikachu is 0.4 m, while Onix’s 8.8 m follows the rock chain rather than standing it on its tail. A battle changes its blocking and lens, not either fighter’s size. [Reference and measurement conventions](docs/YELLOW-SIZES.md). Inspect a discovered species up close in the Pokédex or party panel. Matchups include Ground’s Electric immunity. Party members earn XP, learn moves and evolve; the storage box handles a full party.
- **Yellow’s cast and campaign:** following Pikachu, Blue and Eevee, Jessie and James, the three gift starters, sleeping Snorlax, all eight leaders, Lorelei, Bruno, Agatha, Lance, and Champion Blue. Pikachu reacts to the trip and stays in its ball when fainted or boxed.
- **Field expeditions:** choose a fossil in Mt. Moon; restore it at Cinnabar. Follow Bill’s passenger ledger to the S.S. Anne, learn Cut, and find Old Amber. Defeat the Game Corner poster guard and press the switch to reveal a stairway. Take the stairs to the western B4F floor pickup for the Lift Key, use the lift to the east office, defeat the Rocket pair and first Giovanni, and pick up the Silph Scope behind him. Carry it to Lavender, face the ghost and Rocket pair in the Tower, and accompany Mr. Fuji home. Speak to him there for the Poké Flute. Use it from Bag → Key items beside the Route 12 or Route 16 Snorlax; each road clears separately. Seek the legendary birds. After the League, open the survey hatch on Nugget Bridge’s north bank: circle the spillway, descend into the Stillwater Vault, and approach Mewtwo on the far shore. The ladder and hatch lead back to the bridge. The journal gives clues, and discovered sites appear on the map.
- **Field presentation:** the changing sky lights faces, fur, metal and glass. Shore water reflects the part of the pier in view; windows and street lamps light up after dark. Paths show compacted grit, roofs have tile courses and timber has grain. Wind carries leaves and petals from nearby crowns, smoke rises from chimney pots and the liner’s funnels, and moving over loose earth or water leaves boot prints, dust or spray. A low or narrow device draws fewer of these particles and no fur layers; there is no reduced-motion setting. The field camera stays out of walls; focus in conversations, battles and photos keeps the subjects sharp.

![Pikachu facing Brock’s Geodude in the Pewter Gym arena](docs/pewter.jpg)

## Controls

| Action | Control |
| --- | --- |
| Walk / sprint | WASD or arrows / hold Shift |
| Look / camera distance | Drag the landscape / mouse wheel |
| Rotate without a mouse / reset | Q and R / C |
| Talk, enter a building, read a sign, encounter | E or click the contextual prompt |
| Exit an interior | Approach the floor mat by the south door and interact |
| Start menu | Enter or Esc in the field; choose Pokédex, Pokémon, Bag, Trainer Card, Save or Options |
| Choose / confirm / back | Arrows or WASD / Enter, Z or Space / Esc, X or Backspace |
| Town Map / party / Trainer Card | M / P / J |
| Photo mode / exit photo mode | V / Esc |
| Battle | FIGHT → move; BAG → ball or Potion; POKéMON → switch; RUN → flee |
| Touch | Left thumb pad to move, drag the scenery to look, use the right-hand interact and sprint buttons |

Map travel only works for already-visited towns. Surf and the southern ferry open with Koga’s **Soul Badge**. Pokémon Centers and home restore HP, PP, and status. The game automatically saves locally after important actions and while walking, including inside buildings and during a battle. You can also choose **SAVE → YES** from Start. The game confirms whether the write succeeded. Continuing uses the same browser and origin. The game keeps one previous good checkpoint when local storage permits; a corrupt primary can recover from it. A stale tab refuses to overwrite a newer save. A fresh start asks before replacing even an unreadable journey. If the main 3D display is interrupted, the game pauses and offers a reload, telling you whether it could save. New Champions can reopen their original winning party from **Trainer Card → Hall of Fame**; older Champion saves keep their title without inventing a team.

## Faithfulness and scope

This is a procedural interpretation, not a 1:1 commercial remake. The goal is photographic materials on recognizable Pokémon designs; the human faces, canopy silhouettes and some rooms still look stylized. Geography preserves Kanto’s main relationships but compresses distances and dungeons: Mt. Moon, Rock Tunnel and Victory Road are open-air passes under rock arches, not caves. The towns use individual street plans. Saffron Gym has working warp pads; not every cartridge puzzle or floor is reproduced. Gym themes and signature opponents follow Yellow; levels, some team sizes, puzzles, story sequencing, evolution rules, and encounter tables are adapted for a shorter solo campaign. Trade and version-exclusive species can be obtained without a second player. There is no multiplayer, official soundtrack, original game script, ripped asset pack, or claim of commercial AAA production scale.

**Music:** the routing uses documented English Game Boy Yellow cue identities, but the bundled audio is this edition’s synthesized **stand-in**, not the original compositions or recordings. [Cue matrix, exceptions and source links](docs/YELLOW-MUSIC.md) · [Optional local, rights-cleared cue packs](docs/LOCAL-CUE-PACK.md).

## Verify or extend

```sh
bun run check       # simulation, progression, saves, geography, camera, models, production bundle
bun run qa:browser  # review pages on http://127.0.0.1:4174/
bun run package:review ../kanto-review  # new local folder only; never publishes
```

The review pages use their own port and save. `/` plays the game with real key presses: the opening walk is walked, and the gym and fossil checks start from staged saves instead of pretending to replay hours of travel. `/tour` photographs selected places, rooms and battles for review by eye, and `/models` draws every species and trainer on one sheet. The campaign test separately plays through every badge and the League with ordinary battle XP. See [TESTING.md](TESTING.md) for the checks and their limits.

| Area | Files |
| --- | --- |
| Canon data, battle turns, progression and save validation | `src/core/` |
| Region layout, town plans, elevation, trail grading, collision and landmarks | `src/atlas.js`, `src/towns.js`, `src/landscape.js`, `src/setpieces.js` |
| Character models, trainer rigs and town architecture | `src/art/` |
| Scene, camera, canon sizes, battle staging and lighting | `src/world.js`, `src/camera.js`, `src/scale.js`, `src/dissolve.js`, `src/pacing.js`, `src/encounter-scene.js`, `src/render/`, `src/finish.js` |
| The room behind each door, and where the player may walk in it | `src/interiors.js`, `src/interiors/`, `src/roomwalk.js` |
| Field stories, fossils, shrines, prologue | `src/expeditions.js`, `src/fieldbook.js`, `src/opening.js` |
| Input, UI, atlas, 3D specimen viewer, audio | `src/main.js`, `src/interface.*`, `src/ui/`, `src/specimen.js`, `src/sound.js` |
| Portable build, browser playtest, visual tour and model sheet | `tools/` |

Unofficial, non-commercial fan project; not affiliated with the Pokémon rights holders. See [notices](public/NOTICE.txt), including the Three.js MIT license.
