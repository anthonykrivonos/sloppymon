import * as THREE from 'three';
import {
  PI,
  TAU,
  random,
  cache,
  forge,
  group,
  mesh,
  tint,
  box,
  cyl,
  ball,
  beam,
  spar,
  roof,
  vault,
  hip,
  disc,
  ring,
  icon,
  emblem,
  fieldBall,
  white,
  cream,
  ink,
  timber,
  brass,
} from './kit.js';
import { tree, shrub, blade, bloom, grass, fern, flowers, stump } from './plants.js';
const wood = '#ae855e',
  woodLite = '#cbab7b',
  iron = '#56706b',
  stone = '#9f9d90';

function rockGeo(v) {
  return cache('rugged-stone:' + v, () => {
    const o = forge(),
      r = random(v + 48),
      n = 7,
      p = (a, rad, y) => [Math.cos(a) * rad, y, Math.sin(a) * rad],
      A = [],
      B = [],
      C = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        s = 0.84 + r() * 0.2;
      A.push(p(a, 0.72 * s, 0));
      B.push(p(a + 0.13, s, 0.26 + r() * 0.18));
      C.push(p(a - 0.04, 0.54 * s, 0.67 + r() * 0.17));
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        s = 0.76 + r() * 0.22;
      o.quad(A[i], B[i], B[j], A[j], s * 0.64, s * 0.86, s * 0.84, s * 0.66);
      o.tri(B[i], C[i], C[j], s * 0.83, s * 0.97, s);
      o.tri(B[i], C[j], B[j], s * 0.8, s * 0.95, s * 0.84);
      o.tri(C[i], [0.13, 0.91, -0.055], C[j], s * 0.97, 1, s);
      o.tri([0, 0, 0], A[i], A[j], s * 0.6);
    }
    return o.done();
  });
}
function stoneMass(g, v, c, x, y, z, w, h, d, turn = 0) {
  const m = mesh(g, rockGeo(((v % 4) + 4) % 4), c, x, y, z, w, h, d);
  m.rotation.y = turn;
  return m;
}
function rocks(g, v, big) {
  const r = random(v + 192),
    c = ['#b4ac92', '#a9afa0', '#b4a397', '#aca99d'][(v >>> 0) % 4],
    s = big ? 1.23 : 0.64,
    a = r() * TAU;
  stoneMass(g, v, c, 0, 0, 0, 1.03 * s, 0.98 * s, 0.84 * s, a);
  stoneMass(
    g,
    v + 1,
    tint(c, '#899481', 0.23),
    s * 0.64,
    0,
    s * 0.25,
    0.56 * s,
    0.48 * s,
    0.57 * s,
    -a,
  );
  if (big)
    stoneMass(
      g,
      v + 2,
      tint(c, cream, 0.11),
      -0.65 * s,
      0,
      -0.13 * s,
      0.51 * s,
      0.61 * s,
      0.62 * s,
      a + 1.2,
    );
}
function mineralGeo(v) {
  return cache('crystal-tip:' + v, () => {
    const o = forge(),
      n = 5,
      vx = 0.18,
      zz = -0.12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        p = (angle, r, h) => [Math.cos(angle) * r, h, Math.sin(angle) * r],
        A = p(a, 0.81, 0),
        B = p(b, 0.81, 0),
        C = p(b, 1, 0.71 + (i % 2) * 0.07),
        D = p(a, 1, 0.71 + ((i + 1) % 2) * 0.07),
        T = [vx, 1, zz],
        s = 0.62 + (0.31 * ((i + v) % n)) / (n - 1);
      o.quad(A, D, C, B, s * 0.59, s, s * 0.96, s * 0.64);
      o.tri(D, T, C, s, 1, s * 0.88);
    }
    return o.done();
  });
}
function crystals(g, v) {
  const r = random(v + 300);
  stoneMass(g, v, '#8e9794', 0, 0, 0, 0.97, 0.29, 0.78, r() * TAU);
  let a = r() * TAU;
  for (let i = 0; i < 5; i++) {
    const b = a + (i * TAU) / 5,
      d = i === 0 ? 0 : 0.34 + r() * 0.17,
      h = i === 0 ? 1.69 : 1.0 + r() * 0.48;
    const m = mesh(
      g,
      mineralGeo(i % 3),
      ['#b7badb', '#8abbbf', '#b0a5ce', '#9fd0cc', '#b9b2d7'][i],
      d * Math.sin(b),
      0.09,
      d * Math.cos(b),
      i === 0 ? 0.25 : 0.18,
      h,
      i === 0 ? 0.24 : 0.17,
    );
    m.rotation.set(i === 0 ? 0.095 : 0.15 + r() * 0.24, b, 0, 'YXZ');
  }
}
function sign(g, v, opts) {
  const c = opts.color ?? '#587369';
  for (const x of [-0.55, 0.55]) {
    box(g, timber, x, 0.78, 0, 0.15, 1.56, 0.16);
    box(g, woodLite, x, 0.18, 0, 0.19, 0.15, 0.2);
  }
  box(g, timber, 0, 1.56, 0, 1.96, 0.8, 0.2);
  box(g, c, 0, 1.56, 0.119, 1.79, 0.64, 0.072);
  box(g, woodLite, 0, 1.99, 0, 2.09, 0.12, 0.28);
  box(g, woodLite, 0, 1.12, 0.015, 1.99, 0.073, 0.23);
  const mark = /moon|tunnel|cave/i.test(opts.label ?? '')
    ? 'stone'
    : /forest|zone|park/i.test(opts.label ?? '')
      ? 'leaf'
      : /port|coast|sea/i.test(opts.label ?? '')
        ? 'drop'
        : 'diamond';
  icon(g, mark, '#e9cf92', -0.52, 1.56, 0.169, 0.36);
  const dx = v % 2 === 0 ? 1 : -1;
  box(g, cream, 0.24, 1.57, 0.17, 0.57, 0.092, 0.06);
  for (const j of [-1, 1])
    spar(
      g,
      cream,
      [0.25 + 0.25 * dx, 1.57, 0.17],
      [0.25 + 0.08 * dx, 1.57 + j * 0.15, 0.17],
      0.092,
      0.057,
    );
  for (const x of [-0.78, 0.78]) disc(g, brass, x, 1.57, 0.165, 0.04, 0.035, 7);
  box(g, '#947458', 0, 1.59, -0.13, 1.66, 0.083, 0.097);
}
function fence(g, v) {
  const c = v % 4 === 3 ? '#b89d71' : '#eadcc0',
    t = tint(c, '#81775f', 0.22);
  for (const y of [0.42, 0.81]) box(g, t, 0, y, -0.065, 2.62, 0.128, 0.13);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.54,
      H = i % 4 === 0 ? 1.28 : 1.09;
    box(g, c, x, H * 0.5, 0, 0.22, H, 0.17);
    cyl(g, c, x, H + 0.078, 0, 0.157, 0.17, 4, 0, 1, 0.123).rotation.y = PI / 4;
    box(g, t, x, 0.81, 0.096, 0.07, 0.069, 0.03);
  }
}
function lamp(g, v) {
  const c = v % 3 === 2 ? '#7b7e73' : '#566d69';
  cyl(g, '#a9a391', 0, 0.14, 0, 0.3, 0.28, 8);
  cyl(g, c, 0, 0.4, 0, 0.205, 0.27, 8, 0.78, 1);
  cyl(g, c, 0, 1.57, 0, 0.102, 2.15, 8, 0.75, 1);
  for (const [y, r] of [
    [0.65, 0.136],
    [2.45, 0.129],
    [2.56, 0.16],
  ])
    cyl(g, '#a69a76', 0, y, 0, r, 0.085, 8);
  cyl(g, c, 0, 2.68, 0, 0.25, 0.2, 6, 1, 0.54);
  cyl(g, '#f3ce82', 0, 2.99, 0, 0.272, 0.53, 6, 1, 0.78);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    beam(
      g,
      c,
      [0.215 * Math.sin(a), 2.73, 0.215 * Math.cos(a)],
      [0.271 * Math.sin(a), 3.255, 0.271 * Math.cos(a)],
      0.024,
      1,
      4,
    );
  }
  cyl(g, c, 0, 3.29, 0, 0.38, 0.12, 6);
  cyl(g, c, 0, 3.44, 0, 0.38, 0.24, 6, 0.16, 1);
  ball(g, brass, 0, 3.61, 0, 0.076);
}
function mailbox(g, v, opts) {
  const c = opts.color ?? (v % 2 ? '#638c94' : '#ad6653');
  box(g, wood, 0, 0.59, 0, 0.19, 1.18, 0.22);
  box(g, timber, 0, 1.0, 0.01, 0.29, 0.13, 0.81);
  box(g, c, 0, 1.3, 0, 0.61, 0.46, 0.75);
  const a = group(g, 0, 1.52, 0, PI / 2);
  vault(a, 0, 0, 0, 0.78, 0.62, 0.25, c, 0);
  box(g, tint(c, ink, 0.24), 0, 1.3, 0.387, 0.5, 0.36, 0.055);
  box(g, cream, 0, 1.4, 0.427, 0.34, 0.063, 0.05);
  disc(g, brass, 0, 1.22, 0.422, 0.055, 0.051, 8);
  box(g, ink, 0.334, 1.63, -0.085, 0.047, 0.38, 0.053);
  box(g, '#d68557', 0.335, 1.82, -0.005, 0.051, 0.17, 0.21);
}
function bench(g, v) {
  const boards = v % 2 ? '#b79264' : '#b68d64';
  for (const x of [-0.76, 0.76]) {
    for (const z of [-0.25, 0.24]) {
      box(g, iron, x, 0.27, z, 0.113, 0.54, 0.13);
      box(g, iron, x, 0.045, z, 0.22, 0.09, 0.19);
    }
    box(g, iron, x, 0.5, 0.005, 0.14, 0.15, 0.81);
    spar(g, iron, [x, 0.3, -0.19], [x, 1.19, -0.42], 0.1, 0.1);
  }
  for (let i = 0; i < 4; i++)
    box(g, i % 2 === 0 ? boards : '#c3a377', 0, 0.59, -0.3 + i * 0.2, 2.1, 0.096, 0.18);
  for (let i = 0; i < 2; i++) {
    const m = box(
      g,
      i ? boards : '#caa77c',
      0,
      0.87 + i * 0.25,
      -0.375 - i * 0.046,
      2.15,
      0.193,
      0.1,
    );
    m.rotation.x = -0.19;
    for (const s of [-1, 1])
      disc(g, iron, s * 0.76, 0.87 + i * 0.25, -0.307 - i * 0.046, 0.027, 0.031, 6);
  }
}
function crate(g, v) {
  const c = v % 2 ? '#b69568' : '#b79162';
  box(g, c, 0, 0.51, 0, 1.04, 1.02, 0.95);
  for (const s of [-1, 1]) {
    const f = group(g, 0, 0, s * 0.477, s < 0 ? PI : 0);
    for (const x of [-0.43, 0.43]) box(f, woodLite, x, 0.5, 0.034, 0.13, 0.98, 0.1);
    for (const y of [0.115, 0.895]) box(f, woodLite, 0, y, 0.04, 1.03, 0.137, 0.11);
    spar(f, '#c9a777', [-0.371, 0.18, 0.066], [0.365, 0.828, 0.066], 0.102, 0.083);
    for (const x of [-0.18, 0.18]) box(f, '#94724f', x, 0.51, 0.02, 0.016, 0.91, 0.027);
  }
  for (const s of [-1, 1]) {
    box(g, woodLite, s * 0.515, 0.5, 0, 0.11, 0.97, 0.12);
    box(g, '#96734f', s * 0.31, 1.031, 0, 0.021, 0.023, 0.89);
  }
}
function kegGeo(v) {
  return cache('barrel-staves:' + v, () => {
    const o = forge(),
      n = 12,
      P = (i, r, y) => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r],
      rings = [
        [0.76, 0],
        [0.88, 0.13],
        [1, 0.46],
        [0.94, 0.78],
        [0.78, 1],
      ];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rings.length - 1; j++) {
        const [r, y] = rings[j],
          [R, Y] = rings[j + 1],
          s = 0.83 + (0.16 * ((i * 3 + v) % 7)) / 6;
        o.quad(
          P(i + 0.028, r, y),
          P(i + 0.028, R, Y),
          P(i + 0.974, R, Y),
          P(i + 0.974, r, y),
          s * 0.84,
          s,
          s,
          s * 0.89,
        );
      }
    return o.done();
  });
}
function barrel(g, v) {
  mesh(g, kegGeo(v % 2), '#b7976f', 0, 0, 0, 0.54, 1.1, 0.54);
  cyl(g, '#977552', 0, 1.086, 0, 0.404, 0.035, 12);
  for (const [y, rad] of [
    [0.15, 0.487],
    [0.83, 0.528],
    [1.06, 0.456],
  ])
    cyl(g, '#7b8071', 0, y, 0, rad, 0.105, 12);
  for (const z of [-0.19, 0.03, 0.23])
    box(g, '#b4936b', 0, 1.11, z, z === 0.23 ? 0.57 : 0.66, 0.024, 0.025);
  cyl(g, timber, 0.2, 1.121, 0.035, 0.055, 0.022, 8);
}
function boatBody() {
  return cache('fishing-skiff', () => {
    const o = forge(),
      stations = [
        [-1.98, 0, 0.88],
        [-1.48, 0.59, 0.62],
        [-0.67, 0.85, 0.54],
        [0.38, 0.86, 0.53],
        [1.13, 0.66, 0.58],
        [1.96, 0.0, 0.83],
      ],
      c = (s) => {
        const t = new THREE.Color(s);
        return [t.r, t.g, t.b];
      },
      colors = ['#557f7e', '#779895', '#d6be93', '#b89974', '#927454'].map(c);
    for (let i = 0; i < stations.length - 1; i++) {
      let [z, w, h] = stations[i],
        [Z, W, H] = stations[i + 1];
      for (const side of [-1, 1]) {
        const P = (w, h, z) => [side * w, h, z],
          A = P(w * 0.12, 0.025, z),
          B = P(W * 0.12, 0.025, Z),
          D = P(w * 0.7, h * 0.5, z),
          C = P(W * 0.7, H * 0.5, Z),
          E = P(w, h, z),
          F = P(W, H, Z),
          J = P(w * 0.88, h + 0.025, z),
          I = P(W * 0.88, H + 0.025, Z),
          K = P(w * 0.56, 0.24, z),
          L = P(W * 0.56, 0.24, Z);
        o.quad(A, B, C, D, colors[0]);
        o.quad(D, C, F, E, colors[1]);
        o.quad(E, F, I, J, colors[2]);
        o.quad(J, I, L, K, colors[3]);
        o.quad(K, L, [0, 0.2, Z], [0, 0.2, z], colors[4]);
      }
    }
    return o.done();
  });
}
function boat(g, v) {
  mesh(g, boatBody(), '#fff', 0, 0, 0);
  box(g, '#8b7660', 0, 0.059, 0, 0.2, 0.118, 2.74);
  for (const z of [-0.93, -0.14, 0.7]) {
    box(g, v % 2 ? '#bda17a' : '#b69a73', 0, 0.47, z, z === -0.93 ? 1.28 : 1.49, 0.1, 0.28);
  }
  beam(g, woodLite, [-0.55, 0.54, -1.17], [0.56, 0.63, 1.19], 0.045, 0.86, 7);
  const paddle = box(g, woodLite, 0.62, 0.636, 1.28, 0.21, 0.069, 0.47);
  paddle.rotation.y = 0.4;
  for (const s of [-1, 1]) {
    const m = ring(g, brass, s * 0.84, 0.56, 0.27, 0.093, 0.17);
    m.rotation.y = PI / 2;
  }
}
function dock(g, v) {
  const n = 11,
    w = 2.48;
  for (let j = 0; j < n; j++) {
    const z = (j - (n - 1) / 2) * 0.32;
    box(g, [wood, woodLite, '#b8946e'][(j + (v >>> 0)) % 3], 0, 0.63, z, w, 0.17, 0.3);
    if (j % 3 === 0) for (const s of [-1, 1]) cyl(g, iron, s * 1.04, 0.724, z, 0.036, 0.017, 6);
  }
  for (const x of [-1.02, 1.02]) {
    box(g, timber, x, 0.49, 0, 0.18, 0.19, 3.64);
    for (const z of [-1.49, 1.49]) {
      cyl(g, timber, x, 0.56, z, 0.134, 1.12, 9);
      cyl(g, woodLite, x, 1.14, z, 0.151, 0.086, 9);
      for (const y of [0.81, 0.87]) cyl(g, '#c6b289', x, y, z, 0.148, 0.043, 9);
    }
  }
}
function tomb(g, v) {
  box(g, '#9b9a90', 0, 0.13, 0, 1.18, 0.26, 0.85);
  box(g, '#bbb9a8', 0, 0.3, 0, 0.95, 0.14, 0.64);
  const a = group(g, 0, 0, 0);
  box(a, '#b2b1a4', 0, 0.82, -0.03, 0.77, 0.97, 0.34);
  const top = group(a, 0, 1.28, -0.03, PI / 2);
  vault(top, 0, 0, 0, 0.34, 0.77, 0.34, '#b2b1a4');
  disc(a, '#96978e', 0, 1.13, 0.156, 0.196, 0.057, 12);
  icon(a, v % 2 ? 'leaf' : 'star', '#d8d0ad', 0, 1.13, 0.191, 0.25);
  for (const [y, w] of [
    [0.8, 0.48],
    [0.7, 0.34],
  ])
    box(a, '#8e9289', 0, y, 0.16, w, 0.027, 0.034);
  bloom(g, '#d6a2b3', -0.32, 0.41, 0.28, 0.12, 0.2, 0.2);
}
function stoneBird(g) {
  const light = '#bbc1ac',
    dark = '#939e95';
  cyl(g, '#90998e', 0, 0.16, 0, 0.58, 0.32, 8, 1, 1, 0.49);
  cyl(g, '#b0b4a2', 0, 0.52, 0, 0.44, 0.45, 8, 0.86, 1, 0.37);
  cyl(g, '#c4c6af', 0, 0.79, 0, 0.48, 0.13, 8);
  for (const s of [-1, 1])
    beam(g, dark, [s * 0.15, 0.85, 0.08], [s * 0.11, 1.12, 0], 0.075, 0.88, 6);
  const low = cache('bird-stone', () => new THREE.IcosahedronGeometry(1, 0));
  mesh(g, low, light, 0, 1.4, -0.02, 0.46, 0.59, 0.37);
  mesh(g, low, light, 0, 1.95, 0.092, 0.305, 0.335, 0.289);
  beam(g, '#a4ac98', [0, 1.93, 0.33], [0, 1.88, 0.58], 0.127, 0.02, 5);
  for (const s of [-1, 1]) {
    const m = mesh(g, low, dark, s * 0.45, 1.59, -0.065, 0.177, 0.7, 0.28);
    m.rotation.z = -s * 0.62;
    mesh(g, low, '#c5c8b4', s * 0.53, 1.77, -0.042, 0.13, 0.46, 0.22).rotation.z = -s * 0.68;
  }
  const tail = mesh(g, low, dark, 0, 1.12, -0.33, 0.22, 0.16, 0.48);
  tail.rotation.x = -0.44;
}
function flag(g, v, opts) {
  cyl(g, '#999d8c', -0.12, 0.12, 0, 0.3, 0.24, 8);
  cyl(g, woodLite, -0.12, 1.68, 0, 0.073, 3.22, 8, 0.8, 1);
  ball(g, brass, -0.12, 3.36, 0, 0.11);
  const geom = cache('banner-cloth', () => {
    const o = forge(),
      p = (i, j) => {
        const t = i / 6,
          z = 0.15 * Math.sin(t * 8 - 0.3);
        return [
          t,
          j * 0.79 - t * 0.14 - (j === 0 ? 0.055 * Math.sin(PI * t) : 0),
          z + (1 - j) * 0.062 * Math.sin(t * 7),
        ];
      };
    for (let i = 0; i < 6; i++) {
      const s = 0.85 + (i % 3) * 0.05;
      o.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), s * 0.9, s * 0.88, s, s);
    }
    return o.done();
  });
  mesh(g, geom, opts.color ?? (v % 2 ? '#b07369' : '#8185a9'), -0.06, 2.34, 0, 1.29, 1, 1);
  icon(g, 'diamond', cream, 0.23, 2.7, 0.2, 0.215);
  icon(group(g, 0.23, 2.7, 0.095, PI), 'diamond', cream, 0, 0, 0, 0.2);
}
function wellStone() {
  return cache('well-course', () => {
    const o = forge(),
      n = 12;
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < n; i++) {
        const p = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r],
          a = ((i + 0.04 + j * 0.5) / n) * TAU,
          b = ((i + 0.96 + j * 0.5) / n) * TAU,
          Y = j * 0.3,
          y = Y + 0.28,
          s = 0.78 + ((i * 3 + j * 5) % 7) * 0.032,
          A = p(a, 0.92, Y),
          B = p(b, 0.92, Y),
          C = p(b, 0.92, y),
          D = p(a, 0.92, y),
          I = p(a, 0.68, y),
          J = p(b, 0.68, y);
        o.quad(A, D, C, B, s * 0.81, s, s, s * 0.8);
        o.quad(D, I, J, C, s);
        o.quad(p(a, 0.68, Y), p(b, 0.68, Y), J, I, s * 0.68);
        o.quad(A, p(a, 0.68, Y), I, D, s * 0.79);
        o.quad(B, C, J, p(b, 0.68, Y), s * 0.77);
      }
    return o.done();
  });
}
function well(g, v) {
  mesh(g, wellStone(), '#b7b19e');
  cyl(g, '#699390', 0, 0.22, 0, 0.69, 0.065, 16);
  for (const x of [-0.83, 0.83]) {
    box(g, timber, x, 1.48, 0, 0.16, 2.94, 0.22);
    box(g, woodLite, x, 0.96, 0, 0.23, 0.095, 0.27);
    spar(g, wood, [x, 2.43, 0], [x * 0.51, 2.83, 0], 0.106);
  }
  beam(g, '#8b684b', [-0.99, 1.95, 0.0], [1.02, 1.95, 0], 0.12, 1, 8);
  for (let i = 0; i < 4; i++) {
    const m = cyl(g, '#c4a67a', -0.18 + i * 0.085, 1.95, 0, 0.15, 0.066, 8);
    m.rotation.z = PI / 2;
  }
  beam(g, '#b59d76', [0.06, 1.95, 0.105], [0.06, 1.09, 0.105], 0.025, 1, 5);
  cyl(g, '#8e8270', 0.06, 1.045, 0.09, 0.17, 0.24, 8, 1, 0.83);
  cyl(g, '#ad9d83', 0.06, 1.169, 0.09, 0.18, 0.04, 8);
  const h = ring(g, iron, 0.06, 1.23, 0.09, 0.129, 0.13);
  h.scale.y *= 1.12;
  spar(g, iron, [0.99, 1.95, 0], [0.99, 1.68, 0.04], 0.074);
  beam(g, wood, [0.99, 1.68, 0.04], [1.18, 1.68, 0.04], 0.059, 1, 7);
  roof(g, 0, 2.78, 0, 2.42, 1.76, 0.73, v % 2 ? '#879583' : '#b7805e', {
    cols: 4,
    rows: 2,
    wall: '#c2a681',
    timberColor: timber,
  });
}
const whichTree = new Set(['oak', 'birch', 'pine', 'sakura', 'deadtree', 'palm']);
export function prop(g, kind, v, opts) {
  if (whichTree.has(kind)) {
    tree(g, kind, v);
    return;
  }
  switch (kind) {
    case 'rock':
    case 'boulder':
      rocks(g, v, kind === 'boulder');
      break;
    case 'crystal':
      crystals(g, v);
      break;
    case 'flowerbed':
    case 'flowers':
      flowers(g, v);
      break;
    case 'grass':
      grass(g, v);
      break;
    case 'fern':
      fern(g, v);
      break;
    case 'stump':
      stump(g, v);
      break;
    case 'sign':
      sign(g, v, opts);
      break;
    case 'fence':
      fence(g, v);
      break;
    case 'lamp':
      lamp(g, v);
      break;
    case 'mailbox':
      mailbox(g, v, opts);
      break;
    case 'bench':
      bench(g, v);
      break;
    case 'crate':
      crate(g, v);
      break;
    case 'barrel':
      barrel(g, v);
      break;
    case 'boat':
      boat(g, v);
      break;
    case 'dock':
      dock(g, v);
      break;
    case 'tomb':
      tomb(g, v);
      break;
    case 'statue':
      stoneBird(g);
      break;
    case 'flag':
      flag(g, v, opts);
      break;
    case 'well':
      well(g, v);
      break;
    case 'hedge':
    case 'bush':
    case 'shrub':
      shrub(g, 0, 0, 0, kind === 'hedge' ? 1.28 : 0.93, kind === 'hedge' ? 1.12 : 1.31, v);
      break;
    case 'log': {
      const y = 0.29 * Math.cos(PI / 18),
        m = cyl(g, '#896846', 0, y, 0, 0.29, 1.78, 9);
      m.rotation.z = PI * 0.5;
      for (const x of [-0.898, 0.898])
        cyl(g, woodLite, x, y, 0, 0.24, 0.025, 9).rotation.z = PI / 2;
      break;
    }
    default:
      rocks(g, v, false);
  }
}
