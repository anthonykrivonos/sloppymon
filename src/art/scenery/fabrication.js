// Fittings shared by the street, wharf and exhibits. No materials are allocated here.
import * as T from 'three';
import { TAU, PI, cache, forge, mesh, box, cyl, disc, stock, random } from './kit.js';
import { ramp, mixPaint } from './soft.js';
// A board with planed arrises. The long local axis is X and the grain runs along it.
export function board(g, c, x, y, z, w, h, d) {
  const bevel = Math.min(0.012, h * 0.15, d * 0.09),
    key = `planed:${w}:${h}:${d}`;
  const geo = cache(key, () => {
    const o = forge(),
      a = h / 2,
      b = d / 2,
      e = bevel,
      ring = [
        [-a, -b + e],
        [-a + e, -b],
        [a - e, -b],
        [a, -b + e],
        [a, b - e],
        [a - e, b],
        [-a + e, b],
        [-a, b - e],
      ],
      pt = (i, s) => [(s * w) / 2, ...ring[i]];
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      o.quad(pt(i, -1), pt(j, -1), pt(j, 1), pt(i, 1), i % 2 ? 0.92 : 1);
    }
    for (const s of [-1, 1])
      for (let i = 1; i < ring.length - 1; i++)
        if (s > 0) o.tri(pt(0, s), pt(i, s), pt(i + 1, s), 0.91);
        else o.tri(pt(0, s), pt(i + 1, s), pt(i, s), 0.91);
    return o.done(38);
  });
  return mesh(
    g,
    geo,
    stock('wood', c, { size: Math.min(0.22, Math.max(0.06, d)), flow: [1, 0, 0] }),
    x,
    y,
    z,
  );
}
// A continuous cast arm, returning from the back support to the seat rather than two square
// bars joined at right angles. The bowed enamel catches a moving reflection at its shoulder.
export function benchArm(g, x, c) {
  const geo = cache('bench-cast-arm', () => {
    const yz = [
        [1.02, -0.413],
        [0.88, -0.35],
        [0.843, -0.27],
        [0.844, -0.06],
        [0.808, 0.16],
        [0.755, 0.236],
        [0.58, 0.256],
        [0.51, 0.21],
      ],
      path = new T.CatmullRomCurve3(
        yz.map(([y, z]) => new T.Vector3(0, y, z)),
        false,
        'centripetal',
      );
    return new T.TubeGeometry(path, 13, 0.037, 6, false);
  });
  return mesh(g, geo, stock('paint', c, { size: 0.002, finish: 0.53 }), x, 0, 0, 1.3, 1, 1);
}
// Checks begin on exposed end grain and taper into the board. The top is not covered by a
// second sheet: these few narrow fibres are confined to a split at a bolt or a drying end.
export function endSplit(g, x, y, z, length, side, salt) {
  const geo = cache('end-check:' + salt, () => {
    const f = forge(),
      k = salt % 2 ? 1 : -1;
    const a = [0, 0, -0.006],
      b = [0, 0, 0.006],
      m = [0.46, 0, k * 0.005],
      n = [0.64, 0, k * 0.013],
      p = [1, 0, k * 0.016];
    f.tri(a, b, m, 0.35, 0.65, 0.48);
    f.tri(a, m, n, 0.35, 0.48, 0.61);
    f.tri(m, p, n, 0.48, 0.81, 0.61);
    return f.done();
  });
  const m = mesh(
    g,
    geo,
    stock('wood', '#766a59', { flow: [1, 0, 0], size: 0.2 }),
    x,
    y,
    z,
    length,
    1,
    1,
  );
  m.rotation.y = side > 0 ? PI : 0;
}
// Thin driven nail/rivet heads. A six-sided face, not a whole cylinder per fastener.
export function rivet(g, x, y, z, r = 0.017, c = '#6e6860', normal = 'front') {
  const geo = cache('driven-head', () => {
    const f = forge(),
      p = (i) => [Math.cos((i * TAU) / 6), Math.sin((i * TAU) / 6), 0];
    for (let i = 0; i < 6; i++) f.tri([0.11, 0.07, 0.2], p(i), p(i + 1), 0.93, 0.7, 0.76);
    return f.done(70);
  });
  const m = mesh(g, geo, stock('metal', c, { finish: 0.38 }), x, y, z, r, r, r);
  if (normal === 'up') m.rotation.x = -PI / 2;
  return m;
}
// A turned, open metal/stone/wood section; points are [radius, absolute height] from bottom up.
export function turned(g, c, profile, sides = 16, x = 0, z = 0) {
  const key = 'turn:' + sides + ':' + profile.flat().join(','),
    geo = cache(
      key,
      () =>
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          sides,
        ),
    );
  return mesh(g, geo, c, x, 0, z);
}
export function ropeCoil(g, x, y, z, r, c = '#b8a17e', turns = 2) {
  const geo = cache(`coil:${r}:${turns}`, () => {
    const pts = [];
    for (let i = 0; i <= turns * 16; i++) {
      const t = i / (turns * 16),
        a = t * turns * TAU,
        R = r * (1 - 0.45 * t);
      pts.push(new T.Vector3(Math.sin(a) * R, t * 0.018, Math.cos(a) * R * 0.77));
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts), turns * 16, 0.017, 4, false);
  });
  return mesh(g, geo, stock('cloth', c, { size: 0.0036, thin: 0 }), x, y, z);
}
// Two mica/silt beds cleave an irregular core. Corners on opposite sides of a fault are
// separated a little; the fracture planes remain planar, the weather-rounded edges share shade.
const granite = ramp('#5f615d', '#888b85', '#aeb0a4', '#c3c5b7'),
  sandstone = ramp('#665b4b', '#8b7b62', '#ac9b7a', '#c6b590'),
  lichen = ramp('#636945', '#8b9564', '#a9ac82');
