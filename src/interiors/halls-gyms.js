// The battle halls of the eight gyms: each gym's own room, opened out into a battlefield. The
// walls, the colours, the badge and the pieces of its trial are those of the room; they stand
// round a clear court, along the far wall and out on the wings.
import { PI, TAU, arc, roundRect, dice } from './kit.js';
import { FLOOR, ink } from './shell.js';
import { hallShell, field, rings, path, HW } from './hallkit.js';
import { statue, badge, masonry, rock } from './gymkit.js';
import { plant, windowN, bookcase, WHITE } from './props.js';
import { spots } from '../stage.js';
import { gravel, lantern as stoneLantern, menhir } from './gym-pewter.js';
import { startBlock, ladder, highChair, star } from './gym-cerulean.js';
import { bin, hazard, fence, pylon, generator, bolt } from './gym-vermilion.js';
import { flower, bed, tree, hedge, bench } from './gym-celadon.js';
import { glass, lantern as paperLantern, candle, dummy } from './gym-fuchsia.js';
import { wall as cellWall, pad, crystal } from './gym-saffron.js';
import { quiz, barrier, lava, torch } from './gym-cinnabar.js';
import { arrow, stop, persian, banner, pillar } from './gym-viridian.js';

const BADGE_Y = 2.3;
// The two statues of a gym, either side of the badge.
function statues(r, x, o) {
  for (const s of [-1, 1]) statue(r, s * x, r.north + 0.75, o);
}

/** Pewter Gym, Brock: the rock garden. Raked gravel and standing stones round a court of earth. */
export function pewterHall(r) {
  const north = r.north;
  hallShell(r, {
    dadoH: 1.3,
    wall: { upper: '#d9c9a8', dado: '#b5a488', rail: '#8a7860', base: '#7a6a55', cap: '#8a7860' },
    tiles: { size: 1, cols: ['#d9cdb4', '#cfc1a5'], grout: '#b3a488' },
  });
  masonry(r, HW, north, 10, 1.4, 5.4, { col: '#b8a685', h: 0.6, w: 1.4 });
  masonry(r, HW, north, 10, 5.56, 10.6, { col: '#b8a685', h: 0.6, w: 1.4 });
  field(r, {
    fill: '#c2ac83',
    inner: '#cdb890',
    edge: '#8a7860',
    line: '#f6efdc',
    plate: ['#8a7860', '#eadfc6', '#b5a488'],
  });
  rings(r, 0, 0, 1.05, ['#f6efdc', '#8a7860', '#eadfc6', '#b5a488']);

  // the garden behind the court and out on the wings
  gravel(r, -5.9, -6.15, 6.4, 3.3, [
    [-7.6, -6.2, 1.3],
    [-5.3, -5.85, 0.85],
    [-3.9, -6.5, 0.7],
  ]);
  gravel(r, 5.9, -6.15, 6.4, 3.3, [
    [4.0, -6.5, 0.75],
    [5.7, -5.8, 0.95],
    [7.7, -6.2, 1.35],
  ]);
  gravel(r, 7.95, -1.9, 3.1, 4.0, [
    [8.0, -2.6, 0.9],
    [7.9, -1.0, 0.5],
  ]);
  gravel(r, -7.95, -1.9, 3.1, 4.0, [
    [-8.0, -2.6, 0.85],
    [-7.9, -1.0, 0.55],
  ]);
  const stones = [
    [-8.8, 4.3, 0.8, 1],
    [-7.1, 3.2, 0.66, 2],
    [-5.5, 5.0, 0.86, 3],
    [-3.9, 2.9, 0.62, 4],
    [3.9, 3.1, 0.64, 5],
    [5.5, 4.8, 0.84, 6],
    [7.1, 3.4, 0.68, 7],
    [8.8, 4.4, 0.8, 8],
  ];
  for (const [x, h, w, seed] of stones)
    menhir(r, x, north + 0.75, h, w, seed % 2 ? '#a39a8c' : '#b3a999', seed * 7);
  for (const s of [-1, 1]) {
    stoneLantern(r, s * 5.7, -4.15);
    rock(r, s * 9.0, -4.5, 0.8, '#9a9082');
  }
  statues(r, 2.0, { stone: '#c2b9aa', pale: '#ddd5c6', base: '#8f8474' });
  // the path to the wall, and the Boulder Badge
  path(r, 2.2, north, -3.7, '#c2ac83', '#c2ac83');
  rings(r, 0, -6.6, 1.0, ['#8a7860', '#eadfc6', '#b5a488'], FLOOR + 0.004);
  badge(r, 'boulder', 0, BADGE_Y, north, 0.72, { rim: '#eadfc6', field: '#75675a' });
}

