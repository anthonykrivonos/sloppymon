// The hall of the Indigo League: a long red carpet between marble columns to the great door of
// the Hall of Fame, two Dragonair in blue stone beside it, blue fire in the braziers, and the
// banners of the Elite Four.
import { Room, PI, TAU, arc } from './kit.js';
import { shell, tiles, ink, dye, FLOOR } from './shell.js';
import { doormat, pool, column, wallBall, sidePicture, WHITE, DARK } from './props.js';
import { mark } from './gymkit.js';

import { fireVolume } from './plume.js';
import { standard } from './standards.js';
import { serpent as dragonair } from './guardians.js';
export { dragonair };
const DEEP = '#3d435a',
  GOLD = '#e8c05a',
  CRIMSON = '#c4343c';

// A brazier on a stand, burning blue.
export function brazier(r, x, z, o = {}) {
  const type = o.thermal || 2,
    halo = ink(o.halo || '#76a9c8', 'raw');
  r.puck(ink(DEEP), x, 0, z, 0.3, 0.08, { r: 0.03, seg: 14 });
  r.lathe(
    dye('brass', GOLD),
    x,
    0.06,
    z,
    [
      [0.2, 0],
      [0.06, 0.2, 's'],
      [0.05, 0.8, 's'],
      [0.14, 1.0, 's'],
      [0.34, 1.12, 's'],
      [0.38, 1.22],
      [0.3, 1.2],
    ],
    { seg: 14, m: 'gloss' },
  );
  r.puck(dye('brushed', '#454348'), x, 1.248, z, 0.296, 0.019, { seg: 24, r: 0.005 });
  r.annulus(
    dye('litglass', type === 1 ? '#e59658' : '#5794b6', 'raw', 1.05),
    x,
    z,
    0.14,
    0.168,
    1.269,
    { m: 'glow', seg: 34 },
  );
  fireVolume(r, x, 1.263, z, 0.3, 0.85, type);
  r.glow(halo, x, 1.6, z + 0.2, 1.3, { k: 0.3, m: 'halo:flame' });
  r.glow(halo, x, FLOOR + 0.06, z, 1.5, { face: 'up', k: 0.18, m: 'halo:flame' });
  r.blot(x, z, 0.36, { a: 0.3 });
  r.solid(x, z, 0.6, 0.6);
}
// A banner of one of the Four, with their sign: ice, a fist, a ghost's eye, a dragon's claw.
export function banner(r, x, z, col, sign, o = {}) {
  const pigment = { ice: '#597e87', fist: '#916d4d', ghost: '#685775', dragon: '#8d4046' };
  standard(r, x, o.y0 ?? 1.7, o.y1 ?? 4.3, z, o.w ?? 1.1, pigment[sign] || col, sign, o.cy ?? 3.25);
}
/** One stroke of a claw mark, as a flat shape about x, y: broad at the top, a point below. */
export function claw(x, y, s = 1) {
  return [
    [-0.14, 0.27],
    [0.0, 0.27],
    [0.07, 0.02],
    [0.13, -0.29],
    [-0.01, -0.03],
  ].map(([u, v]) => [x + u * s, y + v * s]);
}

