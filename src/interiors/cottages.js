// The other houses: Blue's, where Daisy sits by the Town Map; the Trainer School with its
// blackboard; the plant keeper's house in Cerulean; the Pokémon Fan Club; and Mr. Fuji's
// House of Memories in Lavender.
import { Room, PI, TAU, arc } from './kit.js';
import { shell, planks, ink } from './shell.js';
import {
  plant,
  pot,
  sofa,
  roundTable,
  table,
  chair,
  stool,
  bookcase,
  doormat,
  rug,
  roundRug,
  windowN,
  picture,
  sidePicture,
  kantoMap,
  pool,
  vase,
  pokeball,
  WHITE,
  DARK,
} from './props.js';
import { stairwell, clock, teaSet, cushion, FLOOR_BOARDS } from './homes.js';

const WOOD = '#c98d55',
  WOOD_DARK = '#a9713f';

export function house(r, wall, o = {}) {
  const north = o.north ?? -3.7,
    hw = o.hw ?? 5,
    h = o.h ?? 3.3;
  shell(r, { w: hw * 2, north, h, wall, stripes: o.stripes });
  planks(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    cols: o.boards || FLOOR_BOARDS,
    gap: o.gap || '#b98556',
  });
  return { north, hw, h };
}
export const done = (r, npc, m) => ({
  obj: r.build(),
  npc,
  solids: r.solids,
  bounds: { minX: -m.hw + 0.45, maxX: m.hw - 0.45, minZ: m.north + 0.5, maxZ: 5.28 },
});
// A cabinet with glass doors and things on its shelves; put(i, x, y, z) fills place i.
export function cabinet(r, x, z, w, h, col, fill) {
  r.slab(ink(col), x, 0, z, w, 0.5, 0.44, { cr: 0.04, r: 0.02 });
  r.box(ink(col), x, 0.5, z - 0.19, w, h - 0.5, 0.05, { r: 0 });
  for (const s of [-1, 1])
    r.box(ink(col), x + s * (w / 2 - 0.03), 0.5, z, 0.06, h - 0.5, 0.44, { r: 0.015 });
  r.box(ink(col), x, h - 0.06, z, w + 0.04, 0.07, 0.47, { r: 0.02 });
  const rows = Math.max(1, Math.round((h - 0.6) / 0.5));
  for (let j = 0; j < rows; j++) {
    const y = 0.5 + (j * (h - 0.56)) / rows;
    r.box(ink(col), x, y - 0.02, z, w - 0.1, 0.03, 0.4, { r: 0 });
    const n = Math.max(1, Math.round(w / 0.42));
    for (let i = 0; i < n; i++)
      fill(j * n + i, x - w / 2 + ((i + 0.5) * w) / n, y + 0.012, z + 0.02);
  }
  for (const s of [-1, 1])
    r.ball(ink('#f6e2b5'), x + s * 0.07, 0.3, z + 0.23, 0.025, 0.025, 0.02, {
      seg: 6,
      rings: 4,
      m: 'gloss',
    });
  r.shadow(x, z + 0.03, w, 0.44, { a: 0.28 });
  r.solid(x, z, w, 0.44);
}
export function trophy(r, x, y, z, s = 1, col = '#f2c14e') {
  r.cyl(ink('#6b4a35'), x, y, z, 0.06 * s, 0.035 * s, { seg: 8, b: 0 });
  r.lathe(
    ink(col),
    x,
    y + 0.035 * s,
    z,
    [
      [0.03, 0],
      [0.012, 0.05, 's'],
      [0.02, 0.09, 's'],
      [0.075, 0.13, 's'],
      [0.085, 0.24],
      [0.07, 0.24],
      [0.06, 0.14, 's'],
      [0, 0.12],
    ].map((p) => [p[0] * s, p[1] * s, p[2]]),
    { seg: 10, m: 'gloss' },
  );
}