/** Cerulean Gym, Misty: the pool. The field is a float in the middle of the water. */
export function ceruleanHall(r) {
  const north = r.north,
    BLUE = '#2f9fd6',
    DEEP = '#1f7fb5',
    AQUA = '#7fd3ee',
    px = 8.5,
    pz = -5.0,
    wy = FLOOR - 0.3,
    fw = 10.3,
    fd = 6.5,
    fz = -0.65;
  hallShell(r, {
    dadoH: 1.3,
    wall: { upper: '#effaff', dado: AQUA, rail: BLUE, base: DEEP, cap: BLUE },
    tiles: {
      size: 0.5,
      cols: ['#f6fcff', '#e0f3fb'],
      grout: '#bfe0ee',
      gap: 0.016,
      skip: (x, z) => Math.abs(x) < px && z > pz,
    },
    pool: 0,
  });
  for (let i = 0; i < 38; i++)
    r.wall(
      ink(i % 2 ? '#bfe9f8' : '#9cdcf2', 'south'),
      arc(-9.25 + i * 0.5, 1.4, 0.36, 0, PI, 8),
      north + 0.004 + (i % 2) * 0.002,
    );
  // the water, the lines on the bed of the pool, and the light that plays on it
  r.rect(ink('#3fb6ea', 'up'), 0, (pz + 10) / 2, px * 2, 10 - pz, wy);
  for (const x of [-7.4, -6.2, 6.2, 7.4])
    r.rect(ink('#2a9bd6', 'up'), x, (pz + 10) / 2, 0.14, 10 - pz - 0.8, wy + 0.001);
  r.glow(ink('#bff0ff', 'raw'), 0, wy + 0.02, fz, 9.5, { face: 'up', k: 0.2, rz: 6.5 });
  for (let k = 0; k < 16; k++) {
    const s = k % 2 ? 1 : -1,
      gx = s * (5.7 + ((k * 0.61803) % 1) * 2.4),
      gz = -4.4 + ((k * 0.3819 + 0.2) % 1) * 7.4;
    r.glow(ink('#eafcff', 'raw'), gx, wy + 0.02, gz, 0.55 + (k % 3) * 0.16, {
      face: 'up',
      k: 0.24,
      rz: 0.2 + (k % 2) * 0.07,
    });
  }
  for (let k = 0; k < 5; k++)
    r.glow(ink('#eafcff', 'raw'), -3.6 + k * 1.9, wy + 0.02, 3.3 + (k % 2) * 0.7, 0.7, {
      face: 'up',
      k: 0.22,
      rz: 0.2,
    });
  // the walls of the pool above the water, and its white rim
  r.wall(
    ink('#a9e3f5', 'south'),
    [
      [-px, wy - 0.4],
      [px, wy - 0.4],
      [px, FLOOR],
      [-px, FLOOR],
    ],
    pz,
  );
  for (const s of [-1, 1]) {
    r.side(
      ink('#9cdcf0', s < 0 ? 'west' : 'east'),
      [
        [pz, wy - 0.4],
        [10, wy - 0.4],
        [10, FLOOR],
        [pz, FLOOR],
      ],
      s * px,
      -s,
    );
    r.box(ink(WHITE), s * (px + 0.1), FLOOR - 0.04, (pz + 10) / 2, 0.26, 0.08, 10 - pz, {
      r: 0.03,
    });
  }
  r.box(ink(WHITE), 0, FLOOR - 0.04, pz - 0.1, px * 2 + 0.46, 0.08, 0.26, { r: 0.03 });

  // the float: white, belted in red, with the court on its deck
  r.mark('floor', {
    shape: 'box',
    a: 0.34,
    x: 0,
    y: 0,
    z: fz,
    hu: fw / 2,
    hv: fd / 2,
    r: 0.7,
    fade: 0.8,
    res: 0.8,
    top: wy + 0.01,
  });
  r.prism(ink('#f4fbff'), roundRect(fw, fd, 0.7, 6, 0, fz), wy - 0.05, FLOOR - wy + 0.05, {
    r: 0.05,
  });
  r.prism(ink('#e8483f'), roundRect(fw + 0.08, fd + 0.08, 0.74, 6, 0, fz), wy + 0.05, 0.11, {
    r: 0.03,
  });
  field(r, {
    w: fw - 0.5,
    d: fd - 0.5,
    cz: fz,
    cr: 0.5,
    fill: '#a9e0f6',
    inner: '#c3ebfa',
    line: WHITE,
    inset: 0.22,
    plate: [BLUE, '#eaf8ff', AQUA],
  });
  rings(r, 0, 0, 1.05, [WHITE, BLUE, '#eaf8ff', AQUA]);
  // lane ropes either side of it, a ring and two balls adrift
  for (const s of [-1, 1]) {
    const lx = s * 6.8;
    r.rod(ink('#f4f8fb'), [lx, wy + 0.03, pz + 0.1], [lx, wy + 0.03, 6.4], 0.012, {
      seg: 4,
      cap: false,
    });
    for (let k = 0; k < 19; k++)
      r.ball(ink(k % 2 ? '#e8483f' : WHITE), lx, wy + 0.04, pz + 0.4 + k * 0.6, 0.07, 0.06, 0.11, {
        seg: 6,
        rings: 4,
      });
  }
  r.lathe(
    ink('#e8483f'),
    7.7,
    wy + 0.03,
    -2.4,
    [
      [0.2, 0, 's'],
      [0.3, -0.07, 's'],
      [0.4, 0, 's'],
      [0.3, 0.07, 's'],
      [0.2, 0, 's'],
    ],
    { seg: 16 },
  );
  r.lathe(
    ink(WHITE),
    7.7,
    wy + 0.03,
    -2.4,
    [
      [0.2, 0, 's'],
      [0.3, -0.07, 's'],
      [0.4, 0, 's'],
      [0.3, 0.075, 's'],
      [0.2, 0, 's'],
    ],
    { seg: 4, a0: 0.2, a1: 0.9 },
  );
  [
    ['#ffd84a', 6.0, -3.9, 0.3],
    ['#ff8fb0', -6.0, -3.6, 0.26],
    ['#ffd84a', -7.7, -1.6, 0.22],
  ].forEach(([c, x, z, s]) => {
    r.ball(ink(c), x, wy + s * 0.6, z, s, s, s, { seg: 14, rings: 8 });
    r.lathe(
      ink(WHITE),
      x,
      wy + s * 0.6,
      z,
      [
        [1, -0.25, 's'],
        [1.005, 0, 's'],
        [1, 0.25, 's'],
      ],
      { seg: 14, sx: s, sy: s, sz: s },
    );
  });

  // the far deck: starting blocks along the water, the springboard, the lifeguard's chair
  [-6.4, -4.8, -3.2, -1.6, 1.6, 3.2, 4.8].forEach((x, i) => startBlock(r, x, pz - 0.6, i + 1));
  r.box(ink(WHITE), 6.7, 0, pz - 0.9, 0.8, 0.62, 1.0, { r: 0.04 });
  r.box(ink('#4fb3ee'), 6.7, 0.62, pz + 0.05, 0.6, 0.07, 3.0, { r: 0.03, rx: 0.04 });
  for (const s of [-1, 1])
    r.pipe(
      ink('#d5dde4'),
      [
        [6.7 + s * 0.34, 0.6, pz - 0.5],
        [6.7 + s * 0.34, 1.3, pz - 0.6],
        [6.7 + s * 0.34, 1.35, pz - 1.3],
        [6.7 + s * 0.34, 0.6, pz - 1.4],
      ],
      0.022,
      { seg: 5 },
    );
  r.shadow(6.7, pz - 0.9, 0.8, 1.0, { a: 0.26 });
  ladder(r, px, -3.3, 1);
  ladder(r, -px, -3.3, -1);
  highChair(r, 3.9, -7.2);
  r.box(ink(WHITE), -4.6, 0, -7.75, 1.7, 0.9, 0.4, { r: 0.04 });
  for (let i = 0; i < 5; i++)
    r.slab(
      ink(['#ffd84a', '#ff8fb0', '#7fd3ee', WHITE, '#ffd84a'][i]),
      -5.24 + i * 0.32,
      0.9,
      -7.75,
      0.29,
      0.1 + (i % 2) * 0.05,
      0.34,
      { cr: 0.04, r: 0.03, seg: 2 },
    );
  r.shadow(-4.6, -7.7, 1.7, 0.4, { a: 0.26 });
  for (let i = 0; i < 4; i++)
    r.slab(ink(i % 2 ? '#ffd84a' : '#4fb3ee'), -6.7, 0.02 + i * 0.06, -6.9, 0.5, 0.06, 0.7, {
      cr: 0.1,
      r: 0.02,
      ry: i * 0.08,
    });
  r.shadow(-6.7, -6.9, 0.5, 0.7, { a: 0.22 });
  for (const [x, z, s] of [
    [-9.0, -7.5, 1.25],
    [9.0, -7.5, 1.25],
    [6.2, -7.6, 1.0],
  ])
    plant(r, x, z, { kind: 'palm', s, pot: WHITE });
  statues(r, 2.0, { stone: '#cfe3ee', pale: '#eaf6fb', base: '#7fb6cf' });
  rings(r, 0, -6.6, 1.0, [BLUE, '#eaf8ff', AQUA], FLOOR + 0.004);
  badge(r, 'cascade', 0, BADGE_Y, north, 0.72, { rim: BLUE, field: '#f4fbff', glow: '#dff6ff' });
  for (const s of [-1, 1]) {
    star(r, s * 4.6, 2.6, north + 0.01, 0.6, '#e6c07a', '#e8483f');
    star(r, s * 6.5, 2.0, north + 0.01, 0.38, '#e6c07a', '#e8483f');
  }
}

