import * as THREE from 'three';
import { courses, halfRound } from './roofing.js';
import { stock, recipe, paintedMesh, luminous, madeOf } from './stock.js';
export { stock, madeOf } from './stock.js';

// All geometry is made in scene units. Pigment is in the vertices (rather than
// maps), so a whole building can be merged into one draw without losing its paint.
export const PI = Math.PI,
  TAU = 2 * PI;
const shapes = new Map();
const up = new THREE.Vector3(0, 1, 0);
// The whole kit is graded brighter and cleaner in one place: mid-tones gain saturation, pale wall
// tones go lighter and less yellow, greys stay grey. pure() marks a colour that is already final.
const finals = new Set(),
  graded = new Map();
export const pure = (c) => {
  finals.add(c);
  return c;
};
export function vivid(c) {
  if (finals.has(c)) return c;
  if (!graded.has(c)) {
    const k = new THREE.Color(c),
      hsl = k.getHSL({}, THREE.SRGBColorSpace),
      hex = k.getHex(THREE.SRGBColorSpace),
      hi = Math.max(hex >> 16, (hex >> 8) & 255, hex & 255),
      lo = Math.min(hex >> 16, (hex >> 8) & 255, hex & 255),
      // How washed-out the colour is: 1 for the old dusty tones, 0 for one that is already vivid.
      dull = Math.min(1, Math.max(0, (0.52 - (hi - lo) / Math.max(1, hi)) / 0.32));
    if (hsl.s > 0.05 && dull > 0) {
      const t = Math.min(1, Math.max(0, (hsl.l - 0.66) / 0.2)),
        pale = t * t * (3 - 2 * t);
      k.setHSL(
        hsl.h,
        Math.min(1, hsl.s * (1 + (hsl.s < 0.12 ? 0 : 0.8) * dull * (1 - 0.7 * pale))),
        Math.min(0.97, hsl.l + (1 - hsl.l) * (0.12 + 0.3 * pale) * dull),
        THREE.SRGBColorSpace,
      );
    }
    graded.set(c, '#' + k.getHexString());
  }
  return graded.get(c);
}
export const white = pure('#fffaf0'),
  cream = pure('#fff0cc'),
  ink = pure('#3f4f66'),
  timber = pure('#8a5733'),
  brass = pure('#f7bd3b'),
  glass = pure('#62c2f0');
export const cache = (key, fn) => {
  if (!shapes.has(key)) shapes.set(key, fn());
  return shapes.get(key);
};
/** Marks every mesh added to `parent` since it had `from` children as lit. */
export function litFrom(parent, from, value = 1) {
  for (let i = from; i < parent.children.length; i++)
    parent.children[i].traverse((o) => o.isMesh && lit(o, value));
}
/** Marks a part as lit after dark: its geometry gets the per-vertex float attribute `glow`
 * (one number per vertex, 0–1). Parts without the attribute do not glow. */
