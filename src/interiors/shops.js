// Shops and public rooms of the towns: the Bike Shop, the Game Corner and its Prize Exchange,
// the diner, the hotel.
import { Room, PI, TAU, arc, roundRect, sheer } from './kit.js';
import { shell, tiles, planks, ink, dye, FLOOR } from './shell.js';
import {
  plant,
  sofa,
  roundTable,
  table,
  stool,
  doormat,
  roundRug,
  picture,
  pool,
  pokeball,
  shelfBall,
  vase,
  WHITE,
  DARK,
} from './props.js';
import { stairwell } from './homes.js';
import { lift, vaultDoor, rocketBanner } from './silph.js';
import { b1ReturnLanding } from './spinner-floor.js';
import { landing } from '../spinners/board.js';
import { fighters } from './trainers.js';
import { entranceSteps, hideoutWing } from './hideout-wings.js';

const RED = '#e8483f',
  GOLD = '#f2c14e',
  STEEL = '#d5dde4',
  IRON = '#4b5262';
const done = (r, npc, hw, north, extra = []) => ({
  obj: r.build(),
  npc,
  solids: [...extra, ...r.solids],
  bounds: { minX: -hw + 0.5, maxX: hw - 0.5, minZ: north + 0.5, maxZ: 5.28 },
});
// A counter with a white top and a band, seen from the south; the staff side is the caller's.
function counter(r, x, z, w, d, col, deep, o = {}) {
  r.prism(ink(deep), roundRect(w - 0.12, d - 0.12, 0.2, 4, x, z), 0, 0.1, { r: 0 });
  r.prism(ink(col), roundRect(w, d, 0.24, 5, x, z), 0.08, 0.86, { r: 0, m: 'gloss' });
  r.prism(ink(o.band || WHITE), roundRect(w + 0.03, d + 0.03, 0.255, 5, x, z), 0.58, 0.1, {
    r: 0.004,
  });
  r.prism(ink(o.top || WHITE), roundRect(w + 0.14, d + 0.14, 0.3, 5, x, z), 0.93, 0.08, {
    r: 0.03,
    bottom: true,
    m: 'gloss',
  });
  r.shadow(x, z, w + 0.1, d + 0.1, { a: 0.32 });
}
function till(r, x, y, z) {
  r.slab(ink('#e4e9ef'), x, y, z, 0.46, 0.16, 0.4, { cr: 0.05, r: 0.025, m: 'gloss' });
  r.box(ink('#e4e9ef'), x + 0.08, y + 0.16, z - 0.14, 0.24, 0.17, 0.05, { r: 0.02, m: 'gloss' });
  r.panel(ink('#8dffb5', 'raw', 1.5), x + 0.08, y + 0.25, 0.18, 0.09, z - 0.112, { m: 'glow' });
}