// Lightning from one pylon's head to the other's: a broad yellow stroke with a white core.
function spark(r, x0, x1, y, z, seed) {
  const rnd = dice(seed),
    n = 11,
    pts = [[x0, y, z]];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    pts.push([
      x0 + (x1 - x0) * t,
      y - Math.sin(t * PI) * 0.12 + (rnd() - 0.5) * 0.36,
      z + (rnd() - 0.5) * 0.3,
    ]);
  }
  pts.push([x1, y, z]);
  for (let i = 0; i < n; i++) {
    const a = pts[i],
      b = pts[i + 1];
    r.rod(ink('#ffd84a', 'raw', 1.3), a, b, 0.075, { seg: 6, m: 'glow' });
    r.rod(ink('#fffbe0', 'raw', 2), [a[0], a[1], a[2] + 0.07], [b[0], b[1], b[2] + 0.07], 0.03, {
      seg: 5,
      m: 'glow',
    });
    if (i % 3 === 1)
      r.rod(
        ink('#ffd84a', 'raw', 1.3),
        b,
        [b[0] + (rnd() - 0.5) * 0.7, b[1] - 0.3 - rnd() * 0.4, b[2] + (rnd() - 0.5) * 0.2],
        0.045,
        { seg: 5, m: 'glow', rt: 0.006 },
      );
  }
}

