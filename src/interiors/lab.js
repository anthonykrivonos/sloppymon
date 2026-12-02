// Professor Oak's laboratory: his computer and the research machines along the far wall, the
// table with the Sloppy Balls, tall bookcases, and the two rows of low bookcases across the room.
import { Room, PI, TAU, arc, sheer } from './kit.js';
import { shell, tiles, ink, dye } from './shell.js';
import { vent } from './joinery.js';
import {
  plant,
  bookcase,
  doormat,
  pokeball,
  picture,
  pool,
  windowN,
  table,
  stool,
  WHITE,
  DARK,
} from './props.js';

const TEAL = '#45a593',
  DEEP = '#33806f',
  MINT = '#b5dccf',
  STEEL = '#e9eef1',
  WOOD = '#c58a52';

/** A desk with a big monitor, keyboard, drawers, lamp and papers; dex adds the two Sloppydexes. */
export function desk(r, x, z, o = {}) {
  r.at(x, 0, z, 0, () => {
    table(r, 0, 0, 2.3, 0.85, 0.78, {
      top: WHITE,
      leg: '#b9c2cc',
      stock: 'enamel',
      legStock: 'brushed',
      cr: 0.06,
      m: 'gloss',
      solid: false,
    });
    r.box(ink(STEEL), -0.78, 0.02, -0.02, 0.5, 0.58, 0.7, { r: 0.03, m: 'gloss' });
    for (let i = 0; i < 3; i++) {
      const cy = 0.13 + i * 0.17;
      r.box(dye('enamel', '#c7cfcb'), -0.78, cy - 0.075, 0.335, 0.466, 0.15, 0.026, { r: 0.006 });
      r.box(dye('brushed', '#939c99'), -0.78, cy + 0.014, 0.355, 0.119, 0.018, 0.026, { r: 0.004 });
    }
    // monitor
    r.cyl(ink(STEEL), 0.15, 0.78, -0.17, 0.16, 0.03, { seg: 14, b: 0.01, m: 'gloss' });
    r.cyl(ink(STEEL), 0.15, 0.8, -0.17, 0.035, 0.14, { seg: 8, b: 0, m: 'gloss' });
    r.slab(ink(STEEL), 0.15, 0.9, -0.17, 1.02, 0.7, 0.16, { cr: 0.05, r: 0.035, m: 'gloss' });
    r.panel(ink(DARK, 'south'), 0.15, 1.25, 0.92, 0.6, -0.088);
    const a = ink('#3fd0c0', 'raw', 1.2),
      b = ink('#b7fff3', 'raw', 1.5);
    r.wall(
      a,
      [
        [-0.27, 0.99],
        [0.57, 0.99],
        [0.57, 1.51],
        [-0.27, 1.51],
      ],
      -0.086,
      { m: 'glow', cols: [a, a, b, b] },
    );
    const ui = ink('#ffffff', 'raw', 1.6);
    r.wall(ui, arc(-0.03, 1.27, 0.15, 0, TAU, 16), -0.084, { m: 'glow' });
    r.wall(ink('#e8483f', 'raw', 1.2), arc(-0.03, 1.27, 0.15, 0, PI, 10), -0.083, { m: 'glow' });
    r.wall(ink(DARK, 'raw'), arc(-0.03, 1.27, 0.05, 0, TAU, 10), -0.082, { m: 'glow' });
    for (let i = 0; i < 4; i++)
      r.panel(ui, 0.36, 1.42 - i * 0.1, 0.3 - (i % 2) * 0.08, 0.04, -0.084, { m: 'glow' });
    r.glow(ink('#7ff0e0', 'raw'), 0.15, 1.25, -0.04, 0.9, { k: 0.16 });
    // keyboard and mouse
    r.box(ink('#d5dbe2'), 0.12, 0.78, 0.2, 0.6, 0.025, 0.2, { r: 0.01, m: 'gloss' });
    r.box(ink('#8f9bab'), 0.12, 0.8, 0.2, 0.54, 0.012, 0.15, { r: 0 });
    r.ball(ink('#d5dbe2'), 0.56, 0.795, 0.22, 0.04, 0.02, 0.06, { seg: 8, rings: 4, m: 'gloss' });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 10; i++)
        r.box(
          dye('polymer', '#c0c7c3'),
          -0.114 + i * 0.051,
          0.814,
          0.15 + j * 0.049,
          0.042,
          0.008,
          0.035,
          { r: 0.002 },
        );
    r.pipe(
      dye('rubber', '#373e41'),
      [
        [0.57, 0.802, 0.17],
        [0.66, 0.786, 0.05],
        [0.66, 0.786, -0.24],
        [0.46, 0.72, -0.4],
        [0.47, 0.52, -0.4],
      ],
      0.007,
      { seg: 5, steps: 13 },
    );
    // the two Sloppydexes
    for (const dx of o.dex === false ? [] : [0.82, 1.0]) {
      r.box(ink('#e8483f'), dx, 0.78, 0.12, 0.14, 0.035, 0.22, {
        r: 0.012,
        ry: 0.2 - dx * 0.3,
        m: 'gloss',
      });
      r.ball(ink('#7fd0ff', 'raw', 1.4), dx - 0.03, 0.82, 0.05, 0.02, 0.008, 0.02, {
        seg: 6,
        rings: 3,
        m: 'glow',
      });
    }
    // lamp
    r.cyl(ink(TEAL), -0.95, 0.78, -0.2, 0.09, 0.025, { seg: 12, b: 0.01, m: 'gloss' });
    r.rod(ink('#b9c2cc'), [-0.95, 0.8, -0.2], [-0.83, 1.22, -0.14], 0.014, { seg: 5 });
    r.rod(ink('#b9c2cc'), [-0.83, 1.22, -0.14], [-0.62, 1.34, 0.0], 0.014, { seg: 5 });
    r.lathe(
      ink(TEAL),
      -0.6,
      1.26,
      0.01,
      [
        [0.11, 0],
        [0.05, 0.1, 's'],
        [0, 0.12],
      ],
      { seg: 10, m: 'gloss', rx: 0.5 },
    );
    r.ball(ink('#fff3c4', 'raw', 1.8), -0.6, 1.27, 0.02, 0.05, 0.04, 0.05, {
      seg: 6,
      rings: 4,
      m: 'glow',
    });
    r.glow(ink('#ffe7a8', 'raw'), -0.55, 0.815, 0.12, 0.42, { face: 'up', k: 0.3 });
    // papers
    for (let i = 0; i < 3; i++)
      r.box(
        ink(i % 2 ? '#fff6d8' : WHITE),
        -0.5 + i * 0.03,
        0.782 + i * 0.006,
        0.18 - i * 0.02,
        0.26,
        0.006,
        0.34,
        { r: 0, ry: 0.1 * i - 0.1 },
      );
    r.shadow(0, 0, 2.3, 0.85, { a: 0.28 });
    r.solid(0, 0, 2.3, 0.85);
  });
  // swivel chair, pushed back from the desk
  r.at(x + 0.2, 0, z + 0.95, 0.35, () => {
    for (let i = 0; i < 5; i++)
      r.rod(
        ink('#8f9bab'),
        [0, 0.08, 0],
        [Math.sin(i * 1.257) * 0.28, 0.04, Math.cos(i * 1.257) * 0.28],
        0.02,
        { seg: 5 },
      );
    r.cyl(ink('#8f9bab'), 0, 0.06, 0, 0.03, 0.38, { seg: 6, b: 0, m: 'gloss' });
    r.slab(dye('hide', TEAL), 0, 0.42, 0, 0.5, 0.1, 0.48, { cr: 0.12, r: 0.04, bottom: true });
    r.slab(dye('hide', TEAL), 0, 0.6, -0.22, 0.46, 0.5, 0.09, { cr: 0.04, r: 0.04, bottom: true });
    r.blot(0, 0, 0.3, { a: 0.24 });
    r.solid(0, 0, 0.5, 0.5);
  });
}
// The big machine: a console of dials and lamps, and a glass capsule with a ball held in light.
function machine(r, x, z) {
  r.at(x, 0, z, 0, () => {
    const body = ink(STEEL);
    r.slab(ink('#9fb0bd'), 0, 0, 0, 2.5, 0.1, 0.8, { cr: 0.06, r: 0 });
    r.slab(body, -0.52, 0.08, 0, 1.4, 1.5, 0.72, { cr: 0.08, r: 0.04, m: 'gloss' });
    r.slab(ink(TEAL), -0.52, 0.5, 0.005, 1.412, 0.08, 0.725, { cr: 0.083, r: 0.004, m: 'gloss' });
    // slanted panel with a screen, dials and a row of lamps
    r.box(body, -0.52, 0.92, 0.3, 1.24, 0.5, 0.12, { r: 0.03, rx: -0.42, m: 'gloss' });
    const f = 0.36;
    r.wall(
      ink('#123a3a', 'south'),
      [
        [-1.06, 1.02],
        [-0.42, 1.02],
        [-0.42, 1.4],
        [-1.06, 1.4],
      ],
      f + 0.002,
    );
    const g0 = ink('#2fd9a0', 'raw', 1.2),
      g1 = ink('#b6ffe0', 'raw', 1.5);
    r.wall(
      g0,
      [
        [-1.03, 1.05],
        [-0.45, 1.05],
        [-0.45, 1.37],
        [-1.03, 1.37],
      ],
      f + 0.004,
      { m: 'glow', cols: [g0, g0, g1, g1] },
    );
    for (let i = 0; i < 5; i++)
      r.panel(
        ink('#ffffff', 'raw', 1.6),
        -0.96 + i * 0.11,
        1.1 + [0.05, 0.14, 0.09, 0.2, 0.12][i] / 2,
        0.06,
        [0.05, 0.14, 0.09, 0.2, 0.12][i],
        f + 0.006,
        { m: 'glow' },
      );
    for (let i = 0; i < 2; i++) {
      r.cyl(ink('#d5dbe2'), -0.26 + i * 0.22, 1.21, f - 0.02, 0.075, 0.04, {
        rx: PI / 2,
        seg: 14,
        b: 0.012,
        m: 'gloss',
      });
      r.wall(
        ink(i ? '#e8483f' : '#f2b83a', 'south'),
        [
          [-0.268 + i * 0.22, 1.21],
          [-0.252 + i * 0.22, 1.21],
          [-0.23 + i * 0.22 - i * 0.05, 1.27],
          [-0.25 + i * 0.22 - i * 0.05, 1.27],
        ],
        f + 0.022,
      );
    }
    ['#5dff9b', '#ffe066', '#ff7a66', '#6ecbff', '#5dff9b', '#ffe066'].forEach((c, i) =>
      r.wall(ink(c, 'raw', 1.5), arc(-1.0 + i * 0.13, 0.72, 0.03, 0, TAU, 10), f + 0.004, {
        m: 'glow:pulse',
      }),
    );
    for (let i = 0; i < 6; i++)
      r.box(ink('#b9c6d0'), -0.3 + i * 0.07, 0.66, f - 0.01, 0.045, 0.12, 0.03, {
        r: 0.008,
        m: 'gloss',
      });
    r.box(ink(TEAL), -0.52, 1.58, 0, 1.3, 0.07, 0.6, { r: 0.03, m: 'gloss' });
    for (let i = 0; i < 3; i++)
      r.box(ink('#b9c6d0'), -0.9 + i * 0.38, 1.64, 0, 0.26, 0.04, 0.4, { r: 0.01 });
    vent(r, -0.61, 0.36, 0.367, 0.58, 0.23);
    // capsule
    const cx = 0.78;
    r.puck(ink('#9fb0bd'), cx, 0.08, 0, 0.44, 0.34, { r: 0.04, m: 'gloss' });
    r.puck(ink(TEAL), cx, 0.42, 0, 0.4, 0.05, { r: 0.02, m: 'gloss' });
    r.floor(ink('#9ff7ff', 'raw', 1.6), arc(cx, 0, 0.33, 0, TAU, 24), 0.472, { m: 'glow:pulse' });
    r.lathe(
      sheer(ink('#cdf3ff'), 0.2),
      cx,
      0.47,
      0,
      [
        [0.36, 0],
        [0.36, 1.0, 's'],
        [0.3, 1.2, 's'],
        [0.16, 1.32, 's'],
        [0, 1.36],
      ],
      { seg: 22, m: 'glass' },
    );
    r.puck(ink('#9fb0bd'), cx, 1.8, 0, 0.2, 0.08, { r: 0.03, m: 'gloss' });
    pokeball(r, cx, 1.05, 0, 0.15, { seg: 14 });
    r.glow(ink('#9ff7ff', 'raw'), cx, 1.0, 0.38, 0.75, { k: 0.2 });
    // cables to the wall
    r.pipe(
      ink('#5b6a78'),
      [
        [0.3, 0.2, -0.3],
        [0.5, 0.5, -0.38],
        [0.2, 1.3, -0.38],
        [-0.2, 1.75, -0.38],
      ],
      0.03,
      { seg: 6 },
    );
    r.pipe(
      ink('#e8a13a'),
      [
        [1.15, 0.2, -0.3],
        [1.3, 0.9, -0.4],
        [1.2, 2.2, -0.42],
      ],
      0.025,
      { seg: 6 },
    );
    r.shadow(0, 0.03, 2.5, 0.8, { a: 0.3 });
    r.solid(0, 0, 2.5, 0.8);
  });
}
// A tank of specimen fluid by the west wall.
function tank(r, x, z) {
  r.puck(ink('#9fb0bd'), x, 0, z, 0.42, 0.3, { r: 0.04, m: 'gloss' });
  r.puck(ink(TEAL), x, 0.3, z, 0.38, 0.05, { r: 0.02, m: 'gloss' });
  r.cyl(ink('#7dffc0', 'raw', 0.9), x, 0.36, z, 0.27, 0.86, { seg: 16, b: 0.03, m: 'glow' });
  for (const [dx, dy, s] of [
    [0.08, 0.6, 0.05],
    [-0.1, 0.85, 0.035],
    [0.02, 1.02, 0.04],
  ])
    r.ball(ink('#ffffff', 'raw', 1.6), x + dx, dy, z + 0.2, s, s, s, {
      seg: 6,
      rings: 4,
      m: 'glow',
    });
  r.cyl(sheer(ink('#d6fff0'), 0.22), x, 0.35, z, 0.34, 1.0, { seg: 20, b: 0, m: 'glass' });
  r.puck(ink('#9fb0bd'), x, 1.35, z, 0.38, 0.12, { r: 0.04, m: 'gloss' });
  r.glow(ink('#7dffc0', 'raw'), x, 0.85, z + 0.36, 0.8, { k: 0.2 });
  r.glow(ink('#7dffc0', 'raw'), x, 0.07, z + 0.5, 0.9, { face: 'up', k: 0.16 });
  r.blot(x, z, 0.5, { a: 0.3 });
  r.solid(x, z, 0.84, 0.84);
}

