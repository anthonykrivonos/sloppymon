// The halls of fights in every other room. Silph Co. has its own, for Jessie and James; any
// other building gets a hall in the colours and with a few of the things of its room, so that a
// fight which starts in the Pokémon Tower is not fought in a gym.
import { PI, TAU, arc, roundRect } from './kit.js';
import { FLOOR, ink, planks } from './shell.js';
import { hallShell, field, rings, bag, HW } from './hallkit.js';
import {
  plant,
  sofa,
  column,
  sconce,
  picture,
  bookcase,
  terminal,
  pokeball,
  floorBall,
  wallBall,
  WHITE,
} from './props.js';
import { logo, rocketBanner, lift, vaultDoor, warp } from './silph.js';
import { grave, wisp } from './tower.js';
import { scar, crack, ivy } from './mansion.js';
import { masonry } from './gymkit.js';
import { candle } from './gym-fuchsia.js';

/** Silph Co., held by Team Rocket: the president's floor, with the city in its window. */
export function silphHall(r) {
  const north = r.north,
    TEAL = '#35a89c',
    STEEL = '#c9d4e0',
    NAVY = '#3d5f8f',
    IRON = '#5b6f86',
    y = FLOOR + 0.003;
  hallShell(r, {
    dadoH: 1.15,
    wall: { upper: '#f1f5f9', dado: STEEL, rail: TEAL, base: IRON, cap: TEAL },
    stripes: { col: '#d3dde8', step: 1.0, width: 0.5 },
    tiles: { size: 1, cols: ['#eef2f6', '#dde5ed'], grout: '#bccad8' },
  });
  // the field: the company's blue carpet, its mark in the middle
  field(r, {
    fill: '#3f74b5',
    inner: '#4a80c0',
    edge: '#2f5f9a',
    rim: 0.26,
    line: '#dfeaf5',
    plate: ['#2f5f9a', WHITE, TEAL],
  });
  logo(
    (c, pts, level, f) =>
      r.floor(
        ink(c, 'up'),
        pts.map(([u, v]) => [u, -v]),
        FLOOR + 0.008 + level * 0.0015,
        f,
      ),
    0,
    0,
    1.05,
    TEAL,
    WHITE,
  );

  // the window over Saffron
  const wx = 3.4,
    y0 = 1.3,
    y1 = 3.5,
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
    [-3.1, 0.9, 1.3],
    [-2.3, 0.7, 1.8],
    [-1.6, 0.6, 1.0],
    [-0.9, 0.8, 1.6],
    [0, 0.9, 0.9],
    [0.8, 0.6, 1.9],
    [1.5, 0.8, 1.2],
    [2.3, 0.7, 1.7],
    [3.05, 0.6, 1.0],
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
  r.glow(ink('#dff3ff', 'raw'), 0, 2.4, north + 0.2, 3.6, { k: 0.1, rz: 1.8 });

  // the president's desk before it, the Master Ball on its stand
  r.floor(
    ink('#2f5f9a', 'up'),
    roundRect(7.6, 3.0, 0.5, 5, 0, north + 1.75).map((p) => [p[0], p[1]]),
    y,
  );
  r.floor(
    ink('#3f74b5', 'up'),
    roundRect(7.3, 2.7, 0.4, 5, 0, north + 1.75).map((p) => [p[0], p[1]]),
    y + 0.0015,
  );
  const dz = north + 1.3;
  r.slab(ink('#5a4234'), 0, 0, dz, 3.4, 0.8, 0.95, { cr: 0.1, r: 0.03 });
  r.slab(ink('#7d5c45'), 0, 0.8, dz, 3.52, 0.07, 1.07, { cr: 0.12, r: 0.025, bottom: true });
  for (const s of [-1, 1]) r.panel(ink('#6b4f3d', 'south'), s * 1.0, 0.42, 1.2, 0.56, dz + 0.477);
  logo(
    (c, pts, level, f) => r.wall(ink(c, 'south'), pts, dz + 0.48 + level * 0.002, f),
    0,
    0.42,
    0.26,
    TEAL,
    '#f6ead6',
  );
  r.slab(ink('#33415a'), 0, 0.4, north + 0.45, 1.1, 1.25, 0.2, { cr: 0.08, r: 0.06 });
  r.puck(ink('#f2c14e'), 0.9, 0.87, dz, 0.16, 0.05, { r: 0.015, seg: 14 });
  pokeball(r, 0.9, 1.1, dz, 0.2, { top: '#7b4fc9', seg: 14 });
  for (const s of [-1, 1])
    r.ball(ink('#ff7ab8'), 0.9 + s * 0.105, 1.225, dz + 0.105, 0.055, 0.055, 0.055, {
      seg: 8,
      rings: 5,
    });
  r.slab(ink('#e9eef4'), -0.8, 0.9, dz - 0.1, 0.8, 0.5, 0.08, { cr: 0.04, r: 0.03 });
  r.panel(ink('#7df2e6', 'raw', 1.2), -0.8, 1.16, 0.66, 0.36, dz - 0.058, { m: 'glow' });
  r.shadow(0, dz, 3.5, 1.0, { a: 0.3 });

  // Rocket's banners, the lifts, the locked door, the warp tiles, and what else is on the floor
  rocketBanner(r, -4.5, 1.45, 3.6, north, 1.1);
  rocketBanner(r, 4.5, 1.45, 3.6, north, 1.1);
  lift(r, -7.3, north);
  vaultDoor(r, 7.1, north);
  warp(r, 7.4, -3.0);
  warp(r, -7.4, -3.0);
  for (const s of [-1, 1]) {
    plant(r, s * 5.9, -7.5, { kind: 'broad', s: 1.25, pot: WHITE, band: TEAL });
    plant(r, s * 9.0, -5.4, { kind: 'palm', s: 1.2, pot: WHITE, band: TEAL });
    sofa(r, s * 8.95, -1.9, 2.4, { ry: -s * (PI / 2), body: '#e9eef4', cushion: NAVY });
  }
  // crates that Team Rocket has stacked by the lift
  for (const [x, z, yy, w] of [
    [-5.2, -5.5, 0, 0.9],
    [-6.2, -5.4, 0, 0.9],
    [-5.7, -5.45, 0.88, 0.8],
  ]) {
    r.box(ink('#c9a26b'), x, yy, z, w, w * 0.96, w, { r: 0.03, ry: x * 0.2 });
    r.at(x, yy, z, x * 0.2, () => {
      r.panel(ink('#b38a52', 'south'), 0, w * 0.48, w * 0.8, w * 0.1, w / 2 + 0.002);
      r.wall(ink('#e8323f', 'south'), arc(0, w * 0.5, w * 0.2, 0, TAU, 14), w / 2 + 0.004);
    });
  }
  r.shadow(-5.7, -5.45, 2.0, 1.0, { a: 0.3 });
}

