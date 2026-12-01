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
// Poliwag, Poliwhirl and Poliwrath: a round blue body whose white belly carries a black spiral,
// with eyes that stand up on top. Poliwag has a finned tail and no arms; the others wear white mitts.
function poli(g, n) {
  const wag = n === 'poliwag',
    wra = n === 'poliwrath',
    c = wag ? '#6f9fd8' : wra ? '#4f7fc0' : '#5f8fd0',
    r = wag ? [0.208, 0.207, 0.189] : [0.249, 0.253, 0.207],
    j = joint(g, 'head', 0, wag ? 0.328 : 0.438, 0);
  ell(j, ...O, ...r, c, 0, 0, 0, 2);
  // the belly and its spiral are painted on the body, so they follow its curve
  const lat0 = -0.14,
    sw = wag ? 0.8 : 0.84,
    sh = wag ? 0.74 : 0.8,
    turn = wag || wra ? 1 : -1,
    pts = [];
  patch(j, O, r, 0, lat0, sw, sh, '#fbf8ee');
  for (let i = 0; i < 70; i++) {
    const u = i / 69,
      t = u * TAU * 2.64 - 0.49,
      q = 0.03 + 0.84 * u;
    pts.push([turn * Math.sin(t) * q * sw * 0.9, lat0 + Math.cos(t) * q * sh * 0.9]);
  }
  trace(j, O, r, pts, wag ? 0.008 : 0.0095, '#33333c', 0.006);
  for (const s of sides) {
    // each eye sits in a round socket on top of the head
    const e = frame(j, s * (wag ? 0.098 : 0.129), r[1] * (wag ? 0.75 : 0.83), 0.038);
    ell(e, 0, 0, 0, 0.063, 0.061, 0.065, c);
    eye(e, O, [0.063, 0.061, 0.065], s, {
      lon: 0.24,
      lat: 0.12,
      w: 0.038,
      h: 0.043,
      style: wra ? 'angry' : 'white',
      angle: wra ? 0.2 : 0,
    });
    if (!wag) {
      const a = joint(g, 'arm' + S(s), s * r[0] * 0.85, 0.479, 0.002),
        w = wra ? 0.072 : 0.058;
      tube(
        a,
        [
          [-s * 0.04, 0.01, 0, 0.03],
          [0, 0, 0, w],
          [s * 0.06, -0.03, 0.004, w * (wra ? 1.14 : 1.04)],
          [s * 0.105, -0.07, 0.03, w * 0.9],
          [s * 0.13, -0.113, 0.084, w * 0.84],
        ],
        c,
        12,
      );
      // a round white mitt with a thumb
      ell(a, s * 0.132, -0.128, 0.11, 0.078, 0.07, 0.08, '#f8f6ee', 0, 0, 0, 2);
      ell(a, s * 0.1, -0.09, 0.158, 0.036, 0.03, 0.042, '#f8f6ee', 0.4);
    }
  }
  biped(g, {
    x: wag ? 0.094 : 0.133,
    y: wag ? 0.192 : 0.269,
    l: wag ? 0.115 : 0.192,
    w: wag ? 0.044 : 0.067,
    d: wag ? 0.094 : 0.112,
    c,
  });
  if (wag) {
    // pink lips above the spiral, and a long tail with a clear fin round it
    const m = surf(j, O, r, 0, lat0 + sh * 1.02, 0.004);
    ell(m, 0, 0, 0, 0.05, 0.026, 0.02, '#ee9a9a');
    ell(m, 0, -0.002, 0.012, 0.03, 0.01, 0.01, '#c9707a', 0, 0, 0, 0);
    const t = joint(g, 'tail', 0, 0.27, -0.148);
    tube(
      t,
      [
        [0, 0.01, 0.05, 0.05],
        [0.01, -0.012, -0.08, 0.044],
        [0.035, -0.006, -0.2, 0.03],
        [0.07, 0.03, -0.32, 0.014],
        [0.09, 0.06, -0.38, 0.004],
      ],
      c,
      10,
    );
    leaf(t, [0.012, -0.01, -0.09], [0.1, 0.07, -0.43], 0.022, 0.12, '#bfe0f2', [0, 0.02, 0]);
  }
  return { h: wag ? 0.71 : wra ? 1.32 : 1.01 };
}
// Psyduck: a plump yellow duck with a broad flat bill, a vacant stare and its hands on its head.
function duck(g, n) {
  if (n === 'golduck') return golduck(g);
  const c = '#f6d24c',
    cr = '#f8ecc4';
  loft(
    g,
    [
      [0, 0.1, -0.02, 0.07],
      [0, 0.17, -0.015, 0.2, 0.185],
      [0, 0.31, 0, 0.215, 0.2],
      [0, 0.45, 0.01, 0.175, 0.165],
      [0, 0.56, 0.02, 0.11, 0.11],
    ],
    c,
    { n: 24 },
  );
  const h = joint(g, 'head', 0, 0.73, 0.04),
    r = [0.225, 0.2, 0.2];
  ell(h, ...O, ...r, c, 0, 0, 0, 2);
  // the bill: a broad flat spoon over a shorter lower mandible
  tube(
    h,
    [
      [0, -0.045, r[2] * 0.66, 0.115, 0.058],
      [0, -0.056, r[2] + 0.04, 0.132, 0.047],
      [0, -0.066, r[2] + 0.105, 0.128, 0.036],
      [0, -0.073, r[2] + 0.158, 0.104, 0.028],
      [0, -0.077, r[2] + 0.19, 0.062, 0.02],
      [0, -0.078, r[2] + 0.2, 0.02, 0.008],
    ],
    cr,
    20,
  );
  tube(
    mandible(h, [0, -0.085, r[2] * 0.58], 0.31),
    [
      [0, -0.092, r[2] * 0.7, 0.092, 0.03],
      [0, -0.103, r[2] + 0.05, 0.104, 0.024],
      [0, -0.108, r[2] + 0.12, 0.09, 0.018],
      [0, -0.108, r[2] + 0.165, 0.045, 0.01],
    ],
    '#e6d19a',
    16,
  );
  for (const s of sides)
    ell(h, s * 0.03, -0.022, r[2] + 0.075, 0.008, 0.004, 0.011, '#b9a676', 0.2);
  // round white eyes with a small dot of a pupil: the vacant stare
  for (const s of sides) {
    const f = surf(h, O, r, s * 0.5, 0.2, 0.003);
    cornea(f, 0.052, 0.055, '#302a26', c, 0.023, { sclera: ivory, irisRadius: 0.27, alert: true });
  }
  // three stray hairs: they stand aside from the stature
  for (const i of [-1, 0, 1])
    line(
      aside(h),
      [
        [i * 0.02, r[1] * 0.97, 0],
        [i * 0.04, r[1] + 0.075, -0.012],
        [i * 0.072, r[1] + 0.135 - Math.abs(i) * 0.02, -0.04],
        [i * 0.092, r[1] + 0.15 - Math.abs(i) * 0.03, -0.075],
      ],
      0.008,
      '#2e2a2a',
    );
  for (const s of sides) {
    // the arms reach up and the hands press on the sides of the head
    const a = joint(g, 'arm' + S(s), s * 0.17, 0.5, 0.01);
    tube(
      a,
      [
        [-s * 0.05, 0, 0, 0.02],
        [0, 0, 0, 0.052],
        [s * 0.09, 0.04, 0.02, 0.052],
        [s * 0.112, 0.16, 0.05, 0.046],
        [s * 0.075, 0.25, 0.07, 0.044],
      ],
      c,
      12,
    );
    ell(a, s * 0.062, 0.268, 0.075, 0.05, 0.052, 0.046, c);
    for (const i of [-1, 0, 1])
      tube(
        a,
        [
          [s * 0.05, 0.285, 0.076 + i * 0.022, 0.017],
          [s * 0.025, 0.31, 0.082 + i * 0.03, 0.016],
          [s * 0.004, 0.318, 0.086 + i * 0.034, 0.008],
        ],
        c,
        8,
      );
    // short thighs and broad webbed feet
    const l = joint(g, 'leg' + S(s), s * 0.1, 0.17, 0.0);
    tube(
      l,
      [
        [0, 0.06, 0, 0.03],
        [0, 0.01, 0, 0.075, 0.08],
        [s * 0.008, -0.07, 0.008, 0.056, 0.058],
        [s * 0.01, -0.125, 0.012, 0.04, 0.042],
      ],
      c,
      14,
    );
    webbed(frame(l, s * 0.012, -0.147, -0.01, 0, s * 0.22), 0.088, 0.15, cr);
  }
  const t = joint(g, 'tail', 0, 0.2, -0.16);
  tube(
    t,
    [
      [0, 0, 0.04, 0.05],
      [0, 0.03, -0.05, 0.05, 0.04],
      [0, 0.085, -0.125, 0.004, 0.004],
    ],
    c,
    10,
  );
  return { h: 0.91 };
}
// Tentacool and Tentacruel: a clear blue bell with red orbs set in it, a dark band round the
// bottom where the eyes are, and grey tentacles below.
function jelly(g, n) {
  const big = n === 'tentacruel',
    c = '#7fc4ec',
    band = big ? '#7f8eac' : '#8f9fb8',
    limb = big ? '#a3a09b' : '#acaaa1',
    r = big ? [0.265, 0.225, 0.2] : [0.192, 0.178, 0.156],
    h = joint(g, 'head', 0, big ? 0.671 : 0.526, 0);
  // the bell flares a little at its rim and is flat underneath
  r.shape = (x, y, z) => {
    const f = 1 + 0.1 * ease((-y - 0.25) / 0.6);
    return [x * f, y < 0 ? y * 0.8 : y, z * f];
  };
  sculpt(h, big ? 'tentacruel bell' : 'tentacool bell', r.shape, 0, 0, 0, ...r, c, 0, 0, 0, 36);
  patch(h, O, r, 0, -0.56, 1.39, 0.62, band);
  for (const s of sides) {
    // the big red orbs: a dark setting, the jewel and its glint
    const f = surf(h, O, r, s * 0.905, 0.592, 0.002),
      R = r[0] * 0.44;
    ell(f, 0, 0, 0, R * 1.08, R * 1.04, R * 0.3, '#a82c38');
    ell(f, 0, 0, R * 0.12, R * 0.96, R * 0.92, R * 0.5, '#e2484a', 0, 0, 0, 2);
    ell(f, -R * 0.28, R * 0.3, R * 0.52, R * 0.2, R * 0.13, R * 0.06, '#f8b4ac', 0, 0, 0.5, 0);
    eye(h, O, r, s, {
      lon: 0.54,
      lat: -0.43,
      w: big ? 0.054 : 0.037,
      h: big ? 0.036 : 0.03,
      style: 'white',
      angle: big ? 0.17 : 0,
    });
    // Tentacruel's beak: two pale points that hang from the front of the band
    if (big)
      fang(
        mandible(h, [0, -0.13, 0.15], 0.19),
        [s * 0.07, -0.13, 0.17],
        [s * 0.085, -0.3, 0.2],
        0.05,
        c,
      );
    else {
      const oral = mandible(h, [0, -0.14, 0.01], 0.23);
      tube(
        oral,
        [
          [s * 0.021, -0.131, 0.01, 0.014],
          [s * 0.028, -0.158, 0.034, 0.011],
          [s * 0.012, -0.173, 0.044, 0.006],
        ],
        band,
        7,
      );
    }
  }
  // the small orb between the eyes
  const f = surf(h, O, r, 0, 0.15, 0.003),
    q = big ? 0.047 : 0.036;
  ell(f, 0, 0, 0, q * 1.1, q, q * 0.3, '#a82c38');
  ell(f, 0, 0, q * 0.14, q * 0.95, q * 0.86, q * 0.48, '#e2484a');
  ell(f, -q * 0.3, q * 0.28, q * 0.5, q * 0.2, q * 0.13, q * 0.06, '#f8b4ac', 0, 0, 0.5, 0);
  const num = big ? 14 : 2;
  for (let i = 0; i < num; i++) {
    const a = big ? (TAU * (i + 0.5)) / num : (i ? 1 : -1) * 1.29,
      x = Math.sin(a),
      z = Math.cos(a),
      k = big ? 0.82 + (i % 3) * 0.14 : 1,
      p = joint(h, x > 0 ? 'armR' : 'armL', x * r[0] * 0.6, -r[1] * 0.62, z * r[2] * 0.5);
    tube(
      p,
      [
        [0, 0.03, 0, big ? 0.034 : 0.03],
        [x * 0.036, -0.075 * k, z * 0.034, big ? 0.028 : 0.027],
        [x * 0.06, -0.172 * k, z * 0.068, 0.022],
        [
          x * 0.101 + Math.sin(a * 2) * 0.026,
          -(big ? 0.25 : 0.263) * k,
          z * 0.086,
          big ? 0.016 : 0.018,
        ],
        [x * 0.159, -(big ? 0.33 : 0.33) * k + 0.022 * Math.sin(i), z * 0.07, big ? 0.008 : 0.016],
      ],
      limb,
      8,
    );
    // Tentacool's two tentacles end in a stinger
    if (!big) fang(p, [x * 0.155, -0.322, z * 0.07], [x * 0.2, -0.4, z * 0.062], 0.024, '#c9c6bb');
  }
  return { h: big ? 1.39 : 0.89, gait: 'hover' };
}
// Krabby and Kingler.
function crab(g, n) {
  const king = n === 'kingler',
    c = king ? '#ee7a45' : '#f07f4a',
    cr = '#f9ecc6',
    h = joint(g, 'head', 0, 0.3, 0),
    r = [0.24, 0.16, 0.19];
  ell(h, 0, -0.03, 0.005, r[0] * 0.96, r[1] * 0.9, r[2] * 0.97, cr, 0, 0, 0, 2);
  hood(h, O, r, (a) => -0.12 - 0.1 * Math.max(0, Math.cos(a)), c);
  for (let i = -2; i <= 2; i++)
    if (king || Math.abs(i) < 2)
      fang(
        h,
        [i * 0.06, r[1] * 0.86, -0.02],
        [i * 0.08, r[1] + (king ? 0.14 : 0.07) - Math.abs(i) * 0.02, -0.04],
        0.036,
        c,
      );
  trace(
    h,
    [0, -0.03, 0.005],
    [r[0] * 0.96, r[1] * 0.9, r[2] * 0.97],
    [
      [-0.5, -0.3],
      [-0.25, -0.2],
      [0, -0.3],
      [0.25, -0.2],
      [0.5, -0.3],
    ],
    0.005,
    '#c9b88a',
  );
  for (const s of sides) {
    const e = surf(h, O, r, s * 0.34, 0.3, 0.002);
    cornea(e, 0.034, 0.04, '#46382e', c, 0.022, { sclera: '#f8f5e8', irisRadius: 0.38 });
    for (let i = 0; i < 2; i++) {
      const l = joint(g, (i ? 'legB' : 'legF') + S(s), s * 0.19, 0.26, 0.05 - i * 0.13);
      tube(
        l,
        [
          [-s * 0.04, 0.01, 0, 0.02],
          [0, 0, 0, 0.034],
          [s * 0.1, 0.03, i ? -0.03 : 0.03, 0.032],
          [s * 0.15, -0.08, i ? -0.05 : 0.05, 0.026],
          [s * 0.17, -0.24, i ? -0.055 : 0.055, 0.008],
        ],
        c,
        10,
      );
    }
    const big = king && s < 0,
      k = big ? 1.75 : 1,
      a = joint(g, 'arm' + S(s), s * 0.2, 0.3, 0.12, 0, 0, -s * 0.2),
      f = frame(a, 0, 0, 0, 0, 0, 0, k, k, k);
    tube(
      f,
      [
        [-s * 0.03, 0, -0.03, 0.02],
        [0, 0, 0, 0.036],
        [s * 0.06, 0.02, 0.07, 0.04],
        [s * 0.08, 0.08, 0.12, 0.045],
      ],
      c,
      10,
    );
    // the pincer: a fixed upper jaw and a pale hinged lower one
    tube(
      f,
      [
        [s * 0.08, 0.07, 0.12, 0.06, 0.07],
        [s * 0.1, 0.15, 0.15, 0.075, 0.085],
        [s * 0.12, 0.25, 0.16, 0.05, 0.06],
        [s * 0.1, 0.32, 0.16, 0.004, 0.004],
      ],
      c,
      12,
    );
    tube(
      f,
      [
        [s * 0.05, 0.1, 0.14, 0.04, 0.05],
        [s * 0.02, 0.18, 0.16, 0.04, 0.05],
        [s * 0.03, 0.26, 0.165, 0.025, 0.03],
        [s * 0.06, 0.3, 0.165, 0.004, 0.004],
      ],
      cr,
      12,
    );
  }
  return { h: king ? 1.13 : 0.71, gait: 'crawl' };
}
// Slowpoke and Slowbro.
function slow(g, n) {
  const bro = n === 'slowbro',
    c = '#f2a3b6',
    cr = '#f9eac8';
  if (bro) {
    loft(
      g,
      [
        [0, 0.22, -0.03, 0.08],
        [0, 0.32, -0.02, 0.25, 0.22],
        [0, 0.52, 0, 0.27, 0.235],
        [0, 0.72, 0.03, 0.22, 0.195],
        [0, 0.86, 0.05, 0.16, 0.15],
        [0, 0.94, 0.07, 0.12, 0.12],
      ],
      c,
      { n: 24, belly: { col: cr, half: (t) => 0.95 - 0.25 * t } },
    );
    for (const y of [0.38, 0.5, 0.62])
      line(
        g,
        [
          [-0.17, y + 0.02, 0.175],
          [-0.09, y, 0.222],
          [0, y - 0.005, 0.236],
          [0.09, y, 0.222],
          [0.17, y + 0.02, 0.175],
        ],
        0.005,
        '#e0cfa6',
      );
  } else {
    trunk(g, { y: 0.27, len: 0.5, w: 0.2, d: 0.17, c, n: 22 });
    legs4(g, { x: 0.16, y: 0.2, z: 0.19, l: 0.17, w: 0.07, d: 0.075, c, claw: ivory, wide: 1.1 });
  }
  const h = joint(g, 'head', 0, bro ? 1.04 : 0.34, bro ? 0.1 : 0.37),
    r = skull(
      h,
      'slowpoke skull',
      [0.21, 0.17, 0.19],
      muzzle({ fwd: 0.5, drop: 0.1, wide: 0.95, top: 0.15, from: 0.15, pinch: 0.05 }),
      c,
    );
  patch(h, O, r, 0, -0.3, 0.8, 0.5, cr);
  eyes(h, O, r, {
    lon: 0.62,
    lat: 0.3,
    w: 0.04,
    h: 0.042,
    style: 'white',
    iris: '#2a2224',
    fill: 0.2,
  });
  trace(
    h,
    O,
    r,
    [
      [-0.95, -0.2],
      [-0.5, -0.32],
      [0, -0.36],
      [0.5, -0.32],
      [0.95, -0.2],
    ],
    0.005,
    '#c9768a',
  );
  for (const s of sides) {
    const t = surf(h, O, r, s * 0.4, -0.34, 0);
    fang(t, [0, 0.006, 0.002], [0, -0.03, 0.01], 0.012, ivory);
    const nz = surf(h, O, r, s * 0.1, 0.0, 0.001);
    ell(nz, 0, 0, 0, 0.007, 0.005, 0.004, '#d9b98a', 0, 0, 0, 0);
    const e = joint(h, 'ear' + S(s), s * r[0] * 0.78, r[1] * 0.6, -0.05);
    swirl(e, [s * 0.02, 0.03, 0], [s, 0, 0], [0, 1, 0], 0.045, 0.012, 0.03, 0.9, c, 9);
    if (bro) {
      const a = joint(g, 'arm' + S(s), s * 0.22, 0.76, 0.06, 0, 0, s * 0.12);
      tube(
        a,
        [
          [-s * 0.06, 0.02, 0, 0.03],
          [0, 0, 0, 0.07],
          [s * 0.05, -0.1, 0.03, 0.062],
          [s * 0.065, -0.2, 0.1, 0.055],
        ],
        c,
        14,
      );
      for (const i of [-1, 0, 1])
        fang(
          a,
          [s * 0.065 + i * 0.03, -0.21, 0.13],
          [s * 0.065 + i * 0.042, -0.24, 0.2],
          0.018,
          ivory,
        );
      const l = joint(g, 'leg' + S(s), s * 0.15, 0.3, 0.0);
      ell(l, s * 0.01, -0.03, 0.02, 0.12, 0.14, 0.14, c);
      ell(l, s * 0.02, -0.2, 0.08, 0.095, 0.055, 0.15, c);
      for (const i of [-1, 0, 1])
        fang(
          l,
          [s * 0.02 + i * 0.05, -0.21, 0.2],
          [s * 0.02 + i * 0.06, -0.23, 0.27],
          0.024,
          ivory,
        );
    }
  }
  const t = joint(g, 'tail', 0, bro ? 0.32 : 0.29, bro ? -0.18 : -0.32),
    pts = bro
      ? [
          [0, 0.04, 0.08, 0.1],
          [0.02, 0, -0.08, 0.1],
          [0.08, 0.02, -0.26, 0.085],
          [0.15, 0.12, -0.38, 0.07],
          [0.17, 0.26, -0.4, 0.06],
        ]
      : [
          [0, 0.02, 0.08, 0.09],
          [0.02, 0, -0.08, 0.085],
          [0.08, 0.02, -0.24, 0.07],
          [0.13, 0.1, -0.36, 0.055],
          [0.14, 0.2, -0.4, 0.045],
        ];
  tube(t, pts, c, 14);
  if (bro) {
    // the Shellder clamped on the tail: a spired shell with spikes, eyes and teeth
    const sh = frame(t, 0.17, 0.3, -0.4, -0.3, 0.2, -0.2),
      grey = '#a9a6b0';
    tube(
      sh,
      [
        [0, -0.07, 0, 0.09],
        [0, 0.0, 0, 0.14],
        [0, 0.12, 0, 0.125],
        [0, 0.24, 0, 0.085],
        [0, 0.34, -0.01, 0.045],
        [0, 0.42, -0.02, 0.004],
      ],
      grey,
      16,
    );
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + k,
          rr = 0.13 - k * 0.035;
        fang(
          sh,
          [Math.cos(a) * rr * 0.8, 0.06 + k * 0.11, Math.sin(a) * rr * 0.8],
          [Math.cos(a) * (rr + 0.07), 0.09 + k * 0.11, Math.sin(a) * (rr + 0.07)],
          0.03,
          grey,
        );
      }
    eyes(sh, [0, 0.03, 0], [0.14, 0.11, 0.14], {
      lon: 0.6,
      lat: 0.1,
      w: 0.024,
      h: 0.022,
      style: 'white',
      iris: '#2a2224',
      fill: 0.3,
    });
    for (let i = -2; i <= 2; i++)
      fang(sh, [i * 0.035, -0.045, 0.1], [i * 0.035, -0.09, 0.09], 0.014, ivory);
  } else
    tube(
      t,
      [
        [0.14, 0.19, -0.4, 0.046],
        [0.13, 0.27, -0.4, 0.04],
        [0.11, 0.33, -0.39, 0.02],
        [0.1, 0.35, -0.385, 0.004],
      ],
      '#fbf8f0',
      12,
    );
  return { h: bro ? 1.32 : 0.82, gait: bro ? 'walk' : 'quad' };
}
// Horsea and Seadra.
function horsea(g, n) {
  const sea = n === 'seadra',
    c = sea ? '#5ea6e2' : '#7fc4ee',
    cr = '#f9efc4',
    fin = sea ? '#f3ecc6' : '#f9efc4',
    q = sea ? 1.1 : 1;
  loft(
    g,
    [
      [0, 0.24, -0.02, 0.06],
      [0, 0.32, -0.01, 0.12 * q, 0.115 * q],
      [0, 0.46, 0.0, 0.14 * q, 0.14 * q],
      [0, 0.6, 0.02, 0.115 * q, 0.115 * q],
      [0, 0.7, 0.04, 0.08, 0.08],
    ],
    c,
    { n: 20, belly: { col: cr, half: 0.95 } },
  );
  for (const y of [0.36, 0.44, 0.52, 0.6])
    line(
      g,
      [
        [-0.085, y + 0.012, 0.105 * q],
        [0, y, 0.142 * q],
        [0.085, y + 0.012, 0.105 * q],
      ],
      0.004,
      '#dccf9c',
    );
  const t = joint(g, 'tail', 0, 0.26, -0.01);
  tube(
    t,
    [
      [0, 0.04, 0, 0.07],
      [0, -0.04, -0.01, 0.06],
      [0, -0.1, 0.0, 0.05],
    ],
    c,
    12,
  );
  swirl(t, [0, -0.13, 0.065], [0, 0, -1], [0, -1, 0], 0.07, 0.016, 0.045, 1.25, c, 10);
  const h = joint(g, 'head', 0, 0.8, 0.05),
    r = skull(
      h,
      'horsea skull',
      [0.15 * q, 0.145 * q, 0.15 * q],
      muzzle({ fwd: 0.5, drop: 0.25, wide: 0.42, top: 0.15, from: 0.3, pinch: 0.55 }),
      c,
    );
  // the tubular snout with its flared rim
  tube(
    h,
    [
      [0, -0.07, 0.15 * q, 0.05],
      [0, -0.09, 0.22 * q, 0.04],
      [0, -0.11, 0.3 * q, 0.036],
      [0, -0.115, 0.33 * q, 0.046],
    ],
    c,
    12,
  );
  ell(h, 0, -0.116, 0.335 * q, 0.034, 0.034, 0.008, '#3f7fb4');
  eyes(h, O, r, {
    lon: 0.72,
    lat: 0.16,
    w: 0.034,
    h: sea ? 0.03 : 0.04,
    style: sea ? 'angry' : 'white',
    iris: '#c9403c',
    fill: 0.6,
    angle: sea ? 0.24 : 0.02,
  });
  for (const s of sides) {
    for (let k = 0; k < 3; k++)
      fang(
        h,
        [s * r[0] * 0.8, 0.07 - k * 0.07, -0.05],
        [s * (r[0] + (sea ? 0.12 : 0.07)), 0.12 - k * 0.1, -0.1 - k * 0.01],
        sea ? 0.04 : 0.035,
        c,
      );
    const w = joint(g, 'wing' + S(s), s * 0.11 * q, 0.5, -0.04);
    for (let k = 0; k < (sea ? 3 : 1); k++)
      blade(
        w,
        [0, 0, 0],
        [s * (0.15 + k * 0.02), 0.1 - k * 0.09, -0.1],
        0.055,
        0.014,
        fin,
        [0, 0, 0],
        8,
      );
  }
  for (let i = 0; i < (sea ? 4 : 1); i++)
    blade(
      g,
      [0, 0.62 - i * 0.09, -0.1 * q],
      [0, 0.66 - i * 0.09, -0.24 * q],
      sea ? 0.03 : 0.06,
      0.03,
      fin,
      [0, 0, 0],
      7,
    );
  if (sea)
    for (let i = 0; i < 3; i++)
      fang(h, [0, r[1] * 0.85, 0.05 - i * 0.07], [0, r[1] + 0.09, 0.02 - i * 0.09], 0.035, c);
  return { h: sea ? 1.16 : 0.71, gait: 'hover' };
}
// Golduck: a sleek blue swimmer with a duck's bill, a red gem, a swept crest and webbed hands and feet.
function golduck(g) {
  const c = '#4f8ed2',
    cr = '#f6e9c0';
  // a streamlined body: strong hips, a long back and sloping shoulders under a thick neck
  loft(
    g,
    [
      [0, 0.33, -0.03, 0.07],
      [0, 0.4, -0.025, 0.172, 0.156],
      [0, 0.53, -0.01, 0.178, 0.162],
      [0, 0.68, 0.0, 0.166, 0.148],
      [0, 0.82, 0.015, 0.16, 0.14],
      [0, 0.93, 0.03, 0.142, 0.126],
      [0, 1.01, 0.045, 0.108, 0.108],
      [0, 1.08, 0.06, 0.092, 0.096],
      [0, 1.13, 0.07, 0.06, 0.07],
    ],
    c,
    { n: 24 },
  );
  const h = joint(g, 'head', 0, 1.17, 0.085),
    r = skull(
      h,
      'golduck skull',
      [0.172, 0.158, 0.19],
      muzzle({ fwd: 0.22, drop: 0.06, wide: 0.75, top: 0.25, from: 0.3, pinch: 0.12 }),
      c,
    );
  tube(
    h,
    [
      [0, -0.02, r[2] * 0.72, 0.108, 0.056],
      [0, -0.036, r[2] + 0.07, 0.114, 0.044],
      [0, -0.05, r[2] + 0.15, 0.1, 0.032],
      [0, -0.06, r[2] + 0.21, 0.07, 0.022],
      [0, -0.064, r[2] + 0.238, 0.022, 0.008],
    ],
    cr,
    18,
  );
  tube(
    mandible(h, [0, -0.07, r[2] * 0.6], 0.3),
    [
      [0, -0.072, r[2] * 0.78, 0.088, 0.028],
      [0, -0.085, r[2] + 0.08, 0.088, 0.022],
      [0, -0.093, r[2] + 0.16, 0.068, 0.016],
      [0, -0.095, r[2] + 0.2, 0.032, 0.008],
    ],
    '#e2cf9c',
    14,
  );
  for (const s of sides) ell(h, s * 0.028, 0.004, r[2] + 0.1, 0.007, 0.004, 0.011, '#b3a074', 0.2);
  const gem = surf(h, O, r, 0, 0.5, 0.002);
  ell(gem, 0, 0, 0, 0.032, 0.036, 0.016, '#8f2f36');
  ell(gem, 0, 0.003, 0.008, 0.024, 0.028, 0.012, '#e0494c');
  ell(gem, -0.008, 0.012, 0.017, 0.007, 0.008, 0.003, '#f6b7ad', 0, 0, 0, 0);
  const cr2 = joint(h, 'crest', 0, 0.04, -0.06);
  for (const [x, y, len] of [
    [-0.115, 0.085, 0.2],
    [-0.042, 0.14, 0.27],
    [0.042, 0.14, 0.27],
    [0.115, 0.085, 0.2],
  ])
    tube(
      cr2,
      [
        [x * 0.7, y * 0.5, 0.02, 0.05, 0.045],
        [x * 0.95, y * 0.95, -0.09, 0.042, 0.034],
        [x * 1.08, y * 1.2, -len * 0.75, 0.024, 0.02],
        [x * 1.12, y * 1.32, -len, 0.003, 0.003],
      ],
      c,
      10,
    );
  for (const s of sides) {
    keenEye(h, O, r, s, {
      lon: 0.66,
      lat: 0.16,
      w: 0.042,
      h: 0.027,
      sclera: '#f8f4e6',
      iris: '#c9403c',
      angle: 0.3,
    });
    // long arms held a little away from the body, the webbed hands open
    const a = joint(g, 'arm' + S(s), s * 0.155, 0.92, 0.03, 0, 0, s * 0.2);
    ell(a, 0, 0, 0, 0.066, 0.064, 0.064, c);
    tube(
      a,
      [
        [-s * 0.03, 0.01, 0, 0.03],
        [0, 0, 0, 0.056],
        [s * 0.03, -0.12, 0, 0.056, 0.054],
        [s * 0.052, -0.24, 0.0, 0.044],
        [s * 0.064, -0.33, 0.06, 0.046, 0.043],
        [s * 0.066, -0.4, 0.13, 0.036],
      ],
      c,
      14,
    );
    webbed(frame(a, s * 0.066, -0.41, 0.135, 0.85, s * 0.25), 0.075, 0.15, c, 0.2);
    const l = joint(g, 'leg' + S(s), s * 0.1, 0.42, 0.0);
    tube(
      l,
      [
        [0, 0.07, 0, 0.03],
        [0, 0, 0, 0.096, 0.108],
        [s * 0.012, -0.13, 0.03, 0.08, 0.086],
        [s * 0.016, -0.25, 0.0, 0.052, 0.056],
        [s * 0.016, -0.335, 0.006, 0.042],
      ],
      c,
      14,
    );
    webbed(frame(l, s * 0.016, -0.365, -0.02, 0, s * 0.2), 0.105, 0.2, c, 0.2);
  }
  const t = joint(g, 'tail', 0, 0.42, -0.13);
  tube(
    t,
    [
      [0, 0.03, 0.07, 0.07],
      [0, -0.02, -0.07, 0.092, 0.085],
      [0, -0.03, -0.24, 0.074, 0.066],
      [0, 0.02, -0.42, 0.048, 0.042],
      [0, 0.1, -0.54, 0.024, 0.022],
      [0, 0.17, -0.6, 0.004, 0.004],
    ],
    c,
    14,
  );
  return { h: 1.38 };
}
export const marshModels = {};
for (const [names, fn] of [
  ['poliwag poliwhirl poliwrath', poli],
  ['psyduck golduck', duck],
  ['tentacool tentacruel', jelly],
  ['krabby kingler', crab],
  ['slowpoke slowbro', slow],
  ['horsea seadra', horsea],
])
  for (const n of names.split(' ')) marshModels[n] = fn;
