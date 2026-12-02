// The Safari Zone gate: a timber lodge. The warden's counter with baskets of Safari Balls, the
// open gate onto the grassland, the map of the four areas, hats and field glasses on the wall.
import { Room, PI, TAU, arc, roundRect } from './kit.js';
import { shell, planks, ink, dye, FLOOR } from './shell.js';
import { plant, sofa, doormat, pool, rug, picture, shelfBall, DARK } from './props.js';
import { masonry } from './gymkit.js';

const LOG = '#c9955e',
  LOG_DARK = '#8a5a30',
  MOSS = '#5f9a57',
  HONEY = '#ecc98f';

// The gate itself: an opening in the far wall with the plain beyond it, in full daylight.
function gate(r, x, north, w, h) {
  const z = north + 0.02,
    sky = ink('#8fd3ff', 'raw', 1.2),
    haze = ink('#e6f6ff', 'raw', 1.35),
    put = (c, pts, k = 1.15, f) =>
      r.wall(ink(c, 'raw', k), pts, z + (put.n += 0.0015), { m: 'glow', ...f });
  put.n = 0;
  r.wall(
    sky,
    [
      [x - w / 2, 0],
      [x + w / 2, 0],
      [x + w / 2, h],
      [x - w / 2, h],
    ],
    z,
    { m: 'glow', cols: [haze, haze, sky, sky] },
  );
  put('#ffffff', arc(x - 0.8, h - 0.5, 0.32, 0, TAU, 14, 0.14), 1.5);
  put('#ffffff', arc(x - 0.5, h - 0.44, 0.24, 0, TAU, 12, 0.12), 1.5);
  put('#ffffff', arc(x + 0.95, h - 0.75, 0.3, 0, TAU, 14, 0.12), 1.5);
  put('#9fd6a0', arc(x - 0.9, 1.05, 1.5, 0, PI, 18, 0.55));
  put('#8fcc8f', arc(x + 0.9, 1.05, 1.6, 0, PI, 18, 0.7));
  put('#8fd86f', [
    [x - w / 2, 0],
    [x + w / 2, 0],
    [x + w / 2, 1.1],
    [x - w / 2, 1.1],
  ]);
  put('#a6e283', [
    [x - w / 2, 0],
    [x + w / 2, 0],
    [x + w / 2, 0.5],
    [x - w / 2, 0.5],
  ]);
  put(
    '#ecd9a6',
    [
      [x - 0.55, 0],
      [x + 0.55, 0],
      [x + 0.12, 1.1],
      [x - 0.12, 1.1],
    ],
    1.2,
  );
  for (const [tx, s] of [
    [-1.25, 1],
    [1.2, 0.8],
    [0.7, 0.5],
  ]) {
    put(
      '#8a6a45',
      [
        [x + tx - 0.05 * s, 1.0],
        [x + tx + 0.05 * s, 1.0],
        [x + tx + 0.05 * s, 1.0 + 0.5 * s],
        [x + tx - 0.05 * s, 1.0 + 0.5 * s],
      ],
      1,
    );
    put('#4fae5f', arc(x + tx, 1.0 + 0.72 * s, 0.34 * s, 0, TAU, 14), 1.05);
    put('#63c06c', arc(x + tx + 0.1 * s, 1.0 + 0.86 * s, 0.2 * s, 0, TAU, 12), 1.1);
  }
  for (let i = 0; i < 9; i++)
    put(
      '#6fc457',
      [
        [x - w / 2 + 0.2 + i * 0.4, 0.14 + (i % 3) * 0.14],
        [x - w / 2 + 0.3 + i * 0.4, 0.14 + (i % 3) * 0.14],
        [x - w / 2 + 0.25 + i * 0.4, 0.34 + (i % 3) * 0.14],
      ],
      1.05,
    );
  // the frame of heavy timber, and the sign over it
  for (const s of [-1, 1])
    r.box(
      dye('endgrain', LOG_DARK, 'south'),
      x + s * (w / 2 + 0.16),
      0,
      north + 0.12,
      0.34,
      h + 0.2,
      0.26,
      {
        r: 0.04,
      },
    );
  r.box(dye('board', LOG_DARK, 'south'), x, h, north + 0.12, w + 1.0, 0.36, 0.3, { r: 0.05 });
  r.box(ink(MOSS, 'south'), x, h + 0.42, north + 0.1, 2.9, 0.86, 0.14, { r: 0.05 });
  r.box(ink(HONEY, 'south'), x, h + 0.48, north + 0.14, 2.7, 0.74, 0.1, { r: 0.04 });
  // a paw print for a sign
  r.wall(ink(MOSS, 'south'), arc(x, h + 0.78, 0.2, 0, TAU, 16, 0.16), north + 0.192);
  for (let i = 0; i < 4; i++)
    r.wall(
      ink(MOSS, 'south'),
      arc(x - 0.27 + i * 0.18, h + 1.02 + (i === 1 || i === 2 ? 0.06 : 0), 0.07, 0, TAU, 10, 0.085),
      north + 0.192,
    );
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      r.panel(
        ink(LOG_DARK, 'south'),
        x + s * (0.75 + i * 0.22),
        h + 0.85,
        0.12,
        0.3 - i * 0.07,
        north + 0.192,
      );
  // low swing gates, open
  for (const s of [-1, 1]) {
    r.box(ink(LOG_DARK), x + s * (w / 2 - 0.05), 0, north + 0.55, 0.1, 0.9, 0.9, { r: 0.02 });
    for (let j = 0; j < 2; j++)
      r.box(ink(LOG), x + s * (w / 2 - 0.05), 0.3 + j * 0.36, north + 0.55, 0.06, 0.12, 0.86, {
        r: 0.02,
      });
  }
  r.glow(ink('#fff8d8', 'raw'), x, FLOOR + 0.06, north + 1.3, 2.2, {
    face: 'up',
    k: 0.22,
    rz: 1.5,
  });
  r.glow(ink('#eaffd8', 'raw'), x, h * 0.5, north + 0.3, 2.4, { k: 0.12 });
}
// A basket of Safari Balls.
function basket(r, x, y, z, s = 1) {
  r.lathe(
    dye('tatami', '#b38d5d'),
    x,
    y,
    z,
    [
      [0, 0],
      [0.2 * s, 0, 'b'],
      [0.24 * s, 0.03],
      [0.3 * s, 0.2 * s, 'b'],
      [0.28 * s, 0.22 * s],
      [0.24 * s, 0.16 * s],
    ],
    { seg: 14 },
  );
  for (let i = 0; i < 6; i++)
    shelfBall(
      r,
      x + Math.sin(i * 1.05) * 0.14 * s,
      y + 0.12 * s + (i % 2) * 0.04,
      z + Math.cos(i * 1.05) * 0.14 * s,
      0.085 * s,
      '#5fa85a',
    );
  shelfBall(r, x, y + 0.2 * s, z, 0.085 * s, '#5fa85a');
}
// A wide-brimmed hat on a peg.
function hat(r, x, y, z, col) {
  r.cyl(dye('canvas', col), x, y, z, 0.26, 0.03, { rx: PI / 2 - 0.25, seg: 16, b: 0.01 });
  r.lathe(
    dye('canvas', col),
    x,
    y,
    z + 0.02,
    [
      [0.15, 0],
      [0.13, 0.12, 's'],
      [0, 0.15],
    ],
    { seg: 12, rx: PI / 2 - 0.25 },
  );
  r.lathe(
    ink(MOSS),
    x,
    y,
    z + 0.03,
    [
      [0.152, 0],
      [0.152, 0.04],
    ],
    { seg: 12, rx: PI / 2 - 0.25 },
  );
}

