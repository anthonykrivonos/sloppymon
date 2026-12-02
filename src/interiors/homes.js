// Houses. Red's: the kitchen corner, the television with the console on the rug before it, the
// dining table where Mom is, and the stairs up in the far right corner.
import { Room, PI, TAU, arc, roundRect, mix } from './kit.js';
import { model } from './sculpt.js';
import { shell, planks, pier, ink, dye } from './shell.js';
import { doorFront } from './joinery.js';
import { landscapePrint, railway } from './prints.js';
import {
  plant,
  sofa,
  roundTable,
  table,
  chair,
  bookcase,
  doormat,
  rug,
  roundRug,
  windowN,
  picture,
  sidePicture,
  television,
  pool,
  vase,
  WHITE,
  DARK,
} from './props.js';

// Oiled oak, stained end grain and an eggshell paper. These are material swatches, not a
// room-wide desaturation: the screen phosphor, flowers and glazed tea set keep their own hues.
const WOOD = '#a17b57',
  WOOD_DARK = '#7d5e48';
export const HOUSE_WALL = {
  upper: '#e8e1d3',
  dado: '#b69b7e',
  rail: '#9a7b5c',
  base: '#7d634f',
  cap: '#d9cfbb',
};
export const FLOOR_BOARDS = ['#c0a386', '#b99a7e', '#c6aa8b', '#b5987b'];

