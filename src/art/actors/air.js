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
} from './kit.js';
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
// Pidgey, Pidgeotto and Pidgeot.
function bird(g, n) {
  const tto = n === 'pidgeotto',
    ot = n === 'pidgeot',
    q = ot ? 1.2 : tto ? 1.1 : 1,
    c = '#b78345',
    dk = '#8a6033',
    cr = '#f4e3ae',
    pinkC = '#e6aba1',
    red = '#d9594b',
    gold = '#f2c34d',
    B = [0, 0.38, -0.03],
    br = [0.2 * q, 0.25 * q, 0.22 * q];
  ell(g, ...B, ...br, c, 0, 0, 0, 2);
  patch(g, B, br, 0, -0.06, 1.1, 1.25, cr);
  const h = joint(g, 'head', 0, 0.69 * q, 0.07),
    r = [0.165, 0.15, 0.16];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  patch(h, O, r, 0, -0.45, 1.3, 0.8, cr);
  for (const s of sides) {
    mark(
      h,
      O,
      r,
      [
        [s * 0.56, 0.2],
        [s * 0.78, 0.33],
        [s * 1.28, 0.33],
        [s * 1.06, 0.17],
        [s * 1.34, 0.03],
        [s * 0.86, 0.05],
        [s * 0.68, 0.02],
      ],
      '#3a2f30',
    );
    foldedWing(g, s, br[0] * 0.86, 0.5 * q, -0.02, 0.34 * q, c, '#96683a', '#a37140');
    perch(g, s, 0.085 * q, 0.2, -0.01, 0.17, pinkC, 0.02 * q, tto || ot ? '#5a4a48' : '#8f6a64', c);
  }
  eyes(h, O, r, { lon: 0.66, lat: 0.15, w: 0.024, h: 0.03, style: 'dark', iris: '#2a2224' });
  beak(h, [0, -0.03, r[2] * 0.84], 0.1, 0.048, 0.04, pinkC, '#cc938b');
  const cr2 = joint(h, 'crest', 0, r[1] * 0.86, 0.03);
  if (ot)
    for (const [i, col] of [
      [0, gold],
      [-1, red],
      [1, red],
      [-2, red],
      [2, red],
    ])
      blade(
        cr2,
        [i * 0.025, 0, 0.02],
        [i * 0.085, -0.32 - Math.abs(i) * 0.02, -0.86 + Math.abs(i) * 0.14],
        0.055,
        0.022,
        col,
        [0, 0.16, -0.05],
        8,
      );
  else if (tto)
    for (const i of [0, -1, 1, -2, 2])
      blade(
        cr2,
        [i * 0.025, 0, 0.03],
        [i * 0.07, 0.06 - Math.abs(i) * 0.04, -0.42 + Math.abs(i) * 0.07],
        0.05,
        0.022,
        i ? '#e8866e' : red,
        [0, 0.08, -0.03],
        8,
      );
  else
    for (const i of [-1, 0, 1])
      blade(
        cr2,
        [i * 0.03, -0.01, 0.02],
        [i * 0.06, 0.1 - Math.abs(i) * 0.03, -0.07],
        0.04,
        0.02,
        c,
        [0, 0.01, 0],
        7,
      );
  const t = joint(g, 'tail', 0, 0.26 * q, -br[2] * 0.82);
  for (const i of tto || ot ? [-2, -1, 0, 1, 2] : [-1, 0, 1])
    blade(
      t,
      [i * 0.02, 0, 0],
      [i * 0.075, 0.03 - Math.abs(i) * 0.02, -(tto || ot ? 0.36 : 0.22) * q + Math.abs(i) * 0.04],
      0.05,
      0.016,
      ot ? red : tto ? (i % 2 ? gold : red) : dk,
      [0, 0, 0],
      7,
    );
  return { h: ot ? 1.53 : tto ? 1.18 : 0.72, gait: 'bird' };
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
function bat(g, n) {
  const gol = n === 'golbat',
    c = gol ? '#4f8ad8' : '#5a94dc',
    mem = gol ? '#a56fc4' : '#a878c8',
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
        gol ? '#3f72ba' : '#4678c0',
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
// A perching bird's wing: a rounded shoulder with the flight feathers lying down the flank.
function foldedWing(g, s, x, y, z, len, c, dark, edge = dark) {
  const w = joint(g, 'wing' + S(s), s * x, y, z, 0, 0, s * 0.1);
  ell(
    w,
    s * 0.02,
    -len * 0.3,
    -len * 0.08,
    len * 0.17,
    len * 0.44,
    len * 0.4,
    c,
    -0.42,
    0,
    s * 0.1,
  );
  for (let k = 0; k < 5; k++)
    blade(
      w,
      [s * (0.03 + 0.004 * k), -len * (0.16 + 0.1 * k), len * (0.12 - 0.12 * k)],
      [s * (0.06 + 0.012 * k), -len * (0.82 + 0.05 * k), -len * (0.42 + 0.14 * k)],
      len * 0.17,
      len * 0.045,
      k % 2 ? dark : edge,
      [0, 0, 0],
      8,
    );
  return w;
}
// Spearow and Fearow.
function spearow(g, n) {
  const fe = n === 'fearow',
    c = fe ? '#b58248' : '#a56a3e',
    dk = '#6e4731',
    wing = fe ? '#a9743f' : '#cd6a58',
    cr = '#f1e0ae',
    pinkC = '#e8a89e',
    B = [0, fe ? 0.44 : 0.36, -0.03],
    br = fe ? [0.2, 0.25, 0.27] : [0.19, 0.22, 0.21];
  ell(g, ...B, ...br, c, 0, 0, 0, 2);
  patch(g, B, br, 0, -0.1, fe ? 0.9 : 1.05, 1.2, cr);
  if (!fe)
    for (const [lat, w] of [
      [0.1, 0.34],
      [-0.2, 0.42],
      [-0.5, 0.34],
    ])
      mark(
        g,
        B,
        br,
        [
          [-w, lat + 0.035],
          [0, lat - 0.01],
          [w, lat + 0.035],
          [w, lat - 0.02],
          [0, lat - 0.065],
          [-w, lat - 0.02],
        ],
        '#4a3a36',
        0.009,
      );
  if (fe) {
    loft(
      g,
      [
        [0, 0.56, 0.06, 0.15, 0.14],
        [0, 0.72, 0.12, 0.1, 0.095],
        [0, 0.9, 0.16, 0.075, 0.072],
        [0, 1.02, 0.18, 0.07, 0.07],
      ],
      c,
      { n: 16 },
    );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      tuft(
        g,
        [Math.sin(a) * 0.1, 0.66, 0.09 + Math.cos(a) * 0.1],
        [Math.sin(a) * 0.19, 0.5, 0.07 + Math.cos(a) * 0.19],
        0.06,
        0.03,
        cr,
      );
    }
  }
  const h = joint(g, 'head', 0, fe ? 1.08 : 0.63, fe ? 0.2 : 0.08),
    r = fe ? [0.115, 0.11, 0.13] : [0.165, 0.15, 0.16];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  if (!fe) patch(h, O, r, 0, -0.55, 1.1, 0.6, cr);
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.7,
      lat: 0.16,
      w: fe ? 0.026 : 0.034,
      h: fe ? 0.02 : 0.026,
      sclera: '#f7f2e3',
      iris: '#3a3034',
      angle: 0.26,
    });
    foldedWing(
      g,
      s,
      br[0] * 0.86,
      B[1] + 0.13,
      -0.02,
      fe ? 0.44 : 0.3,
      wing,
      fe ? dk : '#a34c44',
      fe ? '#c9a06a' : '#e59a84',
    );
    perch(
      g,
      s,
      0.085,
      B[1] - 0.19,
      -0.01,
      fe ? 0.25 : 0.15,
      pinkC,
      fe ? 0.022 : 0.019,
      '#5a4a48',
      c,
    );
    if (!fe)
      for (let k = 0; k < 3; k++)
        blade(
          h,
          [s * 0.1, 0.07 - k * 0.04, -0.07],
          [s * (0.21 - k * 0.012), 0.11 - k * 0.075, -0.15],
          0.045,
          0.022,
          dk,
          [0, 0, 0],
          6,
        );
  }
  if (fe) {
    tube(
      h,
      [
        [0, -0.01, r[2] * 0.7, 0.05, 0.044],
        [0, -0.02, r[2] + 0.05, 0.04, 0.034],
        [0, -0.035, r[2] + 0.2, 0.024, 0.02],
        [0, -0.05, r[2] + 0.34, 0.002, 0.002],
      ],
      pinkC,
      12,
    );
    const comb = joint(h, 'crest', 0, r[1] * 0.8, 0.02);
    for (let i = 0; i < 4; i++)
      blade(
        comb,
        [0, -0.02, 0.05 - i * 0.04],
        [0, 0.11 + (i % 2) * 0.03, 0.0 - i * 0.07],
        0.035,
        0.03,
        '#d8574a',
        [0, 0, 0],
        7,
      );
  } else {
    beak(h, [0, -0.03, r[2] * 0.84], 0.11, 0.05, 0.042, pinkC, '#cc938b');
    const cr2 = joint(h, 'crest', 0, r[1] * 0.8, -0.02);
    for (const [x, y, z] of [
      [0, 0.1, -0.02],
      [-0.08, 0.08, -0.03],
      [0.08, 0.08, -0.03],
      [-0.04, 0.07, -0.1],
      [0.04, 0.07, -0.1],
    ])
      blade(cr2, [x * 0.4, -0.02, z * 0.3], [x, y, z], 0.04, 0.03, dk, [0, 0, 0], 6);
  }
  const t = joint(g, 'tail', 0, B[1] - 0.1, -br[2] * 0.85);
  for (const i of fe ? [-2, -1, 0, 1, 2] : [-1, 0, 1])
    blade(
      t,
      [i * 0.02, 0, 0],
      [i * 0.075, 0.04 - Math.abs(i) * 0.02, -(fe ? 0.4 : 0.2) + Math.abs(i) * 0.04],
      0.05,
      0.016,
      i % 2 ? dk : c,
      [0, 0, 0],
      7,
    );
  return { h: fe ? 1.5 : 0.72, gait: 'bird' };
}
function farfetchd(g) {
  const c = '#a87c4f',
    dk = '#7c5a3a',
    cr = '#f3e6bd',
    yel = '#f2c649',
    B = [0, 0.36, -0.03],
    br = [0.21, 0.24, 0.23];
  ell(g, ...B, ...br, c, 0, 0, 0, 2);
  patch(g, B, br, 0, -0.1, 1.05, 1.2, cr);
  const h = joint(g, 'head', 0, 0.68, 0.07),
    r = [0.165, 0.155, 0.16];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  eyes(h, O, r, { lon: 0.62, lat: 0.1, w: 0.026, h: 0.034, style: 'dark', iris: '#2a2224' });
  for (const s of sides) {
    mark(
      h,
      O,
      r,
      [
        [s * 0.2, 0.2],
        [s * 0.3, 0.3],
        [s * 0.92, 0.5],
        [s * 0.95, 0.42],
      ],
      '#3a2f30',
      0.008,
    );
    foldedWing(g, s, br[0] * 0.86, 0.5, -0.02, 0.32, c, dk, '#96703f');
    const l = joint(g, 'leg' + S(s), s * 0.09, 0.17, 0.0);
    stem(l, [0, 0, 0], [0, -0.1, 0.01], 0.024, 0.02, yel);
    const f = frame(l, 0, -0.118, 0.01, PI / 2);
    cut(
      f,
      [
        [-0.03, 0.03],
        [-0.085, -0.1],
        [-0.03, -0.08],
        [0, -0.14],
        [0.03, -0.08],
        [0.085, -0.1],
        [0.03, 0.03],
      ],
      0,
      0.03,
      yel,
      0.006,
    );
  }
  // a flat duck bill
  tube(
    h,
    [
      [0, -0.03, r[2] * 0.75, 0.07, 0.035],
      [0, -0.04, r[2] + 0.04, 0.075, 0.03],
      [0, -0.05, r[2] + 0.12, 0.062, 0.022],
      [0, -0.055, r[2] + 0.16, 0.03, 0.012],
    ],
    yel,
    14,
  );
  trace(
    h,
    O,
    r,
    [
      [-0.3, -0.34],
      [0, -0.38],
      [0.3, -0.34],
    ],
    0.004,
    '#b8902f',
  );
  const cr2 = joint(h, 'crest', 0, r[1] * 0.9, 0.0);
  for (const i of [-1, 0, 1])
    blade(
      cr2,
      [i * 0.02, -0.02, 0],
      [i * 0.07, 0.15 - Math.abs(i) * 0.03, -0.05],
      0.03,
      0.016,
      dk,
      [0, 0, 0.02],
      6,
    );
  const t = joint(g, 'tail', 0, 0.27, -0.2);
  for (const i of [-1, 0, 1])
    blade(
      t,
      [i * 0.02, 0, 0],
      [i * 0.08, 0.12 - Math.abs(i) * 0.03, -0.2],
      0.05,
      0.016,
      i ? dk : c,
      [0, 0, 0],
      7,
    );
  // the leek, carried under the right wing
  const lk = frame(g, 0.2, 0.36, 0.1, 0.2, 0, -0.5);
  tube(
    lk,
    [
      [0, -0.16, 0, 0.03],
      [0, 0.1, 0, 0.026],
      [0, 0.2, 0, 0.024],
    ],
    '#f5f1dc',
    10,
  );
  for (const i of [-1, 0, 1])
    blade(
      lk,
      [0, 0.19, 0],
      [i * 0.07, 0.5 - Math.abs(i) * 0.06, i * -0.02],
      0.035,
      0.014,
      i ? '#5f9b54' : '#74b062',
      [0, 0, 0],
      7,
    );
  return { h: 1.0, gait: 'bird' };
}
export const airModels = {};
for (const [names, fn] of [
  ['pidgey pidgeotto pidgeot', bird],
  ['spearow fearow', spearow],
  ['farfetchd', farfetchd],
  ['doduo dodrio', dodo],
  ['zubat golbat', bat],
])
  for (const n of names.split(' ')) airModels[n] = fn;
