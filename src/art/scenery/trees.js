import * as THREE from 'three';
import { PI, TAU, cache, mesh, random } from './kit.js';
import { soft, limb, curve, ramp, smoothstep, mixPaint } from './soft.js';
import { components } from './pigment.js';
import { crownSprays, crownGeometry, slenderFork } from './crown-shoots.js';
import { along, between, unit, twig, farTwig, spray, corolla, fan, leafyShoot } from './foliage.js';

// Retain the planted trunk centres, lean and crown envelopes. Close and distant models grow
// from the same scaffold: no camera-facing cards or rotated silhouettes on a change of LOD.
const LEAF = {
  oak: ramp('#36472e', '#526438', '#738349', '#91a260', '#adba7b'),
  birch: ramp('#42583a', '#637d46', '#849b58', '#a2b474', '#bdc78e'),
  forest: ramp('#243c30', '#394f36', '#546b43', '#738451', '#929e66'),
  sakura: ramp('#966c70', '#c8969c', '#dfb5bc', '#edd0d3', '#f3e5df'),
  pine: ramp('#273f37', '#3d5649', '#58715b', '#718968', '#8e9b79'),
  palm: ramp('#304f38', '#476f49', '#688854', '#8ca468', '#aabd81'),
  bush: ramp('#324d38', '#506840', '#708449', '#92a062', '#adba78'),
  dusk: ramp('#263e31', '#3b5740', '#576e49', '#768855', '#92a16b'),
};
const BARK = {
  oak: ramp('#463f35', '#625a48', '#817962', '#a49a80'),
  birch: ramp('#847f72', '#aba99a', '#cccabd', '#dfdfd1'),
  forest: ramp('#36362d', '#514b3e', '#69654f', '#8b846a'),
  sakura: ramp('#433635', '#645048', '#82695b', '#9e8371'),
  pine: ramp('#443d32', '#675043', '#8d6e58', '#aa9273'),
  palm: ramp('#695a44', '#87785c', '#a59677', '#bfb599'),
  dead: ramp('#514a40', '#71695d', '#918879', '#afa797'),
};
const BLOOM = {
  pink: ramp('#dc7f99', '#eeadbf', '#f6cfdb'),
  gold: ramp('#bd8722', '#e5b141', '#fae09b'),
  white: ramp('#c6c4b8', '#edeadf', '#fffdf5'),
  red: ramp('#b73939', '#da5b53', '#f09a89'),
};
const bounds = {
  oak: [
    [-2.29, 2.57, -2.26, 2.68, 6.72],
    [-2.15, 2.2, -1.52, 2.16, 7.09],
    [-2.61, 2.99, -2.23, 3.39, 6.18],
    [-2.7, 2.61, -2.5, 2.21, 6.94],
  ],
  birch: [
    [-1.76, 1.52, -1.48, 1.49, 7.6],
    [-2.17, 1.64, -1.64, 2.16, 6.76],
    [-1.37, 1.4, -1.41, 1.79, 7.8],
    [-1.47, 1.85, -0.78, 2.66, 7.22],
  ],
  forest: [
    [-2.82, 3.16, -2.56, 3.21, 7.59],
    [-2.48, 3.22, -2.7, 2.85, 8.04],
    [-2.88, 3.86, -3.28, 3.27, 7.23],
    [-2.55, 3.41, -2.86, 3.49, 7.88],
  ],
  sakura: [
    [-2.58, 3.11, -2.4, 2.89, 5.92],
    [-2.3, 3.02, -2.48, 2.52, 6.14],
    [-3.25, 3.21, -2.27, 4.48, 5.48],
    [-2.62, 1.69, -3.46, 2.36, 6.13],
  ],
  pine: [
    [-2.3, 2.26, -2.34, 2.26, 7.4],
    [-1.88, 2.08, -2.02, 2.03, 8.3],
    [-2.29, 2.55, -2.43, 2.5, 6.5],
    [-1.8, 1.96, -1.67, 2.07, 7.8],
  ],
  palm: [
    [-1.77, 3.68, -2.91, 2.67, 6.31],
    [-2.03, 3.16, -2.83, 2.84, 7.09],
    [-1.58, 3.72, -2.94, 2.74, 5.59],
    [-3.64, 2.19, -2.6, 2.78, 6.67],
  ],
  deadtree: [
    [-1.7, 1.45, -1.18, 1.63, 5.26],
    [-1.6, 1.84, -1.62, 1.58, 4.84],
    [-1.85, 1.16, -1.39, 1.86, 5.71],
    [-1.9, 1.4, -1.37, 1.42, 5.61],
  ],
};
// Straight in the soil, increasingly free higher up. Scale the grain as a tangent, the normal
// by the inverse transpose. Both LODs then meet the old outline at the same place in a cell.
function envelope(g, b) {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox,
    a = g.attributes,
    p = a.position,
    n = a.normal,
    f = a.flow;
  const left = b[0] / min.x,
    right = b[1] / max.x,
    back = b[2] / min.z,
    front = b[3] / max.z,
    h = b[4] / max.y;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      t = Math.max(smoothstep(0.2, 1.35, y), smoothstep(0.6, 1.0, Math.hypot(x, z))),
      sx = 1 + t * ((x < 0 ? left : right) - 1),
      sz = 1 + t * ((z < 0 ? back : front) - 1),
      sy = 1 + t * (h - 1);
    p.setXYZ(i, x * sx, y * sy, z * sz);
    n.setXYZ(i, ...unit([n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz]));
    f.setXYZ(i, ...unit([f.getX(i) * sx, f.getY(i) * sy, f.getZ(i) * sz]));
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
const leafPaint = (leaf) => (l, p, i) => leaf(l + [0.04, -0.03, 0, 0.05, -0.05][i % 5]);
const seed = {
  oak: 907,
  birch: 613,
  sakura: 411,
  forest: 233,
  pine: 151,
  palm: 101,
  deadtree: 313,
};
const radius = {
  oak: 0.36,
  birch: 0.21,
  sakura: 0.32,
  forest: 0.46,
  pine: 0.3,
  palm: 0.29,
  deadtree: 0.34,
};
function roots(S, rr, bark, r) {
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.26 * r(),
      root = [0.14 * rr * Math.cos(a), 0.16 + r() * 0.11, 0.14 * rr * Math.sin(a)],
      m = along(root, a, -root[1] + 0.055, rr * (1.04 + 0.27 * r())),
      p = along(m, a + 0.25 * r(), -(0.25 + rr * 0.33), rr * (0.73 + 0.56 * r()));
    twig(S, root, m, p, rr * (0.33 + 0.13 * r()), 0.012, 5, bark);
  }
}
const lichenGrey = components('#96977e');
function stem(S, kind, r, far, knots, rad) {
  const bark = BARK[kind] ?? BARK.dead,
    h = knots.at(-1)[1],
    paper = kind === 'birch' || kind === 'sakura' || kind === 'palm',
    path = [],
    ages = [],
    mark = S.mark();
  // Keep the same centreline, flare and taper. Only the close, rough-barked trunk needs
  // extra rings where it splits into long shallow ridges below the first bough.
  for (let k = 1; k < knots.length; k++) {
    const a = knots[k - 1],
      b = knots[k],
      count = !far && !paper && a[1] < 3.1 ? Math.max(1, Math.ceil((b[1] - a[1]) / 0.69)) : 1;
    for (let i = 0; i < count; i++) {
      path.push(between(a, b, i / count));
      ages.push((k - 1 + i / count) / (knots.length - 1));
    }
  }
  path.push(knots.at(-1));
  ages.push(1);
  const rib = (a, y) =>
    0.64 * Math.cos(5 * a + 0.48 * Math.sin(1.12 * y + a)) + 0.36 * Math.sin(3 * a - 0.59 * y);
  S.use('bark', { size: paper ? 0.017 : 0.035, finish: paper ? 0.26 : 0.14 });
  limb(
    S,
    path,
    (t, i) => rad * (1 - 0.86 * ages[i]) * (1 + 0.6 * Math.exp(-Math.max(0, path[i][1]) / 0.28)),
    far ? 6 : paper ? 10 : 14,
    (t, d, p, i) => {
      const a = Math.atan2(-d[2], d[0]),
        y = p[1],
        ridge = rib(a, y),
        base = bark(
          0.43 +
            0.13 * ages[i] +
            (paper ? 0.035 : 0.21) * ridge -
            0.1 * (1 - smoothstep(0, 0.58, y)) +
            (kind === 'palm' ? 0.11 * Math.sin(y * 25) : 0),
        );
      if (paper) return base;
      const patch = smoothstep(
        0.48,
        0.91,
        Math.sin(a * 2.4 + y * 0.83 + 0.6 * Math.sin(3 * y)) * 0.59 + ridge * 0.41,
      );
      return mixPaint(base, lichenGrey, patch * 0.26);
    },
    {
      swell: (i, a) =>
        1 +
        0.24 * Math.cos(5 * a + 0.3) * Math.exp(-Math.max(0, path[i][1]) / 0.49) +
        (far || paper ? 0 : 0.058 * rib(a, path[i][1])),
      grain: paper
        ? (axis, d) => [-d[2], 0, d[0]]
        : (axis, d, p) => {
            const turn = 0.067 * Math.sin(0.8 * p[1] + 2 * d[0]);
            return [axis[0] - turn * d[2], axis[1], axis[2] + turn * d[0]];
          },
      cap: 1,
    },
  );
  if (!far && !paper) S.smooth(mark);
  if (!far) roots(S, rad, bark, random(Math.round(h * 310)));
  return bark;
}
function broad(S, kind, v, far) {
  const r = random(seed[kind] + v * 53),
    b = bounds[kind][v],
    H = b[4],
    W = (b[1] - b[0] + b[3] - b[2]) / 4,
    lean = kind === 'birch' ? 0.16 : 0.34,
    a = r() * TAU,
    tip = along([0, 0, 0], a, H * 0.94, lean * (1 + v * 0.12)),
    rr = radius[kind],
    birch = kind === 'birch',
    cherry = kind === 'sakura',
    giant = kind === 'forest',
    path = [
      [0, -0.45, 0],
      [0, 0, 0],
      [0, 0.28, 0],
      along([0, 0, 0], a, H * 0.29, lean * 0.25),
      along([0, 0, 0], a - 0.3, H * 0.55, lean * 0.87),
      tip,
    ],
    bark = stem(S, kind, r, far, path, rr),
    count = birch ? 12 : giant ? 16 : 14;
  // Lower scaffold branches fork outward; upward-leading shoots occupy the crown's interior.
  for (let i = 0; i < count; i++) {
    const t = (i + 0.25) / count,
      angle = i * 2.39996 + a + (r() - 0.5) * 0.57,
      r2 = random(seed[kind] + 113 * i + v * 711),
      low = birch ? 0.24 : cherry ? 0.18 : 0.22,
      start = between(path[1], tip, low + t * (0.92 - low)),
      outer = Math.max(0.27, Math.sin((0.22 + t * 0.76) * PI) ** 0.65) * W * (0.72 + 0.22 * r()),
      elbow = along(start, angle - 0.18, H * (0.1 + 0.06 * r()), outer * 0.42),
      end = along(elbow, angle + 0.19, H * (birch ? 0.13 : 0.095) * (1 - t * 0.3), outer * 0.49),
      span = (birch ? 0.85 : 1.22) * (0.76 + 0.55 * (1 - t)) * (giant ? 1.16 : 1),
      height = H * 0.12;
    const branchRadius = rr * (0.38 - 0.27 * t);
    if (far) farTwig(S, start, elbow, end, branchRadius, bark);
    else twig(S, start, elbow, end, branchRadius, rr * 0.028, 5, bark);
    // The same branch subdivisions and leaf-bearing positions in both models.
    const forks = 3;
    for (let j = 0; j < forks; j++) {
      const u = (j + 0.35) / forks,
        side = j % 2 ? 1 : -1,
        ang = angle + side * (0.55 + 0.65 * r2()),
        parent = cherry
          ? between(j % 2 ? elbow : start, end, u)
          : u < 0.5 ? between(start, elbow, u * 2) : between(elbow, end, u * 2 - 1),
        joint = along(parent, ang, height * (0.34 + r2() * 0.3), span * 0.34),
        last = along(joint, ang + 0.27 * side, height * (0.32 + r2() * 0.36), span * 0.36),
        len = span * (far && cherry ? 1.52 : 1.13) * (0.9 + r2() * 0.38),
        shade = 0.25 + t * 0.34 + r2() * 0.14;
      if (!far) {
        if (t > 0.59) farTwig(S, parent, joint, last, 0.037 * span, bark);
        else twig(S, parent, joint, last, 0.037 * span, 0.008, 3, bark);
      }
      if (!cherry) {
        if (far) slenderFork(S, parent, joint, last, 0.032 * span, bark);
        crownSprays(
          S, kind, joint, last, ang, len, random(i * 789 + j * 37 + v), LEAF[kind], shade, far,
        );
        continue;
      }
      const leaf = (i + j) % 7 === 0 ? LEAF.birch : LEAF[kind];
      leafyShoot(
        S,
        between(joint, last, 0.64),
        ang,
        len * 0.79,
        random(i * 789 + j * 37 + v),
        leaf,
        shade - 0.07,
        far,
        birch,
        kind === 'oak' || giant,
      );
      if (cherry && !far && j !== 1) corolla(S, last, [0.18, 1, 0.37], 0.067, BLOOM.white);
    }
  }
  if (birch && !far) {
    // Lenticels: short, irregular transverse breaks in the pale papery bark.
    const d = random(614 + v);
    S.use('bark', { size: 0.017 });
    for (let j = 0; j < 21; j++) {
      const t = 0.06 + d() * 0.43,
        y = H * t,
        ang = d() * TAU,
        rad = rr * (1 - 0.8 * t) * 0.98,
        c = between(path[1], tip, t),
        off = 0.18 + d() * 0.52,
        paint = BARK.dead(0.36 + d() * 0.28),
        P = (a, dy) =>
          S.point(
            [c[0] + rad * Math.cos(a), y + dy, c[2] + rad * Math.sin(a)],
            [Math.cos(a), 0, Math.sin(a)],
            paint,
            [0, 1, 0],
          );
      S.quad(P(ang, 0), P(ang + 0.55 * off, 0.022), P(ang + off, 0.034), P(ang + 0.5 * off, 0.048));
    }
  }
}
function pine(S, v, far) {
  const r = random(151 + v * 17),
    b = bounds.pine[v],
    H = b[4],
    W = (b[1] - b[0]) / 2,
    angle = r() * TAU,
    top = along([0, 0, 0], angle, H, v === 3 ? 0.45 : 0.12),
    path = [[0, -0.45, 0], [0, 0, 0], [0, 0.27, 0], between([0, 0, 0], top, 0.43), top],
    bark = stem(S, 'pine', r, far, path, 0.3),
    arms = (far ? 29 : 44) + (v % 3) * 2;
  // The spring turns don't make horizontal shelves. Each scaffold takes a different
  // height on the leader, bows under its weight and lifts at its budding tip.
  for (let i = 0; i < arms; i++) {
    const rd = random(513 * i + v * 151),
      t = (i + 0.35) / arms,
      y = H * (0.19 + 0.8 * t),
      a = angle + i * 2.39996 + 0.27 * (rd() - 0.5),
      start = [(top[0] * y) / H, y, (top[2] * y) / H],
      L = W * Math.pow(1 - t, 0.71) * (0.79 + 0.29 * rd()) + 0.023,
      sag = 0.16 + 0.24 * rd(),
      elbow = along(start, a, -sag * L, 0.59 * L),
      end = along(elbow, a + 0.16 * rd(), 0.17 * L, 0.41 * L),
      tone = 0.22 + 0.36 * t + 0.12 * rd();
    if (!far) twig(S, start, elbow, end, 0.053 * (1 - 0.81 * t), 0.005, 4, bark);
    fan(
      S,
      between(start, elbow, 0.1),
      a,
      L * 1.08,
      L * (far ? 0.43 : 0.31),
      -0.12 + 0.21 * t,
      1.04,
      LEAF.pine,
      rd,
      tone,
      far,
      true,
    );
    if (!far) {
      for (let k = 0; k < 3; k++) {
        const s = k % 2 ? 1 : -1,
          p = between(elbow, end, k === 0 ? 0.7 : (k - 0.8) * 0.56),
          az = a + s * (0.39 + rd() * 0.54),
          l = L * (0.49 + 0.14 * rd());
        spray(S, p, az, l, L * 0.195, 0.17 + 0.16 * t, 0.77 - rd() * 0.14, LEAF.pine, rd, {
          pairs: 2,
          needle: true,
          shade: tone + (k === 0 ? 0.1 : -0.04),
          size: 0.037,
        });
      }
    }
  }
}
// Pinnate palm fronds and fern pinnae: the midrib bends, individual pinnae hang off both sides.
function frond(S, o, a, L, W, rise, droop, leaf, n = 10, far = false) {
  const r = random(Math.round(a * 10000 + L * 100)),
    dx = Math.cos(a),
    dz = Math.sin(a),
    side = [-dz, 0, dx],
    at = (u) => [o[0] + dx * L * u, o[1] + L * (rise * u - droop * u * u), o[2] + dz * L * u],
    d = unit([dx, rise, dz]);
  if (far) {
    spray(S, o, a, L, W, rise, droop, leaf, r, { far: true, shade: 0.48 });
    return;
  }
  S.use('leaf', { size: Math.max(0.025, W * 0.22), thin: 0.78 });
  let last = null;
  for (let j = 0; j <= n; j++) {
    const u = j / n,
      p = at(u),
      w = W * (0.07 + 0.7 * Math.sin(PI * u) ** 0.65) * (1 - 0.3 * u),
      axis = unit([dx, rise - 2 * droop * u, dz]),
      normal = unit([-dx * (rise - 2 * droop * u), 1, -dz * (rise - 2 * droop * u)]),
      points = [-1, 1].map((s) =>
        S.point(
          p.map((x, k) => x + side[k] * s * 0.027 * (1 - 0.83 * u)),
          normal,
          leaf(0.61),
          axis,
        ),
      );
    if (last) S.quad(last[0], points[0], points[1], last[1]);
    last = points;
    if (j === n) break;
    for (const s of [-1, 1]) {
      const root = at(u + s * 0.008),
        end = at(Math.min(1, u + 0.11 + r() * 0.05));
      end[0] += s * side[0] * w;
      end[2] += s * side[2] * w;
      end[1] -= w * (0.3 + 0.44 * r());
      const dir = unit(end.map((x, k) => x - root[k])),
        mid = between(root, end, 0.44),
        wd = (L / n) * 0.42;
      const b = S.point(root, normal, leaf(0.38), dir),
        l = S.point(
          mid.map((x, k) => x + wd * (k === 0 ? dx : k === 2 ? dz : 0)),
          normal,
          leaf(0.51),
          dir,
        ),
        rr = S.point(
          mid.map((x, k) => x - wd * 0.46 * (k === 0 ? dx : k === 2 ? dz : 0)),
          normal,
          leaf(0.27),
          dir,
        ),
        tip = S.point(end, normal, leaf(0.62), dir);
      S.tri(b, l, rr);
      S.tri(rr, l, tip);
    }
  }
}
function palm(S, v, far) {
  const r = random(101 + v * 29),
    H = [5.6, 6.4, 4.9, 6][v],
    bend = [0.9, 0.5, 1.3, -0.7][v],
    top = [bend, H, 0],
    knots = [
      [0, -0.4, 0],
      [0, 0.1, 0],
      [bend * 0.3, H * 0.4, 0.05],
      [bend * 0.75, H * 0.75, 0.02],
      top,
    ],
    path = curve(knots, far ? 1 : 4);
  stem(S, 'palm', r, far, path, 0.3);
  const a = r() * TAU,
    n = far ? 10 : 14;
  for (let i = 0; i < n; i++) {
    const young = i % 3 === 2,
      ang = a + (i * TAU) / n + 0.07 * Math.sin(i * 7 + v),
      L = (young ? 2.44 : 3.11) * (0.94 + 0.12 * r());
    frond(
      S,
      top,
      ang,
      L,
      young ? 0.57 : 0.78,
      young ? 0.99 : 0.66,
      young ? 0.7 : 1.17,
      LEAF.palm,
      young ? 11 : 15,
      far,
    );
  }
  if (!far) {
    S.use('bark', { size: 0.018 });
    for (let i = 0; i < 6; i++) {
      const ang = a + i * 1.97,
        p = along(top, ang, -0.41, 0.15);
      limb(
        S,
        [along(p, ang, 0.18, 0), p, along(p, ang, -0.2, 0.025)],
        [0.05, 0.12, 0.035],
        6,
        (t) => BARK.palm(0.34 + 0.25 * t),
        { cap: 2 },
      );
    }
  }
}
function dead(S, v, far) {
  const r = random(313 + v * 41),
    H = bounds.deadtree[v][4],
    top = [0.2 * Math.sin(v + 1), H, 0.1],
    path = [
      [0, -0.45, 0],
      [0, 0, 0],
      [0, 0.3, 0],
      [-0.08, H * 0.42, 0.05],
      [0.11, H * 0.72, 0.1],
      top,
    ],
    bark = stem(S, 'deadtree', r, far, path, 0.34);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + r(),
      p = between(path[1], top, 0.31 + i * 0.08),
      mid = along(p, a, 0.26, 0.68),
      q = along(mid, a + 0.5, 0.94, 0.61);
    twig(S, p, mid, q, 0.13 - i * 0.012, 0.046, far ? 4 : 7, bark);
    for (let k = 0; k < (far ? 1 : 3); k++) {
      const z = along(q, a + (k - 1) * 0.93, 0.43 + r() * 0.42, 0.41 + r() * 0.28);
      twig(
        S,
        between(mid, q, 0.55 + k * 0.14),
        between(q, z, 0.55),
        z,
        0.047,
        0.011,
        far ? 3 : 5,
        bark,
      );
    }
  }
}
const shape = (v) => v & 3;
const add = (g, geo) => mesh(g, geo, '#ffffff');
export const treeKinds = Object.keys(bounds);
export function tree(g, kind, v, far = false) {
  v = shape(v);
  return add(
    g,
    cache(`tree-film:${kind}:${v}:${far}`, () => {
      const S = soft('bark');
      if (kind === 'pine') pine(S, v, far);
      else if (kind === 'palm') palm(S, v, far);
      else if (kind === 'deadtree') dead(S, v, far);
      else broad(S, kind, v, far);
      return envelope(crownGeometry(S), bounds[kind][v]);
    }),
  );
}
const daisy = corolla;
export function shrub(g, x, y, z, w = 1, h = 0.78, v = 0, kind = 'bush', far = false) {
  const m = add(
    g,
    cache(`hedgerow:${kind}:${shape(v)}:${far}`, () => {
      const S = soft('bark'),
        r = random(77 + shape(v) * 13),
        a = r() * TAU,
        n = kind === 'tuft' ? 7 : kind === 'hedge' ? 15 : 11,
        leaf = v % 4 === 3 ? LEAF.dusk : LEAF.bush;
      for (let i = 0; i < n; i++) {
        const p = [
            kind === 'hedge' ? (i / n - 0.5) * 1.45 : (r() - 0.5) * 0.3,
            0.03,
            (r() - 0.5) * 0.23,
          ],
          ang = a + i * 2.4,
          L = (kind === 'hedge' ? 0.47 : 0.68) * (0.74 + 0.35 * r()),
          j = along(p, ang, 0.26, 0.29 * L),
          q = along(j, ang, 0.21 + r() * 0.27, 0.36 * L);
        twig(S, p, j, q, 0.035, 0.009, far ? 3 : 4, BARK.oak);
        leafyShoot(S, q, ang, L * 1.05, r, leaf, 0.37 + 0.16 * r(), far);
        if (!far && (v === 1 || v === 2) && i % 3 === 0)
          corolla(
            S,
            along(q, ang, 0.14, L * 0.52),
            [0.25, 1, 0.2],
            0.06,
            v === 1 ? BLOOM.pink : BLOOM.white,
          );
      }
      return S.geometry();
    }),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, w);
  m.rotation.y = v * 0.6;
  return m;
}
export function posy(g, x, y, z, w, v = 0, tall = 1) {
  const m = add(
    g,
    cache('windowsill-flowers:' + (v & 3), () => {
      const S = soft('leaf'),
        r = random(55 + (v & 3) * 11);
      for (let i = 0; i < 8; i++) {
        const p = [(i - 3.5) * 0.115, 0.01, (r() - 0.5) * 0.15],
          a = r() * TAU;
        for (let j = 0; j < 2; j++)
          spray(S, p, a + PI * j, 0.18, 0.08, 0.8, 0.3, LEAF.bush, r, {
            pairs: 2,
            shade: 0.53,
            size: 0.029,
          });
        corolla(
          S,
          along(p, a, 0.17 + 0.06 * r(), 0.08),
          [0.2, 0.85, 0.4],
          0.048,
          [BLOOM.pink, BLOOM.white, BLOOM.gold, BLOOM.red][v & 3],
        );
      }
      return S.geometry();
    }),
  );
  m.position.set(x, y, z);
  m.scale.set(w, tall, 1);
  return m;
}
export { LEAF, BLOOM, BARK, leafPaint, frond, daisy, add as softMesh };
