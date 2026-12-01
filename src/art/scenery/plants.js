import * as THREE from 'three';
import {
  PI,
  TAU,
  random,
  cache,
  forge,
  group,
  mesh,
  cyl,
  beam,
  box,
  ball,
  barrelGeo,
} from './kit.js';

// Each species gets a painted crown, not a stack of spheres. A lobe has a
// broken lower skirt, broad lit shoulder and an off-centre highlight on top.
const leafPaint = {
  oak: ['#396e62', '#638a50', '#95ad57', '#c4c36b'],
  birch: ['#537e65', '#84a459', '#adc56a', '#d0d483'],
  sakura: ['#a76c82', '#d38a9c', '#edb0b5', '#f9d7c6'],
  shrub: ['#486f5d', '#64864f', '#96ad62', '#b8c777'],
};
const rgb = (c) => {
  const v = new THREE.Color(c);
  return [v.r, v.g, v.b];
};
function crownGeo(kind, v) {
  return cache(`leaves:${kind}:${v}`, () => {
    const o = forge(),
      r = random(v + 420),
      n = 7,
      pp = leafPaint[kind].map(rgb),
      jitter = Array.from({ length: n }, () => r());
    const rings = Array.from({ length: 3 }, (_, j) =>
      Array.from({ length: n }, (_, i) => {
        const a = (TAU * (i + (j === 1 ? 0.25 : 0.02))) / n,
          R = [0.66, 1, 0.68][j] * (0.87 + 0.24 * jitter[(i + j) % n]);
        return [
          Math.cos(a) * R + (0.1 * j - 0.08),
          [-0.57, -0.04, 0.52][j] + (r() - 0.5) * 0.3,
          Math.sin(a) * R - 0.055 * j,
        ];
      }),
    );
    const p = (i, t = 1) => pp[i].map((a) => Math.min(1, a * t));
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n,
        light = 0.86 + 0.16 * r();
      // Winding is outward. Facets sharing the same edge need not share paint.
      o.tri([0.09, -0.84, 0.03], rings[0][i], rings[0][k], p(0, 0.91), p(0, light), p(0, light));
      o.quad(
        rings[0][i],
        rings[1][i],
        rings[1][k],
        rings[0][k],
        p(0, light),
        p(1, light),
        p(1, light),
        p(0, light),
      );
      o.tri(
        rings[1][i],
        rings[2][i],
        rings[2][k],
        p(1, light),
        p(i % 4 === v % 4 ? 3 : 2, light),
        p(2, light),
      );
      o.tri(rings[1][i], rings[2][k], rings[1][k], p(1, light), p(2, light), p(1, light));
      o.tri(rings[2][i], [0.19, 0.91, -0.12], rings[2][k], p(2, light), p(3), p(2));
    }
    return o.done();
  });
}
function lobe(g, kind, v, x, y, z, w, h, d, a = 0) {
  const m = mesh(g, crownGeo(kind, ((v % 3) + 3) % 3), '#ffffff', x, y, z, w, h, d);
  m.rotation.y = a;
  return m;
}
// Bark facet strips taper and shear toward the tips. The bottoms are left open
// where they join another branch; these costs matter in a whole forest.
function woody(g, a, b, radius, tip, c, n = 6) {
  const k = cache(`branch:${n}:${tip}`, () => {
    const o = forge(),
      r = random(n * 131),
      t = Array.from({ length: n }, () => 0.72 + r() * 0.28);
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n,
        x = Math.cos((i / n) * TAU),
        z = Math.sin((i / n) * TAU),
        X = Math.cos((k / n) * TAU),
        Z = Math.sin((k / n) * TAU);
      o.quad(
        [x, -0.5, z],
        [x * tip, 0.5, z * tip],
        [X * tip, 0.5, Z * tip],
        [X, -0.5, Z],
        t[i] * 0.9,
        t[i],
        t[i],
        t[i] * 0.93,
      );
    }
    return o.done();
  });
  const m = mesh(g, k, c),
    dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  m.scale.set(radius, dir.length(), radius);
  m.position.set((b[0] + a[0]) / 2, (b[1] + a[1]) / 2, (b[2] + a[2]) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
function rootBase(g, kind, scale = 1) {
  const bark =
    kind === 'birch'
      ? '#c3bd9e'
      : kind === 'sakura'
        ? '#775854'
        : kind === 'pine'
          ? '#876448'
          : '#88684c';
  const geo = cache('roots', () => {
    const o = forge(),
      n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r],
        s = i % 2 === 0,
        v = 0.73 + (i % 4) * 0.065;
      o.quad(
        p(a, s ? 1 : 0.47, 0),
        p(a, 0.3, 0.78),
        p(b, 0.3, 0.78),
        p(b, s ? 0.47 : 1, 0),
        v * 0.78,
        v,
        v,
        v * 0.83,
      );
    }
    return o.done();
  });
  mesh(g, geo, bark, 0, 0, 0, 0.94 * scale, scale, 0.83 * scale);
  return bark;
}
function broadleaf(g, kind, v) {
  const r = random(v * 37 + { oak: 13, birch: 62, sakura: 80 }[kind]),
    n = kind === 'birch' ? 4 : 5,
    s = kind === 'birch' ? 0.81 : 1;
  const bark = rootBase(g, kind, s),
    bend = (r() - 0.5) * 0.47,
    lean = (r() - 0.5) * 0.43;
  woody(g, [0, 0.43, 0], [bend, 2.45, lean], 0.33 * s, 0.72, bark, 7);
  const top =
    kind === 'birch' ? 6.8 + r() * 0.42 : kind === 'sakura' ? 5.64 + r() * 0.36 : 6.07 + r() * 0.45;
  woody(g, [bend, 2.3, lean], [bend - 0.2, top - 0.75, lean + 0.15], 0.24 * s, 0.38, bark, 6);
  const baseA = r() * TAU;
  for (let i = 0; i < n; i++) {
    const a = baseA + ((i + r() * 0.22) / n) * TAU,
      rx = Math.cos(a),
      rz = Math.sin(a),
      d = (kind === 'birch' ? 1.08 : kind === 'sakura' ? 1.85 : 1.56) * (0.84 + r() * 0.33),
      y = kind === 'birch' ? 3.6 + i * 0.44 : 3.61 + i * 0.28;
    const ax = bend + rx * d * 0.58,
      az = lean + rz * d * 0.58,
      bx = bend + rx * d,
      bz = lean + rz * d;
    woody(g, [bend, y - 1.48, lean], [ax, y - 0.7, az], 0.185 * s, 0.65, bark);
    woody(g, [ax, y - 0.7, az], [bx, y + 0.28, bz], 0.126 * s, 0.43, bark, 5);
    const w = (kind === 'birch' ? 1.15 : kind === 'sakura' ? 1.73 : 1.57) * (0.9 + r() * 0.19),
      h = kind === 'birch' ? 1.29 : kind === 'sakura' ? 1.08 : 1.43;
    lobe(g, kind, i + v, bx, y + 0.42, bz, w, h, w * (0.79 + r() * 0.25), a * 0.66);
    if (i === 1 || i === 3)
      lobe(
        g,
        kind,
        i + v + 1,
        bx + rx * 0.39,
        y + 0.91,
        bz + rz * 0.39,
        w * 0.7,
        h * 0.68,
        w * 0.67,
        a + 1.5,
      );
  }
  lobe(
    g,
    kind,
    v,
    bend - 0.18,
    top - 0.55,
    lean + 0.16,
    kind === 'birch' ? 1.45 : 1.85,
    kind === 'birch' ? 1.53 : 1.32,
    kind === 'birch' ? 1.31 : 1.57,
    0.42 + baseA,
  );
  if (kind === 'birch') {
    // dark lenticels wrap a pale trunk, never float on a billboard
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + baseA,
        y = 0.61 + i * 0.29,
        t = (y - 0.43) / 2.02,
        rad = s * (0.323 - 0.06 * t),
        cx = bend * t,
        cz = lean * t;
      const m = box(
        g,
        i % 3 === 0 ? '#5b5e52' : '#817d68',
        cx + rad * Math.sin(a),
        y,
        cz + rad * Math.cos(a),
        0.15 + (i % 3) * 0.038,
        0.048,
        0.027,
      );
      m.rotation.set(0, a, 0.07 * ((i % 3) - 1), 'YXZ');
    }
  } else if (kind === 'oak') {
    const knot = group(g, bend * 0.53, 1.49, lean * 0.53);
    knot.rotation.y = baseA;
    cyl(knot, '#795842', 0, 0.03, 0.241, 0.11, 0.092, 7).rotation.x = PI * 0.5;
  }
}
function pineWhorl(v) {
  return cache('boughs:' + v, () => {
    const o = forge(),
      n = 9,
      r = random(91 + v),
      cs = ['#2e625b', '#44775f', '#5d8c65', '#85a56a', '#afbb78'].map(rgb);
    const skirt = [],
      waist = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        rad = i % 3 === 1 ? 0.8 : 1 + 0.08 * r();
      skirt.push([Math.cos(a) * rad, (i % 3 === 1 ? 0.18 : 0) + 0.09 * r(), Math.sin(a) * rad]);
      waist.push([Math.cos(a + 0.08) * 0.54, 0.47 + r() * 0.12, Math.sin(a + 0.08) * 0.54]);
    }
    for (let i = 0; i < n; i++) {
      let k = (i + 1) % n;
      o.tri([0, 0.1, 0], skirt[i], skirt[k], cs[0], cs[1], cs[0]);
      o.quad(skirt[i], waist[i], waist[k], skirt[k], cs[1], cs[i % 4 === 0 ? 3 : 2], cs[2], cs[1]);
      o.tri(waist[i], [0.04, 1, -0.08], waist[k], cs[2], cs[4], cs[i % 4 === 0 ? 3 : 2]);
    }
    return o.done();
  });
}
function pine(g, v) {
  const r = random(v + 813),
    top = 6.46 + r() * 1.05,
    bark = rootBase(g, 'pine', 0.91);
  woody(g, [0, 0.5, 0], [0.08, top - 0.39, 0.02], 0.31, 0.13, bark, 7);
  for (let i = 0; i < 5; i++) {
    const u = i / 4,
      y = 1.6 + u * (top - 2.8),
      w = (2.18 - 1.48 * u) * (0.91 + r() * 0.14);
    const wh = mesh(
      g,
      pineWhorl(i % 2),
      '#ffffff',
      0.085 * u,
      y,
      -0.09 * u,
      w,
      (1 - u) * 1.7 + 1.22,
      w * 0.96,
    );
    wh.rotation.y = i * 1.23 + r() * 0.71;
  }
  for (let i = 0; i < 3; i++) {
    const a = 1.7 + i * 2.14;
    woody(
      g,
      [0, 1.01 + i * 0.31, 0],
      [Math.cos(a) * 0.88, 1.82 + i * 0.29, Math.sin(a) * 0.88],
      0.1,
      0.38,
      bark,
      5,
    );
  }
}
function palmFrond(v) {
  return cache('palm-frond:' + v, () => {
    const o = forge(),
      r = random(v + 61),
      pa = ['#417c67', '#67995d', '#8fb260', '#acc16b'].map(rgb),
      ridge = (t) => [0.11 * Math.sin(t * PI), 0.78 * Math.sin(t * PI) - 0.7 * t * t, t];
    for (let i = 0; i < 6; i++) {
      const a = i / 6,
        b = (i + 1) / 6,
        A = ridge(a),
        B = ridge(b),
        w = (0.09 + 0.54 * Math.sin(0.12 + PI * a)) * (0.95 + r() * 0.09);
      for (let side of [-1, 1]) {
        const e = [A[0] + side * w * 0.82, A[1] - 0.42 * w, A[2] + 0.113],
          f = [B[0] + side * w * 0.65, B[1] - 0.62 * w, B[2] + 0.049];
        o.quad(A, B, f, e, pa[3], pa[2], pa[side === 1 ? 0 : 1], pa[side === 1 ? 1 : 2]);
      }
    }
    return o.done();
  });
}
function palm(g, v) {
  const r = random(101 + v),
    off = 0.46 + r() * 0.34,
    H = 5.06 + r() * 0.64;
  const trunk = cache('palm-trunk', () => {
    const o = forge(),
      n = 7,
      ring = (i, a, sc) => [
        0.66 * i ** 1.55 + Math.cos(a) * sc,
        i,
        0.13 * Math.sin(i * PI) + Math.sin(a) * sc,
      ];
    for (let j = 0; j < 8; j++) {
      const a = j / 8,
        b = (j + 1) / 8,
        rad = 0.29 * (1 - 0.34 * a);
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * TAU,
          end = ((i + 1) / n) * TAU,
          l = 0.87 + (0.11 * (i % 3)) / 2;
        o.quad(
          ring(a, ang, rad),
          ring(b - 0.018, ang, rad * 0.84),
          ring(b - 0.018, end, rad * 0.84),
          ring(a, end, rad),
          l * 0.86,
          l,
          l,
          l * 0.86,
        );
        o.quad(
          ring(b - 0.018, ang, rad * 0.84),
          ring(b, ang, rad * 0.96),
          ring(b, end, rad * 0.96),
          ring(b - 0.018, end, rad * 0.84),
          0.61,
          0.69,
          0.69,
          0.61,
        );
      }
    }
    return o.done();
  });
  mesh(g, trunk, '#ae8960', 0, 0, 0, off / 0.66, H, 1);
  let offset = r() * TAU;
  for (let i = 0; i < 9; i++) {
    let a = offset + (i / 9) * TAU,
      w = 0.61 + r() * 0.2,
      len = 2.15 + r() * 0.58;
    const m = mesh(
      g,
      palmFrond(i % 2),
      '#ffffff',
      off,
      H - 0.06,
      0,
      w,
      i % 2 === 0 ? 1.08 : 1.5,
      len,
    );
    m.rotation.set(i % 2 === 0 ? 0.04 : -0.15, a, (r() - 0.5) * 0.22, 'YXZ');
  }
  for (let i = 0; i < 3; i++) {
    const a = offset + (i * TAU) / 3;
    ball(
      g,
      i === 1 ? '#9a793e' : '#86613f',
      off + Math.cos(a) * 0.23,
      H - 0.2 - i * 0.045,
      Math.sin(a) * 0.23,
      0.16,
      0.22,
      0.15,
    );
  }
}
function dead(g, v) {
  const r = random(v + 313),
    wood = rootBase(g, 'oak', 1),
    tilt = 0.52 * (r() - 0.5);
  woody(g, [0, 0.52, 0], [tilt, 2.9, 0.15], 0.36, 0.66, wood, 7);
  woody(g, [tilt, 2.83, 0.15], [tilt - 0.31, 4.37, 0.05], 0.24, 0.55, wood, 6);
  woody(g, [tilt - 0.31, 4.35, 0.05], [0.13, 5.35, -0.14], 0.13, 0.12, wood, 5);
  for (let i = 0; i < 5; i++) {
    const a = (i * 0.4 + r() * 0.17) * PI,
      dx = Math.sin(a),
      dz = Math.cos(a),
      y = 1.56 + i * 0.48,
      d = 0.88 + r() * 0.36;
    const b = [tilt + d * dx, y + 0.51, 0.13 + d * dz],
      c = [tilt + 1.28 * d * dx + 0.15, y + 1.32, 0.13 + 1.28 * d * dz];
    woody(g, [tilt, y, 0.11], b, 0.17, 0.65, wood);
    woody(g, b, c, 0.12, 0.25, wood, 5);
    woody(g, b, [b[0] + 0.3 * dz, y + 1.06, b[2] - 0.35 * dx], 0.075, 0.1, wood, 5);
  }
}
export function tree(g, kind, v) {
  if (kind === 'pine') pine(g, v);
  else if (kind === 'palm') palm(g, v);
  else if (kind === 'deadtree') dead(g, v);
  else broadleaf(g, kind, v);
}
export function shrub(g, x, y, z, w = 1, h = 0.78, v = 0) {
  return lobe(g, 'shrub', v, x, y + h * 0.5292, z, w, h * 0.63, w * 0.77, v * 0.6);
}
function bladeGeo() {
  return cache('blade', () => {
    const o = forge(),
      a = [-0.48, 0, 0],
      b = [0.48, 0, 0],
      u = [-0.33, 0.53, 0.11],
      v = [0.33, 0.5, 0.13],
      t = [0.08, 1, 0.42];
    o.tri(a, [0, 0.52, 0.23], u, 0.59, 0.88, 0.74);
    o.tri(a, b, [0, 0.52, 0.23], 0.6, 0.68, 0.81);
    o.tri(b, v, [0, 0.52, 0.23], 0.68, 0.88, 0.84);
    o.tri(u, [0, 0.52, 0.23], t, 0.75, 0.87, 1);
    o.tri([0, 0.52, 0.23], v, t, 0.86, 0.88, 1);
    return o.done();
  });
}
export function blade(g, c, x, y, z, w, h, d, yaw = 0, tilt = 0) {
  const m = mesh(g, bladeGeo(), c, x, y, z, w, h, d);
  m.rotation.set(tilt, yaw, 0, 'YXZ');
  return m;
}
function bloomGeo() {
  return cache('cupped-daisy', () => {
    const o = forge(),
      n = 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        p = (r, t, h) => [Math.cos(a + t) * r, h, Math.sin(a + t) * r],
        b = p(0.12, 0, -0.05),
        s = p(0.65, -0.39, 0.04),
        t = p(1, -0.19, 0.32),
        u = p(0.99, 0.21, 0.29),
        v = p(0.63, 0.4, 0.05);
      o.tri(b, s, t, 0.76, 0.91, 1);
      o.tri(b, t, u, 0.8, 1, 0.98);
      o.tri(b, u, v, 0.81, 1, 0.91);
    }
    return o.done();
  });
}
export function bloom(g, c, x, y, z, sz, yaw = 0, tilt = 0.32) {
  const m = mesh(g, bloomGeo(), c, x, y, z, sz, sz, sz);
  m.rotation.set(tilt, yaw, 0, 'YXZ');
  cyl(g, '#efc868', x, y + 0.018, z + 0.012, sz * 0.27, 0.042, 6);
}
// A whole box is a handful of painterly leaf and petal strokes, not fifty stems.
export function flowerBox(f, x, y, w, c = '#ac7256', v = 0) {
  box(f, c, x, y, 0.22, w, 0.27, 0.49);
  box(f, '#dbaf79', x, y + 0.09, 0.24, w + 0.08, 0.087, 0.55);
  box(f, '#645045', x, y + 0.145, 0.24, w - 0.09, 0.035, 0.4);
  const r = random(1100 + v),
    n = Math.max(3, Math.round(w / 0.28));
  for (let i = 0; i < n; i++) {
    const xx = x + ((i - (n - 1) * 0.5) * (w - 0.2)) / n,
      zz = 0.16 + r() * 0.19;
    blade(
      f,
      i % 2 ? '#79985a' : '#6c9259',
      xx,
      y + 0.15,
      zz,
      0.23,
      0.28 + r() * 0.12,
      0.37,
      r() * TAU,
      0.54,
    );
    bloom(
      f,
      ['#e99378', '#f8d890', '#e7afae', '#f6e3b7'][(i + (v >>> 0)) % 4],
      xx + 0.02,
      y + 0.33 + r() * 0.12,
      zz + 0.03,
      0.14 + r() * 0.04,
      r() * TAU,
      0.56,
    );
  }
}
export function flowers(g, v) {
  const r = random(v + 815);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      d = Math.sqrt((i + 0.15) / 8),
      x = Math.cos(a) * d * 0.86,
      z = Math.sin(a) * d * 0.58,
      h = 0.24 + r() * 0.22;
    blade(g, i % 2 ? '#77975a' : '#86a85e', x, 0, z, 0.18, h * 0.92, 0.36, r() * TAU, 0.48);
    beam(g, '#70915b', [x, 0.018, z], [x + 0.045, h, z + 0.04], 0.024, 0.69, 5);
    bloom(
      g,
      ['#f1c66e', '#f7dfb5', '#df8e83', '#b79ab9'][(i + (v >>> 0)) % 4],
      x + 0.045,
      h,
      z + 0.04,
      0.12 + r() * 0.055,
      a,
      0.18 + r() * 0.32,
    );
  }
}
export function grass(g, v) {
  const r = random(v + 41);
  for (let i = 0; i < 10; i++) {
    const a = r() * TAU,
      d = r() * 0.22;
    blade(
      g,
      i % 3 === 0 ? '#9eae60' : i % 3 === 1 ? '#7c9c55' : '#618954',
      d * Math.cos(a),
      0,
      d * Math.sin(a),
      0.1 + r() * 0.11,
      0.3 + r() * 0.48,
      0.28 + r() * 0.18,
      a,
      r() * 0.29,
    );
  }
}
function pinnaGeo() {
  return cache('fern-frond', () => {
    const o = forge();
    for (let i = 0; i < 6; i++) {
      const u = i / 6,
        U = (i + 1) / 6,
        h = Math.sin(u * PI * 0.7) * 0.85,
        H = Math.sin(U * PI * 0.7) * 0.85,
        w = 0.22 * Math.sin((u * 0.82 + 0.095) * PI) * (1 - 0.27 * u),
        a = [-0.011, h, u],
        b = [0.011, h, u],
        d = [0.008, H, U],
        e = [-0.008, H, U];
      o.quad(a, b, d, e, 0.74, 0.73, 0.95, 0.85);
      for (let s of [-1, 1]) {
        const p = [0, h, u],
          t = [s * w, h + 0.05, u + 0.14],
          q = [s * w * 0.29, h + 0.051, u + 0.115];
        o.tri(p, t, q, 0.64, 0.99, 0.78);
        o.tri(q, t, [0, h + 0.075, u + 0.1], 0.77, 0.99, 0.75);
      }
    }
    return o.done();
  });
}
export function fern(g, v) {
  const r = random(v + 10),
    a0 = r() * TAU;
  for (let i = 0; i < 7; i++) {
    const s = 0.78 + r() * 0.38,
      m = mesh(
        g,
        pinnaGeo(),
        ['#6e9958', '#8ea65b', '#628e59'][i % 3],
        0,
        0,
        0,
        s,
        s * 0.68,
        s * 0.92,
      );
    m.rotation.y = a0 + (i / 7) * TAU;
  }
}
export function stump(g, v) {
  rootBase(g, 'oak', 0.76);
  cyl(g, '#906946', 0, 0.36, 0, 0.48, 0.72, 9, 0.87, 1);
  cyl(g, '#dfb783', 0, 0.731, 0, 0.409, 0.022, 9);
  cyl(g, '#a4815e', -0.025, 0.748, 0.01, 0.264, 0.012, 9);
  cyl(g, '#d0a674', -0.023, 0.757, 0.01, 0.221, 0.012, 9);
  cyl(g, '#ac8560', -0.02, 0.764, 0.03, 0.097, 0.01, 8);
  const b = woody(g, [0.29, 0.32, -0.05], [0.57, 0.64, -0.1], 0.12, 0.68, '#906946', 6);
  b.name = 'old limb';
  if (v % 2 === 0) {
    blade(g, '#97ac56', -0.28, 0.1, 0.35, 0.17, 0.33, 0.27, 2, 0.42);
  }
}
