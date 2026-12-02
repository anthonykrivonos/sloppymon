# Interiors

`src/interiors.js` gives every building its room: `interiorFor(building)` returns the room's mesh,
where the person inside stands, the walkable bounds, the furniture that blocks the way, the
company in the room and the things to use. `src/arena.js` gives every fight indoors its hall.
This folder holds the builder, the rooms and the halls.

| file                                                                                   | what it is                                                                                                                                          |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kit.js`                                                                               | `Room`, the builder: soft boxes, turned shapes, slabs with rounded outlines, flat shapes, pipes; shadows and glows; layers; solids; per-frame ticks |
| `shell.js`                                                                             | floor, three walls, the void around the set; `ink()` and `dye()`, which decode sRGB swatches into linear pigment                                    |
| `props.js`                                                                             | furniture shared by rooms: plants, sofas, tables, bookcases, windows, pictures, the PC, Sloppy Balls, the Town Map                                    |
| `center.js` `mart.js` `lab.js` `homes.js` `cottages.js`                                | the everyday rooms                                                                                                                                  |
| `people.js`                                                                            | who is in the Centers and Marts of each town                                                                                                        |
| `houses.js`                                                                            | the ordinary houses (three plans, eight papers) and the houses with a story                                                                         |
| `shops.js` `places.js`                                                                 | Bike Shop, Game Corner, Prize Exchange, diner, hotel; Dojo, Celadon Mansion, Sloppymon Lab, Name Rater, Copycat, Mr. Psychic, the Warden, the gurus   |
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

## Floors

`interiorFor(b, floor)` builds one floor of a building; floor 1 is the one with the door, and
`floorsOf(b)` says how many there are (Red's house, the Museum and the Game Corner 2; the Sloppymon
Mansion and Celadon Mansion 3; Department Store, Sloppymon Tower and Silph Co. 4; every other
building 1). A number
says nothing about height: the Game Corner's floor 2 and the Mansion's floor 3 are cellars. Asking for a floor a building does not have throws.

- Only floor 1 has the doormat (`exit`); the person of the house (`npc`) is on one floor and
  `null` on the others. Silph's are on its top floor.
- A stair or a lift is a spot made with `r.stairs(prompt, x, z, floor, [ax, az])`: using it sets
  the player down on that floor at `ax, az`. By habit the stairs up are in the far east corner
  and the stairs down in the far west (`stairwell` in `homes.js`, with `down` and `to`), and the
  player arrives before the stairs that lead back.
- `trainersIn(b, floor)` names the trainers who fight on one floor (`trainers.js` holds them,
  each with its floor). Someone in the cast whose id the game's rules do not know yet keeps
  their words and loses their team, so they talk instead of offering a fight that cannot start.
  Koichi’s registration also carries `gift: {species: 'Hitmonlee', level: 22}`. Both stands are
  informational. Ownership of a win, save persistence, and delivery to party or box belong to the rules.
- A caller that names no floor is taken to know nothing of floors: it gets floor 1, and where
  the person is upstairs, the foot of the stairs as the place to walk to.

## Building a room

```js
const r = new Room();
shell(r, { w: 14, north: -5.3, h: 5, wall: { upper, dado, rail, base } }); // material swatches in sRGB
tiles(r, { x0: -7, x1: 7, z0: -5.3, z1: 6.6, cols: ['#f1e9d8', '#e4d9c3'] });
r.box(ink('#c58a52'), x, y, z, w, h, d); // stands on y, centred on x and z
r.at(x, 0, z, turn, () => { ...; r.solid(0, 0, w, d); }); // a piece of furniture, placed and turned
return { obj: r.build(), npc: { x: 0, z: -3 }, solids: r.solids, bounds: { ... } };
```

Company and things to use go through the builder, and follow `r.at()`:

```js
r.company('Chansey', 'Chansey', x, z, turn, 'what looking at her tells'); // a species, or a trainer role
r.use('Read the notice board', x, z, 'Notice board', 'the text', { reach: 1.9, h: 3.0 });
r.use('Use the PC', x, z, 'Sloppymon Storage System', null, { action: 'storage' });
r.warp(ax, az, bx, bz); // a pair of pads, both ways
r.fighter(entry, x, z, turn); // a trainer of trainers.js, who fights
r.stairs('Go upstairs', x, z, 2, [ax, az]); // to floor 2, arriving at ax, az
```

`interiorFor` hands the game a fresh copy of the cast for each building, because the game hangs its
models on it. A design shared by several buildings may return `guests(b)` and `things(b)` for what
differs from one building to the next.

## Materials and construction

`stock.js` describes the material each part is made from, independently of its colour. Name a
finish on the part (`{stock: 'board', flow: [0, 0, 1], feature: .12}`), or on a reusable tint
(`dye('brass', '#b39a66')`). `feature` is in metres. Direction is in the part’s local axes and
turns with both the primitive and every enclosing `at()`. Paint is the default **coating**, not
an inference that a brown thing is wood. An electrically lit screen is `litglass`; a dark
stairwell or the backdrop is `blackout` and has zero emission.

Every layer carries Float32 `surf` (four surface parameters), `flow` (three grain/warp components)
and `glow` (emission mask). Solids share one `roomMaterial()` mesh whether rough or glossy. Clear
panes use the same shader with vertex alpha and depth writing off. Lights keep an unlit layer;
shadow and halo overlays have no emission. Named effect layers retain independent animation.

`joinery.js` builds pleated, hemmed curtains on rings, crowned seat cushions, rail-and-stile doors,
bridge pulls, louvred service panels and folded leaves. `mineral.js` builds jointed, bedded rocks.
`rooftops.js` builds Celadon's pitched roofs, framed windows, chimneys, tanks and canvas parasols.
All are ordinary parts of the existing batches, not additional furniture draw calls.

### Production models and practical effects

- `sculpt.js`: loft cross sections along a curve, form a bowed shaft with articulated ends, or extrude a bevelled plate with real holes in it. `palaeo.js` uses these for Aerodactyl and Kabutops; `guardians.js` models the eight gym workshops’ carved or cast sentinels and the League’s lapis Dragonair. `plush.js` uses a much shorter pile, stitched faces and species-specific sewing patterns for the four toys, not the live actor models.
- `instruments.js` builds the recovery unit’s perforated deck, latching Sloppy Balls, gas stays, bent hood and ECG display. `inscription.js` cuts original lettering into identification plates. `prints.js` supplies Pallet’s railway broadcast and small landscape prints; decoration stays on the object, not in the HUD.
- `architecture.js`, `fittings.js`, `standards.js`: camera-safe ceiling framing, cut stone flutes, counterpanes with dropped hems, shoji, laid tatami and standards with embroidery following the folds. The roof terrace stays open to the sky.
- `contact.js` samples how much of the environment is visible from the geometry. A single-channel ambient-occlusion map holds charts for floor and walls and a lookup ramp for furniture; the physical room shader applies it **only to indirect light**. It changes neither the swatches nor a lamp's direct light. `shadow.js` gives opaque furniture, walls and floors real shadows using the existing key's map. The camera-cutaway ceiling and thin floor inlays receive but do not cast; clear glass, gas and glow do not cast. No new lights or shadow maps.
- `prospect.js` generates shared distant and foreground landscape strips from seed. Only actual window vertices have a positive `outlook` attribute. The layers shift with the player's sightline and take their illumination from the room’s existing radiance probe. `plume.js` integrates five layers of gas on a view-facing card above each pilot or wick; `plumeOrigin` stays attached to the room or battle fixture. Reduced motion freezes the phase.

## Colour

`tone(css)` decodes sRGB once. `ink()` and `dye()` pass those linear channels to the material unchanged; linear input is not decoded again. A deliberate pigment variation or emitter gain can scale a swatch. Neither the normal, camera, scene light nor film curve enters the conversion. There is no material fill, inverse-light table, baked court wash or compensating backdrop colour.

On a slow device the game draws straight to the screen, without its finishing pass; additive
light and soft shadows are then blended after the film curve and come out several times as
strong. The room sees this in `onBeforeRender` (no render target) and turns its `halo` layers down
to 12% and its `shade` layers to 55%.

## Battle halls

A fight that starts in a building is fought in a hall of its own: `gymSet(group, town, bout)` in
`src/arena.js`. The battle view (`src/encounter-scene.js`) bakes what `gymSet` adds to `group`
into one lit mesh using the shared room material. Material, grain and emission remain distinct per vertex.

- **Which hall.** By the building the fight started in (`bout.room`): a gym gets the hall of its
  town; the League one of five chambers, by a word of the opponent's name (`lorelei`, `bruno`,
  `agatha`, `lance`, otherwise the Champion's); Silph Co. its own; any other building
  `roomHall`, in the colours of its kind and with a few of its things. Without a room the town
  decides, as it did before.
- **The stage** (`src/stage.js`). The Sloppymon stand either side of the origin and the trainers
  behind them; the camera looks north from about (−0.8, 1.6, 5.8), up to a third further back
  for large Sloppymon and further still on a tall screen. Nothing stands within 4.6 m of the
  origin, nothing tall within 5 m, nothing at all on the way to the camera. A hall is dressed
  along its far wall (z < −4.6) and out on its wings (|x| > 5.3). The camera stands only about
  1.5 m high: a wall of 1 m hides all the floor behind it.
- **The set.** `hallShell` builds a floor of 19 by 18 m and walls of 10.6 m, because a tall
  screen looks high up the far wall; only the lowest 3.5 m are in a wide picture. `field` draws
  the court and the marks under the trainers.
- **The builder.** A `Hall` is a `Room`: every piece made for a room can be drawn into it.
  `matte` and `gloss` form one shadow-casting stage, retaining stock, grain and emission. No wall or court is tessellated to fake a light or a contact patch. The physical floor receives the actual shadows of the fixtures, combatants and trainers.
- **Air.** `hallAir(town, bout)` in `src/arena.js` gives the scene its backdrop and its fog for
  that hall: `{ background, fog, near, far }`, a linear fog in metres. Both are the colour of the
  hall's far-wall swatch, not an estimate of a lit pixel. Most halls have a breath of haze, the haunted ones a mist.
- **Noncasting supplement.** `gymSet` still returns one mesh or null. It contains the unlit emitter overlay and, only in halls that need it, a separate draw group of genuinely transparent panes or pool water. Add the mesh as a child of the baked stage; dispose its one geometry on exit. Solid fixtures and their emission tags remain in the bake even without the supplemental mesh.
- **Height.** The battle view sets the hall down 0.058 m, as it did the old court; `LIFT` in
  `hall.js` raises it by as much, so that the floor is the ground the fighters stand on.

The hall by itself stays under the committed 60k-triangle test.

## Checking

`interiorFor` runs without a browser, so a room can be built and its floor walked in a script:
`tests/rooms.test.js` does that for every building, with its cast, spots and pads. Keep a room
within the geometry test (45k triangles and 16 layers). The budget **with company** is 300k
triangles and 120 draw calls. `surfaces.test.js` also checks every floor, nested grain transforms,
the actual battle baker and the Karate Master's one-time gift. `gymSet` runs without a browser.