/** The great door of the Hall of Fame, in the far wall at `north`. dw, dh: its width and height. */
export function fameDoor(r, north, dw = 2.6, dh = 3.1) {
  r.box(dye('brass', '#9f8b62'), 0, 0, north + 0.06, dw + 0.5, dh + 0.1, 0.12, { r: 0.009 });
  r.cyl(ink(GOLD, 'south'), 0, dh, north, dw / 2 + 0.25, 0.12, {
    rx: PI / 2,
    seg: 32,
    b: 0.03,
    m: 'gloss',
  });
  for (const s of [-1, 1]) {
    r.box(dye('endgrain', '#51515e'), s * (dw / 4), 0.02, north + 0.1, dw / 2 - 0.03, dh, 0.1, {
      r: 0.008,
      m: 'gloss',
    });
    for (let j = 0; j < 3; j++)
      r.panel(
        dye('board', '#606173', 'south'),
        s * (dw / 4),
        dh * (0.177 + j * 0.306),
        dw / 2 - 0.4,
        dh * 0.226,
        north + 0.152,
        { m: 'gloss' },
      );
    r.ball(ink(GOLD), s * 0.14, dh * 0.47, north + 0.17, 0.07, 0.07, 0.05, {
      seg: 8,
      rings: 5,
      m: 'gloss',
    });
    for (let j = 0; j < 4; j++)
      r.ball(
        ink(GOLD),
        s * (dw / 2 - 0.16),
        dh * (0.13 + j * 0.258),
        north + 0.16,
        0.035,
        0.035,
        0.025,
        {
          seg: 6,
          rings: 4,
          m: 'gloss',
        },
      );
  }
  r.wall(ink(DEEP, 'south'), arc(0, dh, dw / 2, 0, PI, 20), north + 0.122, { m: 'gloss' });
  wallBall(r, 0, dh + 0.42, north + 0.124, 0.5, { m: 'gloss' });
  r.glow(ink('#fff0c4', 'raw'), 0, dh + 0.4, north + 0.2, 1.8, { k: 0.2 });
  r.panel(ink('#fff3c9', 'raw', 1.6), 0, dh / 2 + 0.02, 0.035, dh, north + 0.152, {
    m: 'glow:orb',
  });
  r.glow(ink('#fff0c4', 'raw'), 0, FLOOR + 0.06, north + 0.9, 1.6, { face: 'up', k: 0.2, rz: 0.8 });
}

