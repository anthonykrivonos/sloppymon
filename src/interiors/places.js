// Places with a name of their own: the Fighting Dojo, Celadon Mansion, the laboratory on
// Cinnabar, the Name Rater's study, Copycat's room, Mr. Psychic's, the Warden's, and the
// fishing gurus'.
import { Room, PI, TAU, arc, roundRect, sheer } from './kit.js';
import { shell, tiles, planks, ink, FLOOR } from './shell.js';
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
  television,
  pool,
  bed,
  wardrobe,
  pokeball,
  showcase,
  WHITE,
  DARK,
} from './props.js';
import { stairwell, clock, teaSet, cushion, gameConsole } from './homes.js';
import { house, done, cabinet, doll } from './cottages.js';
import { desk } from './lab.js';
import { rock } from './gymkit.js';
import { fighters } from './trainers.js';
import { shoji } from './fittings.js';

const WOOD = '#c98d55',
  WOOD_DARK = '#a9713f',
  GOLD = '#f2c14e',
  STEEL = '#d5dde4';
const room = (r, npc, hw, north, extra = []) => ({
  obj: r.build(),
  npc,
  solids: [...extra, ...r.solids],
  bounds: { minX: -hw + 0.5, maxX: hw - 0.5, minZ: north + 0.5, maxZ: 5.28 },
});
// A candle with its flame; layer names let a tick make it flicker.
function candle(r, x, y, z, h = 0.2) {
  r.cyl(ink('#fffaf0'), x, y, z, 0.035, h, { seg: 6, b: 0 });
  r.lathe(
    ink('#ffd98a', 'raw', 1.8),
    x,
    y + h,
    z,
    [
      [0, 0],
      [0.03, 0.03, 's'],
      [0.02, 0.07, 's'],
      [0, 0.12],
    ],
    { seg: 6, m: 'glow' },
  );
  r.glow(ink('#ffc46b', 'raw'), x, y + h + 0.06, z + 0.06, 0.5, { k: 0.3, m: 'halo:flame' });
}
const flicker = (r) => {
  const flame = r.own('halo:flame');
  r.tick((t) => (flame.opacity = 0.75 + 0.25 * Math.sin(t * 8) * Math.sin(t * 5.1)));
};

/** The Fighting Dojo. */
export function dojo() {
  const r = new Room(),
    north = -5.0,
    hw = 6.5;
  shell(r, {
    w: hw * 2,
    north,
    h: 4.6,
    dadoH: 1.1,
    wall: { upper: '#f6eedb', dado: '#8a6245', rail: '#5f4230', base: '#4a3324', cap: '#5f4230' },
  });
  for (let i = 0; i <= 8; i++)
    r.box(ink('#5f4230', 'south'), -hw + i * 1.625, 1.19, north + 0.04, 0.14, 3.41, 0.08, {
      r: 0.02,
    });
  r.box(ink('#5f4230', 'south'), 0, 3.3, north + 0.05, hw * 2, 0.16, 0.1, { r: 0.02 });
  planks(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    cols: ['#d9a868', '#d09c5c', '#deb276'],
    gap: '#9a6c3e',
  });
  doormat(r, '#8a6245', { edge: '#f6eedb' });
  // the mat in the middle of the floor
  r.floor(
    ink('#4f6a45', 'up'),
    roundRect(7.2, 5.4, 0.1, 2, 0, -0.4).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      r.rect(
        ink((i + j) % 2 ? '#dcd79c' : '#d3cd8f', 'up'),
        -2.55 + i * 1.7,
        -2.1 + j * 1.7,
        1.64,
        1.64,
        FLOOR + 0.0045,
        { stock: 'tatami', flow: (i + j) % 2 ? [1, 0, 0] : [0, 0, 1] },
      );
  for (const xx of [-3.2, 3.2]) shoji(r, xx, north, 1.35, 2.74, 1.73);
  // the scroll, and the two prizes on their stands
  r.box(ink('#5f4230', 'south'), 0, 3.05, north + 0.06, 1.9, 0.1, 0.1, { r: 0.03 });
  r.panel(ink('#fffaf0', 'south'), 0, 2.2, 1.6, 1.7, north + 0.01);
  [
    [-0.3, 2.75, 0.5, 0.09, 0.3],
    [0.1, 2.45, 0.09, 0.6, 0],
    [-0.2, 2.1, 0.7, 0.09, -0.2],
    [0.25, 1.75, 0.09, 0.5, 0.3],
    [-0.15, 1.6, 0.4, 0.08, 0.1],
  ].forEach(([x, y, w, h, a]) =>
    r.wall(
      ink(DARK, 'south'),
      [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ].map(([u, v]) => [
        x + u * Math.cos(a) - v * Math.sin(a),
        y + u * Math.sin(a) + v * Math.cos(a),
      ]),
      north + 0.012,
    ),
  );
  r.box(ink('#5f4230', 'south'), 0, 1.3, north + 0.06, 1.8, 0.08, 0.1, { r: 0.03 });
  for (const s of [-1, 1]) {
    r.slab(ink('#8a6245'), s * 1.9, 0, north + 0.5, 0.7, 0.9, 0.7, {
      cr: 0.025,
      r: 0.009,
      stock: 'endgrain',
    });
    r.slab(ink(s < 0 ? '#a42d39' : '#344e7b'), s * 1.9, 0.9, north + 0.5, 0.5, 0.06, 0.5, {
      stock: 'linen',
      cr: 0.1,
      r: 0.02,
    });
    pokeball(r, s * 1.9, 1.11, north + 0.5, 0.15, { seg: 14 });
    r.glow(ink('#fff3c9', 'raw'), s * 1.9, 1.15, north + 0.8, 0.6, { k: 0.2 });
    r.shadow(s * 1.9, north + 0.5, 0.7, 0.7, { a: 0.3 });
    r.solid(s * 1.9, north + 0.5, 0.7, 0.7);
    // a heavy bag on a frame, and weights
    r.box(ink('#5f4230'), s * 5.4, 0, -3.6, 0.14, 2.6, 0.14, { r: 0.02 });
    r.box(ink('#5f4230'), s * 5.0, 2.5, -3.6, 0.9, 0.12, 0.14, { r: 0.02 });
    r.rod(ink('#8f9bab'), [s * 4.7, 2.5, -3.6], [s * 4.7, 2.0, -3.6], 0.012, { seg: 4 });
    r.cyl(ink('#86483d'), s * 4.7, 0.9, -3.6, 0.26, 1.1, { seg: 20, b: 0.065, stock: 'hide' });
    r.blot(s * 4.9, -3.6, 0.5, { a: 0.28 });
    r.solid(s * 4.95, -3.6, 1.2, 0.6);
    r.rod(ink('#8f9bab'), [s * 5.3, 0.16, 2.4], [s * 5.3, 0.16, 3.6], 0.03, { seg: 6, m: 'gloss' });
    for (const z of [2.5, 3.5])
      r.cyl(ink(DARK), s * 5.3, 0.16, z - 0.06, 0.16, 0.12, { rx: PI / 2, seg: 14, b: 0.02 });
    r.shadow(s * 5.3, 3.0, 0.4, 1.3, { a: 0.26 });
    r.solid(s * 5.3, 3.0, 0.4, 1.3);
  }
  // a drum for the hours, staffs in a rack, three posts to strike, and lanterns
  r.cyl(ink('#b9433f'), -3.4, 0.95, north + 0.3, 0.46, 0.7, { rx: PI / 2, seg: 18, b: 0.05 });
  for (const dz of [0.29, 1.01])
    r.cyl(ink('#f6e7c9'), -3.4, 0.95, north + dz, 0.41, 0.012, { rx: PI / 2, seg: 18, b: 0 });
  for (const s of [-1, 1]) {
    r.box(ink('#5f4230'), -3.4 + s * 0.3, 0, north + 0.4, 0.09, 0.62, 0.09, {
      r: 0.02,
      rz: s * 0.35,
    });
    r.box(ink('#5f4230'), -3.4 + s * 0.3, 0, north + 0.9, 0.09, 0.62, 0.09, {
      r: 0.02,
      rz: s * 0.35,
    });
  }
  r.shadow(-3.4, north + 0.65, 1.0, 0.8, { a: 0.3 });
  r.solid(-3.4, north + 0.65, 1.0, 0.85);
  r.box(ink('#5f4230'), -6.28, 0.9, -0.3, 0.1, 0.08, 1.9, { r: 0.02 });
  r.box(ink('#5f4230'), -6.2, 0, -0.3, 0.3, 0.12, 1.9, { r: 0.02 });
  for (let i = 0; i < 6; i++)
    r.rod(
      ink(i % 2 ? '#d9a868' : '#b98a5c'),
      [-6.12, 0.12, -1.1 + i * 0.32],
      [-6.3, 2.0 - (i % 3) * 0.15, -1.1 + i * 0.32],
      0.022,
      { seg: 5 },
    );
  r.solid(-6.2, -0.3, 0.3, 1.9);
  for (let i = 0; i < 3; i++) {
    const z = -1.4 + i * 1.3;
    r.cyl(ink('#b98a5c'), 5.85, 0, z, 0.11, 1.5, { seg: 10, b: 0.02 });
    r.puck(ink('#5f4230'), 5.85, 0, z, 0.3, 0.08, { r: 0.02, seg: 12 });
    for (const [y, a] of [
      [1.25, 0.5],
      [0.95, -0.6],
      [0.6, 0.2],
    ])
      r.rod(
        ink('#d9a868'),
        [5.85, y, z],
        [5.85 - Math.cos(a) * 0.42, y + 0.05, z + Math.sin(a) * 0.42],
        0.03,
        { seg: 6 },
      );
    r.blot(5.85, z, 0.3, { a: 0.28 });
    r.solid(5.85, z, 0.5, 0.5);
  }
  for (const x of [-4.9, -1.6, 1.6, 4.9]) {
    r.ball(ink('#ffb86b', 'raw', 1.3), x, 3.9, north + 0.24, 0.18, 0.25, 0.18, {
      seg: 12,
      rings: 7,
      m: 'glow',
    });
    for (const dy of [-0.25, 0.25])
      r.cyl(ink('#4a3324'), x, 3.9 + dy - 0.03, north + 0.24, 0.09, 0.06, { seg: 10, b: 0.01 });
    r.glow(ink('#ffb86b', 'raw'), x, 3.9, north + 0.05, 0.9, { k: 0.2 });
  }
  r.use(
    'Strike the drum',
    -3.4,
    north + 0.65,
    'Drum',
    'Doom. The whole floor hums. Both Black Belts bow to you without turning round.',
    { reach: 1.5, h: 1.9 },
  );
  // The two Black Belts keep the mat; the Karate Master waits at its head, under the scroll.
  // (The dojo's own man, who tells its story, stands beside him.)
  const who = fighters('dojo');
  r.fighter(who.hitoshi, -2.3, -0.5, PI / 2);
  r.fighter(who.hideki, 2.3, -0.5, -PI / 2);
  r.fighter(who.koichi, 0, -3.3, 0);
  r.use(
    'Look at the scroll',
    0,
    north,
    'Scroll',
    'Five brush strokes, each one a single breath. Under them, smaller: “Strike first. Bow second.”',
    { reach: 1.7, h: 3.4 },
  );
  r.use(
    'Look at the prize',
    -1.9,
    north + 0.5,
    'Prize',
    'Hitmonlee’s ball rests on red silk. The card reads: “For a trainer who earns its trust. Master Koichi decides.”',
    { reach: 1.5, h: 1.7 },
  );
  r.use(
    'Look at the prize',
    1.9,
    north + 0.5,
    'Prize',
    'Hitmonchan’s ball rests on blue silk. On this stand too, the card says the choice of a partner is the Master’s.',
    { reach: 1.5, h: 1.7 },
  );
  r.use(
    'Punch the bag',
    -4.9,
    -3.6,
    'Heavy bag',
    'You hit it. It does not move. Your knuckles write to you about it for some time.',
    { reach: 1.6, h: 2.2 },
  );
  pool(r, 0, -1.2, 3.2, '#fff0c9', 0.08, 2.4);
  return room(r, { x: 3.1, z: -3.2 }, hw, north);
}

