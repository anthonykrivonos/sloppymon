// Celadon Gym, Erika: a garden under glass. Flower beds, clipped trees, a round bed in the
// middle of the path, and Erika on her terrace under an arch of roses.
import { Room, PI, TAU, arc, roundRect, dice } from './kit.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { doormat, windowN, pool, WHITE } from './props.js';
import { statues, badge, guide } from './gymkit.js';
import { fighters } from './trainers.js';

const WHO = fighters('gym-celadon');

const LEAF = '#527848',
  STONE = '#f4ead4',
  SOIL = '#8a6a4c',
  BLOOMS = ['#ff6f7a', '#ffd84a', '#ff9fc4', '#ffffff', '#b98cf0', '#ff9a4a'];

export function flower(r, x, z, col, s = 1, y = 0.12) {
  const h = (0.3 + ((((x * 7.3 + z * 3.1) % 1) + 1) % 1) * 0.14) * s;
  r.rod(ink('#3f9a52'), [x, y, z], [x, y + h, z], 0.014 * s, { seg: 4, cap: false });
  // Five overlapping petal cups around a visible disk; each flower is a different turn.
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + x * 0.63 - z * 0.41,
      sn = Math.sin(a),
      cs = Math.cos(a),
      u = 0.039 * s,
      v = 0.08 * s;
    r.put(
      'matte',
      [
        x,
        y + h,
        z,
        x + v * sn * 0.59 - u * cs,
        y + h + 0.018 * s,
        z + v * cs * 0.59 + u * sn,
        x + v * sn,
        y + h + 0.043 * s,
        z + v * cs,
        x + v * sn * 0.59 + u * cs,
        y + h + 0.018 * s,
        z + v * cs * 0.59 - u * sn,
        x + 0.043 * s * sn,
        y + h + 0.005 * s,
        z + 0.043 * s * cs,
      ],
      [
        0,
        1,
        0,
        -0.3 * cs,
        0.91,
        0.3 * sn,
        -0.36 * sn,
        0.93,
        -0.36 * cs,
        0.3 * cs,
        0.91,
        -0.3 * sn,
        0,
        1,
        0,
      ],
      ink(col),
      [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
      null,
      { stock: 'petal', flow: [sn, 0.28, cs] },
    );
  }
  r.ball(dye('petal', '#c8a457'), x, y + h + 0.01 * s, z, 0.026 * s, 0.024 * s, 0.026 * s, {
    seg: 7,
    rings: 3,
  });
  r.ball(
    dye('leaf', '#659057'),
    x + 0.05 * s,
    y + h * 0.4,
    z + 0.03 * s,
    0.08 * s,
    0.025 * s,
    0.04 * s,
    {
      seg: 5,
      rings: 3,
      ry: x * 5,
    },
  );
}
// A bed with a stone kerb, full of flowers in rows.
export function bed(r, x, z, w, d, seed) {
  const rnd = dice(seed);
  r.prism(dye('granite', '#d9d1bb'), roundRect(w, d, 0.3, 4, x, z), 0, 0.16, { r: 0.04 });
  r.floor(
    dye('earth', SOIL, 'up'),
    roundRect(w - 0.24, d - 0.24, 0.2, 4, x, z).map((p) => [p[0], p[1]]),
    0.162,
  );
  const nx = Math.floor((w - 0.5) / 0.42),
    nz = Math.floor((d - 0.5) / 0.42);
  for (let j = 0; j < nz; j++) {
    const col = BLOOMS[(j + seed) % BLOOMS.length];
    for (let i = 0; i < nx; i++)
      flower(
        r,
        x - ((nx - 1) * 0.42) / 2 + i * 0.42 + (rnd() - 0.5) * 0.08,
        z - ((nz - 1) * 0.42) / 2 + j * 0.42 + (rnd() - 0.5) * 0.08,
        col,
        0.95 + rnd() * 0.2,
        0.16,
      );
  }
  r.shadow(x, z, w, d, { a: 0.26 });
  r.solid(x, z, w, d);
}
// A small tree clipped to a ball, as the ones that need Cut.
export function tree(r, x, z, s = 1) {
  r.cyl(dye('bark', '#82684b'), x, 0, z, 0.09 * s, 0.75 * s, { rt: 0.06 * s, seg: 8, b: 0 });
  r.ball(dye('leaf', LEAF), x, 1.08 * s, z, 0.5 * s, 0.46 * s, 0.5 * s, { seg: 14, rings: 8 });
  r.ball(dye('leaf', '#708454'), x + 0.2 * s, 1.32 * s, z + 0.12 * s, 0.3 * s, 0.27 * s, 0.3 * s, {
    seg: 10,
    rings: 6,
  });
  r.ball(
    dye('leaf', '#446a41'),
    x - 0.24 * s,
    0.98 * s,
    z + 0.16 * s,
    0.28 * s,
    0.25 * s,
    0.28 * s,
    {
      seg: 10,
      rings: 6,
    },
  );
  r.blot(x, z, 0.5 * s, { a: 0.3 });
  r.solid(x, z, 0.5 * s, 0.5 * s);
}
export function hedge(r, x, z, w, d) {
  r.slab(dye('leaf', '#41643e'), x, 0, z, w, 0.7, d, { cr: 0.22, r: 0.12 });
  const n = Math.round(Math.max(w, d) / 0.55);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5;
    r.ball(
      dye('leaf', i % 2 ? LEAF : '#648452'),
      x + (w > d ? t * w : 0),
      0.66,
      z + (w > d ? 0 : t * d),
      0.3,
      0.2,
      0.3,
      { seg: 8, rings: 5 },
    );
  }
  r.shadow(x, z, w, d, { a: 0.28 });
  r.solid(x, z, w, d);
}
export function bench(r, x, z, ry) {
  r.at(x, 0, z, ry, () => {
    for (const s of [-1, 1]) {
      r.box(ink(WHITE), s * 0.6, 0, 0.12, 0.07, 0.42, 0.07, { r: 0.015 });
      r.box(ink(WHITE), s * 0.6, 0, -0.16, 0.07, 0.85, 0.07, { r: 0.015 });
    }
    for (let i = 0; i < 3; i++)
      r.box(ink(WHITE), 0, 0.42, -0.13 + i * 0.13, 1.4, 0.04, 0.11, { r: 0.012 });
    for (let i = 0; i < 2; i++)
      r.box(ink(WHITE), 0, 0.56 + i * 0.16, -0.17, 1.4, 0.1, 0.04, { r: 0.012 });
    r.shadow(0, 0, 1.4, 0.45, { a: 0.24 });
    r.solid(0, 0, 1.4, 0.45);
  });
}

