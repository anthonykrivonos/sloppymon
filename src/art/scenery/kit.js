import * as THREE from 'three';
import { courses, halfRound } from './roofing.js';
import { washWall } from './limewash.js';
import { stock, recipe, paintedMesh, luminous, madeOf } from './stock.js';
import { tint } from './pigment.js';
import { STRIPES, BARS, LINE, ballTint, stripeSlice, plateOutline } from '../ball-look.js';
export { stock, madeOf } from './stock.js';
export { tint };

// All geometry is made in scene units. Pigment is in the vertices (rather than
// maps), so a whole building can be merged into one draw without losing its paint.
export const PI = Math.PI,
  TAU = 2 * PI;
const shapes = new Map();
const up = new THREE.Vector3(0, 1, 0);
// Exterior pigments in sRGB: chalk, linseed white, blue-black, stained oak, aged brass,
// and the grey-green of thick window glass. The light and reflection come from the sky.
export const white = '#e4e1d8',
  cream = '#d9cfb5',
  ink = '#404b50',
  timber = '#7b624b',
  brass = '#bd9c64',
  glass = '#819b9c';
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
    m = paintedMesh(geo, base, spec);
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
  const washed = c?.recipe?.kind === 'plaster' && h > 1.8,
    key = `slab:${washed}:${[w, h, d, r, fade].map((v) => Math.round(v * 1000)).join(':')}`,
    geo = cache(key, () => {
      const o = forge(),
        seg = 2,
        rad = Math.min(r, w / 2 - 0.001, d / 2 - 0.001),
        corners = [];
      for (let k = 0; k < 4; k++)
        for (let i = 0; i <= seg; i++) {
          const a = ((k + i / seg) * PI) / 2,
            cx = (k === 0 || k === 3 ? 1 : -1) * (w / 2 - rad),
            cz = (k < 2 ? 1 : -1) * (d / 2 - rad);
          corners.push([cx + rad * Math.cos(a), cz + rad * Math.sin(a), Math.cos(a), Math.sin(a)]);
        }
      const wash = washed ? washWall(corners, w, d, h) : null,
        ring = wash?.ring ?? corners,
        levels = wash?.levels ?? (fade ? [0, Math.min(0.6, h * 0.35), h] : [0, h]),
        tone = (p, y) => (wash ? wash.shade(p, y) : y > 0 ? 1 : 1 - fade),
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
            tone(p, y0),
            tone(p, y1),
            tone(q, y1),
            tone(q, y0),
            np,
            np,
            nq,
            nq,
          );
        }
      for (let i = 0; i < corners.length; i++) {
        const p = corners[i],
          q = corners[(i + 1) % corners.length];
        o.tri([0, h, 0], [q[0], h, q[1]], [p[0], h, p[1]]);
        o.tri([0, 0, 0], [p[0], 0, p[1]], [q[0], 0, q[1]], 1 - fade);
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
  // The rendered wall backs this closed casement. Do not shade a second full timber panel
  // behind opaque glass; only the exposed rebate and four frame members are visible.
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
  const gables = cache('roof-gable-ends', () => {
    const f = forge();
    for (const s of [-1, 1]) {
      const x = s * 0.5;
      const p = [x, 0, s * 0.5],
        q = [x, 0, -s * 0.5];
      f.tri(p, q, [x, 1, 0]);
    }
    return f.done();
  });
  mesh(
    a,
    gables,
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
    // Draw the exposed course first. The underlay is not another complete shaded roof.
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
    else
      box(side, stock('metal', c, { flow: [0, 0, 1] }), 0, 0.024, 0, w + 0.02, 0.068, len + 0.055);
    box(side, stock('wood', timberColor), 0, -0.052, 0, w, 0.15, len + 0.05);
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
const BALL_INK = '#30393e';
/** How much of the medallion is the ball: the rest, out to 1, is its dark rim. */
const BALL_FACE = 0.9;
/** A medallion smaller than this, in metres, is too small on the street for its digits. */
const BALL_SMALL = 0.4;
/**
 * The Sloppy Ball as a sign: a medallion in a dark `rim` with the shell for its face, the four
 * stripes painted across it, and in the middle the plate of its kind, a little proud of the
 * face as an enamel plate is, with the number. `top` is the mark of a kind of ball.
 */
export function fieldBall(f, x, y, z, r, rim = BALL_INK, top) {
  const look = ballTint(top),
    face = z + 0.117,
    enamel = (c) => stock('paint', c, { finish: 0.6 });
  disc(f, rim, x, y, z, r, 0.16, 24);
  disc(f, enamel(look.shell), x, y, z + 0.092, r * BALL_FACE, 0.05, 24);
  STRIPES.forEach(([lo, hi], i) =>
    stamp(
      f,
      'ball-stripe:' + i,
      stripeSlice(lo, hi, BALL_FACE, 4),
      enamel(look.stripe),
      x,
      y,
      face + 0.006,
      r,
    ),
  );
  stamp(f, 'ball-edge', plateOutline(LINE, 2), enamel(look.edge), x, y, face + 0.014, r);
  stamp(f, 'ball-plate', plateOutline(-LINE, 1), enamel(look.plate), x, y, face + 0.022, r);
  if (r < BALL_SMALL) return;
  const number = cache('ball-number', () => {
    const o = forge();
    for (const [x0, y0, x1, y1] of BARS) o.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]);
    return o.done();
  });
  mesh(f, number, enamel(look.digits), x, y, face + 0.028, r, r, 1);
}
// Fired clay, coloured glaze or slate; lime render; painted joinery. Town colours stay distinct.
const tones = {
  pallet: ['#aa6048', '#dfd7c6', '#557e70'],
  viridian: ['#53775c', '#ddd6c5', '#4c7258'],
  pewter: ['#707a85', '#d4d2c9', '#62707e'],
  cerulean: ['#507e99', '#e1dace', '#427698'],
  vermilion: ['#b46e45', '#dfd5c4', '#49798a'],
  celadon: ['#588879', '#ded9cb', '#aa7180'],
  fuchsia: ['#a3637c', '#e2d8cd', '#8c536e'],
  saffron: ['#b59147', '#e0d6c0', '#587e96'],
  lavender: ['#82738f', '#dad4cc', '#756684'],
  cinnabar: ['#a55141', '#dfd4bf', '#a96a4b'],
  indigo: ['#56698c', '#d6d4cc', '#6b7798'],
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
