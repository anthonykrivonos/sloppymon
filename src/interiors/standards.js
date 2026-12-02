// Standards cut from broadcloth with a pointed hem. Field, woven border and device share
// the same deformed cloth surface; nothing sticks out through a fold as the camera passes.
import * as T from 'three';
import { PI, TAU, lit } from './kit.js';
import { dye } from './shell.js';
export function standard(r, x, y0, y1, z, w, hue, sigil, cy = (y0 + y1) * 0.5 + 0.11) {
  const span = y1 - y0,
    nx = 24,
    ny = 12,
    P = [],
    N = [],
    C = [],
    I = [],
    rocket = sigil === 'rocket',
    cloth = dye('canvas', hue),
    floss = dye('linen', rocket ? '#ad3e3c' : '#c4af7c'),
    silk = dye('linen', '#d4ceba'),
    point = (u, y) => {
      const t = Math.min(1, Math.max(0, (y1 - y) / span)),
        s = u / w + 0.5,
        wave =
          (0.022 + 0.026 * t) * Math.sin(s * PI * 4.6 + 0.33 * t) +
          0.011 * Math.sin(s * PI * 9.1 - 0.9 * t);
      return [
        x + u + 0.019 * Math.sin(t * 2.3) * Math.sin(s * PI) * w,
        y,
        z + 0.085 + wave + 0.02 * t * t,
      ];
    },
    normal = (u, y) => {
      const a = point(u + 0.003, y),
        b = point(u - 0.003, y),
        p = point(u, y + 0.003),
        q = point(u, y - 0.003),
        dx = -(a[2] - b[2]) / 0.006,
        dy = -(p[2] - q[2]) / 0.006,
        L = Math.hypot(dx, dy, 1);
      return [dx / L, dy / L, 1 / L];
    },
    draw = (colour, verts, idx, cols = []) =>
      r.put('matte', verts.p, verts.n, cols.length ? cols : colour, idx, null, {
        stock: colour.stock,
        flow: [0, 1, 0],
      });
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = (i / nx - 0.5) * w,
        foot = y0 + Math.abs(u / w) * 0.51,
        t = j / ny,
        y = foot + (y1 - foot) * t;
      P.push(...point(u, y));
      N.push(...normal(u, y));
      C.push(...lit(cloth, 0.9 + 0.065 * t + 0.035 * Math.cos((i / nx) * PI * 4.6)));
      if (i && j) {
        const k = j * (nx + 1) + i;
        I.push(k - nx - 2, k - nx - 1, k, k - nx - 2, k, k - 1);
      }
    }
  draw(cloth, { p: P, n: N }, I, C);
  // The pattern is clipped into strips before it goes on the folds. A concave stripe doesn't
  // need hundreds of tiny triangles, just vertices where the depth actually changes.
  const applique = (col, pts, lift = 0.0018) => {
    const p = [],
      n = [],
      ii = [],
      max = Math.max(0.068, w / 12),
      tris = T.ShapeUtils.triangulateShape(
        pts.map(([u, v]) => new T.Vector2(u, v)),
        [],
      );
    const emit = (a, b, c, depth) => {
      const edges = [
          [a, b, c],
          [b, c, a],
          [c, a, b],
        ],
        len = edges.map(([a, b]) => Math.abs(a[0] - b[0]) + 0.1 * Math.abs(a[1] - b[1])),
        longest = Math.max(...len);
      if (longest > max && depth < 8) {
        const [v0, v1, v2] = edges[len.indexOf(longest)],
          mid = [(v0[0] + v1[0]) / 2, (v0[1] + v1[1]) / 2];
        emit(v0, mid, v2, depth + 1);
        emit(mid, v1, v2, depth + 1);
        return;
      }
      const k = p.length / 3;
      for (const [u, y] of [a, b, c]) {
        const at = point(u, y);
        p.push(at[0], at[1], at[2] + lift);
        n.push(...normal(u, y));
      }
      ii.push(k, k + 1, k + 2);
    };
    for (const q of tris) emit(pts[q[0]], pts[q[1]], pts[q[2]], 0);
    if (ii.length) draw(col, { p, n }, ii);
  };
  const line = (col, pts, thick, lift = 0.0028) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1,
        u = (-dy / l) * thick * 0.5,
        v = (dx / l) * thick * 0.5;
      applique(
        col,
        [
          [a[0] - u, a[1] - v],
          [b[0] - u, b[1] - v],
          [b[0] + u, b[1] + v],
          [a[0] + u, a[1] + v],
        ],
        lift,
      );
    }
  };
  for (const side of [-1, 1]) {
    const u = side * w * 0.462;
    line(
      floss,
      [
        [u, y1 - 0.05],
        [u, y0 + 0.3],
        [0, y0 + 0.069],
      ],
      w * (rocket ? 0.006 : 0.011),
    );
    if (!rocket)
      line(
        floss,
        [
          [u - side * 0.024, y1 - 0.05],
          [u - side * 0.024, y0 + 0.322],
          [0, y0 + 0.1],
        ],
        w * 0.0045,
      );
  }
  const R = w * 0.305,
    xy = (a, b) => [a * R, cy + b * R],
    poly = (c, pts, levels) =>
      applique(
        c,
        pts.map(([a, b]) => xy(a, b)),
        levels,
      ),
    bar = (c, pts, width) =>
      line(
        c,
        pts.map(([a, b]) => xy(a, b)),
        width * R,
        0.0035,
      );
  if (rocket) {
    poly(floss, [
      [-0.73, -1],
      [-0.37, -1],
      [-0.37, -0.05],
      [-0.12, -0.05],
      [0.54, -1],
      [0.99, -1],
      [0.25, -0.005],
      [0.49, 0.084],
      [0.626, 0.265],
      [0.663, 0.51],
      [0.59, 0.746],
      [0.43, 0.911],
      [0.16, 1],
      [-0.73, 1],
    ]);
    poly(
      cloth,
      [
        [-0.36, 0.28],
        [0.13, 0.28],
        [0.286, 0.36],
        [0.305, 0.52],
        [0.205, 0.65],
        [0.05, 0.69],
        [-0.36, 0.69],
      ],
      0.005,
    );
  } else if (sigil === 'ice') {
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3,
        rot = (u, v) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
      bar(silk, [rot(0, 0), rot(0, 0.87)], 0.086);
      for (const s of [-1, 1]) bar(silk, [rot(s * 0.17, 0.7), rot(0, 0.5)], 0.058);
    }
  } else if (sigil === 'fist') {
    poly(silk, [
      [-0.74, 0.3],
      [-0.63, 0.57],
      [-0.4, 0.64],
      [-0.23, 0.7],
      [0.02, 0.63],
      [0.2, 0.68],
      [0.44, 0.58],
      [0.57, 0.6],
      [0.71, 0.47],
      [0.71, -0.11],
      [0.48, -0.36],
      [0.33, -0.72],
      [-0.46, -0.72],
      [-0.53, -0.44],
      [-0.75, -0.18],
    ]);
    for (let i = 0; i < 3; i++)
      bar(
        cloth,
        [
          [-0.32 + i * 0.28, 0.53],
          [-0.35 + i * 0.28, 0.23],
          [-0.25 + i * 0.28, 0.12],
        ],
        0.051,
      );
    bar(
      cloth,
      [
        [-0.65, -0.09],
        [-0.29, 0.05],
        [0.09, -0.02],
        [0.18, -0.17],
      ],
      0.065,
    );
  } else if (sigil === 'ghost') {
    poly(silk, [
      [-1, 0],
      [-0.61, 0.4],
      [-0.23, 0.65],
      [0.14, 0.58],
      [0.6, 0.38],
      [1, 0.04],
      [0.55, -0.32],
      [0.12, -0.46],
      [-0.37, -0.43],
      [-0.77, -0.25],
    ]);
    poly(
      cloth,
      Array.from({ length: 20 }, (_, i) => [
        0.235 * Math.cos((i * TAU) / 20),
        0.35 * Math.sin((i * TAU) / 20) + 0.05,
      ]),
      0.005,
    );
  } else if (sigil === 'dragon') {
    for (const s of [-1, 0, 1])
      poly(silk, [
        [s * 0.46 - 0.18, 0.76],
        [s * 0.46 + 0.12, 0.71],
        [s * 0.46 + 0.1, 0.25],
        [s * 0.46 + 0.23, -0.51],
        [s * 0.46 + 0.32, -0.9],
        [s * 0.46 - 0.014, -0.46],
        [s * 0.46 - 0.135, 0.11],
      ]);
  }
  if (!rocket && sigil !== 'plain') {
    for (const s of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const a = -1.08 + i * 0.22;
        pts.push([s * (0.025 + 1.15 * Math.cos(a)), 1.02 * Math.sin(a)]);
      }
      bar(floss, pts, 0.021);
      for (let i = 0; i < 7; i++) {
        const a = -0.99 + i * 0.23,
          px = s * (0.025 + 1.15 * Math.cos(a)),
          py = 1.02 * Math.sin(a);
        poly(floss, [
          [px, py],
          [px - s * 0.06, py + 0.17],
          [px + s * 0.07, py + 0.08],
        ]);
      }
    }
  }
  const metal = dye('brass', rocket ? '#888c84' : '#aa9161');
  r.rod(
    metal,
    [x - w * 0.57, y1 + 0.026, z + 0.087],
    [x + w * 0.57, y1 + 0.026, z + 0.087],
    0.019,
    { seg: 10 },
  );
  for (const hand of [-1, 1]) {
    r.ball(metal, x + hand * w * 0.578, y1 + 0.026, z + 0.087, 0.033, 0.032, 0.032, {
      seg: 10,
      rings: 5,
    });
    r.box(metal, x + hand * w * 0.41, y1 - 0.035, z + 0.045, 0.032, 0.13, 0.09, { r: 0.005 });
  }
}
