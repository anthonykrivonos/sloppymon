// The Pewter Museum of Science: Aerodactyl's skeleton on the wing in the middle of the hall,
// Kabutops on its plinth, the space shuttle, the Moon Stone under glass, fossils in cases.
import { Room, PI, TAU, arc } from './kit.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { aeroMount, kabuMount, caption } from './palaeo.js';
import { etch } from './inscription.js';
import {
  plant,
  doormat,
  sofa,
  windowN,
  pool,
  column,
  ropes,
  showcase,
  WHITE,
  DARK,
} from './props.js';

const BRASS = '#ac926a',
  STONE = '#d9cdb8';

function plinth(r, x, z, w, d, h = 0.34) {
  r.slab(ink('#8a7a60'), x, 0, z, w + 0.14, 0.1, d + 0.14, { cr: 0.1, r: 0.02 });
  r.slab(dye('granite', '#d7cdb7'), x, 0.08, z, w, h - 0.08, d, { cr: 0.1, r: 0.04 });
  r.panel(
    dye('brass', BRASS, 'south'),
    x,
    h * 0.55,
    Math.min(0.7, w * 0.4),
    0.14,
    z + d / 2 + 0.002,
    {
      m: 'gloss',
    },
  );
  r.shadow(x, z, w, d, { a: 0.3 });
  r.solid(x, z, w, d);
}
function aerodactyl(r, x, z) {
  r.at(x, 0, z, 0, () => {
    plinth(r, 0, 0, 2.2, 1.5);
    aeroMount(r);
    caption(r, 0, 0.2, 0.753, 'AERODACTYL', 'OLD AMBER / 142');
  });
}
function kabutops(r, x, z, ry) {
  r.at(x, 0, z, ry, () => {
    plinth(r, 0, 0, 1.7, 1.4);
    kabuMount(r);
    caption(r, 0, 0.2, 0.706, 'KABUTOPS', 'DOME FOSSIL / 141');
  });
}
// The space shuttle on its tank and boosters, ready on the pad.
function shuttle(r, x, z) {
  r.at(x, 0, z, 0, () => {
    r.puck(ink('#8a7a60'), 0, 0, 0, 1.0, 0.1, { r: 0.02, seg: 24 });
    r.puck(ink('#efe7d6'), 0, 0.08, 0, 0.92, 0.22, { r: 0.04, seg: 24 });
    r.panel(ink(BRASS, 'south'), 0, 0.2, 0.5, 0.12, 0.922, { m: 'gloss' });
    r.lathe(
      ink('#e8873f'),
      0,
      0.42,
      -0.2,
      [
        [0.16, 0],
        [0.3, 0.06, 's'],
        [0.3, 1.9, 's'],
        [0.2, 2.3, 's'],
        [0.06, 2.6, 's'],
        [0, 2.66],
      ],
      { seg: 16 },
    );
    for (const s of [-1, 1]) {
      r.lathe(
        ink(WHITE),
        s * 0.42,
        0.34,
        -0.2,
        [
          [0.16, 0],
          [0.12, 0.12],
          [0.12, 2.0, 's'],
          [0.07, 2.3, 's'],
          [0, 2.42],
        ],
        { seg: 10, m: 'gloss' },
      );
      r.lathe(
        ink('#5b6675'),
        s * 0.42,
        0.3,
        -0.2,
        [
          [0.17, 0],
          [0.12, 0.14],
        ],
        { seg: 10 },
      );
    }
    // the orbiter, belly to the tank
    r.lathe(
      ink(WHITE),
      0,
      0.62,
      0.16,
      [
        [0.12, 0],
        [0.19, 0.08, 's'],
        [0.19, 1.3, 's'],
        [0.12, 1.62, 's'],
        [0, 1.78],
      ],
      { seg: 12, sz: 0.85, m: 'gloss' },
    );
    r.lathe(
      ink(DARK),
      0,
      2.2,
      0.16,
      [
        [0.125, 0],
        [0.06, 0.14, 's'],
        [0, 0.2],
      ],
      { seg: 12, sz: 0.85, m: 'gloss' },
    );
    for (const s of [-1, 1]) {
      r.floor(
        ink(WHITE, 'mid'),
        [
          [s * 0.16, 0.2],
          [s * 0.72, 0.2],
          [s * 0.72, 0.26],
          [s * 0.2, 0.26],
        ],
        0,
        { m: 'gloss' },
      );
      // wing: a flat delta, standing on its trailing edge
      r.wall(
        ink(WHITE, 'south'),
        [
          [s * 0.17, 0.66],
          [s * 0.74, 0.66],
          [s * 0.74, 0.78],
          [s * 0.2, 1.62],
        ],
        0.2,
        { m: 'gloss' },
      );
      r.wall(
        ink(DARK, 'south'),
        [
          [s * 0.66, 0.66],
          [s * 0.74, 0.66],
          [s * 0.74, 0.78],
          [s * 0.66, 0.9],
        ],
        0.202,
      );
      r.lathe(
        ink('#5b6675'),
        s * 0.09,
        0.5,
        0.16,
        [
          [0.09, 0],
          [0.05, 0.14],
        ],
        { seg: 8 },
      );
    }
    r.box(ink(WHITE), 0, 0.66, 0.36, 0.03, 0.5, 0.2, { r: 0, m: 'gloss' });
    r.wall(
      ink('#3f8fd6', 'south'),
      [
        [-0.1, 1.86],
        [0.1, 1.86],
        [0.07, 1.98],
        [-0.07, 1.98],
      ],
      0.325,
    );
    r.blot(0, 0, 1.0, { a: 0.3 });
    r.solid(0, 0, 1.8, 1.8);
  });
}