/** Celadon Gym. */
export function gymCeladon() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 0.85,
    wall: { upper: '#f3fbee', dado: '#bfe6b4', rail: WHITE, base: '#7dbf78', cap: '#f3fbee' },
  });
  // the glasshouse: tall windows all along the far wall
  for (const x of [-5.3, -3.0, 3.0, 5.3])
    windowN(r, x, 2.75, 1.7, 3.0, { z: north, bars: 2, crossAt: 0.5, sky: ['#8fd8ff', '#eafaff'] });
  for (const x of [-1.35, 1.35])
    windowN(r, x, 2.0, 0.9, 1.5, {
      z: north,
      bars: 1,
      cross: false,
      sky: ['#9fdcff', '#eafaff'],
      glow: false,
    });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    gap: 0,
    stock: 'earth',
    feature: 0.021,
    cols: ['#879868', '#809264'],
  });
  doormat(r, '#4fae5f', { edge: '#fff6dc' });
  statues(r, {
    stone: '#d9e6d2',
    pale: '#eef6ea',
    base: '#8fbf86',
    gym: 'Celadon Gym',
    plate:
      'Celadon City Sloppymon Gym. Leader: Erika, the princess who loves all that grows. Winners so far: Blue.',
  });

  // the stone path: up from the door, round the middle bed, on to the terrace
  const path = dye('paving', STONE, 'up'),
    edge = dye('granite', '#c7bda7', 'up'),
    y = FLOOR + 0.003;
  r.rect(edge, 0, 3.9, 2.3, 4.4, y);
  r.rect(path, 0, 3.9, 2.06, 4.4, y + 0.0015);
  r.floor(edge, arc(0, 0.35, 2.75, 0, TAU, 40), y + 0.003);
  r.floor(path, arc(0, 0.35, 2.63, 0, TAU, 40), y + 0.0045);
  r.rect(edge, 0, -2.4, 2.3, 1.6, y + 0.001);
  r.rect(path, 0, -2.4, 2.06, 1.6, y + 0.002);
  r.floor(edge, arc(0, -3.75, 2.05, 0, TAU, 36), y + 0.006);
  r.floor(path, arc(0, -3.75, 1.93, 0, TAU, 36), y + 0.0075);
  r.floor(ink('#f7c7d4', 'up'), arc(0, -3.75, 1.05, 0, TAU, 30), y + 0.009);
  r.floor(path, arc(0, -3.75, 0.9, 0, TAU, 30), y + 0.0105);

  // the round bed in the middle, with a clipped tree
  r.prism(
    ink('#fbf5e6'),
    arc(0, 0.35, 1.5, 0, TAU, 28).map((p) => [p[0], p[1], (p[0] - 0) / 1.5, (p[1] - 0.35) / 1.5]),
    0,
    0.18,
    { r: 0.04 },
  );
  r.floor(dye('earth', SOIL, 'up'), arc(0, 0.35, 1.36, 0, TAU, 28), 0.182);
  for (const [n, rad, col] of [
    [16, 1.14, '#ff6f7a'],
    [11, 0.8, '#ffd84a'],
    [7, 0.46, '#ff9fc4'],
  ])
    for (let i = 0; i < n; i++)
      flower(
        r,
        Math.sin((i / n) * TAU) * rad,
        0.35 + Math.cos((i / n) * TAU) * rad,
        col,
        1.1,
        0.18,
      );
  r.cyl(dye('bark', '#82684b'), 0, 0.18, 0.35, 0.07, 0.7, { seg: 8, b: 0 });
  r.ball(dye('leaf', LEAF), 0, 1.2, 0.35, 0.42, 0.42, 0.42, { seg: 14, rings: 8 });
  r.ball(dye('leaf', '#748959'), 0, 1.72, 0.35, 0.26, 0.26, 0.26, { seg: 12, rings: 7 });
  r.blot(0, 0.35, 1.5, { a: 0.26 });
  r.solid(0, 0.35, 2.7, 2.7);

  // beds and hedges along the side walls, trees at the corners of the lawn
  for (const s of [-1, 1]) {
    hedge(r, s * 6.45, -0.3, 0.7, 7.2);
    bed(r, s * 5.1, 1.7, 1.7, 2.9, s > 0 ? 1 : 3);
    bed(r, s * 5.1, -1.9, 1.7, 2.9, s > 0 ? 4 : 0);
    tree(r, s * 3.6, 3.0, 0.95);
    tree(r, s * 3.5, -0.2, 0.8);
    tree(r, s * 5.6, -4.3, 1.2);
    bench(r, s * 3.3, -3.9, -s * 1.15);
    pool(r, s * 3.0, -3.3, 1.9, '#fffad8', 0.1, 1.3);
  }
  // the arch of roses behind Erika, and a ring of flowers round her terrace
  for (const s of [-1, 1]) r.cyl(ink(WHITE), s * 1.25, 0, -4.85, 0.07, 2.1, { seg: 8, b: 0.01 });
  const top = [];
  for (let i = 0; i <= 8; i++)
    top.push([Math.cos(PI - (i / 8) * PI) * 1.25, 2.1 + Math.sin((i / 8) * PI) * 0.75, -4.85]);
  r.pipe(ink(WHITE), top, 0.065, { seg: 6, steps: 24 });
  const rnd = dice(9);
  for (let i = 0; i < 46; i++) {
    const t = i / 45,
      a = PI - t * PI,
      onPost = i % 5 === 0,
      px = onPost ? (i % 2 ? 1.25 : -1.25) : Math.cos(a) * 1.25,
      py = onPost ? 0.5 + rnd() * 1.5 : 2.1 + Math.sin(a) * 0.75;
    r.ball(
      ink(i % 3 ? '#ff8fb0' : '#57bb62'),
      px + (rnd() - 0.5) * 0.16,
      py + (rnd() - 0.5) * 0.14,
      -4.85 + 0.08 + rnd() * 0.08,
      0.1,
      0.09,
      0.09,
      { seg: 6, rings: 4 },
    );
  }
  r.solid(-1.25, -4.85, 0.3, 0.3);
  r.solid(1.25, -4.85, 0.3, 0.3);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const a = -0.5 + i * 0.25;
      flower(
        r,
        s * Math.cos(a) * 2.28,
        -3.75 + Math.sin(a) * 2.28,
        BLOOMS[(i + (s > 0 ? 2 : 0)) % BLOOMS.length],
        1.25,
        0.04,
      );
    }
  badge(r, 'rainbow', 0, 3.7, north, 0.78, { rim: WHITE, field: '#f7fff2', glow: '#f4ffd8' });
  pool(r, 0, 0.35, 3.4, '#fffad8', 0.07);
  // company and things to use
  guide(
    r,
    'Hiya, champ in the making! Erika’s Sloppymon are grass, and they scatter powders: sleep, poison, numbness. Fire burns through, and anything with wings stays above the pollen.',
  );
  r.fighter(WHO.kay, -2.6, 2.0, 0.6);
  r.fighter(WHO.bridget, 2.4, -1.2, -0.9);
  r.fighter(WHO.mary, -1.9, -2.6, 0.5);
  r.use(
    'Smell the flowers',
    0,
    0.35,
    'Round bed',
    'Tulips in rings of red, yellow and pink round a clipped tree. Not a petal out of place.',
    { reach: 1.9, h: 2.3 },
  );
  r.use(
    'Look at the flower bed',
    5.1,
    1.7,
    'Flower bed',
    'Each row is one colour, and each colour has a brass label: “For calm.” “For courage.” “For Gloom, who likes the smell.”',
    { h: 1.1 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -3.75 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
