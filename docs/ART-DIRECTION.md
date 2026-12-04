# Art direction, second edition: as if filmed

The first edition of this game was drawn in a bright, rounded cartoon style. The person it is made
for looked at it and said: the graphics look low budget; the characters must be ultra realistic,
the SloppyMon highly realistic, the shaders of high quality; and the menus must be SloppyMon's own,
not a generic interface. This page is the answer, and it replaces every earlier note on style.

## The picture we are making

**A SloppyMon film shot on location.** Think of the live-action _Detective Pikachu_ and of a nature
documentary: every SloppyMon keeps its canon shape, markings and colours, and is built from the real
materials of the animal, plant, mineral or machine it is modelled on, under real light. People are
real people in canon clothes. Kanto is a real countryside with real small towns.

Not a cartoon, not a toy, not clay, not low-poly.

## Rules

1. **Canon first.** A SloppyMon must be recognised at a glance: silhouette, proportions, markings,
   colours and size follow the official art and the Sloppydex. Realism is in what it is made of and
   how it is put together, never in changing the design.
2. **Real materials, never one paint.** Fur has length, lay, undercoat and sheen. Bare skin has
   pores, folds and blood under it. Scales overlap. Feathers have a shaft and barbs and lie in
   rows. Shell, horn, claw and beak are hard and polished. Stone is cracked and gritty, metal
   brushed, slime wet. Eyes are wet globes with an iris, a pupil and the sky reflected in them.
3. **Real anatomy under the design.** A body that could move: shoulders, elbows, wrists, hips,
   knees, hocks, paws with toes and claws, nostrils, lips, teeth and a tongue where a mouth opens,
   eyelids that close. Muscle and fat show under the skin; nothing is a ball on a ball.
4. **Natural colour.** Canon hues as a camera would record them, not as a printer prints them.
   Colour varies over a body: darker along the back, paler under the belly, pink inside an ear,
   dust on the feet. No flat fills.
5. **People are people.** Real proportions (an adult stands seven to seven and a half heads tall,
   a ten-year-old about six), real faces (brow, cheekbones, nose with nostrils, lips, chin, ears),
   hands with five fingers, hair that is strands with a parting and a fall, clothes that are cloth
   with seams, folds, thickness, collars and laces. Canon outfits and colours.
6. **Physical light.** The sun and the whole sky light everything (image-based lighting), with
   soft shadows that touch what casts them, occlusion in every crease, haze with distance, and a
   neutral film curve. No candy saturation, no flat ambient.
7. **A world to match.** Ground, grass, bark, leaves, rock, water, timber, plaster, tile, brick,
   glass and metal hold up at arm's length. Buildings keep their canon roles, colours and signs,
   as real small-town architecture.
8. **Detail where the camera is.** Full detail for Pikachu at Red's heels, for Red, for whoever is
   spoken to and for both sides of a fight; less beyond twelve to fifteen metres.
9. **Menus are SloppyMon's.** The start menu, the text box, the battle commands, the party, the
   Sloppydex, the bag, the Trainer Card, the PC, the Mart and the Town Map work and read the way a
   player of the games expects, drawn cleanly at today's resolution. (Laid out anew: no official
   artwork, fonts or screens are copied.)

## Surfaces: how a model says what it is made of

The model identifies each surface; the renderer does not guess from colour. Characters, buildings,
props and rooms can share the physically based materials in `src/render/surfaces.js` by supplying
the attributes below. A preview with temporary tags is not a finished model: verify the authored
geometry both up close and in the game.

Per-vertex attributes (all `Float32`):

| attribute | size | meaning                                                                                                                                |
| --------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `color`   | 3    | base colour, as before                                                                                                                 |
| `surf`    | 4    | `[kind, size, finish, solid]`, made with `surface(kind, { size, finish, thin })`                                                       |
| `flow`    | 3    | unit vector in the mesh's own space, root to tip, along which fur, hair, feathers, scales, grain or weave lie; zero when there is none |
| `glow`    | 1    | 0 to 1, how brightly it is lit from within after dark (windows, lamps, signs, flames)                                                  |

