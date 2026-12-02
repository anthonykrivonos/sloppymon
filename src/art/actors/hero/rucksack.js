// Red's field rucksack. All cut pieces are fused into the existing torso draw. The camera
// sees the outer main panel (-Z); depth 1 is the curved pad that rests against his back.
import { Color } from 'three';
import { panelGeometry, paint } from '../kit.js';
import { cutPanel, piping as sewCord } from './cloth.js';
import { patternShape, strapU } from './cloth-load.js';
const pi = Math.PI,
  sin = Math.sin,
  abs = Math.abs,
  cutsAt =
    (d) =>
    (n, min = 4) =>
      Math.max(2, Math.ceil(min * (0.57 + 0.43 * d)), Math.round(n * d ** 1.15)),
  mix = (a, b, t) => a + (b - a) * t,
  sat = (t) => Math.max(0, Math.min(1, t)),
  smooth = (t) => ((t = sat(t)), t * t * (3 - 2 * t)),
  bell = (t, w) => Math.exp(-((t / w) ** 2)),
  blend = (a, b, t) => a.map((k, i) => mix(k, b[i], t)),
  colors = new Map(),
  tint = (key, value = 1) => {
    if (!colors.has(key)) colors.set(key, new Color(key).toArray());
    return colors.get(key).map((a) => a * value);
  },
  cloth = (size, finish, flow = [0.18, -1, 0.03]) =>
    paint('#ffffff', 'cloth', { size, finish, flow }),
  duck = cloth(0.00125, 0.24),
  bound = cloth(0.00084, 0.34),
  tape = cloth(0.0015, 0.28),
  thread = paint('#cfac77', 'cloth', { size: 0.00051, finish: 0.39 }),
  coil = paint('#a79372', 'metal', { size: 0.00145, finish: 0.54 }),
  slider = paint('#766950', 'metal', { size: 0.0018, finish: 0.62 }),
  saddle = paint('#ffffff', 'leather', { size: 0.0021, finish: 0.36 });

// A filled textile panel, not a scaled sphere. Warp ends short at the crowned top/foot;
// two darts at the corners take the spare width. The load rests lower on the left.
export function sackPanel(u, v, depth = 0) {
  const x = u * 2 - 1,
    y = v * 2 - 1,
    ax = abs(x),
    scallop = 1 - (0.134 + 0.027 * v) * abs(y) ** 3.5 * ax ** 2,
    width = 0.132 + 0.016 * sin(pi * (0.13 + 0.85 * v)) - 0.007 * v,
    xx = x * width * scallop + 0.0032 * y * (1 - 0.4 * ax),
    lo = 0.682 + 0.017 * ax ** 3 + 0.003 * x,
    hi = 1.003 - 0.03 * ax ** 2.5 - 0.005 * x,
    yy = mix(lo, hi, v),
    bias =
      0.0057 * bell(v - 0.81 - 0.2 * x, 0.068) * bell(x + 0.28, 0.65) -
      0.0042 * bell(v - 0.86 - 0.2 * x, 0.044) * bell(x + 0.28, 0.65) +
      0.0048 * bell(v - 0.24 + 0.23 * x, 0.05) * bell(x - 0.66, 0.32),
    // Side walls taper against the lumbar pad. Main zip and top anchors use these exact edges.
    belly = Math.max(0, 1 - x * x) * Math.max(0, 1 - y * y),
    out = -0.224 - 0.03 * belly - 0.006 * (1 - v) + 0.009 * v * v + bias,
    back = -0.132 + 0.039 * ax ** 1.6 - 0.005 * sin(pi * v),
    swell = 0.004 * sin(pi * depth);
  const p = [xx * (1 - 0.059 * depth) + x * swell, yy - 0.0045 * depth + y * swell, mix(out, back, depth)];
  // A high piece of kit props one shoulder of the crown. Spare duck crosses it
  // on the bias, then sinks into the empty span before the opposite side seam.
  // Cut the face, yoke, roof and zipper from the same shape. The rear pad, lift
  // handle roots, side seams and entire pocket-bearing area retain the old cut.
  if (v > 0.55 && depth < 0.67 && ax < 1) {
    const free = smooth((v - 0.55) / 0.38) * (1 - smooth((depth - 0.06) / 0.61)) * (1 - x * x),
      prop = bell(x + 0.49, 0.34), slack = bell(x - 0.24 - 0.13 * (1 - v), 0.53),
      line = v - 0.795 + 0.135 * x,
      lap = bell(x + 0.06, 0.76) * (bell(line, 0.081) - 0.62 * bell(line - 0.08, 0.058));
    p[0] -= free * 0.005 * slack;
    p[1] += free * (0.008 * prop - 0.038 * slack);
    p[2] += free * (0.027 * slack - 0.012 * prop - 0.016 * lap);
  }
  return p;
}
const rim = (edge, t) =>
  [
    [t, 0],
    [1, t],
    [1 - t, 1],
    [0, 1 - t],
  ][edge];
