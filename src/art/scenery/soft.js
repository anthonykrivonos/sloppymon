import * as THREE from 'three';
import { TAU, random } from './kit.js';
import { recipe } from './stock.js';
import { components } from './pigment.js';

// Smooth, rounded forms. Corners are shared, so light rolls over a shape without facets, and the
// paint sits in the vertices: lighter where a form faces the sky, darker underneath and in seams.

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A ramp of colours: 0 gives the first, 1 the last. */
export function ramp(...colors) {
  const stops = colors.map(components),
    n = stops.length - 1;
  return (t) => {
    const x = clamp01(t) * n,
      i = Math.min(n - 1, Math.floor(x)),
      f = x - i,
      a = stops[i],
      b = stops[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
}
export const mixPaint = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Collects smooth parts into one indexed, vertex-painted geometry. */
export function soft(initial) {
  let stock = initial ? recipe(initial) : null,
    grain = [0, 1, 0];
  const surfaces = [],
    flows = [],
    P = [],
    N = [],
    C = [],
    I = [];
  return {
    P,
    use(kind, options = {}) {
      stock = recipe(kind, options);
      grain = Array.isArray(options.flow) ? options.flow : [0, 1, 0];
      return this;
    },
    point(p, n, c, direction = grain) {
      if (stock) {
        surfaces.push(...stock.data);
        const l = Math.hypot(...direction) || 1;
        flows.push(direction[0] / l, direction[1] / l, direction[2] / l);
      }
      P.push(p[0], p[1], p[2]);
      N.push(n[0], n[1], n[2]);
      C.push(c[0], c[1], c[2]);
      return P.length / 3 - 1;
    },
    tri(a, b, c) {
      I.push(a, b, c);
    },
    quad(a, b, c, d) {
      I.push(a, b, c, a, c, d);
    },
    get triangles() {
      return I.length / 3;
    },
    mark: () => ({ v: P.length / 3, i: I.length }),
    /** Recomputes soft normals for everything added since `mark`. */
    smooth({ v, i }) {
      for (let k = v * 3; k < N.length; k++) N[k] = 0;
      for (let k = i; k < I.length; k += 3) {
        const a = I[k] * 3,
          b = I[k + 1] * 3,
          c = I[k + 2] * 3;
        const ux = P[b] - P[a],
          uy = P[b + 1] - P[a + 1],
          uz = P[b + 2] - P[a + 2],
          vx = P[c] - P[a],
          vy = P[c + 1] - P[a + 1],
          vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        for (const q of [a, b, c]) {
          N[q] += nx;
          N[q + 1] += ny;
          N[q + 2] += nz;
        }
      }
      for (let k = v * 3; k < N.length; k += 3) {
        const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1;
        N[k] /= l;
        N[k + 1] /= l;
        N[k + 2] /= l;
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      if (surfaces.length) {
        if (surfaces.length !== (P.length / 3) * 4)
          throw new Error('Set the first stock before the first vertex');
        g.setAttribute('surf', new THREE.Float32BufferAttribute(surfaces, 4));
        g.setAttribute('flow', new THREE.Float32BufferAttribute(flows, 3));
      }
      g.setIndex(I);
      return g;
    },
  };
}

// Directions spread evenly over the sphere, to ask what can be seen from outside.
const rays = Array.from({ length: 40 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 40,
    q = Math.sqrt(1 - y * y),
    a = i * 2.39996323;
  return [Math.cos(a) * q, y, Math.sin(a) * q];
});
const spheres = new Map();
/** A unit sphere of 20·f² triangles with shared corners. */
export function sphere(f) {
  if (spheres.has(f)) return spheres.get(f);
  const t = (1 + Math.sqrt(5)) / 2,
    base = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ],
    faces = [
      [0, 11, 5],
      [0, 5, 1],
      [0, 1, 7],
      [0, 7, 10],
      [0, 10, 11],
      [1, 5, 9],
      [5, 11, 4],
      [11, 10, 2],
      [10, 7, 6],
      [7, 1, 8],
      [3, 9, 4],
      [3, 4, 2],
      [3, 2, 6],
      [3, 6, 8],
      [3, 8, 9],
      [4, 9, 5],
      [2, 4, 11],
      [6, 2, 10],
      [8, 6, 7],
      [9, 8, 1],
    ];
  const v = [],
    seen = new Map(),
    tris = [];
  const add = (x, y, z) => {
    const l = Math.hypot(x, y, z);
    x /= l;
    y /= l;
    z /= l;
    const key = `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`;
    if (!seen.has(key)) {
      seen.set(key, v.length);
      v.push([x, y, z]);
    }
    return seen.get(key);
  };
  for (const [a, b, c] of faces) {
    const A = base[a],
      B = base[b],
      C = base[c],
      at = (i, j) =>
        add(
          A[0] * (f - i - j) + B[0] * i + C[0] * j,
          A[1] * (f - i - j) + B[1] * i + C[1] * j,
          A[2] * (f - i - j) + B[2] * i + C[2] * j,
        );
    for (let i = 0; i < f; i++)
      for (let j = 0; j < f - i; j++) {
        tris.push([at(i, j), at(i + 1, j), at(i, j + 1)]);
        if (i + j < f - 1) tris.push([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
      }
  }
  const out = { v, tris };
  spheres.set(f, out);
  return out;
}

/**
 * A cluster of soft masses: tree crowns, bushes, boulders.
 * mass = { c: centre, r: radii, f: detail 2–5, yaw, flat: squash of the underside (1 = round) }
 * Faces buried in a neighbour are left out, seams between masses are painted darker, and the
 * shading normals lean toward the roundness of the whole cluster, so it reads as one soft volume.
 * paint(light 0–1, position, mass index) → colour.
 */
export function clump(S, masses, o) {
  const {
    paint,
    seed = 1,
    lump = 0.05,
    bend = 0.4,
    seam = 0.3,
    up = 0.3,
    lift = 0.22,
    grain = 0.04,
    floor = -Infinity,
    // Whether the ground hides what can only be seen from below (false for an arch one walks under).
    grounded = floor > -Infinity,
    heart = null,
  } = o;
  const r = random(seed * 977 + 13);
  const M = masses.map((m) => {
    const yaw = m.yaw ?? 0;
    return {
      ...m,
      cos: Math.cos(yaw),
      sin: Math.sin(yaw),
      flat: m.flat ?? 1,
      lump: m.lump ?? lump,
      ph: [r() * TAU, r() * TAU, r() * TAU],
    };
  });
  let lo = Infinity,
    hi = -Infinity,
    hx = 0,
    hy = 0,
    hz = 0,
    weight = 0;
  for (const m of M) {
    lo = Math.min(lo, m.c[1] - m.r[1] * m.flat);
    hi = Math.max(hi, m.c[1] + m.r[1]);
    const w = m.r[0] * m.r[1] * m.r[2];
    hx += m.c[0] * w;
    hy += m.c[1] * w;
    hz += m.c[2] * w;
    weight += w;
  }
  lo = Math.max(lo, floor);
  const H = heart ?? [hx / weight, hy / weight - 0.22 * (hi - lo), hz / weight];
  // How deep a point sits in a mass: under 1 is inside.
  const depth = (m, x, y, z) => {
    const dx = x - m.c[0],
      dy = y - m.c[1],
      dz = z - m.c[2],
      lx = dx * m.cos - dz * m.sin,
      lz = dx * m.sin + dz * m.cos;
    return Math.hypot(lx / m.r[0], dy / (m.r[1] * (dy < 0 ? m.flat : 1)), lz / m.r[2]);
  };
  // Whether a ray from (x, y, z) along d runs into a mass. The mass is taken slightly small, so
  // that only what is surely hidden counts as hidden.
  const hits = (m, x, y, z, d) => {
    const ry = m.r[1] * (1 + m.flat) * 0.5 * 0.94,
      dx = x - m.c[0],
      dy = y - (m.c[1] - m.r[1] * (1 - m.flat) * 0.5),
      dz = z - m.c[2],
      ox = (dx * m.cos - dz * m.sin) / (m.r[0] * 0.94),
      oy = dy / ry,
      oz = (dx * m.sin + dz * m.cos) / (m.r[2] * 0.94),
      ex = (d[0] * m.cos - d[2] * m.sin) / (m.r[0] * 0.94),
      ey = d[1] / ry,
      ez = (d[0] * m.sin + d[2] * m.cos) / (m.r[2] * 0.94),
      c = ox * ox + oy * oy + oz * oz - 1;
    if (c < 0) return true;
    const b = ox * ex + oy * ey + oz * ez;
    return b < 0 && b * b - (ex * ex + ey * ey + ez * ez) * c >= 0;
  };
  M.forEach((m, mi) => {
    const { v, tris } = sphere(m.f ?? 3),
      n = v.length,
      pos = new Float64Array(n * 3),
      nor = new Float64Array(n * 3);
    for (let i = 0; i < n; i++) {
      const [dx, dy, dz] = v[i],
        w =
          1 +
          m.lump *
            (0.6 * Math.sin(2.3 * dx + m.ph[0]) * Math.cos(2.9 * dz + m.ph[1]) +
              0.4 * Math.sin(3.7 * dy + m.ph[2] + 1.9 * dx)),
        lx = dx * m.r[0] * w,
        ly = dy * m.r[1] * w * (dy < 0 ? m.flat : 1),
        lz = dz * m.r[2] * w;
      pos[i * 3] = m.c[0] + lx * m.cos + lz * m.sin;
      pos[i * 3 + 1] = m.c[1] + ly;
      pos[i * 3 + 2] = m.c[2] - lx * m.sin + lz * m.cos;
    }
    for (const [a, b, c] of tris) {
      const ux = pos[b * 3] - pos[a * 3],
        uy = pos[b * 3 + 1] - pos[a * 3 + 1],
        uz = pos[b * 3 + 2] - pos[a * 3 + 2],
        vx = pos[c * 3] - pos[a * 3],
        vy = pos[c * 3 + 1] - pos[a * 3 + 1],
        vz = pos[c * 3 + 2] - pos[a * 3 + 2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      for (const q of [a, b, c]) {
        nor[q * 3] += nx;
        nor[q * 3 + 1] += ny;
        nor[q * 3 + 2] += nz;
      }
    }
    // A corner that no outside eye can see is buried; one that few can see lies in a seam.
    const buried = new Uint8Array(n),
      slot = new Int32Array(n).fill(-1),
      shade = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3],
        y = pos[i * 3 + 1],
        z = pos[i * 3 + 2],
        l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1,
        nx = (nor[i * 3] /= l),
        ny = (nor[i * 3 + 1] /= l),
        nz = (nor[i * 3 + 2] /= l);
      let inside = y < floor;
      for (let k = 0; k < M.length && !inside; k++)
        inside = k !== mi && depth(M[k], x, y, z) < 0.94;
      let open = 0,
        all = 0;
      if (!inside)
        for (const d of rays) {
          if (d[0] * nx + d[1] * ny + d[2] * nz < 0.08) continue;
          all++;
          if (grounded && d[1] < -0.25) continue;
          let free = true;
          for (let k = 0; k < M.length && free; k++)
            free = k === mi || !hits(M[k], x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, d);
          if (free) open++;
        }
      buried[i] = open === 0 ? 1 : 0;
      shade[i] = all ? 1 - open / all : 1;
    }
    const corner = (i) => {
      if (slot[i] >= 0) return slot[i];
      const x = pos[i * 3],
        y = pos[i * 3 + 1],
        z = pos[i * 3 + 2];
      let nx = nor[i * 3],
        ny = nor[i * 3 + 1],
        nz = nor[i * 3 + 2],
        l,
        cx = x - H[0],
        cy = y - H[1],
        cz = z - H[2];
      l = Math.hypot(cx, cy, cz) || 1;
      nx = nx * (1 - bend) + (cx / l) * bend;
      ny = ny * (1 - bend) + (cy / l) * bend;
      nz = nz * (1 - bend) + (cz / l) * bend;
      l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      const h = hi > lo ? (y - lo) / (hi - lo) : 0.5,
        light = 0.5 + up * ny + lift * (h - 0.5) * 2 - seam * shade[i] + grain * (r() - 0.5) * 2;
      return (slot[i] = S.point([x, y, z], [nx, ny, nz], paint(clamp01(light), [x, y, z], mi)));
    };
    for (const [a, b, c] of tris)
      if (!(buried[a] && buried[b] && buried[c])) S.tri(corner(a), corner(b), corner(c));
  });
}

/**
 * A smooth tapering limb through `path` with a radius at each point: trunks, boughs, posts, rails.
 * paint(t along the limb 0–1, outward direction, position, ring) → colour.
 * swell(ring, angle) scales the radius around a ring, for root flares and knuckles.
 * grain(tangent, outward, position) may turn the lay across a peeling trunk.
 * cap: 1 closes the far end, 2 both ends.
 */
export function limb(S, path, radii, sides, paint, { cap = 0, swell = null, grain = null } = {}) {
  const n = path.length,
    start = S.mark().v;
  let U = null;
  const T = new THREE.Vector3(),
    W = new THREE.Vector3(),
    tangents = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(n - 1, i + 1)];
    T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    tangents.push(T.toArray());
    if (!U) {
      U = new THREE.Vector3(1, 0, 0);
      if (Math.abs(T.x) > 0.8) U.set(0, 0, 1);
    }
    U.addScaledVector(T, -U.dot(T)).normalize();
    W.crossVectors(T, U);
    const rad = typeof radii === 'function' ? radii(i / (n - 1), i) : radii[i];
    for (let j = 0; j < sides; j++) {
      const a2 = (j / sides) * TAU,
        c = Math.cos(a2),
        s = Math.sin(a2),
        d = [U.x * c + W.x * s, U.y * c + W.y * s, U.z * c + W.z * s],
        k = rad * (swell ? swell(i, a2) : 1),
        p = [path[i][0] + d[0] * k, path[i][1] + d[1] * k, path[i][2] + d[2] * k];
      S.point(p, d, paint(i / (n - 1), d, p, i), grain ? grain(tangents[i], d, p) : tangents[i]);
    }
    if (i > 0)
      for (let j = 0; j < sides; j++) {
        const j2 = (j + 1) % sides,
          a00 = start + (i - 1) * sides + j,
          a01 = start + (i - 1) * sides + j2,
          a10 = start + i * sides + j,
          a11 = start + i * sides + j2;
        S.tri(a00, a01, a10);
        S.tri(a01, a11, a10);
      }
  }
  const close = (i, sign) => {
    const t = tangents[i],
      d = [t[0] * sign, t[1] * sign, t[2] * sign],
      rad = (typeof radii === 'function' ? radii(i / (n - 1), i) : radii[i]) * 0.35,
      p = [path[i][0] + d[0] * rad, path[i][1] + d[1] * rad, path[i][2] + d[2] * rad],
      tip = S.point(p, d, paint(i / (n - 1), d, p, i), t);
    for (let j = 0; j < sides; j++) {
      const a = start + i * sides + j,
        b = start + i * sides + ((j + 1) % sides);
      if (sign > 0) S.tri(a, b, tip);
      else S.tri(b, a, tip);
    }
  };
  if (cap) close(n - 1, 1);
  if (cap === 2) close(0, -1);
}

/** Points along a gentle curve through the given knots (Catmull-Rom), `steps` pieces per span. */
export function curve(knots, steps = 3) {
  const pts = knots.map((k) => new THREE.Vector3(...k)),
    c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'),
    n = (knots.length - 1) * steps;
  return Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n).toArray());
}