/** Celadon Mansion: tea with the old lady and her Pokémon. */
export function teaMansion(b, floor = 1) {
  if (floor > 1) return mansionUpstairs(floor);
  const r = new Room(),
    north = -4.4,
    hw = 6,
    wall = { upper: '#fff4e4', dado: '#a9433f', rail: GOLD, base: '#7a2c2a', cap: '#fff4e4' };
  shell(r, {
    w: hw * 2,
    north,
    h: 4.2,
    dadoH: 1.1,
    wall,
    stripes: { col: '#ffe6c4', step: 0.7, width: 0.35, top: 0.4 },
  });
  planks(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    cols: ['#d9a868', '#cf9a58', '#e0b478'],
    gap: '#9a6c3e',
  });
  doormat(r, '#7a2c2a', { edge: GOLD });
  // the fireplace, a portrait over it, the clock, the stairs to the flats above
  r.slab(ink('#efe7d6'), -2.6, 0, north + 0.3, 2.4, 1.5, 0.6, { cr: 0.06, r: 0.03 });
  r.slab(ink('#d9cdb8'), -2.6, 1.5, north + 0.32, 2.7, 0.1, 0.7, {
    cr: 0.06,
    r: 0.03,
    bottom: true,
  });
  r.wall(
    ink('#2b2330', 'raw'),
    [[-3.3, 0.06], [-1.9, 0.06], ...arc(-2.6, 0.75, 0.7, 0, PI, 12, 0.45)],
    north + 0.605,
    { m: 'glow' },
  );
  [
    ['#ff7a2e', 1, 1.1],
    ['#ffb347', 0.66, 1.4],
    ['#fff0a0', 0.36, 1.8],
  ].forEach(([c, s, k], i) =>
    r.lathe(
      ink(c, 'raw', k),
      -2.6,
      0.1,
      north + 0.5 + i * 0.012,
      [
        [0, 0],
        [0.3 * s, 0.14 * s, 's'],
        [0.26 * s, 0.4 * s, 's'],
        [0.1 * s, 0.68 * s, 's'],
        [0, 0.9 * s],
      ],
      { seg: 8, m: 'glow' },
    ),
  );
  r.glow(ink('#ff9a3d', 'raw'), -2.6, 0.5, north + 0.7, 1.3, { k: 0.3, m: 'halo:flame' });
  r.glow(ink('#ff9a3d', 'raw'), -2.6, FLOOR + 0.06, north + 1.5, 1.6, {
    face: 'up',
    k: 0.2,
    m: 'halo:flame',
  });
  r.shadow(-2.6, north + 0.35, 2.4, 0.6, { a: 0.28 });
  r.solid(-2.6, north + 0.3, 2.5, 0.65);
  picture(r, -2.6, 2.6, 1.3, 1.3, { z: north, frame: GOLD, paper: '#e6dcc9' }, (put) => {
    put('#7a5fb0', arc(0, -0.45, 0.4, 0, PI, 14));
    put('#ffd9b8', arc(0, 0.05, 0.18, 0, TAU, 14));
    put('#cfc6c0', arc(0, 0.14, 0.2, 0, PI, 12));
  });
  r.slab(ink(WOOD_DARK), 0.2, 0, north + 0.2, 0.56, 2.2, 0.36, { cr: 0.05, r: 0.03 });
  clock(r, 0.2, 1.82, north + 0.36, 0.2, WOOD);
  r.solid(0.2, north + 0.2, 0.56, 0.4);
  bookcase(r, 2.1, north + 0.23, 1.6, 2.0, { wood: WOOD_DARK, seed: 9 });
  stairwell(r, 4.3, hw, north, -2.0, 4.2, wall, 1, { to: 2 });
  r.stairs('Go upstairs', 5.15, -1.8, 2, [-5.15, -1.2], { h: 2.6 });
  // the tea table on the big rug, three chairs, the lady's guests
  rug(r, -1.4, 0.9, 5.4, 3.6, ['#7a2c2a', '#b9433f', GOLD], { cr: 0.5 });
  r.floor(ink('#f6e2b5', 'up'), arc(-1.4, 0.9, 1.3, 0, TAU, 28, 0.9), FLOOR + 0.023);
  roundTable(r, -1.4, 0.9, 0.8, 0.72, { top: WHITE, foot: WOOD_DARK });
  r.at(-1.4, 0.72, 0.9, 0, () => teaSet(r, 0, 0, 0));
  r.cyl(ink(WHITE), -1.05, 0.72, 0.55, 0.16, 0.014, { seg: 14, b: 0, m: 'gloss' });
  for (let i = 0; i < 3; i++)
    r.cyl(
      ink(['#ffb3c8', '#f6e2b5', '#b98cd9'][i]),
      -1.05 + Math.sin(i * 2.1) * 0.07,
      0.734,
      0.55 + Math.cos(i * 2.1) * 0.07,
      0.05,
      0.05,
      { seg: 8, b: 0.012 },
    );
  chair(r, -1.4, -0.2, { wood: WOOD_DARK, seat: '#b9433f' });
  chair(r, -2.5, 0.9, { wood: WOOD_DARK, seat: '#b9433f', ry: PI / 2 });
  chair(r, -0.3, 0.9, { wood: WOOD_DARK, seat: '#b9433f', ry: -PI / 2 });
  r.company(
    'Meowth',
    'Meowth',
    -2.3,
    2.1,
    0.6,
    'Meowth sits very straight with a napkin tucked under its chin, and watches the cream jug.',
  );
  r.company(
    'Clefairy',
    'Clefairy',
    -0.5,
    2.2,
    -0.5,
    'Clefairy holds its cup in both hands and hums between sips.',
  );
  r.company(
    'Nidoran',
    'Nidoran♀',
    -3.2,
    0.1,
    0.9,
    'Nidoran has finished its cake and is looking at yours. You have no cake. It looks anyway.',
  );
  sofa(r, 5.42, 1.6, 2.2, {
    ry: -PI / 2,
    seats: 2,
    body: '#f6e7c9',
    cushion: '#b9433f',
    foot: WOOD_DARK,
    arms: true,
  });
  plant(r, -5.4, 3.9, { kind: 'palm', s: 1.0, pot: GOLD });
  plant(r, -5.4, -3.6, { kind: 'broad', s: 0.95, pot: GOLD });
  r.use(
    'Read the list of residents',
    3.9,
    -2.0,
    'Residents',
    'Ground floor: “Tea at four.” Upstairs: “Game designers. Do not knock while they are thinking.” Roof: a drawing of something with long ears.',
    { reach: 1.5, h: 2.4 },
  );
  r.use(
    'Warm your hands',
    -2.6,
    north + 0.3,
    'Fireplace',
    'A small bright fire. On the mantel, three little bowls, each with a name on it.',
    { reach: 1.6, h: 1.9 },
  );
  r.use(
    'Look at the tea table',
    -1.4,
    0.9,
    'Tea table',
    'Four cups. Three of them are very small.',
    { reach: 1.6, h: 1.4 },
  );
  pool(r, -1.4, 0.9, 3.0, '#fff0c9', 0.08);
  flicker(r);
  return room(r, { x: -1.4, z: -1.0 }, hw, north);
}

