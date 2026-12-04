import {
  sides,
  PI,
  TAU,
  ink,
  cream,
  ivory,
  O,
  S,
  ease,
  ell,
  pear,
  rock,
  sculpt,
  skull,
  muzzle,
  tube,
  pipe,
  loft,
  stem,
  fang,
  leaf,
  line,
  trace,
  cut,
  patch,
  mark,
  hood,
  eye,
  eyes,
  keenEye,
  slitEye,
  nose,
  smile,
  foot,
  legs4,
  biped,
  arm,
  joint,
  frame,
  surf,
  torus,
  spineTape,
  fringe,
  blade,
  tuft,
  beak,
  perch,
  shell,
  whiskers,
  bolt,
  trunk,
  swirl,
  lumpy,
  webbed,
  aim,
  rounded,
  aside,
  mouthTrace,
  paint,
} from './kit.js';
// Eroded beds and two oblique cleavage planes interrupt the silhouette, not just the pigment.
const roughRock = lumpy(0.074);
function fractured(x, y, z) {
  const p = roughRock(x, y, z),
    cap = Math.min(
      1,
      0.91 / (Math.abs(0.66 * x + 0.68 * y + 0.32 * z) || 1e-7),
      0.94 / (Math.abs(0.24 * x - 0.46 * y + 0.86 * z) || 1e-7),
    ),
    fault = y * 0.78 + x * 0.43 - z * 0.27 + 0.09 * Math.sin(7 * z + 2 * x),
    split =
      0.033 * Math.exp(-Math.abs(fault - 0.24) * 39) +
      0.023 * Math.exp(-Math.abs(fault + 0.38) * 48),
    bed = 0.019 * Math.sin(17 * fault + 0.8 * Math.sin(5 * x));
  return p.map((v) => v * (cap - split + bed));
}
// A lumpy rock. Rock pieces are small and come in numbers (crags, clods, plates), so the mesh
// follows their size; heads and bodies keep the full density of `sculpt`.
function boulder(g, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0, res = 0) {
  const m = Math.max(a, b, c);
  sculpt(
    g,
    'faulted boulder',
    fractured,
    x,
    y,
    z,
    a,
    b,
    c,
    col,
    rx,
    ry,
    rz,
    res || (m > 0.16 ? 30 : m > 0.08 ? 20 : 14),
  );
}
// A clenched rock fist: a lumpy ball with four knuckles and a thumb.
function fist(g, x, y, z, w, c, s = 1) {
  boulder(g, x, y, z, w, w * 0.92, w * 0.9, c, 0.3, 0.6, 0.2);
  for (let i = 0; i < 4; i++)
    ell(g, x + (i - 1.5) * w * 0.42, y + w * 0.3, z + w * 0.62, w * 0.26, w * 0.34, w * 0.3, c);
  ell(
    g,
    x - s * w * 0.75,
    y - w * 0.05,
    z + w * 0.35,
    w * 0.3,
    w * 0.36,
    w * 0.34,
    c,
    0,
    0,
    s * 0.4,
  );
}
// Geodude and Graveler: a living boulder with brawny arms.
function stone(g, n) {
  if (n === 'golem') return golem(g);
  const gra = n === 'graveler',
    c = gra ? '#9f9d96' : '#a6a49e',
    dk = gra ? '#807e78' : '#8a8882',
    h = joint(g, 'head', 0, gra ? 0.66 : 0.4, 0),
    r = skull(h, 'faulted boulder', gra ? [0.36, 0.37, 0.31] : [0.28, 0.24, 0.25], fractured, c);
  // crags on the crown and back
  for (let i = 0; i < (gra ? 16 : 9); i++) {
    const lon = 1.2 + ((i * 2.4) % (TAU - 2.4)),
      lat = 0.1 + ((i * 0.37) % 1) * 1.1,
      f = surf(h, O, r, lon, lat, -0.02);
    boulder(f, 0, 0, 0, 0.085 + (i % 3) * 0.012, 0.075, 0.05, i % 2 ? dk : c, 0, 0, i);
  }
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: gra ? 0.4 : 0.48,
      lat: 0.2,
      w: gra ? 0.06 : 0.052,
      h: gra ? 0.036 : 0.03,
      sclera: '#f6f3e6',
      iris: '#2c2a2c',
      angle: 0.32,
    });
    const b = surf(h, O, r, s * (gra ? 0.42 : 0.5), 0.42, -0.012);
    boulder(b, 0, 0, 0, 0.1, 0.045, 0.04, dk, 0, 0, -s * 0.3);
    const a = joint(g, 'arm' + S(s), s * r[0] * 0.86, gra ? 0.78 : 0.4, 0, 0, 0, -s * 0.12);
    tube(
      a,
      [
        [-s * 0.06, 0, 0, 0.03],
        [0, 0, 0, 0.08],
        [s * 0.14, -0.02, -0.02, 0.095],
        [s * 0.23, 0.04, 0, 0.072],
        [s * 0.27, 0.17, 0.03, 0.082],
      ],
      c,
      16,
    );
    fist(a, s * 0.28, 0.26, 0.05, 0.105, c, s);
    if (gra) {
      const b2 = joint(g, 'armLow' + S(s), s * r[0] * 0.8, 0.5, 0.08);
      tube(
        b2,
        [
          [-s * 0.06, 0, 0, 0.03],
          [0, 0, 0, 0.065],
          [s * 0.08, -0.05, 0.08, 0.07],
          [s * 0.1, -0.06, 0.2, 0.06],
        ],
        c,
        14,
      );
      fist(b2, s * 0.1, -0.06, 0.26, 0.075, c, s);
      const l = joint(g, 'leg' + S(s), s * 0.18, 0.3, 0.0);
      boulder(l, 0, -0.04, 0, 0.115, 0.15, 0.115, c, 0, s, 0);
      ell(l, s * 0.01, -0.2, 0.05, 0.12, 0.06, 0.16, c);
    }
  }
  // A mouth of stone is a crack: one lip of rock over another, dark between them. (It was a
  // rope laid across the boulder.)
  mouthTrace(
    h,
    O,
    r,
    [
      [-0.7, -0.28],
      [-0.35, -0.36],
      [0, -0.33],
      [0.35, -0.36],
      [0.7, -0.28],
    ],
    0.006,
    paint('#3b3933', 'rock', { size: 0.02 }),
    0.002,
    0.075,
  );
  return { h: gra ? 1.25 : 0.87, gait: gra ? 'walk' : 'hover' };
}
function onix(g) {
  const list = [
      [-0.49, 0.105, -0.46, 0.07],
      [-0.35, 0.118, -0.514, 0.1],
      [-0.139, 0.158, -0.567, 0.131],
      [0.093, 0.195, -0.592, 0.146],
      [0.319, 0.21, -0.508, 0.157],
      [0.481, 0.227, -0.342, 0.177],
      [0.517, 0.243, -0.122, 0.189],
      [0.391, 0.279, 0.069, 0.197],
      [0.174, 0.374, 0.129, 0.204],
      [-0.031, 0.526, 0.088, 0.195],
      [-0.119, 0.741, 0.021, 0.18],
      [-0.092, 0.949, 0.022, 0.159],
      [-0.029, 1.132, 0.063, 0.157],
    ],
    c = '#a4a6a3',
    c2 = '#96989a';
  list.forEach(([x, y, z, r], i) => {
    const p = i > 8 ? joint(g, 'coil' + i, x, y, z) : frame(g, x, y, z);
    boulder(p, 0, 0, 0, r * 1.14, r * 0.98, r * 1.06, i % 2 ? c : c2, i * 0.7, i * 1.3, i * 0.4);
  });
  const h = joint(g, 'head', 0, 1.35, 0.11),
    lump = fractured,
    snout = muzzle({ fwd: 0.3, drop: 0.12, wide: 0.9, top: 0.25, from: 0.2, pinch: 0.05 }),
    r = skull(
      h,
      'onix faulted wedge',
      [0.272, 0.203, 0.283],
      (x, y, z) => {
        let [a, b, d] = snout(...lump(x, y, z));
        const front = ease(z + 0.05),
          jaw = ease(-y);
        // The broad planes of the maxilla meet a square, sloping chin, as in the silhouette.
        return [
          Math.sign(a) * Math.abs(a) ** 0.81 * (1 + 0.07 * jaw),
          b * (1 - 0.15 * front) - 0.07 * front,
          d + 0.15 * front * (1 - 0.3 * Math.abs(a)),
        ];
      },
      c,
    );
  tube(
    h,
    [
      [0, 0.1, -0.03, 0.08, 0.06],
      [0, 0.26, -0.05, 0.062, 0.045],
      [0, 0.42, -0.09, 0.034, 0.026],
      [0, 0.53, -0.13, 0.004, 0.004],
    ],
    c,
    12,
  );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.62,
      lat: 0.18,
      w: 0.042,
      h: 0.024,
      sclera: '#f3f0e2',
      iris: '#2c2a2c',
      angle: 0.3,
    });
    const b = surf(h, O, r, s * 0.62, 0.42, -0.014);
    boulder(b, 0, 0, 0, 0.1, 0.045, 0.045, c2, 0, 0, -s * 0.3);
  }
  trace(
    h,
    O,
    r,
    [
      [-0.8, -0.28],
      [-0.4, -0.38],
      [0, -0.4],
      [0.4, -0.38],
      [0.8, -0.28],
    ],
    0.008,
    '#5f6160',
  );
  // Last boulder's outer cap, then each stone centre, skull centre, snout (not the horn).
  const end = list[0],
    prev = list[1],
    d = end.slice(0, 3).map((v, i) => v - prev[i]);
  const tip = d.map((v, i) => end[i] + (v / Math.hypot(...d)) * end[3]);
  return { h: 2.39, gait: 'crawl', tape: spineTape(list, h, r, tip) };
}
// Diglett and Dugtrio.
function dig(g, n) {
  const tri = n === 'dugtrio',
    c = '#b8774e',
    all = tri
      ? [
          [-0.15, 0, 0.03, 0.11],
          [0.15, 0, 0, 0.115],
          [0, 0.07, -0.1, 0.13],
        ]
      : [[0, 0, 0, 0.14]];
  all.forEach(([x, y, z, w], i) => {
    const h = joint(g, i ? 'crest' + i : 'head', x, 0.2 + y, z),
      r = [w, w * 1.5, w * 0.97];
    ell(h, ...O, ...r, c, 0, 0, 0, 2);
    eyes(h, O, r, { lon: 0.42, lat: 0.16, w: w * 0.1, h: w * 0.2, style: 'dark', iris: '#2a2224' });
    const nz = surf(h, O, r, 0, -0.12, 0);
    ell(nz, 0, 0, 0, w * 0.36, w * 0.2, w * 0.16, '#ee8f9c');
  });
  const R = tri ? 0.34 : 0.23;
  for (let k = 0; k < 16; k++) {
    const a = (TAU * k) / 16;
    boulder(
      g,
      Math.sin(a) * R * 0.85,
      0.05,
      Math.cos(a) * R * 0.7,
      0.08,
      0.05 + (k % 3) * 0.012,
      0.075,
      k % 2 ? '#8f7b5e' : '#a08a68',
      k,
      k * 2,
      0.3,
    );
  }
  // it travels under the ground: its mound slides along with it
  return { h: tri ? 0.84 : 0.65, gait: 'still', way: 'glide' };
}
function rhino(g, n) {
  if (n === 'rhydon') return rhydon(g);
  const c = '#a7afb7',
    dk = '#8b939d';
  trunk(g, { y: 0.4, len: 0.5, w: 0.24, d: 0.22, c, n: 22 });
  // slabs of armour over the shoulders, flanks and haunches
  for (const [x, y, z, w, hh, t, ry] of [
    [0.2, 0.46, 0.17, 0.16, 0.18, 0.07, 1.2],
    [0.22, 0.44, -0.03, 0.15, 0.17, 0.07, 1.57],
    [0.2, 0.45, -0.22, 0.16, 0.18, 0.07, 1.95],
  ])
    for (const s of sides) boulder(g, s * x, y, z, w, hh, t, dk, 0, s * ry, 0);
  for (let i = 0; i < 4; i++)
    fang(g, [0, 0.58, 0.16 - i * 0.13], [0, 0.72 - i * 0.012, 0.11 - i * 0.14], 0.06, dk);
  legs4(g, { x: 0.18, y: 0.3, z: 0.19, l: 0.27, w: 0.09, d: 0.095, c, claw: ivory, wide: 1.08 });
  const h = joint(g, 'head', 0, 0.5, 0.36),
    r = skull(
      h,
      'rhyhorn skull',
      [0.21, 0.18, 0.2],
      muzzle({ fwd: 0.55, drop: 0.14, wide: 0.9, top: 0.3, from: 0.15, pinch: 0.12 }),
      c,
    );
  tube(
    h,
    [
      [0, 0.0, 0.24, 0.05, 0.045],
      [0, 0.08, 0.3, 0.04, 0.034],
      [0, 0.19, 0.35, 0.004, 0.004],
    ],
    '#e6e2d2',
    12,
  );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.8,
      lat: 0.22,
      w: 0.04,
      h: 0.026,
      sclera: '#f6f3e6',
      iris: '#c9403c',
      angle: 0.3,
    });
    const p = surf(h, O, r, s * 1.15, 0.2, -0.015);
    boulder(p, 0, 0, 0, 0.1, 0.1, 0.045, dk, 0, 0, s);
    fang(h, [s * 0.12, 0.1, -0.06], [s * 0.2, 0.24, -0.12], 0.05, c);
    const t = surf(h, O, r, s * 0.4, -0.4, 0);
    fang(t, [0, 0.008, 0.002], [0, -0.04, 0.012], 0.016, ivory);
    const nz = surf(h, O, r, s * 0.12, -0.12, 0.001);
    ell(nz, 0, 0, 0, 0.01, 0.007, 0.004, '#6f7780', 0, 0, 0, 0);
  }
  trace(
    h,
    O,
    r,
    [
      [-0.75, -0.3],
      [-0.38, -0.4],
      [0, -0.42],
      [0.38, -0.4],
      [0.75, -0.3],
    ],
    0.006,
    '#6f7780',
  );
  const t = joint(g, 'tail', 0, 0.38, -0.34);
  tube(
    t,
    [
      [0, 0.02, 0.08, 0.09],
      [0, 0, -0.05, 0.085],
      [0, 0.02, -0.16, 0.05],
      [0, 0.06, -0.24, 0.004],
    ],
    c,
    12,
  );
  return { h: 1.04, gait: 'quad' };
}
// Cubone and Marowak.
function bone(g, n) {
  const mar = n === 'marowak',
    c = mar ? '#c69b60' : '#cda669',
    bel = '#f5e6bc',
    sk = '#f3efe3',
    shade = '#cfc8b4',
    q = mar ? 1.15 : 1;
  loft(
    g,
    [
      [0, 0.13, -0.02, 0.06],
      [0, 0.2, -0.01, 0.17 * q, 0.15 * q],
      [0, 0.34 * q, 0, 0.18 * q, 0.16 * q],
      [0, 0.48 * q, 0.02, 0.13, 0.12],
      [0, 0.56 * q, 0.03, 0.08, 0.08],
    ],
    c,
    { n: 20, belly: { col: bel, half: (t) => 0.95 - 0.25 * t } },
  );
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.1 * q, 0.17, 0.0);
    ell(l, s * 0.01, -0.01, 0.02, 0.08 * q, 0.09 * q, 0.095 * q, c);
    ell(l, s * 0.02, -0.115, 0.07, 0.07 * q, 0.045, 0.115 * q, c);
    fang(l, [s * 0.02, -0.12, 0.16 * q], [s * 0.022, -0.145, 0.23 * q], 0.026, ivory);
    const a = joint(g, 'arm' + S(s), s * 0.15 * q, 0.46 * q, 0.03, 0, 0, s * 0.12);
    tube(
      a,
      [
        [-s * 0.05, 0.02, 0, 0.02],
        [0, 0, 0, 0.048 * q],
        [s * 0.04, -0.07, 0.03, 0.044 * q],
        [s * 0.05, -0.14, 0.09, 0.04 * q],
      ],
      c,
      12,
    );
    ell(a, s * 0.05, -0.155, 0.105, 0.045 * q, 0.042 * q, 0.045 * q, c);
    if (s > 0) {
      const b = frame(a, 0.05, -0.16, 0.12, -0.5, 0, -0.5);
      stem(b, [0, -0.1, 0], [0, 0.3 * q, 0], 0.02, 0.026, '#f0ead8', 10);
      for (const k of sides) {
        ell(b, k * 0.022, 0.31 * q, 0, 0.032, 0.032, 0.03, '#f0ead8');
        ell(b, k * 0.016, -0.105, 0, 0.022, 0.022, 0.022, '#f0ead8');
      }
    }
  }
  const t = joint(g, 'tail', 0, 0.2, -0.14 * q);
  tube(
    t,
    [
      [0, 0.02, 0.06, 0.06],
      [0, 0, -0.04, 0.06],
      [0, 0.0, -0.14, 0.035],
      [0, 0.03, -0.21, 0.004],
    ],
    c,
    12,
  );
  for (const z of [-0.03, -0.1]) fang(t, [0, 0.04, z], [0, 0.1, z - 0.04], 0.022, c);
  const h = joint(g, 'head', 0, 0.74 * q, 0.05);
  if (!mar) ell(h, 0, -0.09, 0.04, 0.14, 0.09, 0.14, c);
  const r = skull(
    h,
    mar ? 'marowak skull' : 'cubone skull',
    mar ? [0.2, 0.175, 0.2] : [0.215, 0.19, 0.2],
    muzzle({
      fwd: mar ? 0.5 : 0.42,
      drop: 0.1,
      wide: 0.75,
      top: 0.3,
      from: 0.2,
      pinch: mar ? 0.4 : 0.25,
    }),
    sk,
  );
  for (const s of sides) {
    patch(
      h,
      O,
      r,
      s * 0.66,
      0.12,
      0.25,
      0.23,
      '#4f4238',
      s * 0.3,
      (t) => 0.9 + 0.12 * Math.cos(3 * t),
      0.004,
    );
    if (mar)
      keenEye(h, O, r, s, {
        lon: 0.66,
        lat: 0.12,
        w: 0.04,
        h: 0.026,
        sclera: '#f6f3e6',
        iris: '#5a3a2a',
        angle: 0.3,
      });
    else
      eye(h, O, r, s, { lon: 0.66, lat: 0.1, w: 0.034, h: 0.042, style: 'dark', iris: '#5a3a2a' });
    tube(
      h,
      [
        [s * 0.11, 0.1, -0.05, 0.05, 0.04],
        [s * 0.17, 0.19, -0.1, 0.035, 0.028],
        [s * 0.2, 0.27, -0.16, 0.004, 0.004],
      ],
      sk,
      10,
    );
    const nz = surf(h, O, r, s * 0.1, -0.08, 0.001);
    ell(nz, 0, 0, 0, 0.011, 0.014, 0.005, '#4f4238', 0, 0, 0, 0);
    for (let k = 0; k < 3; k++) {
      const tt = surf(h, O, r, s * (0.2 + k * 0.22), -0.5 + k * 0.03, 0);
      fang(tt, [0, 0.01, 0], [0, -0.035, 0.006], 0.016, sk);
    }
  }
  trace(
    h,
    O,
    r,
    [
      [0, 0.9],
      [0, 0.5],
      [0, 0.2],
    ],
    0.004,
    shade,
  );
  return { h: mar ? 1.09 : 0.83 };
}
function golem(g) {
  const sh = '#7c7960',
    sh2 = '#8d8a6d',
    c = '#a5a186',
    B = [0, 0.62, 0],
    br = [0.42, 0.4, 0.38];
  ell(g, ...B, ...br, '#6a6752', 0, 0, 0, 2);
  // the shell: fitted plates all round, open where the head looks out
  for (let i = 0; i < 46; i++) {
    const y = 1 - ((i + 0.5) / 46) * 2,
      rad = Math.sqrt(1 - y * y),
      a = i * 2.39996,
      x = Math.cos(a) * rad,
      z = Math.sin(a) * rad;
    if (z > 0.5 && Math.abs(x) < 0.45 && y > 0.1 && y < 0.85) continue;
    const f = surf(g, B, br, Math.atan2(x, z), Math.asin(y), -0.025);
    boulder(f, 0, 0, 0, 0.13, 0.125, 0.06, i % 2 ? sh : sh2, 0, 0, i, 12);
  }
  const h = joint(g, 'head', 0, 0.86, 0.3),
    r = skull(
      h,
      'golem skull',
      [0.17, 0.15, 0.17],
      muzzle({ fwd: 0.3, drop: 0.1, wide: 0.85, top: 0.2, from: 0.25, pinch: 0.1 }),
      c,
    );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.6,
      lat: 0.2,
      w: 0.042,
      h: 0.026,
      sclera: '#f6f3e6',
      iris: '#c9403c',
      angle: 0.3,
    });
    const a = joint(g, 'arm' + S(s), s * 0.4, 0.64, 0.14, 0, 0, s * 0.3);
    tube(
      a,
      [
        [-s * 0.08, 0.02, -0.02, 0.04],
        [0, 0, 0, 0.085],
        [s * 0.08, -0.08, 0.06, 0.075],
        [s * 0.1, -0.14, 0.15, 0.07],
      ],
      c,
      14,
    );
    for (const i of [-1, 0, 1])
      fang(a, [s * 0.1 + i * 0.04, -0.15, 0.19], [s * 0.1 + i * 0.055, -0.18, 0.27], 0.024, ivory);
    const l = joint(g, 'leg' + S(s), s * 0.2, 0.27, 0.06);
    tube(
      l,
      [
        [0, 0.08, -0.02, 0.04],
        [0, 0, 0, 0.1],
        [s * 0.01, -0.12, 0.02, 0.09],
        [s * 0.012, -0.19, 0.04, 0.085],
      ],
      c,
      14,
    );
    ell(l, s * 0.014, -0.215, 0.08, 0.1, 0.05, 0.14, c);
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.014 + i * 0.05, -0.225, 0.19],
        [s * 0.014 + i * 0.06, -0.245, 0.26],
        0.026,
        ivory,
      );
  }
  trace(
    h,
    O,
    r,
    [
      [-0.6, -0.32],
      [-0.3, -0.4],
      [0, -0.42],
      [0.3, -0.4],
      [0.6, -0.32],
    ],
    0.006,
    '#6a6752',
  );
  return { h: 1.66 };
}
function rhydon(g) {
  const c = '#a4acb5',
    bel = '#ede7d2',
    dk = '#8a929c',
    horn = '#ebe6d6';
  loft(
    g,
    [
      [0, 0.26, -0.04, 0.08],
      [0, 0.36, -0.03, 0.27, 0.25],
      [0, 0.6, 0, 0.3, 0.27],
      [0, 0.84, 0.03, 0.26, 0.23],
      [0, 1.0, 0.06, 0.19, 0.175],
      [0, 1.09, 0.085, 0.15, 0.145],
    ],
    c,
    { n: 26, belly: { col: bel, half: (t) => 0.95 - 0.2 * t } },
  );
  for (const y of [0.42, 0.54, 0.66, 0.78])
    line(
      g,
      [
        [-0.2, y + 0.02, 0.2],
        [-0.1, y, 0.252],
        [0, y - 0.005, 0.268],
        [0.1, y, 0.252],
        [0.2, y + 0.02, 0.2],
      ],
      0.005,
      '#cfc8ae',
    );
  for (let i = 0; i < 5; i++)
    fang(
      g,
      [0, 1.0 - i * 0.15, -0.14 - (i > 2 ? 0.06 : 0.03 * i)],
      [0, 1.1 - i * 0.15, -0.3 - (i > 2 ? 0.06 : 0.03 * i)],
      0.07,
      dk,
    );
  const h = joint(g, 'head', 0, 1.22, 0.14),
    r = skull(
      h,
      'rhydon skull',
      [0.2, 0.175, 0.2],
      muzzle({ fwd: 0.55, drop: 0.14, wide: 0.85, top: 0.28, from: 0.15, pinch: 0.15 }),
      c,
    );
  // the drill: a cone with a spiral groove
  const base = [0, 0.02, 0.24],
    tip = [0, 0.3, 0.46],
    ax = [0, 0.787, 0.617],
    v2 = [0, -0.617, 0.787];
  tube(
    h,
    [
      [...base, 0.062],
      [0, 0.1, 0.303, 0.048],
      [0, 0.2, 0.382, 0.026],
      [...tip, 0.003],
    ],
    horn,
    14,
  );
  line(
    h,
    Array.from({ length: 25 }, (_, i) => {
      const t = i / 24,
        rr = 0.063 * (1 - t) + 0.004,
        a = t * TAU * 3.5;
      return [
        base[0] + Math.cos(a) * rr,
        base[1] + (tip[1] - base[1]) * t + Math.sin(a) * rr * v2[1],
        base[2] + (tip[2] - base[2]) * t + Math.sin(a) * rr * v2[2],
      ];
    }),
    0.006,
    '#b9b3a0',
  );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.74,
      lat: 0.22,
      w: 0.04,
      h: 0.026,
      sclera: '#f6f3e6',
      iris: '#c9403c',
      angle: 0.3,
    });
    const e = joint(h, 'ear' + S(s), s * 0.16, 0.06, -0.05);
    for (const [a, len] of [
      [0.9, 0.16],
      [0.3, 0.2],
      [-0.3, 0.16],
    ])
      blade(
        e,
        [0, 0, 0],
        [s * Math.cos(a) * len, Math.sin(a) * len, -0.1],
        0.05,
        0.02,
        c,
        [0, 0, 0],
        7,
      );
    const t = surf(h, O, r, s * 0.34, -0.38, 0);
    fang(t, [0, 0.008, 0.002], [0, -0.045, 0.014], 0.017, ivory);
    const a = joint(g, 'arm' + S(s), s * 0.27, 0.92, 0.06, 0, 0, s * 0.1);
    tube(
      a,
      [
        [-s * 0.07, 0.03, -0.01, 0.03],
        [0, 0, 0, 0.085],
        [s * 0.05, -0.12, 0.03, 0.075],
        [s * 0.065, -0.23, 0.1, 0.065],
        [s * 0.055, -0.27, 0.17, 0.06],
      ],
      c,
      14,
    );
    for (const i of [-1, 0, 1])
      fang(
        a,
        [s * 0.055 + i * 0.035, -0.28, 0.2],
        [s * 0.055 + i * 0.048, -0.31, 0.28],
        0.022,
        ivory,
      );
    const l = joint(g, 'leg' + S(s), s * 0.18, 0.36, 0.0);
    ell(l, s * 0.02, -0.03, 0.03, 0.14, 0.17, 0.17, c);
    ell(l, s * 0.03, -0.25, 0.1, 0.11, 0.065, 0.17, c);
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.03 + i * 0.06, -0.265, 0.23],
        [s * 0.03 + i * 0.072, -0.29, 0.32],
        0.03,
        ivory,
      );
  }
  trace(
    h,
    O,
    r,
    [
      [-0.7, -0.3],
      [-0.35, -0.4],
      [0, -0.42],
      [0.35, -0.4],
      [0.7, -0.3],
    ],
    0.006,
    '#6f7780',
  );
  const t = joint(g, 'tail', 0, 0.34, -0.2);
  loft(
    t,
    [
      [0, 0.06, 0.1, 0.13],
      [0, -0.02, -0.08, 0.14, 0.13],
      [0.03, -0.08, -0.3, 0.11, 0.1],
      [0.08, -0.06, -0.5, 0.07, 0.066],
      [0.12, 0.0, -0.64, 0.02, 0.02],
    ],
    c,
    { n: 16, belly: { col: bel, half: 0.9, at: -PI / 2 } },
  );
  return { h: 1.87 };
}
export const stoneModels = {};
for (const [names, fn] of [
  ['geodude graveler golem', stone],
  ['onix', onix],
  ['diglett dugtrio', dig],
  ['rhyhorn rhydon', rhino],
  ['cubone marowak', bone],
])
  for (const n of names.split(' ')) stoneModels[n] = fn;
