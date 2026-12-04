# Ickachu (ID `Pikachu`): character review

The partner that follows the player and opens every fight. Built in code
(`pika` in `src/art/actors/mammals.js`); Raichu shares the builder and its head.

![Before and after](../screens/art-pikachu-before-after.jpg)

## What is authored

- **Head.** One welded skull under the coat, widest at the cheeks with a narrower braincase
  above them (it was an ellipsoid): a brow over each orbit, a stop and a bridge down to the nose,
  whisker pads either side of a cleft lip, a receding chin, a pouch in each cheek. The face is combed away
  from the nose (`shape.lay`), not along one line, so there is no whorl between the eyes. One
  pigment in several tones: paler round the muzzle and under the chin, deeper over the crown.
  Nor one length (`toned(..., pile)`): cropped on the muzzle and round the eyes, a ruff on each
  cheek and jowl, so the outline of the head is fur and not a ball.
- **Nose.** A wet leather pad that stands proud of the coat, with a nostril to each side and the
  cleft running down to the lip.
- **Ears.** Cups (`scoop`): bare, thin skin in a hollow between rolled, furred rims. The black
  of the tip is pigment in the same coat, with a ragged edge.
- **Tail.** One closed pelt (`slab`): thickest along its middle, rounded over to every edge. The
  brown root is pigment in the same skin; it was a second board laid over the first. Raunchu's
  bolt is the same kind of limb (its ears are still cut from a board).
- **Body and limbs.** Countershaded: chest and belly cream, the back and the crown a deeper
  amber (more pigment is warmer, not only darker). The trunk's coat runs down from the neck and
  out from the breastbone; one comb for the whole pelt left a whorl on the chest. Short sleeves
  of fur on the arms, five fingers with small claws.
- **Mouth.** Open, it is the dark of a mouth with the tongue low in it (`organs.js`, every
  species with a lip seam): the lining took its light edge-on and was a strip of chrome.
- **Coat.** Fur gathers into soft locks drawn out along the lay, deeper and warmer down the
  partings and palest at the ends (`src/render/surfaces/shader.js`), only while a lock is several
  pixels wide. Seen edge-on, each shell layer gives way to its neighbours hair by hair, so an
  outline is a pile and not a stack of sheets.

Size (0.40 m to the ears), rig, joints, moods, the bound on all fours and all detail levels are
unchanged; `tests/scale.test.js` and `src/art/actors/actors.test.js` hold them.

## Look at it again

```sh
bun tools/character-review.js pikachu                      # the sheet above, from the saved setup
bun tools/character-review.js pikachu --look close --low   # the phone path, no shells
bun tools/character-review.js pikachu --mood attack --at 0.2
bun tools/character-bench.js --shots                       # the field and both sides of a fight
```

## What still looks artificial

- At arm's length the coat is still shells: the fuzz of an outline is a dither, not strands that
  cross each other, and nothing darkens where an arm lies on the chest.
- The eyes have no lashes or tear line, the mouth at rest is a drawn line, and the hands are
  simple. The cheek patch has a soft edge because the mesh cannot carry a sharp one.
- The sun shadow under a 40 cm animal is soft and coarse.