// A bicycle, seen side on: it points east unless turned.
function bike(r, x, z, col, ry = 0) {
  r.at(x, 0, z, ry, () => {
    const R = 0.34,
      f = dye('enamel', col),
      wheel = (wx) => {
        r.lathe(
          dye('rubber', '#343739'),
          wx,
          R + 0.03,
          0,
          [
            [R - 0.035, 0, 's'],
            [R, -0.035, 's'],
            [R + 0.035, 0, 's'],
            [R, 0.035, 's'],
            [R - 0.035, 0, 's'],
          ],
          { seg: 22, rx: PI / 2 },
        );
        r.lathe(
          dye('brushed', STEEL),
          wx,
          R + 0.03,
          0,
          [
            [R - 0.055, -0.012],
            [R - 0.03, -0.012],
            [R - 0.03, 0.012],
            [R - 0.055, 0.012],
          ],
          { seg: 22, rx: PI / 2, m: 'gloss' },
        );
        for (let i = 0; i < 20; i++)
          r.rod(
            dye('brushed', STEEL),
            [
              wx + 0.035 * Math.cos((i * TAU) / 20 + 0.6),
              R + 0.03 + 0.035 * Math.sin((i * TAU) / 20 + 0.6),
              i % 2 ? 0.019 : -0.019,
            ],
            [
              wx + Math.cos((i * TAU) / 20) * (R - 0.04),
              R + 0.03 + Math.sin((i * TAU) / 20) * (R - 0.04),
              0,
            ],
            0.003,
            { seg: 3, cap: false },
          );
        r.ball(ink(STEEL), wx, R + 0.03, 0, 0.035, 0.035, 0.05, { seg: 6, rings: 4, m: 'gloss' });
      },
      bar = (a, b, t = 0.022) => r.rod(f, a, b, t, { seg: 6, m: 'gloss' });
    wheel(-0.52);
    wheel(0.52);
    const bb = [-0.08, 0.36, 0],
      seat = [-0.22, 0.86, 0],
      head = [0.36, 0.86, 0];
    bar(bb, seat);
    bar(seat, head);
    bar(bb, head);
    bar(bb, [-0.52, 0.37, 0], 0.016);
    bar(seat, [-0.52, 0.37, 0], 0.016);
    bar(head, [0.52, 0.37, 0], 0.02);
    bar([0.36, 0.86, 0], [0.33, 1.02, 0], 0.018);
    r.rod(ink(IRON), [0.33, 1.02, -0.24], [0.33, 1.02, 0.24], 0.018, { seg: 6 });
    for (const s of [-1, 1])
      r.rod(ink(IRON), [0.33, 1.02, s * 0.24], [0.26, 1.02, s * 0.27], 0.022, { seg: 6 });
    r.slab(dye('hide', IRON), -0.25, 0.9, 0, 0.3, 0.06, 0.14, { cr: 0.05, r: 0.025, bottom: true });
    r.cyl(ink(STEEL), -0.08, 0.36, -0.05, 0.085, 0.02, { rx: PI / 2, seg: 10, b: 0, m: 'gloss' });
    r.rod(ink(IRON), [-0.08, 0.36, 0.06], [0.04, 0.22, 0.1], 0.012, { seg: 4 });
    r.box(ink(IRON), 0.07, 0.2, 0.12, 0.1, 0.025, 0.07, { r: 0.008 });
    r.rod(ink(STEEL), [-0.3, 0.3, 0.05], [-0.42, 0.03, 0.2], 0.012, { seg: 4 });
    r.shadow(0, 0, 1.75, 0.5, { a: 0.3, soft: 0.2 });
    r.solid(0, 0, 1.75, 0.5);
  });
}
/** The Bike Shop. */
export function bikeShop() {
  const r = new Room(),
    north = -4.2,
    hw = 5.5;
  shell(r, {
    w: hw * 2,
    north,
    h: 3.9,
    dadoH: 1.0,
    wall: { upper: '#f6f9fb', dado: '#ffd84a', rail: RED, base: IRON, cap: '#f6f9fb' },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f3f4f5', '#dde1e6'],
    grout: '#c3c9d1',
  });
  doormat(r, RED);
  // the counter in the far left corner, the clerk behind it
  counter(r, -3.5, -2.2, 3.4, 0.9, RED, '#b9332e');
  till(r, -2.6, 1.01, -2.2);
  for (let i = 0; i < 3; i++)
    r.cyl(ink(['#59b8f5', '#ffd84a', '#7fd08a'][i]), -4.6 + i * 0.3, 1.01, -2.2, 0.07, 0.2, {
      seg: 8,
      b: 0.02,
      m: 'gloss',
    });
  // on the wall behind: wheels on pegs, and the price in very large figures
  for (let i = 0; i < 3; i++) {
    r.lathe(
      ink('#3d424e'),
      -4.7 + i * 0.85,
      2.2,
      north + 0.08,
      [
        [0.3, 0, 's'],
        [0.34, -0.035, 's'],
        [0.38, 0, 's'],
        [0.34, 0.035, 's'],
        [0.3, 0, 's'],
      ],
      { seg: 20, rx: PI / 2 },
    );
    r.cyl(ink(STEEL), -4.7 + i * 0.85, 2.2, north, 0.03, 0.12, { rx: PI / 2, seg: 6, b: 0 });
  }
  picture(r, 2.3, 2.45, 4.2, 1.1, { z: north, frame: RED, paper: '#fffbe6' }, (put) => {
    put(DARK, [
      [-1.75, -0.32],
      [-1.6, -0.32],
      [-1.6, 0.32],
      [-1.75, 0.32],
    ]);
    for (let i = 0; i < 6; i++) {
      put(DARK, arc(-1.2 + i * 0.5, 0, 0.2, 0, TAU, 16, 0.32));
      put('#fffbe6', arc(-1.2 + i * 0.5, 0, 0.1, 0, TAU, 12, 0.2));
    }
  });
  // bicycles: three along the far wall, two on a stand in the middle, the best one by itself
  bike(r, 0.6, north + 0.8, '#3f8fd6');
  bike(r, 2.6, north + 0.8, '#49b57a');
  bike(r, 4.4, north + 0.8, '#f08a4b', 0.25);
  r.floor(
    ink('#ffd84a', 'up'),
    roundRect(4.6, 1.6, 0.3, 4, 2.6, 0.3).map((p) => [p[0], p[1]]),
    FLOOR + 0.003,
  );
  r.floor(
    ink('#f3f4f5', 'up'),
    roundRect(4.3, 1.3, 0.2, 4, 2.6, 0.3).map((p) => [p[0], p[1]]),
    FLOOR + 0.0045,
  );
  bike(r, 1.6, 0.3, '#e8483f', 0.12);
  bike(r, 3.7, 0.3, '#8c6fd1', -0.1);
  r.puck(ink(IRON), -2.6, 0, 1.5, 1.15, 0.1, { r: 0.03, seg: 28 });
  r.puck(ink(GOLD), -2.6, 0.1, 1.5, 1.05, 0.04, { r: 0.015, seg: 28, m: 'gloss' });
  r.at(-2.6, 0.14, 1.5, 0.5, () => bike(r, 0, 0, '#f2c14e'));
  r.solid(-2.6, 1.5, 2.1, 2.1);
  r.glow(ink('#fff3c9', 'raw'), -2.6, 0.2, 1.5, 1.6, { face: 'up', k: 0.16 });
  // tyres, a pump, oil
  for (let i = 0; i < 4; i++)
    r.lathe(
      ink('#3d424e'),
      4.8,
      0.07 + i * 0.13,
      3.3,
      [
        [0.2, 0, 's'],
        [0.3, -0.065, 's'],
        [0.4, 0, 's'],
        [0.3, 0.065, 's'],
        [0.2, 0, 's'],
      ],
      { seg: 16 },
    );
  r.blot(4.8, 3.3, 0.45, { a: 0.28 });
  r.solid(4.8, 3.3, 0.8, 0.8);
  r.cyl(ink(RED), -4.9, 0, 3.4, 0.06, 0.6, { seg: 8, b: 0.01, m: 'gloss' });
  r.box(ink(IRON), -4.9, 0.6, 3.4, 0.3, 0.03, 0.05, { r: 0.01 });
  r.box(ink(IRON), -4.9, 0, 3.4, 0.3, 0.03, 0.12, { r: 0.01 });
  plant(r, 4.9, -0.9, { kind: 'broad', s: 0.9, pot: '#ffd84a' });
  r.company(
    'Boy',
    'youngster',
    0.4,
    1.9,
    PI / 2,
    'A million! I counted the noughts twice. I have forty.',
  );
  r.use(
    'Read the price',
    2.3,
    north,
    'Price',
    'A one, and six noughts after it. Underneath, smaller: “No refunds for rain.”',
    { reach: 2.1, h: 3.3 },
  );
  r.use(
    'Look at the bicycle',
    -2.6,
    1.5,
    'The best bicycle',
    'Gold paint, a bell like a temple’s, and tyres that have never touched a road. It turns slowly on its stand.',
    { reach: 1.9, h: 1.5 },
  );
  r.use(
    'Look at the bicycles',
    2.6,
    0.3,
    'Bicycles',
    'A red one for racing and a violet one for hills. The tags say the same thing: one million.',
    { reach: 1.6, h: 1.4 },
  );
  r.use(
    'Look at the tyres',
    4.8,
    3.3,
    'Tyres',
    'A stack of tyres, knobbly for the Cycling Road. They smell of new rubber.',
    { reach: 1.4, h: 1.0 },
  );
  pool(r, 0, 0.8, 3.0, '#fffbe6', 0.08);
  return done(r, { x: -3.5, z: -3.25 }, hw, north, [
    { x: -3.5, z: (north - 1.68) / 2, w: 3.6, d: -1.68 - north },
  ]);
}

