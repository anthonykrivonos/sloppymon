// Saffron Gym, Sabrina: nine chambers divided by low walls, each with warp pads glowing in its
// corners. Sabrina stands in the middle one.
import { Room, PI, TAU, arc } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { doormat, pool } from './props.js';
import { statues, badge, mark } from './gymkit.js';

const VIOLET = '#8a68d6',
  DEEP = '#5a3fa3',
  GOLD = '#f2c14e',
  PADS = ['#ff7ad9', '#6fe3ff', '#ffe066', '#8dffb5'];

// A low wall of the chambers, from (x0, z0) to (x1, z1), with a gold top.
export function wall(r, x0, z0, x1, z1) {
  const xc = (x0 + x1) / 2,
    zc = (z0 + z1) / 2,
    w = Math.max(0.24, Math.abs(x1 - x0)),
    d = Math.max(0.24, Math.abs(z1 - z0));
  r.slab(ink(DEEP), xc, 0, zc, w + 0.06, 0.14, d + 0.06, { cr: 0.1, r: 0.02, seg: 2 });
  r.slab(ink(VIOLET), xc, 0.12, zc, w, 0.82, d, { cr: 0.1, r: 0.02, seg: 2 });
  r.slab(ink(GOLD), xc, 0.94, zc, w + 0.07, 0.07, d + 0.07, {
    cr: 0.12,
    r: 0.025,
    seg: 2,
    bottom: true,
    m: 'gloss',
  });
  r.shadow(xc, zc, w, d, { a: 0.26, soft: 0.22 });
  r.solid(xc, zc, w, d);
}
// A line of wall along x at depth z, or along z at x, broken by gaps [from, to].
function run(r, alongX, at, from, to, gaps) {
  let a = from;
  for (const [g0, g1] of [...gaps, [to, to]]) {
    if (g0 - a > 0.3) alongX ? wall(r, a, at, g0, at) : wall(r, at, a, at, g0);
    a = g1;
  }
}
// A warp pad: a dark dish with a core of light and a soft column above it.
export function pad(r, x, z, col, layer) {
  r.puck(ink('#43356e'), x, FLOOR - 0.02, z, 0.46, 0.045, { r: 0.015, seg: 20, m: 'gloss' });
  r.floor(ink(GOLD, 'up'), arc(x, z, 0.4, 0, TAU, 20), FLOOR + 0.027, { m: 'gloss' });
  r.floor(ink(col, 'raw', 1.5), arc(x, z, 0.33, 0, TAU, 20), FLOOR + 0.029, { m: layer });
  r.floor(ink('#ffffff', 'raw', 1.8), arc(x, z, 0.14, 0, TAU, 14), FLOOR + 0.031, { m: layer });
  r.glow(ink(col, 'raw'), x, FLOOR + 0.05, z, 0.85, { face: 'up', k: 0.34 });
  r.glow(ink(col, 'raw'), x, 0.5, z, 0.5, { k: 0.18, rz: 0.95 });
}
// A crystal that floats above a stand.
export function crystal(r, x, z, col) {
  r.puck(ink(DEEP), x, 0, z, 0.3, 0.1, { r: 0.03, seg: 14 });
  r.lathe(
    ink(GOLD),
    x,
    0.08,
    z,
    [
      [0.2, 0],
      [0.07, 0.3, 's'],
      [0.12, 0.62, 's'],
      [0.2, 0.7],
    ],
    { seg: 12, m: 'gloss' },
  );
  r.lathe(
    ink(col, 'raw', 1.25),
    x,
    1.0,
    z,
    [
      [0, 0],
      [0.19, 0.3],
      [0, 0.72],
    ],
    { seg: 6, m: 'glow:float' },
  );
  r.glow(ink(col, 'raw'), x, 1.35, z + 0.2, 0.75, { k: 0.26 });
  r.blot(x, z, 0.34, { a: 0.28 });
  r.solid(x, z, 0.6, 0.6);
}