/** The kitchen run along the far wall: fridge, sink, stove, wall cabinets. x0 is its left end. */
export function kitchen(r, x0, north, o = {}) {
  const top = o.top || '#7fcdb8',
    door = '#fff9ee',
    z = north + 0.33;
  // fridge
  r.slab(ink('#f2fbf6'), x0 + 0.45, 0, z + 0.03, 0.86, 1.82, 0.7, {
    cr: 0.07,
    r: 0.04,
    m: 'gloss',
  });
  r.panel(ink('#b9cfc6', 'south'), x0 + 0.45, 1.17, 0.8, 0.014, z + 0.382);
  for (const [y, h] of [
    [1.25, 0.34],
    [0.62, 0.46],
  ])
    r.box(ink('#aebbc4'), x0 + 0.76, y, z + 0.4, 0.035, h, 0.035, { r: 0.012, m: 'gloss' });
  r.lathe(
    ink('#d9a25f'),
    x0 + 0.45,
    1.82,
    z,
    [
      [0, 0],
      [0.14, 0, 'b'],
      [0.2, 0.04],
      [0.25, 0.14],
    ],
    { seg: 12 },
  );
  [
    ['#ff7a5c', -0.06, 0.02],
    ['#ffd45c', 0.07, -0.03],
    ['#ff9a4a', 0.0, 0.08],
  ].forEach(([c, dx, dz]) =>
    r.ball(ink(c), x0 + 0.45 + dx, 1.95, z + dz, 0.075, 0.075, 0.075, {
      seg: 8,
      rings: 5,
      m: 'gloss',
    }),
  );
  r.shadow(x0 + 0.45, z + 0.06, 0.86, 0.7, { a: 0.3 });
  // base cabinets and worktop
  const cx = x0 + 2.05,
    w = 2.3;
  r.box(ink('#b98a5c'), cx, 0, z - 0.02, w - 0.06, 0.1, 0.56, { r: 0 });
  r.slab(ink(door), cx, 0.08, z, w, 0.8, 0.62, { cr: 0.04, r: 0.015 });
  r.slab(ink(top), cx, 0.87, z + 0.01, w + 0.05, 0.055, 0.68, {
    cr: 0.05,
    r: 0.02,
    bottom: true,
    m: 'gloss',
  });
  for (let i = 0; i < 4; i++) {
    const dx = cx - w / 2 + 0.3 + i * 0.57;
    if (i === 3) continue;
    doorFront(r, dx, 0.47, z + 0.3, 0.546, 0.714, dye('board', '#d9d4c2'), {
      knob: i % 2 ? -0.19 : 0.19,
    });
  }
  // sink
  const sx = cx - 0.62;
  r.floor(
    dye('brushed', '#b1b8b5', 'up'),
    roundRect(0.66, 0.42, 0.06, 3, sx, z + 0.02).map((p) => [p[0], p[1]]),
    0.927,
  );
  r.floor(
    dye('brushed', '#84908f', 'up'),
    roundRect(0.56, 0.32, 0.05, 3, sx, z + 0.02).map((p) => [p[0], p[1]]),
    0.929,
  );
  r.pipe(
    dye('brushed', '#c4cbca'),
    [
      [sx, 0.92, z - 0.22],
      [sx, 1.14, z - 0.22],
      [sx, 1.2, z - 0.14],
      [sx, 1.14, z - 0.06],
    ],
    0.018,
    { seg: 6, m: 'gloss' },
  );
  // stove: an oven under two rings, with a kettle and a pan
  const ox = cx + 0.72;
  r.box(ink('#e9eef1'), ox, 0.1, z + 0.02, 0.7, 0.78, 0.62, { r: 0.02, m: 'gloss' });
  r.panel(dye('crystal', '#45494a', 'south'), ox, 0.45, 0.54, 0.36, z + 0.332);
  r.box(ink('#aebbc4'), ox, 0.7, z + 0.35, 0.5, 0.03, 0.03, { r: 0.012, m: 'gloss' });
  r.floor(
    ink('#3d424e', 'up'),
    roundRect(0.66, 0.52, 0.04, 3, ox, z + 0.02).map((p) => [p[0], p[1]]),
    0.928,
  );
  for (const s of [-1, 1]) {
    r.floor(ink('#8a8f9a', 'up'), arc(ox + s * 0.17, z + 0.02, 0.11, 0, TAU, 14), 0.93);
    r.floor(ink('#3d424e', 'up'), arc(ox + s * 0.17, z + 0.02, 0.07, 0, TAU, 12), 0.931);
  }
  for (let i = 0; i < 4; i++)
    r.cyl(ink('#4b5262'), ox - 0.24 + i * 0.16, 0.84, z + 0.33, 0.028, 0.03, {
      rx: PI / 2,
      seg: 8,
      b: 0,
    });
  r.lathe(
    ink('#e8483f'),
    ox - 0.17,
    0.932,
    z + 0.02,
    [
      [0, 0],
      [0.1, 0, 'b'],
      [0.115, 0.02],
      [0.1, 0.11, 's'],
      [0.05, 0.15, 's'],
      [0, 0.155],
    ],
    { seg: 12, m: 'gloss' },
  );
  r.pipe(
    ink(DARK),
    [
      [ox - 0.25, 1.02, z + 0.02],
      [ox - 0.17, 1.13, z + 0.02],
      [ox - 0.09, 1.02, z + 0.02],
    ],
    0.012,
    { seg: 5 },
  );
  r.rod(ink('#e8483f'), [ox - 0.08, 0.99, z + 0.02], [ox + 0.0, 1.05, z + 0.02], 0.016, {
    seg: 5,
    m: 'gloss',
  });
  r.cyl(ink('#cfd8df'), ox + 0.17, 0.932, z + 0.02, 0.1, 0.09, { seg: 12, b: 0.01, m: 'gloss' });
  r.rod(ink(DARK), [ox + 0.26, 1.0, z + 0.02], [ox + 0.42, 1.02, z + 0.1], 0.014, { seg: 5 });
  // tiles behind, and the cabinets on the wall with a rail of utensils
  r.panel(dye('tile', '#eeeae0', 'south'), cx, 1.27, w, 0.66, north + 0.003, {
    feature: 0.22,
    flow: [0, 1, 0],
  });
  for (let i = 1; i < 8; i++)
    r.panel(ink('#e6dcc8', 'south'), cx - w / 2 + (i * w) / 8, 1.27, 0.012, 0.66, north + 0.005);
  for (let j = 1; j < 3; j++)
    r.panel(ink('#e6dcc8', 'south'), cx, 0.94 + j * 0.22, w, 0.012, north + 0.005);
  r.slab(ink(door), cx, 1.66, north + 0.19, w, 0.72, 0.38, { cr: 0.04, r: 0.02, bottom: true });
  for (let i = 0; i < 4; i++) {
    const dx = cx - w / 2 + 0.3 + i * 0.57;
    doorFront(r, dx, 2.02, north + 0.37, 0.546, 0.655, dye('board', '#ded9c8'), {
      knob: i % 2 ? -0.19 : 0.19,
    });
  }
  r.rod(ink('#aebbc4'), [cx - 0.5, 1.56, north + 0.06], [cx + 0.3, 1.56, north + 0.06], 0.012, {
    seg: 5,
  });
  ['#e8483f', '#f2b83a', '#3f8fd6'].forEach((c, i) => {
    r.rod(
      ink(c),
      [cx - 0.36 + i * 0.26, 1.55, north + 0.07],
      [cx - 0.36 + i * 0.26, 1.3, north + 0.07],
      0.012,
      { seg: 5 },
    );
    r.ball(ink(c), cx - 0.36 + i * 0.26, 1.26, north + 0.07, 0.045, 0.06, 0.015, {
      seg: 8,
      rings: 4,
    });
  });
  // a board, a jar and plates on the worktop
  r.box(ink('#d9a25f'), cx + 0.08, 0.93, z + 0.06, 0.34, 0.02, 0.24, { r: 0.008 });
  r.ball(ink('#ff6a55'), cx + 0.03, 0.985, z + 0.08, 0.045, 0.04, 0.045, {
    seg: 8,
    rings: 5,
    m: 'gloss',
  });
  r.ball(ink('#7fcf6a'), cx + 0.14, 0.975, z + 0.04, 0.035, 0.03, 0.05, {
    seg: 8,
    rings: 5,
    m: 'gloss',
  });
  r.shadow(cx, z + 0.05, w, 0.62, { a: 0.3 });
  r.solid(x0 + 1.63, z + 0.02, 3.2, 0.7);
}
/**
 * A stairwell in a far corner: a doorway with steps that climb into the dark. side: +1 when it
 * stands against the east wall (its own wall is on the west), -1 against the west wall.
 * o: down (the steps lead down into the floor instead of up), to (a plate over the doorway
 * shows an arrow and as many dots as the number of the floor the stairs lead to).
 */
