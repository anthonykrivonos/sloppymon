// The hall of the Indigo League: a long red carpet between marble columns to the great door of
// the Hall of Fame, two Dragonair in blue stone beside it, blue fire in the braziers, and the
// banners of the Elite Four.
import { Room, PI, TAU, arc, roundRect } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { doormat, pool, column, wallBall, sidePicture, WHITE, DARK } from './props.js';
import { mark } from './gymkit.js';

const INDIGO = '#5a5fb4',
  DEEP = '#3d4390',
  GOLD = '#e8c05a',
  CRIMSON = '#c4343c';

// Dragonair in blue stone, rearing on a plinth: the horn, the little wings at its head, the orbs.
function dragonair(r, x, z, ry) {
  r.at(x, 0, z, ry, () => {
    const blue = ink('#5c8fe6'),
      white = ink('#f4f8ff');
    r.slab(ink(DEEP), 0, 0, 0, 1.2, 0.16, 1.2, { cr: 0.1, r: 0.03 });
    r.slab(ink('#e9e6f7'), 0, 0.14, 0, 1.04, 0.5, 1.04, { cr: 0.12, r: 0.04 });
    r.slab(ink(DEEP), 0, 0.64, 0, 1.12, 0.08, 1.12, { cr: 0.1, r: 0.03, bottom: true });
    r.panel(ink(GOLD, 'south'), 0, 0.4, 0.5, 0.2, 0.522, { m: 'gloss' });
    // the body: a coil on the plinth, then up in an S to the head
    r.pipe(
      blue,
      [
        [0.36, 0.84, -0.1],
        [0.2, 0.84, 0.34],
        [-0.26, 0.86, 0.3],
        [-0.4, 0.9, -0.12],
        [-0.1, 0.96, -0.36],
        [0.24, 1.1, -0.2],
        [0.2, 1.45, 0.02],
        [-0.06, 1.85, 0.06],
        [-0.04, 2.25, 0.16],
        [0.02, 2.5, 0.3],
      ],
      0.13,
      { seg: 10, steps: 44, m: 'gloss' },
    );
    r.pipe(
      white,
      [
        [0.2, 1.45, 0.12],
        [-0.06, 1.85, 0.165],
        [-0.04, 2.25, 0.265],
        [0.0, 2.44, 0.36],
      ],
      0.075,
      { seg: 6, steps: 14, m: 'gloss' },
    );
    r.ball(blue, 0.02, 2.6, 0.36, 0.18, 0.17, 0.2, { seg: 14, rings: 8, m: 'gloss' });
    r.ball(white, 0.02, 2.54, 0.5, 0.11, 0.09, 0.1, { seg: 10, rings: 6, m: 'gloss' });
    r.lathe(
      white,
      0.02,
      2.72,
      0.44,
      [
        [0.035, 0],
        [0, 0.2],
      ],
      { seg: 6, rx: 0.4, m: 'gloss' },
    );
    for (const s of [-1, 1]) {
      r.ball(ink(DARK), 0.02 + s * 0.11, 2.63, 0.5, 0.03, 0.04, 0.02, { seg: 6, rings: 4 });
      // the wings at the sides of the head
      for (let i = 0; i < 3; i++)
        r.ball(
          white,
          0.02 + s * (0.2 + i * 0.07),
          2.66 + i * 0.07,
          0.3 - i * 0.03,
          0.1 - i * 0.015,
          0.035,
          0.05,
          { seg: 6, rings: 4, rz: s * (0.5 + i * 0.25), m: 'gloss' },
        );
    }
    r.ball(ink('#8fd0ff', 'raw', 1.4), 0.0, 2.32, 0.31, 0.075, 0.075, 0.075, {
      seg: 8,
      rings: 5,
      m: 'glow:orb',
    });
    r.ball(ink('#8fd0ff', 'raw', 1.4), 0.36, 0.86, -0.16, 0.085, 0.085, 0.085, {
      seg: 8,
      rings: 5,
      m: 'glow:orb',
    });
    r.ball(ink('#8fd0ff', 'raw', 1.4), 0.43, 0.9, -0.3, 0.06, 0.06, 0.06, {
      seg: 8,
      rings: 5,
      m: 'glow:orb',
    });
    r.glow(ink('#8fd0ff', 'raw'), 0, 2.35, 0.45, 0.6, { k: 0.26 });
    r.shadow(0, 0, 1.2, 1.2, { a: 0.32 });
    r.solid(0, 0, 1.2, 1.2);
  });
}
// A brazier on a stand, burning blue.
function brazier(r, x, z) {
  r.puck(ink(DEEP), x, 0, z, 0.3, 0.08, { r: 0.03, seg: 14 });
  r.lathe(
    ink(GOLD),
    x,
    0.06,
    z,
    [
      [0.2, 0],
      [0.06, 0.2, 's'],
      [0.05, 0.8, 's'],
      [0.14, 1.0, 's'],
      [0.34, 1.12, 's'],
      [0.38, 1.22],
      [0.3, 1.2],
    ],
    { seg: 14, m: 'gloss' },
  );
  [
    ['#3f7bff', 1, 1.1],
    ['#7fc0ff', 0.68, 1.4],
    ['#eaf6ff', 0.36, 1.8],
  ].forEach(([c, s, k], i) =>
    r.lathe(
      ink(c, 'raw', k),
      x,
      1.22,
      z + i * 0.02,
      [
        [0, 0],
        [0.24 * s, 0.14 * s, 's'],
        [0.2 * s, 0.36 * s, 's'],
        [0.08 * s, 0.6 * s, 's'],
        [0, 0.8 * s],
      ],
      { seg: 8, m: 'glow:flame' },
    ),
  );
  r.glow(ink('#6fb0ff', 'raw'), x, 1.6, z + 0.2, 1.3, { k: 0.3, m: 'halo:flame' });
  r.glow(ink('#6fb0ff', 'raw'), x, FLOOR + 0.06, z, 1.5, { face: 'up', k: 0.18, m: 'halo:flame' });
  r.blot(x, z, 0.36, { a: 0.3 });
  r.solid(x, z, 0.6, 0.6);
}
// A banner of one of the Four, with their sign: ice, a fist, a ghost's eye, a dragon's claw.
function banner(r, x, z, col, sign) {
  const y0 = 1.7,
    y1 = 4.3,
    w = 1.1;
  r.wall(
    ink(col, 'south'),
    [
      [x - w / 2, y0 + 0.3],
      [x, y0],
      [x + w / 2, y0 + 0.3],
      [x + w / 2, y1],
      [x - w / 2, y1],
    ],
    z + 0.006,
    { concave: true },
  );
  r.wall(
    ink(GOLD, 'south'),
    [
      [x - w / 2 + 0.07, y0 + 0.38],
      [x, y0 + 0.12],
      [x + w / 2 - 0.07, y0 + 0.38],
      [x + w / 2 - 0.07, y0 + 0.5],
      [x, y0 + 0.24],
      [x - w / 2 + 0.07, y0 + 0.5],
    ],
    z + 0.008,
    { concave: true },
  );
  r.box(ink(GOLD, 'south'), x, y1 - 0.03, z + 0.04, w + 0.2, 0.07, 0.07, { r: 0.02, m: 'gloss' });
  const cy = 3.25,
    q = (c, pts, f) => r.wall(ink(c, 'south'), pts, z + 0.01, f);
  q(WHITE, arc(x, cy, 0.4, 0, TAU, 24));
  if (sign === 'ice')
    for (let i = 0; i < 3; i++)
      r.wall(
        ink(col, 'south'),
        [
          [-0.04, -0.32],
          [0.04, -0.32],
          [0.04, 0.32],
          [-0.04, 0.32],
        ].map(([u, v]) => [
          x + u * Math.cos(i * 1.047) - v * Math.sin(i * 1.047),
          cy + u * Math.sin(i * 1.047) + v * Math.cos(i * 1.047),
        ]),
        z + 0.012,
      );
  if (sign === 'fist') {
    r.wall(
      ink(col, 'south'),
      roundRect(0.42, 0.34, 0.08, 3, x, cy - 0.02).map((p) => [p[0], p[1]]),
      z + 0.012,
    );
    for (let i = 0; i < 4; i++)
      r.wall(ink(col, 'south'), arc(x - 0.15 + i * 0.1, cy + 0.17, 0.055, 0, TAU, 8), z + 0.012);
  }
  if (sign === 'ghost') {
    r.wall(ink(col, 'south'), arc(x, cy, 0.3, 0, TAU, 20, 0.18), z + 0.012);
    r.wall(ink(WHITE, 'south'), arc(x, cy, 0.1, 0, TAU, 12), z + 0.014);
  }
  if (sign === 'dragon')
    for (let i = -1; i <= 1; i++)
      r.wall(
        ink(col, 'south'),
        [
          [x + i * 0.17 - 0.07, cy + 0.26],
          [x + i * 0.17 + 0.07, cy + 0.26],
          [x + i * 0.2, cy - 0.3],
        ],
        z + 0.012,
      );
}

