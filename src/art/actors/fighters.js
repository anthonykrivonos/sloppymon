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
  mandible,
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
} from './kit.js';
import { fire } from './starters.js';
// A clenched fist in a frame whose +Z points the way the knuckles face: four curled fingers and a
// thumb folded across them on the inner side.
function knuckles(g, w, c, s) {
  ell(g, 0, 0, 0, w, w * 0.9, w * 0.92, c);
  for (let i = 0; i < 4; i++)
    ell(g, (i - 1.5) * w * 0.44, w * 0.12, w * 0.66, w * 0.25, w * 0.42, w * 0.36, c);
  ell(g, -s * w * 0.55, -w * 0.38, w * 0.6, w * 0.4, w * 0.24, w * 0.3, c, 0, 0, s * 0.3);
}
// Machop, Machoke and Machamp.
function fighter(g, n) {
  const ch = n === 'machop',
    ck = n === 'machoke',
    amp = n === 'machamp',
    c = ch ? '#9fb7c6' : ck ? '#aaa3c8' : '#8eabc6',
    ridge = '#dfcba4',
    k = ch ? 0.82 : 1;
  // hips, waist and a broad chest
  loft(
    g,
    [
      [0, 0.44 * k, -0.01, 0.07],
      [0, 0.5 * k, 0, 0.17 * k, 0.13 * k],
      [0, 0.64 * k, 0, 0.14 * k, 0.11 * k],
      [0, 0.86 * k, 0.01, 0.25 * k, 0.16 * k],
      [0, 1.0 * k, 0.005, 0.26 * k, 0.15 * k],
      [0, 1.08 * k, 0, 0.13, 0.1],
      [0, 1.12 * k, 0, 0.05, 0.05],
    ],
    c,
    { n: 24 },
  );
  if (!ch) {
    loft(
      g,
      [
        [0, 0.4, -0.01, 0.1, 0.1],
        [0, 0.47, 0, 0.185, 0.145],
        [0, 0.56, 0, 0.165, 0.13],
      ],
      '#3a3740',
      { n: 24 },
    );
    pipe(
      g,
      [
        [0, 0.555, 0, 0.17, 0.134],
        [0, 0.6, 0, 0.158, 0.126],
      ],
      '#e2b94f',
      24,
    );
    const bk = frame(g, 0, 0.578, 0.128);
    ell(bk, 0, 0, 0, 0.055, 0.04, 0.016, '#f3d572');
    ell(bk, 0, 0, 0.01, 0.036, 0.024, 0.01, '#c9982f');
  }
  // chest and belly definition
  line(
    g,
    [
      [-0.19 * k, 0.87 * k, 0.11 * k],
      [-0.09 * k, 0.83 * k, 0.16 * k],
      [0, 0.845 * k, 0.168 * k],
      [0.09 * k, 0.83 * k, 0.16 * k],
      [0.19 * k, 0.87 * k, 0.11 * k],
    ],
    0.006,
    ch ? '#7f98a8' : ck ? '#8882a6' : '#7190ac',
  );
  line(
    g,
    [
      [0, 0.845 * k, 0.168 * k],
      [0, 0.74 * k, 0.13 * k],
      [0, 0.66 * k, 0.112 * k],
    ],
    0.005,
    ch ? '#7f98a8' : ck ? '#8882a6' : '#7190ac',
  );
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.1 * k, 0.47 * k, 0);
    tube(
      l,
      [
        [0, 0.06, 0, 0.03],
        [0, 0, 0, 0.095 * k],
        [s * 0.02, -0.14 * k, 0.02, 0.09 * k],
        [s * 0.03, -0.25 * k, 0.03, 0.06 * k],
        [s * 0.035, -0.36 * k, 0.0, 0.058 * k],
        [s * 0.035, -0.42 * k, 0.01, 0.045 * k],
      ],
      ck || amp ? c : c,
      14,
    );
    ell(l, s * 0.035, -0.44 * k, 0.05, 0.065 * k, 0.045 * k, 0.11 * k, c);
    if (amp) {
      // Machamp's upper pair is flexed above the shoulders; the lower pair comes out of the ribs
      // under it and holds its fists forward at the belt, so all four read from every side.
      const u = joint(g, 'arm' + S(s), s * 0.25, 1.0, -0.01);
      ell(u, 0, 0, 0, 0.105, 0.1, 0.095, c);
      tube(
        u,
        [
          [0, 0, 0, 0.08],
          [s * 0.1, 0.025, 0, 0.096, 0.09],
          [s * 0.2, 0.05, 0.005, 0.074],
          [s * 0.25, 0.07, 0.01, 0.066],
        ],
        c,
        14,
      );
      ell(u, s * 0.258, 0.072, 0.01, 0.07, 0.07, 0.07, c);
      tube(
        u,
        [
          [s * 0.262, 0.08, 0.012, 0.062],
          [s * 0.292, 0.17, 0.03, 0.082, 0.076],
          [s * 0.292, 0.26, 0.05, 0.06],
          [s * 0.285, 0.31, 0.06, 0.052],
        ],
        c,
        14,
      );
      knuckles(frame(u, s * 0.28, 0.365, 0.07, -PI / 2, 0, s * 0.25), 0.078, c, s);
      const d = joint(g, 'armBack' + S(s), s * 0.2, 0.84, -0.01);
      ell(d, s * 0.01, -0.01, 0, 0.09, 0.09, 0.085, c);
      tube(
        d,
        [
          [0, 0, 0, 0.07],
          [s * 0.085, -0.085, -0.01, 0.086, 0.082],
          [s * 0.15, -0.17, -0.01, 0.068],
          [s * 0.175, -0.215, 0.0, 0.06],
        ],
        c,
        14,
      );
      ell(d, s * 0.178, -0.222, 0.0, 0.064, 0.064, 0.064, c);
      tube(
        d,
        [
          [s * 0.176, -0.225, 0.01, 0.058],
          [s * 0.168, -0.245, 0.1, 0.074, 0.07],
          [s * 0.152, -0.25, 0.19, 0.056],
          [s * 0.146, -0.25, 0.235, 0.05],
        ],
        c,
        14,
      );
      knuckles(frame(d, s * 0.142, -0.25, 0.29, 0, -s * 0.2), 0.074, c, s);
      continue;
    }
    const a = joint(g, 'arm' + S(s), s * 0.245 * k, 0.98 * k, -0.01, 0, 0, s * 0.18);
    ell(a, 0, 0, 0, 0.09 * k, 0.09 * k, 0.085 * k, c);
    tube(
      a,
      [
        [0, 0, 0, 0.07 * k],
        [s * 0.04, -0.1 * k, 0, 0.085 * k],
        [s * 0.065, -0.2 * k, 0.01, 0.062 * k],
        [s * 0.075, -0.3 * k, 0.07, 0.07 * k],
        [s * 0.065, -0.38 * k, 0.15, 0.058 * k],
      ],
      c,
      14,
    );
    knuckles(frame(a, s * 0.06, -0.41 * k, 0.19, 0.35), 0.07 * k, c, s);
    // Machoke's three red stripes ring the upper arm
    if (ck)
      for (const y of [-0.065, -0.11, -0.155]) {
        const x = s * (y > -0.1 ? -0.4 * y : 0.04 - 0.25 * (y + 0.1)),
          w = (y > -0.1 ? 0.07 - 0.15 * y : 0.085 + 0.23 * (y + 0.1)) + 0.004;
        pipe(
          a,
          [
            [x - s * 0.004, y + 0.011, 0, w],
            [x + s * 0.004, y - 0.011, 0, w],
          ],
          '#c9504a',
          16,
        );
      }
  }
  const h = joint(g, 'head', 0, 1.2 * k, 0.02),
    r = skull(
      h,
      'machop skull',
      ch ? [0.185, 0.175, 0.17] : [0.15, 0.14, 0.14],
      muzzle({ fwd: 0.2, drop: 0.1, wide: 0.7, top: 0.1, from: 0.3, pinch: 0.1 }),
      c,
    );
  if (amp) patch(h, O, r, 0, -0.46, 0.42, 0.24, ridge);
  for (const s of sides)
    keenEye(h, O, r, s, {
      lon: 0.6,
      lat: 0.14,
      w: ch ? 0.046 : 0.04,
      h: ch ? 0.034 : 0.026,
      sclera: '#f8f4e6',
      iris: '#c9403c',
      angle: 0.26,
    });
  trace(
    h,
    O,
    r,
    [
      [-0.38, -0.44],
      [0, -0.5],
      [0.38, -0.44],
    ],
    0.005,
    '#5f6f7c',
  );
  for (const i of [-1, 0, 1]) {
    const f = frame(h, i * 0.06, r[1] * 0.82, -0.01, 0, 0, -i * 0.2);
    tube(
      f,
      [
        [0, -0.03, 0.09, 0.016, 0.02],
        [0, 0.06 + (1 - Math.abs(i)) * 0.03, 0.02, 0.024, 0.05],
        [0, 0.04, -0.08, 0.02, 0.04],
        [0, -0.03, -0.14, 0.01, 0.01],
      ],
      ridge,
      10,
    );
  }
  if (ch) {
    const t = joint(g, 'tail', 0, 0.44, -0.11);
    tube(
      t,
      [
        [0, 0, 0.04, 0.04],
        [0, -0.01, -0.06, 0.04],
        [0, 0.02, -0.14, 0.004, 0.004],
      ],
      c,
      10,
    );
  }
  return { h: ch ? 0.96 : ck ? 1.44 : 1.66 };
}
function hitmon(g, n) {
  if (n === 'hitmonchan') return hitmonchan(g);
  const c = '#b28763',
    band = '#f2e2b8',
    B = [0, 0.78, 0],
    br = [0.21, 0.27, 0.18];
  // head and body are one egg; the eyes sit high on it
  br.shape = (x, y, z) => [x * (1 - 0.18 * y), y, z * (1 - 0.1 * y)];
  const h = joint(g, 'head', ...B);
  sculpt(h, 'hitmonlee body', br.shape, 0, 0, 0, ...br, c);
  for (const s of sides) {
    const e = surf(h, O, br, s * 0.42, 0.42, 0.002);
    cornea(frame(e, 0, 0, 0, 0, 0, s * 0.3), 0.06, 0.035, '#45322a', c, 0.021, {
      sclera: '#f6f3e6',
      irisRadius: 0.51,
    });
    const a = joint(g, 'arm' + S(s), s * 0.2, 0.86, 0.02, 0, 0, s * 0.25);
    tube(
      a,
      [
        [-s * 0.05, 0.02, 0, 0.02],
        [0, 0, 0, 0.04],
        [s * 0.08, -0.1, 0.02, 0.034],
        [s * 0.1, -0.22, 0.09, 0.032],
        [s * 0.08, -0.26, 0.17, 0.034],
      ],
      c,
      12,
    );
    for (const [x, y, z] of [
      [0.045, -0.055, 0.012],
      [0.09, -0.16, 0.055],
    ])
      pipe(
        a,
        [
          [s * x, y + 0.012, z, 0.04],
          [s * (x + 0.006), y - 0.012, z + 0.006, 0.04],
        ],
        band,
        12,
      );
    ell(a, s * 0.075, -0.275, 0.19, 0.045, 0.042, 0.045, c);
    for (const i of [-1, 0, 1])
      fang(
        a,
        [s * 0.075 + i * 0.022, -0.285, 0.215],
        [s * 0.075 + i * 0.032, -0.3, 0.26],
        0.014,
        band,
      );
    const l = joint(g, 'leg' + S(s), s * 0.1, 0.56, 0.0),
      pts = [
        [0, 0.06, 0, 0.03],
        [0, 0, 0, 0.062],
        [s * 0.01, -0.14, 0.03, 0.058],
        [s * 0.015, -0.28, 0.02, 0.052],
        [s * 0.02, -0.42, 0.0, 0.05],
      ];
    tube(l, pts, c, 14);
    for (let k = 0; k < 6; k++) {
      const y = -0.07 - k * 0.062;
      pipe(
        l,
        [
          [s * 0.012, y + 0.014, 0.02, 0.064],
          [s * 0.012, y - 0.014, 0.02, 0.064],
        ],
        band,
        14,
      );
    }
    ell(l, s * 0.02, -0.455, 0.06, 0.068, 0.045, 0.125, c);
    ell(l, s * 0.02, -0.478, 0.06, 0.062, 0.02, 0.118, band);
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.02 + i * 0.038, -0.46, 0.16],
        [s * 0.02 + i * 0.048, -0.48, 0.23],
        0.02,
        ivory,
      );
  }
  return { h: 1.45 };
}
// Drowzee and Hypno.
function oracle(g, n) {
  const hyp = n === 'hypno',
    c = '#f2d262',
    br = '#8b6444',
    q = hyp ? 1.1 : 1;
  loft(
    g,
    [
      [0, 0.2, -0.02, 0.07],
      [0, 0.28, -0.01, 0.2, 0.18],
      [0, 0.44, 0, 0.225, 0.2],
      [0, 0.6 * q, 0.02, 0.19, 0.17],
      [0, 0.74 * q, 0.03, 0.12, 0.11],
      [0, 0.8 * q, 0.04, 0.07, 0.07],
    ],
    c,
    { n: 22 },
  );
  if (!hyp) {
    // the dark lower half, with its wavy upper edge
    loft(
      g,
      [
        [0, 0.19, -0.02, 0.07],
        [0, 0.27, -0.01, 0.205, 0.185],
        [0, 0.38, 0, 0.228, 0.203],
        [0, 0.44, 0, 0.224, 0.2],
      ],
      br,
      { n: 22 },
    );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      ell(g, Math.sin(a) * 0.205, 0.45, Math.cos(a) * 0.182, 0.06, 0.04, 0.03, br, 0, a, 0);
    }
  }
  for (const s of sides) {
    const l = joint(g, 'leg' + S(s), s * 0.11, 0.26, 0.0);
    tube(
      l,
      [
        [0, 0.06, 0, 0.03],
        [0, 0, 0, 0.085],
        [s * 0.01, -0.1, 0.01, 0.075],
        [s * 0.012, -0.17, 0.02, 0.065],
      ],
      hyp ? c : br,
      14,
    );
    ell(l, s * 0.014, -0.205, 0.06, 0.075, 0.045, 0.12, hyp ? c : br);
    for (const i of hyp ? [-1, 0, 1] : [-1, 1])
      (hyp ? fang : ell)(
        ...(hyp
          ? [
              l,
              [s * 0.014 + i * 0.04, -0.215, 0.15],
              [s * 0.014 + i * 0.05, -0.235, 0.21],
              0.02,
              ivory,
            ]
          : [l, s * 0.014 + i * 0.034, -0.21, 0.16, 0.036, 0.034, 0.05, br]),
      );
    const a = joint(g, 'arm' + S(s), s * 0.19, 0.62 * q, 0.03, 0, 0, s * 0.15);
    tube(
      a,
      [
        [-s * 0.06, 0.02, 0, 0.03],
        [0, 0, 0, 0.06],
        [s * 0.05, -0.1, 0.03, 0.055],
        [s * 0.065, -0.2, 0.1, 0.048],
        [s * 0.055, -0.23, 0.17, 0.046],
      ],
      c,
      12,
    );
    ell(a, s * 0.05, -0.24, 0.19, 0.05, 0.046, 0.05, c);
    for (const i of [-1, 0, 1])
      stem(
        a,
        [s * 0.05 + i * 0.024, -0.25, 0.22],
        [s * 0.05 + i * 0.034, -0.275, 0.27],
        0.016,
        0.012,
        c,
        8,
      );
    if (hyp && s > 0) {
      line(
        a,
        [
          [0.05, -0.27, 0.25],
          [0.05, -0.46, 0.27],
        ],
        0.004,
        '#8f806d',
      );
      torus(a, 0.05, -0.495, 0.27, 0.032, 0.009, '#d8cfae');
    }
  }
  const h = joint(g, 'head', 0, 0.92 * q, 0.06),
    r = skull(
      h,
      'drowzee skull',
      [0.18, 0.16, 0.165],
      muzzle({ fwd: 0.35, drop: 0.25, wide: 0.5, top: 0.2, from: 0.3, pinch: 0.4 }),
      c,
    );
  // the trunk (Drowzee) or the long hooked nose (Hypno)
  tube(
    h,
    hyp
      ? [
          [0, -0.05, 0.18, 0.04],
          [0, -0.06, 0.26, 0.034],
          [0, -0.1, 0.32, 0.026],
          [0, -0.15, 0.33, 0.012],
        ]
      : [
          [0, -0.05, 0.17, 0.06],
          [0, -0.09, 0.24, 0.055],
          [0, -0.17, 0.27, 0.048],
          [0, -0.24, 0.26, 0.04],
          [0, -0.28, 0.24, 0.03],
        ],
    c,
    12,
  );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.62,
      lat: 0.18,
      w: 0.042,
      h: 0.026,
      sclera: '#f6f3e6',
      iris: '#3a3034',
      angle: hyp ? 0.25 : -0.12,
    });
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.72, r[1] * 0.62, -0.04, 0, 0, -s * 0.5);
    if (hyp)
      tube(
        e,
        [
          [0, -0.03, 0, 0.045, 0.03],
          [0, 0.05, 0, 0.05, 0.03],
          [s * 0.01, 0.2, -0.02, 0.004, 0.004],
        ],
        c,
        10,
      );
    else {
      ell(e, 0, 0.04, 0, 0.06, 0.06, 0.028, c);
      ell(e, 0, 0.042, 0.015, 0.038, 0.038, 0.018, br);
    }
  }
  if (hyp)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      tuft(
        g,
        [Math.sin(a) * 0.08, 0.8 * q, 0.04 + Math.cos(a) * 0.08],
        [Math.sin(a) * 0.2, 0.68 * q - (i % 2) * 0.03, 0.04 + Math.cos(a) * 0.17],
        0.07,
        0.045,
        '#fbf8ee',
      );
    }
  return { h: hyp ? 1.38 : 1.01 };
}
function jynx(g) {
  const dress = '#e0443f',
    skin = '#a47cc8',
    hair = '#f6dc78';
  loft(
    g,
    [
      [0, 0.0, 0, 0.27, 0.23],
      [0, 0.06, 0, 0.28, 0.24],
      [0, 0.3, -0.005, 0.22, 0.19],
      [0, 0.5, 0, 0.16, 0.135],
      [0, 0.66, 0.01, 0.17, 0.13],
      [0, 0.78, 0.015, 0.15, 0.115],
      [0, 0.84, 0.015, 0.07, 0.065],
    ],
    dress,
    { n: 26 },
  );
  tube(
    g,
    [
      [0, 0.82, 0.015, 0.05],
      [0, 0.9, 0.02, 0.048],
    ],
    skin,
    10,
  );
  for (const s of sides) {
    const a = joint(g, 'arm' + S(s), s * 0.16, 0.76, 0.02, 0, 0, s * 0.35);
    tube(
      a,
      [
        [-s * 0.04, 0.02, 0, 0.03],
        [0, 0, 0, 0.05],
        [s * 0.07, -0.1, 0.02, 0.042],
        [s * 0.12, -0.2, 0.08, 0.038],
        [s * 0.12, -0.24, 0.14, 0.04],
      ],
      skin,
      12,
    );
    ell(a, s * 0.12, -0.25, 0.16, 0.052, 0.05, 0.05, skin);
    for (let i = -2; i <= 2; i++)
      stem(
        a,
        [s * 0.12 + i * 0.02, -0.26, 0.19],
        [s * 0.12 + i * 0.03, -0.29 + Math.abs(i) * 0.008, 0.24],
        0.013,
        0.01,
        skin,
        8,
      );
  }
  const h = joint(g, 'head', 0, 1.0, 0.03),
    r = [0.165, 0.15, 0.15];
  ell(h, ...O, ...r, skin, 0, 0, 0, 2);
  eyes(h, O, r, {
    lon: 0.5,
    lat: 0.1,
    w: 0.046,
    h: 0.05,
    style: 'white',
    iris: '#6f8fd8',
    fill: 0.5,
  });
  const lips = surf(h, O, r, 0, -0.4, 0);
  ell(lips, 0, 0.012, 0, 0.055, 0.024, 0.022, '#ee7fa8');
  ell(lips, 0, -0.016, 0, 0.05, 0.024, 0.024, '#e8689a');
  // the long straight hair: a cap, then tresses that fall past the shoulders
  hood(
    h,
    [0, 0.01, -0.01],
    [0.176, 0.162, 0.16],
    (a) => -0.4 + 0.95 * Math.max(0, Math.cos(a)) ** 2,
    hair,
  );
  const tr = joint(h, 'crest', 0, 0, 0);
  for (let i = 0; i < 13; i++) {
    const a = 0.85 + (i * (TAU - 1.7)) / 12,
      x = Math.sin(a),
      z = Math.cos(a);
    tube(
      tr,
      [
        [x * 0.13, 0.08, z * 0.11, 0.05],
        [x * 0.17, -0.02, z * 0.145, 0.058],
        [x * 0.19, -0.2, z * 0.16, 0.058],
        [x * 0.22, -0.42, z * 0.18, 0.05],
        [x * 0.24, -0.6, z * 0.19, 0.03],
        [x * 0.245, -0.68 + (i % 3) * 0.03, z * 0.19, 0.006],
      ],
      hair,
      10,
    );
  }
  for (const i of [-1, 0, 1])
    blade(h, [i * 0.04, 0.13, 0.08], [i * 0.07, 0.05, 0.155], 0.045, 0.02, hair, [0, 0, 0.01], 7);
  return { h: 1.39 };
}
// Ponyta and Rapidash: a cream horse whose mane, tail and fetlocks burn.
function pony(g, n) {
  const rap = n === 'rapidash',
    c = '#f7ecc4',
    hoof = '#6f6b6e',
    q = rap ? 1.2 : 1,
    L = rap ? 0.62 : 0.46,
    by = L + 0.1 * q;
  // the barrel: round croup, a deep girth behind the elbow and a chest that closes ahead of it
  loft(
    g,
    [
      [0, by + 0.0, -0.375 * q, 0.04 * q, 0.05 * q],
      [0, by + 0.02 * q, -0.31 * q, 0.14 * q, 0.155 * q],
      [0, by + 0.01 * q, -0.17 * q, 0.174 * q, 0.18 * q],
      [0, by - 0.012 * q, 0.0, 0.16 * q, 0.172 * q],
      [0, by - 0.008 * q, 0.15 * q, 0.165 * q, 0.19 * q],
      [0, by + 0.025 * q, 0.26 * q, 0.14 * q, 0.172 * q],
      [0, by + 0.06 * q, 0.335 * q, 0.05 * q, 0.07 * q],
    ],
    c,
    { n: 24 },
  );
  for (const s of sides) {
    for (const f of sides) {
      const front = f > 0,
        j = joint(g, 'leg' + (front ? 'F' : 'B') + S(s), s * 0.098 * q, L, f * 0.2 * q),
        x = s * 0.006,
        zf = front ? 0 : -0.036 * q;
      // a horse's leg: forearm or gaskin, a knee or a hock that points back, a thin cannon, the fetlock
      tube(
        j,
        front
          ? [
              [0, 0.13 * q, 0, 0.03],
              [0, 0.04 * q, 0, 0.062 * q, 0.078 * q],
              [x * 0.6, -L * 0.22, 0.006, 0.052 * q, 0.06 * q],
              [x, -L * 0.45, 0.014, 0.04 * q, 0.043 * q],
              [x, -L * 0.53, 0.01, 0.033 * q, 0.034 * q],
              [x, -L * 0.76, 0.0, 0.03 * q, 0.031 * q],
              [x, -L * 0.845, -0.004, 0.036 * q, 0.038 * q],
              [x, -L * 0.915, 0.01, 0.033 * q],
            ]
          : [
              [0, 0.13 * q, 0.01, 0.03],
              [0, 0.04 * q, 0, 0.07 * q, 0.105 * q],
              [x * 0.6, -L * 0.2, -0.004, 0.058 * q, 0.086 * q],
              [x, -L * 0.42, -0.046 * q, 0.04 * q, 0.05 * q],
              [x, -L * 0.52, -0.064 * q, 0.034 * q, 0.04 * q],
              [x, -L * 0.76, -0.042 * q, 0.03 * q, 0.031 * q],
              [x, -L * 0.845, -0.038 * q, 0.036 * q, 0.038 * q],
              [x, -L * 0.915, -0.024 * q, 0.033 * q],
            ],
        c,
        14,
      );
      pipe(
        j,
        [
          [x, -L * 0.895, zf + 0.012, 0.036 * q, 0.038 * q],
          [x, -L * 0.94, zf + 0.018, 0.043 * q, 0.046 * q],
          [x, -L, zf + 0.024, 0.048 * q, 0.053 * q],
        ],
        hoof,
        14,
      );
      // fire at the back of each fetlock
      for (let i = 0; i < (rap ? 3 : 2); i++)
        flame(
          j,
          [x + (i - 1) * 0.012 * (rap ? 1 : 0), -L * 0.87 + i * 0.012, zf - 0.02],
          [x + (i - 0.5) * 0.05, -L * (0.87 - 0.19 - i * 0.05), zf - (0.09 + i * 0.035) * q],
          0.02 * q,
          0.036 * q,
          [0, 0, -0.02],
        );
    }
  }
  // the neck: thick where it leaves the shoulders, arched, narrowing to the throat
  const P = rap ? 0.86 : 0.95,
    nk = rap ? 1.2 : 1,
    neck = [
      [by + 0.02 * q, 0.17 * q, 0.104, 0.165],
      [by + 0.1 * q * nk, 0.25 * q, 0.104, 0.165],
      [by + 0.2 * q * nk, 0.34 * q, 0.086, 0.135],
      [by + 0.29 * q * nk, 0.42 * q, 0.072, 0.108],
      [by + 0.35 * q * nk, 0.47 * q, 0.064, 0.09],
      [by + 0.38 * q * nk, 0.495 * q, 0.044, 0.056],
    ],
    poll = neck[5];
  loft(
    g,
    neck.map(([y, z, w, d]) => [0, y, z, w * q, d * q]),
    c,
    { n: 20 },
  );
  const h = joint(g, 'head', 0, poll[0] - 0.005, poll[1] - 0.005, P),
    hq = rap ? 1.12 : 1.16,
    long = rap ? 2.45 : 2.05,
    r = skull(
      h,
      rap ? 'rapidash skull' : 'ponyta skull',
      [0.074 * hq, 0.09 * hq, 0.073 * hq],
      (x, y, z) => {
        // a long face: the front of the ball is drawn out and narrowed, keeps its girth to a blunt
        // nose, and the jaw line rises from a deep cheek to the chin
        const e = ease((z + 0.35) / 1.35),
          k = z > 0 ? Math.sqrt(1 + z * z + z ** 4) : 1;
        return [x * k * (1 - 0.46 * e), y * k * (1 - 0.55 * e) + 0.1 * e, z + long * e];
      },
      c,
    ),
    cs = Math.cos(P),
    sn = Math.sin(P),
    // a direction given in the world's up and forward, turned into the pitched head
    W = (x, y, z) => [x, y * cs + z * sn, -y * sn + z * cs];
  if (rap)
    for (const s of sides)
      keenEye(h, O, r, s, {
        lon: 1.5,
        lat: 0.26,
        w: 0.024,
        h: 0.017,
        sclera: '#f8f4e6',
        iris: '#c9403c',
        angle: -0.5,
      });
  else
    eyes(h, O, r, {
      lon: 1.5,
      lat: 0.24,
      w: 0.024,
      h: 0.03,
      style: 'dark',
      iris: '#6b4433',
      angle: -0.45,
    });
  for (const s of sides) {
    const nz = surf(h, O, r, s * 0.5, 0.2, 0.001);
    ell(nz, 0, 0, 0, 0.011, 0.007, 0.004, '#8a7a6a', 0, 0, 0, 0);
    const e = joint(h, 'ear' + S(s), s * 0.042 * hq, 0.05 * hq, -0.05 * hq);
    leaf(e, [0, 0, 0], W(s * 0.03, 0.13 * hq, 0.01), 0.032 * hq, 0.02 * hq, c);
    leaf(
      e,
      W(s * 0.004, 0.02, 0.012),
      W(s * 0.026, 0.105 * hq, 0.02),
      0.016 * hq,
      0.008,
      '#e9c9a8',
    );
  }
  trace(
    h,
    O,
    r,
    [
      [-0.62, -0.3],
      [-0.3, -0.42],
      [0, -0.46],
      [0.3, -0.42],
      [0.62, -0.3],
    ],
    0.0035,
    '#a8977f',
  );
  if (rap)
    fang(
      h,
      [0, 0.07, 0.07],
      W(0, 0.3, 0.2).map((v, i) => v + [0, 0.07, 0.07][i]),
      0.026,
      '#f4ecd2',
    );
  // the mane: a crest of fire from the forelock down the neck to the withers, and on along the back
  flame(
    aside(h),
    [0, 0.07 * hq, -0.02],
    W(0, 0.26 * q, -0.02).map((v, i) => v + [0, 0.07 * hq, -0.02][i]),
    0.034 * q,
    0.07 * q,
    W(0, 0, 0.05),
  );
  const mane = aside(joint(g, 'crest', 0, by + 0.3 * q, 0.2 * q)),
    ridge = [];
  for (let i = 4; i >= 1; i--) {
    const [y, z, , d] = neck[i],
      dy = neck[i + 1][0] - neck[i - 1][0],
      dz = neck[i + 1][1] - neck[i - 1][1],
      len = Math.hypot(dy, dz);
    ridge.push([y + (dz / len) * d * q * 0.92, z - (dy / len) * d * q * 0.92]);
  }
  ridge.push([by + 0.168 * q, 0.06 * q], [by + 0.158 * q, -0.06 * q]);
  if (rap) ridge.push([by + 0.165 * q, -0.17 * q], [by + 0.158 * q, -0.27 * q]);
  ridge.forEach(([y, z], i) => {
    const on = i < 4,
      len = (on ? 0.3 : 0.24 - (i - 4) * 0.02) * q;
    flame(
      mane,
      [0, y - (by + 0.3 * q) - 0.02 * q, z - 0.2 * q + 0.01],
      [
        (i % 2 ? 1 : -1) * 0.02,
        y - (by + 0.3 * q) + len * (on ? 0.72 : 0.8),
        z - 0.2 * q - len * (on ? 0.72 : 0.62),
      ],
      0.04 * q,
      (on ? 0.085 : 0.07) * q,
      [0, 0.03, 0.04],
    );
  });
  // the tail: a plume of fire that streams out behind
  const t = joint(g, 'tail', 0, by + 0.09 * q, -0.345 * q);
  for (const [x, y, z, w, curl] of [
    [0, 0.1, -0.52, 0.11, 0.08],
    [-0.07, -0.02, -0.46, 0.09, 0.05],
    [0.07, -0.02, -0.46, 0.09, 0.05],
    [0, -0.17, -0.4, 0.095, -0.03],
    [0, 0.24, -0.34, 0.08, 0.06],
  ])
    flame(t, [0, 0, 0.03], [x * q, y * q, z * q], 0.05 * q, w * q, [0, curl * q, 0]);
  return { h: rap ? 1.68 : 1.16, gait: 'quad' };
}
function electabuzz(g) {
  const c = '#f7d03e',
    blk = '#322d30';
  loft(
    g,
    [
      [0, 0.24, -0.02, 0.07],
      [0, 0.32, -0.01, 0.2, 0.17],
      [0, 0.5, 0, 0.23, 0.19],
      [0, 0.68, 0.02, 0.235, 0.18],
      [0, 0.8, 0.03, 0.15, 0.13],
      [0, 0.86, 0.04, 0.08, 0.08],
    ],
    c,
    { n: 22 },
  );
  // the bolt on the chest and the bands
  const f = frame(g, 0, 0.55, 0.195, 0.05);
  cut(
    f,
    [
      [-0.13, 0.17],
      [0.07, 0.17],
      [-0.02, 0.05],
      [0.13, 0.05],
      [-0.07, -0.17],
      [-0.015, -0.03],
      [-0.15, -0.03],
    ],
    0,
    0.02,
    blk,
    0.004,
  );
  const h = joint(g, 'head', 0, 0.97, 0.05),
    r = skull(
      h,
      'electabuzz skull',
      [0.18, 0.16, 0.17],
      muzzle({ fwd: 0.3, drop: 0.12, wide: 0.7, top: 0.15, from: 0.3, pinch: 0.15 }),
      c,
    );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.62,
      lat: 0.18,
      w: 0.044,
      h: 0.03,
      sclera: '#f8f5e8',
      iris: '#2c282b',
      angle: 0.3,
    });
    mark(
      h,
      O,
      r,
      [
        [s * 0.9, 0.5],
        [s * 1.5, 0.7],
        [s * 1.6, 0.35],
        [s * 1.1, 0.25],
      ],
      blk,
    );
    const t = surf(h, O, r, s * 0.34, -0.42, 0);
    fang(t, [0, 0.006, 0.002], [0, -0.03, 0.01], 0.011, ivory);
    const an = aside(joint(h, 'ear' + S(s), s * 0.08, r[1] * 0.85, 0.0));
    tube(
      an,
      [
        [0, -0.02, 0, 0.014],
        [s * 0.02, 0.08, -0.01, 0.013],
        [s * 0.05, 0.15, -0.02, 0.012],
      ],
      c,
      8,
    );
    ell(an, s * 0.055, 0.17, -0.02, 0.03, 0.03, 0.03, c);
    pipe(
      an,
      [
        [s * 0.012, 0.035, -0.004, 0.017],
        [s * 0.022, 0.07, -0.009, 0.017],
      ],
      blk,
      8,
    );
    const a = joint(g, 'arm' + S(s), s * 0.225, 0.72, 0.02, 0, 0, s * 0.2);
    tube(
      a,
      [
        [-s * 0.06, 0.02, 0, 0.03],
        [0, 0, 0, 0.08],
        [s * 0.05, -0.12, 0.02, 0.075],
        [s * 0.07, -0.24, 0.08, 0.07],
        [s * 0.065, -0.3, 0.13, 0.065],
      ],
      c,
      14,
    );
    for (const y of [-0.08, -0.2])
      pipe(
        a,
        [
          [s * (0.03 - y * 0.2), y + 0.018, 0.012 - (y < -0.15 ? y + 0.15 : 0) * 0.9, 0.08],
          [s * (0.03 - y * 0.2), y - 0.018, 0.016 - (y < -0.15 ? y + 0.15 : 0) * 0.9, 0.08],
        ],
        blk,
        14,
      );
    ell(a, s * 0.06, -0.33, 0.16, 0.075, 0.07, 0.075, c);
    for (const i of [-1, 0, 1])
      stem(
        a,
        [s * 0.06 + i * 0.035, -0.34, 0.2],
        [s * 0.06 + i * 0.05, -0.37, 0.27],
        0.02,
        0.014,
        c,
        8,
      );
    const l = joint(g, 'leg' + S(s), s * 0.12, 0.3, 0.0);
    tube(
      l,
      [
        [0, 0.06, 0, 0.03],
        [0, 0, 0, 0.095],
        [s * 0.01, -0.12, 0.01, 0.085],
        [s * 0.012, -0.22, 0.02, 0.07],
      ],
      c,
      14,
    );
    ell(l, s * 0.014, -0.25, 0.07, 0.085, 0.05, 0.13, c);
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.014 + i * 0.045, -0.26, 0.17],
        [s * 0.014 + i * 0.055, -0.28, 0.24],
        0.022,
        ivory,
      );
  }
  trace(
    h,
    O,
    r,
    [
      [-0.6, -0.34],
      [-0.3, -0.42],
      [0, -0.44],
      [0.3, -0.42],
      [0.6, -0.34],
    ],
    0.005,
    blk,
  );
  const t = joint(g, 'tail', 0, 0.3, -0.15);
  tube(
    t,
    [
      [0, 0, 0.05, 0.05],
      [0.04, 0.0, -0.08, 0.05],
      [0.1, 0.08, -0.18, 0.045],
      [0.12, 0.2, -0.22, 0.035],
      [0.1, 0.3, -0.22, 0.01],
    ],
    c,
    12,
  );
  for (const [y, z] of [
    [0.04, -0.14],
    [0.17, -0.215],
  ])
    pipe(
      t,
      [
        [0.08 + (y - 0.04) * 0.25, y - 0.012, z + 0.012, 0.052],
        [0.085 + (y - 0.04) * 0.25, y + 0.012, z - 0.012, 0.05],
      ],
      blk,
      12,
    );
  return { h: 1.34 };
}
function magmar(g) {
  const c = '#ee5d3a',
    yel = '#f8cc4a';
  loft(
    g,
    [
      [0, 0.24, -0.02, 0.07],
      [0, 0.32, -0.01, 0.2, 0.18],
      [0, 0.5, 0, 0.225, 0.195],
      [0, 0.68, 0.02, 0.19, 0.165],
      [0, 0.82, 0.04, 0.12, 0.11],
      [0, 0.9, 0.05, 0.075, 0.075],
    ],
    c,
    { n: 22, belly: { col: yel, half: (t) => 0.95 - 0.4 * t } },
  );
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      blade(
        g,
        [s * 0.09, 0.4 + i * 0.1, 0.17],
        [s * (0.2 + i * 0.01), 0.52 + i * 0.1, 0.11],
        0.05,
        0.02,
        yel,
        [0, 0.02, 0.01],
        7,
      );
  for (let i = 0; i < 4; i++)
    fang(g, [0, 0.74 - i * 0.1, -0.13], [0, 0.82 - i * 0.1, -0.27], 0.05, c);
  const h = joint(g, 'head', 0, 1.0, 0.07),
    r = [0.16, 0.145, 0.15];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  tube(
    h,
    [
      [0, -0.04, r[2] * 0.7, 0.1, 0.055],
      [0, -0.05, r[2] + 0.04, 0.105, 0.048],
      [0, -0.06, r[2] + 0.12, 0.08, 0.034],
      [0, -0.065, r[2] + 0.16, 0.03, 0.014],
    ],
    yel,
    16,
  );
  tube(
    mandible(h, [0, -0.065, r[2] * 0.64]),
    [
      [0, -0.078, r[2] * 0.73, 0.078, 0.023],
      [0, -0.088, r[2] + 0.042, 0.084, 0.018],
      [0, -0.083, r[2] + 0.12, 0.055, 0.012],
      [0, -0.076, r[2] + 0.15, 0.018, 0.007],
    ],
    yel,
    12,
  );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.66,
      lat: 0.2,
      w: 0.04,
      h: 0.027,
      sclera: '#f8f5e8',
      iris: '#2c282b',
      angle: 0.3,
    });
    const b = joint(h, 'crest' + S(s), s * 0.065, 0.1, 0.0);
    ell(b, 0, 0, 0, 0.085, 0.075, 0.075, c);
    fire(aside(b), 0, 0.03, -0.01, 0.055, 0.19);
    const a = joint(g, 'arm' + S(s), s * 0.19, 0.74, 0.03, 0, 0, s * 0.15);
    tube(
      a,
      [
        [-s * 0.06, 0.02, 0, 0.03],
        [0, 0, 0, 0.07],
        [s * 0.05, -0.12, 0.02, 0.066],
        [s * 0.07, -0.24, 0.08, 0.07],
        [s * 0.065, -0.3, 0.13, 0.075],
      ],
      c,
      14,
    );
    for (const y of [-0.1, -0.19])
      pipe(
        a,
        [
          [s * (0.03 - y * 0.2), y + 0.012, 0.014, 0.071],
          [s * (0.03 - y * 0.2), y - 0.012, 0.02, 0.071],
        ],
        yel,
        14,
      );
    for (const i of [-1, 0, 1])
      fang(a, [s * 0.065 + i * 0.035, -0.33, 0.17], [s * 0.065 + i * 0.05, -0.37, 0.25], 0.026, c);
    const l = joint(g, 'leg' + S(s), s * 0.11, 0.3, 0.0);
    ell(l, s * 0.01, -0.02, 0.02, 0.11, 0.12, 0.125, c);
    tube(
      l,
      [
        [s * 0.012, -0.1, 0.03, 0.06],
        [s * 0.014, -0.21, 0.03, 0.055],
      ],
      yel,
      12,
    );
    ell(l, s * 0.014, -0.25, 0.07, 0.08, 0.05, 0.13, c);
    for (const i of [-1, 1])
      fang(
        l,
        [s * 0.014 + i * 0.035, -0.26, 0.17],
        [s * 0.014 + i * 0.045, -0.28, 0.25],
        0.026,
        ivory,
      );
  }
  const t = joint(g, 'tail', 0, 0.3, -0.16);
  const pts = [
    [0, 0, 0.05, 0.06],
    [0.04, -0.03, -0.1, 0.062],
    [0.1, 0.02, -0.22, 0.055],
    [0.13, 0.13, -0.28, 0.045],
    [0.12, 0.24, -0.29, 0.03],
  ];
  tube(t, pts, c, 12);
  for (const [x, y, z] of [
    [0.065, -0.008, -0.155],
    [0.118, 0.07, -0.253],
  ])
    ell(t, x, y, z, 0.062, 0.03, 0.062, yel, 0.5);
  fire(t, 0.12, 0.23, -0.29, 0.055, 0.2);
  return { h: 1.42 };
}
function tauros(g) {
  const c = '#c8935a',
    mane = '#7a5438',
    horn = '#d9d6cc',
    hoof = '#6f6a66';
  trunk(g, { y: 0.56, len: 0.6, w: 0.19, d: 0.2, c, rise: 0.05, n: 22 });
  for (const s of sides)
    for (const f of sides) {
      const j = joint(g, 'leg' + (f > 0 ? 'F' : 'B') + S(s), s * 0.12, 0.5, f * 0.24);
      tube(
        j,
        [
          [0, 0.1, 0, 0.03],
          [0, 0.02, 0, 0.085, 0.1],
          [s * 0.005, -0.15, f < 0 ? -0.02 : 0.01, 0.06, 0.068],
          [s * 0.008, -0.3, 0.0, 0.042],
          [s * 0.01, -0.4, 0.01, 0.045],
        ],
        c,
        14,
      );
      pipe(
        j,
        [
          [s * 0.01, -0.39, 0.01, 0.05],
          [s * 0.01, -0.47, 0.02, 0.058],
        ],
        hoof,
        14,
      );
    }
  // the dark mane round the neck and chest
  ell(g, 0, 0.66, 0.26, 0.2, 0.22, 0.17, mane, -0.2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    tuft(
      g,
      [Math.sin(a) * 0.14, 0.68 + Math.cos(a) * 0.05, 0.27 + Math.cos(a) * 0.1],
      [Math.sin(a) * 0.25, 0.5 + (i % 3) * 0.03, 0.28 + Math.cos(a) * 0.19],
      0.085,
      0.055,
      mane,
    );
  }
  const h = joint(g, 'head', 0, 0.84, 0.42, 0.25),
    r = skull(
      h,
      'tauros skull',
      [0.15, 0.14, 0.14],
      muzzle({ fwd: 0.75, drop: 0.3, wide: 0.8, top: 0.3, from: 0.15, pinch: 0.1 }),
      c,
    );
  patch(h, O, r, 0, -0.42, 0.55, 0.42, '#e6c79a');
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.82,
      lat: 0.2,
      w: 0.034,
      h: 0.024,
      sclera: '#f8f5e8',
      iris: '#3a2c28',
      angle: 0.26,
    });
    const nz = surf(h, O, r, s * 0.16, -0.2, 0.001);
    ell(nz, 0, 0, 0, 0.012, 0.008, 0.005, '#7a5a44', 0, 0, 0, 0);
    tube(
      h,
      [
        [s * 0.09, 0.08, -0.03, 0.045],
        [s * 0.19, 0.11, -0.03, 0.042],
        [s * 0.26, 0.18, -0.02, 0.032],
        [s * 0.27, 0.27, 0.0, 0.016],
        [s * 0.25, 0.31, 0.02, 0.003],
      ],
      horn,
      12,
    );
    const e = joint(h, 'ear' + S(s), s * 0.13, 0.03, -0.06, 0, 0, -s * 1.1);
    leaf(e, [0, 0, 0], [s * 0.01, 0.1, -0.01], 0.035, 0.022, c);
  }
  for (let i = 0; i < 3; i++) {
    const st = surf(h, O, r, 0, 0.72 - i * 0.22, 0.002);
    ell(st, 0, 0, 0, 0.022 - i * 0.003, 0.02 - i * 0.002, 0.01, '#b8b6ae');
  }
  const t = joint(g, 'tail', 0, 0.6, -0.36);
  for (const i of [-1, 0, 1]) {
    tube(
      t,
      [
        [0, 0, 0.03, 0.016],
        [i * 0.05, 0.05, -0.09, 0.013],
        [i * 0.11, 0.16, -0.18, 0.012],
        [i * 0.14, 0.26 - Math.abs(i) * 0.03, -0.22, 0.012],
      ],
      '#3a3033',
      8,
    );
    ell(t, i * 0.14, 0.275 - Math.abs(i) * 0.03, -0.22, 0.03, 0.045, 0.034, '#3a3033');
  }
  return { h: 1.32, gait: 'quad' };
}
function hitmonchan(g) {
  const skin = '#dab58e',
    cloth = '#b9a5de',
    glove = '#e0473e',
    boot = '#9a86c8';
  loft(
    g,
    [
      [0, 0.56, -0.01, 0.1],
      [0, 0.62, 0, 0.16, 0.12],
      [0, 0.78, 0, 0.15, 0.115],
      [0, 0.94, 0.01, 0.215, 0.14],
      [0, 1.02, 0.01, 0.14, 0.1],
      [0, 1.06, 0.01, 0.06, 0.06],
    ],
    cloth,
    { n: 22 },
  );
  // the kilt
  pipe(
    g,
    [
      [0, 0.66, 0, 0.16, 0.125],
      [0, 0.6, 0, 0.19, 0.15],
      [0, 0.48, 0, 0.25, 0.21],
      [0, 0.47, 0, 0.2, 0.17],
    ],
    cloth,
    24,
  );
  line(
    g,
    Array.from({ length: 25 }, (_, i) => [
      Math.cos((i * TAU) / 24) * 0.162,
      0.655,
      Math.sin((i * TAU) / 24) * 0.127,
    ]),
    0.012,
    '#8d78bc',
  );
  for (const s of sides) {
    ell(g, s * 0.2, 0.98, 0.0, 0.085, 0.07, 0.085, cloth);
    const a = joint(g, 'arm' + S(s), s * 0.22, 0.96, 0.01, 0, 0, s * 0.15);
    tube(
      a,
      [
        [0, 0, 0, 0.066],
        [s * 0.05, -0.12, 0.0, 0.068, 0.064],
        [s * 0.07, -0.22, 0.03, 0.05],
        [s * 0.05, -0.26, 0.14, 0.054],
      ],
      skin,
      12,
    );
    pipe(
      a,
      [
        [s * 0.055, -0.245, 0.1, 0.06],
        [s * 0.05, -0.26, 0.14, 0.062],
      ],
      '#c23a33',
      14,
    );
    ell(a, s * 0.045, -0.27, 0.205, 0.098, 0.096, 0.104, glove);
    ell(a, -s * 0.012, -0.29, 0.215, 0.046, 0.056, 0.056, glove);
    const l = joint(g, 'leg' + S(s), s * 0.085, 0.55, 0.0);
    tube(
      l,
      [
        [0, 0.04, 0, 0.03],
        [0, 0, 0, 0.082],
        [s * 0.01, -0.16, 0.012, 0.072, 0.076],
        [s * 0.012, -0.32, 0.0, 0.055],
      ],
      skin,
      12,
    );
    tube(
      l,
      [
        [s * 0.012, -0.3, 0.0, 0.066],
        [s * 0.012, -0.42, 0.0, 0.062],
        [s * 0.012, -0.47, 0.01, 0.058],
      ],
      boot,
      12,
    );
    ell(l, s * 0.014, -0.5, 0.05, 0.07, 0.044, 0.12, boot);
  }
  tube(
    g,
    [
      [0, 1.04, 0.01, 0.064],
      [0, 1.12, 0.02, 0.058],
    ],
    skin,
    10,
  );
  const h = joint(g, 'head', 0, 1.22, 0.03),
    r = skull(
      h,
      'hitmonchan skull',
      [0.145, 0.135, 0.14],
      muzzle({ fwd: 0.18, drop: 0.08, wide: 0.7, top: 0.1, from: 0.3, pinch: 0.1 }),
      skin,
    );
  for (const s of sides)
    keenEye(h, O, r, s, {
      lon: 0.6,
      lat: 0.12,
      w: 0.04,
      h: 0.026,
      sclera: '#f6f3e6',
      iris: '#3a3034',
      angle: 0.26,
    });
  trace(
    h,
    O,
    r,
    [
      [-0.3, -0.42],
      [0, -0.46],
      [0.3, -0.42],
    ],
    0.005,
    '#8a6a52',
  );
  for (let i = -2; i <= 2; i++)
    tube(
      h,
      [
        [i * 0.045, 0.09, -0.02, 0.04, 0.045],
        [i * 0.062, 0.17, -0.03, 0.03, 0.036],
        [i * 0.075, 0.24 - Math.abs(i) * 0.02, -0.045, 0.004, 0.004],
      ],
      skin,
      10,
    );
  return { h: 1.33 };
}
// A tongue of fire from root `a` to tip `b`: thin across, broad along its lean, with a yellow heart
// that shows from both sides. `curl` bows it sideways or back.
function flame(g, a, b, thin, broad, curl = [0, 0, 0]) {
  const at = (t, k) => [
      a[0] + (b[0] - a[0]) * t + curl[0] * Math.sin(PI * t) * k,
      a[1] + (b[1] - a[1]) * t + curl[1] * Math.sin(PI * t) * k,
      a[2] + (b[2] - a[2]) * t + curl[2] * Math.sin(PI * t) * k,
    ],
    lick = (len, w, d, col, n, rings) => {
      const pts = [];
      for (let i = 0; i <= rings; i++) {
        const t = i / rings,
          k =
            t < 0.3
              ? 0.38 + 0.62 * Math.sin((PI / 2) * (t / 0.3))
              : Math.cos((PI / 2) * ((t - 0.3) / 0.7)) ** 1.2;
        pts.push([...at(t * len, len), Math.max(0.0015, w * k), Math.max(0.0015, d * k)]);
      }
      pipe(g, pts, col, n);
    };
  lick(1, thin, broad, '#e2603c', 10, 9);
  lick(0.76, thin * 1.14, broad * 0.7, '#ee8a45', 8, 7);
  lick(0.52, thin * 1.28, broad * 0.44, '#fbc95c', 8, 6);
}
export const fighterModels = {};
for (const [names, fn] of [
  ['ponyta rapidash', pony],
  ['tauros', tauros],
  ['machop machoke machamp', fighter],
  ['hitmonlee hitmonchan', hitmon],
  ['electabuzz', electabuzz],
  ['magmar', magmar],
  ['drowzee hypno', oracle],
  ['jynx', jynx],
])
  for (const n of names.split(' ')) fighterModels[n] = fn;
