// What the stream can meet, asked of the game's own world: the terrain as it is drawn, the
// planks of a deck, the water, the things of the trail (houses, trees, fences, benches, signs:
// each by its own drawn shape, src/stream/shapes.js), and in a room its floor, walls and
// furniture. A probe answers the questions of src/stream/sim.js without allocating: what it
// must look up along the way (which ground is paved, where a deck runs, what stands near) it
// reads once when the stream moves on.
import * as T from 'three';
import { deckHeight, roadDistance, townInfo } from '../atlas.js';
import { groundContact } from '../field-contact.js';
import { SOFT, HARD, WATER } from './sim.js';
import { measureShape, shapeSolid, shapeNormal, REACH } from './shapes.js';

/** The height at which a drop meets open water (the surface that src/field-air.js splashes). */
export const WATER_LEVEL = 0.096;
/** The floor of a room, as drawn (its slab is at 0.04, its inlays a little over). */
export const ROOM_FLOOR = 0.05;
const THINGS = 48,
  BODIES = 12,
  B = 8; // numbers a box

// What every probe has: the boxes it knows (level rectangles or ellipses from `bottom` to
// `top`) and the people in the way.
function shared() {
  const p = {
    top: Infinity,
    boxN: 0,
    box: new Float32Array(THINGS * B), // round (0/1), x, z, rx, rz, bottom, top
    bodyN: 0,
    body: new Float32Array(BODIES * 5),
    /** Someone the stream may hit: an upright capsule from `foot` to `foot + tall`. */
    addBody(x, foot, z, radius, tall) {
      if (p.bodyN >= BODIES) return -1;
      const o = p.bodyN * 5;
      p.body[o] = x;
      p.body[o + 1] = foot;
      p.body[o + 2] = z;
      p.body[o + 3] = radius;
      p.body[o + 4] = foot + Math.max(tall, radius * 2);
      return p.bodyN++;
    },
    addBox(round, x, z, rx, rz, bottom, top) {
      if (p.boxN >= THINGS) return;
      const o = p.boxN++ * B;
      p.box[o] = round ? 1 : 0;
      p.box[o + 1] = x;
      p.box[o + 2] = z;
      p.box[o + 3] = rx;
      p.box[o + 4] = rz;
      p.box[o + 5] = bottom;
      p.box[o + 6] = top;
    },
    /** The number of the box that x, y, z is inside (from 1), or 0. */
    inBox(x, y, z) {
      const S = p.box;
      for (let b = 0, o = 0; b < p.boxN; b++, o += B) {
        if (y >= S[o + 6] || y <= S[o + 5]) continue;
        const dx = (x - S[o + 1]) / S[o + 3],
          dz = (z - S[o + 2]) / S[o + 4];
        if (S[o] > 0.5 ? dx * dx + dz * dz < 1 : Math.abs(dx) < 1 && Math.abs(dz) < 1) return b + 1;
      }
      return 0;
    },
    /** Which way box `id` faces at x, z: the nearer of its sides, or straight out of a round one. */
    boxNormal(id, x, z, out) {
      const S = p.box,
        o = (id - 1) * B,
        dx = (x - S[o + 1]) / S[o + 3],
        dz = (z - S[o + 2]) / S[o + 4];
      if (S[o] > 0.5) {
        const nx = dx / S[o + 3],
          nz = dz / S[o + 4],
          l = Math.hypot(nx, nz) || 1;
        out[0] = nx / l;
        out[1] = nz / l;
      } else if (Math.abs(dx) > Math.abs(dz)) {
        out[0] = dx < 0 ? -1 : 1;
        out[1] = 0;
      } else {
        out[0] = 0;
        out[1] = dz < 0 ? -1 : 1;
      }
    },
  };
  return p;
}

const shapes = new Map(); // a model's key → its measured shape, or null when it has none
/**
 * The open country. `sets` is the scenery of src/setpieces.js (`around`, `shape`, `signs`).
 * Call `locate(x, z)` with the place the stream is thrown towards: it reads the neighbourhood
 * again once that has moved on by more than half a metre.
 */
