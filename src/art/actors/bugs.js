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
  compoundEye,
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
} from './kit.js';
// The wing outlines and all the enclosed windows are drawn here, not textures.
function butterflyWing(g, s, moth) {
  const w = joint(g, 'wing' + S(s), s * 0.076, 0.571, -0.038, 0.06, s * 0.12, s * 0.025);
  const f = frame(w, 0, 0, 0, 0, 0, 0, s, 1, 1),
    edge = moth ? '#9a7fb8' : '#37323f',
    base = moth ? '#c3a8dc' : '#f7f7f7',
    hi = moth ? '#d9c6ea' : '#ffffff';
  const upper = moth
    ? [
        [0, 0],
        [0.062, 0.16],
        [0.21, 0.337],
        [0.474, 0.474],
        [0.442, 0.345],
        [0.389, 0.211],
        [0.305, 0.128],
        [0.182, 0.059],
        [0.051, 0.003],
      ]
    : [
        [0, 0],
        [0.024, 0.146],
        [0.087, 0.317],
        [0.186, 0.465],
        [0.329, 0.549],
        [0.439, 0.568],
        [0.48, 0.531],
        [0.497, 0.462],
        [0.473, 0.359],
        [0.419, 0.256],
        [0.337, 0.169],
        [0.224, 0.091],
        [0.091, 0.033],
      ];
  const lower = [
    [0.012, 0.014],
    [0.151, 0.097],
    [0.304, 0.139],
    [0.417, 0.113],
    [0.431, 0.043],
    [0.408, -0.049],
    [0.348, -0.137],
    [0.25, -0.206],
    [0.161, -0.237],
    [0.09, -0.21],
    [0.042, -0.133],
  ];
  // a thin membrane with a dark rim: the pale window stands a hair proud of the rim on both faces
  const up = rounded(upper, 3),
    lo = rounded(lower, 3),
    pane = (out, z, anchor, amount) =>
      cut(
        f,
        out.map(([x, y]) => [
          anchor[0] + (x - anchor[0]) * amount,
          anchor[1] + (y - anchor[1]) * amount,
        ]),
        z,
        0.022,
        base,
        0.001,
      );
  cut(f, lo, -0.012, 0.012, edge, 0.004);
  cut(f, up, 0.012, 0.012, edge, 0.004);
  pane(up, 0.012, [0.248, 0.283], 0.95);
  pane(lo, -0.012, [0.227, -0.048], 0.94);
  if (!moth) {
    const paths = [
      [
        [0.062, 0.091],
        [0.165, 0.231],
        [0.209, 0.399],
        [0.25, 0.502],
      ],
      [
        [0.088, 0.108],
        [0.262, 0.221],
        [0.368, 0.352],
        [0.446, 0.461],
      ],
      [
        [0.094, 0.105],
        [0.261, 0.157],
        [0.405, 0.25],
      ],
      [
        [0.185, 0.303],
        [0.273, 0.333],
        [0.368, 0.354],
      ],
      [
        [0.21, 0.4],
        [0.312, 0.434],
        [0.421, 0.505],
      ],
      [
        [0.087, -0.015],
        [0.224, -0.022],
        [0.358, 0.064],
      ],
      [
        [0.099, -0.042],
        [0.192, -0.106],
        [0.257, -0.177],
      ],
      [
        [0.193, -0.107],
        [0.297, -0.074],
        [0.378, -0.038],
      ],
    ];
    paths.forEach((q, i) => {
      const z = i < 5 ? 0.012 : -0.012;
      for (const dz of [z + 0.0125, z - 0.0125])
        line(
          f,
          q.map(([x, y]) => [x, y, dz]),
          0.005,
          edge,
        );
    });
    for (const [x, y, r] of [
      [0.366, 0.447, 0.029],
      [0.42, 0.395, 0.02],
      [0.321, 0.459, 0.018],
    ])
      ell(f, x, y, 0.024, r * 0.61, r, 0.004, hi, -0.12, 0, -0.55, 0);
  } else
    for (let i = 0; i < 4; i++)
      line(
        f,
        [
          [0.044, 0.034, 0.0245],
          [0.142 + i * 0.035, 0.085 + i * 0.012, 0.0245],
          [0.276 + i * 0.046, 0.139 + i * 0.079, 0.0245],
        ],
        0.006,
        edge,
      );
}
function butterfly(g, n) {
  const moth = n === 'venomoth',
    c = moth ? '#b79ad0' : '#6b66ae',
    r = moth ? [0.147, 0.13, 0.124] : [0.153, 0.147, 0.135];
  ell(g, 0, 0.442, -0.024, 0.119, 0.204, 0.1, c, -0.09);
  if (moth) {
    // a pale thorax over an abdomen ringed with dark zigzags
    const o = [0, 0.442, -0.024],
      br = [0.119, 0.204, 0.1];
    patch(g, o, br, 0, 0.12, 0.9, 0.6, '#e6d7ea');
    for (const lat of [-0.52, -0.78, -1.02])
      trace(
        g,
        o,
        br,
        [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((lon, i) => [lon, lat + (i % 2 ? 0.07 : -0.05)]),
        0.0045,
        '#7d62a0',
      );
  }
  const h = joint(g, 'head', 0, 0.662, 0.025);
  ell(h, ...O, ...r, c);
  for (const s of sides) {
    butterflyWing(g, s, moth);
    const f = surf(h, O, r, s * 0.84, 0.051);
    compoundEye(f, 0.063, 0.083, 0.039, moth ? '#a4b7d3' : '#b53c47');
    tube(
      aside(h),
      [
        [s * 0.049, 0.115, 0, 0.014],
        [s * 0.081, 0.195, -0.003, 0.013],
        [s * 0.119, 0.247, -0.015, 0.01],
        [s * 0.139, 0.255, -0.029, 0.013],
      ],
      moth ? '#c9b3dc' : '#37323f',
      7,
    );
    if (!moth) {
      // a pale blue snout over two small fangs, pale blue hands and feet
      ell(h, s * 0.032, -0.095, 0.099, 0.038, 0.036, 0.035, '#a9d8f0');
      fang(h, [s * 0.022, -0.118, 0.112], [s * 0.026, -0.152, 0.118], 0.009, ivory);
      foot(g, s * 0.064, 0.256, 0.011, 0.038, 0.031, 0.084, '#a9d8f0');
      ell(g, s * 0.112, 0.418, 0.14, 0.024, 0.026, 0.03, '#a9d8f0');
    }
    for (let i = 0; i < (moth ? 2 : 1); i++)
      tube(
        g,
        [
          [s * 0.068, 0.509 - i * 0.055, 0.028, 0.021],
          [s * 0.126, 0.461 - i * 0.047, 0.074, moth ? 0.015 : 0.018],
          [s * 0.118, 0.431 - i * 0.047, 0.133, moth ? 0.01 : 0.016],
        ],
        c,
        8,
      );
  }
  if (moth)
    for (let i = -1; i < 2; i++)
      fang(
        h,
        [i * 0.05, 0.093, -0.021],
        [i * 0.081, 0.256 + (i % 2 === 0 ? 0.052 : 0), -0.037],
        0.026,
        c,
      );
  return { h: moth ? 1.27 : 1.11, gait: 'hover' };
}
function bee(g) {
  const c = '#f2c53c',
    blk = '#34302f',
    drill = '#f1eee2';
  // thorax, then the striped abdomen slung beneath and behind
  ell(g, 0, 0.66, 0, 0.14, 0.14, 0.13, c, 0, 0, 0, 2);
  const ab = joint(g, 'tail', 0, 0.56, -0.07, -0.65),
    A = [0, -0.2, 0],
    ar = [0.16, 0.26, 0.16];
  ell(ab, ...A, ...ar, c, 0, 0, 0, 2);
  for (const lat of [0.25, -0.35])
    pipe(
      ab,
      [0.14, 0.05, -0.05, -0.14].map((d) => [
        0,
        A[1] + ar[1] * Math.sin(lat + d),
        0,
        ar[0] * Math.cos(lat + d) * 1.014,
        ar[2] * Math.cos(lat + d) * 1.014,
      ]),
      blk,
      24,
    );
  fang(ab, [0, -0.42, 0], [0, -0.66, 0], 0.06, drill);
  const h = joint(g, 'head', 0, 0.86, 0.04),
    r = [0.155, 0.15, 0.145];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  for (const s of sides) {
    const e = surf(h, O, r, s * 0.66, 0.12, 0.001);
    compoundEye(frame(e, 0, 0, 0, 0, 0, s * 0.25), 0.07, 0.085, 0.032, '#a8383e');
    tube(
      aside(h),
      [
        [s * 0.06, 0.12, 0.02, 0.014],
        [s * 0.09, 0.22, 0.04, 0.012],
        [s * 0.13, 0.26, 0.08, 0.01],
        [s * 0.15, 0.24, 0.12, 0.006],
      ],
      blk,
      8,
    );
    const a = joint(g, 'arm' + S(s), s * 0.11, 0.7, 0.04, 0, 0, s * 0.2);
    tube(
      a,
      [
        [0, 0, 0, 0.03],
        [s * 0.12, -0.03, 0.06, 0.026],
        [s * 0.17, -0.1, 0.12, 0.03],
      ],
      blk,
      10,
    );
    tube(
      a,
      [
        [s * 0.16, -0.085, 0.11, 0.03],
        [s * 0.18, -0.12, 0.16, 0.085],
        [s * 0.2, -0.19, 0.26, 0.08],
        [s * 0.22, -0.27, 0.37, 0.045],
        [s * 0.235, -0.35, 0.48, 0.004],
      ],
      drill,
      14,
    );
    for (let k = 0; k < 2; k++) {
      const l = joint(g, (k ? 'legB' : 'legF') + S(s), s * 0.1, 0.58, -0.02 - k * 0.07);
      tube(
        l,
        [
          [0, 0, 0, 0.022],
          [s * 0.08, -0.1, 0.0, 0.02],
          [s * 0.07, -0.19, 0.04, 0.016],
          [s * 0.1, -0.23, 0.07, 0.008],
        ],
        blk,
        8,
      );
    }
    const w = joint(g, 'wing' + S(s), s * 0.09, 0.74, -0.07, 0, s * 0.3, s * 0.3);
    for (const [a2, len] of [
      [0.75, 0.42],
      [0.15, 0.3],
    ])
      blade(
        w,
        [0, 0, 0],
        [s * Math.cos(a2) * len, Math.sin(a2) * len, -0.1],
        0.08,
        0.01,
        '#eef3f4',
        [0, 0, 0],
        9,
      );
  }
  return { h: 1.2, gait: 'hover' };
}
function venom(g) {
  const c = '#8d72b8',
    r = [0.246, 0.266, 0.235];
  const h = joint(g, 'head', 0, 0.389, 0);
  ell(h, ...O, ...r, c);
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4,
      y = -0.64 + (i % 7) * 0.21,
      k = Math.sqrt(1 - y * y),
      x = Math.sin(a) * k,
      z = Math.cos(a) * k;
    if (z > 0.48 || y < -0.58) continue;
    leaf(
      h,
      [x * 0.189, y * 0.214, z * 0.18],
      [x * 0.283, y * 0.306 + 0.015, z * 0.265],
      0.049,
      0.042,
      c,
    );
  }
  for (const s of sides) {
    const f = surf(h, O, r, s * 0.7, 0.18);
    compoundEye(f, 0.089, 0.104, 0.047, '#ba3942');
    tube(
      aside(h),
      [
        [s * 0.047, 0.229, -0.024, 0.016],
        [s * 0.082, 0.33, -0.039, 0.014],
        [s * 0.108, 0.389, -0.061, 0.009],
      ],
      '#ddd4cc',
      8,
    );
    fang(h, [s * 0.055, -0.073, 0.209], [s * 0.053, -0.138, 0.226], 0.019, ivory);
    // it walks on two flat feet
    foot(
      joint(g, 'leg' + S(s), s * 0.099, 0.16, 0.03),
      0,
      -0.031,
      0.019,
      0.068,
      0.058,
      0.108,
      '#d9b48a',
    );
    // a pair of stubby two-fingered hands peeks out of the fur
    const a = joint(g, 'arm' + S(s), s * 0.2, 0.33, 0.12);
    tube(
      a,
      [
        [-s * 0.03, 0.01, -0.03, 0.03],
        [s * 0.012, -0.012, 0.03, 0.036],
        [s * 0.022, -0.04, 0.078, 0.03],
      ],
      c,
      10,
    );
    for (const i of [-1, 1])
      fang(
        a,
        [s * 0.022 + i * 0.012, -0.045, 0.085],
        [s * 0.026 + i * 0.022, -0.075, 0.125],
        0.016,
        c,
      );
  }
  return { h: 0.96 };
}
export function mushroom(g, x, y, z, r, c = '#e0533f') {
  stem(g, [x, y, z], [x, y + r * 0.66, z], r * 0.205, r * 0.25, '#e8ce9c');
  ell(g, x, y + r * 0.64, z, r, r * 0.24, r * 0.91, '#edcba1');
  ell(g, x, y + r * 0.76, z, r * 0.985, r * 0.44, r * 0.92, c);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      rr = i === 0 ? 0.1 : 0.58;
    const f = surf(g, [x, y + r * 0.76, z], [r * 0.985, r * 0.44, r * 0.92], a, Math.acos(rr));
    ell(f, 0, 0, 0, r * (i % 2 ? 0.15 : 0.18), r * 0.099, r * 0.024, '#f6d76a', 0, 0, i * 0.3, 0);
  }
}
function paras(g, n) {
  const big = n === 'parasect',
    c = big ? '#e8823f' : '#f0913f';
  ell(g, 0, 0.303, -0.066, 0.233, 0.173, 0.289, c);
  const h = joint(g, 'head', 0, 0.331, 0.151),
    r = [0.194, 0.136, 0.171];
  ell(h, ...O, ...r, c);
  for (const s of sides) {
    // Paras stares with round white eyes and small pupils; Parasect's are blank
    const f = surf(h, O, r, s * 0.68, 0.33);
    cornea(f, 0.045, 0.051, '#42352d', c, 0.023, {
      sclera: big ? '#f4eedf' : ivory,
      irisRadius: 0.35,
      blank: big,
    });
    // two pairs of walking legs behind the claws, each with a knee and a pointed foot
    for (let i = 0; i < 2; i++) {
      const z = 0.02 - i * 0.15,
        hip = [s * 0.13, 0.29, z];
      tube(
        joint(g, (i ? 'legB' : 'legF') + S(s), ...hip),
        [
          [0, 0, 0, 0.046],
          [s * (0.11 + i * 0.014), -0.03, -0.01, 0.036],
          [s * (0.155 + i * 0.017), -0.12, -0.02, 0.024],
          [s * (0.17 + i * 0.017), -0.25, -0.025, 0.006],
        ],
        c,
        9,
      );
    }
    const a = joint(g, 'arm' + S(s), s * 0.142, 0.295, 0.161, 0, 0, s * 0.18);
    tube(
      a,
      [
        [0, 0, 0, 0.033],
        [s * 0.071, -0.03, 0.107, 0.049],
        [s * 0.091, -0.004, 0.177, 0.067],
      ],
      c,
      10,
    );
    for (const k of sides)
      fang(
        a,
        [s * 0.091 + k * 0.028, -0.003, 0.169],
        [s * 0.091 + k * 0.05, 0.037, 0.259 + (k === s ? 0.022 : 0)],
        0.037,
        c,
      );
  }
  if (big) mushroom(g, 0, 0.382, -0.071, 0.364, '#d9503f');
  else {
    mushroom(g, -0.105, 0.407, -0.09, 0.122);
    mushroom(g, 0.114, 0.409, -0.019, 0.097);
  }
  return { h: big ? 1.03 : 0.66, gait: 'crawl' };
}
// The elastic intersegmental membrane forms a narrow collar; the sclerotized front of the
// next ring overlaps it. The pigment and the pair of spiracles stay on each actual segment.
function instar(g, segments, color, edge) {
  for (let i = 1; i < segments.length; i++) {
    const [y, z, r] = segments[i],
      [py, pz, pr] = segments[i - 1],
      a = [0, py + (y - py) * 0.49, pz + (z - pz) * 0.49],
      w = Math.min(r, pr) * 0.88;
    pipe(
      g,
      [
        [0, a[1] - 0.004, a[2] - 0.012, w * 0.94, w * 0.85],
        [...a, w, w * 0.9],
        [0, a[1] + 0.004, a[2] + 0.008, w * 0.98, w * 0.88],
      ],
      edge,
      14,
    );
    for (const s of sides) {
      const x = s * r * 0.91;
      ell(g, x, y - 0.009, z + 0.004, r * 0.048, r * 0.088, r * 0.062, color, 0, 0, 0, 0);
      ell(
        g,
        x + s * r * 0.035,
        y - 0.01,
        z + 0.006,
        r * 0.017,
        r * 0.047,
        r * 0.027,
        edge,
        0,
        0,
        0,
        0,
      );
    }
  }
}
function caterpie(g) {
  const c = '#6fc350',
    yel = '#f5e276',
    seg = [
      [0.1, -0.44, 0.07],
      [0.105, -0.33, 0.1],
      [0.125, -0.2, 0.118],
      [0.17, -0.06, 0.132],
      [0.27, 0.06, 0.14],
    ];
  instar(g, seg, '#b6c65a', '#5f9149');
  seg.forEach(([y, z, r], i) => {
    const o = [0, y, z],
      rr = [r, r, r * 1.06];
    ell(g, ...o, ...rr, c);
    ell(g, 0, y - r * 0.34, z + 0.005, r * 0.86, r * 0.76, r * 0.98, yel);
    for (const s of sides) {
      patch(g, o, rr, s * 1.5, 0.22, 0.46, 0.46, yel);
      patch(g, o, rr, s * 1.5, 0.22, 0.25, 0.25, c, 0, null, 0.01);
      if (i) {
        const l = joint(g, (i % 2 ? 'legB' : 'legF') + S(s), s * r * 0.55, y - r * 0.8, z);
        ell(l, 0, 0, 0, r * 0.3, r * 0.3, r * 0.36, '#f3e6ad');
      }
    }
  });
  const t = joint(g, 'tail', 0, 0.11, -0.48);
  fang(t, [0, 0, 0.02], [0, 0.07, -0.13], 0.05, yel);
  const h = joint(g, 'head', 0, 0.5, 0.16),
    r = [0.205, 0.2, 0.19];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  for (const s of sides) {
    patch(h, O, r, s * 0.82, 0.14, 0.4, 0.5, yel);
    eye(h, O, r, s, { lon: 0.82, lat: 0.14, w: 0.05, h: 0.074, style: 'dark', iris: '#201c1e' });
  }
  ell(h, 0, -0.085, r[2] * 0.86, 0.075, 0.05, 0.06, '#8fd46a');
  trace(
    h,
    [0, -0.085, r[2] * 0.86],
    [0.075, 0.05, 0.06],
    [
      [-0.5, -0.1],
      [0, -0.3],
      [0.5, -0.1],
    ],
    0.004,
    '#3f7f2f',
  );
  // the red feeler is an antenna: it stands aside from the stature
  const a = aside(joint(h, 'crest', 0, r[1] * 0.86, 0.06));
  for (const s of sides)
    tube(
      a,
      [
        [0, -0.02, 0, 0.03],
        [s * 0.035, 0.05, 0, 0.032],
        [s * 0.09, 0.13, -0.012, 0.027],
        [s * 0.115, 0.17, -0.025, 0.012],
      ],
      '#e4533f',
      10,
    );
  return {
    h: 0.76,
    gait: 'crawl',
    tape: spineTape(
      seg.map(([y, z]) => [0, y, z]),
      h,
      r,
      [0, 0.18, -0.61],
      [0, -0.085, r[2] * 0.86 + 0.06],
    ),
  };
}
function metapod(g) {
  const c = '#84c552',
    dk = '#5c9f3e',
    j = joint(g, 'head', 0, 0, 0);
  // a leaning crescent: pointed at both ends, fattest at the hooded "face"
  loft(
    j,
    [
      [0, 0.0, 0.03, 0.01],
      [0, 0.11, 0.035, 0.115, 0.105],
      [0, 0.29, 0.045, 0.165, 0.155],
      [0, 0.48, 0.035, 0.178, 0.165],
      [0, 0.63, -0.01, 0.148, 0.14],
      [0, 0.77, -0.075, 0.098, 0.09],
      [0, 0.875, -0.145, 0.045, 0.04],
      [0, 0.93, -0.19, 0.004, 0.004],
    ],
    c,
    { n: 24 },
  );
  // the hood: a blunt wedge that juts over the lower shell and ends in the pointed "nose"
  tube(
    j,
    [
      [0, 0.66, 0.02, 0.1, 0.06],
      [0, 0.56, 0.12, 0.13, 0.085],
      [0, 0.44, 0.19, 0.09, 0.06],
      [0, 0.37, 0.225, 0.01, 0.01],
    ],
    c,
    16,
  );
  for (const s of sides) {
    const e = frame(j, s * 0.1, 0.575, 0.142, -0.25, s * 0.5, s * 0.16);
    cornea(e, 0.055, 0.036, '#303129', c, 0.018, { sclera: '#f6f3e0', irisRadius: 0.4 });
    line(
      e,
      [
        [-0.06, 0.014, 0.012],
        [0, 0.026, 0.018],
        [0.06, 0.014, 0.012],
      ],
      0.011,
      dk,
    );
  }
  // seams of the lower shell
  for (const [y, z, w] of [
    [0.3, 0.2, 0.14],
    [0.2, 0.185, 0.125],
    [0.1, 0.14, 0.09],
  ])
    line(
      j,
      [
        [-w, y + 0.03, z - 0.07],
        [-w * 0.5, y, z - 0.012],
        [0, y - 0.012, z + 0.004],
        [w * 0.5, y, z - 0.012],
        [w, y + 0.03, z - 0.07],
      ],
      0.006,
      dk,
    );
  return { h: 0.82, gait: 'still' };
}
function scyther(g) {
  const c = '#74b656',
    cr = '#eeeac4',
    steel = '#e9ecd9';
  loft(
    g,
    [
      [0, 0.52, -0.06, 0.07],
      [0, 0.6, -0.03, 0.12, 0.11],
      [0, 0.78, 0.02, 0.155, 0.13],
      [0, 0.94, 0.06, 0.15, 0.12],
      [0, 1.04, 0.09, 0.09, 0.085],
      [0, 1.1, 0.11, 0.055, 0.055],
    ],
    c,
    { n: 20, belly: { col: cr, half: 0.55 } },
  );
  // the segmented abdomen carried behind
  const ab = [
    [0, 0.62, -0.06, 0.09],
    [0, 0.6, -0.2, 0.125, 0.115],
    [0, 0.54, -0.36, 0.12, 0.11],
    [0, 0.47, -0.52, 0.09, 0.085],
    [0, 0.42, -0.64, 0.045, 0.045],
    [0, 0.4, -0.7, 0.004, 0.004],
  ];
  loft(g, ab, c, { n: 18 });
  for (const [y, z, w] of [
    [0.575, -0.28, 0.126],
    [0.505, -0.44, 0.108],
  ])
    pipe(
      g,
      [
        [0, y + 0.006, z + 0.014, w, w * 0.92],
        [0, y - 0.006, z - 0.014, w, w * 0.92],
      ],
      cr,
      18,
    );
  const h = joint(g, 'head', 0, 1.17, 0.14),
    r = skull(
      h,
      'scyther skull',
      [0.125, 0.115, 0.13],
      muzzle({ fwd: 0.7, drop: 0.16, wide: 0.6, top: 0.2, from: 0.2, pinch: 0.4 }),
      c,
    );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.72,
      lat: 0.2,
      w: 0.036,
      h: 0.024,
      sclera: '#f6f3e6',
      iris: '#2c2a2c',
      angle: 0.34,
    });
    tube(
      h,
      [
        [s * 0.07, 0.04, -0.06, 0.05, 0.04],
        [s * 0.11, 0.1, -0.16, 0.04, 0.03],
        [s * 0.15, 0.16, -0.28, 0.004, 0.004],
      ],
      c,
      10,
    );
    const l = joint(g, 'leg' + S(s), s * 0.12, 0.56, -0.03);
    tube(
      l,
      [
        [-s * 0.03, 0.05, 0, 0.03],
        [0, 0, 0, 0.085],
        [s * 0.035, -0.14, 0.07, 0.078],
        [s * 0.05, -0.27, 0.12, 0.05],
      ],
      c,
      14,
    );
    ell(l, s * 0.05, -0.27, 0.12, 0.052, 0.052, 0.052, cr);
    tube(
      l,
      [
        [s * 0.05, -0.27, 0.12, 0.045],
        [s * 0.055, -0.4, 0.03, 0.034],
        [s * 0.06, -0.5, -0.02, 0.032],
      ],
      c,
      10,
    );
    for (const k of sides)
      fang(l, [s * 0.06 + k * 0.02, -0.505, -0.01], [s * 0.06 + k * 0.06, -0.55, 0.15], 0.03, cr);
    fang(l, [s * 0.06, -0.505, -0.02], [s * 0.06, -0.55, -0.12], 0.024, cr);
    const a = joint(g, 'arm' + S(s), s * 0.16, 0.96, 0.06, 0, 0, -s * 0.2);
    ell(a, 0, 0, 0, 0.06, 0.06, 0.058, c);
    tube(
      a,
      [
        [0, 0, 0, 0.045],
        [s * 0.1, -0.08, 0.02, 0.042],
        [s * 0.15, -0.18, 0.08, 0.04],
      ],
      c,
      12,
    );
    ell(a, s * 0.15, -0.18, 0.08, 0.046, 0.046, 0.046, cr);
    const f = frame(a, s * 0.15, -0.18, 0.08, -s * 0.4, -PI / 2, 0.5, 1.5, 1.5, 1.5),
      bl = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        an = 2.6 - t * 2.7,
        w = 0.06 * (1 - t ** 1.7) + 0.002;
      bl.push([0.2 + (0.21 + w) * Math.cos(an), -0.09 + (0.21 + w) * Math.sin(an)]);
      bl.unshift([0.2 + (0.21 - w) * Math.cos(an), -0.09 + (0.21 - w) * Math.sin(an)]);
    }
    cut(f, bl, 0, 0.016, steel, 0.006);
    const w = joint(g, 'wing' + S(s), s * 0.07, 0.95, -0.07, 0, s * 0.3, s * 0.3);
    for (const [a2, len] of [
      [0.55, 0.5],
      [0.1, 0.4],
    ])
      blade(
        w,
        [0, 0, 0],
        [s * Math.cos(a2) * len, Math.sin(a2) * len, -0.22],
        0.085,
        0.012,
        '#f3eed2',
        [0, 0, 0],
        9,
      );
  }
  const top = joint(h, 'crest', 0, r[1] * 0.7, -0.02);
  blade(top, [0, -0.02, 0.02], [0, 0.16, -0.2], 0.04, 0.03, c, [0, 0, 0], 7);
  trace(
    h,
    O,
    r,
    [
      [-0.6, -0.3],
      [-0.3, -0.38],
      [0, -0.4],
      [0.3, -0.38],
      [0.6, -0.3],
    ],
    0.005,
    '#4f8f3a',
  );
  return { h: 1.55, gait: 'fly' };
}
function pinsir(g) {
  const c = '#a98b6c',
    dk = '#7f6650',
    horn = '#ece6d6',
    B = [0, 0.62, 0],
    br = [0.26, 0.36, 0.2];
  br.shape = (x, y, z) => [x * (1 + 0.12 * y), y, z];
  sculpt(g, 'pinsir body', br.shape, ...B, ...br, c);
  for (const lat of [0.25, -0.1, -0.45])
    trace(
      g,
      B,
      br,
      [
        [-1.2, lat + 0.06],
        [-0.6, lat],
        [0, lat - 0.03],
        [0.6, lat],
        [1.2, lat + 0.06],
      ],
      0.006,
      dk,
    );
  const h = joint(g, 'head', 0, 0.86, 0.02);
  // the mouth: a tall slot of interlocking teeth
  const mo = frame(h, 0, -0.07, 0.18);
  ell(mo, 0, 0, 0, 0.06, 0.12, 0.03, '#2e2628');
  for (let i = 0; i < 5; i++)
    for (const s of sides)
      fang(
        mo,
        [s * 0.058, 0.085 - i * 0.042 - (s > 0 ? 0.02 : 0), 0.02],
        [-s * 0.012, 0.085 - i * 0.042 - (s > 0 ? 0.02 : 0), 0.034],
        0.014,
        ivory,
      );
  for (const s of sides) {
    const e = frame(h, s * 0.105, 0.065, 0.175, 0, s * 0.3, s * 0.3);
    cornea(e, 0.038, 0.024, '#3e332e', c, 0.014, { sclera: ivory, irisRadius: 0.43 });
    const p = joint(h, 'ear' + S(s), s * 0.11, 0.2, 0.0);
    tube(
      p,
      [
        [0, -0.06, 0, 0.06, 0.05],
        [s * 0.05, 0.08, 0, 0.062, 0.05],
        [s * 0.09, 0.26, -0.01, 0.055, 0.045],
        [s * 0.06, 0.42, -0.02, 0.042, 0.036],
        [-s * 0.03, 0.52, -0.02, 0.02, 0.018],
        [-s * 0.08, 0.54, -0.02, 0.003, 0.003],
      ],
      horn,
      14,
    );
    for (let i = 0; i < 4; i++)
      fang(
        p,
        [s * (0.04 + 0.014 * i), 0.1 + i * 0.09, 0],
        [-s * 0.03, 0.13 + i * 0.09, 0.01],
        0.022,
        horn,
      );
    const a = joint(g, 'arm' + S(s), s * 0.25, 0.72, 0.03, 0, 0, s * 0.3);
    tube(
      a,
      [
        [-s * 0.06, 0.02, 0, 0.03],
        [0, 0, 0, 0.055],
        [s * 0.07, -0.1, 0.03, 0.05],
        [s * 0.09, -0.2, 0.09, 0.045],
      ],
      c,
      12,
    );
    for (const i of [-1, 0, 1])
      fang(
        a,
        [s * 0.09 + i * 0.025, -0.21, 0.11],
        [s * 0.09 + i * 0.036, -0.25, 0.17],
        0.016,
        ivory,
      );
    const l = joint(g, 'leg' + S(s), s * 0.13, 0.32, 0.0);
    tube(
      l,
      [
        [0, 0.06, 0, 0.03],
        [0, 0, 0, 0.085],
        [s * 0.01, -0.12, 0.01, 0.07],
        [s * 0.012, -0.24, 0.02, 0.06],
      ],
      c,
      14,
    );
    ell(l, s * 0.014, -0.275, 0.06, 0.075, 0.045, 0.12, c);
    for (const i of [-1, 0, 1])
      fang(
        l,
        [s * 0.014 + i * 0.04, -0.285, 0.15],
        [s * 0.014 + i * 0.05, -0.305, 0.21],
        0.02,
        ivory,
      );
  }
  return { h: 1.5 };
}
function weedle(g) {
  const c = '#e2ae4a',
    pinkc = '#ee8a94',
    seg = [
      [0.1, -0.5, 0.06],
      [0.1, -0.41, 0.078],
      [0.105, -0.31, 0.09],
      [0.115, -0.2, 0.1],
      [0.135, -0.09, 0.108],
      [0.19, 0.01, 0.112],
      [0.29, 0.08, 0.115],
    ];
  instar(g, seg, '#d6ab66', '#a68149');
  seg.forEach(([y, z, r], i) => {
    ell(g, 0, y, z, r, r, r * 1.08, c);
    for (const s of sides) {
      const l = joint(g, (i % 2 ? 'legB' : 'legF') + S(s), s * r * 0.6, y - r * 0.78, z);
      ell(l, 0, 0, 0, r * 0.34, r * 0.3, r * 0.38, pinkc);
    }
  });
  const t = joint(g, 'tail', 0, 0.11, -0.54);
  fang(t, [0, 0, 0.03], [0, 0.1, -0.13], 0.045, '#f6f1e0');
  const h = joint(g, 'head', 0, 0.45, 0.17),
    r = [0.165, 0.16, 0.155];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  ell(h, 0, -0.03, r[2] * 0.92, 0.085, 0.075, 0.075, '#ee5f74');
  eyes(h, O, r, { lon: 0.72, lat: 0.16, w: 0.022, h: 0.03, style: 'dark', iris: '#201c1e' });
  fang(h, [0, r[1] * 0.8, 0.0], [0, r[1] + 0.2, -0.02], 0.046, '#f6f1e0');
  return {
    h: 0.65,
    gait: 'crawl',
    tape: spineTape(
      seg.map(([y, z]) => [0, y, z]),
      h,
      r,
      [0, 0.21, -0.67],
      [0, -0.03, r[2] * 0.92 + 0.075],
    ),
  };
}
function kakuna(g) {
  const c = '#ecc23a',
    dk = '#c0932a',
    j = joint(g, 'head', 0, 0, 0);
  loft(
    j,
    [
      [0, 0.0, 0, 0.01],
      [0, 0.1, 0, 0.1, 0.09],
      [0, 0.26, 0, 0.15, 0.13],
      [0, 0.42, 0, 0.16, 0.14],
      [0, 0.53, 0, 0.14, 0.125],
      [0, 0.62, 0, 0.165, 0.15],
      [0, 0.76, 0, 0.175, 0.16],
      [0, 0.87, 0, 0.12, 0.11],
      [0, 0.93, 0, 0.02, 0.02],
    ],
    c,
    { n: 22 },
  );
  for (const [y, w, d] of [
    [0.13, 0.112, 0.1],
    [0.23, 0.142, 0.124],
    [0.33, 0.158, 0.138],
    [0.43, 0.16, 0.14],
  ])
    line(
      j,
      Array.from({ length: 9 }, (_, i) => {
        const a = -1.2 + i * 0.3;
        return [Math.sin(a) * w, y - 0.012 * Math.cos(a * 1.2), Math.cos(a) * d];
      }),
      0.006,
      dk,
    );
  for (const s of sides) {
    // the folded limbs
    tube(
      j,
      [
        [s * 0.15, 0.6, 0.05, 0.03, 0.022],
        [s * 0.12, 0.52, 0.12, 0.06, 0.03],
        [s * 0.06, 0.42, 0.155, 0.05, 0.028],
        [s * 0.015, 0.34, 0.15, 0.006, 0.006],
      ],
      c,
      10,
    );
    line(
      j,
      [
        [s * 0.165, 0.6, 0.075],
        [s * 0.15, 0.5, 0.14],
        [s * 0.09, 0.4, 0.175],
      ],
      0.006,
      dk,
    );
    const e = frame(j, s * 0.075, 0.76, 0.148, -0.05, s * 0.42, 0, s, 1, 1);
    cornea(frame(e, 0, 0, 0, 0, 0, -0.38), 0.034, 0.02, '#3b332b', dk, 0.011, {
      pupilRadius: 0.83,
    });
  }
  return { h: 0.85, gait: 'still' };
}
export const bugModels = {};
for (const [names, fn] of [
  ['caterpie', caterpie],
  ['weedle', weedle],
  ['metapod', metapod],
  ['kakuna', kakuna],
  ['butterfree venomoth', butterfly],
  ['beedrill', bee],
  ['venonat', venom],
  ['paras parasect', paras],
  ['scyther', scyther],
  ['pinsir', pinsir],
])
  for (const n of names.split(' ')) bugModels[n] = fn;
