// The ordinary houses of Kanto. Three plans and eight papers and paints, dealt out so that two
// neighbours never match; and the houses with a story of their own (the Nidoran house, the
// burgled house, the badge collector's …) get what that story needs on top of a plan.
import { Room, PI, TAU, arc, dice } from './kit.js';
import { ink, FLOOR } from './shell.js';
import {
  plant,
  sofa,
  roundTable,
  table,
  chair,
  bookcase,
  doormat,
  rug,
  roundRug,
  windowN,
  picture,
  sidePicture,
  pool,
  vase,
  bed,
  wardrobe,
  pokeball,
  WHITE,
} from './props.js';
import { kitchen, clock, teaSet } from './homes.js';
import { house, done } from './cottages.js';
import { desk } from './lab.js';
import { badge } from './gymkit.js';

const WOOD = '#c98d55',
  WOOD_DARK = '#a9713f';
// upper wall, its stripe, dado, rail, base; then rug border, rug field, and the colour of cloth
const PAPERS = [
  ['#fff3d9', '#ffe8c0', '#e8c9a0', '#c99a66', '#a97a48', '#d9584a', '#f2a08a', '#e8674f'],
  ['#eef6ff', '#dce9f8', '#bcd8f2', '#7fa9da', '#5c86bd', '#4f7fc4', '#8fb2e6', '#4f7fc4'],
  ['#eefaf2', '#d9f0e2', '#b9e2cc', '#6fbf9a', '#4f9f7c', '#4fae7c', '#9fd8b8', '#4fae7c'],
  ['#fff0e6', '#ffe0cf', '#f6c3a6', '#e58f66', '#c4704a', '#e58f66', '#f8c9ae', '#e58f66'],
  ['#f3eefa', '#e6dcf4', '#cdbbe6', '#9a7fc9', '#7a5fb0', '#8a6fc4', '#c2b0e6', '#8a6fc4'],
  ['#fffbe0', '#fbf0b8', '#f1dc8c', '#d9b84a', '#b99830', '#d9a83f', '#f3d98a', '#e0a83a'],
  ['#fff0f3', '#ffdde4', '#f7b9c4', '#e8708a', '#c4506c', '#e8708a', '#f9b8c6', '#e8708a'],
  ['#eef1f5', '#dde4ec', '#b9c6d6', '#7d92ab', '#5f7690', '#5f86b0', '#a9c0dc', '#5f86b0'],
];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// What a house with a story adds. Each is given the room, a clear place on the floor [x, z] and a
// clear stretch of the far wall [x, north].
const STORIES = {
  nidoran(r, f, w) {
    r.company(
      'Nidoran',
      'Nidoran♂',
      f[0],
      f[1],
      -0.6,
      'Nidoran looks at you, looks at its bowl, and goes on not sitting.',
    );
    r.cyl(ink('#7fc8f0'), f[0] + 0.9, 0, f[1] + 0.3, 0.16, 0.08, {
      rt: 0.19,
      seg: 10,
      b: 0.01,
      m: 'gloss',
    });
    r.use(
      'Look at the bowl',
      f[0] + 0.9,
      f[1] + 0.3,
      'Bowl',
      'A blue bowl with NIDO painted on it in a child’s hand. It is licked clean.',
      { reach: 1.2, h: 0.7 },
    );
    picture(r, w[0], 2.2, 1.0, 0.8, { z: w[1], frame: WOOD_DARK, paper: '#e9f6ff' }, (put) => {
      put('#b98cd9', arc(0, -0.05, 0.2, 0, TAU, 14));
      for (const s of [-1, 1])
        put('#b98cd9', [
          [s * 0.08, 0.1],
          [s * 0.26, 0.3],
          [s * 0.2, 0.04],
        ]);
    });
  },
  spearow(r, f, w) {
    r.company(
      'Speary',
      'Spearow',
      f[0],
      f[1],
      -0.5,
      'Spearow answers to “Speary” with a sharp look, and to nothing else with no look at all.',
    );
    picture(r, w[0], 2.2, 1.1, 0.8, { z: w[1], frame: WOOD_DARK, paper: '#fff6dc' }, (put) => {
      for (let i = 0; i < 4; i++)
        put('#b9a58c', [
          [-0.4, 0.22 - i * 0.14],
          [0.4 - (i % 2) * 0.2, 0.22 - i * 0.14],
          [0.4 - (i % 2) * 0.2, 0.26 - i * 0.14],
          [-0.4, 0.26 - i * 0.14],
        ]);
    });
    r.use(
      'Read the list',
      w[0],
      w[1],
      'A list of names',
      'Names tried and crossed out: “Beaky”, “Sir Peck”, “Sparrowhawk”. At the bottom, underlined: “Speary”.',
      { reach: 1.9, h: 2.8 },
    );
  },
  pidgey(r, f, w) {
    r.company(
      'Pidgey',
      'Pidgey',
      f[0],
      f[1],
      -0.5,
      'Pidgey stands on one foot with a letter tied to the other, waiting to be told where.',
    );
    for (let i = 0; i < 5; i++)
      r.box(
        ink(i % 2 ? '#fff6dc' : WHITE),
        f[0] + 0.8 + (i % 2) * 0.12,
        FLOOR + 0.005 + i * 0.004,
        f[1] + 0.2 + i * 0.07,
        0.3,
        0.004,
        0.2,
        { r: 0, ry: i * 0.5 },
      );
    picture(r, w[0], 2.2, 1.1, 0.8, { z: w[1], frame: WOOD_DARK, paper: '#dff0ff' }, (put) => {
      put('#fff6dc', [
        [-0.3, -0.18],
        [0.3, -0.18],
        [0.3, 0.18],
        [-0.3, 0.18],
      ]);
      put('#e8483f', [
        [-0.3, 0.18],
        [0, -0.02],
        [0.3, 0.18],
      ]);
    });
    r.use(
      'Look at the letters',
      f[0] + 0.85,
      f[1] + 0.35,
      'Letters',
      'A heap of letters, each stamped with a small claw print for a postmark.',
      { reach: 1.2, h: 0.6 },
    );
  },
  trade(r, f, w) {
    r.company(
      'Farfetch’d',
      "Farfetch'd",
      f[0],
      f[1],
      -0.6,
      'Farfetch’d holds its leek like a sword and looks past you, at the door.',
    );
    // the trade machine: two cradles joined by a cable
    r.slab(ink('#e4e9ef'), w[0], 0, w[1] + 0.35, 1.5, 0.8, 0.6, { cr: 0.06, r: 0.03, m: 'gloss' });
    for (const s of [-1, 1]) {
      r.puck(ink('#3b8de0'), w[0] + s * 0.42, 0.8, w[1] + 0.35, 0.2, 0.05, {
        r: 0.02,
        seg: 14,
        m: 'gloss',
      });
      pokeball(r, w[0] + s * 0.42, 0.97, w[1] + 0.35, 0.12, { seg: 12 });
    }
    r.pipe(
      ink('#5b6a78'),
      [
        [w[0] - 0.24, 0.84, w[1] + 0.35],
        [w[0], 0.92, w[1] + 0.3],
        [w[0] + 0.24, 0.84, w[1] + 0.35],
      ],
      0.025,
      { seg: 6 },
    );
    r.shadow(w[0], w[1] + 0.38, 1.5, 0.6, { a: 0.28 });
    r.solid(w[0], w[1] + 0.35, 1.5, 0.6);
    r.use(
      'Look at the machine',
      w[0],
      w[1] + 0.35,
      'Trade machine',
      'Two cradles joined by a cable. One ball goes in each, and each comes out belonging to somebody else.',
      { h: 1.5 },
    );
  },
  badges(r, f, w) {
    r.box(ink(WOOD_DARK, 'south'), w[0], 1.55, w[1] + 0.025, 2.3, 1.3, 0.05, { r: 0.02 });
    r.panel(ink('#3d4a66', 'south'), w[0], 2.2, 2.14, 1.14, w[1] + 0.052);
    ['boulder', 'cascade', 'thunder', 'rainbow', 'soul', 'marsh', 'volcano', 'earth'].forEach(
      (k, i) =>
        badge(
          r,
          k,
          w[0] - 0.78 + (i % 4) * 0.52,
          2.48 - Math.floor(i / 4) * 0.56,
          w[1] + 0.054,
          0.17,
          { rim: '#f2c14e', k: 0 },
        ),
    );
    r.use(
      'Look at the badges',
      w[0],
      w[1],
      'The eight badges',
      'Boulder, Cascade, Thunder, Rainbow, Soul, Marsh, Volcano, Earth: all eight, cast in tin and pinned to blue felt. A card says: “Copies. The real ones must be won.”',
      { reach: 1.9, h: 3.1 },
    );
  },
  burgled(r, f, w) {
    // the hole in the back wall, rubble under it, a chair on its side, footprints to the door
    const rnd = dice(5),
      hole = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      hole.push([
        w[0] + Math.cos(a) * (0.6 + rnd() * 0.2),
        0.75 + Math.sin(a) * (0.62 + rnd() * 0.16),
      ]);
    }
    r.wall(
      ink('#8f837c', 'south'),
      hole.map(([x, y]) => [w[0] + (x - w[0]) * 1.12, 0.75 + (y - 0.75) * 1.12]),
      w[1] + 0.05,
      { concave: true },
    );
    r.wall(ink('#1c1e28', 'raw'), hole, w[1] + 0.052, { m: 'glow', concave: true });
    for (let i = 0; i < 7; i++)
      r.ball(
        ink(i % 2 ? '#d9cdb8' : '#b9aa98'),
        w[0] - 0.7 + rnd() * 1.4,
        0.08 + rnd() * 0.06,
        w[1] + 0.3 + rnd() * 0.5,
        0.1 + rnd() * 0.1,
        0.08 + rnd() * 0.05,
        0.1 + rnd() * 0.08,
        { seg: 7, rings: 4 },
      );
    r.solid(w[0], w[1] + 0.4, 1.5, 0.6);
    r.box(ink(WOOD_DARK), f[0], 0.03, f[1], 0.46, 0.07, 0.44, { r: 0.02, ry: 0.5, rz: PI / 2 });
    r.box(ink(WOOD_DARK), f[0] + 0.1, 0.02, f[1] + 0.35, 0.05, 0.05, 0.9, { r: 0.012, ry: 0.5 });
    for (let i = 0; i < 6; i++)
      r.blot(w[0] + (i % 2 ? 0.16 : -0.16) + i * 0.1, w[1] + 1.2 + i * 0.75, 0.13, {
        a: 0.26,
        rz: 0.2,
      });
    r.use(
      'Look at the hole',
      w[0],
      w[1],
      'Hole in the wall',
      'Dug clean through from outside. The edges are scored by claws: a Pokémon did this, and somebody told it to.',
      { reach: 2.0, h: 1.9 },
    );
  },
  cubone(r, f) {
    r.company(
      'Cubone',
      'Cubone',
      f[0],
      f[1],
      -0.4,
      'Cubone hugs its club and stares towards the tower on the hill. It has stopped crying for the moment.',
    );
    r.puck(ink('#f7b9c4'), f[0] + 0.85, 0.02, f[1] - 0.3, 0.4, 0.12, { r: 0.05, seg: 16 });
    r.use(
      'Look at the cushion',
      f[0] + 0.85,
      f[1] - 0.3,
      'Cushion',
      'A cushion on the floor, dented in the middle by something small that sleeps curled up.',
      { reach: 1.2, h: 0.6 },
    );
  },
  chief(r, f, w) {
    // a safe, and crates that somebody has stencilled
    r.slab(ink('#5b6675'), w[0], 0, w[1] + 0.36, 0.9, 1.0, 0.66, { cr: 0.06, r: 0.03, m: 'gloss' });
    r.cyl(ink('#d5dde4'), w[0], 0.55, w[1] + 0.69, 0.14, 0.05, {
      rx: PI / 2,
      seg: 14,
      b: 0.012,
      m: 'gloss',
    });
    for (let i = 0; i < 3; i++)
      r.rod(
        ink('#d5dde4'),
        [w[0], 0.55, w[1] + 0.75],
        [w[0] + Math.sin(i * 2.094) * 0.2, 0.55 + Math.cos(i * 2.094) * 0.2, w[1] + 0.75],
        0.016,
        { seg: 5, m: 'gloss' },
      );
    r.shadow(w[0], w[1] + 0.4, 0.9, 0.66, { a: 0.3 });
    r.solid(w[0], w[1] + 0.36, 0.9, 0.66);
    for (const [dx, y, s] of [
      [0, 0, 0.7],
      [0.05, 0.56, 0.5],
    ]) {
      r.box(ink('#d9a25f'), f[0] + dx, y, f[1], s, s * 0.8, s, { r: 0.02, ry: 0.2 + dx * 3 });
      r.wall(
        ink('#e8323f', 'south'),
        [
          [f[0] + dx - 0.1, y + s * 0.2],
          [f[0] + dx - 0.03, y + s * 0.2],
          [f[0] + dx - 0.03, y + s * 0.62],
          [f[0] + dx - 0.1, y + s * 0.62],
        ],
        f[1] + s / 2 + 0.01,
      );
      r.wall(
        ink('#e8323f', 'south'),
        arc(f[0] + dx - 0.03, y + s * 0.5, s * 0.13, -PI / 2, PI / 2, 8),
        f[1] + s / 2 + 0.01,
      );
    }
    r.shadow(f[0], f[1], 0.75, 0.75, { a: 0.28 });
    r.solid(f[0], f[1], 0.75, 0.75);
    r.use(
      'Look at the safe',
      w[0],
      w[1] + 0.36,
      'Safe',
      'A heavy safe. The dial is worn smooth; the handle has been polished by one hand only.',
      { h: 1.7 },
    );
    r.use(
      'Look at the crates',
      f[0],
      f[1],
      'Crates',
      'Crates of slot-machine parts. Each is stencilled with a red R that somebody has tried to paint over.',
      { reach: 1.4, h: 1.5 },
    );
  },
};
const STORY_OF = [
  [/nidoran/, 'nidoran'],
  [/name-giver|viridian-house/, 'spearow'],
  [/pidgey/, 'pidgey'],
  [/trade/, 'trade'],
  [/badge/, 'badges'],
  [/trash|burgl/, 'burgled'],
  [/cubone/, 'cubone'],
  [/chief/, 'chief'],
];