/** Vermilion Gym, Lt. Surge: a plate of steel before the electric gate and the generators. */
export function vermilionHall(r) {
  const north = r.north,
    YELLOW = '#f7cf3d',
    gate = -5.5,
    y = FLOOR + 0.004;
  hallShell(r, {
    dadoH: 1.2,
    wall: { upper: '#fbf7e4', dado: '#8fb087', rail: YELLOW, base: '#5f7a5a', cap: YELLOW },
    stripes: { col: '#f3ecc6', step: 1.0, width: 0.5 },
    tiles: { size: 1, cols: ['#f6efcb', '#ece2b4'], grout: '#cfc28a' },
  });
  field(r, {
    fill: '#c5ccd5',
    inner: '#d5dbe2',
    edge: '#8e99a6',
    line: YELLOW,
    plate: ['#2c313b', YELLOW, '#8e99a6'],
  });
  hazard(r, -4.4, 4.4, -4.36, -4.16, y);
  hazard(r, -4.4, 4.4, 2.96, 3.16, y);
  hazard(r, -5.46, -5.26, -3.3, 2.1, y);
  hazard(r, 5.26, 5.46, -3.3, 2.1, y);
  rings(r, 0, 0, 1.05, ['#2c313b', YELLOW, '#8e99a6']);
  r.floor(
    ink('#2c313b', 'up'),
    bolt(0, 0, 0.42).map((p) => [p[0], -p[1]]),
    FLOOR + 0.013,
    { concave: true },
  );

  // the gate: two pylons with lightning between their heads, and a fence to either wall
  hazard(r, -2.5, 2.5, gate - 0.2, gate + 0.2, FLOOR + 0.006);
  fence(r, -HW, -3.35, gate);
  fence(r, HW, 3.35, gate);
  pylon(r, -3.0, gate);
  pylon(r, 3.0, gate);
  spark(r, -2.82, 2.82, 2.7, gate, 3);
  // behind it the generators, with their cables, and Surge's plate under the Thunder Badge
  r.rect(ink('#8e99a6', 'up'), 0, -6.95, 5.2, 2.3, FLOOR + 0.003);
  rings(r, 0, -6.9, 0.95, ['#2c313b', YELLOW, '#8e99a6'], FLOOR + 0.005);
  for (const s of [-1, 1]) {
    generator(r, s * 4.4, -7.0);
    generator(r, s * 7.4, -6.9);
    r.pipe(
      ink('#3d4450'),
      [
        [s * 3.3, 0.06, gate - 0.3],
        [s * 3.5, 0.06, gate - 0.8],
        [s * 3.9, 0.08, gate - 1.0],
      ],
      0.045,
      { seg: 5 },
    );
    // the bins, in rows out on the wings
    for (const [x, z] of [
      [6.4, -4.2],
      [7.8, -4.2],
      [9.1, -4.2],
      [6.4, -2.7],
      [7.8, -2.7],
      [9.1, -2.7],
    ])
      bin(r, s * x, z, s > 0 && x === 7.8 && z === -2.7);
    r.wall(ink(YELLOW, 'south'), bolt(s * 2.3, 3.0, 0.7), north + 0.006, { concave: true });
    r.wall(
      ink(YELLOW, 'south'),
      [
        [s * 6.0 - 0.4, 1.6],
        [s * 6.0 + 0.4, 1.6],
        [s * 6.0, 2.3],
      ],
      north + 0.006,
    );
    r.wall(ink('#2c313b', 'south'), bolt(s * 6.0, 1.84, 0.19), north + 0.008, { concave: true });
  }
  statues(r, 1.75, { stone: '#c9d1da', pale: '#e4e9ee', base: '#8e99a6' });
  badge(r, 'thunder', 0, BADGE_Y, north, 0.72, {
    rim: '#5b6675',
    field: '#fffbe6',
    glow: '#fff3a0',
  });
}