/** The Indigo League. */
export function league() {
  const r = new Room(),
    north = -5.3,
    hw = 7;
  shell(r, {
    w: hw * 2,
    north,
    h: 5.2,
    dadoH: 1.25,
    wall: { upper: '#a29cad', dado: '#434257', rail: '#9b8661', base: '#474552', cap: '#ad9b73' },
    dadoStock: 'granite',
    trimStock: 'brass',
  });
  tiles(r, {
    x0: -hw,
    x1: hw,
    z0: north,
    z1: 6.6,
    size: 1,
    cols: ['#ecebfa', '#d9d6f1'],
    grout: '#b6b2e0',
  });
  r.box(ink(GOLD, 'south'), 0, 4.55, north + 0.012, hw * 2, 0.12, 0.024, { r: 0, m: 'gloss' });
  // the carpet, with the League's star at its head
  const y = FLOOR + 0.004;
  r.rect(ink(GOLD, 'up'), 0, 0.2, 2.6, 8.6, y);
  r.rect(dye('linen', '#853744', 'up'), 0, 0.2, 2.34, 8.6, y + 0.0015);
  r.floor(ink(GOLD, 'up'), arc(0, -3.5, 2.2, 0, TAU, 40), y + 0.003);
  r.floor(dye('linen', '#853744', 'up'), arc(0, -3.5, 2.06, 0, TAU, 40), y + 0.0045);
  mark(r, 0, -3.5, 1.5, [GOLD, CRIMSON, '#e0606a']);
  const star = [];
  for (let i = 0; i < 10; i++)
    star.push([
      Math.sin((i / 10) * TAU) * (i % 2 ? 0.34 : 0.8),
      -3.5 - Math.cos((i / 10) * TAU) * (i % 2 ? 0.34 : 0.8),
    ]);
  r.floor(ink(GOLD, 'up'), star, y + 0.012, { concave: true });
  for (let i = 0; i < 5; i++)
    r.floor(
      ink('#e0606a', 'up'),
      [
        [0, 3.6 - i * 1.3],
        [0.5, 3.1 - i * 1.3],
        [0, 2.6 - i * 1.3],
        [-0.5, 3.1 - i * 1.3],
      ],
      y + 0.004,
    );
  doormat(r, DEEP, { edge: '#f3e2a8' });

  fameDoor(r, north);

  dragonair(r, -2.6, -4.3, 0.3);
  dragonair(r, 2.6, -4.3, -0.3);
  banner(r, -5.9, north, '#59a9ee', 'ice');
  banner(r, -4.3, north, '#b9773f', 'fist');
  banner(r, 4.3, north, '#8a5fc4', 'ghost');
  banner(r, 5.9, north, CRIMSON, 'dragon');
  for (const [x, z] of [
    [5.1, 1.7],
    [3.7, -1.3],
  ])
    for (const s of [-1, 1])
      column(r, s * x, z, 4.6, { col: '#f4f2fc', trim: GOLD, r: 0.3, trimM: 'gloss' });
  for (const s of [-1, 1]) {
    brazier(r, s * 1.9, 0.45);
    brazier(r, s * 5.9, -3.9);
    // the champions' portraits along the side walls
    for (const [zc, hue] of [
      [-1.6, '#59a9ee'],
      [0.9, '#f2c14e'],
    ])
      sidePicture(r, s * hw, s, zc, 2.6, 1.3, 1.6, { frame: GOLD, paper: '#f4f2fc' }, (put) => {
        put(hue, arc(0, -0.5, 0.42, 0, PI, 14));
        put('#ffd9b8', arc(0, 0.12, 0.2, 0, TAU, 14));
        put(DARK, arc(0, 0.2, 0.21, 0, PI, 12));
      });
  }
  pool(r, 0, -3.3, 3.0, '#fff0c4', 0.1, 1.8);

  const flame = r.own('halo:flame');
  r.own('glow:flame');
  r.tick((t, parts) => {
    const f = 0.8 + 0.2 * Math.sin(t * 10) * Math.sin(t * 6.3);
    flame.opacity = f;
    parts['glow:flame'].scale.set(1, 0.93 + 0.1 * f, 1);
    parts['glow:flame'].position.y = 1.22 * (1 - (0.93 + 0.1 * f));
    parts['glow:flame'].updateMatrix();
  });
  // company and things to use: three of the Four wait by their banners
  r.company(
    'Lorelei',
    'lorelei',
    -5.3,
    -2.5,
    0.7,
    'Ice is patient. It waits in every drop of water for its moment. So do I.',
  );
  r.company(
    'Bruno',
    'bruno',
    -4.3,
    -3.8,
    0.5,
    'Hrmph. Words are for afterwards. Train until your shadow is tired.',
  );
  r.company(
    'Agatha',
    'agatha',
    4.4,
    -3.7,
    -0.5,
    'Oak’s youngster, are you? He was a fine trainer once. Now he keeps a book. Show me you are more than a page in it.',
  );
  r.use(
    'Look at the statue',
    -2.6,
    -4.3,
    'Dragonair',
    'Dragonair in blue stone, rising out of its own coil. Its orbs are said to change the weather on the plateau.',
    { h: 3.4 },
  );
  r.use(
    'Look at the statue',
    2.6,
    -4.3,
    'Dragonair',
    'The second Dragonair looks the other way, towards the sea. Lance set them so himself.',
    { h: 3.4 },
  );
  r.use(
    'Look at the door',
    0.9,
    north,
    'Hall of Fame',
    'The great door of the Hall of Fame. It opens for one trainer at a time, and only after five victories.',
    { h: 4.0 },
  );
  r.use(
    'Look at the portrait',
    -hw,
    -1.6,
    'Portrait',
    'A champion of long ago, cape thrown back. The plate reads only: “He asked for a harder league.”',
    { reach: 1.5, h: 3.7 },
  );
  r.use(
    'Look at the portrait',
    hw,
    0.9,
    'Portrait',
    'The newest frame holds a face you do not know yet. The brass plate under it is blank, and freshly polished.',
    { reach: 1.5, h: 3.7 },
  );

  return {
    obj: r.build(),
    npc: { x: 0, z: -3.5 },
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: north + 0.5, maxZ: 5.28 },
  };
}