/** Blue's house. */
export function rival() {
  const r = new Room(),
    wall = { upper: '#edf3fc', dado: '#b4cbea', rail: '#7c9fd2', base: '#5c80b8', cap: '#edf3fc' },
    m = house(r, wall, {
      stripes: { col: '#cfdcf2', step: 0.5, width: 0.25, top: 0 },
      boards: ['#ead0a6', '#e3c597', '#efd7b0', '#dfbf8f'],
      gap: '#c4a070',
    }),
    north = m.north;
  doormat(r, '#4f7fc4', { edge: '#eaf2ff' });
  stairwell(r, -m.hw, -3.4, north, -1.15, m.h, wall, -1);
  bookcase(r, -2.45, north + 0.23, 1.5, 1.95, { wood: WOOD, seed: 14 });
  windowN(r, -0.45, 1.95, 1.3, 1.1, { z: north, curtain: '#7fa8e0', bars: 2 });
  // under the window: a chest of drawers with a photograph and a lamp
  r.slab(ink(WOOD), -0.45, 0, north + 0.25, 1.3, 0.78, 0.46, { cr: 0.05, r: 0.025 });
  for (let j = 0; j < 3; j++) {
    r.panel(ink('#dba468', 'south'), -0.45, 0.17 + j * 0.23, 1.14, 0.19, north + 0.482);
    for (const s of [-1, 1])
      r.ball(ink('#f6e2b5'), -0.45 + s * 0.3, 0.17 + j * 0.23, north + 0.49, 0.022, 0.022, 0.018, {
        seg: 6,
        rings: 4,
        m: 'gloss',
      });
  }
  r.box(ink(WOOD_DARK), -0.75, 0.78, north + 0.25, 0.26, 0.32, 0.03, { r: 0.01, rx: -0.15 });
  r.panel(ink('#ffe9c4', 'south'), -0.75, 0.945, 0.2, 0.24, north + 0.292);
  r.cyl(ink('#7c9fd2'), -0.12, 0.78, north + 0.25, 0.08, 0.02, { seg: 10, b: 0.008 });
  r.cyl(ink('#7c9fd2'), -0.12, 0.79, north + 0.25, 0.016, 0.24, { seg: 6, b: 0 });
  r.lathe(
    ink('#fff1c2', 'raw', 1.2),
    -0.12,
    1.02,
    north + 0.25,
    [
      [0.15, 0],
      [0.1, 0.17, 's'],
      [0.08, 0.19],
    ],
    { seg: 12, m: 'glow' },
  );
  r.glow(ink('#ffe6a8', 'raw'), -0.12, 1.1, north + 0.4, 0.7, { k: 0.2 });
  r.shadow(-0.45, north + 0.27, 1.3, 0.46, { a: 0.28 });
  r.solid(-0.45, north + 0.25, 1.3, 0.46);
  // Blue's trophies, and a tall clock
  cabinet(r, 1.55, north + 0.24, 1.5, 1.9, WOOD, (i, x, y, z) =>
    i % 3 === 1
      ? pokeball(r, x, y + 0.09, z, 0.085, { seg: 10, top: i % 2 ? '#3f8fd6' : '#e8483f' })
      : trophy(r, x, y, z, 0.9 + (i % 2) * 0.25, i % 4 ? '#f2c14e' : '#cfd6de'),
  );
  r.slab(ink(WOOD_DARK), 3.05, 0, north + 0.2, 0.56, 2.15, 0.36, { cr: 0.05, r: 0.03 });
  clock(r, 3.05, 1.78, north + 0.36, 0.2, WOOD);
  r.panel(ink('#3d2a22', 'south'), 3.05, 0.85, 0.3, 0.9, north + 0.382);
  r.rod(ink('#f2c14e'), [3.05, 1.3, north + 0.39], [3.12, 0.62, north + 0.39], 0.012, {
    seg: 4,
    m: 'gloss',
  });
  r.cyl(ink('#f2c14e'), 3.12, 0.6, north + 0.385, 0.07, 0.02, {
    rx: PI / 2,
    seg: 10,
    b: 0,
    m: 'gloss',
  });
  r.shadow(3.05, north + 0.22, 0.56, 0.36, { a: 0.28 });
  r.solid(3.05, north + 0.2, 0.56, 0.4);
  plant(r, 4.35, north + 0.55, { kind: 'palm', s: 1.0, pot: '#7c9fd2' });

  // the table in the middle, with the Town Map spread on it
  rug(r, 0.2, 0.35, 3.9, 3.0, ['#4f7fc4', '#8fb2e6', '#eaf2ff'], { cr: 0.3 });
  table(r, 0.2, 0.35, 2.1, 1.2, 0.72, { top: WOOD, leg: WOOD_DARK, cr: 0.14 });
  r.at(-0.05, 0, 0.35, 0.06, () => {
    r.box(ink('#fff7e6'), 0, 0.72, 0, 1.32, 0.008, 1.0, { r: 0 });
    let level = 0;
    kantoMap(
      (c, pts) =>
        r.floor(
          ink(c, 'up'),
          pts.map((p) => [p[0], -p[1]]),
          0.729 + ++level * 0.00004,
        ),
      1.24,
      0.92,
    );
  });
  r.cyl(ink(WHITE), 0.98, 0.72, 0.6, 0.07, 0.012, { seg: 10, b: 0, m: 'gloss' });
  r.cyl(ink(WHITE), 0.98, 0.73, 0.6, 0.035, 0.06, { rt: 0.045, seg: 8, b: 0, m: 'gloss' });
  r.floor(ink('#b9773f', 'up'), arc(0.98, 0.6, 0.038, 0, TAU, 8), 0.786);
  chair(r, 0.2, 1.3, { wood: WOOD_DARK, seat: '#4f7fc4', ry: PI });
  chair(r, 1.6, 0.35, { wood: WOOD_DARK, seat: '#4f7fc4', ry: -PI / 2 });
  // a sofa and a low table by the east wall, pictures, a plant
  sofa(r, 4.42, 1.9, 2.1, {
    ry: -PI / 2,
    seats: 2,
    body: '#f1ece2',
    cushion: '#6f9fdc',
    foot: WOOD_DARK,
    arms: true,
  });
  roundTable(r, 3.2, 1.9, 0.42, 0.42, { top: WOOD, foot: WOOD_DARK });
  r.at(3.2, 0.42, 1.9, 0, () => teaSet(r, 0, 0, 0));
  sidePicture(r, m.hw, 1, 1.9, 2.05, 1.3, 0.9, { frame: WOOD_DARK, paper: '#dff0ff' }, (put) => {
    put('#b98a5c', arc(0, -0.05, 0.22, 0, TAU, 14));
    put('#f1e3c4', arc(0, -0.2, 0.2, 0, PI, 12));
    put('#b98a5c', [
      [-0.2, 0.05],
      [-0.12, 0.34],
      [-0.04, 0.1],
    ]);
    put('#b98a5c', [
      [0.2, 0.05],
      [0.12, 0.34],
      [0.04, 0.1],
    ]);
    put(DARK, arc(-0.08, -0.02, 0.025, 0, TAU, 6));
    put(DARK, arc(0.08, -0.02, 0.025, 0, TAU, 6));
  });
  sidePicture(r, -m.hw, -1, 1.2, 2.0, 1.0, 0.75, { frame: WOOD_DARK, paper: '#bfe3ff' }, (put) => {
    put('#7ccf7e', [
      [-0.45, -0.32],
      [0.45, -0.32],
      [0.45, -0.1],
      [-0.45, -0.1],
    ]);
    put('#ffe27a', arc(-0.2, 0.14, 0.09, 0, TAU, 10));
  });
  plant(r, -4.4, 3.8, { kind: 'broad', s: 0.95, pot: '#7c9fd2' });
  bookcase(r, -4.72, 1.3, 1.5, 0.95, { wood: WOOD, seed: 3, ry: PI / 2, shelves: 2 });
  r.ball(ink('#59b8f5'), -4.7, 1.2, 1.0, 0.17, 0.17, 0.17, { seg: 12, rings: 7, m: 'gloss' });
  r.cyl(ink(WOOD_DARK), -4.7, 0.95, 1.0, 0.1, 0.08, { seg: 10, b: 0.01 });
  pool(r, -0.45, -2.2, 1.5, '#eaf4ff', 0.12, 1.0);
  // things to use
  r.use(
    'Look at the Town Map',
    0.2,
    0.35,
    'Town Map',
    'Kanto, spread flat under a teacup: Pallet at the bottom, the plateau at the top left, and every road between them inked in Daisy’s neat hand.',
    { h: 1.4 },
  );
  r.use(
    'Look at the trophies',
    1.55,
    north + 0.24,
    'Blue’s trophies',
    '“Pallet Junior Cup — Winner.” Three years running. A fourth space has been dusted in readiness.',
    { h: 2.2 },
  );
  r.use(
    'Look at the bookshelf',
    -2.45,
    north + 0.23,
    'Bookshelf',
    'Grooming guides, mostly, with pressed flowers for bookmarks.',
    { h: 2.2 },
  );
  r.use(
    'Check the clock',
    3.05,
    north + 0.2,
    'Tall clock',
    'It ticks slowly and runs four minutes fast. Blue set it so that he is never second.',
    { h: 2.4 },
  );
  r.use(
    'Look up the stairs',
    -4.2,
    -1.3,
    'Stairs',
    'Blue’s room is upstairs. A sign hangs on the banister: KEEP OUT. ESPECIALLY RED.',
    { reach: 1.3, h: 2.5 },
  );
  return done(r, { x: -1.35, z: 0.35 }, m);
}

