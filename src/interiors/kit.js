// The room builder. A room is drawn into a handful of layers, each one mesh and one draw call:
//   matte  painted, soft surfaces (walls, floors, wood, cloth)      gloss  enamel, plastic, metal
//   glow   unlit colour: screens, lamps, and the dark void around the set
//   glass  see-through panes and water                              shade  soft contact shadows
//   halo   additive light: lamp halos and pools of light on floor and wall
// The two solid layers are fused. Each part supplies its substrate, grain and emission; the
// shared room shader supplies the physical response to the lights in the scene.
import * as T from 'three';
import { roomMaterial } from '../render/surfaces.js';
import { stockOf } from './stock.js';
import { contactPaint } from './contact.js';
import { roomShadow } from './shadow.js';
import { windowGlow } from './prospect.js';
import { appendFire, bindFire, fireMaterial } from './plume.js';

export const PI = Math.PI,
  TAU = Math.PI * 2;
const tones = new Map();
/** Linear [r, g, b] of a CSS colour. An array is taken as linear already. */
export function tone(c) {
  if (typeof c !== 'string') return c;
  let v = tones.get(c);
  if (!v) {
    const k = new T.Color(c);
    tones.set(c, (v = [k.r, k.g, k.b]));
  }
  return v;
}
/** A colour between a and b. */
export function mix(a, b, t) {
  const p = tone(a),
    q = tone(b);
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
}
/** A colour made brighter (k > 1) or darker (k < 1). */
export function lit(c, k) {
  const p = tone(c);
  const rgb = [p[0] * k, p[1] * k, p[2] * k];
  if (p.stock) rgb.stock = p.stock;
  return rgb;
}
/** A colour with opacity, for the glass and shade layers. */
export function sheer(c, a) {
  const p = tone(c);
  const rgba = [p[0], p[1], p[2], a];
  if (p.stock) rgba.stock = p.stock;
  return rgba;
}
/** A repeatable random stream. */
export function dice(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

// ---- outlines: closed loops of [x, z, nx, nz] or, at a corner, [x, z, nxIn, nzIn, nxOut, nzOut]
/** A rectangle with rounded corners, centred on cx, cz. */
export function roundRect(w, d, r = 0.1, seg = 3, cx = 0, cz = 0) {
  if (r <= 0)
    return corners([
      cx - w / 2,
      cz - d / 2,
      cx + w / 2,
      cz - d / 2,
      cx + w / 2,
      cz + d / 2,
      cx - w / 2,
      cz + d / 2,
    ]);
  r = Math.max(1e-3, Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4));
  const out = [];
  for (let q = 0; q < 4; q++) {
    const ox = cx + (q === 0 || q === 3 ? w / 2 - r : r - w / 2),
      oz = cz + (q < 2 ? d / 2 - r : r - d / 2);
    for (let i = 0; i <= seg; i++) {
      const a = (q + i / seg) * (PI / 2),
        c = Math.cos(a),
        s = Math.sin(a);
      out.push([ox + c * r, oz + s * r, c, s]);
    }
  }
  return out;
}
/** A circle or ellipse. */
export function ring(rx, seg = 24, cx = 0, cz = 0, rz = rx) {
  const out = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU,
      c = Math.cos(a),
      s = Math.sin(a),
      l = Math.hypot(c / rx, s / rz);
    out.push([cx + c * rx, cz + s * rz, c / rx / l, s / rz / l]);
  }
  return out;
}
/**
 * A polygon from a flat list of x, z pairs. radii rounds the corners: one number for all, or
 * a list with one per corner; 0 leaves a hard corner.
 */
export function outline(flat, radii = 0, seg = 4) {
  const n = flat.length / 2,
    P = (i) => {
      const k = ((i % n) + n) % n;
      return [flat[k * 2], flat[k * 2 + 1]];
    },
    out = [];
  let area = 0;
  for (let i = 0; i < n; i++) {
    const p = P(i),
      q = P(i + 1);
    area += p[0] * q[1] - q[0] * p[1];
  }
  const sign = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const a = P(i - 1),
      b = P(i),
      c = P(i + 1),
      l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1,
      d1 = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1],
      d2 = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2],
      n1 = [sign * d1[1], -sign * d1[0]],
      n2 = [sign * d2[1], -sign * d2[0]],
      turn = Math.atan2(n1[0] * n2[1] - n1[1] * n2[0], n1[0] * n2[0] + n1[1] * n2[1]),
      phi = Math.abs(turn);
    let r = Array.isArray(radii) ? radii[i] || 0 : radii;
    if (r <= 0 || phi < 0.05) {
      out.push([b[0], b[1], n1[0], n1[1], n2[0], n2[1]]);
      continue;
    }
    const t = Math.min(r * Math.tan(phi / 2), l1 * 0.49, l2 * 0.49),
      k = (d1[0] * d2[1] - d1[1] * d2[0]) * sign > 0 ? -1 : 1; // -1 on an outer corner
    r = t / Math.tan(phi / 2);
    const cx = b[0] - d1[0] * t + n1[0] * k * r,
      cz = b[1] - d1[1] * t + n1[1] * k * r;
    for (let j = 0; j <= seg; j++) {
      const w = (turn * j) / seg,
        nx = n1[0] * Math.cos(w) - n1[1] * Math.sin(w),
        nz = n1[0] * Math.sin(w) + n1[1] * Math.cos(w);
      out.push([cx - k * r * nx, cz - k * r * nz, nx, nz]);
    }
  }
  return out;
}
/** A polygon with a hard corner at every point. */
export function corners(flat) {
  return outline(flat, 0);
}
/** Points of a circle sector as [u, v] pairs, for flat shapes. */
export function arc(cx, cy, r, a0 = 0, a1 = TAU, seg = 24, ry = r) {
  const out = [],
    full = Math.abs(a1 - a0) >= TAU - 1e-6,
    n = full ? seg : seg + 1;
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / seg;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]);
  }
  return out;
}
/** Points of a rounded rectangle as [u, v] pairs, for flat shapes. */
export function pill(cx, cy, w, h, r = 0.1, seg = 4) {
  return roundRect(w, h, r, seg, cx, cy).map((p) => [p[0], p[1]]);
}

