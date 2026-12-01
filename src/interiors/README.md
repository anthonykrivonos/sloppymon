# Interiors

`src/interiors.js` gives every building its room: `interiorFor(building)` returns the room's mesh,
where the person inside stands, the walkable bounds, the furniture that blocks the way, the
company in the room and the things to use. `src/arena.js` gives every fight indoors its hall.
This folder holds the builder, the rooms and the halls.

| file                                                                                   | what it is                                                                                                                                          |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kit.js`                                                                               | `Room`, the builder: soft boxes, turned shapes, slabs with rounded outlines, flat shapes, pipes; shadows and glows; layers; solids; per-frame ticks |
| `shell.js`                                                                             | floor, three walls, the void around the set; `ink()`, which turns a colour as seen on screen into paint; the lamps it reckons with                  |
| `props.js`                                                                             | furniture shared by rooms: plants, sofas, tables, bookcases, windows, pictures, the PC, Poké Balls, the Town Map                                    |
| `center.js` `mart.js` `lab.js` `homes.js` `cottages.js`                                | the everyday rooms                                                                                                                                  |
| `people.js`                                                                            | who is in the Centers and Marts of each town                                                                                                        |
| `houses.js`                                                                            | the ordinary houses (three plans, eight papers) and the houses with a story                                                                         |
| `shops.js` `places.js`                                                                 | Bike Shop, Game Corner, Prize Exchange, diner, hotel; Dojo, Celadon Mansion, Pokémon Lab, Name Rater, Copycat, Mr. Psychic, the Warden, the gurus   |
| `gymkit.js` `gym-<town>.js`                                                            | the eight gyms and what they share (statues, badges)                                                                                                |
| `museum.js` `tower.js` `silph.js` `department.js` `safari.js` `mansion.js` `league.js` | the landmarks                                                                                                                                       |
| `hall.js`                                                                              | `Hall`, the builder of a battle hall: a `Room` whose drawing is turned into one lit, baked mesh                                                     |
| `hallkit.js`                                                                           | what the halls share: the set, the court, the marks under the trainers                                                                              |
| `halls-gyms.js` `halls-league.js` `halls-rooms.js`                                     | the halls of the eight gyms, the five chambers of the League, Silph Co. and the hall of any other building                                          |

## The contract with the game

- The camera looks north from the open south side, so a room is a three-walled set: nothing tall
  near the south edge, the important things against the far wall and the sides.
- The door mat is at (0, 4.74); the player comes in at (0, 3.0). Both stay free.
- Characters stand at floor height everywhere, so nothing a player walks on is raised: carpets,
  courts, pads and terraces are inlaid (top between y = 0.04 and 0.07).
- `npc` must be reachable to within 2 m. A person behind a counter stands inside a solid.
- `solids` are boxes on the floor, `{ x, z, w, d }`; the game adds 0.24 m around each.

## Which room a building gets

By `kind`; a gym by its town; a `cottage` by `townHouse` in `src/interiors.js`: the four first ones by
id, then a place with a name (a word in its id or label: `bike`, `game corner`, `dojo`, `hotel`, …),
else an ordinary house. An ordinary house takes its plan and its paper from its place among the
ordinary houses of its town, so the next one along never matches; a word such as `nidoran`,
`badge` or `burgled` in its id or label adds that house's story. An unknown id is an ordinary house.

## Building a room

```js
const r = new Room();
shell(r, { w: 14, north: -5.3, h: 5, wall: { upper, dado, rail, base } }); // colours as seen
tiles(r, { x0: -7, x1: 7, z0: -5.3, z1: 6.6, cols: ['#f1e9d8', '#e4d9c3'] });
r.box(ink('#c58a52'), x, y, z, w, h, d); // stands on y, centred on x and z
r.at(x, 0, z, turn, () => { ...; r.solid(0, 0, w, d); }); // a piece of furniture, placed and turned
return { obj: r.build(), npc: { x: 0, z: -3 }, solids: r.solids, bounds: { ... } };
```

Company and things to use go through the builder, and follow `r.at()`:

```js
r.company('Chansey', 'Chansey', x, z, turn, 'what looking at her tells'); // a species, or a trainer role
r.use('Read the notice board', x, z, 'Notice board', 'the text', { reach: 1.9, h: 3.0 });
r.use('Use the PC', x, z, 'Pokémon Storage System', null, { action: 'storage' });
r.warp(ax, az, bx, bz); // a pair of pads, both ways
```

`interiorFor` hands the game a fresh copy of the cast for each building, because the game hangs its
models on it. A design shared by several buildings may return `guests(b)` and `things(b)` for what
differs from one building to the next.

A room is drawn in layers, one mesh and one draw call each: `matte` and `gloss` (lit), `glow`
(unlit: screens, lamps, the void), `glass` (see-through), `shade` (soft shadows), `halo` (additive
light). A layer named `glow:pulse`, `halo:flame` and so on is a layer of its own that a `tick`
can animate through `r.own(name)`.

## Colour

Colours are written as they should look on screen. `ink(colour, facing)` runs the screen curve
backwards and divides by the light on a surface that faces that way, so `ink('#e8483f')` is the
paint that shows as #e8483f. It knows two curves: the ACES film look, and the game's own grade in
`src/render/grade.js`, which it finds by name in three.js's tone-mapping chunk.

It depends on the lamps. Those of a room are `lightRoom` in `src/render/light.js`, repeated in
`ROOM` in `shell.js`; change them together. The rooms add one cool fill lamp of their own in
their materials (`FILL` in `kit.js`), because a single warm lamp from the front left leaves the
west wall and every right-hand side grey. `under(lamps, fn)` makes `ink()` work for another set
of lamps while `fn` runs; the halls use it.

On a slow device the game draws straight to the screen, without its finishing pass; additive
light and soft shadows are then blended after the film curve and come out several times as
strong. The room sees this in `onBeforeRender` (no render target) and turns its `halo` layers down
to 12% and its `shade` layers to 55%.

## Battle halls

A fight that starts in a building is fought in a hall of its own: `gymSet(group, town, bout)` in
`src/arena.js`. The battle view (`src/encounter-scene.js`) bakes what `gymSet` adds to `group`
into one lit mesh, so a hall has one paint and nothing that glows, is seen through or moves.

- **Which hall.** By the building the fight started in (`bout.room`): a gym gets the hall of its
  town; the League one of five chambers, by a word of the opponent's name (`lorelei`, `bruno`,
  `agatha`, `lance`, otherwise the Champion's); Silph Co. its own; any other building
  `roomHall`, in the colours of its kind and with a few of its things. Without a room the town
  decides, as it did before.
- **The stage** (`src/stage.js`). The Pokémon stand either side of the origin and the trainers
  behind them; the camera looks north from about (−0.8, 1.6, 5.8), up to a third further back
  for large Pokémon and further still on a tall screen. Nothing stands within 4.6 m of the
  origin, nothing tall within 5 m, nothing at all on the way to the camera. A hall is dressed
  along its far wall (z < −4.6) and out on its wings (|x| > 5.3). The camera stands only about
  1.5 m high: a wall of 1 m hides all the floor behind it.
- **The set.** `hallShell` builds a floor of 19 by 18 m and walls of 10.6 m, because a tall
  screen looks high up the far wall; only the lowest 3.5 m are in a wide picture. `field` draws
  the court and the marks under the trainers.
- **The builder.** A `Hall` is a `Room`: every piece made for a room can be drawn into it.
  `matte` and `gloss` become the one paint; `glow` becomes the brightest paint the lamps allow,
  evened out over its facets; `glass` is left out. Soft shadows (`shadow`, `blot`) and light
  (`glow` on the floor or on the far wall, and `light`) cannot be laid over a baked mesh, so the
  floor and the far wall are cut finer where one falls and take it into their vertex colours.
  What is covered by another inlay is not cut. Two inlays must not end on the same line: let one
  run in under the other.
- **Colour.** `LAMPS` in `hall.js` repeats the lamps of the battle view (`lightHall` in
  `src/render/light.js`); change them together.
  These lamps keep the hue: a colour they cannot make bright enough is painted darker, not
  greyer (in a room it would lose blue first). The fog of the battle view is undone for the
  most part (`AIR`), or the far wall would go dull.
- **Glow.** `gymSet` returns one more mesh, or null: everything in the hall that glows (lamps,
  flames, lightning, screens), unlit and brighter than paint, for the finishing pass to make it
  bloom. It must not be baked; a caller that wants it adds it to the scene beside the baked hall
  (as a child of the baked mesh it sits right). The hall is whole without it: the same shapes
  are in the baked mesh as paint.
- **Height.** The battle view sets the hall down 0.058 m, as it did the old court; `LIFT` in
  `hall.js` raises it by as much, so that the floor is the ground the fighters stand on.

Keep a hall under 60k triangles; the ones here have 15k to 37k and are built in 10 to 50 ms.

## Checking

`interiorFor` runs without a browser, so a room can be built and its floor walked in a script:
`tests/rooms.test.js` does that for every building, with its cast, spots and pads. Keep a room
under about 30k triangles and 10 layers; every person or Pokémon in the cast costs the frame
another 10–15k triangles and about 8 draw calls. `gymSet` runs without a browser too.
