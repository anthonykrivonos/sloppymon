// Six original walkable galleries. Only floor functions/relative directions and event
// relationships are reconstructed from Yellow; no cartridge tile/block or movement arrays.
import { Room, PI, TAU, arc } from './kit.js';
import { ink, dye, shell, tiles, FLOOR } from './shell.js';
import { grave, wisp, memorial, mist } from './tower.js';
import { floorTablet, southTablet } from './tower-signs.js';
import { masonry } from './gymkit.js';
import { stairwell } from './homes.js';
import { column, ropes, pool, vase } from './props.js';
import { etch } from './inscription.js';
import { towerNames, towerStairs, towerTrainers } from '../story/tower-plan.js';
import { copy } from '../locales/world/index.js';
const north = -5.3,
  h = 5.15;
// Individual building sections, stone, grout, height of the waist moulding and accent.
const finish = {
  2: ['#adb4b6', '#c2c2c2', '#53636a', '#a2aeb5', 1.05],
  3: ['#a9a1af', '#c0b7c3', '#615766', '#927892', 1.3],
  4: ['#b6a998', '#c7b6a4', '#695d5e', '#ab815b', 1.55],
  5: ['#b9c9c4', '#d0d7cf', '#60726c', '#8ab7a6', 0.95],
  6: ['#9a97a2', '#aaa6b3', '#56505e', '#71657d', 1.65],
  7: ['#c8bfb7', '#d7cfc6', '#716664', '#b99b68', 1.15],
};
function plaque(r, n, accent) {
  r.box(dye('granite', '#3d3e47'), 0, 2.58, north + 0.08, 2.15, 0.78, 0.11, { r: 0.03 });
  r.box(dye('brass', accent), 0, 2.61, north + 0.145, 2.02, 0.055, 0.035, { r: 0.008 });
  etch(r, n + 'F', 0, 2.75, north + 0.148, 0.48, ink('#fff3da', 'south'), { weight: 0.15, spacing: 0.94 });
}
function stairs(r, n, to, wall) {
  const link = towerStairs[Math.min(n, to)],
    up = to > n,
    south = link.z > 0,
    dir = south ? copy('towerUpper.sideSouth') : link.x > 0 ? copy('towerUpper.sideEast') : copy('towerUpper.sideWest');
  if (south) {
    // An open southern well: low rails instead of a solid wall cutting off the camera.
    southTablet(r, n);
    r.rect(ink('#35313c', 'up'), 0, 4.49, 1.78, 1.52, FLOOR + 0.009);
    for (let i = 0; i < 7; i++) {
      const z = 3.89 + i * 0.16,
        // The descending sill is flush, not buried under the opaque well trim at FLOOR+.009.
        y = FLOOR + 0.022 + (up ? i * 0.049 : 0);
      r.slab(dye('granite', i % 2 ? '#b6acb5' : '#a59ca8'), 0, 0, z, 1.6, y, 0.18, { r: 0.012 });
      r.rect(ink('#e4d8ba', 'up'), 0, z - 0.067, 1.44, 0.025, y + 0.003);
    }
    for (const s of [-1, 1]) {
      ropes(
        r,
        [
          [s * 0.98, 3.87],
          [s * 0.98, 4.97],
        ],
        { rope: '#6b6077', post: '#9f927c' },
      );
      r.solid(s * 0.98, 4.42, 0.08, 1.25);
    }
  } else {
    const side = Math.sign(link.x),
      c = link.x;
    stairwell(r, c - 0.88, c + 0.88, north, -2.9, h, wall, side, { down: !up, to });
    floorTablet(r, n, c, 2.98, -2.9);
  }
  r.stairs(
    up ? copy('towerUpper.stairsUp', { floor: to, side: dir }) : copy('towerUpper.stairsDown', { floor: to, side: dir }),
    link.x,
    link.z,
    to,
    [link.landing.x, link.landing.z],
    { reach: south ? 1.33 : 1.55, h: south ? 1.1 : 2.25, announce: true },
  );
}
function line(r, c, pts, w = 0.09) {
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1],
      [u, v] = pts[i],
      d = Math.hypot(u - x, v - z),
      ax = (-(v - z) * w) / (2 * d),
      az = ((u - x) * w) / (2 * d);
    r.floor(
      ink(c, 'up'),
      [
        [x + ax, z + az],
        [u + ax, v + az],
        [u - ax, v - az],
        [x - ax, z - az],
      ],
      FLOOR + 0.008,
    );
  }
}
function headstones(r, pts, start) {
  pts.forEach(([x, z], i) => grave(r, x, z, start + i));
}
function cast(r, name, role, x, z, rot, text, id, recurring = false) {
  r.company(name, role, x, z, rot, text);
  Object.assign(r.cast.at(-1), recurring ? { castPerson: id } : { id });
}
function niche(r, x, z, y, w = 1) {
  r.box(dye('granite', '#696672'), x, y, z, w, 0.62, 0.12, { r: 0.03 });
  r.panel(ink('#292d34', 'south'), x, y + 0.35, w - 0.1, 0.42, z + 0.065);
  r.slab(dye('granite', '#b4aaae'), x, y, z + 0.14, w + 0.12, 0.09, 0.34, { r: 0.02 });
}
function stand(r, x, z, scale = 1) {
  r.slab(dye('granite', '#787076'), x, 0, z, 0.69 * scale, 0.54 * scale, 0.61 * scale, {
    r: 0.03,
    cr: 0.04,
  });
  vase(r, x, 0.55 * scale, z, { s: 1.32 * scale });
  r.solid(x, z, 0.69 * scale, 0.61 * scale);
}
function gallery(r) {
  line(
    r,
    '#798588',
    [
      [-5.4, -1.75],
      [-2, -1.75],
      [-2, 1.65],
      [3.5, 1.65],
      [3.5, -1.75],
      [5.4, -1.75],
    ],
    0.16,
  );
  headstones(
    r,
    [
      [-4.55, 2.7],
      [-2.9, 2.7],
      [0.4, 2.7],
      [2.05, 2.7],
      [-0.65, -0.45],
      [1.25, -0.45],
      [3.65, -0.35],
      [-4.1, -0.35],
    ],
    1,
  );
  for (const x of [-2.4, 2.4]) {
    column(r, x, -4.45, 3.6, { r: 0.23, col: '#b6b9b5' });
    niche(r, x, north + 0.12, 1.55);
  }
  cast(r, 'Blue', 'blue', 3.4, -2.65, PI / 2, copy('towerUpper.galleryBlue'), 'blue', true);
  cast(
    r,
    'Channeler',
    'channeler',
    -4.55,
    -2.1,
    PI / 2,
    copy('towerUpper.galleryChanneler'),
    'room:tower:1:channeler-channeler',
  );
}
function rows(r) {
  headstones(
    r,
    [
      [-4.55, -1.25],
      [-2.95, -1.25],
      [-1.35, -1.25],
      [2.05, -1.25],
      [3.65, -1.25],
      [-4.55, 1.4],
      [-2.95, 1.4],
      [-1.35, 1.4],
      [2.05, 1.4],
      [3.65, 1.4],
    ],
    5,
  );
  for (const x of [-2.55, -0.85, 0.85, 2.55])
    for (const y of [0.82, 1.54]) niche(r, x, north + 0.04, y, 1.43);
  r.use(
    copy('towerUpper.namesWallPrompt'),
    -2.4,
    -4.25,
    copy('towerUpper.namesWallName'),
    copy('towerUpper.namesWallText'),
    { reach: 1.35 },
  );
}
function offerings(r) {
  headstones(
    r,
    [
      [-3.1, -2.6],
      [-0.8, -1.02],
      [1.15, -1.02],
      [-2.35, 2.75],
      [0.0, 2.75],
      [2.15, 2.75],
      [4.7, -0.3],
    ],
    1,
  );
  for (const [x, z] of [
    [-4.6, -0.5],
    [4.65, 2.65],
    [-1.97, -3.75],
    [1.95, -3.75],
  ])
    stand(r, x, z, 0.95);
  line(
    r,
    '#9e7555',
    [
      [-4.8, 2.0],
      [-1.55, 2.0],
      [-1.55, 0.4],
      [1.62, 0.4],
      [1.62, -2.47],
      [4.8, -2.47],
    ],
    0.14,
  );
  for (const x of [-2.7, 2.7]) {
    niche(r, x, north + 0.035, 1.4, 1.84);
    vase(r, x, 1.49, north + 0.27, { s: 1.47 });
  }
}
function ward(r) {
  headstones(
    r,
    [
      [-4.7, 2.86],
      [-3, -2.75],
      [3.75, 2.78],
      [2.6, -3.3],
      [-1.3, -3.1],
    ],
    2,
  );
  for (const [size, c, y] of [
    [3.05, '#79796f', 0.006],
    [2.66, '#c5b88d', 0.009],
    [2.25, '#ecede6', 0.013],
  ])
    r.rect(ink(c, 'up'), 0, 0.35, size, size, FLOOR + y);
  for (const x of [-0.53, 0.53])
    for (const z of [-0.18, 0.88])
      r.floor(ink('#c4d8c9', 'up'), arc(x, z, 0.27, 0, TAU, 16), FLOOR + 0.016);
  pool(r, 0, 0.35, 1.54, '#e1ffcd', 0.16, 1.55);
  for (const x of [-1.6, 1.6])
    r.cyl(dye('brass', '#a49a78'), x, 0.04, 1.91, 0.1, 0.22, { seg: 10, stock: 'brass' });
  cast(
    r,
    'Channeler',
    'channeler',
    2.15,
    0.1,
    -PI / 2,
    copy('towerUpper.wardChanneler'),
    'tower:ward-keeper',
  );
}
function gate(r) {
  headstones(
    r,
    [
      [-4.75, -1.75],
      [-2.8, -1.25],
      [-0.75, -0.8],
      [1.9, -1.4],
      [4.25, 0.2],
      [-4.1, 2.65],
      [-2.4, 2.65],
      [2.7, 3.09],
    ],
    7,
  );
  for (const x of [-1.49, 1.49]) {
    column(r, x, 3.04, 1.35, { r: 0.19, col: '#746c82' });
  }
  line(
    r,
    '#887b93',
    [
      [4.9, -1.65],
      [4.9, 1.75],
      [0.05, 1.75],
      [0.05, 3.35],
    ],
    0.16,
  );
  r.use(
    copy('towerUpper.wornMarkerPrompt'),
    -2.42,
    2.64,
    copy('towerUpper.wornMarkerName'),
    copy('towerUpper.wornMarkerText'),
    { reach: 1.25, h: 1.3 },
  );
}
function summit(r) {
  r.rect(ink('#ac9269', 'up'), 0, -0.36, 2.65, 7.6, FLOOR + 0.003);
  r.rect(ink('#735767', 'up'), 0, -0.36, 2.37, 7.6, FLOOR + 0.005);
  memorial(r, 0, -4.36);
  for (const s of [-1, 1]) {
    for (const z of [-2.15, 0.1, 2.35]) grave(r, s * 4.38, z, 2 + (s > 0 ? 2 : 0));
    stand(r, s * 1.89, -3.86, 0.78);
  }
  cast(r, 'Rocket', 'jessie', -1.45, -0.25, 0.2, copy('towerUpper.summitJessie'), 'jessie', true);
  cast(r, 'Rocket', 'james', 1.45, -0.25, -0.2, copy('towerUpper.summitJames'), 'james', true);
  cast(r, 'Mr. Fuji', 'fuji', 0, -2.55, 0, copy('towerUpper.summitFuji'), 'fuji', true);
  r.use(
    copy('towerUpper.summitMemorialPrompt'),
    0,
    -4.36,
    copy('towerUpper.summitMemorialName'),
    copy('towerUpper.summitMemorialText'),
    { reach: 1.5, h: 2.0 },
  );
}
export function towerFloor(n) {
  const r = new Room(),
    [a, b, grout, accent, dadoH] = finish[n],
    wall = { upper: b, dado: a, rail: accent, base: grout, cap: b };
  shell(r, { w: 14, north, h, dadoH, wall });
  masonry(r, 7, north, 6.6, dadoH + 0.07, h, {
    col: b,
    h: n === 6 ? 0.84 : 0.66,
    w: n === 3 ? 1.16 : 1.53,
  });
  tiles(r, {
    x0: -7,
    x1: 7,
    z0: north,
    z1: 6.6,
    size: n === 4 ? 1.23 : n === 5 ? 0.77 : 1,
    cols: [a, b],
    grout,
  });
  plaque(r, n, accent);
  stairs(r, n, n - 1, wall);
  if (n < 7) stairs(r, n, n + 1, wall);
  const make = [null, null, gallery, rows, offerings, ward, gate, summit][n];
  make(r);
  for (const t of towerTrainers.filter((t) => t.floor === n)) r.fighter(t, t.x, t.z, t.rot);
  for (const x of n === 5 ? [-3.55, 3.55] : n === 6 ? [-4.1, -2.5, 2, 3.6] : [-3.45, 3.45])
    wisp(r, x, 3.15, north);
  if (n !== 5) mist(r, 'shade:floor-fog', 63 + n, n === 6 ? 11 : n === 3 ? 7 : 4);
  const obj = r.build();
  obj.userData.towerFloor = n;
  return {
    obj,
    solids: r.solids,
    bounds: { minX: -6.5, maxX: 6.5, minZ: -4.8, maxZ: 5.28 },
    label: `SloppyMon Tower · ${n}F · ${towerNames[n]}`,
  };
}