// A pupil's desk with its chair, seen from behind.
function schoolDesk(r, x, z, i) {
  table(r, x, z, 1.05, 0.6, 0.68, { top: '#e9c896', leg: '#8f9bab', cr: 0.05 });
  chair(r, x, z + 0.62, {
    wood: '#8f9bab',
    seat: ['#e8674f', '#4f9fdc', '#f2c14e', '#5fbf86'][i % 4],
    ry: PI,
  });
  r.box(ink(i % 2 ? '#fffaf0' : '#dff0ff'), x - 0.15, 0.68, z, 0.3, 0.012, 0.38, {
    r: 0,
    ry: 0.1 * ((i % 3) - 1),
  });
  r.rod(
    ink(i % 2 ? '#f2c14e' : '#e8483f'),
    [x + 0.2, 0.69, z - 0.12],
    [x + 0.32, 0.69, z + 0.1],
    0.012,
    { seg: 5 },
  );
  if (i % 3 === 0)
    r.ball(ink('#e8483f'), x + 0.3, 0.74, z - 0.15, 0.06, 0.055, 0.06, {
      seg: 8,
      rings: 5,
      m: 'gloss',
    });
}
function school() {
  const r = new Room(),
    wall = { upper: '#f4f6e4', dado: '#dcaa72', rail: '#b9814b', base: '#9c6a3c', cap: '#f4f6e4' },
    m = house(r, wall, { hw: 5.5, north: -4.3, h: 3.7 }),
    north = m.north;
  doormat(r, '#5f9f6f', { edge: '#fff3d0' });
  // the blackboard: what the five conditions do, in chalk
  r.box(ink(WOOD_DARK, 'south'), 0, 1.2, north + 0.03, 5.0, 1.6, 0.06, { r: 0.02 });
  r.panel(ink('#2f6b50', 'south'), 0, 2.0, 4.8, 1.4, north + 0.062);
  const chalk = (c, pts, f) => r.wall(ink(c, 'south'), pts, north + 0.064, f);
  ['#c8a8f0', '#b56fc4', '#f7cf3d', '#f0603a', '#9fe0f0'].forEach((c, i) => {
    const y = 2.42 - i * 0.24;
    chalk(c, arc(-1.95, y, 0.085, 0, TAU, 10));
    chalk('#f4f6ee', [
      [-1.75, y - 0.02],
      [-1.75 + 0.5 + (i % 2) * 0.2, y - 0.02],
      [-1.75 + 0.5 + (i % 2) * 0.2, y + 0.02],
      [-1.75, y + 0.02],
    ]);
  });
  // a Pikachu in chalk, and a ball
  chalk('#f7e27a', arc(0.2, 2.1, 0.26, 0, TAU, 18));
  chalk('#2f6b50', arc(0.2, 2.1, 0.225, 0, TAU, 18));
  for (const s of [-1, 1]) {
    chalk('#f7e27a', [
      [0.2 + s * 0.12, 2.3],
      [0.2 + s * 0.3, 2.62],
      [0.2 + s * 0.24, 2.28],
    ]);
    chalk('#f4f6ee', arc(0.2 + s * 0.09, 2.15, 0.028, 0, TAU, 8));
    chalk('#f0907a', arc(0.2 + s * 0.15, 2.03, 0.04, 0, TAU, 8));
  }
  chalk('#f4f6ee', arc(1.5, 2.2, 0.3, 0, TAU, 20));
  chalk('#2f6b50', arc(1.5, 2.2, 0.265, 0, TAU, 20));
  chalk('#f4f6ee', [
    [1.2, 2.185],
    [1.8, 2.185],
    [1.8, 2.215],
    [1.2, 2.215],
  ]);
  chalk('#f4f6ee', arc(1.5, 2.2, 0.085, 0, TAU, 12));
  chalk('#2f6b50', arc(1.5, 2.2, 0.05, 0, TAU, 10));
  for (let i = 0; i < 3; i++)
    chalk('#f4f6ee', [
      [0.95, 1.62 - i * 0.12],
      [2.1 - i * 0.25, 1.62 - i * 0.12],
      [2.1 - i * 0.25, 1.65 - i * 0.12],
      [0.95, 1.65 - i * 0.12],
    ]);
  r.box(ink(WOOD, 'south'), 0, 1.2, north + 0.1, 4.6, 0.04, 0.12, { r: 0.012 });
  ['#fffaf0', '#f7e27a', '#f0907a'].forEach((c, i) =>
    r.box(ink(c), -0.6 + i * 0.22, 1.24, north + 0.12, 0.12, 0.022, 0.025, { r: 0 }),
  );
  r.box(ink('#8a6a55'), 1.6, 1.24, north + 0.12, 0.2, 0.05, 0.08, { r: 0.01 });
  clock(r, 0, 3.2, north, 0.22, WOOD);
  for (const s of [-1, 1]) windowN(r, s * 4.15, 2.1, 1.2, 1.3, { z: north, bars: 2 });
  // the teacher's desk, a lectern, the shelf of books and a globe
  table(r, 3.3, north + 1.25, 1.7, 0.75, 0.75, { top: WOOD, leg: WOOD_DARK, cr: 0.06 });
  for (let i = 0; i < 3; i++)
    r.box(
      ink(['#e8554a', '#3f8fd6', '#49b57a'][i]),
      2.9,
      0.75 + i * 0.05,
      north + 1.25,
      0.34,
      0.048,
      0.24,
      { r: 0.006, ry: i * 0.1 },
    );
  r.ball(ink('#e8483f'), 3.75, 0.82, north + 1.2, 0.07, 0.065, 0.07, {
    seg: 8,
    rings: 5,
    m: 'gloss',
  });
  r.at(3.3, 0.75, north + 1.1, 0, () => plant(r, 0, 0, { kind: 'flower', s: 0.3, solid: false }));
  bookcase(r, -4.35, north + 0.23, 1.8, 1.9, { wood: WOOD, seed: 17 });
  r.cyl(ink(WOOD_DARK), -2.9, 0, north + 0.5, 0.2, 0.05, { seg: 12, b: 0.02 });
  r.cyl(ink(WOOD_DARK), -2.9, 0.04, north + 0.5, 0.025, 0.85, { seg: 6, b: 0 });
  r.ball(ink('#59b8f5'), -2.9, 1.12, north + 0.5, 0.26, 0.26, 0.26, {
    seg: 14,
    rings: 8,
    m: 'gloss',
  });
  for (const [a, b, s] of [
    [0.5, 0.3, 0.11],
    [2.2, -0.1, 0.13],
    [3.9, 0.4, 0.09],
    [5.3, -0.3, 0.1],
  ])
    r.ball(
      ink('#6fcf7a'),
      -2.9 + Math.sin(a) * Math.cos(b) * 0.24,
      1.12 + Math.sin(b) * 0.24,
      north + 0.5 + Math.cos(a) * Math.cos(b) * 0.24,
      s,
      s * 0.8,
      s,
      { seg: 6, rings: 4, m: 'gloss' },
    );
  r.blot(-2.9, north + 0.5, 0.3, { a: 0.26 });
  r.solid(-2.9, north + 0.5, 0.5, 0.5);
  // rows of desks either side of the aisle
  let n = 0;
  for (const z of [-0.6, 1.3]) for (const x of [-3.6, -1.9, 1.9, 3.6]) schoolDesk(r, x, z, n++);
  sidePicture(r, m.hw, 1, 0.6, 2.15, 1.6, 1.2, { frame: WOOD }, (put) => kantoMap(put, 1.5, 1.1));
  sidePicture(r, -m.hw, -1, 0.6, 2.15, 1.5, 1.1, { frame: WOOD, paper: '#fffaf0' }, (put) =>
    [
      '#c9c4a8',
      '#f08a4b',
      '#59a9ee',
      '#f7cf3d',
      '#6fcf7a',
      '#9fe0e6',
      '#d9584a',
      '#b56fc4',
      '#e0bf70',
      '#a8bdf0',
      '#f58aa8',
      '#b3c943',
      '#c2ae6b',
      '#7d6fb8',
      '#7a6ff0',
    ].forEach((c, i) => {
      const x = -0.52 + (i % 5) * 0.26,
        y = 0.28 - Math.floor(i / 5) * 0.28;
      put(c, [
        [x - 0.1, y - 0.1],
        [x + 0.1, y - 0.1],
        [x + 0.1, y + 0.1],
        [x - 0.1, y + 0.1],
      ]);
    }),
  );
  plant(r, 4.9, 3.9, { kind: 'broad', s: 0.9, pot: '#e8a86b' });
  plant(r, -4.9, 3.9, { kind: 'broad', s: 0.9, pot: '#e8a86b', seed: 3 });
  pool(r, 0, -2.4, 2.4, '#fff6dc', 0.08, 1.4);
  // company and things to use
  r.company(
    'Pupil',
    'youngster',
    -2.6,
    -1.75,
    PI,
    'I am learning the five conditions by heart. Sleep, poison… the one where you cannot move… lunch.',
  );
  r.company(
    'Pupil',
    'lass',
    2.3,
    -1.7,
    PI,
    'Teacher says a Pokémon you caught yourself listens better than one you were given. My Rattata does not listen at all.',
  );
  r.use(
    'Read the blackboard',
    -1.6,
    north,
    'Blackboard',
    'The five conditions: sleep, poison, paralysis, burn, freeze. Under them, underlined twice: A Pokémon Center cures them all.',
    { h: 3.0 },
  );
  r.use(
    'Look at the drawing',
    1.5,
    north,
    'Blackboard',
    'A chalk Pikachu, rather good, and a Poké Ball with a note beside it: Weaken it first!',
    { h: 3.0 },
  );
  r.use(
    'Read the notebook',
    -1.9,
    -0.6,
    'A pupil’s notebook',
    '“Page 1. A trainer may carry six Pokémon. The rest wait in storage, at the PC of any Center.”',
    { reach: 1.3, h: 1.1 },
  );
  r.use(
    'Read the notebook',
    1.9,
    1.3,
    'A pupil’s notebook',
    '“Page 2. Every gym gives a badge. Eight badges open the road to Indigo Plateau.” A Meowth fills the margin.',
    { reach: 1.3, h: 1.1 },
  );
  r.use(
    'Look at the desk',
    3.3,
    north + 1.25,
    'The teacher’s desk',
    'An apple, a register, and a red pen worn to a stub.',
    { h: 1.3 },
  );
  r.use(
    'Look at the books',
    -4.35,
    north + 0.23,
    'Bookcase',
    'Textbooks: “Types and their Quarrels”, “The Tall Grass and You”.',
    { h: 2.2 },
  );
  r.use(
    'Look at the chart',
    -m.hw,
    0.6,
    'Type chart',
    'The fifteen types in coloured squares. Somebody has drawn lightning bolts all round the yellow one.',
    { reach: 1.9, h: 3.0 },
  );
  r.use(
    'Look at the map',
    m.hw,
    0.6,
    'Map of Kanto',
    'A red square for every town. A little paper flag is pinned to Viridian: WE ARE HERE.',
    { reach: 1.9, h: 3.0 },
  );
  return done(r, { x: 0, z: north + 1.3 }, m);
}

