import * as THREE from 'three';
import { PI, TAU, random, cache, pigment } from './kit.js';
import { soft, clump, limb, curve, ramp, smoothstep, sphere } from './soft.js';

// Trees and bushes: crowns are clusters of soft, rounded masses, lighter where they face the sky
// and darker underneath, on trunks that visibly fork into boughs. Every kind has four shapes.
// Paint runs from the shaded underside (first) to the sunlit top (last).
const LEAF = {
  oak: ramp('#23783f', '#2e9444', '#45b048', '#6ccb4c', '#9be058'),
  birch: ramp('#3a8f3f', '#55ab42', '#77c648', '#9edb52', '#c3ea68'),
  forest: ramp('#0f4c36', '#17623b', '#20793f', '#308f45', '#52a850'),
  sakura: ramp('#c85a94', '#e479ab', '#f596c0', '#fdb4d2', '#ffcfe2'),
  pine: ramp('#12564a', '#1c7052', '#2b8a59', '#46a565', '#78c57a'),
  palm: ramp('#1f7c44', '#33a049', '#55bd4c', '#84d454', '#bde972'),
  bush: ramp('#237340', '#34954a', '#50b54f', '#7cd059', '#b3e770'),
  dusk: ramp('#16593b', '#217543', '#2f8f48', '#4aa94f', '#78c75e'),
};
const BARK = {
  oak: ramp('#56341f', '#7a4a29', '#9a6436', '#b98248'),
  birch: ramp('#aaa592', '#d3cdb9', '#ece6d2', '#fbf6e6'),
  forest: ramp('#3c281c', '#583a25', '#74502f', '#8f693e'),
  sakura: ramp('#452a25', '#643a2f', '#80503a', '#9c6949'),
  pine: ramp('#4b301f', '#6c4326', '#8a5a31', '#a7733f'),
  palm: ramp('#7c5c38', '#9c7848', '#b9945b', '#d3b176'),
  dead: ramp('#5b4a40', '#7b6656', '#9a8470', '#b7a28c'),
};
const BLOOM = {
  pink: ramp('#e2679d', '#ff8fbd', '#ffc2da'),
  gold: ramp('#e0a020', '#ffd23f', '#ffe98a'),
  white: ramp('#d9d6ee', '#ffffff', '#ffffff'),
  red: ramp('#cf3030', '#ff5a4a', '#ff9a85'),
};
const lerp3 = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
// Bark is darkest at the roots and where the crown shades it, lightest on the top of a bough.
const barkPaint = (bark, shade) => (t, d, p) =>
  bark(
    0.7 -
      0.34 * (1 - smoothstep(0, 0.6, p[1])) -
      0.38 * smoothstep(shade - 1.3, shade + 0.5, p[1]) +
      0.2 * d[1],
  );
/** A trunk that starts under the ground, flares into roots at the foot and tapers up `knots`. */
function trunk(S, knots, r0, r1, sides, paint, flare = 0.75) {
  const line = new THREE.CatmullRomCurve3(
      knots.map((k) => new THREE.Vector3(...k)),
      false,
      'centripetal',
    ),
    ts = [0, 0.06, 0.16, 0.42, 0.72, 1],
    pts = ts.map((t) => line.getPoint(t).toArray()),
    path = [[pts[0][0], -0.45, pts[0][2]], ...pts],
    radii = [r0, ...ts.map((t) => r0 + (r1 - r0) * t ** 0.8)],
    lobes = Math.floor(sides / 2);
  limb(S, path, radii, sides, paint, {
    swell: (i, a) =>
      1 + (flare + 0.22 * Math.cos(lobes * a)) * Math.exp(-Math.max(0, path[i][1]) / 0.34),
  });
}
/** A bough that arches from the trunk into the crown. */
function bough(S, from, to, r0, r1, paint, lift = 0.25, sides = 5, cap = 0) {
  const mid = lerp3(from, to, 0.5);
  mid[1] += lift;
  const line = new THREE.CatmullRomCurve3(
    [from, mid, to].map((k) => new THREE.Vector3(...k)),
    false,
    'centripetal',
  );
  limb(
    S,
    [0, 0.45, 0.9].map((t) => line.getPoint(t).toArray()),
    (t) => r0 + (r1 - r0) * t,
    sides,
    paint,
    { cap },
  );
}
/** The masses of a domed crown inside the ellipsoid at `c`, half-width w and half-height h:
 * a core, a ring of shoulders, an upper ring, tops and a few low puffs. */
