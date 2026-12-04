import * as THREE from 'three';
import { actorMaterial, surface, coat } from '../../render/surfaces.js';
import { pigmentBody } from './pigments.js';
import { sculptMass } from './builds.js';
import { relayShell } from './shell-motion.js';
import {
  sealedMouth,
  naresOf,
  scutesOf,
  existingMouth,
  animateGape,
  limbTissue,
  respiration,
} from './anatomy.js';
import { orbit, oralLining, carveJaw } from './organs.js';

// Surfaces are fused by joint, not drawn as individual primitives.
// A second instance reuses all of its first instance's finished geometry.
export const sides = [-1, 1],
  PI = Math.PI,
  TAU = 2 * PI;
export const O = [0, 0, 0],
  S = (s) => (s > 0 ? 'R' : 'L');
export const ink = '#31272f',
  cream = '#fff1cf',
  ivory = '#fff9e7',
  pink = '#df897f';
const unit = new Map(),
  colors = new Map(),
  pending = new WeakMap();
const mat = actorMaterial(),
  eyeKind = surface('eye')[0],
  hornKind = surface('horn')[0];
const defaultLay = {
  fur: [0, -0.55, -1],
  feathers: [0, -0.18, -1],
  scales: [0, -0.22, -1],
  hair: [0, -1, 0],
  cloth: [0, -1, 0],
  leaf: [0, 1, 0],
  wood: [0, 1, 0],
};
function finish(
  kind,
  { flow = defaultLay[kind], glow = kind === 'ember' ? 0.85 : 0, ...options } = {},
) {
  return { surf: surface(kind, options), flow, glow: Math.min(1, Math.max(0, glow)) };
}
const matte = finish('clay'),
  bindings = new WeakMap(),
  crania = new WeakMap();
function skullLandmark(g, x, y, z, a, b, c, col, shape, rx, ry, rz) {
  if (
    g.isGroup &&
    g.name === 'head' &&
    !crania.has(g) &&
    Math.min(a, b, c) > 0.055 &&
    !rx &&
    !ry &&
    !rz
  ) {
    const r = [a, b, c];
    r.shape = shape;
    crania.set(g, { o: [x, y, z], r, col: col?.color || col });
  }
}
/** Bind a palette to this model, inherited by its joints. Called only while building. */
export function usePalette(body, resolve) {
  if (resolve) bindings.set(body, resolve);
  return body;
}
function part(g, tag, a, b) {
  const f = frame(g);
  f.tag = tag;
  if (a && b) f.lay = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return f;
}
/** A colour with a physical surface. Size is in metres; flow points root to tip in the drawing frame. */
export function paint(color, kind, options) {
  return { color, ...finish(kind, options) };
}
/** Two pigments within the same pelt or hide, without layering two meshes or two coats.
 * The mask is evaluated on the primitive's original local coordinates, before frame scaling. */
export function marking(base, pigment, mask, { crisp = false } = {}) {
  if (base.surf[0] !== pigment.surf[0])
    throw Error('A soft pigment edge must stay in the same tissue');
  // `crisp`: where the mask passes one half the picture draws an edge as fine as a hair, frayed
  // as hairs are (the mesh alone carries one no finer than its own faces, in steps). The mask
  // should then rise over two faces or more, so that the line between them is well placed.
  return { ...base, dye: pigment, mask, crisp };
}
/** The same pigment, deeper or paler over the body: `shade(x, y, z)` on the primitive's own
 * coordinates gives a factor, or three for a tint. Countershading, a dusty foot, a pale muzzle.
 * `pile(x, y, z)`, if given, is a factor on the length of the coat there: short on a muzzle
 * and round an eye, long on a cheek. */
export function toned(base, shade, pile = null) {
  return { ...base, shade, pile };
}
/** Give untagged colours in a drawing frame a surface without changing their pigments. */
export function withSurface(g, kind, options) {
  const f = frame(g);
  f.brush = finish(kind, options);
  return f;
}
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const vec = (p) => v(p[0], p[1], p[2]);
const ident = new THREE.Matrix4();
const xform = (x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(
    v(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    v(sx, sy, sz),
  );
// Three decodes authored sRGB swatches to linear reflectance; the display grade belongs to the renderer.
function rgb(c) {
  if (!colors.has(c)) colors.set(c, new THREE.Color(c));
  return colors.get(c);
}
// The mesh density of the model being built: 1 is full detail. A lower value thins the rings and
// segments of every primitive. `fit` then widens a thinned ring a little, so that its outline
// keeps the mean width of the full one and the silhouette does not shrink.
let quality = 1;
const thin = (n, min = 4) => (quality >= 1 ? n : Math.max(min, Math.round(n * quality))),
  fit = (full, now) => (now >= full ? 1 : (1 + Math.cos(PI / full)) / (1 + Math.cos(PI / now))),
  widen = (rings, k) =>
    k === 1 ? rings : rings.map((p) => [p[0], p[1], p[2], p[3] * k, (p[4] ?? p[3]) * k]);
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
  return {
    base: g.base || g,
    m,
    aside: !!g.aside,
    brush: g.brush,
    tag: g.tag,
    lay: g.lay,
    hinge: g.hinge,
  };
}
/** A frame on `g` (a joint or another frame) for what stands aside from the body: flames,
 * antennae, stray hairs, things held. It is drawn as usual but does not count toward
 * `userData.stature`. */
export function aside(g) {
  const f = frame(g);
  f.aside = true;
  return f;
}
// Author-cut cloth panels can use their own topology but still fuse into the joint's single draw.
export function panelGeometry(g, geometry, brush) {
  add(g, geometry, brush);
}
function add(g, geo, c, m = ident) {
  const base = g.base || g;
  let q = pending.get(base);
  if (!q) pending.set(base, (q = []));
  const explicit = c?.surf ? c : g.brush,
    ink = explicit || bindings.get(base)?.(base.name, c, g.tag) || matte;
  q.push([
    geo,
    c?.surf ? c.color : c,
    g.base ? new THREE.Matrix4().multiplyMatrices(g.m, m) : m,
    !!g.aside,
    ink,
    g.m || ident,
    !explicit && ink.flow && g.lay ? g.lay : ink.flow,
    g.hinge,
    g.tag,
  ]);
}
/**
 * Reshapes all that is painted on a joint as it is fused: `bend(x, y, z)` gives where a point of
 * the joint's own space goes. It bulges a belly, rounds a back or tapers a waist, and whatever is
 * painted on that surface rides with it. Normals follow the surface.
 */
export function warp(g, bend) {
  warps.set(g.base || g, bend);
}
const warps = new WeakMap();
function reshape(bend, pt, no, lay) {
  const e = 1e-3,
    a = bend(pt.x, pt.y, pt.z),
    dx = bend(pt.x + e, pt.y, pt.z),
    dy = bend(pt.x, pt.y + e, pt.z),
    dz = bend(pt.x, pt.y, pt.z + e),
    // the columns of the local stretch
    c0 = [dx[0] - a[0], dx[1] - a[1], dx[2] - a[2]],
    c1 = [dy[0] - a[0], dy[1] - a[1], dy[2] - a[2]],
    c2 = [dz[0] - a[0], dz[1] - a[1], dz[2] - a[2]],
    cross = (u, w) => [
      u[1] * w[2] - u[2] * w[1],
      u[2] * w[0] - u[0] * w[2],
      u[0] * w[1] - u[1] * w[0],
    ],
    k0 = cross(c1, c2),
    k1 = cross(c2, c0),
    k2 = cross(c0, c1);
  if (lay)
    lay
      .set(
        lay.x * c0[0] + lay.y * c1[0] + lay.z * c2[0],
        lay.x * c0[1] + lay.y * c1[1] + lay.z * c2[1],
        lay.x * c0[2] + lay.y * c1[2] + lay.z * c2[2],
      )
      .normalize();
  pt.set(a[0], a[1], a[2]);
  no.set(
    no.x * k0[0] + no.y * k1[0] + no.z * k2[0],
    no.x * k0[1] + no.y * k1[1] + no.z * k2[1],
    no.x * k0[2] + no.y * k1[2] + no.z * k2[2],
  ).normalize();
}
export function joint(p, name, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const j = new THREE.Group();
  j.name = name;
  j.userData.rigJoint = true;
  j.position.set(x, y, z);
  j.rotation.set(rx, ry, rz, 'YXZ');
  p.add(j);
  if (bindings.has(p)) bindings.set(j, bindings.get(p));
  return j;
}
export function ell(g, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0, d = 1) {
  skullLandmark(g, x, y, z, a, b, c, col, null, rx, ry, rz);
  // Large forms get a finer mesh so that their outlines stay round in a battle close-up.
  const m = Math.max(a, b, c),
    full = d === 0 ? 10 : d === 2 || m > 0.19 ? 32 : m > 0.09 ? 24 : m > 0.035 ? 16 : 12,
    w = thin(full, 6),
    k = fit(full, w),
    geo = unitGeo('s' + w, () => new THREE.SphereGeometry(1, w, Math.max(4, Math.round(w * 0.62))));
  add(g, geo, col, xform(x, y, z, rx, ry, rz, a * k, b * k, c * k));
}
export function pear(g, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0) {
  sculpt(
    g,
    'pear',
    (px, py, pz) => [px * (1 - 0.17 * py), py, pz * (1 - 0.17 * py) - 0.075 * (1 - py * py)],
    x,
    y,
    z,
    a,
    b,
    c,
    col,
    rx,
    ry,
    rz,
  );
}
// A ball pushed out of round: `shape(x, y, z)` moves each point of the unit sphere. The surface is
// welded, so a muzzle grows out of a skull without a seam. `key` names the cached result. `res` is
// the number of segments around the ball: the default keeps a head or a body round in a battle
// close-up; pass fewer only for small pieces that come in numbers, such as crags and plates.
export function sculpt(g, key, shape, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0, res = 30) {
  skullLandmark(g, x, y, z, a, b, c, col, shape, rx, ry, rz);
  const W = thin(res, 8),
    H = Math.max(5, Math.round(W * 0.66)),
    k = fit(res, W);
  const geo = unitGeo('sculpt ' + key + '/' + W, () => {
    const pos = [],
      ix = [],
      lays = shape.lay ? [] : null,
      put = (px, py, pz) => {
        pos.push(...shape(px, py, pz));
        if (lays) lays.push(...shape.lay(px, py, pz));
      },
      at = (j, i) => 1 + (j - 1) * W + (i % W);
    put(0, 1, 0);
    for (let j = 1; j < H; j++)
      for (let i = 0; i < W; i++) {
        // `shape.rings(t)`: where the ring a fraction t of the way down stands, as a fraction of
        // the way from pole to pole. A face can have its rings where its features are.
        const lat = PI / 2 - (shape.rings ? shape.rings(j / H) : j / H) * PI,
          lon = (i * TAU) / W;
        put(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat));
      }
    put(0, -1, 0);
    const south = pos.length / 3 - 1;
    for (let i = 0; i < W; i++) {
      ix.push(0, at(1, i), at(1, i + 1));
      for (let j = 1; j < H - 1; j++)
        ix.push(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j, i + 1));
      ix.push(south, at(H - 1, i + 1), at(H - 1, i));
    }
    const made = meshGeo(pos, ix);
    // A comb of its own: `shape.lay(x, y, z)` is the root-to-tip direction at each point of the
    // ball, so a face can be brushed away from the nose instead of along one line.
    if (lays) made.setAttribute('lay', new THREE.Float32BufferAttribute(lays, 3));
    return made;
  });
  add(g, geo, col, xform(x, y, z, rx, ry, rz, a * k, b * k, c * k));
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
/** A machined open nozzle about local Z. The same continuous wall turns over the lip and
 * back *inside*, to a recessed throat. No painted black disc at the muzzle. */