/** The Pokémon Laboratory on Cinnabar: where fossils are read before they are woken. */
export function pokeLab() {
  const r = new Room(),
    north = -5.3,
    hw = 6.5;
  shell(r, {
    w: hw * 2,
    north,
    h: 4.6,
    dadoH: 1.0,
    wall: { upper: '#f4f7fa', dado: '#b9cfe6', rail: '#4f8fd0', base: '#3a6fa8', cap: '#f4f7fa' },
    stripes: { col: '#d9e4ef', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#eef2f6', '#dbe4ee'],
    grout: '#bccad8',
  });
  doormat(r, '#4f8fd0');
  // the reader: a fossil goes in on the left; the shape of what it was is drawn on the right
  const mz = north + 0.7;
  r.slab(ink('#9fb0bd'), 0, 0, mz, 5.2, 0.12, 1.1, { cr: 0.08, r: 0 });
  r.slab(ink('#e9eef1'), 0, 0.1, mz - 0.1, 1.6, 1.7, 0.8, { cr: 0.08, r: 0.04, m: 'gloss' });
  r.slab(ink('#4f8fd0'), 0, 0.6, mz - 0.095, 1.612, 0.08, 0.805, {
    cr: 0.083,
    r: 0.004,
    m: 'gloss',
  });
  const g0 = ink('#2fd9a0', 'raw', 1.2),
    g1 = ink('#b6ffe0', 'raw', 1.5);
  r.wall(
    g0,
    [
      [-0.6, 1.0],
      [0.6, 1.0],
      [0.6, 1.6],
      [-0.6, 1.6],
    ],
    mz + 0.302,
    { m: 'glow', cols: [g0, g0, g1, g1] },
  );
  for (let i = 0; i < 6; i++)
    r.panel(
      ink('#ffffff', 'raw', 1.6),
      -0.45 + i * 0.18,
      1.1 + [0.1, 0.3, 0.18, 0.4, 0.24, 0.12][i] / 2,
      0.1,
      [0.1, 0.3, 0.18, 0.4, 0.24, 0.12][i],
      mz + 0.304,
      { m: 'glow' },
    );
  ['#5dff9b', '#ffe066', '#ff7a66', '#6ecbff'].forEach((c, i) =>
    r.wall(ink(c, 'raw', 1.5), arc(-0.3 + i * 0.2, 0.84, 0.035, 0, TAU, 10), mz + 0.304, {
      m: 'glow:pulse',
    }),
  );
  for (const s of [-1, 1]) {
    const cx = s * 1.75;
    r.puck(ink('#9fb0bd'), cx, 0.1, mz, 0.6, 0.34, { r: 0.04, m: 'gloss' });
    r.floor(ink(s < 0 ? '#ffd98a' : '#9ff7ff', 'raw', 1.5), arc(cx, mz, 0.46, 0, TAU, 24), 0.445, {
      m: 'glow:pulse',
    });
    r.lathe(
      sheer(ink('#cdf3ff'), 0.2),
      cx,
      0.44,
      mz,
      [
        [0.5, 0],
        [0.5, 1.2, 's'],
        [0.4, 1.5, 's'],
        [0.2, 1.66, 's'],
        [0, 1.7],
      ],
      { seg: 22, m: 'glass' },
    );
    r.puck(ink('#9fb0bd'), cx, 2.1, mz, 0.26, 0.1, { r: 0.03, m: 'gloss' });
    r.pipe(
      ink('#5b6a78'),
      [
        [cx - s * 0.5, 0.3, mz - 0.3],
        [s * 1.0, 0.5, mz - 0.45],
        [s * 0.7, 1.4, mz - 0.5],
      ],
      0.04,
      { seg: 6 },
    );
    r.glow(ink(s < 0 ? '#ffd98a' : '#9ff7ff', 'raw'), cx, 1.1, mz + 0.5, 0.9, { k: 0.2 });
  }
  r.lathe(
    ink('#b9905a'),
    -1.75,
    0.5,
    mz,
    [
      [0, 0],
      [0.2, 0.02, 's'],
      [0.24, 0.1, 's'],
      [0.16, 0.2, 's'],
      [0.07, 0.26, 's'],
      [0, 0.27],
    ],
    { seg: 12 },
  );
  r.shadow(0, mz + 0.05, 5.2, 1.1, { a: 0.3 });
  r.solid(0, mz, 5.2, 1.2);
  // blackboard of sums, benches with glassware, specimens under glass, the meeting table
  r.box(ink('#8a5f3c', 'south'), -4.6, 1.4, north + 0.03, 2.6, 1.6, 0.06, { r: 0.02 });
  r.panel(ink('#2f4f45', 'south'), -4.6, 2.2, 2.4, 1.4, north + 0.062);
  for (let i = 0; i < 5; i++)
    r.panel(
      ink('#f4f6ee', 'south'),
      -4.9 + (i % 2) * 0.3,
      2.7 - i * 0.22,
      1.4 - (i % 3) * 0.3,
      0.035,
      north + 0.064,
    );
  r.wall(ink('#f7e27a', 'south'), arc(-3.8, 1.8, 0.16, 0, TAU, 12), north + 0.064);
  r.wall(ink('#2f4f45', 'south'), arc(-3.8, 1.8, 0.12, 0, TAU, 12), north + 0.066);
  for (const s of [-1, 1]) {
    table(r, s * 4.6, -1.2, 2.4, 0.9, 0.86, { top: WHITE, leg: '#b9c2cc', cr: 0.06, m: 'gloss' });
    for (let i = 0; i < 4; i++) {
      const x = s * 4.6 - 0.8 + i * 0.5;
      r.lathe(
        sheer(ink('#d6f1ff'), 0.3),
        x,
        0.86,
        -1.2,
        [
          [0.1, 0],
          [0.11, 0.1, 's'],
          [0.035, 0.24, 's'],
          [0.04, 0.32],
        ],
        { seg: 10, m: 'glass' },
      );
      r.lathe(
        ink(['#ff9fb8', '#9fe6a0', '#ffd45c', '#9fd0ff'][i]),
        x,
        0.86,
        -1.2,
        [
          [0, 0],
          [0.09, 0],
          [0.095, 0.08, 's'],
          [0, 0.085],
        ],
        { seg: 10 },
      );
    }
  }
  showcase(r, 4.9, north + 0.5, { w: 1.0, d: 0.7, glow: '#ffd98a' }, (y) => {
    r.ball(ink('#ffb347', 'raw', 1.2), 4.9, y + 0.2, north + 0.5, 0.17, 0.2, 0.14, {
      seg: 10,
      rings: 6,
      m: 'glow',
    });
  });
  showcase(r, 3.6, north + 0.5, { w: 1.0, d: 0.7 }, (y) => {
    r.ball(ink('#8f8a80'), 3.6, y + 0.08, north + 0.5, 0.24, 0.16, 0.2, { seg: 12, rings: 6 });
  });
  table(r, -3.9, 2.6, 2.6, 1.2, 0.74, { top: WOOD, leg: WOOD_DARK, cr: 0.2 });
  chair(r, -4.5, 1.75, { wood: '#8f9bab', seat: '#4f8fd0' });
  chair(r, -3.3, 1.75, { wood: '#8f9bab', seat: '#4f8fd0' });
  for (let i = 0; i < 3; i++)
    r.box(ink(i % 2 ? '#fff6d8' : WHITE), -4.3 + i * 0.5, 0.74, 2.6, 0.26, 0.008, 0.34, {
      r: 0,
      ry: 0.2 * i - 0.2,
    });
  bookcase(r, 6.26, 1.6, 2.2, 1.9, {
    wood: '#e9eef1',
    back: '#4f8fd0',
    kick: '#b9c2cc',
    ry: -PI / 2,
    seed: 4,
  });
  plant(r, 5.6, 4.1, { kind: 'palm', s: 1.0, pot: WHITE });
  r.company(
    'Scientist',
    'scientist',
    -2.9,
    -3.1,
    0.5,
    'We read a fossil here, grain by grain. The machine out on the square does the waking: we only tell it what to dream of.', 'fossil-reader',
  );
  r.company(
    'Scientist',
    'scientist',
    2.9,
    0.8,
    -0.8,
    'Amber is the hardest. Whatever is inside has been angry for a very long time.', 'amber-researcher',
  );
  r.use(
    'Look at the machine',
    0,
    mz,
    'Fossil reader',
    'Two glass chambers and a great many dials. A fossil rests in the left one, lit amber; in the right one its living shape is being drawn in light, a line at a time.',
    { reach: 1.7, h: 2.6 },
  );
  r.use(
    'Read the blackboard',
    -4.6,
    north,
    'Blackboard',
    'Line after line of sums. The last one ends: “= one very surprised Omanyte.”',
    { reach: 1.7, h: 3.2 },
  );
  r.use(
    'Look at the bench',
    4.6,
    -1.2,
    'Bench',
    'Flasks of pink, green and gold. A label on each: “Do not drink. This means you, Slowpoke.”',
    { reach: 1.5, h: 1.5 },
  );
  r.use(
    'Look in the cases',
    4.25,
    north + 0.5,
    'Specimens',
    'A dome of stone like a small shield, and a lump of amber with a shadow in it.',
    { reach: 1.6, h: 2.0 },
  );
  r.use(
    'Look at the papers',
    -3.9,
    2.6,
    'Meeting table',
    'Minutes of the last meeting: “Agreed: no more reviving things in the canteen.”',
    { reach: 1.6, h: 1.3 },
  );
  pool(r, 0, -2.4, 3.4, '#eaf6ff', 0.09, 2.0);
  const pulse = r.own('glow:pulse');
  r.tick((t) => pulse.color.setScalar(0.65 + 0.35 * Math.sin(t * 1.8)));
  return room(r, { x: 0.6, z: -2.9 }, hw, north);
}

/** The Name Rater's study. */
export function nameRater() {
  const r = new Room(),
    wall = { upper: '#f6f0e0', dado: '#6f7fa8', rail: GOLD, base: '#4f5f88', cap: '#f6f0e0' },
    m = house(r, wall, {
      stripes: { col: '#ebe2cb', step: 0.5, width: 0.25, top: 0 },
      boards: ['#c98d55', '#c08449', '#d09a62'],
      gap: '#8a5f3c',
    }),
    north = m.north;
  doormat(r, '#4f5f88', { edge: GOLD });
  // the wall of certificates
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const x = -2.25 + i * 0.9,
        y = 2.65 - j * 0.75;
      r.box(ink(i % 2 ? WOOD_DARK : GOLD, 'south'), x, y - 0.27, north + 0.02, 0.7, 0.54, 0.04, {
        r: 0.012,
      });
      r.panel(ink('#fffaf0', 'south'), x, y, 0.58, 0.42, north + 0.042);
      r.panel(ink('#b9a58c', 'south'), x, y + 0.08, 0.4, 0.03, north + 0.044);
      r.panel(ink('#b9a58c', 'south'), x, y - 0.02, 0.3, 0.03, north + 0.044);
      r.wall(
        ink(['#e8483f', '#3f8fd6', '#f2c14e'][(i + j) % 3], 'south'),
        arc(x + 0.18, y - 0.12, 0.05, 0, TAU, 8),
        north + 0.044,
      );
    }
  // his desk, the great ledger on its stand, two chairs for those who come to ask
  r.slab(ink('#7a5238'), 0, 0, -2.1, 2.8, 0.78, 0.95, { cr: 0.08, r: 0.03 });
  r.slab(ink('#5a3a26'), 0, 0.78, -2.1, 2.92, 0.06, 1.07, {
    cr: 0.1,
    r: 0.02,
    bottom: true,
    m: 'gloss',
  });
  for (const s of [-1, 1]) r.panel(ink('#6b4530', 'south'), s * 0.8, 0.4, 1.0, 0.56, -1.622);
  r.wall(ink(GOLD, 'south'), arc(0, 0.4, 0.16, 0, TAU, 16), -1.62, { m: 'gloss' });
  r.cyl(ink(DARK), 0.9, 0.84, -2.1, 0.06, 0.08, { seg: 8, b: 0.01 });
  r.rod(ink(WHITE), [0.9, 0.9, -2.1], [1.02, 1.3, -2.2], 0.012, { seg: 4 });
  r.box(ink('#fffaf0'), -0.2, 0.84, -2.0, 0.5, 0.012, 0.36, { r: 0, ry: 0.08 });
  for (let i = 0; i < 3; i++)
    r.box(ink(GOLD), -1.1 + i * 0.02, 0.84 + i * 0.03, -2.1, 0.5, 0.03, 0.14, {
      r: 0.008,
      m: 'gloss',
    });
  r.shadow(0, -2.1, 2.9, 1.0, { a: 0.3 });
  r.box(ink(WOOD_DARK), 3.4, 0, -1.9, 0.1, 1.0, 0.1, { r: 0.02 });
  r.box(ink(WOOD_DARK), 3.4, 1.0, -1.9, 0.9, 0.06, 0.6, { r: 0.02, rx: 0.35 });
  r.box(ink('#fff6dc'), 3.4, 1.08, -1.88, 0.76, 0.05, 0.5, { r: 0.012, rx: 0.35 });
  r.glow(ink('#fff0c4', 'raw'), 3.4, 1.3, -1.7, 0.6, { k: 0.2 });
  r.blot(3.4, -1.9, 0.4, { a: 0.26 });
  r.solid(3.4, -1.9, 0.9, 0.6);
  bookcase(r, -4.0, north + 0.23, 1.5, 1.95, { wood: WOOD_DARK, seed: 2 });
  bookcase(r, 4.0, north + 0.23, 1.5, 1.95, { wood: WOOD_DARK, seed: 6 });
  rug(r, 0, 0.6, 4.4, 2.8, ['#4f5f88', '#8f9fc8', GOLD], { cr: 0.3 });
  chair(r, -0.8, 0.2, { wood: WOOD_DARK, seat: '#6f7fa8', ry: PI });
  chair(r, 0.8, 0.2, { wood: WOOD_DARK, seat: '#6f7fa8', ry: PI });
  r.cyl(ink(WOOD_DARK), -4.2, 0, 1.6, 0.22, 0.05, { seg: 12, b: 0.02 });
  r.cyl(ink(WOOD_DARK), -4.2, 0.04, 1.6, 0.025, 0.85, { seg: 6, b: 0 });
  r.ball(ink('#59b8f5'), -4.2, 1.12, 1.6, 0.27, 0.27, 0.27, { seg: 14, rings: 8, m: 'gloss' });
  r.blot(-4.2, 1.6, 0.3, { a: 0.26 });
  r.solid(-4.2, 1.6, 0.5, 0.5);
  plant(r, 4.4, 3.8, { kind: 'broad', s: 0.9, pot: '#6f7fa8' });
  r.use(
    'Read the certificates',
    0,
    north,
    'Certificates',
    'Twelve framed judgements. “Sparky: adequate.” “Fluffy: for a Gyarados, brave.” “Pikachu: could not be bettered.”',
    { reach: 2.3, h: 3.2 },
  );
  r.use(
    'Read the ledger',
    3.4,
    -1.9,
    'The great ledger',
    'Every name he has ever been asked about, in a small exact hand. The newest line is still wet.',
    { reach: 1.4, h: 1.6 },
  );
  r.use(
    'Look at the name plates',
    -1.1,
    -2.1,
    'Name plates',
    'Blank brass plates, stacked and waiting for names worth engraving.',
    { reach: 1.7, h: 1.3 },
  );
  pool(r, 0, -0.6, 2.4, '#fff0c9', 0.09);
  return {
    ...done(r, { x: 0, z: -3.0 }, m),
    solids: [{ x: 0, z: (north - 1.57) / 2, w: 3.0, d: -1.57 - north }, ...r.solids],
  };
}