export function stairwell(r, x0, x1, north, z1, h, wall, side = 1, o = {}) {
  const xc = (x0 + x1) / 2,
    dw = Math.min(1.2, x1 - x0 - 0.3),
    dh = 2.2,
    t = 0.14;
  // the wall beside the stairs, and the front with its doorway
  if (side > 0) pier(r, x0, x0 + t, north, z1, h, wall, { facing: 'east' });
  else pier(r, x1 - t, x1, north, z1, h, wall, { facing: 'west' });
  pier(r, x0, xc - dw / 2, z1 - t, z1, h, wall);
  pier(r, xc + dw / 2, x1, z1 - t, z1, h, wall);
  r.box(ink(wall.upper, 'south'), xc, dh, z1 - t / 2, dw + 0.02, h - dh, t, { r: 0 });
  r.box(ink(wall.cap || wall.upper, 'south'), xc, h, z1 - t / 2, dw + 0.1, 0.1, t + 0.06, {
    r: 0.02,
  });
  for (const s of [-1, 1])
    r.box(
      ink(wall.rail || WOOD, 'south'),
      xc + s * (dw / 2 + 0.03),
      0,
      z1 + 0.012,
      0.1,
      dh + 0.08,
      0.05,
      { r: 0.015 },
    );
  r.box(ink(wall.rail || WOOD, 'south'), xc, dh, z1 + 0.012, dw + 0.16, 0.1, 0.05, { r: 0.015 });
  if (o.to) {
    // which way, and to which floor
    const y = Math.min(h - 0.38, dh + 0.42),
      z = z1 + 0.004,
      up = o.down ? -1 : 1;
    r.wall(ink('#fffaf0', 'south'), arc(xc, y, 0.27, 0, TAU, 20), z);
    r.wall(
      ink(wall.rail || WOOD_DARK, 'south'),
      [
        [xc - 0.14, y - up * 0.02],
        [xc + 0.14, y - up * 0.02],
        [xc, y + up * 0.17],
      ],
      z + 0.002,
    );
    for (let i = 0; i < o.to; i++)
      r.wall(
        ink(wall.rail || WOOD_DARK, 'south'),
        arc(xc - (o.to - 1) * 0.045 + i * 0.09, y - up * 0.12, 0.03, 0, TAU, 8),
        z + 0.002,
      );
  }
  // The treads are the same timber up the flight; the stairwell casts its own shade.
  const n = o.down ? 0 : Math.floor((z1 - north - 0.2) / 0.3);
  if (o.down) {
    r.floor(
      dye('blackout', '#2b2330', 'raw'),
      [
        [xc - dw / 2, north],
        [xc + dw / 2, north],
        [xc + dw / 2, z1 - 0.5],
        [xc - dw / 2, z1 - 0.5],
      ],
      0.046,
      { m: 'glow' },
    );
    r.box(ink('#e9bf8b', 'up'), xc, 0, z1 - 0.32, dw, 0.045, 0.36, { r: 0.012 });
    for (const s of [-1, 1])
      r.rod(
        ink(wall.rail || WOOD, 'south'),
        [xc + s * (dw / 2 - 0.07), 0.95, z1 - 0.2],
        [xc + s * (dw / 2 - 0.07), 0.25, north + 0.4],
        0.03,
        { seg: 6 },
      );
  }
  for (let i = 0; i < n; i++) {
    const z = z1 - 0.12 - i * 0.3;
    r.box(dye('board', WOOD_DARK), xc, 0, z - 0.15, dw, (i + 1) * 0.2 - 0.03, 0.3, {
      r: 0,
    });
    r.box(dye('board', '#b39a7b'), xc, (i + 1) * 0.2 - 0.035, z - 0.14, dw, 0.04, 0.33, {
      r: 0.012,
    });
  }
  const dark = dye('blackout', '#2b2330', 'raw'),
    dim = dye('blackout', '#6b5a50', 'raw');
  r.wall(
    dark,
    [
      [xc - dw / 2, 0],
      [xc + dw / 2, 0],
      [xc + dw / 2, dh],
      [xc - dw / 2, dh],
    ],
    north + 0.01,
    { m: 'glow' },
  );
  for (const s of [-1, 1])
    r.side(
      dim,
      [
        [z1 - t, 0],
        [north, 0],
        [north, dh],
        [z1 - t, dh],
      ],
      xc + s * (dw / 2 - 0.001),
      -s,
      { m: 'glow', cols: [dim, dark, dark, dim] },
    );
  r.floor(
    dark,
    [
      [xc - dw / 2, north],
      [xc + dw / 2, north],
      [xc + dw / 2, z1 - t],
      [xc - dw / 2, z1 - t],
    ],
    dh,
    { m: 'glow' },
  );
  r.shadow(xc, z1 + 0.1, x1 - x0, 0.3, { a: 0.22 });
  r.solid(xc, (north + z1) / 2, x1 - x0, z1 - north);
}
/** The console on the floor, with two pads on their leads. */
export function gameConsole(r, x, z) {
  r.box(ink('#d9dce3'), x, 0.062, z, 0.42, 0.09, 0.32, { r: 0.02, m: 'gloss' });
  r.box(ink('#8b84b8'), x, 0.15, z - 0.02, 0.26, 0.012, 0.14, { r: 0 });
  r.box(ink('#4b5262'), x, 0.152, z - 0.02, 0.2, 0.014, 0.03, { r: 0 });
  for (const s of [-1, 1])
    r.box(ink('#8b84b8'), x + s * 0.15, 0.15, z + 0.09, 0.07, 0.014, 0.05, { r: 0.006 });
  const pad = (px, pz, ry) => {
    r.slab(ink('#d9dce3'), px, 0.062, pz, 0.26, 0.035, 0.11, {
      cr: 0.05,
      r: 0.012,
      ry,
      m: 'gloss',
    });
    r.at(px, 0, pz, ry, () => {
      r.box(ink('#4b5262'), -0.075, 0.097, 0, 0.06, 0.006, 0.02, { r: 0 });
      r.box(ink('#4b5262'), -0.075, 0.097, 0, 0.02, 0.006, 0.06, { r: 0 });
      [
        ['#e8483f', 0.1, 0],
        ['#f2c230', 0.07, 0.03],
        ['#3f8fd6', 0.07, -0.03],
        ['#49b57a', 0.04, 0],
      ].forEach(([c, dx, dz]) => r.floor(ink(c, 'up'), arc(dx, dz, 0.014, 0, TAU, 8), 0.0985));
    });
  };
  pad(x - 0.2, z + 0.62, 0.3);
  pad(x + 0.45, z + 0.4, -0.5);
  r.pipe(
    ink('#6b7280'),
    [
      [x - 0.12, 0.075, z + 0.16],
      [x - 0.3, 0.07, z + 0.34],
      [x - 0.12, 0.07, z + 0.5],
      [x - 0.2, 0.075, z + 0.58],
    ],
    0.008,
    { seg: 4 },
  );
  r.pipe(
    ink('#6b7280'),
    [
      [x + 0.12, 0.075, z + 0.16],
      [x + 0.36, 0.07, z + 0.2],
      [x + 0.42, 0.075, z + 0.36],
    ],
    0.008,
    { seg: 4 },
  );
  r.pipe(
    ink('#6b7280'),
    [
      [x, 0.09, z - 0.16],
      [x - 0.1, 0.07, z - 0.5],
      [x + 0.05, 0.07, z - 0.9],
    ],
    0.009,
    { seg: 4 },
  );
  r.shadow(x, z, 0.42, 0.32, { a: 0.24, soft: 0.14 });
}
export function cushion(r, x, z, col, ry = 0) {
  r.slab(dye('linen', col), x, 0.06, z, 0.62, 0.11, 0.62, { cr: 0.16, r: 0.05, ry });
  r.shadow(x, z, 0.62, 0.62, { a: 0.2, soft: 0.16 });
}
// A round clock on the far wall.
export function clock(r, x, y, z, R = 0.24, col = WOOD) {
  r.cyl(ink(col, 'south'), x, y, z, R, 0.05, { rx: PI / 2, seg: 24, b: 0.02 });
  r.wall(ink(WHITE, 'south'), arc(x, y, R * 0.84, 0, TAU, 24), z + 0.052);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    r.wall(
      ink(DARK, 'south'),
      arc(x + Math.sin(a) * R * 0.7, y + Math.cos(a) * R * 0.7, i % 3 ? 0.012 : 0.02, 0, TAU, 6),
      z + 0.054,
    );
  }
  r.wall(
    ink(DARK, 'south'),
    [
      [x - 0.012, y],
      [x + 0.012, y],
      [x + 0.1 * (R / 0.24), y + 0.09 * (R / 0.24)],
      [x + 0.085 * (R / 0.24), y + 0.105 * (R / 0.24)],
    ],
    z + 0.055,
  );
  r.wall(
    ink('#e8483f', 'south'),
    [
      [x - 0.01, y],
      [x + 0.01, y],
      [x - 0.04 * (R / 0.24), y + 0.17 * (R / 0.24)],
      [x - 0.06 * (R / 0.24), y + 0.16 * (R / 0.24)],
    ],
    z + 0.056,
  );
}
/** Tea for two and a plate of cookies, on a table top at height y. */
export function teaSet(r, x, y, z) {
  const glaze = dye('porcelain', '#d9ddc9'),
    foot = dye('hewn', '#9d876b'),
    blue = dye('porcelain', '#476c77'),
    tea = dye('crystal', '#9c793f');
  // A thrown side-handled kyūsu. The lid seats in a real rebate, and both the spout and
  // the hollow grip turn back on themselves at the rolled lip rather than ending in a cap.
  r.at(x, y, z, -0.27, () => {
    r.lathe(
      foot,
      0,
      0,
      0,
      [
        [0.045, 0],
        [0.057, 0],
        [0.059, 0.009],
      ],
      { seg: 24 },
    );
    r.lathe(
      glaze,
      0,
      0,
      0,
      [
        [0.051, 0.008],
        [0.071, 0.015, 's'],
        [0.091, 0.035, 's'],
        [0.101, 0.072, 's'],
        [0.098, 0.094, 's'],
        [0.079, 0.115, 's'],
        [0.06, 0.125],
        [0.06, 0.133],
        [0.054, 0.133],
        [0.052, 0.123],
      ],
      { seg: 28 },
    );
    r.lathe(
      blue,
      0,
      0,
      0,
      [
        [0.058, 0.132],
        [0.059, 0.136],
        [0.054, 0.138],
      ],
      { seg: 26 },
    );
    r.lathe(
      glaze,
      0,
      0,
      0,
      [
        [0.055, 0.136],
        [0.051, 0.141, 's'],
        [0.022, 0.15, 's'],
        [0.009, 0.151],
        [0.008, 0.155],
        [0.015, 0.161, 's'],
        [0.012, 0.168, 's'],
        [0, 0.17],
      ],
      { seg: 24 },
    );
    r.lathe(
      glaze,
      0.071,
      0.059,
      -0.006,
      [
        [0.034, 0],
        [0.033, 0.021, 's'],
        [0.022, 0.059, 's'],
        [0.018, 0.087, 's'],
        [0.019, 0.097],
        [0.014, 0.098],
        [0.013, 0.087],
        [0.016, 0.061],
      ],
      { seg: 18, rz: -0.86 },
    );
    r.lathe(
      blue,
      -0.028,
      0.072,
      0.071,
      [
        [0.028, 0],
        [0.024, 0.023, 's'],
        [0.015, 0.064, 's'],
        [0.017, 0.108, 's'],
        [0.019, 0.12],
        [0.012, 0.12],
        [0.011, 0.099],
      ],
      { seg: 16, rx: 1.26, ry: -0.49 },
    );
  });
  for (const [dx, dz] of [
    [-0.25, 0.12],
    [0.22, 0.19],
  ]) {
    const xx = x + dx,
      zz = z + dz;
    r.lathe(
      glaze,
      xx,
      y,
      zz,
      [
        [0.027, 0],
        [0.053, 0.003, 's'],
        [0.067, 0.011],
        [0.066, 0.014],
        [0.037, 0.009, 's'],
        [0, 0.009],
      ],
      { seg: 18 },
    );
    r.lathe(
      glaze,
      xx,
      y + 0.009,
      zz,
      [
        [0.023, 0],
        [0.026, 0.004],
        [0.027, 0.012, 's'],
        [0.038, 0.038, 's'],
        [0.043, 0.062],
        [0.04, 0.063],
        [0.037, 0.052],
        [0.028, 0.025],
      ],
      { seg: 20 },
    );
    r.lathe(
      blue,
      xx,
      y + 0.009,
      zz,
      [
        [0.0418, 0.055],
        [0.0423, 0.058],
      ],
      { seg: 20 },
    );
    r.lathe(
      tea,
      xx,
      y + 0.009,
      zz,
      [
        [0.037, 0.05],
        [0.035, 0.049],
        [0, 0.049],
      ],
      { seg: 20 },
    );
  }
  r.cyl(ink('#ffd9d2'), x - 0.1, y, z - 0.22, 0.13, 0.014, { seg: 14, b: 0, m: 'gloss' });
  for (let i = 0; i < 4; i++)
    r.cyl(
      ink('#d9a25f'),
      x - 0.1 + Math.sin(i * 1.6) * 0.055,
      y + 0.014 + (i % 2) * 0.012,
      z - 0.22 + Math.cos(i * 1.6) * 0.055,
      0.04,
      0.014,
      { seg: 8, b: 0 },
    );
}

