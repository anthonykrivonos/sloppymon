// Pewter Gym, Brock: a rock garden. Raked gravel either side of a stone court, boulders,
// stone lanterns, and Brock before a wall of standing stones.
import { Room, PI, TAU, arc, roundRect } from './kit.js';
import { outcrop } from './mineral.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { doormat, pool } from './props.js';
import { statues, badge, mark, court, masonry, rock, guide } from './gymkit.js';
import { fighters } from './trainers.js';

const WHO = fighters('gym-pewter');

const STONE = '#a39a8c',
  SAND = '#eadfc6';

// A bed of raked gravel with a stone kerb; the rake has drawn rings around each rock.
export function gravel(r, x, z, w, d, rocks) {
  r.prism(dye('granite', '#8f8474', 'up'), roundRect(w, d, 0.5, 5, x, z), FLOOR - 0.02, 0.05, {
    r: 0.02,
  });
  r.floor(
    dye('gravel', SAND, 'up'),
    roundRect(w - 0.3, d - 0.3, 0.38, 5, x, z).map((p) => [p[0], p[1]]),
    FLOOR + 0.032,
  );
  // straight furrows, then the rings on top
  for (let i = 1; i < d / 0.34 - 1; i++)
    r.rect(
      dye('gravel', '#c5b79c', 'up'),
      x,
      z - d / 2 + 0.2 + i * 0.34,
      w - 0.7,
      0.05,
      FLOOR + 0.0335,
    );
  rocks.forEach(([rx, rz, s], n) => {
    // a patch of smooth sand over the furrows and the rings of the rock before, then the rings
    const y = FLOOR + 0.035 + n * 0.007,
      a = s * 0.62,
      b = s * 0.52;
    r.floor(dye('gravel', SAND, 'up'), arc(rx, rz, a + 0.78, 0, TAU, 26, b + 0.78), y);
    for (let k = 3; k >= 1; k--)
      r.annulus(
        dye('gravel', '#c5b79c', 'up'),
        rx,
        rz,
        a + k * 0.26 - 0.06,
        a + k * 0.26,
        y + 0.0015,
        {
          rz0: b + k * 0.26 - 0.06,
          rz1: b + k * 0.26,
        },
      );
    rock(r, rx, rz, s, STONE, { moss: s > 0.9 ? '#7fb56a' : null });
  });
}
// A stone lantern with a lit window.
export function lantern(r, x, z) {
  const k = dye('granite', '#aea79a');
  r.puck(k, x, 0, z, 0.3, 0.12, { r: 0.03, seg: 12 });
  r.cyl(k, x, 0.1, z, 0.1, 0.6, { seg: 8, b: 0.01 });
  r.puck(k, x, 0.7, z, 0.26, 0.08, { r: 0.02, seg: 12, bottom: true });
  r.cyl(ink('#ffd98a', 'raw', 1.5), x, 0.78, z, 0.15, 0.24, { seg: 8, b: 0, m: 'glow' });
  for (let i = 0; i < 4; i++)
    r.box(
      k,
      x + Math.sin(i * 1.571 + 0.785) * 0.17,
      0.78,
      z + Math.cos(i * 1.571 + 0.785) * 0.17,
      0.06,
      0.24,
      0.06,
      { r: 0.01 },
    );
  r.lathe(
    k,
    x,
    1.02,
    z,
    [
      [0.36, 0],
      [0.33, 0.05, 's'],
      [0.1, 0.2, 's'],
      [0.07, 0.3],
      [0, 0.32],
    ],
    { seg: 12 },
  );
  r.glow(ink('#ffd98a', 'raw'), x, 0.9, z + 0.22, 0.7, { k: 0.26 });
  r.glow(ink('#ffd98a', 'raw'), x, FLOOR + 0.05, z, 1.1, { face: 'up', k: 0.14 });
  r.blot(x, z, 0.36, { a: 0.3 });
  r.solid(x, z, 0.6, 0.6);
}
// A standing stone: a tall, lumpy pillar of rock.
export function menhir(r, x, z, h, w, col, seed) {
  outcrop(r, x, z, w, w * 0.82, h, ink(col), seed, true);
  r.shadow(x, z, w * 2, w * 1.6, { a: 0.3 });
}

