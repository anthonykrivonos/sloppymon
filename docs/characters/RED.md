# Red — character review

Red (including `player` and `ash`) is the first individual casting. No other trainer calls his portrait or wears his clothes. This is a real animated mesh in `makePerson('red')`, not a portrait pasted over the game.

## What is authored

Red uses a youth-weighted blend of an anatomical facial cage. The nose, lids, ears, jaw and mouth share its topology. The skin has a dedicated UV colour map. Brow fibres are fitted to the face in 3D and baked into that map; they do not float when he speaks. The iris has a separate optical normal for the convex cornea. Blink, upward gaze, small fixations, speech and smile are independent shapes. Hair is fitted to this face: short textured locks under a six-panel cap, with a separate groom at the brim. The vest panels and padded straps meet at the shoulders; the knees deform a continuous sewn denim surface. Gameplay skeleton names and the 1.61 m fitted height stay the same.

The face, hair and clothing have separate distance meshes. Face and hair maps are embedded in the bundle; they are not requested from a service. Source photographs or the full donor skin are not shipped. The normal unit test process needs neither the art sources nor a browser, and the standalone game has no added runtime dependency.

## Source assets and license

All imported model/texture inputs are MakeHuman system assets under **CC0 1.0**, not extracted SloppyMon models. Red's angles, proportions, wardrobe, hairline and the fit to the game's animation are adaptations. No identity or participation by an actual performer is asserted.

- [HM08 base, eye mesh / fitting weights, brown eye map, and expression and body targets](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data). [Asset license at the pinned revision](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.ASSETS.md).
- [Official CC0 system pack and per-asset listing](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html): `skins/young_asian_male/young_lightskinned_male_diffuse3.png`, `eyebrows/eyebrow001/`, `hair/short02/`. Only the used head/ear/oral UV islands are included. [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/).
- Skin source SHA-256: `f50016a5507fc687dc8df06599c8ea48de950cd185de33a71cafc1319ddab4d5`. Base OBJ: `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`.

## Rebuild the embedded art (not needed to play)

`tools/characters/bake-red.py` and `fitted.py` need NumPy and Pillow with WebP support. `fringe.py` fits the original loose hair cards to the actual forehead. `pack-red.mjs` uses meshoptimizer 1.1.1 as an **offline** simplifier; the game does not import it. All inputs are data, not executable plugins.

Place `3dobjs/base.obj` as `mh-base.obj` in a scratch source directory. Copy `eyes/high-poly/high-poly.{obj,mhclo}`, rename `eyes/materials/brown_eye.png` to `eyes.png`; copy the four named targets in `targets/macrodetails/` and `eye-{left,right}-closure`, `mouth-open`, `mouth-compression`, `mouth-corner-puller` from `targets/expression/units/asian/` (all `.target`). From the system pack, rename the skin noted above to `skin-source.png` and copy the OBJ, MHCLO and PNG files for `eyebrow001` and `short02` by basename. Then:

```sh
python3 tools/characters/bake-red.py "$SOURCES" "$SCRATCH"
bun tools/characters/pack-red.mjs "$SCRATCH" src/art/actors/hero/red-face.json "$MESHOPT_SIMPLIFIER_JS"
bun test tests/red-portrait.test.js
```

## Visual standard

Compare the exact same Pallet save, light, clock and lens, then change to a side view, a close-up in Oak's lab and normal walking distance. Run a blink, talk and a walk/run; don't use a passing test count as a judgement of realism. The eyes must occlude behind the lids, the straps must lie on the coat, the hairline must stay beneath the cap, and the trousers must bend without a detached knee. Remaining limitations: no scanned performance, full tear duct or offline strand rendering; hands, soft tissue during speech and the surrounding world can still give the model away.

## Art pass (the review sheet)

![Before and after](../screens/art-red-before-after.jpg)

`bun tools/character-review.js red` draws it again from the saved setup.

- **Skin** has the grain of skin, not the folds of a hide, and the light that comes back out of
  it past a shadow's edge is a warm tinge, not a second orange light (with every person in the
  cast, see [PEOPLE.md](PEOPLE.md)).
- **The cap's shadow** lies on the face as one shape with an edge. A face that fills the picture
  gets a sun map drawn for a face (2.2 m, two millimetres a texel), and a head and what is on it
  cast with a finer stand-in while the map is that close. It was a patchwork of squares.
- **Hands** are hands: a flat back with knuckles, separate bent fingers, a rounded thumb. The
  wristbands are round, knitted and turned in at their edges (they were ten-sided cups).
- **The seat of his jeans** is the denim his legs are cut from. In the slate of the wardrobe
  table it read as a dark bib hanging from under the vest, on the title screen too.
- **Shoes**: grained leather, not creased all over. The cap and its emblem are as they were.

- **The shade under the brim is whole.** The sun's filter followed a surface's own slope as
  far as it liked: a cheek that the sun only grazes, carried on as a plane for four texels of a
  portrait's map, rose above the brim that shades it, and was lit in pale patches the shape of
  its own faces. A slope is now followed no steeper for a close map than for the field's, and
  never more than a texel and a half's worth towards the light (`src/render/shadows.js`, for
  everything the sun lights).
- **Forearms** have the mass that runs down the thumb's side and the flexors behind it, with a
  shallow furrow between them, a flat oval wrist and a point to the elbow; the inside of the
  arm is paler. Within his 50,000 triangles (he has 48 to spare).

Still artificial: skin in the shade of the brim is evenly lit and looks waxy, because nothing
but the sun picks out its grain; the eyes have the sky in them but no lashes that read at
this distance; the hand is a block with fingers set into it (one skin for palm and fingers
needs triangles he does not have to spare); the fringe under the cap is a few dozen cards.