const onWall = (edge, t, depth, lift = 0) => {
  const [u, v] = rim(edge, t),
    p = sackPanel(u, v, depth);
  p[0] += (2 * u - 1) * lift;
  p[1] += (2 * v - 1) * lift;
  return p;
};
// Physical stitch lines on two different walls of the sack. Strap endpoints and bartacks
// sample the same lines, so neither end can drift away when the torso moves.
export function packDock(side, top, u) {
  // High roots are sewn into the body-facing panel, below the crown. The shoulder pad
  // descends to the bag rather than hanging between two level points like a cord.
  return top
    ? sackPanel(0.5 + side * (0.378 + 0.15 * (u - 0.5)), 0.827 + 0.04 * u, 1)
    : sackPanel(side === 1 ? 1 : 0, 0.135 + 0.078 * u, 0.69);
}
export function harnessPoint(half, u, t, lift = 0) {
  const { side, cut } = half,
    seat = (front, v) => cut(front, strapU(front, v, u), v, lift);
  if (t <= 0.12) {
    const k = t / 0.12,
      p = blend(packDock(side, true, u), seat(false, 0.77), k);
    p[0] += side * 0.003 * sin(pi * k);
    p[2] -= 0.005 * sin(pi * k);
    return p;
  }
  if (t <= 0.3) return seat(false, mix(0.77, 1, (t - 0.12) / 0.18));
  if (t <= 0.68) return seat(true, mix(1, 0.39, (t - 0.3) / 0.38));
  const sideV = 0.224 + 0.054 * (u - 0.5);
  if (t <= 0.81) {
    const k = (t - 0.68) / 0.13;
    return cut(true, mix(strapU(true, 0.39, u), 1, k), mix(0.39, sideV, k), lift);
  }
  if (t <= 0.86) {
    const k = (t - 0.81) / 0.05;
    return cut(false, 1 - 0.12 * k, sideV - 0.014 * k, lift);
  }
  const k = (t - 0.86) / 0.14,
    p = blend(cut(false, 0.88, sideV - 0.014, lift), packDock(side, false, u), k);
  p[0] += side * 0.012 * sin(pi * k);
  p[1] -= 0.002 * sin(pi * k);
  return p;
}
function suspension(g, half, N) {
  const piping = sewCord,
    face = (u, t) => {
      const pad = smooth(t / 0.11) * smooth((0.71 - t) / 0.22),
        crown = Math.max(0, sin(pi * u)) ** 0.65;
      return harnessPoint(half, u, t, 0.0016 + pad * (0.002 + 0.0058 * crown));
    },
    flip = half.side > 0,
    attach = (w, h, fn, col, brush, reverse = flip) =>
      panelGeometry(g, cutPanel(w, h, fn, col, reverse), brush);
  // Cut at actual turning points: no triangle shortcuts across shoulder, slider or side seam.
  const marks = [0, 0.12, 0.3, 0.56, 0.68, 0.81, 0.86, 1];
  for (let i = 1; i < marks.length; i++) {
    const lo = marks[i - 1],
      hi = marks[i],
      padded = hi <= 0.56,
      p = (u, v) => face(u, mix(lo, hi, v));
    attach(
      // Four intervals describe a padded cross-section; the flat web needs two.
      // Preserve every turning point rather than drawing one strip across the corner.
      N(padded ? 4 : hi <= 0.68 ? 3 : 2, 2),
      N(Math.ceil(34 * (hi - lo)), 2),
      p,
      (u) =>
        tint(
          padded ? '#916a48' : '#74563e',
          0.79 + 0.21 * sin(pi * u) + 0.16 * bell(abs(u - 0.5) - 0.36, 0.07),
        ),
      tape,
    );
    for (const edge of [0, 1]) {
      const wall = (u, v) =>
        blend(harnessPoint(half, edge, mix(lo, hi, v), -0.0001), p(edge, v), u);
      attach(
        1,
        N(Math.ceil(26 * (hi - lo)), 2),
        wall,
        () => tint('#624b3b'),
        bound,
        edge === 0 ? !flip : flip,
      );
    }
    if (padded && N(10) > 4)
      for (const u of [0.11, 0.89])
        piping(g, (t) => p(u, t), N(Math.ceil(25 * (hi - lo)), 2), 0.00074, thread);
  }
  // Two square slider bars and short sides on the narrower web. The harness below it wraps
  // the flank and is caught in the side seam, instead of ending as a painted strip mid-back.
  for (const t of [0.619, 0.635, 0.66])
    piping(g, (u) => harnessPoint(half, 0.02 + 0.96 * u, t, 0.0064), 2, 0.0022, slider);
  for (const u of [0.02, 0.98])
    piping(g, (t) => harnessPoint(half, u, mix(0.619, 0.66, t), 0.0064), 2, 0.0022, slider);
}
function pocketUV(u, v) {
  const x = 2 * u - 1,
    y = 2 * v - 1;
  return [
    0.5 + 0.398 * x * (1 - 0.112 * abs(y) ** 3),
    0.068 + 0.417 * v + 0.033 * abs(x) ** 3 * (1 - v) + 0.018 * x * v - 0.01 * (1 - x * x) * v,
  ];
}
function pocket(u, v, depth = 0) {
  const a = sackPanel(...pocketUV(u, v)),
    x = 2 * u - 1,
    y = 2 * v - 1,
    dart =
      0.0068 * bell(v - 0.21 - 0.14 * x, 0.1) * bell(x + 0.55, 0.39) -
      0.0046 * bell(v - 0.3 - 0.14 * x, 0.066) * bell(x + 0.55, 0.39),
    outside = 0.014 + 0.018 * (1 - x * x) + 0.009 * (1 - y * y) + dart;
  a[2] -= outside * (1 - depth);
  a[1] -= 0.006 * (1 - depth) * (1 - y * y);
  a[0] += x * 0.002 * sin(pi * depth);
  return a;
}
// Soft contents settle against the lower outer panel when a foot takes weight. At the
// two lower docks, shoulder dock and back pad this displacement is exactly zero.
export function sackLoad(x, y, z) {
  const free = smooth((-z - 0.157) / 0.097) * smooth((0.989 - y) / 0.19),
    // The footfall seats the loose crown inward while the heavier lower pocket
    // moves outward. Nothing below the name tape or on the back pad is retimed.
    crown = y > 0.896 ? smooth((y - 0.896) / 0.064) * smooth((-z - 0.168) / 0.033) *
      bell(x - 0.031, 0.063) : 0;
  return [0.0026 * free, -0.0125 * free - 0.0078 * crown,
    -0.007 * free * (0.9 + (0.1 * x) / 0.15) + 0.0058 * crown];
}
function settle(g) {
  return patternShape(g, 'redPackLoad', sackLoad);
}
export function redRucksack(g, detail, halves) {
  const N = cutsAt(detail),
    piping = (group, fn, count, r, brush) => sewCord(group, fn, count, r, brush, settle),
    piece = (w, h, fn, col, brush, flip = false) =>
      panelGeometry(g, settle(cutPanel(w, h, fn, col, flip)), brush);
  for (const half of halves) suspension(g, half, N);
  piece(
    N(20, 10),
    N(19, 10),
    (u, v) => sackPanel(u, v),
    (u, v) => {
      const x = 2 * u - 1;
      return tint(
        '#c29a60',
        0.95 +
          0.1 * bell(v - 0.76 - 0.15 * x, 0.13) -
          0.12 * bell(v - 0.52, 0.09) -
          0.16 * bell(v - 0.2, 0.2) +
          0.09 * abs(x) ** 3,
      );
    },
    duck,
    true,
  );
  piece(
    // Closed, body-facing pad. The load deformation is pinned on this surface.
    N(5, 3),
    N(3, 2),
    (u, v) => sackPanel(u, v, 1),
    () => tint('#746148'),
    duck,
  );
  // Returned yoke. Its lower seam sweeps off the supporting corner into the
  // slack side; the turned edge and its stitching follow the same loaded cloth.
  const yoke = (u, v) => {
    const x = 2 * u - 1,
      low = 0.753 + (1 - x * x) * (0.095 - 0.071 * bell(x - 0.21, 0.52)) + 0.018 * x,
      p = sackPanel(u, mix(low, 1, v));
    p[2] -= 0.0021 + 0.004 * (1 - v) ** 2 + 0.0035 * bell(x + 0.56 - 0.2 * v, 0.2) * sin(pi * v);
    return p;
  };
  piece(
    N(18, 8),
    N(6, 3),
    yoke,
    (u, v) => tint('#b79360', 0.94 + 0.11 * v + 0.06 * sin(pi * u)),
    bound,
    true,
  );
  piping(g, (u) => yoke(u, 0.035), N(22, 11), 0.00135, thread);
  for (let edge = 0; edge < 4; edge++) {
    // The deeper, darker side wall and its turned welt stay readable in a 3/4 gait frame.
    piece(
      N(18, 9),
      // The crown roof (edge 2) keeps its full sag profile. The other gussets
      // are nearly ruled surfaces, especially underneath the reinforced foot.
      N(edge === 2 ? 7 : edge === 0 ? 2 : 3, edge === 2 ? 4 : 2),
      (u, v) => onWall(edge, u, v),
      (u, v) =>
        tint(
          edge === 0 ? '#88714d' : '#ae8755',
          0.96 -
            0.21 * smooth((v - 0.64) / 0.35) -
            0.08 * bell(v - 0.16, 0.13) +
            0.055 * sin(pi * u),
        ),
      duck,
    );
    if (detail >= 0.48)
      piping(
        g,
        (t) => onWall(edge, t, 0.022, 0.001),
        N(18, 9),
        0.0023,
        paint('#b59464', 'cloth', { size: 0.00085, finish: 0.35 }),
      );
    if (edge !== 0) {
      const l = edge === 1 ? 0.32 : 0,
        h = edge === 3 ? 0.68 : 1,
        at = (u, v) => onWall(edge, mix(l, h, u), mix(0.24, 0.365, v), 0.0014);
      piece(N(18, 9), 2, at, (u, v) => tint('#715f48', 0.88 + 0.16 * abs(2 * v - 1)), tape);
      if (detail >= 0.48)
        piping(g, (t) => onWall(edge, mix(l, h, t), 0.304, 0.0029), N(23, 10), 0.00125, coil);
    }
  }
  // A separately cut bellows pocket. Its corners return to the main panel; its lip projects
  // over a recessed opening. These are real surfaces, not drawn parallel lines on one slab.
  piece(
    N(19, 9),
    N(12, 6),
    (u, v) => pocket(u, v),
    (u, v) =>
      tint(
        '#bd8d52',
        0.87 +
          0.14 * v +
          0.16 * bell(abs(2 * u - 1) - 0.63, 0.25) * bell(v - 0.34, 0.23) -
          0.17 * bell(v - 0.85, 0.12),
      ),
    duck,
    true,
  );
  for (let edge = 0; edge < 4; edge++) {
    piece(
      N(14, 6),
      2,
      (u, v) => pocket(...rim(edge, u), v),
      (u, v) => tint('#987748', 0.84 + 0.11 * v - 0.21 * bell(v - 0.59, 0.17)),
      duck,
    );
    if (edge !== 2 && detail >= 0.48)
      piping(
        g,
        (t) => pocket(...rim(edge, t), 0.022),
        N(13, 6),
        0.00155,
        paint('#c09b64', 'cloth', { size: 0.0009, finish: 0.31 }),
      );
  }
  const mouth = (u, v) => {
    const x = 2 * u - 1,
      p = pocket(0.036 + 0.928 * u, 0.846 + 0.07 * v + 0.039 * x * x);
    p[2] -= 0.0022;
    return p;
  };
  piece(N(19, 9), 3, mouth, () => tint('#67533d'), tape, true);
  piping(g, (u) => mouth(u, 0.4), N(21, 9), 0.00155, coil);
  const lip = (u, v) => {
    const x = 2 * u - 1,
      row = 0.91 + 0.14 * v + 0.043 * x * x,
      p = pocket(0.014 + 0.972 * u, Math.min(1, row), 0.05 + 0.71 * v);
    p[1] += 0.024 * v - 0.0048 * (1 - v) * (1 - x * x);
    p[2] -= 0.0046 * (1 - v) + 0.002;
    return p;
  };
  piece(N(19, 9), 4, lip, (u, v) => tint('#bf955e', 0.93 + 0.1 * v), bound, true);
  piping(g, (t) => lip(t, 0.05), N(20, 9), 0.00165, thread);
  // Small leather tab at the mouth, hanging a little off vertical, with a hollow ring.
  const pull = (x, y, z) => {
    const p = mouth(0.8, 0.48);
    return [p[0] + x, p[1] + y, p[2] + z - 0.004];
  };
  piping(
    g,
    (t) => pull(0.0045 * Math.cos(2 * pi * t), 0.005 * sin(2 * pi * t), 0),
    N(12, 7),
    0.00145,
    slider,
  );
  const tab = (u, v) =>
    pull((u - 0.5) * 0.008 + 0.008 * v, -0.003 - 0.028 * v, -0.0045 * sin(pi * v) - 0.002 * v);
  piece(3, 5, tab, () => tint('#725641'), saddle);
  piece(
    3,
    5,
    (u, v) => {
      const p = tab(u, v);
      p[2] -= 0.0016;
      return p;
    },
    () => tint('#805e44'),
    saddle,
    true,
  );
  // The main coil stops on the side gusset, with a short folded tab that casts a real edge.
  const zipEnd = (u, v) => {
    const p = onWall(3, 0.26 + 0.08 * v, 0.29 + 0.105 * (u - 0.5) + 0.105 * v, 0.0042);
    p[0] -= 0.004 * sin(pi * v);
    return p;
  };
  piece(3, 6, zipEnd, () => tint('#806044'), saddle);
  piping(g, (u) => zipEnd(u, 0.08), 5, 0.0021, slider);
  // Reinforced foot: a second, darker cut of waxed duck wraps from the bottom seam onto the
  // corners. Its curved top line follows the contents of the sack, not a horizontal decal.
  const boot = (u, v) => {
    const p = sackPanel(u, 0.007 + v * (0.063 + 0.073 * abs(2 * u - 1) ** 2));
    p[2] -= 0.0017;
    return p;
  };
  piece(N(19, 9), 4, boot, (u, v) => tint('#8c6e4c', 0.96 + 0.11 * v), duck, true);
  // Woven name tape is sewn into the panel above the pocket, not printed on a badge.
  const label = (u, v) => {
    const p = sackPanel(0.365 + 0.201 * u, 0.635 + 0.056 * v + 0.011 * u);
    p[2] -= 0.0018;
    return p;
  };
  piece(8, 3, label, (u, v) => tint('#8f7251', 0.9 + 0.12 * bell(v - 0.84, 0.19)), saddle, true);
  for (const u of [0.07, 0.93]) piping(g, (t) => label(u, 0.17 + 0.66 * t), 2, 0.00075, thread);
  // A folded web handle with a real opening; its two roots sink into the same crown seam.
  const handle = (u, t) => {
    const p = sackPanel(mix(0.34, 0.66, t), 1, 0.72 + 0.102 * (u - 0.5)),
      k = Math.max(0, sin(pi * t));
    p[1] += 0.031 * k ** 0.71 - 0.002;
    p[2] -= 0.005 * k;
    return p;
  };
  piece(3, N(13, 8), handle, () => tint('#806145'), tape);
  piece(
    3,
    N(13, 8),
    (u, t) => {
      const p = handle(u, t);
      p[1] -= 0.0025;
      return p;
    },
    () => tint('#70543c'),
    tape,
    true,
  );
}