const _m = new T.Matrix4(),
  _t = new T.Matrix4(),
  _q = new T.Quaternion(),
  _e = new T.Euler(),
  _v = new T.Vector3(),
  _s = new T.Vector3(),
  _n3 = new T.Matrix3(),
  _up = new T.Vector3(0, 1, 0);
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
const linearStock = new Set(['board', 'endgrain', 'bark', 'brushed', 'brass']);
const longest = (w, h, d) => (w >= h && w >= d ? X : h >= d ? Y : Z);
const orient = (col, o, axis) =>
  !o.flow && linearStock.has(o.stock || col.stock) ? { ...o, flow: axis } : o;
const alphaLayers = new Set(['glass', 'shade', 'aglow']);
const paints = {};
// Three does not clone shader callbacks. Variants differ only in standard material inputs;
// the shader, lights, environment and grade are the renderer's, not a second implementation.
function physicalVariant(name) {
  const base = roomMaterial(),
    m = base.clone();
  m.onBeforeCompile = base.onBeforeCompile;
  m.customProgramCacheKey = base.customProgramCacheKey;
  m.onBeforeRender = base.onBeforeRender;
  m.defaultAttributeValues = base.defaultAttributeValues;
  m.name = base.name + ' · ' + name;
  return m;
}
export function glazing() {
  if (!paints.glass) {
    const m = physicalVariant('panes');
    m.transparent = m.forceSinglePass = true;
    m.depthWrite = false;
    paints.glass = m;
  }
  return paints.glass;
}
function paint(kind) {
  if (paints[kind]) return paints[kind];
  const lay =
    kind === 'glow'
      ? new T.MeshBasicMaterial({ vertexColors: true, fog: false })
      : kind === 'glass'
        ? glazing()
        : kind === 'shade'
          ? new T.MeshBasicMaterial({
              vertexColors: true,
              transparent: true,
              depthWrite: false,
              fog: false,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
            })
          : kind === 'halo'
            ? new T.MeshBasicMaterial({
                vertexColors: true,
                transparent: true,
                depthWrite: false,
                fog: false,
                blending: T.AdditiveBlending,
                side: T.DoubleSide,
              })
            : roomMaterial();
  return (paints[kind] = lay);
}
const order = { matte: 0, gloss: 0, glow: 0, glass: 3, shade: 1, halo: 4 };

