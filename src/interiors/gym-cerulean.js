// Cerulean Gym, Misty: a swimming pool. A walkway runs between two basins to the far deck where
// Misty waits; lane ropes, starting blocks, ladders, a lifeguard's chair.
import { Room, PI, TAU, arc, sheer } from './kit.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { doormat, plant, WHITE } from './props.js';
import { statues, badge, mark, guide } from './gymkit.js';
import { fighters } from './trainers.js';

const WHO = fighters('gym-cerulean');

const BLUE = '#2f9fd6',
  DEEP = '#1f7fb5',
  AQUA = '#7fd3ee';

// One basin: tiled walls and bed, lane lines, the water, and a white rim.
function basin(r, x0, x1, z0, z1) {
  const depth = -0.95,
    xc = (x0 + x1) / 2,
    zc = (z0 + z1) / 2,
    wallCol = dye('tile', '#93bfca', 'south'),
    y = FLOOR;
  r.floor(
    dye('tile', '#84bbc9', 'up'),
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    depth,
  );
  for (let i = 1; i < 3; i++)
    r.rect(ink('#3f9fd0', 'up'), x0 + ((x1 - x0) * i) / 3, zc, 0.12, z1 - z0 - 0.6, depth + 0.004);
  // the four walls of the basin face inwards
  r.wall(
    wallCol,
    [
      [x0, depth],
      [x1, depth],
      [x1, y],
      [x0, y],
    ],
    z0,
  );
  r.flat(
    ink('#8fd3ea', 'south'),
    [
      [x0, depth],
      [x1, depth],
      [x1, y],
      [x0, y],
    ],
    (u, v) => [u, v, z1],
    [0, 0, -1],
  );
  r.side(
    ink('#9cdcf0', 'west'),
    [
      [z0, depth],
      [z1, depth],
      [z1, y],
      [z0, y],
    ],
    x0,
    1,
  );
  r.side(
    ink('#9cdcf0', 'east'),
    [
      [z0, depth],
      [z1, depth],
      [z1, y],
      [z0, y],
    ],
    x1,
    -1,
  );
  // water
  const a = sheer(ink('#37b4ea'), 0.6),
    b = sheer(ink('#5fcdf5'), 0.52);
  r.floor(
    a,
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    -0.13,
    { m: 'glass', cols: [b, b, a, a] },
  );
  // rim
  const rim = dye('porcelain', WHITE);
  r.box(rim, xc, y - 0.03, z0 - 0.07, x1 - x0 + 0.36, 0.07, 0.2, { r: 0.03, m: 'gloss' });
  r.box(rim, xc, y - 0.03, z1 + 0.07, x1 - x0 + 0.36, 0.07, 0.2, { r: 0.03, m: 'gloss' });
  r.box(rim, x0 - 0.07, y - 0.03, zc, 0.2, 0.07, z1 - z0 + 0.04, { r: 0.03, m: 'gloss' });
  r.box(rim, x1 + 0.07, y - 0.03, zc, 0.2, 0.07, z1 - z0 + 0.04, { r: 0.03, m: 'gloss' });
  // lane ropes with floats
  for (let i = 1; i < 3; i++) {
    const lx = x0 + ((x1 - x0) * i) / 3;
    r.rod(ink('#f4f8fb'), [lx, -0.1, z0 + 0.1], [lx, -0.1, z1 - 0.1], 0.012, {
      seg: 4,
      cap: false,
    });
    for (let k = 0; k < 13; k++) {
      const fz = z0 + 0.3 + (k * (z1 - z0 - 0.6)) / 12;
      r.ball(ink(k % 2 ? '#e8483f' : WHITE), lx, -0.09, fz, 0.07, 0.06, 0.11, {
        seg: 6,
        rings: 4,
        m: 'gloss',
      });
    }
  }
  // moving light on the water
  for (let k = 0; k < 9; k++) {
    const gx = x0 + 0.5 + ((k * 0.61803) % 1) * (x1 - x0 - 1),
      gz = z0 + 0.4 + ((k * 0.3819 + 0.2) % 1) * (z1 - z0 - 0.8);
    r.glow(ink('#dffaff', 'raw'), gx, -0.12, gz, 0.5 + (k % 3) * 0.16, {
      face: 'up',
      k: 0.2,
      rz: 0.2 + (k % 2) * 0.08,
      m: 'halo:water' + (k % 2),
    });
  }
  r.solid(xc, zc, x1 - x0 + 0.2, z1 - z0 + 0.2);
}
export function startBlock(r, x, z, n) {
  r.box(ink(WHITE), x, 0.02, z, 0.6, 0.34, 0.6, { r: 0.04, m: 'gloss' });
  r.box(ink(BLUE), x, 0.34, z - 0.02, 0.62, 0.07, 0.62, { r: 0.025, rx: -0.12, m: 'gloss' });
  for (let i = 0; i < n; i++)
    r.wall(ink(DEEP, 'south'), arc(x - (n - 1) * 0.06 + i * 0.12, 0.2, 0.04, 0, TAU, 8), z + 0.302);
  r.shadow(x, z, 0.6, 0.6, { a: 0.26, soft: 0.2 });
}
export function ladder(r, x, z, dir) {
  for (const s of [-1, 1]) {
    r.pipe(
      dye('brushed', '#bdc5c3'),
      [
        [x + dir * 0.3, 0.05, z + s * 0.22],
        [x + dir * 0.3, 0.75, z + s * 0.22],
        [x, 0.85, z + s * 0.22],
        [x - dir * 0.25, 0.6, z + s * 0.22],
        [x - dir * 0.25, -0.7, z + s * 0.22],
      ],
      0.025,
      { seg: 6, m: 'gloss' },
    );
  }
  for (let i = 0; i < 3; i++)
    r.rod(
      dye('brushed', '#bdc5c3'),
      [x - dir * 0.25, -0.1 - i * 0.24, z - 0.22],
      [x - dir * 0.25, -0.1 - i * 0.24, z + 0.22],
      0.02,
      { seg: 5, m: 'gloss' },
    );
}
// The lifeguard's high chair.
export function highChair(r, x, z) {
  const k = dye('enamel', WHITE);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      r.rod(k, [x + sx * 0.42, 0, z + sz * 0.4], [x + sx * 0.26, 1.5, z + sz * 0.24], 0.035, {
        seg: 6,
        m: 'gloss',
      });
  for (let i = 1; i < 4; i++)
    r.rod(
      k,
      [x - 0.42 + i * 0.04, i * 0.36, z + 0.4 - i * 0.04],
      [x + 0.42 - i * 0.04, i * 0.36, z + 0.4 - i * 0.04],
      0.025,
      { seg: 5, m: 'gloss' },
    );
  r.slab(ink(BLUE), x, 1.48, z, 0.68, 0.08, 0.62, { cr: 0.06, r: 0.03, bottom: true, m: 'gloss' });
  r.slab(ink(BLUE), x, 1.56, z - 0.27, 0.66, 0.6, 0.08, { cr: 0.04, r: 0.03, m: 'gloss' });
  r.ball(ink('#e8483f'), x + 0.2, 1.64, z + 0.1, 0.13, 0.13, 0.13, {
    seg: 10,
    rings: 6,
    m: 'gloss',
  });
  r.shadow(x, z, 0.9, 0.9, { a: 0.24 });
  r.solid(x, z, 0.9, 0.86);
}
// Staryu's shape, for the wall.
export function star(r, x, y, z, R, col, gem) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU,
      q = i % 2 ? 0.46 : 1;
    pts.push([x + Math.sin(a) * R * q, y + Math.cos(a) * R * q]);
  }
  r.wall(ink(col, 'south'), pts, z, { concave: true, m: 'gloss' });
  r.wall(ink('#f2c14e', 'south'), arc(x, y, R * 0.3, 0, TAU, 14), z + 0.002, { m: 'gloss' });
  r.wall(dye('crystal', gem, 'south'), arc(x, y, R * 0.2, 0, TAU, 12), z + 0.004, { m: 'gloss' });
}

