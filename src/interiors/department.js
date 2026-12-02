// The Celadon Department Store: the square counter in the middle with the clerk inside it, the
// directory of the five floors, the lift, the escalator, a wall of televisions, drink machines.
import { Room, PI, TAU, arc, outline, roundRect, sheer } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import {
  plant,
  sofa,
  doormat,
  pool,
  pokeball,
  potion,
  wallBall,
  showcase,
  WHITE,
  DARK,
} from './props.js';
import { gondola } from './mart.js';
import { stairwell } from './homes.js';
import { vent } from './joinery.js';
import { skyline, parasol } from './rooftops.js';
import { doll } from './cottages.js';

const GREEN = '#45ad7c',
  DEEP = '#2f8560',
  MINT = '#bfe6cf',
  STEEL = '#d5dde4',
  IRON = '#5b6675';

// One drinks machine: a lit front of cans, a slot, a tray.
function vending(r, x, z, col, cans) {
  r.at(x, 0, z, 0, () => {
    r.slab(ink(col), 0, 0, 0, 1.0, 1.95, 0.7, { cr: 0.07, r: 0.04, m: 'gloss' });
    const a = ink('#f4fbff', 'raw', 1.3),
      b = ink('#cfeeff', 'raw', 1.1);
    r.wall(
      a,
      [
        [-0.4, 0.95],
        [0.22, 0.95],
        [0.22, 1.8],
        [-0.4, 1.8],
      ],
      0.352,
      { m: 'glow', cols: [b, b, a, a] },
    );
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        r.cyl(
          ink(cans[(i + j) % cans.length]),
          -0.32 + i * 0.155,
          1.02 + j * 0.27,
          0.37,
          0.05,
          0.16,
          { seg: 6, b: 0, m: 'gloss' },
        );
        r.wall(
          ink(j === 1 && i === 2 ? '#ff6a5c' : '#7dffb0', 'raw', 1.4),
          arc(-0.32 + i * 0.155, 0.985 + j * 0.27, 0.014, 0, TAU, 6),
          0.356,
          { m: 'glow' },
        );
      }
    r.box(ink(DARK), 0.34, 1.25, 0.34, 0.14, 0.4, 0.03, { r: 0.01 });
    r.panel(ink('#8dffb5', 'raw', 1.4), 0.34, 1.56, 0.1, 0.06, 0.357, { m: 'glow' });
    r.box(ink(DARK), 0, 0.3, 0.34, 0.7, 0.24, 0.03, { r: 0.012, stock: 'rubber' });
    r.box(ink('#9b9e98'), 0, 0.49, 0.362, 0.65, 0.032, 0.042, { r: 0.005, stock: 'brushed' });
    vent(r, -0.22, 0.16, 0.354, 0.4, 0.14);
    wallBall(r, 0, 0.72, 0.354, 0.1, { top: WHITE, bottom: WHITE, line: DARK });
    r.glow(ink('#dff3ff', 'raw'), -0.1, 1.38, 0.42, 0.8, { k: 0.16 });
    r.shadow(0, 0.04, 1.0, 0.7, { a: 0.3 });
    r.solid(0, 0, 1.0, 0.7);
  });
}
// The escalator to the floors above: steps between glass sides, rising to the right.
function escalator(r, x0, x1, north, h) {
  const z0 = north + 0.25,
    z1 = north + 1.35,
    n = 11,
    run = (x1 - x0 - 0.5) / n;
  r.box(ink(IRON), (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0 + 0.2, { r: 0.02 });
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.5 + (i + 0.5) * run,
      y = ((i + 1) / n) * h;
    r.box(
      ink(i % 2 ? '#8a94a3' : '#7b8594'),
      x,
      0.08,
      (z0 + z1) / 2,
      run + 0.01,
      y - 0.08,
      z1 - z0 - 0.16,
      { r: 0, stock: 'brushed' },
    );
    r.box(
      ink('#f7cf3d'),
      x - run / 2 + 0.03,
      y - 0.012,
      (z0 + z1) / 2,
      0.05,
      0.014,
      z1 - z0 - 0.16,
      { r: 0 },
    );
  }
  r.rect(ink('#8a94a3', 'up'), x0 + 0.1, (z0 + z1) / 2, 0.8, z1 - z0 - 0.16, 0.085);
  for (const z of [z0, z1]) {
    const pts = [
      [x0 - 0.2, 0.1],
      [x1, 0.1],
      [x1, h + 0.95],
      [x1 - 0.1, h + 0.95],
      [x0 + 0.5, 1.0],
      [x0 - 0.2, 1.0],
    ];
    r.wall(sheer(ink('#dff3ff'), 0.22), pts, z, { m: 'glass', concave: true });
    r.pipe(
      ink(DARK),
      [
        [x0 - 0.2, 1.02, z],
        [x0 + 0.5, 1.02, z],
        [x1 - 0.1, h + 0.97, z],
        [x1, h + 0.97, z],
      ],
      0.045,
      { seg: 8, tension: 0.08, stock: 'rubber' },
    );
  }
  // an arrow that points the way up
  r.wall(ink(GREEN, 'south'), arc(x0 + 0.2, 2.6, 0.3, 0, TAU, 20), north + 0.006, { m: 'gloss' });
  r.wall(
    ink(WHITE, 'south'),
    [
      [x0 + 0.02, 2.5],
      [x0 + 0.38, 2.5],
      [x0 + 0.2, 2.78],
    ],
    north + 0.008,
  );
  r.shadow((x0 + x1) / 2, (z0 + z1) / 2 + 0.2, x1 - x0, z1 - z0, { a: 0.3 });
  r.solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0 + 0.2);
}
// A television with a game running, for the wall of sets.
function screenTV(r, x, y, z, w, h, hue) {
  r.box(ink('#3d4450'), x, y - h / 2, z, w, h, 0.34, { r: 0.04, m: 'gloss' });
  const a = ink(hue, 'raw', 1.1),
    b = ink('#f4fbff', 'raw', 1.4);
  r.wall(
    a,
    [
      [x - w / 2 + 0.07, y - h / 2 + 0.07],
      [x + w / 2 - 0.07, y - h / 2 + 0.07],
      [x + w / 2 - 0.07, y + h / 2 - 0.07],
      [x - w / 2 + 0.07, y + h / 2 - 0.07],
    ],
    z + 0.172,
    { m: 'glow', cols: [a, a, b, b] },
  );
  r.wall(
    ink('#ffffff', 'raw', 1.6),
    arc(x - w * 0.16, y - h * 0.08, h * 0.13, 0, TAU, 10),
    z + 0.174,
    { m: 'glow' },
  );
  r.wall(
    ink('#ffe066', 'raw', 1.5),
    [
      [x + w * 0.08, y - h * 0.22],
      [x + w * 0.3, y - h * 0.22],
      [x + w * 0.3, y - h * 0.08],
      [x + w * 0.08, y - h * 0.08],
    ],
    z + 0.174,
    { m: 'glow' },
  );
}

