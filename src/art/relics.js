/** Field exhibits: local +Z is the front, ground is Y=0. No text textures, lights, animation, or DOM.
 * All details are actual opaque, painted geometry and survive the setpiece vertex-colour bake. */
import * as T from 'three';
import { finishScenery, madeOf, stock } from './scenery/stock.js';
import {
  PI,
  TAU,
  cache,
  forge,
  group,
  mesh,
  box,
  cyl as facetedCyl,
  ball,
  beam,
  spar,
  disc,
  ring,
  stamp,
  icon,
  pure,
  lit,
} from './scenery/kit.js';
import { soft, clump, ramp } from './scenery/soft.js';
import { rivet, turned, stratify } from './scenery/fabrication.js';
import { letters, plaque } from './scenery/lettering.js';
import { leafyShoot } from './scenery/foliage.js';
import { LEAF } from './scenery/trees.js';
import { random } from './scenery/kit.js';

// Anything round and wider than a hand's breadth gets enough sides to look round.
const cyl = (g, c, x, y, z, r, h, n = 8, ...rest) =>
  facetedCyl(g, c, x, y, z, r, h, n === 8 && r >= 0.2 ? 14 : n, ...rest);
// The bright, clean palette of the scenery kit.
const ink = pure('#3f4f66'),
  stone = '#9ba1a8',
  slate = '#5f6f82',
  ivory = pure('#fff0cc'),
  brass = pure('#f7bd3b'),
  copper = '#d98a4e',
  timber = pure('#8a5733'),
  navy = '#2f5f9a',
  teal = '#2ea096',
  red = pure('#e2473a'),
  lilac = '#b592ff';
