// Original relief prints for Kanto houses. A handful of inks, a mountain contour, negative
// space in the water, and fine cut marks: the object on the wall is a print, not a game icon.
import { PI, TAU, arc, dice } from './kit.js';
const inks = ['#ded5b7', '#adae92', '#74877c', '#4c6764', '#354e4c'];
export function landscapePrint(put, w, h, edition = 0) {
  const rnd = dice(37 + edition * 19),
    W = w * 0.42,
    H = h * 0.385,
    poly = (c, pts, n) =>
      put(
        c,
        pts.map(([x, y]) => [x * W, y * H]),
        { plate: n, stock: 'paper' },
      ),
    line = (c, a, b, k, n) => {
      const dx = (b[0] - a[0]) * W,
        dy = (b[1] - a[1]) * H,
        l = Math.hypot(dx, dy) || 1,
        u = (-dy / l) * k,
        v = (dx / l) * k;
      put(
        c,
        [
          [a[0] * W - u, a[1] * H - v],
          [b[0] * W - u, b[1] * H - v],
          [b[0] * W + u, b[1] * H + v],
          [a[0] * W + u, a[1] * H + v],
        ],
        { plate: n, stock: 'paper' },
      );
    },
    mountain = (row, x) =>
      -0.06 -
      row * 0.12 +
      0.18 * Math.sin(x * (3 + row) + edition * 0.9) +
      0.078 * Math.sin(x * 11.3 + row * 4) +
      0.027 * Math.sin(x * 24.8 + row) +
      (row === 0 ? 0.49 * Math.exp(-4.9 * (x - 0.26) ** 2) : 0);
  poly(
    inks[0],
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    0,
  );
  const sx = edition % 2 ? -0.45 : 0.52,
    sy = 0.55;
  put('#b98a65', arc(sx * W, sy * H, H * 0.17, 0, TAU, 32), { plate: 1, stock: 'paper' });
  for (let row = 0; row < 3; row++) {
    const ridge = Array.from({ length: 48 }, (_, i) => {
      const x = -1 + (2 * i) / 47;
      return [x, mountain(row, x)];
    });
    for (let i = 0; i < ridge.length - 1; i++)
      poly(
        inks[row + 1],
        [[ridge[i][0], -0.55], ridge[i], ridge[i + 1], [ridge[i + 1][0], -0.55]],
        2 + row,
      );
    if (row < 2)
      for (let j = 0; j < 39; j++) {
        const x = rnd() * 1.88 - 0.94,
          y = mountain(row, x) - 0.013;
        line(
          inks[row],
          [x, y],
          [x - 0.018 - rnd() * 0.035, y - 0.05 - rnd() * 0.09],
          w * 0.0007,
          4 + row,
        );
      }
  }
  const coast = edition % 3 !== 1;
  poly(
    coast ? '#929e91' : '#a69e7b',
    [
      [-1, -1],
      [1, -1],
      [1, -0.36],
      [-1, -0.36],
    ],
    7,
  );
  for (let i = 0; i < 72; i++) {
    const x = rnd() * 1.9 - 0.95,
      y = -0.43 - rnd() * 0.53,
      len = (0.016 + 0.14 * rnd()) * (1 + 0.5 * -y);
    line(
      i % 4 === 0 ? inks[2] : inks[0],
      [x, y],
      [Math.min(0.99, x + len), y + (coast ? 0 : 0.024)],
      0.00085 * w,
      8,
    );
  }
  if (coast) {
    for (const [x, y, s] of [
      [0.2, -0.48, 1],
      [-0.41, -0.62, 0.65],
    ]) {
      poly(
        inks[4],
        [
          [x - 0.13 * s, y],
          [x + 0.12 * s, y + 0.014],
          [x + 0.08 * s, y - 0.032 * s],
          [x - 0.095 * s, y - 0.038 * s],
        ],
        9,
      );
      line(inks[4], [x, y], [x, y + 0.34 * s], 0.0012 * w, 9);
      poly(
        inks[0],
        [
          [x + 0.009, y + 0.3 * s],
          [x + 0.012, y + 0.054 * s],
          [x + 0.095 * s, y + 0.07 * s],
        ],
        10,
      );
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const x = -0.86 + j * 0.37;
      line(inks[4], [x, -0.98], [x + 0.32, -0.35], w * 0.0012, 9);
    }
  }
  // A windswept pine in the foreground leaves most of the view undisturbed.
  const px = -0.83;
  line(inks[4], [px, -0.97], [px + 0.16, -0.025], 0.006 * w, 11);
  for (let i = 0; i < 9; i++) {
    const f = i / 9,
      x = px + 0.16 * f,
      y = -0.77 + 0.08 * i,
      spread = 0.19 * (1 - 0.77 * f);
    line(inks[4], [x, y - 0.05], [x + spread * 0.8, y + 0.08], 0.0021 * w, 11);
    for (let j = 0; j < 3; j++)
      poly(
        inks[4],
        [
          [x - spread * 0.8 + j * spread * 0.36, y + 0.035],
          [x + j * spread * 0.35, y + 0.16 - j * 0.013],
          [x + spread * 0.17 + j * spread * 0.38, y + 0.056],
        ],
        12,
      );
  }
  poly(
    '#985b46',
    [
      [0.8, -0.91],
      [0.91, -0.91],
      [0.91, -0.73],
      [0.8, -0.73],
    ],
    13,
  );
  for (const dy of [-0.866, -0.808])
    line(inks[0], [0.822, dy], [0.881, dy + 0.014], 0.0012 * w, 14);
}
// The four hikers and railway at Red's house. Kept recognisable on the small, convex tube.
export function railway(put, w, h) {
  const sx = w * 0.5,
    sy = h * 0.5,
    poly = (c, p, level) =>
      put(
        c,
        p.map(([x, y]) => [x * sx, y * sy]),
        0.87,
        level,
      ),
    line = (c, a, b, k, level) => {
      const dx = (b[0] - a[0]) * sx,
        dy = (b[1] - a[1]) * sy,
        L = Math.hypot(dx, dy) || 1,
        u = (-dy / L) * k,
        v = (dx / L) * k;
      put(
        c,
        [
          [a[0] * sx - u, a[1] * sy - v],
          [b[0] * sx - u, b[1] * sy - v],
          [b[0] * sx + u, b[1] * sy + v],
          [a[0] * sx + u, a[1] * sy + v],
        ],
        0.87,
        level,
      );
    };
  poly(
    '#a1b6b5',
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    0,
  );
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 36; i++) {
      const x = i / 18 - 1,
        z = (i + 1) / 18 - 1,
        ridge = (k) =>
          0.29 - j * 0.19 + 0.16 * Math.sin(k * (3.7 + j) + j * 2.1) + 0.04 * Math.cos(k * 20 - j);
      poly(
        ['#869d97', '#667c71', '#4a6256'][j],
        [
          [x, -1],
          [z, -1],
          [z, ridge(z)],
          [x, ridge(x)],
        ],
        1 + j,
      );
    }
  poly(
    '#9b9077',
    [
      [-0.94, -1],
      [0.83, -1],
      [0.072, 0.14],
      [0.038, 0.14],
    ],
    4,
  );
  for (let i = 1; i < 18; i++) {
    const t = (i / 18) ** 2,
      y = 0.14 - 1.14 * t;
    line('#645d52', [0.051 - 0.9 * t, y], [0.053 + 0.74 * t, y], 0.0009 + 0.0045 * t, 5);
  }
  for (const s of [-1, 1]) {
    line('#514f46', [0.056 + s * 0.012, 0.14], [s * 0.69, -1], 0.004, 6);
    line('#b9b7a2', [0.056 + s * 0.012, 0.14], [s * 0.683, -1], 0.0018, 7);
  }
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 7,
      x = 0.1 + 0.87 * t * t,
      y = 0.11 - 0.4 * t * t,
      top = y + 0.79 * t;
    line('#4e5951', [x, y], [x, top], 0.001 + 0.002 * t, 5);
    line('#4e5951', [x - 0.065 * t, top - 0.032], [x + 0.065 * t, top - 0.032], 0.002, 5);
  }
  for (const [x, y, s, coat] of [
    [-0.2, -0.57, 0.35, '#78483f'],
    [-0.06, -0.43, 0.28, '#576869'],
    [0.087, -0.48, 0.31, '#bba27a'],
    [0.235, -0.585, 0.34, '#c2b69a'],
  ]) {
    poly(
      coat,
      [
        [x - s * 0.105, y + s * 0.14],
        [x - s * 0.078, y + s * 0.46],
        [x + s * 0.084, y + s * 0.47],
        [x + s * 0.118, y + s * 0.13],
      ],
      8,
    );
    line('#343e3c', [x - s * 0.046, y + s * 0.15], [x - s * 0.077, y - 0.005], 0.0045, 9);
    line('#343e3c', [x + s * 0.058, y + s * 0.14], [x + s * 0.098, y - 0.02], 0.0049, 9);
    put('#5c5141', arc(x * sx, (y + s * 0.54) * sy, s * 0.045, 0, TAU, 10, s * 0.057), 0.85, 9);
  }
  for (const sign of [-1, 1])
    poly(
      '#343d3c',
      [
        [-1, sign * 0.94],
        [1, sign * 0.94],
        [1, sign],
        [-1, sign],
      ],
      12,
    );
}
