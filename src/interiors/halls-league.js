// The five chambers of the Indigo League, one for each trainer the player must beat there:
// Lorelei's ice, Bruno's rock, Agatha's haunted purple, Lance's hall of dragons, and the
// Champion's room before the door of the Hall of Fame.
import * as T from 'three';
import { PI, TAU, arc, roundRect, dice } from './kit.js';
import { FLOOR, ink } from './shell.js';
import { hallShell, field, rings, path, bag, HW } from './hallkit.js';
import { masonry, rock } from './gymkit.js';
import { column, pokeball, floorBall, WHITE } from './props.js';
import { dragonair, brazier, banner, fameDoor, claw } from './league.js';
import { menhir } from './gym-pewter.js';
import { torch } from './gym-cinnabar.js';
import { candle } from './gym-fuchsia.js';
import { grave, wisp } from './tower.js';

const GOLD = '#e8c05a',
  CRIMSON = '#c4343c',
  // flames as paint: lighter than the ones that glow in the rooms
  COLD = ['#5f9cf5', '#a9d4ff', '#ffffff'],
  EERIE = ['#a47cf0', '#d9c2ff', '#ffffff'];

// The banner of one of the Four, larger than in the League's hall, in the middle of the wall.
function standard(r, x, col, sign, s = 1.25) {
  r.at(
    x,
    0,
    r.north,
    0,
    () => banner(r, 0, 0, col, sign, { y0: 1.2, y1: 3.0, cy: 2.1, w: 1.3 }),
    s,
  );
}

