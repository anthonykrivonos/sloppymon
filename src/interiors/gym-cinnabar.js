// Cinnabar Gym, Blaine: the quiz. Two red walls cross the room, each with one door and a quiz
// machine beside it; lava glows under grates along the walls; Blaine waits past the second door.
import { Room, PI, TAU, arc, dice } from './kit.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { doormat, bookcase, pool, WHITE } from './props.js';
import { statues, badge, mark } from './gymkit.js';

const RED = '#d9483a',
  DEEP = '#9c3324',
  AMBER = '#ffb347',
  IRON = '#4a4350';

// A question mark as flat shapes: put(points, concave).
export function question(put, x, y, s) {
  const hook = [
    ...arc(x, y + 0.42 * s, 0.34 * s, PI * 1.05, -PI * 0.42, 14),
    ...arc(x, y + 0.42 * s, 0.16 * s, -PI * 0.42, PI * 1.05, 10),
  ];
  put(hook, true);
  put([
    [x - 0.09 * s, y - 0.22 * s],
    [x + 0.09 * s, y - 0.22 * s],
    [x + 0.09 * s, y + 0.2 * s],
    [x - 0.09 * s, y + 0.2 * s],
  ]);
  put(arc(x, y - 0.48 * s, 0.12 * s, 0, TAU, 12));
}
// A quiz machine: a console with a question on its screen and two answer buttons.
export function quiz(r, x, z, ry = 0) {
  r.at(x, 0, z, ry, () => {
    r.slab(ink(IRON), 0, 0, 0, 0.98, 0.1, 0.62, { cr: 0.06, r: 0 });
    r.slab(ink('#e9e3df'), 0, 0.08, 0, 0.92, 0.82, 0.56, { cr: 0.07, r: 0.03, m: 'gloss' });
    r.slab(ink(RED), 0, 0.42, 0.004, 0.932, 0.08, 0.566, { cr: 0.075, r: 0.004, m: 'gloss' });
    r.box(ink('#e9e3df'), 0, 0.86, 0.16, 0.86, 0.07, 0.3, { r: 0.025, rx: 0.3, m: 'gloss' });
    r.cyl(ink('#e8483f'), -0.2, 0.93, 0.16, 0.085, 0.05, {
      seg: 12,
      b: 0.015,
      rx: 0.3,
      m: 'gloss',
    });
    r.cyl(ink('#3f8fd6'), 0.2, 0.93, 0.16, 0.085, 0.05, { seg: 12, b: 0.015, rx: 0.3, m: 'gloss' });
    r.slab(ink('#e9e3df'), 0, 0.88, -0.14, 0.9, 0.78, 0.24, { cr: 0.07, r: 0.04, m: 'gloss' });
    r.panel(ink(IRON, 'south'), 0, 1.28, 0.76, 0.6, -0.018);
    const a = ink('#3aa0ff', 'raw', 1.1),
      b = ink('#9fdcff', 'raw', 1.4);
    r.wall(
      a,
      [
        [-0.34, 1.02],
        [0.34, 1.02],
        [0.34, 1.54],
        [-0.34, 1.54],
      ],
      -0.016,
      { m: 'glow', cols: [a, a, b, b] },
    );
    question(
      (pts, concave) =>
        r.wall(ink('#ffffff', 'raw', 1.8), pts, -0.014, { m: 'glow:pulse', concave }),
      0,
      1.3,
      0.34,
    );
    r.cyl(ink('#b9b0ad'), 0.34, 1.66, -0.14, 0.02, 0.22, { seg: 5, b: 0 });
    r.ball(ink('#ffd98a', 'raw', 1.6), 0.34, 1.9, -0.14, 0.05, 0.05, 0.05, {
      seg: 6,
      rings: 4,
      m: 'glow:pulse',
    });
    r.glow(ink('#6fc0ff', 'raw'), 0, 1.28, 0.05, 0.85, { k: 0.2 });
    r.shadow(0, 0.03, 0.98, 0.62, { a: 0.3 });
    r.solid(0, 0, 0.98, 0.62);
  });
}
// A red wall across the room with a doorway from x = g0 to g1; its door has slid aside.
export function barrier(r, z, hw, g0, g1) {
  const part = (x0, x1) => {
    const xc = (x0 + x1) / 2,
      w = x1 - x0;
    r.box(ink(DEEP), xc, 0, z, w, 0.16, 0.36, { r: 0.02 });
    r.box(ink(RED), xc, 0.14, z, w, 0.94, 0.3, { r: 0.03, m: 'gloss' });
    r.box(ink(IRON), xc, 1.08, z, w + 0.02, 0.08, 0.36, { r: 0.025 });
    const n = Math.round(w / 0.32);
    for (let i = 0; i < n; i++)
      if (i % 2 === 0) r.rect(ink(AMBER, 'up'), x0 + (i + 0.5) * (w / n), z, w / n, 0.3, 1.162);
    for (let i = 0; i < Math.floor(w / 1.1); i++) {
      r.panel(ink('#e86a55', 'south'), x0 + 0.6 + i * 1.1, 0.62, 0.86, 0.6, z + 0.152);
      for (const [dx, dy] of [
        [-0.36, -0.24],
        [0.36, -0.24],
        [-0.36, 0.24],
        [0.36, 0.24],
      ])
        r.ball(ink('#f6c9a8'), x0 + 0.6 + i * 1.1 + dx, 0.62 + dy, z + 0.155, 0.022, 0.022, 0.015, {
          seg: 5,
          rings: 3,
        });
    }
    r.shadow(xc, z, w, 0.36, { a: 0.28, soft: 0.24 });
    r.solid(xc, z, w, 0.36);
  };
  part(-hw, g0);
  part(g1, hw);
  for (const gx of [g0, g1]) {
    r.box(ink(IRON), gx + (gx === g0 ? -0.09 : 0.09), 0, z, 0.2, 1.75, 0.42, { r: 0.03 });
    r.ball(
      ink('#7dffb0', 'raw', 1.6),
      gx + (gx === g0 ? -0.09 : 0.09),
      1.55,
      z + 0.22,
      0.05,
      0.05,
      0.03,
      { seg: 6, rings: 4, m: 'glow:pulse' },
    );
  }
  // the door, slid behind the wall on the left of the doorway
  r.box(ink('#f0b48a'), g0 - 0.8, 0.06, z - 0.22, 1.5, 1.3, 0.08, { r: 0.02, m: 'gloss' });
  r.box(ink(IRON), g0 - 0.8, 0.62, z - 0.2, 1.5, 0.1, 0.1, { r: 0.02 });
  r.rect(ink('#d9a585', 'up'), (g0 + g1) / 2, z, g1 - g0 - 0.2, 0.5, FLOOR + 0.004);
}
// Lava under a grate, in a channel along a side wall.
export function lava(r, x, z0, z1) {
  const zc = (z0 + z1) / 2;
  r.rect(ink(IRON, 'up'), x, zc, 0.9, z1 - z0 + 0.2, FLOOR + 0.003);
  const a = ink('#ff7a2e', 'raw', 1.3),
    b = ink('#ffd24d', 'raw', 1.6);
  r.floor(
    a,
    [
      [x - 0.32, z0],
      [x + 0.32, z0],
      [x + 0.32, z1],
      [x - 0.32, z1],
    ],
    FLOOR + 0.005,
    { m: 'glow:lava', cols: [a, b, a, b] },
  );
  for (let z = z0 + 0.2; z < z1; z += 0.42)
    r.box(ink(IRON), x, FLOOR, z, 0.78, 0.035, 0.09, { r: 0.012 });
  for (const s of [-1, 1])
    r.box(ink(IRON), x + s * 0.36, FLOOR, zc, 0.07, 0.04, z1 - z0, { r: 0.012 });
  for (let z = z0 + 0.8; z < z1; z += 1.7)
    r.glow(ink('#ff9a3d', 'raw'), x, FLOOR + 0.06, z, 1.25, { face: 'up', k: 0.2, m: 'halo:lava' });
}
// A torch on the far wall.
export function torch(r, x, y, z, o = {}) {
  const fire = o.fire || ['#ff7a2e', '#ffb347', '#fff0a0'];
  r.lathe(
    ink(IRON),
    x,
    y,
    z + 0.22,
    [
      [0.03, -0.3],
      [0.05, -0.05, 's'],
      [0.16, 0.02, 's'],
      [0.2, 0.12],
    ],
    { seg: 10 },
  );
  r.box(ink(IRON), x, y - 0.2, z + 0.1, 0.06, 0.06, 0.24, { r: 0.015 });
  [
    [fire[0], 1, 1.2],
    [fire[1], 0.68, 1.5],
    [fire[2], 0.36, 1.9],
  ].forEach(([c, s, k]) =>
    r.lathe(
      ink(c, 'raw', k),
      x,
      y + 0.08,
      z + 0.22 + 0.15 * (1 - s) + (s < 1 ? 0.04 : 0),
      [
        [0, 0],
        [0.15 * s, 0.1 * s, 's'],
        [0.13 * s, 0.26 * s, 's'],
        [0.05 * s, 0.44 * s, 's'],
        [0, 0.58 * s],
      ],
      { seg: 8, m: 'glow:flame' },
    ),
  );
  r.glow(ink('#ff9a3d', 'raw'), x, y + 0.3, z + 0.1, 1.3, { k: 0.3, m: 'halo:flame' });
}