- `kind`: a number from `SURF` (fur, skin, scales, feathers, horn, rock, metal, eye, cloth, hair,
  leaf, ember, mist, slime, leather, plastic, wood, bark, plaster, tile, brick, stone, glass,
  paint, soil …). `SURF.clay` (0) is plain matte paint: what anything is until it is given a
  surface.
- `size`: the size of the feature in metres: the length of fur, hair or a feather, the width of a
  scale, a plank, a brick, a roof tile, a thread. 0 takes the kind's usual size.
- `finish`: 0 dull and dry, 0.5 as the kind usually is, 1 polished or wet.
- `thin`: 0 solid, 1 thin enough for light to shine through (an ear, a fin, a wing, a leaf).
  It is stored as `solid = 1 - thin`, because a mesh without the attribute reads as 1 there.

A geometry without `surf` is drawn as clay. Use the functions, never the raw numbers:

```js
import {
  SURF,
  surface,
  actorMaterial,
  sceneryMaterial,
  roomMaterial,
  coat,
} from './render/surfaces.js';
surface('fur', { size: 0.018 }); // the four numbers of `surf` for one vertex
actorMaterial(); // the one material of creatures and people
sceneryMaterial({ sight: true }); // buildings and props; `sight` adds the line-of-sight fade
roomMaterial(); // rooms and battle halls
coat(mesh, 16); // shells of fur, hair or feathers over a mesh; null when it has none
```

`warmSurfaces(renderer)` generates the shared texture data once and uploads it for that WebGL
context. `setSurfaceQuality({ low, reducedMotion })` controls the optional coat layers without
changing the base surface. The renderer thins layers with distance and screen size, up to the
remaining triangle and draw budgets for the scene. A coat of eight layers or more over fur also
grows guard hairs, single strands that stand past the shells and cross each other, drawn only
while a pile is several pixels on the screen (`STRAND_PIXELS`) and within an allowance of their
own (`STRAND_TRIANGLES`, or a scene's `coatBudget.strandTriangles`). Two pigments in one pelt
can have an edge finer than the mesh: `marking(base, pigment, mask, { crisp: true })`.

## What counts as a visual pass

Judge the playable build, not a material ball or a high-resolution still rendered elsewhere.
With the same save and camera, compare a daylight face, a forest trail in side light, a room and
a harbour at dusk. Feet, shadows, tracks and spray must meet the visible surface. Cloth, fur,
leaves and stone must remain distinct both up close and at normal play distance; adding grain
everywhere does not count. Particles need a source and an end: a chimney, canopy, boot or water.
Check an actual turn, a moving camera and frame cost before accepting the change.
Passing code tests is necessary, but it is not evidence of AAA visual quality.

## Reviewing one character

A character is judged on a matched pair: the model as it was and as it is, from one saved camera,
lens, pose, moment, light and exposure (`tools/character-review-setups.js`), drawn with the
game's own renderer settings, materials, coat shells, daylight, shadows and finishing pass.

```sh
bun tools/character-review.js pikachu --baseline --rev 31f2734   # "before", from a commit's models
bun tools/character-review.js pikachu      # "after", and docs/screens/art-pikachu-before-after.jpg
bun tools/character-review.js pikachu --look close:span=0.4 --mood cry --at 0.34   # another look
bun tools/character-bench.js --shots       # the game itself: field and fights, desk and phone
bun tools/character-bench.js --rev 31f2734 # the same of a commit, to compare cost
```

Both run in a headless browser view (as `bun run og` does); stills go to `.playtest/art/`.
`docs/characters/` has a page for each character that has had a pass: what is authored, and what
still gives the model away. The Sloppydex studio (`src/studio-light.js`) turns its subject to the
sun; in the field the sun stands in the north, behind whoever faces the camera.

## Budgets

Measured at 1920×1080 on the machine the game is built on; the game must hold 60 frames a second
there with room to spare, so a whole frame stays under 11 ms.

- A field view: up to 900,000 triangles and 320 draw calls.
- A battle: up to 1,200,000 triangles (fur shells included) and 200 draw calls.
- A room: up to 300,000 triangles and 120 draw calls with its company.
- Small screens and software rendering use the low path (`World.low`): no fur shells or strands; the base
  material still draws the fur, feathers or hair. That is a detail budget. There is no
  reduced-motion setting (`REQUIRED-BEATS.md`): nothing else takes shells or motion away.
