// The Celadon Department Store: the square counter in the middle with the clerk inside it, the
// directory of the five floors, the lift, the escalator, a wall of televisions, drink machines.
import { Room, PI, TAU, arc, outline, roundRect, sheer } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { plant, sofa, doormat, pool, pokeball, potion, wallBall, WHITE, DARK } from './props.js';
import { gondola } from './mart.js';

const GREEN = '#45ad7c',
  DEEP = '#2f8560',
  MINT = '#bfe6cf',
  STEEL = '#d5dde4',
  IRON = '#5b6675';

// One drinks machine: a lit front of cans, a slot, a tray.
function vending(r, x, z, col, cans) {
  r.at(x, 0, z, 0, () => {
    r.slab(ink(col), 0, 0, 0, 1.0, 1.95, 0.7, { cr: 0.07, r: 0.04, m: 'gloss' });
    const a = ink('#f4fbff', 'raw', 1.3),
      b = ink('#cfeeff', 'raw', 1.1);
    r.wall(
      a,
      [
        [-0.4, 0.95],
        [0.22, 0.95],
        [0.22, 1.8],
        [-0.4, 1.8],
      ],
      0.352,
      { m: 'glow', cols: [b, b, a, a] },
    );
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        r.cyl(
          ink(cans[(i + j) % cans.length]),
          -0.32 + i * 0.155,
          1.02 + j * 0.27,
          0.37,
          0.05,
          0.16,
          { seg: 6, b: 0, m: 'gloss' },
        );
        r.wall(
          ink(j === 1 && i === 2 ? '#ff6a5c' : '#7dffb0', 'raw', 1.4),
          arc(-0.32 + i * 0.155, 0.985 + j * 0.27, 0.014, 0, TAU, 6),
          0.356,
          { m: 'glow' },
        );
      }
    r.box(ink(DARK), 0.34, 1.25, 0.34, 0.14, 0.4, 0.03, { r: 0.01 });
    r.panel(ink('#8dffb5', 'raw', 1.4), 0.34, 1.56, 0.1, 0.06, 0.357, { m: 'glow' });
    r.box(ink(DARK), 0, 0.3, 0.34, 0.7, 0.24, 0.03, { r: 0.012 });
    wallBall(r, 0, 0.72, 0.354, 0.1, { top: WHITE, bottom: WHITE, line: DARK });
    r.glow(ink('#dff3ff', 'raw'), -0.1, 1.38, 0.42, 0.8, { k: 0.16 });
    r.shadow(0, 0.04, 1.0, 0.7, { a: 0.3 });
    r.solid(0, 0, 1.0, 0.7);
  });
}
// The escalator to the floors above: steps between glass sides, rising to the right.
function escalator(r, x0, x1, north, h) {
  const z0 = north + 0.25,
    z1 = north + 1.35,
    n = 11,
    run = (x1 - x0 - 0.5) / n;
  r.box(ink(IRON), (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0 + 0.2, { r: 0.02 });
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.5 + (i + 0.5) * run,
      y = ((i + 1) / n) * h;
    r.box(
      ink(i % 2 ? '#8a94a3' : '#7b8594'),
      x,
      0.08,
      (z0 + z1) / 2,
      run + 0.01,
      y - 0.08,
      z1 - z0 - 0.16,
      { r: 0 },
    );
    r.box(
      ink('#f7cf3d'),
      x - run / 2 + 0.03,
      y - 0.012,
      (z0 + z1) / 2,
      0.05,
      0.014,
      z1 - z0 - 0.16,
      { r: 0 },
    );
  }
  r.rect(ink('#8a94a3', 'up'), x0 + 0.1, (z0 + z1) / 2, 0.8, z1 - z0 - 0.16, 0.085);
  for (const z of [z0, z1]) {
    const pts = [
      [x0 - 0.2, 0.1],
      [x1, 0.1],
      [x1, h + 0.95],
      [x1 - 0.1, h + 0.95],
      [x0 + 0.5, 1.0],
      [x0 - 0.2, 1.0],
    ];
    r.wall(sheer(ink('#dff3ff'), 0.22), pts, z, { m: 'glass', concave: true });
    r.pipe(
      ink(DARK),
      [
        [x0 - 0.2, 1.02, z],
        [x0 + 0.5, 1.02, z],
        [x1 - 0.1, h + 0.97, z],
        [x1, h + 0.97, z],
      ],
      0.045,
      { seg: 6, tension: 0.08 },
    );
  }
  // an arrow that points the way up
  r.wall(ink(GREEN, 'south'), arc(x0 + 0.2, 2.6, 0.3, 0, TAU, 20), north + 0.006, { m: 'gloss' });
  r.wall(
    ink(WHITE, 'south'),
    [
      [x0 + 0.02, 2.5],
      [x0 + 0.38, 2.5],
      [x0 + 0.2, 2.78],
    ],
    north + 0.008,
  );
  r.shadow((x0 + x1) / 2, (z0 + z1) / 2 + 0.2, x1 - x0, z1 - z0, { a: 0.3 });
  r.solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0 + 0.2);
}
// A television with a game running, for the wall of sets.
function screenTV(r, x, y, z, w, h, hue) {
  r.box(ink('#3d4450'), x, y - h / 2, z, w, h, 0.34, { r: 0.04, m: 'gloss' });
  const a = ink(hue, 'raw', 1.1),
    b = ink('#f4fbff', 'raw', 1.4);
  r.wall(
    a,
    [
      [x - w / 2 + 0.07, y - h / 2 + 0.07],
      [x + w / 2 - 0.07, y - h / 2 + 0.07],
      [x + w / 2 - 0.07, y + h / 2 - 0.07],
      [x - w / 2 + 0.07, y + h / 2 - 0.07],
    ],
    z + 0.172,
    { m: 'glow', cols: [a, a, b, b] },
  );
  r.wall(
    ink('#ffffff', 'raw', 1.6),
    arc(x - w * 0.16, y - h * 0.08, h * 0.13, 0, TAU, 10),
    z + 0.174,
    { m: 'glow' },
  );
  r.wall(
    ink('#ffe066', 'raw', 1.5),
    [
      [x + w * 0.08, y - h * 0.22],
      [x + w * 0.3, y - h * 0.22],
      [x + w * 0.3, y - h * 0.08],
      [x + w * 0.08, y - h * 0.08],
    ],
    z + 0.174,
    { m: 'glow' },
  );
}

