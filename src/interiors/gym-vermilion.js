// Vermilion Gym, Lt. Surge: fifteen bins in rows, and behind them the electric gate: two pylons
// with lightning between their heads. Past the gate, Surge among his generators.
import { Room, PI, TAU, arc, dice } from './kit.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { doormat } from './props.js';
import { statues, badge, mark, guide } from './gymkit.js';
import { fighters } from './trainers.js';

const WHO = fighters('gym-vermilion');

const YELLOW = '#f7cf3d',
  STEEL = '#c9d1da',
  IRON = '#5b6675',
  ARMY = '#7f9c78';
const BOLT = [0.12, 1, -0.5, 0.05, -0.05, 0.05, -0.28, -1, 0.5, 0.22, 0.06, 0.22, 0.38, 1];
/** A lightning bolt as a flat shape of half-height s around x, y. */
export function bolt(x, y, s) {
  const pts = [];
  for (let i = 0; i < BOLT.length; i += 2) pts.push([x + BOLT[i] * s, y + BOLT[i + 1] * s]);
  return pts;
}
export function bin(r, x, z, open) {
  const k = dye('brushed', STEEL);
  r.cyl(k, x, 0, z, 0.29, 0.74, { rt: 0.33, seg: 12, b: 0.02, m: 'gloss' });
  for (const y of [0.2, 0.5])
    r.lathe(
      dye('brushed', '#aab4bf'),
      x,
      y,
      z,
      [
        [0.305 + y * 0.055, 0],
        [0.32 + y * 0.055, 0.02, 's'],
        [0.305 + y * 0.055, 0.04],
      ],
      { seg: 12, m: 'gloss' },
    );
  const lid = [
    [0.36, 0],
    [0.36, 0.035, 'b'],
    [0.33, 0.06],
    [0.1, 0.11, 's'],
    [0, 0.115],
  ];
  if (open) {
    r.lathe(k, x + 0.2, 0.86, z - 0.12, lid, { seg: 12, rz: -0.9, m: 'gloss' });
    r.floor(ink('#7dffb0', 'raw', 1.6), arc(x, z, 0.26, 0, TAU, 12), 0.7, { m: 'glow:pulse' });
    r.glow(ink('#7dffb0', 'raw'), x, 0.95, z + 0.1, 0.6, { k: 0.22 });
  } else {
    r.lathe(k, x, 0.74, z, lid, { seg: 12, m: 'gloss' });
    r.pipe(
      k,
      [
        [x - 0.077, 0.835, z],
        [x - 0.062, 0.9, z],
        [x + 0.063, 0.9, z],
        [x + 0.077, 0.835, z],
      ],
      0.013,
      { seg: 7, steps: 10 },
    );
  }
  r.blot(x, z, 0.4, { a: 0.3 });
  r.solid(x, z, 0.66, 0.66);
}
// A stripe of yellow and black on the floor, from a to b along x at depth z (or along z at x).
export function hazard(r, x0, x1, z0, z1, y) {
  const alongX = x1 - x0 > z1 - z0,
    len = alongX ? x1 - x0 : z1 - z0,
    n = Math.max(2, Math.round(len / 0.3));
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      c = ink(i % 2 ? '#2c313b' : YELLOW, 'up');
    alongX
      ? r.rect(c, x0 + ((a + b) / 2) * len, (z0 + z1) / 2, (b - a) * len, z1 - z0, y)
      : r.rect(c, (x0 + x1) / 2, z0 + ((a + b) / 2) * len, x1 - x0, (b - a) * len, y);
  }
}
// One side of the gate: a steel fence from the wall to the pylon.
export function fence(r, x0, x1, z) {
  const xc = (x0 + x1) / 2,
    w = Math.abs(x1 - x0);
  r.box(ink(IRON), xc, 0, z, w, 0.16, 0.2, { r: 0.02 });
  for (let i = 0; i <= Math.round(w / 1.3); i++)
    r.cyl(ink('#aab4bf'), Math.min(x0, x1) + (i * w) / Math.round(w / 1.3), 0.1, z, 0.05, 1.45, {
      seg: 8,
      b: 0.01,
      m: 'gloss',
    });
  for (const y of [0.55, 1.45])
    r.box(ink('#aab4bf'), xc, y, z, w, 0.07, 0.07, { r: 0.02, m: 'gloss' });
  for (let i = 0; i < Math.round(w / 0.26); i++)
    r.box(ink('#b9c2cc'), Math.min(x0, x1) + 0.13 + i * 0.26, 0.6, z, 0.025, 0.86, 0.025, { r: 0 });
  r.box(ink(YELLOW), xc, 0.86, z + 0.05, w - 0.5, 0.26, 0.03, { r: 0.01 });
  for (let i = 0; i < Math.floor((w - 0.6) / 0.36); i++)
    r.wall(
      ink('#2c313b', 'south'),
      [
        [xc - w / 2 + 0.36 + i * 0.36, 0.86],
        [xc - w / 2 + 0.52 + i * 0.36, 0.86],
        [xc - w / 2 + 0.66 + i * 0.36, 1.12],
        [xc - w / 2 + 0.5 + i * 0.36, 1.12],
      ],
      z + 0.067,
    );
  r.shadow(xc, z, w, 0.2, { a: 0.24, soft: 0.2 });
  r.solid(xc, z, w, 0.2);
}
export function pylon(r, x, z) {
  r.slab(ink(IRON), x, 0, z, 0.74, 0.5, 0.74, { cr: 0.08, r: 0.03 });
  for (let i = 0; i < 4; i++)
    r.wall(
      ink(i % 2 ? '#2c313b' : YELLOW, 'south'),
      [
        [x - 0.3 + i * 0.15, 0.12],
        [x - 0.15 + i * 0.15, 0.12],
        [x - 0.15 + i * 0.15, 0.38],
        [x - 0.3 + i * 0.15, 0.38],
      ],
      z + 0.372,
    );
  r.cyl(dye('brushed', STEEL), x, 0.48, z, 0.15, 2.05, { rt: 0.11, seg: 12, b: 0.02, m: 'gloss' });
  for (let i = 0; i < 5; i++)
    r.lathe(
      dye('porcelain', '#be9358'),
      x,
      1.55 + i * 0.17,
      z,
      [
        [0.14, 0, 's'],
        [0.24, 0.045, 's'],
        [0.14, 0.09, 's'],
      ],
      { seg: 14, m: 'gloss' },
    );
  r.ball(ink('#fff6b8', 'raw', 1.5), x, 2.72, z, 0.24, 0.24, 0.24, {
    seg: 14,
    rings: 8,
    m: 'glow',
  });
  r.ball(ink('#7dffb0', 'raw', 1.6), x, 0.62, z + 0.16, 0.05, 0.05, 0.03, {
    seg: 6,
    rings: 4,
    m: 'glow:pulse',
  });
  r.glow(ink('#ffe98a', 'raw'), x, 2.72, z + 0.3, 1.1, { k: 0.3 });
  r.shadow(x, z, 0.74, 0.74, { a: 0.32 });
  r.solid(x, z, 0.74, 0.74);
}
// Lightning from one pylon head to the other; two shapes take turns.
export function lightning(r, x0, x1, y, z, layer, seed) {
  const rnd = dice(seed),
    n = 9,
    col = ink('#fffbd0', 'raw', 2.2);
  let p = [x0, y, z];
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      q =
        i === n
          ? [x1, y, z]
          : [
              x0 + (x1 - x0) * t,
              y + Math.sin(t * PI) * 0.34 + (rnd() - 0.5) * 0.44,
              z + (rnd() - 0.5) * 0.3,
            ];
    r.rod(col, p, q, 0.03, { seg: 5, m: layer, rt: 0.03 });
    if (i % 3 === 0 && i < n)
      r.rod(
        col,
        q,
        [q[0] + (rnd() - 0.5) * 0.5, q[1] - 0.2 - rnd() * 0.3, q[2] + (rnd() - 0.5) * 0.2],
        0.018,
        { seg: 4, m: layer, rt: 0.004 },
      );
    p = q;
  }
}
export function generator(r, x, z) {
  r.puck(ink(IRON), x, 0, z, 0.86, 0.16, { r: 0.03, seg: 20 });
  r.lathe(
    ink(ARMY),
    x,
    0.14,
    z,
    [
      [0.78, 0],
      [0.78, 1.5, 's'],
      [0.66, 1.8, 's'],
      [0.36, 1.98, 's'],
      [0, 2.0],
    ],
    { seg: 20, m: 'gloss' },
  );
  for (const y of [0.5, 1.2])
    r.lathe(
      ink('#617a5c'),
      x,
      y,
      z,
      [
        [0.78, 0],
        [0.82, 0.04, 's'],
        [0.78, 0.08],
      ],
      { seg: 20, m: 'gloss' },
    );
  r.wall(ink(YELLOW, 'south'), arc(x, 0.98, 0.26, 0, TAU, 20), z + 0.79, { m: 'gloss' });
  r.wall(ink('#2c313b', 'south'), bolt(x, 0.98, 0.19), z + 0.792, { concave: true });
  r.cyl(ink(STEEL), x, 2.1, z, 0.1, 0.5, { seg: 8, b: 0.01, m: 'gloss' });
  r.ball(ink('#fff6b8', 'raw', 1.4), x, 2.68, z, 0.13, 0.13, 0.13, {
    seg: 10,
    rings: 6,
    m: 'glow:pulse',
  });
  r.pipe(
    dye('rubber', '#3d4450'),
    [
      [x - 0.7, 0.3, z - 0.3],
      [x - 1.1, 0.5, z - 0.5],
      [x - 1.2, 1.6, z - 0.6],
    ],
    0.05,
    { seg: 6 },
  );
  r.shadow(x, z, 1.7, 1.7, { a: 0.3, r: 0.8 });
  r.solid(x, z, 1.6, 1.6);
}