/** Celadon Gym, Erika: the garden under glass. A lawn among flower beds and clipped trees. */
export function celadonHall(r) {
  const north = r.north,
    STONE = '#f4ead4',
    y = FLOOR + 0.003;
  hallShell(r, {
    dadoH: 0.9,
    wall: { upper: '#f3fbee', dado: '#bfe6b4', rail: WHITE, base: '#7dbf78', cap: WHITE },
    tiles: { size: 1, gap: 0, cols: ['#86d473', '#7ccb69'] },
    light: '#fffad8',
  });
  for (const x of [-7.7, -5.0, 5.0, 7.7])
    windowN(r, x, 2.55, 2.0, 2.7, {
      z: north,
      bars: 2,
      crossAt: 0.45,
      sky: ['#8fd8ff', '#eafaff'],
    });
  for (const x of [-2.5, 2.5])
    windowN(r, x, 2.0, 1.0, 1.6, {
      z: north,
      bars: 1,
      cross: false,
      sky: ['#9fdcff', '#eafaff'],
      glow: false,
    });
  // the lawn, mown in stripes inside a kerb of stone
  field(r, {
    fill: '#8bd878',
    edge: STONE,
    rim: 0.3,
    line: WHITE,
    plate: [STONE, '#ff9fc4', WHITE],
  });
  for (let i = -4; i <= 4; i += 2) r.rect(ink('#97df84', 'up'), i, -0.6, 1, 5.74, y + 0.001);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    r.floor(
      ink(
        ['#e8483f', '#f59b2e', '#ffe066', '#6fcf7a', '#4fb3ee', '#5f6fe0', '#b56fc4', '#f58aa8'][i],
        'up',
      ),
      arc(Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0.36, 0, TAU, 14),
      FLOOR + 0.008,
    );
  }
  rings(r, 0, 0, 0.5, [WHITE, '#ffe066'], FLOOR + 0.0095);

  // the path to Erika's terrace under the arch of roses
  path(r, 2.5, north, -3.7, '#dccfb2', STONE);
  r.floor(ink('#dccfb2', 'up'), arc(0, -6.75, 1.9, 0, TAU, 36), y + 0.003);
  r.floor(ink(STONE, 'up'), arc(0, -6.75, 1.78, 0, TAU, 36), y + 0.0045);
  rings(r, 0, -6.75, 1.0, ['#f7c7d4', STONE], y + 0.006);
  for (const s of [-1, 1]) r.cyl(ink(WHITE), s * 1.3, 0, -7.55, 0.07, 2.1, { seg: 8, b: 0.01 });
  const top = [];
  for (let i = 0; i <= 8; i++)
    top.push([Math.cos(PI - (i / 8) * PI) * 1.3, 2.1 + Math.sin((i / 8) * PI) * 0.8, -7.55]);
  r.pipe(ink(WHITE), top, 0.065, { seg: 6, steps: 24 });
  const rnd = dice(9);
  for (let i = 0; i < 52; i++) {
    const t = i / 51,
      a = PI - t * PI,
      onPost = i % 5 === 0,
      px = onPost ? (i % 2 ? 1.3 : -1.3) : Math.cos(a) * 1.3,
      py = onPost ? 0.5 + rnd() * 1.5 : 2.1 + Math.sin(a) * 0.8;
    r.ball(
      ink(i % 3 ? '#ff8fb0' : '#57bb62'),
      px + (rnd() - 0.5) * 0.16,
      py + (rnd() - 0.5) * 0.14,
      -7.55 + 0.08 + rnd() * 0.08,
      0.11,
      0.1,
      0.1,
      { seg: 6, rings: 4 },
    );
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const a = -0.5 + i * 0.25;
      flower(
        r,
        s * Math.cos(a) * 2.15,
        -6.75 + Math.sin(a) * 2.15,
        ['#ff6f7a', '#ffd84a', '#ff9fc4', '#ffffff', '#b98cf0', '#ff9a4a'][
          (i + (s > 0 ? 2 : 0)) % 6
        ],
        1.3,
        0.04,
      );
    }
  // beds and hedges along the far wall, clipped trees, and more beds out on the wings
  for (const s of [-1, 1]) {
    hedge(r, s * 6.0, -7.8, 6.6, 0.6);
    bed(r, s * 5.9, -6.2, 5.4, 2.0, s > 0 ? 1 : 3);
    bed(r, s * 8.0, -2.7, 2.3, 2.6, s > 0 ? 4 : 0);
    tree(r, s * 2.6, -5.0, 0.95);
    tree(r, s * 9.0, -4.7, 1.3);
    tree(r, s * 9.1, -7.3, 1.5);
  }
  bench(r, 6.1, -4.55, 0);
  bench(r, -6.1, -4.55, 0);
  badge(r, 'rainbow', 0, 2.0, north, 0.56, { rim: WHITE, field: '#f7fff2', glow: '#f4ffd8' });
}