// A stand of shelves in steps, crowded with pots.
function plantStand(r, x, z, w) {
  const kinds = ['flower', 'bush', 'broad', 'flower', 'bush'];
  for (let j = 0; j < 3; j++) {
    const y = 0.3 + j * 0.42,
      zz = z + 0.3 - j * 0.24;
    r.box(ink(WOOD), x, y - 0.04, zz, w, 0.045, 0.3, { r: 0.012 });
    for (const s of [-1, 1])
      r.box(ink(WOOD_DARK), x + s * (w / 2 - 0.04), 0, zz, 0.05, y - 0.04, 0.05, { r: 0 });
    const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++)
      r.at(x - w / 2 + ((i + 0.5) * w) / n, y, zz, 0, () =>
        plant(r, 0, 0, {
          kind: kinds[(i + j * 2) % 5],
          s: 0.3 + ((i + j) % 3) * 0.04,
          solid: false,
          pot: ['#e8a86b', WHITE, '#7fc8f0'][(i + j) % 3],
          seed: i * 7 + j,
          n: 6,
          bloom: [
            ['#ff8fa0', '#ffffff'],
            ['#ffd45c', '#ff9a4a'],
            ['#b98cf0', '#ffffff'],
          ][(i + j) % 3],
        }),
      );
  }
  r.shadow(x, z + 0.05, w, 0.9, { a: 0.28 });
  r.solid(x, z + 0.05, w, 0.85);
}
function garden() {
  const r = new Room(),
    wall = { upper: '#f2fbe8', dado: '#bfe0a8', rail: '#7fbf78', base: '#5f9f60', cap: '#f2fbe8' },
    m = house(r, wall, { stripes: { col: '#d3ecc0', step: 0.5, width: 0.25, top: 0 } }),
    north = m.north;
  doormat(r, '#4fae5f', { edge: '#fff6dc' });
  // a wide window full of light, with a box of flowers on its sill
  windowN(r, 0, 1.95, 3.2, 1.3, { z: north, bars: 4, curtain: '#8fd08a' });
  r.slab(ink(WOOD), 0, 1.02, north + 0.2, 3.3, 0.2, 0.3, { cr: 0.04, r: 0.02 });
  for (let i = 0; i < 12; i++) {
    const x = -1.5 + i * 0.27;
    r.rod(
      ink('#3f9a52'),
      [x, 1.2, north + 0.2],
      [x + (i % 2 ? 0.04 : -0.04), 1.42 + (i % 3) * 0.05, north + 0.22],
      0.012,
      { seg: 4, cap: false },
    );
    r.ball(
      ink(['#ff6f7a', '#ffd84a', '#ff9fc4', '#ffffff'][i % 4]),
      x + (i % 2 ? 0.04 : -0.04),
      1.44 + (i % 3) * 0.05,
      north + 0.22,
      0.075,
      0.06,
      0.075,
      { seg: 6, rings: 4 },
    );
  }
  plantStand(r, -3.3, north + 0.42, 2.6);
  // the potting bench: pots, a sack of soil, a watering can
  table(r, 3.2, north + 0.5, 2.4, 0.8, 0.8, { top: WOOD, leg: WOOD_DARK, cr: 0.05 });
  for (let i = 0; i < 3; i++)
    r.at(2.35 + i * 0.3, 0.8, north + 0.36, 0, () => pot(r, 0, 0, 0.26 + i * 0.05, '#e8a86b'));
  r.at(3.5, 0.8, north + 0.5, 0, () =>
    plant(r, 0, 0, { kind: 'broad', s: 0.4, solid: false, n: 7 }),
  );
  r.slab(ink('#d9c08a'), 4.0, 0.8, north + 0.5, 0.44, 0.34, 0.3, { cr: 0.1, r: 0.06 });
  r.panel(ink('#5f9f60', 'south'), 4.0, 0.97, 0.26, 0.14, north + 0.652);
  // watering can on the floor
  r.cyl(ink('#59b8f5'), 2.2, 0, north + 1.2, 0.17, 0.3, { seg: 12, b: 0.02, m: 'gloss' });
  r.pipe(
    ink('#59b8f5'),
    [
      [2.36, 0.1, north + 1.2],
      [2.6, 0.26, north + 1.2],
      [2.72, 0.36, north + 1.2],
    ],
    0.03,
    { seg: 6, m: 'gloss' },
  );
  r.cyl(ink('#59b8f5'), 2.76, 0.39, north + 1.2, 0.06, 0.03, {
    seg: 8,
    b: 0,
    rz: -0.9,
    m: 'gloss',
  });
  r.pipe(
    ink('#59b8f5'),
    [
      [2.05, 0.28, north + 1.2],
      [1.94, 0.36, north + 1.2],
      [1.96, 0.16, north + 1.2],
      [2.05, 0.1, north + 1.2],
    ],
    0.018,
    { seg: 5, m: 'gloss' },
  );
  r.blot(2.25, north + 1.2, 0.26, { a: 0.24 });
  r.solid(2.3, north + 1.2, 0.7, 0.4);
  // a round bed where a bulb is coming up, a basket chair, a tea table
  roundRug(r, 0, 0.2, 1.7, ['#5fae6f', '#bfe6b0', '#8fd08a'], { radii: [0.85, 0.5] });
  r.prism(
    ink('#fbf5e6'),
    arc(-2.9, 1.1, 0.72, 0, TAU, 22).map((p) => [
      p[0],
      p[1],
      (p[0] + 2.9) / 0.72,
      (p[1] - 1.1) / 0.72,
    ]),
    0,
    0.22,
    { r: 0.05 },
  );
  r.floor(ink('#8a6a4c', 'up'), arc(-2.9, 1.1, 0.6, 0, TAU, 20), 0.222);
  r.ball(ink('#5fbf9a'), -2.9, 0.42, 1.1, 0.3, 0.32, 0.3, { seg: 14, rings: 8, m: 'gloss' });
  r.lathe(
    ink('#4fae8a'),
    -2.9,
    0.62,
    1.1,
    [
      [0.2, 0, 's'],
      [0.1, 0.16, 's'],
      [0, 0.26],
    ],
    { seg: 10, m: 'gloss' },
  );
  for (let i = 0; i < 5; i++)
    r.ball(
      ink(i % 2 ? '#57bb62' : '#3fa35a'),
      -2.9 + Math.sin(i * 1.26) * 0.36,
      0.33,
      1.1 + Math.cos(i * 1.26) * 0.36,
      0.17,
      0.05,
      0.1,
      { seg: 7, rings: 4, ry: i * 1.26 + 1.57, m: 'gloss' },
    );
  r.blot(-2.9, 1.1, 0.8, { a: 0.26 });
  r.solid(-2.9, 1.1, 1.3, 1.3);
  roundTable(r, 2.6, 1.3, 0.5, 0.6, { top: WHITE, foot: WOOD_DARK });
  r.at(2.6, 0.6, 1.3, 0, () => teaSet(r, 0, 0, 0));
  stool(r, 3.45, 1.3, { col: '#8fd08a', leg: WOOD_DARK });
  stool(r, 2.6, 2.15, { col: '#8fd08a', leg: WOOD_DARK });
  // hanging baskets on the side walls, and big plants in the corners
  for (const s of [-1, 1])
    for (const z of [-1.6, 0.9]) {
      r.rod(ink(WOOD_DARK), [s * m.hw, 2.5, z], [s * (m.hw - 0.5), 2.5, z], 0.02, { seg: 5 });
      r.rod(ink('#b9a58c'), [s * (m.hw - 0.46), 2.5, z], [s * (m.hw - 0.46), 2.15, z], 0.008, {
        seg: 4,
      });
      r.lathe(
        ink('#d9a25f'),
        s * (m.hw - 0.46),
        1.95,
        z,
        [
          [0, 0],
          [0.12, 0.02, 's'],
          [0.2, 0.2],
        ],
        { seg: 10 },
      );
      for (let i = 0; i < 6; i++)
        r.ball(
          ink(i % 2 ? '#57bb62' : '#3fa35a'),
          s * (m.hw - 0.46) + Math.sin(i * 1.05) * 0.2,
          2.02 - (i % 3) * 0.1,
          z + Math.cos(i * 1.05) * 0.2,
          0.09,
          0.2,
          0.05,
          { seg: 6, rings: 4, m: 'gloss' },
        );
      r.ball(ink('#ff9fc4'), s * (m.hw - 0.46), 2.26, z, 0.14, 0.1, 0.14, { seg: 8, rings: 5 });
    }
  plant(r, -4.4, 3.7, { kind: 'palm', s: 1.05, pot: '#e8a86b' });
  plant(r, 4.4, 3.7, { kind: 'broad', s: 1.05, pot: '#e8a86b' });
  plant(r, 4.4, -0.6, { kind: 'bush', s: 1.0, pot: WHITE });
  pool(r, 0, -1.9, 2.6, '#fffbd6', 0.14, 1.5);
  // company and things to use
  r.company(
    'Oddish',
    'Oddish',
    -1.5,
    2.5,
    0.5,
    'Oddish stands in the sunniest spot with its feet in a saucer of water, perfectly content.',
  );
  r.use(
    'Look at the plants',
    -3.3,
    north + 0.47,
    'Plant stand',
    'Pots on every step: cactus, fern, something with spots. Each has its name on a stick. The cactus is “Colonel”.',
    { h: 1.9 },
  );
  r.use(
    'Look at the bench',
    3.2,
    north + 0.5,
    'Potting bench',
    'Swept clean, with the seed packets sorted by the month they like best.',
    { h: 1.6 },
  );
  r.use(
    'Look at the bulb',
    -2.9,
    1.1,
    'Flower bed',
    'A fat green bulb is coming up through the soil. It turns, very slightly, to follow you.',
    { h: 1.3 },
  );
  r.use(
    'Look at the window box',
    0.9,
    north,
    'Window',
    'Tulips on the sill, turned to the light. The glass is spotless.',
    { h: 2.8 },
  );
  return done(r, { x: 0, z: -1.3 }, m);
}