export function nozzle(g, profile, col) {
  const p = [],
    ix = [],
    cs = [],
    sides = thin(32, 10),
    tint = rgb(col);
  for (let i = 0; i < profile.length; i++) {
    const [z, r, v] = profile[i];
    for (let j = 0; j < sides; j++) {
      const a = (j * TAU) / sides;
      p.push(r * Math.cos(a), r * Math.sin(a), z);
      cs.push(tint.r * v, tint.g * v, tint.b * v);
      if (i) {
        const a0 = (i - 1) * sides + j,
          b = (i - 1) * sides + ((j + 1) % sides);
        ix.push(a0, b, a0 + sides, b, b + sides, a0 + sides);
      }
    }
  }
  const geom = meshGeo(p, ix);
  geom.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  add(g, geom, paint(col, 'metal', { size: 0.0013, finish: 0.73, flow: [0, 0, 1] }));
}
// Each ring is [x,y,z, radius across, radius in depth]. The frame is parallel-transported.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// The cross-section frame of each ring is parallel-transported, so `across` does not twist along a
// bending limb. `depth` points to +Z on a spine that runs up, and up on a spine that runs along Z.
function frames(rings) {
  const out = [];
  let u,
    t = v(0, 1, 0);
  for (let i = 0; i < rings.length; i++) {
    const d = vec(rings[Math.min(i + 1, rings.length - 1)]).sub(vec(rings[Math.max(0, i - 1)]));
    if (d.lengthSq() > 1e-12) t = d.normalize();
    if (!u || Math.abs(t.dot(u)) > 0.98)
      u = new THREE.Vector3()
        .crossVectors(t, Math.abs(t.z) < 0.89 ? v(0, 0, 1) : v(0, 1, 0))
        .normalize();
    else u = u.clone().addScaledVector(t, -t.dot(u)).normalize();
    out.push([u, new THREE.Vector3().crossVectors(u, t).normalize(), t.clone()]);
  }
  return out;
}
// One welded skin over finished rings. `belly` paints a second colour on an arc with a clean edge.
function skin(g, rings, col, n, belly) {
  const F = frames(rings),
    last = rings.length - 1,
    at = (i, a) => {
      const p = rings[i],
        [u, w] = F[i],
        h = Math.cos(a) * Math.max(0.00002, p[3]),
        k = Math.sin(a) * Math.max(0.00002, p[4] ?? p[3]);
      return v(p[0] + h * u.x + k * w.x, p[1] + h * u.y + k * w.y, p[2] + h * u.z + k * w.z);
    };
  for (const part of belly ? [0, 1] : [0]) {
    const pos = [],
      nor = [],
      ix = [],
      m = belly ? (part ? belly.n : n - belly.n) : n;
    for (let i = 0; i <= last; i++) {
      const half = belly ? clamp(belly.half(i / last), 0.03, PI - 0.03) : 0,
        a0 = belly ? (part ? belly.at - half : belly.at + half) : 0,
        span = belly ? (part ? 2 * half : TAU - 2 * half) : TAU,
        [u, w] = F[i],
        p = rings[i];
      for (let j = 0; j <= m; j++) {
        const a = a0 + (span * j) / m,
          q = at(i, a),
          out = v().addScaledVector(u, Math.cos(a)).addScaledVector(w, Math.sin(a)),
          round = v()
            .addScaledVector(u, -Math.sin(a) * p[3])
            .addScaledVector(w, Math.cos(a) * (p[4] ?? p[3])),
          along = at(Math.min(last, i + 1), a).sub(at(Math.max(0, i - 1), a));
        let nn = new THREE.Vector3().crossVectors(round, along);
        if (nn.lengthSq() < 1e-16) nn = out;
        else if (nn.normalize().dot(out) < 0) nn.negate();
        pos.push(q.x, q.y, q.z);
        nor.push(nn.x, nn.y, nn.z);
        if (i && j) {
          const b = (i - 1) * (m + 1) + j - 1,
            c = i * (m + 1) + j - 1;
          ix.push(b, c, c + 1, b, c + 1, b + 1);
        }
      }
    }
    for (const end of [0, 1]) {
      const k = end ? last : 0,
        id = pos.length / 3,
        t = F[k][2];
      pos.push(rings[k][0], rings[k][1], rings[k][2]);
      nor.push(end ? t.x : -t.x, end ? t.y : -t.y, end ? t.z : -t.z);
      for (let j = 0; j < m; j++) {
        const a = k * (m + 1) + j;
        if (end) ix.push(id, a + 1, a);
        else ix.push(id, a, a + 1);
      }
    }
    add(g, meshGeo(pos, ix, nor), part ? belly.col : col);
  }
}
// Catmull-Rom through the rings. With `fixed` 0 a span is only divided where it bends or its
// thickness changes pace, so straight stems stay cheap. Radii never overshoot their two ends.
function spline(pts, max = 4, fixed = 0) {
  const P = pts.map((p) => [p[0], p[1], p[2], p[3], p[4] ?? p[3]]),
    n = P.length,
    at = (i) => P[clamp(i, 0, n - 1)],
    len = (i) => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]),
    dir = (i) =>
      vec(P[i + 1])
        .sub(vec(P[i]))
        .normalize(),
    slope = (i) =>
      (Math.max(P[i + 1][3], P[i + 1][4]) - Math.max(P[i][3], P[i][4])) / (len(i) || 1e-6),
    out = [];
  for (let i = 0; i < n - 1; i++) {
    let k = fixed;
    if (!k) {
      const bend = Math.max(
          i > 0 ? dir(i).angleTo(dir(i - 1)) : 0,
          i < n - 2 ? dir(i).angleTo(dir(i + 1)) : 0,
        ),
        kink = Math.max(
          i > 0 ? Math.abs(slope(i) - slope(i - 1)) : 0,
          i < n - 2 ? Math.abs(slope(i + 1) - slope(i)) : 0,
        );
      k = clamp(1 + Math.round(bend / 0.3) + (kink > 0.4 ? 1 : 0) + (kink > 1.2 ? 1 : 0), 1, max);
    }
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2);
    for (let j = 0; j < k; j++) {
      const t = j / k,
        q = [];
      for (let e = 0; e < 5; e++) {
        const x =
          0.5 *
          (2 * b[e] +
            (c[e] - a[e]) * t +
            (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t +
            (3 * b[e] - 3 * c[e] + d[e] - a[e]) * t * t * t);
        q.push(e > 2 ? clamp(x, Math.min(b[e], c[e]), Math.max(b[e], c[e])) : x);
      }
      out.push(q);
    }
  }
  out.push(P[n - 1]);
  return out;
}
const girth = (pts, n) => {
  const r = Math.max(...pts.map((p) => Math.max(p[3], p[4] ?? p[3])));
  return Math.max(n, r > 0.1 ? 20 : r > 0.05 ? 14 : r > 0.025 ? 10 : 0);
};
/** A smooth limb, tail, body or stroke through rings [x, y, z, across, depth]. */
export function tube(g, pts, col, n = 9) {
  const r = Math.max(...pts.map((p) => Math.max(p[3], p[4] ?? p[3]))),
    full = girth(pts, n),
    sides = thin(full);
  skin(g, widen(spline(pts, thin(r < 0.014 ? 2 : 4, 1)), fit(full, sides)), col, sides);
}
/** The rings exactly as given: for ribbed, stepped and machined shapes. */
export function pipe(g, pts, col, n = 9) {
  const sides = thin(n),
    rings = quality < 1 && pts.length >= 8 ? fewer(pts) : pts;
  skin(g, widen(rings, fit(n, sides)), col, sides);
}
// At low detail a long run of rings keeps those where the run turns, swells or narrows: a curve
// by its bends, a profile by its steps.
function fewer(pts) {
  const turn = 0.17 / quality,
    grow = 0.1 / quality,
    girthOf = (p) => Math.max(p[3], p[4] ?? p[3]),
    out = [pts[0]];
  let bent = 0,
    last = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = vec(pts[i]).sub(vec(pts[i - 1])),
      b = vec(pts[i + 1]).sub(vec(pts[i])),
      r = girthOf(pts[i]),
      was = girthOf(pts[last]),
      big = Math.max(r, was),
      // the widest or the narrowest ring of a swelling is kept, or the swelling is lost
      peak =
        (r - girthOf(pts[i - 1])) * (girthOf(pts[i + 1]) - r) < 0 && Math.abs(r - was) > 0.12 * big;
    if (a.lengthSq() > 1e-12 && b.lengthSq() > 1e-12) bent += a.angleTo(b);
    if (bent >= turn || Math.abs(r - was) >= grow * big || peak) {
      out.push(pts[i]);
      bent = 0;
      last = i;
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
/**
 * A fully smooth skin for the large forms. Options: n sides, detail rings per span, and
 * belly { col, half, at }: a second colour on the arc of half-width `half` (a number, or a function of
 * the position 0..1 along the skin) centred on the angle `at`. π/2 is the +depth side, the front of an
 * upright torso; −π/2 is the underside of a spine that runs along Z.
 */
export function loft(g, pts, col, { n = 0, detail = 4, belly = null } = {}) {
  const full = girth(pts, n || 12),
    sides = thin(full, 6),
    div = thin(detail, 1),
    b = belly && {
      col: belly.col,
      at: belly.at ?? PI / 2,
      half: typeof belly.half === 'function' ? belly.half : () => belly.half,
      n: Math.max(quality >= 1 ? 4 : 2, Math.round(sides * 0.42)),
    };
  skin(g, widen(spline(pts, div, div), fit(full, sides)), col, sides, b);
}
// Long continuous hide, with orientation and pigment specified along a curved spine.
export function paintedSpine(g, pts, facing, paint, ribs = 0.041) {
  const sides = thin(28, 8),
    detail = thin(5, 2),
    wide = fit(28, sides),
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
      radius =
        (pts[k][3] + (pts[k + 1][3] - pts[k][3]) * f) * (1 + ribs * Math.cos(TAU * f)) * wide;
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const a = (j * TAU) / sides,
        n = front
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(across, Math.sin(a))
          .normalize(),
        p2 = p.clone().addScaledVector(n, radius);
      ring.push([p2.x, p2.y, p2.z, n.x, n.y, n.z, -axis.x, -axis.y, -axis.z]);
    }
    vectors.push(ring);
  }
  for (let i = 0; i < count; i++)
    for (let j = 0; j < sides; j++) {
      const a = (TAU * (j + 0.5)) / sides,
        col = paint((i + 0.5) / detail, a > PI ? a - TAU : a);
      if (!buckets.has(col)) buckets.set(col, [[], [], [], []]);
      const [p, n, ix, lay] = buckets.get(col),
        k = p.length / 3,
        jj = (j + 1) % sides;
      for (const v of [vectors[i][j], vectors[i][jj], vectors[i + 1][jj], vectors[i + 1][j]]) {
        p.push(v[0], v[1], v[2]);
        n.push(v[3], v[4], v[5]);
        lay.push(v[6], v[7], v[8]);
      }
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  for (const [c, [p, n, ix, lay]] of buckets) {
    const skin = meshGeo(p, ix, n);
    skin.setAttribute('lay', new THREE.Float32BufferAttribute(lay, 3));
    add(g, skin, c);
  }
  return curve;
}
// The measuring tape is laid on the sculpt's actual rest backbone. A continuous hide uses
// its own Catmull-Rom curve; segment-built animals use their centres. Neither crest nor
// tongue increases the length. Points stay in the unposed body's coordinate frame.
export function spineTape(path, head, radii, tailTip = null, muzzleTip = null) {
  const points = path.getPoints
    ? path.getPoints((path.points.length - 1) * 12).map((p) => p.toArray())
    : path.map((p) => p.slice(0, 3));
  head.updateMatrix();
  const nose = muzzleTip ? vec(muzzleTip) : spot(O, radii, 0, 0)[0];
  return [
    ...(tailTip ? [tailTip] : []),
    ...points,
    head.position.toArray(),
    nose.applyMatrix4(head.matrix).toArray(),
  ];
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
    part(g, 'point', a, b),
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
  g = part(g, 'leaf', a, b);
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
// Turns the diagonals of a flat triangulation until no triangle is a sliver (Lawson's flips).
// The outline's own edges have one triangle and stay where they are.
function evenly(points, faces) {
  const tris = [];
  for (const [a, b, c] of faces) {
    const turn =
      (points[b].x - points[a].x) * (points[c].y - points[a].y) -
      (points[b].y - points[a].y) * (points[c].x - points[a].x);
    if (Math.abs(turn) > 1e-12) tris.push(turn > 0 ? [a, b, c] : [a, c, b]);
  }
  const area = (a, b, c) =>
      (points[b].x - points[a].x) * (points[c].y - points[a].y) -
      (points[b].y - points[a].y) * (points[c].x - points[a].x),
    within = (a, b, c, d) => {
      const ax = points[a].x - points[d].x,
        ay = points[a].y - points[d].y,
        bx = points[b].x - points[d].x,
        by = points[b].y - points[d].y,
        cx = points[c].x - points[d].x,
        cy = points[c].y - points[d].y;
      return (
        (ax * ax + ay * ay) * (bx * cy - cx * by) -
          (bx * bx + by * by) * (ax * cy - cx * ay) +
          (cx * cx + cy * cy) * (ax * by - bx * ay) >
        1e-14
      );
    };
  for (let pass = 0; pass < 40; pass++) {
    const edges = new Map();
    tris.forEach((t, i) => {
      for (let k = 0; k < 3; k++) {
        const a = t[k],
          b = t[(k + 1) % 3],
          key = a < b ? a * 65536 + b : b * 65536 + a;
        if (!edges.has(key)) edges.set(key, []);
        edges.get(key).push(i);
      }
    });
    const touched = new Set();
    let flips = 0;
    for (const [key, pair] of edges) {
      if (pair.length !== 2 || touched.has(pair[0]) || touched.has(pair[1])) continue;
      const a = Math.floor(key / 65536),
        b = key % 65536,
        t0 = tris[pair[0]],
        t1 = tris[pair[1]],
        c = t0.find((v) => v !== a && v !== b),
        d = t1.find((v) => v !== a && v !== b),
        // t0 goes round as (a, b, c) or (b, a, c)
        fwd = t0[(t0.indexOf(a) + 1) % 3] === b,
        p = fwd ? a : b,
        q = fwd ? b : a;
      if (!within(p, q, c, d)) continue;
      if (area(c, p, d) <= 1e-12 || area(c, d, q) <= 1e-12) continue; // not convex
      tris[pair[0]] = [c, p, d];
      tris[pair[1]] = [c, d, q];
      touched.add(pair[0]).add(pair[1]);
      flips++;
    }
    if (!flips) break;
  }
  return tris;
}
/** A flat limb of flesh in the XY plane, such as a broad tail or a fin: the outline as given,
 * thick in the middle and rounded over at the rim, in one skin with points all over its faces,
 * so that a marking can cross it. `grain` is the spacing of those points. Never a sawn plank. */
export function slab(g, outline, z, thick, col, rim = thick * 0.5, grain = rim * 0.7) {
  const cell = grain / Math.max(0.4, quality),
    n = outline.length,
    edge = [],
    inside = (x, y) => {
      let hit = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [xi, yi] = outline[i],
          [xj, yj] = outline[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    },
    reach = (x, y) => {
      let best = Infinity;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [ax, ay] = outline[j],
          [bx, by] = outline[i],
          dx = bx - ax,
          dy = by - ay,
          t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-9), 0, 1);
        best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
      }
      return best;
    };
  // The outline, with a point every cell along each straight run. Three points in a line are
  // no triangle, and the triangulator would leave the middle one out and a seam beside it: so
  // a run bows out by a hair's breadth, and the lattice below is shaken a little.
  let turn = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) turn += outline[j][0] * outline[i][1] - outline[i][0] * outline[j][1];
  const outward = turn > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = outline[i],
      [bx, by] = outline[(i + 1) % n],
      run = Math.hypot(bx - ax, by - ay) || 1e-9,
      k = Math.max(1, Math.round(run / cell));
    for (let j = 0; j < k; j++) {
      const bow = (outward * 4e-5 * Math.sin((PI * j) / k)) / run;
      edge.push(new THREE.Vector2(ax + ((bx - ax) * j) / k + (by - ay) * bow, ay + ((by - ay) * j) / k - (bx - ax) * bow));
    }
  }
  // the face: a staggered lattice, kept clear of the outline so no sliver is made
  const lo = [Math.min(...outline.map((p) => p[0])), Math.min(...outline.map((p) => p[1]))],
    hi = [Math.max(...outline.map((p) => p[0])), Math.max(...outline.map((p) => p[1]))],
    field = [];
  let dice = 9151;
  const shake = () => (((dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5) * 0.24 * cell);
  for (let row = 0, y0 = lo[1] + cell * 0.5; y0 < hi[1]; y0 += cell * 0.866, row++)
    for (let x0 = lo[0] + cell * (row % 2 ? 0.75 : 0.25); x0 < hi[0]; x0 += cell) {
      const x = x0 + shake(),
        y = y0 + shake();
      if (inside(x, y) && reach(x, y) > cell * 0.55) field.push(new THREE.Vector2(x, y));
    }
  const all = [...edge, ...field],
    faces = evenly(
      all,
      THREE.ShapeUtils.triangulateShape(
        edge,
        field.map((p) => [p]),
      ),
    ),
    half = thick / 2,
    pos = [],
    ix = [];
  // Where the limb is narrow a triangle may run from rim to rim, and the two faces would meet
  // there in a crease. Such a chord gets a point of its own in the middle, with its own depth.
  for (let pass = 0; pass < 3; pass++) {
    const chords = new Map();
    faces.forEach((t, i) => {
      for (let k = 0; k < 3; k++) {
        const a = t[k],
          b = t[(k + 1) % 3];
        if (a >= edge.length || b >= edge.length) continue;
        const gap = Math.abs(a - b);
        if (gap === 1 || gap === edge.length - 1) continue;
        const key = a < b ? a * 65536 + b : b * 65536 + a;
        if (!chords.has(key)) chords.set(key, []);
        chords.get(key).push(i);
      }
    });
    if (!chords.size) break;
    const done = new Set();
    for (const [key, pair] of chords) {
      if (pair.some((i) => done.has(i))) continue;
      const a = Math.floor(key / 65536),
        b = key % 65536,
        m = all.length;
      all.push(new THREE.Vector2((all[a].x + all[b].x) / 2, (all[a].y + all[b].y) / 2));
      for (const i of pair) {
        const t = faces[i],
          k = t.findIndex((v, j) => (v === a && t[(j + 1) % 3] === b) || (v === b && t[(j + 1) % 3] === a)),
          p = t[k],
          q = t[(k + 1) % 3],
          c = t[(k + 2) % 3];
        faces[i] = [p, m, c];
        faces.push([m, q, c]);
        done.add(i);
      }
    }
  }
  const back = new Int32Array(all.length);
  // How thick it is at each point: round at the rim by its distance from the outline, then
  // eased among its neighbours, as flesh is, so no crease runs where two edges are equally near.
  const depth = all.map((p, i) => (i < edge.length ? 0 : Math.sqrt(1 - (1 - Math.min(1, reach(p.x, p.y) / rim)) ** 2))),
    around = all.map(() => new Set());
  for (const [a, b, c] of faces) {
    around[a].add(b).add(c);
    around[b].add(a).add(c);
    around[c].add(a).add(b);
  }
  for (let pass = 0; pass < 10; pass++) {
    const was = depth.slice();
    for (let i = edge.length; i < all.length; i++) {
      let sum = 0;
      for (const j of around[i]) sum += was[j];
      depth[i] = 0.45 * was[i] + (0.55 * sum) / Math.max(1, around[i].size);
    }
  }
  const most = Math.max(1e-6, ...depth);
  all.forEach((p, i) => pos.push(p.x, p.y, (half * depth[i]) / most));
  // the far face shares the outline's points, so the rim is one rounded surface
  all.forEach((p, i) => {
    if (i < edge.length) return void (back[i] = i);
    back[i] = pos.length / 3;
    pos.push(p.x, p.y, -pos[3 * i + 2]);
  });
  for (const [a, b, c] of faces) ix.push(a, b, c, back[a], back[c], back[b]);
  const made = meshGeo(pos, ix),
    comb = col?.flow;
  // The coat is combed along one line of the flat limb. Laid over its rounded faces that line
  // keeps its heading as seen square on; left to the slope of each point it would veer, and
  // the strands of one face would be drawn in a patchwork.
  // (The renderer reads a coat along the axis of the joint its face looks down most: that is
  // the eye this is square to.)
  if (comb && Math.hypot(comb[0], comb[1]) > 1e-6) {
    const e = g.m ? g.m.elements : ident.elements,
      // the joint's axes in the drawing frame: the rows of the frame's rotation
      rows = [0, 1, 2].map((r) => v(e[r], e[r + 4], e[r + 8]).normalize()),
      k = rows.reduce((best, row) => (Math.abs(row.z) > Math.abs(best.z) ? row : best)),
      n = made.attributes.normal,
      lays = [];
    for (let i = 0; i < n.count; i++) {
      const across = n.getX(i) * k.x + n.getY(i) * k.y + n.getZ(i) * k.z,
        steep = Math.sign(across || 1) * Math.max(0.3, Math.abs(across)),
        t = -(n.getX(i) * comb[0] + n.getY(i) * comb[1] + n.getZ(i) * (comb[2] || 0)) / steep;
      lays.push(comb[0] + k.x * t, comb[1] + k.y * t, (comb[2] || 0) + k.z * t);
    }
    made.setAttribute('lay', new THREE.Float32BufferAttribute(lays, 3));
  }
  add(g, made, col, xform(0, 0, z, 0, 0, 0));
}
/**
 * An ear that is a cup, not a leaf: rings along its length as for `loft`
 * ([x, y, z, half width, half thickness]); the front of each ring is hollowed by `cup(t)`
 * (0 at the root to 1 at the tip gives the depth as a fraction of the thickness, up to about
 * 1.6) between rolled rims. `col` covers the back and the rims, `inner` the hollow.
 */