// A crystal of ice: a six-sided shaft with a point, its faces flat. It may lean.
function shard(r, x, z, h, w, o = {}) {
  const shaft = new T.CylinderGeometry(w * 0.78, w, h * 0.7, 6, 1).toNonIndexed(),
    tip = new T.ConeGeometry(w * 0.78, h * 0.3, 6).toNonIndexed();
  shaft.translate(0, h * 0.35, 0);
  tip.translate(0, h * 0.85, 0);
  for (const g of [shaft, tip]) {
    g.computeVertexNormals();
    r.geo(ink(g === tip ? o.tip || '#e6f3ff' : o.col || '#9cc9f5'), g, x, 0, z, {
      rz: o.lean || 0,
      ry: o.ry || 0,
    });
    g.dispose();
  }
}
// Several crystals grown together out of a drift of snow.
function ice(r, x, z, s, seed) {
  const rnd = dice(seed);
  shard(r, x, z, 2.9 * s, 0.42 * s, { ry: rnd() * 1.0, lean: (rnd() - 0.5) * 0.16 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + rnd() * 1.2,
      d = (0.42 + rnd() * 0.3) * s;
    shard(r, x + Math.cos(a) * d, z + Math.sin(a) * d * 0.7, (0.9 + rnd() * 1.3) * s, 0.26 * s, {
      ry: rnd() * 1.0,
      lean: -Math.cos(a) * (0.22 + rnd() * 0.2),
      col: i % 2 ? '#bcdcfa' : '#86bdef',
    });
  }
  drift(r, x, z, 1.25 * s, 0.9 * s);
  r.shadow(x, z, 1.5 * s, 1.1 * s, { a: 0.24 });
}
// A drift of snow.
function drift(r, x, z, rx, rz) {
  r.ball(ink('#ffffff'), x, 0, z, rx, rx * 0.24, rz, { seg: 14, rings: 6 });
}

/** Lorelei: a hall of ice. A frozen pond for a field, crystals and snow about it. */
export function loreleiHall(r) {
  const north = r.north,
    BLUE = '#59a9ee',
    y = FLOOR + 0.003;
  hallShell(r, {
    dadoH: 1.2,
    wall: {
      upper: '#e6f1ff',
      dado: '#a4cdf3',
      rail: '#ffffff',
      base: '#78b2e6',
      cap: '#ffffff',
      attic: '#d6e6fa',
    },
    tiles: { size: 1, cols: ['#e8f3ff', '#d6e8fb'], grout: '#b3d0ee' },
    light: '#eaf6ff',
  });
  // the walls are blocks of ice
  masonry(r, HW, north, 10, 1.3, 5.4, { col: '#ffffff', h: 0.82, w: 1.9, t: 0.03 });
  masonry(r, HW, north, 10, 5.56, 10.6, { col: '#f4fbff', h: 0.82, w: 1.9, t: 0.03 });
  // the pond: clear ice inside a bank of snow, scored by skates
  field(r, {
    fill: '#a6cff5',
    inner: '#b9dbf8',
    edge: '#ffffff',
    rim: 0.36,
    line: '#ffffff',
    plate: [BLUE, '#ffffff', '#bfe6ff'],
  });
  for (const [x, z, len, a] of [
    [-2.9, 1.2, 2.6, 0.5],
    [-3.4, -2.3, 1.9, -0.3],
    [2.6, 1.4, 2.2, -0.6],
    [3.4, -0.2, 1.7, 0.9],
    [1.2, -2.9, 2.4, 0.2],
    [-1.3, 2.0, 1.5, -0.2],
  ])
    r.at(x, 0, z, a, () => r.rect(ink('#e6f6ff', 'up'), 0, 0, len, 0.035, y + 0.0035));
  rings(r, 0, 0, 1.05, ['#ffffff', BLUE, '#eaf8ff']);
  for (let i = 0; i < 3; i++)
    r.at(0, 0, 0, i * (PI / 3), () => r.rect(ink(BLUE, 'up'), 0, 0, 0.1, 0.92, FLOOR + 0.0125));

  // crystals and drifts along the far wall and out on the wings
  ice(r, -8.3, -6.9, 1.5, 3);
  ice(r, -5.0, -7.2, 1.0, 5);
  ice(r, 5.0, -7.2, 1.05, 8);
  ice(r, 8.3, -6.9, 1.45, 11);
  ice(r, 8.6, -3.3, 0.85, 14);
  ice(r, -8.6, -3.3, 0.8, 17);
  ice(r, 6.6, -5.3, 0.55, 20);
  ice(r, -6.7, -5.4, 0.6, 23);
  for (const [x, z, rx, rz] of [
    [-2.6, -7.7, 1.5, 0.6],
    [2.6, -7.7, 1.6, 0.6],
    [-6.8, -7.8, 1.7, 0.5],
    [6.8, -7.8, 1.7, 0.5],
    [9.0, -5.2, 0.8, 1.2],
    [-9.0, -5.2, 0.8, 1.2],
    [9.1, -1.6, 0.6, 1.0],
  ])
    drift(r, x, z, rx, rz);
  for (const s of [-1, 1]) {
    brazier(r, s * 3.3, -6.6, { fire: COLD });
    standard(r, s * 4.2, '#8fc9f2', 'ice', 0.95);
  }
  standard(r, 0, BLUE, 'ice');
  rings(r, 0, -6.5, 1.0, [BLUE, '#ffffff', '#bfe6ff'], FLOOR + 0.004);
}

/** Bruno: a hall of rock. Packed sand for a field, boulders, standing stones and heavy bags. */
export function brunoHall(r) {
  const north = r.north,
    BROWN = '#b9773f',
    DARK = '#7a5c40';
  hallShell(r, {
    dadoH: 1.3,
    wall: {
      upper: '#dcc7a6',
      dado: '#a98562',
      rail: DARK,
      base: '#5f4630',
      cap: DARK,
      attic: '#d0b995',
    },
    tiles: { size: 1, cols: ['#dccaa9', '#d0bb95'], grout: '#a89270' },
    light: '#ffe9c4',
  });
  masonry(r, HW, north, 10, 1.4, 5.4, { col: '#bfa27c', h: 0.8, w: 1.8, t: 0.03 });
  masonry(r, HW, north, 10, 5.56, 10.6, { col: '#bfa27c', h: 0.8, w: 1.8, t: 0.03 });
  field(r, {
    fill: '#cdb284',
    inner: '#d8bf92',
    edge: DARK,
    line: '#fff3d9',
    plate: [DARK, '#f3e3c2', BROWN],
  });
  rings(r, 0, 0, 1.05, ['#fff3d9', DARK, '#f3e3c2']);
  // a fist, the sign of his banner
  r.floor(
    ink(BROWN, 'up'),
    roundRect(0.62, 0.5, 0.12, 3, 0, 0.06).map((p) => [p[0], p[1]]),
    FLOOR + 0.0125,
  );
  for (let i = 0; i < 4; i++)
    r.floor(ink(BROWN, 'up'), arc(-0.225 + i * 0.15, -0.22, 0.085, 0, TAU, 10), FLOOR + 0.0125);

  // standing stones along the wall, boulders heaped in the corners and on the wings
  [
    [-8.9, 4.4, 0.85, 2],
    [-6.6, 3.0, 0.7, 4],
    [6.6, 3.3, 0.72, 6],
    [8.9, 4.6, 0.86, 9],
  ].forEach(([x, h, w, seed]) =>
    menhir(r, x, north + 0.8, h, w, seed % 4 ? '#b59a78' : '#a88b68', seed * 5),
  );
  [
    [-7.7, -6.4, 1.5],
    [-5.6, -7.2, 1.0],
    [5.4, -7.1, 1.1],
    [7.7, -6.3, 1.6],
    [8.6, -3.4, 1.2],
    [8.9, -1.8, 0.7],
    [-8.6, -3.4, 1.15],
    [-8.9, -1.8, 0.7],
    [6.2, -5.0, 0.6],
    [-6.3, -5.1, 0.65],
  ].forEach(([x, z, s]) => rock(r, x, z, s, s > 1.3 ? '#a88b68' : '#b59a78'));
  // where he trains: heavy bags, and a bar of stone weights
  bag(r, -3.4, -7.0);
  bag(r, 3.4, -7.0);
  r.rod(ink('#4a4350'), [-1.0, 0.42, -5.9], [1.0, 0.42, -5.9], 0.035, { seg: 6 });
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++)
      r.cyl(
        ink(i ? '#8f8474' : '#a39a8c'),
        s * (0.62 + i * 0.16) - 0.07,
        0.42,
        -5.9,
        0.42 - i * 0.08,
        0.14,
        {
          rz: -PI / 2,
          seg: 14,
          b: 0.03,
        },
      );
  r.shadow(0, -5.9, 2.0, 0.8, { a: 0.26 });
  for (const x of [-7.7, -5.2, -1.7, 1.7, 5.2, 7.7]) torch(r, x, 2.4, north);
  standard(r, 0, BROWN, 'fist');
  rings(r, 0, -7.1, 0.9, [DARK, '#f3e3c2', BROWN], FLOOR + 0.004);
}