/** An ordinary house, or one with a story, for building b. */
export function plainHouse(b, at = -1) {
  // `at` is the house's place among the ordinary houses of its town: the next one along gets
  // the next plan and another paper. A house nobody has listed still gets a place.
  const rank = at < 0 ? hash(b.id) % 7 : at,
    seed = hash(b.town || 'kanto'),
    key = `${b.id} ${b.label}`.toLowerCase(),
    story = STORIES[(STORY_OF.find(([re]) => re.test(key)) || [])[1]],
    plan = (rank + seed) % 3,
    P = PAPERS[(rank * 3 + seed) % PAPERS.length],
    wall = { upper: P[0], dado: P[2], rail: P[3], base: P[4], cap: P[0] },
    r = new Room(),
    m = house(r, wall, { stripes: { col: P[1], step: 0.5, width: 0.25, top: 0 } }),
    north = m.north;
  doormat(r, P[5], { edge: '#fff6e6' });
  let npc, floor, far;
  if (plan === 0) {
    // kitchen along the wall, the table in the middle of the room, a sofa by the west wall
    kitchen(r, -4.92, north, { top: P[6] });
    bookcase(r, -0.75, north + 0.23, 1.3, 1.9, { wood: WOOD, seed: seed % 17 });
    windowN(r, 3.4, 1.95, 1.2, 1.05, { z: north, curtain: P[7], bars: 2 });
    plant(r, 4.4, north + 0.6, { kind: 'bush', s: 0.9, pot: P[2] });
    rug(r, 1.7, 0.7, 3.6, 2.8, [P[5], P[6], '#fff6e6'], { cr: 0.3 });
    table(r, 1.7, 0.7, 1.9, 1.05, 0.72, { top: WOOD, leg: WOOD_DARK, cr: 0.14 });
    chair(r, 1.2, -0.12, { wood: WOOD_DARK, seat: P[7] });
    chair(r, 2.2, -0.12, { wood: WOOD_DARK, seat: P[7] });
    chair(r, 1.7, 1.55, { wood: WOOD_DARK, seat: P[7], ry: PI });
    vase(r, 1.7, 0.72, 0.7, { col: WHITE, bloom: ['#ffd45c', '#ff8fa0', '#ffffff'] });
    r.at(2.25, 0.72, 0.75, 0, () => teaSet(r, 0, 0, 0));
    sofa(r, -4.42, 1.7, 2.1, {
      ry: PI / 2,
      seats: 2,
      body: '#f6efe2',
      cushion: P[7],
      foot: WOOD_DARK,
      arms: true,
    });
    sidePicture(
      r,
      -m.hw,
      -1,
      1.7,
      2.05,
      1.2,
      0.85,
      { frame: WOOD_DARK, paper: '#dff0ff' },
      (put) => {
        put('#7ccf7e', [
          [-0.5, -0.33],
          [0.5, -0.33],
          [0.5, -0.08],
          [-0.5, -0.08],
        ]);
        put('#ffe27a', arc(0.2, 0.14, 0.09, 0, TAU, 10));
      },
    );
    r.use(
      'Look at the bookshelf',
      -0.75,
      north + 0.23,
      'Bookshelf',
      'Cookbooks, a road atlas of Kanto, and a row of trainer magazines with every cover star circled.',
      { h: 2.2 },
    );
    r.use(
      'Look at the kitchen',
      -2.9,
      north + 0.35,
      'Kitchen',
      'Everything in its place, and a kettle just off the boil.',
      { h: 1.6 },
    );
    npc = { x: 0.1, z: -1.1 };
    floor = [3.3, 2.9];
    far = [1.2, north];
  } else if (plan === 1) {
    // a sitting room: two sofas across a low table, books and a clock along the wall
    bookcase(r, -3.5, north + 0.23, 1.5, 1.95, { wood: WOOD, seed: seed % 13 });
    windowN(r, -1.35, 1.95, 1.15, 1.05, { z: north, curtain: P[7], bars: 2 });
    r.slab(ink(WOOD_DARK), 2.95, 0, north + 0.2, 0.56, 2.15, 0.36, { cr: 0.05, r: 0.03 });
    clock(r, 2.95, 1.78, north + 0.36, 0.2, WOOD);
    r.panel(ink('#3d2a22', 'south'), 2.95, 0.85, 0.3, 0.9, north + 0.382);
    r.shadow(2.95, north + 0.22, 0.56, 0.36, { a: 0.28 });
    r.solid(2.95, north + 0.2, 0.56, 0.4);
    plant(r, 4.35, north + 0.55, { kind: 'palm', s: 1.0, pot: P[2] });
    roundRug(r, 0, 0.5, 1.9, [P[5], '#fff6e6', P[6]], { radii: [0.86, 0.5] });
    roundTable(r, 0, 0.5, 0.6, 0.42, { top: WOOD, foot: WOOD_DARK });
    r.at(0, 0.42, 0.5, 0, () => teaSet(r, 0, 0, 0));
    sofa(r, -2.5, 0.5, 2.0, {
      ry: PI / 2,
      seats: 2,
      body: '#f6efe2',
      cushion: P[7],
      foot: WOOD_DARK,
      arms: true,
    });
    sofa(r, 2.5, 0.5, 2.0, {
      ry: -PI / 2,
      seats: 2,
      body: '#f6efe2',
      cushion: P[7],
      foot: WOOD_DARK,
      arms: true,
    });
    sidePicture(r, m.hw, 1, 0.5, 2.05, 1.3, 0.9, { frame: WOOD_DARK, paper: '#fff0d9' }, (put) => {
      put(P[5], arc(0, -0.04, 0.24, 0, TAU, 16));
      put('#fff6e6', arc(0, -0.04, 0.12, 0, TAU, 12));
    });
    r.use(
      'Look at the bookshelf',
      -3.5,
      north + 0.23,
      'Bookshelf',
      'Novels with cracked spines, and one very new book: “Your First Pokémon”.',
      { h: 2.2 },
    );
    r.use(
      'Check the clock',
      2.95,
      north + 0.2,
      'Tall clock',
      'It keeps good time, and strikes the hour a little flat.',
      { h: 2.4 },
    );
    npc = { x: 0.1, z: -1.5 };
    floor = [2.9, 2.9];
    far = [1.1, north];
  } else {
    // one room for everything: bed in the corner, wardrobe, a desk with a computer, a small table
    desk(r, -3.35, north + 0.6, { dex: false });
    // a story takes the wall where the window would be
    if (!story) windowN(r, -0.75, 1.95, 1.1, 1.05, { z: north, curtain: P[7], bars: 2 });
    wardrobe(r, 1.75, north + 0.3, { wood: WOOD });
    bed(r, 4.0, north + 1.2, { wood: WOOD, quilt: P[7] });
    rug(r, -1.7, 1.0, 3.4, 2.6, [P[5], P[6], '#fff6e6'], { cr: 0.3 });
    table(r, -1.7, 1.0, 1.3, 0.9, 0.5, { top: WOOD, leg: WOOD_DARK, cr: 0.14 });
    vase(r, -1.7, 0.5, 1.0, { col: P[6], bloom: ['#ffffff', '#ffd45c'] });
    sofa(r, -1.7, 2.35, 1.9, {
      ry: PI,
      seats: 2,
      back: 0.55,
      body: '#f6efe2',
      cushion: P[7],
      foot: WOOD_DARK,
    });
    bookcase(r, 4.72, 1.5, 1.5, 1.0, { wood: WOOD, seed: seed % 11, ry: -PI / 2, shelves: 2 });
    plant(r, -4.4, 3.8, { kind: 'broad', s: 0.9, pot: P[2] });
    sidePicture(
      r,
      -m.hw,
      -1,
      1.2,
      2.05,
      1.2,
      0.85,
      { frame: WOOD_DARK, paper: '#fff6dc' },
      (put) => {
        put(P[5], [
          [-0.5, -0.33],
          [0.5, -0.33],
          [0.5, -0.12],
          [-0.5, -0.12],
        ]);
        put(P[6], arc(-0.15, 0.08, 0.16, 0, PI, 12));
      },
    );
    r.use(
      'Look at the computer',
      -3.35,
      north + 0.6,
      'Computer',
      'A letter to a friend in Johto, half written, and a game paused behind it.',
      { h: 2.0 },
    );
    r.use(
      'Look at the bed',
      4.0,
      north + 1.2,
      'Bed',
      'Made with hospital corners. A Poké Doll is tucked in on the pillow side.',
      { reach: 1.5, h: 1.0 },
    );
    r.use(
      'Look at the wardrobe',
      1.75,
      north + 0.3,
      'Wardrobe',
      'Travelling clothes at the front, good clothes at the back, and a single very old trainer’s cap on the shelf.',
      { h: 2.3 },
    );
    npc = { x: 1.3, z: -0.9 };
    floor = [2.9, 2.6];
    far = [-0.55, north];
  }
  plant(r, 4.4, 3.9, { kind: 'broad', s: 0.9, pot: P[2], seed: seed % 9 });
  pool(r, npc.x, npc.z + 0.6, 2.2, '#fff3d6', 0.08);
  if (story) story(r, floor, far, m);
  else if (plan !== 2)
    // an ordinary house hangs a picture where a story would go: hills, the sea, or a mountain
    picture(
      r,
      far[0],
      2.25,
      1.4,
      0.95,
      { z: north, frame: WOOD_DARK, paper: ['#dff0ff', '#bfe3ff', '#ffe9c9'][rank % 3] },
      (put) => {
        if (rank % 3 === 0) {
          put('#7ccf7e', arc(-0.25, -0.38, 0.5, 0, PI, 14, 0.3));
          put('#5fb86a', arc(0.3, -0.38, 0.45, 0, PI, 14, 0.4));
          put('#ffe27a', arc(0.4, 0.2, 0.09, 0, TAU, 10));
        } else if (rank % 3 === 1) {
          put('#59b8f5', [
            [-0.62, -0.38],
            [0.62, -0.38],
            [0.62, -0.08],
            [-0.62, -0.08],
          ]);
          put(WHITE, [
            [-0.1, -0.08],
            [0.2, -0.08],
            [0.05, 0.28],
          ]);
          put('#b9433f', [
            [-0.18, -0.16],
            [0.28, -0.16],
            [0.22, -0.08],
            [-0.12, -0.08],
          ]);
        } else {
          put(
            '#b9a58c',
            [
              [-0.6, -0.38],
              [-0.1, 0.3],
              [0.2, -0.05],
              [0.35, 0.12],
              [0.6, -0.38],
            ],
            { concave: true },
          );
          put(WHITE, [
            [-0.2, 0.16],
            [-0.1, 0.3],
            [0.0, 0.18],
          ]);
        }
      },
    );
  return done(r, npc, m);
}
