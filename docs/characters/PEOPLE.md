# The cast other than Rick: character review

Professor Dope (`oak`), Billy the rival (`blue`), Brick (`brock`), Moisty (`misty`) and the
trainer classes share one builder (`buildPerson` and `portrait` in `src/art/actors/people.js`).
This pass fixed what was wrong with all of them at once; none has had a face of its own yet.

| | |
| --- | --- |
| ![Professor Dope](../screens/art-oak-before-after.jpg) | ![Billy](../screens/art-blue-before-after.jpg) |
| ![Brick](../screens/art-brock-before-after.jpg) | ![Moisty](../screens/art-misty-before-after.jpg) |
| ![Bug Eater](../screens/art-bugcatcher-before-after.jpg) | ![Li'l Punk](../screens/art-youngster-before-after.jpg) |
| ![Sass](../screens/art-lass-before-after.jpg) | ![Hitchhiker](../screens/art-hiker-before-after.jpg) |

## What changed

- **Skin.** The size of a skin is that of its pores and the lines between them. A person's are a
  fraction of a millimetre (`dermis`, `youngSkin`, `elderSkin`): at the sizes of an animal's
  hide a face cracked like drying mud and flushed in patches. Hides keep their folds.
- **One complexion.** Neck, shoulders, arms and hands are the pigment the face is. They were a
  paler, pinker swatch, and a head sat on a body of another colour.
- **Hair.** A lock thins to its end and so does the loose fibre over it: a hairline is no longer
  a comb of quills (every shell layer drew each thin tip again beside itself). A lock ends in the
  hair, a little short of the hairline, in many hairs together and not in one needle; a forelock
  lies on the brow (stood off by its own width it was a tusk) and ends in a soft edge.
- **Eyes** are a fifth of the face across, with lids that part in proportion; at a sixth they
  were buttons. A shaven jaw is a little cooler than a cheek, not a smear of ash.
- **Hands.** A flat back with a knuckle over each finger, squared where the fingers leave it;
  fingers of three bent bones with room between them; a rounded thumb.
- **Leather.** Pebbled grain with a few soft creases, not creases all over.
- **Shadows on a face.** At portrait distance the sun's shadow keeps its lift off the surface
  and its close-packed filter, a face that fills the picture gets a map drawn for a face, and a
  head and its hair cast with a finer stand-in (`light.js`, `shadows.js`, `actor-shadows.js`): a
  lit cheek was a patchwork of squares. Skin past a shadow's edge is tinged warm, not orange.

## What still looks artificial

Every one of these faces is a smooth sculpt with large, simple eyes, a planar jaw and a mouth
drawn as a line: a good mannequin, not a person. Hair is a few dozen modelled locks. Clothes
are better than the bodies in them. Each needs a face of its own, as Rick has
([RED.md](RED.md)); nothing here reuses his.

What stands in the way of that is not the game's code. Rick's head is a fitted anatomical
mesh with a photographic skin map, baked offline by `tools/characters/bake-red.py` from the
MakeHuman CC0 assets, and it is 1.2 MB of the bundle (`red-face.json`, `red-hair.json`). The
source assets are not on the machine the game is built on, the bake needs NumPy and Pillow,
which are not installed there, and nine more heads of that kind are about 10 MB more to
download before the title screen. The faces here come from one parametric function
(`portrait` in `people.js`, eight numbers a person): it can be tuned, and it cannot be made
to read as a photographed person. Strands over a head of hair were tried with the guard hairs
of the coats and taken out again: the modelled locks underneath still decide the outline.

`bun tools/character-review.js oak blue brock misty bugcatcher youngster lass hiker`