/** Agatha: a haunted hall. Graves in the mist, cold flames on the wall. */
export function agathaHall(r) {
  const north = r.north,
    VIOLET = '#8a5fc4',
    DEEP = '#4a3a7a';
  hallShell(r, {
    dadoH: 1.25,
    wall: {
      upper: '#c6b6e6',
      dado: '#7560ad',
      rail: DEEP,
      base: '#3a2d63',
      cap: DEEP,
      attic: '#b6a4da',
    },
    tiles: { size: 1, cols: ['#d8cdee', '#cabde6'], grout: '#a797d0' },
    light: '#e9dcff',
    shade: 0.3,
  });
  masonry(r, HW, north, 10, 1.35, 5.4, { col: '#b3a1d8', h: 0.6, w: 1.3 });
  masonry(r, HW, north, 10, 5.56, 10.6, { col: '#a593cc', h: 0.6, w: 1.3 });
  field(r, {
    fill: '#b3a2dc',
    inner: '#c0b1e5',
    edge: DEEP,
    line: '#f3eaff',
    plate: [DEEP, '#f3eaff', VIOLET],
  });
  rings(r, 0, 0, 1.05, ['#f3eaff', DEEP, '#e6dcf8']);
  // an eye, the sign of her banner
  r.floor(ink(VIOLET, 'up'), arc(0, 0, 0.6, 0, TAU, 24, 0.34), FLOOR + 0.0125);
  r.floor(ink('#f3eaff', 'up'), arc(0, 0, 0.2, 0, TAU, 14), FLOOR + 0.0135);
  r.floor(ink(DEEP, 'up'), arc(0, 0, 0.09, 0, TAU, 10), FLOOR + 0.0145);

  // graves in two rows behind the field and a few on the wings; candles among them
  let n = 0;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) grave(r, s * (2.7 + i * 1.45), -5.55, n++);
    for (let i = 0; i < 4; i++) grave(r, s * (3.4 + i * 1.45), -7.0, n++);
    grave(r, s * 7.0, -3.6, n++);
    grave(r, s * 8.6, -2.4, n++);
    candle(r, s * 1.6, -5.7);
    candle(r, s * 9.1, -6.2);
    candle(r, s * 8.1, -4.0);
  }
  // cold flames along the wall, and mist over the floor
  for (const x of [-8.3, -5.6, -2.9, 2.9, 5.6, 8.3]) wisp(r, x, 2.35, north, { fire: EERIE });
  for (const [x, z, rx, rz] of [
    [-6.2, -6.3, 3.4, 1.0],
    [5.4, -6.2, 3.6, 1.1],
    [0.4, -7.0, 2.6, 0.8],
    [8.0, -3.0, 1.8, 1.5],
    [-8.0, -3.0, 1.8, 1.5],
    [-2.0, -4.9, 2.6, 0.5],
    [3.0, -4.8, 2.4, 0.5],
  ])
    r.glow(ink('#efe6ff', 'raw'), x, FLOOR + 0.03, z, rx, { face: 'up', k: 0.36, rz });
  standard(r, 0, VIOLET, 'ghost');
  rings(r, 0, -6.6, 0.9, [DEEP, '#f3eaff', VIOLET], FLOOR + 0.004);
}

