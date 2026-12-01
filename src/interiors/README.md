# Interiors

`src/interiors.js` gives each of the 41 buildings its room: `interiorFor(building)` returns the
room's mesh, where the person inside stands, the walkable bounds and the furniture that blocks
the way. This folder holds the builder and the rooms.

| file                                                                                   | what it is                                                                                                                                          |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kit.js`                                                                               | `Room`, the builder: soft boxes, turned shapes, slabs with rounded outlines, flat shapes, pipes; shadows and glows; layers; solids; per-frame ticks |
| `shell.js`                                                                             | floor, three walls, the void around the set; `ink()`, which turns a colour as seen on screen into paint                                             |
| `props.js`                                                                             | furniture shared by rooms: plants, sofas, tables, bookcases, windows, pictures, the PC, Poké Balls, the Town Map                                    |
| `center.js` `mart.js` `lab.js` `homes.js` `cottages.js`                                | the everyday rooms                                                                                                                                  |
| `gymkit.js` `gym-<town>.js`                                                            | the eight gyms and what they share (statues, badges)                                                                                                |
| `museum.js` `tower.js` `silph.js` `department.js` `safari.js` `mansion.js` `league.js` | the landmarks                                                                                                                                       |

## The contract with the game

- The camera looks north from the open south side, so a room is a three-walled set: nothing tall
  near the south edge, the important things against the far wall and the sides.
- The door mat is at (0, 4.74); the player comes in at (0, 3.0). Both stay free.
- Characters stand at floor height everywhere, so nothing a player walks on is raised: carpets,
  courts, pads and terraces are inlaid (top between y = 0.04 and 0.07).
- `npc` must be reachable to within 2 m. A person behind a counter stands inside a solid.
- `solids` are boxes on the floor, `{ x, z, w, d }`; the game adds 0.24 m around each.

## Building a room

```js
const r = new Room();
shell(r, { w: 14, north: -5.3, h: 5, wall: { upper, dado, rail, base } }); // colours as seen
tiles(r, { x0: -7, x1: 7, z0: -5.3, z1: 6.6, cols: ['#f1e9d8', '#e4d9c3'] });
r.box(ink('#c58a52'), x, y, z, w, h, d); // stands on y, centred on x and z
r.at(x, 0, z, turn, () => { ...; r.solid(0, 0, w, d); }); // a piece of furniture, placed and turned
return { obj: r.build(), npc: { x: 0, z: -3 }, solids: r.solids, bounds: { ... } };
```

A room is drawn in layers, one mesh and one draw call each: `matte` and `gloss` (lit), `glow`
(unlit: screens, lamps, the void), `glass` (see-through), `shade` (soft shadows), `halo` (additive
light). A layer named `glow:pulse`, `halo:flame` and so on is a layer of its own that a `tick`
can animate through `r.own(name)`.

## Colour

Colours are written as they should look on screen. `ink(colour, facing)` runs the screen curve
backwards and divides by the light on a surface that faces that way, so `ink('#e8483f')` is the
paint that shows as #e8483f. It knows two curves: the ACES film look, and the game's own grade in
`src/render/grade.js`, which it finds by name in three.js's tone-mapping chunk.

It depends on the indoor lamps of `src/world.js`: `SKY`, `GROUND` and `KEY` in `shell.js` repeat
their colours and strengths. Change them together. The rooms add one cool fill lamp of their
own in their materials (`FILL` in `kit.js`), because a single warm lamp from the front left
leaves the west wall and every right-hand side grey.

## Checking

`interiorFor` runs without a browser, so a room can be built and its floor walked in a script:
flood-fill from (0, 3.0) with the rule of `World.canMove` and check that the mat and the person
are reached. Keep a room under about 30k triangles and 10 layers.