function canopy(r, c, w, h, o = {}) {
  // The top is the roundest mass: it stands clear against the sky.
  const { ring = 5, mid = 0, top = 1, low = 1, f = 3, flat = 0.72, a0 = r() * TAU } = o,
    tf = o.tf ?? (top === 1 ? 4 : 3),
    out = [{ c: [c[0], c[1] - 0.02 * h, c[2]], r: [0.7 * w, 0.7 * h, 0.7 * w], f: 2, flat }];
  for (let i = 0; i < ring; i++) {
    const a = a0 + ((i + (r() - 0.5) * 0.4) * TAU) / ring,
      s = 0.88 + r() * 0.26,
      d = 0.52 * w * (0.9 + r() * 0.2);
    out.push({
      c: [c[0] + Math.cos(a) * d, c[1] - (0.2 + (r() - 0.5) * 0.2) * h, c[2] + Math.sin(a) * d],
      r: [0.5 * w * s, 0.56 * h * s, 0.46 * w * s],
      yaw: -a,
      f,
      flat,
    });
  }
  for (let i = 0; i < mid; i++) {
    const a = a0 + 0.6 + ((i + (r() - 0.5) * 0.3) * TAU) / mid,
      s = 0.9 + r() * 0.2;
    out.push({
      c: [c[0] + Math.cos(a) * 0.36 * w, c[1] + 0.14 * h, c[2] + Math.sin(a) * 0.36 * w],
      r: [0.44 * w * s, 0.48 * h * s, 0.42 * w * s],
      yaw: -a,
      f,
      flat: 0.85,
    });
  }
  for (let i = 0; i < top; i++) {
    const a = a0 + 1 + i * PI + r(),
      d = top > 1 ? 0.3 * w : 0.1 * w * r(),
      s = top > 1 ? 0.8 : 1;
    out.push({
      c: [c[0] + Math.cos(a) * d, c[1] + (0.42 - 0.1 * i) * h, c[2] + Math.sin(a) * d],
      r: [0.56 * w * s, 0.52 * h * s, 0.56 * w * s],
      f: tf,
      flat: 0.85,
    });
  }
  for (let i = 0; i < low; i++) {
    const a = a0 + (0.5 * TAU) / ring + i * 2.3 + r(),
      d = 0.9 * w;
    out.push({
      c: [c[0] + Math.cos(a) * d, c[1] - 0.4 * h, c[2] + Math.sin(a) * d],
      r: [0.33 * w, 0.33 * h, 0.33 * w],
      f: 3,
      flat: 0.8,
    });
  }
  return out;
}
// Each mass sits a touch lighter or darker than its neighbours, so the cluster keeps its depth.
const leafPaint = (leaf) => (light, p, i) => leaf(light + [0.04, -0.03, 0, 0.05, -0.05][i % 5]);