// A small dessert apple. The peel blush follows longitudinal streaks, not a baked highlight.
// Both poles fold inward; the woody stalk grows out of the dimple rather than off a sphere.
function apple(r, x, y, z, radius, golden, turn) {
  const P = [],
    C = [],
    I = [],
    n = 16,
    peel = dye('polymer', golden ? '#c4a455' : '#a94839'),
    blush = golden ? '#a5a461' : '#b77952',
    rows = [
      [0.02, 0.15],
      [0.3, 0.08],
      [0.6, 0.18],
      [0.86, 0.49],
      [0.96, 0.86],
      [1, 1.12],
      [0.89, 1.43],
      [0.61, 1.58],
      [0.34, 1.56],
      [0.13, 1.4],
      [0.02, 1.36],
    ];
  r.at(x, y, z, turn, () => {
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < n; i++) {
        const t = (TAU * i) / n,
          [w, h] = rows[j],
          lobes = Math.cos(5 * t + 0.3),
          taper = 0.045 * Math.abs(h - 1),
          rad = w * (1 + taper * lobes),
          u = rad * Math.cos(t),
          v = rad * Math.sin(t);
        P.push(u * radius, (h + 0.055 * lobes * (h > 1.4 ? w : 0)) * radius, v * radius * 0.95);
        C.push(
          ...mix(
            peel,
            blush,
            0.13 + 0.48 * (0.5 + 0.5 * Math.cos(t - 0.6)) ** 2 + 0.08 * Math.sin(7 * t + h),
          ),
        );
        if (j) {
          const a = (j - 1) * n + i,
            b = (j - 1) * n + ((i + 1) % n);
          I.push(a, a + n, b + n, a, b + n, b);
        }
      }
    model(r, peel, P, I, C);
    r.rod(
      dye('bark', '#70533a'),
      [0, 1.35 * radius, 0],
      [0.12 * radius, 1.89 * radius, -0.07 * radius],
      0.045 * radius,
      { seg: 6, rt: 0.03 * radius },
    );
  });
}