// The looks of the other rooms, by the kind of building. court: the field; trim: plates, marks.
const WOODEN = ['#dcab72', '#d29f64', '#e2b67e'];
const LOOKS = {
  center: {
    wall: { upper: '#fff6e6', dado: '#fbbfb1', rail: '#e8483f', base: '#b9382f', cap: '#e8483f' },
    tiles: { size: 1, cols: ['#fbe7c3', '#f7d9ab'], grout: '#e3bf8a' },
    court: { fill: '#f3b3a4', inner: '#f7c6ba', edge: '#e8483f', line: WHITE },
    trim: ['#e8483f', WHITE, '#fbbfb1'],
  },
  mart: {
    wall: { upper: '#f5fbff', dado: '#a9d6f5', rail: '#3f8fd6', base: '#2c6fb0', cap: '#3f8fd6' },
    tiles: { size: 1, cols: ['#f1f8fd', '#cfe6f7'], grout: '#b3d3ea' },
    court: { fill: '#b9dcf5', inner: '#cde6f8', edge: '#3f8fd6', line: WHITE },
    trim: ['#3f8fd6', WHITE, '#a9d6f5'],
  },
  lab: {
    wall: { upper: '#f8f6ec', dado: '#b5dccf', rail: '#3fae98', base: '#33806f', cap: '#3fae98' },
    tiles: { size: 1, cols: ['#eef4ee', '#dde9e1'], grout: '#bfd3c8' },
    court: { fill: '#bfe2d6', inner: '#d1ece2', edge: '#3fae98', line: WHITE },
    trim: ['#3fae98', WHITE, '#b5dccf'],
  },
  home: {
    wall: { upper: '#fff3da', dado: '#f1d3a4', rail: '#b98556', base: '#9a6e45', cap: '#b98556' },
    stripes: { col: '#fbe9c6', step: 0.8, width: 0.4 },
    planks: { cols: WOODEN, gap: '#b98556' },
    court: { fill: '#9fcf9a', inner: '#b1dbab', edge: '#f6efdc', line: WHITE },
    trim: ['#5fae6a', WHITE, '#9fcf9a'],
  },
  museum: {
    wall: { upper: '#f6f0e3', dado: '#d9cdb4', rail: '#b9a27a', base: '#8a7a60', cap: '#b9a27a' },
    tiles: { size: 1, cols: ['#f1e9d8', '#e4d9c3'], grout: '#c9bb9d' },
    court: { fill: '#d9c9a6', inner: '#e3d5b6', edge: '#8a7a60', line: WHITE },
    trim: ['#8a7a60', '#f6f0e3', '#b9a27a'],
  },
  tower: {
    wall: { upper: '#d3c8ea', dado: '#a08cca', rail: '#6f5aa3', base: '#54428a', cap: '#6f5aa3' },
    tiles: { size: 1, cols: ['#d9cfea', '#cabfe0'], grout: '#a999cc' },
    court: { fill: '#b9a9dc', inner: '#c7b9e5', edge: '#54428a', line: '#f3eaff' },
    trim: ['#54428a', '#f3eaff', '#8f79c9'],
    light: '#e9dcff',
  },
  department: {
    wall: { upper: '#fff8e8', dado: '#bfe6c9', rail: '#4fae6a', base: '#2f8f52', cap: '#4fae6a' },
    tiles: { size: 1, cols: ['#fcf5e3', '#f2e6ca'], grout: '#d9c9a2' },
    court: { fill: '#bfe3c6', inner: '#d0ecd5', edge: '#4fae6a', line: WHITE },
    trim: ['#4fae6a', WHITE, '#bfe6c9'],
  },
  gate: {
    wall: { upper: '#f0cf96', dado: '#b9814a', rail: '#8a5a30', base: '#6e4524', cap: '#8a5a30' },
    planks: { cols: ['#d7a66c', '#cf9c62', '#dcae76', '#c9955c'], gap: '#8a5a30' },
    court: { fill: '#a9cf8a', inner: '#b9db9b', edge: '#8a5a30', line: '#fff6dc' },
    trim: ['#8a5a30', '#fff6dc', '#6fae5a'],
  },
  mansion: {
    wall: { upper: '#e6dccf', dado: '#b3a49a', rail: '#7d6e66', base: '#5f524d', cap: '#7d6e66' },
    tiles: { size: 1, cols: ['#ded5c8', '#cfc4b5'], grout: '#aa9d90' },
    court: { fill: '#b98a80', inner: '#c59a90', edge: '#7d6e66', line: '#f3ece4' },
    trim: ['#7d6e66', '#f3ece4', '#b0564e'],
  },
  dojo: {
    wall: { upper: '#f6eedb', dado: '#8a6245', rail: '#5f4230', base: '#4a3324', cap: '#5f4230' },
    planks: { cols: ['#d9a868', '#d09c5c', '#deb276'], gap: '#9a6e45' },
    court: { fill: '#b9c98a', inner: '#c6d69a', edge: '#5f7d52', line: '#fff6dc' },
    trim: ['#5f4230', '#fff6dc', '#b9433f'],
  },
};
LOOKS.cottage = LOOKS.rival = LOOKS.home;
LOOKS.plain = {
  wall: { upper: '#f4f1e6', dado: '#c9d2c3', rail: '#8fa58a', base: '#6f8a6c', cap: '#8fa58a' },
  tiles: { size: 1, cols: ['#f1eede', '#e3dfcc'], grout: '#c6c1a8' },
  court: { fill: '#cfdcc6', inner: '#dbe6d3', edge: '#8fa58a', line: WHITE },
  trim: ['#6f8a6c', WHITE, '#c9d2c3'],
};