/** Lance: the hall of dragons. A crimson field between columns and Dragonair in blue stone. */
export function lanceHall(r) {
  const north = r.north,
    INDIGO = '#5a5fb4',
    DEEP = '#3d4390',
    y = FLOOR + 0.003;
  hallShell(r, {
    dadoH: 1.25,
    wall: { upper: '#a9a6e6', dado: INDIGO, rail: GOLD, base: DEEP, cap: GOLD, attic: '#9c98dd' },
    stripes: { col: '#9c98dd', step: 1.0, width: 0.5 },
    tiles: { size: 1, cols: ['#ecebfa', '#d9d6f1'], grout: '#b6b2e0' },
    light: '#fff0c4',
  });
  field(r, {
    fill: '#b02f38',
    inner: '#be3a43',
    edge: GOLD,
    rim: 0.26,
    line: GOLD,
    plate: [GOLD, '#fff0c4', CRIMSON],
  });
  rings(r, 0, 0, 1.05, [GOLD, '#8f2530', GOLD, CRIMSON]);
  // three claws, the sign of his banner
  for (let i = -1; i <= 1; i++)
    r.floor(
      ink(GOLD, 'up'),
      claw(i * 0.24, 0, 1.25).map(([u, v]) => [u, -v]),
      FLOOR + 0.0135,
      { concave: true },
    );
  // the carpet runs on to the wall
  path(r, 2.5, north, -3.7, GOLD, CRIMSON, 0.13);
  rings(r, 0, -6.6, 0.95, [GOLD, CRIMSON, '#e0606a'], y + 0.004);

  // Dragonair either side, columns before the wall and out on the wings, blue fire
  dragonair(r, -2.9, -7.0, 0.3);
  dragonair(r, 2.9, -7.0, -0.3);
  dragonair(r, -7.4, -6.9, 0.45);
  dragonair(r, 7.4, -6.9, -0.45);
  for (const s of [-1, 1]) {
    column(r, s * 5.1, -5.6, 5.3, { col: '#f4f2fc', trim: GOLD, r: 0.36 });
    column(r, s * 9.0, -5.6, 5.3, { col: '#f4f2fc', trim: GOLD, r: 0.36 });
    column(r, s * 9.0, -2.2, 5.3, { col: '#f4f2fc', trim: GOLD, r: 0.36 });
    brazier(r, s * 1.6, -7.5, { fire: COLD });
    brazier(r, s * 6.9, -4.6, { fire: COLD });
    standard(r, s * 5.1, DEEP, 'dragon', 1.0);
  }
  standard(r, 0, CRIMSON, 'dragon', 1.35);
}

