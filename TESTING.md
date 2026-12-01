# Release verification

## Reproduce

```sh
bun install --frozen-lockfile
bun run check        # every automated test, then the production build
bun run qa:browser   # serves the review pages on http://127.0.0.1:4174/
```

The review pages run on their own port, so they keep a separate save from the game on port 4173.
`QA_PORT=4180 bun run qa:browser` moves them, for a second checkout on the same computer.

| Page      | What it does                                                                                |
| --------- | ------------------------------------------------------------------------------------------- |
| `/`       | Plays the game in a frame with real key presses and clicks: choose **Run playtest**.        |
| `/tour`   | Stages a save at each of 128 places, rooms and battles and photographs what the game draws. |
| `/models` | Draws all 151 species and the 37 trainers on one sheet, lit as in the game.                 |

`/tour` and `/models` save their sheets to `.playtest/tour/` (ignored by git). Keep the tab in front
while a page runs: a browser draws about one frame a second for a covered window or locked screen.
The pages allow for that, but they cannot make it faster.

In the game's own console, `kantoDiagnostics()` reports the place, party, triangles and draw calls,
and `kantoBench()` returns what the current view costs to draw in milliseconds a frame. It reads a
pixel back after each frame, which waits for the graphics card, so it also works while the browser
rations frames.
`kantoStep(seconds)` moves the picture on by that much, a sixtieth at a time, and leaves the last
frame on the canvas: animation, effects and camera advance, the game itself does not. It is how
motion is judged where a covered window draws one frame a second: start a move, step 0.1 s, look.

## Automated tests

`bun run check` runs the tests below and then builds the game and the single-file edition.

- **Campaign.** A scripted player starts with a level 5 Pikachu and uses only the game's own commands:
  fight, catch, switch, heal, shop. It beats the rival, all eight gyms, the Elite Four and the
  Champion on two fixed random seeds, and saves and reloads before every major fight. It never edits
  stats, items or results. This is a simulation of the rules, not a recording of somebody walking
  the map.
- **Battle rules and saves.** Turn order, PP, immunities, status, blackout, storage, one-time gifts,
  legendary encounters, Ditto, and broken or incompatible saves. Generation I details such as
  Normal-type Bite, Gust and Karate Chop.
- **Geography.**
  - Every town is connected, and every service a badge needs is behind a reachable door.
  - A flood fill over the real collision shapes reaches every mainland door on foot and every
    expedition site once Surf is available. Cinnabar is cut off by water without it.
  - Every building and its doorstep stand on level, dry ground.
  - No trail is steeper than 24°, and the ground has no sudden step inside a bend, at a junction or
    beside a building.
  - Over water the walking surface is a deck clear of the surface.
- **Expeditions.** Fossil choice and revival, the S.S. Anne and Cut, the Silph Scope and Lavender,
  one-time rewards, legendary retries, and the journal's count of legendary encounters.
- **Camera, picture and pacing.**
  - The follow camera always stops in front of the first wall, however close.
  - The near-camera fade fits the shaders three.js ships for trees, rocks and grass.
  - Surface tests check the material tags, the direction of grain after baking and the night-glow
    mask. Coat tests exercise fur-only triangle selection, clone independence, distance and scene
    budgets, and the low-device and reduced-motion settings.
  - The resolution scaler gives up detail only for a device that is really slow, wins it back after
    a smooth stretch, and ignores a browser that is rationing frames.
- **Rooms.** Each of the 41 buildings has a room; a walk over its floor by the game's own rule
  reaches the doormat, the person inside, anyone else in the room and everything in it that can
  be used. Room geometry is sound and within its drawing budget.
- **Models.** Every species and trainer builds with finite, grounded geometry and animates without
  moving its root. Every species has its own Pokédex number.
- **Canon sizes.** Every species has its Pokédex height, and in the field its model measures that
  height to within 2% (its length or wingspan for fish, bats and crawlers). A battle keeps the order
  of sizes and draws them closer together.

## Browser playtest

The `/` page plays these nine checkpoints in the production build, with WebGL 2:

1. Draw the live 3D title and start a new journey.
2. Find Pikachu and speak to Oak.
3. Walk Route 1 on the movement keys, enter the Viridian Mart, collect the parcel, leave by the mat.
4. Be refused travel to an unvisited town; return to Pallet by the map and receive the Pokédex.
5. Open the party, inspect Pikachu's 3D model, enter and leave photo mode, reload and continue.
6. Walk up to a visible wild Pokémon, enter battle, reload into the same fight, and escape.
7. Catch a wild Pokémon through the battle interface, deposit it and withdraw it. The catch uses a
   fixed lucky roll so that it always succeeds.
8. From a save staged at Pewter Gym's door: walk in, beat both of Brock's Pokémon, receive the badge.
9. From a save staged in Mt. Moon: take the Helix Fossil, reload, travel to Cinnabar, revive Omanyte.

Checkpoints 8 and 9 start from staged saves; nobody walks there from Pallet. Gyms two to eight and
the League are covered by the campaign simulation above, not by the browser.

## What was looked at

The tour sheets were reviewed by eye while this build was made:

- all 11 towns from two sides, 38 trail and landmark views, dusk and night;
- nine interiors;
- wild battles in four settings, all eight gym arenas, the five League fights, and four legendary
  encounters;
- the five scenes of the opening.

The first pass found defects that the tests above now guard against: a museum hanging over a slope,
a Mart doorstep in the sea, a 50° ramp at Nugget Bridge, a fence across a front door, mirrored
lettering on the backs of signs, shadows that glowed at night, and a camera that could end up
inside a house or a rock arch.

## Limits

- One desktop browser and GPU. Touch controls were tried in a phone-sized window, not on a phone.
- For most of this review the test browser was drawing about one frame a second, because its window
  was covered. Pictures and logic are unaffected. Smoothness, camera feel and animation timing were
  not judged, and no frame rate is claimed.
- The tour photographs the 3D canvas only. Menus and the battle interface are covered by the
  playtest, not by the tour.
- Saves live in the browser, not in the cloud.
- This is an adaptation. It does not reproduce every tile, trainer, puzzle or cartridge quirk.
