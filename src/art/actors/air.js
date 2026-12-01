import {
  sides,
  PI,
  TAU,
  ink,
  cream,
  ivory,
  ell,
  pear,
  tube,
  stem,
  fang,
  leaf,
  line,
  cut,
  patch,
  eyes,
  eye,
  nose,
  smile,
  foot,
  biped,
  joint,
  frame,
  surf,
  torus,
} from './kit.js';
const O = [0, 0, 0],
  S = (s) => (s > 0 ? 'R' : 'L');
function bill(g, o, l, w, h, c, low = c, open = 0) {
  const [x, y, z] = o;
  tube(
    g,
    [
      [x, y, z, w * 0.76, h * 0.7],
      [x, y + 0.006, z + l * 0.15, w, h],
      [x, y, z + l * 0.52, w * 0.73, h * 0.83],
      [x, y - h * 0.26, z + l * 0.85, w * 0.33, h * 0.37],
      [x, y - h * 0.72, z + l, 0.001],
    ],
    c,
    12,
  );
  tube(
    g,
    [
      [x, y - h * 0.58 - open, z, w * 0.71, h * 0.45],
      [x, y - h * 0.59 - open, z + l * 0.26, w * 0.83, h * 0.45],
      [x, y - h * 0.55 - open, z + l * 0.68, w * 0.44, h * 0.28],
      [x, y - h * 0.61 - open, z + l * 0.93, 0.001],
    ],
    low,
    11,
  );
}
function talons(g, x, y, z, l, c, w = 0.024) {
  for (const s of sides) {
    const j = joint(g, 'leg' + S(s), s * x, y, z);
    tube(
      j,
      [
        [0, 0, 0, w * 1.44],
        [s * 0.008, -l * 0.46, 0.009, w * 1.12],
        [s * 0.012, -l * 0.74, -0.006, w],
        [0, -l, 0.017, w * 1.1],
      ],
      c,
      9,
    );
    for (let k = -1; k < 2; k++) {
      const d = 0.075 * (w / 0.024);
      tube(
        j,
        [
          [0, -l, 0.015, w * 0.89],
          [k * d * 0.42, -l - 0.008, d * 0.58, w * 0.76],
          [k * d * 0.71, -l - 0.006, d * (1.26 - 0.2 * Math.abs(k)), w * 0.45],
        ],
        c,
        7,
      );
      fang(
        j,
        [k * d * 0.69, -l - 0.006, d * (1.24 - 0.2 * Math.abs(k))],
        [k * d * 0.81, -l - 0.02, d * (1.55 - 0.2 * Math.abs(k))],
        w * 0.45,
        '#574b47',
      );
    }
    fang(j, [0, -l, 0.006], [0, -l - 0.012, -0.057], w * 0.61, c);
  }
}
function bird(g, n) {
  const tiny = n === 'pidgey',
    mid = n === 'pidgeotto',
    large = n === 'pidgeot',
    sp = n === 'spearow',
    fe = n === 'fearow',
    far = n === 'farfetchd',
    hawk = mid || large,
    red = sp || fe;
  const c = red ? '#aa7352' : far ? '#b09674' : tiny ? '#bb9362' : '#bf955e',
    light = red ? '#d9bc89' : far ? '#e8ddbb' : '#f0d7a2',
    wing = red ? '#a6624c' : far ? '#93795c' : '#9c7650',
    dark = red ? '#6c4d45' : '#705840',
    legs = red ? '#bd8575' : '#c7957b';
  const hgt = fe ? 0.848 : hawk ? 0.733 : 0.583,
    w = tiny ? 0.183 : fe ? 0.205 : 0.216,
    hb = tiny ? 0.209 : 0.269,
    d = fe ? 0.31 : 0.244,
    center = [0, hgt - 0.25, -0.03];
  ell(g, ...center, w, hb, d, c);
  patch(g, center, [w, hb, d], 0, -0.06, 1.26, 1.19, light);
  talons(
    g,
    w * 0.51,
    hgt - 0.44,
    0.007,
    fe ? 0.291 : hawk ? 0.203 : 0.128,
    legs,
    fe ? 0.027 : 0.022,
  );
  if (fe)
    tube(
      g,
      [
        [0, 0.535, 0.044, 0.126],
        [0, 0.682, 0.099, 0.112],
        [0, 0.809, 0.147, 0.088],
        [0, 0.919, 0.17, 0.089],
      ],
      c,
      13,
    );
  const h = joint(g, 'head', 0, fe ? 0.978 : hgt, fe ? 0.175 : 0.093),
    r = [fe ? 0.137 : tiny ? 0.169 : 0.181, fe ? 0.143 : tiny ? 0.15 : 0.17, fe ? 0.164 : 0.178];
  ell(h, ...O, ...r, c);
  patch(h, O, r, 0, -0.38, 1.36, 0.64, light);
  for (const s of sides) {
    if (!far) {
      patch(h, O, r, s * 0.81, 0.119, 0.57, 0.155, red ? dark : '#594a41', s * 0.21);
      patch(h, O, r, s * 0.66, 0.301, 0.544, 0.108, red ? '#dba77a' : light, s * 0.13);
    }
    if (large || mid) {
      leaf(
        h,
        [s * 0.092, 0.114, 0.014],
        [s * 0.126, 0.062, -(large ? 0.397 : 0.233)],
        0.054,
        0.036,
        large ? '#d39456' : '#b96c4f',
        [0, 0.045, 0],
      );
    }
    if (red)
      for (let k = 0; k < 3; k++)
        leaf(
          h,
          [s * 0.102, 0.056 - k * 0.038, -0.056],
          [s * (0.202 - k * 0.01), 0.096 - k * 0.069, -0.128],
          0.04,
          0.022,
          c,
        );
  }
  if (far) {
    for (const s of sides) {
      const f = surf(h, O, r, s * 0.46, 0.35);
      leaf(f, [-s * 0.068, 0.043, 0], [s * 0.064, -0.039, 0.018], 0.023, 0.014, '#514b45');
    }
  }
  eyes(h, O, r, {
    lon: fe ? 0.66 : 0.77,
    lat: 0.145,
    w: tiny ? 0.03 : 0.036,
    h: tiny ? 0.041 : 0.042,
    style: tiny ? 'dark' : 'white',
    iris: sp || fe ? '#9c6251' : '#6c5747',
    angle: hawk || red ? 0.115 : 0,
  });
  bill(
    h,
    [0, -0.04, r[2] * 0.81],
    fe ? 0.288 : far ? 0.164 : 0.119,
    fe ? 0.039 : far ? 0.074 : 0.056,
    fe ? 0.034 : 0.04,
    fe ? '#c28c81' : far ? '#e3bf6b' : '#c89884',
    fe ? '#a97672' : '#a9786b',
  );
  const crest = joint(h, 'crest', 0, r[1] * 0.81, -0.024);
  if (hawk) {
    for (let i = -1; i <= 1; i++) {
      const l = large ? 0.476 : 0.264;
      leaf(
        crest,
        [i * 0.04, -0.016, 0.064],
        [i * (large ? 0.132 : 0.106), large ? -0.011 : 0.071, -l + Math.abs(i) * 0.088],
        0.061,
        0.045,
        i === 0 ? (large ? '#e8ba62' : '#c65c4a') : large ? '#bc614a' : '#d39456',
        [i * 0.008, 0.115, 0],
      );
    }
  } else if (fe) {
    for (let i = 0; i < 4; i++)
      leaf(
        crest,
        [0, -0.011, 0.069 - i * 0.034],
        [0, 0.134 - i * 0.013, 0.013 - i * 0.055],
        0.037,
        0.028,
        '#be6555',
      );
  } else if (!far) {
    for (let i = 0; i < 3; i++)
      leaf(
        crest,
        [(i - 1) * 0.042, -0.014, 0.017],
        [(i - 1) * 0.075, 0.058 + (i % 2) * 0.055, -0.054],
        0.039,
        0.023,
        red ? '#976147' : c,
      );
  }
  for (const s of sides) {
    const j = joint(g, 'wing' + S(s), s * w * 0.76, hgt - 0.173, 0.01, 0, 0, s * 0.06);
    ell(j, s * 0.023, -0.081, -0.037, 0.072, hb * 0.72, d * 0.79, wing, -0.36, 0, s * 0.1);
    for (let k = 0; k < 4; k++) {
      const len = (tiny ? 0.207 : fe ? 0.361 : 0.295) + 0.025 * k;
      leaf(
        j,
        [s * (0.023 + 0.009 * k), -0.012 - k * 0.02, 0.063 - 0.041 * k],
        [s * (0.076 + 0.006 * k), -0.1 - len * 0.37 + 0.012 * k, -len * 0.73 - k * 0.026],
        0.052,
        0.035,
        k % 2 ? c : wing,
        [s * 0.012, -0.018, 0],
      );
    }
    if (sp || fe)
      for (let i = 0; i < 5; i++) {
        const u = -0.25 + i * 0.125;
        patch(g, center, [w, hb, d], s * (0.29 + i * 0.118), u, 0.084, 0.156, dark, s * 0.19);
      }
  }
  const t = joint(g, 'tail', 0, hgt - 0.301, -d * 0.73, -0.17, 0, 0);
  for (let i = -2; i <= 2; i++) {
    const length = (tiny ? 0.25 : large ? 0.49 : fe ? 0.413 : 0.335) - Math.abs(i) * 0.034;
    leaf(
      t,
      [i * 0.024, 0.011, 0],
      [i * (fe ? 0.066 : 0.056), 0.047 + length * 0.24, -length],
      0.054,
      0.029,
      hawk ? (i % 2 ? '#c66e4f' : '#dfad60') : wing,
    );
  }
  if (far) {
    const f = frame(g, -0.201, hgt - 0.362, 0.064, 0, -0.222, -0.43);
    tube(
      f,
      [
        [0, -0.096, 0, 0.041],
        [0, 0.056, 0, 0.037],
        [0, 0.159, 0, 0.033],
      ],
      '#e5dcb7',
      10,
    );
    for (let i = -1; i < 2; i++)
      leaf(
        f,
        [0, 0.14, 0],
        [i * 0.058, 0.475 - Math.abs(i) * 0.069, -0.02 * i],
        0.033,
        0.023,
        i ? '#78a080' : '#52846d',
      );
  }
  return { h: tiny ? 0.72 : mid ? 1.18 : large ? 1.53 : sp ? 0.72 : fe ? 1.5 : 1.0, gait: 'bird' };
}
function dodo(g, n) {
  const tri = n === 'dodrio',
    c = '#b88c62',
    tu = '#9c7856';
  ell(g, 0, 0.62, 0, 0.26, 0.252, 0.285, c, -0.16);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    leaf(
      g,
      [Math.sin(a) * 0.18, 0.64, Math.cos(a) * 0.211],
      [Math.sin(a) * 0.262, 0.546 - (i % 3) * 0.027, Math.cos(a) * 0.285],
      0.058,
      0.041,
      c,
    );
  }
  talons(g, 0.137, 0.457, -0.005, 0.398, '#b48b75', 0.028);
  const heads = tri ? [-1, 0, 1] : [-1, 1];
  for (const s of heads) {
    const z = s === 0 ? 0.083 : -0.016,
      y = tri && s === 0 ? 1.226 : 1.097,
      x = s * (tri ? 0.233 : 0.183);
    tube(
      g,
      [
        [s * 0.071, 0.759, z, 0.064],
        [s * 0.111, 0.912, z + 0.01, 0.048],
        [x * 0.87, 1.015, z + 0.044, 0.04],
        [x, y, z + 0.074, 0.058],
      ],
      tri ? '#80664f' : '#aa845e',
      10,
    );
    const h = joint(g, s === 0 ? 'head' : 'crest' + S(s), x, y, z + 0.078),
      r = [0.147, 0.139, 0.147];
    ell(h, ...O, ...r, c);
    eyes(h, O, r, {
      lon: 0.71,
      lat: 0.11,
      w: 0.026,
      h: 0.034,
      style: 'white',
      angle: tri ? s * 0.16 : 0,
    });
    bill(h, [0, -0.028, 0.126], tri ? 0.189 : 0.17, 0.04, 0.029, '#b99b7b');
    if (tri)
      for (const k of [-1, 1])
        leaf(h, [k * 0.024, 0.101, -0.029], [k * 0.052, 0.263, -0.072], 0.028, 0.024, '#423d39');
  }
  const t = joint(g, 'tail', 0, 0.676, -0.217);
  for (let i = -1; i <= 1; i++)
    leaf(
      t,
      [i * 0.041, 0, 0],
      [i * 0.127, 0.149 + (1 - Math.abs(i)) * 0.043, -0.272],
      0.073,
      0.042,
      tri ? '#bf7974' : tu,
    );
  return { h: tri ? 1.8 : 1.51, gait: 'bird' };
}
function legend(g, n) {
  const ice = n === 'articuno',
    fire = n === 'moltres',
    c = ice ? '#86c9df' : fire ? '#e6b357' : '#f1ca4b',
    li = ice ? '#d4e8e3' : fire ? '#f6d080' : '#fbe087',
    dark = ice ? '#427aab' : fire ? '#da7851' : '#554b49';
  const r = [0.162, 0.157, 0.174];
  ell(g, 0, 0.64, 0, 0.213, 0.319, 0.241, c, -0.25);
  patch(g, [0, 0.64, 0], [0.213, 0.319, 0.241], 0, 0.12, 1.1, 0.94, li);
  talons(g, 0.098, 0.422, -0.01, 0.265, ice ? '#879b9e' : '#b48e70', 0.024);
  const h = joint(g, 'head', 0, 1, 0.09);
  ell(h, ...O, ...r, c);
  eyes(h, O, r, { lon: 0.73, lat: 0.13, w: 0.037, h: 0.039, style: 'angry', angle: 0.13 });
  bill(
    h,
    [0, -0.029, 0.136],
    ice ? 0.125 : fire ? 0.157 : 0.201,
    0.046,
    0.038,
    ice ? '#597781' : '#ba8b68',
  );
  for (let i = -1; i <= 1; i++) {
    leaf(
      h,
      [i * 0.052, 0.105, -0.005],
      [i * 0.105, 0.281 + (1 - Math.abs(i)) * 0.041, -0.148],
      0.052,
      0.026,
      ice ? dark : fire ? '#e58b46' : c,
    );
    if (fire)
      leaf(h, [i * 0.048, 0.149, 0.009], [i * 0.084, 0.272, -0.094], 0.027, 0.018, '#f5b94b');
  }
  for (const s of sides) {
    const j = joint(g, 'wing' + S(s), s * 0.134, 0.76, -0.03);
    for (let i = 0; i < 7; i++) {
      const q = i / 6,
        ext = 0.29 + q * 0.54,
        y = 0.233 + q * 0.245,
        z = -0.41 + q * 0.31;
      leaf(
        j,
        [s * (0.037 + q * 0.151), 0.045 + q * 0.033, -0.03 + q * 0.045],
        [s * ext, y, z],
        ice ? 0.088 : 0.083,
        0.042,
        ice ? (i % 2 ? '#68adc5' : c) : dark,
        [s * 0.018, 0.075, 0.015],
      );
      if (!ice)
        leaf(
          j,
          [s * (0.026 + q * 0.125), 0.038 + q * 0.04, -0.038 + q * 0.03],
          [s * (ext * 0.96), y * 0.9, z + 0.042],
          0.061,
          0.037,
          fire ? (i % 2 ? '#efab4e' : '#ef8b4c') : c,
          [0, 0.051, 0.019],
        );
    }
    leaf(j, [0, 0, 0], [s * 0.56, 0.369, 0.005], 0.113, 0.064, c, [0, 0.08, 0]);
  }
  const t = joint(g, 'tail', 0, 0.552, -0.19);
  if (ice) {
    tube(
      t,
      [
        [0, 0, 0, 0.089, 0.033],
        [0.015, -0.121, -0.19, 0.096, 0.034],
        [0.092, -0.272, -0.34, 0.073, 0.026],
        [0.229, -0.311, -0.473, 0.043, 0.018],
        [0.347, -0.277, -0.53, 0.008],
      ],
      dark,
      12,
    );
  } else
    for (let i = -2; i <= 2; i++)
      leaf(
        t,
        [i * 0.028, 0, 0],
        [i * 0.098, 0.052 + Math.abs(i) * 0.037, -0.461 + Math.abs(i) * 0.064],
        0.054,
        0.028,
        i % 2 ? dark : c,
      );
  return { h: 1.75, gait: 'fly' };
}
function bat(g, n) {
  const gol = n === 'golbat',
    c = gol ? '#669ec2' : '#729ab7',
    mem = gol ? '#a584a3' : '#9a80a1',
    r = gol ? [0.289, 0.36, 0.206] : [0.167, 0.144, 0.143];
  const h = joint(g, 'head', 0, gol ? 0.711 : 0.489, 0);
  ell(h, ...O, ...r, c);
  if (!gol) ell(g, 0, 0.371, -0.019, 0.119, 0.157, 0.095, c);
  for (const s of sides) {
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.73, r[1] * 0.66, -0.034, 0, 0, -s * 0.24);
    leaf(e, [0, 0, 0], [s * 0.008, gol ? 0.145 : 0.229, -0.034], gol ? 0.058 : 0.068, 0.042, c);
    leaf(e, [0, 0.019, 0.025], [s * 0.008, gol ? 0.128 : 0.194, -0.02], 0.041, 0.022, mem);
  }
  const f = frame(h, 0, -0.026, r[2] * 0.86, -0.055);
  ell(f, 0, 0, 0, r[0] * (gol ? 0.805 : 0.62), r[1] * (gol ? 0.79 : 0.52), 0.057, ink);
  ell(f, 0, -0.02, 0.017, r[0] * (gol ? 0.73 : 0.55), r[1] * (gol ? 0.69 : 0.42), 0.044, '#803f5b');
  for (const s of sides) {
    const xx = gol ? 0.144 : 0.055,
      yy = gol ? 0.192 : 0.044;
    fang(
      f,
      [s * xx, yy, 0.052],
      [s * xx * 1.05, yy - (gol ? 0.104 : 0.04), 0.064],
      gol ? 0.034 : 0.016,
      ivory,
    );
    fang(
      f,
      [s * xx, -yy, 0.047],
      [s * xx * 0.97, -yy + (gol ? 0.087 : 0.036), 0.059],
      gol ? 0.03 : 0.015,
      ivory,
    );
  }
  if (gol) {
    eyes(h, O, r, { lon: 0.58, lat: 0.93, style: 'angry', w: 0.045, h: 0.028, angle: 0.12 });
    ell(f, 0, -0.173, 0.048, 0.106, 0.039, 0.012, '#bc7787');
  }
  const span = gol ? 0.605 : 0.493;
  for (const s of sides) {
    const j = joint(
      g,
      'wing' + S(s),
      s * (gol ? 0.209 : 0.091),
      gol ? 0.787 : 0.456,
      -0.029,
      0,
      s * 0.07,
      s * 0.055,
    );
    const ff = frame(j, 0, 0, 0, 0, 0, 0, s, 1, 1);
    const a = [0, -0.043],
      b = [span * 0.35, span * 0.36],
      c1 = [span * 0.6, span * 0.51],
      d = [span * 0.98, span * 0.37],
      e = [span * 0.88, 0.038],
      f1 = [span * 0.77, 0.116],
      k = [span * 0.65, 0.114],
      l = [span * 0.557, -0.03],
      m = [span * 0.404, 0.015],
      q = [span * 0.325, -0.083],
      r0 = [span * 0.213, -0.027],
      u = [span * 0.123, -0.105];
    cut(ff, [a, b, c1, d, e, f1, k, l, m, q, r0, u], 0, 0.027, mem, 0.007);
    for (const path of [
      [
        [0, -0.017, 0],
        [span * 0.34, span * 0.36, 0.005],
        [span * 0.6, span * 0.51, 0.002],
        [span * 0.98, span * 0.37, 0],
      ],
      [
        [span * 0.57, span * 0.48, 0],
        [span * 0.48, 0.143, 0],
        [span * 0.325, -0.082, 0],
      ],
      [
        [span * 0.59, span * 0.49, 0],
        [span * 0.63, 0.164, 0],
        [span * 0.558, -0.029, 0],
      ],
      [
        [span * 0.6, span * 0.49, 0],
        [span * 0.789, 0.195, 0],
        [span * 0.88, 0.038, 0],
      ],
    ])
      line(
        ff,
        path.map((p) => [p[0], p[1], 0.019]),
        0.016,
        gol ? '#648bac' : '#63839e',
      );
    if (!gol)
      tube(
        g,
        [
          [s * 0.048, 0.277, -0.007, 0.018],
          [s * 0.071, 0.177, -0.015, 0.012],
          [s * 0.092, 0.136, -0.027, 0.004],
        ],
        '#698eaa',
        7,
      );
    else foot(g, s * 0.11, 0.369, 0.011, 0.043, 0.039, 0.073, c);
  }
  return { h: gol ? 1.4 : 0.79, gait: 'hover' };
}
export const airModels = {};
for (const [names, fn] of [
  ['pidgey pidgeotto pidgeot spearow fearow farfetchd', bird],
  ['doduo dodrio', dodo],
  ['articuno zapdos moltres', legend],
  ['zubat golbat', bat],
])
  for (const n of names.split(' ')) airModels[n] = fn;
