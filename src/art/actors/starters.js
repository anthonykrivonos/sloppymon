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
  cornea,
  shield,
  nozzle,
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
  paintedSpine,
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
  paint,
  toned,
  mouthTrace,
} from './kit.js';
function flower(g, x, y, z, rad, c, light, mottled = false) {
  const p = frame(g, x, y, z);
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5 + 0.12,
      f = frame(p, 0, 0, 0, 0, a),
      l = rad * (i % 2 ? 0.985 : 1.02),
      w = rad * 0.36;
    tube(
      f,
      [
        [0, 0, 0, w * 0.28, 0.021],
        [0, 0.054, l * 0.18, w * 0.74, 0.049],
        [0, 0.078, l * 0.39, w, 0.066],
        [0, 0.067, l * 0.62, w * 1.12, 0.061],
        [0, 0.023, l * 0.83, w * 0.94, 0.047],
        [0, -0.028, l * 0.96, w * 0.55, 0.029],
        [0, -0.05, l, 0.005, 0.004],
      ],
      c,
      14,
    );
    if (mottled) {
      for (const [dx, u, s] of [
        [-0.43, 0.42, 0.14],
        [0.21, 0.61, 0.2],
        [-0.4, 0.74, 0.12],
        [0.38, 0.83, 0.11],
      ])
        ell(
          f,
          dx * w,
          0.135 - (u - 0.45) ** 2 * 0.28,
          l * u,
          s * w,
          0.006,
          s * w * 0.79,
          light,
          0,
          0,
          0,
          0,
        );
    }
  }
  ell(p, 0, 0.07, 0, rad * 0.208, 0.088, rad * 0.21, '#ddad67');
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7;
    ell(
      p,
      Math.sin(a) * rad * 0.139,
      0.13 + (i % 2) * 0.013,
      Math.cos(a) * rad * 0.139,
      0.033,
      0.036,
      0.028,
      '#edc87c',
      0,
      0,
      0,
      0,
    );
  }
}
function bulb(g, n) {
  const ivy = n === 'ivysaur',
    ven = n === 'venusaur',
    q = ven ? 1.22 : ivy ? 1.08 : 1,
    c = ven ? '#4ba3a4' : ivy ? '#58b4c2' : '#5ec6a6',
    spot = ven ? '#2e757c' : ivy ? '#33828f' : '#39977c',
    B = [0, 0.31, -0.1],
    br = [0.25 * q, 0.21 * q, 0.3 * q];
  // The plant sits in a saddle between two scapulae; the sides swell over the rear thighs.
  br.shape = (x, y, z) => [
    x * (1 + 0.1 * Math.exp(-((z + 0.48) ** 2) / 0.14) - 0.045 * z),
    y * (1 - 0.07 * Math.exp(-((z - 0.05) ** 2) / 0.2)) + 0.05 * Math.abs(x) * Math.max(y, 0),
    z + 0.045 * Math.max(y, 0),
  ];
  // A toad's hide: the belly and throat are paler than the back, and no two hand's breadths
  // of it are quite the same green. (The dark patches stay crisp pieces: the mesh is too
  // coarse to carry their edges as pigment, and they came out as bruises.)
  const hide = (col) => paint(col, 'skin', { size: 0.0024, finish: 0.7 }),
    mottle = (x, y, z) =>
      1 +
      0.05 * Math.sin(9 * x + 4 * y) * Math.sin(7 * z - 5 * y) +
      0.03 * Math.sin(23 * x - 17 * z + 11 * y),
    skinOf = (under) =>
      toned(hide(c), (x, y, z) => {
        const pale = under(x, y, z),
          k = mottle(x, y, z) * (1 - 0.12 * Math.max(0, y));
        return [k * (1 + 0.55 * pale), k * (1 + 0.2 * pale), k * (1 + 0.16 * pale)];
      });
  sculpt(g, 'bulb host trunk', br.shape, ...B, ...br, skinOf((x, y) => 0.6 * ease((-0.2 - y) / 0.5)), 0, 0, 0, 44);
  for (const s of sides)
    for (const [lon, lat, w, hh] of [
      [1.25, 0.36, 0.2, 0.17],
      [2.05, 0.14, 0.23, 0.2],
      [1.7, -0.28, 0.16, 0.14],
      [2.65, -0.2, 0.15, 0.13],
    ])
      patch(g, B, br, s * lon, lat, w, hh, spot, s * 0.4, (t) => 0.92 + 0.14 * Math.cos(3 * t));
  for (const s of sides)
    for (const f of sides) {
      const w = 0.088 * q,
        j = joint(g, 'leg' + (f > 0 ? 'F' : 'B') + S(s), s * 0.185 * q, 0.19, B[2] + f * 0.19 * q);
      // a round shoulder or haunch that narrows to a short thick shank, in one surface
      tube(
        j,
        [
          [0, 0.03 + w * 1.47, -f * 0.012, w * 0.22, w * 0.25],
          [0, 0.03 + w * 1.22, -f * 0.012, w * 0.8, w * 0.92],
          [s * 0.002, 0.03 + w * 0.66, -f * 0.012, w * 1.18, w * 1.38],
          [s * 0.004, 0.03, -f * 0.012, w * 1.28, w * 1.5],
          [s * 0.012, 0.03 - w * 0.62, -f * 0.006, w * 1.2, w * 1.34],
          [s * 0.025, -0.072, f * 0.01, w * 1.08, w * 1.1],
          [s * 0.035, -0.13, 0.015, w * 0.98, w * 0.98],
        ],
        c,
        16,
      );
      ell(j, s * 0.035, -0.145, 0.035, w * 1.1, w * 0.5, w * 1.3, c);
      for (let k = -1; k < 2; k++)
        fang(
          j,
          [s * 0.035 + k * w * 0.62, -0.155, 0.035 + w * (1.0 - 0.12 * Math.abs(k))],
          [s * 0.035 + k * w * 0.76, -0.185, 0.035 + w * (1.45 - 0.15 * Math.abs(k))],
          w * 0.27,
          ivory,
        );
      if (ven)
        for (const [dy, dz] of [
          [-0.02, 0.075],
          [-0.085, 0.085],
        ])
          ell(j, s * 0.035, dy, dz * f, w * 0.26, w * 0.24, w * 0.2, spot, 0, 0, 0, 0);
    }
  const h = joint(g, 'head', 0, 0.43 + (q - 1) * 0.3, B[2] + br[2] * 0.92),
    r = [0.255 * q, 0.19 * q, 0.215 * q];
  r.shape = (x, y, z) => {
    const brow = Math.exp(-((Math.abs(x) - 0.67) ** 2) / 0.07 - (y - 0.46) ** 2 / 0.1),
      cheek = Math.exp(-((y + 0.21) ** 2) / 0.17);
    return [x * (1 + 0.065 * cheek), y + 0.049 * brow, z + 0.13 * ease(z) * cheek + 0.04 * brow];
  };
  sculpt(
    h,
    'bulb host skull',
    r.shape,
    ...O,
    ...r,
    // the throat and the lower lip
    skinOf((x, y, z) => 0.55 * ease((-0.28 - y) / 0.45) * ease((z + 0.2) / 0.6)),
    0,
    0,
    0,
    44,
  );
  patch(h, O, r, 0, 1.02, 0.2, 0.15, spot, 0, (t) => 0.92 + 0.14 * Math.cos(3 * t));
  for (const s of sides) {
    patch(h, O, r, s * 1.45, 0.5, 0.17, 0.15, spot, s * 0.5, (t) => 0.92 + 0.14 * Math.cos(3 * t));
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.6, r[1] * 0.72, -0.045, 0, 0, -s * 0.3);
    tube(
      e,
      [
        [0, -0.05, 0, 0.045, 0.036],
        [0, 0.03, 0, 0.064 * q, 0.047 * q],
        [s * 0.008, 0.1 * q, -0.012, 0.04 * q, 0.03 * q],
        [s * 0.012, 0.165 * q, -0.025, 0.004, 0.004],
      ],
      c,
      12,
    );
    if (ivy || ven)
      leaf(
        e,
        [0, 0.02, 0.034 * q],
        [s * 0.01, 0.125 * q, 0.002],
        0.03 * q,
        0.012,
        ven ? '#b77a90' : '#2d5d66',
      );
    const nz = surf(h, O, r, s * 0.13, -0.1, 0.001);
    ell(nz, 0, 0, 0, 0.011, 0.007, 0.004, spot, 0, 0, 0, 0);
    if (ivy || ven)
      for (const y of ven ? [-0.36, -0.52] : [-0.4]) {
        const t = surf(h, O, r, s * 0.72, y, 0);
        fang(
          t,
          [0, y > -0.45 ? 0.012 : -0.012, 0.004],
          [0, y > -0.45 ? -0.03 * q : 0.03 * q, 0.012],
          0.013 * q,
          ivory,
        );
      }
    if (ven)
      for (const [lon, lat] of [
        [0.3, 0.62],
        [0.62, 0.78],
      ]) {
        const wt = surf(h, O, r, s * lon, lat, 0);
        ell(wt, 0, 0, 0, 0.02, 0.02, 0.012, spot, 0, 0, 0, 0);
      }
  }
  eyes(h, O, r, {
    lon: 0.84,
    lat: 0.2,
    w: 0.06 * q,
    h: (ven ? 0.042 : 0.058) * q,
    style: 'white',
    iris: '#d83c3e',
    fill: 0.6,
    angle: ven ? 0.3 : 0.2,
  });
  trace(
    h,
    O,
    r,
    [
      [-1.2, -0.2],
      [-0.85, -0.37],
      [-0.42, -0.45],
      [0, -0.47],
      [0.42, -0.45],
      [0.85, -0.37],
      [1.2, -0.2],
    ],
    0.007,
    '#2c6456',
  );
  const p = joint(g, 'crest', 0, B[1] + br[1] * 0.66, B[2] - 0.04);
  if (ven) {
    stem(p, [0, -0.04, 0], [0, 0.34, 0], 0.1, 0.085, '#93705a', 14);
    for (let i = 0; i < 6; i++)
      frond(p, 0.3 + (i * TAU) / 6, 0.6, 0.2, i % 2 ? '#4f9d57' : '#5fae5c', '#3c8348');
    flower(p, 0, 0.33, 0, 0.5, '#ea6f8c', '#fde6d6', true);
  } else if (ivy) {
    for (let i = 0; i < 4; i++)
      frond(p, PI / 4 + (i * PI) / 2, 0.42, 0.15, i % 2 ? '#4f9d57' : '#5fae5c', '#3c8348');
    onion(frame(p, 0, 0.04, 0), 0.125, 0.33, '#ea7b9d', '#cf5c85', 4);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      leaf(
        p,
        [Math.cos(a) * 0.06, 0.02, Math.sin(a) * 0.06],
        [Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.14],
        0.06,
        0.016,
        '#f195b0',
      );
    }
  } else onion(p, 0.19, 0.34, '#5fb35c', '#47964e');
  return { h: ven ? 1.83 : ivy ? 1.27 : 0.94, gait: 'quad' };
}
export function fire(g, x, y, z, w, h) {
  const f = frame(g, x, y, z);
  tube(
    f,
    [
      [0, 0, 0, w * 0.28, w * 0.29],
      [-w * 0.22, h * 0.17, 0, w * 0.85, w * 0.61],
      [0, h * 0.32, -0.006, w, w * 0.71],
      [w * 0.2, h * 0.54, -0.015, w * 0.66, w * 0.55],
      [w * 0.09, h * 0.74, -0.028, w * 0.47, w * 0.4],
      [-w * 0.13, h, -0.044, 0.001],
    ],
    '#df7950',
    12,
  );
  for (const s of sides)
    leaf(
      f,
      [s * w * 0.35, h * 0.18, 0.009],
      [s * w * (0.84 + s * 0.08), h * (0.55 + s * 0.11), -0.009],
      w * 0.34,
      w * 0.29,
      '#e7844f',
    );
  tube(
    f,
    [
      [0, h * 0.054, w * 0.25, w * 0.25, w * 0.15],
      [-w * 0.1, h * 0.16, w * 0.5, w * 0.59, w * 0.31],
      [0, h * 0.29, w * 0.53, w * 0.63, w * 0.29],
      [w * 0.09, h * 0.45, w * 0.44, w * 0.31, w * 0.19],
      [0, h * 0.663, w * 0.28, 0.001],
    ],
    '#f9bf5b',
    11,
  );
  leaf(
    f,
    [-w * 0.06, h * 0.09, w * 0.6],
    [w * 0.023, h * 0.37, w * 0.67],
    w * 0.29,
    w * 0.16,
    '#fbd77a',
  );
}
// Charmander and Charmeleon: an upright salamander with a cream front and a lit tail.
function char(g, n) {
  if (n === 'charizard') return charizard(g);
  const mel = n === 'charmeleon',
    c = mel ? '#cf5b47' : '#f28b3c',
    bel = mel ? '#f3dd94' : '#f8e294',
    k = mel ? 1.12 : 1;
  loft(
    g,
    [
      [0, 0.15, -0.05, 0.07, 0.07],
      [0, 0.23, -0.035, 0.18, 0.165],
      [0, 0.38 * k, -0.01, mel ? 0.175 : 0.195, mel ? 0.16 : 0.18],
      [0, 0.53 * k, 0.015, 0.15, 0.135],
      [0, 0.63 * k, 0.03, 0.1, 0.095],
      [0, 0.7 * k, 0.04, 0.065, 0.065],
    ],
    c,
    { n: 22, belly: { col: bel, half: (t) => 1.08 - 0.3 * t } },
  );
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.105, 0.2, -0.015);
    ell(l, s * 0.012, -0.01, 0.015, 0.088, 0.1, 0.105, c);
    ell(l, s * 0.03, -0.135, 0.07, 0.072, 0.048, 0.125, c);
    for (let i = -1; i < 2; i++)
      fang(
        l,
        [s * 0.03 + i * 0.04, -0.14, 0.165 - Math.abs(i) * 0.012],
        [s * 0.03 + i * 0.048, -0.165, 0.21 - Math.abs(i) * 0.016],
        mel ? 0.021 : 0.017,
        ivory,
      );
    const a = joint(g, 'arm' + S(s), s * 0.155, 0.55 * k, 0.03, 0, 0, s * 0.1);
    tube(
      a,
      [
        [-s * 0.05, 0.02, 0, 0.02],
        [0, 0, 0, 0.052],
        [s * 0.04, -0.07, 0.03, 0.046],
        [s * 0.05, -0.14, 0.085, 0.04],
        [s * 0.045, -0.16, 0.11, 0.038],
      ],
      c,
      12,
    );
    ell(a, s * 0.043, -0.165, 0.118, 0.042, 0.04, 0.042, c);
    for (let i = -1; i < 2; i++)
      (mel ? fang : stem)(
        a,
        [s * 0.043 + i * 0.022, -0.17, 0.14],
        [s * 0.043 + i * 0.03, -0.19 - (mel ? 0.012 : 0), 0.175 + (mel ? 0.012 : 0)],
        mel ? 0.014 : 0.013,
        mel ? ivory : 0.01,
        mel ? undefined : c,
      );
  }
  const h = joint(g, 'head', 0, (mel ? 0.86 : 0.83) * k, 0.05),
    r = skull(
      h,
      mel ? 'charmeleon skull' : 'charmander skull',
      mel ? [0.168, 0.158, 0.175] : [0.214, 0.186, 0.198],
      muzzle(
        mel
          ? { fwd: 0.62, drop: 0.2, wide: 0.72, top: 0.3, from: 0.2, pinch: 0.3 }
          : { fwd: 0.4, drop: 0.1, wide: 0.86, top: 0.28, from: 0.18, pinch: 0.08 },
      ),
      c,
    );
  if (mel) {
    tube(
      h,
      [
        [0, 0.06, -0.1, 0.07, 0.06],
        [0, 0.13, -0.17, 0.062, 0.05],
        [0, 0.2, -0.26, 0.04, 0.032],
        [0, 0.25, -0.33, 0.004, 0.004],
      ],
      c,
      12,
    );
    for (const s of sides)
      keenEye(h, O, r, s, {
        lon: 0.7,
        lat: 0.2,
        w: 0.042,
        h: 0.027,
        sclera: '#f6f1e2',
        iris: '#3d7393',
        angle: 0.28,
      });
  } else
    eyes(h, O, r, {
      lon: 0.6,
      lat: 0.2,
      w: 0.044,
      h: 0.066,
      style: 'white',
      iris: '#2d7a8c',
      fill: 0.62,
      angle: 0.03,
    });
  // A mouth that is a seam between two lips, the lower set back under the upper (it was a
  // line drawn on the ball of the head): it opens along it, with a lining behind.
  mouthTrace(
    h,
    O,
    r,
    mel
      ? [
          [-0.62, -0.3],
          [-0.3, -0.4],
          [0, -0.43],
          [0.3, -0.4],
          [0.62, -0.3],
        ]
      : [
          [-0.5, -0.36],
          [-0.25, -0.45],
          [0, -0.48],
          [0.25, -0.45],
          [0.5, -0.36],
        ],
    0.0055,
    paint(mel ? '#7a3630' : '#a2572c', 'scales', { size: 0.002, finish: 0.6 }),
    0.002,
    0.065,
  );
  for (const s of sides) {
    const nz = surf(h, O, r, s * 0.11, mel ? -0.06 : -0.1, 0.001);
    ell(nz, 0, 0, 0, 0.008, 0.006, 0.004, mel ? '#8a342c' : '#b0622f', 0, 0, 0, 0);
    if (mel) {
      const t = surf(h, O, r, s * 0.42, -0.36, 0);
      fang(t, [0, 0.008, 0.002], [0, -0.03, 0.01], 0.011, ivory);
    }
  }
  const t = joint(g, 'tail', 0, 0.2, -0.13);
  loft(
    t,
    [
      [0, 0.03, 0.06, 0.09, 0.085],
      [0, -0.02, -0.08, 0.088, 0.082],
      [0.02, -0.06, -0.24 * k, 0.07, 0.066],
      [0.06, -0.03, -0.38 * k, 0.052, 0.05],
      [0.09, 0.07, -0.46 * k, 0.038, 0.037],
      [0.1, 0.17, -0.48 * k, 0.026, 0.026],
    ],
    c,
    { n: 14, belly: { col: bel, half: 1.0, at: -PI / 2 } },
  );
  fire(t, 0.1, 0.16, -0.48 * k, 0.07, 0.25);
  return { h: mel ? 1.27 : 1.01 };
}
function shellPlates(g, o, r, c) {
  shield(g, o, r, PI, 0, 0.51, 0.47, c);
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * TAU) / 6;
    shield(g, o, r, PI + 0.84 * Math.cos(a), 0.79 * Math.sin(a), 0.46, 0.42, c);
  }
}
function turtle(g, n) {
  if (n === 'blastoise') return blastoise(g);
  const war = n === 'wartortle',
    q = 1,
    c = war ? '#7f9fe2' : '#72c3e6',
    shellC = '#b77a40',
    rim = '#f4eed8',
    plas = '#f6da80',
    seam = '#cfa650',
    K = [0, 0.43, -0.09],
    kr = [0.245 * q, 0.275 * q, 0.2 * q],
    P = [0, 0.43, 0.0],
    pr = [kr[0] * 0.86, kr[1] * 0.9, 0.16 * q];
  ell(g, 0, 0.43, -0.035, kr[0] * 1.05, kr[1] * 1.04, kr[2] * 0.7, rim, 0, 0, 0, 2);
  ell(g, ...K, ...kr, shellC, 0, 0, 0, 2);
  ell(g, ...P, ...pr, plas, 0, 0, 0, 2);
  trace(
    g,
    P,
    pr,
    [
      [0, 0.95],
      [0, 0.45],
      [0, 0],
      [0, -0.45],
      [0, -0.95],
    ],
    0.006,
    seam,
  );
  for (const lat of [0.36, -0.32])
    trace(
      g,
      P,
      pr,
      [
        [-1.15, lat * 0.75],
        [-0.6, lat],
        [0, lat * 1.1],
        [0.6, lat],
        [1.15, lat * 0.75],
      ],
      0.006,
      seam,
    );
  // scutes on the carapace: a ring of plates round a central one
  shellPlates(g, K, kr, shellC);
  const dark = '#96602f',
    ring = [0, 1, 2, 3, 4, 5, 6].map((i) => [
      PI + 0.52 * Math.cos((i * TAU) / 6),
      0.5 * Math.sin((i * TAU) / 6),
    ]);
  trace(g, K, kr, ring, 0.006, dark);
  for (let i = 0; i < 6; i++)
    trace(
      g,
      K,
      kr,
      [ring[i], [PI + 1.25 * Math.cos((i * TAU) / 6), 1.05 * Math.sin((i * TAU) / 6)]],
      0.006,
      dark,
    );
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.125 * q, 0.2, 0.0);
    // The bent thigh continues through the ankle to the metatarsals, not a ball over a ball.
    loft(
      l,
      [
        [0, 0.076, -0.016, 0.042, 0.047],
        [s * 0.012, 0.041, 0.006, 0.073, 0.088],
        [s * 0.03, -0.018, 0.028, 0.086, 0.102],
        [s * 0.033, -0.066, 0.021, 0.07, 0.07],
        [s * 0.018, -0.1, -0.019, 0.044, 0.054],
        [s * 0.021, -0.136, 0.02, 0.059, 0.06],
        [s * 0.025, -0.145, 0.074, 0.076, 0.049],
        [s * 0.025, -0.145, 0.137, 0.065, 0.041],
        [s * 0.026, -0.149, 0.177, 0.039, 0.027],
      ],
      c,
      { n: 20 },
    );
    for (let i = -1; i < 2; i++)
      stem(
        l,
        [s * 0.025 + i * 0.042 * q, -0.15, 0.16 * q],
        [s * 0.025 + i * 0.052 * q, -0.165, 0.215 * q - Math.abs(i) * 0.012],
        0.024,
        0.012,
        c,
      );
    const a = joint(g, 'arm' + S(s), s * 0.205 * q, 0.58, 0.03, 0, 0, s * 0.12);
    tube(
      a,
      [
        [-s * 0.062, 0.028, -0.011, 0.031],
        [-s * 0.016, 0.012, 0, 0.074 * q, 0.062 * q],
        [s * 0.013, -0.022, 0.009, 0.07 * q, 0.064 * q],
        [s * 0.05, -0.07, 0.03, 0.058 * q],
        [s * 0.07, -0.15, 0.08, 0.05 * q],
        [s * 0.07, -0.18, 0.11, 0.046 * q],
      ],
      c,
      12,
    );
    ell(a, s * 0.07, -0.185, 0.118, 0.05 * q, 0.046 * q, 0.05 * q, c);
    for (let i = -1; i < 2; i++)
      stem(
        a,
        [s * 0.07 + i * 0.026 * q, -0.195, 0.145],
        [s * 0.07 + i * 0.036 * q, -0.22, 0.19],
        0.017,
        0.009,
        c,
      );
  }
  // A retractile neck bridges the forward shell opening; two shallow folds follow the throat.
  loft(
    g,
    [
      [0, 0.57, -0.017, 0.094, 0.078],
      [0, 0.63, -0.012, 0.095, 0.076],
      [0, 0.68, 0.012, 0.089, 0.078],
      [0, 0.73, 0.043, 0.085, 0.074],
      [0, 0.77, 0.066, 0.099, 0.082],
    ],
    c,
    { n: 22 },
  );
  for (let k = 0; k < 2; k++)
    line(
      g,
      [
        [-0.065, 0.695 + k * 0.025, 0.073 + k * 0.014],
        [-0.034, 0.687 + k * 0.025, 0.089 + k * 0.014],
        [0, 0.684 + k * 0.025, 0.094 + k * 0.014],
        [0.034, 0.687 + k * 0.025, 0.089 + k * 0.014],
        [0.065, 0.695 + k * 0.025, 0.073 + k * 0.014],
      ],
      0.0027,
      '#3f86a8',
      6,
    );
  const h = joint(g, 'head', 0, 0.83, 0.045),
    r = skull(
      h,
      war ? 'wartortle living skull' : 'squirtle living skull',
      war ? [0.2, 0.185, 0.195] : [0.215, 0.2, 0.205],
      (x, y, z) => {
        const f = ease((z - 0.25) / 0.75),
          j = Math.exp(-((y + 0.24) ** 2) / 0.17),
          malar = Math.exp(-((Math.abs(x) - 0.62) ** 2) / 0.13 - (y + 0.15) ** 2 / 0.18);
        return [
          x * (1 + 0.09 * malar - 0.1 * Math.max(-y, 0)),
          y - 0.06 * f * j,
          z + 0.29 * f * j + 0.06 * malar,
        ];
      },
      c,
    );
  eyes(h, O, r, {
    lon: 0.62,
    lat: 0.17,
    w: 0.05,
    h: war ? 0.049 : 0.054,
    style: 'white',
    sclera: '#d1c6b0',
    iris: war ? '#67473b' : '#845042',
    fill: 0.67,
    angle: war ? 0.12 : 0.02,
  });
  mouthTrace(
    h,
    O,
    r,
    [
      [-0.55, -0.3],
      [-0.28, -0.4],
      [0, -0.43],
      [0.28, -0.4],
      [0.55, -0.3],
    ],
    0.0055,
    paint('#3f86a8', 'scales', { size: 0.002, finish: 0.6 }),
    0.002,
    0.065,
  );
  for (const s of sides) {
    const nz = surf(h, O, r, s * 0.1, -0.12, 0.001);
    ell(nz, 0, 0, 0, 0.007, 0.005, 0.004, '#3f86a8', 0, 0, 0, 0);
    if (war) {
      const e = joint(h, 'ear' + S(s), s * 0.14, 0.12, -0.05, 0, 0, -s * 0.5);
      for (const [a, len, w] of [
        [0.5, 0.2, 0.05],
        [0.1, 0.27, 0.06],
        [-0.3, 0.24, 0.055],
      ])
        blade(
          e,
          [0, 0, 0],
          [s * Math.sin(a) * len * 0.5, Math.cos(a) * len, -0.04 - Math.sin(a) * len * 0.6],
          w,
          0.02,
          a > 0.3 ? '#cfdcf6' : '#e9f0fc',
          [0, 0, 0],
          8,
        );
      const t = surf(h, O, r, s * 0.5, -0.36, 0);
      fang(t, [0, 0.006, 0.002], [0, -0.022, 0.008], 0.009, ivory);
    }
  }
  const t = joint(g, 'tail', 0, 0.23, -0.25 * q);
  if (war) {
    for (const [x, sc, col] of [
      [0, 1, '#e9f0fc'],
      [-0.07, 0.8, '#d3dff7'],
      [0.07, 0.8, '#d3dff7'],
    ])
      loft(
        frame(t, x, 0, 0, 0, x * 2.2, 0, sc, sc, sc),
        [
          [0, 0, 0.06, 0.06],
          [0, -0.03, -0.08, 0.1, 0.085],
          [0, 0.03, -0.22, 0.12, 0.1],
          [0, 0.17, -0.3, 0.115, 0.095],
          [0, 0.31, -0.25, 0.095, 0.08],
          [0, 0.36, -0.13, 0.07, 0.06],
          [0, 0.3, -0.05, 0.045, 0.04],
          [0, 0.23, -0.09, 0.02, 0.02],
        ],
        col,
        { n: 14 },
      );
  } else
    loft(
      t,
      [
        [0, 0.03, 0.08, 0.07],
        [0, -0.02, -0.04, 0.078],
        [0, 0.0, -0.17, 0.074],
        [0, 0.11, -0.25, 0.066],
        [0, 0.23, -0.2, 0.056],
        [0, 0.26, -0.09, 0.047],
        [0, 0.19, -0.03, 0.038],
        [0, 0.12, -0.08, 0.03],
        [0, 0.13, -0.14, 0.018],
      ],
      c,
      { n: 14 },
    );
  return { h: war ? 1.19 : 0.92 };
}
// Oddish, Gloom and Vileplume.
function flowerMon(g, n) {
  const odd = n === 'oddish',
    gloom = n === 'gloom',
    c = '#5b7fc0',
    y0 = odd ? 0.3 : 0.34,
    h = joint(g, 'head', 0, y0, 0),
    r = odd ? [0.2, 0.19, 0.185] : gloom ? [0.24, 0.225, 0.21] : [0.2, 0.185, 0.18];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * r[0] * 0.5, y0 - r[1] * 0.92, 0.02);
    ell(l, 0, 0, 0.03, 0.075, 0.045, 0.1, c);
    if (!odd) {
      const a = joint(h, 'arm' + S(s), s * r[0] * 0.9, -0.03, 0.05, 0, 0, s * 0.3);
      tube(
        a,
        [
          [-s * 0.03, 0, 0, 0.02],
          [0, 0, 0, 0.045],
          [s * 0.04, -0.06, 0.03, 0.04],
          [s * 0.05, -0.1, 0.06, 0.03],
        ],
        c,
        10,
      );
    }
    if (gloom)
      eye(h, O, r, s, { lon: 0.42, lat: 0.08, w: 0.045, h: 0.03, style: 'slit', angle: -0.1 });
    else {
      const e = surf(h, O, r, s * 0.44, 0.04, 0.002);
      cornea(e, odd ? 0.022 : 0.026, odd ? 0.036 : 0.03, '#b5363d', c, 0.014, {
        pupilRadius: 0.45,
      });
    }
  }
  if (gloom) {
    const mo = surf(h, O, r, 0, -0.28, 0);
    ell(mo, 0, 0, 0, 0.07, 0.034, 0.018, '#8f4a52');
    tube(
      mo,
      [
        [0.035, -0.02, 0.012, 0.016],
        [0.04, -0.07, 0.018, 0.018],
        [0.04, -0.11, 0.02, 0.012],
      ],
      '#e8f2ee',
      8,
    );
  } else
    trace(
      h,
      O,
      r,
      [
        [-0.14, -0.22],
        [0, -0.28],
        [0.14, -0.22],
      ],
      0.005,
      '#3a5594',
    );
  const top = joint(h, 'crest', 0, r[1] * 0.8, -0.01);
  if (odd)
    for (let i = 0; i < 5; i++) {
      const a = -0.95 + i * 0.475,
        col = i % 2 ? '#6fba5c' : '#59a64e',
        b = [Math.sin(a) * 0.24, 0.36 - Math.abs(a) * 0.08, i % 2 ? 0.05 : -0.04];
      blade(top, [0, 0, 0], b, 0.08, 0.02, col, [0, 0.02, 0], 9);
      line(
        top,
        [
          [0, 0.01, 0.012],
          [b[0] * 0.5, b[1] * 0.5 + 0.02, b[2] * 0.5 + 0.02],
          [b[0] * 0.9, b[1] * 0.9, b[2] * 0.9 + 0.012],
        ],
        0.005,
        '#3f8a44',
      );
    }
  else if (gloom) {
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2,
        x = Math.sin(a) * 0.17,
        z = Math.cos(a) * 0.15;
      ell(top, x, 0.05, z, 0.155, 0.1, 0.14, '#b9603f', 0, a, 0);
      for (const [dx, dz, w] of [
        [0.05, 0.03, 0.03],
        [-0.04, 0.05, 0.024],
        [0.0, -0.05, 0.02],
      ])
        ell(top, x + dx, 0.14, z + dz, w, 0.012, w, '#e3a474', 0, 0, 0, 0);
      leaf(
        top,
        [x * 0.6, -0.02, z * 0.6],
        [x * 1.7, -0.06, z * 1.7],
        0.07,
        0.018,
        '#59a64e',
        [0, 0.03, 0],
      );
    }
    ell(top, 0, 0.13, 0, 0.1, 0.09, 0.095, '#8f4a36');
    for (const [dx, dz] of [
      [0.03, 0.04],
      [-0.04, 0.0],
      [0.02, -0.04],
    ])
      ell(top, dx, 0.213, dz, 0.016, 0.008, 0.016, '#e3a474', 0, 0, 0, 0);
  } else flower(top, 0, 0.0, 0, 0.38, '#e2553f', '#fbe9dc', true);
  return { h: odd ? 0.76 : gloom ? 0.97 : 1.28 };
}
function bell(g, n) {
  const bell = n === 'bellsprout',
    vict = n === 'victreebel',
    c = bell ? '#f3d95a' : '#ecd85a',
    lip = '#ee8f9a',
    green = '#6db45a';
  if (bell) {
    tube(
      g,
      [
        [0, 0.226, 0, 0.023],
        [0.029, 0.347, -0.012, 0.021],
        [-0.02, 0.488, 0.009, 0.021],
        [0.01, 0.606, 0.034, 0.025],
      ],
      '#a28b69',
      9,
    );
    for (const s of sides) {
      const l = joint(g, 'leg' + S(s), 0, 0.226, 0);
      tube(
        l,
        [
          [0, 0, 0, 0.024],
          [s * 0.043, -0.086, 0.003, 0.019],
          [s * 0.082, -0.165, 0.015, 0.016],
          [s * 0.122, -0.166, 0.047, 0.009],
        ],
        '#a28b69',
        8,
      );
      for (const i of [-1, 1])
        fang(
          l,
          [s * 0.08, -0.16, 0.015],
          [s * 0.105 + i * 0.03, -0.172, 0.01 - i * 0.045],
          0.013,
          '#a28b69',
        );
      leaf(g, [0, 0.427, 0], [s * 0.19, 0.498, -0.039], 0.047, 0.024, green, [0, 0.025, 0]);
    }
  }
  const h = joint(g, 'head', 0, bell ? 0.669 : 0.443, bell ? 0.044 : 0),
    r = bell ? [0.116, 0.135, 0.124] : vict ? [0.229, 0.308, 0.192] : [0.195, 0.207, 0.182];
  // a pear of a bell; Weepinbell's mouth is a hollow in its front, Victreebel's a deep cup on top
  r.shape = (x, y, z) => {
    const k = 1 - 0.17 * y,
      pz = z * k - 0.075 * (1 - y * y);
    if (vict && y > 0.62) {
      const cup = 1 - (1 - y * y) / 0.6156;
      return [x * k, 0.62 + (y - 0.62) * (1 - 1.9 * cup), pz];
    }
    const m =
      !bell && !vict && z > 0
        ? Math.max(0, 1 - (x / 0.46) ** 2 - ((y + 0.37) / 0.32) ** 2) ** 0.7
        : 0;
    return [x * k, y, pz * (1 - 0.6 * m)];
  };
  sculpt(
    h,
    bell ? 'bellsprout bell' : vict ? 'victreebel bell' : 'weepinbell bell',
    r.shape,
    0,
    0,
    0,
    ...r,
    c,
    bell ? -0.23 : 0,
    0,
    0,
    36,
  );
  const w = bell ? 0.063 : vict ? 0.163 : 0.112;
  let ff;
  if (vict) {
    // the rim of the cup, its dark floor and two fangs that stand on the front of the rim
    torus(h, 0, 0.192, -0.009, 0.15, 0.032, '#e3c94f', -PI / 2, 0, 0, 1.07, 0.9, 1);
    ell(h, 0, 0.125, -0.012, 0.135, 0.03, 0.112, '#7c3048');
    ell(h, 0, 0.14, -0.02, 0.08, 0.02, 0.066, '#55202f', 0, 0, 0, 0);
    for (const s of sides) fang(h, [s * 0.07, 0.2, 0.11], [s * 0.06, 0.3, 0.07], 0.022, ivory);
  } else {
    ff = frame(h, 0, bell ? -0.015 : -0.077, bell ? 0.115 : 0.118, bell ? -0.06 : 0.16);
    if (bell) {
      ell(ff, 0, 0, 0.016, w, 0.75 * w, 0.037, lip);
      ell(ff, 0, 0, 0.045, w * 0.72, w * 0.506, 0.017, '#705057');
    } else {
      patch(h, O, r, 0, -0.38, 0.42, 0.3, '#7c3048', 0, null, 0.004);
      patch(h, O, r, 0, -0.4, 0.26, 0.18, '#55202f', 0, null, 0.006);
    }
    torus(ff, 0, 0, bell ? 0.044 : 0.03, w * 0.8, w * 0.14, lip, 0, 0, 0, 1, 0.71, 1);
  }
  eyes(h, O, r, {
    lon: bell ? 0.79 : 0.69,
    lat: bell ? 0.109 : vict ? 0.13 : 0.27,
    w: bell ? 0.014 : 0.034,
    h: bell ? 0.025 : 0.039,
    style: bell ? 'dark' : 'white',
    angle: vict ? 0.17 : 0,
  });
  if (!bell) {
    for (const s of sides) {
      const a = joint(h, 'arm' + S(s), s * r[0] * 0.75, -0.011, -0.013);
      leaf(a, [0, 0, 0], [s * 0.214, 0.114, -0.079], 0.086, 0.031, green, [0, 0.043, 0]);
      for (let j = 0; j < 3; j++)
        patch(
          h,
          O,
          r,
          s * (1.37 + j * 0.31),
          -0.3 + (j % 2) * 0.37,
          0.116,
          0.125,
          '#5f9a52',
          s * 0.15,
        );
    }
    if (vict) {
      leaf(h, [0, 0.217, -0.04], [0.021, 0.294, -0.256], 0.15, 0.046, green, [0, 0.057, 0]);
      const t = joint(h, 'tail', 0, 0.251, -0.018);
      tube(
        t,
        [
          [0, 0, 0, 0.024],
          [0.015, 0.092, -0.077, 0.023],
          [0.079, 0.169, -0.134, 0.021],
          [0.124, 0.223, -0.111, 0.015],
          [0.113, 0.263, -0.057, 0.009],
        ],
        '#9c876b',
        9,
      );
      leaf(t, [0.113, 0.259, -0.064], [0.134, 0.338, -0.072], 0.029, 0.017, green);
    } else
      tube(
        h,
        [
          [0, 0.169, -0.02, 0.019],
          [0.01, 0.264, -0.055, 0.019],
          [0.059, 0.301, -0.023, 0.016],
          [0.074, 0.27, 0.008, 0.012],
        ],
        '#9b8a67',
        8,
      );
  }
  return { h: bell ? 0.86 : vict ? 1.43 : 1.01 };
}
function vines(g) {
  const c = '#4f86c8',
    r = [0.225, 0.218, 0.196],
    h = joint(g, 'head', 0, 0.391, 0);
  ell(h, ...O, ...r, '#2f3340');
  // the vines wind all over the body, top included; only a gap in front is left for the eyes
  for (let j = 0; j < 44; j++) {
    const a = j * 2.39996,
      lat = Math.asin(-0.82 + (1.78 * (j + 0.5)) / 44),
      w = 0.024 + 0.006 * Math.sin(j * 1.7),
      col = j % 3 ? c : '#3f72b8';
    let pts = [];
    for (let i = 0; i < 22; i++) {
      const u = a + 0.5 * Math.sin(i * 0.3 + j * 0.31) + i * 0.085,
        b = Math.max(-1.2, Math.min(1.35, lat + 0.26 * Math.sin(i * 0.24 + j))),
        k = 1 + 0.05 * Math.sin(i * 0.9 + j * 2.1),
        x = Math.sin(u) * Math.cos(b),
        y = Math.sin(b),
        z = Math.cos(u) * Math.cos(b);
      if (z > 0.8 && y > -0.17 && y < 0.3) {
        if (pts.length > 2) pipe(h, pts, col, 7);
        pts = [];
        continue;
      }
      pts.push([x * 0.236 * k, y * 0.228 * k, z * 0.216 * k, w]);
    }
    if (pts.length > 2) pipe(h, pts, col, 7);
  }
  eyes(h, O, r, { lon: 0.28, lat: 0.12, w: 0.034, h: 0.04, style: 'white' });
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.103, 0.223, 0.012);
    foot(l, s * 0.019, -0.053, 0.037, 0.074, 0.052, 0.117, '#ba756d');
  }
  return { h: 0.96 };
}
function exegg(g, n) {
  if (n === 'exeggutor') return exeggutor(g);
  const c = '#f6c8c0',
    crack = '#b98a88',
    egg = (x, y, z) => [x * (1 - 0.15 * y), y, z * (1 - 0.15 * y)];
  [
    [-0.2, 0.15, 0.06, 0.25],
    [0.02, 0.145, 0.14, 0],
    [0.21, 0.15, 0.04, -0.25],
    [-0.12, 0.17, -0.12, 0.3],
    [0.1, 0.18, -0.14, -0.3],
    [0.0, 0.36, -0.01, 0],
  ].forEach(([x, y, z, tilt], i) => {
    const h = joint(g, i ? 'crest' + i : 'head', x, y, z, 0, tilt, tilt * 0.5),
      r = [0.115, 0.145, 0.11];
    r.shape = egg;
    sculpt(h, 'egg', egg, 0, 0, 0, ...r, c);
    for (const s of sides) {
      if (i % 3 === 1)
        eye(h, O, r, s, { lon: 0.42, lat: 0.1, w: 0.03, h: 0.02, style: 'slit', angle: 0.25 });
      else
        keenEye(h, O, r, s, {
          lon: 0.42,
          lat: 0.1,
          w: 0.03,
          h: 0.02,
          sclera: '#f6f3e6',
          iris: '#3a3034',
          angle: i % 2 ? 0.3 : -0.1,
        });
    }
    trace(
      h,
      O,
      r,
      i % 2
        ? [
            [-0.25, -0.3],
            [0, -0.24],
            [0.25, -0.3],
          ]
        : [
            [-0.25, -0.24],
            [0, -0.3],
            [0.25, -0.24],
          ],
      0.004,
      crack,
    );
    if (i % 2 === 0)
      trace(
        h,
        O,
        r,
        [
          [-0.9, 0.5],
          [-0.65, 0.66],
          [-0.45, 0.5],
          [-0.25, 0.68],
          [-0.05, 0.52],
        ],
        0.004,
        crack,
      );
    if (i === 5)
      patch(h, O, r, 1.2, 0.95, 0.42, 0.34, '#f3cf5a', 0, (t) => 0.8 + 0.25 * Math.cos(5 * t));
  });
  return { h: 0.69, gait: 'still' };
}
// A closed bulb or bud: a pointed onion with seams between its segments.
function onion(f, w, hgt, c, seam, lobes = 5) {
  const prof = [
    [-0.04, 0.5],
    [0.18, 1],
    [0.48, 0.94],
    [0.76, 0.58],
    [0.93, 0.22],
    [1, 0.01],
  ];
  tube(
    f,
    prof.map(([t, k]) => [0, hgt * t, 0, w * k]),
    c,
    22,
  );
  for (let i = 0; i < lobes; i++) {
    const a = ((i + 0.5) * TAU) / lobes;
    line(
      f,
      prof
        .slice(0, 5)
        .map(([t, k]) => [Math.cos(a) * w * k * 1.012, hgt * t, Math.sin(a) * w * k * 1.012]),
      0.006,
      seam,
    );
  }
}
// One broad leaf that rises from the bud and droops at its tip, with a midrib.
function frond(f, a, len, wide, c, rib) {
  const x = Math.cos(a),
    z = Math.sin(a),
    p = (t, up) => [x * len * t, up, z * len * t];
  tube(
    f,
    [
      [...p(0.02, 0), 0.02, 0.012],
      [...p(0.3, len * 0.2), wide * 0.8, 0.02],
      [...p(0.6, len * 0.26), wide, 0.02],
      [...p(0.85, len * 0.16), wide * 0.6, 0.016],
      [...p(1, len * 0.02), 0.004, 0.004],
    ],
    c,
    10,
  );
  line(
    f,
    [
      p(0.05, 0.012),
      p(0.3, len * 0.2 + 0.016),
      p(0.6, len * 0.26 + 0.016),
      p(0.88, len * 0.15 + 0.012),
    ],
    0.006,
    rib,
  );
}
// Charizard: a heavy dragon that stands upright on thick legs, with a long thick neck, a broad
// blunt snout, two horns swept back, and wings longer than it is tall.
function charizard(g) {
  const c = '#f08c3a',
    bel = '#f8e39a',
    web = '#1f8f8c',
    deep = '#c96f2a';
  // the trunk: widest at the belly; the cream front closes in a round below the neck
  loft(
    g,
    [
      [0, 0.25, -0.1, 0.12, 0.12],
      [0, 0.35, -0.075, 0.33, 0.3],
      [0, 0.56, -0.035, 0.405, 0.375],
      [0, 0.78, 0.005, 0.375, 0.335],
      [0, 0.97, 0.045, 0.3, 0.27],
      [0, 1.1, 0.085, 0.225, 0.205],
      [0, 1.19, 0.12, 0.175, 0.165],
    ],
    c,
    {
      n: 28,
      belly: {
        col: bel,
        half: (t) =>
          t < 0.7 ? 1.08 - 0.28 * t : 0.884 * Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.22) ** 2)),
      },
    },
  );
  // the neck: thick, and bowed forward to carry the head before the chest
  loft(
    g,
    [
      [0, 1.1, 0.085, 0.19, 0.18],
      [0, 1.24, 0.13, 0.165, 0.158],
      [0, 1.4, 0.2, 0.146, 0.142],
      [0, 1.54, 0.285, 0.136, 0.134],
      [0, 1.63, 0.35, 0.13, 0.13],
    ],
    c,
    { n: 20 },
  );
  // the head: a deep, blunt snout drawn out of the skull in one piece, its end as round as the
  // skull's own front
  const h = joint(g, 'head', 0, 1.7, 0.39),
    r = skull(
      h,
      'charizard head',
      [0.2, 0.178, 0.19],
      (x, y, z) => {
        // the whole front goes forward together, so the end stays round; it narrows and lowers
        // as it goes, from under the brow
        const f = ease(z / 0.5);
        return [x * (1 - 0.47 * f), (y - 0.5) * (1 - 0.42 * f) + 0.5 - 0.22 * f, z + 0.98 * f];
      },
      c,
    );
  for (const s of sides) {
    // horns
    tube(
      h,
      [
        [s * 0.075, 0.085, -0.07, 0.056, 0.052],
        [s * 0.09, 0.135, -0.17, 0.05, 0.045],
        [s * 0.102, 0.18, -0.28, 0.036, 0.032],
        [s * 0.11, 0.215, -0.39, 0.004, 0.004],
      ],
      c,
      14,
    );
    // a heavy brow over a small keen eye
    const br = surf(h, O, r, s * 1.28, 0.52, -0.014);
    ell(br, 0, 0, 0, 0.07, 0.03, 0.032, c, 0, 0, s * 0.3);
    keenEye(h, O, r, s, {
      lon: 1.32,
      lat: 0.3,
      w: 0.043,
      h: 0.028,
      sclera: '#f6f1e2',
      iris: '#1f6f7c',
      angle: 0.3,
    });
    const nz = surf(h, O, r, s * 0.3, 0.42, 0.001);
    ell(nz, 0, 0, 0, 0.012, 0.007, 0.004, '#9a4f25', 0, 0, s * 0.5, 0);
    const tk = surf(h, O, r, s * 0.62, -0.26, -0.004);
    fang(tk, [0, 0.008, 0.002], [0, -0.055, 0.008], 0.017, ivory);
    // arms: short, with three claws
    const a = joint(g, 'arm' + S(s), s * 0.31, 0.99, 0.075, 0, 0, s * 0.1);
    tube(
      a,
      [
        [-s * 0.09, 0.035, -0.015, 0.04],
        [0, 0, 0, 0.098],
        [s * 0.055, -0.13, 0.025, 0.084],
        [s * 0.075, -0.25, 0.1, 0.068],
        [s * 0.06, -0.305, 0.2, 0.06],
      ],
      c,
      14,
    );
    ell(a, s * 0.055, -0.31, 0.225, 0.063, 0.057, 0.066, c);
    for (let i = -1; i < 2; i++)
      fang(
        a,
        [s * 0.055 + i * 0.036, -0.322, 0.265],
        [s * 0.055 + i * 0.052, -0.37, 0.345 - Math.abs(i) * 0.014],
        0.023,
        ivory,
      );
    // legs: a great thigh, a short shank and a broad foot with three claws
    const l = joint(g, 'leg' + S(s), s * 0.235, 0.43, -0.03);
    ell(l, s * 0.04, -0.035, 0.03, 0.19, 0.245, 0.24, c, -0.18);
    tube(
      l,
      [
        [s * 0.055, -0.18, 0.09, 0.125, 0.125],
        [s * 0.06, -0.3, 0.085, 0.105, 0.09],
        [s * 0.065, -0.375, 0.18, 0.112, 0.062],
        [s * 0.065, -0.39, 0.29, 0.105, 0.048],
      ],
      c,
      14,
    );
    for (let i = -1; i < 2; i++)
      fang(
        l,
        [s * 0.065 + i * 0.062, -0.395, 0.315 - Math.abs(i) * 0.018],
        [s * 0.065 + i * 0.078, -0.428, 0.425 - Math.abs(i) * 0.035],
        0.034,
        ivory,
      );
    // wings: an arm up to a clawed joint, a long finger out to the tip, and a membrane that
    // hangs from them in three scallops; orange behind, blue-green before
    const w = joint(g, 'wing' + S(s), s * 0.14, 1.0, -0.19, -0.26, s * 0.42, s * 0.3),
      f = frame(w, 0, 0, 0, 0, 0, 0, s * 1.5, 1.5, 1.5),
      A = [0, 0.06],
      J = [0.36, 0.56],
      T = [1.04, 0.3],
      P2 = [0.8, -0.2],
      P3 = [0.48, -0.38],
      B = [0.03, -0.17],
      // a hanging edge from one point to the next, drawn in toward the joint
      sag = (p, q, k) => {
        const mx = (p[0] + q[0]) / 2,
          my = (p[1] + q[1]) / 2,
          cx = mx + (J[0] - mx) * k,
          cy = my + (J[1] - my) * k,
          out = [];
        for (let i = 1; i < 6; i++) {
          const t = i / 6;
          out.push([
            (1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * cx + t * t * q[0],
            (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * cy + t * t * q[1],
          ]);
        }
        return out;
      },
      out = [
        A,
        [0.16, 0.33],
        J,
        [0.6, 0.555],
        [0.84, 0.46],
        T,
        ...sag(T, P2, 0.34),
        P2,
        ...sag(P2, P3, 0.36),
        P3,
        ...sag(P3, B, 0.42),
        B,
      ],
      inner = (k) => out.map(([x, y]) => [0.46 + (x - 0.46) * k, 0.1 + (y - 0.1) * k]);
    cut(f, out, -0.008, 0.016, c, 0.004);
    cut(f, inner(0.93), 0.008, 0.008, web, 0.002);
    // the arm and the long finger
    tube(
      f,
      [
        [A[0] - 0.02, A[1] - 0.03, 0, 0.062, 0.056],
        [0.17, 0.31, 0, 0.052, 0.046],
        [J[0], J[1] - 0.012, 0, 0.042, 0.038],
      ],
      c,
      12,
    );
    tube(
      f,
      [
        [J[0], J[1] - 0.012, 0, 0.04, 0.036],
        [0.6, 0.54, 0, 0.032, 0.029],
        [0.84, 0.445, 0, 0.022, 0.021],
        [T[0] - 0.005, T[1] + 0.004, 0, 0.006, 0.006],
      ],
      c,
      10,
    );
    // the fingers that spread the membrane
    for (const p of [P2, P3])
      line(
        f,
        [
          [J[0] + 0.01, J[1] - 0.03, 0.014],
          [(J[0] + p[0]) / 2 + 0.035, (J[1] + p[1]) / 2 + 0.03, 0.02],
          [p[0], p[1], 0.014],
        ],
        0.011,
        c,
      );
    line(
      f,
      [
        [J[0] - 0.01, J[1] - 0.04, 0.014],
        [0.2, 0.2, 0.019],
        [B[0] + 0.03, B[1] + 0.04, 0.014],
      ],
      0.009,
      deep,
    );
    // the claw on the joint
    fang(f, [J[0] - 0.005, J[1] + 0.01, 0], [J[0] + 0.02, J[1] + 0.13, 0.008], 0.026, ivory);
  }
  trace(
    h,
    O,
    r,
    [
      [-1.3, -0.12],
      [-1.05, -0.2],
      [-0.75, -0.24],
      [-0.4, -0.26],
      [0, -0.27],
      [0.4, -0.26],
      [0.75, -0.24],
      [1.05, -0.2],
      [1.3, -0.12],
    ],
    0.006,
    '#8f4a25',
  );
  // the tail: thick where it leaves the body, cream beneath, with the flame at its tip
  const t = joint(g, 'tail', 0, 0.37, -0.22);
  loft(
    t,
    [
      [0, 0.09, 0.14, 0.2, 0.19],
      [0, -0.02, -0.08, 0.2, 0.185],
      [0.03, -0.14, -0.36, 0.165, 0.15],
      [0.1, -0.2, -0.66, 0.125, 0.115],
      [0.2, -0.13, -0.92, 0.09, 0.086],
      [0.28, 0.06, -1.07, 0.064, 0.062],
      [0.31, 0.25, -1.1, 0.046, 0.046],
    ],
    c,
    { n: 20, belly: { col: bel, half: 0.95, at: -PI / 2 } },
  );
  fire(t, 0.31, 0.24, -1.1, 0.15, 0.56);
  return { h: 2.3 };
}
function exeggutor(g) {
  const bark = '#c9a25c',
    ring = '#a8824a',
    nut = '#f2df8e';
  loft(
    g,
    [
      [0, 0.28, 0, 0.13],
      [0, 0.4, 0, 0.21, 0.2],
      [0, 0.7, 0, 0.19, 0.18],
      [0, 1.0, 0, 0.16, 0.15],
      [0, 1.22, 0, 0.13, 0.12],
    ],
    bark,
    { n: 22 },
  );
  for (let k = 0; k < 6; k++) {
    const y = 0.46 + k * 0.13,
      w = 0.207 - k * 0.0115;
    pipe(
      g,
      [
        [0, y + 0.008, 0, w, w * 0.95],
        [0, y - 0.008, 0, w, w * 0.95],
      ],
      ring,
      22,
    );
  }
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.12, 0.34, 0.02);
    tube(
      l,
      [
        [0, 0.08, 0, 0.04],
        [0, 0, 0, 0.095],
        [s * 0.02, -0.14, 0.02, 0.085],
        [s * 0.025, -0.24, 0.03, 0.08],
      ],
      bark,
      14,
    );
    ell(l, s * 0.03, -0.27, 0.08, 0.1, 0.05, 0.15, bark);
    for (const i of [-1, 1])
      fang(l, [s * 0.03 + i * 0.045, -0.28, 0.2], [s * 0.03 + i * 0.055, -0.3, 0.27], 0.03, ivory);
  }
  [
    [-0.19, 1.28, 0.05, 0.5],
    [0, 1.33, 0.13, 0],
    [0.19, 1.28, 0.05, -0.5],
  ].forEach(([x, y, z, tilt], i) => {
    const h = joint(g, i === 1 ? 'head' : 'crest' + i, x, y, z, 0, -tilt, 0),
      r = [0.135, 0.145, 0.13];
    ell(h, ...O, ...r, nut, 0, 0, 0, 2);
    for (const s of sides) {
      if (i === 0)
        eye(h, O, r, s, { lon: 0.45, lat: 0.12, w: 0.034, h: 0.022, style: 'slit', angle: 0.2 });
      else
        keenEye(h, O, r, s, {
          lon: 0.45,
          lat: 0.12,
          w: 0.034,
          h: 0.022,
          sclera: '#f6f3e6',
          iris: '#3a3034',
          angle: i === 1 ? 0.28 : -0.1,
        });
    }
    trace(
      h,
      O,
      r,
      i === 1
        ? [
            [-0.3, -0.26],
            [0, -0.34],
            [0.3, -0.26],
          ]
        : [
            [-0.3, -0.32],
            [0, -0.26],
            [0.3, -0.32],
          ],
      0.005,
      '#9a7f42',
    );
  });
  const top = joint(g, 'crestTop', 0, 1.36, 0);
  for (let i = 0; i < 10; i++)
    frond(top, (i * TAU) / 10 + 0.2, 0.52, 0.11, i % 2 ? '#5aa64e' : '#6fba5c', '#3f8a44');
  return { h: 1.93 };
}
// Blastoise: a great tortoise that stands upright. A barrel of a shell, thick arms and legs with
// three claws, a broad head with a cream jaw and small ears, and a water cannon over each
// shoulder that comes out of the top of the shell.
function blastoise(g) {
  const c = '#5d8fd0',
    shellC = '#9c6c42',
    dark = '#7f5536',
    rim = '#f4eed8',
    plas = '#f1dfa6',
    seam = '#c3aa72',
    line2 = '#3b5f8f',
    steel = '#b8bec6',
    K = [0, 0.66, -0.13],
    kr = [0.41, 0.46, 0.33],
    P = [0, 0.64, 0.02],
    pr = [0.35, 0.4, 0.255];
  // the shell: carapace, the pale rim between, and the plastron in six plates
  ell(g, 0, 0.66, -0.045, kr[0] * 1.045, kr[1] * 1.035, kr[2] * 0.72, rim, 0, 0, 0, 2);
  ell(g, ...K, ...kr, shellC, 0, 0, 0, 2);
  ell(g, ...P, ...pr, plas, 0, 0, 0, 2);
  trace(
    g,
    P,
    pr,
    [
      [0, 0.95],
      [0, 0.45],
      [0, 0],
      [0, -0.45],
      [0, -0.95],
    ],
    0.008,
    seam,
  );
  for (const lat of [0.36, -0.32])
    trace(
      g,
      P,
      pr,
      [
        [-1.15, lat * 0.75],
        [-0.6, lat],
        [0, lat * 1.1],
        [0.6, lat],
        [1.15, lat * 0.75],
      ],
      0.008,
      seam,
    );
  // scutes on the carapace: a ring of plates round a central one
  shellPlates(g, K, kr, shellC);
  const ring = [0, 1, 2, 3, 4, 5, 6].map((i) => [
    PI + 0.52 * Math.cos((i * TAU) / 6),
    0.5 * Math.sin((i * TAU) / 6),
  ]);
  trace(g, K, kr, ring, 0.008, dark);
  for (let i = 0; i < 6; i++)
    trace(
      g,
      K,
      kr,
      [ring[i], [PI + 1.25 * Math.cos((i * TAU) / 6), 1.05 * Math.sin((i * TAU) / 6)]],
      0.008,
      dark,
    );
  // the neck, short and thick
  tube(
    g,
    [
      [0, 0.98, 0.03, 0.21, 0.2],
      [0, 1.07, 0.07, 0.18, 0.175],
      [0, 1.15, 0.1, 0.165, 0.16],
    ],
    c,
    16,
  );
  const h = joint(g, 'head', 0, 1.21, 0.13),
    r = skull(
      h,
      'blastoise head',
      [0.215, 0.185, 0.2],
      (x, y, z) => {
        // a broad, blunt snout: the whole front goes forward and lowers a little
        const f = ease(z / 0.62);
        return [x * (1 - 0.16 * f), (y - 0.45) * (1 - 0.24 * f) + 0.45 - 0.1 * f, z + 0.5 * f];
      },
      c,
    );
  // the cream of the lower jaw and throat
  patch(h, O, r, 0, -1.02, 1.5, 0.72, plas, 0, null, 0.004);
  trace(
    h,
    O,
    r,
    [
      [-1.2, -0.2],
      [-0.9, -0.29],
      [-0.5, -0.33],
      [0, -0.34],
      [0.5, -0.33],
      [0.9, -0.29],
      [1.2, -0.2],
    ],
    0.007,
    line2,
  );
  for (const s of sides) {
    // small ears, a heavy brow, a fierce eye
    tube(
      h,
      [
        [s * 0.14, 0.1, -0.05, 0.052, 0.04],
        [s * 0.175, 0.165, -0.075, 0.04, 0.03],
        [s * 0.2, 0.235, -0.105, 0.004, 0.004],
      ],
      c,
      12,
    );
    const br = surf(h, O, r, s * 1.0, 0.5, -0.016);
    ell(br, 0, 0, 0, 0.075, 0.032, 0.034, c, 0, 0, s * 0.34);
    keenEye(h, O, r, s, {
      lon: 1.02,
      lat: 0.27,
      w: 0.05,
      h: 0.034,
      sclera: '#f6f1e2',
      iris: '#8a4636',
      angle: 0.3,
    });
    const nz = surf(h, O, r, s * 0.2, 0.3, 0.001);
    ell(nz, 0, 0, 0, 0.011, 0.007, 0.004, line2, 0, 0, s * 0.4, 0);
    // arms: thick, held out from the shell, three claws
    const a = joint(g, 'arm' + S(s), s * 0.385, 0.88, 0.07, 0, 0, s * 0.2);
    tube(
      a,
      [
        [-s * 0.1, 0.03, -0.02, 0.05],
        [0, 0, 0, 0.125],
        [s * 0.06, -0.14, 0.04, 0.118],
        [s * 0.085, -0.28, 0.12, 0.104],
        [s * 0.08, -0.35, 0.2, 0.098],
      ],
      c,
      16,
    );
    ell(a, s * 0.078, -0.36, 0.225, 0.103, 0.095, 0.105, c);
    for (let i = -1; i < 2; i++)
      fang(
        a,
        [s * 0.078 + i * 0.058, -0.385, 0.29],
        [s * 0.078 + i * 0.078, -0.44, 0.385 - Math.abs(i) * 0.018],
        0.036,
        ivory,
      );
    // legs: short and stout
    const l = joint(g, 'leg' + S(s), s * 0.23, 0.3, 0.0);
    ell(l, s * 0.01, -0.03, 0.03, 0.165, 0.185, 0.185, c);
    ell(l, s * 0.03, -0.21, 0.12, 0.14, 0.085, 0.215, c);
    for (let i = -1; i < 2; i++)
      fang(
        l,
        [s * 0.03 + i * 0.078, -0.225, 0.285],
        [s * 0.03 + i * 0.098, -0.255, 0.39 - Math.abs(i) * 0.022],
        0.042,
        ivory,
      );
    // the cannon: a steel barrel out of a port in the top of the shell, aimed forward and a
    // little up and out, its mouth beside the face
    const f = frame(g, s * 0.27, 1.03, -0.14, -0.3, s * 0.16);
    ell(f, 0, 0, -0.02, 0.125, 0.125, 0.06, rim);
    nozzle(
      f,
      [
        [-0.07, 0.03, 0.65],
        [-0.05, 0.102, 0.71],
        [0.03, 0.105, 0.88],
        [0.05, 0.086, 0.98],
        [0.36, 0.08, 0.92],
        [0.369, 0.086, 0.78],
        [0.375, 0.1, 1.04],
        [0.44, 0.1, 0.93],
        [0.452, 0.092, 1.04],
        [0.453, 0.077, 0.86],
        [0.444, 0.072, 0.58],
        [0.402, 0.072, 0.35],
        [0.285, 0.066, 0.11],
        [0.279, 0, 0.08],
      ],
      steel,
    );
  }
  // the tail: short and blunt
  const t = joint(g, 'tail', 0, 0.3, -0.36);
  tube(
    t,
    [
      [0, 0.06, 0.12, 0.13],
      [0, 0.01, -0.04, 0.125, 0.115],
      [0, -0.04, -0.2, 0.08, 0.072],
      [0, -0.045, -0.33, 0.005, 0.005],
    ],
    c,
    14,
  );
  return { h: 1.65 };
}
export const starterModels = {};
for (const [names, fn] of [
  ['bulbasaur ivysaur venusaur', bulb],
  ['charmander charmeleon charizard', char],
  ['squirtle wartortle blastoise', turtle],
  ['oddish gloom vileplume', flowerMon],
  ['bellsprout weepinbell victreebel', bell],
  ['tangela', vines],
  ['exeggcute exeggutor', exegg],
])
  for (const n of names.split(' ')) starterModels[n] = fn;