/** Copycat's room. */
export function copycat() {
  const r = new Room(),
    wall = { upper: '#fff0f6', dado: '#f7b9d2', rail: '#e86f9f', base: '#c44f80', cap: '#fff0f6' },
    m = house(r, wall, { stripes: { col: '#ffdcea', step: 0.5, width: 0.25, top: 0 } }),
    north = m.north;
  doormat(r, '#e86f9f', { edge: '#fff0f6' });
  // the mirror: it shows the room, and somebody standing just as you stand
  r.box(ink(GOLD, 'south'), -1.2, 0.5, north + 0.03, 1.5, 2.3, 0.06, { r: 0.03, m: 'gloss' });
  const a = ink('#dff3ff', 'raw', 1.2),
    b = ink('#b9dcf2', 'raw', 1.0);
  r.wall(
    a,
    [
      [-1.85, 0.62],
      [-0.55, 0.62],
      [-0.55, 2.68],
      [-1.85, 2.68],
    ],
    north + 0.062,
    { m: 'glow', cols: [b, a, a, b] },
  );
  r.wall(
    ink('#ffffff', 'raw', 1.6),
    [
      [-1.7, 1.2],
      [-1.5, 1.2],
      [-0.9, 2.5],
      [-1.1, 2.5],
    ],
    north + 0.064,
    { m: 'glow' },
  );
  r.glow(ink('#dff3ff', 'raw'), -1.2, 1.6, north + 0.2, 1.3, { k: 0.12 });
  bed(r, 4.0, north + 1.2, { wood: WHITE, quilt: '#f58ab0' });
  wardrobe(r, 1.9, north + 0.3, { wood: WHITE, door: '#ffdcea' });
  cabinet(r, -3.9, north + 0.24, 1.6, 1.5, WHITE, (i, x, y, z) =>
    doll(r, x, y, z, ['pikachu', 'clefairy', 'jigglypuff', 'seel'][i % 4], 0.62),
  );
  roundRug(r, -0.6, 0.9, 1.8, ['#e86f9f', '#fff0f6', '#ffd45c'], { radii: [0.86, 0.5] });
  doll(r, -1.6, 0.06, 1.5, 'clefairy', 1.6, 0.5);
  cushion(r, 0.3, 1.6, '#ffd45c', -0.3);
  television(r, 0.4, north + 0.3, { w: 1.0, wood: WHITE, body: '#f58ab0' });
  gameConsole(r, 0.4, -2.45);
  r.company(
    'Doduo',
    'Doduo',
    2.3,
    1.4,
    -0.6,
    'Doduo’s two heads look at you, then at each other, then at you again, exactly in step.',
  );
  r.use(
    'Look in the mirror',
    -1.2,
    north,
    'Mirror',
    'You, and beside you a girl standing exactly as you stand. When you lift a hand, so does she, a little too soon.',
    { reach: 1.7, h: 3.0 },
  );
  r.use(
    'Look at the dolls',
    -3.9,
    north + 0.24,
    'Dolls',
    'A doll for every Pokémon she has ever copied. One place on the shelf is labelled POKé DOLL, and is empty.',
    { h: 1.9 },
  );
  r.use(
    'Look at the bed',
    4.0,
    north + 1.2,
    'Bed',
    'Two pillows, side by side, the same in every crease.',
    { reach: 1.5, h: 1.0 },
  );
  plant(r, 4.4, 3.8, { kind: 'flower', s: 0.9, pot: '#f7b9d2' });
  pool(r, -0.6, 0.6, 2.4, '#fff0f6', 0.09);
  r.use(
    'Watch television',
    0.4,
    north + 0.3,
    'Television',
    'A girl on the screen is doing an impression of the newsreader. It is very good. The newsreader has noticed.',
    { h: 1.9 },
  );
  return done(r, { x: -1.7, z: -0.9 }, m);
}

