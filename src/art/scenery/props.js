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
  stock,
  madeOf,
  lit,
} from './kit.js';
import { soft, clump, ramp, limb } from './soft.js';
import { components } from './pigment.js';
import { board, rivet, turned, ropeCoil, bedded, stratify, benchArm } from './fabrication.js';
import { pond } from './pond.js';
import {
  windmill,
  sails,
  lighthouse,
  liner,
  pier,
  plank,
  bridgepost,
  signframe,
} from './structures.js';
import { tree, shrub, blade, bloom, grass, fern, flowers, stump } from './plants.js';
const wood = '#ae855e',
  woodLite = '#cbab7b',
  iron = '#56706b',
  stone = '#9f9d90';

// Rocks are rounded and smooth: a few soft masses sunk into the ground, pale where they face
// the sky and darker in the seams between them.
const STONE = [
  ramp('#6c6756', '#87816c', '#a29c85', '#bab59d', '#cfcab4'),
  ramp('#67665e', '#828177', '#9d9c90', '#b6b5a9', '#cbcabf'),
];
const kind4 = (v) => (((v | 0) % 4) + 4) % 4;
function rocks(g, v, big) {
  return mesh(g, bedded(big, kind4(v)), stock('rock', '#ffffff', { size: big ? 0.17 : 0.095 }));
}
/** A tunnel of smooth boulders over a trail: eleven across the top, four at each foot. It has the
 * measure of the cave mouths of Mt. Moon and Rock Tunnel, about 16 m across and 7 m deep. */
function rockArch(g) {
  return mesh(
    g,
    cache('rock-arch', () => {
      const S = soft(),
        r = random(842),
        masses = [];
      // Eight great stones lean together over the trail, none quite like its neighbour...
      for (let i = 0; i < 8; i++) {
        const a = ((i + (r() - 0.5) * 0.3) * PI) / 7,
          d = 5.75 + (r() - 0.5) * 0.7,
          size = 2.15 + r() * 0.75;
        masses.push({
          c: [d * Math.cos(a), 5.5 * Math.sin(a) * (d / 5.75), (r() - 0.5) * 1.1],
          r: [size, size * (0.82 + r() * 0.2), 3.0 + r() * 1.1],
          yaw: (r() - 0.5) * 0.6,
          f: 4,
          lump: 0.11,
        });
      }
      // ...smaller ones wedged between them on the outside...
      for (let i = 0; i < 5; i++) {
        const a = ((i + 0.5 + (r() - 0.5) * 0.4) * PI) / 5,
          size = 1.15 + r() * 0.5;
        masses.push({
          c: [7.3 * Math.cos(a), 6.9 * Math.sin(a), (r() - 0.5) * 3.4],
          r: [size, size * 0.85, size * 1.2],
          f: 3,
          lump: 0.12,
        });
      }
      // ...and a spill of boulders at each foot.
      for (const side of [-1, 1])
        for (let j = 0; j < 4; j++)
          masses.push({
            c: [side * (6 + j * 0.7), 1.1 + r() * 0.5, -2 + j * 0.8],
            r: [1.8 + r() * 0.7, 1.9 + r() * 0.6, 1.9 + r() * 0.6],
            yaw: r(),
            f: 3,
            lump: 0.1,
          });
      clump(S, masses, {
        paint: (l, p, i) => STONE[0](l + [0.03, -0.03, 0, 0.04][i % 4]),
        seed: 7,
        floor: -0.6,
        grounded: false,
        bend: 0.1,
        seam: 0.5,
        up: 0.32,
        lift: 0.18,
      });
      return stratify(S.geometry());
    }),
    stock('rock', '#ffffff'),
  );
}
const WATER = '#71999e',
  RIPPLE = '#aac2be';