export function fieldProbe(sets) {
  const N = 15, // a 7 m square of half-metre cells round the stream
    CELL = 0.5,
    deck = new Float32Array(N * N), // the planks over a cell, or NaN
    paved = new Uint8Array(N * N),
    near = [],
    p = shared(),
    // the models that stand near: where, how turned and how large, and which shape
    M = 7,
    model = new Float32Array(THINGS * M), // x, y, z, cos, sin, scale, reach²
    form = [];
  let ox = Infinity,
    oz = Infinity,
    decked = false,
    models = 0;
  const cell = (x, z) => {
    const i = Math.floor((x - ox) / CELL + N / 2),
      j = Math.floor((z - oz) / CELL + N / 2);
    return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
  };
  // The ground as it is drawn, or the planks over it.
  const land = (x, z) => {
    const g = groundContact(x, z);
    if (!decked) return g;
    const k = cell(x, z),
      d = k < 0 ? NaN : deck[k];
    return d > g ? d : g;
  };
  p.ground = (x, z) => {
    const g = land(x, z);
    return g < WATER_LEVEL ? WATER_LEVEL : g;
  };
  p.surface = (x, z) => {
    const k = cell(x, z);
    if (land(x, z) < WATER_LEVEL - 0.02) return WATER;
    return k >= 0 && (paved[k] || deck[k] === deck[k]) ? HARD : SOFT;
  };
  p.slope = (x, z, out) => {
    const k = cell(x, z);
    if (k >= 0 && deck[k] === deck[k] && deck[k] >= groundContact(x, z)) out[0] = out[1] = 0;
    else {
      out[0] = (groundContact(x + 0.12, z) - groundContact(x - 0.12, z)) / 0.24;
      out[1] = (groundContact(x, z + 0.12) - groundContact(x, z - 0.12)) / 0.24;
    }
  };
  // Models are numbered from 1, boxes after them.
  p.solid = (x, y, z) => {
    for (let m = 0, o = 0; m < models; m++, o += M) {
      const dx = x - model[o],
        dz = z - model[o + 2];
      if (dx * dx + dz * dz > model[o + 6]) continue;
      const s = model[o + 5],
        ly = (y - model[o + 1]) / s;
      if (ly > REACH) continue;
      if (
        shapeSolid(
          form[m],
          (dx * model[o + 3] - dz * model[o + 4]) / s,
          ly,
          (dx * model[o + 4] + dz * model[o + 3]) / s,
        )
      )
        return m + 1;
    }
    const b = p.inBox(x, y, z);
    return b ? THINGS + b : 0;
  };
  p.normal = (id, x, y, z, out) => {
    if (id > THINGS) return p.boxNormal(id - THINGS, x, z, out);
    const o = (id - 1) * M,
      dx = x - model[o],
      dz = z - model[o + 2],
      s = model[o + 5],
      c = model[o + 3],
      sn = model[o + 4];
    shapeNormal(form[id - 1], (dx * c - dz * sn) / s, (y - model[o + 1]) / s, (dx * sn + dz * c) / s, out);
    // back from the model's own turn to the world's
    const lx = out[0],
      lz = out[1];
    out[0] = lx * c + lz * sn;
    out[1] = -lx * sn + lz * c;
  };
  function stand(key, x, y, z, rot, s) {
    if (models >= THINGS) return false;
    let shape = shapes.get(key);
    if (shape === undefined) {
      const drawn = sets.shape?.(key);
      shapes.set(key, (shape = drawn ? measureShape(drawn) : null));
    }
    if (!shape) return false;
    const o = models * M,
      reach = shape.radius * s + 0.05;
    model[o] = x;
    model[o + 1] = y;
    model[o + 2] = z;
    model[o + 3] = Math.cos(rot);
    model[o + 4] = Math.sin(rot);
    model[o + 5] = s;
    model[o + 6] = reach * reach;
    form[models++] = shape;
    return true;
  }
  /** Reads the neighbourhood of x, z again when the stream has moved on. True when it did. */
  p.locate = (x, z, force = false) => {
    if (!force && Math.abs(x - ox) < 0.5 && Math.abs(z - oz) < 0.5) return false;
    ox = x;
    oz = z;
    decked = false;
    let top = -Infinity;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const cx = ox + (i + 0.5 - N / 2) * CELL,
          cz = oz + (j + 0.5 - N / 2) * CELL,
          d = deckHeight(cx, cz, 2.2),
          k = j * N + i;
        deck[k] = d === null ? NaN : d;
        if (d !== null) decked = true;
        // paved as the ground draws it: a street of any town but Mullet Town, whose own are earth
        const ti = townInfo(cx, cz);
        paved[k] =
          ti.town.id !== 'pallet' && ti.d < ti.town.r * 0.9 && roadDistance(cx, cz, undefined, ti) <= 0.2
            ? 1
            : 0;
        // (the corners of the cell as well: the ground between them is flat)
        top = Math.max(
          top,
          d ?? -Infinity,
          groundContact(cx - CELL / 2, cz - CELL / 2),
          groundContact(cx + CELL / 2, cz - CELL / 2),
          groundContact(cx - CELL / 2, cz + CELL / 2),
          groundContact(cx + CELL / 2, cz + CELL / 2),
        );
      }
    p.top = Math.max(top, WATER_LEVEL) + 0.02;
    p.boxN = 0;
    models = 0;
    if (sets?.around)
      for (const o of sets.around(x, z, 3.6, near)) {
        const m = o.model;
        // the thing itself where it has a drawn shape, else the box the walkers know
        if (m && stand(m.key, m.x, m.y, m.z, m.rot || 0, m.s || 1)) continue;
        p.addBox(!o.rect, o.x, o.z, o.rx, o.rz, o.bottom, o.top);
      }
    // (a sign stops nobody who walks, but it stops water)
    for (const s of sets?.signs || [])
      if (Math.abs(s.x - x) < 5 && Math.abs(s.z - z) < 5)
        stand('signframe', s.x, s.y, s.z, s.rot || 0, 1);
    return true;
  };
  return p;
}