// Room construction is synchronous. Capture its architectural brief once, including a
// deterministic address for shared prototypes (a Center must not depend on entry order).
let buildingBrief = null;
export function atAddress(brief, fn) {
  const prev = buildingBrief;
  buildingBrief = brief;
  try {
    return fn();
  } finally {
    buildingBrief = prev;
  }
}
export class Room {
  constructor() {
    this.address = buildingBrief;
    this.layers = new Map();
    this.m = new T.Matrix4();
    this.stack = [];
    this.solids = [];
    this.ticks = [];
    this.cast = [];
    this.spots = [];
    this.warps = [];
    this.triangles = 0;
  }
  layer(kind) {
    let l = this.layers.get(kind);
    if (!l) {
      const base = kind.split(':')[0];
      this.layers.set(
        kind,
        (l = {
          kind,
          base,
          p: [],
          n: [],
          c: [],
          i: [],
          surf: [],
          flow: [],
          glow: [],
          alpha: alphaLayers.has(base),
          outlook: base === 'glow' || base === 'aglow' ? [] : null,
          hasView: false,
        }),
      );
    }
    return l;
  }
  /** A layer of its own, with a private copy of the material, that a tick can animate. */
  own(kind) {
    const l = this.layer(kind);
    if (!l.material) l.material = paint(l.base).clone();
    return l.material;
  }
  /** Run fn with everything it draws and blocks moved to x, y, z, turned by ry and scaled by s. */
  at(x, y, z, ry, fn, s = 1) {
    this.stack.push(this.m.clone());
    this.m.multiply(_m.makeRotationY(ry || 0).setPosition(x, y, z));
    if (s !== 1) this.m.scale(_s.set(s, s, s));
    try {
      fn(this);
    } finally {
      this.m = this.stack.pop();
    }
    return this;
  }
  /** A box on the floor that the player cannot walk through: centre x, z and size w, d. */
  solid(x, z, w, d, blocksTalk = false) {
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      _v.set(x + (sx * w) / 2, 0, z + (sz * d) / 2).applyMatrix4(this.m);
      x0 = Math.min(x0, _v.x);
      x1 = Math.max(x1, _v.x);
      z0 = Math.min(z0, _v.z);
      z1 = Math.max(z1, _v.z);
    }
    const r = (v) => Math.round(v * 1000) / 1000;
    this.solids.push({
      x: r((x0 + x1) / 2),
      z: r((z0 + z1) / 2),
      w: r(x1 - x0),
      d: r(z1 - z0),
      ...(blocksTalk && { blocksTalk: true }),
    });
    return this;
  }
  // A place in the room, through whatever at() is in force: [x, z, turn].
  spotAt(x, z, rot = 0) {
    _v.set(x, 0, z).applyMatrix4(this.m);
    const e = this.m.elements,
      r = (v) => Math.round(v * 1000) / 1000;
    return [r(_v.x), r(_v.z), r(rot + Math.atan2(e[8], e[10]))];
  }
  /**
   * Someone else in the room. who: a trainer role ('lass', 'sailor' …) or, with a capital, a
   * species ('Chansey'). They face south unless turned; text is what they say, or what looking
   * at the Pokémon tells.
   */
  company(name, who, x, z, rot, text, castSlot) {
    const [px, pz, turn] = this.spotAt(x, z, rot || 0),
      kind = /^[A-Z]/.test(who) ? { species: who } : { role: who };
    this.cast.push({ name, ...kind, x: px, z: pz, rot: turn, text, ...(castSlot ? { castSlot } : {}) });
    return this;
  }
  /**
   * A trainer who fights: an entry of src/interiors/trainers.js. Talking to them starts the
   * fight; they say its `text` before it and its `after` once it is won.
   */
  fighter(t, x, z, rot) {
    const [px, pz, turn] = this.spotAt(x, z, rot || 0);
    this.cast.push({
      name: t.name,
      role: t.role,
      x: px,
      z: pz,
      rot: turn,
      text: t.text,
      after: t.after,
      id: t.id,
      team: t.team,
      ...(t.gift && { gift: { ...t.gift } }),
    });
    return this;
  }
  /**
   * Something to read or use. prompt: what the player is offered ('Read the notice board');
   * name and text: what is then shown. o: reach in metres, h height of the marker, action.
   */
  use(prompt, x, z, name, text, o = {}) {
    const [px, pz] = this.spotAt(x, z);
    this.spots.push({ prompt, x: px, z: pz, name, text, ...o });
    return this;
  }
  /**
   * A stair or a lift: using it carries the player to another floor of the building and sets
   * them down there at arrive [x, z]. o: reach, h (height of the marker).
   */
  stairs(prompt, x, z, floor, arrive, o = {}) {
    const [px, pz] = this.spotAt(x, z);
    this.spots.push({
      prompt,
      x: px,
      z: pz,
      action: 'floor',
      floor,
      arrive: { x: arrive[0], z: arrive[1] },
      reach: 1.5,
      // what a game that knows no floors would show instead
      name: 'Stairs',
      text: 'The way to another floor of the building.',
      ...o,
    });
    return this;
  }
  /** A pair of warp pads: stepping on one carries the player to the other. */
  warp(ax, az, bx, bz, r) {
    const [x0, z0] = this.spotAt(ax, az),
      [x1, z1] = this.spotAt(bx, bz);
    this.warps.push(
      { x: x0, z: z0, to: { x: x1, z: z1 }, r },
      { x: x1, z: z1, to: { x: x0, z: z0 }, r },
    );
    return this;
  }
  /** Called every frame the room is on screen, with the time in seconds. */
  tick(fn) {
    this.ticks.push(fn);
  }
  // Append vertices. P positions, N normals, C one colour or a flat list per vertex, I triangles.
  // L places the part. Each triangle is wound to agree with its normals, whatever L mirrors.
  put(kind, P, N, C, I, L, o = {}) {
    const l = this.layer(!kind || kind === 'gloss' ? 'matte' : kind),
      material = stockOf(o.sourceLayer || kind, o.stock ?? C.stock),
      [id, size, finish, solid] = material.surf,
      [dx, dy, dz] = o.flow || material.flow,
      emission = o.emission ?? material.glow,
      m = L ? _t.multiplyMatrices(this.m, L) : this.m,
      e = m.elements,
      ne = _n3.getNormalMatrix(m).elements,
      base = l.p.length / 3,
      nv = P.length / 3,
      p = l.p,
      n = l.n,
      c = l.c;
    // A lay is a vector, not a point or a normal. Use the linear part of the complete
    // transform (including a grain on a tilted leg inside a rotated piece of furniture).
    const fx = e[0] * dx + e[4] * dy + e[8] * dz,
      fy = e[1] * dx + e[5] * dy + e[9] * dz,
      fz = e[2] * dx + e[6] * dy + e[10] * dz,
      fl = Math.hypot(fx, fy, fz) || 1,
      feature = o.feature ?? size;
    if (o.fire || l.fUV) appendFire(l, nv, base, e, o.fire);
    if (l.outlook) {
      const view = o.view || 0;
      l.hasView ||= view > 0;
      for (let k = 0; k < nv; k++) l.outlook.push(view);
    }
    for (let k = 0; k < nv; k++) {
      l.surf.push(id, feature, finish, solid);
      if (o.tangents) {
        const v = o.tangents[Math.floor(k / o.ringVertices)];
        _v.copy(v).transformDirection(m);
        l.flow.push(_v.x, _v.y, _v.z);
      } else l.flow.push(fx / fl, fy / fl, fz / fl);
      l.glow.push(emission);
      const x = P[k * 3],
        y = P[k * 3 + 1],
        z = P[k * 3 + 2],
        nx = N[k * 3],
        ny = N[k * 3 + 1],
        nz = N[k * 3 + 2];
      p.push(
        e[0] * x + e[4] * y + e[8] * z + e[12],
        e[1] * x + e[5] * y + e[9] * z + e[13],
        e[2] * x + e[6] * y + e[10] * z + e[14],
      );
      const ax = ne[0] * nx + ne[3] * ny + ne[6] * nz,
        ay = ne[1] * nx + ne[4] * ny + ne[7] * nz,
        az = ne[2] * nx + ne[5] * ny + ne[8] * nz,
        len = Math.hypot(ax, ay, az) || 1;
      n.push(ax / len, ay / len, az / len);
    }
    if (typeof C === 'string') C = tone(C);
    if (C.length <= 4 && nv > 1) {
      const a = C.length > 3 ? C[3] : 1;
      for (let k = 0; k < nv; k++) l.alpha ? c.push(C[0], C[1], C[2], a) : c.push(C[0], C[1], C[2]);
    } else {
      const cs = C.length / nv;
      for (let k = 0; k < nv; k++) {
        c.push(C[k * cs], C[k * cs + 1], C[k * cs + 2]);
        if (l.alpha) c.push(cs > 3 ? C[k * cs + 3] : 1);
      }
    }
    // One visible opaque batch and one depth draw. Keep the cutaway ceiling and thin floor
    // inlays in the colour pass, not between the overhead key and the furniture. Never cull
    // individual triangles of a curved prop by size: that would punch holes in its shadow.
    const opaque = l.base === 'matte' || l.base === 'gloss';
    let receiver = o.castShadow === false;
    if (opaque && !receiver) {
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity;
      for (let j = base * 3; j < p.length; j += 3) {
        x0 = Math.min(x0, p[j]);
        x1 = Math.max(x1, p[j]);
        y0 = Math.min(y0, p[j + 1]);
        y1 = Math.max(y1, p[j + 1]);
        z0 = Math.min(z0, p[j + 2]);
        z1 = Math.max(z1, p[j + 2]);
      }
      // A screw, fleck or petal smaller than one indoor depth texel cannot cover a stable
      // sample. It stays fully detailed in the picture and in the ambient visibility map.
      receiver = (y1 < 0.095 && y1 - y0 < 0.003) || Math.max(x1 - x0, y1 - y0, z1 - z0) < 0.04;
    }
    const idx = o.indices || (opaque && receiver ? (l.receivers ??= []) : l.i);
    for (let k = 0; k < I.length; k += 3) {
      const a = (base + I[k]) * 3;
      let b = (base + I[k + 1]) * 3,
        d = (base + I[k + 2]) * 3;
      const ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2],
        vx = p[d] - p[a],
        vy = p[d + 1] - p[a + 1],
        vz = p[d + 2] - p[a + 2],
        gx = uy * vz - uz * vy,
        gy = uz * vx - ux * vz,
        gz = ux * vy - uy * vx;
      if (gx * gx + gy * gy + gz * gz < 1e-14) continue;
      if (
        gx * (n[a] + n[b] + n[d]) +
          gy * (n[a + 1] + n[b + 1] + n[d + 1]) +
          gz * (n[a + 2] + n[b + 2] + n[d + 2]) <
        0
      ) {
        const s = b;
        b = d;
        d = s;
      }
      idx.push(a / 3, b / 3, d / 3);
    }
    return this;
  }
  /** Any three.js geometry, with its own normals. */
  geo(col, g, x = 0, y = 0, z = 0, o = {}) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position.array,
      N = g.attributes.normal.array,
      I = g.index ? g.index.array : Array.from({ length: P.length / 3 }, (_, i) => i);
    return this.put(o.m, P, N, col, I, place(x, y, z, o), o);
  }
  /** A soft-edged box standing on y, centred on x and z. o: r edge, ry rx rz turn, m layer. */
  box(col, x, y, z, w, h, d, o = {}) {
    o = orient(col, o, longest(w, h, d));
    const r = Math.min(o.r ?? 0.025, w * 0.49, h * 0.49, d * 0.49),
      hx = w / 2,
      hy = h / 2,
      hz = d / 2,
      half = [hx, hy, hz],
      P = [],
      N = [],
      I = [];
    if (r < 0.004) {
      for (let a = 0; a < 3; a++)
        for (const s of [-1, 1]) {
          const b = (a + 1) % 3,
            c = (a + 2) % 3,
            v = P.length / 3;
          for (const [sb, sc] of quadSigns) {
            const q = [0, 0, 0];
            q[a] = s * half[a];
            q[b] = sb * half[b];
            q[c] = sc * half[c];
            P.push(q[0], q[1], q[2]);
            N.push(a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0);
          }
          I.push(v, v + 1, v + 2, v, v + 2, v + 3);
        }
      return this.put(o.m, P, N, col, I, place(x, y + hy, z, o), o);
    }
    // 24 corners: each face keeps its own flat normal, pulled in by r along the face.
    const id = (a, s, sb, sc) => a * 8 + (s > 0 ? 4 : 0) + (sb > 0 ? 2 : 0) + (sc > 0 ? 1 : 0);
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1])
        for (const sb of [-1, 1])
          for (const sc of [-1, 1]) {
            const b = (a + 1) % 3,
              c = (a + 2) % 3,
              q = [0, 0, 0];
            q[a] = s * half[a];
            q[b] = sb * (half[b] - r);
            q[c] = sc * (half[c] - r);
            P.push(q[0], q[1], q[2]);
            N.push(a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0);
          }
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        const v = (sb, sc) => id(a, s, sb, sc);
        I.push(v(-1, -1), v(1, -1), v(1, 1), v(-1, -1), v(1, 1), v(-1, 1));
      }
    // 12 edges: a strip between two faces, whose normals blend across it.
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3; // faces a and b meet along axis c
      for (const sa of [-1, 1])
        for (const sb of [-1, 1]) {
          // on face a: its b-sign is sb, its c-sign runs; on face b: (c, a) are its in-face axes
          const a0 = id(a, sa, sb, -1),
            a1 = id(a, sa, sb, 1),
            b0 = id(b, sb, -1, sa),
            b1 = id(b, sb, 1, sa);
          I.push(a0, a1, b1, a0, b1, b0);
        }
    }
    // 8 corners: one triangle between three faces.
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) I.push(id(0, sx, sy, sz), id(1, sy, sz, sx), id(2, sz, sx, sy));
    return this.put(o.m, P, N, col, I, place(x, y + hy, z, o), o);
  }
  /**
   * A shape turned around the vertical axis. profile: [radius, height, flag] from the bottom up;
   * flag 's' rounds the point, 'b' makes the stretch that starts there a soft bevel.
   * o: seg, a0 a1 (a part of the turn), ry rx rz sx sy sz, m layer.
   */
  lathe(col, x, y, z, profile, o = {}) {
    const seg = o.seg || 20,
      a0 = o.a0 ?? 0,
      a1 = o.a1 ?? TAU,
      np = profile.length,
      sn = [],
      P = [],
      N = [],
      I = [];
    for (let k = 0; k < np - 1; k++) {
      const dr = profile[k + 1][0] - profile[k][0],
        dy = profile[k + 1][1] - profile[k][1],
        l = Math.hypot(dr, dy) || 1;
      sn.push([dy / l, -dr / l]);
    }
    const avg = (a, b) => {
      const r = a[0] + b[0],
        u = a[1] + b[1],
        l = Math.hypot(r, u) || 1;
      return [r / l, u / l];
    };
    for (let k = 0; k < np - 1; k++) {
      const p0 = profile[k],
        p1 = profile[k + 1];
      if (Math.abs(p0[0]) < 1e-6 && Math.abs(p1[0]) < 1e-6) continue;
      let n0, n1;
      if (p0[2] === 'b') {
        n0 = sn[k - 1] || sn[k];
        n1 = sn[k + 1] || sn[k];
      } else {
        n0 = p0[2] === 's' && k > 0 ? avg(sn[k - 1], sn[k]) : sn[k];
        n1 = p1[2] === 's' && k + 1 < np - 1 ? avg(sn[k], sn[k + 1]) : sn[k];
      }
      const v = P.length / 3;
      for (let i = 0; i <= seg; i++) {
        const a = a0 + ((a1 - a0) * i) / seg,
          c = Math.cos(a),
          s = Math.sin(a);
        P.push(p0[0] * c, p0[1], p0[0] * s, p1[0] * c, p1[1], p1[0] * s);
        N.push(n0[0] * c, n0[1], n0[0] * s, n1[0] * c, n1[1], n1[0] * s);
      }
      for (let i = 0; i < seg; i++) {
        const q = v + i * 2;
        I.push(q, q + 1, q + 3, q, q + 3, q + 2);
      }
    }
    return this.put(o.m, P, N, col, I, place(x, y, z, o), o);
  }
  /** An upright cylinder standing on y. o: rt top radius, b bevel, seg. */
  cyl(col, x, y, z, r, h, o = {}) {
    o = orient(col, o, Y);
    const rt = o.rt ?? r,
      b = Math.min(o.b ?? 0.02, h * 0.45, Math.max(r, rt) * 0.45);
    const prof =
      b > 0.003
        ? [
            [0, 0],
            [Math.max(0, r - b), 0, 'b'],
            [r, b],
            [rt, h - b, 'b'],
            [Math.max(0, rt - b), h],
            [0, h],
          ]
        : [
            [0, 0],
            [r, 0],
            [rt, h],
            [0, h],
          ];
    return this.lathe(col, x, y, z, prof, { seg: 16, ...o });
  }
  /** A ball or ellipsoid centred on x, y, z. */
  ball(col, x, y, z, rx, ry = rx, rz = rx, o = {}) {
    const rings = o.rings || 8,
      prof = [];
    for (let i = 0; i <= rings; i++) {
      const a = -PI / 2 + (PI * i) / rings;
      prof.push([Math.cos(a), Math.sin(a), 's']);
    }
    prof[0][0] = prof[rings][0] = 0;
    return this.lathe(col, x, y, z, prof, { seg: 14, ...o, sx: rx, sy: ry, sz: rz });
  }
  /** A straight round bar from point a to point b. */
  rod(col, a, b, r, o = {}) {
    o = orient(col, o, Y);
    const dir = _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      len = dir.length();
    _q.setFromUnitVectors(_up, dir.normalize());
    const L = new T.Matrix4().compose(new T.Vector3(a[0], a[1], a[2]), _q, _s.set(1, 1, 1)),
      rt = o.rt ?? r,
      P = [],
      N = [],
      I = [],
      seg = o.seg || 8;
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      P.push(r * c, 0, r * s, rt * c, len, rt * s);
      N.push(c, 0, s, c, 0, s);
    }
    for (let i = 0; i < seg; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    if (o.cap !== false) {
      const v = P.length / 3;
      for (let i = 0; i < seg; i++) {
        const t = (i / seg) * TAU;
        P.push(rt * Math.cos(t), len, rt * Math.sin(t));
        N.push(0, 1, 0);
      }
      for (let i = 1; i < seg - 1; i++) I.push(v, v + i, v + i + 1);
    }
    return this.put(o.m, P, N, col, I, L, o);
  }
  /** A round pipe through points [x, y, z], bent smoothly. */
  pipe(col, pts, r, o = {}) {
    const curve = new T.CatmullRomCurve3(
        pts.map((p) => new T.Vector3(p[0], p[1], p[2])),
        false,
        'catmullrom',
        o.tension ?? 0.5,
      ),
      g = new T.TubeGeometry(curve, o.steps || pts.length * 6, r, o.seg || 8, false);
    const along = !o.flow && stockOf(o.m, o.stock || col.stock).flow.some((v) => v !== 0);
    this.geo(
      col,
      g,
      0,
      0,
      0,
      along ? { ...o, tangents: g.tangents, ringVertices: (o.seg || 8) + 1 } : o,
    );
    g.dispose();
    return this;
  }
  /**
   * An upright slab with the given outline: counters, table tops, cushions, rugs.
   * o: r bevel of the top edge, bottom (also close and bevel the underside), concave, m layer.
   */
  prism(col, outline, y, h, o = {}) {
    const n = outline.length,
      r = Math.min(o.r ?? 0.025, h * (o.bottom ? 0.45 : 0.9)),
      P = [],
      N = [],
      I = [],
      inset = [];
    for (const p of outline) {
      if (p.length < 6) inset.push([p[0] - p[2] * r, p[1] - p[3] * r]);
      else {
        const mx = p[2] + p[4],
          mz = p[3] + p[5],
          l = Math.hypot(mx, mz) || 1,
          k = r / Math.max(0.3, (mx / l) * p[2] + (mz / l) * p[3]);
        inset.push([p[0] - (mx / l) * k, p[1] - (mz / l) * k]);
      }
    }
    const yb = o.bottom ? y + r : y,
      yt = y + h - r;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        a = outline[i],
        b = outline[j],
        ax = a.length < 6 ? a[2] : a[4],
        az = a.length < 6 ? a[3] : a[5],
        bx = b[2],
        bz = b[3],
        v = P.length / 3;
      P.push(a[0], yb, a[1], b[0], yb, b[1], b[0], yt, b[1], a[0], yt, a[1]);
      N.push(ax, 0, az, bx, 0, bz, bx, 0, bz, ax, 0, az);
      I.push(v, v + 1, v + 2, v, v + 2, v + 3);
      if (r > 0.003) {
        const w = P.length / 3;
        P.push(
          a[0],
          yt,
          a[1],
          b[0],
          yt,
          b[1],
          inset[j][0],
          y + h,
          inset[j][1],
          inset[i][0],
          y + h,
          inset[i][1],
        );
        N.push(ax, 0, az, bx, 0, bz, 0, 1, 0, 0, 1, 0);
        I.push(w, w + 1, w + 2, w, w + 2, w + 3);
        if (o.bottom) {
          const u = P.length / 3;
          P.push(
            a[0],
            yb,
            a[1],
            b[0],
            yb,
            b[1],
            inset[j][0],
            y,
            inset[j][1],
            inset[i][0],
            y,
            inset[i][1],
          );
          N.push(ax, 0, az, bx, 0, bz, 0, -1, 0, 0, -1, 0);
          I.push(u, u + 1, u + 2, u, u + 2, u + 3);
        }
      }
    }
    const cap = r > 0.003 ? inset : outline.map((p) => [p[0], p[1]]),
      tris = o.concave
        ? T.ShapeUtils.triangulateShape(
            cap.map((p) => new T.Vector2(p[0], p[1])),
            [],
          ).flat()
        : null;
    for (const [yy, ny] of o.bottom
      ? [
          [y + h, 1],
          [y, -1],
        ]
      : [[y + h, 1]]) {
      const v = P.length / 3;
      for (const p of cap) {
        P.push(p[0], yy, p[1]);
        N.push(0, ny, 0);
      }
      if (tris) for (const t of tris) I.push(v + t);
      else for (let i = 1; i < n - 1; i++) I.push(v, v + i, v + i + 1);
    }
    return this.put(o.m, P, N, col, I, o.ry || o.rx || o.rz ? place(0, 0, 0, o) : null, o);
  }
  /** A rounded slab standing on y, centred on x and z. o: cr corner radius, r top bevel, seg. */
  slab(col, x, y, z, w, h, d, o = {}) {
    o = orient(col, o, longest(w, h, d));
    const cr = o.cr ?? Math.min(w, d) * 0.18,
      out = roundRect(w, d, cr, o.seg || 3);
    if (!o.ry) {
      for (const p of out) {
        p[0] += x;
        p[1] += z;
      }
      return this.prism(col, out, y, h, o);
    }
    return this.at(x, 0, z, o.ry, () => this.prism(col, out, y, h, { ...o, ry: 0 }));
  }
  /** A round slab standing on y: stools, pads, plinths. */
  puck(col, x, y, z, r, h, o = {}) {
    return this.prism(col, ring(r, o.seg || 24, x, z, o.rz ?? r), y, h, o);
  }
  // A flat shape. pts: [u, v] pairs; map(u, v) gives the point in the room; n its normal.
  flat(col, pts, map, n, o = {}) {
    const P = [],
      N = [],
      I = [];
    for (const p of pts) {
      const q = map(p[0], p[1]);
      P.push(q[0], q[1], q[2]);
      N.push(n[0], n[1], n[2]);
    }
    if (o.concave)
      I.push(
        ...T.ShapeUtils.triangulateShape(
          pts.map((p) => new T.Vector2(p[0], p[1])),
          [],
        ).flat(),
      );
    else for (let i = 1; i < pts.length - 1; i++) I.push(0, i, i + 1);
    let C = col;
    if (o.cols) {
      C = [];
      for (const k of o.cols) {
        const t = tone(k);
        C.push(t[0], t[1], t[2], t.length > 3 ? t[3] : 1);
      }
    }
    return this.put(o.m, P, N, C, I, null, o.cols ? { ...o, stock: o.stock ?? col.stock } : o);
  }
  /** A flat shape lying at height y; pts are [x, z]. */
  floor(col, pts, y, o) {
    return this.flat(col, pts, (u, v) => [u, y, v], [0, 1, 0], o);
  }
  /** A flat shape on a wall that faces south (towards the camera) at depth z; pts are [x, y]. */
  wall(col, pts, z, o) {
    return this.flat(col, pts, (u, v) => [u, v, z], [0, 0, 1], o);
  }
  /** A flat shape on a side wall at x, facing dir (+1 east, -1 west); pts are [z, y]. */
  side(col, pts, x, dir, o) {
    return this.flat(col, pts, (u, v) => [x, v, u], [dir, 0, 0], o);
  }
  /** A flat band on the floor between two loops of as many points [x, z]: a border, a kerb. */
  band(col, outer, inner, y, o = {}) {
    const n = outer.length,
      P = [],
      N = [],
      I = [];
    for (let i = 0; i < n; i++) {
      const j = ((i + 1) % n) * 2;
      P.push(outer[i][0], y, outer[i][1], inner[i][0], y, inner[i][1]);
      N.push(0, 1, 0, 0, 1, 0);
      I.push(i * 2, i * 2 + 1, j + 1, i * 2, j + 1, j);
    }
    return this.put(o.m, P, N, col, I, null, o);
  }
  /** A flat ring on the floor round x, z, from radius r0 out to r1. o: rz0, rz1 (an ellipse), seg, m. */
  annulus(col, x, z, r0, r1, y, o = {}) {
    const seg = o.seg || 26,
      z0 = o.rz0 ?? r0,
      z1 = o.rz1 ?? r1,
      P = [],
      N = [],
      I = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        j = ((i + 1) % seg) * 2;
      P.push(x + c * r0, y, z + s * z0, x + c * r1, y, z + s * z1);
      N.push(0, 1, 0, 0, 1, 0);
      I.push(i * 2, i * 2 + 1, j + 1, i * 2, j + 1, j);
    }
    return this.put(o.m, P, N, col, I, null, o);
  }
  /** A rectangle on the floor, centred. */
  rect(col, x, z, w, d, y, o) {
    return this.floor(
      col,
      [
        [x - w / 2, z - d / 2],
        [x + w / 2, z - d / 2],
        [x + w / 2, z + d / 2],
        [x - w / 2, z + d / 2],
      ],
      y,
      o,
    );
  }
  /** A rectangle on the north wall, centred on x, y. */
  panel(col, x, y, w, h, z, o) {
    return this.wall(
      col,
      [
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
      ],
      z,
      o,
    );
  }
  /** A band of several rings between closed loops of points, coloured per loop. */
  bands(kind, loops, cols, map, n) {
    const P = [],
      N = [],
      C = [],
      I = [],
      m = loops[0].length;
    for (let k = 0; k < loops.length; k++)
      for (const p of loops[k]) {
        const q = map(p[0], p[1]);
        P.push(q[0], q[1], q[2]);
        N.push(n[0], n[1], n[2]);
        C.push(cols[k][0], cols[k][1], cols[k][2], cols[k][3] ?? 1);
      }
    for (let k = 0; k < loops.length - 1; k++)
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m,
          a = k * m + i,
          b = k * m + j,
          c = (k + 1) * m + j,
          d = (k + 1) * m + i;
        I.push(a, b, c, a, c, d);
      }
    // the innermost loop is filled
    const last = (loops.length - 1) * m;
    for (let i = 1; i < m - 1; i++) I.push(last, last + i, last + i + 1);
    return this.put(kind, P, N, C, I);
  }
  /** A soft shadow on the floor under something w by d. o: a darkness, soft spread, y, r. */
  shadow(x, z, w, d, o = {}) {
    if (this.envelope && !this.envelope.open) return this; // actual key + static ambient visibility
    const a = o.a ?? 0.3,
      soft = o.soft ?? 0.34,
      y = o.y ?? 0.064,
      r = o.r ?? Math.min(w, d) * 0.3,
      inner = roundRect(
        Math.max(0.05, w - soft * 0.5),
        Math.max(0.05, d - soft * 0.5),
        Math.max(0.01, r),
        4,
        x,
        z,
      ),
      outer = roundRect(w + soft * 2, d + soft * 2, r + soft, 4, x, z),
      k = [0.07, 0.045, 0.05];
    return this.bands(
      'shade',
      [outer, inner],
      [
        [...k, 0],
        [...k, a],
      ],
      (u, v) => [u, y, v],
      [0, 1, 0],
    );
  }
  /** A soft round shadow on the floor. */
  blot(x, z, r, o = {}) {
    if (this.envelope && !this.envelope.open) return this;
    const a = o.a ?? 0.3,
      y = o.y ?? 0.064,
      k = [0.07, 0.045, 0.05],
      rz = o.rz ?? r;
    return this.bands(
      'shade',
      [ring(r * 1.55, 20, x, z, rz * 1.55), ring(r * 0.55, 20, x, z, rz * 0.55)],
      [
        [...k, 0],
        [...k, a],
      ],
      (u, v) => [u, y, v],
      [0, 1, 0],
    );
  }
  /**
   * Additive light. A round glow that fades to nothing at radius r (rz for an ellipse).
   * face: 'up' a pool on the floor at height y, 'south' a halo on or before a wall at depth z.
   */
  glow(col, x, y, z, r, o = {}) {
    // The room is lit by the scene, not a broad disc added to its flooring. Named animated
    // effects (water caustics, flames, live lava) and coronas at a fixture remain separate.
    if (o.face === 'up' && !o.m) return this;
    const k = lit(col, o.k ?? 1),
      rz = o.rz ?? r,
      mid = lit(k, 0.42),
      face = o.face || 'south',
      map =
        face === 'up'
          ? (u, v) => [x + u, y, z + v]
          : face === 'east' || face === 'west'
            ? (u, v) => [x, y + v, z + u]
            : (u, v) => [x + u, y + v, z],
      n =
        face === 'up'
          ? [0, 1, 0]
          : face === 'east'
            ? [1, 0, 0]
            : face === 'west'
              ? [-1, 0, 0]
              : [0, 0, 1];
    return this.bands(
      o.m || 'halo',
      [
        ring(r, 18, 0, 0, rz),
        ring(r * 0.5, 18, 0, 0, rz * 0.5),
        ring(r * 0.12, 18, 0, 0, rz * 0.12),
      ],
      [[0, 0, 0], mid, k],
      map,
      n,
    );
  }
  /** Build the meshes. The first layer is the root, the others its children. */
  build() {
    let root = null;
    const parts = {};
    for (const l of this.layers.values()) {
      const g = new T.BufferGeometry(),
        nv = l.p.length / 3,
        indices = l.receivers ? l.i.concat(l.receivers) : l.i,
        ambient = l.kind === 'matte' && contactPaint(l, this.envelope, indices);
      let material = l.material || paint(l.base);
      if (ambient) {
        // Occlude indirect light only. This never darkens albedo, emission or direct light.
        const map = new T.DataTexture(ambient.image, ambient.width, ambient.height, T.RedFormat);
        map.name = 'Interior · ambient visibility';
        map.minFilter = map.magFilter = T.LinearFilter;
        map.needsUpdate = true;
        g.setAttribute('uv', new T.BufferAttribute(ambient.uv, 2));
        material = physicalVariant('ambient visibility');
        material.aoMap = map;
        g.addEventListener('dispose', () => {
          map.dispose();
          material.dispose();
        });
      }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(l.p), 3));
      const nn = new Int16Array(l.n.length);
      for (let i = 0; i < nn.length; i++) nn[i] = Math.round(l.n[i] * 32767);
      g.setAttribute('normal', new T.BufferAttribute(nn, 3, true));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(l.c), l.alpha ? 4 : 3));
      bindStock(g, l);
      g.setIndex(
        new T.BufferAttribute(nv > 65535 ? new Uint32Array(indices) : new Uint16Array(indices), 1),
      );
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const baseMaterial = l.hasView ? windowGlow() : material,
        mesh = new T.Mesh(g, l.fUV ? fireMaterial(baseMaterial, calm, !!l.material) : baseMaterial);
      mesh.name = 'room:' + l.kind;
      mesh.renderOrder = order[l.base] ?? 0;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      if (l.base === 'matte' || l.base === 'gloss') roomShadow(mesh, l.i.length);
      else if (l.base === 'glass') mesh.receiveShadow = true;
      this.triangles += indices.length / 3;
      parts[l.kind] = mesh;
      if (!root) root = mesh;
      else root.add(mesh);
    }
    // On a slow device the game draws straight to the screen, without its finishing pass. Light
    // and shadow are then blended after the film curve, not before, and come out several times
    // as strong: a halo that is gentle in the finished picture floods the room. So the room
    // watches where it is being drawn and turns its halos and shadows down for the screen.
    const ticks = this.ticks,
      halos = [],
      shades = [];
    for (const l of this.layers.values()) {
      if (l.base === 'halo') halos.push(parts[l.kind].material);
      if (l.base === 'shade') shades.push(parts[l.kind].material);
    }
    let direct = null,
      still = false;
    root.onBeforeRender = (renderer) => {
      const toScreen = renderer?.getRenderTarget?.() === null;
      if (toScreen !== direct) {
        direct = toScreen;
        for (const m of halos) m.color.setScalar(toScreen ? 0.12 : 1);
        for (const m of shades) m.opacity = toScreen ? 0.55 : 1;
      }
      if (!ticks.length) return;
      // With reduced motion the room holds one quiet moment: no flicker, no drift.
      if (calm()) {
        if (still) return;
        still = true;
        for (const f of ticks) f(0.4, parts);
        return;
      }
      still = false;
      const t = performance.now() / 1000;
      for (const f of ticks) f(t, parts);
    };
    root.userData.cast = this.cast;
    root.userData.spots = this.spots;
    root.userData.warps = this.warps;
    root.userData.triangles = this.triangles;
    root.userData.draws = this.layers.size;
    return root;
  }
}
// Bind the same linear, unquantised attributes in a walkable room and in a baked hall.
export function bindStock(g, l) {
  bindFire(g, l);
  if (l.hasView) g.setAttribute('outlook', new T.Float32BufferAttribute(l.outlook, 1));
  for (const [name, width] of [
    ['surf', 4],
    ['flow', 3],
    ['glow', 1],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(l[name], width));
}
// Whether the player asked for reduced motion, in the system or in the game's own settings.
let calmAt = -1e9,
  calmNow = false;
export function calm() {
  const now = performance.now();
  if (now - calmAt < 1500) return calmNow;
  calmAt = now;
  try {
    // As in src/main.js: the game's own setting, when it was set, comes before the system's.
    const saved = JSON.parse(
      globalThis.localStorage?.getItem('kanto.field.preferences.v1') || '{}',
    ).reduced;
    calmNow =
      typeof saved === 'boolean'
        ? saved
        : !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    calmNow = false;
  }
  return calmNow;
}
const quadSigns = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
function place(x, y, z, o) {
  if (
    !o ||
    (!o.ry && !o.rx && !o.rz && o.sx === undefined && o.sy === undefined && o.sz === undefined)
  )
    return x || y || z ? new T.Matrix4().makeTranslation(x, y, z) : null;
  _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
  return new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    _q.setFromEuler(_e),
    new T.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1),
  );
}
