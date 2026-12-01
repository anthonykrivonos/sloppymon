// The Pewter Museum of Science: Aerodactyl's skeleton on the wing in the middle of the hall,
// Kabutops on its plinth, the space shuttle, the Moon Stone under glass, fossils in cases.
import { Room, PI, TAU, arc } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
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

const BONE = '#f6ecd6',
  BONE_DARK = '#e2d3b2',
  BRASS = '#e2b23f',
  STONE = '#d9cdb8';

function plinth(r, x, z, w, d, h = 0.34) {
  r.slab(ink('#8a7a60'), x, 0, z, w + 0.14, 0.1, d + 0.14, { cr: 0.1, r: 0.02 });
  r.slab(ink('#efe7d6'), x, 0.08, z, w, h - 0.08, d, { cr: 0.1, r: 0.04 });
  r.panel(ink(BRASS, 'south'), x, h * 0.55, Math.min(0.7, w * 0.4), 0.14, z + d / 2 + 0.002, {
    m: 'gloss',
  });
  r.shadow(x, z, w, d, { a: 0.3 });
  r.solid(x, z, w, d);
}
// Aerodactyl: a skeleton in flight, held up on a steel post. Centre x, z; the head faces south.
function aerodactyl(r, x, z) {
  r.at(x, 0, z, 0, () => {
    const b = ink(BONE),
      d = ink(BONE_DARK),
      Y = 2.5;
    plinth(r, 0, 0, 2.2, 1.5);
    r.cyl(ink('#b9c2cc'), 0, 0.3, -0.2, 0.05, Y - 0.45, { seg: 8, b: 0, m: 'gloss' });
    // spine and tail
    r.pipe(
      b,
      [
        [0, Y - 0.5, -1.7],
        [0, Y - 0.25, -1.1],
        [0, Y, -0.4],
        [0, Y + 0.12, 0.2],
        [0, Y + 0.38, 0.62],
      ],
      0.09,
      { seg: 7, steps: 14 },
    );
    r.lathe(
      b,
      0,
      Y - 0.56,
      -1.82,
      [
        [0.12, 0],
        [0, 0.24],
      ],
      { seg: 6, rx: -1.9 },
    );
    for (let i = 0; i < 7; i++)
      r.ball(
        d,
        0,
        Y - 0.38 + i * 0.08 + (i > 4 ? (i - 4) * 0.05 : 0),
        -1.4 + i * 0.27,
        0.085,
        0.07,
        0.07,
        { seg: 6, rings: 4 },
      );
    // ribs
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1])
        r.pipe(
          b,
          [
            [0, Y + 0.02 + i * 0.02, -0.5 + i * 0.16],
            [s * 0.3, Y - 0.08, -0.46 + i * 0.16],
            [s * 0.3, Y - 0.36, -0.36 + i * 0.16],
            [s * 0.1, Y - 0.5, -0.3 + i * 0.16],
          ],
          0.033,
          { seg: 5, steps: 8 },
        );
    // skull: a long head with a crest and an open jaw
    r.ball(b, 0, Y + 0.5, 0.82, 0.17, 0.15, 0.25, { seg: 12, rings: 7 });
    r.ball(b, 0, Y + 0.46, 1.16, 0.11, 0.08, 0.24, { seg: 10, rings: 6 });
    r.ball(d, 0, Y + 0.3, 1.08, 0.09, 0.035, 0.26, { seg: 8, rings: 5, rx: 0.3 });
    r.lathe(
      b,
      0,
      Y + 0.6,
      0.72,
      [
        [0.07, 0],
        [0, 0.32],
      ],
      { seg: 6, rx: -1.0 },
    );
    for (const s of [-1, 1]) {
      r.ball(ink('#5a4e49'), s * 0.11, Y + 0.54, 0.92, 0.04, 0.05, 0.05, { seg: 6, rings: 4 });
      for (let i = 0; i < 4; i++)
        r.lathe(
          b,
          s * 0.07,
          Y + 0.4,
          1.02 + i * 0.09,
          [
            [0.018, 0],
            [0, -0.07],
          ],
          { seg: 4 },
        );
      // wing: upper arm, forearm, the hand, and three long fingers that carried the membrane
      const sh = [s * 0.22, Y + 0.14, 0.05],
        el = [s * 1.0, Y + 0.5, -0.02],
        wr = [s * 1.85, Y + 0.32, 0.12];
      r.rod(b, sh, el, 0.077, { seg: 7, rt: 0.063 });
      r.rod(b, el, wr, 0.063, { seg: 7, rt: 0.049 });
      r.ball(d, ...el, 0.075, 0.075, 0.075, { seg: 6, rings: 4 });
      r.ball(d, ...wr, 0.065, 0.065, 0.065, { seg: 6, rings: 4 });
      for (const [tx, ty, tz, q] of [
        [3.15, 0.05, 0.05, 0.046],
        [2.75, -0.5, -0.25, 0.04],
        [2.1, -0.75, -0.5, 0.036],
      ])
        r.pipe(
          b,
          [
            wr,
            [
              s * (1.85 + (tx - 1.85) * 0.5),
              Y + 0.32 + (ty - 0.32) * 0.35,
              0.12 + (tz - 0.12) * 0.5,
            ],
            [s * tx, Y + ty, tz],
          ],
          q,
          { seg: 5, steps: 8 },
        );
      for (let i = 0; i < 3; i++)
        r.lathe(
          b,
          s * (1.88 + i * 0.03),
          Y + 0.34,
          0.2 + i * 0.05,
          [
            [0.02, 0],
            [0, 0.14],
          ],
          { seg: 4, rx: 1.2, rz: -s * 0.3 * i },
        );
      // legs
      r.pipe(
        b,
        [
          [s * 0.14, Y - 0.2, -0.75],
          [s * 0.3, Y - 0.6, -0.7],
          [s * 0.26, Y - 0.95, -0.45],
        ],
        0.053,
        { seg: 5, steps: 8 },
      );
      for (let i = 0; i < 3; i++)
        r.lathe(
          b,
          s * (0.2 + i * 0.06),
          Y - 0.97,
          -0.42,
          [
            [0.02, 0],
            [0, 0.13],
          ],
          { seg: 4, rx: 1.9 },
        );
    }
  });
}
// Kabutops: upright, with its two great sickles.
function kabutops(r, x, z, ry) {
  r.at(x, 0, z, ry, () => {
    const b = ink(BONE),
      d = ink(BONE_DARK);
    plinth(r, 0, 0, 1.7, 1.4);
    r.cyl(ink('#b9c2cc'), 0, 0.3, -0.25, 0.035, 1.0, { seg: 6, b: 0, m: 'gloss' });
    r.pipe(
      b,
      [
        [0, 0.75, -0.75],
        [0, 1.0, -0.35],
        [0, 1.3, -0.12],
        [0, 1.72, 0.02],
        [0, 2.0, 0.16],
      ],
      0.083,
      { seg: 7, steps: 14 },
    );
    for (let i = 0; i < 6; i++)
      r.ball(d, 0, 1.05 + i * 0.16, -0.3 + i * 0.075, 0.075, 0.06, 0.075, { seg: 6, rings: 4 });
    r.lathe(
      b,
      0,
      0.72,
      -0.82,
      [
        [0.05, 0],
        [0, 0.22],
      ],
      { seg: 5, rx: -2.2 },
    );
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        r.pipe(
          b,
          [
            [0, 1.36 + i * 0.13, -0.08 + i * 0.03],
            [s * 0.26, 1.34 + i * 0.13, 0.08],
            [s * 0.24, 1.22 + i * 0.13, 0.26],
            [s * 0.06, 1.18 + i * 0.13, 0.3],
          ],
          0.033,
          { seg: 5, steps: 8 },
        );
    // the wide, flat skull with its two points
    r.ball(b, 0, 2.12, 0.26, 0.42, 0.14, 0.3, { seg: 14, rings: 7 });
    r.ball(d, 0, 2.02, 0.4, 0.2, 0.09, 0.16, { seg: 10, rings: 5 });
    for (const s of [-1, 1]) {
      r.lathe(
        b,
        s * 0.4,
        2.12,
        0.2,
        [
          [0.08, 0],
          [0, 0.3],
        ],
        { seg: 6, rz: -s * 1.35, rx: -0.2 },
      );
      r.ball(ink('#5a4e49'), s * 0.14, 2.1, 0.5, 0.05, 0.035, 0.04, { seg: 6, rings: 4 });
      // shoulder, arm, and the sickle in three tapering lengths
      const sh = [s * 0.22, 1.78, 0.06],
        el = [s * 0.6, 1.62, 0.3];
      r.rod(b, sh, el, 0.07, { seg: 6, rt: 0.063 });
      r.ball(d, ...el, 0.07, 0.07, 0.07, { seg: 6, rings: 4 });
      const blade = [
        el,
        [s * 0.95, 1.95, 0.55],
        [s * 1.12, 1.7, 0.95],
        [s * 0.98, 1.2, 1.18],
        [s * 0.78, 0.9, 1.15],
      ];
      for (let i = 0; i < 4; i++)
        r.rod(b, blade[i], blade[i + 1], 0.075 - i * 0.017, {
          seg: 6,
          rt: 0.058 - i * 0.017,
          cap: i === 3,
        });
      // legs
      r.rod(b, [s * 0.14, 0.98, -0.3], [s * 0.36, 0.62, 0.05], 0.07, { seg: 6, rt: 0.056 });
      r.rod(b, [s * 0.36, 0.62, 0.05], [s * 0.3, 0.36, -0.1], 0.056, { seg: 6, rt: 0.049 });
      r.ball(d, s * 0.36, 0.62, 0.05, 0.06, 0.06, 0.06, { seg: 6, rings: 4 });
      for (let i = 0; i < 2; i++)
        r.lathe(
          b,
          s * (0.26 + i * 0.09),
          0.36,
          -0.02,
          [
            [0.03, 0],
            [0, 0.2],
          ],
          { seg: 4, rx: 1.75 },
        );
    }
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
    wall: { upper: '#f6f0e3', dado: STONE, rail: '#b9a27a', base: '#8a7a60', cap: '#f6f0e3' },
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
  r.rect(ink('#b9433f', 'up'), 0, 1.6, 2.26, 6.0, FLOOR + 0.0045);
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
  niche(0, 5.9, 3.7, '#24406e', '#2f5288');
  niche(-4.95, 2.6, 2.9, '#1f5a5c', '#2a7072');
  niche(4.95, 2.6, 3.4, '#1c2550', '#263066');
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
    'A meteorite found on Mt. Moon. Some Pokémon change at its touch. Nobody yet knows why.',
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
  r.use(
    'Look at the desk',
    -4.9,
    2.8,
    'Front desk',
    '“Admission ₽50. Children and Pikachu free.” The till is open and the attendant has gone to lunch.',
    { h: 1.5 },
  );

  return {
    obj: r.build(),
    npc: { x: 1.7, z: -1.4 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
