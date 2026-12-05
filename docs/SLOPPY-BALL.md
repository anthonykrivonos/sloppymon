# The Sloppy Ball

The ball is a prison uniform. Every ball in the game, wherever it is made or drawn, is this one.

![A Sloppy Ball in a fight](screens/ball-battle.jpg)

## What it looks like

- **The shell** is off-white (`#f3efe4`) with **four dark stripes** (`#263433`) level all round
  it. On a ball of radius 1 the stripes lie between the heights 0.125 and 0.375 and between
  0.625 and 0.875, above the middle and below it. The middle, where the ball opens, and the two
  caps are white.
- **The number plate** is on the front, across the white middle: a rounded rectangle 0.92 wide
  and 0.4 high with a dark line (`#1c2b2a`) along its outline, in the colour of the kind of
  ball, with the inmate's number **0151** on it. The digits are cut from upright and level
  bars, as a stencil is, so they are the same shapes in every medium. On a ball in the round the
  plate is a strip of tin bent round the front, a little proud of the shell. Nothing else
  stands out of a ball.
- **Kinds.** The stripes are the same on every kind; only the plate differs. A maker names a
  kind by the colour that used to mark it, and its hue picks the plate: none or a red is the
  ordinary ball (`#d9463c`), then blue (`#3f74d6`), yellow (`#f2b62c`) and green (`#4e9f57`);
  a pink mark has a violet plate (`#7d55c7`) and a mark with no colour a slate one (`#76838c`).
  The digits are white.
- **The best ball** (a purple mark: the Baller Ball) is gold: a shell of `#fbd24a` with the
  same dark stripes, a plate of `#e9a82a` and dark digits, in lacquer and not in metal (metal
  shows the room, and a room is dim).
- **The finish** is painted enamel, a little glossy.
- Nothing on a ball is pink or a skin tone.

## Seen small

A ball drawn small keeps its stripes and its plate and leaves the digits out.

| Where | The digits are left out |
| --- | --- |
| A mark in a menu | under 20 px across, or under 14 px where the screen has two dots or more to the pixel (the mark measures itself: a container query in `src/interface.css`) |
| The site's icon | under 30 px (a media query in the SVG itself) |
| A mark on a wall of a room | under 0.14 m in radius |
| A sign on a building | under 0.4 m in radius (the back of a Center) |
| A ball on a shelf, the loading screen's ball, a carved stone | always |

## In a fight

The thrown ball opens along a hairline in the white middle; the half above it is the lid, hinged
at the back. **The plate is riveted to the base** and stands up past its rim, so the number
stays whole and readable while the ball is open. The ball turns its plate to the camera about
its upright axis, so its stripes are level when it rests, and it rocks from side to side as the
camera sees it.

## Where it is made

Every maker takes its colours, its measures and the shapes of the digits from
`src/art/ball-look.js`. A ball in the round is `ballSolid` of `src/art/ball-solid.js`: plain
lists of numbers, the stripes as bands of the shell and the paint in the vertices, so a ball is
one mesh and one draw call and needs no texture.

| Maker | What it makes |
| --- | --- |
| `src/art/loose-ball.js` | the ball on the Professor's table, the one he throws, the six of a treatment |
| `src/render/effects.js` | the ball thrown in a fight |
| `src/interiors/instruments.js` (`captureBall`, `shelfBall`) | the balls in rooms: on counters and tables, under glass, on shelves, in baskets |
| `src/interiors/props.js` (`ballMark`, `wallBall`, `floorBall`) | flat marks: on a wall, inlaid in a floor, on a monitor, in chalk, on a poster, cut in stone |
| `src/art/scenery/kit.js` (`fieldBall`) | the medallion on a Center, a Mart and the League |
| `src/ui/handheld.js` (`ball`), `src/ui/marks.js` (`icon('ball')`, `icon('party')`) | the marks of the menus, in the four shades |
| `src/boot-scene.js` | the ball of the loading screen, twelve dots across |
| `src/site/fieldmark.js` | the site's icon |

The site's icon is a file: after a change to the look run `bun tools/fieldmark.js` (it writes
`public/fieldmark.svg`) and then `bun run og` (it draws the PNG icons from that file).

## How it is held

`tests/sloppy-ball.test.js` holds the look maker by maker: the four stripes at their heights and
whole all the way round, the plate of the kind's colour on the front, the number the right way
round and upright, the gold ball, the digits left out only where a ball is small, that nothing
is pink or a skin tone, and that no maker keeps anything of the balls before this one.

To look at it, see "The Sloppy Ball" in `TESTING.md`.