/** The Safari Zone gate. */
export function safari() {
  const r = new Room(),
    north = -4.6,
    hw = 6,
    h = 4.4;
  shell(r, {
    w: hw * 2,
    north,
    h,
    dadoH: 1.0,
    wall: { upper: HONEY, dado: LOG, rail: LOG_DARK, base: '#6e4524', cap: HONEY },
  });
  // boards on the walls
  masonry(r, hw, north, 6.6, 1.09, h, { col: '#d9b278', h: 0.42, w: 3.2, t: 0.02 });
  planks(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    cols: ['#d7a66c', '#cf9c62', '#dcae76', '#c9955c'],
    gap: '#9a6c3e',
  });
  doormat(r, MOSS, { edge: '#f6e9c4' });
  rug(r, 0.9, 0.9, 4.6, 3.2, [MOSS, '#8fc27f', '#f6e9c4'], { cr: 0.3 });
  // a paw print woven into it
  r.floor(ink('#6fae62', 'up'), arc(0.9, 1.25, 0.62, 0, TAU, 24, 0.5), FLOOR + 0.024);
  for (let i = 0; i < 4; i++)
    r.floor(
      ink('#6fae62', 'up'),
      arc(0.9 - 0.78 + i * 0.52, 0.42 - (i === 1 || i === 2 ? 0.2 : 0), 0.22, 0, TAU, 14, 0.27),
      FLOOR + 0.024,
    );

  gate(r, 1.6, north, 3.0, 2.5);
  r.solid(0.05, north + 0.55, 0.3, 1.0);
  r.solid(3.15, north + 0.55, 0.3, 1.0);

  // the warden's counter, and what he gives out: balls, bait
  const cz = -2.25;
  r.prism(ink(LOG_DARK), roundRect(3.5, 0.84, 0.2, 4, -3.75, cz), 0, 0.1, { r: 0 });
  r.prism(ink(LOG), roundRect(3.6, 0.92, 0.24, 4, -3.75, cz), 0.08, 0.86, { r: 0 });
  for (let i = 0; i < 5; i++)
    r.box(ink(LOG_DARK), -5.2 + i * 0.72, 0.1, cz + 0.462, 0.05, 0.82, 0.02, { r: 0 });
  r.prism(ink(MOSS), roundRect(3.76, 1.08, 0.3, 4, -3.75, cz), 0.93, 0.08, {
    r: 0.03,
    bottom: true,
    m: 'gloss',
  });
  basket(r, -4.7, 1.01, cz, 1.1);
  basket(r, -3.95, 1.01, cz + 0.05, 0.9);
  for (let i = 0; i < 3; i++) {
    r.slab(
      ink(['#e8c27a', '#d9a25f', '#e8c27a'][i]),
      -2.95 + i * 0.3,
      1.01,
      cz - 0.05,
      0.26,
      0.3,
      0.2,
      { cr: 0.07, r: 0.05, seg: 2 },
    );
    r.panel(ink(MOSS, 'south'), -2.95 + i * 0.3, 1.14, 0.14, 0.1, cz + 0.052);
  }
  r.lathe(
    ink('#f2c14e'),
    -2.3,
    1.01,
    cz + 0.2,
    [
      [0, 0],
      [0.075, 0, 'b'],
      [0.08, 0.012],
      [0.062, 0.05, 's'],
      [0.03, 0.075, 's'],
      [0, 0.082],
    ],
    { seg: 12, m: 'gloss' },
  );
  r.shadow(-3.75, cz, 3.7, 1.0, { a: 0.32 });
  // shelves behind him: boxes of bait, more balls, a lamp
  r.box(ink(LOG_DARK), -4.1, 0, north + 0.24, 3.3, 2.0, 0.06, { r: 0 });
  for (let j = 0; j < 4; j++) {
    r.box(ink(LOG), -4.1, 0.4 + j * 0.5, north + 0.26, 3.3, 0.05, 0.44, { r: 0.012 });
    for (let i = 0; i < 9; i++) {
      const x = -5.55 + i * 0.36;
      if ((i + j) % 3 === 0) shelfBall(r, x, 0.45 + j * 0.5, north + 0.3, 0.085, '#5fa85a');
      else if ((i + j) % 3 === 1)
        r.box(
          ink(['#e8c27a', '#c9955e'][i % 2]),
          x,
          0.45 + j * 0.5,
          north + 0.28,
          0.24,
          0.2 + (i % 2) * 0.06,
          0.26,
          { r: 0.012 },
        );
      else
        r.cyl(ink(['#7fb56a', '#e8873f'][i % 2]), x, 0.45 + j * 0.5, north + 0.3, 0.07, 0.24, {
          seg: 8,
          b: 0.01,
        });
    }
  }
  for (const s of [-1, 1])
    r.box(ink(LOG), -4.1 + s * 1.67, 0, north + 0.26, 0.07, 2.1, 0.46, { r: 0.015 });
  r.shadow(-4.1, north + 0.3, 3.3, 0.46, { a: 0.28 });

  // right of the gate: the map of the four areas, hats and field glasses
  picture(r, 4.55, 2.2, 1.9, 1.5, { z: north, frame: LOG_DARK, paper: '#f6e9c4' }, (put) => {
    [
      ['#8fd86f', -0.42, 0.3],
      ['#c9e08a', 0.42, 0.3],
      ['#7fc8b0', -0.42, -0.3],
      ['#e8c27a', 0.42, -0.3],
    ].forEach(([c, x, y]) =>
      put(
        c,
        roundRect(0.78, 0.54, 0.1, 3, x, y).map((p) => [p[0], p[1]]),
      ),
    );
    put('#f6e9c4', [
      [-0.84, -0.04],
      [0.84, -0.04],
      [0.84, 0.04],
      [-0.84, 0.04],
    ]);
    put('#f6e9c4', [
      [-0.04, -0.6],
      [0.04, -0.6],
      [0.04, 0.6],
      [-0.04, 0.6],
    ]);
    put('#59b8f5', arc(-0.45, -0.3, 0.16, 0, TAU, 12, 0.1));
    put('#e8483f', arc(0, -0.62, 0.06, 0, TAU, 8));
    for (const [x, y] of [
      [-0.6, 0.38],
      [-0.3, 0.2],
      [0.3, 0.4],
      [0.6, 0.2],
      [0.5, -0.4],
    ])
      put('#4fae5f', arc(x, y, 0.07, 0, TAU, 8));
  });
  for (let i = 0; i < 3; i++) {
    r.cyl(ink(LOG_DARK), 3.9 + i * 0.66, 3.5, north + 0.02, 0.03, 0.1, {
      rx: PI / 2,
      seg: 6,
      b: 0,
    });
    hat(r, 3.9 + i * 0.66, 3.5, north + 0.1, ['#e8c27a', '#d9b278', '#c9955e'][i]);
  }
  r.cyl(ink(LOG_DARK), 5.65, 2.5, north + 0.02, 0.03, 0.1, { rx: PI / 2, seg: 6, b: 0 });
  r.pipe(
    ink('#6b4a35'),
    [
      [5.65, 2.5, north + 0.1],
      [5.5, 2.1, north + 0.1],
      [5.6, 1.8, north + 0.12],
    ],
    0.012,
    { seg: 4 },
  );
  for (const s of [-1, 1]) {
    r.cyl(ink(DARK), 5.6 + s * 0.07, 1.62, north + 0.1, 0.06, 0.2, { seg: 8, b: 0.012 });
    r.wall(ink('#7fc8ff', 'raw', 1.2), arc(5.6 + s * 0.07, 1.62, 0.045, 0, TAU, 8), north + 0.1, {
      m: 'glow',
    });
  }
  // crates of bait, a bench, a lantern on a post, ferns
  const crate = (x, y, z, s, ry) => {
    r.box(ink('#d9a25f'), x, y, z, s, s * 0.8, s, { r: 0.02, ry });
    r.box(ink(LOG_DARK), x, y + s * 0.34, z, s + 0.012, s * 0.08, s + 0.012, { r: 0, ry });
  };
  crate(5.2, 0, -3.5, 0.8, 0.1);
  crate(5.25, 0.64, -3.5, 0.6, -0.2);
  crate(4.4, 0, -3.8, 0.6, 0.3);
  r.shadow(4.95, -3.6, 1.6, 0.9, { a: 0.3 });
  r.solid(4.95, -3.6, 1.7, 0.95);
  sofa(r, 5.42, 1.0, 2.3, { ry: -PI / 2, seats: 2, body: LOG, cushion: MOSS, foot: LOG_DARK });
  sofa(r, -5.42, 1.6, 2.3, { ry: PI / 2, seats: 2, body: LOG, cushion: MOSS, foot: LOG_DARK });
  for (const s of [-1, 1]) {
    r.cyl(ink(LOG_DARK), s * 5.5, 0, 3.6, 0.07, 1.5, { seg: 8, b: 0.01 });
    r.box(ink(LOG_DARK), s * 5.3, 1.42, 3.6, 0.5, 0.05, 0.05, { r: 0.015 });
    r.cyl(ink('#ffe6a8', 'raw', 1.4), s * 5.12, 1.12, 3.6, 0.1, 0.22, {
      seg: 8,
      b: 0.02,
      m: 'glow',
    });
    r.cyl(ink(DARK), s * 5.12, 1.33, 3.6, 0.12, 0.04, { seg: 8, b: 0.01 });
    r.glow(ink('#ffdf9c', 'raw'), s * 5.12, 1.22, 3.7, 0.8, { k: 0.24 });
    r.blot(s * 5.5, 3.6, 0.15, { a: 0.22 });
    r.solid(s * 5.5, 3.6, 0.3, 0.3);
    plant(r, s * 5.45, 4.5, { kind: 'broad', s: 0.9, pot: '#b9814b' });
  }
  plant(r, -0.6, north + 0.5, { kind: 'palm', s: 1.0, pot: '#b9814b' });
  sideHeads(r, -hw);
  pool(r, 1.6, -2.2, 2.4, '#fff8d8', 0.1, 1.6);
  // company and things to use
  r.company(
    'Boy',
    'youngster',
    2.3,
    -0.4,
    PI,
    'Thirty balls and a bag of bait is all they give you. I used mine up on one Rhyhorn. It yawned at me.',
  );
  r.company(
    'Ranger',
    'guard',
    2.75,
    -3.4,
    -0.4,
    'The gate is open for looking, not for walking. The herds have young; the zone opens again when the warden says so.',
  );
  r.use(
    'Look through the gate',
    1.6,
    north,
    'The Safari Zone',
    'Beyond the gate the grass runs to the hills. Something large moves in it, unhurried.',
    { h: 3.2 },
  );
  r.use(
    'Read the map',
    4.55,
    north,
    'The four areas',
    'Centre: ponds and reeds. East: long grass. North: the hills. West: the quiet woods, and the hut at the far end where the warden keeps his prize.',
    { reach: 2.2, h: 3.3 },
  );
  r.use(
    'Read the notice',
    -hw,
    -0.4,
    'Tracks',
    'Learn the prints before you follow them. Three toes, pressed deep: Rhyhorn. One long slide to the water: Dratini has crossed.',
    { reach: 1.9, h: 3.1 },
  );
  r.use(
    'Read the notice',
    -hw,
    2.2,
    'Rules of the zone',
    'No battling. Bait calms, a stone angers. Walk softly.',
    { reach: 2.0, h: 3.1 },
  );
  r.use(
    'Look at the Safari Balls',
    -4.3,
    cz,
    'Safari Balls',
    'Painted like leaf shade. They only work inside the zone.',
    { reach: 1.5, h: 1.7 },
  );
  r.use('Look at the crates', 4.95, -3.6, 'Crates', 'Crates of bait. The smell is… convincing.', {
    reach: 1.7,
    h: 1.7,
  });

  return {
    obj: r.build(),
    npc: { x: -3.75, z: -3.25 },
    solids: [{ x: -3.75, z: (north - 1.71) / 2, w: 3.8, d: -1.71 - north }, ...r.solids],
    bounds: { minX: -5.5, maxX: 5.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
// Pictures of what lives in the zone, on the west wall: tracks and a horned head.
function sideHeads(r, wall) {
  const k = (c) => ink(c, 'west'),
    q = (c, pts, z, y, lift) =>
      r.side(
        k(c),
        pts.map((p) => [z - p[0], y + p[1]]),
        wall + 0.045 + lift,
        1,
      );
  for (const [z, y] of [
    [-0.4, 2.3],
    [2.2, 2.3],
  ]) {
    r.box(k(LOG_DARK), wall + 0.02, y - 0.55, z, 0.04, 1.1, 1.4, { r: 0.015 });
    q(
      '#f6e9c4',
      [
        [-0.62, -0.47],
        [0.62, -0.47],
        [0.62, 0.47],
        [-0.62, 0.47],
      ],
      z,
      y,
      0,
    );
    for (let i = 0; i < 4; i++) {
      q('#8a5a30', arc(-0.4 + i * 0.27, -0.2 + (i % 2) * 0.3, 0.07, 0, TAU, 8), z, y, 0.002);
      for (let j = 0; j < 3; j++)
        q(
          '#8a5a30',
          arc(-0.47 + i * 0.27 + j * 0.07, -0.07 + (i % 2) * 0.3, 0.025, 0, TAU, 6),
          z,
          y,
          0.002,
        );
    }
  }
}