export const lights = { on: true };
export function lit(m, value = 1) {
  return lights.on ? luminous(m, value) : m;
}
export function tint(a, b, t) {
  return (
    '#' + new THREE.Color(a?.color ?? a).lerp(new THREE.Color(b?.color ?? b), t).getHexString()
  );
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
  // A stock overrides the assembly's finish. Paint is written into vertices, never a material tint.
  const base = c?.color ?? c,
    spec =
      c?.recipe ??
      (base === timber
        ? recipe('wood')
        : base === brass
          ? recipe('metal', { finish: 0.74 })
          : undefined),
    m = paintedMesh(geo, vivid(base), spec);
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
// Facets with optional vertex paint; coordinates listed counter-clockwise on the front face.
// A triangle may bring its own normals (na, nb, nd) for a pillowed look; done(crease) shades faces
// that meet at less than `crease` degrees as one curved surface, and keeps sharper edges crisp.
export function forge() {
  const p = [],
    c = [],
    n = [];
  let own = false;
  const shade = (v) => (typeof v === 'number' ? [v, v, v] : v);
  return {
    tri(a, b, d, ca = 1, cb = ca, cd = ca, na = null, nb = na, nd = na) {
      p.push(...a, ...b, ...d);
      c.push(...shade(ca), ...shade(cb), ...shade(cd));
      if (na) {
        own = true;
        n.push(...na, ...nb, ...nd);
      } else n.push(0, 0, 0, 0, 0, 0, 0, 0, 0);
    },
    quad(a, b, d, e, ca = 1, cb = ca, cd = ca, ce = ca, na = null, nb = na, nd = na, ne = na) {
      this.tri(a, b, d, ca, cb, cd, na, nb, nd);
      this.tri(a, d, e, ca, cd, ce, na, nd, ne);
    },
    done(crease = 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      const N = g.attributes.normal.array;
      if (crease) {
        const flat = N.slice(),
          limit = Math.cos((crease * PI) / 180),
          at = new Map();
        for (let i = 0; i < p.length; i += 3) {
          const key = `${Math.round(p[i] * 1e4)},${Math.round(p[i + 1] * 1e4)},${Math.round(p[i + 2] * 1e4)}`;
          if (!at.has(key)) at.set(key, []);
          at.get(key).push(i);
        }
        // Larger faces pull harder on a shared corner.
        const area = (i) => {
          const t = i - (i % 9),
            ux = p[t + 3] - p[t],
            uy = p[t + 4] - p[t + 1],
            uz = p[t + 5] - p[t + 2],
            vx = p[t + 6] - p[t],
            vy = p[t + 7] - p[t + 1],
            vz = p[t + 8] - p[t + 2];
          return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
        };
        for (const group of at.values())
          for (const i of group) {
            let x = 0,
              y = 0,
              z = 0;
            for (const j of group)
              if (
                flat[i] * flat[j] + flat[i + 1] * flat[j + 1] + flat[i + 2] * flat[j + 2] >=
                limit
              ) {
                const w = area(j);
                x += flat[j] * w;
                y += flat[j + 1] * w;
                z += flat[j + 2] * w;
              }
            const l = Math.hypot(x, y, z) || 1;
            N[i] = x / l;
            N[i + 1] = y / l;
            N[i + 2] = z / l;
          }
      }
      if (own)
        for (let i = 0; i < n.length; i += 3)
          if (n[i] || n[i + 1] || n[i + 2]) {
            const l = Math.hypot(n[i], n[i + 1], n[i + 2]);
            N[i] = n[i] / l;
            N[i + 1] = n[i + 1] / l;
            N[i + 2] = n[i + 2] / l;
          }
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
/** A box with rounded upright edges that stands on `y`. `fade` darkens its foot a little, like
 * the soft shade where a wall meets the ground. */
export function slab(g, c, x, y, z, w, h, d, r = 0.12, fade = 0) {
  const key = `slab:${[w, h, d, r, fade].map((v) => Math.round(v * 1000)).join(':')}`,
    geo = cache(key, () => {
      const o = forge(),
        seg = 2,
        rad = Math.min(r, w / 2 - 0.001, d / 2 - 0.001),
        ring = [];
      for (let k = 0; k < 4; k++)
        for (let i = 0; i <= seg; i++) {
          const a = ((k + i / seg) * PI) / 2,
            cx = (k === 0 || k === 3 ? 1 : -1) * (w / 2 - rad),
            cz = (k < 2 ? 1 : -1) * (d / 2 - rad);
          ring.push([cx + rad * Math.cos(a), cz + rad * Math.sin(a), Math.cos(a), Math.sin(a)]);
        }
      const levels = fade ? [0, Math.min(0.6, h * 0.35), h] : [0, h],
        tone = fade ? [1 - fade, 1, 1] : [1, 1],
        n = ring.length;
      for (let l = 0; l < levels.length - 1; l++)
        for (let i = 0; i < n; i++) {
          const p = ring[i],
            q = ring[(i + 1) % n],
            y0 = levels[l],
            y1 = levels[l + 1],
            np = [p[2], 0, p[3]],
            nq = [q[2], 0, q[3]];
          o.quad(
            [p[0], y0, p[1]],
            [p[0], y1, p[1]],
            [q[0], y1, q[1]],
            [q[0], y0, q[1]],
            tone[l],
            tone[l + 1],
            tone[l + 1],
            tone[l],
            np,
            np,
            nq,
            nq,
          );
        }
      for (let i = 0; i < n; i++) {
        const p = ring[i],
          q = ring[(i + 1) % n];
        o.tri([0, h, 0], [q[0], h, q[1]], [p[0], h, p[1]]);
        o.tri([0, 0, 0], [p[0], 0, p[1]], [q[0], 0, q[1]], tone[0]);
      }
      return o.done();
    });
  return mesh(g, geo, c, x, y, z);
}
export function block(g, w, d, h, wall, edge, base = '#938674', y = 0) {
  slab(g, stock('stone', base), 0, y, 0, w + 0.19, 0.3, d + 0.19, 0.11);
  slab(g, wall?.recipe ? wall : stock('plaster', wall), 0, y + 0.29, 0, w, h - 0.29, d, 0.14, 0.1);
  slab(g, stock('stone', tint(base, cream, 0.22)), 0, y + 0.265, 0, w + 0.14, 0.13, d + 0.14, 0.11);
  slab(g, edge, 0, y + h - 0.14, 0, w + 0.19, 0.16, d + 0.19, 0.14);
  if (w > 3 && d > 2 && h > 2.1) rainGoods(g, w, d, y, h);
}
// A downspout returns to the wall below the cornice, with pipe bands and an open shoe.
// The opposite eave drains to the back corner. No part projects beyond an existing doorstep.
function rainGoods(g, w, d, y, h) {
  const zinc = stock('metal', '#6c7779', { finish: 0.46 }),
    band = stock('metal', '#505c60', { finish: 0.35 });
  for (const s of [-1, 1]) {
    const f = group(g, 0, y, (s * d) / 2, s < 0 ? PI : 0),
      x = w / 2 - 0.25;
    mesh(f, cache('eave-channel', halfRound), zinc, 0, h - 0.02, 0.155, w - 0.2, 1, 1);
    for (const px of [-w * 0.35, 0, w * 0.35])
      box(f, band, px, h - 0.057, 0.09, 0.028, 0.045, 0.14);
    const line = [
      [x, h - 0.055, 0.154],
      [x, h - 0.2, 0.154],
      [x, h - 0.34, 0.069],
      [x, 0.31, 0.069],
      [x, 0.17, 0.16],
    ];
    for (let i = 1; i < line.length; i++) beam(f, zinc, line[i - 1], line[i], 0.044, 1, 7);
    for (const yy of [0.61, h - 0.51]) {
      cyl(f, band, x, yy, 0.069, 0.051, 0.039, 7);
      box(f, band, x, yy, 0.024, 0.13, 0.036, 0.053);
    }
  }
}
export function steps(f, x, w, stone = '#bca78b', n = 2, depth = 0.31) {
  for (let i = 0; i < n; i++) {
    const h = (n - i) * 0.13;
    box(
      f,
      stock('stone', i === 0 ? tint(stone, cream, 0.12) : stone),
      x,
      h / 2,
      (i + 0.5) * depth - 0.02,
      w + i * 0.18,
      h,
      depth + 0.025,
    );
  }
}
/** The glass is recessed behind the front of the casement. Highlights and sky reflection
 * belong to the shared physically lit glass, not white polygons glued onto the window. */
export function glaze(f, x, y, z, w, h, c = glass) {
  const sheet = cache('glass', () => {
    const o = forge();
    o.quad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], 0.78, 0.78, 1.18, 1.18);
    return o.done();
  });
  lit(mesh(f, sheet, stock('glass', c), x, y, z, w, h, 1));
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
  box(f, stock('wood', tint(frame, ink, 0.48)), x, y, 0.034, w + 0.17, h + 0.17, 0.078);
  const jamb = stock('wood', frame, { size: 0.087 });
  for (const s of [-1, 1]) {
    box(f, jamb, x + s * (w / 2 + 0.025), y, 0.093, 0.076, h + 0.13, 0.095);
    box(f, jamb, x, y + s * (h / 2 + 0.026), 0.093, w, 0.078, 0.095);
  }
  glaze(f, x, y, 0.082, w, h, paneColor);
  if (divide) {
    box(f, sash, x, y, 0.182, 0.05, h + 0.025, 0.05);
    box(f, sash, x, y + h * 0.07, 0.183, w + 0.024, 0.05, 0.05);
  }
  if (ledge) {
    const sill = box(
      f,
      stock('stone', sash, { size: 0.28 }),
      x,
      y - h / 2 - 0.089,
      0.116,
      w + 0.28,
      0.102,
      0.275,
    );
    sill.rotation.x = 0.07;
  }
  if (shutters)
    for (const s of [-1, 1]) {
      const off = s * (w * 0.5 + 0.2);
      box(f, shutters, x + off, y, 0.052, 0.26, h + 0.07, 0.095);
      for (const v of [-0.27, 0.03, 0.32])
        box(f, tint(shutters, ink, 0.22), x + off, y + v * h, 0.109, 0.2, 0.05, 0.039);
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
  box(f, frame, x, base + h / 2, 0.065, w + 0.25, h + 0.17, 0.15);
  const n = double ? 2 : 1,
    sw = w / n;
  for (let i = 0; i < n; i++) {
    const xx = x + (i - (n - 1) / 2) * sw;
    box(
      f,
      stock(glazed ? 'metal' : 'wood', wood, { flow: [0, 1, 0] }),
      xx,
      base + h / 2,
      0.154,
      sw - 0.035,
      h,
      0.08,
    );
    const ph = h * (glazed ? 0.62 : 0.3),
      cy = base + h * 0.92 - ph * 0.5;
    box(f, tint(wood, white, 0.3), xx, cy, 0.202, sw * 0.8, ph, 0.035);
    glaze(f, xx, cy, 0.222, sw * 0.68, ph - 0.1);
    if (!glazed) box(f, sash, xx, cy, 0.245, 0.043, ph - 0.09, 0.03);
    // A raised lower panel, a brass kick plate and a round knob.
    box(
      f,
      tint(wood, white, 0.16),
      xx,
      base + h * (glazed ? 0.17 : 0.33),
      0.2,
      sw * 0.7,
      h * (glazed ? 0.16 : 0.36),
      0.04,
    );
    box(f, brass, xx, base + 0.07, 0.2, sw - 0.09, 0.1, 0.03);
    const hand = double && i === 1 ? -1 : 1,
      hx = xx + hand * sw * 0.33,
      hy = base + h * 0.46;
    box(f, brass, hx, hy, 0.214, 0.067, 0.17, 0.022);
    box(f, brass, hx, hy + 0.026, 0.255, 0.043, 0.044, 0.085);
    const lever = box(f, brass, hx - hand * 0.056, hy + 0.024, 0.293, 0.15, 0.03, 0.033);
    lever.rotation.z = hand * 0.055;
    for (const yy of [0.27, 0.79])
      cyl(
        f,
        stock('metal', '#746e63'),
        xx - hand * (sw * 0.5 - 0.023),
        base + h * yy,
        0.198,
        0.017,
        0.105,
        6,
      );
  }
  box(f, sash, x, base + h + 0.1, 0.093, w + 0.36, 0.13, 0.21);
}
export function posts(g, w, d, y0, h, c, r = 0.15) {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      cyl(
        g,
        stock('wood', c),
        x * (w * 0.5 - 0.035),
        y0 + h / 2,
        z * (d * 0.5 - 0.035),
        r * 0.62,
        h,
        10,
      );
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
  { yaw = 0, wall = '#e8cea0', timberColor = timber, tiles = true } = {},
) {
  const a = group(g, x, y, z, yaw),
    pitch = Math.atan2(rise, d * 0.5),
    len = Math.hypot(rise, d * 0.5),
    cap = tint(c, white, 0.22);
  triangleBody(
    a,
    stock('plaster', wall?.color ?? wall),
    0,
    -0.1,
    0,
    w - 0.53,
    Math.max(0.07, rise - 0.015),
    d - 0.58,
  );
  for (const yaw of [0, PI]) {
    const side = group(a, 0, rise * 0.5, Math.cos(yaw) * d * 0.25, yaw);
    side.rotation.order = 'YXZ';
    side.rotation.x = pitch;
    box(side, stock('wood', timberColor), 0, -0.052, 0, w, 0.15, len + 0.05);
    box(
      side,
      stock(tiles ? 'tile' : 'metal', tiles ? tint(c, ink, 0.3) : c, { flow: [0, 0, 1] }),
      0,
      0.024,
      0,
      w + 0.02,
      0.068,
      len + 0.055,
    );
    if (tiles)
      mesh(
        side,
        cache(`tile-deck:${Math.ceil(w / 0.255)}:${Math.ceil(len / 0.295)}`, () =>
          courses(Math.ceil(w / 0.255), Math.ceil(len / 0.295)),
        ),
        stock('tile', c, { flow: [0, 0, 1] }),
        0,
        0.061,
        0,
        w,
        1,
        len,
      );
    // Pale verge boards close the tiles at both gable ends.
    for (const e of [-1, 1]) box(side, cap, e * (w / 2 + 0.02), 0.035, 0, 0.1, 0.16, len + 0.09);
  }
  // A rounded ridge.
  const r = Math.min(0.15, 0.06 + w * 0.02),
    ridge = cyl(a, stock('tile', cap, { flow: [0, 1, 0] }), 0, rise + 0.07, 0, r, w + 0.1, 10);
  ridge.rotation.z = PI * 0.5;
  if (w > 2.1) {
    const n = Math.ceil(w / 0.55);
    for (let j = 1; j < n; j++)
      cyl(
        a,
        stock('tile', cap),
        w * (j / n - 0.5),
        rise + 0.07,
        0,
        r + 0.006,
        0.022,
        8,
      ).rotation.z = PI / 2;
  }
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
    return o.done(50);
  });
  mesh(g, geo, c?.recipe ? c : stock('metal', c, { finish: 0.42 }), x, y, z, w, h, d);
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
    return o.done(curl ? 48 : 30);
  });
  // Rounded caps run down the four hips of any roof large enough to show them.
  if (w > 3.2 && h > 0.5) {
    const cap = tint(c, white, 0.2),
      by = curl ? 0.126 : 0.22;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        beam(
          g,
          cap,
          [x + sx * 0.4 * w, y + by * h + 0.02, z + sz * 0.39 * d],
          [x + sx * 0.5 * top * w, y + h + 0.01, z + sz * 0.5 * top * d],
          0.085,
          1,
          6,
        );
  }
  return mesh(g, geo, stock('tile', c), x, y, z, w, h, d);
}
const icons = {
  fish: [
    [0.48, 0],
    [0.35, 0.18],
    [0.15, 0.27],
    [-0.05, 0.2],
    [-0.2, 0.06],
    [-0.48, 0.26],
    [-0.4, 0],
    [-0.48, -0.26],
    [-0.2, -0.06],
    [-0.05, -0.2],
    [0.15, -0.27],
    [0.35, -0.18],
  ],
  egg: Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * TAU;
    return [Math.cos(a) * (0.37 - 0.07 * Math.sin(a)), 0.47 * Math.sin(a)];
  }),
  arrow: [
    [-0.14, 0.5],
    [-0.14, -0.02],
    [-0.4, -0.02],
    [0, -0.5],
    [0.4, -0.02],
    [0.14, -0.02],
    [0.14, 0.5],
  ],
  flask: [
    [-0.12, 0.5],
    [-0.12, 0.12],
    [-0.42, -0.4],
    [-0.34, -0.5],
    [0.34, -0.5],
    [0.42, -0.4],
    [0.12, 0.12],
    [0.12, 0.5],
  ],
  bowl: [
    [-0.5, 0.1],
    [-0.44, -0.14],
    [-0.28, -0.32],
    [-0.12, -0.4],
    [-0.12, -0.5],
    [0.12, -0.5],
    [0.12, -0.4],
    [0.28, -0.32],
    [0.44, -0.14],
    [0.5, 0.1],
  ],
  moon: [
    ...Array.from({ length: 9 }, (_, i) => {
      const a = ((50 + i * 32.5) * PI) / 180;
      return [0.5 * Math.cos(a), 0.5 * Math.sin(a)];
    }),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = ((292 - i * 37.3) * PI) / 180;
      return [0.24 + 0.4 * Math.cos(a), 0.4 * Math.sin(a)];
    }),
  ],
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
  r *= 1.18; // badges read from across the square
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
const BALL_RED = pure('#e8402f'),
  BALL_INK = pure('#2e3848');
