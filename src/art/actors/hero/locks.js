// Red's clipped undercut and loose top, in the coordinates of HIS fitted head. The undercut,
// fine edge packets and larger overlapping locks share the donor RGBA sheet and a single draw.
import { templeLock } from './temples.js';
const tau = 2 * Math.PI,
  mix = (a, b, t) => a + (b - a) * t,
  sat = (t) => Math.min(1, Math.max(0, t)),
  ease = (t) => ((t = sat(t)), t * t * (3 - 2 * t));
const az = (a) => Math.acos(Math.max(-1, Math.min(1, Math.cos(a))));
// Horizontal sections of the actual skull (not an ellipsoid or a second hat). Ignore the pinna
// in the temple section: the edge must run in FRONT OF or ABOVE it, not hoop around the ear.
const heights = [-0.75, -0.58, -0.4, -0.2, 0, 0.18, 0.37, 0.55];
const skull = [
  [0.97, 0.93, 0.82, 0.69, 0.64, 0.66, 0.66, 0.63, 0.59, 0.574],
  [1.04, 0.97, 0.94, 0.85, 0.74, 0.69, 0.67, 0.63, 0.59, 0.585],
  [1.04, 0.97, 1.02, 0.94, 0.84, 0.77, 0.74, 0.69, 0.65, 0.65],
  [1.03, 0.97, 1.04, 0.98, 0.92, 0.86, 0.86, 0.84, 0.8, 0.815],
  [0.97, 0.97, 1.02, 0.97, 0.92, 0.9, 0.91, 0.91, 0.895, 0.906],
  [0.993, 1.025, 1.017, 0.951, 0.911, 0.904, 0.907, 0.941, 0.925, 0.923],
  [0.967, 0.995, 0.965, 0.921, 0.886, 0.871, 0.891, 0.917, 0.902, 0.911],
  [0.883, 0.896, 0.878, 0.848, 0.826, 0.809, 0.837, 0.849, 0.837, 0.83],
];
function radius(y, a) {
  let h = 1;
  while (h < heights.length - 1 && y > heights[h]) h++;
  const f = sat((y - heights[h - 1]) / (heights[h] - heights[h - 1])),
    u = (az(a) * 9) / Math.PI,
    j = Math.min(8, Math.floor(u)),
    col = (row) => mix(row[j], row[j + 1], u - j);
  return mix(col(skull[h - 1]), col(skull[h]), f);
}
const hairline = [
  [0, 0.18],
  [0.27, 0.137],
  [0.53, 0.115],
  [0.74, 0.099],
  [0.98, 0.115],
  [1.14, 0.057],
  [1.29, -0.16],
  [1.4, -0.115],
  [1.53, 0.037],
  [1.73, 0.046],
  [1.91, -0.005],
  [2.07, -0.14],
  [2.22, -0.35],
  [2.48, -0.5],
  [2.79, -0.57],
  [Math.PI, -0.59],
];
function edge(a) {
  const x = az(a);
  let i = 1;
  while (i < hairline.length - 1 && hairline[i][0] < x) i++;
  const [l, h] = [hairline[i - 1], hairline[i]];
  return mix(l[1], h[1], ease((x - l[0]) / (h[0] - l[0])));
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function croppedRoots(x, y, z) {
  const a = Math.atan2(x, z + 0.04),
    angle = az(a),
    r = Math.hypot(x, z + 0.04),
    line = edge(a) + 0.038 * Math.sin(6 * a + 0.3);
  // Do not ink the auricle. The short crop only grows on the scalp behind the external ear.
  const ear =
    ease((angle - 1.4) / 0.15) *
    ease((2.11 - angle) / 0.18) *
    ease((0.13 - y) / 0.16) *
    ease((r - radius(y, a) - 0.008) / 0.047);
  const fringeLine =
    0.253 + 0.029 * Math.cos(3 * a - 0.4) + 0.013 * Math.sin(8 * a + 0.6) - 0.032 * angle;
  const fringe = ease((y - fringeLine + 0.038) / 0.073) * (1 - ease((angle - 1.0) / 0.37));
  return (
    Math.max(fringe, ease((angle - 0.91) / 0.43) * ease((y - line + 0.105) / 0.208)) * (1 - ear)
  );
}
export function cutHair(data, detail) {
  const { pos, nor, uv, index } = data,
    P = [],
    N = [],
    U = [],
    D = [],
    C = [],
    I = [],
    seen = new Map();
  let rng = 581677;
  const random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  function add(p, n, u, d, c) {
    const i = P.length / 3;
    P.push(...p);
    N.push(...n);
    U.push(...u);
    D.push(...d);
    C.push(...c);
    return i;
  }
  function shorten(id) {
    if (seen.has(id)) return seen.get(id);
    let x = pos[3 * id] / 16000,
      y = pos[3 * id + 1] / 16000,
      z = pos[3 * id + 2] / 16000 + 0.04;
    const a = Math.atan2(x, z),
      sn = Math.sin(a),
      cs = Math.cos(a),
      side = ease((az(a) - 0.87) / 0.4),
      old = Math.hypot(x, z);
    y += 0.08 * ease((-0.1 - y) / 0.46) * side;
    const line = edge(a) + 0.045 * Math.sin(6 * a + 0.3),
      temple = ease((az(a) - 0.87) / 0.22) * (1 - ease((az(a) - 1.54) / 0.29)),
      fade = ease((y - line - 0.032 - 0.052 * temple) / (0.17 + 0.035 * temple)),
      skullR = radius(y, a),
      limit = skullR - 0.01 + fade * 0.047,
      r = old - (1 - 0.1 * fade) * Math.max(0, old - limit) * side;
    const d = [-0.27 * cs, -0.95, 0.27 * sn - 0.12],
      c = 0.97 + 0.14 * (1 - ease((y + 0.35) / 0.52));
    let i = add(
      [sn * r, y, -0.04 + cs * r],
      [nor[3 * id] / 127, nor[3 * id + 1] / 127, nor[3 * id + 2] / 127],
      [uv[2 * id] / 65535, uv[2 * id + 1] / 65535],
      d,
      [c * 1.06, c, c * 0.94, 1 - side * (1 - fade)],
    );
    seen.set(id, i);
    return i;
  }
  for (let j = 0; j < index.length; j += 3) {
    const ids = [index[j], index[j + 1], index[j + 2]];
    // The UV island at the right is the former loose fringe, not the donor undercut. Replace it;
    // don't pile new alpha sheets on top of the old edge. Nothing above here shows under the cap.
    if (
      ids.some((i) => uv[2 * i] > 0.80001 * 65535) ||
      ids.every((i) => {
        const angle = az(Math.atan2(pos[3 * i], pos[3 * i + 2] + 0.04 * 16000));
        return pos[3 * i + 1] > (0.43 - (angle > 0.35 && angle < 1.79 ? 0.057 : 0)) * 16000;
      })
    )
      continue;
    I.push(...ids.map(shorten));
  }
  const tier = detail >= 0.8 ? 0 : detail >= 0.48 ? 1 : 2;
  function lock(end, yEnd, shift, width, layer, seed) {
    const a = wrap(end),
      fore = az(a) < 1.24,
      steps = tier === 0 ? (layer === 2 ? 3 : 5) : tier === 1 ? 3 : 2,
      cols = tier === 0 && layer !== 2 ? 3 : 2,
      slot = seed % 8,
      base = P.length / 3,
      rnd = random(),
      // Roots disappear under the actual lower crown; outer layers fall OVER the donor, not through it.
      top =
        layer === 3
          ? mix(0.32, 0.36, rnd)
          : layer === 2
            ? mix(0.26, 0.38, rnd)
            : mix(0.37, 0.49, rnd),
      bow = fore ? 0.037 : 0.06,
      baseR = layer === 3 ? 0.019 : layer === 1 ? 0.055 : layer === 2 ? 0.068 : 0.043,
      tint = (layer === 0 ? 0.99 : layer === 1 ? 1.25 : 1.34) * (0.92 + 0.19 * random()),
      wave = 0.086 * (random() - 0.5),
      taper = layer === 2 ? 0.1 : layer === 1 ? 0.34 : 0.45;
    if (az(a) > 0.35 && az(a) < 1.79) {
      templeLock(add, I, radius, { a, yEnd, width, top, tint, layer, slot, seed, tier, rnd });
      return;
    }
    function at(t, s) {
      const h = fore ? t * (0.67 + 0.33 * t) : t * (1.14 - 0.14 * t),
        a0 = end - shift * (1 - h) + wave * Math.sin(t * Math.PI),
        ww = width * mix(1, taper, Math.pow(t, 1.1)),
        angle = a0 + s * ww,
        y = mix(top, yEnd, t) + s * 0.006 * t * (1 - t),
        cap = ease((y - 0.215) / 0.2),
        // Compression at the hat then lift at the bend and separation again at the free tip. A
        // soft ridge across the packet changes its normal and breaks the old smooth cap highlight.
        rr =
          radius(y, angle) +
          baseR +
          bow * Math.sin(t * Math.PI) +
          (0.011 + 0.009 * rnd) * t +
          0.021 * (1 - s * s) * (1 - 0.6 * t) -
          (0.135 + baseR) * cap;
      return [Math.sin(angle) * rr, y, -0.04 + Math.cos(angle) * rr];
    }
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      for (let i = 0; i < cols; i++) {
        const s = (2 * i) / (cols - 1) - 1,
          pp = at(t, s),
          lo = at(Math.max(0, t - 0.002), s),
          hi = at(Math.min(1, t + 0.002), s),
          left = at(t, s - 0.002),
          right = at(t, s + 0.002),
          d = hi.map((v, k) => v - lo[k]),
          cross = right.map((v, k) => v - left[k]),
          n = [
            d[1] * cross[2] - d[2] * cross[1],
            d[2] * cross[0] - d[0] * cross[2],
            d[0] * cross[1] - d[1] * cross[0],
          ],
          u = (1024 + (slot % 2) * 128 + 1 + (i / (cols - 1)) * 126) / 1280,
          v = 1 - (Math.floor(slot / 2) * 256 + 1 + t * 254) / 1024;
        add(pp, n, [u, v], d, [tint * 1.13, tint * 1.015, tint * 0.9, 1]);
        if (i && j) {
          const e = base + j * cols + i;
          I.push(e - cols - 1, e - 1, e, e - cols - 1, e, e - cols);
        }
      }
    }
  }
  // A broken, asymmetric side part. The front lobes sweep to either side; a few shorter packets
  // cross the longer ones. Above each ear the crop is deliberately short, revealing the helix.
  const n = [58, 43, 29][tier];
  for (let i = 0; i < n; i++) {
    const end = -Math.PI + (tau * (i + 0.28 * (random() - 0.5))) / n,
      a = wrap(end),
      f = az(a) < 1.22,
      part = ease((a + 0.65) / 0.34),
      sweep = f ? mix(-0.34, 0.6, part) : 0.27 * Math.sin(a + 0.26),
      y = edge(end) + 0.046 * Math.sin(4 * a - 0.73) + (random() - 0.5) * 0.09;
    lock(
      end,
      y,
      sweep + (random() - 0.5) * 0.1,
      (f ? 0.115 : 0.136) * (1 + 0.22 * random()) * (tier === 2 ? 1.49 : tier === 1 ? 1.19 : 1),
      0,
      i,
    );
  }
  const count = [39, 23, 10][tier];
  for (let i = 0; i < count; i++) {
    const end = -Math.PI + (tau * (i + 0.44 + 0.25 * (random() - 0.5))) / count,
      a = wrap(end),
      f = az(a) < 1.18,
      sweep = f ? mix(-0.24, 0.53, ease((a + 0.65) / 0.34)) : 0.24 * Math.sin(a + 0.42),
      y = edge(a) + 0.066 * Math.sin(a * 4 - 0.6) + (random() - 0.42) * 0.12 + (f ? -0.043 : 0.018);
    lock(end, y, sweep, (f ? 0.058 : 0.08) * (0.86 + 0.37 * random()), 1, 3 + i);
  }
  if (tier === 0)
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI + (tau * (i + 0.4 * random())) / 18;
      lock(a, edge(a) - 0.029 - 0.041 * random(), 0.18 * Math.sin(a + 0.36), 0.023, 2, i + 5);
    }
  // These broad sections lie against the forehead. They link the visible roots underneath
  // the visor, separating only at their free ends; individual flyaways are not the entire cut.
  const forelock = [
    [-1.09, 0.061, -0.22, 0.21],
    [-0.85, 0.139, -0.18, 0.25],
    [-0.64, 0.152, 0.11, 0.22],
    [-0.41, 0.137, 0.35, 0.23],
    [-0.12, 0.17, 0.42, 0.25],
    [0.14, 0.164, 0.46, 0.25],
    [0.4, 0.119, 0.4, 0.23],
    [0.67, 0.125, 0.36, 0.24],
    [0.95, 0.11, 0.25, 0.2],
    [1.13, 0.057, 0.17, 0.16],
  ];
  for (let i = 0; i < forelock.length; i += tier === 2 ? 2 : 1) {
    const [a, y, s, w] = forelock[i];
    lock(a, y, s, w, 3, i + 2);
  }
  return { P, N, U, D, C, I };
}