// A smooth, slightly lumpy stone that fits inside the unit sphere: paler on top, darker beneath.
const rock = (g, c, x, y, z, w, h, d, yaw = 0) => {
  const m = mesh(
    g,
    cache('relic:rock', () => {
      const S = soft(),
        tone = ramp('#b0b0b0', '#e6e6e6', '#ffffff');
      clump(S, [{ c: [0, 0, 0], r: [0.86, 0.86, 0.86], f: 2 }], {
        paint: (l) => tone(l),
        seed: 5,
        lump: 0.07,
        bend: 0,
        seam: 0,
        grain: 0,
      });
      return stratify(S.geometry());
    }),
    stock('rock', c),
    x,
    y,
    z,
    w,
    h,
    d,
  );
  m.rotation.y = yaw;
  return m;
};
// A cut stone; `glow` (0–1) lets it shine after dark.
const gem = (g, c, x, y, z, w, h, d, glow = 0) => {
  const m = mesh(
    g,
    cache('relic:gem', () => new T.OctahedronGeometry(1)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
  madeOf(m, 'glass', { finish: 0.82 });
  return glow ? lit(m, glow) : m;
};
function cord(g, c, pts, r) {
  for (let i = 1; i < pts.length; i++) beam(g, c, pts[i - 1], pts[i], r, 1, 6);
}
function base(g, c, r, h, depth = r) {
  cyl(g, stock('stone', c), 0, h / 2, 0, r, h, 16, 0.94, 1, depth);
}
function tablet(g) {
  base(g, '#80796a', 0.83, 0.17, 0.58);
  rock(g, '#aaa28a', 0, 0.36, -0.06, 0.94, 0.38, 0.55, -0.2);
  const bed = group(g, 0, 0.91, -0.04);
  bed.rotation.x = -0.38;
  rock(bed, '#878276', 0, 0, 0, 0.71, 0.73, 0.24, 0.13);
  rock(bed, '#c1a987', 0.02, 0.02, 0.12, 0.61, 0.6, 0.21, -0.14);
  // The split sandstone seam and brass survey peg identify the pair as one excavation.
  cord(
    g,
    '#d3ba91',
    [
      [-0.71, 0.35, 0.27],
      [-0.31, 0.38, 0.38],
      [0.3, 0.31, 0.37],
      [0.68, 0.37, 0.26],
    ],
    0.032,
  );
  const peg = group(g, -0.69, 0.36, 0.21, -0.15);
  peg.rotation.z = 0.15;
  box(peg, timber, 0, 0.25, 0, 0.065, 0.54, 0.08);
  box(peg, brass, 0.08, 0.47, 0, 0.26, 0.17, 0.065);
  return bed;
}
function helix(g) {
  const bed = tablet(g);
  // A tapered coil, with septa painted in its facets rather than a spiral drawn on a sign.
  const curl = cache('relic:ammonite', () => {
    const form = forge(),
      n = 62,
      sides = 7;
    function vertex(i, j) {
      const t = i / n,
        a = t * TAU * 1.82 + 0.65,
        b = (j / sides) * TAU,
        r = 0.034 + 0.425 * t * t,
        thick = 0.024 + 0.102 * t * t;
      return [
        Math.cos(a) * (r + thick * Math.cos(b)),
        Math.sin(a) * (r + thick * Math.cos(b)),
        thick * Math.sin(b),
      ];
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < sides; j++) {
        const stripe = i > 25 && i % 4 === 0 ? 0.68 : 0.98;
        form.quad(
          vertex(i, j),
          vertex(i + 1, j),
          vertex(i + 1, j + 1),
          vertex(i, j + 1),
          stripe,
          0.94,
          0.98,
          stripe,
        );
      }
    for (let j = 1; j < sides - 1; j++)
      form.tri(vertex(n, 0), vertex(n, j), vertex(n, j + 1), 0.57);
    return form.done(40);
  });
  mesh(bed, curl, stock('rock', '#d7c29c', { size: 0.019, finish: 0.48 }), 0, 0.01, 0.33);
  plaque(g, 'Helix', -0.62, 0.84, 0.26, 0.42, 0.14, '#62594b');
  rock(bed, '#aa8864', -0.39, -0.32, 0.19, 0.14, 0.1, 0.12);
}
function dome(g) {
  const bed = tablet(g);
  ball(bed, '#836348', 0, -0.06, 0.28, 0.43, 0.49, 0.13);
  // A shield-shaped head over an articulated abdomen; the two pits are impressions, not eyes on a live animal.
  for (let i = 0; i < 4; i++) {
    const y = -0.37 + i * 0.122,
      w = 0.21 + i * 0.052;
    ball(bed, i % 2 ? '#bd955f' : '#d9ad70', 0, y, 0.36, w, 0.125, 0.08);
  }
  plaque(g, 'Dome', -0.62, 0.84, 0.26, 0.42, 0.14, '#62594b');
  const cap = ball(bed, '#ddb473', 0, 0.15, 0.34, 0.49, 0.32, 0.15);
  cap.rotation.z = 0.035;
  for (const side of [-1, 1]) {
    cord(
      bed,
      '#b0885e',
      [
        [side * 0.13, 0.41, 0.406],
        [side * 0.28, 0.31, 0.444],
        [side * 0.37, 0.13, 0.439],
        [side * 0.43, 0.025, 0.402],
      ],
      0.022,
    );
    ball(bed, '#765c47', side * 0.24, 0.112, 0.476, 0.054, 0.043, 0.024);
  }
  cord(
    bed,
    '#f5cd8d',
    [
      [0, 0.43, 0.4],
      [0.008, 0.27, 0.481],
      [0, 0.05, 0.484],
    ],
    0.024,
  );
}
function amberCase(g) {
  box(g, slate, 0, 0.105, 0, 0.99, 0.21, 0.78);
  box(g, timber, 0, 0.51, -0.03, 0.65, 0.65, 0.52);
  box(g, brass, 0, 0.75, -0.03, 0.72, 0.11, 0.59);
  box(g, '#b7a68b', 0, 0.87, 0, 1.19, 0.16, 0.82);
  box(g, '#75494e', 0, 0.968, 0, 1.07, 0.053, 0.72);
  const resin = cache('relic:resin', () => {
    const o = forge(),
      a = [-0.37, -0.28, 0.13],
      b = [0.2, -0.32, 0.18],
      c = [0.4, 0.1, 0.12],
      d = [0.14, 0.47, 0.06],
      e = [-0.2, 0.38, 0.12],
      p = [-0.09, 0.02, 0.31],
      back = [-0.08, 0.03, -0.2];
    const rim = [a, b, c, d, e];
    for (let i = 0; i < 5; i++) {
      o.tri(p, rim[i], rim[(i + 1) % 5], 1, 0.91, 0.67 + i * 0.055);
      o.tri(back, rim[(i + 1) % 5], rim[i], 0.53, 0.68, 0.8);
    }
    return o.done();
  });
  lit(mesh(g, resin, stock('horn', '#efaf43', { finish: 0.88 }), 0, 1.28, -0.03), 0.4);
  stamp(
    g,
    'relic:wing-in-amber',
    [
      [-0.5, 0.25],
      [-0.1, 0.15],
      [0.34, 0.49],
      [0.27, 0.14],
      [0.48, 0.21],
      [0.2, -0.09],
      [0.4, -0.05],
      [-0.18, -0.35],
    ],
    '#9e622e',
    0.005,
    1.31,
    0.293,
    0.39,
    0.32,
  );
  for (let s of [-1, 1]) beam(g, brass, [s * 0.38, 0.97, 0.11], [s * 0.31, 1.1, 0.12], 0.038);
  box(g, ivory, 0.31, 0.991, 0.26, 0.32, 0.029, 0.115);
  plaque(g, 'Old Amber', 0, 0.58, 0.239, 0.55, 0.18, '#665b42');
  for (const x of [-0.42, 0.42]) rivet(g, x, 0.88, 0.414, 0.021);
}
function revival(g) {
  box(g, ink, 0, 0.115, 0, 1.83, 0.23, 1.03);
  box(g, teal, 0, 0.6, 0, 1.74, 0.77, 0.96);
  box(g, '#87bab1', 0, 1.025, 0, 1.86, 0.16, 1.05);
  box(g, ivory, -0.04, 0.52, 0.49, 1.32, 0.48, 0.055);
  for (let i = 0; i < 4; i++) box(g, slate, 0.26 + i * 0.103, 0.55, 0.529, 0.055, 0.24, 0.031);
  for (let x of [-0.66, 0.66]) box(g, brass, x, 0.83, 0.486, 0.092, 0.12, 0.047);
  // The revival cradle: an enamel chamber with opaque opal glass, gold ribs and a rounded pressure hatch.
  cyl(g, slate, -0.25, 1.16, 0, 0.5, 0.16, 12, 1, 1, 0.4);
  cyl(g, stock('glass', '#84c5c1'), -0.25, 1.47, 0, 0.43, 0.5, 12, 1, 0.91, 0.34);
  cyl(g, '#c3dfc8', -0.25, 1.76, 0, 0.42, 0.14, 12, 0.77, 1, 0.34);
  cyl(g, slate, -0.25, 1.86, 0, 0.29, 0.085, 12);
  for (let side of [-1, 1])
    beam(g, brass, [-0.25 + side * 0.45, 1.21, 0.04], [-0.25 + side * 0.34, 1.77, 0.04], 0.055);
  disc(g, slate, -0.25, 1.48, 0.32, 0.201, 0.075);
  disc(g, '#d1e5b8', -0.25, 1.48, 0.374, 0.15, 0.037);
  icon(g, 'leaf', teal, -0.25, 1.48, 0.396, 0.21);
  cyl(g, copper, 0.58, 1.35, -0.12, 0.18, 0.53);
  cyl(g, ivory, 0.58, 1.64, -0.12, 0.17, 0.09);
  cord(
    g,
    copper,
    [
      [0.58, 1.65, -0.12],
      [0.58, 1.93, -0.12],
      [0.23, 1.93, -0.12],
      [0.1, 1.78, -0.1],
    ],
    0.055,
  );
  disc(g, ink, 0.55, 1.25, 0.23, 0.176, 0.077);
  disc(g, ivory, 0.55, 1.25, 0.283, 0.13, 0.036);
  spar(g, red, [0.55, 1.25, 0.309], [0.62, 1.32, 0.309], 0.023);
  for (let i = 0; i < 8; i++) {
    const a = (i / 7) * PI * 1.6 - 0.8 * PI;
    const m = box(
      g,
      ink,
      0.55 + Math.sin(a) * 0.105,
      1.25 + Math.cos(a) * 0.105,
      0.306,
      0.008,
      0.026,
      0.006,
    );
    m.rotation.z = -a;
  }
  letters(g, 'Revival', -0.24, 0.71, 0.524, 0.58, 0.079, ink);
  disc(g, red, -0.47, 0.52, 0.539, 0.092, 0.045);
  disc(g, teal, -0.24, 0.52, 0.538, 0.067, 0.045);
}
function ledger(g) {
  for (let x of [-0.61, 0.61])
    for (let z of [-0.35, 0.35]) box(g, timber, x, 0.47, z, 0.13, 0.94, 0.13);
  box(g, '#987454', 0, 0.83, 0, 1.4, 0.22, 0.79);
  box(g, '#c6996a', 0, 0.98, 0, 1.54, 0.12, 0.92);
  box(g, ivory, -0.07, 1.054, 0.07, 0.84, 0.027, 0.52);
  cord(
    g,
    teal,
    [
      [-0.41, 1.077, 0.2],
      [-0.25, 1.077, 0.045],
      [-0.03, 1.077, 0.09],
      [0.13, 1.077, -0.085],
      [0.26, 1.077, -0.086],
    ],
    0.018,
  );
  for (let x of [-0.51, 0.39])
    cyl(g, '#e7cfa4', x, 1.086, 0.07, 0.064, 0.55, 8).rotation.x = PI / 2;
  box(g, stock('leather', '#6c4838'), -0.07, 1.067, -0.1, 0.86, 0.025, 0.043);
  for (let j = 0; j < 5; j++)
    box(
      g,
      stock('paint', '#8e8675'),
      0.08,
      1.071,
      0.04 + j * 0.031,
      0.14 + 0.018 * (j % 3),
      0.003,
      0.005,
    );
  const mast = group(g, -0.58, 0, -0.34);
  cyl(mast, brass, 0, 1.04, 0, 0.047, 2.08);
  gem(mast, brass, 0, 2.12, 0, 0.08, 0.1, 0.08);
  stamp(
    mast,
    'relic:cape-pennant',
    [
      [0, 0.5],
      [0.94, 0.33],
      [0.72, 0.03],
      [0.96, -0.23],
      [0, -0.44],
    ],
    '#467f86',
    0,
    1.84,
    0.02,
    0.76,
    0.44,
  );
  icon(mast, 'star', ivory, 0.25, 1.86, 0.04, 0.21);
  box(g, red, 0.54, 1.056, 0.22, 0.18, 0.04, 0.2);
}
function lifesaver(g, x, y, z, r) {
  const rim = cache('relic:buoy-arc', () => new T.TorusGeometry(1, 0.23, 6, 3, PI / 4));
  for (let i = 0; i < 8; i++) {
    const m = mesh(g, rim, i % 2 ? ivory : red, x, y, z, r, r, r);
    m.rotation.z = (i * PI) / 4;
  }
}
function berth(g) {
  for (let side of [-1, 1]) {
    const x = side * 0.86;
    cyl(g, slate, x, 0.095, 0, 0.24, 0.19);
    cyl(g, navy, x, 0.64, 0, 0.13, 0.98);
    cyl(g, brass, x, 1.16, 0, 0.16, 0.13);
    cyl(g, ivory, x, 0.8, 0, 0.139, 0.11);
    ball(g, brass, x, 1.27, 0, 0.11, 0.13, 0.11);
  }
  cord(
    g,
    '#c1a078',
    [
      [-0.86, 0.95, 0],
      [-0.54, 0.79, 0],
      [-0.18, 0.71, 0],
      [0.17, 0.72, 0],
      [0.53, 0.78, 0],
      [0.86, 0.95, 0],
    ],
    0.045,
  );
  box(g, navy, -0.59, 1.38, -0.05, 0.71, 0.39, 0.13);
  box(g, brass, -0.59, 1.59, -0.05, 0.76, 0.06, 0.16);
  stamp(
    g,
    'relic:liner-brand',
    [
      [-0.49, 0.06],
      [-0.3, 0.06],
      [-0.3, 0.29],
      [0.14, 0.29],
      [0.14, 0.06],
      [0.48, 0.06],
      [0.33, -0.22],
      [-0.32, -0.22],
    ],
    ivory,
    -0.59,
    1.37,
    0.024,
    0.51,
    0.43,
  );
  lifesaver(g, 0.7, 0.71, 0.14, 0.27);
}
// A cut jaw below the cheekbones and a wider cranium above the brow. The head reads in
// profile without adding a full animated character to a static field exhibit.
function faceShape(g, c, y, w, h, d) {
  const head = group(g, 0, y, 0);
  head.scale.set(w, h, d);
  const profile = [
    [0.29, -1],
    [0.48, -0.88],
    [0.68, -0.63],
    [0.78, -0.26],
    [0.91, 0.05],
    [0.94, 0.36],
    [0.84, 0.68],
    [0.58, 0.9],
    [0.12, 0.99],
  ];
  return turned(head, c, profile, 14);
}
function collar(g, x, y, z, w, coat) {
  for (const s of [-1, 1]) {
    const lapel = stamp(
      g,
      'folded-lapel',
      [
        [0, 0.52],
        [0.41, 0.33],
        [0.24, 0.12],
        [0.38, 0.08],
        [0, -0.5],
      ],
      coat,
      x + s * w * 0.18,
      y,
      z,
      w * 0.72,
      w * 0.85,
    );
    lapel.scale.x *= s;
  }
}
function helm(g) {
  // Put the wheel off centre so the captain reads as a character, not a sign on top of a person.
  const stand = group(g, 0.45, 0, 0.26);
  cyl(stand, timber, 0, 0.07, 0, 0.3, 0.14);
  box(stand, '#91684c', 0, 0.49, 0, 0.18, 0.8, 0.15);
  const w = group(stand, 0, 0.96, 0.078);
  ring(w, timber, 0, 0, 0, 0.39, 0.15);
  ring(w, brass, 0, 0, 0.026, 0.363, 0.045);
  for (let i = 0; i < 8; i++) {
    let a = (i * PI) / 4,
      x = Math.sin(a),
      y = Math.cos(a);
    beam(w, brass, [x * 0.07, y * 0.07, 0], [x * 0.52, y * 0.52, 0], 0.032);
    ball(w, timber, x * 0.53, y * 0.53, 0, 0.054, 0.054, 0.048);
  }
  disc(w, brass, 0, 0, 0.015, 0.104, 0.12);
  disc(w, ink, 0, 0, 0.085, 0.058, 0.035);
  const p = madeOf(group(g, -0.32, 0, -0.09, 0.07), 'cloth'),
    skin = stock('skin', '#bd805b');
  for (let s of [-1, 1]) {
    box(p, stock('leather', ink), s * 0.127, 0.044, 0.055, 0.185, 0.088, 0.31);
    ball(p, stock('leather', ink), s * 0.127, 0.107, 0.072, 0.098, 0.075, 0.147);
    cyl(p, navy, s * 0.127, 0.36, 0, 0.112, 0.46, 8, 0.91, 1);
  }
  cyl(p, '#e8dfc7', 0, 0.84, 0, 0.28, 0.53, 8, 0.88, 1, 0.22);
  box(p, navy, 0, 0.591, 0, 0.46, 0.09, 0.33);
  for (let s of [-1, 1]) {
    beam(p, ivory, [s * 0.23, 1.05, 0], [s * 0.33, 0.87, 0.06], 0.101);
    beam(p, '#f1e6cb', [s * 0.33, 0.87, 0.06], [s * 0.28, 0.84, 0.18], 0.084);
    ball(p, skin, s * 0.28, 0.84, 0.211, 0.067);
    box(p, brass, s * 0.22, 1.083, 0, 0.12, 0.048, 0.2);
  }
  for (let s of [-1, 1])
    for (let j = 0; j < 2; j++) ball(p, brass, s * 0.062, 0.78 + j * 0.153, 0.21, 0.029);
  collar(p, 0, 0.986, 0.19, 0.31, ivory);
  faceShape(p, skin, 1.3, 0.202, 0.245, 0.196);
  for (const s of [-1, 1]) {
    ball(p, skin, s * 0.187, 1.295, -0.004, 0.032, 0.057, 0.029);
    spar(
      p,
      stock('hair', '#968675'),
      [s * 0.046, 1.359, 0.18],
      [s * 0.112, 1.35, 0.155],
      0.014,
      0.012,
    );
  }
  ball(p, stock('hair', '#e3d4af'), 0, 1.19, 0.137, 0.19, 0.143, 0.084);
  for (let s of [-1, 1]) ball(p, stock('eye', ink), s * 0.078, 1.33, 0.183, 0.026, 0.023, 0.015);
  ball(p, skin, 0, 1.277, 0.197, 0.059, 0.044, 0.042);
  cyl(p, navy, 0, 1.493, 0, 0.224, 0.1, 12);
  cyl(p, ivory, 0, 1.577, -0.015, 0.256, 0.113, 10, 1, 0.88);
  ball(p, navy, 0, 1.483, 0.125, 0.213, 0.039, 0.15);
  disc(p, brass, 0, 1.548, 0.225, 0.05, 0.027);
}
function brush(g) {
  for (let i = 0; i < 3; i++) {
    const x = [-0.63, 0.05, 0.62][i],
      z = [-0.04, 0.1, -0.14][i],
      h = [1.26, 1.54, 1.21][i];
    cyl(g, timber, x, 0.18, z, 0.128, 0.36, 7, 0.81, 1);
    for (let s of [-1, 1]) {
      let a = [x, 0.3, z],
        b = [x + s * 0.2, h * 0.67, z + 0.02],
        c = [x + s * 0.34, h, z + s * 0.1];
      beam(g, timber, a, b, 0.105, 0.72);
      beam(g, '#926849', b, c, 0.072, 0.4);
      const leaves = cache(`exhibit-branch:${i}:${s}`, () => {
        const S = soft('leaf');
        leafyShoot(
          S,
          [0, 0, 0],
          i + s,
          0.45,
          random(102 + i * 73 + s),
          i === 1 ? LEAF.dusk : LEAF.bush,
          0.45,
          false,
        );
        return S.geometry();
      });
      mesh(g, leaves, '#fff', ...c);
    }
  }
  cord(
    g,
    '#d4a865',
    [
      [-0.82, 0.78, 0.12],
      [-0.44, 0.65, 0.22],
      [0.05, 0.71, 0.34],
      [0.41, 0.73, 0.15],
      [0.78, 0.94, 0.015],
    ],
    0.034,
  );
  const tag = group(g, 0.08, 0.64, 0.35);
  tag.rotation.z = -0.17;
  box(tag, red, 0, 0, 0, 0.21, 0.31, 0.038);
  box(tag, ivory, 0, 0.03, 0.024, 0.24, 0.052, 0.025);
}
function poster(g) {
  for (let x of [-0.54, 0.54]) {
    box(g, slate, x, 0.09, 0, 0.34, 0.18, 0.51);
    box(g, timber, x, 0.97, -0.06, 0.14, 1.68, 0.17);
  }
  box(g, '#683f45', 0, 1.32, 0, 1.42, 1.37, 0.28);
  box(g, brass, 0, 2.025, 0.014, 1.5, 0.088, 0.36);
  box(g, '#c46a59', 0, 1.35, 0.153, 1.28, 1.19, 0.04);
  box(g, ivory, 0, 1.33, 0.188, 1.11, 0.75, 0.025);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.33;
    box(g, navy, x, 1.33, 0.211, 0.27, 0.46, 0.029);
    icon(g, i === 1 ? 'star' : 'diamond', i === 1 ? brass : '#e8b6a1', x, 1.33, 0.234, 0.21);
  }
  letters(g, 'Game Corner', 0, 1.79, 0.205, 0.96, 0.105, ivory);
  for (const x of [-0.57, 0.57]) for (const y of [0.82, 1.87]) rivet(g, x, y, 0.181, 0.023);
  box(g, ink, 0.43, 0.847, 0.176, 0.28, 0.17, 0.049);
  const corner = stamp(
    g,
    'relic:peeled-paper',
    [
      [-0.5, 0.5],
      [0.5, 0.5],
      [-0.5, -0.5],
    ],
    '#f7daab',
    0.36,
    0.907,
    0.24,
    0.32,
    0.31,
  );
  corner.rotation.set(-0.33, 0.2, 0.12);
  box(g, timber, 0, 0.609, 0.025, 0.9, 0.08, 0.31);
}
function bell(g) {
  base(g, '#8c8587', 0.91, 0.16, 0.6);
  box(g, '#c2b2a1', 0, 0.235, 0, 1.57, 0.15, 0.89);
  for (let s of [-1, 1]) {
    box(g, '#6f626a', s * 0.59, 0.96, -0.06, 0.15, 1.36, 0.19);
    box(g, '#b3a197', s * 0.59, 0.4, -0.06, 0.24, 0.22, 0.29);
  }
  box(g, timber, 0, 1.66, -0.07, 1.51, 0.16, 0.28);
  box(g, '#867891', 0, 1.79, -0.055, 1.72, 0.11, 0.42);
  box(g, brass, 0, 1.86, -0.055, 1.48, 0.057, 0.29);
  ring(g, brass, 0, 1.52, 0, 0.112, 0.19);
  const shape = cache(
    'relic:bell',
    () =>
      new T.LatheGeometry(
        [
          [0.075, 0.52],
          [0.155, 0.49],
          [0.205, 0.39],
          [0.23, 0.18],
          [0.31, 0.09],
          [0.355, 0.061],
          [0.355, 0.014],
          [0.295, 0],
          [0.246, 0.068],
          [0.163, 0.29],
          [0.059, 0.4],
        ].map(([r, h]) => new T.Vector2(r, h)),
        16,
      ),
  );
  mesh(g, shape, '#c29c66', 0, 0.937, 0);
  cyl(g, '#8c705c', 0, 1.05, 0, 0.06, 0.32, 8);
  ball(g, brass, 0, 0.902, 0, 0.085);
  cord(
    g,
    '#aa7d80',
    [
      [0, 0.9, 0],
      [0.04, 0.72, 0.025],
      [-0.03, 0.59, 0.057],
    ],
    0.026,
  );
  for (let j = 0; j < 3; j++) {
    const x = 0.43 + j * 0.1;
    beam(g, '#719164', [x, 0.3, 0.23], [x + 0.03, 0.51 + j * 0.037, 0.21], 0.015);
    gem(g, j === 1 ? '#e8d1cd' : lilac, x + 0.03, 0.55 + j * 0.037, 0.21, 0.072, 0.085, 0.063);
  }
}
function fuji(g) {
  const jacket = stock('cloth', '#e3d3b1'),
    skin = stock('skin', '#bc895f'),
    hair = stock('hair', '#d6ceb6');
  for (let x of [-0.37, 0.37])
    for (let z of [-0.16, 0.18]) box(g, timber, x, 0.232, z, 0.086, 0.464, 0.087);
  box(g, stock('wood', '#a77b56'), 0, 0.49, -0.01, 1.02, 0.11, 0.49);
  for (let s of [-1, 1]) {
    box(g, stock('leather', ink), s * 0.15, 0.047, 0.27, 0.205, 0.094, 0.327);
    ball(g, stock('leather', ink), s * 0.15, 0.101, 0.271, 0.103, 0.067, 0.154);
    beam(g, '#647868', [s * 0.15, 0.49, 0.24], [s * 0.15, 0.16, 0.18], 0.103);
    ball(g, '#647868', s * 0.145, 0.54, 0.09, 0.14, 0.14, 0.23);
  }
  cyl(g, jacket, 0, 0.81, -0.03, 0.27, 0.48, 8, 0.87, 1, 0.22);
  box(g, '#548171', 0, 0.98, 0.135, 0.13, 0.22, 0.069);
  for (let s of [-1, 1]) {
    beam(g, jacket, [s * 0.216, 0.97, -0.028], [s * 0.3, 0.78, 0.045], 0.097);
    beam(g, jacket, [s * 0.3, 0.78, 0.045], [s * 0.26, 0.73, 0.18], 0.082);
    ball(g, skin, s * 0.26, 0.72, 0.2, 0.078);
  }
  collar(g, 0, 0.939, 0.132, 0.31, jacket);
  faceShape(g, skin, 1.22, 0.219, 0.254, 0.202); // bald crown, silver temples and a lidded glance
  for (let s of [-1, 1]) {
    ball(g, hair, s * 0.19, 1.23, -0.046, 0.081, 0.129, 0.134);
    ball(g, skin, s * 0.216, 1.19, 0.04, 0.051, 0.065, 0.063);
    spar(g, hair, [s * 0.045, 1.267, 0.192], [s * 0.131, 1.27, 0.159], 0.025);
    spar(g, ink, [s * 0.05, 1.231, 0.2], [s * 0.104, 1.224, 0.183], 0.02);
  }
  ball(g, skin, 0, 1.198, 0.212, 0.055, 0.046, 0.043);
  ball(g, hair, 0, 1.141, 0.182, 0.095, 0.04, 0.038);
  beam(g, stock('wood', '#8f684a'), [0.273, 0.018, 0.27], [0.263, 0.726, 0.235], 0.032);
  ball(g, brass, 0.264, 0.739, 0.235, 0.051);
  cyl(g, '#a56f5c', -0.66, 0.14, 0.03, 0.18, 0.28, 8, 1, 0.7);
  for (let i = 0; i < 3; i++) {
    const x = -0.68 + (i - 1) * 0.079;
    beam(g, '#708754', [-0.66, 0.25, 0.03], [x, 0.39 + i * 0.033, 0.04], 0.019);
    ball(g, i === 1 ? ivory : '#e4a3a0', x, 0.431 + i * 0.033, 0.04, 0.081, 0.089, 0.069);
  }
}
function conductor(g) {
  base(g, '#626c72', 0.91, 0.2, 0.73);
  cyl(g, '#a8a68c', 0, 0.24, 0, 0.78, 0.14, 8, 1, 0.96, 0.59);
  for (let s of [-1, 1]) {
    const x = s * 0.58;
    cyl(g, slate, x, 0.49, -0.06, 0.15, 0.4);
    for (let i = 0; i < 4; i++)
      cyl(g, i % 2 ? '#77a9a0' : '#a7c5b2', x, 0.47 + i * 0.12, -0.06, 0.164, 0.077, 9, 1, 0.8);
    beam(g, copper, [x, 0.83, -0.06], [s * 0.68, 1.13, -0.06], 0.057);
    beam(g, brass, [s * 0.68, 1.13, -0.06], [s * 0.49, 1.3, -0.06], 0.045);
  }
  cyl(g, ink, 0, 0.57, -0.13, 0.252, 0.51, 8, 0.85, 1);
  for (let i = 0; i < 4; i++) cyl(g, copper, 0, 0.43 + i * 0.108, -0.13, 0.254, 0.049, 10);
  cyl(g, '#d4b86a', 0, 1.34, -0.13, 0.078, 1.09, 6, 0.65, 1);
  gem(g, '#f1cc61', 0, 1.96, -0.13, 0.148, 0.245, 0.148, 0.6);
  const zig = stamp(
    g,
    'relic:struck-bolt',
    [
      [0.04, 0.62],
      [0.35, 0.59],
      [0.1, 0.12],
      [0.34, 0.16],
      [-0.32, -0.61],
      [-0.16, -0.05],
      [-0.42, -0.09],
    ],
    '#f2bf58',
    0,
    1.27,
    0.05,
    1.2,
    1.15,
  );
  zig.rotation.y = -0.1;
  box(g, slate, 0, 0.338, 0.43, 0.61, 0.061, 0.2);
  for (const s of [-1, 1]) rivet(g, s * 0.46, 0.316, -0.17, 0.037, copper, 'up');
  plaque(g, 'High Voltage', 0, 0.248, 0.563, 0.66, 0.128, '#635d43');
}
function icewing(g) {
  base(g, '#74959e', 0.95, 0.19, 0.64);
  cyl(g, '#b9d4cd', 0, 0.245, -0.01, 0.79, 0.14, 7, 0.85, 1, 0.56);
  const shard = cache('relic:ice-feather', () => {
    const o = forge(),
      a = [0, 0, 0.08],
      l = [-0.13, 0.38, 0.03],
      r = [0.14, 0.34, 0.035],
      k = [0.025, 0.58, 0.14],
      t = [0.05, 1, 0],
      v = [0, 0.48, -0.1];
    o.tri(a, l, k, 0.69, 0.86, 1);
    o.tri(a, k, r, 0.66, 0.98, 0.79);
    o.tri(l, t, k, 0.83, 1, 0.98);
    o.tri(k, t, r, 0.96, 1, 0.74);
    o.tri(a, v, l, 0.57, 0.75, 0.68);
    o.tri(a, r, v, 0.62, 0.65, 0.73);
    o.tri(l, v, t, 0.72, 0.77, 0.91);
    o.tri(v, r, t, 0.81, 0.7, 0.94);
    return o.done();
  });
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const m = mesh(
        g,
        shard,
        ['#8cc2d4', '#a4d9e2', '#d3e8dc'][j],
        s * (0.22 + 0.14 * j),
        0.32 + j * 0.075,
        -0.1 + j * 0.105,
        1.12,
        1.86 - j * 0.29,
        0.97,
      );
      m.rotation.z = -s * (0.23 + j * 0.17);
    }
  gem(g, '#7cb3c5', 0, 0.83, 0.11, 0.255, 0.55, 0.215);
  gem(g, '#dfeddc', 0.015, 1.01, 0.18, 0.159, 0.29, 0.101);
}
function brazier(g) {
  base(g, '#625b58', 0.84, 0.19, 0.75);
  cyl(g, slate, 0, 0.38, 0, 0.49, 0.28, 7, 0.72, 1);
  cyl(g, '#8f6656', 0, 0.67, 0, 0.35, 0.39, 7, 0.89, 1);
  cyl(g, copper, 0, 0.88, 0, 0.45, 0.13, 8, 1, 0.78);
  cyl(g, '#836052', 0, 1.08, 0, 0.72, 0.35, 9, 1, 0.6);
  cyl(g, brass, 0, 1.26, 0, 0.73, 0.09, 9);
  cyl(g, '#693e3a', 0, 1.3, 0, 0.63, 0.04, 9);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    gem(
      g,
      i % 2 ? '#e48c4d' : '#bd6541',
      Math.sin(a) * 0.33,
      1.34,
      Math.cos(a) * 0.3,
      0.18,
      0.11,
      0.17,
      0.8,
    );
  }
  const flame = cache('relic:flame', () => {
    const o = forge(),
      a = [-0.22, 0, 0.03],
      b = [0.21, 0, 0.02],
      f = [-0.28, 0.38, 0.025],
      v = [0.18, 0.43, -0.03],
      k = [-0.035, 0.36, 0.18],
      t = [0.21, 1, -0.035],
      h = [-0.067, 0.32, -0.13];
    o.tri(a, b, k, 0.75, 0.78, 0.99);
    o.tri(a, k, f, 0.67, 0.97, 0.82);
    o.tri(k, b, v, 1, 0.79, 0.84);
    o.tri(f, k, t, 0.8, 1, 0.97);
    o.tri(k, v, t, 0.97, 0.75, 0.94);
    o.tri(h, a, f, 0.57, 0.63, 0.75);
    o.tri(h, v, b, 0.59, 0.79, 0.66);
    o.tri(h, b, a, 0.65, 0.73, 0.68);
    o.tri(f, t, h, 0.77, 0.99, 0.68);
    o.tri(h, t, v, 0.67, 0.92, 0.74);
    return o.done(50);
  });
  for (const [x, z, angle, h, c] of [
    [-0.3, -0.04, 0.5, 0.69, '#d56f49'],
    [0.27, -0.09, -0.31, 0.75, '#d87a46'],
    [-0.03, -0.04, 0.12, 1.0, '#f5aa52'],
    [0.01, 0.19, -0.18, 0.57, '#f3cf71'],
  ]) {
    const m = lit(mesh(g, flame, stock('ember', c), x, 1.28, z, 1, h, 1));
    m.rotation.z = angle;
  }
}
function caveSeal(g) {
  base(g, '#746b80', 1.16, 0.16, 0.63);
  const shade = ['#70677f', '#817c91', '#91879c', '#76758a'];
  // A real opening between the two columns, darkened at the rear; the violet inlay is the old warden's seal.
  stamp(
    g,
    'relic:cave-shadow',
    [
      [-0.72, 0],
      [-0.65, 0.74],
      [-0.35, 1.16],
      [0.12, 1.36],
      [0.59, 0.98],
      [0.75, 0.5],
      [0.76, 0],
    ],
    '#414253',
    0,
    0.14,
    -0.27,
    1.19,
    1.14,
  );
  for (let i = 0; i < 9; i++) {
    const a = (i * PI) / 8,
      m = rock(
        g,
        shade[i % 4],
        0.91 * Math.cos(a),
        0.42 + 1.16 * Math.sin(a),
        -0.035,
        0.38,
        0.4,
        0.43,
        0.13 * i,
      );
    m.rotation.z = a * 0.47;
  }
  for (let s of [-1, 1]) rock(g, shade[s + 1], s * 0.85, 0.37, 0.21, 0.48, 0.37, 0.41, s * 0.32);
  gem(g, lilac, 0, 1.62, 0.315, 0.23, 0.32, 0.108, 0.8);
  gem(g, '#ddc8d8', 0, 1.68, 0.381, 0.11, 0.17, 0.055, 0.8);
  const disk = group(g, 0.008, 0.82, 0.035);
  ring(disk, '#ad98b8', 0, 0, 0, 0.29, 0.125);
  disk.rotation.y = -0.27;
  gem(disk, '#be9cc7', 0, 0, 0, 0.11, 0.17, 0.079, 0.6);
  box(g, '#c1afb9', -0.65, 0.66, 0.476, 0.2, 0.064, 0.039);
}
const exhibitStock = {
  helix: 'rock',
  dome: 'rock',
  amber: 'wood',
  revival: 'metal',
  ledger: 'wood',
  berth: 'metal',
  helm: 'wood',
  brush: 'bark',
  poster: 'paint',
  bell: 'metal',
  fuji: 'cloth',
  conductor: 'metal',
  icewing: 'glass',
  brazier: 'metal',
  'cave-seal': 'rock',
};
const makers = {
  helix,
  dome,
  amber: amberCase,
  revival,
  ledger,
  berth,
  helm,
  brush,
  poster,
  bell,
  fuji,
  conductor,
  icewing,
  brazier,
  'cave-seal': caveSeal,
};
/** A fresh Group each time, so hiding an exhausted dig never hides another site. */
export function makeRelic(kind) {
  const g = new T.Group();
  g.name = `Field exhibit: ${kind}`;
  g.userData = { kind, front: '+Z' };
  if (Object.hasOwn(makers, kind)) makers[kind](g);
  else {
    base(g, slate, 0.52, 0.19);
    rock(g, stone, 0, 0.57, 0, 0.37, 0.56, 0.28);
    gem(g, brass, 0, 0.86, 0.19, 0.11, 0.17, 0.055);
  }
  return finishScenery(g, exhibitStock[kind] ?? 'rock');
}