export function scoop(g, pts, col, inner, { n = 20, detail = 4, cup = () => 1, rim = 0.74 } = {}) {
  const sides = thin(n, 8),
    div = thin(detail, 1),
    rings = spline(pts, div, div),
    F = frames(rings),
    last = rings.length - 1,
    pos = [],
    dip = [];
  for (let i = 0; i <= last; i++) {
    const p = rings[i],
      [u, w] = F[i],
      W = Math.max(0.00002, p[3]),
      Tk = Math.max(0.00002, p[4] ?? p[3]),
      depth = cup(i / last) * Tk;
    for (let j = 0; j < sides; j++) {
      const a = -PI / 2 + (TAU * j) / sides, // the seam runs down the back
        c = Math.cos(a),
        f = Math.sin(a), // 1 at the middle of the front
        hollow = f > 0 ? Math.max(0, 1 - (c / rim) ** 2) ** 1.4 : 0,
        k = f * Tk - depth * hollow;
      pos.push(p[0] + c * W * u.x + k * w.x, p[1] + c * W * u.y + k * w.y, p[2] + c * W * u.z + k * w.z);
      dip.push(depth > 0.02 * Tk ? 1 : 0);
    }
  }
  const ix = [],
    hollowed = [],
    at = (i, j) => i * sides + (j % sides);
  for (let i = 0; i < last; i++)
    for (let j = 0; j < sides; j++) {
      ix.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
      // a strip belongs to the hollow by where its middle lies, so the edge of the pinna is a
      // clean line at any mesh density
      const mid = -PI / 2 + (TAU * (j + 0.5)) / sides,
        inside = Math.sin(mid) > 0 && Math.abs(Math.cos(mid)) < rim * 0.8 && dip[at(i, j)] && dip[at(i + 1, j)];
      hollowed.push(inside, inside);
    }
  for (const end of [0, 1]) {
    const k = end ? last : 0,
      id = pos.length / 3;
    pos.push(rings[k][0], rings[k][1], rings[k][2]);
    dip.push(0);
    for (let j = 0; j < sides; j++)
      if (end) ix.push(id, at(k, j + 1), at(k, j));
      else ix.push(id, at(k, j), at(k, j + 1));
  }
  const whole = meshGeo(pos, ix),
    normal = whole.attributes.normal;
  // Two tissues, one surface: each takes the triangles that are its own, with the shared normals.
  for (const part of inner ? [0, 1] : [0]) {
    const map = new Map(),
      p2 = [],
      n2 = [],
      i2 = [];
    for (let t = 0; t < ix.length; t += 3) {
      const tri = [ix[t], ix[t + 1], ix[t + 2]],
        hollow = !!inner && !!hollowed[t / 3];
      if (hollow !== !!part) continue;
      for (const k of tri) {
        if (!map.has(k)) {
          map.set(k, p2.length / 3);
          p2.push(pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]);
          n2.push(normal.getX(k), normal.getY(k), normal.getZ(k));
        }
        i2.push(map.get(k));
      }
    }
    if (i2.length) add(g, meshGeo(p2, i2, n2), part ? inner : col);
  }
}
export function torus(g, x, y, z, r, t, c, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const a = thin(6, 4),
    b = thin(26, 8),
    geo = unitGeo('ring' + r + '/' + t + '/' + b, () => new THREE.TorusGeometry(r, t, a, b));
  add(g, geo, c, xform(x, y, z, rx, ry, rz, sx, sy, sz));
}
// Surface coordinates: longitude 0 faces +Z; latitude 0 is the equator.
// The point and outward normal at [longitude, latitude] on an ellipsoid of radii r about o. When the
// radii carry a `shape` (see `skull`), the point lies on that sculpted surface instead.
function spot(o, r, lon, lat, lift = 0) {
  const at = (u, b) => {
    let x = Math.cos(b) * Math.sin(u),
      y = Math.sin(b),
      z = Math.cos(b) * Math.cos(u);
    if (r.shape) [x, y, z] = r.shape(x, y, z);
    return v(o[0] + x * r[0], o[1] + y * r[1], o[2] + z * r[2]);
  };
  const p = at(lon, lat);
  let n;
  if (r.shape) {
    const e = 0.03;
    n = at(lon + e, lat)
      .sub(at(lon - e, lat))
      .cross(at(lon, lat + e).sub(at(lon, lat - e)))
      .normalize();
    if (!(n.lengthSq() > 0.5)) n = p.clone().sub(vec(o)).normalize();
  } else
    n = v(
      (Math.cos(lat) * Math.sin(lon)) / r[0],
      Math.sin(lat) / r[1],
      (Math.cos(lat) * Math.cos(lon)) / r[2],
    ).normalize();
  // a thinned body is widened a little (see `fit`); what lies on it is lifted by as much
  if (quality < 1) {
    const m = Math.max(r[0], r[1], r[2]),
      full = r.shape ? 30 : m > 0.19 ? 32 : m > 0.09 ? 24 : m > 0.035 ? 16 : 12;
    lift += (fit(full, thin(full, r.shape ? 8 : 6)) - 1) * m;
  }
  return [p.addScaledVector(n, lift), n];
}
export function surf(g, center, r, lon, lat, lift = 0) {
  const [p, n] = spot(center, r, lon, lat, lift);
  return frame(g, p.x, p.y, p.z, -Math.asin(n.y), Math.atan2(n.x, n.z));
}
/** A head sculpted from a ball. Eyes, patches, marks and traces placed with these radii follow it. */
export function skull(g, key, r, shape, col) {
  r.shape = shape;
  sculpt(g, key, shape, 0, 0, 0, r[0], r[1], r[2], col);
  return r;
}
// A tailored domed surface from a variable hemline to the crown.
export function hood(g, o, r, hem, col) {
  const pos = [],
    norm = [],
    ix = [],
    n = thin(32, 10),
    k = thin(9, 3);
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
    fullN = span > 0.72 ? 36 : 22,
    fullRings = span > 0.72 ? 8 : 3,
    n = thin(fullN, 12),
    rings = thin(fullRings, 2);
  // A coarser patch sags further between its points; it is lifted by that much, so that the
  // body under it does not show through.
  if (quality < 1) {
    const sag = (k, q) => 1 - Math.cos(Math.max(span / q, (TAU / k) * span) / 2);
    lift += Math.max(r[0], r[1], r[2]) * (sag(n, rings) - sag(fullN, fullRings));
  }
  for (let k = 0; k <= rings; k++)
    for (let j = 0; j < n; j++) {
      const t = (TAU * j) / n,
        h = ((edge ? edge(t) : 1) * k) / rings,
        x = h * Math.cos(t) * sw,
        y = h * Math.sin(t) * sh;
      const [q, norm] = spot(
        o,
        r,
        lon + x * Math.cos(tilt) - y * Math.sin(tilt),
        lat + x * Math.sin(tilt) + y * Math.cos(tilt),
        lift,
      );
      vertices.push(q.x, q.y, q.z);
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
/** A convex hexagonal scute seated on a shell; the free edge has a bevel and the growth rings
 * share the surface normals. Unlike an ink outline the plate reads in silhouette. */
export function shield(g, o, r, lon, lat, w, h, col) {
  const p = [],
    ix = [],
    cs = [],
    steps = quality < 0.45 ? 6 : 12,
    t = rgb(col),
    levels = [0.02, 0.46, 0.75, 0.91, 1];
  for (let j = 0; j < levels.length; j++)
    for (let i = 0; i < steps; i++) {
      const a = (TAU * i) / steps,
        factor = steps === 12 && i % 2 ? 0.866 : 1,
        u = levels[j] * factor,
        [q] = spot(
          o,
          r,
          lon + w * u * Math.cos(a),
          lat + h * u * Math.sin(a),
          (0.016 + 0.048 * (1 - levels[j] ** 3)) * Math.min(...r),
        );
      const gain = [1.05, 1.02, 1.035, 1, 0.88][j];
      p.push(q.x, q.y, q.z);
      cs.push(t.r * gain, t.g * gain, t.b * gain);
      if (j) {
        const b = (j - 1) * steps + i,
          nx = (j - 1) * steps + ((i + 1) % steps);
        ix.push(b, b + steps, nx + steps, b, nx + steps, nx);
      }
    }
  const geom = meshGeo(p, ix);
  geom.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  add(g, geom, paint(col, 'horn', { size: 0.004, finish: 0.58 }));
}
// Ink art with specified corners, projected onto a curved shell (longitude, latitude).
export function mark(g, o, r, outline, col, lift = 0.007) {
  const vs = outline.map(([a, b]) => new THREE.Vector2(a, b)),
    faces = THREE.ShapeUtils.triangulateShape(vs, []),
    p = [],
    ns = [],
    idx = [];
  function point(u, b) {
    const [q, n] = spot(o, r, u, b, lift);
    p.push(q.x, q.y, q.z);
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
    fill = 0.46,
    pupil = ink,
  } = opts;
  if (bindings.has(g.base || g)) {
    const f = frame(surf(g, o, r, side * lon, lat, 0.004), 0, 0, 0, 0, 0, side * angle);
    return cornea(f, w, h, iris, opts.lid, w * 0.49, {
      sclera: style === 'dark' || style === 'slit' ? null : opts.sclera || '#ded7c3',
      irisRadius: style === 'dark' || style === 'slit' ? 0.95 : Math.min(0.92, fill + 0.22),
      pupil,
      sleepy: style === 'slit',
      alert: !!opts.alert,
    });
  }
  const socket = surf(g, o, r, side * lon, lat, 0.003),
    f = frame(
      withSurface(socket, style === 'slit' ? 'skin' : 'eye', { finish: 0.94 }),
      0,
      0,
      0,
      0,
      0,
      side * angle,
    );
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
    ell(
      f,
      -side * w * (0.61 - fill),
      -h * 0.025,
      depth * 0.9,
      w * fill,
      h * Math.min(0.78, fill + 0.25),
      depth * 0.42,
      iris,
    );
    ell(
      f,
      -side * w * (0.63 - fill),
      -h * 0.008,
      depth * 1.11,
      w * fill * 0.56,
      h * Math.min(0.56, fill * 0.56 + 0.22),
      depth * 0.32,
      pupil,
    );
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
/** One continuous, wet corneal cap seated in a pigmented lid margin. No stacked iris discs
 * or white paint dot: the corneal reflection comes from the renderer. */
export function cornea(f, w, h, iris, lid, depth = 0.52 * w, options = {}) {
  const pigment = lid?.color || lid || pending.get(f.base || f)?.[0]?.[1] || '#a88972',
    shell = paint(pigment, options.shutter || 'skin', { size: 0.00045, finish: 0.43 }),
    // (`options.margin`: the bare, wet edge of the lids, when it is not the lid's own pigment)
    margin = paint(options.margin || new THREE.Color(pigment).multiplyScalar(0.43), 'skin', {
      size: 0.00025,
      finish: options.margin ? 0.9 : 0.73,
    }),
    { globe, lids, lashes } = orbit(
      w,
      h,
      depth,
      rgb(iris),
      rgb(options.pupil || '#120f10'),
      options.sclera ? rgb(options.sclera) : null,
      thin(40, 12),
      options,
    );
  add(f, globe, paint('#ffffff', 'eye', { finish: 0.98 }));
  lids.forEach((geo, i) => {
    geo.userData.sleepy = !!options.sleepy;
    add(f, geo, i % 2 ? margin : shell);
  });
  for (const geo of lashes) {
    geo.userData.sleepy = !!options.sleepy;
    add(f, geo, paint(options.lash || '#1c1614', 'hair', { size: 0.0006, finish: 0.6 }));
  }
}
/** A compound eye: a convex mosaic of ommatidia, not a mammalian iris or a painted highlight. */
export function compoundEye(f, w, h, depth, color) {
  const coat = paint(color, 'eye', { finish: 0.87, size: 0.00037 }),
    p = [],
    ix = [],
    cs = [],
    nm = [],
    k = thin(8, 3),
    step = 0.96 / k,
    t = rgb(color);
  ell(f, 0, 0, -depth * 0.08, w, h, depth, coat);
  for (let j = -2 * k; j <= 2 * k; j++)
    for (let i = -k - 1; i <= k + 1; i++) {
      const x = (i + 0.5 * (Math.abs(j) % 2)) * step * 1.7,
        y = j * step * 1.5;
      if (Math.hypot(x, y) > 1 - step * 1.12) continue;
      const id = p.length / 3,
        f0 = 0.9 + 0.12 * Math.sin(i * 8.7 + j * 3.7);
      for (let n = -1; n < 6; n++) {
        const a = ((n + 0.5) * TAU) / 6,
          u = x + (n < 0 ? 0 : step * 0.938 * Math.cos(a)),
          v0 = y + (n < 0 ? 0 : step * 0.938 * Math.sin(a)),
          z = Math.sqrt(Math.max(0, 1 - u * u - v0 * v0));
        p.push(w * u, h * v0, depth * (z - 0.075 + (n < 0 ? 0.024 : 0.008)));
        nm.push(
          ...v(u / w, v0 / h, z / depth)
            .normalize()
            .toArray(),
        );
        cs.push(t.r * f0, t.g * f0, t.b * f0);
      }
      for (let n = 0; n < 6; n++) ix.push(id, id + n + 1, id + ((n + 1) % 6) + 1);
    }
  const geom = meshGeo(p, ix, nm);
  geom.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  add(f, geom, coat);
}
/** An existing lower jaw, bill, tongue or tooth can move about its real hinge without a draw call. */
export function mandible(g, at, angle = 0.27) {
  const f = frame(g);
  f.hinge = { p: vec(at).applyMatrix4(f.m), axis: v(1, 0, 0).transformDirection(f.m), angle };
  return f;
}
const mouthPigments = new Set(
  '2c6456 7a3630 a2572c 8f4a25 3f86a8 3b5f8f 3a5594 a8843a b4566f 5f3d6c 3f7f2f 4f8f3a 5f6f7c a8977f 322d30 8a6a52 5a3a2a 6a4a3a 5a3328 c9b88a c9768a 7a5638 9a7f42 5c594e 5f6160 6f7780 6a6752 b8742f 3f77b0 8f9aa2 d8d0e6 7f93d6 9a62b2 4f80ba 8250a0 3f76b0'
    .split(' ')
    .map((c) => '#' + c),
);
/** Lip seam with a folded oral cavity; endpoints stay at the corners of the mouth. */
// (`crease`: how far the lower lip is set back under the upper at rest, as a share of the mouth's
// width; 0 for a skull that has its lips sculpted already)
export function mouthTrace(g, o, r, pts, rad, col = ink, lift = 0.004, crease = 0) {
  const samples = [];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      samples.push(
        spot(
          o,
          r,
          pts[i][0] * (1 - t) + pts[i + 1][0] * t,
          pts[i][1] * (1 - t) + pts[i + 1][1] * t,
          lift,
        ),
      );
    }
  }
  samples.push(spot(o, r, ...pts[pts.length - 1], lift));
  return mouthLine(g, samples, rad, col, crease);
}
export function mouthStroke(g, pts, rad, col = ink) {
  const curve = new THREE.CatmullRomCurve3(pts.map(vec), false, 'catmullrom', 0.36);
  const sample = Array.from({ length: Math.max(9, pts.length * 3) }, (_, i, a) => i);
  return mouthLine(
    g,
    sample.map((i) => [curve.getPoint(i / (sample.length - 1)), v(0, 0, 1)]),
    rad,
    col,
  );
}
const jawPaths = new WeakMap();
function mouthLine(g, samples, rad, col, crease = 0) {
  if (samples[0][0].x > samples.at(-1)[0].x) samples.reverse();
  const drop = (samples.at(-1)[0].x - samples[0][0].x) * 0.25;
  if (!(drop > 0.0005)) return;
  const tones = { gum: '#774744', vault: '#40252b', tongue: '#ab6468', lip: col?.color || col };
  for (const [geo, zone] of oralLining(samples, drop)) {
    geo.userData.oral = true;
    add(
      g,
      geo,
      // (a tongue is wet flesh; as a jelly it was a mirror for the sky, and an open mouth
      // was a strip of chrome)
      paint(tones[zone], 'skin', { size: 0.00072, finish: zone === 'tongue' ? 0.72 : 0.83 }),
    );
  }
  const upper = part(g, 'lip');
  line(
    upper,
    samples.map(([a]) => a.toArray()),
    // (with a crease the seam is a shadow between two lips; the line is only its edge)
    rad * (crease > 0 ? 0.3 : 0.56),
    col,
  );
  const m = g.m || ident,
    path = samples.map(([a]) => a.clone().applyMatrix4(m));
  if (!jawPaths.has(g.base || g)) jawPaths.set(g.base || g, []);
  jawPaths.get(g.base || g).push({ path, drop, crease });
}
export function nose(g, x, y, z, w, col = ink) {
  g = part(g, 'nose');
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
  if (bindings.has(g.base || g)) {
    const s = [-1, -0.78, -0.54, -0.22, 0, 0.22, 0.54, 0.78, 1].map((u) => [
      v(x + w * u, y - 0.62 * h * Math.sin(Math.abs(u) * PI), z - w * 0.18 * u * u),
      v(u * 0.23, 0, 1).normalize(),
    ]);
    return mouthLine(g, s, Math.max(0.003, w * 0.048), col);
  }
  g = part(g, 'lip');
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
          [0, 0.055 + w * 0.75, 0, w * 0.3, d * 0.3],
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
      [-s * out * 0.2, w * 0.45, 0, w * 0.25],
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
        [0, 0.045 + w * 0.6, 0, w * 0.25],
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
/** The trunk of a four-legged animal: a spine along Z from rump to chest, with an optional pale underside. */
export function trunk(
  g,
  { y = 0.45, len = 0.5, w = 0.16, d = 0.18, c, belly = null, half = 1, rise = 0.04, n = 20 },
) {
  const z0 = -len / 2,
    z1 = len / 2;
  loft(
    g,
    [
      [0, y - 0.02, z0 - d * 0.55, w * 0.3, d * 0.3],
      [0, y, z0, w * 0.95, d * 0.92],
      [0, y + 0.01, z0 + len * 0.35, w, d],
      [0, y + rise * 0.5, z0 + len * 0.7, w * 0.96, d * 1.02],
      [0, y + rise, z1, w * 0.86, d * 0.92],
      [0, y + rise + 0.02, z1 + d * 0.5, w * 0.36, d * 0.4],
    ],
    c,
    { n, belly: belly && { col: belly, half, at: -PI / 2 } },
  );
}
/** A curl of fur or a spiral tail: a tube wound `turns` times in the plane spanned by u and v. */
export function swirl(g, o, u, v2, r0, r1, thick, turns, col, n = 9) {
  const pts = [],
    k = Math.max(6, Math.round(turns * 10));
  for (let i = 0; i <= k; i++) {
    const t = i / k,
      a = t * turns * TAU,
      r = r0 + (r1 - r0) * t,
      c = Math.cos(a) * r,
      s = Math.sin(a) * r;
    pts.push([
      o[0] + u[0] * c + v2[0] * s,
      o[1] + u[1] * c + v2[1] * s,
      o[2] + u[2] * c + v2[2] * s,
      thick * (1 - 0.55 * t),
    ]);
  }
  tube(g, pts, col, n);
}
export function shell(g, x, y, z, a, b, d, c, edge = '#eed8b0') {
  ell(g, x, y, z, a * 1.045, b * 1.035, d * 0.68, edge);
  ell(g, x, y, z - d * 0.15, a, b, d, c);
}
export function whiskers(g, x, y, z, w, col = ink) {
  g = part(g, 'whisker');
  for (const s of sides)
    for (let j = 0; j < 2; j++)
      line(
        g,
        [
          [s * x, y + j * 0.02, z],
          [s * (x + w * 0.46), y + 0.012 + j * 0.027, z + 0.018],
          [s * (x + w), y + (j ? 1 : -1) * w * 0.24, z - 0.015],
        ],
        0.0028, // a bristle, not a twig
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
// A closed wing or flame silhouette. `lead` is the smooth upper edge from the root outward; `tips` are
// feathers or tongues [baseX, baseY, angle, length, halfWidth?] listed clockwise from the outermost.
export function fringe(
  lead,
  tips,
  { back = 0.2, notch = 0.15, round = 1, hook = 0, flame = 0 } = {},
) {
  const out = lead.map((p) => [p[0], p[1]]),
    mid = tips.map(([x, y, a, L]) => [
      x + Math.cos(a) * L * (1 - back),
      y + Math.sin(a) * L * (1 - back),
    ]),
    gap = (i, j) => (mid[j] ? Math.hypot(mid[i][0] - mid[j][0], mid[i][1] - mid[j][1]) : Infinity);
  let prev = null;
  tips.forEach(([bx, by, a, L, given], i) => {
    const dx = Math.cos(a),
      dy = Math.sin(a),
      nx = -dy,
      ny = dx,
      tx = bx + dx * L,
      ty = by + dy * L,
      w = given ?? 0.48 * Math.min(gap(i, i - 1), gap(i, i + 1)),
      k = typeof hook === 'function' ? hook(a, i) : hook,
      s1 = [mid[i][0] + nx * w, mid[i][1] + ny * w],
      s2 = [mid[i][0] - nx * w, mid[i][1] - ny * w];
    if (prev) {
      const m = Math.min(prev.L, L) * notch;
      out.push([
        (prev.s2[0] + s1[0]) / 2 - ((prev.dx + dx) / 2) * m,
        (prev.s2[1] + s1[1]) / 2 - ((prev.dy + dy) / 2) * m,
      ]);
    }
    out.push(s1);
    if (flame)
      out.push(
        [
          tx - dx * L * 0.36 + nx * w * (0.85 + k * 0.35),
          ty - dy * L * 0.36 + ny * w * (0.85 + k * 0.35),
        ],
        [tx + nx * w * k, ty + ny * w * k],
        [
          tx - dx * L * 0.3 - nx * w * (0.5 - k * 0.45),
          ty - dy * L * 0.3 - ny * w * (0.5 - k * 0.45),
        ],
      );
    else if (round)
      out.push(
        [tx - dx * L * back * 0.3 + nx * w * 0.62, ty - dy * L * back * 0.3 + ny * w * 0.62],
        [tx + nx * w * k, ty + ny * w * k],
        [tx - dx * L * back * 0.3 - nx * w * 0.62, ty - dy * L * back * 0.3 - ny * w * 0.62],
      );
    else out.push([tx + nx * w * k, ty + ny * w * k]);
    out.push(s2);
    prev = { s2, dx, dy, L };
  });
  return out;
}

// A flat blade: quill, fin, or lick of flame. `curl` bends the middle one way and flicks the tip back.
export function blade(g, a, b, w, d, col, curl = [0, 0, 0], n = 7) {
  g = part(g, 'blade', a, b);
  const p = (t, k) => {
    const c = Math.sin(1.5 * PI * t);
    return [
      a[0] + (b[0] - a[0]) * t + curl[0] * c,
      a[1] + (b[1] - a[1]) * t + curl[1] * c,
      a[2] + (b[2] - a[2]) * t + curl[2] * c,
      w * k,
      d * k,
    ];
  };
  tube(g, [p(0, 0.3), p(0.2, 0.92), p(0.42, 1), p(0.66, 0.66), p(0.86, 0.3), p(1, 0.012)], col, n);
}

/** A flight feather: narrow leading vane, wider trailing vane, raised tapered shaft and
 * small separations between the outer barbs. `outside` is the face presented to the air. */
export function feather(g, a, b, w, thick, col, outside = [0, 1, 0]) {
  const origin = vec(a),
    axis = vec(b).sub(origin),
    length = axis.length(),
    dir = axis.clone().normalize(),
    front = vec(outside).addScaledVector(dir, -vec(outside).dot(dir)).normalize(),
    across = dir.clone().cross(front).normalize(),
    rows = thin(22, 7),
    lat =
      quality > 0.65
        ? [-1, -0.72, -0.28, 0, 0.3, 0.72, 1]
        : quality < 0.4
          ? [-1, 0, 1]
          : [-1, -0.36, 0, 0.36, 1],
    p = [],
    ix = [],
    n = lat.length,
    tint = rgb(col?.color || col),
    c = [],
    tip = part(g, 'blade', a, b);
  for (let face = 0; face < 2; face++)
    for (let i = 0; i <= rows; i++) {
      const t = i / rows,
        envelope = 0.014 + 0.986 * Math.sin(PI * t ** 0.8) ** 0.71;
      for (let j = 0; j < n; j++) {
        const q = lat[j],
          barb = Math.abs(q),
          split = (j === 0 || j === n - 1) && i > rows * 0.43 && i % 6 === 2 ? 0.79 : 1,
          v0 = origin
            .clone()
            .addScaledVector(dir, length * t - barb * w * 0.24 * envelope)
            .addScaledVector(across, w * q * envelope * split * (q > 0 ? 0.72 : 1))
            .addScaledVector(
              front,
              thick * (1 - barb ** 0.7) * envelope * (face ? -0.34 : 1) +
                thick * 0.46 * Math.sin(t * PI),
            );
        p.push(...v0.toArray());
        const v1 =
          (face ? 0.95 : 1) * (0.95 + 0.042 * Math.sin(i * 2.9 + barb * 9) + 0.1 * (1 - barb) ** 6);
        c.push(tint.r * v1, tint.g * v1, tint.b * v1);
        if (i && j) {
          const k = p.length / 3 - 1;
          if (!face) ix.push(k - n - 1, k - n, k - 1, k - n, k, k - 1);
          else ix.push(k - n - 1, k - 1, k - n, k - n, k - 1, k);
        }
      }
    }
  const geo = meshGeo(p, ix);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  add(
    tip,
    geo,
    paint(col?.color || col, 'feathers', {
      size: length * 0.12,
      finish: 0.56,
      thin: 0.27,
      flow: dir.toArray(),
    }),
  );
  // At field distance the ridge already carries the quill; do not duplicate subpixel shafts.
  if (quality < 0.4) return;
  const shaft = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6,
      v0 = origin
        .clone()
        .addScaledVector(dir, length * t)
        .addScaledVector(front, thick * 1.4 * Math.sin(PI * t));
    shaft.push([...v0.toArray(), Math.max(0.0003, w * 0.047 * (1 - t))]);
  }
  pipe(g, shaft, paint(col?.color || col, 'horn', { size: 0.0005, finish: 0.62 }), 6);
}
// A soft tuft that starts broad on the body and ends in a point.
export function tuft(g, a, b, w, d, col) {
  g = part(g, 'tuft', a, b);
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  pipe(
    g,
    [
      [...a, w * 0.82, d * 0.82],
      [m[0], m[1], m[2], w, d],
      [b[0] * 0.8 + m[0] * 0.2, b[1] * 0.8 + m[1] * 0.2, b[2] * 0.8 + m[2] * 0.2, w * 0.5, d * 0.5],
      [...b, 0.003, 0.003],
    ],
    col,
    8,
  );
}

export function beak(g, o, l, w, h, c, low = c, drop = 0.72) {
  g = part(g, 'beak');
  const [x, y, z] = o;
  tube(
    g,
    [
      [x, y, z, w * 0.76, h * 0.7],
      [x, y + 0.006, z + l * 0.15, w, h],
      [x, y, z + l * 0.52, w * 0.73, h * 0.83],
      [x, y - h * 0.26, z + l * 0.85, w * 0.33, h * 0.37],
      [x, y - h * drop, z + l, 0.001],
    ],
    c,
    12,
  );
  tube(
    mandible(g, [x, y - h * 0.45, z]),
    [
      [x, y - h * 0.58, z, w * 0.71, h * 0.45],
      [x, y - h * 0.59, z + l * 0.26, w * 0.83, h * 0.45],
      [x, y - h * 0.55, z + l * 0.68, w * 0.44, h * 0.28],
      [x, y - h * 0.61, z + l * 0.93, 0.001],
    ],
    low,
    11,
  );
}

export function perch(g, s, x, y, z, l, c, w, claw = '#564a47', thigh = null) {
  const j = joint(g, 'leg' + S(s), s * x, y, z),
    d = 0.075 * (w / 0.024);
  if (thigh)
    loft(
      j,
      [
        [0, 0.09, 0, w * 2.2],
        [0, 0.02, 0.004, w * 3],
        [s * 0.004, -l * 0.2, 0.008, w * 2.1],
        [s * 0.008, -l * 0.42, 0.01, w * 1.05],
      ],
      thigh,
      10,
    );
  loft(
    j,
    [
      [0, 0, 0, w * 1.44],
      [s * 0.008, -l * 0.46, 0.009, w * 1.12],
      [s * 0.012, -l * 0.74, -0.006, w],
      [0, -l, 0.017, w * 1.1],
    ],
    c,
    9,
  );
  for (let k = -1; k < 2; k++) {
    tube(
      j,
      [
        [0, -l, 0.015, w * 0.89],
        [k * d * 0.42, -l - 0.008, d * 0.58, w * 0.76],
        [k * d * 0.71, -l - 0.006, d * (1.26 - 0.2 * Math.abs(k)), w * 0.45],
      ],
      c,
      7,
    );
    fang(
      j,
      [k * d * 0.69, -l - 0.006, d * (1.24 - 0.2 * Math.abs(k))],
      [k * d * 0.81, -l - 0.022, d * (1.6 - 0.2 * Math.abs(k))],
      w * 0.45,
      claw,
    );
  }
  fang(j, [0, -l, 0.006], [0, -l - 0.014, -d * 0.8], w * 0.61, c);
  return j;
}

// A hunter's eye: an inked almond under one heavy lid. With no sclera the iris fills the eye.
export function keenEye(
  g,
  o,
  r,
  s,
  { lon, lat, w, h, iris = '#3b3338', sclera = null, angle = 0 },
) {
  if (bindings.has(g.base || g))
    return cornea(
      frame(surf(g, o, r, s * lon, lat, 0.004), 0, 0, 0, 0, 0, s * angle),
      w,
      h,
      iris,
      null,
      w * 0.4,
      { sclera, irisRadius: sclera ? 0.64 : 0.9 },
    );
  const f = frame(
      withSurface(surf(g, o, r, s * lon, lat, 0.003), 'eye', { finish: 0.94 }),
      0,
      0,
      0,
      0,
      0,
      s * angle,
    ),
    d = Math.max(0.006, w * 0.28);
  ell(f, 0, 0, 0, w, h, d, ink);
  ell(f, -s * w * 0.04, -h * 0.05, d * 0.45, w * 0.82, h * 0.76, d * 0.75, sclera || iris);
  if (sclera) ell(f, -s * w * 0.12, -h * 0.02, d * 0.82, w * 0.46, h * 0.68, d * 0.45, iris);
  ell(
    f,
    -s * w * 0.13,
    0,
    d * 1.02,
    w * (sclera ? 0.24 : 0.34),
    h * (sclera ? 0.42 : 0.54),
    d * 0.36,
    ink,
  );
  ell(f, -w * 0.3, h * 0.26, d * 1.3, w * 0.14, h * 0.16, d * 0.2, ivory, 0, 0, 0, 0);
  line(
    f,
    [
      [-s * w * 1.04, h * 0.12, d * 0.55],
      [-s * w * 0.45, h * 0.74, d * 0.9],
      [s * w * 0.35, h * 0.9, d * 0.9],
      [s * w * 1.06, h * 0.56, d * 0.5],
    ],
    w * 0.12,
    ink,
  );
}

// A narrow reptile eye: coloured sclera, slit pupil and a heavy brow.
export function slitEye(g, o, r, s, { lon, lat, w, h, sclera = '#ead47c', angle = 0 }) {
  if (bindings.has(g.base || g))
    return cornea(
      frame(surf(g, o, r, s * lon, lat, 0.004), 0, 0, 0, 0, 0, s * angle),
      w,
      h,
      sclera,
      null,
      w * 0.44,
      { slit: true },
    );
  const f = frame(
      withSurface(surf(g, o, r, s * lon, lat, 0.003), 'eye', { finish: 0.96 }),
      0,
      0,
      0,
      0,
      0,
      s * angle,
    ),
    d = Math.max(0.007, w * 0.3);
  ell(f, 0, 0, 0, w, h, d, ink);
  ell(f, 0, -h * 0.03, d * 0.4, w * 0.88, h * 0.8, d * 0.8, sclera);
  ell(f, -s * w * 0.1, -h * 0.03, d * 0.95, w * 0.17, h * 0.62, d * 0.4, ink);
  line(
    f,
    [
      [-s * w * 0.95, h * 0.3, d * 0.8],
      [-s * w * 0.05, h * 0.7, d * 0.95],
      [s * w * 0.9, h * 0.95, d * 0.6],
    ],
    w * 0.13,
    ink,
  );
  ell(f, -w * 0.3, h * 0.3, d * 1.3, w * 0.14, h * 0.14, d * 0.2, ivory, 0, 0, 0, 0);
}

// Catmull-Rom through rings [x, y, z, across, depth], so that limbs, necks and tails are smooth rather than jointed.
export function rawLoft(g, pts, col, n = 12, detail = 4) {
  // (a long run is drawn in full and then thinned where it is straight; see `pipe`)
  if ((pts.length - 1) * detail + 1 < 8) detail = thin(detail, 1);
  const P = pts.map((p) => [p[0], p[1], p[2], p[3], p[4] ?? p[3]]),
    at = (i) => P[Math.max(0, Math.min(P.length - 1, i))],
    out = [];
  for (let i = 0; i < P.length - 1; i++)
    for (let j = 0; j < detail; j++) {
      const t = j / detail,
        a = at(i - 1),
        b = at(i),
        c = at(i + 1),
        d = at(i + 2),
        q = [];
      for (let k = 0; k < 5; k++)
        q.push(
          0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - 3 * c[k] + d[k] - a[k]) * t * t * t),
        );
      q[3] = Math.max(q[3], 0.0005);
      q[4] = Math.max(q[4], 0.0005);
      out.push(q);
    }
  out.push(P[P.length - 1]);
  pipe(g, out, col, n);
}
// A stroke that follows the surface of an ellipsoid through [longitude, latitude] points: a mouth,
// a seam, a brow.
export function trace(g, o, r, pts, rad, col = ink, lift = 0.004) {
  const base = g.base || g;
  if (
    bindings.has(base) &&
    /^(head|crest)/.test(base.name) &&
    mouthPigments.has(col) &&
    pts[0][0] < 0 &&
    pts.at(-1)[0] > 0 &&
    pts.every((q, i) => !i || q[0] >= pts[i - 1][0])
  )
    return mouthTrace(g, o, r, pts, rad, col, lift);
  line(
    g,
    pts.map(([lon, lat]) => spot(o, r, lon, lat, lift)[0].toArray()),
    rad,
    col,
  );
}
// A closed outline drawn through its points as one smooth curve.
export function rounded(pts, k = 4) {
  const n = pts.length,
    out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n],
      b = pts[i],
      c = pts[(i + 1) % n],
      d = pts[(i + 2) % n];
    for (let j = 0; j < k; j++) {
      const t = j / k;
      out.push(
        [0, 1].map(
          (e) =>
            0.5 *
            (2 * b[e] +
              (c[e] - a[e]) * t +
              (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t +
              (3 * b[e] - 3 * c[e] + d[e] - a[e]) * t * t * t),
        ),
      );
    }
  }
  return out;
}
/** A frame at `p` whose X axis runs along `along` and whose Y axis leans toward `up`: for fins,
 * plates and spots that must sit on a curving body. */
