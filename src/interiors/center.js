// The Pokémon Center: the red counter with the healing machine, the PC in the far right corner,
// a lounge on the left, a waiting bench on the right, and the Poké Ball in the floor.
import { Room, PI, TAU, arc, roundRect, sheer } from './kit.js';
import { shell, tiles, ink } from './shell.js';
import { centerGuests } from './people.js';
import { wallShelves } from './mart.js';
import {
  plant,
  sofa,
  roundTable,
  bookcase,
  terminal,
  doormat,
  floorBall,
  wallBall,
  pokeball,
  roundRug,
  windowN,
  picture,
  sidePicture,
  kantoMap,
  pool,
  potion,
  WHITE,
} from './props.js';

const RED = '#e8483f',
  DEEP = '#c4342f',
  STEEL = '#eef1f4';

function counter(r, z) {
  r.prism(ink(DEEP), roundRect(6.28, 0.83, 0.37, 5, 0, z), 0, 0.1, { r: 0 });
  r.prism(ink(RED), roundRect(6.4, 0.95, 0.43, 5, 0, z), 0.08, 0.86, { r: 0, m: 'gloss' });
  r.prism(ink(WHITE), roundRect(6.43, 0.98, 0.445, 5, 0, z), 0.58, 0.1, { r: 0.004 });
  r.prism(ink(WHITE), roundRect(6.58, 1.12, 0.52, 5, 0, z), 0.93, 0.08, {
    r: 0.03,
    bottom: true,
    m: 'gloss',
  });
  wallBall(r, 0, 0.5, z + 0.495, 0.27);
  r.shadow(0, z, 6.5, 1.0, { a: 0.34 });
}
// The machine that restores a team: six cradles under a glass hood, a monitor and status lamps.
function healer(r, x, y, z) {
  const body = ink(STEEL);
  r.slab(body, x, y, z, 1.56, 0.2, 0.68, { cr: 0.12, r: 0.04, m: 'gloss' });
  r.slab(ink(RED), x, y + 0.03, z, 1.575, 0.05, 0.695, { cr: 0.125, r: 0.004, m: 'gloss' });
  const tx = x + 0.2;
  r.slab(ink('#5b6680'), tx, y + 0.2, z, 1.04, 0.025, 0.52, { cr: 0.1, r: 0.01 });
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const sx = tx + (i - 1) * 0.31,
        sz = z + (j - 0.5) * 0.23;
      r.floor(ink('#8ff4ff', 'raw', 1.6), arc(sx, sz, 0.105, 0, TAU, 14), y + 0.227, {
        m: 'glow:pulse',
      });
      r.floor(ink('#39415a', 'up'), arc(sx, sz, 0.078, 0, TAU, 14), y + 0.229);
      if ((i + j) % 2 === 0) pokeball(r, sx, y + 0.3, sz, 0.082, { seg: 10 });
    }
  const hood = [];
  for (let i = 0; i <= 5; i++)
    hood.push([Math.cos((i / 5) * (PI / 2)), Math.sin((i / 5) * (PI / 2)), 's']);
  hood[5][0] = 0;
  r.lathe(sheer(ink('#d6f1ff'), 0.24), tx, y + 0.225, z, hood, {
    sx: 0.56,
    sy: 0.3,
    sz: 0.3,
    seg: 18,
    m: 'glass',
  });
  // monitor on a stalk, with the heartbeat of the team
  const mx = x - 0.56,
    mz = z - 0.1;
  r.cyl(body, mx, y + 0.18, mz, 0.035, 0.2, { seg: 8, b: 0, m: 'gloss' });
  r.slab(body, mx, y + 0.34, mz, 0.4, 0.32, 0.1, { cr: 0.04, r: 0.03, m: 'gloss' });
  const g0 = ink('#3ddc97', 'raw', 1.2),
    g1 = ink('#a8ffd2', 'raw', 1.5);
  r.wall(
    g0,
    [
      [mx - 0.16, y + 0.39],
      [mx + 0.16, y + 0.39],
      [mx + 0.16, y + 0.61],
      [mx - 0.16, y + 0.61],
    ],
    mz + 0.052,
    { m: 'glow', cols: [g0, g0, g1, g1] },
  );
  const beat = [-0.13, 0, -0.06, 0, -0.03, 0.06, 0.01, -0.07, 0.045, 0.03, 0.07, 0, 0.13, 0],
    white = ink('#ffffff', 'raw', 1.8);
  for (let i = 0; i < beat.length - 2; i += 2) {
    const ax = mx + beat[i],
      ay = y + 0.5 + beat[i + 1],
      bx = mx + beat[i + 2],
      by = y + 0.5 + beat[i + 3],
      l = Math.hypot(bx - ax, by - ay),
      nx = (-(by - ay) / l) * 0.011,
      ny = ((bx - ax) / l) * 0.011;
    r.wall(
      white,
      [
        [ax - nx, ay - ny],
        [bx - nx, by - ny],
        [bx + nx, by + ny],
        [ax + nx, ay + ny],
      ],
      mz + 0.054,
      { m: 'glow:pulse' },
    );
  }
  ['#5dff9b', '#ffe066', '#6ecbff'].forEach((c, i) =>
    r.wall(ink(c, 'raw', 1.6), arc(x - 0.62 + i * 0.11, y + 0.125, 0.03, 0, TAU, 10), z + 0.345, {
      m: 'glow:pulse',
    }),
  );
}
function backUnit(r, north) {
  const z = north + 0.29,
    front = north + 0.55;
  r.slab(ink('#f6efe2'), 0, 0, z, 6.7, 0.92, 0.52, { cr: 0.05, r: 0.02 });
  r.slab(ink(RED), 0, 0.92, z, 6.76, 0.06, 0.58, { cr: 0.06, r: 0.02, bottom: true, m: 'gloss' });
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.81;
    r.panel(ink('#fffaf0', 'south'), x, 0.5, 0.72, 0.7, front + 0.002);
    r.ball(ink(RED), x + (i % 2 ? -0.27 : 0.27), 0.5, front + 0.012, 0.03, 0.03, 0.02, {
      seg: 6,
      rings: 4,
      m: 'gloss',
    });
  }
  // on top: medicine, folded towels, and an egg in a basket
  const y = 0.985;
  ['#a98cf0', '#a98cf0', '#ff9fb8', '#ffd45c', '#7fd8a0'].forEach((c, i) =>
    potion(r, -2.9 + i * 0.2, y, z - 0.02, c),
  );
  for (let i = 0; i < 3; i++)
    r.slab(ink(i % 2 ? '#ffd9d2' : WHITE), -1.45, y + i * 0.07, z, 0.44, 0.07, 0.34, {
      cr: 0.04,
      r: 0.02,
      seg: 2,
    });
  r.lathe(
    ink('#d9a25f'),
    2.35,
    y,
    z,
    [
      [0, 0],
      [0.16, 0, 'b'],
      [0.2, 0.03],
      [0.24, 0.16, 'b'],
      [0.22, 0.18],
      [0.19, 0.14],
    ],
    { seg: 14 },
  );
  r.ball(ink('#ffe9ee'), 2.35, y + 0.25, z, 0.14, 0.18, 0.14, { seg: 12, rings: 7, m: 'gloss' });
  r.box(ink(STEEL), 1.3, y, z, 0.5, 0.36, 0.3, { r: 0.04, m: 'gloss' });
  for (let i = 0; i < 3; i++)
    r.panel(ink('#c6ccd6', 'south'), 1.3, y + 0.07 + i * 0.105, 0.42, 0.085, z + 0.152);
  r.wall(
    ink(RED, 'south'),
    [
      [1.25, y + 0.3],
      [1.35, y + 0.3],
      [1.35, y + 0.32],
      [1.25, y + 0.32],
    ],
    z + 0.153,
  );
}
function noticeBoard(r, x, z0, z1, y0, y1) {
  r.box(
    ink('#c58a52', 'west'),
    x + 0.02,
    y0 - 0.06,
    (z0 + z1) / 2,
    0.05,
    y1 - y0 + 0.12,
    z1 - z0 + 0.12,
    { r: 0.015 },
  );
  r.side(
    ink('#e2b98a', 'west'),
    [
      [z0, y0],
      [z1, y0],
      [z1, y1],
      [z0, y1],
    ],
    x + 0.047,
    1,
  );
  const notes = ['#fffaf0', '#ffe27a', '#ffb3c0', '#aee3ff', '#fffaf0', '#c8f0b8'];
  for (let i = 0; i < 6; i++) {
    const zc = z0 + 0.3 + (i % 3) * ((z1 - z0 - 0.6) / 2),
      yc = y0 + 0.3 + Math.floor(i / 3) * (y1 - y0 - 0.6),
      w = 0.3 + (i % 2) * 0.08,
      h = 0.4 - (i % 3) * 0.05;
    r.side(
      ink(notes[i], 'west'),
      [
        [zc - w / 2, yc - h / 2],
        [zc + w / 2, yc - h / 2],
        [zc + w / 2, yc + h / 2],
        [zc - w / 2, yc + h / 2],
      ],
      x + 0.049,
      1,
    );
    r.side(ink(RED, 'west'), arc(zc, yc + h / 2 - 0.05, 0.025, 0, TAU, 8), x + 0.051, 1);
  }
}