/** Fuchsia Gym, Koga: straw mats and paper screens, and the walls of glass about the field. */
export function fuchsiaHall(r) {
  const north = r.north,
    PLUM = '#6f5488',
    DEEP = '#43324f',
    PAPER = '#fff6e4',
    bay = 1.6;
  hallShell(r, {
    dadoH: 1.1,
    wall: { upper: '#f3eaf6', dado: PLUM, rail: DEEP, base: '#372a42', cap: DEEP },
    tiles: { sx: 2, sz: 1, gap: 0.055, cols: ['#e3dea2', '#dad594'], grout: '#6b8a5a' },
    light: '#ffe7c4',
  });
  // paper screens between dark posts, under a beam
  for (let i = 0; i <= 12; i++)
    r.box(ink(DEEP, 'south'), -HW + i * bay, 1.2, north + 0.04, 0.14, 2.3, 0.08, { r: 0.02 });
  r.box(ink(DEEP, 'south'), 0, 3.5, north + 0.05, HW * 2, 0.16, 0.1, { r: 0.02 });
  for (let i = 0; i < 12; i++) {
    const x = -HW + bay / 2 + i * bay;
    r.panel(ink(PAPER, 'south'), x, 2.35, bay - 0.14, 2.3, north + 0.004);
    for (let k = 1; k < 4; k++)
      r.panel(ink('#8e7fa8', 'south'), x - 0.73 + k * 0.365, 2.35, 0.025, 2.3, north + 0.006);
    for (let k = 1; k < 4; k++)
      r.panel(ink('#8e7fa8', 'south'), x, 1.2 + k * 0.575, bay - 0.14, 0.025, north + 0.006);
  }
  // the field: lines drawn on the mats
  field(r, { line: PLUM, t: 0.12, plate: [DEEP, '#f3d9ff', PLUM] });
  rings(r, 0, 0, 1.05, [DEEP, '#f3d9ff', PLUM, '#f3d9ff']);

  // the walls of glass: one line of light along the top of each gives it away
  glass(r, -9.5, -4.7, -2.3, -4.7);
  glass(r, 2.3, -4.7, 9.5, -4.7);
  glass(r, -2.3, -4.7, -2.3, -6.3);
  glass(r, 2.3, -4.7, 2.3, -6.3);
  glass(r, -5.95, -4.7, -5.95, -1.4);
  glass(r, 5.95, -4.7, 5.95, -1.4);
  glass(r, 7.7, -3.0, 9.5, -3.0);
  glass(r, -9.5, -3.0, -7.7, -3.0);

  // Koga's place: a folding screen, candles, paper lanterns, and the Soul Badge
  rings(r, 0, -6.4, 1.0, [DEEP, '#f3d9ff', PLUM], FLOOR + 0.004);
  for (let i = 0; i < 6; i++) {
    const x = -1.5 + i * 0.6,
      z = north + 0.5 + (i % 2 ? 0.12 : -0.02);
    r.box(ink(i % 2 ? '#7d6199' : PLUM), x, 0.04, z, 0.62, 1.7, 0.05, {
      r: 0.015,
      ry: i % 2 ? 0.26 : -0.26,
    });
    r.box(ink('#f2c14e'), x, 1.7, z, 0.62, 0.05, 0.06, { r: 0.015, ry: i % 2 ? 0.26 : -0.26 });
  }
  r.wall(ink('#f6e3a1', 'south'), arc(0.3, 1.15, 0.3, 0, TAU, 20), north + 0.66);
  r.shadow(0, north + 0.55, 3.7, 0.4, { a: 0.3 });
  candle(r, -3.3, -7.3);
  candle(r, 3.3, -7.3);
  for (const x of [-7.2, -4.0, 4.0, 7.2]) paperLantern(r, x, 2.95, north);
  badge(r, 'soul', 0, 2.62, north, 0.52, { rim: '#f2c14e', field: '#fff4fb', glow: '#ffd9f2' });
  // training posts, bonsai on stands, a rack of throwing stars
  dummy(r, 6.6, -7.0);
  dummy(r, 8.2, -6.3);
  dummy(r, -6.6, -7.0);
  for (const [x, z] of [
    [-9.0, -7.6],
    [9.0, -7.6],
    [5.0, -7.6],
  ]) {
    r.slab(ink(DEEP), x, 0, z, 0.7, 0.4, 0.7, { cr: 0.06, r: 0.025 });
    r.at(x, 0.4, z, 0, () =>
      plant(r, 0, 0, {
        kind: 'bush',
        s: 0.62,
        pot: '#8e7fa8',
        solid: false,
        leaf: ['#4fae5f', '#3f9a52'],
      }),
    );
    r.shadow(x, z, 0.7, 0.7, { a: 0.28 });
  }
  r.box(ink(DEEP, 'south'), -5.6, 1.45, north + 0.03, 2.4, 1.0, 0.04, { r: 0.012 });
  for (let i = 0; i < 4; i++) {
    const pts = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + i,
        q = k % 2 ? 0.07 : 0.2;
      pts.push([-6.5 + i * 0.6 + Math.sin(a) * q, 1.95 + Math.cos(a) * q]);
    }
    r.wall(ink('#c9d1da', 'south'), pts, north + 0.052, { concave: true });
  }
}

/** Saffron Gym, Sabrina: her chamber among the cells, and the warp pads that lead to it. */
export function saffronHall(r) {
  const north = r.north,
    VIOLET = '#8a68d6',
    DEEP = '#5a3fa3',
    GOLD = '#f2c14e',
    zb = -4.75,
    xs = 5.8;
  hallShell(r, {
    dadoH: 1.1,
    wall: { upper: '#d6c4f2', dado: VIOLET, rail: GOLD, base: DEEP, cap: GOLD },
    stripes: { col: '#c9b4ec', step: 1.0, width: 0.5 },
    tiles: { size: 1, cols: ['#f1e9ff', '#e2d5fb'], grout: '#c7b3ee' },
    light: '#f3e6ff',
  });
  field(r, { fill: '#c7b0f0', inner: '#d5c2f5', edge: VIOLET, line: GOLD });
  rings(r, 0, 0, 1.2, [GOLD, '#f1e9ff', VIOLET, '#f6e9a8', DEEP]);
  // each trainer stands on the pad that brought them here
  [
    [spots.red, '#6fe3ff'],
    [spots.trainer, '#ff7ad9'],
  ].forEach(([p, col]) => {
    rings(r, p[0], p[1], 0.62, ['#43356e', GOLD], FLOOR + 0.007);
    r.floor(ink(col, 'raw', 1.5), arc(p[0], p[1], 0.4, 0, TAU, 20), FLOOR + 0.0095, { m: 'glow' });
    r.floor(ink('#ffffff', 'raw', 1.8), arc(p[0], p[1], 0.17, 0, TAU, 14), FLOOR + 0.011, {
      m: 'glow',
    });
    r.glow(ink(col, 'raw'), p[0], FLOOR + 0.03, p[1], 1.1, { face: 'up', k: 0.3 });
  });

  // the cells round the chamber: low walls with gold tops, and pads in their corners
  cellWall(r, -HW, zb, HW, zb);
  for (const s of [-1, 1]) {
    cellWall(r, s * 3.3, zb, s * 3.3, north);
    cellWall(r, s * xs, zb, s * xs, -1.3);
  }
  // (a wall hides the floor behind it from the camera, so the pads lie on this side of them)
  [
    [-5.2, -4.15, '#ffe066'],
    [5.2, -4.15, '#8dffb5'],
    [-5.25, 3.25, '#ff9a5c'],
    [5.25, 3.25, '#b48cff'],
    [7.0, -0.2, '#ffb3e6'],
    [-7.0, -0.2, '#7dffea'],
  ].forEach(([x, z, col]) => pad(r, x, z, col, 'glow'));

  // the far wall: heavy curtains, the Marsh Badge, and crystals afloat on their stands
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      r.slab(
        ink(i % 2 ? '#7a58c4' : VIOLET, 'south'),
        s * (1.75 + i * 0.36),
        1.2,
        north + 0.1 + (i % 2) * 0.03,
        0.4,
        3.6,
        0.12,
        { cr: 0.05, r: 0.02, seg: 2 },
      );
    r.box(ink(GOLD, 'south'), s * 3.2, 4.76, north + 0.12, 3.5, 0.12, 0.16, { r: 0.04 });
    crystal(r, s * 5.6, -7.3, s > 0 ? '#ff9ae6' : '#8fe9ff');
    crystal(r, s * 9.0, -6.5, s > 0 ? '#ffe98a' : '#b6ffcf');
    crystal(r, s * 2.4, -7.2, s > 0 ? '#b6ffcf' : '#ffe98a');
  }
  badge(r, 'marsh', 0, BADGE_Y, north, 0.72, {
    rim: GOLD,
    field: '#fbf6ff',
    glow: '#fff0c4',
    k: 0.2,
  });
}

