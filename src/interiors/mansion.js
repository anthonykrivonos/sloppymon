// The Pokémon Mansion on Cinnabar: a ruin. Cracked walls, broken columns, a great stair with
// steps missing, the statues with their secret switches, and the journals left on the tables.
import { Room, PI, TAU, arc, dice } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { doormat, pool, bookcase, table, column } from './props.js';
import { statue, rock } from './gymkit.js';

const PLASTER = '#e9dfd0',
  BRICK = '#c07a5e',
  DUSK = '#9c8f8a',
  WOOD = '#8a6248',
  CARPET = '#b0564e';

// A patch where the plaster has fallen and the brick shows, with a crack running from it.
export function scar(r, x, y, z, s, seed) {
  const rnd = dice(seed),
    pts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    pts.push([
      x + Math.cos(a) * s * (0.6 + rnd() * 0.5),
      y + Math.sin(a) * s * (0.45 + rnd() * 0.4),
    ]);
  }
  r.wall(ink(BRICK, 'south'), pts, z + 0.004, { concave: true });
  for (let j = -1; j <= 1; j++)
    r.panel(ink('#a5644b', 'south'), x, y + j * s * 0.3, s * 0.9, 0.02, z + 0.006);
  let cx = x + s * 0.5,
    cy = y + s * 0.3;
  for (let i = 0; i < 5; i++) {
    const nx = cx + 0.15 + rnd() * 0.25,
      ny = cy + (rnd() - 0.3) * 0.5;
    r.wall(
      ink('#8f837c', 'south'),
      [
        [cx, cy - 0.015],
        [nx, ny - 0.012],
        [nx, ny + 0.012],
        [cx, cy + 0.015],
      ],
      z + 0.004,
    );
    cx = nx;
    cy = ny;
  }
}
// A crack across the floor.
export function crack(r, x, z, len, a, seed) {
  const rnd = dice(seed);
  let px = x,
    pz = z;
  for (let i = 0; i < 7; i++) {
    const b = a + (rnd() - 0.5) * 1.1,
      nx = px + Math.cos(b) * len * 0.16,
      nz = pz + Math.sin(b) * len * 0.16,
      w = 0.035 * (1 - i / 8);
    r.floor(
      ink('#6f625c', 'up'),
      [
        [px - w, pz + w],
        [nx - w, nz + w],
        [nx + w, nz - w],
        [px + w, pz - w],
      ],
      FLOOR + 0.003,
    );
    px = nx;
    pz = nz;
  }
}
// An open journal on a stand, its pages lit.
function journal(r, x, y, z, ry = 0) {
  r.at(x, y, z, ry, () => {
    r.box(ink('#6b3f35'), 0, 0, 0, 0.56, 0.03, 0.4, { r: 0.008, rx: 0.25 });
    for (const s of [-1, 1]) {
      r.box(ink('#fff6dc'), s * 0.135, 0.03, 0.005, 0.25, 0.02, 0.36, {
        r: 0.006,
        rx: 0.25,
        rz: -s * 0.08,
      });
      for (let i = 0; i < 4; i++)
        r.box(
          ink('#8f837c'),
          s * 0.135,
          0.058 + i * 0.016,
          0.1 - i * 0.065,
          0.18 - (i % 2) * 0.05,
          0.004,
          0.012,
          { r: 0, rx: 0.25 },
        );
    }
    r.rod(ink('#e8483f'), [0, 0.05, 0.14], [0.0, 0.01, 0.24], 0.01, { seg: 4 });
    r.glow(ink('#fff0c4', 'raw'), 0, 0.2, 0.1, 0.5, { k: 0.2 });
  });
}
// A piece of a fallen column, lying on its side.
function drum(r, x, z, len, ry, rad = 0.3) {
  r.cyl(ink('#e2d8c8'), x, rad, z, rad, len, { rz: PI / 2, ry, seg: 14, b: 0.03 });
  const cx = x - (Math.cos(ry) * len) / 2,
    cz = z + (Math.sin(ry) * len) / 2,
    w = Math.abs(Math.cos(ry)) * len + Math.abs(Math.sin(ry)) * rad * 2,
    d = Math.abs(Math.sin(ry)) * len + Math.abs(Math.cos(ry)) * rad * 2;
  r.shadow(cx, cz, w, d, { a: 0.3 });
  r.solid(cx, cz, w, d);
}
// Ivy creeping up a wall from the floor.
export function ivy(r, x, z, h, seed, face) {
  const rnd = dice(seed);
  for (let i = 0; i < 22; i++) {
    const t = rnd(),
      y = t * h,
      spread = (1 - t * 0.6) * 0.7,
      dx = (rnd() - 0.5) * 2 * spread,
      s = 0.1 + rnd() * 0.08;
    if (face)
      r.ball(
        ink(i % 2 ? '#5fa85a' : '#4a9450'),
        x + face * 0.05,
        0.1 + y,
        z + dx,
        0.035,
        s * 1.1,
        s * 0.8,
        { seg: 8, rings: 5, rx: rnd() * 3 },
      );
    else
      r.ball(
        ink(i % 2 ? '#5fa85a' : '#4a9450'),
        x + dx,
        0.1 + y,
        z + 0.05,
        s * 0.8,
        s * 1.1,
        0.035,
        { seg: 8, rings: 5, rz: rnd() * 3 },
      );
  }
}