/** A round town fountain: stone basin, water, a column with a small upper bowl and a ball. */
function fountain(g) {
  const pale = '#e6e8ea';
  const stone = '#c9ccd2';
  cyl(g, '#aeb3ba', 0, 0.11, 0, 1.8, 0.22, 20);
  turned(
    g,
    stock('stone', stone, { size: 0.42 }),
    [
      [1.29, 0.21],
      [1.43, 0.28],
      [1.48, 0.43],
      [1.52, 0.48],
      [1.51, 0.54],
      [1.36, 0.54],
      [1.32, 0.47],
      [1.22, 0.27],
    ],
    32,
  );
  cyl(g, stock('glass', WATER, { finish: 1 }), 0, 0.436, 0, 1.325, 0.025, 32);
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2 + 0.46,
      at = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    const pts = [at(0.58, 1.47), at(0.67, 1.42), at(0.73, 1.1), at(0.78, 0.454)];
    for (let i = 1; i < pts.length; i++)
      beam(g, stock('glass', RIPPLE, { finish: 1 }), pts[i - 1], pts[i], 0.015, 0.83, 5);
    const ripple = ring(
      g,
      stock('glass', RIPPLE, { finish: 1 }),
      pts[3][0],
      0.453,
      pts[3][2],
      0.116,
      0.032,
    );
    ripple.rotation.x = PI / 2;
  }
  cyl(g, stone, 0, 0.95, 0, 0.24, 0.9, 12, 0.78, 1);
  cyl(g, pale, 0, 1.42, 0, 0.64, 0.16, 16, 1, 0.42);
  cyl(g, stock('glass', RIPPLE, { finish: 1 }), 0, 1.495, 0, 0.54, 0.03, 16);
  mesh(
    g,
    cache('fountain-ball', () => {
      const S = soft();
      clump(S, [{ c: [0, 0, 0], r: [1, 1, 1], f: 2 }], {
        paint: (l) => STONE[1](0.45 + l * 0.55),
        lump: 0,
        bend: 0,
        seam: 0,
      });
      return S.geometry();
    }),
    '#ffffff',
    0,
    1.74,
    0,
    0.24,
    0.24,
    0.24,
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
const CRYSTAL = ['#98afcf', '#7eb9bc', '#a18cbb', '#89bcac', '#b5a2bd'];
function crystals(g, v) {
  const r = random(v + 300);
  const foot = mesh(g, bedded(false, 1), stock('rock', '#ffffff'), 0, 0, 0, 1.35, 0.55, 1.25);
  foot.rotation.y = r() * TAU;
  let a = r() * TAU;
  for (let i = 0; i < 5; i++) {
    const b = a + (i * TAU) / 5,
      d = i === 0 ? 0 : 0.34 + r() * 0.17,
      h = i === 0 ? 1.69 : 1.0 + r() * 0.48;
    const m = mesh(
      g,
      mineralGeo(i % 3),
      CRYSTAL[i],
      d * Math.sin(b),
      0.09,
      d * Math.cos(b),
      i === 0 ? 0.25 : 0.18,
      h,
      i === 0 ? 0.24 : 0.17,
    );
    m.rotation.set(i === 0 ? 0.095 : 0.15 + r() * 0.24, b, 0, 'YXZ');
    lit(m, 0.35);
  }
}
function sign(g, v, opts) {
  const c = opts.color ?? '#2f7a5f';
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
// One run of picket fence as a single lean shape: five pickets with rounded shoulders and two
// rails, about a hundred triangles, because the town plans plant them by the dozen.
function fenceGeo() {
  return cache('fence-run', () => {
    const o = forge(),
      R = Math.SQRT1_2,
      slat = (x, H, w, d, z, tone) => {
        const a = x - w / 2,
          b = x + w / 2,
          s = H - 0.09,
          f = z + d / 2,
          k = z - d / 2,
          ring = [
            [a, 0, -1, 0],
            [a, s, -1, 0],
            [a + w * 0.28, H, -R, R],
            [b - w * 0.28, H, R, R],
            [b, s, 1, 0],
            [b, 0, 1, 0],
          ];
        for (let i = 0; i < 5; i++) {
          const [px, py, pnx, pny] = ring[i],
            [qx, qy, qnx, qny] = ring[i + 1],
            flat = i === 2 ? [0, 1, 0] : null;
          o.quad(
            [px, py, f],
            [px, py, k],
            [qx, qy, k],
            [qx, qy, f],
            tone,
            tone,
            tone,
            tone,
            flat ?? [pnx, pny, 0],
            flat ?? [pnx, pny, 0],
            flat ?? [qnx, qny, 0],
            flat ?? [qnx, qny, 0],
          );
        }
        for (const [zz, n] of [
          [f, 1],
          [k, -1],
        ]) {
          const p = ring.map(([px, py]) => [px, py, zz]);
          for (let i = 1; i < 5; i++)
            if (n > 0) o.tri(p[0], p[i + 1], p[i], tone, tone, tone, [0, 0, 1]);
            else o.tri(p[0], p[i], p[i + 1], tone * 0.85, tone * 0.85, tone * 0.85, [0, 0, -1]);
        }
      };
    for (const y of [0.42, 0.81]) {
      const a = [-1.31, y - 0.065],
        b = [1.31, y + 0.065];
      o.quad([a[0], a[1], 0], [b[0], a[1], 0], [b[0], b[1], 0], [a[0], b[1], 0], 0.84);
      o.quad([b[0], a[1], -0.1], [a[0], a[1], -0.1], [a[0], b[1], -0.1], [b[0], b[1], -0.1], 0.7);
      o.quad([a[0], b[1], 0], [b[0], b[1], 0], [b[0], b[1], -0.1], [a[0], b[1], -0.1], 0.9);
    }
    for (let i = 0; i < 5; i++)
      slat(
        (i - 2) * 0.54,
        i % 4 === 0 ? 1.18 : 1.1,
        i % 4 === 0 ? 0.174 : 0.152,
        0.105,
        0.045,
        0.94 + 0.016 * (i % 4),
      );
    const geo = o.done(),
      n = geo.attributes.position.count,
      flow = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) flow[i * 3 + (i < 36 ? 0 : 1)] = 1;
    geo.setAttribute('flow', new THREE.BufferAttribute(flow, 3));
    return geo;
  });
}
function fence(g, v) {
  const c = v % 4 === 3 ? '#bf955f' : white;
  mesh(g, fenceGeo(), stock('wood', c, { size: 0.14 }));
  for (const s of [-1, 1]) {
    box(g, stock('wood', c), s * 1.08, 1.175, 0.019, 0.191, 0.058, 0.162);
    const cap = cyl(
      g,
      stock('paint', tint(c, ink, 0.075)),
      s * 1.08,
      1.229,
      0.019,
      0.134,
      0.062,
      4,
      0.48,
      1,
    );
    cap.rotation.y = PI / 4;
  }
  for (let j = 0; j < 5; j++)
    for (const y of [0.42, 0.81]) rivet(g, (j - 2) * 0.54, y, 0.099, 0.018, '#847e70');
}
function lamp(g, v) {
  const c = v % 3 === 2 ? '#5d6877' : '#2f6b5e';
  cyl(g, stock('stone', '#bdb8ab'), 0, 0.12, 0, 0.3, 0.24, 8);
  const ironPaint = stock('paint', c, { finish: 0.32 });
  turned(
    g,
    ironPaint,
    [
      [0.207, 0.24],
      [0.216, 0.275],
      [0.204, 0.3],
      [0.163, 0.37],
      [0.141, 0.51],
      [0.137, 0.57],
      [0.148, 0.59],
      [0.145, 0.624],
      [0.108, 0.65],
      [0.082, 0.75],
      [0.066, 2.58],
    ],
    14,
  );
  cyl(g, brass, 0, 0.67, 0, 0.116, 0.037, 12);
  cyl(g, brass, 0, 2.62, 0, 0.1, 0.06, 6);
  cyl(g, ironPaint, 0, 2.7, 0, 0.21, 0.14, 12, 1, 0.42);
  // Milk glass in a cast gallery, not an amber ball. Bend the four cage rods to the same
  // section as the glass so the rods stay visible at the equator, including at grazing angles.
  const globe = [
    [0.139, 2.752],
    [0.223, 2.822],
    [0.269, 2.922],
    [0.282, 3.014],
    [0.262, 3.122],
    [0.21, 3.211],
    [0.147, 3.273],
  ];
  lit(turned(g, stock('glass', '#e8dfc9', { finish: 0.55 }), globe, 20));
  const cage = cache('lantern-cage', () => {
    const S = soft('metal'),
      tone = components('#64625a');
    S.use('metal', { size: 0.005, finish: 0.41 });
    for (let j = 0; j < 4; j++) {
      const a = PI * (0.25 + j / 2),
        line = globe.map(([r, y]) => [(r + 0.015) * Math.cos(a), y, (r + 0.015) * Math.sin(a)]);
      limb(
        S,
        line,
        () => 0.012,
        4,
        () => tone,
      );
    }
    return S.geometry();
  });
  mesh(g, cage, '#fff');
  turned(
    g,
    ironPaint,
    [
      [0.164, 3.265],
      [0.205, 3.283],
      [0.209, 3.309],
      [0.18, 3.32],
      [0.083, 3.357],
      [0.059, 3.38],
    ],
    16,
  );
  cyl(g, brass, 0, 3.42, 0, 0.05, 0.1, 6, 0.4, 1);
}
function mailbox(g, v, opts) {
  const c = stock('paint', opts.color ?? (v % 2 ? '#527b99' : '#b84c40'));
  box(g, stock('wood', wood), 0, 0.59, 0, 0.19, 1.18, 0.22);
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
  madeOf(g, 'paint', { finish: 0.28 });
  // Different cuts of the same oiled hardwood. The sawn grain runs along each board,
  // while the bent supports are dull, painted iron and the exposed fasteners are metal.
  const slats = v % 2 ? ['#a18c70', '#b09a7b', '#a99074'] : ['#977a5b', '#a68a68', '#987f64'];
  let cut = 0;
  const plank = (y, z, tilt) => {
    const m = board(g, slats[cut++ % slats.length], 0, y, z, 2.1, 0.071, tilt ? 0.173 : 0.159);
    m.rotation.x = tilt;
    for (const x of [-0.82, 0.82]) {
      const b = rivet(
        g,
        x,
        y + 0.038 * Math.cos(tilt),
        z + 0.038 * Math.sin(tilt),
        0.016,
        '#78756a',
        'up',
      );
      b.rotation.x += tilt;
    }
  };
  // Rounded planks: four for the seat, two leaning back.
  for (let i = 0; i < 4; i++) plank(0.57, -0.27 + i * 0.185, 0);
  plank(0.9, -0.42, -1.36);
  plank(1.13, -0.47, -1.36);
  for (const x of [-0.82, 0.82]) {
    for (const z of [-0.31, 0.27]) box(g, stock('metal', ink), x, 0.034, z, 0.16, 0.068, 0.153);
    box(g, ink, x, 0.27, 0.27, 0.09, 0.54, 0.09);
    box(g, ink, x, 0.27, -0.3, 0.09, 0.54, 0.09);
    box(g, ink, x, 0.5, 0, 0.1, 0.08, 0.74);
    spar(g, ink, [x, 0.5, -0.34], [x, 1.24, -0.5], 0.085, 0.085);
    benchArm(g, x, ink);
  }
}
function crate(g, v) {
  const c = v % 2 ? '#b69568' : '#b79162';
  for (const x of [-0.34, 0.34])
    board(g, '#a58861', x, 0.028, 0, 0.92, 0.056, 0.14).rotation.y = PI / 2;
  for (let i = 0; i < 5; i++) {
    const shade = tint(c, woodLite, ((i * 3) % 5) * 0.048);
    for (const s of [-1, 1]) {
      board(g, shade, 0, 0.117 + i * 0.196, s * 0.432, 1.01, 0.185, 0.092);
      board(g, shade, s * 0.466, 0.117 + i * 0.196, 0, 0.86, 0.185, 0.083).rotation.y = PI / 2;
    }
    board(g, shade, (i - 2) * 0.197, 1.006, 0, 0.92, 0.054, 0.187).rotation.y = PI / 2;
  }
  for (const s of [-1, 1]) {
    const f = group(g, 0, 0, s * 0.477, s < 0 ? PI : 0);
    for (const x of [-0.43, 0.43]) box(f, woodLite, x, 0.5, 0.034, 0.13, 0.98, 0.1);
    for (const y of [0.115, 0.895]) box(f, woodLite, 0, y, 0.04, 1.03, 0.137, 0.11);
    spar(f, '#c9a777', [-0.371, 0.18, 0.066], [0.365, 0.828, 0.066], 0.102, 0.083);
    for (const x of [-0.43, 0.43]) for (const y of [0.115, 0.895]) rivet(f, x, y, 0.105, 0.022);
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
    return o.done(40);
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
    turned(
      g,
      stock('metal', '#7b8071', { finish: 0.27 }),
      [
        [rad - 0.012, y - 0.045],
        [rad, y - 0.042],
        [rad + 0.003, y + 0.04],
        [rad - 0.008, y + 0.045],
      ],
      16,
    );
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
      colors = ['#456e88', '#668c9e', '#dfdcd1', '#ab9170', '#91775c'].map(components);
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
    return o.done(50);
  });
}
function boat(g, v) {
  mesh(g, boatBody(), stock('wood', '#fff', { flow: [0, 0, 1] }), 0, 0, 0);
  box(g, '#8b7660', 0, 0.059, 0, 0.2, 0.118, 2.74);
  for (const z of [-0.93, -0.14, 0.7]) {
    board(
      g,
      v % 2 ? '#bda17a' : '#b69a73',
      0,
      0.47,
      z,
      z === -0.93 ? 1.14 : z > 0 ? 1.24 : 1.38,
      0.071,
      0.24,
    );
  }
  beam(g, woodLite, [-0.55, 0.54, -1.17], [0.56, 0.63, 1.19], 0.045, 0.86, 7);
  ropeCoil(g, -0.3, 0.247, 0.96, 0.22);
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const z = -1.54 + 0.66 * j,
        w = 0.78 * (1 - Math.pow(Math.abs(z) / 2, 2));
      beam(g, stock('wood', wood), [s * w * 0.49, 0.245, z], [s * w * 0.91, 0.51, z], 0.022, 1, 5);
    }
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
  cyl(g, '#8f969e', 0, 0.16, 0, 0.58, 0.32, 10, 1, 1, 0.49);
  cyl(g, '#aab0b6', 0, 0.52, 0, 0.44, 0.45, 10, 0.86, 1, 0.37);
  cyl(g, '#c9ced2', 0, 0.79, 0, 0.48, 0.13, 10);
  // A smooth carved bird: body, head, folded wings and tail as soft masses.
  mesh(
    g,
    cache('stone-bird', () => {
      const S = soft();
      clump(
        S,
        [
          { c: [0, 1.4, -0.02], r: [0.42, 0.56, 0.36], f: 2 },
          { c: [0, 1.98, 0.1], r: [0.29, 0.3, 0.28], f: 2 },
          { c: [0.4, 1.5, -0.08], r: [0.16, 0.5, 0.3], yaw: 0.2, f: 1 },
          { c: [-0.4, 1.5, -0.08], r: [0.16, 0.5, 0.3], yaw: -0.2, f: 1 },
          { c: [0, 1.08, -0.36], r: [0.2, 0.14, 0.4], f: 1 },
          { c: [0, 1.93, 0.42], r: [0.09, 0.08, 0.2], f: 1 },
        ],
        { paint: (l) => STONE[1](0.3 + l * 0.7), seed: 4, lump: 0, bend: 0.1, seam: 0.5 },
      );
      return S.geometry();
    }),
    '#ffffff',
  );
  for (const s of [-1, 1])
    beam(g, '#9aa1a8', [s * 0.15, 0.85, 0.08], [s * 0.11, 1.05, 0], 0.07, 0.88, 6);
}
function flag(g, v, opts) {
  cyl(g, stock('stone', '#999d8c'), -0.12, 0.12, 0, 0.3, 0.24, 8);
  cyl(g, stock('wood', woodLite), -0.12, 1.68, 0, 0.073, 3.22, 8, 0.8, 1);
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
    return o.done(60);
  });
  mesh(
    g,
    geom,
    stock('cloth', opts.color ?? (v % 2 ? '#e2473a' : '#4a5cc8'), { flow: [1, 0, 0] }),
    -0.06,
    2.34,
    0,
    1.29,
    1,
    1,
  );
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
    return o.done(35);
  });
}
function well(g, v) {
  mesh(g, wellStone(), stock('stone', '#b7b19e'));
  cyl(g, stock('glass', '#699390'), 0, 0.22, 0, 0.69, 0.065, 16);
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
const whichTree = new Set(['oak', 'birch', 'forest', 'pine', 'sakura', 'deadtree', 'palm']);
export function prop(g, kind, v, opts) {
  if (whichTree.has(kind)) {
    tree(g, kind, v, opts.far === true);
    return;
  }
  switch (kind) {
    case 'rock':
    case 'boulder':
      rocks(g, v, kind === 'boulder');
      break;
    case 'arch':
      rockArch(g);
      break;
    case 'windmill':
      windmill(g);
      break;
    case 'sails':
      sails(g);
      break;
    case 'lighthouse':
      lighthouse(g);
      break;
    case 'liner':
      liner(g);
      break;
    case 'pier':
      pier(g, v, opts);
      break;
    case 'plank':
      plank(g, v, opts);
      break;
    case 'bridgepost':
      bridgepost(g, v, opts);
      break;
    case 'signframe':
      signframe(g);
      break;
    case 'pond':
      pond(g, v, opts);
      break;
    case 'fountain':
      fountain(g);
      break;
    case 'crystal':
      crystals(g, v);
      break;
    case 'flowerbed':
    case 'flowers':
      flowers(g, v, opts.far === true);
      break;
    case 'grass':
      grass(g, v, opts.far === true);
      break;
    case 'fern':
      fern(g, v, opts.far === true);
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
      shrub(
        g,
        0,
        0,
        0,
        kind === 'hedge' ? 1.15 : 0.85,
        kind === 'hedge' ? 1.15 : 1.1,
        v,
        kind === 'hedge' ? 'hedge' : 'bush',
        opts.far === true,
      );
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