const SHAPES = {
  oak: [
    { h: 6.7, w: 2.5, ring: 5, top: 1, low: 0, lean: 0.3 },
    { h: 7.4, w: 2.15, ring: 4, top: 2, low: 0, lean: 0.2 },
    { h: 6.2, w: 2.9, ring: 5, top: 1, low: 0, lean: 0.6 },
    { h: 6.9, w: 2.2, ring: 3, top: 1, low: 0, lean: 0.45, twin: 1 },
  ],
  birch: [
    { h: 7.6, w: 1.7, ring: 3, top: 1, low: 0, lean: 0.2 },
    { h: 6.8, w: 1.9, ring: 4, top: 1, low: 0, lean: 0.3 },
    { h: 8.2, w: 1.6, ring: 3, top: 2, low: 0, lean: 0.15 },
    { h: 7.2, w: 1.8, ring: 3, top: 1, low: 1, lean: 0.6 },
  ],
  sakura: [
    { h: 5.9, w: 2.95, ring: 5, top: 1, low: 0, lean: 0.35 },
    { h: 6.4, w: 2.65, ring: 5, top: 2, low: 0, lean: 0.25 },
    { h: 5.5, w: 3.2, ring: 5, top: 1, low: 1, lean: 0.7 },
    { h: 6.1, w: 2.4, ring: 3, top: 1, low: 0, lean: 0.4, twin: 1 },
  ],
  forest: [
    { h: 7.6, w: 3.0, ring: 5, mid: 2, top: 1, low: 0, lean: 0.25 },
    { h: 8.1, w: 2.75, ring: 4, mid: 3, top: 1, low: 0, lean: 0.4 },
    { h: 7.2, w: 3.3, ring: 6, mid: 2, top: 1, low: 0, lean: 0.5 },
    { h: 7.9, w: 2.9, ring: 5, mid: 2, top: 1, low: 1, lean: 0.3 },
  ],
};
// base: where the crown begins; girth: radius of the trunk; fork: where the boughs leave it.
const BUILD = {
  oak: { seed: 907, base: 3.2, girth: 0.36, sides: 8, fork: 0.56, boughs: 3 },
  birch: { seed: 613, base: 3.0, girth: 0.21, sides: 7, fork: 0.74, boughs: 2, tf: 3 },
  sakura: { seed: 411, base: 2.6, girth: 0.32, sides: 8, fork: 0.5, boughs: 3 },
  forest: { seed: 233, base: 3.4, girth: 0.46, sides: 9, fork: 0.55, boughs: 3 },
};
function broadleaf(S, kind, v) {
  const b = BUILD[kind],
    k = SHAPES[kind][v],
    r = random(b.seed + v * 53),
    a = r() * TAU,
    lx = Math.cos(a) * k.lean,
    lz = Math.sin(a) * k.lean,
    ch = (k.h - b.base) / 1.56,
    C = [lx, b.base + 0.62 * ch, lz],
    fork = b.base * b.fork,
    bark =
      kind === 'birch'
        ? (t, d, p) => {
            const c = BARK.birch(
              0.9 - 0.3 * (1 - smoothstep(0, 0.5, p[1])) - 0.3 * smoothstep(1.7, 3.3, p[1]),
            );
            // Dark flecks, the mark of a birch.
            return Math.sin(p[1] * 7.3 + d[0] * 5 + d[2] * 3) > 0.74 && p[1] > 0.3
              ? [c[0] * 0.3, c[1] * 0.29, c[2] * 0.27]
              : c;
          }
        : barkPaint(BARK[kind], b.base);
  const masses = canopy(r, C, k.w, ch, { ...k, tf: b.tf });
  trunk(
    S,
    [
      [0, 0, 0],
      [lx * 0.2, fork * 0.55, lz * 0.2],
      [lx * 0.55, fork, lz * 0.55],
      [lx * 0.85, b.base + 0.55, lz * 0.85],
    ],
    b.girth,
    b.girth * 0.5,
    b.sides,
    bark,
    kind === 'birch' ? 0.5 : 0.75,
  );
  for (let i = 0; i < b.boughs; i++) {
    const m = masses[1 + Math.floor((i * k.ring) / b.boughs)];
    bough(
      S,
      [lx * 0.5, fork - 0.12 + i * 0.16, lz * 0.5],
      [lx + (m.c[0] - lx) * 0.85, m.c[1] - 0.3 * m.r[1], lz + (m.c[2] - lz) * 0.85],
      b.girth * 0.52,
      b.girth * 0.26,
      bark,
      0.22,
    );
  }
  if (k.twin) {
    // One more soft mass on a heavy bough that leaves the trunk low down.
    const t = a + 2.4 + r(),
      D = [lx + Math.cos(t) * k.w * 1.15, C[1] - 0.72 * ch, lz + Math.sin(t) * k.w * 1.15];
    bough(
      S,
      [lx * 0.3, fork - 0.45, lz * 0.3],
      [D[0], D[1] - 0.2, D[2]],
      b.girth * 0.6,
      b.girth * 0.3,
      bark,
      0.05,
      6,
    );
    masses.push({ c: D, r: [0.46 * k.w, 0.4 * ch, 0.44 * k.w], yaw: -t, f: 3, flat: 0.8 });
  }
  clump(S, masses, { paint: leafPaint(LEAF[kind]), seed: v + 1 });
}

