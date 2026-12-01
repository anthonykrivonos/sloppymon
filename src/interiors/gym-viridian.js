// Viridian Gym, Giovanni: the floor of arrows. Plates that would spin a challenger along their
// tracks lie either side of a red carpet; at its end Giovanni, between two golden Persian.
import { Room, PI, TAU, arc, roundRect, dice } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { doormat, plant, pool } from './props.js';
import { statues, badge, mark } from './gymkit.js';

const OLIVE = '#6f8a5c',
  GOLD = '#d9ad3f',
  CRIMSON = '#b9333c',
  SLATE = '#414959';
const DIRS = { N: 0, E: -PI / 2, S: PI, W: PI / 2 };

// A spinner plate: a dark tile with two bright chevrons that point the way it sends you.
export function arrow(r, x, z, dir) {
  r.at(x, 0, z, DIRS[dir], () => {
    r.floor(
      ink(SLATE, 'up'),
      roundRect(0.92, 0.92, 0.1, 3).map((p) => [p[0], p[1]]),
      FLOOR + 0.003,
    );
    r.floor(
      ink('#586172', 'up'),
      roundRect(0.8, 0.8, 0.07, 3).map((p) => [p[0], p[1]]),
      FLOOR + 0.0045,
    );
    for (const dz of [0.14, -0.16]) {
      const pts = [
        [-0.28, dz + 0.16],
        [0, dz - 0.12],
        [0.28, dz + 0.16],
        [0.28, dz + 0.02],
        [0, dz - 0.26],
        [-0.28, dz + 0.02],
      ];
      r.floor(ink('#ffd84a', 'raw', dz > 0 ? 0.75 : 1.15), pts, FLOOR + 0.006, {
        concave: true,
        m: 'glow:arrows',
      });
    }
  });
}
// A stop plate, where a track of arrows ends.
export function stop(r, x, z) {
  r.floor(
    ink(SLATE, 'up'),
    roundRect(0.92, 0.92, 0.1, 3, x, z).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );
  r.floor(ink('#8dffb5', 'raw', 0.9), arc(x, z, 0.24, 0, TAU, 16), FLOOR + 0.006, {
    m: 'glow:arrows',
  });
  r.floor(ink(SLATE, 'up'), arc(x, z, 0.15, 0, TAU, 12), FLOOR + 0.0075);
}
// Persian in gold, seated on a plinth, a red jewel on its brow.
export function persian(r, x, z, ry) {
  r.at(x, 0, z, ry, () => {
    const gold = ink('#f2c14e'),
      dark = ink('#c9952b');
    r.slab(ink('#4f5a48'), 0, 0, 0, 0.9, 0.14, 0.9, { cr: 0.08, r: 0.03 });
    r.slab(ink('#7d8f6c'), 0, 0.12, 0, 0.76, 0.5, 0.76, { cr: 0.09, r: 0.03 });
    r.slab(ink('#4f5a48'), 0, 0.62, 0, 0.84, 0.08, 0.84, { cr: 0.08, r: 0.03, bottom: true });
    r.panel(ink(GOLD, 'south'), 0, 0.38, 0.4, 0.2, 0.382, { m: 'gloss' });
    r.ball(gold, 0, 0.98, -0.05, 0.22, 0.3, 0.26, { seg: 14, rings: 8, m: 'gloss' });
    r.ball(gold, 0, 1.36, 0.06, 0.19, 0.17, 0.18, { seg: 14, rings: 8, m: 'gloss' });
    r.ball(dark, 0, 1.31, 0.2, 0.09, 0.06, 0.06, { seg: 8, rings: 5, m: 'gloss' });
    for (const s of [-1, 1]) {
      r.lathe(
        gold,
        s * 0.12,
        1.47,
        0.03,
        [
          [0.07, 0],
          [0, 0.16],
        ],
        { seg: 6, rz: -s * 0.3, m: 'gloss' },
      );
      r.cyl(gold, s * 0.1, 0.7, 0.14, 0.055, 0.34, { seg: 8, b: 0.02, m: 'gloss' });
      r.rod(dark, [s * 0.16, 1.33, 0.14], [s * 0.36, 1.37, 0.12], 0.008, { seg: 4, m: 'gloss' });
      r.rod(dark, [s * 0.16, 1.3, 0.14], [s * 0.36, 1.28, 0.12], 0.008, { seg: 4, m: 'gloss' });
    }
    r.ball(ink('#e8483f', 'raw', 1.3), 0, 1.46, 0.21, 0.035, 0.045, 0.02, {
      seg: 6,
      rings: 4,
      m: 'glow',
    });
    r.pipe(
      gold,
      [
        [0, 0.78, -0.26],
        [0.22, 0.86, -0.36],
        [0.34, 1.1, -0.3],
        [0.3, 1.32, -0.34],
      ],
      0.035,
      { seg: 6, m: 'gloss' },
    );
    r.shadow(0, 0, 0.9, 0.9, { a: 0.32 });
    r.solid(0, 0, 0.9, 0.9);
  });
}
// A banner on the far wall.
export function banner(r, x, y0, y1, z, w, col) {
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
}
// A pillar of rough rock bound with a gold ring.
export function pillar(r, x, z, h, seed) {
  const rnd = dice(seed),
    prof = [[0, 0]];
  for (let i = 0; i <= 7; i++)
    prof.push([
      0.42 * (0.86 + rnd() * 0.22) * (i === 0 ? 1.25 : 1),
      0.02 + (i / 7) * (h - 0.02),
      's',
    ]);
  prof.push([0, h]);
  r.lathe(ink('#b7a98a'), x, 0, z, prof, { seg: 10, ry: rnd() * 3 });
  r.lathe(
    ink(GOLD),
    x,
    h * 0.62,
    z,
    [
      [0.44, 0],
      [0.47, 0.05, 's'],
      [0.44, 0.1],
    ],
    { seg: 12, m: 'gloss' },
  );
  r.blot(x, z, 0.6, { a: 0.3 });
  r.solid(x, z, 0.9, 0.9);
}