// A slot machine with its stool; it faces south.
function slot(r, x, z, col, i) {
  r.slab(ink(col), x, 0, z, 0.86, 1.5, 0.62, { cr: 0.08, r: 0.04, m: 'gloss' });
  r.slab(ink(GOLD), x, 0.62, z + 0.012, 0.875, 0.06, 0.62, { cr: 0.085, r: 0.004, m: 'gloss' });
  r.box(ink(IRON), x, 0.86, z + 0.3, 0.66, 0.44, 0.03, { r: 0.012 });
  ['#e8483f', '#f2c14e', '#59b8f5'].forEach((c, k) => {
    r.panel(ink('#ffffff', 'raw', 1.4), x - 0.2 + k * 0.2, 1.08, 0.16, 0.3, z + 0.317, {
      m: 'glow',
    });
    const sym = (i + k) % 3;
    if (sym === 0)
      r.wall(ink(c, 'raw', 1.2), arc(x - 0.2 + k * 0.2, 1.08, 0.05, 0, TAU, 10), z + 0.319, {
        m: 'glow:blink',
      });
    else if (sym === 1)
      r.wall(
        ink(c, 'raw', 1.2),
        [
          [x - 0.26 + k * 0.2, 1.17],
          [x - 0.14 + k * 0.2, 1.17],
          [x - 0.2 + k * 0.2, 0.98],
        ],
        z + 0.319,
        { m: 'glow:blink' },
      );
    else
      r.panel(ink(c, 'raw', 1.2), x - 0.2 + k * 0.2, 1.08, 0.1, 0.1, z + 0.319, {
        m: 'glow:blink',
      });
  });
  // Coin return and a rolled anti-spill lip below the reels.
  r.box(dye('rubber', '#303436'), x, 0.25, z + 0.31, 0.42, 0.12, 0.021, { r: 0.008 });
  r.box(dye('brushed', '#969b98'), x, 0.24, z + 0.344, 0.45, 0.024, 0.095, { r: 0.008 });
  r.box(dye('brushed', IRON), x, 0.7, z + 0.34, 0.5, 0.05, 0.1, { r: 0.014 });
  r.rod(ink(STEEL), [x + 0.46, 0.9, z + 0.1], [x + 0.52, 1.25, z + 0.16], 0.018, {
    seg: 5,
    m: 'gloss',
  });
  r.ball(ink(RED), x + 0.52, 1.28, z + 0.16, 0.05, 0.05, 0.05, { seg: 8, rings: 5, m: 'gloss' });
  r.ball(ink('#ffe066', 'raw', 1.6), x, 1.56, z, 0.09, 0.07, 0.09, {
    seg: 8,
    rings: 5,
    m: 'glow:blink',
  });
  r.shadow(x, z, 0.86, 0.62, { a: 0.3, soft: 0.22 });
  r.solid(x, z, 0.86, 0.62);
}
/** The Rocket Game Corner. */
export function gameCorner(b, floor = 1) {
  if (floor === 2) return hideout();
  if (floor > 2) return hideoutWing(floor);
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.0,
    dadoH: 1.15,
    wall: { upper: '#7d6fc9', dado: '#c4343c', rail: GOLD, base: '#7a1f2a', cap: GOLD },
    stripes: { col: '#7263bf', step: 1.0, width: 0.5, top: 0.9 },
  });
  tiles(r, { x0: -hw, x1: hw, z0: north, z1: 6.6, size: 1, gap: 0, cols: ['#b8323a', '#a92c34'] });
  for (let i = -6; i <= 6; i++)
    for (let j = -5; j <= 6; j++)
      if ((i + j) % 2 === 0)
        r.floor(
          ink(GOLD, 'up'),
          [
            [i, j - 0.12],
            [i + 0.12, j],
            [i, j + 0.12],
            [i - 0.12, j],
          ],
          FLOOR + 0.003,
        );
  doormat(r, '#7a1f2a', { edge: GOLD });
  // the coin counter at the far wall
  counter(r, 0, -4.05, 4.6, 0.9, '#5a4a9c', '#3d2f78', { band: GOLD });
  till(r, 1.5, 1.01, -4.05);
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 3 - (i % 2); k++)
      r.cyl(ink(GOLD), -1.6 + i * 0.22, 1.01 + k * 0.035, -4.05, 0.08, 0.03, {
        seg: 10,
        b: 0.006,
        m: 'gloss',
      });
  // sevens in lights over it
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.15;
    r.wall(
      ink('#ffe066', 'raw', 1.7),
      [
        [x - 0.4, 3.9],
        [x + 0.4, 3.9],
        [x + 0.05, 2.7],
        [x - 0.22, 2.7],
        [x + 0.1, 3.62],
        [x - 0.4, 3.62],
      ],
      north + 0.01,
      { m: 'glow:blink', concave: true },
    );
    r.glow(ink('#ffe066', 'raw'), x, 3.3, north + 0.1, 1.0, { k: 0.24 });
  }
  for (let i = 0; i < 13; i++)
    r.wall(
      ink(i % 2 ? '#ff7ad9' : '#6fe3ff', 'raw', 1.5),
      arc(-3.0 + i * 0.5, 4.3, 0.07, 0, TAU, 8),
      north + 0.01,
      { m: 'glow:blink' },
    );
  // the machines: two rows either side of the way up the middle
  let n = 0;
  for (const z of [-2.2, 0.3])
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = s * (1.9 + i * 1.15);
        slot(r, x, z, n % 2 ? '#5a4a9c' : '#c4343c', n++);
        const taken = (z < 0 && s > 0 && i === 1) || (z > 0 && s < 0 && i === 2);
        if (!taken) stool(r, x, z + 0.85, { col: n % 2 ? '#f2c14e' : '#e8483f', leg: IRON });
      }
  // the poster in the corner, and the one who guards it
  picture(r, 5.7, 2.3, 1.3, 1.7, { z: north, frame: GOLD, paper: '#2a2c36' }, (put) => {
    put('#e8323f', [
      [-0.26, -0.5],
      [-0.1, -0.5],
      [-0.1, 0.5],
      [-0.26, 0.5],
    ]);
    put('#e8323f', arc(-0.1, 0.24, 0.27, -PI / 2, PI / 2, 10));
    put('#2a2c36', arc(-0.1, 0.24, 0.1, -PI / 2, PI / 2, 8));
    put('#e8323f', [
      [-0.1, 0.02],
      [0.08, 0.02],
      [0.36, -0.5],
      [0.18, -0.5],
    ]);
  });
  r.fighter(fighters('hideout').guard, 5.0, -4.3, -0.5);
  r.company(
    'Gambler',
    'gentleman',
    -4.2,
    1.15,
    PI,
    'Three sevens! …No. Two sevens and a Magikarp. Again.',
  );
  r.company(
    'Gambler',
    'fisher',
    3.05,
    -1.35,
    PI,
    'I came in for an hour. My Poliwag has learned to pull the lever for me. That was a mistake.',
  );
  // Behind the poster, a switch; behind the switch, the stairs down.
  r.use('Check the poster', 5.48, north, 'Game Corner poster', 'A corner of the poster is loose.', {
    action: 'hideout-switch', reach: 1.9, h: 2.8,
  });
  r.stairs('Descend the hidden stairs', 6.19, -3.15, 2, [6.1, -2.0], {
    hideoutWhen: 'stairs', announce: true, reach: 1.35, h: 1.3,
  });
  r.use(
    'Play the machine',
    -1.9,
    0.3,
    'Slot machine',
    'You have no coins. The machine shows you three cherries anyway, to let you know what you are missing.',
    { reach: 1.3, h: 1.9 },
  );
  r.use(
    'Play the machine',
    3.05,
    0.3,
    'Slot machine',
    'A handwritten note is taped to the glass: “This one pays out. — A friend.” The handwriting is the clerk’s.',
    { reach: 1.3, h: 1.9 },
  );
  for (const s of [-1, 1]) plant(r, s * 6.3, 4.2, { kind: 'palm', s: 1.0, pot: GOLD });
  pool(r, 0, -1, 3.2, '#ffe9b0', 0.1, 2.4);
  const blink = r.own('glow:blink');
  r.tick((t) => blink.color.setScalar(0.72 + 0.28 * Math.sin(t * 2.2)));
  return entranceSteps(done(r, { x: 0, z: -4.75 }, hw, north, [
    { x: 0, z: (north - 3.53) / 2, w: 4.8, d: -3.53 - north },
  ]));
}

