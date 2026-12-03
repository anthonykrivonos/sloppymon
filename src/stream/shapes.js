// The outline of a thing of the scenery, measured from the thing itself as it is drawn: a
// house, a tree, a fence, a bench, a sign. The game's walking collision is a box or a circle
// round each one, generous enough to keep the player off it; a stream that stopped at that box
// would splash on the air a hand away from the wall. So the stream asks the model.
//
// A shape is a plan of the model seen from above, in cells of a few centimetres. Each cell
// holds the span of heights at which the model has a surface over it, up to the height the
// stream can reach. Leaves are left out: the stream goes through a crown and meets the trunk.
// It is made once for each model, the first time a stream comes near one.
import { SURF } from '../render/surfaces.js';

/** Nothing above this height (metres, in the model's own measure) is ever met. */
export const REACH = 2.7;
const UNIT = REACH / 250, // one step of a stored height
  EMPTY = 255,
  // a board or a seat is thinner than the way a drop falls in one step: it counts as this deep
  UNDER = 0.035;

// Marks one face (corners a, b, c) on the plan: the span of its heights over every cell it
// covers. (A function of its own, called for each face, so that the engine compiles it.)
function face(grid, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const { lo, hi, nx, x0, z0, perCell, fine } = grid;
  let ux = bx - ax,
    uy = by - ay,
    uz = bz - az,
    vx = cx - ax,
    vy = cy - ay,
    vz = cz - az;
  // Seen from above, u is the longer of the two edges from the first corner.
  if (vx * vx + vz * vz > ux * ux + uz * uz) {
    let keep = ux;
    ux = vx;
    vx = keep;
    keep = uy;
    uy = vy;
    vy = keep;
    keep = uz;
    uz = vz;
    vz = keep;
  }
  const flat = ux * ux + uz * uz,
    // v is so far along u (alpha) and so far across it (wide), seen from above
    alpha = flat > 1e-12 ? (vx * ux + vz * uz) / flat : 0,
    wx = vx - alpha * ux,
    wz = vz - alpha * uz,
    wide = Math.sqrt(wx * wx + wz * wz),
    from = Math.min(0, alpha),
    to = Math.max(1, alpha),
    n = Math.max(1, Math.ceil((Math.sqrt(flat) * (to - from)) / fine));
  // Lines across the face, closer together than a cell as seen from above. A face that
  // stands upright is one line from above, and each line across it a point: its lowest and
  // highest places are enough.
  for (let p = 0; p <= n; p++) {
    const along = from + ((to - from) * p) / n;
    let t0 = 0,
      t1 = 1;
    if (alpha > 1e-9) t1 = Math.min(t1, along / alpha);
    else if (alpha < -1e-9) t0 = Math.max(t0, along / alpha);
    if (alpha < 1 - 1e-9) t1 = Math.min(t1, (1 - along) / (1 - alpha));
    else if (alpha > 1 + 1e-9) t0 = Math.max(t0, (along - 1) / (alpha - 1));
    if (t1 < t0) continue;
    const m = Math.max(1, Math.ceil((wide * (t1 - t0)) / fine));
    for (let q = 0; q <= m; q++) {
      const t = t0 + ((t1 - t0) * q) / m,
        s = Math.min(1, Math.max(0, along - alpha * t));
      let y = ay + uy * s + vy * t;
      if (y > REACH + 0.2) continue;
      if (y > REACH) y = REACH;
      else if (y < 0) y = 0;
      const k =
          ((((az + uz * s + vz * t - z0) * perCell) | 0) * nx +
            (((ax + ux * s + vx * t - x0) * perCell) | 0)) |
          0,
        h = y / UNIT,
        down = h | 0,
        up = Math.ceil(h) | 0;
      if (down < lo[k]) lo[k] = down;
      if (up > hi[k]) hi[k] = up;
    }
  }
}
/**
 * geometry: a baked model (src/setpieces.js `bake`): position, index, and `surf` when its
 * parts say what they are made of. Returns { minX, minZ, cell, nx, nz, lo, hi, radius }.
 */