/** Viridian Gym. */
export function gymViridian() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.2,
    wall: { upper: '#ece2c8', dado: OLIVE, rail: GOLD, base: '#4f6642', cap: '#ece2c8' },
    stripes: { col: '#e2d6b6', step: 1.0, width: 0.5, top: 0.9 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#eddfbd', '#e3d1a8'],
    grout: '#c4b084',
  });
  doormat(r, OLIVE, { edge: '#f6e9b8' });
  statues(r, {
    stone: '#d6cdb6',
    pale: '#ebe4d2',
    base: '#8f9a7a',
    gym: 'Viridian Gym',
    plate:
      'Viridian City Pokémon Gym. Leader: the name has been filed off the brass. Winners so far: Blue.',
  });
  r.box(ink(GOLD, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0, m: 'gloss' });

  // the red carpet from the door to Giovanni, widening before him
  const y = FLOOR + 0.004;
  r.rect(ink(GOLD, 'up'), 0, -0.3, 2.0, 7.6, y);
  r.rect(ink(CRIMSON, 'up'), 0, -0.3, 1.76, 7.6, y + 0.0015);
  r.floor(
    ink(GOLD, 'up'),
    roundRect(5.6, 2.6, 0.5, 5, 0, -3.85).map((p) => [p[0], p[1]]),
    y + 0.003,
  );
  r.floor(
    ink(CRIMSON, 'up'),
    roundRect(5.36, 2.36, 0.4, 5, 0, -3.85).map((p) => [p[0], p[1]]),
    y + 0.0045,
  );
  mark(r, 0, -3.85, 1.0, [GOLD, CRIMSON, '#d9606a']);

  // the tracks of arrows, mirrored either side of the carpet
  const track = [
    [5.5, 2.5, 'W'],
    [4.5, 2.5, 'W'],
    [3.5, 2.5, 'W'],
    [2.5, 2.5, 'N'],
    [2.5, 1.5, 'N'],
    [2.5, 0.5, 'E'],
    [3.5, 0.5, 'E'],
    [4.5, 0.5, 'N'],
    [4.5, -0.5, 'N'],
    [4.5, -1.5, 'W'],
    [3.5, -1.5, 'W'],
    [5.5, 0.5, 'S'],
    [5.5, -1.5, 'N'],
  ];
  for (const [x, z, d] of track) {
    arrow(r, x, z, d);
    arrow(r, -x, z, d === 'E' ? 'W' : d === 'W' ? 'E' : d);
  }
  for (const s of [-1, 1]) {
    stop(r, s * 2.5, -1.5);
    stop(r, s * 5.5, -0.5);
    stop(r, s * 5.5, 1.5);
  }

  // Giovanni's end
  persian(r, -2.3, -4.35, 0.35);
  persian(r, 2.3, -4.35, -0.35);
  badge(r, 'earth', 0, 3.55, north, 0.8, { rim: GOLD, field: '#fbf6e3', glow: '#fff0c4', k: 0.18 });
  for (const x of [-5.6, -3.7, 3.7, 5.6])
    banner(r, x, 1.6, 4.0, north, 1.0, x * x > 20 ? '#4f6642' : CRIMSON);
  pillar(r, -6.2, -4.5, 2.6, 3);
  pillar(r, 6.2, -4.5, 2.6, 8);
  pillar(r, -6.25, 0.5, 1.9, 5);
  pillar(r, 6.25, 0.5, 1.9, 11);
  plant(r, -6.3, 3.9, { kind: 'palm', s: 1.0, pot: '#d9ad3f' });
  plant(r, 6.3, 3.9, { kind: 'palm', s: 1.0, pot: '#d9ad3f' });
  // the boss's desk and chair behind him
  r.slab(ink('#6b4a35'), 0, 0, north + 0.42, 2.6, 0.8, 0.7, { cr: 0.08, r: 0.03 });
  r.slab(ink('#8a6142'), 0, 0.8, north + 0.42, 2.72, 0.06, 0.8, {
    cr: 0.09,
    r: 0.02,
    bottom: true,
    m: 'gloss',
  });
  for (const s of [-1, 1])
    r.panel(ink('#7d5a40', 'south'), s * 0.75, 0.42, 0.9, 0.56, north + 0.772);
  r.wall(ink(GOLD, 'south'), arc(0, 0.42, 0.2, 0, TAU, 18), north + 0.774, { m: 'gloss' });
  r.slab(ink('#3d4a36'), 0, 0.5, north + 0.12, 1.0, 1.7, 0.16, { cr: 0.07, r: 0.05 });
  r.lathe(
    ink('#3f8f5a'),
    -0.9,
    0.86,
    north + 0.42,
    [
      [0, 0],
      [0.08, 0, 'b'],
      [0.1, 0.02],
      [0.03, 0.1, 's'],
      [0.03, 0.26, 's'],
      [0.13, 0.3, 's'],
      [0.1, 0.4, 's'],
      [0, 0.42],
    ],
    { seg: 10, m: 'gloss' },
  );
  r.ball(ink('#59b8f5'), 0.9, 1.06, north + 0.42, 0.16, 0.16, 0.16, {
    seg: 12,
    rings: 7,
    m: 'gloss',
  });
  r.cyl(ink(GOLD), 0.9, 0.86, north + 0.42, 0.09, 0.05, { seg: 10, b: 0.015, m: 'gloss' });
  r.shadow(0, north + 0.45, 2.7, 0.8, { a: 0.3 });
  r.solid(0, north + 0.4, 2.72, 0.85);
  pool(r, 0, -3.85, 2.8, '#fff0c4', 0.1);

  const arrows = r.own('glow:arrows');
  r.tick((t) => arrows.color.setScalar(0.7 + 0.3 * Math.sin(t * 3.2)));
  // company and things to use
  r.company(
    'Cooltrainer',
    'ace',
    -4.2,
    3.2,
    0.8,
    'The plates flung you wherever their arrows pointed… until the motors were switched off for cleaning.',
  );
  r.company(
    'Black Belt',
    'blackbelt',
    3.5,
    -2.7,
    -0.7,
    'The leader here was away for years. Now he is back, and nobody asks where he has been.',
  );
  r.company(
    'Tamer',
    'tamer',
    -3.5,
    -2.9,
    0.7,
    'Dugtrio, Persian, the Nido pair, Rhydon. Water and Grass for the big one. That is all the help you get.',
  );
  r.use(
    'Look at the arrow plate',
    -2.5,
    1.5,
    'Arrow plate',
    'Two bright chevrons on a dark plate. In the old days one step sent you spinning down the hall like a top.',
    { reach: 1.2, h: 0.8 },
  );
  r.use(
    'Look at the statue',
    -2.3,
    -4.35,
    'Golden Persian',
    'Persian in gold, a ruby at its brow. The plinth reads: “To the Boss, from his loyal staff.”',
    { reach: 1.5, h: 2.1 },
  );
  r.use(
    'Look at the statue',
    2.3,
    -4.35,
    'Golden Persian',
    'The twin of the other, down to the whiskers. Its ruby follows you across the room.',
    { reach: 1.5, h: 2.1 },
  );
  r.use(
    'Look at the desk',
    0.95,
    north + 0.4,
    'The leader’s desk',
    'A globe, a cactus, and a ledger locked with a little brass R.',
    { h: 1.5 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -3.85 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