/** The room of every Pokémon Center. */
export function center(b) {
  const r = new Room(),
    north = -4.6,
    hw = 7,
    shop = b?.id === 'league-center'; // the League's Center has a shop counter as well
  shell(r, {
    w: hw * 2,
    north,
    h: 4.8,
    dadoH: 1.0,
    wall: { upper: '#fff6e6', dado: '#fbbfb1', rail: RED, base: DEEP, cap: '#fff6e6' },
    stripes: { col: '#ffecd2', step: 1.0, width: 0.5, top: 0.8 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#fbe7c3', '#f7d9ab'],
    grout: '#eccb9a',
  });
  floorBall(r, 0, 1.15, 2.1, {
    top: '#f39c8b',
    bottom: '#fff8ea',
    line: '#e2b888',
    button: '#fff8ea',
  });
  doormat(r, RED);
  // a red line high on the walls
  r.box(ink(RED, 'south'), 0, 4.02, north + 0.012, hw * 2, 0.1, 0.024, { r: 0 });
  for (const s of [-1, 1])
    r.box(ink(RED, s < 0 ? 'west' : 'east'), s * (hw - 0.012), 4.02, 1, 0.024, 0.1, 11.2, { r: 0 });

  counter(r, -2.45);
  healer(r, -1.95, 1.01, -2.47);
  // the bell, a tray of leaflets and a flower on the counter
  r.lathe(
    ink('#f2c14e'),
    1.25,
    1.01,
    -2.3,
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
  r.ball(ink('#f2c14e'), 1.25, 1.1, -2.3, 0.016, 0.016, 0.016, { seg: 6, rings: 4, m: 'gloss' });
  r.slab(ink('#d7dde6'), 2.25, 1.01, -2.45, 0.62, 0.035, 0.42, { cr: 0.05, r: 0.012, m: 'gloss' });
  for (let i = 0; i < 3; i++) pokeball(r, 2.07 + i * 0.18, 1.115, -2.45, 0.075, { seg: 10 });
  r.at(2.9, 1.01, -2.45, 0, () => plant(r, 0, 0, { kind: 'flower', s: 0.36, solid: false }));

  backUnit(r, north);
  // the sign of the Centers, high behind the nurse
  r.cyl(ink(WHITE, 'south'), 0, 3.0, north, 0.95, 0.09, {
    rx: PI / 2,
    seg: 40,
    b: 0.03,
    m: 'gloss',
  });
  wallBall(r, 0, 3.0, north + 0.094, 0.82, { m: 'gloss' });
  r.glow(ink('#fff0cf', 'raw'), 0, 3.0, north + 0.02, 2.3, { k: 0.2 });
  for (const s of [-1, 1]) windowN(r, s * 2.75, 2.85, 1.25, 1.55, { z: north, bars: 2 });
  picture(r, -4.55, 2.55, 0.95, 1.25, { z: north, frame: WHITE, paper: '#ffe9e4' }, (put) => {
    put(RED, [
      [-0.07, -0.3],
      [0.07, -0.3],
      [0.07, 0.3],
      [-0.07, 0.3],
    ]);
    put(RED, [
      [-0.3, -0.07],
      [0.3, -0.07],
      [0.3, 0.07],
      [-0.3, 0.07],
    ]);
  });
  picture(r, 3.95, 2.55, 0.95, 1.25, { z: north, frame: WHITE, paper: '#e6f4ff' }, (put) => {
    put('#3f8fd6', arc(0, 0.12, 0.3, 0, PI, 14));
    put('#f2b83a', arc(0, -0.2, 0.2, 0, TAU, 14));
  });

  bookcase(r, -5.6, north + 0.23, 1.7, 1.95, { wood: '#f3ece0', back: '#e5584d', kick: '#d9cdbb' });
  terminal(r, 5.45, north + 0.36);
  plant(r, -6.4, -2.9, { kind: 'palm', s: 1.1 });
  plant(r, 6.4, -2.9, { kind: 'broad', s: 1.05 });
  plant(r, -6.35, 3.6, { kind: 'broad', s: 0.95, seed: 4 });
  plant(r, 6.35, 3.6, { kind: 'broad', s: 0.95, seed: 9 });

  // the lounge on the left
  roundRug(r, -4.55, 1.3, 1.75, ['#ef8f7f', '#fff3dd', '#f7b7a6'], { radii: [0.86, 0.5] });
  roundTable(r, -4.55, 1.3, 0.55, 0.46);
  r.at(-4.55, 0.46, 1.3, 0, () =>
    plant(r, 0, 0, { kind: 'flower', s: 0.4, solid: false, bloom: ['#ffd45c', '#ffffff'] }),
  );
  sofa(r, -6.42, 1.3, 2.4, { ry: PI / 2, seats: 3 });
  sofa(r, -4.55, -0.35, 2.2, { seats: 2 });
  noticeBoard(r, -hw, -1.2, 0.9, 1.55, 2.75);
  if (shop) {
    // the League's shop along the east wall: a blue counter, shelves behind the clerk
    const cx = 5.55,
      cz = 1.0;
    r.prism(ink('#2467b8'), roundRect(0.78, 3.3, 0.3, 4, cx, cz), 0, 0.1, { r: 0 });
    r.prism(ink('#3b8de0'), roundRect(0.86, 3.4, 0.34, 5, cx, cz), 0.08, 0.86, {
      r: 0,
      m: 'gloss',
    });
    r.prism(ink(WHITE), roundRect(0.89, 3.43, 0.355, 5, cx, cz), 0.58, 0.1, { r: 0.004 });
    r.prism(ink(WHITE), roundRect(1.0, 3.54, 0.4, 5, cx, cz), 0.93, 0.08, {
      r: 0.03,
      bottom: true,
      m: 'gloss',
    });
    [0, 1, 2].forEach((i) =>
      pokeball(r, cx, 1.105, cz - 1.1 + i * 0.26, 0.09, {
        seg: 10,
        top: ['#e8483f', '#3f8fd6', '#f2c230'][i],
        turn: -PI / 2,
      }),
    );
    ['#a98cf0', '#ff9a4a', '#ffd84a'].forEach((c, i) => potion(r, cx, 1.01, cz + 0.6 + i * 0.2, c));
    wallShelves(r, 6.75, cz, 3.2, 2.0, 61, { ry: -PI / 2 });
    r.shadow(cx, cz, 0.9, 3.4, { a: 0.32 });
    r.solid(6.03, cz, 1.95, 3.74);
    r.company(
      'Clerk',
      'clerk',
      6.25,
      cz,
      -PI / 2,
      'The last shop before the League, and sold out since the last challenger came through. Stock up in Viridian before you climb. One thing is free: Lorelei’s ice cracks under a good spark.',
    );
  } else {
    // the waiting bench on the right, under the Town Map
    sofa(r, 6.42, 1.0, 2.6, { ry: -PI / 2, seats: 3 });
    roundTable(r, 6.3, -1.05, 0.34, 0.6, { top: WHITE });
    r.at(6.3, 0.6, -1.05, 0, () => plant(r, 0, 0, { kind: 'flower', s: 0.4, solid: false }));
    sidePicture(r, hw, 1, 0, 2.35, 2.1, 1.8, { frame: '#c58a52' }, (put) =>
      kantoMap(put, 2.0, 1.7),
    );
    r.use(
      'Look at the Town Map',
      6.9,
      0,
      'Town Map',
      'Kanto, from Pallet in the south to the plateau in the north-west. A red square marks every town.',
      { reach: 1.9, h: 3.4 },
    );
  }

  pool(r, 0, -0.6, 3.2, '#fff2d2', 0.09, 2.0);
  pool(r, -4.55, 1.3, 2.3, '#fff2d2', 0.07);
  // company and things to use. Chansey stands at the end of the counter: behind it, only the
  // top of her head would show.
  r.company(
    'Chansey',
    'Chansey',
    3.95,
    -2.75,
    -0.5,
    'Chansey waits at the end of the counter with an egg-shaped smile, ready to carry the next tray of Poké Balls to the machine.',
  );
  r.use('Use the PC', 5.45, north + 0.36, 'Pokémon Storage System', null, {
    action: 'storage',
    h: 2.0,
  });
  r.use(
    'Look at the healing machine',
    -1.95,
    -2.47,
    'Healing machine',
    'Six cradles under glass. The lamps pulse while a team rests; the little tune at the end has not changed in years.',
    { h: 1.9 },
  );
  r.use(
    'Read the notice board',
    -6.9,
    -0.4,
    'Notice board',
    '“Lost: one Slowpoke. Answers to anything, eventually.” — “Trainers: your team is healed free of charge, as often as you need.”',
    { reach: 1.9, h: 3.0 },
  );
  r.use(
    'Look at the magazines',
    -5.6,
    north + 0.23,
    'Bookcase',
    'Magazines for waiting trainers. This month: “Is your Pikachu getting enough walks?”',
    { h: 2.2 },
  );
  const pulse = r.own('glow:pulse');
  r.tick((t) => pulse.color.setScalar(0.72 + 0.28 * Math.sin(t * 2.6)));
  return {
    obj: r.build(),
    npc: { x: 0, z: -3.45 },
    solids: [{ x: 0, z: -3.25, w: 6.62, d: 2.7 }, ...r.solids],
    guests: (b) => centerGuests(b.town, shop),
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.45, maxZ: 5.28 },
  };
}