/** The Celadon Department Store. */
export function department() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.1,
    wall: { upper: '#fff8e8', dado: MINT, rail: GREEN, base: DEEP, cap: '#fff8e8' },
    stripes: { col: '#f7e6c4', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#fcf5e3', '#f2e6ca'],
    grout: '#dccba4',
  });
  doormat(r, GREEN, { edge: '#fff8e8' });
  r.box(ink(GREEN, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  // a green path in the floor from the door round the counter
  r.rect(ink('#cfeedd', 'up'), 0, 2.3, 2.2, 5.2, FLOOR + 0.003);
  r.floor(
    ink('#cfeedd', 'up'),
    roundRect(6.6, 4.6, 0.6, 5, 0, -1.7).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );

  // the counter: a square ring with the way in at the back
  const cz = -1.7,
    ringOf = (e) =>
      outline(
        [
          -2.1 - e,
          cz + 1.3 + e,
          2.1 + e,
          cz + 1.3 + e,
          2.1 + e,
          cz - 1.3 - e,
          1.25 - e,
          cz - 1.3 - e,
          1.25 - e,
          cz + 0.45 - e,
          -1.25 + e,
          cz + 0.45 - e,
          -1.25 + e,
          cz - 1.3 - e,
          -2.1 - e,
          cz - 1.3 - e,
        ],
        [0.3, 0.3, 0.1, 0, 0.1, 0.1, 0, 0.1],
        4,
      );
  r.prism(ink(DEEP), ringOf(-0.05), 0, 0.1, { r: 0, concave: true });
  r.prism(ink(GREEN), ringOf(0), 0.08, 0.86, { r: 0, concave: true, m: 'gloss' });
  r.prism(ink(WHITE), ringOf(0.015), 0.58, 0.1, { r: 0.004, concave: true });
  r.prism(ink(WHITE), ringOf(0.06), 0.93, 0.08, {
    r: 0.03,
    bottom: true,
    concave: true,
    m: 'gloss',
  });
  wallBall(r, 0, 0.5, cz + 1.322, 0.26, { top: WHITE, bottom: WHITE, line: DEEP });
  r.shadow(0, cz, 4.3, 2.7, { a: 0.32 });
  r.solid(0, cz, 4.32, 2.72);
  // on it: a till, stones, discs, a doll, balls
  r.slab(ink('#e4e9ef'), 1.1, 1.01, cz + 0.9, 0.46, 0.18, 0.36, { cr: 0.05, r: 0.025, m: 'gloss' });
  r.panel(ink('#8dffb5', 'raw', 1.5), 1.1, 1.26, 0.2, 0.09, cz + 0.8, { m: 'glow' });
  r.box(ink('#e4e9ef'), 1.1, 1.18, cz + 0.77, 0.26, 0.16, 0.05, { r: 0.02, m: 'gloss' });
  ['#ff7a3d', '#59b8f5', '#ffe066', '#7fd08a', '#c9a6ff'].forEach((c, i) =>
    r.lathe(
      ink(c),
      -1.72,
      1.01,
      cz - 0.9 + i * 0.42,
      [
        [0, 0],
        [0.07, 0.03],
        [0.09, 0.1, 's'],
        [0.05, 0.19, 's'],
        [0, 0.22],
      ],
      { seg: 6, m: 'gloss' },
    ),
  );
  ['#e8483f', '#f2c14e', '#59b8f5', '#b56fc4'].forEach((c, i) => {
    r.cyl(ink(c), 1.72, 1.01, cz - 0.9 + i * 0.48, 0.12, 0.02, { seg: 14, b: 0, m: 'gloss' });
    r.cyl(ink(WHITE), 1.72, 1.03, cz - 0.9 + i * 0.48, 0.04, 0.004, { seg: 8, b: 0 });
  });
  [0, 1, 2].forEach((i) =>
    pokeball(r, -0.75 + i * 0.26, 1.105, cz + 0.95, 0.09, {
      seg: 10,
      top: ['#e8483f', '#3f8fd6', '#f2c230'][i],
    }),
  );
  ['#a98cf0', '#ff9a4a', '#ffd84a'].forEach((c, i) =>
    potion(r, 0.25 + i * 0.17, 1.01, cz + 0.95, c),
  );

  // along the far wall: the lift, the wall of televisions, the directory, drinks, the escalator
  r.box(ink(IRON, 'south'), -5.85, 0, north + 0.04, 1.7, 2.5, 0.08, { r: 0.02 });
  for (const s of [-1, 1])
    r.box(ink(STEEL, 'south'), -5.85 + s * 0.37, 0.04, north + 0.07, 0.7, 2.2, 0.06, {
      r: 0.012,
      m: 'gloss',
    });
  r.panel(ink('#2a3340', 'south'), -5.85, 2.36, 1.0, 0.16, north + 0.082);
  for (let i = 0; i < 5; i++)
    r.wall(
      ink(i === 0 ? '#ffd45c' : '#56708c', 'raw', i === 0 ? 1.6 : 0.8),
      arc(-6.21 + i * 0.18, 2.36, 0.045, 0, TAU, 8),
      north + 0.084,
      { m: 'glow' },
    );
  r.rect(ink(IRON, 'up'), -5.85, north + 0.5, 1.6, 0.7, FLOOR + 0.004);
  r.box(ink('#c58a52'), -3.35, 0, north + 0.3, 2.7, 0.5, 0.5, { r: 0.03 });
  [
    ['#59c8ff', -4.05, 0.9],
    ['#ff8fb0', -3.35, 0.9],
    ['#8dffb5', -2.65, 0.9],
    ['#ffd45c', -3.7, 1.52],
    ['#c9a6ff', -3.0, 1.52],
  ].forEach(([c, x, y]) => screenTV(r, x, y, north + 0.28, 0.66, 0.56, c));
  r.box(ink('#d9dce3'), -3.35, 0.5, north + 0.42, 0.4, 0.08, 0.24, { r: 0.02, m: 'gloss' });
  r.glow(ink('#dff3ff', 'raw'), -3.35, 1.2, north + 0.5, 1.6, { k: 0.12 });
  r.shadow(-3.35, north + 0.32, 2.7, 0.5, { a: 0.3 });
  r.solid(-3.35, north + 0.3, 2.7, 0.55);
  // the directory: five floors, five colours, a mark for what each sells
  r.box(ink(DEEP, 'south'), 0, 1.4, north + 0.03, 2.5, 2.7, 0.06, { r: 0.02 });
  r.panel(ink(WHITE, 'south'), 0, 2.75, 2.3, 2.5, north + 0.062);
  ['#f58aa8', '#59b8f5', '#f7cf3d', '#a98cf0', '#7fd08a'].forEach((c, i) => {
    const y = 3.75 - i * 0.48;
    r.panel(ink(c, 'south'), 0, y, 2.1, 0.4, north + 0.064);
    r.wall(ink(WHITE, 'south'), arc(-0.8, y, 0.14, 0, TAU, 12), north + 0.066);
    for (let j = 0; j <= 4 - i; j++)
      r.panel(
        ink(DARK, 'south'),
        -0.8,
        y - 0.09 + j * 0.045 - (4 - i) * 0.0,
        0.1 - (j % 2) * 0.03,
        0.02,
        north + 0.068,
      );
    r.panel(ink(WHITE, 'south'), 0.25, y + 0.07, 1.2, 0.06, north + 0.066);
    r.panel(ink(WHITE, 'south'), 0.05, y - 0.08, 0.8, 0.06, north + 0.066);
  });
  ['#e8483f', '#3f8fd6', '#f2b83a'].forEach((c, i) =>
    vending(
      r,
      2.35 + i * 1.08,
      north + 0.38,
      c,
      [
        ['#59b8f5', '#dff3ff'],
        ['#b9773f', '#ffb347'],
        ['#ffd84a', '#fff3a0'],
      ][i],
    ),
  );
  escalator(r, 4.75, hw - 0.02, north, 2.3);

  // shelves of goods either side, a table of dolls, benches by the door
  gondola(r, -4.9, 0.4, 2.9, 31, { trim: GREEN });
  gondola(r, 4.9, 0.4, 2.9, 44, { trim: GREEN });
  r.puck(ink(GREEN), -4.6, 0, 2.9, 0.8, 0.1, { r: 0.03 });
  r.puck(ink(WHITE), -4.6, 0.1, 2.9, 0.74, 0.55, { r: 0.04, m: 'gloss' });
  r.puck(ink('#f7cf3d'), -4.6, 0.65, 2.9, 0.78, 0.05, { r: 0.02, m: 'gloss' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      x = -4.6 + Math.sin(a) * 0.45,
      z = 2.9 + Math.cos(a) * 0.45,
      c = ink(i % 2 ? '#ffb3c8' : '#f7d038');
    r.ball(c, x, 0.83, z, 0.12, 0.13, 0.11, { seg: 8, rings: 5 });
    r.ball(c, x, 1.02, z, 0.11, 0.1, 0.1, { seg: 8, rings: 5 });
    for (const s of [-1, 1])
      r.lathe(
        c,
        x + s * 0.07,
        1.08,
        z,
        [
          [0.035, 0],
          [0, i % 2 ? 0.07 : 0.16],
        ],
        { seg: 5, rz: -s * 0.4 },
      );
  }
  r.blot(-4.6, 2.9, 0.86, { a: 0.3 });
  r.solid(-4.6, 2.9, 1.5, 1.5);
  sofa(r, 4.7, 2.9, 2.2, { back: 0, body: WHITE, cushion: GREEN, seats: 2 });
  plant(r, 6.3, 4.2, { kind: 'palm', s: 1.0, pot: WHITE });
  plant(r, -6.3, 4.4, { kind: 'broad', s: 1.0, pot: WHITE });
  plant(r, -6.35, -2.2, { kind: 'broad', s: 0.95, pot: WHITE, seed: 3 });
  pool(r, 0, 1.2, 3.0, '#fff6dc', 0.08, 1.8);
  // company and things to use
  r.company(
    'Shopper',
    'beauty',
    -2.9,
    1.9,
    0.4,
    'Five floors and a roof. I start at the top and let the escalator do the choosing.',
  );
  r.company(
    'Boy',
    'youngster',
    3.45,
    -3.75,
    PI,
    'The machine ate my coin and gave me nothing. I am telling the clerk. After one more try.',
  );
  r.company(
    'Old man',
    'gentleman',
    -3.3,
    -4.0,
    PI,
    'In my day one television was a marvel. Now a whole wall of them, and every one shows a game.',
  );
  r.use(
    'Read the directory',
    0,
    north,
    'Directory',
    '1F Service counter · 2F Trainer’s market · 3F Games · 4F Gifts and stones · 5F Medicines · Roof: drinks. The upper floors are being refitted; the clerk here sells the essentials.',
    { h: 4.2 },
  );
  r.use(
    'Use the drink machine',
    2.6,
    north + 0.38,
    'Drink machines',
    'Fresh Water, Soda Pop, Lemonade. A SOLD OUT lamp glows on all three.',
    { reach: 1.5, h: 2.4 },
  );
  r.use(
    'Watch the screens',
    -2.5,
    north + 0.3,
    'Televisions',
    'Five screens, five games. On one a tiny trainer walks into tall grass, and the picture flashes.',
    { reach: 1.5, h: 2.3 },
  );
  r.use(
    'Call the lift',
    -5.85,
    north,
    'Lift',
    'Stuck between floors. A note: “Please take the escalator. Sorry. — The management.”',
    { h: 2.9 },
  );
  r.stairs('Ride the escalator up', 5.4, -3.9, 2, [-6.1, -2.0], { reach: 1.4, h: 2.8 });
  r.use(
    'Look at the dolls',
    -4.6,
    2.9,
    'Sloppy Dolls',
    'Ickatchu and Clefairy, stitched smiles and all. The tag says they are good for distracting wild Sloppymon.',
    { h: 1.5 },
  );
  r.use(
    'Look at the stones',
    -1.72,
    cz,
    'Stones',
    'Fire, Water, Thunder, Leaf and Moon: five stones under glass, each waiting for the one Sloppymon it was meant for.',
    { reach: 1.5, h: 1.6 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -2.25 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}

const WALL = { upper: '#fff8e8', dado: MINT, rail: GREEN, base: DEEP, cap: '#fff8e8' };
// A gem on a little cushion, for the cases of the gift floor.
function stone(r, x, y, z, col) {
  r.puck(ink('#f6ead6'), x, y, z, 0.16, 0.04, { r: 0.015, seg: 12 });
  r.lathe(
    ink(col, 'raw', 1.15),
    x,
    y + 0.04,
    z,
    [
      [0, 0],
      [0.1, 0.07],
      [0.07, 0.17],
      [0, 0.24],
    ],
    { seg: 6, m: 'glow' },
  );
}
// The roof: tables under parasols, drink machines, and Celadon below.
function roof() {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    sky = '#a7bfca';
  shell(r, {
    w: hw * 2,
    north,
    h: 1.0,
    dadoH: 0.6,
    wall: { upper: '#efe7d3', dado: '#d9cfb8', rail: GREEN, base: '#b9ae95', cap: '#fff8e8' },
    void: sky,
    horizon: true,
    trimStock: 'paving',
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#e3dfd2', '#d6d1c2'],
    grout: '#bdb7a5',
  });
  skyline(r, north);
  // the way down: a little stair house in the corner
  r.box(ink('#efe7d3', 'south'), -6.0, 0, north + 1.0, 1.9, 2.5, 1.9, { r: 0.04 });
  r.box(ink(GREEN, 'south'), -6.0, 2.5, north + 1.0, 2.1, 0.14, 2.1, { r: 0.04 });
  r.panel(ink('#2b2330', 'raw'), -6, 1.05, 1, 2, north + 1.955, { m: 'glow', stock: 'blackout' });
  r.wall(ink(WHITE, 'south'), arc(-6.0, 2.28, 0.17, 0, TAU, 16), north + 1.956);
  r.wall(
    ink(DEEP, 'south'),
    [
      [-6.1, 2.31],
      [-5.9, 2.31],
      [-6.0, 2.19],
    ],
    north + 1.958,
  );
  r.shadow(-6.0, north + 1.1, 1.9, 1.9, { a: 0.3 });
  r.solid(-6.0, north + 1.0, 1.9, 1.9);
  r.stairs('Go downstairs', -6.0, north + 2.1, 3, [6.1, -2.0], { h: 2.9 });
  // drink machines, tables under parasols, tubs of flowers
  vending(r, -1.3, north + 0.42, '#e8483f', ['#59b8f5', '#f7cf3d', '#e8483f', '#7fd08a']);
  vending(r, 0.1, north + 0.42, '#3f8fd6', ['#f7cf3d', '#59b8f5', '#ff9fc4', '#59b8f5']);
  vending(r, 1.5, north + 0.42, '#f7cf3d', ['#e8483f', '#7fd08a', '#59b8f5', '#f7cf3d']);
  for (const [x, z, col] of [
    [-3.0, 0.2, '#e8483f'],
    [3.2, -0.6, '#3f8fd6'],
    [4.85, 2.55, '#cba052'],
  ]) {
    r.puck(ink(WHITE), x, 0.66, z, 0.62, 0.06, { r: 0.02, seg: 20, bottom: true });
    r.cyl(ink('#a0a6a4'), x, 0, z, 0.033, 2.42, { seg: 10, b: 0, stock: 'brushed' });
    r.puck(ink('#b9c2cc'), x, 0, z, 0.3, 0.05, { r: 0.02, seg: 14 });
    parasol(r, x, z, col);
    for (const a of [0.6, 2.2, 3.8, 5.3])
      r.puck(ink(WHITE), x + Math.cos(a) * 0.95, 0, z + Math.sin(a) * 0.95, 0.2, 0.42, {
        r: 0.04,
        seg: 12,
      });
    r.blot(x, z, 1.1, { a: 0.22 });
    r.solid(x, z, 0.9, 0.9);
  }
  for (const [x, z] of [
    [6.3, -4.3],
    [6.3, 1.2],
    [-6.3, 2.4],
  ])
    plant(r, x, z, { kind: 'flower', s: 1.1, pot: '#d9cfb8' });
  r.company(
    'Thirsty girl',
    'lass',
    2.6,
    -3.4,
    0.6,
    'I am sooo thirsty. Water is nice, but soda is nicer, and lemonade is nicest. …Mum says I may have one.',
  );
  r.company(
    'Sightseer',
    'gentleman',
    -4.3,
    3.0,
    -2.2,
    'You can see the Game Corner from up here, and who goes in by the back door. Fascinating.',
  );
  r.use(
    'Use the drink machine',
    0.1,
    north + 0.42,
    'Drink machine',
    'Fresh Water, Soda Pop, Lemonade. The lemonade button is worn down to the metal.',
    { reach: 1.5, h: 2.3 },
  );
  r.use(
    'Look over the parapet',
    4.6,
    north,
    'Celadon from above',
    'Roofs, the fountain, the Gym’s glass roof flashing in the sun. Far off, a windmill turns.',
    { reach: 1.7, h: 1.6 },
  );
  return {
    obj: r.build(),
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
/** The floors above the shop floor: 2 games and discs, 3 gifts, 4 the roof. */
export function storeFloor(n) {
  if (n === 4) return roof();
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.1,
    wall: WALL,
    stripes: { col: '#f7e6c4', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#fcf5e3', '#f2e6ca'],
    grout: '#dccba4',
  });
  r.box(ink(GREEN, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  // the way down in the west corner; the way up in the east
  stairwell(r, -hw, -5.2, north, -2.9, 5.0, WALL, -1, { down: true, to: n - 1 });
  r.stairs('Go downstairs', -6.1, -2.7, n - 1, [5.4, -3.1], { h: 2.6 });
  if (n === 2) {
    escalator(r, 4.75, hw - 0.02, north, 2.3);
    r.stairs('Ride the escalator up', 5.4, -3.9, 3, [-6.1, -2.0], { reach: 1.4, h: 2.8 });
    // the wall of games: five sets, a row of stools, two who will not be moved
    r.box(ink('#c58a52'), 0, 0, north + 0.3, 4.4, 0.5, 0.5, { r: 0.03 });
    [
      ['#59c8ff', -1.6],
      ['#ff8fb0', -0.8],
      ['#8dffb5', 0],
      ['#ffd45c', 0.8],
      ['#c9a6ff', 1.6],
    ].forEach(([c, x], i) => {
      screenTV(r, x, 0.92, north + 0.28, 0.72, 0.6, c);
      r.box(ink('#d9dce3'), x, 0.5, north + 0.46, 0.34, 0.07, 0.2, { r: 0.02, m: 'gloss' });
      r.puck(ink(i % 2 ? GREEN : '#e8483f'), x, 0, north + 1.25, 0.2, 0.42, { r: 0.04, seg: 12 });
      r.blot(x, north + 1.25, 0.22, { a: 0.22 });
    });
    r.glow(ink('#dff3ff', 'raw'), 0, 1.2, north + 0.5, 2.4, { k: 0.12, rz: 1.2 });
    r.shadow(0, north + 0.32, 4.4, 0.5, { a: 0.3 });
    r.solid(0, north + 0.75, 4.4, 1.5);
    // the counter of discs
    r.slab(ink(WHITE), -3.4, 0, 0.3, 3.0, 0.92, 0.9, { cr: 0.12, r: 0.03, m: 'gloss' });
    r.slab(ink(GREEN), -3.4, 0.4, 0.304, 3.02, 0.1, 0.91, { cr: 0.125, r: 0.004, m: 'gloss' });
    ['#f58aa8', '#59b8f5', '#f7cf3d', '#a98cf0', '#7fd08a', '#ff9a4a'].forEach((c, i) => {
      r.cyl(ink(c), -4.5 + i * 0.44, 0.93, 0.36, 0.15, 0.02, { seg: 16, b: 0.006, m: 'gloss' });
      r.cyl(ink(WHITE), -4.5 + i * 0.44, 0.951, 0.36, 0.04, 0.004, { seg: 10, b: 0 });
    });
    r.shadow(-3.4, 0.3, 3.0, 0.9, { a: 0.28 });
    r.solid(-3.4, 0.3, 3.0, 0.9);
    gondola(r, 3.3, 0.9, 2.9, 17, { trim: GREEN });
    gondola(r, 3.3, 3.0, 2.9, 23, { trim: GREEN });
    plant(r, 6.3, 3.9, { kind: 'broad', s: 1.0, pot: WHITE, band: GREEN });
    r.company(
      'Clerk',
      'clerk',
      -3.4,
      -0.55,
      0,
      'Technical Machines: one disc teaches one move, once. The lorry with this month’s discs is stuck behind a Snorlax.',
    );
    r.company(
      'Boy',
      'youngster',
      -0.8,
      north + 2.0,
      Math.PI,
      '…Shh. Last level. I have been on this stool since the shop opened.',
    );
    r.company(
      'Super Nerd',
      'supernerd',
      0.8,
      north + 2.0,
      Math.PI,
      'He thinks that is the last level. It is not. I am not going to tell him.',
    );
    r.use(
      'Watch the screens',
      0,
      north + 0.3,
      'Game corner',
      'Five games at once. On the middle one a small yellow mouse is surfing.',
      { reach: 2.2, h: 1.9 },
    );
    r.use(
      'Look at the discs',
      -3.4,
      0.3,
      'Technical Machines',
      'Six discs under glass, each a different colour. The labels are numbers, 01 to 06. No prices: “Ask.”',
      { reach: 1.5, h: 1.5 },
    );
  } else {
    stairwell(r, 5.2, hw, north, -2.9, 5.0, WALL, 1, { to: 4 });
    r.stairs('Go up to the roof', 6.1, -2.7, 4, [-4.6, -2.6], { h: 2.6 });
    // gifts: stones under glass, a pyramid of dolls, a counter
    [
      [-0.9, '#ff7a3d'],
      [0.3, '#4fb3ee'],
      [1.5, '#f7cf3d'],
      [2.7, '#6fcf7a'],
      [3.9, '#cfd6e6'],
    ].forEach(([x, col]) =>
      showcase(r, x, north + 0.9, { w: 0.8, d: 0.6 }, (y) => stone(r, x, y, north + 0.9, col)),
    );
    for (let row = 0; row < 3; row++) {
      const w = 2.6 - row * 0.8;
      r.slab(ink(row % 2 ? MINT : WHITE), -3.4, row * 0.42, 1.4, w, 0.42, 1.5 - row * 0.4, {
        cr: 0.1,
        r: 0.03,
      });
      for (let i = 0; i <= 2 - row; i++)
        doll(
          r,
          -3.4 + (i - (2 - row) / 2) * 0.8,
          (row + 1) * 0.42,
          1.4 + (2 - row) * 0.42,
          ['Ickatchu', 'clefairy', 'jigglypuff', 'seel'][(i + row) % 4],
          1.25,
          (i - 1) * 0.2,
        );
    }
    r.shadow(-3.4, 1.4, 2.6, 1.5, { a: 0.28 });
    r.solid(-3.4, 1.4, 2.6, 1.5);
    r.slab(ink(WHITE), 3.2, 0, 1.6, 3.0, 0.92, 0.9, { cr: 0.12, r: 0.03, m: 'gloss' });
    r.slab(ink('#f58aa8'), 3.2, 0.4, 1.604, 3.02, 0.1, 0.91, { cr: 0.125, r: 0.004, m: 'gloss' });
    r.shadow(3.2, 1.6, 3.0, 0.9, { a: 0.28 });
    r.solid(3.2, 1.6, 3.0, 0.9);
    plant(r, -6.3, 3.9, { kind: 'broad', s: 1.0, pot: WHITE, band: GREEN });
    r.company(
      'Clerk',
      'beauty',
      3.2,
      0.75,
      0,
      'Welcome to gifts. Dolls on your left, stones behind you. A doll makes a wild Sloppymon forget to chase you. A stone changes a Sloppymon for good, so do think first.',
    );
    r.company(
      'Grandfather',
      'gentleman',
      -1.2,
      1.7,
      1.6,
      'My granddaughter wants the pink one. Or the round pink one. There are, I find, two pink ones.',
    );
    r.use(
      'Look at the stones',
      1.5,
      north + 0.9,
      'Evolution stones',
      'Fire, Water, Thunder, Leaf, and one grey as the moon. Each sits on its own cushion, under its own lamp.',
      { reach: 1.9, h: 2.1 },
    );
    r.use(
      'Look at the dolls',
      -3.4,
      1.4,
      'Dolls',
      'A pyramid of Sloppy Dolls. Somebody has turned every Clefairy to face the stairs.',
      { reach: 1.9, h: 1.9 },
    );
  }
  return {
    obj: r.build(),
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