export function aim(g, p, along, up) {
  const X = vec(along).normalize(),
    Z = new THREE.Vector3().crossVectors(X, vec(up)).normalize(),
    Y = new THREE.Vector3().crossVectors(Z, X),
    flat = Math.abs(Z.y) > 0.9999999;
  return frame(
    g,
    p[0],
    p[1],
    p[2],
    Math.asin(-clamp(Z.y, -1, 1)),
    flat ? Math.atan2(-X.z, X.x) : Math.atan2(Z.x, Z.z),
    flat ? 0 : Math.atan2(X.y, Y.y),
  );
}
// A webbed hand or foot lying in its frame's XZ plane with the digits toward +Z: a fan of skin that
// thins to the front edge, and three digits along it.
export function webbed(g, w, l, col, thick = 0.22) {
  sculpt(
    g,
    'web',
    (x, y, z) => {
      const f = (z + 1) / 2;
      return [x * (0.34 + 0.66 * f), y * (1 - 0.62 * f), z];
    },
    0,
    0,
    l * 0.46,
    w,
    w * thick,
    l * 0.56,
    col,
    0,
    0,
    0,
    16,
  );
  for (const i of [-1, 0, 1])
    tube(
      g,
      [
        [i * w * 0.1, w * thick * 0.5, -l * 0.02, w * 0.2],
        [i * w * 0.42, w * thick * 0.55, l * 0.48, w * 0.2, w * 0.17],
        [i * w * 0.74, w * thick * 0.4, l * (0.96 - Math.abs(i) * 0.1), w * 0.17, w * 0.13],
        [i * w * 0.8, w * thick * 0.3, l * (1.05 - Math.abs(i) * 0.1), w * 0.05],
      ],
      col,
      8,
    );
}
// A shape for `sculpt`: a ball with broad, shallow lumps, for boulders and rough hide.
export const lumpy =
  (amp = 0.07) =>
  (x, y, z) => {
    const f =
      1 +
      amp *
        (Math.sin(5.1 * x + 1.3) * Math.sin(4.3 * y + 0.7) +
          Math.sin(6.2 * z + 2.1) * Math.sin(3.7 * x - 1.1));
    return [x * f, y * f, z * f];
  };