/** The Pokémon Mansion. */
export function mansion() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.2,
    wall: { upper: PLASTER, dado: '#b3a49a', rail: '#7d6e66', base: '#5f524d', cap: PLASTER },
    stripes: { col: '#ded2c0', step: 1.4, width: 0.7, top: 0.6 },
  });
  // floor: some slabs are gone, and bare earth shows
  const gone = [
    [-5.5, 1.5],
    [-4.5, 1.5],
    [-5.5, 0.5],
    [3.5, 2.5],
    [4.5, 2.5],
    [5.5, -1.5],
    [2.5, -0.5],
    [-2.5, 3.5],
    [-3.5, -2.5],
  ];
  r.rect(ink('#8a7466', 'up'), 0, 0.65, hw * 2, 11.9, FLOOR - 0.012);
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#ded5c8', '#cfc4b5'],
    grout: '#a89b8c',
    skip: (x, z) => gone.some(([gx, gz]) => Math.abs(x - gx) < 0.1 && Math.abs(z - gz) < 0.1),
  });
  crack(r, -1.5, 2.2, 3.2, -0.5, 3);
  crack(r, 3.2, 0.4, 2.6, 2.4, 7);
  crack(r, -4.4, -1.2, 2.4, 0.9, 11);
  crack(r, 1.2, -2.2, 2.0, 0.2, 5);
  doormat(r, '#7d6e66', { edge: '#e9dfd0' });
  // the carpet, faded and torn in three
  for (const [z, d] of [
    [3.0, 2.2],
    [0.6, 1.9],
    [-1.6, 1.6],
  ]) {
    r.rect(ink('#d2a25f', 'up'), 0.05 * z, z, 2.1, d, FLOOR + 0.004);
    r.rect(ink(CARPET, 'up'), 0.05 * z, z, 1.86, d - 0.1, FLOOR + 0.0055);
  }
  r.floor(
    ink(CARPET, 'up'),
    [
      [-1.0, 1.75],
      [-1.5, 1.4],
      [-0.9, 1.3],
    ],
    FLOOR + 0.0055,
  );
  r.floor(
    ink(CARPET, 'up'),
    [
      [0.95, -0.5],
      [1.5, -0.8],
      [0.9, -0.9],
    ],
    FLOOR + 0.0055,
  );

  // the walls: fallen plaster, cracks, a hole with the dark behind it, ivy
  scar(r, -4.6, 3.3, north, 0.9, 4);
  scar(r, 3.9, 2.4, north, 0.7, 9);
  scar(r, 5.9, 3.9, north, 0.6, 14);
  scar(r, -1.9, 4.2, north, 0.5, 21);
  r.wall(
    ink('#2b2330', 'raw'),
    [
      [5.0, 1.3],
      [5.7, 1.25],
      [6.1, 1.8],
      [5.8, 2.5],
      [5.2, 2.6],
      [4.8, 2.0],
    ],
    north + 0.008,
    { m: 'glow', concave: true },
  );
  ivy(r, -6.3, north, 3.4, 5, 0);
  ivy(r, 2.9, north, 2.2, 8, 0);
  ivy(r, -hw, 1.2, 3.0, 12, 1);
  ivy(r, hw, -2.2, 2.6, 15, -1);

  // the great stair up the middle of the far wall: steps missing, a dark door at the top
  const sw = 3.4,
    n = 8;
  for (let i = 0; i < n; i++) {
    if (i === 3 || i === 6) continue;
    const z = -2.6 - i * 0.3,
      broken = i === 2 || i === 5;
    r.box(
      ink('#b9aa98'),
      broken ? -0.5 : 0,
      0,
      z - 0.15,
      broken ? sw - 1.0 : sw,
      (i + 1) * 0.2 - 0.03,
      0.3,
      { r: 0 },
    );
    r.box(
      ink('#e2d8c8'),
      broken ? -0.5 : 0,
      (i + 1) * 0.2 - 0.035,
      z - 0.14,
      broken ? sw - 1.0 : sw + 0.06,
      0.045,
      0.33,
      { r: 0.015 },
    );
  }
  r.box(ink('#b9aa98'), 0, 0, north + 0.15, sw, 1.6, 0.3, { r: 0 });
  for (const s of [-1, 1]) {
    r.box(ink('#cfc4b5'), s * (sw / 2 + 0.14), 0, -3.75, 0.24, 1.0, 2.9, { r: 0.03 });
    for (let i = 0; i < 5; i++)
      r.cyl(ink('#e2d8c8'), s * (sw / 2 + 0.14), 1.0 + i * 0.2, -2.7 - i * 0.56, 0.06, 0.5, {
        seg: 8,
        b: 0.01,
      });
    r.rod(ink(WOOD), [s * (sw / 2 + 0.14), 1.52, -2.6], [s * (sw / 2 + 0.14), 2.42, -5.1], 0.06, {
      seg: 6,
    });
    r.ball(ink('#e2d8c8'), s * (sw / 2 + 0.14), 1.62, -2.5, 0.13, 0.13, 0.13, {
      seg: 10,
      rings: 6,
    });
  }
  r.wall(
    ink('#2b2330', 'raw'),
    [[-0.8, 1.6], [0.8, 1.6], ...arc(0, 3.2, 0.8, 0, PI, 12)],
    north + 0.01,
    { m: 'glow' },
  );
  r.box(ink(WOOD, 'south'), 0, 1.58, north + 0.03, 1.9, 0.08, 0.06, { r: 0.02 });
  for (const s of [-1, 1])
    r.box(ink(WOOD, 'south'), s * 0.88, 1.6, north + 0.03, 0.14, 1.6, 0.06, { r: 0.02 });
  rock(r, 0.9, -3.5, 0.5, '#b9aa98', { solid: false });
  rock(r, 1.3, -4.4, 0.4, '#b9aa98', { solid: false });
  r.shadow(0, -3.8, sw + 0.6, 3.0, { a: 0.26 });
  r.solid(0, -3.85, sw + 0.8, 2.9);

  // columns: two stand, two have fallen
  column(r, -3.6, -1.0, 4.4, { col: '#ece3d4', trim: '#d6cab8', r: 0.3 });
  column(r, 3.6, -1.0, 4.4, { col: '#ece3d4', trim: '#d6cab8', r: 0.3 });
  column(r, 3.6, 2.0, 1.4, { col: '#ece3d4', trim: '#d6cab8', r: 0.3 });
  drum(r, 5.3, 1.3, 1.3, 0.5);
  drum(r, 5.9, 2.6, 0.9, -0.9);
  column(r, -3.6, 2.0, 1.9, { col: '#ece3d4', trim: '#d6cab8', r: 0.3 });
  drum(r, -5.2, 3.2, 1.2, 2.3);
  for (const [x, z, s] of [
    [4.5, 2.7, 0.34],
    [-4.5, 2.9, 0.3],
    [-2.9, 2.9, 0.26],
    [2.7, 1.5, 0.3],
  ])
    rock(r, x, z, s, '#d6cab8', { solid: false });

  // the statues, eyes alight: one of them hides a switch
  const eyes = (x, z, ry) =>
    r.at(x, 0, z, ry, () => {
      for (const s of [-1, 1])
        r.wall(ink('#ff5a4a', 'raw', 1.7), arc(s * 0.07, 1.225, 0.022, 0, TAU, 6), 0.199, {
          m: 'glow:pulse',
        });
      r.glow(ink('#ff6a5a', 'raw'), 0, 1.23, 0.3, 0.4, { k: 0.22 });
    });
  for (const [x, z, ry] of [
    [-5.9, -3.9, 0.4],
    [5.9, -3.9, -0.4],
    [-1.75, 3.9, 0],
  ]) {
    statue(r, x, z, { stone: '#8f8a86', pale: '#a8a29c', base: '#5f524d', ry });
    eyes(x, z, ry);
  }
  // journals on a reading table and a desk, a bookcase with half its books on the floor
  table(r, -5.2, -1.6, 1.8, 0.9, 0.76, { top: WOOD, leg: '#6b4a38', cr: 0.06 });
  journal(r, -5.4, 0.78, -1.6, 0.3);
  r.cyl(ink('#fffaf0'), -4.6, 0.76, -1.75, 0.04, 0.2, { seg: 6, b: 0 });
  r.lathe(
    ink('#ffd98a', 'raw', 1.8),
    -4.6,
    0.96,
    -1.75,
    [
      [0, 0],
      [0.03, 0.03, 's'],
      [0.02, 0.07, 's'],
      [0, 0.12],
    ],
    { seg: 6, m: 'glow' },
  );
  r.glow(ink('#ffc46b', 'raw'), -4.6, 1.02, -1.7, 0.6, { k: 0.3, m: 'halo:flame' });
  table(r, 2.3, 3.4, 1.5, 0.8, 0.74, { top: WOOD, leg: '#6b4a38', cr: 0.06 });
  journal(r, 2.3, 0.76, 3.4, -0.2);
  for (let i = 0; i < 3; i++)
    r.box(
      ink('#fff6dc'),
      2.9 + i * 0.25,
      FLOOR + 0.002 + i * 0.002,
      4.2 + (i % 2) * 0.3,
      0.24,
      0.006,
      0.32,
      { r: 0, ry: i * 0.9 },
    );
  bookcase(r, 5.3, north + 0.25, 2.0, 2.1, {
    wood: WOOD,
    back: '#6b4a38',
    kick: '#6b4a38',
    seed: 6,
    books: ['#a8504a', '#5f7d8a', '#b99a5a', '#6b7f5a', '#e9dfd0', '#7d6e8a'],
  });
  for (let i = 0; i < 6; i++)
    r.box(
      ink(['#a8504a', '#5f7d8a', '#b99a5a', '#e9dfd0'][i % 4]),
      4.5 + ((i * 0.37) % 1) * 1.5,
      FLOOR + 0.002 + (i % 3) * 0.05,
      -4.2 + ((i * 0.61) % 1) * 0.7,
      0.3,
      0.05,
      0.22,
      { r: 0.006, ry: i * 1.3 },
    );
  // the fallen chandelier
  r.lathe(
    ink('#d9ad3f'),
    0.7,
    0.05,
    1.5,
    [
      [0.55, 0, 's'],
      [0.62, 0.05, 's'],
      [0.55, 0.1, 's'],
      [0.5, 0.05, 's'],
      [0.55, 0, 's'],
    ],
    { seg: 20, rx: 0.12, m: 'gloss' },
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    r.cyl(ink('#fffaf0'), 0.7 + Math.sin(a) * 0.56, 0.1, 1.5 + Math.cos(a) * 0.56, 0.035, 0.16, {
      seg: 6,
      b: 0,
      rz: Math.sin(a) * 0.5,
      rx: Math.cos(a) * 0.5,
    });
  }
  r.pipe(
    ink('#d9ad3f'),
    [
      [0.7, 0.12, 1.5],
      [0.9, 0.2, 1.2],
      [1.3, 0.06, 0.9],
      [1.6, 0.05, 0.5],
    ],
    0.02,
    { seg: 5, m: 'gloss' },
  );
  r.blot(0.7, 1.5, 0.7, { a: 0.28 });
  r.solid(0.7, 1.5, 1.2, 1.2);

  // dusty light from the broken roof
  const top = [1.0, 0.86, 0.6].map((v) => v * 0.16),
    low = [0, 0, 0];
  r.put(
    'halo',
    [-3.4, 5.0, -4.6, -1.8, 5.0, -4.6, -0.2, 0.1, 0.6, -3.2, 0.1, 0.6],
    [0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1],
    [...top, ...top, ...low, ...low],
    [0, 1, 2, 0, 2, 3],
  );
  pool(r, -1.7, 0.6, 2.2, '#ffe9b8', 0.14, 1.5);
  const pulse = r.own('glow:pulse'),
    flame = r.own('halo:flame');
  r.tick((t) => {
    pulse.color.setScalar(0.6 + 0.4 * Math.sin(t * 1.7));
    flame.opacity = 0.75 + 0.25 * Math.sin(t * 8) * Math.sin(t * 5.1);
  });
  // company and things to use
  r.company(
    'Researcher',
    'scientist',
    3.9,
    3.5,
    -PI / 2,
    'I am copying out what is left of the diaries. Whoever lived here made something, and then ran from it.',
  );
  r.company(
    'Rattata',
    'Rattata',
    -5.2,
    1.1,
    0.8,
    'A Rattata sits where the floor has fallen in, washing its whiskers. It has plainly lived here longer than you have been alive.',
  );
  r.use(
    'Read the journal',
    -5.4,
    -1.6,
    'Journal',
    'Midsummer. Deep in a far jungle we met a Pokémon that no register holds: small, quick, the colour of dawn. We have named it Mew.',
    { reach: 1.5, h: 1.4 },
  );
  r.use(
    'Read the journal',
    2.3,
    3.4,
    'Journal',
    'Late winter. Mew has had a child. We call the newborn Mewtwo. It does not blink when we come into the room.',
    { reach: 1.5, h: 1.4 },
  );
  r.use(
    'Read the torn pages',
    5.0,
    north + 0.25,
    'Journal',
    'Autumn. It is too strong. It has stopped pretending to obey us. — The rest of the page is burnt.',
    { h: 2.4 },
  );
  for (const [x, z] of [
    [-5.9, -3.9],
    [5.9, -3.9],
    [-1.75, 3.9],
  ])
    r.use(
      'Examine the statue',
      x,
      z,
      'Statue',
      'A stone Pokémon with ruby eyes. Its tongue is a switch. You press it: far off something heavy slides, and stops.',
      { reach: 1.5, h: 1.8 },
    );
  r.use(
    'Look up the stairs',
    0,
    -2.4,
    'The great stair',
    'Half the steps have fallen through. From the dark above comes a slow dripping.',
    { reach: 1.5, h: 2.4 },
  );
  r.use(
    'Look at the chandelier',
    0.7,
    1.5,
    'Chandelier',
    'Down from the ceiling since the fire. Candle stubs still stand in three of its cups.',
    { reach: 1.5, h: 0.9 },
  );

  return {
    obj: r.build(),
    npc: { x: -1.6, z: -1.3 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
