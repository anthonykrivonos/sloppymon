// Foliage is opaque, two-sided geometry. Negative space is modelled between the leaflets;
// there is no alpha sorting, crossed sprite, view-dependent silhouette or texture per plant.
import { TAU, PI } from './kit.js';
import { limb } from './soft.js';
export const along = (p, a, h, r) => [p[0] + Math.cos(a) * r, p[1] + h, p[2] + Math.sin(a) * r];
export const between = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const unit = (d) => {
  const l = Math.hypot(...d) || 1;
  return d.map((x) => x / l);
};
const minus = (a, b) => a.map((x, i) => x - b[i]);
export function twig(S, p, m, q, width, tip, n, bark) {
  S.use('bark', { size: Math.min(0.054, Math.max(0.009, width * 0.14)) });
  limb(S, [p, m, q], [width, width * 0.72, tip], n, (t, d) => bark(0.39 + 0.2 * t + 0.16 * d[1]));
}
// A pointed, oval blade, rolled about a midrib. Six outline vertices make a closed shoulder
// and four triangles; each corner has a different tangent-plane normal, not a flat paper face.
export function lamina(S, p, a, L, W, lift, roll, paint, tone) {
  const dx = Math.cos(a),
    dz = Math.sin(a),
    d = unit([dx, lift, dz]);
  const at = (u, v, h, light) => {
    const bend = lift - 0.78 * u,
      side = ((roll + 0.48 * v) * W) / L;
    const n = unit([-bend * dx - side * dz, 1, -bend * dz + side * dx]);
    return S.point(
      [
        p[0] + dx * L * u - dz * v * W,
        p[1] + L * (lift * u - 0.39 * u * u) + W * (h + roll * v),
        p[2] + dz * L * u + dx * v * W,
      ],
      n,
      paint(light),
      d,
    );
  };
  const b = at(0, 0, 0, tone - 0.13),
    l = at(0.28, 0.86, -0.09, tone - 0.04),
    r = at(0.27, -0.76, -0.1, tone - 0.09),
    l2 = at(0.61, 1, -0.035, tone + 0.04),
    r2 = at(0.71, -0.91, -0.1, tone + 0.03),
    tip = at(1, 0, 0, tone + 0.14);
  S.tri(b, l, r);
  S.quad(l, l2, r2, r);
  S.tri(l2, tip, r2);
}
// A branching terminal shoot. Leaves share points of attachment in small alternating sprays,
// not a spherical crown surface. The distant version replaces a spray, not a tree, by a blade.
export function leafyShoot(S, q, a, R, r, leaf, shade, far, birch = false) {
  const dirs = far ? 3 : 5;
  S.use('leaf', { size: birch ? 0.045 : 0.09, thin: 0.88 });
  for (let h = 0; h < dirs; h++) {
    const ang = a + h * 2.39996 + r() * 0.42,
      dy = (r() - 0.52) * R * 0.75,
      reach = R * (0.26 + 0.3 * r()),
      base = along(q, ang, dy, reach),
      l = R * (far ? 0.98 : birch ? 0.46 : 0.51);
    for (let j = 0; j < (far ? 1 : 5); j++) {
      const az = ang + (j % 2 ? 1 : -1) * (0.45 + 1.18 * r()),
        u = (j + 0.35) / 5,
        p = along(base, ang, u * (0.22 * R), u * 0.39 * R),
        len = l * (0.86 + 0.34 * r()),
        tone = shade + (0.28 * dy) / R + 0.2 * r() - 0.08;
      lamina(
        S,
        p,
        az,
        len,
        len * (far ? 0.51 : birch ? 0.31 : 0.36),
        0.12 + (r() - 0.36) * 1.58,
        (r() - 0.5) * 1.65,
        leaf,
        tone,
      );
    }
  }
}
// An overlapping group of leaves around the end of a shoot, represented by its collective
// outline. A raised vein, alternating hanging points and deep cuts break up the silhouette.
// No underside shell: light and the twigs behind can be seen between layers.
export function fan(S, p, a, L, W, rise, hang, leaf, rd, shade, far = false, needle = false) {
  const dx = Math.cos(a),
    dz = Math.sin(a),
    side = [-dz, 0, dx],
    stem = unit([dx, rise, dz]);
  const at = (u, v, y) => [
    p[0] + dx * L * u + side[0] * v,
    p[1] + L * rise * u + y,
    p[2] + dz * L * u + side[2] * v,
  ];
  S.use('leaf', { size: needle ? 0.043 : 0.076, thin: needle ? 0.66 : 0.9 });
  const n = far ? 3 : 5,
    root = S.point(p, unit([-dx * rise, 1, -dz * rise]), leaf(shade - 0.19), stem),
    belly = S.point(
      at(0.53, 0, W * 0.45),
      unit([-dx * rise, 1, -dz * rise]),
      leaf(shade + 0.09),
      stem,
    );
  for (const sign of [-1, 1]) {
    let prior = root;
    for (let i = 0; i < n * 2; i++) {
      let u = (i + 0.56) / (2 * n + 0.27),
        tip = i % 2 === 0,
        span =
          W *
          (0.19 + 0.81 * Math.sin(Math.PI * u) ** 0.58) *
          (tip ? 0.95 + rd() * 0.17 : 0.36 + rd() * 0.28),
        q = at(
          u + (tip ? 0.12 : 0),
          sign * span,
          -span * (hang + 0.16 * rd()) + (rd() - 0.5) * 0.19 * W,
        ),
        dir = unit(minus(q, at(u * 0.62, 0, 0))),
        v = S.point(
          q,
          unit([
            -0.4 * dx * rise + side[0] * sign * 0.61,
            0.76,
            -0.4 * dz * rise + side[2] * sign * 0.61,
          ]),
          leaf(shade + (tip ? 0.1 : -0.17) + 0.1 * rd()),
          dir,
        );
      if (sign > 0) S.tri(prior, v, belly);
      else S.tri(prior, belly, v);
      prior = v;
    }
    const end = S.point(
      at(1.08, 0, -0.3 * W),
      unit([dx * 0.52, 0.85, dz * 0.52]),
      leaf(shade + 0.11),
      stem,
    );
    if (sign > 0) S.tri(prior, end, belly);
    else S.tri(prior, belly, end);
  }
}
// A compound spray. Each pair of leaflets has its own root, pointing tip, folded blade and
// root-to-tip grain. The cost of the distant silhouette is independent of the close ribs.
export function spray(
  S,
  o,
  a,
  len,
  width,
  rise,
  droop,
  paint,
  r,
  { pairs = 4, far = false, shade = 0.5, needle = false, willow = false, size = 0.08 } = {},
) {
  const dx = Math.cos(a),
    dz = Math.sin(a),
    side = [-dz, 0, dx],
    sag = droop * len;
  const at = (u, v = 0, dy = 0) => [
    o[0] + dx * len * u + side[0] * v,
    o[1] + len * rise * u - sag * u * u + dy,
    o[2] + dz * len * u + side[2] * v,
  ];
  const normal = unit([-dx * (rise - droop), 1, -dz * (rise - droop)]);
  S.use('leaf', { size, thin: needle ? 0.64 : 0.88, finish: needle ? 0.27 : 0.4 });
  const put = (p, tone, flow) => S.point(p, normal, paint(tone), flow);
  if (far) {
    // Coarse but three-dimensional: a creased spray, with two uneven notches along each edge.
    let last = null;
    const flow = unit(minus(at(1), at(0)));
    const rows = [
      [0, 0.09],
      [0.3, 0.85],
      [0.49, 0.52],
      [0.65, 1],
      [0.81, 0.48],
      [1, 0.025],
    ];
    for (const [u, w] of rows) {
      const span = width * w,
        mid = put(at(u, 0, 0.04 * len * Math.sin(PI * u)), shade + 0.12, flow),
        row = [
          put(at(u - 0.055, span, -0.2 * span), shade - 0.1, flow),
          mid,
          put(at(u + 0.012, -span, -0.31 * span), shade - 0.04, flow),
        ];
      if (last) {
        S.quad(last[0], row[0], row[1], last[1]);
        S.quad(last[1], row[1], row[2], last[2]);
      }
      last = row;
    }
    return;
  }
  for (let i = 0; i < pairs; i++)
    for (const s of [-1, 1]) {
      const u = (i + 0.08 + (s > 0 ? 0.18 : 0)) / (pairs + 0.5),
        span = width * (0.48 + 0.52 * Math.sin(PI * (u + 0.1))) * (0.83 + r() * 0.32),
        base = at(u),
        tip = at(
          Math.min(1.1, u + (needle ? 0.18 : 0.29) + r() * 0.09),
          s * span,
          -span * (willow ? 0.66 : 0.17 + r() * 0.26),
        ),
        dir = unit(minus(tip, base)),
        center = between(base, tip, 0.55),
        dist = Math.hypot(...minus(tip, base)),
        broad = dist * (needle ? 0.16 : willow ? 0.18 : 0.31) * (0.85 + 0.26 * r()),
        perp = unit([-dir[2], 0, dir[0]]),
        left = along3(center, perp, broad),
        right = along3(center, perp, -broad),
        tone = shade + 0.12 * r() - 0.04;
      center[1] += 0.14 * dist;
      left[1] += (r() - 0.6) * 0.32 * dist;
      right[1] += (r() - 0.6) * 0.32 * dist;
      const b = put(base, tone - 0.14, dir),
        l = put(left, tone - 0.08, dir),
        c = put(center, tone + 0.16, dir),
        rr = put(right, tone, dir),
        t = put(tip, tone + 0.05, dir);
      S.tri(b, l, c);
      S.tri(b, c, rr);
      S.tri(c, l, t);
      S.tri(rr, c, t);
    }
  // Leaves overlap a narrow, bowed rachis, not a stem thick as a branch.
  const d = unit(minus(at(1), o)),
    l = put(at(0, -width * 0.045), shade - 0.12, d),
    rr = put(at(0, width * 0.045), shade - 0.12, d),
    m = put(at(0.53, width * 0.035), shade + 0.04, d),
    n = put(at(0.53, -width * 0.035), shade + 0.04, d),
    t = put(at(1), shade + 0.12, d);
  S.quad(l, rr, m, n);
  S.tri(n, m, t);
}
function along3(p, v, s) {
  return [p[0] + v[0] * s, p[1] + v[1] * s, p[2] + v[2] * s];
}
// A single long folded blade with an arching tip. The two faces meet at a shallow keel.
export function bladeLeaf(S, o, a, len, width, rise, sag, paint, far = false) {
  const dx = Math.cos(a),
    dz = Math.sin(a),
    d = unit([dx, rise, dz]),
    n = unit([-dx * rise, 0.58, -dz * rise]);
  S.use('leaf', { size: Math.max(0.015, width * 2), thin: 0.87 });
  let prev = null;
  for (const u of far ? [0, 0.56, 1] : [0, 0.34, 0.69, 1]) {
    const w = width * (u === 1 ? 0.015 : 0.13 + 0.87 * Math.sin(PI * (0.1 + 0.83 * u))),
      x = o[0] + dx * len * u,
      z = o[2] + dz * len * u,
      y = o[1] + len * (rise * u - sag * u * u);
    const q = [
      S.point([x - dz * w, y, z + dx * w], n, paint(0.45 + 0.17 * u), d),
      S.point([x, y + w * 0.32, z], n, paint(0.6 + 0.17 * u), d),
      S.point([x + dz * w, y - 0.12 * w, z - dx * w], n, paint(0.32 + 0.22 * u), d),
    ];
    if (prev) {
      S.quad(prev[0], q[0], q[1], prev[1]);
      S.quad(prev[1], q[1], q[2], prev[2]);
    }
    prev = q;
  }
}
// Cup of separately modelled petals, with pollen in the centre. Face axis can tilt away from Y.
export function corolla(S, c, n, r, petal, far = false) {
  const N = unit(n),
    U = unit(Math.abs(N[1]) > 0.99 ? [1, 0, 0] : [-N[2], 0, N[0]]),
    V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]],
    p = (rad, a, h) =>
      c.map((x, k) => x + r * (rad * Math.cos(a) * U[k] + rad * Math.sin(a) * V[k] + h * N[k]));
  S.use('leaf', { size: r * 0.7, thin: 0.94 });
  const gold = [0.78, 0.48, 0.098],
    center = S.point(p(0, 0, 0.14), N, gold, U),
    base = [];
  for (let j = 0; j < 5; j++) {
    const a = (j * TAU) / 5,
      dir = unit(minus(p(1, a, 0.16), c));
    base.push(S.point(p(0.23, a, 0), N, gold, dir));
  }
  for (let j = 0; j < 5; j++) {
    const a = ((j + 0.5) * TAU) / 5,
      dir = unit(minus(p(1, a, 0.16), c));
    S.tri(center, base[j], base[(j + 1) % 5]);
    if (far) {
      const t = S.point(p(0.96, a, 0.18), N, petal(0.52), dir);
      S.tri(base[j], t, base[(j + 1) % 5]);
    } else {
      const l = S.point(p(0.83, a - 0.3, 0.16), N, petal(0.45), dir),
        t = S.point(p(1, a, 0.27), N, petal(0.68), dir),
        rr = S.point(p(0.86, a + 0.31, 0.18), N, petal(0.57), dir);
      S.tri(base[j], l, t);
      S.tri(base[j], t, rr);
      S.tri(base[j], rr, base[(j + 1) % 5]);
    }
  }
}