export function bedded(big, v) {
  return cache(`bedded:${big}:${v}`, () => {
    const rd = random(932 + v * 73 + (big ? 27 : 0)),
      f = forge(),
      n = big ? 14 : 11,
      phase = rd() * TAU,
      A = big ? 1.41 : 0.61,
      B = big ? 1.12 : 0.59,
      H = big ? 1.14 : 0.59,
      bottom = big ? -0.28 : -0.2,
      ring = Array.from({ length: n }, (_, j) => {
        const a = phase + ((j + (rd() - 0.5) * 0.32) * TAU) / n;
        return [
          Math.cos(a) * (0.89 + 0.12 * rd()),
          Math.sin(a) * (0.9 + 0.14 * rd()),
          rd() - 0.5,
          rd(),
        ];
      }),
      rows = [
        [0, 0.69],
        [0.18, 0.98],
        [0.39, 1],
        [0.44, 0.965],
        [0.48, 1.005],
        [0.7, 0.91],
        [0.86, 0.78],
        [1, 0.56],
      ],
      P = [],
      C = [],
      color = v % 2 ? granite : sandstone;
    for (let j = 0; j < rows.length; j++) {
      const [t, k] = rows[j],
        row = [],
        sh = [];
      for (let i = 0; i < n; i++) {
        const [xx, zz, w, vein] = ring[i],
          fault = xx + 0.45 * zz > 0.31,
          cut = xx + 0.5 * zz > 0.62 ? 0.79 : 1,
          slip = j > 3 && fault ? -0.074 : 0,
          x = A * (xx * k * cut + slip - 0.07 * t),
          z = B * (zz * k + 0.08 * t),
          y =
            bottom +
            (H - bottom) *
              (t +
                (j === 0
                  ? 0
                  : 0.12 * w +
                    0.13 * zz -
                    0.097 * xx +
                    (fault ? -0.075 : 0.024) * Math.sin(PI * t)));
        row.push([x, y, z]);
        let shade =
          0.23 +
          0.43 * t +
          0.15 * xx +
          0.23 * vein +
          (j === 3 ? -0.11 : 0) +
          (fault && j > 3 ? -0.06 : 0);
        let c = color(shade);
        const patch =
          t > 0.65
            ? Math.max(0, Math.min(1, Math.sin(3 * xx - 2 * zz + phase) * 1.6 - 0.48 + vein * 0.4))
            : 0;
        if (patch) c = mixPaint(c, lichen(0.4 + 0.44 * vein), patch * 0.67);
        sh.push(c);
      }
      P.push(row);
      C.push(sh);
    }
    for (let j = 1; j < P.length; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        f.quad(
          P[j - 1][i],
          P[j][i],
          P[j][k],
          P[j - 1][k],
          C[j - 1][i],
          C[j][i],
          C[j][k],
          C[j - 1][k],
        );
      }
    const m = P.length - 1;
    for (let i = 0; i < n; i++)
      f.tri(
        [-0.06 * A, H, 0.05 * B],
        P[m][(i + 1) % n],
        P[m][i],
        color(0.72),
        C[m][(i + 1) % n],
        C[m][i],
      );
    return f.done(27);
  });
}
// Beds running across several boulders at a cave mouth; moss takes the upward-facing shelter.
export function stratify(geo) {
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      layer = Math.sin(y * 6.9 + x * 0.62 - z * 0.32 + 0.3 * Math.sin(z * 1.8)),
      cleft = Math.max(0, layer - 0.73) * 0.43,
      grain = 0.94 + 0.06 * Math.sin(x * 3.9 + z * 1.3) - cleft,
      moss =
        Math.max(0, Math.sin(x * 0.85 + z * 2.1) - 0.34) * Math.max(0, n.getY(i) - 0.18) * 0.32;
    const a = mixPaint(
      [c.getX(i) * grain, c.getY(i) * grain, c.getZ(i) * grain],
      lichen(0.45),
      moss,
    );
    c.setXYZ(i, ...a);
  }
  return geo;
}
