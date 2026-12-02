// Sloppymon Tower in Lavender: rows of graves either side of a carpet, mist over the floor, a
// window of coloured glass above the memorial, candles, and the stairs up in the corner.
import { fireVolume } from './plume.js';
import { Room, PI, TAU, arc, ring, dice } from './kit.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { doormat, pokeball } from './props.js';
import { masonry } from './gymkit.js';
import { stairwell } from './homes.js';
import { fighters } from './trainers.js';

const STONE = '#bdb6d2',
  DEEP = '#54428a',
  VIOLET = '#8f79c9',
  GOLD = '#e8c56a';
const WALL = { upper: '#d3c8ea', dado: '#a08cca', rail: '#6f5aa3', base: DEEP, cap: '#d3c8ea' };

// A headstone with a rounded top on a base; some have flowers or a candle left at them.
export function grave(r, x, z, i) {
  const k = dye('granite', i % 3 ? STONE : '#bdb7c7'),
    w = 0.62,
    h = 0.78 + (i % 3) * 0.08;
  r.slab(dye('granite', '#918b9b'), x, 0, z, 0.9, 0.14, 0.52, { cr: 0.06, r: 0.03 });
  r.box(k, x, 0.12, z, w, h - w / 2, 0.2, { r: 0.03 });
  r.cyl(k, x, 0.12 + h - w / 2, z - 0.1, w / 2, 0.2, { rx: PI / 2, seg: 16, b: 0.03 });
  // the mark of a ball, cut in the stone
  r.wall(ink('#948cb0', 'south'), arc(x, 0.12 + h - w / 2, 0.14, 0, TAU, 14), z + 0.102);
  r.wall(k, arc(x, 0.12 + h - w / 2, 0.105, 0, TAU, 14), z + 0.104);
  r.wall(
    ink('#948cb0', 'south'),
    [
      [x - 0.14, 0.105 + h - w / 2],
      [x + 0.14, 0.105 + h - w / 2],
      [x + 0.14, 0.135 + h - w / 2],
      [x - 0.14, 0.135 + h - w / 2],
    ],
    z + 0.106,
  );
  for (let j = 0; j < 2; j++)
    r.wall(
      ink('#948cb0', 'south'),
      [
        [x - 0.18, 0.34 + j * 0.09],
        [x + 0.18 - j * 0.1, 0.34 + j * 0.09],
        [x + 0.18 - j * 0.1, 0.365 + j * 0.09],
        [x - 0.18, 0.365 + j * 0.09],
      ],
      z + 0.102,
    );
  if (i % 3 === 0) {
    // flowers
    for (let j = 0; j < 4; j++) {
      r.rod(
        ink('#5f9a6a'),
        [x - 0.22, 0.14, z + 0.32],
        [x - 0.3 + j * 0.06, 0.34, z + 0.36],
        0.01,
        { seg: 4, cap: false },
      );
      r.ball(
        dye('petal', ['#ede6d7', '#cd8d9f', '#d3b75a', '#b5a7c6'][j]),
        x - 0.3 + j * 0.06,
        0.36,
        z + 0.36,
        0.05,
        0.04,
        0.05,
        { seg: 6, rings: 4 },
      );
    }
  } else if (i % 3 === 1) {
    r.cyl(ink('#fffaf0'), x + 0.26, 0.14, z + 0.34, 0.035, 0.14, { seg: 6, b: 0 });
    r.lathe(
      ink('#ffd98a', 'raw', 1.8),
      x + 0.26,
      0.28,
      z + 0.34,
      [
        [0, 0],
        [0.028, 0.03, 's'],
        [0.018, 0.07, 's'],
        [0, 0.11],
      ],
      { seg: 8, m: 'glow', stock: 'flame' },
    );
    r.glow(ink('#ffc46b', 'raw'), x + 0.26, 0.34, z + 0.4, 0.42, { k: 0.3, m: 'halo:flame' });
  }
  r.shadow(x, z, 0.9, 0.52, { a: 0.3 });
  r.solid(x, z, 0.9, 0.52);
}
// A bank of mist: soft pale blots that hang over the floor.
function mist(r, layer, seed, n) {
  const rnd = dice(seed);
  for (let i = 0; i < n; i++) {
    const x = -6.2 + rnd() * 12.4,
      z = -4.4 + rnd() * 8.6,
      y = 0.16 + rnd() * 0.5,
      rx = 1.3 + rnd() * 1.5,
      rz = 0.5 + rnd() * 0.6,
      a = 0.1 + rnd() * 0.1,
      k = [0.86, 0.82, 1.0];
    r.bands(
      layer,
      [ring(rx, 16, x, z, rz), ring(rx * 0.45, 16, x, z, rz * 0.45)],
      [
        [...k, 0],
        [...k, a],
      ],
      (u, v) => [u, y, v],
      [0, 1, 0],
    );
  }
}
// A purple flame in a bowl on the far wall.
export function wisp(r, x, y, z, o = {}) {
  const type = o.thermal || 3;
  r.lathe(
    ink('#54428a'),
    x,
    y,
    z + 0.22,
    [
      [0.03, -0.28],
      [0.05, -0.05, 's'],
      [0.16, 0.02, 's'],
      [0.2, 0.12],
    ],
    { seg: 10 },
  );
  r.box(ink('#54428a'), x, y - 0.2, z + 0.1, 0.06, 0.06, 0.24, { r: 0.015 });
  r.puck(dye('brushed', '#49424e'), x, y + 0.089, z + 0.22, 0.15, 0.03, { seg: 16, r: 0.004 });
  fireVolume(r, x, y + 0.115, z + 0.22, 0.18, 0.63, type, 'glow:wisp');
  r.glow(ink('#a47cff', 'raw'), x, y + 0.3, z + 0.1, 1.4, { k: 0.3, m: 'halo:flame' });
}