/** Mr. Psychic's room. */
export function mrPsychic() {
  const r = new Room(),
    wall = { upper: '#e9e0f7', dado: '#8a68d6', rail: GOLD, base: '#5a3fa3', cap: '#e9e0f7' },
    m = house(r, wall, {
      stripes: { col: '#dccef2', step: 0.5, width: 0.25, top: 0 },
      boards: ['#b98a66', '#ae7f5c', '#c49672'],
      gap: '#7a563c',
    }),
    north = m.north;
  doormat(r, '#8a68d6', { edge: GOLD });
  // curtains, books on things best not read at night, candles
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      r.slab(
        ink(i % 2 ? '#7a58c4' : '#8a68d6', 'south'),
        s * (0.9 + i * 0.34),
        1.19,
        north + 0.1 + (i % 2) * 0.03,
        0.38,
        1.9,
        0.12,
        { cr: 0.05, r: 0.02, seg: 2 },
      );
    bookcase(r, s * 3.9, north + 0.23, 1.6, 1.95, {
      wood: '#5a3fa3',
      back: '#3d2a78',
      kick: '#3d2a78',
      books: ['#b48cff', '#f2c14e', '#ff9ae6', '#6fe3ff', '#f6efff'],
      seed: s > 0 ? 4 : 9,
    });
    r.puck(ink('#5a3fa3'), s * 2.2, 0, -0.2, 0.2, 0.05, { r: 0.02, seg: 12 });
    r.cyl(ink('#5a3fa3'), s * 2.2, 0.04, -0.2, 0.03, 1.0, { seg: 6, b: 0 });
    candle(r, s * 2.2, 1.04, -0.2, 0.18);
    r.solid(s * 2.2, -0.2, 0.36, 0.36);
  }
  r.box(ink(GOLD, 'south'), 0, 3.05, north + 0.12, 4.2, 0.1, 0.16, { r: 0.04, m: 'gloss' });
  // the star in the floor, the ball of glass on its table
  roundRug(r, 0, 0.6, 2.1, ['#5a3fa3', '#8a68d6', '#3d2a78'], { radii: [0.88, 0.76] });
  const star = [];
  for (let i = 0; i < 10; i++)
    star.push([
      Math.sin((i / 10) * TAU) * (i % 2 ? 0.55 : 1.35),
      0.6 - Math.cos((i / 10) * TAU) * (i % 2 ? 0.55 : 1.35),
    ]);
  r.floor(ink(GOLD, 'up'), star, FLOOR + 0.024, { concave: true });
  roundTable(r, 0, 0.6, 0.4, 0.5, { top: '#5a3fa3', foot: GOLD });
  r.lathe(
    ink(GOLD),
    0,
    0.5,
    0.6,
    [
      [0.14, 0],
      [0.08, 0.05, 's'],
      [0.1, 0.09],
    ],
    { seg: 12, m: 'gloss' },
  );
  r.ball(ink('#c9a6ff', 'raw', 1.1), 0, 0.76, 0.6, 0.12, 0.12, 0.12, {
    seg: 12,
    rings: 7,
    m: 'glow:orb',
  });
  r.ball(sheer(ink('#f3eaff'), 0.3), 0, 0.76, 0.6, 0.2, 0.2, 0.2, {
    seg: 14,
    rings: 8,
    m: 'glass',
  });
  r.glow(ink('#c9a6ff', 'raw'), 0, 0.8, 0.9, 0.7, { k: 0.26 });
  cushion(r, 0, 1.75, '#f2c14e');
  r.company(
    'Kadabra',
    'Kadabra',
    2.5,
    1.6,
    -0.7,
    'Kadabra’s spoon turns slowly in the air between you. Its eyes are closed. It is still watching.',
  );
  r.use(
    'Look into the ball',
    0,
    0.6,
    'Ball of glass',
    'In the ball: a small figure in a red cap, looking into a ball.',
    { reach: 1.5, h: 1.3 },
  );
  r.use(
    'Look at the books',
    -3.9,
    north + 0.23,
    'Bookcase',
    '“Bending Spoons for Beginners.” “What Your Abra is Dreaming.” “You Were Going to Pick This One Up.”',
    { h: 2.2 },
  );
  plant(r, -4.4, 3.8, { kind: 'broad', s: 0.9, pot: '#8a68d6' });
  pool(r, 0, 0.6, 2.4, '#e6d9ff', 0.1);
  flicker(r);
  const orb = r.own('glow:orb');
  r.tick((t) => orb.color.setScalar(0.7 + 0.3 * Math.sin(t * 1.5)));
  return done(r, { x: 0, z: -1.5 }, m);
}