/** The Pewter Museum of Science. */
export function museum() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.2,
    dadoH: 1.2,
    wall: { upper: '#cfc9b6', dado: '#9a927d', rail: '#877858', base: '#695f4c', cap: '#c4b9a0' },
    trimStock: 'granite',
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f1e9d8', '#e4d9c3'],
    grout: '#cdbfa3',
  });
  // a carpet from the door into the hall
  r.rect(ink(BRASS, 'up'), 0, 1.6, 2.5, 6.0, FLOOR + 0.003);
  r.rect(dye('linen', '#87463f', 'up'), 0, 1.6, 2.26, 6.0, FLOOR + 0.0045);
  doormat(r, '#8a7a60', { edge: '#f1e9d8' });
  // the far wall: three dark niches that set off the exhibits, pilasters between, windows above
  const niche = (x, w, top, col, inner) => {
    const pts = [[x - w / 2, 1.29], [x + w / 2, 1.29], ...arc(x, top, w / 2, 0, PI, 16, 0.7)];
    r.wall(ink(col, 'south'), pts, north + 0.004);
    r.wall(
      ink(inner, 'south'),
      pts.map((p) => [x + (p[0] - x) * 0.94, 1.29 + (p[1] - 1.29) * 0.96]),
      north + 0.006,
    );
  };
  niche(0, 5.9, 3.7, '#56605a', '#374a47');
  niche(-4.95, 2.6, 2.9, '#495854', '#37453c');
  niche(4.95, 2.6, 3.4, '#424a53', '#343d47');
  etch(r, 'PEWTER MUSEUM', 0, 4.52, north + 0.024, 0.185, dye('brass', '#b49b67'));
  etch(r, 'NATURAL HISTORY', 0, 3.71, north + 0.025, 0.097, dye('enamel', '#c0bba1'));
  for (const [cx, w, top] of [
    [0, 5.9, 3.7],
    [-4.95, 2.6, 2.9],
    [4.95, 2.6, 3.4],
  ]) {
    const rim = dye('granite', '#b7ab91');
    for (const s of [-1, 1])
      r.box(rim, cx + s * (w * 0.5 + 0.019), 1.24, north + 0.03, 0.085, top - 1.24, 0.092, {
        r: 0.011,
      });
    const arcPts = arc(cx, top, w * 0.5 + 0.018, 0, PI, 24, 0.73).map(([xx, yy]) => [
      xx,
      yy,
      north + 0.035,
    ]);
    r.pipe(rim, arcPts, 0.047, { seg: 8, steps: 26 });
  }
  for (let i = 0; i < 14; i++)
    r.wall(
      ink('#fff6c9', 'raw', 1.2),
      arc(
        3.9 + ((i * 0.618) % 1) * 2.1,
        1.6 + ((i * 0.382) % 1) * 2.2,
        0.02 + (i % 3) * 0.012,
        0,
        TAU,
        6,
      ),
      north + 0.008,
      { m: 'glow' },
    );
  for (const x of [-6.6, -3.3, 3.3, 6.6]) {
    r.box(ink('#efe7d6', 'south'), x, 1.29, north + 0.05, 0.5, 3.6, 0.1, { r: 0.02 });
    r.box(ink(STONE, 'south'), x, 4.85, north + 0.07, 0.7, 0.2, 0.14, { r: 0.03 });
  }
  for (const x of [-4.95, 4.95]) windowN(r, x, 4.35, 1.8, 0.7, { z: north, bars: 3, cross: false });

  aerodactyl(r, 0, -3.2);
  ropes(r, [
    [-1.5, -2.2],
    [0, -2.05],
    [1.5, -2.2],
  ]);
  kabutops(r, -4.4, -3.6, 0.3);
  ropes(r, [
    [-5.4, -2.5],
    [-4.3, -2.35],
    [-3.2, -2.6],
  ]);
  shuttle(r, 4.5, -3.7);
  ropes(r, [
    [3.2, -2.75],
    [4.5, -2.5],
    [5.8, -2.75],
  ]);
  // the Moon Stone, fossils and amber, each in its case
  showcase(r, 2.5, -4.6, { w: 0.9, d: 0.7, glow: '#d9e6ff' }, (y) => {
    r.ball(ink('#7d86a8'), 2.5, y + 0.2, -4.6, 0.2, 0.17, 0.18, { seg: 9, rings: 5, ry: 0.6 });
    r.ball(ink('#9aa3c4'), 2.6, y + 0.14, -4.52, 0.1, 0.1, 0.1, { seg: 7, rings: 4 });
  });
  showcase(r, -6.25, -0.9, { w: 0.8, d: 1.0 }, (y) => {
    r.lathe(
      ink('#b9905a'),
      -6.25,
      y,
      -0.9,
      [
        [0, 0],
        [0.22, 0.02, 's'],
        [0.26, 0.1, 's'],
        [0.18, 0.2, 's'],
        [0.08, 0.26, 's'],
        [0, 0.27],
      ],
      { seg: 12 },
    );
    r.lathe(
      ink('#8a6a40'),
      -6.25,
      y + 0.1,
      -0.9,
      [
        [0.265, 0],
        [0.275, 0.015, 's'],
        [0.265, 0.03],
      ],
      { seg: 12 },
    );
  });
  showcase(r, -6.25, 0.9, { w: 0.8, d: 1.0 }, (y) => {
    r.ball(ink('#8f8a80'), -6.25, y + 0.08, 0.9, 0.24, 0.16, 0.2, { seg: 12, rings: 6 });
    for (let i = 0; i < 4; i++)
      r.lathe(
        ink('#6f6a62'),
        -6.25,
        y + 0.05 + i * 0.03,
        0.9,
        [
          [0.235 - i * 0.03, 0],
          [0.245 - i * 0.03, 0.01, 's'],
          [0.235 - i * 0.03, 0.02],
        ],
        { seg: 12, sz: 0.84 },
      );
  });
  showcase(r, 6.25, 0.2, { w: 0.8, d: 1.0, glow: '#ffd98a' }, (y) => {
    r.ball(ink('#ffb347', 'raw', 1.2), 6.25, y + 0.2, 0.2, 0.17, 0.2, 0.14, {
      seg: 10,
      rings: 6,
      m: 'glow',
    });
    r.ball(ink('#8a5a2e'), 6.25, y + 0.2, 0.2, 0.05, 0.06, 0.05, { seg: 6, rings: 4 });
  });
  // the desk by the door, benches, columns either side of the carpet, plants
  r.prism(
    ink('#8a6a4a'),
    arc(-4.9, 3.3, 1.0, PI, TAU, 14)
      .map((p) => [p[0], p[1], (p[0] + 4.9) / 1.0, (p[1] - 3.3) / 1.0])
      .concat([
        [-3.9, 3.3, 0, 1, 1, 0],
        [-5.9, 3.3, -1, 0, 0, 1],
      ]),
    0,
    0.95,
    { r: 0.02 },
  );
  r.prism(
    ink('#efe7d6'),
    arc(-4.9, 3.3, 1.06, PI, TAU, 14)
      .map((p) => [p[0], p[1], (p[0] + 4.9) / 1.06, (p[1] - 3.3) / 1.06])
      .concat([
        [-3.84, 3.34, 0, 1, 1, 0],
        [-5.96, 3.34, -1, 0, 0, 1],
      ]),
    0.95,
    0.06,
    { r: 0.02, bottom: true, m: 'gloss' },
  );
  r.box(ink(WHITE), -4.9, 1.01, 2.9, 0.3, 0.22, 0.04, { r: 0.01, rx: -0.3 });
  r.shadow(-4.9, 2.85, 2.1, 1.1, { a: 0.3 });
  r.solid(-4.9, 2.8, 2.2, 1.1);
  for (const s of [-1, 1]) {
    column(r, s * 6.25, -2.6, 4.6, { col: '#f6f0e3', trim: STONE, r: 0.26 });
    sofa(r, s * 4.2, 0.9, 1.9, { back: 0, body: '#8a6a4a', cushion: '#b9433f', seats: 1 });
    plant(r, s * 6.3, 4.0, { kind: 'palm', s: 1.05, pot: '#efe7d6' });
  }
  pool(r, 0, -3.0, 3.2, '#fff3d6', 0.1, 2.0);
  pool(r, -4.4, -3.4, 1.8, '#fff3d6', 0.09);
  pool(r, 4.5, -3.6, 1.8, '#fff3d6', 0.09);
  // company and things to use
  r.company(
    'Boy',
    'youngster',
    -2.9,
    -1.9,
    PI,
    'Aerodactyl had teeth like saw blades. I asked if I could touch one. I could not.',
  );
  r.company(
    'Researcher',
    'scientist',
    3.3,
    -1.9,
    PI,
    'We brought the shuttle in through the roof, piece by piece. The Moon Stone came in my pocket.',
  );
  r.use(
    'Read the plate',
    0,
    -2.45,
    'Aerodactyl',
    'A hunter of the ancient skies, raised from a drop of amber. Its wings were wider than this plinth by a good deal.',
    { h: 3.6 },
  );
  r.use(
    'Read the plate',
    -4.3,
    -2.75,
    'Kabutops',
    'It swam with its sickles folded and cut down its prey in a single pass. Found in rock that was once a sea floor.',
    { h: 2.8 },
  );
  r.use(
    'Read the plate',
    4.5,
    -2.85,
    'Space shuttle',
    'A model at one-tenth size. It flew to where the Moon Stones fall from, or so the label hopes.',
    { h: 3.5 },
  );
  r.use(
    'Look in the case',
    2.5,
    -4.6,
    'Moon Stone',
    'A meteorite found on Mt. Moon. Some Sloppymon change at its touch. Nobody yet knows why.',
    { h: 2.0 },
  );
  r.use(
    'Look in the case',
    -6.25,
    -0.9,
    'Helix Fossil',
    'The coiled shell of Omanyte. Mt. Moon gives one up in a lucky year.',
    { h: 2.0 },
  );
  r.use(
    'Look in the case',
    -6.25,
    0.9,
    'Dome Fossil',
    'The shield of Kabuto, plated like armour. Its twin from Mt. Moon is promised to this museum.',
    { h: 2.0 },
  );
  r.use(
    'Look in the case',
    6.25,
    0.2,
    'Old Amber',
    'Ancient resin, warm in colour. Something is caught inside it, folded small.',
    { h: 2.0 },
  );
  // the stairs to the hall of the sky, through a doorway in the east wall
  sideStairs(r, hw, 2.4, true);
  r.stairs('Go upstairs', 6.4, 2.4, 2, [5.6, 2.4], { h: 2.6 });
  r.use(
    'Look at the desk',
    -4.9,
    2.8,
    'Front desk',
    '“Admission ₽50. Children and Ickatchu free.” The till is open and the attendant has gone to lunch.',
    { h: 1.5 },
  );

  return {
    obj: r.build(),
    npc: { x: 1.7, z: -1.4 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}

// A doorway in the east wall with stairs behind it: an arch of dark, and an arrow over it.
function sideStairs(r, hw, z, up) {
  const x = hw - 0.004,
    k = ink('#b9a27a', 'east');
  r.side(
    ink('#2b2330', 'raw'),
    [[z - 0.6, 0], [z + 0.6, 0], [z + 0.6, 1.9], ...arc(z, 1.9, 0.6, 0, PI, 10), [z - 0.6, 1.9]],
    x,
    -1,
    { m: 'glow', concave: true },
  );
  for (const s of [-1, 1]) r.box(k, hw - 0.04, 0, z + s * 0.68, 0.08, 1.95, 0.14, { r: 0.02 });
  r.side(ink(WHITE, 'east'), arc(z, 3.05, 0.26, 0, TAU, 18), x, -1);
  r.side(
    ink('#8a7a60', 'east'),
    [
      [z - 0.13, 3.03 - (up ? 0 : -0.04)],
      [z + 0.13, 3.03 - (up ? 0 : -0.04)],
      [z, 3.03 + (up ? 0.17 : -0.15)],
    ],
    x - 0.002,
    -1,
  );
}
/** The upper floor of the museum: the hall of the sky. The Moon Stone, the planets, a telescope. */
export function museumFloor() {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    NIGHT = '#3d4f9a';
  shell(r, {
    w: hw * 2,
    north,
    h: 5.2,
    dadoH: 1.2,
    wall: { upper: NIGHT, dado: STONE, rail: '#b9a27a', base: '#8a7a60', cap: '#f6f0e3' },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f1e9d8', '#e4d9c3'],
    grout: '#cdbfa3',
  });
  sideStairs(r, hw, 2.4, false);
  r.stairs('Go downstairs', 6.4, 2.4, 1, [5.6, 2.4], { h: 2.6 });
  // the night sky on the far wall: stars, and the moon
  for (let i = 0; i < 60; i++) {
    const x = -6.6 + ((i * 0.61803) % 1) * 13.2,
      y = 1.6 + ((i * 0.3819 + 0.13) % 1) * 3.3,
      s = 0.025 + (i % 5) * 0.012;
    r.wall(ink('#fff6c4', 'raw', 1.5), arc(x, y, s, 0, TAU, 6), north + 0.004, { m: 'glow' });
  }
  r.wall(ink('#fff3c9', 'raw', 1.3), arc(4.6, 3.9, 0.7, 0, TAU, 28), north + 0.006, { m: 'glow' });
  r.wall(ink(NIGHT, 'south'), arc(4.9, 4.05, 0.62, 0, TAU, 26), north + 0.008);
  r.glow(ink('#fff3c9', 'raw'), 4.4, 3.8, north + 0.1, 1.6, { k: 0.16 });
  // the planets, hung in a row
  [
    [-5.2, 0.22, '#c9b39a'],
    [-4.2, 0.3, '#e8b96a'],
    [-3.0, 0.34, '#4fa3e6'],
    [-1.8, 0.27, '#d9644a'],
    [-0.2, 0.62, '#e2b98a'],
    [1.6, 0.52, '#e8d29a'],
    [2.9, 0.38, '#9fdcf2'],
  ].forEach(([x, s, col], i) => {
    r.rod(ink('#b9a27a'), [x, 5.1, north + 1.1], [x, 3.6 - (i % 2) * 0.3 + s, north + 1.1], 0.01, {
      seg: 4,
      cap: false,
    });
    r.ball(ink(col), x, 3.6 - (i % 2) * 0.3, north + 1.1, s, s, s, { seg: 14, rings: 8 });
    if (i === 5)
      r.lathe(
        ink('#f1e2b8'),
        x,
        3.6 - (i % 2) * 0.3,
        north + 1.1,
        [
          [s * 1.3, 0],
          [s * 1.9, 0.012],
          [s * 1.3, 0.024],
        ],
        { seg: 24, rx: 0.4 },
      );
  });
  // the Moon Stone under glass, a meteorite, a telescope on its stand
  r.rect(ink(BRASS, 'up'), 0, -1.0, 3.4, 3.4, FLOOR + 0.003);
  r.rect(ink('#3d4f9a', 'up'), 0, -1.0, 3.1, 3.1, FLOOR + 0.0045);
  showcase(r, 0, -1.0, { w: 1.1, d: 0.9 }, (y) => {
    r.ball(dye('crag', '#8b909c'), 0, y + 0.16, -1.0, 0.22, 0.17, 0.2, { seg: 8, rings: 5 });
    r.ball(ink('#eef2fb'), 0.08, y + 0.22, -0.95, 0.1, 0.08, 0.1, { seg: 6, rings: 4 });
  });
  ropes(r, [
    [-1.3, 0.3],
    [1.3, 0.3],
  ]);
  r.slab(ink(STONE), -4.0, 0, -2.2, 1.9, 0.4, 1.5, { cr: 0.12, r: 0.04 });
  r.ball(dye('crag', '#625d61'), -4.0, 0.95, -2.2, 0.7, 0.58, 0.6, { seg: 10, rings: 6, ry: 0.6 });
  r.ball(dye('crag', '#534e53'), -3.7, 0.75, -1.9, 0.3, 0.26, 0.3, { seg: 8, rings: 5 });
  r.shadow(-4.0, -2.2, 1.9, 1.5, { a: 0.3 });
  r.solid(-4.0, -2.2, 1.9, 1.5);
  r.puck(ink('#8a7a60'), 4.0, 0, -2.4, 0.5, 0.1, { r: 0.03, seg: 16 });
  for (const a of [0.4, 2.5, 4.6])
    r.rod(
      ink('#8a7a60'),
      [4.0 + Math.cos(a) * 0.45, 0.08, -2.4 + Math.sin(a) * 0.45],
      [4.0, 1.25, -2.4],
      0.035,
      { seg: 6 },
    );
  r.rod(ink(BRASS), [4.4, 1.05, -2.05], [3.4, 1.75, -2.95], 0.11, {
    seg: 12,
    rt: 0.15,
    m: 'gloss',
  });
  r.blot(4.0, -2.4, 0.6, { a: 0.28 });
  r.solid(4.0, -2.4, 1.0, 1.0);
  for (const s of [-1, 1])
    column(r, s * 6.2, -4.5, 5.0, { col: '#f6f0e3', trim: '#b9a27a', r: 0.3 });
  sofa(r, -4.2, 1.6, 2.2, { body: WHITE, cushion: '#3d4f9a' });
  plant(r, -6.3, 4.0, { kind: 'broad', s: 1.0, pot: WHITE });
  pool(r, 0, -1.0, 2.6, '#eaf0ff', 0.1);
  r.company(
    'Astronomer',
    'scientist',
    2.2,
    -1.6,
    -1.2,
    'A stone that fell on Mt. Moon, long before there were trainers to pick it up. Certain Sloppymon change when they touch one. We do not let them touch this one.',
  );
  r.company(
    'Girl',
    'lass',
    -2.4,
    1.9,
    2.6,
    'Clefairy came from the moon. Everybody knows that. …The man with the telescope says nobody knows that.',
  );
  r.use(
    'Look at the Moon Stone',
    0,
    -1.0,
    'Moon Stone',
    'Grey, and not quite still: it seems to glow a little when nobody is looking straight at it.',
    { reach: 1.7, h: 2.1 },
  );
  r.use(
    'Look at the meteorite',
    -4.0,
    -2.2,
    'Meteorite',
    'Black, pitted, and heavier than it has any right to be. A plate: “Fell near Pewter. Still warm when found (it was summer).”',
    { reach: 1.9, h: 1.9 },
  );
  r.use(
    'Look through the telescope',
    4.0,
    -2.4,
    'Telescope',
    'It is fixed on the painted moon across the hall. Through it the moon is still painted, but larger.',
    { reach: 1.6, h: 2.0 },
  );
  return {
    obj: r.build(),
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
