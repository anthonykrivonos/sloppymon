// A few building-scale forms that need continuous relief rather than a coloured primitive.
import { PI, TAU, lit } from './kit.js';
import { dye } from './shell.js';
import { loft, model } from './sculpt.js';
export function fluted(r, col, x, z, rad, h) {
  const P = [],
    N = [],
    C = [],
    I = [],
    sectors = 80,
    levels = [0, 0.024, 0.39, 0.83, 0.98, 1];
  for (let j = 0; j < levels.length; j++)
    for (let i = 0; i < sectors; i++) {
      const t = levels[j],
        a = (TAU * i) / sectors,
        c = Math.cos(a),
        s = Math.sin(a),
        b = 0.5 + 0.5 * Math.cos(a * 16),
        fade = Math.min(1, t * 35, (1 - t) * 42),
        r0 = rad * (1 - 0.14 * t + 0.024 * Math.sin(PI * t)),
        rr = r0 * (1 - 0.055 * b * fade),
        dr = 0.44 * r0 * Math.sin(a * 16) * fade,
        k = dr / rr;
      P.push(x + c * rr, 0.32 + t * h, z + s * rr);
      N.push(c + k * s, (0.14 * rad) / h, s - k * c);
      C.push(...lit(col, 1 - 0.045 * b * fade));
      if (j) {
        const k = (j - 1) * sectors + i,
          n = (j - 1) * sectors + ((i + 1) % sectors);
        I.push(k, k + sectors, n + sectors, k, n + sectors, n);
      }
    }
  r.put('matte', P, N, C, I, null, { stock: 'marble' });
}
export function counterpane(r, w, col, fold) {
  const nx = 24,
    nz = 25,
    P = [],
    C = [],
    I = [];
  const spot = (u, v) => {
    const side = Math.max(0, (Math.abs(u) - 0.86) / 0.14),
      foot = Math.max(0, (v - 0.92) / 0.08),
      drop = Math.max(side, foot),
      ridge =
        0.013 * Math.sin(16 * u + 7 * v + 0.9 * Math.sin(21 * v)) * (0.25 + 0.65 * Math.abs(u)) +
        0.006 * Math.cos(27 * v + 3 * u),
      puff =
        0.013 *
        (0.5 + 0.5 * Math.cos((u + v * 0.88) * PI * 6)) *
        (0.5 + 0.5 * Math.cos((u - v * 0.88) * PI * 6));
    return [
      u * w * 0.51,
      -0.158 * drop + 0.516 + ridge + puff + 0.003 * Math.sin(u * 31) * foot,
      -0.436 + 1.456 * v,
    ];
  };
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const u = (2 * i) / nx - 1,
        v = j / nz,
        p = spot(u, v);
      P.push(...p);
      const c = v < 0.12 ? fold : col,
        k = 1 - 0.1 * (Math.abs(u) > 0.935 || v > 0.956) + 0.038 * Math.cos(v * 31 - u * 5);
      C.push(...lit(c, k));
      if (i && j) {
        const q = j * (nx + 1) + i;
        I.push(q - nx - 2, q, q - nx - 1, q - nx - 2, q - 1, q);
      }
    }
  model(r, col, P, I, C, { stock: 'linen', flow: [0, 0, 1] });
  for (const v of [0.1, 0.121, 0.948]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const p = spot(-1 + i / 12, v);
      p[1] += 0.0025;
      pts.push(p);
    }
    r.pipe(lit(v < 0.13 ? fold : col, 0.72), pts, 0.0025, { seg: 5, steps: 25 });
  }
  const linen = dye('linen', '#ddd8c7');
  loft(
    r,
    linen,
    [
      [-w * 0.372, 0.525, -0.74, 0.026, 0.014],
      [-w * 0.32, 0.547, -0.74, 0.157, 0.049],
      [-w * 0.18, 0.566, -0.732, 0.193, 0.07],
      [0, 0.565, -0.717, 0.203, 0.076],
      [w * 0.17, 0.564, -0.72, 0.198, 0.067],
      [w * 0.32, 0.549, -0.732, 0.154, 0.047],
      [w * 0.369, 0.52, -0.74, 0.032, 0.014],
    ],
    { right: [0, 0, 1], sides: 16, square: 2.9 },
  );
}
export function shoji(r, x, z, y, w, h) {
  const dark = dye('endgrain', '#594936'),
    paper = dye('paper', '#dbd3b9'),
    mid = dye('board', '#aa8f65');
  r.box(dark, x, y, z + 0.046, w, h, 0.09, { r: 0.007 });
  r.panel(paper, x, y + h / 2, w - 0.09, h - 0.09, z + 0.094);
  for (let i = 1; i < 6; i++)
    r.box(mid, x - w / 2 + (i * w) / 6, y + 0.047, z + 0.109, 0.022, h - 0.094, 0.034, {
      r: 0.002,
      flow: [0, 1, 0],
    });
  for (let i = 1; i < 5; i++)
    r.box(mid, x, y + (i * h) / 5, z + 0.126, w - 0.08, 0.021, 0.022, { r: 0.002 });
  r.box(dark, x, y - 0.049, z + 0.098, w + 0.095, 0.061, 0.15, { r: 0.005 });
}
// A portable tatami field laid in a staggered bond. Alternate mats turn 90 degrees; the dark
// woven heri is distinct from the rush surface. Flush with the existing battlefield markings.
export function matField(r, x, z, w, d, y) {
  const edge = dye('canvas', '#77775b');
  const rows = 4,
    cols = 5,
    rh = d / rows,
    cw = w / cols;
  for (let j = 0; j < rows; j++)
    for (let i = -1; i < cols; i++) {
      const xa = Math.max(-w / 2, -w / 2 + (i + (j % 2) * 0.5) * cw),
        xb = Math.min(w / 2, -w / 2 + (i + 1 + (j % 2) * 0.5) * cw);
      if (xb - xa < 0.05) continue;
      const xx = x + (xa + xb) / 2,
        zz = z - d / 2 + (j + 0.5) * rh,
        a = (i + j) & 1;
      r.rect(edge, xx, zz, xb - xa - 0.003, rh - 0.003, y);
      r.rect(
        dye('tatami', a ? '#b2a784' : '#c1b58e'),
        xx,
        zz,
        xb - xa - 0.039,
        rh - 0.021,
        y + 0.00035,
        { flow: a ? [1, 0, 0] : [0, 0, 1], feature: 0.0043 },
      );
    }
}