// A soft toy: a round head and body with ears; kind picks the Pokémon.
export function doll(r, x, y, z, kind, s = 1, ry = 0) {
  r.at(x, y, z, ry, () => {
    const col = { pikachu: '#f7d038', clefairy: '#ffb3c8', jigglypuff: '#ffb9d0', seel: '#eaf2fb' }[
        kind
      ],
      k = ink(col);
    r.ball(k, 0, 0.17 * s, 0, 0.16 * s, 0.17 * s, 0.14 * s, { seg: 10, rings: 6 });
    r.ball(k, 0, 0.42 * s, 0.01 * s, 0.17 * s, 0.15 * s, 0.15 * s, { seg: 12, rings: 7 });
    for (const q of [-1, 1]) {
      if (kind === 'pikachu') {
        r.lathe(
          k,
          q * 0.1 * s,
          0.52 * s,
          0,
          [
            [0.045 * s, 0],
            [0.03 * s, 0.14 * s, 's'],
            [0, 0.22 * s],
          ],
          { seg: 6, rz: -q * 0.45 },
        );
        r.wall(
          ink('#e8483f', 'south'),
          arc(q * 0.1 * s, 0.38 * s, 0.035 * s, 0, TAU, 8),
          0.155 * s,
        );
      } else if (kind === 'seel')
        r.lathe(
          k,
          0,
          0.56 * s,
          0.02 * s,
          [
            [0.03 * s, 0],
            [0, 0.1 * s],
          ],
          { seg: 6 },
        );
      else
        r.lathe(
          ink(kind === 'clefairy' ? '#b98a6a' : col),
          q * 0.12 * s,
          0.52 * s,
          0,
          [
            [0.05 * s, 0],
            [0, 0.1 * s],
          ],
          { seg: 6, rz: -q * 0.5 },
        );
      r.wall(
        ink(DARK, 'south'),
        arc(q * 0.065 * s, 0.45 * s, (kind === 'jigglypuff' ? 0.035 : 0.02) * s, 0, TAU, 8),
        0.156 * s,
      );
      r.ball(k, q * 0.13 * s, 0.05 * s, 0.06 * s, 0.06 * s, 0.045 * s, 0.08 * s, {
        seg: 6,
        rings: 4,
      });
    }
    r.blot(0, 0, 0.2 * s, { a: 0.2, y: 0.006 });
  });
}
// A poster of a Pokémon's face on the far wall.
export function poster(r, x, y, z, kind) {
  const bg = { pikachu: '#bfe6ff', clefairy: '#fff0c4', jigglypuff: '#d9f2d0', seel: '#ffd0d9' }[
      kind
    ],
    col = { pikachu: '#f7d038', clefairy: '#ffb3c8', jigglypuff: '#ffb9d0', seel: '#f4f8fd' }[kind];
  picture(r, x, y, 1.0, 1.25, { z, frame: WHITE, paper: bg }, (put) => {
    if (kind === 'pikachu')
      for (const s of [-1, 1]) {
        put(col, [
          [s * 0.1, 0.12],
          [s * 0.34, 0.5],
          [s * 0.26, 0.08],
        ]);
        put(DARK, [
          [s * 0.27, 0.38],
          [s * 0.34, 0.5],
          [s * 0.3, 0.33],
        ]);
      }
    if (kind === 'clefairy')
      for (const s of [-1, 1])
        put('#b98a6a', [
          [s * 0.14, 0.14],
          [s * 0.3, 0.36],
          [s * 0.28, 0.1],
        ]);
    if (kind === 'jigglypuff') put(col, arc(0, 0.26, 0.12, 0, TAU, 12));
    if (kind === 'seel')
      put(col, [
        [-0.04, 0.2],
        [0, 0.42],
        [0.04, 0.2],
      ]);
    put(col, arc(0, -0.05, 0.3, 0, TAU, 24));
    for (const s of [-1, 1]) {
      put(
        kind === 'jigglypuff' ? '#3fb0c9' : DARK,
        arc(s * 0.11, 0.02, kind === 'jigglypuff' ? 0.075 : 0.04, 0, TAU, 12),
      );
      put(WHITE, arc(s * 0.11 + 0.012, 0.035, 0.016, 0, TAU, 8));
      if (kind === 'pikachu') put('#e8483f', arc(s * 0.2, -0.12, 0.055, 0, TAU, 10));
    }
    put(DARK, arc(0, -0.1, 0.03, PI, TAU, 8));
  });
}
function fanClub() {
  const r = new Room(),
    wall = { upper: '#fff0f3', dado: '#f7b9c4', rail: '#e8607a', base: '#c4435f', cap: '#fff0f3' },
    m = house(r, wall, { stripes: { col: '#ffd0d9', step: 0.5, width: 0.25, top: 0 } }),
    north = m.north;
  doormat(r, '#e8607a', { edge: '#fff0f3' });
  // pennants across the far wall, and four portraits
  for (let i = 0; i < 17; i++) {
    const x = -4.4 + i * 0.55,
      y = 3.05 - Math.sin((i / 16) * PI) * 0.22;
    r.wall(
      ink(['#e8483f', '#f7cf3d', '#59a9ee', '#6fcf7a', '#b56fc4'][i % 5], 'south'),
      [
        [x - 0.2, y],
        [x + 0.2, y],
        [x, y - 0.34],
      ],
      north + 0.006,
    );
  }
  ['pikachu', 'clefairy', 'jigglypuff', 'seel'].forEach((k, i) =>
    poster(r, [-3.9, -2.55, 2.55, 3.9][i], 1.95, north, k),
  );
  // the chairman's armchair, and sofas for the members either side of a low table
  roundRug(r, 0, -0.6, 2.4, ['#e8607a', '#ffe9ee', '#f7a9b9', '#ffe9ee'], {
    radii: [0.88, 0.62, 0.3],
  });
  r.slab(ink('#c4435f'), 0, 0, north + 0.55, 1.5, 0.48, 0.95, { cr: 0.16, r: 0.05 });
  r.slab(ink('#e8607a'), 0, 0.44, north + 0.62, 1.2, 0.16, 0.74, { cr: 0.14, r: 0.07 });
  r.slab(ink('#c4435f'), 0, 0.3, north + 0.2, 1.5, 1.5, 0.3, { cr: 0.14, r: 0.1 });
  for (const s of [-1, 1])
    r.slab(ink('#c4435f'), s * 0.66, 0.3, north + 0.6, 0.3, 0.52, 0.86, { cr: 0.12, r: 0.08 });
  r.ball(ink('#f2c14e'), 0, 1.86, north + 0.2, 0.12, 0.12, 0.1, { seg: 10, rings: 6, m: 'gloss' });
  r.shadow(0, north + 0.55, 1.5, 0.95, { a: 0.3 });
  r.solid(0, north + 0.5, 1.5, 1.0);
  sofa(r, -2.9, -0.6, 2.2, {
    ry: PI / 2,
    seats: 2,
    body: '#fff3ea',
    cushion: '#e8607a',
    foot: WOOD_DARK,
    arms: true,
  });
  sofa(r, 2.9, -0.6, 2.2, {
    ry: -PI / 2,
    seats: 2,
    body: '#fff3ea',
    cushion: '#e8607a',
    foot: WOOD_DARK,
    arms: true,
  });
  roundTable(r, 0, 0.5, 0.62, 0.42, { top: WHITE, foot: WOOD_DARK });
  r.at(0, 0.42, 0.5, 0, () => teaSet(r, 0, 0, 0));
  // toys everywhere
  doll(r, -2.9, 0.45, -1.1, 'pikachu', 1.15, PI / 2);
  doll(r, 2.9, 0.45, -0.2, 'clefairy', 1.15, -PI / 2);
  cabinet(r, -4.0, north + 0.24, 1.5, 1.2, WHITE, (i, x, y, z) =>
    doll(r, x, y, z, ['pikachu', 'seel', 'clefairy', 'jigglypuff'][i % 4], 0.62),
  );
  cabinet(r, 4.0, north + 0.24, 1.5, 1.2, WHITE, (i, x, y, z) =>
    i % 2 ? pokeball(r, x, y + 0.1, z, 0.1, { seg: 10 }) : trophy(r, x, y, z, 1.1),
  );
  cushion(r, -0.9, 2.2, '#f7cf3d', 0.3);
  pokeball(r, 0.9, 0.28, 2.3, 0.22, { seg: 14, turn: 0.4 });
  r.blot(0.9, 2.3, 0.24, { a: 0.22 });
  plant(r, -4.4, 3.8, { kind: 'broad', s: 0.95, pot: '#f7b9c4' });
  plant(r, 4.4, 3.8, { kind: 'broad', s: 0.95, pot: '#f7b9c4', seed: 4 });
  sidePicture(r, m.hw, 1, 1.4, 2.0, 1.1, 0.8, { frame: WHITE, paper: '#fff6c9' }, (put) => {
    put('#e8483f', arc(0, 0, 0.26, 0, PI, 16));
    put(WHITE, arc(0, 0, 0.26, PI, TAU, 16));
    put(DARK, [
      [-0.26, -0.02],
      [0.26, -0.02],
      [0.26, 0.02],
      [-0.26, 0.02],
    ]);
    put(WHITE, arc(0, 0, 0.07, 0, TAU, 10));
  });
  pool(r, 0, -0.6, 2.6, '#fff0e0', 0.09);
  // company and things to use
  r.company(
    'Clefairy',
    'Clefairy',
    -1.7,
    1.4,
    0.5,
    'Clefairy wears a ribbon and the patience of a Pokémon that has been hugged all morning.',
  );
  r.company(
    'Seel',
    'Seel',
    1.9,
    1.3,
    -0.5,
    'Seel claps its flippers whenever anyone says “cute”. People here say it often.',
  );
  r.company(
    'Fan',
    'beauty',
    -2.6,
    2.3,
    0.9,
    'Isn’t my Clefairy the dearest thing? The chairman says so. The chairman says so about all of them.',
  );
  r.company(
    'Fan',
    'gentleman',
    3.0,
    2.2,
    -0.9,
    'My Seel has its own cushion, its own bowl and its own chair at meetings. I stand.',
  );
  r.use(
    'Look at the portraits',
    -3.2,
    north,
    'Portraits',
    'Four portraits in white frames: this month’s favourites, chosen by a show of hands.',
    { reach: 1.9, h: 2.9 },
  );
  r.use(
    'Look at the dolls',
    -4.0,
    north + 0.24,
    'Toy cabinet',
    'A doll of every member’s partner, sewn by hand. The Pikachu is the most worn.',
    { h: 1.7 },
  );
  r.use(
    'Look at the cups',
    4.0,
    north + 0.24,
    'Cabinet',
    'Cups for “Glossiest Coat” and “Best Behaved at a Meeting”. The second has never been awarded.',
    { h: 1.7 },
  );
  return done(r, { x: 0, z: -1.75 }, m);
}