/** Cinnabar Gym. */
export function gymCinnabar() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.15,
    wall: { upper: '#ffe9cf', dado: '#e2603f', rail: AMBER, base: DEEP, cap: '#ffe9cf' },
  });
  // a frieze of flames above the rail
  const rnd = dice(4);
  for (let i = 0; i < 31; i++) {
    const x = -6.75 + i * 0.45,
      h = 0.3 + rnd() * 0.3;
    r.wall(
      ink(i % 2 ? '#ffb347' : '#ff8a3d', 'south'),
      [
        [x - 0.26, 1.24],
        [x + 0.26, 1.24],
        [x + 0.16, 1.24 + h * 0.6],
        [x + 0.02, 1.24 + h + 0.2],
        [x - 0.14, 1.24 + h * 0.55],
      ],
      north + 0.004 + (i % 2) * 0.002,
    );
  }
  r.box(ink(AMBER, 'south'), 0, 4.2, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f8e2cb', '#f1cfb0'],
    grout: '#d9a585',
  });
  doormat(r, RED, { edge: '#ffe0b0' });
  statues(r, {
    stone: '#e6d2c6',
    pale: '#f6ebe3',
    base: '#c08a76',
    gym: 'Cinnabar Gym',
    plate:
      'Cinnabar Island Pokémon Gym. Leader: Blaine, the quiz master with the fiery head. Winners so far: Blue.',
  });

  barrier(r, 1.3, hw, 3.1, 4.7);
  barrier(r, -1.7, hw, -4.7, -3.1);
  quiz(r, 2.3, 2.15);
  quiz(r, -2.3, -0.85);
  quiz(r, -4.6, 2.15);
  quiz(r, 4.6, -0.85);
  lava(r, -6.35, -1.1, 0.7);
  lava(r, 6.35, -1.1, 0.7);
  lava(r, -6.35, 1.9, 5.2);
  lava(r, 6.35, 1.9, 5.2);

  // Blaine's end: his mark, the Volcano Badge between torches, a model volcano, his books
  mark(r, 0, -3.9, 1.15, [DEEP, '#ffe0b0', RED]);
  badge(r, 'volcano', 0, 3.5, north, 0.8, { rim: IRON, field: '#fff4e2', glow: '#ffd9a0', k: 0.2 });
  for (const x of [-4.9, -2.3, 2.3, 4.9]) torch(r, x, 2.7, north);
  // the model volcano on a table
  r.slab(ink('#c58a52'), -4.9, 0, -4.4, 1.7, 0.62, 1.2, { cr: 0.08, r: 0.03 });
  r.lathe(
    ink('#8a6a55'),
    -4.9,
    0.62,
    -4.4,
    [
      [0.72, 0],
      [0.5, 0.2, 's'],
      [0.3, 0.5, 's'],
      [0.17, 0.72],
      [0.1, 0.66],
    ],
    { seg: 16 },
  );
  r.floor(ink('#ffb347', 'raw', 1.7), arc(-4.9, -4.4, 0.115, 0, TAU, 10), 1.29, { m: 'glow:lava' });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.4;
    r.pipe(
      ink('#ff7a2e', 'raw', 1.4),
      [
        [-4.9 + Math.sin(a) * 0.16, 1.33, -4.4 + Math.cos(a) * 0.16],
        [-4.9 + Math.sin(a) * 0.3, 1.12, -4.4 + Math.cos(a) * 0.3],
        [-4.9 + Math.sin(a + 0.3) * 0.5, 0.82, -4.4 + Math.cos(a + 0.3) * 0.5],
      ],
      0.025,
      { seg: 4, m: 'glow:lava' },
    );
  }
  r.glow(ink('#ff9a3d', 'raw'), -4.9, 1.45, -4.3, 0.6, { k: 0.3, m: 'halo:lava' });
  r.shadow(-4.9, -4.4, 1.7, 1.2, { a: 0.28 });
  r.solid(-4.9, -4.4, 1.7, 1.2);
  bookcase(r, 4.9, north + 0.24, 2.2, 2.0, {
    wood: '#c58a52',
    back: DEEP,
    books: ['#e8554a', '#f2b83a', '#f08a4b', '#f4efe2', '#9c3324'],
    seed: 4,
  });
  r.box(ink(WHITE), 3.3, 0, north + 0.5, 0.5, 0.9, 0.5, { r: 0.04 });
  question(
    (pts, concave) => r.wall(ink(RED, 'south'), pts, north + 0.752, { concave }),
    3.3,
    0.5,
    0.3,
  );
  r.solid(3.3, north + 0.5, 0.5, 0.5);
  pool(r, 0, -3.9, 2.6, '#ffe0b0', 0.1);

  const pulse = r.own('glow:pulse'),
    glowLava = r.own('glow:lava'),
    haloLava = r.own('halo:lava'),
    haloFlame = r.own('halo:flame');
  r.own('glow:flame');
  r.tick((t, parts) => {
    pulse.color.setScalar(0.7 + 0.3 * Math.sin(t * 2.4));
    const k = 0.8 + 0.2 * Math.sin(t * 1.1);
    glowLava.color.setScalar(k);
    haloLava.opacity = k;
    const f = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 6.7);
    haloFlame.opacity = f;
    parts['glow:flame'].scale.set(1, 0.94 + 0.08 * f, 1);
    parts['glow:flame'].position.y = 2.78 * (1 - (0.94 + 0.08 * f));
    parts['glow:flame'].updateMatrix();
  });
  // company and things to use
  r.company(
    'Super Nerd',
    'supernerd',
    -5.4,
    0.1,
    PI / 2,
    'Blaine asks, you answer, the door opens. Today every door stands open. He says the heat has warped the locks.',
  );
  r.company(
    'Burglar',
    'hiker',
    5.4,
    3.0,
    -0.8,
    'I came for the quiz prizes. There are no prizes. There is only fire. Bring water, or dig in.',
  );
  r.company(
    'Super Nerd',
    'supernerd',
    3.4,
    -3.3,
    -0.5,
    'Ninetales, Rapidash, Arcanine. Hot, hotter, hottest. Stand back from the grates.',
  );
  r.use(
    'Answer the quiz',
    2.3,
    2.15,
    'Quiz machine',
    'QUESTION: Caterpie grows straight into Butterfree. — FALSE: Metapod comes between. The door beside you is open already. Blaine says it is the thought that counts.',
    { reach: 1.3, h: 2.1 },
  );
  r.use(
    'Answer the quiz',
    -2.3,
    -0.85,
    'Quiz machine',
    'QUESTION: A Poké Ball works better on a Pokémon that has been weakened. — TRUE. The lamp turns green, and a lock that was open anyway clicks.',
    { reach: 1.3, h: 2.1 },
  );
  r.use(
    'Answer the quiz',
    -4.6,
    2.15,
    'Quiz machine',
    'QUESTION: There are nine badges to win in Kanto. — FALSE: eight. The machine plays a sad little tune all the same.',
    { reach: 1.3, h: 2.1 },
  );
  r.use(
    'Answer the quiz',
    4.6,
    -0.85,
    'Quiz machine',
    'QUESTION: Water puts out Fire. — TRUE. In small letters underneath: Blaine would rather you had not noticed.',
    { reach: 1.3, h: 2.1 },
  );
  r.use(
    'Look at the model',
    -4.9,
    -4.4,
    'Model volcano',
    'Cinnabar’s volcano at one to a thousand. Blaine has added a tiny figure on the rim, arms raised.',
    { h: 1.7 },
  );
  r.use(
    'Look at the books',
    4.9,
    north + 0.24,
    'Bookcase',
    'Quiz books, hundreds of them. Every answer has been underlined in red.',
    { h: 2.3 },
  );
  r.use(
    'Look into the grate',
    -6.35,
    3.5,
    'Grate',
    'Lava crawls past under the bars, bright as a forge. The heat tightens your face.',
    { reach: 1.2, h: 0.8 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -3.9 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