/** The Prize Exchange beside the Game Corner. */
export function prizeCorner() {
  const r = new Room(),
    north = -3.7,
    hw = 5;
  shell(r, {
    w: hw * 2,
    north,
    h: 3.5,
    dadoH: 1.0,
    wall: { upper: '#fff6dc', dado: '#c4343c', rail: GOLD, base: '#7a1f2a', cap: '#fff6dc' },
    stripes: { col: '#ffeab8', step: 0.6, width: 0.3, top: 0 },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#f6e7c9', '#eed7ae'],
    grout: '#d9bf8a',
  });
  doormat(r, '#c4343c', { edge: GOLD });
  // three windows in one long counter; a prize under glass at each
  counter(r, 0, -2.25, 8.6, 0.8, '#c4343c', '#7a1f2a', { band: GOLD });
  const prizes = [
    [
      '#b98cd9',
      'Abra',
      'A Poké Ball on velvet. The card says ABRA. It has teleported out of its case twice this week.',
    ],
    [
      '#ffb3c8',
      'Clefairy',
      'A Poké Ball with a pink ribbon. The card says CLEFAIRY, and somebody has drawn a moon on it.',
    ],
    [
      '#59b8f5',
      'Porygon',
      'A Poké Ball under two locks. The card says PORYGON. The price has more figures than the card has room for.',
    ],
  ];
  prizes.forEach(([c, name, text], i) => {
    const x = (i - 1) * 2.8;
    for (const s of [-1, 1])
      r.box(ink(GOLD), x + s * 1.2, 1.0, -2.25, 0.08, 1.3, 0.5, { r: 0.02, m: 'gloss' });
    r.box(ink(GOLD), x, 2.25, -2.25, 2.5, 0.1, 0.5, { r: 0.03, m: 'gloss' });
    r.slab(ink(c), x, 1.01, -2.3, 0.5, 0.06, 0.4, { cr: 0.08, r: 0.02 });
    pokeball(r, x, 1.19, -2.3, 0.13, { seg: 12 });
    r.glow(ink('#fff3c9', 'raw'), x, 1.2, -2.0, 0.6, { k: 0.2 });
    picture(r, x, 2.75, 1.0, 0.7, { z: north, frame: GOLD, paper: '#fffbe6' }, (put) => {
      put(c, arc(-0.25, 0, 0.14, 0, TAU, 12));
      for (let k = 0; k < 3; k++)
        put(GOLD, arc(0.1 + k * 0.14, -0.02 + (k % 2) * 0.06, 0.06, 0, TAU, 8));
    });
    r.use('Look at the prize', x, -2.25, name, text, { reach: 1.5, h: 1.8 });
  });
  // shelves of smaller prizes behind the staff
  for (let j = 0; j < 2; j++) {
    r.box(ink('#8a5f3c'), 0, 0.9 + j * 0.55, north + 0.2, 8.4, 0.05, 0.36, { r: 0.012 });
    for (let i = 0; i < 16; i++) {
      const x = -3.9 + i * 0.52;
      // Reserves sit against the back wall, behind the counter. Keep the three display
      // pieces fully assembled, not eleven extra sets of hinges and bezels on this rack.
      if ((i + j) % 3 === 0) shelfBall(r, x, 0.951 + j * 0.55, north + 0.2, 0.1, '#b22b2e');
      else
        r.cyl(
          ink(['#e8483f', '#f2c14e', '#59b8f5', '#b56fc4'][(i + j) % 4]),
          x,
          0.95 + j * 0.55,
          north + 0.2,
          0.11,
          0.03,
          { seg: 12, b: 0, m: 'gloss' },
        );
    }
  }
  r.company(
    'Coin counter',
    'beauty',
    2.6,
    0.5,
    -0.6,
    'Twelve coins. I have twelve coins. If I win at this rate I shall have a Porygon when the sea dries up.',
  );
  for (const s of [-1, 1]) plant(r, s * 4.35, 3.8, { kind: 'broad', s: 0.9, pot: GOLD });
  sofa(r, -4.42, 0.9, 2.2, {
    ry: PI / 2,
    seats: 2,
    body: '#fff6dc',
    cushion: '#c4343c',
    foot: '#7a1f2a',
  });
  pool(r, 0, -0.6, 2.6, '#fff0c4', 0.1);
  return done(r, { x: 0, z: -3.1 }, hw, north, [
    { x: 0, z: (north - 1.78) / 2, w: 8.8, d: -1.78 - north },
  ]);
}

