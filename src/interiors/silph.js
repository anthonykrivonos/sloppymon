// Silph Co., taken over by Team Rocket: the president's desk before a window over Saffron, the
// Master Ball on it, lifts, a locked security door, warp tiles, and Rocket banners on the wall.
import { Room, PI, TAU, arc, roundRect, pill } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { plant, sofa, roundTable, doormat, pool, pokeball, WHITE } from './props.js';
import { desk } from './lab.js';

const TEAL = '#35a89c',
  STEEL = '#c9d4e0',
  NAVY = '#3d5f8f',
  IRON = '#5b6f86';

// The Silph mark: a ring with an S-curve through it. put(colour, points).
export function logo(put, x, y, R, col = TEAL, bg = WHITE) {
  put(col, arc(x, y, R, 0, TAU, 28), 0);
  put(bg, arc(x, y, R * 0.8, 0, TAU, 24), 1);
  put(
    col,
    arc(x, y + R * 0.32, R * 0.36, PI * 0.1, PI * 1.5, 12).concat(
      arc(x, y + R * 0.32, R * 0.16, PI * 1.5, PI * 0.1, 8),
    ),
    2,
    { concave: true },
  );
  put(
    col,
    arc(x, y - R * 0.32, R * 0.36, PI * 1.1, PI * 2.5, 12).concat(
      arc(x, y - R * 0.32, R * 0.16, PI * 2.5, PI * 1.1, 8),
    ),
    2,
    { concave: true },
  );
}
// Team Rocket's R, on a black banner.
export function rocketBanner(r, x, y0, y1, z, w) {
  r.wall(
    ink('#2a2c36', 'south'),
    [
      [x - w / 2, y0 + 0.25],
      [x, y0],
      [x + w / 2, y0 + 0.25],
      [x + w / 2, y1],
      [x - w / 2, y1],
    ],
    z + 0.006,
    { concave: true },
  );
  const cy = (y0 + y1) / 2 + 0.15,
    s = w * 0.36,
    red = ink('#e8323f', 'south'),
    q = (pts, f) => r.wall(red, pts, z + 0.008, f);
  q([
    [x - s * 0.7, cy - s],
    [x - s * 0.3, cy - s],
    [x - s * 0.3, cy + s],
    [x - s * 0.7, cy + s],
  ]);
  q(
    arc(x - s * 0.3, cy + s * 0.45, s * 0.55, -PI / 2, PI / 2, 10).concat(
      arc(x - s * 0.3, cy + s * 0.45, s * 0.2, PI / 2, -PI / 2, 6),
    ),
    { concave: true },
  );
  q([
    [x - s * 0.3, cy],
    [x + s * 0.05, cy],
    [x + s * 0.75, cy - s],
    [x + s * 0.35, cy - s],
  ]);
  r.box(ink('#8e99a6', 'south'), x, y1 - 0.03, z + 0.04, w + 0.16, 0.06, 0.06, {
    r: 0.02,
    m: 'gloss',
  });
}
// A lift: two steel doors, a call button, the floor lamps above.
export function lift(r, x, z) {
  r.box(ink(IRON, 'south'), x, 0, z + 0.04, 1.7, 2.5, 0.08, { r: 0.02 });
  for (const s of [-1, 1])
    r.box(ink(STEEL, 'south'), x + s * 0.37, 0.04, z + 0.07, 0.7, 2.2, 0.06, {
      r: 0.012,
      m: 'gloss',
    });
  r.panel(ink('#2a3340', 'south'), x, 2.36, 1.0, 0.16, z + 0.082);
  for (let i = 0; i < 5; i++)
    r.wall(
      ink(i === 2 ? '#ffd45c' : '#56708c', 'raw', i === 2 ? 1.6 : 0.8),
      arc(x - 0.36 + i * 0.18, 2.36, 0.045, 0, TAU, 8),
      z + 0.084,
      { m: 'glow' },
    );
  r.box(ink(STEEL, 'south'), x + 1.02, 1.0, z + 0.03, 0.16, 0.3, 0.05, { r: 0.015, m: 'gloss' });
  r.wall(
    ink('#7dffb0', 'raw', 1.5),
    [
      [x + 0.98, 1.12],
      [x + 1.06, 1.12],
      [x + 1.02, 1.2],
    ],
    z + 0.058,
    { m: 'glow' },
  );
  r.rect(ink(IRON, 'up'), x, z + 0.5, 1.6, 0.7, FLOOR + 0.003);
}
// The security door, shut: it wants a Card Key.
export function vaultDoor(r, x, z) {
  r.box(ink(IRON, 'south'), x, 0, z + 0.04, 1.5, 2.4, 0.08, { r: 0.02 });
  r.box(ink('#7d8fa6', 'south'), x, 0.04, z + 0.08, 1.2, 2.2, 0.06, { r: 0.015, m: 'gloss' });
  for (let i = 0; i < 6; i++)
    r.wall(
      ink(i % 2 ? '#2c313b' : '#f7cf3d', 'south'),
      [
        [x - 0.6 + i * 0.2, 1.0],
        [x - 0.4 + i * 0.2, 1.0],
        [x - 0.4 + i * 0.2, 1.24],
        [x - 0.6 + i * 0.2, 1.24],
      ],
      z + 0.112,
    );
  r.cyl(ink(STEEL), x, 1.7, z + 0.11, 0.2, 0.05, { rx: PI / 2, seg: 16, b: 0.015, m: 'gloss' });
  for (let i = 0; i < 3; i++)
    r.rod(
      ink(STEEL),
      [x, 1.7, z + 0.17],
      [x + Math.sin(i * 2.094) * 0.26, 1.7 + Math.cos(i * 2.094) * 0.26, z + 0.17],
      0.02,
      { seg: 5, m: 'gloss' },
    );
  r.box(ink('#2a3340', 'south'), x + 0.95, 1.05, z + 0.03, 0.2, 0.36, 0.05, { r: 0.015 });
  r.panel(ink('#ff5a5a', 'raw', 1.5), x + 0.95, 1.32, 0.12, 0.05, z + 0.057, { m: 'glow:pulse' });
  r.panel(ink('#3d4a5c', 'south'), x + 0.95, 1.14, 0.12, 0.16, z + 0.057);
}
// A warp tile: squares of light, one inside the other.
export function warp(r, x, z) {
  r.floor(
    ink(IRON, 'up'),
    roundRect(1.0, 1.0, 0.1, 3, x, z).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );
  [
    [0.84, '#7df2e6', 1.1],
    [0.6, '#2c3a48', 0],
    [0.44, '#bffaf3', 1.5],
    [0.2, '#2c3a48', 0],
    [0.1, '#ffffff', 1.8],
  ].forEach(([s, c, k], i) =>
    r.floor(
      k ? ink(c, 'raw', k) : ink(c, 'up'),
      pill(x, z, s, s, s * 0.14, 3),
      FLOOR + 0.005 + i * 0.0015,
      k ? { m: 'glow:warp' } : undefined,
    ),
  );
  r.glow(ink('#7df2e6', 'raw'), x, FLOOR + 0.06, z, 1.0, { face: 'up', k: 0.3 });
  r.glow(ink('#7df2e6', 'raw'), x, 0.6, z, 0.55, { k: 0.16, rz: 1.1 });
}