/** One bough-ring of a conifer: a soft bell whose scalloped skirt hangs lowest at its lobes. */
function tier(S, c, R, H, lobes, phase, leaf, sides, glow) {
  const from = S.mark(),
    // radius, height and light of each ring, from just under the tip to the tucked-in underside
    rings = [
      [0.4, 0.6, 0.62],
      [0.76, 0.26, 0.74],
      [1.0, -0.05, 0.5],
      [0.52, 0.04, 0.08],
    ],
    tip = S.point([c[0], c[1] + H, c[2]], [0, 1, 0], leaf(0.58 + glow));
  rings.forEach(([rad, y, light], k) => {
    for (let j = 0; j < sides; j++) {
      // Two corners on every lobe and two in every notch, so the scallops are blunt, not spiked.
      const a = (j / sides) * TAU + phase,
        wave = Math.SQRT2 * Math.cos(lobes * (a - phase) + PI / 4),
        edge = k === 2 ? 1 + 0.07 * wave : k === 1 ? 1 + 0.03 * wave : 1,
        drop = k === 2 ? -0.05 * H * wave : 0;
      S.point(
        [
          c[0] + Math.cos(a) * R * rad * edge,
          c[1] + y * H + drop,
          c[2] + Math.sin(a) * R * rad * edge,
        ],
        [0, 1, 0],
        // The top of a tier sits in the shade of the skirt above it; lobes catch the light.
        leaf(light + glow + (k === 0 ? -0.2 : 0.07 * wave)),
      );
    }
  });
  const at = (k, j) => tip + 1 + k * sides + (j % sides);
  for (let j = 0; j < sides; j++) {
    S.tri(tip, at(0, j + 1), at(0, j));
    for (let k = 0; k < rings.length - 1; k++)
      S.quad(at(k, j), at(k, j + 1), at(k + 1, j + 1), at(k + 1, j));
  }
  S.smooth(from);
}
function pine(S, v) {
  const r = random(151 + v * 17),
    k = [
      { h: 7.4, w: 2.2, n: 4 },
      { h: 8.3, w: 2.0, n: 5 },
      { h: 6.5, w: 2.35, n: 3 },
      { h: 7.8, w: 1.85, n: 4, lean: 0.45 },
    ][v],
    lean = k.lean ?? 0.12,
    a = r() * TAU,
    lx = Math.cos(a) * lean,
    lz = Math.sin(a) * lean,
    base = 1.55,
    bark = barkPaint(BARK.pine, base + 0.6);
  trunk(
    S,
    [
      [0, 0, 0],
      [lx * 0.3, 1.2, lz * 0.3],
      [lx * 0.6, 2.4, lz * 0.6],
    ],
    0.3,
    0.2,
    8,
    bark,
    0.6,
  );
  const span = k.h - base,
    step = span / (k.n + 0.75);
  for (let i = 0; i < k.n; i++) {
    const t = i / (k.n - 1),
      y = base + i * step,
      R = k.w * (1 - 0.66 * t) * (0.95 + r() * 0.1),
      H = i === k.n - 1 ? k.h - y : step * 1.75,
      wob = 0.08 * (1 - t);
    tier(
      S,
      [lx * (0.4 + 0.6 * t) + (r() - 0.5) * wob, y, lz * (0.4 + 0.6 * t) + (r() - 0.5) * wob],
      R,
      H,
      5,
      r() * TAU,
      LEAF.pine,
      20,
      0.1 * t,
    );
  }
}