/** The Warden's house: boulders, and a stand where his teeth should be. */
export function warden() {
  const r = new Room(),
    wall = { upper: '#f6efdc', dado: '#8fae84', rail: '#5f8a57', base: '#4a6f44', cap: '#f6efdc' },
    m = house(r, wall, { stripes: { col: '#ebe2c6', step: 0.5, width: 0.25, top: 0 } }),
    north = m.north;
  doormat(r, '#5f8a57', { edge: '#f6efdc' });
  // the big map of his zone, photographs, his desk
  picture(r, -1.6, 2.2, 2.4, 1.5, { z: north, frame: WOOD_DARK, paper: '#f6e9c4' }, (put) => {
    [
      ['#8fd86f', -0.55, 0.32],
      ['#c9e08a', 0.55, 0.32],
      ['#7fc8b0', -0.55, -0.32],
      ['#e8c27a', 0.55, -0.32],
    ].forEach(([c, x, y]) =>
      put(
        c,
        roundRect(1.0, 0.56, 0.1, 3, x, y).map((p) => [p[0], p[1]]),
      ),
    );
    put('#59b8f5', arc(-0.5, -0.3, 0.2, 0, TAU, 12, 0.12));
    for (const [x, y] of [
      [-0.8, 0.4],
      [-0.3, 0.25],
      [0.4, 0.42],
      [0.8, 0.22],
      [0.6, -0.42],
    ])
      put('#4fae5f', arc(x, y, 0.08, 0, TAU, 8));
  });
  desk(r, -3.2, north + 0.6, { dex: false });
  bookcase(r, 1.2, north + 0.23, 1.5, 1.95, { wood: WOOD, seed: 3 });
  showcase(
    r,
    0.2,
    -1.3,
    { w: 0.8, d: 0.6, base: 0.9, h: 0.5, col: WOOD_DARK, glow: '#fff0c4' },
    (y) => {
      r.slab(ink('#7a2c4a'), 0.2, y, -1.3, 0.4, 0.07, 0.3, { cr: 0.08, r: 0.03 });
    },
  );
  // the boulders in the east corner, and what lies behind them
  rock(r, 3.0, -2.2, 1.25, '#a39a8c', { seed: 3 });
  rock(r, 3.5, -0.7, 1.15, '#b3a999', { seed: 8 });
  rock(r, 4.3, 0.4, 0.9, '#a39a8c', { seed: 12 });
  pokeball(r, 4.3, 0.17, -2.6, 0.13, { seg: 12, turn: -0.6 });
  r.glow(ink('#fff3c9', 'raw'), 4.3, 0.1, -2.6, 0.6, { face: 'up', k: 0.22 });
  r.solid(4.2, -2.4, 1.3, 2.4);
  rug(r, -1.4, 1.2, 4.0, 2.8, ['#5f8a57', '#a9cf9a', '#f6efdc'], { cr: 0.3 });
  sofa(r, -1.4, 2.3, 2.1, {
    ry: PI,
    seats: 2,
    back: 0.6,
    body: '#f6efdc',
    cushion: '#5f8a57',
    foot: WOOD_DARK,
  });
  roundTable(r, -1.4, 1.0, 0.5, 0.45, { top: WOOD, foot: WOOD_DARK });
  sidePicture(r, -m.hw, -1, 0.6, 2.05, 1.3, 0.9, { frame: WOOD_DARK, paper: '#fff6dc' }, (put) => {
    put('#b9905a', arc(0, -0.05, 0.26, 0, TAU, 14));
    put('#fff6dc', arc(0.06, -0.12, 0.1, 0, TAU, 10));
    for (const s of [-1, 1])
      put('#b9905a', [
        [s * 0.1, 0.16],
        [s * 0.2, 0.4],
        [s * 0.26, 0.12],
      ]);
  });
  plant(r, -4.4, 3.8, { kind: 'palm', s: 1.0, pot: '#8fae84' });
  r.use(
    'Look at the stand',
    0.2,
    -1.3,
    'Velvet stand',
    'A velvet stand under glass, shaped for a set of teeth. Empty. A card: “Lost in the zone. A reward for their return.”',
    { reach: 1.4, h: 1.7 },
  );
  r.use(
    'Look past the boulders',
    3.3,
    -1.4,
    'Boulders',
    'Three boulders, each as big as an armchair. Behind them a Poké Ball glints. It would take real strength to shift them.',
    { reach: 2.0, h: 1.6 },
  );
  r.use(
    'Look at the map',
    -1.6,
    north,
    'Map of the Safari Zone',
    'His own map, with pins where the herds were last seen and one red pin marked: “Teeth?”',
    { reach: 2.0, h: 3.1 },
  );
  pool(r, -0.6, 0.4, 2.6, '#fff3d6', 0.08);
  return done(r, { x: -0.9, z: -1.4 }, m);
}