// What stands along the far wall and on the wings, by the kind of building.
const DRESS = {
  tower(r) {
    const north = r.north;
    masonry(r, HW, north, 10, 1.35, 5.4, { col: '#c2b5de', h: 0.6, w: 1.3 });
    let n = 0;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) grave(r, s * (2.6 + i * 1.5), -5.6, n++);
      for (let i = 0; i < 4; i++) grave(r, s * (3.3 + i * 1.5), -7.0, n++);
      grave(r, s * 7.4, -3.4, n++);
      candle(r, s * 1.5, -5.8);
      candle(r, s * 8.9, -4.3);
    }
    for (const x of [-7.6, -4.6, 4.6, 7.6])
      wisp(r, x, 2.35, north, { fire: ['#b08cff', '#d9c2ff', '#ffffff'] });
    for (const [x, z, rx, rz] of [
      [-6.0, -6.3, 3.2, 1.0],
      [5.6, -6.2, 3.4, 1.0],
      [0.3, -6.8, 2.4, 0.8],
      [8.1, -3.0, 1.6, 1.4],
    ])
      r.glow(ink('#efe6ff', 'raw'), x, FLOOR + 0.03, z, rx, { face: 'up', k: 0.34, rz });
  },
  mansion(r) {
    const north = r.north;
    scar(r, -5.4, 2.6, north, 1.1, 3);
    scar(r, 4.6, 1.9, north, 0.8, 7);
    scar(r, 7.9, 3.0, north, 0.9, 11);
    crack(r, -6.5, -5.6, 3.2, 0.5, 2);
    crack(r, 6.2, -6.4, 2.8, 2.4, 5);
    crack(r, 7.6, -2.6, 2.2, 1.2, 9);
    ivy(r, -8.4, north, 3.4, 4);
    ivy(r, 2.8, north, 2.4, 8);
    ivy(r, 8.9, north, 4.0, 12);
    // columns, one of them fallen
    for (const x of [-6.9, -3.4, 3.4])
      column(r, x, -7.2, 5.3, { col: '#e6dccf', trim: '#b3a49a', r: 0.34 });
    r.cyl(ink('#e6dccf'), 6.0, 0.3, -6.3, 0.3, 2.6, {
      rz: -PI / 2 + 0.06,
      ry: 0.5,
      seg: 14,
      b: 0.02,
    });
    r.slab(ink('#b3a49a'), 6.9, 0, -7.3, 0.9, 0.5, 0.9, { cr: 0.06, r: 0.03 });
    r.shadow(7.2, -6.6, 3.0, 1.0, { a: 0.26, soft: 0.3 });
    r.shadow(6.9, -7.3, 0.9, 0.9, { a: 0.28 });
  },
  dojo(r) {
    const north = r.north;
    // timber posts and a beam before the plaster, the scroll, heavy bags, a drum
    for (let i = 0; i <= 8; i++)
      r.box(ink('#5f4230', 'south'), -HW + i * 2.4, 1.35, north + 0.05, 0.16, 4.05, 0.1, {
        r: 0.02,
      });
    r.panel(ink('#fffaf0', 'south'), 0, 2.55, 1.2, 2.1, north + 0.01);
    for (const yy of [1.5, 3.6])
      r.box(ink('#5f4230', 'south'), 0, yy - 0.05, north + 0.05, 1.4, 0.1, 0.08, { r: 0.02 });
    for (const [x0, y0, x1, y1] of [
      [-0.3, 3.2, 0.3, 3.2],
      [0, 3.3, 0, 2.5],
      [-0.34, 2.7, 0.34, 2.9],
      [-0.25, 2.2, 0.2, 1.8],
    ])
      r.wall(
        ink('#3a3f4c', 'south'),
        [
          [x0 - 0.04, y0 - 0.05],
          [x1 - 0.04, y1 - 0.05],
          [x1 + 0.04, y1 + 0.05],
          [x0 + 0.04, y0 + 0.05],
        ],
        north + 0.012,
      );
    for (const s of [-1, 1]) {
      bag(r, s * 3.4, -7.0);
      bag(r, s * 6.4, -7.0);
    }
    r.cyl(ink('#b9433f'), 8.6, 0.95, -6.4, 0.5, 0.75, { rx: PI / 2, seg: 18, b: 0.05 });
    for (const dz of [-0.01, 0.76])
      r.cyl(ink('#f6e7c9'), 8.6, 0.95, -6.4 + dz, 0.45, 0.012, { rx: PI / 2, seg: 18, b: 0 });
    for (const s of [-1, 1])
      r.box(ink('#5f4230'), 8.6 + s * 0.32, 0, -6.0, 0.1, 0.62, 0.9, { r: 0.02, rz: s * 0.3 });
    r.shadow(8.6, -6.0, 1.1, 1.0, { a: 0.3 });
  },
  lab(r) {
    const north = r.north;
    bookcase(r, -6.2, north + 0.24, 2.6, 2.2, { wood: '#c58a52', seed: 3 });
    bookcase(r, 6.2, north + 0.24, 2.6, 2.2, { wood: '#c58a52', seed: 8 });
    terminal(r, -3.4, north + 0.5);
    terminal(r, 3.4, north + 0.5, { trim: '#3fae98' });
  },
  home(r) {
    const north = r.north;
    bookcase(r, -6.4, north + 0.24, 2.2, 2.0, { wood: '#c58a52', seed: 5 });
    for (const [x, a, b] of [
      [-3.4, '#bfe3ff', '#7ccf7e'],
      [3.4, '#ffe9c9', '#59b8f5'],
    ])
      picture(r, x, 2.3, 1.5, 1.0, { z: north, frame: '#9a6e45', paper: a }, (put) => {
        put(b, arc(-0.2, -0.36, 0.5, 0, PI, 14, 0.3));
        put('#ffe27a', arc(0.4, 0.2, 0.1, 0, TAU, 10));
      });
    sofa(r, 6.3, -7.5, 2.6, { body: '#f4ead4', cushion: '#5fae6a' });
  },
};
DRESS.cottage = DRESS.rival = DRESS.home;