/** Silph Co. */
export function silph() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.15,
    wall: { upper: '#f1f5f9', dado: STEEL, rail: TEAL, base: IRON, cap: '#f1f5f9' },
    stripes: { col: '#d3dde8', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#eef2f6', '#dde5ed'],
    grout: '#bccad8',
  });
  doormat(r, NAVY, { edge: '#dfeaf5' });
  r.box(ink(TEAL, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });

  // the window over the city
  const wx = 3.3,
    y0 = 1.35,
    y1 = 3.85,
    wz = north + 0.05,
    top = ink('#7fc8ff', 'raw', 1.2),
    low = ink('#e6f6ff', 'raw', 1.3);
  r.box(ink(WHITE, 'south'), 0, y0 - 0.08, north + 0.03, wx * 2 + 0.16, y1 - y0 + 0.16, 0.06, {
    r: 0.02,
  });
  r.wall(
    top,
    [
      [-wx, y0],
      [wx, y0],
      [wx, y1],
      [-wx, y1],
    ],
    wz + 0.012,
    { m: 'glow', cols: [low, low, top, top] },
  );
  [
    [-3.0, 0.9, 1.5],
    [-2.2, 0.7, 2.1],
    [-1.6, 0.6, 1.2],
    [-0.9, 0.8, 1.8],
    [0, 0.9, 1.0],
    [0.8, 0.6, 2.2],
    [1.5, 0.8, 1.4],
    [2.3, 0.7, 1.9],
    [2.95, 0.6, 1.1],
  ].forEach(([x, w, h], i) => {
    r.wall(
      ink(['#9db8d6', '#b6cbe2', '#89a7ca'][i % 3], 'raw', 1.1),
      [
        [x - w / 2, y0],
        [Math.min(wx, x + w / 2), y0],
        [Math.min(wx, x + w / 2), y0 + h],
        [x - w / 2, y0 + h],
      ],
      wz + 0.014,
      { m: 'glow' },
    );
    for (let j = 0; j < Math.floor(h / 0.3) - 1; j++)
      r.wall(
        ink('#f4fbff', 'raw', 1.5),
        [
          [x - w / 2 + 0.1, y0 + 0.24 + j * 0.3],
          [Math.min(wx, x + w / 2) - 0.1, y0 + 0.24 + j * 0.3],
          [Math.min(wx, x + w / 2) - 0.1, y0 + 0.32 + j * 0.3],
          [x - w / 2 + 0.1, y0 + 0.32 + j * 0.3],
        ],
        wz + 0.016,
        { m: 'glow' },
      );
  });
  for (let i = 1; i < 5; i++)
    r.box(ink(WHITE, 'south'), -wx + (i * wx * 2) / 5, y0, north + 0.07, 0.06, y1 - y0, 0.04, {
      r: 0,
    });
  r.glow(ink('#dff3ff', 'raw'), 0, 2.6, north + 0.2, 3.4, { k: 0.1, rz: 1.8 });
  rocketBanner(r, -4.0, 1.5, 3.9, north, 1.0);
  rocketBanner(r, 4.0, 1.5, 3.9, north, 1.0);
  lift(r, -5.75, north);
  vaultDoor(r, 5.6, north);

  // the president's desk: the Master Ball on its stand, a screen, papers; his chair behind
  r.floor(
    ink('#2f5f9a', 'up'),
    roundRect(7.2, 3.6, 0.5, 5, 0, north + 2.0).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );
  r.floor(
    ink('#3f74b5', 'up'),
    roundRect(6.9, 3.3, 0.4, 5, 0, north + 2.0).map((p) => [p[0], p[1]]),
    FLOOR + 0.0045,
  );
  const dz = north + 1.25;
  r.slab(ink('#5a4234'), 0, 0, dz, 3.4, 0.8, 0.95, { cr: 0.1, r: 0.03 });
  r.slab(ink('#7d5c45'), 0, 0.8, dz, 3.52, 0.07, 1.07, {
    cr: 0.12,
    r: 0.025,
    bottom: true,
    m: 'gloss',
  });
  for (const s of [-1, 1]) r.panel(ink('#6b4f3d', 'south'), s * 1.0, 0.42, 1.2, 0.56, dz + 0.477);
  logo(
    (c, pts, level, f) =>
      r.wall(ink(c, 'south'), pts, dz + 0.48 + level * 0.002, { ...f, m: 'gloss' }),
    0,
    0.42,
    0.26,
    TEAL,
    '#f6ead6',
  );
  r.slab(ink('#33415a'), 0, 0.4, north + 0.45, 1.1, 1.6, 0.2, { cr: 0.08, r: 0.06 });
  r.puck(ink('#f2c14e'), 0.9, 0.87, dz, 0.14, 0.05, { r: 0.015, seg: 14, m: 'gloss' });
  pokeball(r, 0.9, 1.07, dz, 0.16, { top: '#7b4fc9', seg: 14 });
  for (const s of [-1, 1])
    r.ball(ink('#ff7ab8'), 0.9 + s * 0.085, 1.17, dz + 0.085, 0.045, 0.045, 0.045, {
      seg: 8,
      rings: 5,
      m: 'gloss',
    });
  r.glow(ink('#c9a6ff', 'raw'), 0.9, 1.1, dz + 0.2, 0.55, { k: 0.24 });
  r.slab(ink('#e9eef4'), -0.8, 0.9, dz - 0.1, 0.8, 0.5, 0.08, { cr: 0.04, r: 0.03, m: 'gloss' });
  r.panel(ink('#7df2e6', 'raw', 1.2), -0.8, 1.16, 0.66, 0.36, dz - 0.058, { m: 'glow' });
  r.cyl(ink('#e9eef4'), -0.8, 0.87, dz - 0.1, 0.12, 0.03, { seg: 12, b: 0.01, m: 'gloss' });
  for (let i = 0; i < 3; i++)
    r.box(
      ink(i % 2 ? '#fff6d8' : WHITE),
      0.05 + i * 0.03,
      0.872 + i * 0.006,
      dz + 0.15,
      0.26,
      0.006,
      0.34,
      { r: 0, ry: 0.12 * i - 0.1 },
    );
  r.shadow(0, dz, 3.5, 1.0, { a: 0.32 });
  r.solid(0, north + 0.9, 3.52, 1.8);

  // desks for the staff, warp tiles, the front desk, a place to wait
  desk(r, -4.6, -1.6, { dex: false });
  desk(r, 4.6, -1.6, { dex: false });
  warp(r, -5.9, 0.7);
  warp(r, 5.9, 0.7);
  r.prism(ink(NAVY), roundRect(3.0, 0.8, 0.36, 5, -4.2, 2.9), 0.08, 0.86, { r: 0, m: 'gloss' });
  r.prism(ink('#2c4670'), roundRect(2.9, 0.7, 0.32, 4, -4.2, 2.9), 0, 0.1, { r: 0 });
  r.prism(ink(WHITE), roundRect(3.14, 0.94, 0.42, 5, -4.2, 2.9), 0.93, 0.07, {
    r: 0.03,
    bottom: true,
    m: 'gloss',
  });
  logo(
    (c, pts, level, f) => r.wall(ink(c, 'south'), pts, 3.302 + level * 0.002, f),
    -4.2,
    0.5,
    0.28,
  );
  r.shadow(-4.2, 2.9, 3.1, 0.9, { a: 0.3 });
  r.solid(-4.2, 2.9, 3.14, 0.94);
  sofa(r, 4.4, 3.4, 2.2, { seats: 2, body: '#eef2f6', cushion: NAVY, foot: IRON, ry: PI });
  sofa(r, 6.42, 2.1, 2.0, { seats: 2, body: '#eef2f6', cushion: NAVY, foot: IRON, ry: -PI / 2 });
  roundTable(r, 4.6, 2.0, 0.5, 0.42, { top: WHITE, foot: IRON });
  r.at(4.6, 0.42, 2.0, 0, () =>
    plant(r, 0, 0, { kind: 'flower', s: 0.36, solid: false, bloom: ['#ffffff', '#7df2e6'] }),
  );
  for (const [x, z, k] of [
    [-6.3, -3.6, 'palm'],
    [6.3, -3.4, 'palm'],
    [-6.3, 4.4, 'broad'],
    [2.6, -4.6, 'broad'],
    [-2.6, -4.6, 'broad'],
  ])
    plant(r, x, z, { kind: k, s: 1.0, pot: WHITE, solid: Math.abs(x) > 3 });
  // the mark in the floor before the desk
  logo(
    (c, pts, level, f) =>
      r.floor(
        ink(c, 'up'),
        pts.map((p) => [p[0], -p[1]]),
        FLOOR + 0.005 + level * 0.0015,
        f,
      ),
    0,
    0.2,
    1.3,
    '#9fd8d2',
    '#eef2f6',
  );
  pool(r, 0, -2.6, 3.0, '#e6f6ff', 0.1, 1.6);

  const pulse = r.own('glow:pulse'),
    warpGlow = r.own('glow:warp');
  r.tick((t) => {
    pulse.color.setScalar(0.55 + 0.45 * (Math.sin(t * 4) > 0 ? 1 : 0.3));
    warpGlow.color.setScalar(0.65 + 0.35 * Math.sin(t * 2.6));
  });
  // company and things to use; the two warp tiles carry the player from wall to wall
  r.company(
    'Silph researcher',
    'scientist',
    -2.9,
    -1.5,
    0.5,
    'They marched the president up to his office and took the lift keys. Those two at his desk are not staff, whatever their badges say.',
  );
  r.company(
    'Receptionist',
    'beauty',
    -4.2,
    2.05,
    0,
    'Welcome to Silph Co. All appointments are cancelled today. And tomorrow. Please do not ask me why.',
  );
  r.company(
    'Rocket grunt',
    'rocket',
    4.4,
    -4.1,
    -0.3,
    'This door stays shut. Boss’s orders. No Card Key, no entry. And no, I have not lost mine.',
  );
  r.warp(-5.9, 0.7, 5.9, 0.7, 0.45);
  r.use(
    'Look at the Master Ball',
    0.9,
    dz,
    'Master Ball',
    'A purple ball marked with an M: Silph’s prototype, said never to miss. It is chained to the desk.',
    { h: 1.7 },
  );
  r.use(
    'Call the lift',
    -5.75,
    north,
    'Lift',
    'The lift is held on the eleventh floor. Someone has taped a red R over the call button.',
    { h: 2.9 },
  );
  r.use('Try the door', 5.6, north, 'Security door', 'The reader blinks red: CARD KEY REQUIRED.', {
    h: 2.9,
  });
  r.use(
    'Read the visitors’ book',
    -4.2,
    2.9,
    'Front desk',
    'The last signatures in the book: “Jessie”, “James”, and a paw print.',
    { reach: 1.5, h: 1.5 },
  );
  r.use(
    'Look at the screen',
    4.6,
    -1.6,
    'Staff computer',
    'A report, left open: “Porygon project, trial 12. It ate the spreadsheet again.”',
    { reach: 1.9, h: 2.0 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -2.5 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
