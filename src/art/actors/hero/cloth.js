// Cloth cut to Red, not coloured solids: six crown pieces, a wrapped visor, twill facings,
// a knitted neck, bound armholes and a pair of trousers that actually bend with the knees.
import * as T from 'three';
import { panelGeometry, paint, line, ell, frame, torus } from '../kit.js';
import { actorMaterial, surface } from '../../../render/surfaces.js';
import { biasHem, strapU } from './cloth-load.js';
const tau = 2 * Math.PI,
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs;
const sat = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => ((t = sat(t)), t * t * (3 - 2 * t)),
  mix = (a, b, t) => a + (b - a) * t,
  bell = (x, w) => Math.exp(-(x * x) / (w * w));
const dye = (c, kind = 'cloth', size = 0.00072, finish = 0.32) =>
  paint(c, kind, { size, finish, flow: [0.13, -1, 0.04] });
const ink = new Map();
function colour(hex) {
  if (!ink.has(hex)) ink.set(hex, new T.Color(hex).toArray());
  return ink.get(hex);
}
// Derivative normals on a regular panel stay smooth at its folded (or wrapped) boundaries.
function panel(W, H, fn, paintFn, flip = false) {
  const p = [],
    n = [],
    c = [],
    ix = [],
    A = new T.Vector3(),
    B = new T.Vector3(),
    D = new T.Vector3();
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= W; i++) {
      const u = i / W,
        v = j / H,
        pt = fn(u, v),
        e = 0.0003;
      A.fromArray(fn(Math.min(1, u + e), v)).sub(D.fromArray(fn(Math.max(0, u - e), v)));
      B.fromArray(fn(u, Math.min(1, v + e))).sub(D.fromArray(fn(u, Math.max(0, v - e))));
      A.cross(B).normalize();
      if (flip) A.negate();
      if (A.lengthSq() < 0.01) A.set(0, 1, 0);
      p.push(...pt);
      n.push(...A.toArray());
      const col = paintFn(u, v, pt);
      c.push(...col);
      if (i && j) {
        const f = j * (W + 1) + i,
          a = f - W - 2,
          b = f - W - 1,
          d = f - 1;
        if (flip) ix.push(a, f, b, a, d, f);
        else ix.push(a, b, f, a, f, d);
      }
    }
  const g = new T.BufferGeometry();
  for (const [k, v] of [
    ['position', p],
    ['normal', n],
    ['color', c],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  return g;
}
const tint = (hex, k) => colour(hex).map((v) => v * k),
  solid = (hex) => () => colour(hex);
// Stitching runs along the surface: four sides suffice at a millimetre thick; never extrude
// full sculpted spheres and round caps at every change of direction in a line of thread.
function trace(g, fn, count, r, brush, shape = null) {
  const p = [],
    nn = [],
    ix = [],
    path = Array.from({ length: count + 1 }, (_, i) => new T.Vector3(...fn(i / count))),
    u = new T.Vector3(),
    v = new T.Vector3(),
    t = new T.Vector3(),
    n = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  if (abs(path[count].y - path[0].y) > 0.06) up.set(0, 0, 1);
  for (let i = 0; i <= count; i++) {
    t.copy(path[Math.min(count, i + 1)])
      .sub(path[Math.max(0, i - 1)])
      .normalize();
    u.crossVectors(t, up);
    if (u.lengthSq() < 0.0001) u.crossVectors(t, new T.Vector3(1, 0, 0));
    u.normalize();
    v.crossVectors(t, u);
    for (let j = 0; j < 4; j++) {
      n.copy(u)
        .multiplyScalar(cos((j * pi) / 2))
        .addScaledVector(v, sin((j * pi) / 2));
      p.push(...n.clone().multiplyScalar(r).add(path[i]).toArray());
      nn.push(...n.toArray());
      if (i) {
        let a = (i - 1) * 4 + j,
          b = (i - 1) * 4 + ((j + 1) % 4);
        ix.push(a, b, b + 4, a, b + 4, a + 4);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
  geo.setIndex(ix);
  panelGeometry(g, shape ? shape(geo) : geo, brush);
}
export function redCap(g, detail) {
  const N = (x, m = 5) => Math.max(m, Math.round(x * detail)),
    red = '#aa4036',
    cream = '#ded5c0',
    seam = dye('#9c5b49'),
    sand = dye('#d2b89e'),
    cloth = dye('#ffffff'),
    band = dye('#542f2b');
  // An unstructured cap has a straighter lower crown, a dent near each dart, and a cutout at the nape.
  const crown = (a, v, swell = 0) => {
    const back = ease((-cos(a) - 0.87) / 0.125),
      bottom = 0.052 + 0.027 * back - 0.011 * (1 - cos(a)) * 0.5,
      b = v * pi * 0.5,
      t = Math.max(0.004, cos(b)) ** 0.82,
      ph = (a + pi / 3) * 3,
      pinch =
        (0.0017 * sin(3 * a + 1.5) + 0.0018 * cos(8 * a - 4 * v)) * sin(pi * v) +
        0.0013 * cos(15 * a + v * 3) * bell(v - 0.1, 0.14) -
        0.0016 * bell(sin(ph), 0.11) * sin(pi * v);
    return [
      t * (0.172 + pinch + swell) * sin(a) - 0.002 * v * v,
      bottom + (0.207 - bottom) * sin(b) + 0.0015 * sin(2 * a) * sin(pi * v),
      -0.008 + t * (0.166 + pinch + swell) * cos(a) - 0.003 * v * v,
    ];
  };
  for (let k = -3; k < 3; k++) {
    const a = (k * pi) / 3,
      b = a + pi / 3,
      front = k === -1 || k === 0,
      hex = front ? cream : red;
    const geo = panel(
      N(9),
      N(12),
      (u, v) => crown(mix(a, b, u), v),
      (u, v) =>
        tint(
          hex,
          0.954 +
            0.035 * sin(pi * u) +
            0.019 * cos(2 * pi * v + u * 2) * sin(pi * v) +
            0.026 * ease((0.11 - v) / 0.1),
        ),
    );
    panelGeometry(g, geo, cloth);
    for (const s of [-1, 1])
      trace(
        g,
        (t) => crown(a + s * 0.008 * (1 - t), 0.024 + t * 0.92, 0.00065),
        N(11, 4),
        0.00052,
        front ? sand : seam,
      );
  }
  trace(g, (t) => crown(t * tau, 0, 0.0003), N(64, 28), 0.0018, band);
  const visor = (u, v, h = 0) => {
    const a = u * 2 - 1,
      ang = a * 1.2,
      edge = Math.pow(Math.max(0, 1 - a * a), 0.64),
      x = 0.174 * sin(ang) + 0.011 * v * sin(ang) * edge,
      z = -0.007 + 0.164 * cos(ang) + v * (0.084 * edge + 0.002),
      y =
        0.054 -
        0.0165 * a * a -
        0.01 * v * edge -
        0.005 * v * v * edge +
        0.0025 * Math.sin(a * 1.4);
    return [x, y + h, z];
  };
  const crownRed = dye(red),
    under = dye('#645549');
  panelGeometry(
    g,
    panel(
      N(32),
      N(5),
      (u, v) => visor(u, v, 0.002),
      (u, v) => tint(red, 0.95 + 0.07 * v - 0.065 * bell(v - 0.1, 0.1)),
      true,
    ),
    crownRed,
  );
  panelGeometry(
    g,
    panel(N(32), N(4, 3), (u, v) => visor(u, v, -0.0016), solid('#655347')),
    under,
  );
  panelGeometry(
    g,
    panel(N(48), 3, (u, v) => visor(u, 1, mix(0.002, -0.0016, v)), solid('#975045'), true),
    band,
  );
  for (const v of [0.74, 0.88])
    for (let i = 0; i < N(37, 18); i++) {
      const k = N(37, 18),
        a = (i + 0.12) / k,
        b = (i + 0.66) / k;
      trace(g, (t) => visor(mix(a, b, t), v, 0.00242), 1, 0.00053, seam);
    }
  // The embroidered mark lies ON the curved front, not on an extruded badge floating above it.
  // It is a schoolbook doodle: a round-topped upright standing on two circles.
  const device = (x, y, offset = 0.0011) => crown(x * 0.54, 0.28 + y * 0.33, offset);
  const thread = dye('#457461', 'cloth', 0.00041, 0.5);
  const patch = (a, b, c, d, nu, nv, lift) =>
    panelGeometry(
      g,
      panel(
        nu,
        nv,
        (u, v) =>
          device(
            mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v),
            mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v),
            lift,
          ),
        (u, v) => tint('#386a57', 0.88 + 0.18 * cos(u * 60 + v * 4)),
      ),
      thread,
    );
  // Bands of one outline, bottom to top: [height, half-width] pairs about a centre line.
  const bands = (x, rows, nu, lift) => {
    for (let i = 1; i < rows.length; i++) {
      const [y0, w0] = rows[i - 1],
        [y1, w1] = rows[i];
      patch([x - w0, y0], [x + w0, y0], [x + w1, y1], [x - w1, y1], nu, N(3, 2), lift);
    }
  };
  const mid = 0.05,
    R = 0.2,
    k = R * 0.414,
    W = 0.17,
    base = -0.2;
  for (const s of [-1, 1])
    bands(
      mid + s * R,
      [
        [base - R, k],
        [base - k, R],
        [base + k, R],
        [base + R, k],
      ],
      N(4, 3),
      0.0011,
    );
  // The upright is sewn over the circles, a thread's thickness higher, so the two never fight.
  bands(
    mid,
    [
      [base, W],
      [0.26, W],
      [0.72, W],
      [0.72 + W * 0.71, W * 0.71],
      [0.72 + W, W * 0.22],
    ],
    N(3, 2),
    0.0014,
  );
  for (const a of [-1.84, 1.84]) {
    const pt = crown(a, 0.51, 0.0008),
      f = frame(g, ...pt, -0.42, a);
    torus(f, 0, 0, 0, 0.0042, 0.00085, dye('#845648'), 0, 0, 0, 1, 0.91, 1);
    ell(f, 0, 0, 0.0001, 0.003, 0.0028, 0.0009, band, 0, 0, 0, 0);
  }
  ell(g, -0.002, 0.2075, -0.011, 0.0071, 0.0031, 0.0072, crownRed, 0, 0, 0, 0);
  trace(
    g,
    (u) => {
      const a = pi + mix(-0.5, 0.5, u);
      return [0.172 * sin(a), 0.045, -0.009 + 0.165 * cos(a)];
    },
    N(16),
    0.0033,
    dye('#7e3c35', 'leather'),
  );
}
function interp(rows, y) {
  let j = 1;
  while (j < rows.length - 1 && y > rows[j][0]) j++;
  const a = rows[j - 1],
    b = rows[j];
  let t = sat((y - a[0]) / (b[0] - a[0]));
  return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
}
export function redVest(g, detail, sh, wa) {
  const halves = [],
    sewn = (geo, brush) => panelGeometry(g, biasHem(geo), brush),
    N = (x, min = 5) => Math.max(min, Math.round(x * detail)),
    white = dye('#bcb49f'),
    red = dye('#ab4336'),
    binding = dye('#883f34'),
    stitch = dye('#c08260', 'cloth', 0.00045),
    brass = dye('#a88b60', 'metal', 0.0015, 0.72),
    tape = dye('#5e493a');
  const rows = [
    [0.68, wa * 1.24, 0.137],
    [0.73, wa * 1.23, 0.139],
    [0.79, wa * 1.24, 0.132],
    [0.875, sh * 1.13, 0.146],
    [0.95, sh * 1.14, 0.136],
    [1.016, sh * 1.04, 0.107],
    [1.045, 0.121, 0.096],
    [1.067, 0.071, 0.069],
  ];
  // Two fronts and two backs; each pair shares the exact shoulder seam at v=1. Above the
  // armpit the edges separate to leave an opening for the white sleeve. Nothing floats on top.
  for (const s of [-1, 1]) {
    const cut = (front, u, v, lift = 0) => {
      const orientation = front ? 1 : -1,
        a = mix(front ? 0.21 : 0, pi * 0.5, u),
        flank = sin(a), across = cos(a),
        base = 0.669 + 0.013 * flank ** 3 + 0.006 * s * flank - 0.005 * sin(3 * a),
        h = 0.925,
        lower = (y) => {
          const [w, d] = interp(rows, y),
            // The low strap keeps the back taut. Extra length breaks into two oblique
            // welts on the free flank, rather than stripes running around the whole chest.
            bias = 0.009 * s * flank + orientation * 0.015 * across,
            ridge = (q, width) => bell(q, width) - 0.68 * bell(q - 0.016, width * 0.81),
            fold = (0.0038 + 0.005 * flank) * cos(5 * a + 8 * y) * bell(y - 0.71, 0.061) +
              0.0125 * flank ** 1.4 * ridge(y - 0.717 - 0.046 * across - bias, 0.014) +
              0.0098 * flank * ridge(y - 0.787 + 0.047 * across - bias, 0.019) +
              0.007 * bell(a - 1.08, 0.38) * ridge(y - 0.862 - 0.032 * across, 0.026);
          return [(w + fold) * flank, y, (d + fold) * across];
        };
      let x, y, z;
      if (v < 0.65) {
        [x, y, z] = lower(mix(base, h, v / 0.65));
      } else {
        const t = (v - 0.65) / 0.35,
          [x0, , z0] = lower(h),
          ins = 0.069,
          outer = sh * 1.09,
          seamU = front ? u : sat((u - 0.3) / 0.7),
          seamX = !front && u < 0.3 ? ins * sin((pi * 0.5 * u) / 0.3) : mix(ins, outer, seamU),
          seamY = mix(1.058, 1.009, seamU),
          neck = 1 - u;
        // The centre back follows the nape before reaching the same straight shoulder seam.
        const seamZ = !front && u < 0.3 ? 0.064 * cos((pi * 0.5 * u) / 0.3) : 0;
        x = mix(x0, seamX, ease(t)) - 0.009 * u * Math.sin(pi * t);
        y = h + (seamY - h) * sin(pi * t * 0.5);
        z = mix(z0, seamZ, t * t) + (0.048 * u ** 2 + 0.016 * neck) * sin(pi * t);
        if (!front) x *= 1 - neck ** 4 * (1 - t) * 0.1;
      }
      const shoulder = ease((v - 0.79) / 0.21),
        centre = strapU(front, v, 0.5), half = strapU(front, v, 1) - centre,
        lane = (u - centre) / half,
        load = ease((v - 0.63) / 0.24) * (0.0076 * bell(lane, 1.06) -
          0.0037 * bell(Math.abs(lane) - 1.25, 0.44)),
        relief = lift - load;
      return [s * (x + relief * flank * (1 - shoulder)), y + relief * shoulder,
        orientation * (z + relief * across * (1 - shoulder)) - 0.004];
    };
    halves.push({ side: s, cut });
    for (const front of [true, false]) {
      const flip = s * (front ? 1 : -1) < 0,
        yoke = (u) => 0.819 + 0.079 * (1 - u) ** 2 + (front ? 0.01 : -0.018) * sin(pi * u);
      for (const upper of [false, true]) {
        const at = (u, v) => cut(front, u, upper ? mix(yoke(u), 1, v) : yoke(u) * v);
        sewn(
          panel(
            // The pack covers the middle back. Keep the same edge samples on
            // adjoining panels and spend the height rows on the folded lower vest.
            N(front ? 16 : 13, 5),
            N(upper ? 6 : 16, upper ? 3 : 5),
            at,
            (u, v) => tint(upper ? '#c9c1ad' : '#b14434',
              0.98 + 0.065 * bell(u - 0.71, 0.21) - 0.12 * bell(v - 0.058, 0.052) -
              (!front && !upper ? 0.19 * (1 - ease((u - 0.39) / 0.43)) * ease((v - 0.06) / 0.19) : 0)),
            flip,
          ),
          upper ? white : red,
        );
      }
      trace(g, (u) => cut(front, u, yoke(u) - 0.006, 0.0011), N(14, 5), 0.00075, stitch);
      // Binding turns over the armhole edge; its sinuous outline stays on the yoke as the
      // independent cotton sleeve swings underneath it.
      const armBinding = (u,t) => cut(front, 0.957 + 0.043*u, 0.655 + 0.345*t,
        0.0015 + 0.0022*sin(pi*u));
      panelGeometry(g, panel(2,N(12,5),armBinding,(u,t)=>tint(t<0.48?'#9f4537':'#b8aa93',
        0.87+0.14*sin(pi*u)),flip), binding);
      // Straight return from the face to the underside: no intermediate width row.
      sewn(panel(N(14, 5), 1, (u, t) => {
        const p = cut(front, u, 0, -0.0048 * t); p[1] += 0.0045 * t; return p;
      }, solid('#813c31'), !flip), binding);
      trace(g, (u) => cut(front, u, 0.012, 0.0014), N(14, 5), 0.00165, binding, biasHem);
      if (front) {
        // The opening turns inward here. Back the zipper with a continuous knit facing:
        // seeing the set through the collar is worse than showing the underside of the tee.
        const facing = (u, v) => {
          const p = cut(true, 0.011, mix(0.61, 1, v));
          return [p[0] * (1 - 0.86 * u), p[1] - 0.0013 - 0.007 * u, p[2] - 0.0022 - 0.015 * u];
        };
        panelGeometry(
          g,
          panel(1, N(9, 4), facing, solid('#35404a'), s > 0),
          dye('#39444b', 'cloth', 0.00071),
        );
        trace(g, (t) => cut(true, 0.004, t, 0.0012), N(16, 6), 0.0022, tape, biasHem);
        trace(g, (t) => cut(true, 0.003, t, 0.0028), N(16, 6), 0.0009, brass, biasHem);
        const pocket = (u, v) =>
          cut(
            true,
            0.19 + 0.48 * u,
            0.16 + 0.09 * u + 0.093 * v,
            0.002 + 0.002 * sin(pi * u) * sin(pi * v),
          );
        sewn(panel(N(8, 4), N(4, 2), pocket, (u, v) => tint('#a03c30', 0.95 + 0.07 * v), flip), red);
        trace(g, (u) => pocket(u, 0.98), N(10, 4), 0.0018, binding, biasHem);
      }
    }
  }
  // Rib-knit crewneck: the tapered textured neck ends behind this continuous raised ring.
  const tee = [
    [0.661, 0.145, 0.113],
    [0.719, 0.145, 0.114],
    [0.874, 0.159, 0.13],
    [0.968, 0.168, 0.127],
    [1.01, 0.156, 0.105],
    [1.043, 0.099, 0.082],
    [1.06, 0.07, 0.065],
    [1.071, 0.063, 0.06],
    [1.076, 0.06, 0.058],
  ];
  const rib = (u, v) => {
    const a = tau * u,
      cs = cos(a),
      // Spend the rows on the rolled neck rather than the tees hidden under the vest.
      y = 1.076 - 0.415 * (1 - v) ** 1.48,
      [rx, rz] = interp(tee, y),
      tuck = bell(y - 1.032, 0.023) * (1 - Math.max(0, cs) ** 4),
      roll = 0.0018 * bell(y - 1.073, 0.0035),
      fold = 0.0025 * cos(8 * a + 5 * y) * bell(y - 0.758, 0.078);
    return [
      (rx * (1 - 0.14 * tuck) + roll + fold) * sin(a),
      y - 0.008 * tuck - 0.011 * Math.max(0, cs) ** 2 * ease((y - 1.025) / 0.052),
      -0.005 + (rz * (1 - 0.105 * tuck) + roll + fold) * cs,
    ];
  };
  // Keep a closed shirt behind the opening. Its hidden body only needs the fit
  // stations; reserve the closely spaced rows for the visible rolled collar.
  const knitRows = (detail >= 0.7
    ? [0.661, 0.719, 0.874, 0.968, 1.010, 1.030, 1.043, 1.060, 1.071, 1.073, 1.076]
    : [0.661, 0.874, 0.968, 1.010, 1.043, 1.060, 1.071, 1.076]
  ).map((y) => 1 - ((1.076 - y) / 0.415) ** (1 / 1.48));
  const knitV = (t) => {
    const j = t * (knitRows.length - 1), i = Math.min(knitRows.length - 2, Math.floor(j));
    return mix(knitRows[i], knitRows[i + 1], j - i);
  };
  panelGeometry(
    g,
    panel(N(22, 9), knitRows.length - 1, (u, t) => rib(u, knitV(t)), (u, t) => {
      const v = knitV(t);
      return tint('#35404a', 0.96 + 0.04 * cos(u * tau * 53) * ease((v - 0.96) / 0.04) + 0.035 * (1 - v));
    }),
    dye('#39444b', 'cloth', 0.00071),
  );
  trace(g, (u) => rib(u, 0.993), N(26, 10), 0.00105, dye('#414c50'));
  return halves;
}
export { panel as cutPanel, trace as piping };
// The two rotation bases are correlated. Three's generic morph box assumes they can each be
// fully applied at once, inventing 15 cm of leg below the floor. Keep a pose-local instance box
// for framing/collision; retain the geometry's conservative sphere for frustum culling.
class SewnLeg extends T.Mesh {
  get boundingBox() {
    const [s, c] = this.morphTargetInfluences;
    if (s === this._s && c === this._c && this._fit) return this._fit;
    this._s = s;
    this._c = c;
    const box = (this._fit ||= new T.Box3()).makeEmpty(),
      pt = new T.Vector3();
    const p = this.geometry.attributes.position.array,
      [a, b] = this.geometry.morphAttributes.position;
    for (let i = 0; i < p.length; i += 3)
      box.expandByPoint(
        pt.set(
          p[i],
          p[i + 1] + s * a.array[i + 1] + c * b.array[i + 1],
          p[i + 2] + s * a.array[i + 2] + c * b.array[i + 2],
        ),
      );
    return box;
  }
}
const pantsPigment = surface('cloth', { size: 0.00107, finish: 0.22 });
export function redDenim(hip, side, scale, knee, detail) {
  const W = Math.max(14, Math.round(25 * detail)),
    H = Math.max(16, Math.round(40 * detail)),
    [sx, sy, sz] = scale;
  const rows = [
    [-0.526, 0.061, 0.056],
    [-0.482, 0.062, 0.06],
    [-0.436, 0.068, 0.065],
    [-0.358, 0.078, 0.076],
    [-0.285, 0.074, 0.07],
    [-0.23, 0.083, 0.084],
    [-0.12, 0.097, 0.103],
    [-0.05, 0.105, 0.108],
    [0.025, 0.099, 0.101],
  ];
  function at(u, v) {
    const a = tau * u,
      y = mix(-0.526, 0.025, v),
      [rx, rz] = interp(rows, y),
      sn = sin(a),
      cs = cos(a),
      x = side * (0.012 - 0.007 * ease((y + 0.14) / 0.15)),
      zc = 0.003 - 0.01 * bell(y + 0.364, 0.066);
    const fan = (c, w, tilt, mag) => {
      let q = y - c - tilt * sin(a + 0.43 * side);
      return mag * (bell(q, w) - 0.65 * bell(q - 0.014, w * 0.82));
    };
    const fold =
      fan(-0.246, 0.012, 0.035, 0.0065) * (1 - 0.62 * cs) +
      fan(-0.284, 0.014, -0.025, 0.0053) * (1 - 0.5 * cs) +
      fan(-0.459, 0.01, 0.025, 0.0062) +
      fan(-0.494, 0.009, -0.014, 0.0048) +
      fan(-0.056, 0.014, -0.038, 0.0043) * (0.7 + 0.25 * cs);
    return [(x + (rx + fold) * sn) * sx, y * sy, (zc + (rz + fold) * cs) * sz];
  }
  const geo = panel(W, H, at, (u, v) => {
    const a = tau * u,
      y = mix(-0.526, 0.025, v),
      face = cos(a),
      wear =
        0.7 * bell(y + 0.245, 0.08) * sat(0.3 + 0.7 * face) +
        0.42 * bell(y + 0.484, 0.028) +
        0.23 * bell(y + 0.1, 0.08) * sat(face),
      seam = Math.min(abs(sin(a - (pi * side) / 2)), 1),
      fleck = 0.02 * cos(29 * a + 0.8 * sin(y * 20));
    const ink = tint('#42586b', 1 + wear * 0.21 + fleck - 0.14 * bell(seam, 0.09));
    return ink.map((x, i) => x * (1 + wear * (i === 0 ? 0.18 : i === 1 ? 0.06 : 0)));
  });
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    bs = [new Float32Array(p.count * 3), new Float32Array(p.count * 3)],
    bn = bs.map((a) => new Float32Array(a.length)),
    sf = new Float32Array(p.count * 4),
    flow = new Float32Array(p.count * 3),
    v = new T.Vector3(),
    dir = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) - knee[1],
      z = p.getZ(i) - knee[2],
      w = ease((0.07 - y) / 0.134);
    // A two-bone rotation about X is exactly two blend shapes, not a ball wedged into a knee.
    bs[0].set([0, -z * w, y * w], 3 * i);
    bs[1].set([0, -y * w, -z * w], 3 * i);
    v.fromBufferAttribute(n, i);
    bn[0].set([0, -v.z * w, v.y * w], 3 * i);
    bn[1].set([0, -v.y * w, -v.z * w], 3 * i);
    dir
      .set(0.23, -1, 0.02)
      .addScaledVector(v, -dir.dot(v))
      .normalize()
      .toArray(flow, 3 * i);
    sf.set(pantsPigment, 4 * i);
  }
  geo.setAttribute('surf', new T.BufferAttribute(sf, 4));
  geo.setAttribute('flow', new T.BufferAttribute(flow, 3));
  geo.setAttribute('glow', new T.BufferAttribute(new Float32Array(p.count), 1));
  geo.morphTargetsRelative = true;
  for (const [key, arr] of [
    ['position', bs],
    ['normal', bn],
  ])
    geo.morphAttributes[key] = arr.map((a, j) => {
      const b = new T.BufferAttribute(a, 3);
      b.name = j ? 'bendCos' : 'bendSin';
      return b;
    });
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const m = new SewnLeg(geo, actorMaterial());
  m.name = 'Red · continuous denim';
  m.receiveShadow = m.castShadow = true;
  hip.add(m);
}
