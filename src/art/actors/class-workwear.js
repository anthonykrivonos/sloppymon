// Costume anchors for formerly aliased classes. Modelled with the same joint-fused tools as
// ordinary garments; never a sprite, a floating label, a face replacement, or combat logic.
import { tube, pipe, ell, line, cut, torus, frame, paint } from './kit.js';
const cloth = (c) => paint(c, 'cloth', { size: 0.0009, finish: 0.34 }),
  hide = (c) => paint(c, 'leather', { size: 0.0032, finish: 0.35 }),
  metal = (c) => paint(c, 'metal', { size: 0.0018, finish: 0.56 });
const brim = (f, y, w, d, c) => ell(f, 0, y, -0.006, w, 0.019, d, c, 0, 0, 0, 10);
function patch(j, x, y, z, w, h, c, angle = 0) {
  cut(
    frame(j, x, y, z, 0, 0, angle),
    [
      [-w * 0.46, h * 0.5],
      [w * 0.46, h * 0.5],
      [w * 0.5, -h * 0.28],
      [w * 0.34, -h * 0.5],
      [-w * 0.38, -h * 0.48],
      [-w * 0.5, -h * 0.3],
    ],
    0,
    0.008,
    c,
    0.0015,
  );
}
function strip(j, a, b, width, c) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    dx = (width * (b[1] - a[1])) / d / 2,
    dy = (-width * (b[0] - a[0])) / d / 2;
  cut(
    j,
    [
      [a[0] - dx, a[1] - dy],
      [a[0] + dx, a[1] + dy],
      [b[0] + dx, b[1] + dy],
      [b[0] - dx, b[1] - dy],
    ],
    (a[2] + b[2]) / 2,
    0.007,
    c,
    0.001,
  );
}
export function classCoat(t, k) {
  const ink = cloth('#41474d'),
    cream = cloth('#e3d9bd'),
    navy = cloth('#485f73');
  if (
    [
      'biker',
      'cueball',
      'tamer',
      'rocker',
      'leagueofficial',
      'clubchair',
      'curator',
      'gambler',
      'warden',
    ].includes(k)
  ) {
    const c = ['biker', 'cueball', 'rocker'].includes(k)
      ? hide('#505052')
      : k === 'tamer' || k === 'warden'
        ? hide('#997b50')
        : k === 'leagueofficial'
          ? navy
          : cloth('#8b7b66');
    for (const s of [-1, 1]) {
      const j = frame(t, 0, 0, 0.001, 0, 0, 0, s, 1, 1);
      cut(
        j,
        [
          [0.011, 0.707],
          [0.148, 0.707],
          [0.177, 0.972],
          [0.116, 1.025],
          [0.07, 1.029],
          [0.046, 0.937],
        ],
        0.125,
        0.011,
        c,
        0.002,
      );
      cut(
        j,
        [
          [0.045, 0.91],
          [0.119, 0.997],
          [0.074, 1.04],
          [0.029, 0.982],
        ],
        0.14,
        0.012,
        k === 'leagueofficial' ? cream : c,
        0.0015,
      );
    }
    if (k === 'biker' || k === 'cueball') {
      strip(t, [-0.101, 0.75, 0.144], [0.109, 0.965, 0.144], 0.006, metal('#aaa7a2'));
      patch(t, -0.116, 0.882, 0.14, 0.043, 0.041, cloth('#aa8d72'), 0.12);
    }
    if (k === 'warden') {
      patch(t, 0.103, 0.896, 0.145, 0.079, 0.068, cloth('#9e875b'));
      patch(t, -0.103, 0.896, 0.145, 0.079, 0.068, cloth('#9e875b'));
    }
  }
  if (['engineer', 'gardener', 'melanie'].includes(k)) {
    const c = cloth(k === 'engineer' ? '#617a86' : k === 'gardener' ? '#6c7855' : '#9fba78');
    patch(t, 0, 0.835, 0.145, 0.218, 0.211, c);
    for (const s of [-1, 1]) {
      strip(t, [s * 0.068, 0.914, 0.135], [s * 0.107, 1.014, 0.114], 0.026, c);
      ell(t, s * 0.068, 0.916, 0.151, 0.008, 0.009, 0.005, metal('#d3b479'));
    }
  }
  if (
    [
      'sailor',
      'lass',
      'daisy',
      'copycat',
      'supernerd',
      'bill',
      'jenny',
      'gymguide',
      'juggler',
    ].includes(k)
  ) {
    const c = cloth(
      k === 'jenny'
        ? '#30556e'
        : k === 'daisy'
          ? '#ddcaae'
          : k === 'copycat'
            ? '#9c597b'
            : k === 'juggler'
              ? '#dcb66d'
              : k === 'sailor'
                ? '#4f687c'
                : '#c7bda8',
    );
    for (const s of [-1, 1]) {
      strip(t, [s * 0.107, 1.014, 0.09], [s * 0.012, 0.935, 0.123], 0.031, c);
    }
    if (k === 'sailor' || k === 'gymguide' || k === 'daisy') {
      patch(t, 0, 0.895, 0.14, 0.042, 0.094, k === 'daisy' ? cloth('#9b7055') : navy);
    }
    if (k === 'bill') {
      patch(t, -0.1, 0.9, 0.139, 0.064, 0.065, cloth('#a58567'));
      strip(t, [-0.098, 0.915, 0.148], [-0.102, 0.958, 0.148], 0.009, ink);
    }
    if (k === 'jenny') {
      patch(t, -0.091, 0.922, 0.136, 0.039, 0.051, metal('#c7a973'));
    }
  }
  if (k === 'birdkeeper' || k === 'burglar') {
    const s = k === 'burglar' ? -1 : 1,
      j = frame(
        t,
        s * (k === 'birdkeeper' ? 0.215 : 0.169),
        k === 'birdkeeper' ? 0.669 : 0.72,
        k === 'birdkeeper' ? 0.053 : -0.018,
      );
    if (k === 'burglar') {
      ell(j, 0, 0, 0, 0.087, 0.108, 0.093, cloth('#8e7765'));
      torus(j, 0, 0.077, 0, 0.038, 0.007, hide('#614e3e'), Math.PI / 2);
    } else {
      // Small bird carrier hung at the hip; a rounded roof and bars, no insect net.
      const br = metal('#9c8d73');
      for (const y of [-0.085, 0.056]) torus(j, 0, y, 0, 0.094, 0.005, br, Math.PI / 2);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          x = 0.092 * Math.cos(a),
          z = 0.092 * Math.sin(a);
        line(
          j,
          [
            [x, -0.083, z],
            [x, 0.06, z],
            [x * 0.71, 0.09, z * 0.71],
            [x * 0.13, 0.118, z * 0.13],
          ],
          0.0038,
          br,
          6,
        );
      }
      brim(j, -0.087, 0.1, 0.1, hide('#936d50'));
      torus(j, 0, 0.134, 0, 0.019, 0.0045, br);
    }
    strip(t, [-s * 0.092, 0.995, 0.125], [s * 0.135, 0.744, 0.13], 0.024, hide('#7a654b'));
  }
  if (k === 'captain') {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        ell(t, s * 0.069, 0.78 + i * 0.059, 0.13, 0.009, 0.009, 0.005, metal('#c2a66e'));
    collarPin(t, cream);
  }
  if (k === 'juggler') {
    for (let i = 0; i < 3; i++)
      ell(
        t,
        (i - 1) * 0.039,
        0.723,
        0.133,
        0.019,
        0.019,
        0.019,
        cloth(['#b34e51', '#e2b267', '#617992'][i]),
      );
  }
}
function collarPin(t, c) {
  for (const s of [-1, 1]) strip(t, [s * 0.11, 1.01, 0.089], [s * 0.02, 0.93, 0.14], 0.028, c);
}
export function classHat(h, k) {
  if (k === 'captain') {
    ell(h, 0, 0.065, 0.086, 0.169, 0.015, 0.161, paint('#46505a', 'leather', { size: 0.002 }));
    tube(
      h,
      [
        [0, 0.068, 0, 0.179, 0.163],
        [0, 0.098, 0, 0.19, 0.17],
      ],
      cloth('#435d73'),
      18,
    );
    patch(h, 0, 0.115, 0.176, 0.044, 0.035, metal('#d2b97a'));
  }
  if (k === 'engineer') {
    const c = paint('#cfb269', 'plastic', { size: 0.002, finish: 0.46 });
    brim(h, 0.068, 0.2, 0.19, c);
    ell(h, 0, 0.092, -0.006, 0.181, 0.126, 0.171, c);
    pipe(
      h,
      [
        [0, 0.19, 0.054, 0.012],
        [0, 0.223, -0.017, 0.012],
        [0, 0.196, -0.085, 0.01],
      ],
      c,
      6,
    );
  }
  if (k === 'burglar') {
    brim(h, 0.105, 0.195, 0.173, cloth('#8b7564'));
  }
  if (k === 'jenny') {
    const a = paint('#397578', 'hair', { size: 0.023 });
    for (const s of [-1, 1])
      tube(
        h,
        [
          [s * 0.098, 0.037, -0.125, 0.041],
          [s * 0.144, -0.037, -0.141, 0.055],
          [s * 0.183, -0.128, -0.132, 0.047],
          [s * 0.205, -0.173, -0.096, 0.012],
        ],
        a,
        9,
      );
  }
}