/** Vermilion Gym. */
export function gymVermilion() {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    gate = -2.75;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.2,
    wall: { upper: '#fbf7e4', dado: '#8fb087', rail: YELLOW, base: '#5f7a5a', cap: '#fbf7e4' },
    stripes: { col: '#f3ecc6', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f6efcb', '#ece2b4'],
    grout: '#cfc28a',
  });
  doormat(r, '#e3b92b', { edge: '#2c313b' });
  statues(r, {
    stone: '#c9d1da',
    pale: '#e4e9ee',
    base: '#8e99a6',
    gym: 'Vermilion Gym',
    plate:
      'Vermilion City Sloppymon Gym. Leader: Lt. Surge, the lightning lieutenant. Winners so far: Blue.',
  });
  r.box(ink(YELLOW, 'south'), 0, 4.15, north + 0.012, hw * 2, 0.12, 0.024, { r: 0 });

  // the bins, in three rows of five, inside a yellow frame
  const xs = [-4.4, -2.2, 0, 2.2, 4.4],
    zs = [1.55, 0.15, -1.25];
  r.rect(ink('#d5dbe2', 'up'), 0, 0.15, 11, 4.3, FLOOR + 0.003);
  for (const [x0, x1, z0, z1] of [
    [-5.5, 5.5, 2.26, 2.34],
    [-5.5, 5.5, -2.04, -1.96],
    [-5.54, -5.46, -2, 2.3],
    [5.46, 5.54, -2, 2.3],
  ])
    r.rect(ink(YELLOW, 'up'), (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, FLOOR + 0.005);
  for (const z of zs) for (const x of xs) bin(r, x, z, x === 2.2 && z === 0.15);

  // the gate
  hazard(r, -1.25, 1.25, gate - 0.2, gate + 0.2, FLOOR + 0.006);
  fence(r, -hw, -1.95, gate);
  fence(r, hw, 1.95, gate);
  pylon(r, -1.6, gate);
  pylon(r, 1.6, gate);
  lightning(r, -1.42, 1.42, 2.76, gate, 'glow:arcA', 3);
  lightning(r, -1.42, 1.42, 2.76, gate, 'glow:arcB', 11);
  r.glow(ink('#fff3a0', 'raw'), 0, 2.95, gate + 0.2, 1.9, { k: 0.2, rz: 0.9, m: 'halo:arc' });
  // cables along the floor to the generators
  for (const s of [-1, 1])
    r.pipe(
      ink('#3d4450'),
      [
        [s * 1.9, 0.06, gate - 0.3],
        [s * 2.6, 0.06, gate - 0.9],
        [s * 3.4, 0.06, gate - 1.2],
        [s * 4.0, 0.08, gate - 1.4],
      ],
      0.04,
      { seg: 5 },
    );

  // Surge's floor: a dark plate edged in warning stripes, between two generators
  r.rect(ink('#8e99a6', 'up'), 0, (north + gate) / 2 - 0.1, 6.4, gate - north - 0.5, FLOOR + 0.003);
  hazard(r, -3.2, 3.2, gate - 0.5, gate - 0.36, FLOOR + 0.005);
  hazard(r, -3.3, -3.16, north + 0.3, gate - 0.36, FLOOR + 0.005);
  hazard(r, 3.16, 3.3, north + 0.3, gate - 0.36, FLOOR + 0.005);
  mark(r, 0, -4.1, 1.05, ['#2c313b', YELLOW, '#8e99a6']);
  r.floor(
    ink('#2c313b', 'up'),
    bolt(0, -4.1, 0.42).map((p) => [p[0], -4.1 - (p[1] + 4.1)]),
    FLOOR + 0.009,
    { concave: true },
  );
  generator(r, -5.1, -4.15);
  generator(r, 5.1, -4.15);
  badge(r, 'thunder', 0, 3.55, north, 0.8, { rim: IRON, field: '#fffbe6', glow: '#fff3a0' });
  for (const s of [-1, 1]) {
    r.wall(ink(YELLOW, 'south'), bolt(s * 2.9, 3.2, 0.75), north + 0.006, { concave: true });
    // a high-voltage sign
    r.wall(
      ink(YELLOW, 'south'),
      [
        [s * 2.9 - 0.34, 1.5],
        [s * 2.9 + 0.34, 1.5],
        [s * 2.9, 2.08],
      ],
      north + 0.006,
    );
    r.wall(ink('#2c313b', 'south'), bolt(s * 2.9, 1.7, 0.16), north + 0.008, { concave: true });
  }

  const pulse = r.own('glow:pulse'),
    halo = r.own('halo:arc');
  r.own('glow:arcA');
  r.own('glow:arcB');
  r.tick((t, parts) => {
    // the two shapes change places a few times a second: lively, but no strobe
    const k = Math.floor(t * 3.2) % 3;
    parts['glow:arcA'].visible = k !== 1;
    parts['glow:arcB'].visible = k === 1;
    halo.opacity = 0.7 + 0.3 * Math.sin(t * 6.4);
    pulse.color.setScalar(0.7 + 0.3 * Math.sin(t * 3));
  });
  // company and things to use
  guide(
    r,
    'Hiya, champ in the making! Lt. Surge has one Sloppymon, a Raichu that served beside him. Electricity does little to electricity; ground does not feel it at all.',
  );
  r.fighter(WHO.dwayne, -3.3, 0.85, PI / 2);
  r.fighter(WHO.tucker, 3.3, -0.55, -PI / 2);
  r.fighter(WHO.vince, 5.9, 3.3, -0.8);
  r.use(
    'Look in the bin',
    2.2,
    0.15,
    'Bin',
    'Under the lid a switch glows green. Somebody has found it already today.',
    { reach: 1.3, h: 1.3 },
  );
  r.use(
    'Look in the bin',
    -2.2,
    1.55,
    'Bin',
    'Nothing but crumpled notes. One says: “The second switch is always beside the first.”',
    { reach: 1.3, h: 1.3 },
  );
  r.use(
    'Look at the gate',
    0,
    gate,
    'Electric gate',
    'Two pylons hum either side of the way through. The lightning arcs overhead, well clear of your cap. Just.',
    { reach: 1.3, h: 3.3 },
  );
  r.use(
    'Look at the generator',
    -5.1,
    -4.15,
    'Generator',
    'It thrums through the soles of your shoes. A brass plate: “Property of the Lieutenant. Hands off, soldier.”',
    { reach: 1.7, h: 3.1 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -4.1 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