/** Pewter Gym. */
export function gymPewter() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.25,
    wallStock: 'ashlar',
    dadoStock: 'ashlar',
    trimStock: 'granite',
    wall: { upper: '#d9c9a8', dado: '#b5a488', rail: '#8a7860', base: '#7a6a55', cap: '#d9c9a8' },
  });
  masonry(r, hw, north, 6.6, 1.34, 5.0, { col: '#b8a685', h: 0.6, w: 1.4 });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#d9cdb4', '#cfc1a5'],
    grout: '#b3a488',
  });
  doormat(r, '#8a7860', { edge: '#eadfc6' });
  statues(r, {
    stone: '#c2b9aa',
    pale: '#ddd5c6',
    base: '#8f8474',
    gym: 'Pewter Gym',
    plate:
      'Pewter City Sloppymon Gym. Leader: Brock, the trainer as steady as stone. Winners so far: Blue.',
  });

  // the court of packed earth in the middle, and the gravel beds either side
  r.floor(
    dye('earth', '#b4a081', 'up'),
    roundRect(5.2, 5.6, 0.3, 4, 0, -0.5).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );
  court(r, 0, -0.5, 4.6, 5.0, '#f6efdc', { fill: '#c9b48c', R: 0.9 });
  gravel(r, -4.9, -0.3, 3.6, 6.4, [
    [-5.2, -2.0, 1.0],
    [-4.5, 0.6, 0.7],
    [-5.3, 2.0, 0.55],
  ]);
  gravel(r, 4.9, -0.3, 3.6, 6.4, [
    [5.1, 1.5, 1.05],
    [4.5, -1.0, 0.65],
    [5.4, -2.4, 0.6],
  ]);
  for (const s of [-1, 1]) {
    lantern(r, s * 2.9, 2.75);
    lantern(r, s * 2.9, -3.55);
  }

  // Brock's place, before the standing stones and the Boulder Badge
  mark(r, 0, -3.9, 1.15, ['#8a7860', '#eadfc6', '#b5a488']);
  const stones = [
    [-5.9, 3.3, 0.62, 1],
    [-4.6, 2.5, 0.55, 2],
    [-3.3, 3.9, 0.7, 3],
    [-2.0, 2.2, 0.5, 4],
    [2.0, 2.4, 0.52, 5],
    [3.3, 3.7, 0.68, 6],
    [4.6, 2.7, 0.56, 7],
    [5.9, 3.4, 0.64, 8],
  ];
  for (const [x, h, w, seed] of stones)
    menhir(r, x, north + 0.55, h, w, seed % 2 ? '#a39a8c' : '#b3a999', seed * 7);
  for (const [x, s] of [
    [-5.2, 0.6],
    [-3.9, 0.5],
    [-2.6, 0.45],
    [2.7, 0.5],
    [4.0, 0.55],
    [5.3, 0.6],
  ])
    rock(r, x, north + 1.15, s, '#9a9082', { solid: false });
  r.solid(-4.1, north + 0.75, 4.6, 1.5);
  r.solid(4.1, north + 0.75, 4.6, 1.5);
  badge(r, 'boulder', 0, 3.55, north, 0.8, { rim: '#8a7860', field: '#f3ecdc' });
  pool(r, 0, -0.5, 3.4, '#fff1cf', 0.08, 3.0);
  // company and things to use
  guide(
    r,
    'Hiya, champ in the making! Brock’s Sloppymon are rock and ground: your Ickatchu’s sparks will not so much as tickle them. A Mankey from Route 2 kicks low, and that they feel.',
  );
  r.fighter(WHO.liam, -2.95, 0.3, PI / 2);
  r.fighter(WHO.ren, 2.95, -1.3, -PI / 2);
  r.use(
    'Look at the garden',
    -4.5,
    0.6,
    'Rock garden',
    'Rings raked round every stone, like ripples that have set. Brock does it himself, each morning.',
    { h: 1.4 },
  );
  r.use(
    'Look at the standing stones',
    -4.6,
    -3.8,
    'Standing stones',
    'Eight stones, taller than a Onix is thick. Each was carried down from Mt. Moon by a challenger who lost.',
    { h: 3.2 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -3.9 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
