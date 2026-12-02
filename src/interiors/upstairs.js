// Red's room: the floor above the kitchen. The bed, the television with the console before it,
// the PC on its desk, and Ickatchu's basket, which no other version of this room has.
import { Room, TAU, arc } from './kit.js';
import { shell, planks, FLOOR } from './shell.js';
import {
  bed,
  table,
  wardrobe,
  bookcase,
  roundRug,
  windowN,
  television,
  terminal,
  floorBall,
  plant,
  WHITE,
} from './props.js';
import { stairwell, gameConsole, cushion, FLOOR_BOARDS } from './homes.js';
import { poster, petBed, doll } from './cottages.js';

const WOOD = '#c98d55',
  WALL = { upper: '#eef6ff', dado: '#bcd9f2', rail: WOOD, base: '#a9713f', cap: '#eef6ff' };

/** Red's room, upstairs in his house. */
export function redsRoom() {
  const r = new Room(),
    north = -3.7,
    hw = 5,
    h = 3.3;
  shell(r, {
    w: hw * 2,
    north,
    h,
    wall: WALL,
    stripes: { col: '#dfeeff', step: 0.5, width: 0.25, top: 0 },
  });
  planks(r, { x0: -hw, x1: hw, z0: north, z1: 6.6, cols: FLOOR_BOARDS, gap: '#b98556' });
  // the stairs down, where the stairs up are below
  stairwell(r, 3.4, hw, north, -1.15, h, WALL, 1, { down: true, to: 1 });
  r.stairs('Go downstairs', 4.2, -0.95, 1, [4.2, -0.3], { h: 2.6 });

  // the bed in the far corner, a window over the desk, the PC
  bed(r, -4.2, north + 1.2, { quilt: '#e8483f', fold: WHITE });
  windowN(r, -2.3, 2.15, 1.5, 1.2, { z: north, curtain: '#59a9ee', rod: WOOD });
  table(r, -2.3, north + 0.42, 1.9, 0.72, 0.62, { top: WOOD, solid: false });
  r.at(-2.3, 0.62, north + 0.42, 0, () => terminal(r, 0, 0, { trim: '#59a9ee' }), 0.62);
  r.shadow(-2.3, north + 0.5, 1.9, 0.72, { a: 0.26 });
  r.solid(-2.3, north + 0.42, 1.9, 0.72);
  // the television and, on the rug before it, the console
  television(r, 0.6, north + 0.3, { w: 1.3, wood: WOOD }, (put, sw, sh) => {
    put('#7fc8ff', [
      [-sw / 2, -sh / 2],
      [sw / 2, -sh / 2],
      [sw / 2, sh / 2],
      [-sw / 2, sh / 2],
    ]);
    put('#63b85f', arc(0, -sh / 2, sw * 0.6, 0, Math.PI, 14, sh * 0.5));
    put('#e8483f', arc(-sw * 0.18, -sh * 0.05, sh * 0.13, 0, TAU, 10));
    put('#f7d038', arc(sw * 0.2, sh * 0.1, sh * 0.1, 0, TAU, 10));
  });
  roundRug(r, 0.6, -1.5, 1.25, ['#59a9ee', '#eef6ff', '#8fc6f2']);
  gameConsole(r, 0.6, -2.15);
  cushion(r, 0.1, -1.2, '#e8483f', 0.3);
  cushion(r, 1.25, -1.35, '#f7d038', -0.4);
  // books and trophies, a wardrobe, posters, toys
  bookcase(r, 2.45, north + 0.24, 1.3, 1.9, { wood: WOOD, seed: 6 });
  poster(r, -0.55, 2.25, north, 'Ickatchu');
  wardrobe(r, -4.62, 1.7, { ry: Math.PI / 2, wood: WOOD });
  floorBall(r, -1.5, 1.7, 0.95, { y: FLOOR + 0.004, stock: 'linen', feature: 0.002 });
  petBed(r, -3.3, -0.7, '#f7d038', 0.85);
  doll(r, 2.2, 0.02, 1.9, 'clefairy', 1.3, -0.5);
  r.blot(2.2, 1.9, 0.3, { a: 0.24 });
  plant(r, 4.35, 2.9, { kind: 'broad', s: 0.9, pot: WHITE, band: '#59a9ee' });

  r.use('Use the PC', -2.3, north + 0.5, 'Red’s PC', null, { action: 'storage', h: 1.9 });
  r.use(
    'Look at the bed',
    -4.2,
    north + 1.2,
    'Bed',
    'Made, and tucked in tight. Mom has been in again. Under the pillow: a spare cap.',
    { reach: 1.7, h: 1.2 },
  );
  r.use(
    'Play the console',
    0.6,
    -2.15,
    'Console',
    'A plumber is frozen in mid-jump on the screen. You could go on from here… but Ickatchu is tapping its foot by the stairs.',
    { reach: 1.3, h: 0.7 },
  );
  r.use(
    'Look at the basket',
    -3.3,
    -0.7,
    'Ickatchu’s basket',
    'A yellow blanket with a scorch mark in the shape of a small lightning bolt. Somebody had a dream.',
    { reach: 1.4, h: 0.8 },
  );
  r.use(
    'Look out of the window',
    -2.3,
    north,
    'Window',
    'Pallet Town from above: the lab’s roof, the sea, and Route 1 running north like a promise.',
    { reach: 1.6, h: 3.0 },
  );

  return {
    obj: r.build(),
    solids: r.solids,
    bounds: { minX: -4.55, maxX: 4.55, minZ: north + 0.5, maxZ: 5.28 },
  };
}