/** Cinnabar Gym, Blaine: the quiz machines and the red walls, lava under the grates. */
export function cinnabarHall(r) {
  const north = r.north,
    RED = '#d9483a',
    DEEP = '#9c3324',
    AMBER = '#ffb347';
  hallShell(r, {
    dadoH: 1.15,
    wall: { upper: '#ffe9cf', dado: '#e2603f', rail: AMBER, base: DEEP, cap: AMBER },
    tiles: { size: 1, cols: ['#f8e2cb', '#f1cfb0'], grout: '#d9a585' },
    light: '#ffe0b0',
  });
  // a frieze of flames above the rail
  const rnd = dice(4);
  for (let i = 0; i < 43; i++) {
    const x = -9.45 + i * 0.45,
      h = 0.3 + rnd() * 0.3;
    r.wall(
      ink(i % 2 ? '#ffb347' : '#ff8a3d', 'south'),
      [
        [x - 0.26, 1.24],
        [x + 0.26, 1.24],
        [x + 0.16, 1.24 + h * 0.6],
        [x + 0.02, 1.24 + h + 0.2],
        [x - 0.14, 1.24 + h * 0.55],
      ],
      north + 0.004 + (i % 2) * 0.002,
    );
  }
  field(r, {
    fill: '#f0c9a8',
    inner: '#f6d8bd',
    edge: DEEP,
    line: '#fff6e6',
    plate: [DEEP, '#ffe0b0', RED],
  });
  rings(r, 0, 0, 1.05, ['#fff6e6', DEEP, '#ffe0b0']);
  [
    ['#f0503a', 1],
    ['#ff9a3d', 0.62],
    ['#ffe066', 0.3],
  ].forEach(([c, s], i) =>
    r.floor(
      ink(c, 'up'),
      [
        [0, 1.05],
        [0.28, 0.5],
        [0.5, 0.62],
        [0.62, 0.05],
        [0.48, -0.5],
        [0, -0.82],
        [-0.48, -0.5],
        [-0.62, 0.05],
        [-0.42, 0.42],
        [-0.26, 0.2],
      ].map(([u, v]) => [u * s * 0.62, -(v * s - (1 - s) * 0.5) * 0.62]),
      FLOOR + 0.012 + i * 0.001,
      { concave: true },
    ),
  );

  // the red wall with its open door, a quiz machine either side, and lava along the walls
  barrier(r, -5.05, HW, -1.5, 1.5);
  quiz(r, 3.7, -4.3);
  quiz(r, -3.7, -4.3);
  lava(r, -9.05, -7.6, -1.4);
  lava(r, 9.05, -7.6, -1.4);
  // Blaine's end: torches, the model of the volcano, his books, the Volcano Badge
  rings(r, 0, -6.6, 1.0, [DEEP, '#ffe0b0', RED], FLOOR + 0.004);
  for (const x of [-8.0, -5.3, -2.6, 2.6, 5.3, 8.0]) torch(r, x, 2.45, north);
  r.slab(ink('#c58a52'), -5.6, 0, -7.2, 1.9, 0.62, 1.3, { cr: 0.08, r: 0.03 });
  r.lathe(
    ink('#8a6a55'),
    -5.6,
    0.62,
    -7.2,
    [
      [0.8, 0],
      [0.56, 0.24, 's'],
      [0.34, 0.6, 's'],
      [0.19, 0.86],
      [0.11, 0.8],
    ],
    { seg: 16 },
  );
  r.floor(ink('#ffb347', 'raw', 1.7), arc(-5.6, -7.2, 0.125, 0, TAU, 10), 1.44, { m: 'glow' });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.4;
    r.pipe(
      ink('#ff7a2e', 'raw', 1.4),
      [
        [-5.6 + Math.sin(a) * 0.18, 1.47, -7.2 + Math.cos(a) * 0.18],
        [-5.6 + Math.sin(a) * 0.34, 1.22, -7.2 + Math.cos(a) * 0.34],
        [-5.6 + Math.sin(a + 0.3) * 0.56, 0.86, -7.2 + Math.cos(a + 0.3) * 0.56],
      ],
      0.028,
      { seg: 4, m: 'glow' },
    );
  }
  r.shadow(-5.6, -7.2, 1.9, 1.3, { a: 0.28 });
  bookcase(r, 5.6, north + 0.24, 2.6, 2.0, {
    wood: '#c58a52',
    back: DEEP,
    books: ['#e8554a', '#f2b83a', '#f08a4b', '#f4efe2', '#9c3324'],
    seed: 4,
  });
  quiz(r, 8.0, -6.3, -0.5);
  statues(r, 1.9, { stone: '#e6d2c6', pale: '#f6ebe3', base: '#c08a76' });
  badge(r, 'volcano', 0, BADGE_Y, north, 0.72, {
    rim: '#4a4350',
    field: '#fff4e2',
    glow: '#ffd9a0',
    k: 0.2,
  });
}