/** The diner: closed for the moment, the chairs up on the tables. */
export function diner() {
  const r = new Room(),
    north = -4.4,
    hw = 6;
  shell(r, {
    w: hw * 2,
    north,
    h: 3.9,
    dadoH: 1.0,
    wall: { upper: '#fff6e0', dado: '#7fcdb8', rail: RED, base: '#3d8a7a', cap: '#fff6e0' },
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 0.75,
    cols: ['#f6efe0', '#e8554a'],
    grout: '#d9cdb8',
    gap: 0.016,
  });
  doormat(r, RED);
  // the counter with its stools, the pass to the kitchen behind it
  counter(r, 2.2, -2.45, 6.2, 0.85, '#7fcdb8', '#3d8a7a');
  for (let i = 0; i < 5; i++) stool(r, 0.0 + i * 1.1, -1.55, { col: RED, h: 0.62, leg: STEEL });
  r.box(ink(STEEL, 'south'), 2.6, 1.3, north + 0.04, 4.4, 1.3, 0.08, { r: 0.02, m: 'gloss' });
  r.panel(ink('#3d424e', 'south'), 2.6, 1.95, 4.1, 1.0, north + 0.082);
  r.box(ink(STEEL), 2.6, 1.3, north + 0.2, 4.4, 0.06, 0.4, { r: 0.02, m: 'gloss' });
  for (let i = 0; i < 4; i++) {
    r.cyl(
      ink(['#cfd8df', '#e8483f', '#cfd8df', '#f2c14e'][i]),
      1.1 + i * 1.0,
      1.36,
      north + 0.2,
      0.16,
      0.2,
      { seg: 12, b: 0.02, m: 'gloss' },
    );
    r.rod(
      ink(DARK),
      [1.26 + i * 1.0, 1.5, north + 0.2],
      [1.5 + i * 1.0, 1.52, north + 0.28],
      0.014,
      { seg: 4 },
    );
  }
  r.box(ink(STEEL, 'south'), 2.6, 2.6, north + 0.25, 4.6, 0.3, 0.5, { r: 0.04, m: 'gloss' });
  till(r, -0.3, 1.01, -2.45);
  r.cyl(sheer(ink('#dff3ff'), 0.25), 4.6, 1.01, -2.45, 0.22, 0.2, { seg: 14, b: 0.05, m: 'glass' });
  r.cyl(ink('#f6e2b5'), 4.6, 1.01, -2.45, 0.16, 0.07, { seg: 12, b: 0.02 });
  // the menu in chalk
  r.box(ink('#8a5f3c', 'south'), -3.6, 1.4, north + 0.03, 2.3, 1.5, 0.06, { r: 0.02 });
  r.panel(ink('#2f4f45', 'south'), -3.6, 2.15, 2.1, 1.3, north + 0.062);
  for (let i = 0; i < 5; i++) {
    r.panel(
      ink('#f4f6ee', 'south'),
      -3.95,
      2.6 - i * 0.2,
      1.0 - (i % 2) * 0.25,
      0.035,
      north + 0.064,
    );
    r.wall(
      ink(['#f7e27a', '#f0907a', '#9fe0f0', '#f7e27a', '#c8f0b8'][i], 'south'),
      arc(-2.85, 2.6 - i * 0.2, 0.05, 0, TAU, 8),
      north + 0.064,
    );
  }
  // booths by the west wall, tables in the room; the chairs are up
  for (const z of [-1.3, 1.9]) {
    sofa(r, -5.25, z - 0.95, 1.3, {
      seats: 1,
      body: '#f6efe0',
      cushion: RED,
      foot: STEEL,
      back: 1.0,
      d: 0.6,
    });
    sofa(r, -5.25, z + 0.95, 1.3, {
      seats: 1,
      body: '#f6efe0',
      cushion: RED,
      foot: STEEL,
      back: 1.0,
      d: 0.6,
      ry: PI,
    });
    table(r, -5.25, z, 1.2, 0.8, 0.74, { top: WHITE, leg: STEEL, cr: 0.1, m: 'gloss' });
    r.cyl(ink(RED), -5.45, 0.74, z, 0.035, 0.16, { seg: 6, b: 0.01, m: 'gloss' });
    r.cyl(ink('#f2c14e'), -5.33, 0.74, z, 0.035, 0.16, { seg: 6, b: 0.01, m: 'gloss' });
  }
  for (const [x, z] of [
    [-1.6, 1.4],
    [1.9, 1.9],
    [4.4, 0.6],
  ]) {
    roundTable(r, x, z, 0.55, 0.74, { top: WHITE, foot: STEEL });
    for (const a of [0.6, 2.7]) {
      // a chair upside down on the table
      r.at(x + Math.sin(a) * 0.16, 0.74, z + Math.cos(a) * 0.16, a, () => {
        r.slab(ink(RED), 0, 0, 0, 0.4, 0.05, 0.38, { cr: 0.07, r: 0.02 });
        for (const sx of [-1, 1])
          for (const sz of [-1, 1])
            r.rod(ink(STEEL), [sx * 0.15, 0.05, sz * 0.14], [sx * 0.17, 0.48, sz * 0.16], 0.016, {
              seg: 5,
              m: 'gloss',
            });
      });
    }
  }
  r.company(
    'Cook',
    'clerk',
    3.6,
    -3.3,
    -0.2,
    'My coin case! Three hundred coins in it, and my best recipe written on the back. I am not lighting that stove until it is found.',
  );
  r.use(
    'Read the menu',
    -3.6,
    north,
    'Menu',
    'Soup of the day, noodles, a plate named “Snorlax’s Second Helping”. Across it all, in fresh chalk: CLOSED TODAY. SORRY.',
    { reach: 1.9, h: 3.0 },
  );
  r.use(
    'Look at the tables',
    -1.6,
    1.4,
    'Table',
    'The chairs are up on the tables, legs in the air. The floor under them has been mopped twice out of boredom.',
    { reach: 1.5, h: 1.5 },
  );
  r.use(
    'Look at the cake stand',
    4.6,
    -2.45,
    'Cake stand',
    'One doughnut under a glass dome, with a flag in it: “The last one. Do not even ask.”',
    { reach: 1.5, h: 1.6 },
  );
  plant(r, 5.4, 3.9, { kind: 'broad', s: 0.9, pot: '#7fcdb8' });
  pool(r, 0.5, 0.2, 3.0, '#fff3d6', 0.08);
  return done(r, { x: -1.6, z: -1.2 }, hw, north, [
    { x: 2.3, z: (north - 1.95) / 2, w: 6.6, d: -1.95 - north },
  ]);
}