/** The Indigo League. */
export function league() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.2,
    dadoH: 1.25,
    wall: { upper: '#a9a6e6', dado: INDIGO, rail: GOLD, base: DEEP, cap: GOLD },
    stripes: { col: '#9c98dd', step: 1.0, width: 0.5, top: 0.6 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#ecebfa', '#d9d6f1'],
    grout: '#b6b2e0',
  });
  r.box(ink(GOLD, 'south'), 0, 4.55, north + 0.012, hw * 2, 0.12, 0.024, { r: 0, m: 'gloss' });
  // the carpet, with the League's star at its head
  const y = FLOOR + 0.004;
  r.rect(ink(GOLD, 'up'), 0, 0.2, 2.6, 8.6, y);
  r.rect(ink(CRIMSON, 'up'), 0, 0.2, 2.34, 8.6, y + 0.0015);
  r.floor(ink(GOLD, 'up'), arc(0, -3.5, 2.2, 0, TAU, 40), y + 0.003);
  r.floor(ink(CRIMSON, 'up'), arc(0, -3.5, 2.06, 0, TAU, 40), y + 0.0045);
  mark(r, 0, -3.5, 1.5, [GOLD, CRIMSON, '#e0606a']);
  const star = [];
  for (let i = 0; i < 10; i++)
    star.push([
      Math.sin((i / 10) * TAU) * (i % 2 ? 0.34 : 0.8),
      -3.5 - Math.cos((i / 10) * TAU) * (i % 2 ? 0.34 : 0.8),
    ]);
  r.floor(ink(GOLD, 'up'), star, y + 0.012, { concave: true });
  for (let i = 0; i < 5; i++)
    r.floor(
      ink('#e0606a', 'up'),
      [
        [0, 3.6 - i * 1.3],
        [0.5, 3.1 - i * 1.3],
        [0, 2.6 - i * 1.3],
        [-0.5, 3.1 - i * 1.3],
      ],
      y + 0.004,
    );
  doormat(r, DEEP, { edge: '#f3e2a8' });

  // the great door of the Hall of Fame
  const dw = 2.6,
    dh = 3.1;
  r.box(ink(GOLD, 'south'), 0, 0, north + 0.06, dw + 0.5, dh + 0.1, 0.12, { r: 0.03, m: 'gloss' });
  r.cyl(ink(GOLD, 'south'), 0, dh, north, dw / 2 + 0.25, 0.12, {
    rx: PI / 2,
    seg: 32,
    b: 0.03,
    m: 'gloss',
  });
  for (const s of [-1, 1]) {
    r.box(ink(DEEP, 'south'), s * (dw / 4), 0.02, north + 0.1, dw / 2 - 0.03, dh, 0.1, {
      r: 0.02,
      m: 'gloss',
    });
    for (let j = 0; j < 3; j++)
      r.panel(
        ink('#4c52a6', 'south'),
        s * (dw / 4),
        0.55 + j * 0.95,
        dw / 2 - 0.4,
        0.7,
        north + 0.152,
        { m: 'gloss' },
      );
    r.ball(ink(GOLD), s * 0.14, 1.45, north + 0.17, 0.07, 0.07, 0.05, {
      seg: 8,
      rings: 5,
      m: 'gloss',
    });
    for (let j = 0; j < 4; j++)
      r.ball(ink(GOLD), s * (dw / 2 - 0.16), 0.4 + j * 0.8, north + 0.16, 0.035, 0.035, 0.025, {
        seg: 6,
        rings: 4,
        m: 'gloss',
      });
  }
  r.wall(ink(DEEP, 'south'), arc(0, dh, dw / 2, 0, PI, 20), north + 0.122, { m: 'gloss' });
  wallBall(r, 0, dh + 0.42, north + 0.124, 0.5, { m: 'gloss' });
  r.glow(ink('#fff0c4', 'raw'), 0, dh + 0.4, north + 0.2, 1.8, { k: 0.2 });
  r.panel(ink('#fff3c9', 'raw', 1.6), 0, 1.57, 0.035, dh, north + 0.152, { m: 'glow:orb' });
  r.glow(ink('#fff0c4', 'raw'), 0, FLOOR + 0.06, north + 0.9, 1.6, { face: 'up', k: 0.2, rz: 0.8 });

  dragonair(r, -2.6, -4.3, 0.3);
  dragonair(r, 2.6, -4.3, -0.3);
  banner(r, -5.9, north, '#59a9ee', 'ice');
  banner(r, -4.3, north, '#b9773f', 'fist');
  banner(r, 4.3, north, '#8a5fc4', 'ghost');
  banner(r, 5.9, north, CRIMSON, 'dragon');
  for (const [x, z] of [
    [5.1, 1.7],
    [3.7, -1.3],
  ])
    for (const s of [-1, 1])
      column(r, s * x, z, 4.6, { col: '#f4f2fc', trim: GOLD, r: 0.3, trimM: 'gloss' });
  for (const s of [-1, 1]) {
    brazier(r, s * 1.9, 0.45);
    brazier(r, s * 5.9, -3.9);
    // the champions' portraits along the side walls
    for (const [zc, hue] of [
      [-1.6, '#59a9ee'],
      [0.9, '#f2c14e'],
    ])
      sidePicture(r, s * hw, s, zc, 2.6, 1.3, 1.6, { frame: GOLD, paper: '#f4f2fc' }, (put) => {
        put(hue, arc(0, -0.5, 0.42, 0, PI, 14));
        put('#ffd9b8', arc(0, 0.12, 0.2, 0, TAU, 14));
        put(DARK, arc(0, 0.2, 0.21, 0, PI, 12));
      });
  }
  pool(r, 0, -3.3, 3.0, '#fff0c4', 0.1, 1.8);

  const flame = r.own('halo:flame'),
    orb = r.own('glow:orb');
  r.own('glow:flame');
  r.tick((t, parts) => {
    const f = 0.8 + 0.2 * Math.sin(t * 10) * Math.sin(t * 6.3);
    flame.opacity = f;
    parts['glow:flame'].scale.set(1, 0.93 + 0.1 * f, 1);
    parts['glow:flame'].position.y = 1.22 * (1 - (0.93 + 0.1 * f));
    parts['glow:flame'].updateMatrix();
    orb.color.setScalar(0.7 + 0.3 * Math.sin(t * 1.9));
  });
  return {
    obj: r.build(),
    npc: { x: 0, z: -3.5 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