const lookOf = (b) =>
  !b
    ? 'plain'
    : /dojo/.test(b.id)
      ? 'dojo'
      : /\blab\b|laboratory/.test(`${b.id} ${b.label}`.toLowerCase())
        ? 'lab'
        : LOOKS[b.kind]
          ? b.kind
          : 'plain';

/** A hall for a fight in any other building `b`: its colours, its floor, a few of its things. */
export function roomHall(r, b) {
  const kind = lookOf(b),
    look = LOOKS[kind],
    north = r.north;
  hallShell(r, {
    wall: look.wall,
    stripes: look.stripes,
    tiles: look.tiles,
    light: look.light,
  });
  if (look.planks) planks(r, { x0: -HW, x1: HW, z0: north, z1: 10, ...look.planks });
  field(r, { ...look.court, plate: look.trim });
  floorBall(r, 0, 0, 1.05, { y: FLOOR + 0.008 });
  // every such hall: the ball on the far wall between two lamps, and plants in the corners
  if (kind !== 'dojo') {
    r.cyl(ink(look.wall.rail, 'south'), 0, 2.35, north, 0.92, 0.07, {
      rx: PI / 2,
      seg: 36,
      b: 0.03,
    });
    wallBall(r, 0, 2.35, north + 0.072, 0.8);
    r.glow(ink('#fff0cf', 'raw'), 0, 2.35, north + 0.02, 2.2, { k: 0.16 });
  }
  for (const s of [-1, 1]) {
    // (wall lamps half as large again as in a room: they hang twice as far from the camera)
    for (const x of kind === 'dojo' ? [8.2] : kind === 'tower' ? [2.3] : [2.3, 8.2])
      r.at(s * x, 2.4, north, 0, () => sconce(r, 0, 0, 0), 1.6);
    if (kind !== 'tower' && kind !== 'mansion') {
      plant(r, s * 9.0, -7.5, { kind: 'palm', s: 1.25, pot: WHITE });
      plant(r, s * 8.9, -3.2, { kind: 'broad', s: 1.1, pot: WHITE });
    }
  }
  if (DRESS[kind]) DRESS[kind](r);
  else {
    // a row of columns before the wall, and a bench either side
    for (const x of [-6.7, -3.6, 3.6, 6.7])
      column(r, x, -7.3, 5.3, { col: look.wall.upper, trim: look.wall.rail, r: 0.32 });
    for (const s of [-1, 1]) sofa(r, s * 5.1, -7.4, 2.2, { body: WHITE, cushion: look.trim[0] });
  }
  rings(r, 0, -6.3, 0.9, look.trim, FLOOR + 0.004);
}