/** The Poké Ball as a sign: `top` is its upper half, `rim` the ring around it. */
export function fieldBall(f, x, y, z, r, rim = BALL_INK, top = BALL_RED) {
  disc(f, rim, x, y, z, r, 0.16, 24);
  disc(f, white, x, y, z + 0.092, r * 0.9, 0.05, 24);
  const arc = [
    [-0.5, 0],
    [0.5, 0],
    ...Array.from({ length: 12 }, (_, i) => {
      const t = ((i + 1) / 12) * PI;
      return [0.5 * Math.cos(t), 0.5 * Math.sin(t)];
    }),
  ];
  stamp(f, 'red-hemisphere', arc, top, x, y, z + 0.124, r * 1.8, r * 1.8);
  box(f, BALL_INK, x, y, z + 0.143, r * 1.86, r * 0.13, 0.036);
  disc(f, BALL_INK, x, y, z + 0.182, r * 0.295, 0.075);
  disc(f, white, x, y, z + 0.229, r * 0.165, 0.045);
}
// Roof, wall and accent of each town: the colour its name promises, bright and clean.
const tones = {
  pallet: ['#e2573b', '#fff6e0', '#3fa08f'],
  viridian: ['#3f9c57', '#fff6e0', '#3f9c57'],
  pewter: ['#8792a6', '#f7f2e8', '#6f7d95'],
  cerulean: ['#2e8fd9', '#fff8ea', '#2e8fd9'],
  vermilion: ['#f08630', '#fff6e0', '#2f8fb5'],
  celadon: ['#48b48a', '#fff8ea', '#e7709a'],
  fuchsia: ['#e4609f', '#fff6ea', '#c24e8b'],
  saffron: ['#f2b930', '#fff7e2', '#4f8fc0'],
  lavender: ['#9b82d6', '#f9f3ee', '#8a6fcf'],
  cinnabar: ['#d9463c', '#fff3dc', '#e07a3a'],
  indigo: ['#5566c8', '#f7f4ee', '#7d86d8'],
};
for (const t of Object.values(tones)) t.forEach(pure);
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
  const g = madeOf(group(f, x, y, z), 'metal');
  g.scale.setScalar(s);
  box(g, ink, 0, 0, 0, 0.17, 0.49, 0.14);
  box(g, ink, 0, 0.2, 0.14, 0.11, 0.09, 0.36);
  cyl(g, ink, 0, 0.15, 0.31, 0.17, 0.12, 6, 0.72, 1);
  lit(cyl(g, stock('glass', '#f6cb72'), 0, -0.02, 0.31, 0.14, 0.27, 6, 0.98, 0.76));
  cyl(g, ink, 0, -0.18, 0.31, 0.13, 0.06, 6);
}
export function stoneLines(f, w, y, z = 0.02, c = '#968672') {
  for (let j = 0; j < Math.floor(w / 0.88); j++) {
    const h = 0.16 + (j % 3) * 0.03;
    box(f, c, -w * 0.46 + j * 0.87, y, 0.017 + z, 0.035, h, 0.014);
  }
}
export function pennant(f, x, y, z, w, h, c, mark = cream) {
  const a = madeOf(group(f, x, y, z), 'cloth');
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