/** The Champion: white marble and gold before the great door, the banners of the Four above. */
export function championHall(r) {
  const north = r.north,
    BLUE = '#4f7fe0',
    y = FLOOR + 0.003;
  hallShell(r, {
    dadoH: 1.25,
    wall: {
      upper: '#f6f3fd',
      dado: '#d9d3f0',
      rail: GOLD,
      base: '#a9a2d6',
      cap: GOLD,
      attic: '#ebe7f8',
    },
    stripes: { col: '#ece8f9', step: 1.2, width: 0.6 },
    tiles: { size: 1, cols: ['#fbfaff', '#e9e7f6'], grout: '#cbc7e6' },
    light: '#fff6dc',
  });
  // the field: the challenger's half in blue, the Champion's in red, a ball between them
  const f = field(r, {
    fill: '#e4e0f4',
    edge: GOLD,
    rim: 0.26,
    line: GOLD,
    plate: [GOLD, WHITE, BLUE],
  });
  for (const s of [-1, 1])
    r.floor(
      ink(s < 0 ? '#cfdcf9' : '#f9d6d6', 'up'),
      [
        [s * 0.05, f.cz - f.d / 2 + 0.42],
        [s * (f.w / 2 - 0.9), f.cz - f.d / 2 + 0.42],
        [s * (f.w / 2 - 0.42), f.cz - f.d / 2 + 0.9],
        [s * (f.w / 2 - 0.42), f.cz + f.d / 2 - 0.9],
        [s * (f.w / 2 - 0.9), f.cz + f.d / 2 - 0.42],
        [s * 0.05, f.cz + f.d / 2 - 0.42],
      ],
      y + 0.0015,
    );
  floorBall(r, 0, 0, 1.15, { y: FLOOR + 0.008 });

  // the carpet to the door of the Hall of Fame
  path(r, 2.6, north, -3.7, GOLD, CRIMSON, 0.13);
  for (let i = 0; i < 3; i++)
    r.floor(
      ink('#e0606a', 'up'),
      [
        [0, -4.5 - i * 1.2],
        [0.5, -5.0 - i * 1.2],
        [0, -5.5 - i * 1.2],
        [-0.5, -5.0 - i * 1.2],
      ],
      y + 0.003,
    );
  fameDoor(r, north, 2.5, 2.75);
  for (const s of [-1, 1]) {
    column(r, s * 2.3, -7.45, 5.3, { col: '#fbfaff', trim: GOLD, r: 0.34 });
    column(r, s * 5.6, -5.9, 5.3, { col: '#fbfaff', trim: GOLD, r: 0.36 });
    column(r, s * 9.0, -5.9, 5.3, { col: '#fbfaff', trim: GOLD, r: 0.36 });
    column(r, s * 9.0, -2.4, 5.3, { col: '#fbfaff', trim: GOLD, r: 0.36 });
    brazier(r, s * 3.5, -6.6, { fire: ['#ffb347', '#ffd98a', '#fff6dc'], halo: '#ffd98a' });
    // a great ball on a plinth of marble
    r.slab(ink('#d9d3f0'), s * 7.4, 0, -4.5, 0.9, 0.16, 0.9, { cr: 0.1, r: 0.03 });
    r.slab(ink('#fbfaff'), s * 7.4, 0.14, -4.5, 0.74, 0.8, 0.74, { cr: 0.1, r: 0.04 });
    r.slab(ink(GOLD), s * 7.4, 0.94, -4.5, 0.84, 0.07, 0.84, { cr: 0.1, r: 0.03, bottom: true });
    pokeball(r, s * 7.4, 1.4, -4.5, 0.4, { seg: 16 });
    r.shadow(s * 7.4, -4.5, 0.9, 0.9, { a: 0.3 });
  }
  standard(r, -4.0, '#59a9ee', 'ice', 0.95);
  standard(r, -7.2, '#b9773f', 'fist', 0.95);
  standard(r, 4.0, '#8a5fc4', 'ghost', 0.95);
  standard(r, 7.2, CRIMSON, 'dragon', 0.95);
}