/** The hotel's lobby. */
export function hotel() {
  const r = new Room(),
    north = -4.6,
    hw = 6.5,
    wall = { upper: '#fff4e2', dado: '#3f7a5f', rail: GOLD, base: '#2c5a44', cap: '#fff4e2' };
  shell(r, {
    w: hw * 2,
    north,
    h: 4.4,
    dadoH: 1.1,
    wall,
    stripes: { col: '#ffe9c9', step: 0.8, width: 0.4, top: 0.4 },
  });
  planks(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    cols: ['#c98d55', '#c08449', '#d09a62'],
    gap: '#8a5f3c',
  });
  r.rect(ink(GOLD, 'up'), 0, 1.2, 2.4, 7.6, FLOOR + 0.003);
  r.rect(ink('#b9333e', 'up'), 0, 1.2, 2.16, 7.6, FLOOR + 0.0045);
  doormat(r, '#2c5a44', { edge: GOLD });
  // reception: the desk, the bell, the board of keys behind
  counter(r, 0, -3.0, 4.4, 0.9, '#7a5238', '#5a3a26', { top: '#3f7a5f', band: GOLD });
  r.lathe(
    ink(GOLD),
    0.9,
    1.01,
    -2.9,
    [
      [0, 0],
      [0.085, 0, 'b'],
      [0.09, 0.012],
      [0.07, 0.055, 's'],
      [0.03, 0.085, 's'],
      [0, 0.09],
    ],
    { seg: 12, m: 'gloss' },
  );
  r.box(ink('#fffaf0'), -0.9, 1.01, -2.95, 0.5, 0.02, 0.36, { r: 0.006, ry: 0.12 });
  r.box(ink('#5a3a26', 'south'), 0, 1.5, north + 0.04, 3.0, 1.5, 0.08, { r: 0.02 });
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 7; i++) {
      r.panel(ink('#3d2a1c', 'south'), -1.2 + i * 0.4, 1.78 + j * 0.44, 0.32, 0.34, north + 0.082);
      if ((i * 3 + j) % 4)
        r.wall(
          ink(GOLD, 'south'),
          arc(-1.2 + i * 0.4, 1.72 + j * 0.44, 0.05, 0, TAU, 8),
          north + 0.084,
          { m: 'gloss' },
        );
    }
  r.panel(ink('#e8323f', 'raw', 1.3), 0, 3.3, 1.6, 0.26, north + 0.01, { m: 'glow' });
  r.glow(ink('#ff6a5c', 'raw'), 0, 3.3, north + 0.1, 1.2, { k: 0.18, rz: 0.5 });
  // lift on the left, stairs on the right
  r.box(ink(IRON, 'south'), -4.6, 0, north + 0.04, 1.7, 2.5, 0.08, { r: 0.02 });
  for (const s of [-1, 1])
    r.box(ink(GOLD, 'south'), -4.6 + s * 0.37, 0.04, north + 0.07, 0.7, 2.2, 0.06, {
      r: 0.012,
      m: 'gloss',
    });
  for (let i = 0; i < 5; i++)
    r.wall(
      ink(i === 4 ? '#ffd45c' : '#56708c', 'raw', i === 4 ? 1.6 : 0.8),
      arc(-4.96 + i * 0.18, 2.36, 0.045, 0, TAU, 8),
      north + 0.084,
      { m: 'glow' },
    );
  stairwell(r, 4.7, hw, north, -2.2, 4.4, wall);
  // the lounge, and luggage that has nowhere to go
  roundRug(r, -3.4, 1.6, 1.9, ['#2c5a44', '#f6e7c9', '#3f7a5f'], { radii: [0.86, 0.5] });
  roundTable(r, -3.4, 1.6, 0.55, 0.45, { top: '#7a5238', foot: '#5a3a26' });
  vase(r, -3.4, 0.45, 1.6, { col: WHITE, bloom: ['#ffffff', '#ffd45c', '#ff8fa0'] });
  sofa(r, -5.42, 1.6, 2.2, {
    ry: PI / 2,
    seats: 2,
    body: '#f6e7c9',
    cushion: '#3f7a5f',
    foot: '#5a3a26',
    arms: true,
  });
  sofa(r, -3.4, -0.3, 2.0, {
    seats: 2,
    body: '#f6e7c9',
    cushion: '#3f7a5f',
    foot: '#5a3a26',
    arms: true,
  });
  [
    [3.4, 1.1, 0.9, 0.6, '#b9773f'],
    [3.5, 1.15, 0.75, 0.5, '#59a9ee'],
    [4.5, 1.3, 0.7, 0.9, '#e8554a'],
  ].forEach(([x, z, w, h, c], i) => {
    r.slab(ink(c), x, i === 1 ? 0.6 : 0, z, w, h, 0.5 - i * 0.05, {
      cr: 0.08,
      r: 0.04,
      ry: i * 0.2 - 0.1,
    });
    r.box(ink(GOLD), x, (i === 1 ? 0.6 : 0) + h, z, 0.2, 0.04, 0.05, {
      r: 0.012,
      ry: i * 0.2 - 0.1,
      m: 'gloss',
    });
  });
  r.shadow(3.9, 1.2, 1.9, 0.9, { a: 0.3 });
  r.solid(3.9, 1.2, 1.9, 0.8);
  plant(r, -5.9, -3.9, { kind: 'palm', s: 1.1, pot: GOLD, solid: false });
  plant(r, 3.6, -3.9, { kind: 'palm', s: 1.1, pot: GOLD });
  plant(r, 5.9, 4.1, { kind: 'broad', s: 0.95, pot: GOLD });
  r.company(
    'Guest',
    'gentleman',
    -2.1,
    2.9,
    0.9,
    'I came for one night at the Game Corner. That was in spring.',
  );
  r.company(
    'Bellhop',
    'youngster',
    2.6,
    2.3,
    -0.6,
    'These cases have been waiting for a room since Tuesday. So has their owner.',
  );
  r.use(
    'Ring the bell',
    0.9,
    -3.0,
    'Bell',
    'Ting! The receptionist looks at you, and at the bell, and at you.',
    { reach: 1.5, h: 1.5 },
  );
  r.use(
    'Look at the keys',
    -0.9,
    north,
    'Key board',
    'Twenty-one hooks. Four keys. A red lamp above them says FULL.',
    { reach: 2.2, h: 3.6 },
  );
  r.use(
    'Call the lift',
    -4.6,
    north,
    'Lift',
    'The lift is at the top floor and in no hurry. A brass plate: “Guests only.”',
    { h: 2.9 },
  );
  r.use(
    'Look at the luggage',
    3.9,
    1.2,
    'Luggage',
    'Three cases, with labels from Johto and a ribbon from the S.S. Anne.',
    { reach: 1.6, h: 1.5 },
  );
  r.use(
    'Look up the stairs',
    5.6,
    -2.2,
    'Stairs',
    'Red carpet, brass rods, and a sign: “Rooms 1–21. Quiet after nine, please: Pokémon are sleeping.”',
    { reach: 1.4, h: 2.5 },
  );
  pool(r, 0, -1.2, 2.8, '#fff0c4', 0.1);
  pool(r, -3.4, 1.6, 2.2, '#fff0c4', 0.08);
  return done(r, { x: 0, z: -3.85 }, hw, north, [
    { x: 0, z: (north - 2.48) / 2, w: 4.6, d: -2.48 - north },
  ]);
}