/** A palm frond: a ribbon that arches out and droops, its leaflets hanging from the midrib. */
function frond(S, o, a, L, W, rise, droop, leaf, n = 9) {
  const from = S.mark(),
    dx = Math.cos(a),
    dz = Math.sin(a),
    first = from.v;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      out = L * (u - 0.14 * u * u),
      y = L * (rise * u - droop * u * u),
      // Leaflets: widest before the middle, and every other one a little shorter.
      w = W * Math.sin(PI * (0.06 + 0.9 * u)) ** 0.7 * (i % 2 ? 0.8 : 1) * (1 - 0.25 * u),
      hang = w * 0.62,
      mid = [o[0] + dx * out, o[1] + y, o[2] + dz * out];
    S.point([mid[0] + dz * w, mid[1] - hang, mid[2] - dx * w], [0, 1, 0], leaf(0.3 + 0.2 * u));
    S.point(mid, [0, 1, 0], leaf(0.86 - 0.25 * u));
    S.point([mid[0] - dz * w, mid[1] - hang, mid[2] + dx * w], [0, 1, 0], leaf(0.3 + 0.2 * u));
    if (i) {
      const p = first + (i - 1) * 3,
        q = first + i * 3;
      S.quad(p, p + 1, q + 1, q);
      S.quad(p + 1, p + 2, q + 2, q + 1);
    }
  }
  S.smooth(from);
}
function palm(S, v) {
  const r = random(101 + v * 29),
    k = [
      { h: 5.6, bend: 0.9, n: 11 },
      { h: 6.4, bend: 0.5, n: 12 },
      { h: 4.9, bend: 1.3, n: 10 },
      { h: 6.0, bend: -0.7, n: 11 },
    ][v],
    bark = BARK.palm,
    path = curve(
      [
        [0, -0.4, 0],
        [0, 0.1, 0],
        [k.bend * 0.3, k.h * 0.4, 0.05],
        [k.bend * 0.75, k.h * 0.75, 0.02],
        [k.bend, k.h, 0],
      ],
      3,
    ),
    top = path[path.length - 1];
  // A ringed stem: every other ring is pinched, and the foot is swollen.
  limb(
    S,
    path,
    (t, i) =>
      (0.3 - 0.11 * t) * (i % 2 ? 0.86 : 1) * (1 + 0.5 * Math.exp(-Math.max(0, path[i][1]) / 0.35)),
    7,
    (t, d, p, i) =>
      bark(
        (i % 2 ? 0.3 : 0.72) -
          0.25 * (1 - smoothstep(0, 0.5, p[1])) -
          0.25 * smoothstep(k.h - 1.2, k.h, p[1]),
      ),
  );
  const a0 = r() * TAU;
  for (let i = 0; i < k.n; i++) {
    const young = i % 3 === 2,
      a = a0 + (i / k.n) * TAU + (r() - 0.5) * 0.25;
    frond(
      S,
      [top[0], top[1] - 0.05, top[2]],
      a,
      (young ? 2.3 : 3.2) * (0.9 + r() * 0.2),
      young ? 0.42 : 0.6,
      young ? 0.95 : 0.5 + r() * 0.15,
      young ? 0.75 : 0.95 + r() * 0.2,
      LEAF.palm,
    );
  }
  const nuts = [{ c: [top[0], top[1] - 0.02, top[2]], r: [0.3, 0.26, 0.3], f: 2 }];
  for (let i = 0; i < 3; i++) {
    const a = a0 + i * 2.1;
    nuts.push({
      c: [top[0] + Math.cos(a) * 0.27, top[1] - 0.3, top[2] + Math.sin(a) * 0.27],
      r: [0.17, 0.2, 0.17],
      f: 1,
    });
  }
  const husk = ramp('#5d3f22', '#8a5f31', '#b88a4a');
  clump(S, nuts, {
    paint: (l, p, i) => (i ? husk(l) : LEAF.palm(l * 0.6)),
    seed: v + 3,
    lump: 0,
    bend: 0,
    seam: 0.4,
  });
}