export const ease = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));
// A shape for `sculpt`: the lower front of a skull drawn out into a muzzle. `fwd` and `drop` are in
// radii; `wide` is how far to each side the muzzle reaches; it starts below `top` and ahead of `from`.
export function muzzle({
  fwd = 0.4,
  drop = 0.3,
  wide = 0.55,
  top = 0.35,
  from = 0.3,
  pinch = 0.3,
  lift = 0,
} = {}) {
  return (x, y, z) => {
    const m =
      Math.max(0, 1 - (x / wide) ** 2) ** 2 *
      ease((top - y) / (top + 0.45)) *
      ease((z - from) / (1 - from));
    return [x * (1 - pinch * m), y - drop * m + lift * m, z + fwd * m];
  };
}
// Small physical landmarks go on the recorded skull surface, not on a loose world-space box.
function facialLandmarks(head, name) {
  const skull = crania.get(head);
  if (!skull) return;
  const { o, r, col } = skull,
    seam = sealedMouth(name),
    nares = naresOf(name),
    scutes = scutesOf(name);
  if (seam && !jawPaths.has(head)) {
    const [w, y, sag] = seam;
    mouthTrace(
      head,
      o,
      r,
      [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((t) => [w * t, y - sag * (1 - t * t)]),
      r[0] * 0.018,
      paint('#755149', 'skin', { finish: 0.66 }),
      0.002,
    );
  }
  if (nares)
    for (const s of sides) {
      const f = surf(head, o, r, s * nares[0], nares[1], 0.002),
        w = r[0] * 0.045;
      // A raised alar fold encloses a recessed naris. The near wall catches light; the hole does not.
      ell(
        f,
        0,
        0,
        0.001,
        w,
        w * 0.52,
        w * 0.21,
        paint('#42352f', 'skin', { size: 0.00028, finish: 0.68 }),
        0,
        0,
        s * 0.32,
        0,
      );
      line(
        f,
        [
          [-s * w * 0.9, -w * 0.1, 0.001],
          [-s * w * 0.32, w * 0.39, w * 0.14],
          [s * w * 0.35, w * 0.48, w * 0.2],
          [s * w * 0.95, w * 0.22, 0.001],
        ],
        w * 0.12,
        paint(col, 'skin', { finish: 0.64 }),
        5,
      );
    }
  if (scutes) {
    const [start, lat, step, kind] = scutes;
    for (const s of sides) {
      const verts = [],
        ix = [],
        nc = quality < 0.5 ? 5 : 9;
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < nc; i++) {
          const lon = start + i * (1.42 / nc) + (row % 2) * 0.078,
            at = lat - row * 0.19,
            id = verts.length / 3;
          for (const [a, b, lift] of [
            [-0.55, 0, 0.002],
            [-0.26, 0.49, 0.003],
            [0.38, 0.42, 0.009],
            [0.66, 0.02, 0.022],
            [0.4, -0.42, 0.009],
            [-0.27, -0.49, 0.003],
            [0.12, 0, 0.02],
          ]) {
            const [v] = spot(o, r, s * (lon + a * step * 1.55), at + b * 0.24, lift * r[0]);
            verts.push(v.x, v.y, v.z);
          }
          for (let j = 0; j < 6; j++)
            if (s > 0) ix.push(id + 6, id + ((j + 1) % 6), id + j);
            else ix.push(id + 6, id + j, id + ((j + 1) % 6));
        }
      add(
        head,
        meshGeo(verts, ix),
        paint(col, kind, { size: 0.0045, finish: 0.56, flow: [s * 0.22, -0.27, -1] }),
      );
    }
  }
}
function bake(g, q, name, gait) {
  let vc = 0,
    ic = 0;
  for (const [geo] of q) {
    vc += geo.attributes.position.count;
    ic += geo.index?.count ?? geo.attributes.position.count;
  }
  const p = new Float32Array(vc * 3),
    n = new Float32Array(vc * 3),
    c = new Float32Array(vc * 3),
    surfaces = new Float32Array(vc * 4),
    flows = new Float32Array(vc * 3),
    glow = new Float32Array(vc),
    ix = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
  let base = 0,
    ii = 0;
  const pt = v(),
    no = v(),
    down = v(),
    lay = v(),
    nm = new THREE.Matrix3();
  const mouth = existingMouth(name, g.name),
    mouthBox = new THREE.Box3(),
    asides = [],
    shapes = new Map(),
    protectedFace = [],
    bend = warps.get(g);
  let sleepy = false,
    dyes = null;
  for (const [geo, col, m, off, brush, authorFrame, flow, hinge, tag] of q) {
    const src = geo.attributes.position,
      sn = geo.attributes.normal,
      clr = rgb(col),
      alt = brush.dye ? rgb(brush.dye.color) : null;
    if (off) asides.push([base, base + src.count]);
    nm.getNormalMatrix(m);
    if (flow) down.fromArray(flow).transformDirection(authorFrame);
    else down.set(0, 0, 0);
    const groomed = down.lengthSq() > 0;
    for (let i = 0; i < src.count; i++) {
      pt.fromBufferAttribute(src, i).applyMatrix4(m);
      if (mouth?.colors.has(col) && brush.surf[0] !== eyeKind) mouthBox.expandByPoint(pt);
      no.fromBufferAttribute(sn, i).applyMatrix3(nm).normalize();
      if (groomed && geo.attributes.lay)
        lay.fromBufferAttribute(geo.attributes.lay, i).transformDirection(m);
      else lay.copy(down);
      if (bend) reshape(bend, pt, no, groomed ? lay : null);
      const j = (base + i) * 3,
        blend = alt ? clamp(brush.mask(src.getX(i), src.getY(i), src.getZ(i)), 0, 1) : 0;
      surfaces.set(brush.surf, (base + i) * 4);
      // the length of the ground coat varies; a marking keeps the length that is its own
      if (brush.pile)
        surfaces[4 * (base + i) + 1] *= brush.pile(src.getX(i), src.getY(i), src.getZ(i));
      if (blend)
        for (let k = 1; k < 4; k++)
          surfaces[4 * (base + i) + k] += (brush.dye.surf[k] - surfaces[4 * (base + i) + k]) * blend;
      glow[base + i] = brush.glow;
      if (groomed) {
        // Brush the lay along the skin; at a pole pick a tangent rather than leaking a NaN.
        lay.addScaledVector(no, -lay.dot(no));
        if (lay.lengthSq() < 1e-9) {
          lay.set(1, 0, 0);
          if (Math.abs(no.x) > 0.85) lay.set(0, 0, 1);
          lay.addScaledVector(no, -lay.dot(no));
        }
        lay.normalize().toArray(flows, j);
      }
      p[j] = pt.x;
      p[j + 1] = pt.y;
      p[j + 2] = pt.z;
      n[j] = no.x;
      n[j + 1] = no.y;
      n[j + 2] = no.z;
      const glaze = 0.5 + 0.5 * (no.y * 0.72 + no.z * 0.18 - no.x * 0.1);
      const pigment = geo.attributes.color;
      c[j] =
        (pigment ? pigment.getX(i) : blend ? clr.r + (alt.r - clr.r) * blend : clr.r) *
        (0.9 + 0.14 * glaze);
      c[j + 1] =
        (pigment ? pigment.getY(i) : blend ? clr.g + (alt.g - clr.g) * blend : clr.g) *
        (0.845 + 0.17 * glaze);
      c[j + 2] =
        (pigment ? pigment.getZ(i) : blend ? clr.b + (alt.b - clr.b) * blend : clr.b) *
          (0.83 + 0.17 * glaze) +
        0.003 * (1 - glaze);
      const tone = brush.shade && brush.surf ? brush.shade(src.getX(i), src.getY(i), src.getZ(i)) : 1,
        each = Array.isArray(tone);
      if (tone !== 1) for (let k = 0; k < 3; k++) c[j + k] *= each ? tone[k] : tone;
      if (alt && brush.crisp && !pigment) {
        // what the second pigment adds to the first here; the picture weighs it again
        const d = (dyes ||= new Float32Array(vc * 4)),
          at = (base + i) * 4,
          lit = [0.9 + 0.14 * glaze, 0.845 + 0.17 * glaze, 0.83 + 0.17 * glaze];
        d[at] = (alt.r - clr.r) * lit[0] * (each ? tone[0] : tone);
        d[at + 1] = (alt.g - clr.g) * lit[1] * (each ? tone[1] : tone);
        d[at + 2] = (alt.b - clr.b) * lit[2] * (each ? tone[2] : tone);
        d[at + 3] = blend;
      }
    }
    for (const source of geo.morphAttributes.position || []) {
      if (!shapes.has(source.name)) shapes.set(source.name, new Float32Array(vc * 3));
      const target = shapes.get(source.name),
        move = v(),
        am = new THREE.Matrix3().setFromMatrix4(m);
      for (let i = 0; i < src.count; i++)
        move
          .fromBufferAttribute(source, i)
          .applyMatrix3(am)
          .toArray(target, (base + i) * 3);
    }
    if (hinge) {
      if (!shapes.has('jaw')) shapes.set('jaw', new Float32Array(vc * 3));
      const q = new THREE.Quaternion().setFromAxisAngle(hinge.axis, hinge.angle),
        a = v(),
        b = v(),
        target = shapes.get('jaw');
      for (let i = 0; i < src.count; i++) {
        a.fromArray(p, (base + i) * 3);
        b.copy(a)
          .sub(hinge.p)
          .applyQuaternion(q)
          .add(hinge.p)
          .sub(a)
          .toArray(target, (base + i) * 3);
      }
    }
    if (
      hinge ||
      geo.userData.oral ||
      geo.morphAttributes.position ||
      brush.surf[0] === eyeKind ||
      tag === 'lip' ||
      (tag === 'point' && brush.surf[0] === hornKind)
    )
      protectedFace.push([base, base + src.count]);
    if (geo.userData.sleepy) sleepy = true;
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
  geo.setAttribute('surf', new THREE.BufferAttribute(surfaces, 4));
  geo.setAttribute('flow', new THREE.BufferAttribute(flows, 3));
  geo.setAttribute('glow', new THREE.BufferAttribute(glow, 1));
  if (dyes) geo.setAttribute('dye', new THREE.BufferAttribute(dyes, 4));
  geo.setIndex(new THREE.BufferAttribute(ix, 1));
  geo.morphTargetsRelative = true;
  for (const [name, a] of shapes) {
    const t = new THREE.BufferAttribute(a, 3);
    t.name = name;
    (geo.morphAttributes.position ||= []).push(t);
  }
  if (jawPaths.has(g)) carveJaw(geo, jawPaths.get(g), protectedFace);
  else animateGape(geo, mouth, mouthBox);
  if (name) {
    limbTissue(geo, name, gait, g.name);
    sculptMass(geo, name, g.name);
    respiration(geo, name, g.name);
  }
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  const mesh = new THREE.Mesh(geo, mat);
  if (sleepy && mesh.morphTargetDictionary?.lid !== undefined) {
    mesh.userData.sleepy = true;
    mesh.morphTargetInfluences[mesh.morphTargetDictionary.lid] = 1;
  }
  mesh.name = g.name + ' paint';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (asides.length) {
    mesh.userData.aside = asides;
    // Shared once per geometry, so offline checks can remeasure the actual eligible skin
    // at each LOD, not compare a published number with its cached copy.
    if (name) geo.userData.sizeExclusions = asides;
  }
  g.add(mesh);
  return mesh;
}
// Three copies enumerable userData through JSON. Keep the actual shell references out of that
// copy and rebuild the list from each instance's children, not the cached master's children.
class Actor extends THREE.Group {
  copy(source, recursive = true) {
    super.copy(source, recursive);
    const shells = [];
    this.traverse((o) => {
      if (o.userData.actorCoat) {
        shells.push(o);
        relayShell(o);
      }
    });
    Object.defineProperty(this.userData, 'coats', { configurable: true, value: shells });
    return this;
  }
}
function coatActor(root, meshes, detail) {
  const shells = [],
    layers = detail < 0.4 ? 0 : Math.round(20 * detail - 4);
  for (const mesh of meshes) {
    const shell = coat(mesh, layers);
    if (shell) {
      shell.userData.actorCoat = true;
      // The parent already supplies all physical extent. InstancedMesh otherwise contributes
      // a *loose*, rotated local box even to Three's precise setFromObject. Keep the shell's
      // padded bounding sphere for drawing, but never let a pile proxy resize the animal.
      if (shell.isInstancedMesh) shell.boundingBox = new THREE.Box3();
      shells.push(shell);
      relayShell(shell);
    }
  }
  Object.defineProperty(root.userData, 'coats', { configurable: true, value: shells });
  return root;
}
// Register the neutral low-detail skin to the full sculpt (not to GPU culling/morph bounds).
// Feet, crown and wing tips are separate planes. Registering only the very highest point
// left e.g. Geodude's body 1.6% short when its hand, rather than its head, was highest.
function registerExtents(root, meshes, rest, reference) {
  const b = new THREE.Box3().setFromObject(root, true),
    pt = v(),
    targetCrown = rest[1] + reference.userData.stature / reference.children[0].scale.y;
  let crown = b.max.y,
    looseTop = -Infinity;
  if (targetCrown < rest[4] - 1e-6) {
    crown = -Infinity;
    for (const o of meshes) {
      let off = false;
      for (let j = o.parent; j; j = j.parent)
        if (j.userData.rigJoint && LIMB.test(j.name)) {
          off = true;
          break;
        }
      const p = o.geometry.attributes.position,
        ranges = o.geometry.userData.sizeExclusions || [];
      for (let i = 0, k = 0; i < p.count; i++) {
        while (k < ranges.length && i >= ranges[k][1]) k++;
        const y = o.getVertexPosition(i, pt).applyMatrix4(o.matrixWorld).y;
        if (off || (k < ranges.length && i >= ranges[k][0])) looseTop = Math.max(looseTop, y);
        else crown = Math.max(crown, y);
      }
    }
  }
  const split = crown > b.min.y + 1e-6 && crown < b.max.y - 1e-6 && targetCrown < rest[4] - 1e-6,
    kx = (rest[3] - rest[0]) / (b.max.x - b.min.x),
    kz = (rest[5] - rest[2]) / (b.max.z - b.min.z),
    map = (k, dy) => {
      const m = new THREE.Matrix4().makeScale(kx, k, kz);
      m.setPosition(rest[0] - kx * b.min.x, dy, rest[2] - kz * b.min.z);
      return m;
    },
    lower =
      Number.isFinite(crown) && crown > b.min.y + 1e-6
        ? (targetCrown - rest[1]) / (crown - b.min.y)
        : (rest[4] - rest[1]) / (b.max.y - b.min.y),
    maps = [map(lower, rest[1] - lower * b.min.y)],
    // On a thinned Growlithe its ear and highest tuft can swap order. Register the tuft's
    // own tip separately, above its attachment, rather than stretching the entire dog.
    cap = !split && targetCrown < rest[4] - 1e-6 && looseTop > b.min.y + 1e-6,
    splitAt = cap
      ? looseTop - Math.min(0.15 * (b.max.y - b.min.y), 0.5 * (looseTop - b.min.y))
      : crown;
  if (split || cap) {
    const y = rest[1] + lower * (splitAt - b.min.y),
      upper = (rest[4] - y) / ((cap ? looseTop : b.max.y) - splitAt);
    maps.push(map(upper, y - upper * splitAt));
  }
  for (const o of meshes) {
    const geo = o.geometry,
      { position: p, normal: n, flow: d } = geo.attributes;
    const transforms = maps.map((fit) => {
        const m = o.matrixWorld.clone().invert().multiply(fit).multiply(o.matrixWorld);
        return {
          m,
          lin: new THREE.Matrix3().setFromMatrix4(m),
          nor: new THREE.Matrix3().getNormalMatrix(m),
        };
      }),
      high = split || cap ? new Uint8Array(p.count) : null,
      ranges = geo.userData.sizeExclusions || [];
    let loose = false;
    if (cap)
      for (let j = o.parent; j; j = j.parent)
        if (j.userData.rigJoint && LIMB.test(j.name)) {
          loose = true;
          break;
        }
    for (let i = 0, k = 0; i < p.count; i++) {
      while (k < ranges.length && i >= ranges[k][1]) k++;
      if (high)
        high[i] = +(
          (!cap || loose || (k < ranges.length && i >= ranges[k][0])) &&
          pt.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y > splitAt
        );
      const { m, lin, nor } = transforms[high?.[i] || 0];
      pt.fromBufferAttribute(p, i).applyMatrix4(m);
      p.setXYZ(i, pt.x, pt.y, pt.z);
      pt.fromBufferAttribute(n, i).applyMatrix3(nor).normalize();
      n.setXYZ(i, pt.x, pt.y, pt.z);
      pt.fromBufferAttribute(d, i).applyMatrix3(lin).normalize();
      d.setXYZ(i, pt.x, pt.y, pt.z);
    }
    for (const a of geo.morphAttributes.position || [])
      for (let i = 0; i < a.count; i++) {
        pt.fromBufferAttribute(a, i).applyMatrix3(transforms[high?.[i] || 0].lin);
        a.setXYZ(i, pt.x, pt.y, pt.z);
      }
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }
}
/**
 * Builds one model. `detail` below 1 thins its mesh; `like` is then the full-detail model, whose
 * scale, ground offset and userData the thinned one takes over, so that both stand and measure
 * the same.
 */
export function buildActor(kind, name, build, detail = 1, like = null) {
  const root = new Actor();
  root.name = name;
  const scale = new THREE.Group();
  scale.name = 'model';
  root.add(scale);
  const body = joint(scale, 'body');
  let result;
  quality = detail;
  try {
    result = build(body, detail) || {};
    if (kind === 'creature')
      body.traverse((j) => {
        if (crania.has(j)) facialLandmarks(j, name);
      });
  } finally {
    quality = 1;
  }
  const groups = [];
  root.traverse((p) => {
    if (pending.has(p)) groups.push(p);
  });
  const meshes = [];
  for (const p of groups) {
    meshes.push(bake(p, pending.get(p), kind === 'creature' ? name : null, result.gait || 'walk'));
    pending.delete(p);
  }
  if (like) {
    root.traverse((o) => {
      if (o.isMesh) delete o.userData.aside;
    });
    body.userData.rest = like.children[0].children[0].userData.rest.slice();
    if (kind === 'creature') {
      registerExtents(root, meshes, body.userData.rest, like);
      pigmentBody(root, meshes, body.userData.rest, name);
    }
    scale.scale.copy(like.children[0].scale);
    scale.position.copy(like.children[0].position);
    body.userData.lying = like.children[0].children[0].userData.lying.slice();
    root.userData = JSON.parse(JSON.stringify(like.userData));
    return coatActor(root, meshes, detail);
  }
  const box = new THREE.Box3().setFromObject(root, true),
    height = result.h || 1,
    s = height / Math.max(0.01, box.max.y - box.min.y);
  // The stature is the height of the body standing naturally, as a Sloppydex measures it: up to
  // the top of the head, ears, horn or crest, but without raised arms or claws, wings, tails,
  // or anything marked `aside`.
  let top = -Infinity;
  const pt = v();
  (function walk(o, out) {
    if (o.isMesh) {
      const pos = o.geometry.attributes.position,
        ranges = o.userData.aside || [];
      delete o.userData.aside;
      if (out) return;
      for (let i = 0, r = 0; i < pos.count; i++) {
        while (r < ranges.length && i >= ranges[r][1]) r++;
        if (r < ranges.length && i >= ranges[r][0]) continue;
        pt.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (pt.y > top) top = pt.y;
      }
      return;
    }
    const off = out || (o.userData.rigJoint && LIMB.test(o.name));
    for (const child of o.children) walk(child, off);
  })(root, false);
  if (Number.isFinite(result.top)) top = result.top;
  if (!Number.isFinite(top)) top = box.max.y;
  // The box of the rest pose in the body's own measure, and how high the body would lie once it
  // has fallen onto its side or onto its front (see FALL): the lower way is how it falls.
  body.userData.rest = [...box.min.toArray(), ...box.max.toArray()];
  if (kind === 'creature') pigmentBody(root, meshes, body.userData.rest, name);
  let radialSq = 0,
    side = 0,
    front = 0,
    sideTop = 0,
    frontTop = 0;
  const cs = Math.cos(FALL[0]),
    ss = Math.sin(FALL[0]),
    cf = Math.cos(FALL[1]),
    sf = Math.sin(FALL[1]);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position,
      // a winged body falls on its front with its wings laid out flat above it, so they do not
      // hold it off the floor (a bird's are folded against it and fall with it onto its side)
      wing = result.gait !== 'bird' && /^wing/.test(o.parent.name);
    for (let i = 0; i < pos.count; i++) {
      pt.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      radialSq = Math.max(radialSq, pt.x * pt.x + pt.z * pt.z);
      const a = pt.x * ss + pt.y * cs,
        b = pt.y * cf - pt.z * sf;
      side = Math.min(side, a);
      sideTop = Math.max(sideTop, a);
      if (!wing) {
        front = Math.min(front, b);
        // (its tail will trail along the floor, so it does not count toward how high it lies)
        if (o.parent.name !== 'tail') frontTop = Math.max(frontTop, b);
      }
    }
  });
  body.userData.lying = [sideTop - side, frontTop - front];
  scale.scale.setScalar(s);
  scale.position.y = -box.min.y * s;
  root.userData = {
    actor: true,
    kind,
    species: kind === 'creature' ? name : undefined,
    role: kind === 'person' ? name : undefined,
    height,
    stature:
      kind === 'creature'
        ? Math.min(height, Math.max(0, (top - box.min.y) * s))
        : Math.round(Math.min(height, Math.max(0, (top - box.min.y) * s)) * 1e4) / 1e4,
    // Copied verbatim to field detail levels; no measuring a different pose or coat.
    ...(kind === 'creature' ? { baseRadius: Math.sqrt(radialSq) * s } : {}),
    ...(result.tape ? { tape: result.tape } : {}),
    gait: result.gait || 'walk',
    // how a body without legs travels, where its gait does not say: 'roll', 'hop' or 'glide'
    way: result.way,
  };
  return coatActor(root, meshes, detail);
}
// Joints that do not count toward the stature.
const LIMB = /^(arm|wing|tail|cape)/;
/** How far a body turns when it falls: onto its side (about Z), onto its front (about X), and,
 * for a person, onto its back. */
export const FALL = [1.5, 1.45, 1.5];
export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