export function measureShape(geometry) {
  const pos = geometry.attributes.position,
    surf = geometry.attributes.surf,
    index = geometry.index,
    count = index ? index.count : pos.count,
    P = pos.array,
    soft = (v) => surf && Math.round(surf.getX(v)) === SURF.leaf;
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  // the plan of what is low enough to matter
  const low = (a, b, c) =>
    Math.min(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]) < REACH &&
    Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]) > 0.04 &&
    !soft(a);
  for (let i = 0; i + 2 < count; i += 3) {
    const a = index ? index.getX(i) : i,
      b = index ? index.getX(i + 1) : i + 1,
      c = index ? index.getX(i + 2) : i + 2;
    if (!low(a, b, c)) continue;
    for (const v of [a, b, c]) {
      minX = Math.min(minX, P[v * 3]);
      maxX = Math.max(maxX, P[v * 3]);
      minZ = Math.min(minZ, P[v * 3 + 2]);
      maxZ = Math.max(maxZ, P[v * 3 + 2]);
    }
  }
  if (!(maxX > minX) && !(maxZ > minZ)) return null;
  const span = Math.max(maxX - minX, maxZ - minZ),
    cell = Math.min(0.07, Math.max(0.03, span / 170)),
    nx = Math.max(1, Math.ceil((maxX - minX) / cell) + 1),
    nz = Math.max(1, Math.ceil((maxZ - minZ) / cell) + 1),
    lo = new Uint8Array(nx * nz).fill(EMPTY),
    hi = new Uint8Array(nx * nz);
  const grid = { lo, hi, nx, x0: minX, z0: minZ, perCell: 1 / cell, fine: cell * 0.7 };
  for (let i = 0; i + 2 < count; i += 3) {
    const a = index ? index.getX(i) : i,
      b = index ? index.getX(i + 1) : i + 1,
      c = index ? index.getX(i + 2) : i + 2;
    if (!low(a, b, c)) continue;
    face(
      grid,
      P[a * 3],
      P[a * 3 + 1],
      P[a * 3 + 2],
      P[b * 3],
      P[b * 3 + 1],
      P[b * 3 + 2],
      P[c * 3],
      P[c * 3 + 1],
      P[c * 3 + 2],
    );
  }
  return {
    minX,
    minZ,
    cell,
    nx,
    nz,
    lo,
    hi,
    // how far from its own origin any of it is
    radius: Math.hypot(Math.max(Math.abs(minX), Math.abs(maxX)), Math.max(Math.abs(minZ), Math.abs(maxZ))),
  };
}
/** True when the model has something at lx, ly, lz (its own measure, y up from its foot). */
export function shapeSolid(shape, lx, ly, lz) {
  const i = Math.floor((lx - shape.minX) / shape.cell),
    j = Math.floor((lz - shape.minZ) / shape.cell);
  if (i < 0 || j < 0 || i >= shape.nx || j >= shape.nz) return false;
  const k = j * shape.nx + i;
  return shape.lo[k] !== EMPTY && ly >= shape.lo[k] * UNIT - UNDER && ly <= shape.hi[k] * UNIT;
}
/**
 * Which way the surface of the model faces at lx, ly, lz, level: out[0], out[1] are x and z.
 * It points to where the free cells round that place are.
 */
export function shapeNormal(shape, lx, ly, lz, out) {
  let sx = 0,
    sz = 0;
  const c = shape.cell;
  for (let dj = -3; dj <= 3; dj++)
    for (let di = -3; di <= 3; di++) {
      if (!di && !dj) continue;
      if (shapeSolid(shape, lx + di * c, ly, lz + dj * c)) continue;
      const w = 1 / (di * di + dj * dj);
      sx += di * w;
      sz += dj * w;
    }
  const l = Math.hypot(sx, sz);
  out[0] = l > 1e-6 ? sx / l : 0;
  out[1] = l > 1e-6 ? sz / l : 0;
  return l > 1e-6;
}