/** The Celadon Department Store. */
export function department() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.1,
    wall: { upper: '#fff8e8', dado: MINT, rail: GREEN, base: DEEP, cap: '#fff8e8' },
    stripes: { col: '#f7e6c4', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#fcf5e3', '#f2e6ca'],
    grout: '#dccba4',
  });
  doormat(r, GREEN, { edge: '#fff8e8' });
  r.box(ink(GREEN, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  // a green path in the floor from the door round the counter
  r.rect(ink('#cfeedd', 'up'), 0, 2.3, 2.2, 5.2, FLOOR + 0.003);
  r.floor(
    ink('#cfeedd', 'up'),
    roundRect(6.6, 4.6, 0.6, 5, 0, -1.7).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );

  // the counter: a square ring with the way in at the back
  const cz = -1.7,
    ringOf = (e) =>
      outline(
        [
          -2.1 - e,
          cz + 1.3 + e,
          2.1 + e,
          cz + 1.3 + e,
          2.1 + e,
          cz - 1.3 - e,
          1.25 - e,
          cz - 1.3 - e,
          1.25 - e,
          cz + 0.45 - e,
          -1.25 + e,
          cz + 0.45 - e,
          -1.25 + e,
          cz - 1.3 - e,
          -2.1 - e,
          cz - 1.3 - e,
        ],
        [0.3, 0.3, 0.1, 0, 0.1, 0.1, 0, 0.1],
        4,
      );
  r.prism(ink(DEEP), ringOf(-0.05), 0, 0.1, { r: 0, concave: true });
  r.prism(ink(GREEN), ringOf(0), 0.08, 0.86, { r: 0, concave: true, m: 'gloss' });
  r.prism(ink(WHITE), ringOf(0.015), 0.58, 0.1, { r: 0.004, concave: true });
  r.prism(ink(WHITE), ringOf(0.06), 0.93, 0.08, {
    r: 0.03,
    bottom: true,
    concave: true,
    m: 'gloss',
  });
  wallBall(r, 0, 0.5, cz + 1.322, 0.26, { top: WHITE, bottom: WHITE, line: DEEP });
  r.shadow(0, cz, 4.3, 2.7, { a: 0.32 });
  r.solid(0, cz, 4.32, 2.72);
  // on it: a till, stones, discs, a doll, balls
  r.slab(ink('#e4e9ef'), 1.1, 1.01, cz + 0.9, 0.46, 0.18, 0.36, { cr: 0.05, r: 0.025, m: 'gloss' });
  r.panel(ink('#8dffb5', 'raw', 1.5), 1.1, 1.26, 0.2, 0.09, cz + 0.8, { m: 'glow' });
  r.box(ink('#e4e9ef'), 1.1, 1.18, cz + 0.77, 0.26, 0.16, 0.05, { r: 0.02, m: 'gloss' });
  ['#ff7a3d', '#59b8f5', '#ffe066', '#7fd08a', '#c9a6ff'].forEach((c, i) =>
    r.lathe(
      ink(c),
      -1.72,
      1.01,
      cz - 0.9 + i * 0.42,
      [
        [0, 0],
        [0.07, 0.03],
        [0.09, 0.1, 's'],
        [0.05, 0.19, 's'],
        [0, 0.22],
      ],
      { seg: 6, m: 'gloss' },
    ),
  );
  ['#e8483f', '#f2c14e', '#59b8f5', '#b56fc4'].forEach((c, i) => {
    r.cyl(ink(c), 1.72, 1.01, cz - 0.9 + i * 0.48, 0.12, 0.02, { seg: 14, b: 0, m: 'gloss' });
    r.cyl(ink(WHITE), 1.72, 1.03, cz - 0.9 + i * 0.48, 0.04, 0.004, { seg: 8, b: 0 });
  });
  [0, 1, 2].forEach((i) =>
    pokeball(r, -0.75 + i * 0.26, 1.105, cz + 0.95, 0.09, {
      seg: 10,
      top: ['#e8483f', '#3f8fd6', '#f2c230'][i],
    }),
  );
  ['#a98cf0', '#ff9a4a', '#ffd84a'].forEach((c, i) =>
    potion(r, 0.25 + i * 0.17, 1.01, cz + 0.95, c),
  );

  // along the far wall: the lift, the wall of televisions, the directory, drinks, the escalator
  r.box(ink(IRON, 'south'), -5.85, 0, north + 0.04, 1.7, 2.5, 0.08, { r: 0.02 });
  for (const s of [-1, 1])
    r.box(ink(STEEL, 'south'), -5.85 + s * 0.37, 0.04, north + 0.07, 0.7, 2.2, 0.06, {
      r: 0.012,
      m: 'gloss',
    });
  r.panel(ink('#2a3340', 'south'), -5.85, 2.36, 1.0, 0.16, north + 0.082);
  for (let i = 0; i < 5; i++)
    r.wall(
      ink(i === 0 ? '#ffd45c' : '#56708c', 'raw', i === 0 ? 1.6 : 0.8),
      arc(-6.21 + i * 0.18, 2.36, 0.045, 0, TAU, 8),
      north + 0.084,
      { m: 'glow' },
    );
  r.rect(ink(IRON, 'up'), -5.85, north + 0.5, 1.6, 0.7, FLOOR + 0.004);
  r.box(ink('#c58a52'), -3.35, 0, north + 0.3, 2.7, 0.5, 0.5, { r: 0.03 });
  [
    ['#59c8ff', -4.05, 0.9],
    ['#ff8fb0', -3.35, 0.9],
    ['#8dffb5', -2.65, 0.9],
    ['#ffd45c', -3.7, 1.52],
    ['#c9a6ff', -3.0, 1.52],
  ].forEach(([c, x, y]) => screenTV(r, x, y, north + 0.28, 0.66, 0.56, c));
  r.box(ink('#d9dce3'), -3.35, 0.5, north + 0.42, 0.4, 0.08, 0.24, { r: 0.02, m: 'gloss' });
  r.glow(ink('#dff3ff', 'raw'), -3.35, 1.2, north + 0.5, 1.6, { k: 0.12 });
  r.shadow(-3.35, north + 0.32, 2.7, 0.5, { a: 0.3 });
  r.solid(-3.35, north + 0.3, 2.7, 0.55);
  // the directory: five floors, five colours, a mark for what each sells
  r.box(ink(DEEP, 'south'), 0, 1.4, north + 0.03, 2.5, 2.7, 0.06, { r: 0.02 });
  r.panel(ink(WHITE, 'south'), 0, 2.75, 2.3, 2.5, north + 0.062);
  ['#f58aa8', '#59b8f5', '#f7cf3d', '#a98cf0', '#7fd08a'].forEach((c, i) => {
    const y = 3.75 - i * 0.48;
    r.panel(ink(c, 'south'), 0, y, 2.1, 0.4, north + 0.064);
    r.wall(ink(WHITE, 'south'), arc(-0.8, y, 0.14, 0, TAU, 12), north + 0.066);
    for (let j = 0; j <= 4 - i; j++)
      r.panel(
        ink(DARK, 'south'),
        -0.8,
        y - 0.09 + j * 0.045 - (4 - i) * 0.0,
        0.1 - (j % 2) * 0.03,
        0.02,
        north + 0.068,
      );
    r.panel(ink(WHITE, 'south'), 0.25, y + 0.07, 1.2, 0.06, north + 0.066);
    r.panel(ink(WHITE, 'south'), 0.05, y - 0.08, 0.8, 0.06, north + 0.066);
  });
  ['#e8483f', '#3f8fd6', '#f2b83a'].forEach((c, i) =>
    vending(
      r,
      2.35 + i * 1.08,
      north + 0.38,
      c,
      [
        ['#59b8f5', '#dff3ff'],
        ['#b9773f', '#ffb347'],
        ['#ffd84a', '#fff3a0'],
      ][i],
    ),
  );
  escalator(r, 4.75, hw - 0.02, north, 2.3);

  // shelves of goods either side, a table of dolls, benches by the door
  gondola(r, -4.9, 0.4, 2.9, 31, { trim: GREEN });
  gondola(r, 4.9, 0.4, 2.9, 44, { trim: GREEN });
  r.puck(ink(GREEN), -4.6, 0, 2.9, 0.8, 0.1, { r: 0.03 });
  r.puck(ink(WHITE), -4.6, 0.1, 2.9, 0.74, 0.55, { r: 0.04, m: 'gloss' });
  r.puck(ink('#f7cf3d'), -4.6, 0.65, 2.9, 0.78, 0.05, { r: 0.02, m: 'gloss' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      x = -4.6 + Math.sin(a) * 0.45,
      z = 2.9 + Math.cos(a) * 0.45,
      c = ink(i % 2 ? '#ffb3c8' : '#f7d038');
    r.ball(c, x, 0.83, z, 0.12, 0.13, 0.11, { seg: 8, rings: 5 });
    r.ball(c, x, 1.02, z, 0.11, 0.1, 0.1, { seg: 8, rings: 5 });
    for (const s of [-1, 1])
      r.lathe(
        c,
        x + s * 0.07,
        1.08,
        z,
        [
          [0.035, 0],
          [0, i % 2 ? 0.07 : 0.16],
        ],
        { seg: 5, rz: -s * 0.4 },
      );
  }
  r.blot(-4.6, 2.9, 0.86, { a: 0.3 });
  r.solid(-4.6, 2.9, 1.5, 1.5);
  sofa(r, 4.7, 2.9, 2.2, { back: 0, body: WHITE, cushion: GREEN, seats: 2 });
  plant(r, 6.3, 4.2, { kind: 'palm', s: 1.0, pot: WHITE });
  plant(r, -6.3, 4.4, { kind: 'broad', s: 1.0, pot: WHITE });
  plant(r, -6.35, -2.2, { kind: 'broad', s: 0.95, pot: WHITE, seed: 3 });
  pool(r, 0, 1.2, 3.0, '#fff6dc', 0.08, 1.8);
  // company and things to use
  r.company(
    'Shopper',
    'beauty',
    -2.9,
    1.9,
    0.4,
    'Five floors and a roof. I start at the top and let the escalator do the choosing.',
  );
  r.company(
    'Boy',
    'youngster',
    3.45,
    -3.75,
    PI,
    'The machine ate my coin and gave me nothing. I am telling the clerk. After one more try.',
  );
  r.company(
    'Old man',
    'gentleman',
    -3.3,
    -4.0,
    PI,
    'In my day one television was a marvel. Now a whole wall of them, and every one shows a game.',
  );
  r.use(
    'Read the directory',
    0,
    north,
    'Directory',
    '1F Service counter · 2F Trainer’s market · 3F Games · 4F Gifts and stones · 5F Medicines · Roof: drinks. The upper floors are being refitted; the clerk here sells the essentials.',
    { h: 4.2 },
  );
  r.use(
    'Use the drink machine',
    2.6,
    north + 0.38,
    'Drink machines',
    'Fresh Water, Soda Pop, Lemonade. A SOLD OUT lamp glows on all three.',
    { reach: 1.5, h: 2.4 },
  );
  r.use(
    'Watch the screens',
    -2.5,
    north + 0.3,
    'Televisions',
    'Five screens, five games. On one a tiny trainer walks into tall grass, and the picture flashes.',
    { reach: 1.5, h: 2.3 },
  );
  r.use(
    'Call the lift',
    -5.85,
    north,
    'Lift',
    'Stuck between floors. A note: “Please take the escalator. Sorry. — The management.”',
    { h: 2.9 },
  );
  r.use(
    'Look up the escalator',
    5.4,
    -4.0,
    'Escalator',
    'It climbs to the second floor. A rope, and a sign: REFIT IN PROGRESS.',
    { reach: 1.4, h: 2.8 },
  );
  r.use(
    'Look at the dolls',
    -4.6,
    2.9,
    'Poké Dolls',
    'Pikachu and Clefairy, stitched smiles and all. The tag says they are good for distracting wild Pokémon.',
    { h: 1.5 },
  );
  r.use(
    'Look at the stones',
    -1.72,
    cz,
    'Stones',
    'Fire, Water, Thunder, Leaf and Moon: five stones under glass, each waiting for the one Pokémon it was meant for.',
    { reach: 1.5, h: 1.6 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -2.25 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
