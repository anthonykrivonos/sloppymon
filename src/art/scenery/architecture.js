import * as THREE from 'three';
import {
  PI,
  TAU,
  cache,
  forge,
  group,
  mesh,
  stock,
  madeOf,
  tint,
  box,
  cyl,
  beam,
  spar,
  stamp,
  disc,
  ring,
  roof,
  ink,
  timber,
  cream,
  brass,
  glass,
  glaze,
  lit,
} from './kit.js';

export function dome(
  g,
  x,
  y,
  z,
  rx,
  h,
  rz,
  c,
  { slit = false, ribs = false, patina = false } = {},
) {
  const geo = cache(`copper-dome:${slit}:${ribs}:${patina}`, () => {
    const o = forge(),
      seams = forge(),
      s = patina ? 56 : 16,
      n = patina ? 10 : 5,
      seamWidth = (s * 0.09) / 16,
      oxide = (i, j, v) => {
        const a = (i * TAU) / s,
          t = j / n,
          run = Math.sin(a * 13 + 0.72 * Math.sin(a * 3 + t * 5.4)),
          deep = 0.55 * run + 0.45 * Math.cos(a * 5 - t * 5.1),
          green = 0.5 + 0.5 * Math.sin(a * 9 + 1.0 * Math.sin(t * 7 + a * 3)),
          tone = (0.96 + 0.085 * deep) * v;
        // Rain carries the pale carbonate down from the standing seams. Thin places are
        // darker and browner where the underlying copper oxide shows through.
        return [
          tone * (1.08 - 0.18 * green),
          tone * (0.87 + 0.2 * green),
          tone * (0.81 + 0.23 * green),
        ];
      },
      p = (i, j) => {
        const a = (i / s) * TAU,
          b = (j / n) * PI * 0.5;
        return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
      };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < s; i++) {
        const a = p(i, j),
          b = p(i + 1, j),
          q = p(i + 1, j + 1),
          d = p(i, j + 1),
          v =
            slit && i >= Math.round(s / 16) && i < s / 8
              ? 0.27
              : patina
                ? 1
                : (i % 4 === 2 ? 0.85 : i % 3 === 1 ? 0.92 : 0.98) - 0.018 * ((j + i) % 3);
        const ca = patina ? oxide(i, j, v) : v * 0.94,
          cb = patina ? oxide(i + 1, j, v) : v * 0.95,
          cq = patina ? oxide(i + 1, j + 1, v) : v,
          cd = patina ? oxide(i, j + 1, v) : v;
        if (j === n - 1) o.tri(a, b, d, ca, cb, cd);
        else o.quad(a, b, q, d, ca, cb, cq, cd);
        if ((ribs && i % (s / 8) === 0) || (slit && (i === Math.round(s / 16) || i === s / 8))) {
          const e = p(i + seamWidth, j),
            f = p(i + seamWidth, j + 1),
            hi = (t) => [t[0] * 1.009, t[1] * 1.009, t[2] * 1.009];
          seams.quad(hi(a), hi(e), hi(f), hi(d), 1.02);
        }
      }
    return { field: o.done(50), seams: ribs || slit ? seams.done(50) : null };
  });
  // Exposed copper on the raised seams; the green carbonate skin on the old observatory
  // scatters light like a mineral coating, not polished green metal.
  if (geo.seams)
    mesh(
      g,
      geo.seams,
      stock('metal', patina ? '#9d8165' : c, { finish: 0.51 }),
      x,
      y,
      z,
      rx,
      h,
      rz,
    );
  return mesh(
    g,
    geo.field,
    stock(patina ? 'paint' : 'metal', c, { finish: patina ? 0.22 : 0.42 }),
    x,
    y,
    z,
    rx,
    h,
    rz,
  );
}
const archPts = [
  [-0.5, 0],
  [0.5, 0],
  [0.5, 0.59],
  ...Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 1) / 12) * PI;
    return [0.5 * Math.cos(a), 0.59 + 0.41 * Math.sin(a)];
  }),
];
export function arch(
  f,
  x,
  bottom,
  w,
  h,
  { z = 0.05, frame = timber, fill = glass, sash = cream, door = false } = {},
) {
  stamp(f, 'tall-arch', archPts, frame, x, bottom, z, w, h);
  const pane = stamp(
    f,
    'tall-arch',
    archPts,
    fill,
    x,
    bottom + 0.07,
    z + 0.018,
    w - 0.19,
    h - 0.18,
  );
  madeOf(pane, door ? 'wood' : 'glass');
  if (!door) lit(pane);
  if (door) {
    box(f, frame, x, bottom + h * 0.37, z + 0.041, 0.048, h * 0.73, 0.04);
    for (const s of [-1, 1]) {
      box(
        f,
        tint(fill, ink, 0.2),
        x + s * w * 0.226,
        bottom + h * 0.24,
        z + 0.045,
        w * 0.28,
        h * 0.27,
        0.036,
      );
      box(f, brass, x + s * 0.095, bottom + h * 0.46, z + 0.072, 0.063, 0.21, 0.065);
    }
  } else {
    box(f, sash, x, bottom + h * 0.44, z + 0.037, 0.054, h * 0.8, 0.043);
    box(f, sash, x, bottom + h * 0.46, z + 0.038, w - 0.14, 0.059, 0.045);
  }
  box(f, sash, x, bottom + h * 0.63, z + 0.038, w - 0.15, 0.05, 0.04);
  box(f, sash, x, bottom + h - 0.04, z + 0.05, w * 0.16, 0.19, 0.085);
  box(f, sash, x, bottom - 0.04, z + 0.03, w + 0.12, 0.1, 0.12);
}
export function column(g, x, z, lo, h, r, c, trim = c, square = false) {
  const n = square ? 4 : 12;
  const piece = (col, y, rad, ht, top = 1, bot = 1) => {
    const m = cyl(g, stock(square ? 'wood' : 'stone', col), x, y, z, rad, ht, n, top, bot);
    if (square) m.rotation.y = PI * 0.25;
  };
  piece(trim, lo + 0.1, r * 1.43, 0.2);
  piece(c, lo + 0.26, r * 1.27, 0.15, 0.86, 1);
  piece(c, lo + h * 0.51, r, h - 0.46, 0.81, 1);
  piece(trim, lo + h - 0.22, r * 1.1, 0.15, 1, 0.8);
  piece(trim, lo + h - 0.075, r * 1.39, 0.15);
}
export function chimney(
  g,
  x,
  top,
  z,
  { w = 0.67, d = w * 0.91, h = 1.8, brick = '#a4684c', cap = '#d9b68a', pipes = false } = {},
) {
  box(g, stock('brick', brick), x, top - h * 0.5, z, w, h, d);
  for (let j = 0; j < 3; j++) {
    const y = top - 0.28 - j * 0.33,
      dx = j % 2 === 0 ? -0.16 : 0.11;
    box(g, tint(brick, cream, 0.23), x + w * dx, y, z + d * 0.502, w * 0.28, 0.064, 0.035);
    box(g, tint(brick, ink, 0.16), x + w * 0.504, y - 0.11, z - d * dx, 0.033, 0.063, d * 0.33);
  }
  box(g, cap, x, top - 0.15, z, w + 0.12, 0.12, d + 0.13);
  box(g, tint(brick, ink, 0.16), x, top - 0.025, z, w + 0.2, 0.14, d + 0.18);
  box(g, '#514a47', x, top + 0.05, z, w * 0.64, 0.017, d * 0.63);
  if (!pipes) {
    const pot = stock('tile', tint(brick, ink, 0.16), { size: 0.15, finish: 0.2 });
    cyl(g, pot, x, top + 0.145, z, w * 0.24, 0.24, 10, 0.85, 1);
    cyl(g, pot, x, top + 0.265, z, w * 0.225, 0.048, 10);
    cyl(g, stock('rock', '#383330'), x, top + 0.291, z, w * 0.167, 0.008, 10);
  } else
    for (const s of [-1, 1]) {
      cyl(g, brick, x + s * w * 0.25, top + 0.2, z, w * 0.16, 0.3, 8);
      cyl(g, cap, x + s * w * 0.25, top + 0.37, z, w * 0.2, 0.08, 8);
    }
}
export function louver(f, x, y, w, h, c = ink, n = 4) {
  box(f, tint(c, ink, 0.3), x, y, 0.075, w, h, 0.14);
  for (let j = 0; j < n; j++) {
    const m = box(
      f,
      tint(c, cream, 0.29),
      x,
      y + ((j - (n - 1) / 2) * h) / n,
      0.154,
      w * 0.85,
      (h / n) * 0.41,
      0.073,
    );
    m.rotation.x = -0.26;
  }
}
export function awning(f, x, y, w, reach, c, other = cream, n = 7) {
  const drop = 0.31,
    angle = Math.atan2(drop, reach),
    len = Math.hypot(drop, reach),
    geo = cache('awning-edge', () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.5, 0.5);
      shape.lineTo(0.5, 0.5);
      shape.lineTo(0.5, 0);
      shape.quadraticCurveTo(0.5, -0.5, 0, -0.5);
      shape.quadraticCurveTo(-0.5, -0.5, -0.5, 0);
      shape.closePath();
      return new THREE.ShapeGeometry(shape, 4);
    });
  for (let i = 0; i < n; i++) {
    const xx = x + ((i - (n - 1) * 0.5) * w) / n,
      col = stock('cloth', i % 2 ? other : c, { flow: [0, 0, 1] }),
      m = box(f, col, xx, y - drop * 0.5, reach * 0.5, w / n + 0.002, 0.025, len);
    m.rotation.x = angle;
    mesh(f, geo, col, xx, y - drop - 0.12, reach + 0.016, w / n, 0.26, 1);
  }
  beam(
    f,
    stock('metal', '#687075'),
    [x - w * 0.5, y - drop - 0.015, reach],
    [x + w * 0.5, y - drop - 0.015, reach],
    0.026,
    1,
    7,
  );
  for (const s of [-1, 1])
    spar(
      f,
      stock('metal', '#747b75'),
      [x + s * w * 0.44, y - 0.6, 0.04],
      [x + s * w * 0.44, y - drop + 0.01, reach - 0.035],
      0.07,
    );
}
export function portico(f, x, w, h, reach, roofColor, postColor, tile = false) {
  const front = group(f, x, 0, reach);
  for (const s of [-1, 1]) {
    column(
      front,
      s * (w * 0.5 - 0.23),
      -0.13,
      0.16,
      h - 0.16,
      0.135,
      postColor,
      tint(postColor, cream, 0.22),
      true,
    );
    spar(
      front,
      postColor,
      [s * (w * 0.5 - 0.24), h - 0.61, -0.15],
      [s * (w * 0.5 - 0.71), h - 0.06, -0.15],
      0.095,
    );
  }
  box(f, postColor, x, h - 0.05, reach * 0.48, w, 0.18, reach + 0.2);
  if (tile)
    roof(f, x, h + 0.02, reach * 0.46, reach + 0.49, w + 0.25, 0.62, roofColor, {
      yaw: PI * 0.5,
      cols: 2,
      rows: 2,
      wall: tint(postColor, cream, 0.6),
    });
  else {
    box(f, roofColor, x, h + 0.075, reach * 0.46, w + 0.14, 0.16, reach + 0.28);
    box(f, brass, x, h - 0.01, reach - 0.014, w + 0.1, 0.05, 0.11);
  }
  return front;
}
export function clock(f, x, y, z, r) {
  disc(f, ink, x, y, z, r, 0.16, 16);
  disc(f, '#f5e6b3', x, y, z + 0.105, r * 0.84, 0.08, 16);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    const m = box(
      f,
      ink,
      x + Math.sin(a) * r * 0.65,
      y + Math.cos(a) * r * 0.65,
      z + 0.152,
      0.045,
      r * 0.16,
      0.027,
    );
    m.rotation.z = -a;
  }
  spar(f, ink, [x, y, z + 0.17], [x - r * 0.31, y + r * 0.16, z + 0.17], 0.065, 0.032);
  spar(f, ink, [x, y, z + 0.17], [x + r * 0.11, y + r * 0.48, z + 0.17], 0.041, 0.032);
  disc(f, brass, x, y, z + 0.182, r * 0.09, 0.045, 8);
}
export function ribs(f, x, y, w, h, metal = ink, n = 4) {
  const frame = stock('paint', metal, { finish: 0.46 });
  for (const s of [-1, 1]) box(f, frame, x, y + s * (h * 0.5 - 0.032), 0.079, w, 0.067, 0.13);
  for (let i = 0; i <= n; i++) {
    const edge = i === 0 || i === n,
      dx = (i / n - 0.5) * w + (i === 0 ? 0.022 : i === n ? -0.022 : 0);
    box(f, frame, x + dx, y, 0.079, edge ? 0.045 : 0.091, h - 0.13, 0.13);
  }
  for (let i = 0; i < n; i++) {
    const ww = w / n,
      xx = x + (i - (n - 1) * 0.5) * ww;
    glaze(f, xx, y, 0.126, ww - 0.09, h - 0.13);
  }
}
export function fascia(g, y, w, d, c, h = 0.17) {
  box(g, c, 0, y, 0, w, h, d);
}
