import * as THREE from 'three';

// All geometry is made in scene units. Pigment is in the vertices (rather than
// maps), so a whole building can be merged into one draw without losing its paint.
export const PI = Math.PI,
  TAU = 2 * PI;
const paints = new Map(),
  shapes = new Map();
const up = new THREE.Vector3(0, 1, 0);
export const white = '#fff2d5',
  cream = '#f4dfad',
  ink = '#364d51',
  timber = '#745142',
  brass = '#d7a54f',
  glass = '#65999e';
export const cache = (key, fn) => {
  if (!shapes.has(key)) shapes.set(key, fn());
  return shapes.get(key);
};
export function pigment(c, vc = false) {
  const key = `${c}:${vc}`;
  if (!paints.has(key))
    paints.set(
      key,
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.91,
        metalness: 0,
        vertexColors: vc,
        side: THREE.DoubleSide,
      }),
    );
  return paints.get(key);
}
export function tint(a, b, t) {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}
export function random(seed = 0) {
  let s = (seed ^ 0x762df14b) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function group(p, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new THREE.Group();
  if (p) p.add(g);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  return g;
}
export function mesh(g, geo, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  const m = new THREE.Mesh(geo, pigment(c, !!geo.attributes.color));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
export function box(g, c, x, y, z, w, h, d) {
  return mesh(
    g,
    cache('box', () => new THREE.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
}
export function barrelGeo(n = 8, top = 1, bot = 1) {
  return cache(`cyl:${n}:${top}:${bot}`, () => new THREE.CylinderGeometry(top, bot, 1, n, 1));
}
export function cyl(g, c, x, y, z, r, h, n = 8, top = 1, bot = 1, rz = r) {
  return mesh(g, barrelGeo(n, top, bot), c, x, y, z, r, h, rz);
}
export function ball(g, c, x, y, z, w, h = w, d = w) {
  return mesh(
    g,
    cache('orb', () => new THREE.SphereGeometry(1, 10, 6)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
}
export function beam(g, c, a, b, r, end = 1, n = 6) {
  const start = new THREE.Vector3(...a),
    dir = new THREE.Vector3(...b).sub(start),
    len = dir.length();
  const m = mesh(
    g,
    barrelGeo(n, end),
    c,
    start.x + dir.x * 0.5,
    start.y + dir.y * 0.5,
    start.z + dir.z * 0.5,
    r,
    len,
    r,
  );
  m.quaternion.setFromUnitVectors(up, dir.normalize());
  return m;
}
export function spar(g, c, a, b, width = 0.12, depth = width) {
  const start = new THREE.Vector3(...a),
    dir = new THREE.Vector3(...b).sub(start),
    len = dir.length();
  const m = box(
    g,
    c,
    start.x + dir.x * 0.5,
    start.y + dir.y * 0.5,
    start.z + dir.z * 0.5,
    width,
    len,
    depth,
  );
  m.quaternion.setFromUnitVectors(up, dir.normalize());
  return m;
}
// Flat facets with optional vertex paint; coordinates listed counter-clockwise on the front face.
export function forge() {
  const p = [],
    c = [];
  const shade = (v) => (typeof v === 'number' ? [v, v, v] : v);
  return {
    tri(a, b, d, ca = 1, cb = ca, cd = ca) {
      p.push(...a, ...b, ...d);
      c.push(...shade(ca), ...shade(cb), ...shade(cd));
    },
    quad(a, b, d, e, ca = 1, cb = ca, cd = ca, ce = ca) {
      this.tri(a, b, d, ca, cb, cd);
      this.tri(a, d, e, ca, cd, ce);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      return g;
    },
  };
}
export function silhouette(id, points) {
  return cache('sil:' + id, () => {
    const path = new THREE.Shape();
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    return new THREE.ShapeGeometry(path);
  });
}
export function stamp(g, id, points, c, x, y, z, w, h = w) {
  return mesh(g, silhouette(id, points), c, x, y, z, w, h, 1);
}
export function disc(g, c, x, y, z, r, thick = 0.08, n = 16) {
  const m = cyl(g, c, x, y, z, r, thick, n);
  m.rotation.x = PI / 2;
  return m;
}
export function ring(g, c, x, y, z, r, thick = 0.065) {
  return mesh(
    g,
    cache('ring:' + thick, () => new THREE.TorusGeometry(1, thick, 4, 22)),
    c,
    x,
    y,
    z,
    r,
    r,
    r,
  );
}
export function face(g, w, d, side) {
  return side === 0
    ? group(g, 0, 0, d / 2)
    : side === 1
      ? group(g, w / 2, 0, 0, PI / 2)
      : side === 2
        ? group(g, 0, 0, -d / 2, PI)
        : group(g, -w / 2, 0, 0, -PI / 2);
}
export function faces(g, w, d) {
  return [0, 1, 2, 3].map((i) => face(g, w, d, i));
}
export function block(g, w, d, h, wall, edge, base = '#938674', y = 0) {
  box(g, base, 0, y + 0.15, 0, w + 0.19, 0.3, d + 0.19);
  box(g, wall, 0, y + 0.29 + (h - 0.29) / 2, 0, w, h - 0.29, d);
  box(g, tint(base, cream, 0.22), 0, y + 0.33, 0, w + 0.14, 0.13, d + 0.14);
  box(g, edge, 0, y + h - 0.06, 0, w + 0.19, 0.16, d + 0.19);
}
export function steps(f, x, w, stone = '#bca78b', n = 2, depth = 0.31) {
  for (let i = 0; i < n; i++) {
    const h = (n - i) * 0.13;
    box(
      f,
      i === 0 ? tint(stone, cream, 0.12) : stone,
      x,
      h / 2,
      (i + 0.5) * depth - 0.02,
      w + i * 0.18,
      h,
      depth + 0.025,
    );
  }
}
export function pane(
  f,
  x,
  y,
  w,
  h,
  {
    frame = timber,
    sash = cream,
    paneColor = glass,
    shutters = null,
    divide = true,
    ledge = true,
  } = {},
) {
  box(f, frame, x, y, 0.055, w + 0.15, h + 0.15, 0.14);
  box(f, paneColor, x, y, 0.139, w, h, 0.045);
  stamp(
    f,
    'glint',
    [
      [-0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ],
    tint(paneColor, '#d8edcb', 0.3),
    x - w * 0.21,
    y + h * 0.19,
    0.165,
    w * 0.57,
    h * 0.59,
  );
  if (divide) {
    box(f, sash, x, y, 0.182, 0.045, h + 0.025, 0.05);
    box(f, sash, x, y + h * 0.07, 0.183, w + 0.024, 0.048, 0.05);
  }
  if (ledge) box(f, sash, x, y - h / 2 - 0.079, 0.096, w + 0.29, 0.13, 0.24);
  if (shutters)
    for (const s of [-1, 1]) {
      const off = s * (w * 0.5 + 0.19);
      box(f, shutters, x + off, y, 0.052, 0.25, h + 0.07, 0.095);
      for (const v of [-0.27, 0.03, 0.32])
        box(f, tint(shutters, ink, 0.22), x + off, y + v * h, 0.109, 0.21, 0.047, 0.039);
    }
}
export function door(
  f,
  x,
  w,
  h,
  {
    frame = timber,
    wood = '#9e6647',
    sash = cream,
    glazed = false,
    double = false,
    base = 0.22,
  } = {},
) {
  box(f, frame, x, base + h / 2, 0.065, w + 0.23, h + 0.16, 0.15);
  const n = double ? 2 : 1,
    sw = w / n;
  for (let i = 0; i < n; i++) {
    const xx = x + (i - (n - 1) / 2) * sw;
    box(f, wood, xx, base + h / 2, 0.154, sw - 0.035, h, 0.08);
    const ph = h * (glazed ? 0.62 : 0.32),
      cy = base + h * 0.92 - ph * 0.5;
    box(f, frame, xx, cy, 0.202, sw * 0.78, ph, 0.035);
    box(f, glazed ? '#89b9b8' : '#b0ccba', xx, cy, 0.226, sw * 0.68, ph - 0.09, 0.03);
    if (glazed)
      stamp(
        f,
        'glint',
        [
          [-0.5, -0.5],
          [-0.5, 0.5],
          [0.5, 0.5],
        ],
        '#bfdbcb',
        xx - sw * 0.12,
        cy + ph * 0.12,
        0.244,
        sw * 0.42,
        ph * 0.53,
      );
    else box(f, sash, xx, cy, 0.245, 0.043, ph - 0.08, 0.03);
    box(f, tint(wood, ink, 0.17), xx, base + h * 0.19, 0.21, sw * 0.69, h * 0.17, 0.046);
    ball(
      f,
      brass,
      xx + sw * (double ? (i === 0 ? 0.31 : -0.31) : 0.31),
      base + h * 0.43,
      0.27,
      0.065,
      0.072,
      0.046,
    );
  }
  box(f, sash, x, base + h + 0.09, 0.093, w + 0.33, 0.12, 0.2);
}
export function posts(g, w, d, y0, h, c, r = 0.15) {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      box(g, c, x * (w * 0.5 - 0.01), y0 + h / 2, z * (d * 0.5 - 0.01), r, h, r);
}
export function triangleBody(g, c, x, y, z, w, h, d, yaw = 0) {
  const geo = cache('gable-core', () => {
    const o = forge(),
      a = [-0.5, 0, 0.5],
      b = [0.5, 0, 0.5],
      v = [0.5, 1, 0],
      u = [-0.5, 1, 0],
      e = [-0.5, 0, -0.5],
      j = [0.5, 0, -0.5];
    o.quad(a, b, v, u);
    o.quad(j, e, u, v);
    o.tri(e, a, u);
    o.tri(b, j, v);
    o.quad(e, j, b, a);
    return o.done();
  });
  const m = mesh(g, geo, c, x, y, z, w, h, d);
  m.rotation.y = yaw;
  return m;
}
function shingles(cols, rows) {
  return cache(`tiles:${cols}:${rows}`, () => {
    const o = forge(),
      r = random(cols * 209 + rows);
    for (let j = 0; j < rows; j++) {
      const z0 = j / rows - 0.5,
        z1 = (j + 1) / rows - 0.5,
        shift = (j % 2) * 0.5;
      for (let i = -1; i < cols; i++) {
        const l = Math.max(-0.5, (i + shift) / cols - 0.5),
          u = Math.min(0.5, (i + 1 + shift) / cols - 0.5);
        if (u <= l) continue;
        const s = 0.75 + r() * 0.25,
          slip = ((r() - 0.5) * 0.035) / rows,
          lo = l + 0.004 / cols,
          hi = u - 0.009 / cols,
          last = j === rows - 1 ? 0 : slip;
        const a = [lo, 0.008, z0],
          b = [lo, 0.044, z1 + last],
          c = [hi, 0.044, z1 + last],
          d = [hi, 0.008, z0];
        o.quad(a, b, c, d, s * 0.9, s, s, s * 0.93);
        o.quad(b, [lo, 0.009, z1 + last], [hi, 0.009, z1 + last], c, s * 0.67);
      }
    }
    return o.done();
  });
}
// Ridge runs along X; rotate the entire assembly for a south-facing gable.
export function roof(
  g,
  x,
  y,
  z,
  w,
  d,
  rise,
  c,
  { yaw = 0, wall = '#e8cea0', timberColor = timber, cols = 8, rows = 3, tiles = true } = {},
) {
  const a = group(g, x, y, z, yaw),
    pitch = Math.atan2(rise, d * 0.5),
    len = Math.hypot(rise, d * 0.5);
  triangleBody(a, wall, 0, -0.1, 0, w - 0.53, Math.max(0.07, rise - 0.015), d - 0.58);
  for (const yaw of [0, PI]) {
    const side = group(a, 0, rise * 0.5, Math.cos(yaw) * d * 0.25, yaw);
    side.rotation.order = 'YXZ';
    side.rotation.x = pitch;
    box(side, timberColor, 0, -0.052, 0, w, 0.15, len + 0.05);
    box(side, tiles ? tint(c, ink, 0.26) : c, 0, 0.024, 0, w + 0.02, 0.068, len + 0.055);
    if (tiles) mesh(side, shingles(cols, rows), c, 0, 0.059, 0, w, 1, len);
  }
  const ridge = cyl(a, tint(c, cream, 0.18), 0, rise + 0.082, 0, 0.106, w + 0.08, 8);
  ridge.rotation.z = PI * 0.5;
  return a;
}
export function vault(g, x, y, z, w, d, h, c, ribs = 0, ribColor = cream) {
  const geo = cache('vault', () => {
    const o = forge(),
      n = 12;
    for (let j = 0; j < n; j++) {
      const a = (j / n) * PI,
        b = ((j + 1) / n) * PI,
        p = [-0.5, Math.sin(a), 0.5 * Math.cos(a)],
        q = [0.5, p[1], p[2]],
        v = [0.5, Math.sin(b), 0.5 * Math.cos(b)],
        u = [-0.5, v[1], v[2]];
      o.quad(p, q, v, u, 0.94 + 0.06 * Math.sin(a));
      o.tri([-0.5, 0, 0], p, u, 0.82);
      o.tri([0.5, 0, 0], v, q, 0.82);
    }
    o.quad([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]);
    return o.done();
  });
  mesh(g, geo, c, x, y, z, w, h, d);
  for (let j = 0; j < ribs; j++) {
    const xx = ribs === 1 ? x : x - w * 0.47 + (j / (ribs - 1)) * w * 0.94;
    mesh(g, geo, ribColor, xx, y + 0.013, z, 0.092, h + 0.029, d + 0.043);
  }
}
// Four-slope eaves. Upturned hips and concave roof pitch for timber shrines;
// straight hips for masonry halls. Scaling uses one normalized mesh per profile.
export function hip(g, x, y, z, w, d, h, c, curl = false, top = 0.3) {
  const geo = cache(`hip:${curl}:${top}`, () => {
    const o = forge(),
      corn = curl ? 0.14 : 0;
    const ring = (x, z, y, up) => [
      [-x, y + up, z],
      [0, y, z],
      [x, y + up, z],
      [x, y, 0],
      [x, y + up, -z],
      [0, y, -z],
      [-x, y + up, -z],
      [-x, y, 0],
    ];
    const a = ring(0.5, 0.5, 0, corn),
      b = ring(0.4, 0.39, curl ? 0.1 : 0.22, curl ? 0.026 : 0),
      e = ring(0.5 * top, 0.5 * top, 1, 0);
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8;
      o.quad(a[i], a[k], b[k], b[i], 0.77, 0.8, 0.87, 0.88);
      o.quad(b[i], b[k], e[k], e[i], 0.88, 0.88, 1, 0.97);
      o.tri([0, 1, 0], e[i], e[k]);
      o.tri([0, 0, 0], a[k], a[i], 0.68);
    }
    return o.done();
  });
  return mesh(g, geo, c, x, y, z, w, h, d);
}
const icons = {
  leaf: [
    [-0.48, -0.35],
    [-0.4, 0.04],
    [-0.15, 0.34],
    [0.49, 0.49],
    [0.36, -0.07],
    [0.12, -0.35],
    [-0.22, -0.46],
  ],
  drop: [
    [0, 0.54],
    [0.18, 0.23],
    [0.39, -0.08],
    [0.36, -0.32],
    [0.19, -0.49],
    [-0.13, -0.49],
    [-0.35, -0.32],
    [-0.39, -0.1],
    [-0.27, 0.15],
  ],
  bolt: [
    [0.04, 0.5],
    [0.47, 0.48],
    [0.14, 0.09],
    [0.41, 0.09],
    [-0.24, -0.54],
    [-0.1, -0.09],
    [-0.4, -0.09],
  ],
  stone: [
    [-0.5, -0.2],
    [-0.31, 0.32],
    [0.08, 0.52],
    [0.45, 0.27],
    [0.5, -0.22],
    [0.09, -0.49],
    [-0.28, -0.44],
  ],
  heart: [
    [0, -0.49],
    [-0.47, 0.0],
    [-0.48, 0.24],
    [-0.31, 0.43],
    [-0.12, 0.42],
    [0, 0.26],
    [0.15, 0.42],
    [0.34, 0.43],
    [0.49, 0.27],
    [0.46, 0.03],
  ],
  flame: [
    [-0.13, -0.48],
    [-0.44, -0.29],
    [-0.45, 0.01],
    [-0.31, 0.24],
    [-0.2, 0.04],
    [-0.07, 0.19],
    [0.08, 0.55],
    [0.27, 0.34],
    [0.32, 0.07],
    [0.43, 0.15],
    [0.47, -0.13],
    [0.28, -0.41],
  ],
  eye: [
    [-0.53, 0],
    [-0.23, 0.24],
    [0.02, 0.3],
    [0.27, 0.23],
    [0.54, 0],
    [0.23, -0.2],
    [0, -0.25],
    [-0.24, -0.2],
  ],
  feather: [
    [-0.45, -0.45],
    [-0.29, 0.04],
    [0.04, 0.38],
    [0.47, 0.51],
    [0.4, 0.21],
    [0.21, 0.11],
    [0.37, 0.11],
    [0.21, -0.09],
    [-0.01, -0.16],
    [0.07, -0.18],
    [-0.13, -0.31],
  ],
  wing: [
    [-0.49, 0.38],
    [0.52, -0.04],
    [0.44, -0.34],
    [-0.06, -0.21],
    [-0.28, -0.03],
    [0.02, -0.1],
    [-0.38, 0.13],
    [-0.1, 0.04],
  ],
  diamond: [
    [0, 0.53],
    [0.45, 0],
    [0, -0.53],
    [-0.45, 0],
  ],
  bag: [
    [-0.4, 0.17],
    [0.4, 0.17],
    [0.45, -0.45],
    [-0.45, -0.45],
  ],
  fan: [
    [-0.49, 0.22],
    [-0.33, 0.43],
    [0, 0.52],
    [0.33, 0.43],
    [0.49, 0.22],
    [0.12, -0.43],
    [-0.12, -0.43],
  ],
  shield: [
    [-0.44, 0.43],
    [0.44, 0.43],
    [0.4, -0.1],
    [0.24, -0.32],
    [0, -0.51],
    [-0.26, -0.32],
    [-0.4, -0.1],
  ],
  cap: [
    [-0.48, 0.09],
    [0, 0.45],
    [0.48, 0.09],
    [0, -0.2],
  ],
  star: [
    [0, 0.52],
    [0.13, 0.15],
    [0.5, 0.14],
    [0.2, -0.08],
    [0.32, -0.45],
    [0, -0.24],
    [-0.32, -0.45],
    [-0.2, -0.08],
    [-0.5, 0.14],
    [-0.13, 0.15],
  ],
};
export function icon(g, id, c, x, y, z, s = 1) {
  return stamp(g, id, icons[id] ?? icons.diamond, c, x, y, z, s, s);
}
export function emblem(f, id, x, y, r, ground = ink, mark = cream) {
  disc(f, brass, x, y, 0.13, r, 0.15, 16);
  disc(f, ground, x, y, 0.224, r * 0.86, 0.06, 16);
  icon(f, id, mark, x, y, 0.262, r * 1.33);
  if (id === 'leaf' || id === 'feather')
    spar(
      f,
      ground,
      [x - r * 0.31, y - r * 0.32, 0.276],
      [x + r * 0.3, y + r * 0.3, 0.276],
      0.03,
      0.033,
    );
  if (id === 'stone') {
    spar(f, ground, [x - r * 0.44, y - r * 0.12, 0.27], [x - r * 0.12, y + r * 0.16, 0.27], 0.032);
    spar(f, ground, [x - r * 0.12, y + r * 0.16, 0.27], [x + r * 0.45, y - r * 0.1, 0.27], 0.032);
  }
  if (id === 'eye') {
    disc(f, ground, x, y, 0.28, r * 0.19, 0.021);
    disc(f, mark, x, y, 0.299, r * 0.07, 0.018);
  }
  if (id === 'bag') {
    ring(f, mark, x, y + r * 0.2, 0.264, r * 0.24, 0.17);
  }
  if (id === 'flame') icon(f, 'drop', ground, x + 0.025 * r, y - r * 0.22, 0.28, r * 0.54);
}
export function fieldBall(f, x, y, z, r) {
  disc(f, ink, x, y, z, r, 0.16, 24);
  disc(f, white, x, y, z + 0.092, r * 0.9, 0.05, 24);
  const arc = [
    [-0.5, 0],
    [0.5, 0],
    ...Array.from({ length: 12 }, (_, i) => {
      const t = ((i + 1) / 12) * PI;
      return [0.5 * Math.cos(t), 0.5 * Math.sin(t)];
    }),
  ];
  stamp(f, 'red-hemisphere', arc, '#d95749', x, y, z + 0.124, r * 1.8, r * 1.8);
  box(f, ink, x, y, z + 0.143, r * 1.86, r * 0.13, 0.036);
  disc(f, ink, x, y, z + 0.182, r * 0.295, 0.075);
  disc(f, white, x, y, z + 0.229, r * 0.165, 0.045);
}
const tones = {
  pallet: ['#c26e48', '#f3dfb1', '#72958a'],
  viridian: ['#5c8565', '#e8d5a4', '#6c8a64'],
  pewter: ['#72888d', '#d9cbb3', '#768b82'],
  cerulean: ['#589da5', '#efe0bd', '#5497a5'],
  vermilion: ['#bf704e', '#efd2a1', '#508088'],
  celadon: ['#789c78', '#f0dbae', '#b57a78'],
  fuchsia: ['#9a6474', '#e5cea8', '#956775'],
  saffron: ['#ba9259', '#e9d3a6', '#798d8b'],
  lavender: ['#877791', '#e1d4c1', '#8c799d'],
  cinnabar: ['#a85b49', '#e0c096', '#ab725c'],
  indigo: ['#6e7195', '#ded9c2', '#8c879d'],
};
export function context(o = {}) {
  const text = typeof o.town === 'object' ? (o.town?.id ?? o.town?.name) : o.town;
  const town = String(text ?? 'pallet')
    .trim()
    .toLowerCase()
    .split(/[\s-]+/)[0];
  const t = tones[town] ?? tones.pallet;
  return {
    town,
    roof: o.roof ?? t[0],
    override: o.roof != null,
    wall: t[1],
    accent: t[2],
    label: String(o.label ?? ''),
    v: (Number(o.variant) || 0) | 0,
  };
}
export function lantern(f, x, y, z = 0.13, s = 1) {
  const g = group(f, x, y, z);
  g.scale.setScalar(s);
  box(g, ink, 0, 0, 0, 0.17, 0.49, 0.14);
  box(g, ink, 0, 0.2, 0.14, 0.11, 0.09, 0.36);
  cyl(g, ink, 0, 0.15, 0.31, 0.17, 0.12, 6, 0.72, 1);
  cyl(g, '#f6cb72', 0, -0.02, 0.31, 0.14, 0.27, 6, 0.98, 0.76);
  cyl(g, ink, 0, -0.18, 0.31, 0.13, 0.06, 6);
}
export function stoneLines(f, w, y, z = 0.02, c = '#968672') {
  for (let j = 0; j < Math.floor(w / 0.88); j++) {
    const h = 0.16 + (j % 3) * 0.03;
    box(f, c, -w * 0.46 + j * 0.87, y, 0.017 + z, 0.035, h, 0.014);
  }
}
export function pennant(f, x, y, z, w, h, c, mark = cream) {
  const a = group(f, x, y, z);
  stamp(
    a,
    'banner',
    [
      [-0.5, 0.5],
      [0.5, 0.5],
      [0.5, -0.25],
      [0, -0.5],
      [-0.5, -0.25],
    ],
    c,
    0,
    0,
    0.01,
    w,
    h,
  );
  box(a, mark, 0, h * 0.33, 0.027, w * 0.94, 0.056, 0.035);
  icon(a, 'diamond', mark, 0, -h * 0.05, 0.03, w * 0.64);
  box(a, brass, 0, h * 0.5, 0, w + 0.18, 0.085, 0.1);
}