/** Viridian Gym, Giovanni: the floor of arrows about a court of earth, and the boss's desk. */
export function viridianHall(r) {
  const north = r.north,
    OLIVE = '#6f8a5c',
    GOLD = '#d9ad3f',
    CRIMSON = '#b9333c',
    y = FLOOR + 0.003;
  hallShell(r, {
    dadoH: 1.2,
    wall: { upper: '#ece2c8', dado: OLIVE, rail: GOLD, base: '#4f6642', cap: GOLD },
    stripes: { col: '#e2d6b6', step: 1.0, width: 0.5 },
    tiles: { size: 1, cols: ['#eddfbd', '#e3d1a8'], grout: '#c4b084' },
    light: '#fff0c4',
  });
  field(r, {
    fill: '#cdb78c',
    inner: '#d8c49b',
    edge: GOLD,
    line: '#fff6dc',
    plate: [GOLD, CRIMSON, '#d9606a'],
  });
  rings(r, 0, 0, 1.05, ['#fff6dc', GOLD, CRIMSON, '#d9606a']);

  // the red carpet from the court to the desk, widening before it
  path(r, 2.0, north, -3.7, GOLD, CRIMSON);
  r.floor(
    ink(GOLD, 'up'),
    roundRect(6.6, 2.5, 0.5, 5, 0, -6.75).map((p) => [p[0], p[1]]),
    y + 0.003,
  );
  r.floor(
    ink(CRIMSON, 'up'),
    roundRect(6.36, 2.26, 0.4, 5, 0, -6.75).map((p) => [p[0], p[1]]),
    y + 0.0045,
  );
  rings(r, 0, -6.6, 0.95, [GOLD, CRIMSON, '#d9606a'], y + 0.006);

  // the tracks of arrows, either side of the carpet and out round the wings
  for (const s of [-1, 1]) {
    for (let x = 2.0; x < 9; x += 1) arrow(r, s * x, -4.95, s > 0 ? 'W' : 'E');
    for (let z = -3.75; z < 0.5; z += 1) arrow(r, s * 6.3, z, s > 0 ? 'N' : 'S');
    for (let z = -3.75; z < -0.5; z += 1) arrow(r, s * 8.3, z, s > 0 ? 'S' : 'N');
    stop(r, s * 6.3, 1.25);
    stop(r, s * 8.3, -0.75);
    stop(r, s * 7.3, -3.85);
    // Persian in gold, pillars of rock, banners
    persian(r, s * 2.75, -6.8, -s * 0.35);
    pillar(r, s * 5.4, -7.3, 2.7, s > 0 ? 8 : 3);
    pillar(r, s * 8.8, -7.0, 3.5, s > 0 ? 11 : 5);
    banner(r, s * 3.9, 1.45, 3.75, north, 1.1, CRIMSON);
    banner(r, s * 7.1, 1.45, 3.75, north, 1.1, '#4f6642');
    plant(r, s * 9.0, -5.9, { kind: 'palm', s: 1.15, pot: GOLD });
  }
  // the boss's desk and chair
  r.slab(ink('#6b4a35'), 0, 0, north + 0.5, 2.6, 0.8, 0.7, { cr: 0.08, r: 0.03 });
  r.slab(ink('#8a6142'), 0, 0.8, north + 0.5, 2.72, 0.06, 0.8, { cr: 0.09, r: 0.02, bottom: true });
  for (const s of [-1, 1])
    r.panel(ink('#7d5a40', 'south'), s * 0.75, 0.42, 0.9, 0.56, north + 0.852);
  r.wall(ink(GOLD, 'south'), arc(0, 0.42, 0.2, 0, TAU, 18), north + 0.854);
  r.slab(ink('#3d4a36'), 0, 0.5, north + 0.14, 1.0, 1.05, 0.16, { cr: 0.07, r: 0.05 });
  r.ball(ink('#59b8f5'), 0.9, 1.06, north + 0.5, 0.16, 0.16, 0.16, { seg: 12, rings: 7 });
  r.cyl(ink(GOLD), 0.9, 0.86, north + 0.5, 0.09, 0.05, { seg: 10, b: 0.015 });
  r.shadow(0, north + 0.5, 2.7, 0.8, { a: 0.3 });
  badge(r, 'earth', 0, 2.5, north, 0.66, { rim: GOLD, field: '#fbf6e3', glow: '#fff0c4', k: 0.18 });
}