/** A fishing guru's house. */
export function guru(b) {
  const tint = [...(b?.id || 'guru')].reduce((h, c) => h + c.charCodeAt(0), 0) % 3,
    wall = [
      { upper: '#eef7fb', dado: '#8fc6e0', rail: '#3f8fb8', base: '#2f6f96', cap: '#eef7fb' },
      { upper: '#f3f7ea', dado: '#a9c98f', rail: '#6f9a57', base: '#527a40', cap: '#f3f7ea' },
      { upper: '#fbf3e4', dado: '#e0b88a', rail: '#b9814b', base: '#8f6035', cap: '#fbf3e4' },
    ][tint],
    r = new Room(),
    m = house(r, wall, {
      stripes: {
        col: tint === 0 ? '#dcecf5' : tint === 1 ? '#e3edd3' : '#f2e4c6',
        step: 0.5,
        width: 0.25,
        top: 0,
      },
    }),
    north = m.north;
  doormat(r, wall.rail, { edge: wall.upper });
  // rods in a rack, the catch of his life on a board, a net
  r.box(ink(WOOD_DARK, 'south'), -3.3, 0.9, north + 0.06, 2.0, 0.08, 0.12, { r: 0.02 });
  r.box(ink(WOOD_DARK, 'south'), -3.3, 0, north + 0.14, 2.0, 0.14, 0.28, { r: 0.02 });
  for (let i = 0; i < 5; i++) {
    const x = -4.1 + i * 0.4;
    r.rod(
      ink(['#8a5f3c', '#3d4450', '#b9433f', '#3f8fb8', '#8a5f3c'][i]),
      [x, 0.14, north + 0.16],
      [x, 2.7 - (i % 2) * 0.3, north + 0.08],
      0.018,
      { seg: 5, rt: 0.006 },
    );
    r.cyl(ink('#d5dde4'), x, 0.55, north + 0.2, 0.05, 0.06, {
      rx: PI / 2,
      seg: 8,
      b: 0.01,
      m: 'gloss',
    });
  }
  r.solid(-3.3, north + 0.14, 2.0, 0.3);
  r.box(ink(WOOD, 'south'), 0.2, 1.75, north + 0.03, 2.0, 1.0, 0.06, { r: 0.03 });
  const fx = 0.2,
    fy = 2.25;
  r.wall(ink('#f08a4b', 'south'), arc(fx - 0.1, fy, 0.55, 0, TAU, 20, 0.3), north + 0.064, {
    m: 'gloss',
  });
  r.wall(
    ink('#f08a4b', 'south'),
    [
      [fx + 0.35, fy],
      [fx + 0.8, fy + 0.32],
      [fx + 0.68, fy],
      [fx + 0.8, fy - 0.32],
    ],
    north + 0.064,
    { m: 'gloss', concave: true },
  );
  r.wall(ink('#fff6dc', 'south'), arc(fx - 0.38, fy + 0.06, 0.07, 0, TAU, 10), north + 0.066);
  r.wall(ink(DARK, 'south'), arc(fx - 0.39, fy + 0.06, 0.03, 0, TAU, 8), north + 0.068);
  r.wall(
    ink('#f6c79a', 'south'),
    [
      [fx - 0.2, fy + 0.28],
      [fx + 0.1, fy + 0.5],
      [fx + 0.2, fy + 0.26],
    ],
    north + 0.066,
  );
  r.panel(ink(GOLD, 'south'), fx, 1.9, 0.7, 0.12, north + 0.064, { m: 'gloss' });
  windowN(r, 3.2, 1.95, 1.2, 1.05, { z: north, curtain: wall.dado, bars: 2 });
  // the tank, the tub with to-day's catch, tackle
  r.slab(ink(WOOD_DARK), 3.2, 0, north + 0.4, 1.6, 0.7, 0.6, { cr: 0.05, r: 0.025 });
  const wa = ink('#7fd3ee', 'raw', 1.0),
    wb = ink('#c9f0ff', 'raw', 1.2);
  r.wall(
    wa,
    [
      [2.5, 0.74],
      [3.9, 0.74],
      [3.9, 1.34],
      [2.5, 1.34],
    ],
    north + 0.5,
    { m: 'glow', cols: [wa, wa, wb, wb] },
  );
  [
    ['#f08a4b', 2.8, 1.0],
    ['#ffffff', 3.3, 1.14],
    ['#f08a4b', 3.6, 0.92],
  ].forEach(([c, x, y]) => {
    r.wall(ink(c, 'raw', 1.1), arc(x, y, 0.1, 0, TAU, 10, 0.06), north + 0.502, { m: 'glow' });
    r.wall(
      ink(c, 'raw', 1.1),
      [
        [x + 0.07, y],
        [x + 0.17, y + 0.06],
        [x + 0.17, y - 0.06],
      ],
      north + 0.502,
      { m: 'glow' },
    );
  });
  r.box(sheer(ink('#dff3ff'), 0.22), 3.2, 0.7, north + 0.4, 1.5, 0.7, 0.5, { r: 0, m: 'glass' });
  r.box(ink(STEEL), 3.2, 1.4, north + 0.4, 1.54, 0.04, 0.54, { r: 0.01, m: 'gloss' });
  r.glow(ink('#c9f0ff', 'raw'), 3.2, 1.05, north + 0.75, 0.9, { k: 0.16 });
  r.shadow(3.2, north + 0.42, 1.6, 0.6, { a: 0.28 });
  r.solid(3.2, north + 0.4, 1.6, 0.6);
  r.lathe(
    ink('#b98a5c'),
    2.6,
    0,
    1.5,
    [
      [0, 0.02],
      [0.62, 0.02, 'b'],
      [0.68, 0.06],
      [0.76, 0.42, 'b'],
      [0.73, 0.45],
      [0.66, 0.4],
      [0.62, 0.1],
    ],
    { seg: 20 },
  );
  r.floor(sheer(ink('#59b8f5'), 0.7), arc(2.6, 1.5, 0.66, 0, TAU, 20), 0.34, { m: 'glass' });
  r.blot(2.6, 1.5, 0.8, { a: 0.28 });
  r.solid(2.6, 1.5, 1.4, 1.4);
  r.company(
    'Magikarp',
    'Magikarp',
    2.6,
    1.5,
    0.8,
    'Magikarp goes round the tub, and round, and now and then tries the side to see whether it has changed.',
  );
  r.cast.at(-1).supportY = 0.105; // size staging: lower fins inside the tub, above its inner base
  table(r, -2.4, 0.9, 1.6, 0.9, 0.72, { top: WOOD, leg: WOOD_DARK, cr: 0.1 });
  r.box(ink('#3f8fb8'), -2.7, 0.72, 0.9, 0.5, 0.2, 0.3, { r: 0.03, m: 'gloss' });
  r.box(ink(STEEL), -2.7, 0.92, 0.9, 0.2, 0.03, 0.04, { r: 0.01, m: 'gloss' });
  for (let i = 0; i < 4; i++)
    r.ball(
      ink(['#e8483f', '#f2c14e', '#7fd08a', '#ffffff'][i]),
      -2.15 + i * 0.12,
      0.75,
      0.8 + (i % 2) * 0.16,
      0.035,
      0.03,
      0.035,
      { seg: 6, rings: 4, m: 'gloss' },
    );
  chair(r, -2.4, 1.75, { wood: WOOD_DARK, seat: wall.rail, ry: PI });
  for (const s of [-1, 1]) {
    r.cyl(ink('#5f7a45'), -4.4 + s * 0.14, 0, 2.9, 0.1, 0.42, { seg: 8, b: 0.03 });
    r.box(ink('#5f7a45'), -4.4 + s * 0.14, 0, 3.0, 0.2, 0.1, 0.34, { r: 0.04 });
  }
  r.blot(-4.4, 2.95, 0.3, { a: 0.24 });
  plant(r, 4.4, 3.8, { kind: 'broad', s: 0.9, pot: wall.dado });
  r.use(
    'Look at the rods',
    -3.3,
    north + 0.14,
    'Rods',
    'Five rods, oldest on the left. The oldest is mended with tape in four places and is plainly the favourite.',
    { reach: 1.5, h: 2.9 },
  );
  r.use(
    'Look at the trophy',
    0.2,
    north,
    'The one that did not get away',
    'A Magikarp on a board, painted a prouder orange than any Magikarp has ever been. The plate reads: “Seven pounds. Honestly.”',
    { reach: 1.9, h: 3.0 },
  );
  r.use(
    'Look in the tank',
    3.2,
    north + 0.4,
    'Tank',
    'Two Goldeen and something white go round a plastic castle. The white one keeps the others in order.',
    { reach: 1.5, h: 1.8 },
  );
  r.use(
    'Look at the tackle',
    -2.4,
    0.9,
    'Tackle box',
    'Floats like little Poké Balls, hooks without barbs, and a note: “Be patient. They are.”',
    { reach: 1.5, h: 1.3 },
  );
  pool(r, 0.4, 0.2, 2.6, '#eaf6ff', 0.08);
  return done(r, { x: 0.2, z: -1.3 }, m);
}

