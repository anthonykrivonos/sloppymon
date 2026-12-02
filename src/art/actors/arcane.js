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
} from './kit.js';
function spoon(g, x, y, z, sc = 1) {
  const f = frame(g, x, y, z, -0.08, 0, -0.23, sc, sc, sc);
  stem(f, [0, -0.064, 0], [0, 0.13, 0], 0.009, 0.008, '#adb6b3');
  ell(f, 0, 0.154, 0, 0.028, 0.043, 0.012, '#bac3bf');
  ell(f, -0.002, 0.155, 0.009, 0.019, 0.03, 0.004, '#92a3a6');
  ell(f, -0.009, 0.168, 0.012, 0.005, 0.012, 0.003, '#eceadc', 0, 0, 0, 0);
}
// Abra, Kadabra and Alakazam.
function abra(g, n) {
  const ab = n === 'abra',
    ka = n === 'kadabra',
    al = n === 'alakazam',
    c = '#ecc650',
    br = '#9a6c40',
    k = ab ? 0.72 : 1,
    q = al ? 1.08 : 1;
  loft(
    g,
    [
      [0, 0.38 * k, -0.02, 0.06],
      [0, 0.44 * k, -0.01, 0.13, 0.11],
      [0, 0.44 * k + 0.14, 0, 0.1, 0.085],
      [0, 0.44 * k + 0.28, 0.01, 0.165, 0.115],
      [0, 0.44 * k + 0.38, 0.015, 0.17, 0.11],
      [0, 0.44 * k + 0.44, 0.02, 0.08, 0.07],
    ],
    c,
    { n: 20 },
  );
  const top = 0.44 * k + 0.44;
  ell(g, 0, top - 0.11, 0.045, 0.14, 0.09, 0.085, br);
  if (ka)
    for (let j = 0; j < 3; j++)
      line(
        g,
        [-0.07, -0.035, 0, 0.035, 0.07].map((x, i) => [
          x,
          top - 0.28 - j * 0.05 + (i % 2 ? 0.012 : -0.012),
          0.088 - Math.abs(x) * 0.25,
        ]),
        0.007,
        '#d9544a',
      );
  for (const s of sides) {
    ell(g, s * 0.175, top - 0.05, 0.01, 0.075, 0.062, 0.07, br);
    const l = joint(g, 'leg' + S(s), s * 0.085, 0.42 * k, 0.0);
    tube(
      l,
      [
        [0, 0.04, 0, 0.03],
        [0, 0, 0, 0.07],
        [s * 0.03, -0.1 * k, 0.07, 0.062],
        [s * 0.035, -0.18 * k, 0.11, 0.045],
      ],
      c,
      14,
    );
    if (al) ell(l, s * 0.035, -0.18, 0.11, 0.055, 0.055, 0.055, br);
    tube(
      l,
      [
        [s * 0.035, -0.18 * k, 0.11, 0.042],
        [s * 0.035, -0.3 * k, 0.05, 0.034],
        [s * 0.035, -0.38 * k, 0.03, 0.032],
      ],
      c,
      12,
    );
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.035 + i * 0.02, -0.39 * k, 0.04],
        [s * 0.035 + i * 0.045, -0.39 * k - 0.03, 0.15 - Math.abs(i) * 0.02],
        0.022,
        c,
      );
    const a = joint(g, 'arm' + S(s), s * 0.19, top - 0.06, 0.01, 0, 0, s * 0.1);
    tube(
      a,
      [
        [0, 0, 0, 0.04],
        [s * 0.04, -0.12, -0.01, 0.034],
        [s * 0.06, -0.2, 0.02, 0.032],
      ],
      c,
      12,
    );
    tube(
      a,
      [
        [s * 0.06, -0.2, 0.02, al ? 0.042 : 0.032],
        [s * 0.05, -0.26, 0.1, al ? 0.04 : 0.03],
        [s * 0.04, -0.28, 0.17, 0.03],
      ],
      al ? br : c,
      12,
    );
    ell(a, s * 0.04, -0.285, 0.19, 0.04, 0.036, 0.04, c);
    for (const i of [-1, 0, 1])
      fang(a, [s * 0.04 + i * 0.018, -0.29, 0.21], [s * 0.04 + i * 0.028, -0.3, 0.26], 0.012, c);
    if (al || (ka && s > 0)) spoon(a, s * 0.045, -0.26, 0.21, 1.2);
  }
  const h = joint(g, 'head', 0, top + 0.12 * q, 0.04),
    r = skull(
      h,
      'abra skull',
      al ? [0.185, 0.155, 0.165] : [0.17, 0.15, 0.16],
      muzzle({ fwd: 0.6, drop: 0.2, wide: 0.42, top: 0.12, from: 0.3, pinch: 0.55 }),
      c,
    );
  for (const s of sides) {
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.62, r[1] * 0.62, -0.04, 0, 0, -s * 0.6);
    tube(
      e,
      [
        [0, -0.04, 0, 0.05, 0.035],
        [s * 0.01, 0.08, 0, 0.07, 0.04],
        [s * 0.015, 0.2, -0.01, 0.045, 0.024],
        [0, al ? 0.36 : 0.3, -0.02, 0.004, 0.004],
      ],
      c,
      12,
    );
    leaf(e, [0, 0.02, 0.03], [s * 0.012, 0.24, 0.0], 0.04, 0.012, '#b98a52');
    if (ab) eye(h, O, r, s, { lon: 0.62, lat: 0.14, w: 0.045, h: 0.03, style: 'slit', angle: 0.2 });
    else
      keenEye(h, O, r, s, {
        lon: 0.62,
        lat: 0.14,
        w: 0.042,
        h: 0.024,
        sclera: '#f6f3e6',
        iris: '#3a3034',
        angle: 0.3,
      });
    if (!ab)
      tube(
        h,
        [
          [s * 0.03, -0.1, 0.2, 0.016],
          [s * 0.1, -0.11, 0.2, 0.02],
          [s * 0.18, al ? -0.2 : -0.14, 0.17, 0.016],
          [s * (al ? 0.22 : 0.24), al ? -0.34 : -0.12, 0.14, 0.004],
        ],
        '#f3dc84',
        9,
      );
  }
  if (ka) {
    const st = surf(h, O, r, 0, 0.62, 0.003);
    cut(
      st,
      Array.from({ length: 10 }, (_, i) => {
        const a = PI / 2 + (i * PI) / 5,
          rr = i % 2 ? 0.014 : 0.034;
        return [Math.cos(a) * rr, Math.sin(a) * rr];
      }),
      0,
      0.006,
      '#d9544a',
    );
  }
  trace(
    h,
    O,
    r,
    [
      [-0.3, -0.5],
      [0, -0.56],
      [0.3, -0.5],
    ],
    0.004,
    '#a8843a',
  );
  if (!al) {
    const t = joint(g, 'tail', 0, 0.42 * k, -0.1);
    tube(
      t,
      [
        [0, 0, 0.04, 0.05],
        [0.04, -0.02, -0.1, 0.075],
        [0.1, 0.03, -0.22, 0.085],
        [0.14, 0.12, -0.3, 0.07],
        [0.15, 0.2, -0.33, 0.04],
        [0.15, 0.25, -0.34, 0.004],
      ],
      c,
      12,
    );
    pipe(
      t,
      [
        [0.125, 0.085, -0.27, 0.082],
        [0.137, 0.118, -0.297, 0.076],
      ],
      br,
      14,
    );
  }
  return { h: ab ? 0.91 : ka ? 1.29 : 1.51 };
}
// Clefairy, Clefable, Jigglypuff and Wigglytuff.
function fairy(g, n) {
  const clef = n === 'clefairy' || n === 'clefable',
    big = n === 'clefable' || n === 'wigglytuff',
    wig = n === 'wigglytuff',
    c = clef ? '#f6b2bf' : '#f8b4c9',
    dark = clef ? '#e98ea6' : '#ee93b0',
    B = [0, wig ? 0.4 : 0.34, 0],
    br = wig ? [0.22, 0.3, 0.2] : clef ? [0.25, 0.265, 0.215] : [0.255, 0.25, 0.24],
    h = joint(g, 'head', ...B);
  if (wig) {
    br.shape = (x, y, z) => [x * (1 - 0.22 * y), y, z * (1 - 0.2 * y)];
    sculpt(h, 'wigglytuff body', br.shape, 0, 0, 0, ...br, c);
    patch(h, O, br, 0, -0.55, 0.85, 0.7, '#fbf5ec');
  } else ell(h, ...O, ...br, c, 0, 0, 0, 2);
  if (clef)
    eyes(h, O, br, { lon: 0.42, lat: 0.22, w: 0.026, h: 0.042, style: 'dark', iris: '#2a2023' });
  else
    eyes(h, O, br, {
      lon: 0.52,
      lat: wig ? 0.36 : 0.12,
      w: wig ? 0.055 : 0.074,
      h: wig ? 0.062 : 0.084,
      style: 'white',
      iris: '#3aa7ad',
      fill: 0.78,
      pupil: '#1d6d78',
    });
  trace(
    h,
    O,
    br,
    clef
      ? [
          [-0.2, -0.04],
          [-0.1, -0.13],
          [0, -0.15],
          [0.1, -0.13],
          [0.2, -0.04],
        ]
      : [
          [-0.12, wig ? 0.14 : -0.14],
          [0, wig ? 0.1 : -0.19],
          [0.12, wig ? 0.14 : -0.14],
        ],
    0.005,
    '#b4566f',
  );
  for (const s of sides) {
    const e = joint(
        h,
        'ear' + S(s),
        s * br[0] * (wig ? 0.5 : 0.62),
        br[1] * (wig ? 0.85 : 0.68),
        -0.02,
        0,
        0,
        -s * (wig ? 0.22 : 0.45),
      ),
      L = wig ? 0.36 : clef ? (big ? 0.24 : 0.17) : 0.15,
      w = wig ? 0.06 : 0.07;
    tube(
      e,
      [
        [0, -0.05, 0, w * 0.6, w * 0.45],
        [s * 0.01, L * 0.25, 0, w, w * 0.6],
        [s * 0.016, L * 0.6, -0.008, w * 0.8, w * 0.45],
        [s * 0.01, L * 0.86, -0.016, w * 0.42, w * 0.26],
        [0, L, -0.02, 0.003, 0.003],
      ],
      c,
      12,
    );
    if (clef)
      tube(
        e,
        [
          [s * 0.012, L * 0.74, -0.012, w * 0.6, w * 0.36],
          [s * 0.008, L * 0.9, -0.018, w * 0.34, w * 0.21],
          [0, L + 0.004, -0.02, 0.003, 0.003],
        ],
        '#7d5548',
        12,
      );
    else
      leaf(e, [0, L * 0.1, w * 0.42], [s * 0.01, L * 0.86, -0.004], w * 0.55, w * 0.2, '#3c3038');
    const a = joint(h, 'arm' + S(s), s * br[0] * 0.86, wig ? 0.02 : -0.03, 0.03, 0, 0, s * 0.2);
    tube(
      a,
      [
        [-s * 0.04, 0.01, 0, 0.02],
        [0, 0, 0, 0.05],
        [s * 0.05, -0.05, 0.05, 0.042],
        [s * 0.06, -0.08, 0.09, 0.03],
      ],
      c,
      10,
    );
    if (clef)
      for (const i of [-1, 0, 1])
        fang(a, [s * 0.06 + i * 0.016, -0.085, 0.1], [s * 0.065 + i * 0.026, -0.1, 0.14], 0.013, c);
    const l = joint(g, 'leg' + S(s), s * 0.12, B[1] - br[1] * 0.82, 0.02);
    ell(l, s * 0.01, 0, 0.04, 0.075, 0.05, 0.11, c);
    if (clef) {
      fang(l, [s * 0.01, 0, 0.13], [s * 0.012, -0.012, 0.19], 0.022, c);
      const wv = joint(h, 'wing' + S(s), s * 0.11, 0.1, -br[2] * 0.82, 0, s * 0.5, s * 0.25);
      blade(
        wv,
        [0, 0, 0],
        [s * (big ? 0.24 : 0.17), big ? 0.16 : 0.1, -0.06],
        big ? 0.09 : 0.065,
        0.02,
        dark,
        [0, 0.02, 0],
        8,
      );
      blade(
        wv,
        [0, -0.02, 0],
        [s * (big ? 0.17 : 0.12), -0.02, -0.05],
        big ? 0.06 : 0.045,
        0.02,
        dark,
        [0, 0, 0],
        8,
      );
    }
  }
  const tf = joint(h, 'crest', 0, br[1] * (wig ? 0.86 : 0.74), br[2] * (wig ? 0.5 : 0.62), -0.3);
  swirl(
    tf,
    [0, 0.03, 0],
    [1, 0, 0],
    [0, 1, 0],
    wig ? 0.085 : 0.06,
    0.012,
    wig ? 0.05 : 0.04,
    1.3,
    c,
    10,
  );
  if (clef) {
    const t = joint(g, 'tail', 0, B[1] - 0.12, -br[2] * 0.9);
    swirl(t, [0, 0.06, -0.06], [0, 0, -1], [0, 1, 0], 0.085, 0.015, 0.05, 1.5, c, 10);
  }
  return { h: big ? 1.14 : 0.82 };
}
function magnetUnit(g, k = 1) {
  const f = frame(g, 0, 0, 0, 0, 0, 0, k, k, k),
    r = [0.155, 0.147, 0.145],
    c = '#9faeb0';
  ell(f, ...O, ...r, c, 0, 0, 0, 2);
  const e = surf(f, O, r, 0, 0.09, 0.002);
  cornea(e, 0.065, 0.065, '#292e32', '#778388', 0.031, {
    sclera: '#ecebdc',
    irisRadius: 0.3,
    shutter: 'metal',
  });
  for (const s of sides) {
    const a = frame(f, s * 0.12, 0, 0, 0, 0, s * 0.14, s, 1, 1);
    cut(
      a,
      [
        [0, 0.031],
        [0.032, 0.061],
        [0.074, 0.065],
        [0.133, 0.065],
        [0.133, 0.104],
        [0.056, 0.104],
        [0.003, 0.095],
        [-0.035, 0.059],
        [-0.047, 0.011],
        [-0.037, -0.04],
        [0.003, -0.082],
        [0.055, -0.095],
        [0.133, -0.095],
        [0.133, -0.056],
        [0.065, -0.055],
        [0.028, -0.046],
        [0.004, -0.027],
        [-0.004, 0.003],
      ],
      0,
      0.055,
      '#889aa0',
      0.005,
    );
    for (const y of [-0.075, 0.085])
      cut(
        a,
        [
          [0.109, y - 0.02],
          [0.153, y - 0.02],
          [0.153, y + 0.02],
          [0.109, y + 0.02],
        ],
        0,
        0.059,
        y > 0 ? '#c47973' : '#7d9ec0',
        0.003,
      );
    const sc = surf(f, O, r, s * 0.75, -0.49);
    ell(sc, 0, 0, 0, 0.026, 0.026, 0.013, '#b6bcb7');
    line(
      sc,
      [
        [-0.016, -0.006, 0.013],
        [0.015, 0.006, 0.014],
      ],
      0.003,
      '#6e7e81',
    );
  }
  stem(f, [0, 0.12, 0], [0, 0.188, 0], 0.023, 0.023, '#858e91');
  for (let i = 0; i < 3; i++) torus(f, 0, 0.148 + i * 0.014, 0, 0.023, 0.003, '#bbc0b8', PI / 2);
  tube(
    f,
    [
      [0, 0.182, 0, 0.044],
      [0, 0.202, 0, 0.05],
      [0, 0.221, 0, 0.048],
    ],
    '#b6bcb5',
    8,
  );
  line(
    f,
    [
      [-0.029, 0.222, -0.009],
      [0.029, 0.222, 0.009],
    ],
    0.004,
    '#747d80',
  );
}
function magnet(g, n) {
  if (n === 'magnemite') {
    const h = joint(g, 'head', 0, 0.34, 0);
    magnetUnit(h);
  } else
    for (const [i, x, y, z, s] of [
      [0, 0, 0.55, 0, 1],
      [1, -0.144, 0.316, 0.01, 0.88],
      [2, 0.148, 0.31, -0.005, 0.88],
    ]) {
      const h = joint(
        g,
        i === 0 ? 'head' : 'crest' + i,
        x,
        y,
        z,
        0,
        i === 1 ? -0.16 : i === 2 ? 0.159 : 0,
        i === 1 ? -0.28 : i === 2 ? 0.26 : 0,
      );
      magnetUnit(h, s);
    }
  return { h: n === 'magnemite' ? 0.69 : 1.23, gait: 'hover' };
}
function electrode(g, n) {
  const evo = n === 'electrode',
    r = evo ? [0.254, 0.26, 0.25] : [0.203, 0.205, 0.203],
    h = joint(g, 'head', 0, r[1], 0),
    red = '#e2483f',
    li = '#f7f4ea';
  ell(h, ...O, ...r, evo ? red : li, 0, 0, 0, 2);
  hood(
    h,
    O,
    r.map((x) => x * 1.004),
    0.013,
    evo ? li : red,
  );
  for (const s of sides)
    eye(h, O, r, s, {
      lon: 0.55,
      lat: evo ? 0.3 : 0.28,
      w: 0.057,
      h: 0.033,
      style: 'angry',
      // white eyes with a plain black pupil
      iris: '#2a2224',
      fill: 0.36,
      angle: evo ? -0.09 : 0.33,
    });
  if (evo) {
    mark(
      h,
      O,
      r,
      [
        [-0.84, -0.083],
        [-0.39, -0.183],
        [0, -0.211],
        [0.41, -0.151],
        [0.81, -0.03],
        [0.63, -0.299],
        [0.29, -0.421],
        [-0.06, -0.44],
        [-0.47, -0.331],
      ],
      ink,
    );
    mark(
      h,
      O,
      r,
      [
        [-0.77, -0.108],
        [-0.39, -0.207],
        [0, -0.23],
        [0.38, -0.179],
        [0.72, -0.089],
        [0.53, -0.285],
        [0.26, -0.375],
        [-0.06, -0.399],
        [-0.43, -0.298],
      ],
      ivory,
      0.01,
    );
  }
  patch(h, O, r, -0.72, 0.863, 0.27, 0.072, evo ? '#f3f0de' : '#e0a396', 0.3, null, 0.005);
  // a ball: when it is moved over the ground it rolls
  return { h: evo ? 1.15 : 0.69, gait: 'still', way: 'roll' };
}
// Koffing and Weezing: balls of gas studded with crater-like vents, a skull and crossbones under
// the face. Koffing grins; Weezing's big head glowers and its small one gapes.
function smog(g, n) {
  const twin = n === 'weezing',
    c = '#9c7fb8';
  const ball = (h, w, kind) => {
    const r = [w, w * 0.95, w];
    ell(h, ...O, ...r, c, 0, 0, 0, 2);
    // the vents are spread evenly over the ball: a low mound, a raised lip and a dark hole
    const count = w > 0.2 ? 22 : w > 0.1 ? 16 : 10;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        lat = Math.asin(1 - (2 * (i + 0.5)) / count),
        z = Math.cos(a) * Math.cos(lat),
        k = 0.78 + (i % 3) * 0.13;
      // the face and the mark under it stay clear
      if (kind && z > 0.3 && lat < 0.7 && lat > -1.1) continue;
      const f = surf(h, O, r, a, lat);
      ell(f, 0, 0, -w * 0.02, w * 0.24 * k, w * 0.23 * k, w * 0.2 * k, '#8d6fae', 0, 0, 0, 0);
      pipe(
        f,
        [
          [0, 0, w * 0.1 * k, w * 0.14 * k],
          [0, 0, w * 0.185 * k, w * 0.118 * k],
          [0, 0, w * 0.215 * k, w * 0.1 * k],
        ],
        '#a98bc4',
        12,
      );
      ell(f, 0, 0, w * 0.207 * k, w * 0.07 * k, w * 0.07 * k, w * 0.014, '#5d4d72', 0, 0, 0, 0);
    }
    if (!kind) return;
    const grin = kind === 'grin',
      gape = kind === 'gape';
    for (const s of sides)
      keenEye(h, O, r, s, {
        lon: 0.5,
        lat: 0.3,
        w: w * 0.2,
        h: w * (grin ? 0.125 : 0.1),
        sclera: '#f8f4e6',
        iris: '#3b3338',
        angle: grin ? 0.12 : -0.22,
      });
    // the mouth is painted on the ball: a dark gape, masked from above for a grin or from below
    // for a scowl, with fangs at its corners
    const my = grin ? -0.1 : gape ? -0.16 : -0.14,
      mw = grin ? 0.56 : gape ? 0.2 : 0.5,
      mh = grin ? 0.2 : gape ? 0.15 : 0.17;
    patch(h, O, r, 0, my, mw, mh, '#6d4560');
    if (!gape) {
      patch(h, O, r, 0, my + (grin ? 0.2 : -0.2), mw * 1.25, mh * 1.05, c, 0, null, 0.0095);
      patch(
        h,
        O,
        r,
        0,
        my + (grin ? -0.07 : 0.05),
        mw * 0.55,
        mh * 0.32,
        '#c8748c',
        0,
        null,
        0.0085,
      );
    }
    for (const s of sides) {
      const f = surf(
        h,
        O,
        r,
        s * mw * (gape ? 0.45 : 0.62),
        my + (grin ? 0.01 : gape ? 0.08 : -0.02),
        0.004,
      );
      fang(
        f,
        [0, grin || gape ? w * 0.03 : -w * 0.03, 0],
        [0, grin || gape ? -w * 0.1 : w * 0.11, w * 0.02],
        w * 0.04,
        ivory,
      );
    }
    if (grin) {
      const f = surf(h, O, r, 0, my - mh * 0.72, 0.004);
      fang(f, [0, -w * 0.02, 0], [0, w * 0.075, w * 0.02], w * 0.034, ivory);
    }
    if (gape) return;
    const sk = surf(h, O, r, 0, -0.62, 0.006);
    ell(sk, 0, 0.008, 0, w * 0.147, w * 0.122, 0.009, '#eadbc3');
    ell(sk, 0, -w * 0.057, 0.002, w * 0.094, w * 0.074, 0.008, '#eadbc3');
    for (const s of sides) {
      ell(sk, s * w * 0.056, 0.011, 0.009, w * 0.029, w * 0.034, 0.003, '#8d7c90', 0, 0, 0, 0);
      line(
        sk,
        [
          [-s * w * 0.15, -w * 0.2, 0.001],
          [s * w * 0.15, -w * 0.1, 0.001],
        ],
        w * 0.024,
        '#eadbc3',
      );
      ell(sk, s * w * 0.165, -w * 0.095, 0.002, w * 0.03, w * 0.03, 0.008, '#eadbc3');
      ell(sk, s * w * 0.165, -w * 0.205, 0.002, w * 0.03, w * 0.03, 0.008, '#eadbc3');
    }
  };
  const h = joint(g, 'head', twin ? -0.079 : 0, twin ? 0.473 : 0.346, 0);
  ball(h, twin ? 0.228 : 0.216, twin ? 'scowl' : 'grin');
  if (twin) {
    stem(g, [0.049, 0.401, -0.016], [0.175, 0.294, -0.01], 0.072, 0.066, '#8d6fae');
    const b = joint(g, 'crest', 0.21, 0.307, -0.004);
    ball(b, 0.157, 'gape');
    const d = frame(g, -0.149, 0.242, -0.008);
    ball(d, 0.069, null);
  }
  return { h: twin ? 1.28 : 0.83, gait: 'hover' };
}
// Ekans and Arbok.
function snake(g, n) {
  const ar = n === 'arbok',
    c = ar ? '#9966b6' : '#aa72ba',
    yel = '#f2d862',
    pts = ar
      ? [
          [0.38, 0.05, -0.28, 0.02],
          [0.42, 0.07, -0.08, 0.05],
          [0.3, 0.09, 0.14, 0.075],
          [0.05, 0.1, 0.24, 0.092],
          [-0.22, 0.1, 0.16, 0.1],
          [-0.36, 0.11, -0.06, 0.105],
          [-0.28, 0.115, -0.3, 0.108],
          [-0.04, 0.12, -0.4, 0.108],
          [0.18, 0.14, -0.3, 0.106],
          [0.24, 0.24, -0.12, 0.104],
          [0.14, 0.42, -0.01, 0.1],
          [0.04, 0.64, 0.03, 0.096],
          [0, 0.88, 0.04, 0.092],
          [0, 1.1, 0.05, 0.088],
          [0, 1.26, 0.08, 0.085],
        ]
      : [
          [0.26, 0.14, -0.22, 0.016],
          [0.3, 0.06, -0.1, 0.034],
          [0.22, 0.055, 0.06, 0.05],
          [0.04, 0.06, 0.14, 0.062],
          [-0.15, 0.07, 0.1, 0.07],
          [-0.25, 0.08, -0.05, 0.075],
          [-0.2, 0.085, -0.22, 0.078],
          [-0.04, 0.09, -0.31, 0.078],
          [0.12, 0.1, -0.26, 0.076],
          [0.18, 0.17, -0.13, 0.074],
          [0.13, 0.29, -0.03, 0.072],
          [0.05, 0.43, 0.03, 0.068],
          [0.01, 0.56, 0.06, 0.064],
          [0, 0.66, 0.08, 0.062],
        ],
    up = pts.length - 5;
  const spine = paintedSpine(
    g,
    pts,
    (k) => {
      const t = ease((k - up + 1) / 2.5);
      return [0, -1 + t, t];
    },
    (k, a) =>
      !ar && k > pts.length - 2.9 && k < pts.length - 2.3 ? yel : Math.abs(a) < 0.95 ? yel : c,
    0,
  );
  if (!ar)
    for (let i = 0; i < 3; i++)
      ell(
        g,
        0.262 + i * 0.006,
        0.15 + i * 0.034,
        -0.222 - i * 0.008,
        0.03 - i * 0.004,
        0.026 - i * 0.003,
        0.03 - i * 0.004,
        yel,
      );
  if (ar) {
    const o = [0, 0.93, 0.03],
      hr = [0.31, 0.3, 0.085];
    ell(g, ...o, ...hr, c, 0, 0, 0, 2);
    // the warning face on the hood
    for (const s of sides) {
      mark(
        g,
        o,
        hr,
        [
          [s * 0.18, 0.2],
          [s * 0.36, 0.5],
          [s * 0.78, 0.62],
          [s * 1.0, 0.44],
          [s * 0.84, 0.16],
          [s * 0.5, 0.02],
        ],
        '#2e2630',
        0.008,
      );
      mark(
        g,
        o,
        hr,
        [
          [s * 0.33, 0.24],
          [s * 0.45, 0.42],
          [s * 0.72, 0.5],
          [s * 0.84, 0.4],
          [s * 0.74, 0.22],
          [s * 0.52, 0.13],
        ],
        '#e0553f',
        0.011,
      );
      mark(
        g,
        o,
        hr,
        [
          [s * 0.5, 0.26],
          [s * 0.6, 0.36],
          [s * 0.7, 0.34],
          [s * 0.66, 0.24],
        ],
        yel,
        0.014,
      );
      mark(
        g,
        o,
        hr,
        [
          [s * 0.2, -0.75],
          [s * 0.42, -0.5],
          [s * 0.6, -0.72],
          [s * 0.4, -0.95],
        ],
        yel,
        0.008,
      );
    }
    mark(
      g,
      o,
      hr,
      [
        [-0.95, -0.02],
        [-0.5, -0.24],
        [0, -0.3],
        [0.5, -0.24],
        [0.95, -0.02],
        [0.72, -0.4],
        [0.3, -0.56],
        [0, -0.6],
        [-0.3, -0.56],
        [-0.72, -0.4],
      ],
      '#2e2630',
      0.008,
    );
    mark(
      g,
      o,
      hr,
      [
        [-0.6, -0.26],
        [0, -0.38],
        [0.6, -0.26],
        [0.3, -0.46],
        [0, -0.5],
        [-0.3, -0.46],
      ],
      '#e0553f',
      0.011,
    );
  }
  const top = pts[pts.length - 1],
    h = joint(g, 'head', 0, top[1] + (ar ? 0.07 : 0.06), top[2] + 0.05),
    r = skull(
      h,
      ar ? 'arbok skull' : 'ekans skull',
      ar ? [0.125, 0.1, 0.14] : [0.105, 0.09, 0.125],
      muzzle({ fwd: 0.35, drop: 0.08, wide: 0.8, top: 0.3, from: 0.2, pinch: 0.25 }),
      c,
    );
  patch(h, O, r, 0, -0.75, 1.3, 0.5, yel);
  for (const s of sides) {
    slitEye(h, O, r, s, {
      lon: 0.72,
      lat: 0.2,
      w: 0.034,
      h: ar ? 0.022 : 0.028,
      angle: ar ? 0.3 : 0.12,
    });
    const nz = surf(h, O, r, s * 0.13, -0.05, 0.001);
    ell(nz, 0, 0, 0, 0.006, 0.004, 0.003, '#6b4478', 0, 0, 0, 0);
    if (ar) {
      const t = surf(h, O, r, s * 0.3, -0.42, 0);
      fang(t, [0, 0.006, 0.002], [0, -0.05, 0.016], 0.012, ivory);
    }
  }
  trace(
    h,
    O,
    r,
    [
      [-0.85, -0.3],
      [-0.4, -0.4],
      [0, -0.42],
      [0.4, -0.4],
      [0.85, -0.3],
    ],
    0.005,
    '#5f3d6c',
  );
  const f = surf(h, O, r, 0, -0.4, 0);
  for (const s of sides)
    line(
      f,
      [
        [0, 0, 0],
        [0, -0.01, 0.05],
        [s * 0.022, -0.02, 0.085],
      ],
      0.005,
      '#d8566a',
    );
  // Ekans' terminal rattle is above the last ring. The forked tongue is not the snout.
  return {
    h: ar ? 1.49 : 0.88,
    gait: 'crawl',
    tape: spineTape(spine, h, r, ar ? null : [0.274, 0.238, -0.238]),
  };
}
function ghost(g, n) {
  const gas = n === 'gastly',
    hau = n === 'haunter',
    c = gas ? '#3e3646' : hau ? '#7d62b6' : '#7155a6',
    r = gas ? [0.195, 0.195, 0.19] : hau ? [0.214, 0.184, 0.183] : [0.251, 0.257, 0.215];
  const h = joint(g, 'head', 0, gas ? 0.411 : hau ? 0.527 : 0.397, 0);
  ell(h, ...O, ...r, c);
  if (gas) {
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16,
        x = Math.sin(a),
        y = Math.cos(a),
        z = -0.054 + (i % 3) * 0.023;
      ell(
        h,
        x * 0.18,
        y * 0.17,
        z,
        0.078 + (i % 3) * 0.019,
        0.089,
        0.065,
        i % 2 ? '#9d74cc' : '#8c64bc',
        0,
        0,
        -a,
        0,
      );
      leaf(
        h,
        [x * 0.196, y * 0.19, z],
        [x * (0.28 + (i % 3) * 0.021) + 0.02, y * (0.259 + (i % 2) * 0.03) + 0.043, z - 0.032],
        0.054,
        0.034,
        '#a983d6',
      );
    }
  }
  if (!gas) {
    for (const s of sides) {
      const p = joint(h, 'ear' + S(s), s * r[0] * 0.665, r[1] * 0.54, -0.041);
      fang(
        p,
        [0, 0, 0],
        [s * (hau ? 0.153 : 0.095), hau ? 0.137 : 0.181, -0.065],
        hau ? 0.077 : 0.066,
        c,
      );
      for (let i = 0; i < (hau ? 3 : 2); i++)
        fang(
          h,
          [s * r[0] * 0.755, 0.036 - i * 0.043, -0.061],
          [s * (r[0] + 0.071), 0.076 - i * 0.086, -0.138],
          0.059,
          c,
        );
    }
    for (let i = -2; i <= 2; i++)
      fang(h, [i * 0.046, 0.119, -0.113], [i * 0.062, 0.195 + (i % 2) * 0.022, -0.189], 0.046, c);
  }
  for (const s of sides) {
    const f = surf(h, O, r, s * 0.54, 0.183, 0.007);
    cornea(frame(f, 0, 0, 0, 0, 0, s * 0.3), r[0] * 0.3, r[1] * 0.21, '#463743', c, 0.026, {
      sclera: gas || hau ? '#f6f3e8' : '#d24a43',
      irisRadius: 0.38,
      shutter: 'mist',
    });
    if (!gas)
      line(
        f,
        [
          [-s * r[0] * 0.288, -0.004, 0.029],
          [0, 0.024, 0.034],
          [s * r[0] * 0.265, 0.047, 0.017],
        ],
        0.007,
        c,
      );
  }
  const mouth = [
    [-1, -0.03],
    [-0.67, -0.173],
    [-0.2, -0.227],
    [0.24, -0.218],
    [0.69, -0.143],
    [0.99, -0.015],
    [0.824, -0.298],
    [0.471, -0.499],
    [0.03, -0.569],
    [-0.47, -0.494],
    [-0.826, -0.292],
  ];
  mark(h, O, r, mouth, ink, 0.006);
  if (gas || hau)
    mark(
      h,
      O,
      r,
      mouth.map(([x, y]) => [x * 0.62, -0.33 + (y + 0.25) * 0.62]),
      '#8a3556',
      0.009,
    );
  if (!gas && !hau) {
    mark(
      h,
      O,
      r,
      mouth.map(([x, y]) => [x * 0.951, -0.25 + (y + 0.25) * 0.84]),
      ivory,
      0.009,
    );
    for (const x of [-0.6, -0.31, 0, 0.32, 0.63])
      mark(
        h,
        O,
        r,
        [
          [x - 0.011, -0.221 + 0.14 * x * x],
          [x + 0.013, -0.224 + 0.14 * x * x],
          [x + 0.034, -0.533 + 0.5 * x * x],
          [x + 0.016, -0.533 + 0.5 * x * x],
        ],
        '#8f7d8d',
        0.012,
      );
  } else
    for (const s of sides)
      fang(
        h,
        [s * r[0] * 0.56, -r[1] * 0.148, r[2] * 0.829],
        [s * r[0] * 0.57, -r[1] * 0.414, r[2] * 0.836],
        r[0] * 0.079,
        ivory,
      );
  if (hau || !gas) {
    for (const s of sides) {
      const a = joint(
        g,
        'arm' + S(s),
        s * (hau ? 0.255 : 0.196),
        hau ? 0.381 : 0.393,
        hau ? 0.12 : 0.014,
      );
      if (!hau) stem(a, [0, 0, 0], [s * 0.065, -0.041, 0.056], 0.066, 0.05, c);
      // Haunter's hands float free: a broad palm and three long pointed claws
      ell(
        a,
        s * (hau ? 0.018 : 0.063),
        -0.05,
        0.063,
        hau ? 0.086 : 0.069,
        hau ? 0.062 : 0.055,
        hau ? 0.074 : 0.063,
        c,
      );
      for (let i = 0; i < 3; i++)
        fang(
          a,
          [s * (hau ? 0.019 : 0.061) + (i - 1) * (hau ? 0.048 : 0.034), -0.055, hau ? 0.1 : 0.092],
          [
            s * (hau ? 0.022 : 0.066) + (i - 1) * (hau ? 0.078 : 0.048),
            hau ? -0.1 : -0.073,
            (hau ? 0.215 : 0.162) - Math.abs(i - 1) * 0.019,
          ],
          hau ? 0.032 : 0.022,
          c,
        );
    }
  }
  if (!gas && !hau) {
    biped(g, { x: 0.113, y: 0.21, l: 0.118, w: 0.071, d: 0.108, c });
    const t = joint(g, 'tail', 0, 0.28, -0.165);
    fang(t, [0, 0, 0], [0.034, 0.019, -0.139], 0.063, c);
  }
  return { h: gas ? 0.89 : hau ? 1.31 : 1.38, gait: gas || hau ? 'hover' : 'walk' };
}
export const arcaneModels = {};
for (const [names, fn] of [
  ['abra kadabra alakazam', abra],
  ['clefairy clefable jigglypuff wigglytuff', fairy],
  ['magnemite magneton', magnet],
  ['voltorb electrode', electrode],
  ['koffing weezing', smog],
  ['ekans arbok', snake],
  ['gastly haunter gengar', ghost],
])
  for (const n of names.split(' ')) arcaneModels[n] = fn;
