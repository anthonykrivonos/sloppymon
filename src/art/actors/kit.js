import * as THREE from 'three';

// Clay forms are painted and fused by joint, not drawn as individual primitives.
// A second instance reuses all of its first instance's finished geometry.
export const sides = [-1, 1],
  PI = Math.PI,
  TAU = 2 * PI;
export const ink = '#31272f',
  cream = '#fff1cf',
  ivory = '#fff9e7',
  pink = '#df897f';
const unit = new Map(),
  colors = new Map(),
  pending = new WeakMap();
const mat = new THREE.MeshStandardMaterial({
  name: 'Gouache · satin',
  vertexColors: true,
  roughness: 0.88,
  metalness: 0,
});
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const vec = (p) => v(p[0], p[1], p[2]);
const ident = new THREE.Matrix4();
const xform = (x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(
    v(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    v(sx, sy, sz),
  );
function rgb(c) {
  if (!colors.has(c)) colors.set(c, new THREE.Color(c));
  return colors.get(c);
}
function unitGeo(key, gen) {
  if (!unit.has(key)) unit.set(key, gen());
  return unit.get(key);
}
function meshGeo(vertices, indices, normals) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  else g.computeVertexNormals();
  return g;
}
export function frame(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = xform(x, y, z, rx, ry, rz, sx, sy, sz);
  if (g.base) m.premultiply(g.m);
  return { base: g.base || g, m };
}
function add(g, geo, c, m = ident) {
  const base = g.base || g;
  let q = pending.get(base);
  if (!q) pending.set(base, (q = []));
  q.push([geo, c, g.base ? new THREE.Matrix4().multiplyMatrices(g.m, m) : m]);
}
export function joint(p, name, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const j = new THREE.Group();
  j.name = name;
  j.userData.rigJoint = true;
  j.position.set(x, y, z);
  j.rotation.set(rx, ry, rz, 'YXZ');
  p.add(j);
  return j;
}
export function ell(g, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0, d = 1) {
  const geo = unitGeo(
    's' + d,
    () =>
      new THREE.SphereGeometry(1, d === 2 ? 22 : d === 0 ? 9 : 16, d === 2 ? 14 : d === 0 ? 6 : 10),
  );
  add(g, geo, col, xform(x, y, z, rx, ry, rz, a, b, c));
}
export function pear(g, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0) {
  const geo = unitGeo('pear', () => {
    const geo = new THREE.SphereGeometry(1, 18, 12),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        k = 1 - 0.17 * y;
      p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k - 0.075 * (1 - y * y));
    }
    geo.computeVertexNormals();
    return geo;
  });
  add(g, geo, col, xform(x, y, z, rx, ry, rz, a, b, c));
}
export function rock(g, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0, round = 0) {
  const geo = unitGeo('rock' + round, () => {
    const raw = new THREE.IcosahedronGeometry(1, round),
      p = raw.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        f = 1 + 0.075 * Math.sin(7 * x + 3 * y) * Math.cos(5 * z - 2 * y);
      p.setXYZ(i, x * f, y * f, z * f);
    }
    raw.computeVertexNormals();
    return raw;
  });
  add(g, geo, col, xform(x, y, z, rx, ry, rz, a, b, c));
}
// Each ring is [x,y,z, radius across, radius in depth]. The frame is parallel-transported.
export function tube(g, pts, col, n = 9) {
  const verts = [],
    idx = [];
  let u;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      t = vec(pts[Math.min(i + 1, pts.length - 1)])
        .sub(vec(pts[Math.max(0, i - 1)]))
        .normalize();
    if (!u || Math.abs(t.dot(u)) > 0.98)
      u = new THREE.Vector3()
        .crossVectors(t, Math.abs(t.z) < 0.89 ? v(0, 0, 1) : v(0, 1, 0))
        .normalize();
    else u.addScaledVector(t, -t.dot(u)).normalize();
    const w = new THREE.Vector3().crossVectors(u, t).normalize();
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n,
        h = Math.cos(a) * Math.max(0.00002, p[3]),
        k = Math.sin(a) * Math.max(0.00002, p[4] ?? p[3]);
      verts.push(p[0] + h * u.x + k * w.x, p[1] + h * u.y + k * w.y, p[2] + h * u.z + k * w.z);
      if (i) {
        const a0 = (i - 1) * n + j,
          b0 = (i - 1) * n + ((j + 1) % n);
        idx.push(a0, a0 + n, b0 + n, a0, b0 + n, b0);
      }
    }
  }
  for (let cap = 0; cap < 2; cap++) {
    const k = cap ? pts.length - 1 : 0,
      p = pts[k],
      id = verts.length / 3;
    verts.push(p[0], p[1], p[2]);
    for (let j = 0; j < n; j++) {
      const a = k * n + j,
        b = k * n + ((j + 1) % n);
      if (cap) idx.push(id, b, a);
      else idx.push(id, a, b);
    }
  }
  add(g, meshGeo(verts, idx), col);
}
// Long continuous hide, with orientation and pigment specified along a curved spine.
export function paintedSpine(g, pts, facing, paint, ribs = 0.041) {
  const sides = 28,
    detail = 5,
    len = pts.length - 1,
    count = len * detail,
    curve = new THREE.CatmullRomCurve3(pts.map(vec), false, 'catmullrom', 0.43),
    vectors = [],
    buckets = new Map();
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      k = Math.min(len - 1, Math.floor(t * len)),
      f = t * len - k,
      p = curve.getPoint(t),
      axis = curve.getTangent(t),
      front = vec(facing(t * len));
    front.addScaledVector(axis, -axis.dot(front)).normalize();
    const across = new THREE.Vector3().crossVectors(axis, front).normalize(),
      radius = (pts[k][3] + (pts[k + 1][3] - pts[k][3]) * f) * (1 + ribs * Math.cos(TAU * f));
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const a = (j * TAU) / sides,
        n = front
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(across, Math.sin(a))
          .normalize(),
        p2 = p.clone().addScaledVector(n, radius);
      ring.push([p2.x, p2.y, p2.z, n.x, n.y, n.z]);
    }
    vectors.push(ring);
  }
  for (let i = 0; i < count; i++)
    for (let j = 0; j < sides; j++) {
      const a = (TAU * (j + 0.5)) / sides,
        col = paint((i + 0.5) / detail, a > PI ? a - TAU : a);
      if (!buckets.has(col)) buckets.set(col, [[], [], []]);
      const [p, n, ix] = buckets.get(col),
        k = p.length / 3,
        jj = (j + 1) % sides;
      for (const v of [vectors[i][j], vectors[i][jj], vectors[i + 1][jj], vectors[i + 1][j]]) {
        p.push(v[0], v[1], v[2]);
        n.push(v[3], v[4], v[5]);
      }
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  for (const [c, [p, n, ix]] of buckets) add(g, meshGeo(p, ix, n), c);
}
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export function stem(g, a, b, r1, r2, col, n = 9) {
  tube(
    g,
    [
      [...a, r1],
      [...mix(a, b, 0.15), r1],
      [...mix(a, b, 0.84), r2],
      [...b, r2],
    ],
    col,
    n,
  );
}
export function fang(g, a, b, r, col = ivory) {
  tube(
    g,
    [
      [...a, r * 0.85],
      [...mix(a, b, 0.18), r],
      [...mix(a, b, 0.65), r * 0.56],
      [...b, 0.001],
    ],
    col,
    8,
  );
}
export function leaf(g, a, b, w, d, col, bend = [0, 0, 0]) {
  const p = (t, k, h) => {
    const m = mix(a, b, t),
      s = Math.sin(PI * t);
    return [m[0] + bend[0] * s, m[1] + bend[1] * s, m[2] + bend[2] * s, w * k, d * h];
  };
  tube(
    g,
    [
      p(0, 0.24, 0.45),
      p(0.23, 0.81, 0.91),
      p(0.45, 1, 1),
      p(0.7, 0.77, 0.72),
      p(0.88, 0.39, 0.4),
      p(1, 0.013, 0.015),
    ],
    col,
    10,
  );
}
export function line(g, pts, r, col = ink, n = 6) {
  tube(
    g,
    pts.map((p, i) => [...p, r * (i === 0 || i === pts.length - 1 ? 0.46 : 1)]),
    col,
    n,
  );
}
// An inked silhouette or emblem in the XY plane. Both sides are modelled.
export function cut(g, outline, z, depth, col, bevel = 0) {
  const shape = new THREE.Shape();
  outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    steps: 1,
    curveSegments: 5,
  });
  add(g, geo, col, xform(0, 0, z - depth / 2, 0, 0, 0));
}
export function torus(g, x, y, z, r, t, c, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const geo = unitGeo('ring' + r + '/' + t, () => new THREE.TorusGeometry(r, t, 6, 26));
  add(g, geo, c, xform(x, y, z, rx, ry, rz, sx, sy, sz));
}
// Surface coordinates: longitude 0 faces +Z; latitude 0 is the equator.
export function surf(g, center, r, lon, lat, lift = 0) {
  const a = Math.cos(lat) * Math.sin(lon),
    b = Math.sin(lat),
    c = Math.cos(lat) * Math.cos(lon),
    n = v(a / r[0], b / r[1], c / r[2]).normalize();
  return frame(
    g,
    center[0] + a * r[0] + n.x * lift,
    center[1] + b * r[1] + n.y * lift,
    center[2] + c * r[2] + n.z * lift,
    -Math.asin(n.y),
    Math.atan2(n.x, n.z),
  );
}
// A tailored domed surface from a variable hemline to the crown.
export function hood(g, o, r, hem, col) {
  const pos = [],
    norm = [],
    ix = [],
    n = 32,
    k = 9;
  for (let j = 0; j <= k; j++)
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        lo = typeof hem === 'function' ? hem(a) : hem,
        b = lo + ((PI * 0.5 - lo) * j) / k,
        x = Math.sin(a) * Math.cos(b),
        y = Math.sin(b),
        z = Math.cos(a) * Math.cos(b),
        nn = v(x / r[0], y / r[1], z / r[2]).normalize();
      pos.push(o[0] + r[0] * x, o[1] + r[1] * y, o[2] + r[2] * z);
      norm.push(nn.x, nn.y, nn.z);
      if (j < k) {
        const u = j * n + i,
          w = j * n + ((i + 1) % n);
        ix.push(u, w, w + n, u, w + n, u + n);
      }
    }
  add(g, meshGeo(pos, ix, norm), col);
}
// Curved, painted decal. Unlike a flat disk, it remains attached at grazing angles.
export function patch(g, o, r, lon, lat, sw, sh, col, tilt = 0, edge = null, lift = 0.007) {
  const span = Math.max(sw, sh),
    vertices = [],
    idx = [],
    normals = [],
    n = span > 0.72 ? 36 : 22,
    rings = span > 0.72 ? 8 : 3;
  for (let k = 0; k <= rings; k++)
    for (let j = 0; j < n; j++) {
      const t = (TAU * j) / n,
        h = ((edge ? edge(t) : 1) * k) / rings,
        x = h * Math.cos(t) * sw,
        y = h * Math.sin(t) * sh;
      const u = lon + x * Math.cos(tilt) - y * Math.sin(tilt),
        v0 = lat + x * Math.sin(tilt) + y * Math.cos(tilt),
        a = Math.sin(u) * Math.cos(v0),
        b = Math.sin(v0),
        c = Math.cos(u) * Math.cos(v0),
        norm = v(a / r[0], b / r[1], c / r[2]).normalize();
      vertices.push(
        o[0] + r[0] * a + norm.x * lift,
        o[1] + r[1] * b + norm.y * lift,
        o[2] + r[2] * c + norm.z * lift,
      );
      normals.push(norm.x, norm.y, norm.z);
      if (k) {
        const cur = k * n + j,
          prev = (k - 1) * n + j,
          nx = k * n + ((j + 1) % n),
          pr = (k - 1) * n + ((j + 1) % n);
        idx.push(prev, cur, nx, prev, nx, pr);
      }
    }
  add(g, meshGeo(vertices, idx, normals), col);
}
// Ink art with specified corners, projected onto a curved shell (longitude, latitude).
export function mark(g, o, r, outline, col, lift = 0.007) {
  const vs = outline.map(([a, b]) => new THREE.Vector2(a, b)),
    faces = THREE.ShapeUtils.triangulateShape(vs, []),
    p = [],
    ns = [],
    idx = [];
  function point(u, b) {
    const x = Math.sin(u) * Math.cos(b),
      y = Math.sin(b),
      z = Math.cos(u) * Math.cos(b),
      n = v(x / r[0], y / r[1], z / r[2]).normalize();
    p.push(
      o[0] + x * r[0] + n.x * lift,
      o[1] + y * r[1] + n.y * lift,
      o[2] + z * r[2] + n.z * lift,
    );
    ns.push(n.x, n.y, n.z);
  }
  for (let [ia, ib, ic] of faces) {
    let a = vs[ia],
      b = vs[ib],
      c = vs[ic];
    if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0) [b, c] = [c, b];
    const n = Math.max(
      1,
      Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / 0.19),
    );
    let rows = [];
    for (let j = 0; j <= n; j++) {
      const row = [];
      rows.push(row);
      for (let i = 0; i + j <= n; i++) {
        row.push(p.length / 3);
        point(
          a.x + ((b.x - a.x) * i) / n + ((c.x - a.x) * j) / n,
          a.y + ((b.y - a.y) * i) / n + ((c.y - a.y) * j) / n,
        );
        if (j && i) {
          idx.push(
            rows[j - 1][i - 1],
            rows[j - 1][i],
            row[i - 1],
            rows[j - 1][i],
            row[i],
            row[i - 1],
          );
        }
      }
      if (j) {
        const i = row.length - 1;
        idx.push(rows[j - 1][i], rows[j - 1][i + 1], row[i]);
      }
    }
  }
  add(g, meshGeo(p, idx, ns), col);
}
export function eye(g, o, r, side, opts = {}) {
  const {
    lon = 0.54,
    lat = 0.13,
    w = r[0] * 0.16,
    h = r[1] * 0.22,
    style = 'dark',
    iris = '#765243',
    angle = 0,
  } = opts;
  const f = frame(surf(g, o, r, side * lon, lat, 0.003), 0, 0, 0, 0, 0, side * angle);
  if (style === 'slit') {
    line(
      f,
      [
        [-w, 0.1 * h, 0],
        [-0.45 * w, -0.08 * h, 0.008],
        [0.1 * w, -0.13 * h, 0.011],
        [w, 0.18 * h, 0],
      ],
      Math.max(0.009, w * 0.2),
    );
    return;
  }
  const depth = Math.max(w * 0.32, 0.008);
  if (style === 'anime') {
    const edge = [
      [-0.97, 0.07],
      [-0.7, 0.54],
      [-0.16, 0.86],
      [0.49, 0.89],
      [0.99, 0.53],
      [0.92, -0.14],
      [0.52, -0.63],
      [-0.14, -0.69],
      [-0.69, -0.41],
    ];
    const rim = frame(f, 0, 0, 0, 0, 0, 0, side, 1, 1);
    cut(
      rim,
      edge.map(([x, y]) => [x * w, y * h]),
      0,
      0.006,
      ink,
    );
    cut(
      rim,
      edge.map(([x, y]) => [x * w * 0.91, (y * 0.83 - 0.043) * h]),
      0.005,
      0.003,
      ivory,
    );
    ell(f, -side * w * 0.071, -h * 0.002, 0.009, w * 0.487, h * 0.658, 0.006, iris);
    ell(f, -side * w * 0.09, h * 0.101, 0.014, w * 0.257, h * 0.413, 0.004, ink);
    ell(f, -w * 0.205, h * 0.301, 0.018, w * 0.162, h * 0.16, 0.003, ivory, 0, 0, 0, 0);
    return;
  }
  ell(f, 0, 0, 0, w, h, depth, ink, 0, 0, 0, 1);
  if (style === 'white' || style === 'angry') {
    ell(f, 0, -h * 0.025, depth * 0.35, w * 0.9, h * 0.81, depth * 0.83, ivory);
    ell(f, -side * w * 0.15, -h * 0.025, depth * 0.9, w * 0.46, h * 0.71, depth * 0.42, iris);
    ell(f, -side * w * 0.17, -h * 0.008, depth * 1.11, w * 0.26, h * 0.48, depth * 0.32, ink);
    if (style === 'angry')
      line(
        f,
        [
          [-side * w * 0.91, h * 0.23, depth * 0.8],
          [-side * w * 0.06, h * 0.61, depth * 0.93],
          [side * w * 0.88, h * 0.91, depth * 0.55],
        ],
        w * 0.13,
        ink,
      );
  } else {
    ell(f, 0, -h * 0.19, depth * 0.72, w * 0.69, h * 0.58, depth * 0.44, iris);
    ell(f, 0, h * 0.088, depth * 0.9, w * 0.62, h * 0.64, depth * 0.45, ink);
  }
  ell(
    f,
    -w * 0.25,
    h * 0.33,
    depth * 1.38,
    w * 0.23,
    h * 0.21,
    depth * 0.23,
    '#fffdf4',
    0,
    0,
    0,
    0,
  );
  if (w > 0.044)
    ell(
      f,
      w * 0.24,
      -h * 0.31,
      depth * 1.31,
      w * 0.091,
      h * 0.077,
      depth * 0.12,
      '#ffe6b9',
      0,
      0,
      0,
      0,
    );
}
export function eyes(g, o, r, opts = {}) {
  for (const side of sides) eye(g, o, r, side, opts);
}
export function nose(g, x, y, z, w, col = ink) {
  tube(
    g,
    [
      [x, y - w * 0.44, z + w * 0.15, 0.001, 0.001],
      [x, y - w * 0.24, z + w * 0.16, w * 0.71, w * 0.43],
      [x, y + w * 0.15, z, w, w * 0.63],
      [x, y + w * 0.29, z, w * 0.67, w * 0.46],
    ],
    col,
    9,
  );
}
export function smile(g, x, y, z, w, h, col = ink) {
  for (const s of sides)
    line(
      g,
      [
        [x, y, z + 0.001],
        [x + s * w * 0.22, y - h * 0.57, z],
        [x + s * w * 0.54, y - h * 0.7, z - w * 0.06],
        [x + s * w * 0.78, y - h * 0.4, z - w * 0.12],
        [x + s * w, y + h * 0.15, z - w * 0.18],
      ],
      Math.max(0.005, w * 0.065),
      col,
    );
}
export function foot(g, x, y, z, w, h, d, col, claw = null, toes = 2) {
  ell(g, x, y, z, w, h, d, col, -0.06);
  if (claw)
    for (let i = 0; i < toes; i++) {
      const a = (i - (toes - 1) / 2) * w * (toes === 2 ? 0.81 : 0.58);
      fang(
        g,
        [x + a, y + h * 0.06, z + d * (0.7 - (0.09 * Math.abs(a)) / w)],
        [x + a * 1.15, y - h * 0.25, z + d * (1.08 - (0.1 * Math.abs(a)) / w)],
        w * 0.18,
        claw,
      );
    }
}
export function legs4(
  g,
  {
    x = 0.25,
    y = 0.38,
    z = 0.3,
    l = 0.35,
    w = 0.11,
    d = w * 1.1,
    c,
    feet = c,
    claw = null,
    wide = 1,
  },
) {
  for (const s of sides)
    for (const f of sides) {
      const j = joint(g, 'leg' + (f > 0 ? 'F' : 'B') + (s > 0 ? 'R' : 'L'), s * x, y, z * f);
      tube(
        j,
        [
          [0, 0.055, 0, w * 1.08, d],
          [s * 0.015, -l * 0.3, -0.025 * f, w * 1.1, d * 1.02],
          [s * 0.01, -l * 0.66, -0.035 * f, w * 0.79, d * 0.8],
          [s * 0.018, -l * 0.91, 0.01, w * 0.78, d * 0.75],
        ],
        c,
        11,
      );
      foot(j, s * 0.019, -l * 0.88, 0.045, w * 1.07 * wide, w * 0.65, d * 1.33, feet, claw, 3);
    }
}
export function arm(
  g,
  s,
  x,
  y,
  z,
  l,
  w,
  c,
  { hand = c, out = 0.08, front = 0.045, fingers = 0, claw = null } = {},
) {
  const j = joint(g, 'arm' + (s > 0 ? 'R' : 'L'), s * x, y, z);
  tube(
    j,
    [
      [0, 0, 0, w * 0.72],
      [s * out * 0.45, -l * 0.16, front * 0.12, w],
      [s * out * 0.85, -l * 0.48, front * 0.1, w * 0.82],
      [s * out, -l * 0.74, front * 0.7, w * 0.7],
    ],
    c,
    11,
  );
  ell(j, s * out, -l * 0.79, front, w * 0.9, w * 0.97, w * 0.82, hand);
  if (fingers)
    for (let i = 0; i < fingers; i++) {
      const dx = (i - (fingers - 1) * 0.5) * w * 0.54;
      const a = [s * out + dx, -l * 0.86, front + w * 0.12],
        b = [s * out + dx * 1.3, -l * 0.99 - w * 0.09 * (1 - Math.abs(dx) / w), front + w * 0.27];
      if (claw) fang(j, a, b, w * 0.25, claw);
      else stem(j, a, b, w * 0.29, w * 0.17, hand, 7);
    }
  return j;
}
export function biped(g, { x, y, z = 0, l, w, c, feet = c, claw = null, d = w * 1.5 }) {
  for (const s of sides) {
    const j = joint(g, 'leg' + (s > 0 ? 'R' : 'L'), s * x, y, z);
    tube(
      j,
      [
        [0, 0.045, 0, w * 0.81],
        [s * w * 0.15, -l * 0.26, 0, w * 1.02],
        [s * w * 0.16, -l * 0.56, 0.005, w * 0.79],
        [s * w * 0.15, -l * 0.81, 0.014, w * 0.66],
      ],
      c,
      11,
    );
    foot(j, s * w * 0.17, -l * 0.83, d * 0.29, w * 1.01, w * 0.58, d, feet, claw, 3);
  }
}
export function shell(g, x, y, z, a, b, d, c, edge = '#eed8b0') {
  ell(g, x, y, z, a * 1.045, b * 1.035, d * 0.68, edge);
  ell(g, x, y, z - d * 0.15, a, b, d, c);
}
export function whiskers(g, x, y, z, w, col = ink) {
  for (const s of sides)
    for (let j = 0; j < 2; j++)
      line(
        g,
        [
          [s * x, y + j * 0.02, z],
          [s * (x + w * 0.46), y + 0.012 + j * 0.027, z + 0.018],
          [s * (x + w), y + (j ? 1 : -1) * w * 0.24, z - 0.015],
        ],
        0.008,
        col,
      );
}
export function bolt(g, x, y, z, s, col = '#ffda48', rx = 0, ry = 0, rz = 0) {
  const f = frame(g, x, y, z, rx, ry, rz, s, s, s);
  cut(
    f,
    [
      [-0.08, 0.52],
      [0.23, 0.52],
      [0.045, 0.14],
      [0.25, 0.14],
      [-0.2, -0.51],
      [-0.085, -0.04],
      [-0.27, -0.04],
    ],
    0,
    0.045,
    col,
    0.009,
  );
}
function bake(g, q) {
  let vc = 0,
    ic = 0;
  for (const [geo] of q) {
    vc += geo.attributes.position.count;
    ic += geo.index?.count ?? geo.attributes.position.count;
  }
  const p = new Float32Array(vc * 3),
    n = new Float32Array(vc * 3),
    c = new Float32Array(vc * 3),
    ix = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
  let base = 0,
    ii = 0;
  const pt = v(),
    no = v(),
    nm = new THREE.Matrix3();
  for (const [geo, col, m] of q) {
    const src = geo.attributes.position,
      sn = geo.attributes.normal,
      clr = rgb(col);
    nm.getNormalMatrix(m);
    for (let i = 0; i < src.count; i++) {
      pt.fromBufferAttribute(src, i).applyMatrix4(m);
      no.fromBufferAttribute(sn, i).applyMatrix3(nm).normalize();
      const j = (base + i) * 3;
      p[j] = pt.x;
      p[j + 1] = pt.y;
      p[j + 2] = pt.z;
      n[j] = no.x;
      n[j + 1] = no.y;
      n[j + 2] = no.z;
      const glaze = 0.5 + 0.5 * (no.y * 0.72 + no.z * 0.18 - no.x * 0.1);
      c[j] = clr.r * (0.9 + 0.14 * glaze);
      c[j + 1] = clr.g * (0.845 + 0.17 * glaze);
      c[j + 2] = clr.b * (0.83 + 0.17 * glaze) + 0.003 * (1 - glaze);
    }
    const reversed = m.determinant() < 0,
      index = geo.index?.array,
      len = index?.length ?? src.count;
    for (let i = 0; i < len; i += 3) {
      ix[ii++] = base + (index ? index[i] : i);
      ix[ii++] = base + (index ? index[i + (reversed ? 2 : 1)] : i + (reversed ? 2 : 1));
      ix[ii++] = base + (index ? index[i + (reversed ? 1 : 2)] : i + (reversed ? 1 : 2));
    }
    base += src.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.setIndex(new THREE.BufferAttribute(ix, 1));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = g.name + ' paint';
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  g.add(mesh);
}
export function buildActor(kind, name, build) {
  const root = new THREE.Group();
  root.name = name;
  const scale = new THREE.Group();
  scale.name = 'model';
  root.add(scale);
  const body = joint(scale, 'body');
  const result = build(body) || {};
  const groups = [];
  root.traverse((p) => {
    if (pending.has(p)) groups.push(p);
  });
  for (const p of groups) {
    bake(p, pending.get(p));
    pending.delete(p);
  }
  const box = new THREE.Box3().setFromObject(root, true),
    height = result.h || 1,
    s = height / Math.max(0.01, box.max.y - box.min.y);
  scale.scale.setScalar(s);
  scale.position.y = -box.min.y * s;
  root.userData = {
    actor: true,
    kind,
    species: kind === 'creature' ? name : undefined,
    role: kind === 'person' ? name : undefined,
    height,
    gait: result.gait || 'walk',
  };
  return root;
}
export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
