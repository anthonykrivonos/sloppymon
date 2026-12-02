// The Sloppy Mart: the blue counter in the far left corner with the clerk behind it, walls of
// goods, a drinks cooler and two aisles of shelves.
import { Room, PI, TAU, arc, outline, dice, sheer } from './kit.js';
import { shell, tiles, ink } from './shell.js';
import { martGuests } from './people.js';
import {
  plant,
  bookcase,
  doormat,
  wallBall,
  pokeball,
  picture,
  pool,
  potion,
  can,
  carton,
  shelfBall,
  WHITE,
} from './props.js';

const RED = '#e8483f',
  BLUE = '#3b8de0',
  DEEP = '#2467b8',
  SKY = '#8cc8f2',
  FRAME = '#f6f9fc';

const GOODS = [
  (r, x, y, z) => potion(r, x, y, z, '#a98cf0', 1, true),
  (r, x, y, z) => potion(r, x, y, z, '#ff9a4a', 1, true),
  (r, x, y, z) => potion(r, x, y, z, '#ffd84a', 0.9, true),
  (r, x, y, z) => potion(r, x, y, z, '#7fc8ff', 0.9, true),
  (r, x, y, z) => potion(r, x, y, z, '#ff7a8c', 0.9, true),
  (r, x, y, z) => shelfBall(r, x, y, z, 0.075),
  (r, x, y, z) => shelfBall(r, x, y, z, 0.075, '#3f8fd6'),
  (r, x, y, z) => can(r, x, y, z, '#59c27a'),
  (r, x, y, z) => can(r, x, y, z, '#f2b83a'),
  (r, x, y, z) => carton(r, x, y, z, '#f08a4b'),
  (r, x, y, z) => carton(r, x, y, z, '#49b5a5', 0.2, 0.16),
  (r, x, y, z) => carton(r, x, y, z, '#e8554a', 0.14, 0.24),
  (r, x, y, z) => carton(r, x, y, z, '#8c6fd1', 0.15, 0.2),
];
/** Fill a shelf from x0 to x1 with runs of one product each. */
export function stock(r, x0, x1, y, z, rnd, only) {
  let x = x0;
  while (x < x1 - 0.12) {
    const list = only || GOODS,
      kind = list[Math.floor(rnd() * list.length)],
      n = Math.max(1, Math.min(Math.floor((x1 - x) / 0.175), 2 + Math.floor(rnd() * 3)));
    for (let i = 0; i < n; i++) kind(r, x + 0.175 * (i + 0.5), y, z);
    x += n * 0.175 + 0.045;
  }
}
/** A wall of shelves full of goods. o: back, kick colours. */
export function wallShelves(r, x, z, w, h, seed, o = {}) {
  bookcase(r, x, z, w, h, {
    wood: FRAME,
    stock: 'enamel',
    back: o.back || '#cfe6f7',
    kick: o.kick || BLUE,
    d: 0.46,
    ry: o.ry,
    shelves: 4,
    seed,
    fill: (q, xa, xb, y, d, row, rnd) => {
      stock(q, xa, xb, y, 0.09, rnd);
      q.box(ink(row % 2 ? '#ffd84a' : WHITE), 0, y - 0.05, d / 2 - 0.005, xb - xa, 0.045, 0.012, {
        r: 0,
      });
    },
  });
}
/** An aisle shelf: goods on the side that faces the camera. o: trim, frame colours. */
export function gondola(r, x, z, w, seed, o = {}) {
  r.at(x, 0, z, 0, () => {
    const rnd = dice(seed),
      d = 0.86,
      h = 1.22;
    const BLUE = o.trim || '#3b8de0';
    r.slab(ink(BLUE), 0, 0, 0, w, 0.14, d, { cr: 0.06, r: 0.02 });
    r.box(ink(FRAME), 0, 0.14, 0, w - 0.1, h - 0.14, 0.08, { r: 0.02 });
    for (const s of [-1, 1])
      r.slab(ink(FRAME), s * (w / 2 - 0.035), 0.1, 0, 0.07, h - 0.06, d - 0.04, {
        cr: 0.03,
        r: 0.02,
        seg: 2,
      });
    r.slab(ink(BLUE), 0, h, 0, w + 0.04, 0.05, 0.3, { cr: 0.04, r: 0.015, m: 'gloss' });
    for (let j = 0; j < 3; j++) {
      const y = 0.16 + j * 0.34,
        dz = 0.4 - j * 0.07;
      for (const s of [-1, 1])
        r.box(ink(FRAME), 0, y, s * (dz / 2 + 0.03), w - 0.16, 0.035, dz, { r: 0 });
      r.box(ink(j % 2 ? WHITE : '#ffd84a'), 0, y - 0.012, dz + 0.035, w - 0.16, 0.045, 0.012, {
        r: 0,
      });
      // Shelf-edge ticket rail: separate paper labels behind a folded steel lip.
      for (let k = 0; k < Math.floor(w / 0.58); k++) {
        const x = -w / 2 + 0.29 + k * 0.58;
        r.panel(ink('#e2d8c4'), x, y + 0.009, 0.15, 0.045, dz + 0.043, { stock: 'paper' });
        r.panel(ink('#4e4a42'), x - 0.029, y + 0.011, 0.049, 0.009, dz + 0.044, { stock: 'paper' });
      }
      stock(r, -w / 2 + 0.1, w / 2 - 0.1, y + 0.035, dz - 0.1, rnd);
    }
    r.shadow(0, 0, w, d, { a: 0.32 });
    r.solid(0, 0, w, d);
  });
}
// The cooler: bottles of Fresh Water, Soda Pop and Lemonade behind glass doors.
function cooler(r, x, z) {
  r.at(x, 0, z, 0, () => {
    const w = 1.9,
      h = 2.15,
      d = 0.62;
    r.slab(ink(FRAME), 0, 0, 0, w, 0.2, d, { cr: 0.07, r: 0.02, m: 'gloss' });
    for (const q of [-1, 1])
      r.box(ink(FRAME), q * (w / 2 - 0.05), 0.18, 0, 0.1, h - 0.5, d, { r: 0.03, m: 'gloss' });
    r.box(ink(FRAME), 0, 0.18, -d / 2 + 0.03, w, h - 0.5, 0.06, { r: 0 });
    r.slab(ink(BLUE), 0, h - 0.34, 0, w, 0.34, d, { cr: 0.07, r: 0.04, m: 'gloss' });
    wallBall(r, 0, h - 0.17, d / 2 + 0.004, 0.105, {
      top: WHITE,
      bottom: WHITE,
      line: DEEP,
      m: 'gloss',
    });
    const a = ink('#e6f7ff', 'raw', 1.3),
      b = ink('#a9e0ff', 'raw', 1.1);
    r.wall(
      a,
      [
        [-w / 2 + 0.1, 0.2],
        [w / 2 - 0.1, 0.2],
        [w / 2 - 0.1, h - 0.34],
        [-w / 2 + 0.1, h - 0.34],
      ],
      -d / 2 + 0.062,
      { m: 'glow', cols: [b, b, a, a] },
    );
    const drinks = ['#59b8f5', '#b9773f', '#ffd84a', '#59b8f5', '#ff8f6b'];
    for (let j = 0; j < 4; j++) {
      const y = 0.26 + j * 0.37;
      r.box(ink('#c9d6e2'), 0, y - 0.03, d / 2 - 0.12, w - 0.2, 0.025, 0.2, { r: 0 });
      for (let i = 0; i < 10; i++) {
        const bx = -w / 2 + 0.2 + i * 0.166,
          c = drinks[(j + Math.floor(i / 2)) % drinks.length];
        r.lathe(
          ink(c),
          bx,
          y,
          d / 2 - 0.1,
          [
            [0.039, 0],
            [0.05, 0.011],
            [0.05, 0.145],
            [0.045, 0.166, 's'],
            [0.022, 0.183],
            [0.022, 0.195],
          ],
          { seg: 9, stock: 'polymer' },
        );
        r.lathe(
          ink('#dfd8c4'),
          bx,
          y + 0.062,
          d / 2 - 0.1,
          [
            [0.0505, 0],
            [0.0505, 0.048],
          ],
          { seg: 9, stock: 'paper' },
        );
        r.cyl(ink(WHITE), bx, y + 0.19, d / 2 - 0.1, 0.022, 0.05, { seg: 5, b: 0 });
      }
    }
    r.wall(
      sheer(ink('#e9f8ff'), 0.16),
      [
        [-w / 2 + 0.1, 0.2],
        [w / 2 - 0.1, 0.2],
        [w / 2 - 0.1, h - 0.34],
        [-w / 2 + 0.1, h - 0.34],
      ],
      d / 2 - 0.01,
      { m: 'glass' },
    );
    r.box(ink(FRAME), 0, 0.2, d / 2 - 0.015, 0.06, h - 0.54, 0.03, { r: 0.01, m: 'gloss' });
    for (const s of [-1, 1])
      r.box(ink('#aeb9c6'), s * 0.09, 0.95, d / 2 + 0.03, 0.035, 0.42, 0.035, {
        r: 0.012,
        m: 'gloss',
      });
    r.glow(ink('#bfe9ff', 'raw'), 0, 1.1, d / 2 + 0.06, 1.5, { k: 0.12 });
    r.shadow(0, 0.05, w, d, { a: 0.3 });
    r.solid(0, 0, w, d);
  });
}
function register(r, x, y, z) {
  r.slab(ink('#e4e9ef'), x, y, z, 0.46, 0.16, 0.4, { cr: 0.05, r: 0.025, m: 'gloss' });
  r.box(ink('#e4e9ef'), x, y + 0.15, z - 0.03, 0.4, 0.08, 0.3, { r: 0.025, rx: 0.32, m: 'gloss' });
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      r.box(
        ink(i === 3 ? BLUE : '#8f9bab'),
        x - 0.115 + i * 0.076,
        y + 0.2 + j * 0.018,
        z + 0.08 - j * 0.058,
        0.05,
        0.03,
        0.04,
        { r: 0, rx: 0.32 },
      );
  r.box(ink('#e4e9ef'), x + 0.08, y + 0.2, z - 0.15, 0.24, 0.17, 0.05, { r: 0.02, m: 'gloss' });
  r.panel(ink('#8dffb5', 'raw', 1.5), x + 0.08, y + 0.29, 0.18, 0.09, z - 0.122, { m: 'glow' });
  r.panel(ink('#c9d1dc', 'south'), x, y + 0.07, 0.38, 0.07, z + 0.202);
}
// The mark of the Marts: a blue disc with a white ball.
function sign(r, x, y, z, R) {
  r.cyl(ink(WHITE, 'south'), x, y, z, R * 1.12, 0.07, {
    rx: PI / 2,
    seg: 36,
    b: 0.025,
    m: 'gloss',
  });
  r.wall(ink(BLUE, 'south'), arc(x, y, R, 0, TAU, 36), z + 0.072, { m: 'gloss' });
  wallBall(r, x, y, z + 0.074, R * 0.62, {
    top: WHITE,
    bottom: WHITE,
    line: DEEP,
    button: WHITE,
    m: 'gloss',
  });
}

