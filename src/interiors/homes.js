// Houses. Red's: the kitchen corner, the television with the console on the rug before it, the
// dining table where Mom is, and the stairs up in the far right corner.
import { Room, PI, TAU, arc, roundRect } from './kit.js';
import { shell, planks, pier, ink } from './shell.js';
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

const WOOD = '#c98d55',
  WOOD_DARK = '#a9713f';
export const HOUSE_WALL = {
  upper: '#fff1d4',
  dado: '#dcaa72',
  rail: '#b9814b',
  base: '#9c6a3c',
  cap: '#f7e4c0',
};
export const FLOOR_BOARDS = ['#e4b77f', '#dcab72', '#e9bf8b', '#d8a56b'];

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
    r.panel(ink('#f6ecd9', 'south'), dx, 0.47, 0.5, 0.66, z + 0.312);
    r.ball(ink(top), dx + (i % 2 ? -0.18 : 0.18), 0.6, z + 0.325, 0.028, 0.028, 0.02, {
      seg: 6,
      rings: 4,
      m: 'gloss',
    });
  }
  // sink
  const sx = cx - 0.62;
  r.floor(
    ink('#b9c4cc', 'up'),
    roundRect(0.66, 0.42, 0.06, 3, sx, z + 0.02).map((p) => [p[0], p[1]]),
    0.927,
  );
  r.floor(
    ink('#8b98a3', 'up'),
    roundRect(0.56, 0.32, 0.05, 3, sx, z + 0.02).map((p) => [p[0], p[1]]),
    0.929,
  );
  r.pipe(
    ink('#d5dde4'),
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
  r.panel(ink('#4b5262', 'south'), ox, 0.45, 0.54, 0.36, z + 0.332);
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
  r.panel(ink('#fffdf4', 'south'), cx, 1.27, w, 0.66, north + 0.003);
  for (let i = 1; i < 8; i++)
    r.panel(ink('#e6dcc8', 'south'), cx - w / 2 + (i * w) / 8, 1.27, 0.012, 0.66, north + 0.005);
  for (let j = 1; j < 3; j++)
    r.panel(ink('#e6dcc8', 'south'), cx, 0.94 + j * 0.22, w, 0.012, north + 0.005);
  r.slab(ink(door), cx, 1.66, north + 0.19, w, 0.72, 0.38, { cr: 0.04, r: 0.02, bottom: true });
  for (let i = 0; i < 4; i++) {
    const dx = cx - w / 2 + 0.3 + i * 0.57;
    r.panel(ink('#f6ecd9', 'south'), dx, 2.02, 0.5, 0.6, north + 0.382);
    r.ball(ink(top), dx + (i % 2 ? -0.18 : 0.18), 1.86, north + 0.394, 0.028, 0.028, 0.02, {
      seg: 6,
      rings: 4,
      m: 'gloss',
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
 */
export function stairwell(r, x0, x1, north, z1, h, wall, side = 1) {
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
  // steps, darker as they climb
  const n = Math.floor((z1 - north - 0.2) / 0.3);
  for (let i = 0; i < n; i++) {
    const k = Math.max(0.2, 1 - i * 0.1),
      z = z1 - 0.12 - i * 0.3;
    r.box(ink(WOOD_DARK, 'south', k), xc, 0, z - 0.15, dw, (i + 1) * 0.2 - 0.03, 0.3, { r: 0 });
    r.box(ink('#e9bf8b', 'up', k), xc, (i + 1) * 0.2 - 0.035, z - 0.14, dw, 0.04, 0.33, {
      r: 0.012,
    });
  }
  const dark = ink('#2b2330', 'raw'),
    dim = ink('#6b5a50', 'raw');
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
  r.slab(ink(col), x, 0.06, z, 0.62, 0.11, 0.62, { cr: 0.16, r: 0.05, ry });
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
  r.lathe(
    ink(WHITE),
    x,
    y,
    z,
    [
      [0, 0],
      [0.07, 0, 'b'],
      [0.09, 0.02],
      [0.11, 0.08, 's'],
      [0.08, 0.15, 's'],
      [0.04, 0.17],
      [0, 0.17],
    ],
    { seg: 12, m: 'gloss' },
  );
  r.ball(ink('#e8483f'), x, y + 0.185, z, 0.022, 0.022, 0.022, { seg: 6, rings: 4, m: 'gloss' });
  r.pipe(
    ink(WHITE),
    [
      [x + 0.09, y + 0.07, z],
      [x + 0.16, y + 0.1, z],
      [x + 0.19, y + 0.15, z],
    ],
    0.016,
    { seg: 5, m: 'gloss' },
  );
  for (const [dx, dz] of [
    [-0.26, 0.14],
    [0.24, 0.2],
  ]) {
    r.cyl(ink(WHITE), x + dx, y, z + dz, 0.07, 0.012, { seg: 10, b: 0, m: 'gloss' });
    r.cyl(ink(WHITE), x + dx, y + 0.01, z + dz, 0.035, 0.06, {
      rt: 0.045,
      seg: 8,
      b: 0,
      m: 'gloss',
    });
    r.floor(ink('#b9773f', 'up'), arc(x + dx, z + dz, 0.038, 0, TAU, 8), y + 0.066);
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
    stripes: { col: '#ffe7bd', step: 0.5, width: 0.25, top: 0 },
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
  television(r, 0.95, north + 0.3, { w: 1.3, wood: WOOD }, (put, sw, sh) => {
    put(
      '#8fd3ff',
      [
        [-sw / 2, 0],
        [sw / 2, 0],
        [sw / 2, sh / 2],
        [-sw / 2, sh / 2],
      ],
      1.3,
    );
    put(
      '#7ccf7e',
      [
        [-sw / 2, -sh / 2],
        [sw / 2, -sh / 2],
        [sw / 2, 0.02],
        [-sw / 2, 0.02],
      ],
      1.1,
    );
    put('#5aa862', arc(-0.22, 0.02, 0.2, 0, PI, 10), 1.1);
    put('#5aa862', arc(0.3, 0.02, 0.26, 0, PI, 10), 1.1);
    put(
      '#b9967a',
      [
        [-0.2, -sh / 2],
        [0.2, -sh / 2],
        [0.03, 0.02],
        [-0.03, 0.02],
      ],
      1.1,
    );
    put(
      '#6b5a50',
      [
        [-0.2, -sh / 2],
        [-0.15, -sh / 2],
        [-0.02, 0.02],
        [-0.03, 0.02],
      ],
      1,
    );
    put(
      '#6b5a50',
      [
        [0.15, -sh / 2],
        [0.2, -sh / 2],
        [0.03, 0.02],
        [0.02, 0.02],
      ],
      1,
    );
    [
      ['#e8483f', -0.1, -0.13, 0.04],
      ['#3f8fd6', -0.03, -0.1, 0.036],
      ['#f2c230', 0.045, -0.12, 0.038],
      ['#ffffff', 0.11, -0.15, 0.04],
    ].forEach(([c, x, y, s]) => {
      put(
        c,
        [
          [x - s * 0.6, y - s * 1.6],
          [x + s * 0.6, y - s * 1.6],
          [x + s * 0.6, y],
          [x - s * 0.6, y],
        ],
        1.2,
      );
      put('#ffd9b8', arc(x, y + s * 0.45, s * 0.55, 0, TAU, 8), 1.2);
    });
  });
  clock(r, 0.95, 2.6, north);
  bookcase(r, 2.52, north + 0.23, 1.1, 1.9, { wood: WOOD, seed: 6 });
  picture(r, 2.52, 2.55, 0.8, 0.6, { z: north, frame: WOOD_DARK, paper: '#bfe3ff' }, (put) => {
    put('#7ccf7e', [
      [-0.35, -0.25],
      [0.35, -0.25],
      [0.35, -0.05],
      [-0.35, -0.05],
    ]);
    put('#ffe27a', arc(0.18, 0.1, 0.07, 0, TAU, 10));
    put('#e8734a', [
      [-0.2, -0.05],
      [0.0, -0.05],
      [-0.1, 0.12],
    ]);
  });
  stairwell(r, 3.4, hw, north, -1.15, h, HOUSE_WALL);

  // the rug before the television, with the console and two cushions
  roundRug(r, 0.95, -1.75, 1.2, ['#e8674f', '#ffe9c4', '#f29a7a'], { radii: [0.84, 0.46] });
  gameConsole(r, 0.95, -2.5);
  cushion(r, 0.5, -1.25, '#f2c14e', 0.2);
  cushion(r, 1.6, -1.5, '#6fb8e8', -0.3);
  pool(r, 0.95, -1.9, 1.6, '#bfe3ff', 0.1);

  // the dining table on its rug
  rug(r, -2.35, 0.95, 3.7, 2.9, ['#5fae86', '#8fd0a4', '#f6e7c3'], { cr: 0.3 });
  table(r, -2.35, 0.95, 2.0, 1.1, 0.72, { top: WOOD, leg: WOOD_DARK, cr: 0.16 });
  for (const dx of [-0.5, 0.5]) {
    chair(r, -2.35 + dx, 0.1, { wood: WOOD_DARK, seat: '#e8674f' });
    chair(r, -2.35 + dx, 1.8, { wood: WOOD_DARK, seat: '#e8674f', ry: PI });
  }
  vase(r, -2.35, 0.72, 0.95, { col: WHITE, s: 1.1, bloom: ['#ffd45c', '#ff8fa0', '#ffffff'] });
  teaSet(r, -1.75, 0.72, 0.95);
  r.cyl(ink(WHITE), -2.95, 0.72, 0.95, 0.15, 0.014, { seg: 14, b: 0, m: 'gloss' });
  [
    ['#ff7a5c', 0.05, 0.02],
    ['#ffd45c', -0.05, 0.04],
    ['#ff7a5c', 0, -0.05],
  ].forEach(([c, dx, dz]) =>
    r.ball(ink(c), -2.95 + dx, 0.79, 0.95 + dz, 0.06, 0.06, 0.06, { seg: 8, rings: 5, m: 'gloss' }),
  );

  // pictures on the side walls, a coat stand by the door, plants
  sidePicture(r, -hw, -1, 0.3, 2.0, 1.2, 0.9, { frame: WOOD_DARK, paper: '#ffe9c4' }, (put) => {
    put('#f29a7a', arc(0, -0.05, 0.26, 0, TAU, 16));
    put('#ffe27a', arc(0, -0.05, 0.14, 0, TAU, 12));
    put('#5fae86', [
      [-0.5, -0.38],
      [0.5, -0.38],
      [0.5, -0.22],
      [-0.5, -0.22],
    ]);
  });
  sidePicture(r, -hw, -1, 2.1, 1.9, 0.6, 0.75, { frame: WOOD_DARK, paper: '#dff0ff' }, (put) => {
    put('#f2c230', arc(0, 0.02, 0.17, 0, TAU, 12));
    put(DARK, arc(-0.06, 0.06, 0.02, 0, TAU, 6));
    put(DARK, arc(0.06, 0.06, 0.02, 0, TAU, 6));
    put('#e8483f', arc(-0.11, -0.03, 0.035, 0, TAU, 8));
    put('#e8483f', arc(0.11, -0.03, 0.035, 0, TAU, 8));
  });
  sidePicture(r, hw, 1, 1.3, 2.0, 1.1, 0.8, { frame: WOOD_DARK, paper: '#bfe3ff' }, (put) => {
    put('#7ccf7e', [
      [-0.5, -0.35],
      [0.5, -0.35],
      [0.5, -0.1],
      [-0.5, -0.1],
    ]);
    put(WHITE, arc(-0.2, 0.15, 0.1, 0, TAU, 10));
    put(WHITE, arc(-0.08, 0.17, 0.08, 0, TAU, 10));
  });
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
    'Mom’s cookbooks, and your old picture books about the Pokémon of far-off lands.',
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
  r.use(
    'Look up the stairs',
    4.2,
    -1.3,
    'Stairs',
    'Your room is upstairs. The bed is made: Mom has been in again.',
    { reach: 1.3, h: 2.5 },
  );

  return {
    obj: r.build(),
    npc: { x: -0.75, z: 0.95 },
    solids: r.solids,
    bounds: { minX: -4.55, maxX: 4.55, minZ: north + 0.5, maxZ: 5.28 },
  };
}
