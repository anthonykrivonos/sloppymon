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
  pixels wide. Seen edge-on, each shell layer gives way to its neighbours hair by hair.
- **Guard hairs.** Over the shells stand single strands (`stranded` in
  `src/render/surfaces/coat.js`): up to 16,000 to a joint, each a narrow ribbon turned to the
  camera, rooted all over the pelt, leaning its own way and of its own length, so that hairs
  cross and an outline is hairs and not a dither. Drawn only while a pile is 7 pixels or more
  on the screen (all of them at 20), on the full path, within an allowance of their own
  (150,000 triangles a picture); none is rooted under an eye or lies across one. Every furred
  species has them.
- **Markings with an edge.** The red of a cheek is pigment in the same pelt, and the mesh can
  place its edge no finer than its own faces, in steps. `marking(..., { crisp: true })` keeps
  what the second pigment adds apart (the `dye` attribute), and the picture decides hair by
  hair which pigment it is: an edge as fine as a hair, frayed as hairs lie.
- **Eyes.** Dark brown, set four millimetres deeper into the orbit, the lids ending in a bare,
  dark, wet margin, with short lashes on the upper lid that shut with it (`lashes`, `rim`,
  `margin` of `cornea`).
- **Lips.** The skull has an upper lip that swells over the seam, the crease of the seam and a
  lower lip set back beneath it; the hair in the crease is cropped and in shade. A closed mouth
  is a shadow under a lip. Half of the rings of the head's mesh lie across the face
  (`shape.rings`), where these features are.
- **Whiskers.** Five to a side, each stout at its follicle and drawn out to nothing, of unequal
  lengths, pale and dark.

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

It reads as a very well made film creature or a costly plush, not as an animal photographed.

- Nothing in the coat shades anything else: hairs do not shadow the hairs beneath them, and
  nothing darkens where an arm lies on the chest or the head on the collar. The renderer has no
  shadowing inside a pelt (the sun map is one depth a texel), and that is what gives fur depth.
- The trunk is a pear with a coat on it: no shoulder, elbow or haunch shows under the fur, and
  the hands are simple.
- One even, saturated yellow all over. The design asks for it; an animal is never so even.
- The sun shadow under a 40 cm animal is soft and coarse.