/** The room of every Sloppy Mart. */
export function mart() {
  const r = new Room(),
    north = -4.4,
    hw = 6;
  shell(r, {
    w: hw * 2,
    north,
    h: 4.7,
    dadoH: 1.0,
    wall: { upper: '#f5fbff', dado: SKY, rail: BLUE, base: DEEP, cap: '#f5fbff' },
    stripes: { col: '#cfe4f7', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f1f8fd', '#cfe6f7'],
    grout: '#b4d3ea',
  });
  doormat(r, BLUE);
  r.box(ink(BLUE, 'south'), 0, 3.92, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  for (const s of [-1, 1])
    r.box(ink(BLUE, s < 0 ? 'west' : 'east'), s * (hw - 0.012), 3.92, 1.1, 0.024, 0.1, 11, {
      r: 0,
    });

  // The counter, an L that closes off the clerk's corner.
  const ell = (e) => [
      -5.72 - e,
      -1.75 + e,
      -1.5 + e,
      -1.75 + e,
      -1.5 + e,
      north + 0.02,
      -2.35 - e,
      north + 0.02,
      -2.35 - e,
      -2.6 - e,
      -5.72 - e,
      -2.6 - e,
    ],
    rr = [0.2, 0.42, 0, 0, 0.12, 0];
  r.prism(ink(DEEP), outline(ell(-0.05), rr, 4), 0, 0.1, { r: 0, concave: true });
  r.prism(ink(BLUE), outline(ell(0), rr, 5), 0.08, 0.86, { r: 0, concave: true, m: 'gloss' });
  r.prism(ink(WHITE), outline(ell(0.015), rr, 5), 0.58, 0.1, { r: 0.004, concave: true });
  r.prism(ink(WHITE), outline(ell(0.06), [0.24, 0.46, 0, 0, 0.1, 0], 5), 0.93, 0.08, {
    r: 0.03,
    bottom: true,
    concave: true,
    m: 'gloss',
  });
  wallBall(r, -3.6, 0.5, -1.728, 0.26, { top: WHITE, bottom: WHITE, line: DEEP });
  r.shadow(-3.6, -2.15, 4.3, 0.95, { a: 0.34 });
  r.shadow(-1.92, -3.4, 0.9, 1.9, { a: 0.3 });
  register(r, -2.5, 1.01, -2.2);
  // a rack of balls, a tray of medicine and a little flower on the counter
  r.slab(ink('#d7dde6'), -4.75, 1.01, -2.2, 0.7, 0.05, 0.36, { cr: 0.05, r: 0.015, m: 'gloss' });
  r.slab(ink('#d7dde6'), -4.75, 1.06, -2.28, 0.7, 0.07, 0.2, { cr: 0.05, r: 0.015, m: 'gloss' });
  [RED, '#3f8fd6', '#f2c230'].forEach((c, i) =>
    pokeball(r, -4.97 + i * 0.22, 1.215, -2.28, 0.085, { top: c, seg: 10 }),
  );
  [0, 1, 2].forEach((i) => pokeball(r, -4.97 + i * 0.22, 1.145, -2.1, 0.085, { seg: 10 }));
  ['#a98cf0', '#ff9a4a', '#ffd84a'].forEach((c, i) => potion(r, -3.75 + i * 0.16, 1.01, -2.2, c));
  r.at(-1.86, 1.01, -2.15, 0, () =>
    plant(r, 0, 0, { kind: 'flower', s: 0.34, solid: false, bloom: ['#ffffff', '#ffd45c'] }),
  );

  // goods behind the clerk, the long wall of shelves, and the cooler
  wallShelves(r, -4.15, north + 0.25, 3.3, 2.15, 21);
  wallShelves(r, 0.55, north + 0.25, 3.7, 2.15, 34);
  cooler(r, 4.55, north + 0.33);
  sign(r, -4.15, 3.1, north, 0.52);
  picture(r, 0.55, 3.05, 2.6, 1.0, { z: north, frame: WHITE, paper: '#ffe27a' }, (put) => {
    put(RED, arc(-0.75, 0, 0.3, 0, TAU, 20));
    put(WHITE, arc(-0.75, 0, 0.12, 0, TAU, 14));
    for (let i = 0; i < 3; i++)
      put(BLUE, [
        [-0.2, 0.2 - i * 0.2],
        [0.95 - i * 0.2, 0.2 - i * 0.2],
        [0.95 - i * 0.2, 0.3 - i * 0.2],
        [-0.2, 0.3 - i * 0.2],
      ]);
  });
  picture(r, 4.55, 3.1, 1.3, 0.9, { z: north, frame: WHITE, paper: '#dff3ff' }, (put) => {
    put('#59b8f5', [
      [-0.45, -0.3],
      [-0.15, -0.3],
      [-0.15, 0.25],
      [-0.45, 0.25],
    ]);
    put('#ffd84a', [
      [-0.1, -0.3],
      [0.2, -0.3],
      [0.2, 0.15],
      [-0.1, 0.15],
    ]);
    put('#ff8f6b', [
      [0.25, -0.3],
      [0.5, -0.3],
      [0.5, 0.05],
      [0.25, 0.05],
    ]);
  });

  gondola(r, 3.1, -1.25, 3.9, 5);
  gondola(r, 3.1, 1.15, 3.9, 8);
  // a round stand of this week's offer
  r.puck(ink(BLUE), -2.6, 0, 1.6, 0.86, 0.1, { r: 0.03 });
  r.puck(ink(FRAME), -2.6, 0.1, 1.6, 0.8, 0.5, { r: 0.04, m: 'gloss' });
  r.puck(ink(BLUE), -2.6, 0.6, 1.6, 0.84, 0.05, { r: 0.02, m: 'gloss' });
  r.puck(ink(FRAME), -2.6, 0.65, 1.6, 0.45, 0.36, { r: 0.04, m: 'gloss' });
  r.puck(ink('#ffd84a'), -2.6, 1.01, 1.6, 0.48, 0.04, { r: 0.015, m: 'gloss' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    (i % 2 ? potion : shelfBall)(
      r,
      -2.6 + Math.sin(a) * 0.65,
      0.65,
      1.6 + Math.cos(a) * 0.65,
      i % 2 ? ['#a98cf0', '#ff9a4a', '#ffd84a'][(i >> 1) % 3] : 0.08,
    );
  }
  for (let i = 0; i < 6; i++)
    pokeball(r, -2.6 + Math.sin(i * 1.047) * 0.3, 1.14, 1.6 + Math.cos(i * 1.047) * 0.3, 0.09, {
      seg: 10,
      top: i % 2 ? '#3f8fd6' : RED,
      turn: i * 1.047,
    });
  pokeball(r, -2.6, 1.17, 1.6, 0.12, { seg: 12, top: '#f2c230' });
  r.blot(-2.6, 1.6, 0.9, { a: 0.3 });
  r.solid(-2.6, 1.6, 1.5, 1.5);
  // baskets by the door and boxes of new stock by the west wall
  for (let i = 0; i < 3; i++)
    r.slab(ink(i % 2 ? BLUE : '#59a9ee'), 5.2, 0.02 + i * 0.09, 3.7, 0.62, 0.3, 0.44, {
      cr: 0.08,
      r: 0.03,
      bottom: i > 0,
    });
  r.pipe(
    ink('#dfe6ee'),
    [
      [4.98, 0.5, 3.7],
      [5.05, 0.72, 3.7],
      [5.35, 0.72, 3.7],
      [5.42, 0.5, 3.7],
    ],
    0.015,
    { seg: 5 },
  );
  r.shadow(5.2, 3.7, 0.62, 0.44, { a: 0.26 });
  r.solid(5.2, 3.7, 0.62, 0.44);
  const crate = (x, y, z, w, h, d, ry) => {
    r.box(ink('#d9a25f'), x, y, z, w, h, d, { r: 0.02, ry });
    r.box(ink('#f1d9a7'), x, y + h - 0.002, z, w * 0.2, 0.004, d + 0.004, { r: 0, ry });
  };
  crate(-5.3, 0, 0.3, 0.8, 0.6, 0.7, 0.05);
  crate(-5.25, 0.6, 0.32, 0.6, 0.45, 0.55, -0.12);
  crate(-5.35, 0, 1.25, 0.7, 0.5, 0.6, -0.08);
  wallBall(r, -5.3, 0.32, 0.662, 0.16, { line: '#9b6b35' });
  r.shadow(-5.3, 0.75, 0.9, 1.7, { a: 0.3 });
  r.solid(-5.3, 0.75, 0.9, 1.75);
  plant(r, -5.35, 3.7, { kind: 'broad', s: 0.95, pot: BLUE });
  plant(r, 5.4, -3.0, { kind: 'palm', s: 0.9, pot: BLUE, solid: false });

  pool(r, -1.2, -0.3, 3.0, '#f2fbff', 0.08, 2.2);
  // things to look at
  r.use(
    'Look at the shelves',
    0.55,
    north + 0.25,
    'Shelves',
    'Potions in purple, Antidotes in yellow, Repel in green cans. The clerk sells Sloppy Balls and Potions over the counter; the rest is on order.',
    { h: 2.4 },
  );
  r.use(
    'Look in the cooler',
    4.55,
    north + 0.33,
    'Cooler',
    'Fresh Water, Soda Pop and Lemonade, all beaded with cold. A note on the door: “Display only. Thirsty trainers, try the roof of Celadon’s store.”',
    { h: 2.4 },
  );
  r.use(
    'Look at the offer',
    -2.6,
    1.6,
    'This week’s offer',
    'A pyramid of Sloppy Balls with a golden one on top. A small card says: “Not for sale. The clerk built it and is proud of it.”',
    { h: 1.7 },
  );
  r.use(
    'Look at the boxes',
    -5.3,
    0.75,
    'Boxes',
    'New stock from the wholesaler in Celadon, still taped shut.',
    { h: 1.4 },
  );
  return {
    obj: r.build(),
    npc: { x: -3.85, z: -3.2 },
    solids: [{ x: -3.6, z: (north - 1.69) / 2, w: 4.34, d: -1.69 - north }, ...r.solids],
    guests: (b) => martGuests(b.town),
    bounds: { minX: -5.5, maxX: 5.5, minZ: north + 0.45, maxZ: 5.28 },
  };
}