/** Under the Game Corner: Team Rocket's hideout, behind the switch behind the poster. */
function hideout() {
  const r = new Room(),
    north = -5.3,
    hw = 7,
    who = fighters('hideout'),
    wall = { upper: '#b3bcc7', dado: '#7d8896', rail: '#e8323f', base: '#3d4450', cap: '#b3bcc7' };
  shell(r, { w: hw * 2, north, h: 5.0, dadoH: 1.15, wall });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#d3d8de', '#c3c9d1'],
    grout: '#8e99a6',
  });
  stairwell(r, 5.2, hw, north, -2.9, 5.0, wall, 1, { to: 1 });
  r.stairs('Go back up', 6.1, -2.7, 1, [5.9, -3.4], { h: 2.6 });
  // the far wall: the lift, the boss's door, the mark of the team between them
  lift(r, -3.9, north);
  vaultDoor(r, 3.0, north);
  rocketBanner(r, -1.3, 1.5, 4.0, north, 1.2);
  rocketBanner(r, 0.6, 1.5, 4.0, north, 1.2);
  // B1F has no active arrows. The west landing is reached from the B2F maze or the lift.
  b1ReturnLanding(r);
  // crates, sacks of coins from upstairs, a table for counting them
  for (const [x, z] of [
    [-5.8, -3.6],
    [-5.9, 3.6],
    [1.9, -4.5],
  ]) {
    for (const [dx, y, w] of [
      [0, 0, 0.9],
      [0.95, 0, 0.9],
      [0.45, 0.87, 0.8],
    ]) {
      r.box(ink('#c9a26b'), x + dx, y, z, w, w * 0.96, w, { r: 0.03 });
      r.wall(
        ink('#e8323f', 'south'),
        arc(x + dx, y + w * 0.5, w * 0.2, 0, TAU, 14),
        z + w / 2 + 0.004,
      );
    }
    r.shadow(x + 0.45, z, 2.0, 1.0, { a: 0.3 });
    r.solid(x + 0.45, z, 1.95, 1.0);
  }
  table(r, -1.6, -1.2, 2.0, 1.0, 0.72, { top: '#8e99a6' });
  for (let i = 0; i < 5; i++)
    r.cyl(
      ink('#f2c14e'),
      -2.2 + i * 0.28,
      0.74,
      -1.2 + (i % 2) * 0.16,
      0.09,
      0.03 + (i % 3) * 0.04,
      {
        seg: 10,
        b: 0.008,
        m: 'gloss',
      },
    );
  for (const [x, z] of [
    [-3.2, -1.0],
    [-3.5, -1.5],
  ]) {
    r.ball(ink('#c9b28a'), x, 0.3, z, 0.34, 0.32, 0.3, { seg: 10, rings: 6 });
    r.cyl(ink('#a8905f'), x, 0.56, z, 0.1, 0.12, { seg: 8, b: 0.02 });
    r.blot(x, z, 0.36, { a: 0.26 });
    r.solid(x, z, 0.6, 0.6);
  }
  r.fighter(who['rocket-1'], -3.6, 0.9, 0.6);
  r.fighter(who['rocket-2'], 0.6, -2.9, 0);
  r.fighter(who['rocket-3'], 4.7, 1.0, -0.9);
  const to=landing(3,'entry');
  r.stairs('Down to B2F',3.8,-3.65,3,[to.x,to.z],{ announce:true,reach:1.5,h:2.1 });
  r.use(
    'Look at the coins',
    -1.6,
    -1.2,
    'Counting table',
    'Stacks of Game Corner coins, sorted by how badly they are bent. The machines upstairs do not pay out by accident.',
    { reach: 1.6, h: 1.4 },
  );
  r.stairs('Enter the lift', -3.9, -4.45, 7, [0,1.2], { announce: true, reach: 1.55, h: 2.1 });
  pool(r, 0, 0.5, 3.4, '#e6eefc', 0.07, 2.4);
  return {
    label: 'Rocket Hideout · B1F', obj: r.build(),
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