// The upper floors of Celadon Mansion: 2 the studio of those who make games, 3 the room on the
// roof, where a Poké Ball waits on the table.
function mansionUpstairs(n) {
  const r = new Room(),
    north = -4.4,
    hw = 6,
    wall = { upper: '#fff4e4', dado: '#a9433f', rail: GOLD, base: '#7a2c2a', cap: '#fff4e4' };
  shell(r, {
    w: hw * 2,
    north,
    h: 4.2,
    dadoH: 1.1,
    wall,
    stripes: { col: '#ffe6c4', step: 0.7, width: 0.35, top: 0.4 },
  });
  planks(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    cols: ['#d9a868', '#cf9a58', '#e0b478'],
    gap: '#9a6c3e',
  });
  stairwell(r, -hw, -4.3, north, -2.0, 4.2, wall, -1, { down: true, to: n - 1 });
  r.stairs('Go downstairs', -5.15, -1.8, n - 1, [5.15, -1.2], { h: 2.6 });
  if (n === 2) {
    stairwell(r, 4.3, hw, north, -2.0, 4.2, wall, 1, { to: 3 });
    r.stairs('Go up to the roof', 5.15, -1.8, 3, [-5.15, -1.2], { h: 2.6 });
    // four desks, a wall of sketches, a shelf of cartridges
    for (const x of [-2.2, 0.6]) {
      desk(r, x, north + 0.75, { dex: false });
      windowN(r, x, 2.6, 1.5, 1.2, { z: north, bars: 2 });
    }
    for (const x of [-1.8, 1.8]) desk(r, x, 1.3, { dex: false });
    for (let i = 0; i < 5; i++)
      picture(
        r,
        2.2 + (i % 3) * 0.72,
        3.0 - Math.floor(i / 3) * 0.8,
        0.6,
        0.7,
        {
          z: north,
          frame: WHITE,
          paper: ['#fff6dc', '#dff0ff', '#ffe4ec', '#e6f6dc', '#fff6dc'][i],
        },
        (put) => {
          put(
            ['#f7d038', '#ffb3c8', '#7fb6ef', '#8fd08a', '#c9a6ff'][i],
            arc(0, -0.05, 0.17, 0, TAU, 12),
          );
          put(DARK, arc(-0.06, 0.0, 0.02, 0, TAU, 6));
          put(DARK, arc(0.06, 0.0, 0.02, 0, TAU, 6));
        },
      );
    bookcase(r, -4.9, 2.6, 1.4, 1.8, { ry: PI / 2, wood: '#b9865a', seed: 21 });
    plant(r, 5.3, 3.9, { kind: 'broad', s: 1.0, pot: WHITE, band: GOLD });
    roundRug(r, 0, 3.3, 1.2, ['#7a2c2a', GOLD, '#b9433f']);
    r.company(
      'Programmer',
      'supernerd',
      -2.2,
      north + 1.55,
      PI,
      'I am the one who taught every Pokémon in Kanto to stand still while you look at it. It took longer than the battles.',
    );
    r.company(
      'Artist',
      'beauty',
      0.6,
      north + 1.55,
      PI,
      'I drew you, you know. The cap took four tries. Pikachu took one: Pikachu knows what it looks like.',
    );
    r.company(
      'Writer',
      'gentleman',
      -1.8,
      2.1,
      0,
      'I write what people say. I am doing it now. …This is a strange job.',
    );
    r.company(
      'Game designer',
      'scientist',
      1.8,
      2.1,
      0,
      'Fill your Pokédex, every page of it, and come back: I have a certificate here with a space for your name. Do not give up at a hundred and fifty.',
    );
    r.use(
      'Look at the sketches',
      2.9,
      north,
      'Sketches',
      'Round ones, pointed ones, one that is mostly tail. Under the yellow one somebody has written: “this one stays out of the ball”.',
      { reach: 1.8, h: 3.4 },
    );
  } else {
    // the room on the roof: sky in the windows, a table, and the ball
    for (const x of [-1.8, 1.8])
      windowN(r, x, 2.5, 2.2, 1.6, {
        z: north,
        bars: 3,
        sky: ['#7fc8ff', '#e3f6ff'],
        curtain: '#fff4e4',
      });
    rug(r, 0, 0.4, 4.4, 3.2, ['#7a2c2a', '#b9433f', GOLD], { cr: 0.5 });
    table(r, 0, 0.2, 1.5, 0.95, 0.72, { top: '#c98d55' });
    r.puck(ink(GOLD), 0, 0.74, 0.2, 0.2, 0.04, { r: 0.015, seg: 14, m: 'gloss' });
    pokeball(r, 0, 0.94, 0.2, 0.18, { seg: 14 });
    r.glow(ink('#fff0c4', 'raw'), 0, 0.98, 0.5, 0.7, { k: 0.22 });
    r.box(ink(WHITE), 0.52, 0.741, 0.36, 0.3, 0.004, 0.2, { r: 0, ry: 0.3 });
    bed(r, 4.7, north + 1.2, { quilt: '#d9a25f' });
    bookcase(r, -3.9, north + 0.24, 1.6, 1.9, { wood: '#b9865a', seed: 31 });
    plant(r, -5.3, 3.8, { kind: 'broad', s: 1.0, pot: WHITE, band: GOLD });
    plant(r, 5.3, 3.8, { kind: 'flower', s: 1.0, pot: WHITE });
    r.use(
      'Look at the Poké Ball',
      0,
      0.2,
      'A Poké Ball',
      'It rocks once when you come near. The note beside it: “Eevee. It could become almost anything. Whoever takes it should not be in a hurry to decide.”',
      { reach: 1.5, h: 1.6 },
    );
    r.use(
      'Look out of the window',
      1.8,
      north,
      'Rooftops',
      'Celadon from the highest room in town. On the roof of the Department Store a girl is drinking lemonade.',
      { reach: 1.7, h: 3.5 },
    );
  }
  return room(r, null, hw, north);
}
