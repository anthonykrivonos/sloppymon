// Silph Co., taken over by Team Rocket: the president's desk before a window over Saffron, the
// Master Ball on it, lifts, a locked security door, warp tiles, and Rocket banners on the wall.
import { Room, PI, TAU, arc, roundRect, pill } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import {
  plant,
  sofa,
  roundTable,
  doormat,
  pool,
  pokeball,
  windowN,
  showcase,
  terminal,
  WHITE,
} from './props.js';
import { desk } from './lab.js';
import { stairwell } from './homes.js';
import { fighters } from './trainers.js';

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
import { standard } from './standards.js';
// Team Rocket's R, on a black banner.
export function rocketBanner(r, x, y0, y1, z, w) {
  standard(r, x, y0, y1, z, w, '#343a39', 'rocket');
}
// A lift: two steel doors, a call button, the floor lamps above.
export function lift(r, x, z) {
  r.box(ink(IRON, 'south'), x, 0, z + 0.04, 1.7, 2.5, 0.08, { r: 0.008, stock: 'brushed' });
  for (const s of [-1, 1])
    r.box(ink(STEEL, 'south'), x + s * 0.37, 0.04, z + 0.07, 0.7, 2.2, 0.06, {
      stock: 'brushed',
      flow: [0, 1, 0],
      r: 0.009,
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
  r.rect(ink(IRON, 'up'), x, z + 0.5, 1.6, 0.7, FLOOR + 0.003, { stock: 'brushed' });
  for (let i = 0; i < 5; i++)
    r.rect(ink('#555e62'), x, z + 0.13 + i * 0.024, 1.54, 0.007, FLOOR + 0.004, {
      stock: 'rubber',
    });
}
// The security door, shut: it wants a Card Key.
export function vaultDoor(r, x, z) {
  r.box(ink(IRON, 'south'), x, 0, z + 0.04, 1.5, 2.4, 0.08, { r: 0.02 });
  r.box(ink('#7d8fa6', 'south'), x, 0.04, z + 0.08, 1.2, 2.2, 0.06, {
    r: 0.008,
    stock: 'brushed',
    flow: [0, 1, 0],
  });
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

// The top floor: the president's office, where Jessie and James have him at his desk.
function office() {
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
  r.box(ink(TEAL, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });

  // the window over the city
  windowN(r, 0, 2.6, 6.6, 2.5, { z: north, outlook: 2, bars: 5, cross: false, frame: '#8e9b9a' });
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
    'Secretary',
    'beauty',
    -4.2,
    2.05,
    0,
    'The president’s diary is cancelled today. And tomorrow. Those two walked in as if they owned the place. Please do something.',
  );
  r.company(
    'Silph’s president',
    'gentleman',
    2.1,
    -3.3,
    -0.5,
    'They want the Master Ball, and the plans with it. I told them it is not finished. They said they would wait, and put their feet on my desk.',
  );
  // The service is the existing Jessie & James encounter. Cast the partner too, without
  // changing progression, a flag or a line from the scene.
  r.company('James', 'james', 1.05, -1.9, -0.38, '');
  Object.assign(r.cast.at(-1),{castPerson:'james',castOnly:true});
  // the way in is the warp tile from the laboratory; the lift goes down to the lobby
  r.stairs('Step on the warp tile', -5.9, 0.7, 3, [4.9, 0.7], { reach: 1.1, h: 1.0 });
  r.stairs('Take the lift down', -5.75, north, 1, [-2.9, -3.4], { reach: 1.9, h: 2.9 });
  r.use(
    'Look at the warp tile',
    5.9,
    0.7,
    'Warp tile',
    'It hums, but nothing happens. Whoever came through last switched the far end off behind them.',
    { reach: 1.1, h: 1.0 },
  );
  r.use(
    'Look at the Master Ball',
    0.9,
    dz,
    'Master Ball',
    'A purple ball marked with an M: Silph’s prototype, said never to miss. It is chained to the desk.',
    { h: 1.7 },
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

// A stack of crates with Team Rocket's mark.
function crates(r, x, z) {
  for (const [dx, dz, y, w] of [
    [0, 0, 0, 0.9],
    [0.95, 0.1, 0, 0.9],
    [0.45, 0.05, 0.87, 0.8],
  ]) {
    r.box(ink('#c9a26b'), x + dx, y, z + dz, w, w * 0.96, w, { r: 0.03 });
    r.panel(
      ink('#b38a52', 'south'),
      x + dx,
      y + w * 0.48,
      w * 0.8,
      w * 0.1,
      z + dz + w / 2 + 0.002,
    );
    r.wall(
      ink('#e8323f', 'south'),
      arc(x + dx, y + w * 0.5, w * 0.2, 0, TAU, 14),
      z + dz + w / 2 + 0.004,
    );
  }
  r.shadow(x + 0.45, z + 0.05, 2.0, 1.0, { a: 0.3 });
  r.solid(x + 0.45, z + 0.05, 1.95, 1.0);
}
/** The floors below the office: 1 the lobby, 2 the offices, 3 the laboratory. */
function silphFloor(n) {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    who = fighters('silph'),
    WALL = { upper: '#f1f5f9', dado: STEEL, rail: TEAL, base: IRON, cap: '#f1f5f9' };
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.15,
    wall: WALL,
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
  r.box(ink(TEAL, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  if (n > 1) {
    stairwell(r, -hw, -5.2, north, -2.9, 5.0, WALL, -1, { down: true, to: n - 1 });
    r.stairs('Go downstairs', -6.1, -2.7, n - 1, [6.1, -2.0], { h: 2.6 });
  }
  if (n < 3) {
    stairwell(r, 5.2, hw, north, -2.9, 5.0, WALL, 1, { to: n + 1 });
    r.stairs('Go upstairs', 6.1, -2.7, n + 1, [-6.1, -2.0], { h: 2.6 });
  }
  if (n === 1) {
    doormat(r, NAVY, { edge: '#dfeaf5' });
    // the company's mark between the two lifts, and on the floor before the door
    r.box(ink('#dfe8f1', 'south'), 0, 1.45, north + 0.03, 2.5, 2.7, 0.06, { r: 0.03 });
    logo(
      (c, pts, level, f) => r.wall(ink(c, 'south'), pts, north + 0.062 + level * 0.002, f),
      0,
      2.8,
      0.95,
    );
    r.glow(ink('#dff3ff', 'raw'), 0, 2.8, north + 0.2, 2.4, { k: 0.12 });
    lift(r, -2.9, north);
    lift(r, 2.9, north);
    logo(
      (c, pts, level, f) =>
        r.floor(
          ink(c, 'up'),
          pts.map(([u, v]) => [u, 1.6 - v]),
          FLOOR + 0.003 + level * 0.0015,
          f,
        ),
      0,
      0,
      1.3,
      '#9fd8d0',
      '#eef2f6',
    );
    // reception, and somewhere to wait
    r.slab(ink(WHITE), -4.1, 0, 0.9, 3.4, 1.02, 0.9, { cr: 0.2, r: 0.03, m: 'gloss' });
    r.slab(ink(TEAL), -4.1, 0.45, 0.904, 3.42, 0.1, 0.91, { cr: 0.205, r: 0.004, m: 'gloss' });
    r.slab(ink('#e9eef4'), -4.7, 1.02, 0.8, 0.7, 0.44, 0.07, { cr: 0.03, r: 0.02, m: 'gloss' });
    r.panel(ink('#7df2e6', 'raw', 1.2), -4.7, 1.26, 0.58, 0.32, 0.762, { m: 'glow' });
    r.shadow(-4.1, 0.9, 3.4, 0.9, { a: 0.28 });
    r.solid(-4.1, 0.9, 3.4, 0.9);
    sofa(r, 4.4, 0.4, 2.4, { body: '#e9eef4', cushion: NAVY });
    sofa(r, 6.0, 1.9, 2.0, { ry: -PI / 2, body: '#e9eef4', cushion: NAVY });
    roundTable(r, 4.4, 1.9, 0.5, 0.45);
    crates(r, -0.9, north + 0.75);
    for (const [x, z] of [
      [-6.3, -4.4],
      [-5.0, north + 0.5],
      [4.6, north + 0.5],
      [-6.3, 3.9],
      [6.3, 3.9],
    ])
      plant(r, x, z, { kind: 'broad', s: 1.05, pot: WHITE, band: TEAL });
    r.fighter(who['rocket-lift'], 2.9, -4.0, 0);
    r.company(
      'Receptionist',
      'beauty',
      -4.1,
      0.1,
      0,
      'Welcome to Silph Co. All appointments are cancelled today. And tomorrow. Please do not ask me why. …The stairs are in the corner.',
    );
    r.company(
      'Silph worker',
      'scientist',
      -6.0,
      2.9,
      1.2,
      'Shh. I am a plant. I have been a plant since they came through the door. Plants are not asked for their keys.',
    );
    r.use(
      'Call the lift',
      -2.9,
      north,
      'Lift',
      'The button stays dark. A card on the door: KEY HOLDERS ONLY. Somebody has drawn a red R over it.',
      { h: 2.9 },
    );
    r.use(
      'Read the board',
      0,
      north,
      'Silph Co.',
      'Lobby. Offices. Laboratory. And at the top, in gold: THE PRESIDENT. A red sticker across the lot: UNDER NEW MANAGEMENT.',
      { reach: 1.9, h: 4.2 },
    );
  } else if (n === 2) {
    // offices: a row of desks under the windows, two more out on the floor
    for (const x of [-2.9, 0.2, 3.3]) {
      windowN(r, x, 2.9, 1.8, 1.4, { z: north, bars: 2, sky: ['#8fd3ff', '#e3f6ff'] });
      desk(r, x, north + 0.75, { dex: false });
    }
    for (const x of [-2.4, 2.4]) {
      desk(r, x, 1.0, { dex: false });
      r.box(ink(STEEL), x, 0, 0.42, 2.7, 1.25, 0.1, { r: 0.03 });
      r.box(ink(TEAL), x, 1.25, 0.42, 2.74, 0.06, 0.14, { r: 0.02 });
      r.solid(x, 0.42, 2.7, 0.1);
    }
    r.cyl(ink(WHITE), 6.3, 0, 1.6, 0.2, 0.95, { seg: 12, b: 0.03, m: 'gloss' });
    r.cyl(ink('#9fdcff'), 6.3, 0.95, 1.6, 0.17, 0.4, { seg: 12, b: 0.06, m: 'gloss' });
    r.blot(6.3, 1.6, 0.26, { a: 0.26 });
    r.solid(6.3, 1.6, 0.5, 0.5);
    crates(r, -5.9, 2.6);
    plant(r, 6.3, 3.9, { kind: 'broad', s: 1.05, pot: WHITE, band: TEAL });
    r.fighter(who.scientist, 0.2, -3.5, 0);
    r.fighter(who['rocket-office'], 0, 2.6, 0);
    r.company(
      'Office worker',
      'clerk',
      -2.4,
      1.75,
      0,
      'I am to sit here and type as if nothing were wrong. I have typed “help” four hundred times.',
    );
    r.company(
      'Office worker',
      'gentleman',
      3.3,
      -3.5,
      0,
      'They took the lift keys first. Whoever planned this has been in the building before.',
    );
    r.use(
      'Look at the screen',
      -2.9,
      north + 0.75,
      'Screen',
      'A spreadsheet: POTION sales by town. Somebody has added a row at the bottom in red: MASTER BALL — units: 1.',
      { reach: 1.5, h: 1.9 },
    );
  } else {
    // the laboratory: benches, the prototypes under glass, the locked door, and a warp tile
    r.box(ink('#e9eef4'), -1.9, 0, north + 0.5, 5.2, 0.9, 0.8, { r: 0.03, m: 'gloss' });
    r.box(ink(TEAL), -1.9, 0.9, north + 0.5, 5.3, 0.05, 0.86, { r: 0.02, m: 'gloss' });
    [
      ['#ff8fb0', -4.0],
      ['#7fd08a', -3.4],
      ['#59b8f5', -2.6],
      ['#f7cf3d', -1.9],
      ['#c9a6ff', -1.0],
      ['#59b8f5', -0.2],
    ].forEach(([c, x], i) => {
      r.cyl(ink('#eef6fa'), x, 0.95, north + 0.5, 0.1, 0.2 + (i % 3) * 0.07, {
        seg: 10,
        b: 0.03,
        m: 'gloss',
      });
      r.cyl(ink(c), x, 0.96, north + 0.5, 0.085, 0.1 + (i % 2) * 0.06, { seg: 10, b: 0.02 });
    });
    r.shadow(-1.9, north + 0.55, 5.2, 0.8, { a: 0.28 });
    r.solid(-1.9, north + 0.5, 5.2, 0.8);
    for (const [x, top] of [
      [-2.6, '#7b4fc9'],
      [-1.0, '#3f8fd6'],
      [0.6, '#f2c14e'],
    ])
      showcase(r, x, 0.9, { w: 0.8, d: 0.6 }, (y) =>
        pokeball(r, x, y + 0.16, 0.9, 0.16, { top, seg: 14 }),
      );
    vaultDoor(r, 2.9, north);
    warp(r, 5.9, 0.7);
    crates(r, -5.6, 2.9);
    terminal(r, 5.9, -1.6, { ry: -PI / 2, trim: TEAL });
    r.fighter(who['rocket-lab'], -1.6, -2.4, 0.2);
    r.fighter(who['rocket-door'], 3.9, -1.4, -0.6);
    r.company(
      'Silph researcher',
      'scientist',
      -4.4,
      -3.6,
      0.4,
      'The tile by the east wall carries you to the president’s floor. It was meant to save him the stairs. Now it saves them the stairs.',
    );
    r.stairs('Step on the warp tile', 5.9, 0.7, 4, [-4.9, 0.7], { reach: 1.1, h: 1.0 });
    r.use(
      'Try the door',
      2.9,
      north,
      'Security door',
      'The reader blinks red: CARD KEY REQUIRED.',
      {
        h: 2.9,
      },
    );
    r.use(
      'Look at the prototypes',
      -1.0,
      0.9,
      'Prototypes',
      'Three balls under glass, each with a tag: “catches 3 in 4”, “catches 9 in 10”, and on the purple one only “M”.',
      { reach: 1.5, h: 2.1 },
    );
  }
  pool(r, 0, 0.6, 3.2, '#eaf6ff', 0.08, 2.2);
  const pulse = r.own('glow:pulse'),
    warpGlow = r.own('glow:warp');
  r.tick((t) => {
    pulse.color.setScalar(0.55 + 0.45 * (Math.sin(t * 4) > 0 ? 1 : 0.3));
    warpGlow.color.setScalar(0.65 + 0.35 * Math.sin(t * 2.6));
  });
  return {
    obj: r.build(),
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
/** Silph Co.: four floors, from the lobby to the president's office. */
export function silph(b, floor = 1) {
  return floor === 4 ? office() : silphFloor(floor);
}
