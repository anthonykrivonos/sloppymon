# Pokémon Yellow — Kanto Field Edition

A single-player, open-world 3D fan adventure for the browser. Walk out of Pallet Town with Pikachu, deliver Oak’s parcel, build a team, earn all eight Kanto badges, and face the Elite Four and Champion Blue. The route from the first errand to the Hall of Fame is playable, not a roadmap.

![The Kanto Field Edition title screen, rendered inside the game](docs/pallet.jpg)

## Play

Requires a browser with **WebGL 2**. No account, ROM, API key, CDN, or game download is needed after the page loads. Sound starts after a user gesture. If the browser reports that it cannot create a WebGL context, enable hardware acceleration and reload.

```sh
cd ~/dev/pokemon
bun install --frozen-lockfile
bun start
```

Open **http://127.0.0.1:4173/**. The default server binds to the local computer only. `PORT=5000 bun start` selects another port. `bun run dev` rebuilds on source changes; refresh the page after editing.

**Portable edition:** `bun run build` produces both a static site in `dist/` and **`dist/Pokemon-Yellow.html`**, a single self-contained file with the entire game, art, sound, CSS, and renderer. Open it in a browser without running a server. For the most predictable save behavior use the local server; browsers handle storage for downloaded files differently.

## Your first five minutes

1. **Watch the opening** if you want to see how Oak, Blue, Eevee, and Pikachu meet. **Begin adventure** goes straight to playable Pallet Town.
2. Speak to **Oak** beside the lab. Follow Route 1 north to **Viridian City**. The field compass points toward the next main objective.
3. Enter the **blue-roofed Mart** and talk to the clerk. Carry the parcel back to Oak for the Pokédex and your first Poké Balls. Discovered towns become return stops on the map.
4. Approach a visible wild Pokémon, or step into tall grass beside the trail. Weaken it, throw a ball, and make room in your party. **A Route 2 Mankey with Low Kick** is a much better plan for Brock than Pikachu’s electricity.

## What’s in Kanto

- **One connected exterior:** 11 settlements and destinations, 31 named trail sections, 41 enterable buildings, 11 encounter habitats. Viridian Forest, Mt. Moon, Nugget Bridge, Rock Tunnel, the S.S. Anne harbour, Seafoam, Victory Road and the Indigo Plateau all have physical places on the map. Trails are graded like roads: none is steeper than 24°, bridges ramp gently from bank to bank, and every building stands on level ground.
- **Rooms from the games:** behind each of the 41 doors is the room it is in Yellow. A Pokémon Center has its counter, healing machine and PC; a Mart its shelves; Oak’s lab its Poké Ball table; Red’s house its kitchen, television and stairs. Each of the eight gyms has its own hall, from Pewter’s rock garden and Cerulean’s pool to Viridian’s arrow floor, and the museum, Pokémon Tower, Silph Co., the Department Store and the Pokémon Mansion are furnished as themselves.
- **Battles where you stand:** a wild Pokémon, a trainer on the trail or a legendary at its shrine is fought on the spot, in the world itself: the same trees, shore, weather and time of day, with Red behind his Pokémon and the camera swinging round to frame both sides. Gym and League battles cut to their halls.
- **The original 151:** each has its own articulated 3D design in its canon colours, battle data, moves and types. In the field every one stands at its Pokédex height beside the 1.6 m trainers: Pikachu comes up to Red’s shin, and Onix rears more than four metres. Battles keep the order of sizes and bring them closer together so both sides fit the stage. Inspect a discovered species up close in the Pokédex or party panel. Matchups include Ground’s Electric immunity. Party members earn XP, learn moves and evolve; the storage box handles a full party.
- **Yellow’s cast and campaign:** following Pikachu, Blue and Eevee, Jessie and James, the three gift starters, sleeping Snorlax, all eight leaders, Lorelei, Bruno, Agatha, Lance, and Champion Blue. Pikachu reacts to the trip and stays in its ball when fainted or boxed.
- **Field expeditions:** choose a fossil in Mt. Moon; restore it at Cinnabar. Follow Bill’s passenger ledger to the S.S. Anne, learn Cut, and find Old Amber. Carry the Silph Scope from Celadon to Lavender. Seek the legendary birds, then Cerulean Cave after the League. The journal gives clues, and discovered sites appear on the map.
- **Field presentation:** hand-built town architecture, painted vertex colours, wind-bent grass, animated water and surf, ambient birdsong, original synthesized music, a day/night cycle with lamplit streets after dark, a free-orbit photo view and an illustrated field atlas. The follow camera stops short of walls and rock, and a tree crown that comes between it and you dissolves instead of filling the screen. A depth-based lighting pass adds contact shadows on capable desktop GPUs; lighter devices use a cheaper rendering path.

![Mankey facing Brock’s Onix in the Pewter Gym arena](docs/pewter.jpg)

## Controls

| Action | Control |
| --- | --- |
| Walk / sprint | WASD or arrows / hold Shift |
| Look / camera distance | Drag the landscape / mouse wheel |
| Rotate without a mouse / reset | Q and R / C |
| Talk, enter a building, read a sign, encounter | E or click the contextual prompt |
| Exit an interior | Approach the floor mat by the south door and interact |
| Map / party / field journal | M / P / J |
| Photo mode / close a page | V / Escape |
| Battle | Click a move or action; number keys 1–4 select moves |
| Touch | Left thumb pad to move, drag the scenery to look, use the right-hand interact and sprint buttons |

Map travel only works for already-visited towns. Surf and the southern ferry open with Koga’s **Soul Badge**. Pokémon Centers and home restore HP, PP, and status. The game automatically saves locally after important actions and while walking, including inside buildings and during a battle. Continuing uses the same browser and origin. A fresh start asks before replacing that browser’s journey.

## Faithfulness and scope

This is a **stylized, low-poly reinterpretation**, not a 1:1 commercial remake, and it does not look like a AAA production. Geography preserves Kanto’s main relationships but compresses distances and dungeons: Mt. Moon, Rock Tunnel and Victory Road are open-air passes under rock arches, not caves. The ten towns share one street plan, told apart by their gym, landmark building, trees and setting. Every building is one room, without upper floors or back rooms; the gym trials (Vermilion’s bins, Saffron’s pads, Cinnabar’s quiz) are scenery with an open way to the leader. Gym themes and signature opponents follow Yellow; levels, some team sizes, puzzles, story sequencing, evolution rules, and encounter tables are adapted for a shorter solo campaign. Trade and version-exclusive species can be obtained without a second player. There is no multiplayer, official soundtrack, original game script, ripped asset pack, or claim of commercial AAA production scale.

## Verify or extend

```sh
bun run check       # simulation, progression, saves, geography, camera, models, production bundle
bun run qa:browser  # review pages on http://127.0.0.1:4174/
```

The review pages use their own port and save. `/` plays the game with real key presses: the opening walk is walked, and the gym and fossil checks start from staged saves instead of pretending to replay hours of travel. `/tour` photographs 128 places, rooms and battles for review by eye, and `/models` draws every species and trainer on one sheet. The campaign test separately plays through every badge and the League with ordinary battle XP. See [TESTING.md](TESTING.md) for the checks and their limits.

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