function dead(S, v) {
  const r = random(313 + v * 41),
    bark = BARK.dead,
    paint = (t, d, p) => bark(0.55 - 0.3 * (1 - smoothstep(0, 0.6, p[1])) + 0.3 * d[1]),
    h = [5.2, 4.4, 5.8, 4.9][v],
    lean = 0.5 * (r() - 0.5);
  trunk(
    S,
    [
      [0, 0, 0],
      [lean * 0.4, h * 0.3, 0.05],
      [lean, h * 0.62, 0.12],
      [lean - 0.25, h * 0.86, 0.02],
    ],
    0.34,
    0.11,
    8,
    paint,
    0.75,
  );
  const n = 4 + (v % 2);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(),
      y = h * (0.34 + 0.11 * i),
      d = 0.95 + r() * 0.5,
      from = [lean * (y / h), y, 0.08],
      to = [from[0] + Math.cos(a) * d, y + 0.75 + r() * 0.5, from[2] + Math.sin(a) * d];
    bough(S, from, to, 0.13, 0.05, paint, -0.12, 5);
    bough(
      S,
      to,
      [to[0] + Math.cos(a + 0.7) * 0.5, to[1] + 0.6, to[2] + Math.sin(a + 0.7) * 0.5],
      0.05,
      0.015,
      paint,
      0,
      4,
      1,
    );
    bough(
      S,
      to,
      [to[0] + Math.cos(a - 0.6) * 0.45, to[1] + 0.3, to[2] + Math.sin(a - 0.6) * 0.45],
      0.045,
      0.015,
      paint,
      0,
      4,
      1,
    );
  }
  bough(S, [lean - 0.25, h * 0.84, 0.02], [lean + 0.1, h, -0.1], 0.1, 0.02, paint, 0, 5, 1);
}

/** The one geometry of a tree kind and shape; every tree of that kind and shape shares it. */
function treeGeo(kind, v) {
  return cache(`tree:${kind}:${v}`, () => {
    const S = soft();
    if (kind === 'pine') pine(S, v);
    else if (kind === 'palm') palm(S, v);
    else if (kind === 'deadtree') dead(S, v);
    else broadleaf(S, BUILD[kind] ? kind : 'oak', v);
    return S.geometry();
  });
}
const shape = (v) => (((v | 0) % 4) + 4) % 4;
const add = (g, geo) => {
  const m = new THREE.Mesh(geo, pigment('#ffffff', true));
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
};
export const treeKinds = ['oak', 'birch', 'forest', 'pine', 'sakura', 'palm', 'deadtree'];
export function tree(g, kind, v) {
  return add(g, treeGeo(kind, shape(v)));
}

const HEART = new THREE.Color('#ffd84a').toArray(),
  PALE_HEART = new THREE.Color('#fff6c4').toArray();