/** Cerulean Gym. */
export function gymCerulean() {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    zN = -2.5,
    zS = 2.0,
    pier = 1.35,
    inPool = (x, z) => Math.abs(x) > pier && Math.abs(x) < 6.35 && z > zN && z < zS;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    pit: -3,
    dadoH: 1.3,
    wall: { upper: '#effaff', dado: AQUA, rail: BLUE, base: DEEP, cap: '#effaff' },
  });
  // waves along the walls
  for (let i = 0; i < 28; i++)
    r.wall(
      ink(i % 2 ? '#bfe9f8' : '#9cdcf2', 'south'),
      arc(-6.75 + i * 0.5, 1.39, 0.36, 0, PI, 8),
      north + 0.004 + (i % 2) * 0.002,
    );
  r.box(ink(BLUE, 'south'), 0, 4.1, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 0.5,
    cols: ['#f6fcff', '#e0f3fb'],
    grout: '#bfe0ee',
    skip: inPool,
    gap: 0.016,
  });
  doormat(r, BLUE);
  statues(r, {
    stone: '#cfe3ee',
    pale: '#eaf6fb',
    base: '#7fb6cf',
    gym: 'Cerulean Gym',
    plate:
      'Cerulean City Sloppymon Gym. Leader: Misty, the mermaid with a temper like the tide. Winners so far: Blue.',
  });

  basin(r, -6.35, -pier, zN, zS);
  basin(r, pier, 6.35, zN, zS);
  // the walkway: a blue runner with white edges
  r.rect(ink('#4fb3ee', 'up'), 0, (zN + zS) / 2, 1.7, zS - zN + 0.9, FLOOR + 0.003);
  for (const s of [-1, 1])
    r.rect(ink(WHITE, 'up'), s * 0.76, (zN + zS) / 2, 0.08, zS - zN + 0.9, FLOOR + 0.0045);
  for (let i = 0; i < 3; i++) {
    startBlock(r, -5.4 + i * 1.6, zS + 0.75, i + 1);
    startBlock(r, 2.2 + i * 1.6, zS + 0.75, i + 4);
  }
  r.solid(-3.8, zS + 0.75, 3.8, 0.6);
  r.solid(3.8, zS + 0.75, 3.8, 0.6);
  ladder(r, -6.35, 0.6, -1);
  ladder(r, 6.35, -1.2, 1);
  // floats in the water
  r.lathe(
    ink('#e8483f'),
    -3.4,
    -0.11,
    -0.9,
    [
      [0.2, 0, 's'],
      [0.3, -0.07, 's'],
      [0.4, 0, 's'],
      [0.3, 0.07, 's'],
      [0.2, 0, 's'],
    ],
    { seg: 16, m: 'gloss' },
  );
  r.lathe(
    ink(WHITE),
    -3.4,
    -0.11,
    -0.9,
    [
      [0.2, 0, 's'],
      [0.3, -0.07, 's'],
      [0.4, 0, 's'],
      [0.3, 0.075, 's'],
      [0.2, 0, 's'],
    ],
    { seg: 4, a0: 0.2, a1: 0.9, m: 'gloss' },
  );
  [
    ['#ffd84a', 3.2, 0.9, 0.3],
    ['#ff8fb0', 5.0, -1.3, 0.24],
  ].forEach(([c, x, z, s]) => {
    r.ball(ink(c), x, -0.13 + s * 0.6, z, s, s, s, { seg: 14, rings: 8, m: 'gloss' });
    r.lathe(
      ink(WHITE),
      x,
      -0.13 + s * 0.6,
      z,
      [
        [1, -0.25, 's'],
        [1.005, 0, 's'],
        [1, 0.25, 's'],
      ],
      { seg: 14, sx: s, sy: s, sz: s, m: 'gloss' },
    );
  });

  // Misty's deck: her mark, the Cascade Badge between two Staryu, benches and towels
  mark(r, 0, -3.9, 1.15, [BLUE, '#eaf8ff', AQUA]);
  badge(r, 'cascade', 0, 3.5, north, 0.8, { rim: BLUE, field: '#f4fbff', glow: '#dff6ff' });
  for (const s of [-1, 1]) {
    star(r, s * 2.6, 3.3, north + 0.01, 0.62, '#e6c07a', '#e8483f');
    star(r, s * 4.6, 2.9, north + 0.01, 0.4, '#e6c07a', '#e8483f');
  }
  highChair(r, 4.4, -4.1);
  // a rack of towels and a pile of kickboards
  r.box(ink(WHITE), -4.6, 0, -4.75, 1.5, 0.9, 0.4, { r: 0.04, m: 'gloss' });
  for (let i = 0; i < 4; i++)
    r.slab(
      ink(['#ffd84a', '#ff8fb0', '#7fd3ee', WHITE][i]),
      -5.1 + i * 0.34,
      0.9,
      -4.75,
      0.3,
      0.1 + (i % 2) * 0.05,
      0.34,
      { cr: 0.04, r: 0.03, seg: 2 },
    );
  r.shadow(-4.6, -4.7, 1.5, 0.4, { a: 0.26 });
  r.solid(-4.6, -4.75, 1.5, 0.45);
  for (let i = 0; i < 4; i++)
    r.slab(ink(i % 2 ? '#ffd84a' : '#4fb3ee'), -2.7, 0.02 + i * 0.06, -4.7, 0.5, 0.06, 0.7, {
      cr: 0.1,
      r: 0.02,
      ry: i * 0.08,
    });
  r.shadow(-2.7, -4.7, 0.5, 0.7, { a: 0.22 });
  r.solid(-2.7, -4.7, 0.5, 0.7);
  plant(r, -6.35, -4.2, { kind: 'palm', s: 1.1, pot: WHITE });
  plant(r, 6.35, 4.0, { kind: 'palm', s: 1.0, pot: WHITE });
  plant(r, -6.35, 4.0, { kind: 'palm', s: 1.0, pot: WHITE });

  // the light on the water drifts
  const w0 = r.own('halo:water0'),
    w1 = r.own('halo:water1');
  r.tick((t, parts) => {
    const a = parts['halo:water0'],
      b = parts['halo:water1'];
    a.position.set(Math.sin(t * 0.35) * 0.35, 0, Math.cos(t * 0.27) * 0.22);
    b.position.set(Math.cos(t * 0.31) * -0.3, 0, Math.sin(t * 0.4) * 0.26);
    a.updateMatrix();
    b.updateMatrix();
    w0.opacity = 0.75 + 0.25 * Math.sin(t * 1.3);
    w1.opacity = 0.75 + 0.25 * Math.cos(t * 1.1);
  });
  // company and things to use
  guide(
    r,
    'Hiya, champ in the making! Misty’s team lives in the water, and water carries a current beautifully. Let Ickatchu off the lead.',
  );
  r.fighter(WHO.luis, -0.5, -0.2, PI / 2);
  r.fighter(WHO.diana, 3.2, -3.5, -0.6);
  r.use(
    'Look at the pool',
    -3.8,
    2.0,
    'Pool',
    'The water is so clear that the lane lines look painted on the surface. A red ring drifts where a class has just finished.',
    { h: 0.9 },
  );
  r.use(
    'Look at the high chair',
    4.4,
    -4.1,
    'Lifeguard’s chair',
    'Carved into the arm: “No running. No diving. No Magikarp jokes.”',
    { h: 2.6 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -3.9 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