/** Oak's Laboratory. */
export function lab() {
  const r = new Room(),
    north = -5.3,
    hw = 6;
  shell(r, {
    w: hw * 2,
    north,
    h: 4.8,
    dadoH: 1.0,
    wall: { upper: '#f8f6ec', dado: MINT, rail: TEAL, base: DEEP, cap: '#f8f6ec' },
    stripes: { col: '#d3e8d6', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#eef4ee', '#dde9e1'],
    grout: '#c3d5ca',
  });
  doormat(r, TEAL);

  desk(r, -4.45, north + 0.6, { dex: true });
  machine(r, -1.55, north + 0.52);
  bookcase(r, 2.55, north + 0.24, 2.0, 2.2, { wood: WOOD, seed: 3 });
  bookcase(r, 4.7, north + 0.24, 2.0, 2.2, { wood: WOOD, seed: 8 });
  tank(r, -5.3, -2.2);

  // windows high on the far wall, and the charts between them
  windowN(r, -4.45, 3.0, 1.7, 1.1, { z: north, bars: 3, cross: false });
  windowN(r, 3.6, 3.35, 2.6, 0.8, { z: north, bars: 4, cross: false });
  picture(r, 0.55, 2.55, 1.5, 1.9, { z: north, frame: WOOD, paper: '#fffaf0' }, (put) => {
    // how a Sloppymon grows: three stages joined by arrows
    [
      ['#7fd08a', -0.42, 0.52, 0.16],
      ['#59b8f5', 0, 0.02, 0.22],
      ['#e8734a', 0.36, -0.52, 0.28],
    ].forEach(([c, x, y, s]) => put(c, arc(x, y, s, 0, TAU, 16)));
    put(DARK, [
      [-0.3, 0.36],
      [-0.2, 0.28],
      [-0.22, 0.4],
    ]);
    put(DARK, [
      [0.14, -0.2],
      [0.24, -0.28],
      [0.22, -0.16],
    ]);
    for (let i = 0; i < 3; i++)
      put('#c9ced6', [
        [0.1, 0.7 - i * 0.1],
        [0.6, 0.7 - i * 0.1],
        [0.6, 0.74 - i * 0.1],
        [0.1, 0.74 - i * 0.1],
      ]);
    for (let i = 0; i < 3; i++)
      put('#c9ced6', [
        [-0.6, -0.5 - i * 0.1],
        [-0.1, -0.5 - i * 0.1],
        [-0.1, -0.46 - i * 0.1],
        [-0.6, -0.46 - i * 0.1],
      ]);
  });

  // the chart of the fifteen types, and a clock
  r.box(ink(WOOD, 'south'), -1.55, 2.5, north + 0.02, 2.1, 1.3, 0.04, { r: 0.015 });
  r.panel(ink('#fffaf0', 'south'), -1.55, 3.15, 2.0, 1.2, north + 0.042);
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
  ].forEach((c, i) =>
    r.panel(
      ink(c, 'south'),
      -2.31 + (i % 5) * 0.38,
      3.5 - Math.floor(i / 5) * 0.34,
      0.3,
      0.26,
      north + 0.044,
    ),
  );
  r.box(ink(TEAL, 'south'), 2.0, 3.0, north + 0.02, 0.5, 0.5, 0.04, { r: 0.02, m: 'gloss' });
  r.panel(ink('#123a3a', 'south'), 2.0, 3.25, 0.4, 0.3, north + 0.042);
  [
    [-0.11, 1],
    [-0.03, 1],
    [0.06, 0.6],
    [0.14, 1],
  ].forEach(([dx, hh]) =>
    r.panel(ink('#8dffb5', 'raw', 1.4), 2.0 + dx, 3.25, 0.05, 0.2 * hh, north + 0.044, {
      m: 'glow',
    }),
  );

  // the table with the three Sloppy Balls, to the professor's left
  table(r, 2.9, -2.35, 2.5, 0.95, 0.8, { top: WHITE, leg: '#b9c2cc', cr: 0.1, m: 'gloss' });
  for (let i = 0; i < 3; i++) {
    const x = 2.2 + i * 0.7;
    r.puck(ink(TEAL), x, 0.8, -2.35, 0.14, 0.03, { r: 0.012, seg: 14, m: 'gloss' });
    pokeball(r, x, 0.98, -2.35, 0.15, { seg: 14 });
  }
  r.box(ink('#fff6d8'), 3.85, 0.8, -2.2, 0.22, 0.16, 0.02, { r: 0, rx: -0.3 });

  // the low bookcases across the room, with a way through the middle
  bookcase(r, -3.95, 0.75, 3.5, 1.02, { wood: WOOD, seed: 5, d: 0.5, shelves: 2 });
  bookcase(r, 3.95, 0.75, 3.5, 1.02, { wood: WOOD, seed: 12, d: 0.5, shelves: 2 });
  const TOP = 1.02;
  // on top of them: a globe, a microscope, stacked files and a plant
  r.cyl(ink('#b98556'), -4.9, TOP, 0.75, 0.13, 0.03, { seg: 12, b: 0.01 });
  r.rod(ink('#b98556'), [-4.9, TOP + 0.02, 0.75], [-4.9, TOP + 0.14, 0.75], 0.018, { seg: 5 });
  r.ball(ink('#59b8f5'), -4.9, TOP + 0.32, 0.75, 0.2, 0.2, 0.2, { seg: 14, rings: 8, m: 'gloss' });
  for (const [a, b, s] of [
    [0.4, 0.3, 0.09],
    [2.2, -0.2, 0.11],
    [4.0, 0.5, 0.07],
    [5.2, -0.4, 0.08],
  ])
    r.ball(
      ink('#6fcf7a'),
      -4.9 + Math.sin(a) * Math.cos(b) * 0.185,
      TOP + 0.32 + Math.sin(b) * 0.185,
      0.75 + Math.cos(a) * Math.cos(b) * 0.185,
      s,
      s * 0.8,
      s,
      { seg: 6, rings: 4, m: 'gloss' },
    );
  for (let i = 0; i < 4; i++)
    r.box(
      ink(['#e8554a', '#3f8fd6', '#f2b83a', '#f4efe2'][i]),
      -3.2,
      TOP + i * 0.06,
      0.75,
      0.42,
      0.055,
      0.3,
      { r: 0.008, ry: i * 0.12 - 0.2 },
    );
  r.at(-2.2, TOP, 0.75, 0, () =>
    plant(r, 0, 0, { kind: 'flower', s: 0.45, solid: false, bloom: ['#ffffff', '#ffd45c'] }),
  );
  r.box(ink('#4b5262'), 2.4, TOP, 0.75, 0.2, 0.03, 0.26, { r: 0.01 });
  r.rod(ink('#4b5262'), [2.4, TOP + 0.02, 0.66], [2.4, TOP + 0.32, 0.72], 0.022, { seg: 6 });
  r.rod(ink('#d5dbe2'), [2.4, TOP + 0.36, 0.7], [2.4, TOP + 0.12, 0.82], 0.03, {
    seg: 8,
    m: 'gloss',
  });
  r.box(ink('#d5dbe2'), 2.4, TOP + 0.08, 0.8, 0.16, 0.012, 0.16, { r: 0 });
  for (let i = 0; i < 3; i++) {
    r.cyl(sheer(ink('#d6f1ff'), 0.3), 3.3 + i * 0.3, TOP, 0.75, 0.09, 0.26, {
      seg: 10,
      b: 0,
      m: 'glass',
    });
    r.cyl(
      ink(['#ff9fb8', '#9fe6a0', '#ffd45c'][i]),
      3.3 + i * 0.3,
      TOP,
      0.75,
      0.07,
      0.12 + i * 0.03,
      { seg: 8, b: 0 },
    );
    r.cyl(ink('#b98556'), 3.3 + i * 0.3, TOP + 0.26, 0.75, 0.07, 0.03, { seg: 8, b: 0 });
  }
  r.at(5.0, TOP, 0.75, 0, () => plant(r, 0, 0, { kind: 'bush', s: 0.5, solid: false }));

  // a work bench in the front left corner, and plants
  table(r, -4.9, 3.6, 1.5, 0.8, 0.78, { top: WHITE, leg: '#b9c2cc', cr: 0.06, m: 'gloss' });
  stool(r, -3.85, 3.6, { col: TEAL });
  for (let i = 0; i < 3; i++)
    r.box(
      ink(i % 2 ? '#fff6d8' : WHITE),
      -5.2 + i * 0.03,
      0.782 + i * 0.006,
      3.55,
      0.26,
      0.006,
      0.34,
      { r: 0, ry: 0.15 * i },
    );
  pokeball(r, -4.55, 0.86, 3.6, 0.08, { seg: 10, top: '#3f8fd6' });
  r.box(ink('#e8483f'), -4.85, 0.78, 3.82, 0.16, 0.035, 0.24, { r: 0.012, ry: 0.5, m: 'gloss' });
  plant(r, 5.3, 3.7, { kind: 'palm', s: 1.05 });
  plant(r, 5.35, -3.0, { kind: 'broad', s: 0.9, solid: false });

  pool(r, 0, -1.6, 3.0, '#f4fff6', 0.08, 2.0);
  pool(r, -4.45, -3.2, 1.8, '#dff6ff', 0.1, 1.2);
  const pulse = r.own('glow:pulse');
  r.tick((t) => pulse.color.setScalar(0.7 + 0.3 * Math.sin(t * 2.1)));
  // company and things to use
  r.company(
    'Aide',
    'scientist',
    -2.7,
    -1.5,
    0.9,
    'The professor forgets lunch whenever a new Sloppydex entry comes in. So we eat his.',
  );
  r.company(
    'Aide',
    'scientist',
    4.5,
    2.7,
    -0.5,
    'Every Sloppymon you catch tells the Sloppydex a little more. Weaken them first: a tired Sloppymon holds still for the ball.',
  );
  r.use(
    'Look at the computer',
    -4.45,
    north + 0.6,
    'Professor Oak’s computer',
    'A letter, half written: “…and my grandson has gone off again without his map.”',
    { h: 2.0 },
  );
  r.use(
    'Look at the machine',
    -1.55,
    north + 0.52,
    'Research machine',
    'A Sloppy Ball turns slowly in the capsule, lit from below. The dials say that whatever is inside is asleep, and dreaming.',
    { h: 2.6 },
  );
  r.use(
    'Look at the Sloppy Balls',
    2.9,
    -2.35,
    'The professor’s table',
    'Three Sloppy Balls on their stands, all empty. The professor says their Sloppymon have gone out into Kanto to choose trainers of their own.',
    { h: 1.5 },
  );
  r.use(
    'Look at the books',
    3.6,
    north + 0.24,
    'Bookcases',
    'Shelf after shelf of field journals. One spine reads: “Ickatchu: on the refusal to stay in a ball.”',
    { h: 2.5 },
  );
  r.use(
    'Look at the tank',
    -5.3,
    -2.2,
    'Specimen tank',
    'Something green drifts in the tank. A label says DO NOT TAP. Underneath, in pencil: it taps back.',
    { h: 1.8 },
  );
  r.use(
    'Read the chart',
    0.55,
    north,
    'Chart',
    'How a Sloppymon grows: three shapes joined by arrows. Beside the last arrow the professor has pencilled a question mark.',
    { h: 3.7 },
  );

  return {
    obj: r.build(),
    npc: { x: 0.3, z: -2.9 },
    solids: r.solids,
    bounds: { minX: -5.5, maxX: 5.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