/** Sloppymon Tower. */
export function tower() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, { w: hw * 2, north, h: 5.2, dadoH: 1.2, wall: WALL });
  masonry(r, hw, north, 6.6, 1.29, 5.2, { col: '#bfb2dd', h: 0.65, w: 1.5 });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#d9cfea', '#cabfe0'],
    grout: '#a898cf',
  });
  // the carpet up the middle
  r.rect(ink(GOLD, 'up'), 0, -0.2, 2.3, 8.4, FLOOR + 0.003);
  r.rect(ink('#6a4fb0', 'up'), 0, -0.2, 2.06, 8.4, FLOOR + 0.0045);
  for (let i = 0; i < 7; i++)
    r.floor(
      ink('#8f79c9', 'up'),
      [
        [0, -3.9 + i * 1.2],
        [0.42, -3.48 + i * 1.2],
        [0, -3.06 + i * 1.2],
        [-0.42, -3.48 + i * 1.2],
      ],
      FLOOR + 0.006,
    );
  doormat(r, '#6a4fb0', { edge: '#efe6ff' });

  // the graves, three rows each side
  let n = 0;
  for (const z of [2.5, 0.6, -1.3])
    for (const x of [-5.6, -4.1, -2.6, 2.6, 4.1, 5.6]) grave(r, x, z, n++);

  // the memorial at the far end: a great stone on steps, offerings, candles
  r.slab(ink('#9d95b8'), 0, 0, north + 0.75, 3.6, 0.16, 1.5, { cr: 0.1, r: 0.03 });
  r.slab(ink('#b0a8c8'), 0, 0.16, north + 0.6, 3.0, 0.16, 1.2, { cr: 0.1, r: 0.03 });
  r.slab(ink('#cbc5dc'), 0, 0.32, north + 0.45, 1.5, 1.5, 0.5, { cr: 0.08, r: 0.05 });
  r.cyl(ink('#cbc5dc'), 0, 1.82, north + 0.2, 0.75, 0.5, { rx: PI / 2, seg: 24, b: 0.05 });
  r.wall(ink(GOLD, 'south'), arc(0, 1.82, 0.42, 0, TAU, 24), north + 0.704, { m: 'gloss' });
  r.wall(ink('#cbc5dc', 'south'), arc(0, 1.82, 0.34, 0, TAU, 24), north + 0.706);
  r.wall(
    ink(GOLD, 'south'),
    [
      [-0.42, 1.8],
      [0.42, 1.8],
      [0.42, 1.84],
      [-0.42, 1.84],
    ],
    north + 0.708,
    { m: 'gloss' },
  );
  r.wall(ink(GOLD, 'south'), arc(0, 1.82, 0.11, 0, TAU, 14), north + 0.71, { m: 'gloss' });
  for (let j = 0; j < 3; j++)
    r.wall(
      ink('#948cb0', 'south'),
      [
        [-0.45, 0.6 + j * 0.16],
        [0.45 - j * 0.15, 0.6 + j * 0.16],
        [0.45 - j * 0.15, 0.64 + j * 0.16],
        [-0.45, 0.64 + j * 0.16],
      ],
      north + 0.702,
    );
  for (const s of [-1, 1]) {
    r.cyl(ink(GOLD), s * 1.15, 0.32, north + 0.7, 0.1, 0.04, { seg: 10, b: 0.01, m: 'gloss' });
    r.cyl(ink('#fffaf0'), s * 1.15, 0.36, north + 0.7, 0.045, 0.3, { seg: 6, b: 0 });
    r.lathe(
      ink('#ffd98a', 'raw', 1.8),
      s * 1.15,
      0.66,
      north + 0.7,
      [
        [0, 0],
        [0.035, 0.03, 's'],
        [0.025, 0.08, 's'],
        [0, 0.14],
      ],
      { seg: 6, m: 'glow' },
    );
    r.glow(ink('#ffc46b', 'raw'), s * 1.15, 0.74, north + 0.76, 0.6, { k: 0.3, m: 'halo:flame' });
    for (let j = 0; j < 5; j++) {
      r.rod(
        ink('#5f9a6a'),
        [s * 0.55, 0.32, north + 0.95],
        [s * (0.4 + j * 0.07), 0.56, north + 1.0],
        0.012,
        { seg: 4, cap: false },
      );
      r.ball(
        ink(['#ffffff', '#ff9fc4', '#ffe27a', '#d9c2ff', '#ffffff'][j]),
        s * (0.4 + j * 0.07),
        0.58,
        north + 1.0,
        0.06,
        0.05,
        0.06,
        { seg: 6, rings: 4 },
      );
    }
  }
  pokeball(r, 0, 0.42, north + 1.02, 0.1, { seg: 12 });
  r.shadow(0, north + 0.8, 3.6, 1.5, { a: 0.3 });
  r.solid(0, north + 0.75, 3.6, 1.5);

  // the window of coloured glass above it, and the light it throws
  const wx = 0,
    wy = 2.9,
    glass = [
      ['#b56fff', -0.62, 0.0],
      ['#5fa8ff', -0.21, 0.0],
      ['#ff8fd0', 0.21, 0.0],
      ['#ffd45c', 0.62, 0.0],
    ];
  r.box(ink('#54428a', 'south'), wx, wy, north + 0.03, 1.9, 1.5, 0.06, { r: 0.02 });
  r.cyl(ink('#54428a', 'south'), wx, wy + 1.5, north, 0.95, 0.06, { rx: PI / 2, seg: 28, b: 0.02 });
  glass.forEach(([c, dx], i) => {
    r.panel(ink(c, 'raw', 1.3), wx + dx, wy + 0.72, 0.36, 1.36, north + 0.064, { m: 'glow' });
    r.wall(
      ink(glass[(i + 2) % 4][0], 'raw', 1.3),
      arc(wx, wy + 1.5, 0.86, PI - (i + 1) * (PI / 4), PI - i * (PI / 4), 6).concat([
        [wx, wy + 1.5],
      ]),
      north + 0.064,
      { m: 'glow' },
    );
  });
  r.wall(ink('#fff6d8', 'raw', 1.7), arc(wx, wy + 1.5, 0.34, 0, TAU, 20), north + 0.066, {
    m: 'glow',
  });
  r.wall(ink('#54428a', 'south'), arc(wx, wy + 1.5, 0.36, 0, TAU, 20), north + 0.065);
  r.glow(ink('#c9a6ff', 'raw'), wx, wy + 1.0, north + 0.2, 2.6, { k: 0.24 });
  r.glow(ink('#c9a6ff', 'raw'), 0, FLOOR + 0.06, -2.4, 2.4, { face: 'up', k: 0.2, rz: 1.5 });
  // the shaft of light from the window to the floor
  const top = [0.6, 0.4, 1.0].map((v) => v * 0.2),
    low = [0, 0, 0];
  r.put(
    'halo',
    [-0.9, 4.3, north + 0.2, 0.9, 4.3, north + 0.2, 1.9, 0.1, -1.6, -1.9, 0.1, -1.6],
    [0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1],
    [...top, ...top, ...low, ...low],
    [0, 1, 2, 0, 2, 3],
  );

  for (const x of [-5.4, -2.9, 2.9]) wisp(r, x, 2.9, north);
  stairwell(r, 5.2, hw, north, -2.9, 5.2, WALL, 1, { to: 2 });
  // urns in the corners
  for (const [x, z] of [
    [-6.3, -4.5],
    [-6.3, 4.2],
    [6.3, 4.2],
  ]) {
    r.lathe(
      ink('#8f79c9'),
      x,
      0,
      z,
      [
        [0, 0],
        [0.2, 0, 'b'],
        [0.24, 0.04],
        [0.34, 0.5, 's'],
        [0.2, 0.86, 's'],
        [0.24, 0.96],
      ],
      { seg: 14, m: 'gloss' },
    );
    for (let i = 0; i < 6; i++)
      r.ball(
        ink(i % 2 ? '#ffffff' : '#d9c2ff'),
        x + Math.sin(i * 1.05) * 0.14,
        1.06 + (i % 3) * 0.06,
        z + Math.cos(i * 1.05) * 0.14,
        0.09,
        0.07,
        0.09,
        { seg: 6, rings: 4 },
      );
    r.blot(x, z, 0.36, { a: 0.3 });
    r.solid(x, z, 0.6, 0.6);
  }

  mist(r, 'shade:mistA', 5, 9);
  mist(r, 'shade:mistB', 12, 8);
  const flame = r.own('halo:flame');
  r.own('shade:mistA');
  r.own('shade:mistB');
  r.own('glow:wisp');
  r.tick((t, parts) => {
    parts['shade:mistA'].position.x = Math.sin(t * 0.11) * 1.4;
    parts['shade:mistB'].position.x = Math.cos(t * 0.09) * -1.2;
    parts['shade:mistA'].updateMatrix();
    parts['shade:mistB'].updateMatrix();
    const f = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.7);
    flame.opacity = f;
    parts['glow:wisp'].scale.set(1, 0.94 + 0.08 * f, 1);
    parts['glow:wisp'].position.y = 2.98 * (1 - (0.94 + 0.08 * f));
    parts['glow:wisp'].updateMatrix();
  });
  // company and things to use
  r.company(
    'Channeler',
    'channeler',
    -4.6,
    -3.2,
    0.6,
    'Kyaaah! …Oh. A living one. Forgive me. The mist plays tricks.',
  );
  r.company(
    'Gastly',
    'Gastly',
    -3.35,
    -0.35,
    0.4,
    'Gastly hangs in the mist like a held breath. When you step closer it is somewhere else.',
  );
  r.company(
    'Cubone',
    'Cubone',
    1.75,
    -3.15,
    PI,
    'Cubone stands before the great stone and does not look round. Its club is held in both hands.',
  );
  r.use(
    'Read the stone',
    -2.6,
    2.5,
    'Gravestone',
    'Here rests a Raticate that crossed the sea in a trainer’s arms. “Faster than the ferry.”',
    { reach: 1.2, h: 1.6 },
  );
  r.use(
    'Read the stone',
    2.6,
    0.6,
    'Gravestone',
    'A small stone for a Pidgey. Someone leaves a fresh feather here every week.',
    { reach: 1.2, h: 1.6 },
  );
  r.use(
    'Read the stone',
    -4.1,
    -1.3,
    'Gravestone',
    'For Growlithe, who waited at the gate each evening. “Good dog.”',
    { reach: 1.2, h: 1.6 },
  );
  r.use('Read the stone', 4.1, 2.5, 'Gravestone', 'The name has worn away. The flowers are new.', {
    reach: 1.2,
    h: 1.6,
  });
  r.use(
    'Read the stone',
    5.6,
    0.6,
    'Gravestone',
    'For a Marowak, guardian of this hill. “She never ran.”',
    { reach: 1.2, h: 1.6 },
  );
  r.use(
    'Read the memorial',
    0.9,
    -3.8,
    'Memorial',
    'In memory of every Sloppymon that walked beside us. — The people of Lavender Town.',
    { h: 2.8 },
  );
  r.stairs('Go upstairs', 6.1, -2.7, 2, [-6.1, -2.0], { h: 2.6 });

  return {
    obj: r.build(),
    npc: { x: 0, z: -2.6 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}

// The great grave on the top floor: Marowak's, with her bone laid across it.
function memorial(r, x, z) {
  r.slab(ink('#9d95b8'), x, 0, z, 2.2, 0.2, 1.3, { cr: 0.1, r: 0.04 });
  r.slab(ink('#cbc5dc'), x, 0.18, z, 1.8, 0.18, 1.0, { cr: 0.1, r: 0.04 });
  r.box(ink(STONE), x, 0.34, z - 0.1, 1.0, 1.25, 0.3, { r: 0.05 });
  r.cyl(ink(STONE), x, 1.59, z - 0.25, 0.5, 0.3, { rx: PI / 2, seg: 18, b: 0.04 });
  r.wall(ink('#948cb0', 'south'), arc(x, 1.55, 0.24, 0, TAU, 16), z + 0.052);
  r.wall(ink(STONE, 'south'), arc(x, 1.55, 0.18, 0, TAU, 16), z + 0.054);
  r.rod(ink('#f4efe2'), [x - 0.55, 0.42, z + 0.34], [x + 0.55, 0.42, z + 0.34], 0.05, { seg: 6 });
  for (const s of [-1, 1])
    for (const dz of [-0.05, 0.05])
      r.ball(ink('#f4efe2'), x + s * 0.58, 0.42, z + 0.34 + dz, 0.08, 0.08, 0.08, {
        seg: 6,
        rings: 4,
      });
  for (let j = 0; j < 5; j++)
    r.ball(
      ink(['#ffffff', '#ff9fc4', '#ffe27a', '#d9c2ff', '#ffffff'][j]),
      x - 0.7 + j * 0.35,
      0.42,
      z + 0.52,
      0.07,
      0.055,
      0.07,
      { seg: 6, rings: 4 },
    );
  r.shadow(x, z, 2.2, 1.3, { a: 0.32 });
  r.solid(x, z, 2.2, 1.3);
}
/** The floors above the hall: 2 and 3 are graves in the mist, among them channelers whom the
 * ghosts have taken hold of; 4 is the top, where Team Rocket has not quite left. */
export function towerFloor(n) {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    who = fighters('tower');
  shell(r, { w: hw * 2, north, h: 5.2, dadoH: 1.2, wall: WALL });
  masonry(r, hw, north, 6.6, 1.29, 5.2, { col: '#bfb2dd', h: 0.65, w: 1.5 });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: n === 4 ? ['#e0d7ef', '#d2c8e6'] : ['#d3c8e6', '#c3b7dc'],
    grout: '#a898cf',
  });
  // the way down in the west corner; the way up, where there is one, in the east
  stairwell(r, -hw, -5.2, north, -2.9, 5.2, WALL, -1, { down: true, to: n - 1 });
  r.stairs('Go downstairs', -6.1, -2.7, n - 1, [6.1, -2.0], { h: 2.6 });
  if (n < 4) {
    stairwell(r, 5.2, hw, north, -2.9, 5.2, WALL, 1, { to: n + 1 });
    r.stairs('Go upstairs', 6.1, -2.7, n + 1, [-6.1, -2.0], { h: 2.6 });
  }
  for (const x of [-3.4, -1.1, 1.1, 3.4]) wisp(r, x, 3.0, north);
  if (n === 2) {
    let i = 0;
    for (const z of [2.8, 1.0, -0.8]) for (const x of [-4.2, -2.0, 2.0, 4.2]) grave(r, x, z, i++);
    r.fighter(who.hope, 0, -3.3, 0);
    r.fighter(who.carly, 3.1, 0.1, -0.7);
    r.company(
      'Mourner',
      'gentleman',
      -3.1,
      1.9,
      2.4,
      'My Growlithe is in the third row. Fourteen years. I come on Thursdays and tell him about the garden.',
    );
    r.use(
      'Read the headstone',
      2.0,
      1.0,
      'Headstone',
      'A ball cut in the stone, and under it: “Faster than anything on Route 7. Rest now.”',
      { reach: 1.3, h: 1.4 },
    );
  } else if (n === 3) {
    let i = 3;
    for (const [x, z] of [
      [-4.3, 2.6],
      [-2.2, 1.6],
      [2.3, 2.7],
      [4.4, 1.4],
      [-3.6, -0.6],
      [-1.9, -1.9],
      [2.0, -0.9],
      [4.0, -1.8],
      [0.2, 3.3],
    ])
      grave(r, x, z, i++);
    r.fighter(who.laurel, -0.4, -0.2, 0.3);
    r.fighter(who.ruth, 3.1, 0.3, -0.8);
    r.company(
      'Gastly',
      'Gastly',
      -3.0,
      0.6,
      0.8,
      'A Gastly hangs over a headstone like smoke that has made up its mind. It looks at you, then through you.',
    );
    r.company(
      'Haunter',
      'Haunter',
      1.2,
      -3.4,
      0,
      'Haunter licks the air where you were about to step. It seems to think this is very funny.',
    );
    r.use(
      'Listen',
      0,
      2.0,
      'A voice',
      '“…be gone… intruders…” It comes from the stairs above, and it sounds less angry than sad.',
      { reach: 1.4, h: 1.0 },
    );
  } else {
    // the top: a carpet to the great grave, the white ring no ghost can cross
    r.rect(ink(GOLD, 'up'), 0, -0.6, 2.3, 7.6, FLOOR + 0.003);
    r.rect(ink('#6a4fb0', 'up'), 0, -0.6, 2.06, 7.6, FLOOR + 0.0045);
    memorial(r, 0, north + 0.95);
    for (const s of [-1, 1]) {
      grave(r, s * 4.4, 2.2, s > 0 ? 1 : 4);
      grave(r, s * 4.4, 0.2, s > 0 ? 2 : 0);
      r.cyl(ink('#fffaf0'), s * 1.5, 0, north + 1.5, 0.05, 0.5, { seg: 6, b: 0 });
      r.lathe(
        ink('#ffd98a', 'raw', 1.8),
        s * 1.5,
        0.5,
        north + 1.5,
        [
          [0, 0],
          [0.04, 0.04, 's'],
          [0.025, 0.1, 's'],
          [0, 0.16],
        ],
        { seg: 6, m: 'glow' },
      );
      r.glow(ink('#ffc46b', 'raw'), s * 1.5, 0.6, north + 1.6, 0.5, { k: 0.3, m: 'halo:flame' });
    }
    [
      ['#f6f1ff', 1.5],
      [GOLD, 1.38],
      ['#f6f1ff', 1.3],
      ['#e0d7ef', 1.1],
    ].forEach(([c, R], i) =>
      r.floor(ink(c, 'up'), arc(0, 1.6, R, 0, TAU, 40), FLOOR + 0.006 + i * 0.0012),
    );
    r.glow(ink('#fff6dc', 'raw'), 0, FLOOR + 0.05, 1.6, 2.2, { face: 'up', k: 0.26 });
    r.fighter(who['rocket-1'], -2.4, -1.7, 0.5);
    r.fighter(who['rocket-2'], 2.5, -2.0, -0.5);
    r.use(
      'Stand in the white ring',
      0,
      1.6,
      'The white ring',
      'The mist stops at its edge as if at glass. Inside, the air is warm, and your Sloppymon breathe easier.',
      { reach: 1.2, h: 0.9 },
    );
    r.use(
      'Look at the great grave',
      0,
      north + 0.95,
      'Memorial',
      'A mother’s bone club lies across the stone, and fresh flowers. Something small has left a second, smaller bone beside it.',
      { reach: 1.9, h: 2.4 },
    );
  }
  mist(r, 'shade:mistA', 5 + n, n === 3 ? 13 : 8);
  mist(r, 'shade:mistB', 12 + n, n === 3 ? 11 : 6);
  const flame = r.own('halo:flame');
  r.own('shade:mistA');
  r.own('shade:mistB');
  r.own('glow:wisp');
  r.tick((t, parts) => {
    parts['shade:mistA'].position.x = Math.sin(t * 0.11) * 1.4;
    parts['shade:mistB'].position.x = Math.cos(t * 0.09) * -1.2;
    parts['shade:mistA'].updateMatrix();
    parts['shade:mistB'].updateMatrix();
    const f = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.7);
    flame.opacity = f;
    parts['glow:wisp'].scale.set(1, 0.94 + 0.08 * f, 1);
    parts['glow:wisp'].position.y = 2.98 * (1 - (0.94 + 0.08 * f));
    parts['glow:wisp'].updateMatrix();
  });
  return {
    obj: r.build(),
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
