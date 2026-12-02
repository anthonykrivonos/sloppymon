// A modeller's loft: join cross sections of unequal widths along a space curve. Each row is
// [x,y,z,halfWidth,halfDepth]. The outline is independent of the material. Rounded long bones,
// carved armour and the lapis serpent use different profiles, not stretched spheres.
import * as T from 'three';
import { TAU, lit } from './kit.js';
const norm = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((k) => k / n);
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const pow = (v, p) => Math.sign(v) * Math.abs(v) ** p;
// Average unit face normals: a long, narrow triangle must not flatten its shorter neighbour.
export function model(r, colour, P, I, C = [], o = {}) {
  const N = new Float32Array(P.length);
  for (let i = 0; i < I.length; i += 3) {
    const a = 3 * I[i],
      b = 3 * I[i + 1],
      c = 3 * I[i + 2],
      ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx],
      len = Math.hypot(...n);
    if (len < 1e-10) continue;
    for (const k of [a, b, c]) for (let j = 0; j < 3; j++) N[k + j] += n[j] / len;
  }
  for (let i = 0; i < N.length; i += 3) {
    const len = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= len;
    N[i + 1] /= len;
    N[i + 2] /= len;
  }
  r.put(o.m || 'matte', P, N, C.length ? C : colour, I, null, {
    ...o,
    stock: o.stock || colour.stock,
  });
}
export function loft(r, colour, rows, o = {}) {
  const sides = o.sides || 12,
    exponent = 2 / (o.square || 2),
    P = [],
    I = [],
    C = [];
  let oldRight = null;
  const desired = o.right || [1, 0, 0];
  for (let j = 0; j < rows.length; j++) {
    const q = rows[j],
      t = norm(diff(rows[Math.min(rows.length - 1, j + 1)], rows[Math.max(0, j - 1)])),
      ref =
        o.transport && oldRight
          ? oldRight
          : Math.abs(dot(desired, t)) > 0.965
            ? Math.abs(t[1]) < 0.85
              ? [0, 1, 0]
              : [0, 0, 1]
            : desired;
    let v = norm(cross(t, ref)),
      u = norm(cross(v, t));
    if (oldRight && dot(u, oldRight) < 0) {
      u = u.map((a) => -a);
      v = v.map((a) => -a);
    }
    oldRight = u;
    for (let k = 0; k < sides; k++) {
      const a = (TAU * k) / sides + (o.phase || 0),
        cs = Math.cos(a),
        sn = Math.sin(a),
        du = pow(cs, exponent) * Math.max(0.00015, q[3]),
        dv = pow(sn, exponent) * Math.max(0.00015, q[4] ?? q[3]);
      for (let d = 0; d < 3; d++) P.push(q[d] + du * u[d] + dv * v[d]);
      if (o.tint)
        C.push(
          ...o.tint(
            j / (rows.length - 1),
            cs,
            sn,
            q,
            norm([u[0] * du + v[0] * dv, u[1] * du + v[1] * dv, u[2] * du + v[2] * dv]),
          ),
        );
      if (j) {
        const prev = (j - 1) * sides + k,
          n = (k + 1) % sides,
          next = (j - 1) * sides + n;
        I.push(prev, next, next + sides, prev, next + sides, prev + sides);
      }
    }
  }
  // Separate end faces keep the jaw, elbow or claw tip from collapsing into a rounded blob.
  for (const end of [0, 1]) {
    const j = end ? rows.length - 1 : 0,
      start = P.length / 3,
      orig = j * sides;
    for (let k = 0; k < sides; k++) {
      const off = (orig + k) * 3;
      P.push(P[off], P[off + 1], P[off + 2]);
      if (o.tint) C.push(C[off], C[off + 1], C[off + 2]);
    }
    for (let k = 1; k < sides - 1; k++)
      end ? I.push(start, start + k, start + k + 1) : I.push(start, start + k + 1, start + k);
  }
  model(r, colour, P, I, C, o);
}
// Bone shaft: winged, cancellous ends articulate at the joint; a narrower cortical shaft bows
// under load. 'flat' is a width/depth ratio; an ulna and a scapula need very different sections.
export function bone(r, colour, a, b, rad, o = {}) {
  const bow = o.bow || [0, 0, 0],
    flat = o.flat || 0.85,
    tip = o.tip ?? 0.91;
  const rows = [
    [0, 0.55],
    [0.045, 1.21],
    [0.14, 1.0],
    [0.28, 0.61],
    [0.61, 0.56],
    [0.83, 0.78],
    [0.93, 1.08],
    [1, 0.66],
  ].map(([t, s]) => {
    const p = lerp(a, b, t);
    for (let j = 0; j < 3; j++) p[j] += bow[j] * Math.sin(Math.PI * t);
    const w = rad * s * (1 + t * (tip - 1));
    return [...p, w, w * flat];
  });
  loft(r, colour, rows, {
    sides: o.sides || 8,
    right: o.right || [0, 0, 1],
    square: 2.3,
    transport: true,
    tint: (t, c, s) =>
      lit(colour, 0.82 + 0.15 * Math.sin(Math.PI * t) + 0.035 * Math.cos(c * 4 + t * 5)),
    ...o,
  });
}
// A plate seen in side elevation. Holes are truly open (eye and nasal sockets, for example),
// the edges bevel towards them. u is forward (+z), v is up. There is no black painted hole.
export function pierced(r, colour, x, y, z, outline, holes = [], o = {}) {
  const make = (pts, hole) => {
    const path = hole ? new T.Path() : new T.Shape();
    path.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) path.lineTo(...pts[i]);
    path.closePath();
    return path;
  };
  const shape = make(outline, false);
  for (const loop of holes) shape.holes.push(make(loop, true));
  const depth = o.depth ?? 0.027,
    edge = o.edge ?? 0.012,
    geo = new T.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: edge,
      bevelThickness: edge,
      curveSegments: 4,
    });
  geo.translate(0, 0, -depth / 2);
  if (o.relief) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - o.relief(p.getX(i), p.getY(i)));
    geo.computeVertexNormals();
  }
  r.geo(colour, geo, x, y, z, { ry: -Math.PI / 2, stock: colour.stock, ...o });
  geo.dispose();
}
export const ellipse = (u, v, rx, ry, n = 12, slant = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * TAU) / n;
    return [u + rx * Math.cos(a) + slant * Math.sin(a), v + ry * Math.sin(a)];
  });