// A basket bed with a cushion, a bowl beside it.
export function petBed(r, x, z, col, s = 1) {
  r.lathe(
    ink('#d9a25f'),
    x,
    0,
    z,
    [
      [0, 0.02],
      [0.44 * s, 0.02, 'b'],
      [0.5 * s, 0.06],
      [0.56 * s, 0.24, 'b'],
      [0.53 * s, 0.27],
      [0.46 * s, 0.2],
      [0.42 * s, 0.1],
    ],
    { seg: 16 },
  );
  r.puck(ink(col), x, 0.06, z, 0.43 * s, 0.12, { r: 0.05, seg: 16 });
  r.cyl(ink('#7fc8f0'), x + 0.7 * s, 0, z + 0.25 * s, 0.14 * s, 0.07, {
    rt: 0.17 * s,
    seg: 10,
    b: 0.01,
    m: 'gloss',
  });
  r.floor(ink('#b9773f', 'up'), arc(x + 0.7 * s, z + 0.25 * s, 0.13 * s, 0, TAU, 10), 0.064);
  r.blot(x, z, 0.6 * s, { a: 0.26 });
  r.solid(x, z, 0.9 * s, 0.9 * s);
}
function memories() {
  const r = new Room(),
    wall = { upper: '#f3eefa', dado: '#cdbbe6', rail: '#9a7fc9', base: '#7a5fb0', cap: '#f3eefa' },
    m = house(r, wall, { stripes: { col: '#dcd0ee', step: 0.5, width: 0.25, top: 0 } }),
    north = m.north;
  doormat(r, '#9a7fc9', { edge: '#f6efff' });
  // the shelf of remembrance: three portraits, flowers and two candles
  r.slab(ink(WOOD), 0, 0, north + 0.28, 2.9, 0.86, 0.5, { cr: 0.05, r: 0.025 });
  r.slab(ink('#f6efff'), 0, 0.86, north + 0.28, 3.0, 0.04, 0.56, {
    cr: 0.05,
    r: 0.015,
    bottom: true,
  });
  for (const s of [-1, 0, 1])
    r.panel(ink('#dba468', 'south'), s * 0.92, 0.45, 0.8, 0.62, north + 0.532);
  [
    ['#f7d038', -0.85],
    ['#ffb3c8', 0],
    ['#b9a58c', 0.85],
  ].forEach(([c, x]) => {
    r.box(ink(WOOD_DARK), x, 0.9, north + 0.2, 0.5, 0.6, 0.04, { r: 0.012, rx: -0.12 });
    r.panel(ink('#fffaf0', 'south'), x, 1.2, 0.4, 0.48, north + 0.262);
    r.wall(ink(c, 'south'), arc(x, 1.18, 0.13, 0, TAU, 14), north + 0.264);
    for (const q of [-1, 1]) {
      r.wall(
        ink(c, 'south'),
        [
          [x + q * 0.05, 1.27],
          [x + q * 0.14, 1.4],
          [x + q * 0.12, 1.25],
        ],
        north + 0.264,
      );
      r.wall(ink(DARK, 'south'), arc(x + q * 0.05, 1.2, 0.015, 0, TAU, 6), north + 0.266);
    }
  });
  for (const s of [-1, 1]) {
    vase(r, s * 0.43, 0.9, north + 0.4, {
      col: WHITE,
      s: 0.8,
      bloom: ['#ffffff', '#d9c2ff', '#ff9fc4'],
    });
    r.cyl(ink('#fffaf0'), s * 1.32, 0.9, north + 0.4, 0.035, 0.2, { seg: 6, b: 0 });
    r.lathe(
      ink('#ffd98a', 'raw', 1.8),
      s * 1.32,
      1.1,
      north + 0.4,
      [
        [0, 0],
        [0.03, 0.03, 's'],
        [0.02, 0.07, 's'],
        [0, 0.12],
      ],
      { seg: 6, m: 'glow' },
    );
    r.glow(ink('#ffc46b', 'raw'), s * 1.32, 1.16, north + 0.46, 0.5, { k: 0.3, m: 'halo:flame' });
  }
  r.shadow(0, north + 0.3, 2.9, 0.5, { a: 0.28 });
  r.solid(0, north + 0.28, 3.0, 0.56);
  windowN(r, -3.0, 1.95, 1.1, 1.05, { z: north, curtain: '#b79be0', bars: 2 });
  bookcase(r, 3.2, north + 0.23, 1.7, 1.95, { wood: WOOD, seed: 21 });
  // beds and bowls for the Pokémon that live here, toys on the rugs
  roundRug(r, -2.4, 0.4, 1.5, ['#9a7fc9', '#efe6fb', '#c9b4ea'], { radii: [0.84, 0.48] });
  petBed(r, -2.9, -0.4, '#f7b9c4');
  petBed(r, -2.0, 1.5, '#b9d9f7', 0.85);
  pokeball(r, -1.5, 0.19, 0.2, 0.13, { seg: 12, turn: -0.5 });
  r.ball(ink('#ffd84a'), -3.5, 0.2, 1.2, 0.14, 0.14, 0.14, { seg: 10, rings: 6, m: 'gloss' });
  // the table with magazines, and the flute on its cushion
  rug(r, 2.2, 0.9, 3.2, 2.5, ['#7a5fb0', '#b79be0', '#f6efff'], { cr: 0.3 });
  table(r, 2.2, 0.9, 1.6, 1.0, 0.7, { top: WOOD, leg: WOOD_DARK, cr: 0.14 });
  for (let i = 0; i < 3; i++)
    r.box(
      ink(['#ff9fc4', '#7fc8f0', '#ffd84a'][i]),
      1.75 + i * 0.05,
      0.7 + i * 0.012,
      0.95 - i * 0.04,
      0.34,
      0.012,
      0.44,
      { r: 0, ry: i * 0.2 - 0.2 },
    );
  r.slab(ink('#e8607a'), 2.6, 0.7, 0.9, 0.5, 0.06, 0.3, { cr: 0.08, r: 0.03 });
  r.slab(ink('#c4435f'), 2.6, 0.75, 0.9, 0.36, 0.012, 0.1, { cr: 0.04, r: 0.004 });
  chair(r, 2.2, 1.75, { wood: WOOD_DARK, seat: '#9a7fc9', ry: PI });
  chair(r, 3.3, 0.9, { wood: WOOD_DARK, seat: '#9a7fc9', ry: -PI / 2 });
  sofa(r, 4.42, -1.6, 2.0, {
    ry: -PI / 2,
    seats: 2,
    body: '#f6f0e6',
    cushion: '#b79be0',
    foot: WOOD_DARK,
    arms: true,
  });
  sidePicture(r, -m.hw, -1, 0.6, 2.0, 1.4, 0.9, { frame: WOOD_DARK, paper: '#e6dcf7' }, (put) => {
    put(
      '#9a7fc9',
      [
        [-0.6, -0.36],
        [-0.2, 0.2],
        [0.1, -0.1],
        [0.3, 0.1],
        [0.6, -0.36],
      ],
      { concave: true },
    );
    put('#fffaf0', arc(0.3, 0.22, 0.09, 0, TAU, 10));
  });
  plant(r, -4.4, 3.8, { kind: 'broad', s: 0.95, pot: '#cdbbe6' });
  plant(r, 4.4, 3.8, { kind: 'palm', s: 0.95, pot: '#cdbbe6' });
  plant(r, -4.4, -2.9, { kind: 'bush', s: 0.9, pot: WHITE });
  pool(r, -3.0, -2.3, 1.4, '#f3e9ff', 0.12, 1.0);
  pool(r, 0, -2.6, 1.8, '#ffe6b8', 0.1, 0.9);
  const flame = r.own('halo:flame');
  r.tick((t) => (flame.opacity = 0.75 + 0.25 * Math.sin(t * 8) * Math.sin(t * 5.1)));
  // company and things to use
  r.company(
    'Mr. Fuji',
    'fuji',
    1.75,
    -2.45,
    -0.4,
    'Every Pokémon is somebody’s whole world. When that somebody is gone, they may come here.',
  );
  r.company(
    'Cubone',
    'Cubone',
    -1.3,
    0.3,
    0.6,
    'Cubone sits on the rug with its back against the basket. It lets you look, but not for long.',
  );
  r.company(
    'Psyduck',
    'Psyduck',
    -3.75,
    1.1,
    0.9,
    'Psyduck holds its head and stares at the wall. Mr. Fuji says the headaches are fewer here.',
  );
  r.company(
    'Nidorino',
    'Nidorino',
    3.2,
    -0.55,
    -0.7,
    'Nidorino keeps a careful distance from the sofa, as if it had been told about the cushions once.',
  );
  r.use(
    'Look at the portraits',
    0.95,
    north + 0.28,
    'Shelf of remembrance',
    'Three small portraits, each with flowers and a candle. No names. Mr. Fuji says the Pokémon know who they are.',
    { h: 2.0 },
  );
  r.use(
    'Look at the cushion',
    2.6,
    0.9,
    'Empty cushion',
    'A cushion with a hollow the length of a flute. Mr. Fuji says its tune could wake anything that sleeps.',
    { reach: 1.4, h: 1.2 },
  );
  r.use('Look at the basket', -2.9, -0.4, 'Basket', 'A basket bed, still warm.', {
    reach: 1.4,
    h: 0.9,
  });
  r.use(
    'Look at the books',
    3.2,
    north + 0.23,
    'Bookcase',
    'Books on the care of Pokémon who have known hard days.',
    { h: 2.2 },
  );
  return done(r, { x: 0, z: -1.9 }, m);
}

/** The house for a cottage, by its id. */
export function cottage(b) {
  return (
    {
      'viridian-school': school,
      'cerulean-home': garden,
      'fan-club': fanClub,
      'lavender-home': memories,
    }[b.id] || garden
  )();
}
