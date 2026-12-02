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
function star(g, n) {
  const evo = n === 'starmie',
    c = evo ? '#8f6fc0' : '#c99a55',
    back = '#7a5cab',
    gl = '#e9bd50',
    br = '#b98a3c';
  const h = joint(g, 'head', 0, 0.542, 0);
  for (let layer = evo ? 1 : 0; layer >= 0; layer--) {
    const f = frame(h, 0, 0, layer ? -0.089 : 0, 0, 0, layer ? PI / 5 : 0),
      length = layer ? 0.398 : 0.416;
    for (let i = 0; i < 5; i++) {
      const rr = frame(f, 0, 0, 0, 0, 0, (i * TAU) / 5);
      tube(
        rr,
        [
          [0, 0.015, 0, 0.15, 0.087],
          [0, 0.112, 0, 0.137, 0.105],
          [0, 0.195, -0.003, 0.103, 0.08],
          [0, 0.285, -0.007, 0.069, 0.049],
          [0, length, -0.014, 0.006, 0.003],
        ],
        layer ? back : c,
        8,
      );
      leaf(
        rr,
        [0, 0.115, 0.09],
        [0, length * 0.936, 0.001],
        0.012,
        0.009,
        layer ? '#a18bb4' : evo ? '#b9a5c7' : '#d2b48e',
      );
      // Paired podia along each ambulacral groove on the unseen feeding side, leaving the
      // five-point outline and the jewel on the aboral side uninterrupted.
      if (!evo || layer)
        for (const s of sides) {
          for (let k = 0; k < 6; k++) {
            const y = 0.13 + k * 0.039,
              w = 0.01 * (1 - k * 0.09),
              x = s * (0.048 - 0.005 * k),
              z = -0.093 + k * 0.01;
            stem(
              rr,
              [x, y, z],
              [x + s * 0.003, y - 0.005, z - 0.01],
              w,
              w * 0.74,
              layer ? back : c,
              6,
            );
            ell(
              rr,
              x + s * 0.003,
              y - 0.005,
              z - 0.012,
              w * 1.18,
              w * 1.1,
              w * 0.44,
              layer ? back : c,
              0,
              0,
              0,
              0,
            );
          }
        }
      if (!evo && i === 2) {
        for (const [y, w, d] of [
          [0.206, 0.101, 0.076],
          [0.243, 0.086, 0.063],
        ])
          tube(
            rr,
            [
              [0, y - 0.014, -0.004, w, d],
              [0, y + 0.014, -0.004, w * 0.91, d * 0.91],
            ],
            gl,
            8,
          );
      }
    }
    ell(f, 0, 0, 0, 0.157, 0.157, 0.097, layer ? back : c);
  }
  for (let j = 0; j < (evo ? 8 : 5); j++) {
    const a = (TAU * j) / (evo ? 8 : 5);
    ell(h, Math.sin(a) * 0.104, Math.cos(a) * 0.104, 0.094, 0.047, 0.041, 0.031, br, 0, 0, -a, 0);
  }
  ell(h, 0, 0, 0.103, 0.154, 0.15, 0.054, gl);
  torus(h, 0, 0, 0.137, 0.114, 0.022, '#eac88a', 0, 0, 0, 1, evo ? 0.95 : 1, 1);
  if (evo) {
    const f = frame(h, 0, 0, 0.158, 0, 0, 0.1);
    tube(
      f,
      [
        [0, 0, -0.006, 0.105, 0.102],
        [0, 0, 0.021, 0.105, 0.102],
        [0, 0, 0.052, 0.066, 0.061],
        [0, 0, 0.056, 0.036, 0.035],
      ],
      '#e0484a',
      8,
    );
    cut(
      f,
      [
        [-0.055, 0.014],
        [-0.034, 0.043],
        [-0.005, 0.05],
        [-0.017, 0.029],
      ],
      0.055,
      0.002,
      '#ed9ea4',
    );
    ell(f, -0.025, 0.032, 0.058, 0.013, 0.008, 0.003, '#f8d0bb', 0, 0, -0.3, 0);
  } else ell(h, 0, 0, 0.155, 0.093, 0.096, 0.048, '#e0484a');
  ell(h, -0.026, 0.033, 0.199, 0.024, 0.015, 0.007, '#f6b7ab', -0.24, 0, -0.36, 0);
  return { h: evo ? 1.23 : 0.91, gait: 'hover' };
}
function fish(g, n) {
  const mag = n === 'magikarp',
    sea = n === 'seaking',
    c = mag ? '#e8663f' : sea ? '#e8703f' : '#f8f1e6',
    fin = mag ? '#f6ecc6' : sea ? '#f8f1e2' : '#f8f1e6',
    r = [mag ? 0.156 : 0.142, mag ? 0.239 : 0.179, mag ? 0.315 : 0.278];
  const h = joint(g, 'head', 0, 0.447, 0.013);
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  if (mag) {
    patch(h, O, r, 0, -0.51, 1.24, 0.62, '#f1a070');
    // rows of scales along the flanks
    for (const s of sides)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          const lon = s * (1.42 + i * 0.3 + (j % 2) * 0.15),
            lat = 0.42 - j * 0.3;
          trace(
            h,
            O,
            r,
            [
              [lon - s * 0.05, lat + 0.11],
              [lon + s * 0.07, lat],
              [lon - s * 0.05, lat - 0.11],
            ],
            0.0038,
            '#c94e30',
          );
        }
  } else {
    for (const s of sides)
      for (const [lo, la, sw, sh] of [
        [1.33, 0.29, 0.32, 0.36],
        [2.02, -0.16, 0.39, 0.28],
        [0.6, 0.51, 0.24, 0.29],
      ])
        patch(
          h,
          O,
          r,
          s * lo,
          la,
          sw,
          sh,
          sea ? '#3f3a3c' : '#ee7a45',
          s * 0.26,
          (t) => 0.94 + 0.1 * Math.cos(3 * t),
        );
  }
  for (const s of sides) {
    eye(h, O, r, s, {
      lon: 0.98,
      lat: 0.22,
      w: mag ? 0.054 : 0.039,
      h: mag ? 0.06 : 0.046,
      style: 'white',
      iris: mag ? '#66584b' : '#687b85',
    });
    const f = surf(h, O, r, s * 1.21, -0.025, 0.002);
    for (const [xx, yy] of [
      [0.014, -0.033],
      [0.032, 0.005],
    ])
      line(
        f,
        [
          [s * xx - 0.017, yy + 0.036, 0.009],
          [s * xx - 0.024, yy, 0.011],
          [s * xx - 0.008, yy - 0.028, 0.005],
        ],
        0.006,
        mag ? '#ab7059' : '#c7ac90',
      );
    const w = joint(h, 'wing' + S(s), s * r[0] * 0.91, -0.043, -0.015);
    leaf(w, [0, 0, 0], [s * 0.132, 0.015, -0.139], 0.065, 0.024, fin);
    for (let k = 0; k < 3; k++)
      line(
        w,
        [
          [s * 0.008, 0.008, 0],
          [s * 0.058, 0.022 + k * 0.01, -0.072 + k * 0.01],
          [s * (0.093 + k * 0.009), 0.025 + k * 0.006, -0.106 + k * 0.014],
        ],
        0.004,
        '#c7ae8b',
      );
    if (mag)
      tube(
        h,
        [
          [s * 0.052, -0.038, 0.272, 0.009],
          [s * 0.106, -0.069, 0.301, 0.009],
          [s * 0.151, -0.127, 0.309, 0.008],
          [s * 0.159, -0.197, 0.294, 0.004],
        ],
        '#f6e6b0',
        7,
      );
  }
  const f = frame(h, 0, -0.046, r[2] * 0.976, 0.08);
  ell(f, 0, 0, 0, 0.07, 0.062, 0.022, mag ? '#cc9b83' : '#dcaa97');
  ell(f, 0, 0, 0.019, 0.048, 0.037, 0.008, '#78595a');
  torus(f, 0, 0, 0.025, 0.05, 0.013, mag ? '#dfb397' : '#e4b9a6', 0, 0, 0, 1.14, 0.86, 1);
  if (mag) {
    const d = frame(h, 0, r[1] * 0.85, -0.051, 0, PI / 2);
    cut(
      d,
      [
        [-0.106, -0.023],
        [-0.146, 0.12],
        [-0.061, 0.078],
        [-0.032, 0.187],
        [0.016, 0.098],
        [0.101, 0.149],
        [0.088, -0.016],
      ],
      0,
      0.029,
      '#f3cf4e',
      0.006,
    );
    const u = frame(h, 0, -r[1] * 0.78, -0.059, 0, PI / 2);
    cut(
      u,
      [
        [-0.082, 0.011],
        [-0.05, -0.073],
        [-0.005, -0.041],
        [0.042, -0.122],
        [0.075, 0.021],
      ],
      0,
      0.022,
      '#f3cf4e',
      0.004,
    );
  } else {
    fang(h, [0, r[1] * 0.746, 0.161], [0, r[1] + 0.091, 0.217], 0.036, '#dac9a9');
    leaf(h, [0, 0.099, -0.04], [0, 0.197, -0.179], 0.057, 0.018, fin);
  }
  const t = joint(g, 'tail', 0, 0.448, -r[2] * 0.8);
  const ff = frame(t, 0, 0, 0, 0, PI / 2);
  cut(
    ff,
    [
      [-0.016, -0.046],
      [0.066, -0.056],
      [0.168, -0.157],
      [0.228, -0.201],
      [0.203, -0.09],
      [0.167, -0.017],
      [0.225, 0.127],
      [0.242, 0.211],
      [0.132, 0.123],
      [0.062, 0.05],
      [-0.014, 0.039],
    ],
    0,
    0.031,
    fin,
    0.007,
  );
  for (const s of sides)
    for (let j = 0; j < 3; j++)
      line(
        ff,
        [
          [0.035, s * 0.018, 0.019],
          [0.109, s * (0.036 + j * 0.011), 0.019],
          [0.178 + j * 0.006, s * (0.072 + j * 0.035), 0.017],
        ],
        0.004,
        '#bea688',
      );
  return { h: mag ? 0.89 : sea ? 1.17 : 0.82, gait: 'hover' };
}
// Gyarados: a huge sea serpent that rears up from its coils, with a gaping fanged mouth, a
// three-pointed crest, a yellow spot on each side of every segment and white fins.
function gyara(g) {
  const c = '#4a86cf',
    bel = '#f2e2ae',
    dark = '#35619f',
    fin = '#f3f5ec';
  const list = [
      [0.48, 0.1, -0.6, 0.05],
      [0.25, 0.13, -0.69, 0.1],
      [-0.04, 0.17, -0.65, 0.145],
      [-0.31, 0.2, -0.49, 0.17],
      [-0.45, 0.22, -0.22, 0.185],
      [-0.41, 0.25, 0.06, 0.195],
      [-0.23, 0.36, 0.23, 0.2],
      [-0.07, 0.6, 0.23, 0.2],
      [0.0, 0.86, 0.14, 0.2],
      [0.0, 1.12, 0.07, 0.2],
      [0.0, 1.34, 0.1, 0.21],
    ],
    // the belly lies on the ground along the coils and turns to the front where the body rears up
    facing = (k) => {
      const a = (Math.max(0, Math.min(1, (k - 4.5) / 2.5)) * PI) / 2;
      return [0, -Math.cos(a), Math.sin(a)];
    },
    unit = (v) => {
      const l = Math.hypot(...v) || 1;
      return v.map((x) => x / l);
    },
    at = (i) => list[Math.max(0, Math.min(list.length - 1, i))];
  const spine = paintedSpine(
    g,
    list,
    facing,
    (k, angle) => {
      const f = k % 1;
      if (Math.abs(angle) < 1.1) return f < 0.14 ? '#dcc88c' : bel;
      return f > 0.88 ? '#4079c2' : c;
    },
    0.05,
  );
  list.forEach(([x, y, z, r], i) => {
    if (i < 1 || i > 9) return;
    const t = unit([0, 1, 2].map((e) => at(i + 1)[e] - at(i - 1)[e])),
      f0 = facing(i),
      d = f0[0] * t[0] + f0[1] * t[1] + f0[2] * t[2],
      front = unit(f0.map((v, e) => v - t[e] * d)),
      side = [
        t[1] * front[2] - t[2] * front[1],
        t[2] * front[0] - t[0] * front[2],
        t[0] * front[1] - t[1] * front[0],
      ],
      R = r * 1.05;
    for (const s of sides) {
      const nrm = unit(side.map((v, e) => v * s - front[e] * 0.12));
      ell(
        aim(g, [x + nrm[0] * R, y + nrm[1] * R, z + nrm[2] * R], t, nrm),
        0,
        -0.004,
        0,
        r * 0.34,
        0.012,
        r * 0.3,
        '#f1d878',
      );
    }
    // four white fins stand along the back
    if (i % 2 === 0 || i === 1) return;
    const j = joint(
        g,
        'coil' + i,
        x - front[0] * R * 0.9,
        y - front[1] * R * 0.9,
        z - front[2] * R * 0.9,
      ),
      q = r * 1.25;
    cut(
      aim(
        j,
        [0, 0, 0],
        t,
        front.map((v) => -v),
      ),
      [
        [-q * 0.62, -q * 0.04],
        [-q * 0.3, q * 0.4],
        [-q * 0.02, q * 0.92],
        [q * 0.16, q * 0.5],
        [q * 0.5, q * 0.74],
        [q * 0.46, q * 0.28],
        [q * 0.8, q * 0.32],
        [q * 0.56, -q * 0.04],
      ],
      0,
      q * 0.13,
      fin,
      0.008,
    );
  });
  const t = joint(g, 'tail', 0.48, 0.1, -0.6, 0, 0.2, 0);
  for (const [y, w] of [
    [0.19, 0.09],
    [0.02, 0.11],
    [-0.13, 0.08],
  ])
    leaf(t, [-0.03, 0, 0.0], [0.27, y, 0.03], 0.02, w, fin);
  // the head is nearly all mouth: a blunt face, thick pale lips round a deep red gape, two
  // fangs above and two below, and small red eyes at its upper corners
  const h = joint(g, 'head', 0, 1.57, 0.16),
    r = skull(
      h,
      'gyarados skull',
      [0.36, 0.3, 0.34],
      (x, y, z) => [
        x * (1 + 0.08 * z),
        y * (y < 0 ? 0.85 : 1),
        z > 0.45 ? 0.45 + (z - 0.45) * 0.2 : z,
      ],
      c,
    );
  h.scale.setScalar(1.14);
  ell(h, 0, -0.235, 0.05, 0.245, 0.1, 0.19, bel);
  const m = frame(h, 0, -0.03, 0.2);
  torus(m, 0, 0, 0, 0.215, 0.05, bel, 0, 0, 0, 1.15, 1, 0.7);
  ell(m, 0, 0, -0.012, 0.25, 0.215, 0.04, '#8c3a4e');
  ell(m, 0, 0.022, 0.012, 0.175, 0.14, 0.035, '#55202f');
  ell(m, 0, -0.125, 0.03, 0.125, 0.055, 0.035, '#d9778a');
  for (const s of sides) {
    fang(m, [s * 0.152, 0.172, 0.04], [s * 0.136, -0.005, 0.1], 0.043, ivory);
    fang(m, [s * 0.132, -0.182, 0.04], [s * 0.12, -0.045, 0.09], 0.037, ivory);
    eye(h, O, r, s, {
      lon: 0.95,
      lat: 0.62,
      w: 0.05,
      h: 0.034,
      style: 'angry',
      iris: '#c9403c',
      angle: 0.3,
    });
    // a long barbel from each corner of the upper lip
    tube(
      h,
      [
        [s * 0.26, 0.05, 0.2, 0.022],
        [s * 0.38, 0.04, 0.22, 0.02],
        [s * 0.46, -0.1, 0.21, 0.016],
        [s * 0.49, -0.28, 0.18, 0.012],
        [s * 0.54, -0.44, 0.17, 0.005],
      ],
      '#ece4c8',
      9,
    );
    // the white fin at each cheek
    const cf = frame(h, s * 0.33, 0.01, -0.03, 0, s * 0.3, -s * 0.12);
    cut(
      cf,
      [
        [0, -0.07],
        [s * 0.22, -0.19],
        [s * 0.19, -0.08],
        [s * 0.33, -0.01],
        [s * 0.22, 0.035],
        [s * 0.31, 0.18],
        [s * 0.155, 0.135],
        [s * 0.18, 0.235],
        [s * 0.045, 0.145],
      ],
      0,
      0.036,
      fin,
      0.008,
    );
    // the outer points of the crest
    leaf(h, [s * 0.08, 0.24, 0.05], [s * 0.27, 0.55, -0.04], 0.07, 0.03, dark, [0, 0.02, 0]);
  }
  leaf(h, [0, 0.25, 0.08], [0, 0.7, -0.01], 0.085, 0.034, dark, [0, 0, 0.02]);
  // Middle ray of the fan, through the painted body curve to the front of the lips.
  const tailTip = [
    t.position.x + 0.27 * Math.cos(0.2) + 0.03 * Math.sin(0.2),
    0.12,
    t.position.z - 0.27 * Math.sin(0.2) + 0.03 * Math.cos(0.2),
  ];
  return { h: 2.33, gait: 'crawl', tape: spineTape(spine, h, r, tailTip, [0, -0.03, 0.235]) };
}
// Dratini and Dragonair.
function snakeDragon(g, n) {
  const air = n === 'dragonair',
    c = air ? '#5b97e2' : '#7aaeea',
    bel = '#fbfbf6',
    orb = '#3f62d8',
    k = air ? 1.2 : 1,
    pts = [
      [0.36, 0.06, -0.3, 0.012],
      [0.34, 0.05, -0.12, 0.035],
      [0.22, 0.06, 0.08, 0.055],
      [0.0, 0.065, 0.18, 0.068],
      [-0.2, 0.07, 0.1, 0.075],
      [-0.28, 0.075, -0.1, 0.078],
      [-0.16, 0.08, -0.27, 0.078],
      [0.03, 0.09, -0.26, 0.076],
      [0.12, 0.17, -0.13, 0.074],
      [0.08, 0.32 * k, -0.02, 0.07],
      [0.02, 0.5 * k, 0.04, 0.066],
      [0, 0.66 * k, 0.07, 0.064],
      [0, 0.78 * k, 0.1, 0.062],
    ];
  const spine = paintedSpine(
    g,
    pts,
    (q) => {
      const t = ease((q - 7) / 2.5);
      return [0, -1 + t, t];
    },
    (q, a) => (Math.abs(a) < 0.85 ? bel : c),
    0,
  );
  const top = pts[pts.length - 1],
    h = joint(g, 'head', 0, top[1] + 0.07, top[2] + 0.05),
    r = skull(
      h,
      air ? 'dragonair skull' : 'dratini skull',
      air ? [0.115, 0.11, 0.125] : [0.13, 0.125, 0.13],
      muzzle({ fwd: air ? 0.5 : 0.3, drop: 0.12, wide: 0.65, top: 0.2, from: 0.25, pinch: 0.25 }),
      c,
    );
  patch(h, O, r, 0, air ? -0.6 : -0.3, air ? 0.7 : 0.5, air ? 0.5 : 0.36, bel);
  eyes(h, O, r, {
    lon: 0.7,
    lat: 0.16,
    w: 0.034,
    h: 0.044,
    style: 'white',
    iris: '#6f4a9c',
    fill: 0.62,
  });
  for (const s of sides) {
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.82, 0.03, -0.04, 0, 0, -s * 0.5);
    for (const [a, len] of air
      ? [
          [0.5, 0.17],
          [0, 0.22],
          [-0.5, 0.18],
        ]
      : [
          [0.35, 0.1],
          [-0.25, 0.11],
        ])
      blade(
        e,
        [0, 0, 0],
        [s * Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.6 + len * 0.55, -len * 0.5],
        0.04,
        0.014,
        bel,
        [0, 0, 0],
        7,
      );
  }
  if (air) {
    fang(h, [0, r[1] * 0.78, 0.04], [0, r[1] + 0.11, 0.08], 0.024, bel);
    ell(g, 0, top[1] - 0.06, top[2] + 0.05, 0.05, 0.05, 0.05, orb);
    for (const [x, y, z, w] of [
      [0.355, 0.09, -0.27, 0.04],
      [0.365, 0.13, -0.36, 0.032],
    ])
      ell(g, x, y, z, w, w, w, orb);
  }
  return {
    h: air ? 1.66 : 1.04,
    gait: 'crawl',
    tape: spineTape(spine, h, r, air ? [0.365, 0.13, -0.392] : null),
  };
}
function dragonite(g) {
  const c = '#f2a84c',
    bel = '#f9e9b6',
    web = '#3aa39c',
    // the trunk: a heavy pear, widest at the belly
    rows = [
      [0, 0.24, -0.04, 0.1, 0.1],
      [0, 0.34, -0.03, 0.31, 0.28],
      [0, 0.56, 0, 0.36, 0.33],
      [0, 0.78, 0.03, 0.31, 0.275],
      [0, 0.93, 0.055, 0.225, 0.2],
      [0, 1.04, 0.08, 0.17, 0.158],
    ],
    // where the front of the trunk is, at a height and a distance from the middle
    front = (x, y) => {
      let i = 1;
      while (i < rows.length - 1 && y > rows[i][1]) i++;
      const p = rows[i - 1],
        q = rows[i],
        t = (y - p[1]) / (q[1] - p[1]),
        at = (k) => p[k] + (q[k] - p[k]) * t;
      // (a little inside the skin, so that a band is a crease and not a ridge)
      return [x, y, at(2) + at(4) * Math.sqrt(Math.max(0.04, 1 - (x / at(3)) ** 2)) - 0.0035];
    };
  loft(g, rows, c, { n: 28, belly: { col: bel, half: (t) => 1.0 - 0.25 * t } });
  // the bands across the belly
  for (const y of [0.4, 0.52, 0.64, 0.76, 0.87])
    line(
      g,
      [-0.21, -0.11, 0, 0.11, 0.21].map((x) =>
        front(x * (y > 0.8 ? 0.7 : 1), y + Math.abs(x) * 0.09),
      ),
      0.0078,
      '#dcc68e',
    );
  // the head: round, with a short broad snout drawn out of it in one piece
  const h = joint(g, 'head', 0, 1.18, 0.115),
    r = skull(
      h,
      'dragonite head',
      [0.2, 0.176, 0.185],
      (x, y, z) => {
        const f = ease(z / 0.7);
        return [x * (1 - 0.16 * f), (y - 0.3) * (1 - 0.22 * f) + 0.3 - 0.1 * f, z + 0.4 * f];
      },
      c,
    );
  // gentle dark eyes with a catchlight
  eyes(h, O, r, { lon: 0.86, lat: 0.26, w: 0.036, h: 0.05, style: 'dark', iris: '#2f3a36' });
  trace(
    h,
    O,
    r,
    [
      [-1.0, -0.22],
      [-0.7, -0.33],
      [-0.35, -0.38],
      [0, -0.39],
      [0.35, -0.38],
      [0.7, -0.33],
      [1.0, -0.22],
    ],
    0.0055,
    '#b8742f',
  );
  fang(h, [0, r[1] * 0.8, 0.0], [0, r[1] + 0.1, 0.01], 0.034, c);
  for (const s of sides) {
    const nz = surf(h, O, r, s * 0.2, 0.22, 0.001);
    ell(nz, 0, 0, 0, 0.009, 0.006, 0.004, '#b8742f', 0, 0, 0, 0);
    // thin antennae
    const e = aside(joint(h, 'ear' + S(s), s * 0.07, r[1] * 0.85, 0.0));
    tube(
      e,
      [
        [0, -0.02, 0, 0.012],
        [s * 0.01, 0.1, -0.02, 0.011],
        [s * 0.05, 0.17, -0.06, 0.01],
        [s * 0.1, 0.19, -0.1, 0.007],
      ],
      '#e09a3f',
      8,
    );
    const a = joint(g, 'arm' + S(s), s * 0.3, 0.82, 0.06, 0, 0, s * 0.12);
    tube(
      a,
      [
        [-s * 0.08, 0.03, 0, 0.035],
        [0, 0, 0, 0.094],
        [s * 0.055, -0.11, 0.035, 0.086],
        [s * 0.072, -0.22, 0.11, 0.074],
        [s * 0.06, -0.265, 0.18, 0.07],
      ],
      c,
      14,
    );
    ell(a, s * 0.058, -0.27, 0.2, 0.072, 0.066, 0.074, c);
    for (const i of [-1, 0, 1])
      fang(
        a,
        [s * 0.058 + i * 0.04, -0.285, 0.245],
        [s * 0.058 + i * 0.054, -0.325, 0.32],
        0.022,
        ivory,
      );
    const l = joint(g, 'leg' + S(s), s * 0.2, 0.33, 0.0);
    ell(l, s * 0.02, -0.02, 0.03, 0.16, 0.18, 0.19, c);
    ell(l, s * 0.035, -0.235, 0.12, 0.118, 0.07, 0.19, c);
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.035 + i * 0.066, -0.25, 0.26],
        [s * 0.035 + i * 0.08, -0.28, 0.355],
        0.032,
        ivory,
      );
    const w = joint(g, 'wing' + S(s), s * 0.16, 0.9, -0.2, -0.25, s * 0.5, s * 0.3),
      f = frame(w, 0, 0, 0, 0, 0, 0, s * 1.2, 1.2, 1.2),
      out = [
        [0, 0],
        [0.1, 0.2],
        [0.26, 0.34],
        [0.46, 0.26],
        [0.42, -0.04],
        [0.34, 0.04],
        [0.29, 0.0],
        [0.24, -0.1],
        [0.15, -0.02],
        [0.08, -0.08],
      ];
    cut(f, out, 0, 0.022, c, 0.006);
    cut(
      f,
      out.map(([x, y]) => [0.22 + (x - 0.22) * 0.84, 0.09 + (y - 0.09) * 0.84]),
      0.014,
      0.012,
      web,
      0.003,
    );
    tube(
      f,
      [
        [0, 0, 0, 0.04, 0.035],
        [0.11, 0.19, 0, 0.032, 0.03],
        [0.26, 0.33, 0, 0.022, 0.02],
        [0.45, 0.26, 0, 0.008, 0.008],
      ],
      c,
      10,
    );
  }
  const t = joint(g, 'tail', 0, 0.3, -0.2);
  loft(
    t,
    [
      [0, 0.08, 0.12, 0.17, 0.165],
      [0, -0.03, -0.1, 0.18, 0.165],
      [0.04, -0.11, -0.34, 0.145, 0.13],
      [0.12, -0.1, -0.56, 0.105, 0.098],
      [0.21, 0.0, -0.72, 0.066, 0.063],
      [0.26, 0.13, -0.79, 0.022, 0.022],
    ],
    c,
    { n: 16, belly: { col: bel, half: 0.9, at: -PI / 2 } },
  );
  return { h: 2.08 };
}
function lapras(g) {
  const c = '#5e9fdc',
    bel = '#f9eecb',
    sh = '#9aa3ad';
  loft(
    g,
    [
      [0, 0.22, -0.52, 0.03],
      [0, 0.24, -0.4, 0.14, 0.1],
      [0, 0.3, -0.15, 0.27, 0.2],
      [0, 0.32, 0.1, 0.27, 0.21],
      [0, 0.4, 0.26, 0.18, 0.18],
      [0, 0.6, 0.33, 0.115, 0.12],
      [0, 0.82, 0.34, 0.095, 0.1],
      [0, 0.98, 0.34, 0.09, 0.09],
    ],
    c,
    { n: 26, belly: { col: bel, half: (t) => (t < 0.55 ? 1.25 : 1.0), at: -PI / 2 } },
  );
  // the shell with its blunt knobs
  ell(g, 0, 0.45, -0.12, 0.26, 0.16, 0.3, '#e9e3d0');
  ell(g, 0, 0.49, -0.12, 0.245, 0.16, 0.285, sh, 0, 0, 0, 2);
  for (const [x, z, k] of [
    [0, -0.12, 1],
    [-0.13, -0.02, 0.75],
    [0.13, -0.02, 0.75],
    [-0.14, -0.22, 0.7],
    [0.14, -0.22, 0.7],
    [0, -0.31, 0.7],
    [0, 0.1, 0.65],
  ]) {
    const y =
      0.49 + 0.16 * Math.sqrt(Math.max(0.05, 1 - (x / 0.245) ** 2 - ((z + 0.12) / 0.285) ** 2));
    tube(
      g,
      [
        [x, y - 0.04, z, 0.07 * k],
        [x * 1.06, y + 0.03 * k, z, 0.062 * k],
        [x * 1.14, y + 0.1 * k, z - 0.01, 0.03 * k],
        [x * 1.17, y + 0.125 * k, z - 0.012, 0.004],
      ],
      '#b4bcc4',
      12,
    );
  }
  const h = joint(g, 'head', 0, 1.06, 0.36),
    r = skull(
      h,
      'lapras skull',
      [0.15, 0.13, 0.15],
      muzzle({ fwd: 0.5, drop: 0.12, wide: 0.7, top: 0.2, from: 0.2, pinch: 0.2 }),
      c,
    );
  patch(h, O, r, 0, -0.62, 0.9, 0.5, bel);
  eyes(h, O, r, {
    lon: 0.74,
    lat: 0.14,
    w: 0.034,
    h: 0.044,
    style: 'white',
    iris: '#4a3a52',
    fill: 0.6,
  });
  trace(
    h,
    O,
    r,
    [
      [-0.55, -0.3],
      [-0.25, -0.38],
      [0, -0.4],
      [0.25, -0.38],
      [0.55, -0.3],
    ],
    0.0045,
    '#3f77b0',
  );
  fang(h, [0, r[1] * 0.8, 0.06], [0, r[1] + 0.12, 0.1], 0.032, '#f4e6c0');
  for (const s of sides) {
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.8, 0.06, -0.05);
    swirl(e, [s * 0.03, 0.03, 0], [s, 0, 0], [0, 1, 0], 0.05, 0.012, 0.03, 0.8, c, 9);
    for (const k of sides) {
      const fl = joint(g, (k > 0 ? 'arm' : 'leg') + S(s), s * 0.2, 0.27, k * 0.17 - 0.08);
      blade(
        fl,
        [0, 0, 0],
        [s * (k > 0 ? 0.36 : 0.27), -0.16, -0.12],
        0.11,
        0.035,
        c,
        [0, -0.02, 0],
        10,
      );
    }
  }
  return { h: 1.86, gait: 'quad' };
}
// Seel and Dewgong.
function seal(g, n) {
  const dew = n === 'dewgong',
    c = dew ? '#f6f8f8' : '#f3f5f4',
    shade = '#cfd9de';
  loft(
    g,
    [
      [0, 0.1, -0.62, 0.02],
      [0, 0.11, -0.5, 0.06, 0.05],
      [0, 0.15, -0.3, 0.15, 0.13],
      [0, 0.2, -0.08, 0.2, 0.18],
      [0, 0.26, 0.1, 0.2, 0.19],
      [0, 0.4, 0.22, 0.165, 0.16],
      [0, 0.55, 0.27, 0.13, 0.13],
    ],
    c,
    { n: 22 },
  );
  const h = joint(g, 'head', 0, 0.66, 0.3),
    r = skull(
      h,
      dew ? 'dewgong skull' : 'seel skull',
      dew ? [0.15, 0.14, 0.15] : [0.175, 0.16, 0.165],
      muzzle({ fwd: dew ? 0.45 : 0.32, drop: 0.14, wide: 0.6, top: 0.15, from: 0.3, pinch: 0.25 }),
      c,
    );
  eyes(h, O, r, { lon: 0.62, lat: 0.16, w: 0.03, h: 0.04, style: 'dark', iris: '#2a2c33' });
  const tip = surf(h, O, r, 0, -0.1, 0.002);
  ell(tip, 0, 0, 0, 0.026, 0.018, 0.014, '#3a3d44');
  fang(h, [0, r[1] * 0.8, 0.03], [0, r[1] + 0.12, 0.05], 0.035, dew ? '#f6f8f8' : '#efe6c8');
  if (!dew) {
    const tg = surf(h, O, r, 0, -0.5, 0);
    ell(tg, 0, -0.02, 0, 0.03, 0.04, 0.012, '#ee8a94');
    for (const s of sides) {
      const t = surf(h, O, r, s * 0.25, -0.42, 0);
      fang(t, [0, 0.008, 0.002], [0, -0.05, 0.012], 0.014, '#fbf8ea');
    }
  }
  trace(
    h,
    O,
    r,
    [
      [-0.35, -0.4],
      [-0.16, -0.48],
      [0, -0.38],
      [0.16, -0.48],
      [0.35, -0.4],
    ],
    0.004,
    '#8f9aa2',
  );
  for (const s of sides) {
    const a = joint(g, 'arm' + S(s), s * 0.17, 0.2, 0.12);
    blade(a, [0, 0, 0], [s * 0.26, -0.12, 0.06], 0.09, 0.03, c, [0, 0.02, 0], 10);
    const t = joint(g, 'tail' + S(s), 0, 0.1, -0.6);
    blade(
      t,
      [0, 0, 0.04],
      [s * 0.2, dew ? 0.14 : 0.08, -0.16],
      dew ? 0.09 : 0.075,
      0.022,
      c,
      [0, 0, 0],
      9,
    );
  }
  if (dew)
    for (const s of sides)
      line(
        g,
        [
          [s * 0.1, 0.36, 0.01],
          [s * 0.15, 0.3, -0.12],
          [s * 0.13, 0.26, -0.26],
        ],
        0.006,
        shade,
      );
  return { h: dew ? 1.16 : 0.88, gait: 'crawl' };
}
// Shellder and Cloyster.
function clam(g, n) {
  const big = n === 'cloyster',
    c = big ? '#8f86b0' : '#a783d0',
    dk = big ? '#5f5880' : '#7a5aa6',
    h = joint(g, 'head', 0, big ? 0.5 : 0.24, 0),
    r = big ? [0.17, 0.19, 0.16] : [0.14, 0.13, 0.13];
  ell(h, ...O, ...r, big ? '#3f3a4c' : '#3a3038', 0, 0, 0, 2);
  if (big) {
    // two tall valves, left and right, open to the front; an inner pair shows inside the outer
    for (const s of sides) {
      for (const [k, col, sp] of [
        [1, c, 1],
        [0.78, '#b8b0cc', 0],
      ]) {
        const f = frame(h, s * 0.07 * k, 0, -0.06, 0, s * 0.62, (-s * PI) / 2);
        hood(f, O, [0.36 * k, 0.24 * k, 0.33 * k], (a) => -0.05, col);
        if (sp)
          for (let i = 0; i < 7; i++) {
            const a = -1.2 + i * 0.4,
              x = Math.sin(a),
              z = Math.cos(a);
            fang(
              f,
              [x * 0.3, 0.05, z * 0.28],
              [x * 0.5, 0.12 + (i % 2) * 0.04, z * 0.46],
              0.06,
              dk,
            );
          }
        if (sp)
          for (const [x, z] of [
            [0, -0.1],
            [0.14, 0.08],
            [-0.14, 0.08],
          ])
            fang(f, [x, 0.2, z], [x * 1.3, 0.36, z * 1.3], 0.055, dk);
      }
    }
    fang(h, [0, 0.14, -0.02], [0, 0.46, -0.06], 0.07, '#b8b0cc');
    for (const s of sides)
      keenEye(h, O, r, s, {
        lon: 0.5,
        lat: 0.2,
        w: 0.05,
        h: 0.03,
        sclera: '#f6f3e8',
        iris: '#2c2630',
        angle: 0.34,
      });
    trace(
      h,
      O,
      r,
      [
        [-0.5, -0.2],
        [-0.25, -0.36],
        [0, -0.4],
        [0.25, -0.36],
        [0.5, -0.2],
      ],
      0.006,
      '#d8d0e6',
    );
  } else {
    for (const s of sides) {
      const f = frame(h, 0, s * 0.03, -0.03, s > 0 ? 0 : PI, 0, 0);
      hood(f, O, [0.24, 0.13, 0.22], (a) => 0.0, c);
      for (let i = -2; i <= 2; i++)
        line(
          f,
          [
            [i * 0.05, 0.126, 0.03],
            [i * 0.085, 0.1, 0.12],
            [i * 0.1, 0.03, 0.205],
          ],
          0.006,
          dk,
        );
      line(
        f,
        Array.from({ length: 13 }, (_, i) => [
          Math.sin(-1.4 + i * 0.233) * 0.242,
          0.006,
          Math.cos(-1.4 + i * 0.233) * 0.222,
        ]),
        0.01,
        '#c9b0e6',
      );
    }
    eyes(h, O, r, {
      lon: 0.5,
      lat: 0.25,
      w: 0.04,
      h: 0.044,
      style: 'white',
      iris: '#2c2630',
      fill: 0.3,
    });
    tube(
      h,
      [
        [0, -0.03, r[2] * 0.7, 0.045, 0.02],
        [0, -0.06, r[2] + 0.06, 0.05, 0.02],
        [0, -0.1, r[2] + 0.12, 0.03, 0.014],
      ],
      '#ee6f7c',
      10,
    );
  }
  return { h: big ? 1.32 : 0.7, gait: 'hover' };
}
// Goldeen and Seaking: a goldfish with a horn and long, veil-like fins.
function goldeen(g, n) {
  const sea = n === 'seaking',
    c = sea ? '#ee6f3c' : '#fbf6ec',
    mk = sea ? '#3a3437' : '#f07a40',
    fin = '#fbf7ee',
    h = joint(g, 'head', 0, 0.42, 0.02),
    r = skull(
      h,
      'goldeen body',
      [0.15, 0.185, 0.27],
      (x, y, z) => [x * (1 - 0.25 * ease(-z)), y * (1 - 0.35 * ease(-z * 1.1)), z],
      c,
    );
  if (sea) patch(h, O, r, 0, -0.75, 1.5, 0.7, fin);
  for (const s of sides) {
    for (const [lon, lat, w, hh] of sea
      ? [
          [1.3, 0.4, 0.26, 0.3],
          [2.0, 0.1, 0.3, 0.26],
          [0.7, 0.55, 0.2, 0.24],
        ]
      : [
          [0.5, 0.75, 0.42, 0.3],
          [1.5, 0.75, 0.5, 0.28],
          [2.3, 0.2, 0.34, 0.4],
        ])
      patch(h, O, r, s * lon, lat, w, hh, mk, s * 0.3, (t) => 0.92 + 0.12 * Math.cos(3 * t));
    eye(h, O, r, s, {
      lon: 0.86,
      lat: 0.2,
      w: 0.04,
      h: 0.048,
      style: 'white',
      iris: '#3d7fa8',
      fill: 0.56,
    });
    const w = joint(h, 'wing' + S(s), s * r[0] * 0.88, -0.06, 0.02);
    for (const [a, len] of [
      [0.3, 0.2],
      [-0.15, 0.24],
      [-0.6, 0.2],
    ])
      blade(
        w,
        [0, 0, 0],
        [s * 0.1, Math.sin(a) * len, -Math.cos(a) * len],
        0.055,
        0.012,
        fin,
        [s * 0.03, 0, 0],
        8,
      );
  }
  fang(
    h,
    [0, r[1] * 0.75, r[2] * 0.6],
    [0, r[1] + 0.13, r[2] * 0.92],
    0.04,
    sea ? '#f6efdc' : '#f4ecd6',
  );
  const lip = surf(h, O, r, 0, -0.12, 0);
  ell(lip, 0, 0, 0, 0.04, 0.034, 0.02, '#f0949c');
  ell(lip, 0, 0, 0.012, 0.022, 0.016, 0.01, '#8f4a58');
  for (let i = 0; i < 4; i++)
    blade(
      h,
      [0, r[1] * (0.9 - i * 0.04), 0.05 - i * 0.08],
      [0, r[1] + 0.13 - i * 0.02, -0.06 - i * 0.1],
      0.07,
      0.012,
      fin,
      [0, 0, 0],
      8,
    );
  const t = joint(g, 'tail', 0, 0.42, -r[2] * 0.82);
  for (const [a, len, w] of [
    [0.85, 0.34, 0.1],
    [0.4, 0.42, 0.12],
    [-0.4, 0.42, 0.12],
    [-0.85, 0.34, 0.1],
  ]) {
    blade(
      t,
      [0, 0, 0.02],
      [0, Math.sin(a) * len, -Math.cos(a) * len - 0.05],
      w,
      0.014,
      fin,
      [0.03, 0, 0],
      9,
    );
    if (!sea)
      blade(
        t,
        [0, Math.sin(a) * len * 0.62, -Math.cos(a) * len * 0.62 - 0.03],
        [0, Math.sin(a) * len * 1.02, -Math.cos(a) * len * 1.02 - 0.05],
        w * 0.62,
        0.018,
        mk,
        [0, 0, 0],
        8,
      );
  }
  return { h: sea ? 1.17 : 0.82, gait: 'hover' };
}
export const tideModels = {};
for (const [names, fn] of [
  ['staryu starmie', star],
  ['magikarp', fish],
  ['goldeen seaking', goldeen],
  ['gyarados', gyara],
  ['dratini dragonair', snakeDragon],
  ['dragonite', dragonite],
  ['lapras', lapras],
  ['seel dewgong', seal],
  ['shellder cloyster', clam],
])
  for (const n of names.split(' ')) tideModels[n] = fn;