const measured = new WeakMap();
/**
 * What stands where in a room, measured once from the room as it is drawn: how high each of
 * its solid boxes (`room.solids`) reaches, and where the faces of its walls are.
 */
export function measureRoom(room) {
  const known = measured.get(room.obj);
  if (known) return known;
  const { minX = -6.42, maxX = 6.42, minZ = -4.32 } = room.bounds || {},
    solids = room.solids || [],
    spans = solids.map(() => []),
    // upright faces by where they stand: [place, area], for the three walls
    north = new Map(),
    west = new Map(),
    east = new Map(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    n = new T.Vector3();
  const tally = (map, at, area) => {
    const k = Math.round(at * 20);
    map.set(k, (map.get(k) || 0) + area);
  };
  room.obj.updateWorldMatrix(true, true);
  room.obj.traverse((m) => {
    if (!m.isMesh || !/^room:(matte|gloss)/.test(m.name) || !m.geometry?.attributes.position)
      return;
    const pos = m.geometry.attributes.position,
      ix = m.geometry.index,
      count = ix ? ix.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      a.fromBufferAttribute(pos, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld);
      b.fromBufferAttribute(pos, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m.matrixWorld);
      c.fromBufferAttribute(pos, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m.matrixWorld);
      const lo = Math.min(a.y, b.y, c.y),
        hi = Math.max(a.y, b.y, c.y);
      if (hi < 0.09 || lo > 3.4) continue; // the floor and its inlays; the ceiling
      const x = (a.x + b.x + c.x) / 3,
        z = (a.z + b.z + c.z) / 3;
      n.subVectors(b, a).cross(c.sub(a));
      const area = n.length() / 2;
      n.normalize();
      // a wide upright face beyond the walkable floor is a wall
      if (hi - lo > 0.3 && area > 0.2) {
        if (n.z > 0.97 && z < minZ + 0.1 && z > minZ - 1.6) tally(north, z, area);
        if (n.x > 0.97 && x < minX + 0.1 && x > minX - 1.6) tally(west, x, area);
        if (n.x < -0.97 && x > maxX - 0.1 && x < maxX + 1.6) tally(east, x, area);
      }
      for (let s = 0; s < solids.length; s++) {
        const q = solids[s];
        if (Math.abs(x - q.x) < q.w / 2 - 0.015 && Math.abs(z - q.z) < q.d / 2 - 0.015)
          spans[s].push(lo, hi);
      }
    }
  });
  // the face with the most wall on it
  const face = (map, otherwise) => {
    let best = otherwise,
      most = 3; // square metres: less than that is a pillar or a cupboard
    for (const [k, area] of map)
      if (area > most) {
        most = area;
        best = k / 20;
      }
    return best;
  };
  const walls = {
    north: face(north, minZ - 0.36),
    west: face(west, minX - 0.36),
    east: face(east, maxX + 0.36),
  };
  // How high a solid reaches: what stands on the floor, and what stands on that. A lamp that
  // hangs over it, or a picture on the wall behind, is not part of it.
  const tops = spans.map((list, s) => {
    const q = solids[s],
      atWall =
        q.z - q.d / 2 < walls.north + 0.12 ||
        q.x - q.w / 2 < walls.west + 0.12 ||
        q.x + q.w / 2 > walls.east - 0.12;
    const order = [];
    for (let i = 0; i < list.length; i += 2) order.push(i);
    order.sort((i, j) => list[i] - list[j]);
    let top = ROOM_FLOOR;
    for (const i of order) {
      if (list[i] > top + 0.3) break;
      if (list[i + 1] > top) top = list[i + 1];
    }
    // (a counter against a wall is not as high as the wall)
    return Math.min(top, atWall ? 2.2 : 3.2);
  });
  const result = { walls, tops };
  measured.set(room.obj, result);
  return result;
}

/** A room of src/interiors.js: its floor, its three walls and its furniture. */
export function roomProbe(room) {
  const p = shared(),
    { walls, tops } = measureRoom(room),
    solids = room.solids || [];
  p.top = ROOM_FLOOR + 0.01;
  p.ground = () => ROOM_FLOOR;
  p.surface = () => HARD;
  p.slope = (x, z, out) => {
    out[0] = out[1] = 0;
  };
  p.locate = () => false;
  p.solid = p.inBox;
  p.normal = (id, x, y, z, out) => p.boxNormal(id, x, z, out);
  const far = 40;
  p.addBox(false, 0, walls.north - far, far * 2, far, -1, 9);
  p.addBox(false, walls.west - far, 0, far, far * 2, -1, 9);
  p.addBox(false, walls.east + far, 0, far, far * 2, -1, 9);
  for (let s = 0; s < solids.length; s++) {
    const q = solids[s];
    if (tops[s] > ROOM_FLOOR + 0.04) p.addBox(false, q.x, q.z, q.w / 2, q.d / 2, -1, tops[s]);
  }
  return p;
}