/** Red's house. */
export function home() {
  const r = new Room(),
    north = -3.7,
    hw = 5,
    h = 3.3;
  shell(r, {
    w: hw * 2,
    north,
    h,
    wall: HOUSE_WALL,
    stripes: { col: '#dfd5c3', step: 0.5, width: 0.25, top: 0 },
  });
  planks(r, { x0: -hw, x1: hw, z0: north, z1: 6.6, cols: FLOOR_BOARDS, gap: '#b98556' });
  doormat(r, '#d9584a', { edge: '#ffe9c4' });

  kitchen(r, -4.92, north);
  // the window with its curtains, over a little cupboard with a photograph and flowers
  windowN(r, -0.95, 1.95, 1.1, 1.05, { z: north, curtain: '#f08a7a', bars: 2 });
  r.slab(ink(WOOD), -0.95, 0, north + 0.24, 1.15, 0.72, 0.44, { cr: 0.05, r: 0.025 });
  for (const s of [-1, 1]) {
    r.panel(ink('#dba468', 'south'), -0.95 + s * 0.27, 0.38, 0.48, 0.5, north + 0.462);
    r.ball(ink('#f6e2b5'), -0.95 + s * 0.06, 0.4, north + 0.47, 0.025, 0.025, 0.02, {
      seg: 6,
      rings: 4,
      m: 'gloss',
    });
  }
  vase(r, -1.25, 0.72, north + 0.24, { col: '#7fc8f0' });
  r.box(ink(WOOD_DARK), -0.65, 0.72, north + 0.22, 0.26, 0.32, 0.03, { r: 0.01, rx: -0.15 });
  r.panel(ink('#bfe3ff', 'south'), -0.65, 0.885, 0.2, 0.24, north + 0.262);
  r.shadow(-0.95, north + 0.26, 1.15, 0.44, { a: 0.28 });
  r.solid(-0.95, north + 0.24, 1.15, 0.44);

  // television: the film of four boys walking along a railway line
  television(r, 0.95, north + 0.3, { w: 1.3, wood: WOOD }, railway);
  clock(r, 0.95, 2.6, north);
  bookcase(r, 2.52, north + 0.23, 1.1, 1.9, { wood: WOOD, seed: 6 });
  picture(r, 2.52, 2.55, 0.8, 0.6, { z: north, frame: WOOD_DARK, paper: '#e4dcc4' }, (put) =>
    landscapePrint(put, 0.8, 0.6, 2),
  );
  stairwell(r, 3.4, hw, north, -1.15, h, HOUSE_WALL, 1, { to: 2 });

  // the rug before the television, with the console and two cushions
  roundRug(r, 0.95, -1.75, 1.2, ['#e8674f', '#ffe9c4', '#f29a7a'], { radii: [0.84, 0.46] });
  gameConsole(r, 0.95, -2.5);
  cushion(r, 0.5, -1.25, '#f2c14e', 0.2);
  cushion(r, 1.6, -1.5, '#6fb8e8', -0.3);
  pool(r, 0.95, -1.9, 1.6, '#bfe3ff', 0.1);

  // the dining table on its rug
  rug(r, -2.35, 0.95, 3.7, 2.9, ['#645f4c', '#7f8f72', '#d1c7ab'], { cr: 0.04 });
  table(r, -2.35, 0.95, 2.0, 1.1, 0.72, { top: WOOD, leg: WOOD_DARK, cr: 0.16 });
  for (const dx of [-0.5, 0.5]) {
    chair(r, -2.35 + dx, 0.1, { wood: WOOD_DARK, seat: '#a85a4b' });
    chair(r, -2.35 + dx, 1.8, { wood: WOOD_DARK, seat: '#a85a4b', ry: PI });
  }
  vase(r, -2.35, 0.72, 0.95, { col: WHITE, s: 1.1, bloom: ['#ffd45c', '#ff8fa0', '#ffffff'] });
  teaSet(r, -1.75, 0.72, 0.95);
  r.lathe(
    dye('porcelain', '#c5cdbc'),
    -2.95,
    0.72,
    0.95,
    [
      [0.058, 0],
      [0.072, 0],
      [0.074, 0.006],
      [0.12, 0.015, 's'],
      [0.151, 0.032],
      [0.149, 0.036],
      [0.12, 0.022, 's'],
      [0.088, 0.012],
      [0, 0.011],
    ],
    { seg: 28 },
  );
  apple(r, -2.9, 0.731, 0.975, 0.051, false, 1.8);
  apple(r, -3.0, 0.731, 0.985, 0.048, true, 0.3);
  apple(r, -2.95, 0.731, 0.885, 0.048, false, 3.1);

  // pictures on the side walls, a coat stand by the door, plants
  sidePicture(r, -hw, -1, 0.3, 2, 1.2, 0.9, { frame: WOOD_DARK, paper: '#e4dcc4' }, (put) =>
    landscapePrint(put, 1.2, 0.9, 0),
  );
  sidePicture(r, -hw, -1, 2.1, 1.9, 0.6, 0.75, { frame: WOOD_DARK, paper: '#dff0ff' }, (put) => {
    put('#f2c230', arc(0, 0.02, 0.17, 0, TAU, 12));
    put(DARK, arc(-0.06, 0.06, 0.02, 0, TAU, 6));
    put(DARK, arc(0.06, 0.06, 0.02, 0, TAU, 6));
    put('#e8483f', arc(-0.11, -0.03, 0.035, 0, TAU, 8));
    put('#e8483f', arc(0.11, -0.03, 0.035, 0, TAU, 8));
  });
  sidePicture(r, hw, 1, 1.3, 2, 1.1, 0.8, { frame: WOOD_DARK, paper: '#e4dcc4' }, (put) =>
    landscapePrint(put, 1.1, 0.8, 1),
  );
  // a sofa along the east wall, with a side table and a reading lamp
  sofa(r, 4.42, 1.75, 2.1, {
    ry: -PI / 2,
    seats: 2,
    body: '#f3e3c4',
    cushion: '#6fb8a0',
    foot: WOOD_DARK,
    arms: true,
  });
  roundTable(r, 4.4, 0.25, 0.3, 0.55, { top: WOOD, foot: WOOD_DARK });
  r.cyl(ink(WOOD_DARK), 4.4, 0.55, 0.25, 0.09, 0.02, { seg: 10, b: 0.008 });
  r.cyl(ink(WOOD_DARK), 4.4, 0.56, 0.25, 0.018, 0.3, { seg: 6, b: 0 });
  r.lathe(
    ink('#ffe6a8', 'raw', 1.25),
    4.4,
    0.84,
    0.25,
    [
      [0.17, 0],
      [0.11, 0.2, 's'],
      [0.09, 0.22],
    ],
    { seg: 14, m: 'glow' },
  );
  r.glow(ink('#ffdf9c', 'raw'), 4.4, 0.95, 0.42, 0.75, { k: 0.2 });
  pool(r, 4.3, 0.5, 1.1, '#ffe6a8', 0.14);
  // coat stand by the stairs
  const cx = 2.95,
    cz = -0.75;
  r.cyl(ink(WOOD_DARK), cx, 0, cz, 0.2, 0.05, { seg: 12, b: 0.02 });
  r.cyl(ink(WOOD_DARK), cx, 0.04, cz, 0.03, 1.75, { seg: 8, b: 0 });
  for (let i = 0; i < 4; i++)
    r.rod(
      ink(WOOD_DARK),
      [cx, 1.62, cz],
      [cx + Math.sin(i * 1.57 + 0.4) * 0.22, 1.78, cz + Math.cos(i * 1.57 + 0.4) * 0.22],
      0.016,
      { seg: 5 },
    );
  r.lathe(
    ink('#e8483f'),
    cx + Math.sin(0.4) * 0.22,
    1.76,
    cz + Math.cos(0.4) * 0.22,
    [
      [0.16, 0],
      [0.15, 0.03, 's'],
      [0.1, 0.1, 's'],
      [0, 0.12],
    ],
    { seg: 12 },
  );
  r.blot(cx, cz, 0.26, { a: 0.24 });
  r.solid(cx, cz, 0.4, 0.4);
  plant(r, -4.4, 3.9, { kind: 'broad', s: 0.95, pot: '#e8a86b' });
  plant(r, 4.4, 3.9, { kind: 'palm', s: 0.95, pot: '#e8a86b' });
  pool(r, -0.95, -2.3, 1.5, '#fff1c9', 0.12, 1.0);
  // things to use
  r.use(
    'Watch television',
    0.95,
    north + 0.3,
    'Television',
    'A film is on: four boys walking along a railway line into the hills. …Time you were on your way, too.',
    { h: 1.9 },
  );
  r.use(
    'Look at the console',
    0.95,
    -2.5,
    'Game console',
    'Your console. The cartridge is still in it, saved just before the last castle.',
    { reach: 1.2, h: 0.8 },
  );
  r.use(
    'Look at the bookshelf',
    2.52,
    north + 0.23,
    'Bookshelf',
    'Mom’s cookbooks, and your old picture books about the Sloppymon of far-off lands.',
    { h: 2.2 },
  );
  r.use(
    'Look at the kitchen',
    -2.9,
    north + 0.35,
    'Kitchen',
    'Something is simmering. Mom slaps your hand away without looking round.',
    { h: 1.6 },
  );
  r.stairs('Go upstairs', 4.2, -0.95, 2, [4.2, -0.3], { h: 2.6 });

  return {
    obj: r.build(),
    npc: { x: -0.75, z: 0.95 },
    solids: r.solids,
    bounds: { minX: -4.55, maxX: 4.55, minZ: north + 0.5, maxZ: 5.28 },
  };
}