/** Saffron Gym. */
export function gymSaffron() {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    X = 2.45,
    ZS = 1.65,
    ZN = -1.85;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.1,
    wall: { upper: '#d6c4f2', dado: VIOLET, rail: GOLD, base: DEEP, cap: GOLD },
    stripes: { col: '#c9b4ec', step: 1.0, width: 0.5, top: 0.9 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f1e9ff', '#e2d5fb'],
    grout: '#c7b3ee',
  });
  doormat(r, VIOLET, { edge: '#f6e9a8' });
  statues(r, {
    stone: '#d9cdea',
    pale: '#efe8f8',
    base: '#9a86c9',
    gym: 'Saffron Gym',
    plate:
      'Saffron City Pokémon Gym. Leader: Sabrina, the mistress of the mind. Winners so far: Blue.',
    x: 1.62,
    z: 4.25,
  });

  // the nine chambers: closed, as in the game. Only the pads lead from one to the next.
  run(r, true, ZS, -hw, hw, []);
  run(r, true, ZN, -hw, hw, []);
  for (const s of [-1, 1])
    run(r, false, s * X, north, 5.35, [
      [ZN - 0.12, ZN + 0.12],
      [ZS - 0.12, ZS + 0.12],
    ]);
  // Each pad has one partner of its colour in another chamber. From the door the way to
  // Sabrina is three steps: the only pad, then the far left one, then the near left one.
  const middle = {
      NW: [-4.72, -3.5],
      N: [0, -3.5],
      NE: [4.72, -3.5],
      W: [-4.72, -0.1],
      C: [0, -0.1],
      E: [4.72, -0.1],
      SW: [-4.72, 3.65],
      S: [0, 3.65],
      SE: [4.72, 3.65],
    },
    corner = (cell, c) => {
      const [cx, cz] = middle[cell],
        dx = cx === 0 ? 1.55 : 1.4,
        dz = cz < -2 ? 0.85 : cz > 2 ? 1.05 : 0.9;
      return [cx + (c[1] === 'w' ? -dx : dx), cz + (c[0] === 'n' ? -dz : dz)];
    };
  [
    ['S', 'ne', 'NE', 'sw', '#ff7ad9'],
    ['NE', 'nw', 'W', 'ne', '#6fe3ff'],
    ['W', 'sw', 'C', 'sw', '#f6efff'],
    ['C', 'ne', 'N', 'se', '#ffe066'],
    ['NE', 'se', 'SE', 'ne', '#8dffb5'],
    ['SE', 'sw', 'SW', 'se', '#ff9a5c'],
    ['SW', 'nw', 'NW', 'sw', '#b48cff'],
    ['NW', 'ne', 'N', 'nw', '#ff6b7a'],
    ['N', 'sw', 'E', 'nw', '#5c9bff'],
    ['E', 'se', 'SE', 'nw', '#c8ff6b'],
    ['W', 'nw', 'NW', 'se', '#ffb3e6'],
    ['E', 'sw', 'SW', 'ne', '#7dffea'],
  ].forEach(([a, ca, b, cb, col]) => {
    const p = corner(a, ca),
      q = corner(b, cb);
    pad(r, p[0], p[1], col, 'glow:pads');
    pad(r, q[0], q[1], col, 'glow:pads');
    r.warp(p[0], p[1], q[0], q[1], 0.42);
  });
  // Sabrina's chamber: rings of gold in the floor
  mark(r, 0, -0.1, 1.2, [GOLD, '#f1e9ff', VIOLET, '#f6e9a8', DEEP]);
  // a brass plate on the wall of the first chamber
  r.box(ink(GOLD), -X + 0.13, 0.5, 3.2, 0.03, 0.3, 0.7, { r: 0.01, m: 'gloss' });
  r.use(
    'Read the plate',
    -X + 0.13,
    3.2,
    'Saffron Gym',
    '“No door here opens to a hand. Step on a pad, and the room chooses you.”',
    { reach: 1.3, h: 1.3 },
  );

  // the far wall: heavy curtains, the Marsh Badge, and floating crystals in the corners
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      r.slab(
        ink(i % 2 ? '#7a58c4' : VIOLET, 'south'),
        s * (2.1 + i * 0.36),
        1.19,
        north + 0.1 + (i % 2) * 0.03,
        0.4,
        3.3,
        0.12,
        { cr: 0.05, r: 0.02, seg: 2 },
      );
    r.box(ink(GOLD, 'south'), s * 3.2, 4.45, north + 0.12, 2.9, 0.12, 0.16, {
      r: 0.04,
      m: 'gloss',
    });
    r.lathe(
      ink(GOLD),
      s * 2.0,
      2.3,
      north + 0.2,
      [
        [0.1, 0, 's'],
        [0.2, 0.06, 's'],
        [0.1, 0.12, 's'],
      ],
      { seg: 10, m: 'gloss', rx: PI / 2 },
    );
    crystal(r, s * 6.2, -4.6, s > 0 ? '#ff9ae6' : '#8fe9ff');
    crystal(r, s * 6.2, 4.75, s > 0 ? '#ffe98a' : '#b6ffcf');
  }
  badge(r, 'marsh', 0, 3.4, north, 0.82, { rim: GOLD, field: '#fbf6ff', glow: '#fff0c4', k: 0.2 });
  r.glow(ink('#d9c2ff', 'raw'), 0, 1.2, -0.1, 2.2, { face: 'up', k: 0.1 });
  pool(r, 0, -0.1, 2.6, '#f3e6ff', 0.1);

  const pads = r.own('glow:pads');
  r.own('glow:float');
  r.tick((t, parts) => {
    pads.color.setScalar(0.62 + 0.38 * Math.sin(t * 2.3));
    const f = parts['glow:float'];
    f.position.y = Math.sin(t * 1.2) * 0.07;
    f.updateMatrix();
  });
  // company: one trainer in three of the chambers; two of them give the way away
  r.company(
    'Psychic',
    'psychic',
    4.72,
    -3.5,
    -0.6,
    'Sabrina’s room? From here, the pad in the far left corner. After that I may not say. …The near left one. I said nothing.',
  );
  r.company(
    'Channeler',
    'channeler',
    -4.72,
    -0.1,
    0.5,
    'One pad in this room leads to her: the one in the near left corner. Bugs make her Alakazam flinch… forget that I said so.',
  );
  r.company(
    'Psychic',
    'psychic',
    4.72,
    3.65,
    -0.5,
    'This room leads round in circles. I have been walking them since breakfast. Abra, Kadabra, Alakazam: one mind, three times as strong each time.',
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -0.1 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