/** A small open flower: six petals around a bright heart, facing along `n`. */
function daisy(S, c, n, rad, petal) {
  const l = Math.hypot(n[0], n[1], n[2]) || 1,
    N = [n[0] / l, n[1] / l, n[2] / l],
    ul = Math.hypot(N[2], N[0]) || 1,
    U = ul > 0.05 ? [-N[2] / ul, 0, N[0] / ul] : [1, 0, 0],
    W = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]],
    core = petal === BLOOM.gold ? PALE_HEART : HEART,
    tone = petal(0.6),
    heart = S.point(
      [c[0] + N[0] * rad * 0.3, c[1] + N[1] * rad * 0.3, c[2] + N[2] * rad * 0.3],
      N,
      [(core[0] + tone[0]) / 2, (core[1] + tone[1]) / 2, (core[2] + tone[2]) / 2],
    ),
    rim = [];
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * TAU,
      k = rad * (j % 2 ? 0.66 : 1),
      x = Math.cos(a) * k,
      y = Math.sin(a) * k;
    rim.push(
      S.point(
        [c[0] + U[0] * x + W[0] * y, c[1] + U[1] * x + W[1] * y, c[2] + U[2] * x + W[2] * y],
        N,
        petal(j % 2 ? 0.15 : 0.6),
      ),
    );
  }
  for (let j = 0; j < 12; j++) S.tri(heart, rim[j], rim[(j + 1) % 12]);
}
/** A bush one unit tall and two across: a few soft lumps, some in flower. */
function bushGeo(kind, v) {
  return cache(`bush:${kind}:${v}`, () => {
    const S = soft(),
      r = random(77 + v * 13 + (kind === 'hedge' ? 400 : 0)),
      masses = [];
    if (kind === 'tuft') masses.push({ c: [0, 0.5, 0], r: [0.9, 0.62, 0.8], f: 2, flat: 0.9 });
    else if (kind === 'hedge')
      for (const i of [-1, 1])
        masses.push({
          c: [i * 0.46, 0.5 + r() * 0.06, (r() - 0.5) * 0.12],
          r: [0.68, 0.53 + r() * 0.05, 0.5],
          f: 3,
          flat: 0.9,
        });
    else {
      masses.push({ c: [0, 0.5, 0], r: [0.74, 0.56, 0.7], f: 3, flat: 0.9 });
      const n = v === 1 || v === 2 ? 2 : 3 + (v === 3 ? 1 : 0),
        a0 = r() * TAU;
      for (let i = 0; i < n; i++) {
        const a = a0 + ((i + (r() - 0.5) * 0.4) * TAU) / n,
          s = 0.4 + r() * 0.1;
        masses.push({
          c: [Math.cos(a) * 0.52, 0.34 + r() * 0.2, Math.sin(a) * 0.5],
          r: [s, s * 0.9, s],
          f: 2,
          flat: 0.9,
        });
      }
    }
    const leaf = v === 3 ? LEAF.dusk : LEAF.bush;
    clump(S, masses, {
      paint: leafPaint(leaf),
      seed: v + 21,
      floor: 0,
      lump: 0.04,
      bend: 0.35,
      lift: 0.3,
    });
    if (v === 1 || v === 2) {
      // Blossoms sit proud of the leaves, on the upper half.
      const petal = v === 1 ? BLOOM.pink : BLOOM.gold;
      for (let i = 0; i < (kind === 'hedge' ? 5 : 7); i++) {
        const a = i * 2.4 + r(),
          e = 0.45 + r() * 0.8,
          w = kind === 'hedge' ? 1.1 : 0.76,
          d = Math.cos(e);
        daisy(
          S,
          [Math.cos(a) * d * w, 0.53 + Math.sin(e) * 0.58, Math.sin(a) * d * 0.72],
          [Math.cos(a) * d, Math.sin(e) + 0.25, Math.sin(a) * d],
          0.13,
          petal,
        );
      }
    }
    return S.geometry();
  });
}
/** A bush `2w` across and about `h` tall with its foot at (x, y, z). */
export function shrub(g, x, y, z, w = 1, h = 0.78, v = 0, kind = 'bush') {
  const m = add(g, bushGeo(kind, shape(v)));
  m.position.set(x, y, z);
  m.scale.set(w, h, w);
  m.rotation.y = v * 0.6;
  return m;
}

/** A row of soft leaves and blossoms one unit wide, for window boxes and planters. */
export function posy(g, x, y, z, w, v = 0, tall = 1) {
  const k = shape(v),
    geo = cache(`posy:${k}`, () => {
      const S = soft(),
        r = random(55 + k * 7),
        leaves = [];
      for (let i = 0; i < 5; i++)
        leaves.push({
          c: [(i - 2) * 0.2 + (r() - 0.5) * 0.04, 0.07 + r() * 0.04, (r() - 0.5) * 0.1],
          r: [0.15, 0.13 + r() * 0.04, 0.17],
          f: 1,
        });
      clump(S, leaves, { paint: leafPaint(LEAF.bush), seed: k + 31, lump: 0, bend: 0.2, floor: 0 });
      const petal = [BLOOM.pink, BLOOM.gold, BLOOM.white, BLOOM.red][k];
      for (let i = 0; i < 6; i++)
        daisy(
          S,
          [(i - 2.5) * 0.17 + (r() - 0.5) * 0.05, 0.2 + r() * 0.06, 0.06 + (r() - 0.5) * 0.16],
          [(r() - 0.5) * 0.6, 1, 0.7],
          0.075,
          petal,
        );
      return S.geometry();
    }),
    m = add(g, geo);
  m.position.set(x, y, z);
  m.scale.set(
    w,
    tall * Math.min(1.5, Math.max(0.8, Math.sqrt(w))),
    Math.min(1.4, Math.max(0.8, w)),
  );
  return m;
}

export { LEAF, BLOOM, BARK, leafPaint, frond, daisy, add as softMesh };
