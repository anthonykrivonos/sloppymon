import * as T from 'three';
import { groundPoolBatch } from './render/lamp-bank.js';
import {
  buildings,
  people,
  props,
  routes,
  height,
  deckHeight,
  shore,
  pathInfo,
  townInfo,
  inTown,
  roadDistance,
  noise,
  rand32,
  insideBuilding,
  clamp,
} from './atlas.js';
import { sites } from './expeditions.js';
import { displayName } from './locales/names/index.js';
import { makeBuilding, makeProp } from './art/scenery.js';
import { SIGN } from './art/scenery/structures.js';
import { makeGroundPool } from './render/lamp-pool.js';
import { fieldDepth, foliageView } from './render/field-batches.js';
import { carryCrownChart, crownMaterial } from './render/canopy-material.js';
import { surface, sceneryMaterial } from './render/surfaces.js';
import { copy } from './locales/world/index.js';
const box = new T.BoxGeometry(1, 1, 1);
const materials = new Map();
function pigment(color) {
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.88 }));
  return materials.get(color);
}
export function piece(g, geo, color, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0, ry = 0) {
  const m = new T.Mesh(geo, pigment(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(0, ry, rz);
  g.add(m);
  return m;
}
export function cube(g, c, x, y, z, w, h, d) {
  return piece(g, box, c, x, y, z, w, h, d);
}
// Both materials read the baked surface tags and the light level of the scene. Only foliage
// and rocks fade when they come between the camera and the player; buildings remain solid.
const bakedMat = sceneryMaterial(),
  softMat = sceneryMaterial({ sight: true });
const melts = /^p:(oak|pine|birch|forest|sakura|palm|deadTree|boulder|rock|bush|fern)|^arch$/,
  trees = /^(oak|pine|birch|forest|sakura|palm|deadTree)$/;
// Fuse each art prototype to a single indexed, vertex-coloured mesh before instancing.
// This preserves the shape and per-face paint without paying one draw per shingle or leaf.
// What the kit says about each vertex rides along: what its surface is made of (`surf`), which
// way its grain or its courses run (`flow`), and how it is lit from within after dark (`glow`).
// A part that says nothing is plain paint, with no direction and no light of its own.
const CLAY = surface('clay');
export function bake(group) {
  group.updateMatrixWorld(true);
  const geo = new T.BufferGeometry(),
    parts = [];
  let verts = 0,
    faces = 0;
  const told = { surf: false, flow: false, glow: false };
  group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry,
      p = g?.attributes.position;
    if (!p) return;
    let mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const push = (matrix, c) => {
      told.surf ||= !!g.attributes.surf;
      told.flow ||= !!g.attributes.flow;
      told.glow ||= !!g.attributes.glow;
      parts.push({ g, p, mat, matrix, vc: c });
      verts += p.count;
      faces += g.index?.count ?? p.count;
    };
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        let m = new T.Matrix4();
        o.getMatrixAt(i, m);
        let c = new T.Color(1, 1, 1);
        if (o.instanceColor) o.getColorAt(i, c);
        push(m.premultiply(o.matrixWorld), c);
      }
    } else push(o.matrixWorld, new T.Color(1, 1, 1));
  });
  const pos = new Float32Array(verts * 3),
    nor = new Float32Array(verts * 3),
    col = new Uint8Array(verts * 3),
    indices = verts > 65535 ? new Uint32Array(faces) : new Uint16Array(faces),
    surf = told.surf ? new Float32Array(verts * 4) : null,
    flow = told.flow ? new Float32Array(verts * 3) : null,
    glow = told.glow ? new Float32Array(verts) : null;
  const norm = new T.Matrix3(),
    tmp = new T.Vector3(),
    cn = new T.Color();
  let k = 0,
    j = 0;
  for (const { g, p, mat, matrix, vc } of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal,
      c = g.attributes.color,
      su = g.attributes.surf,
      fl = g.attributes.flow,
      gl = g.attributes.glow;
    norm.getNormalMatrix(matrix);
    cn.copy(mat?.color || new T.Color(1, 1, 1)).multiply(vc);
    let c0 = cn.r,
      c1 = cn.g,
      c2 = cn.b;
    for (let i = 0; i < p.count; i++) {
      let l = (k + i) * 3;
      tmp.fromBufferAttribute(p, i).applyMatrix4(matrix);
      pos[l] = tmp.x;
      pos[l + 1] = tmp.y;
      pos[l + 2] = tmp.z;
      tmp.fromBufferAttribute(n, i).applyNormalMatrix(norm);
      nor[l] = tmp.x;
      nor[l + 1] = tmp.y;
      nor[l + 2] = tmp.z;
      col[l] = clamp(c0 * (c?.getX(i) ?? 1)) * 255;
      col[l + 1] = clamp(c1 * (c?.getY(i) ?? 1)) * 255;
      col[l + 2] = clamp(c2 * (c?.getZ(i) ?? 1)) * 255;
      if (surf) {
        const q = (k + i) * 4;
        surf[q] = su ? su.getX(i) : CLAY[0];
        surf[q + 1] = su ? su.getY(i) : CLAY[1];
        surf[q + 2] = su ? su.getZ(i) : CLAY[2];
        surf[q + 3] = su ? su.getW(i) : CLAY[3];
      }
      if (flow && fl) {
        // A direction turns with the part it lies on, and stays a unit vector.
        tmp.fromBufferAttribute(fl, i);
        if (tmp.lengthSq() > 1e-12) tmp.transformDirection(matrix);
        flow[l] = tmp.x;
        flow[l + 1] = tmp.y;
        flow[l + 2] = tmp.z;
      }
      if (glow) glow[k + i] = gl ? gl.getX(i) : 0;
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      indices[j++] = k + (g.index?.getX(i) ?? i);
    k += p.count;
  }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3, true));
  if (surf) geo.setAttribute('surf', new T.BufferAttribute(surf, 4));
  if (flow) geo.setAttribute('flow', new T.BufferAttribute(flow, 3));
  if (glow) geo.setAttribute('glow', new T.BufferAttribute(glow, 1));
  carryCrownChart(geo, parts);
  geo.setIndex(new T.BufferAttribute(indices, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
export function made(group, material) {
  const g = bake(group);
  const mesh = new T.Mesh(g, material ?? (g.attributes.crownUv ? crownMaterial() : bakedMat));
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}
// Every lettered board in the world is drawn into one sheet and all of them are one mesh; their
// frames stand with the other props of their map cell. A sign then costs nothing more to draw.
// Each sign is lettered on both faces, so it reads the right way round from either side.
const BOARD = { ...SIGN, px: 410, py: 104, across: 4 };
function letterBoards(signs) {
  const labels = [...new Set(signs.map((s) => s.label))],
    { w, h, y, face, px, py, across } = BOARD,
    rows = Math.max(1, Math.ceil(labels.length / across)),
    canvas = document.createElement('canvas');
  canvas.width = px * across;
  canvas.height = py * rows;
  const p = canvas.getContext('2d');
  // One ground for the whole sheet: a board never picks up a neighbour's colour at its edge.
  p.fillStyle = '#344e43';
  p.fillRect(0, 0, canvas.width, canvas.height);
  p.lineWidth = 4;
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  labels.forEach((label, i) => {
    const x = (i % across) * px,
      top = Math.floor(i / across) * py;
    p.strokeStyle = '#ccb57e';
    p.strokeRect(x + 5, top + 5, px - 10, py - 10);
    p.fillStyle = '#f7e7ae';
    // A long name is set smaller, not squeezed.
    const text = displayName(label).toUpperCase(); // names: mixed
    p.font = 'bold 46px system-ui';
    const size = Math.min(46, (46 * (px - 40)) / Math.max(1, p.measureText?.(text).width ?? 0));
    p.font = `bold ${size.toFixed(1)}px system-ui`;
    p.fillText(text, x + px / 2, top + py / 2 + 2);
  });
  const sheet = new T.CanvasTexture(canvas);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.anisotropy = 4;
  const pos = [],
    nor = [],
    uv = [],
    index = [];
  signs.forEach((s, n) => {
    const i = labels.indexOf(s.label),
      u0 = (i % across) / across,
      v1 = 1 - Math.floor(i / across) / rows,
      u1 = u0 + 1 / across,
      v0 = v1 - 1 / rows,
      cos = Math.cos(s.rot),
      sin = Math.sin(s.rot);
    // The lettering lies a hair off each face of the frame's own panel. The back board is the
    // front one turned half round, so its words also run left to right.
    for (const side of [1, -1]) {
      for (const [lx, ly, u, v] of [
        [-w / 2, -h / 2, u0, v0],
        [w / 2, -h / 2, u1, v0],
        [w / 2, h / 2, u1, v1],
        [-w / 2, h / 2, u0, v1],
      ]) {
        const ax = lx * side,
          az = face * side;
        pos.push(s.x + ax * cos + az * sin, s.y + y + ly, s.z - ax * sin + az * cos);
        nor.push(sin * side, 0, cos * side);
        uv.push(u, v);
      }
      const k = (n * 2 + (side < 0 ? 1 : 0)) * 4;
      index.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const boards = new T.Mesh(geo, new T.MeshStandardMaterial({ map: sheet, roughness: 0.82 }));
  // They are spread over the whole map: never worth testing against the view.
  boards.frustumCulled = false;
  boards.receiveShadow = true;
  boards.name = 'Lettered signs';
  return boards;
}
// Planks wherever a trail runs beside or over water. Each rides at the graded level of the
// trail, so a bridge is a gentle ramp from bank to bank instead of steps down a river bank.
export const crossings = [];
for (const r of routes.filter((r) => !r.water))
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1],
      b = r.points[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.ceil(l / 1.05),
      at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      // Centre of a plank 0.22 m thick: its top is the deck surface, and never below the ground.
      deck = (t) => {
        const [x, z] = at(t);
        return Math.max((deckHeight(x, z, 0.5) ?? 1.25) - 0.11, height(x, z) - 0.06);
      };
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n,
        [x, z] = at(t);
      if (shore(x, z) < 4.2)
        crossings.push({
          x,
          z,
          rot: Math.atan2(b[0] - a[0], b[1] - a[1]),
          len: l / n + 0.02,
          y: deck(t),
          // The plank leans with the ramp: its rise per metre toward the far end of the stretch.
          lean: (deck(t + 0.5 / n) - deck(t - 0.5 / n)) / (l / n),
          post: j % 3 === 0,
        });
    }
  }
/** The height a character stands at: the ground, or the top of the planks on a deck. */
export function walkHeight(x, z) {
  const h = height(x, z),
    deck = deckHeight(x, z, 2.2);
  return deck === null ? Math.max(0.2, h) : Math.max(h, deck);
}
export function walkableGround(x, z, surf = false) {
  if (x < -123 || x > 246 || z < -129 || z > 242) return false;
  if (surf || shore(x, z) > -0.75) return true;
  const p = pathInfo(x, z);
  return !!p.route && !p.route.water && p.d < 2.1;
}
export function createSets(scene, low) {
  const cells = new Map(),
    cache = new Map(),
    buckets = [],
    obstacles = new Map();
  const dummy = new T.Object3D();
  const signs = [],
    airSources = [];
  let placed = null; // the last model set down: { key, x, y, z, rot, s }
  // A lettered sign: its frame is a prop of its cell, its board a patch of the one sheet.
  function sign(label, x, z, rot = 0) {
    const y = height(x, z);
    place('signframe', () => makeProp('signframe'), x, z, 1, rot, y, 62);
    signs.push({ label, x, y, z, rot });
  }
  // A solid shape from `low` to `high` metres above `ground`. One with low > 0 is overhead:
  // it stops the camera's line of sight but nobody walking underneath. A shape that stands on
  // the ground is solid all the way down, whatever the slope around it.
  function obs(x, z, rx, rz, high, rect = false, low = 0, ground = height(x, z)) {
    const o = {
      x,
      z,
      rx,
      rz,
      rect,
      overhead: low > 0,
      bottom: low > 0 ? ground + low : -Infinity,
      top: ground + high,
      // the model that stands here, when this is the footprint of the one just placed
      model: placed && placed.x === x && placed.z === z ? placed : null,
    };
    for (let a = Math.floor((x - rx - 1) / 10); a <= Math.floor((x + rx + 1) / 10); a++)
      for (let b = Math.floor((z - rz - 1) / 10); b <= Math.floor((z + rz + 1) / 10); b++) {
        let k = a + ',' + b;
        if (!obstacles.has(k)) obstacles.set(k, []);
        obstacles.get(k).push(o);
      }
  }
  function place(key, fn, x, z, s = 1, rot = 0, y = height(x, z), range = 105) {
    if (!cache.has(key)) cache.set(key, bake(fn()));
    const ix = Math.floor(x / 42),
      iz = Math.floor(z / 42),
      id = ix + ',' + iz + ':' + key;
    if (!cells.has(id)) cells.set(id, { ix, iz, key, matrices: [], range });
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    cells.get(id).matrices.push(dummy.matrix.clone());
    placed = { key, x, y, z, rot, s };
    return cache.get(key);
  }
  function pp(kind, x, z, s = 1, rot = 0, v = 0) {
    const ix = Math.floor(x / 42),
      iz = Math.floor(z / 42);
    if (/^(oak|birch|forest|pine|sakura|palm)$/.test(kind)) v = (v & 1) + 2 * ((ix + iz) & 1);
    else if (kind === 'bush' || kind === 'fern') v = (ix + 2 * iz) & 3;
    const key = 'p:' + kind + v,
      farKey = 'far:' + key;
    if (
      /^(oak|pine|birch|forest|sakura|palm|deadTree|shrub|bush|hedge|fern|grass|flowerbed)$/.test(
        kind,
      ) &&
      !cache.has(farKey)
    )
      cache.set(farKey, bake(makeProp(kind, { variant: v, far: true })));
    const y = height(x, z),
      shape = place(key, () => makeProp(kind, { variant: v }), x, z, s, rot, y);
    if (/^(oak|birch|forest|sakura)$/.test(kind)) {
      const b = shape.boundingBox;
      airSources.push({
        kind: kind === 'sakura' ? 'petal' : 'leaf',
        x,
        y: y + s * b.max.y * 0.76,
        z,
        radius: s * (b.max.x - b.min.x) * 0.5,
      });
    }
  }
  const rng = rand32(1908);
  // The style of a building comes from its name, so adding or moving a building leaves the
  // others, and the woods planted after them, as they were.
  const styleOf = (id) => {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    return (h >>> 0) % 7;
  };
  for (let i = 0; i < 41; i++) rng();
  for (const b of buildings) {
    place(
      'b:' + b.id,
      () =>
        makeBuilding(b.look || b.kind, { town: b.town, label: b.label, variant: styleOf(b.id) }),
      b.x,
      b.z,
      1,
      b.rot,
      height(b.x, b.z),
      156,
    );
    obs(b.x, b.z, b.w * 0.49, b.d * 0.49, 7.4, true);
    // These two pots belong to the actual Pallet houses; no floating mist over an arbitrary lawn.
    if (!b.look && (b.kind === 'home' || b.kind === 'rival')) {
      const dx = b.kind === 'home' ? 2.08 : -2.03,
        dz = -0.93,
        cs = Math.cos(b.rot),
        sn = Math.sin(b.rot);
      airSources.push({
        kind: 'plume',
        x: b.x + dx * cs + dz * sn,
        z: b.z - dx * sn + dz * cs,
        y: height(b.x, b.z) + (b.kind === 'home' ? 6.59 : 6.47),
      });
    }
    if (['gym', 'lab', 'center', 'mart', 'league'].includes(b.kind)) {
      sign(
        b.kind === 'lab'
          ? copy('setpieces.labSign')
          : b.kind === 'gym'
            ? b.label // the gym's own place ID (`Pewter Gym`), never one made from the town's name
            : b.kind === 'center'
              ? 'SloppyMon Center'
              : b.kind === 'mart'
                ? 'Sloppy Mart'
                : 'Indigo League',
        b.door.x + 0.3 * b.w,
        b.door.z + 0.1,
        0.02,
      );
    }
  }
  for (const p of props) {
    if (p.kind === 'sign') sign(p.label || copy('setpieces.trailSign'), p.x, p.z, p.rot);
    else {
      pp(p.kind, p.x, p.z, p.scale, p.rot, 0);
      // What a town plan sets down is solid: half-length, half-depth and height of each kind
      // at scale 1. A planted tree blocks with its trunk, like the trees of the woods.
      const size = p.scale || 1,
        solid =
          {
            bench: [1.22, 0.36, 1.1],
            well: [1, 1, 1.1],
            lamp: [0.22, 0.22, 2.65],
            mailbox: [0.22, 0.22, 1.1],
            crate: [0.22, 0.22, 1.1],
            barrel: [0.22, 0.22, 1.1],
            fence: [1.31, 0.1, 1.2],
            statue: [0.5, 0.5, 1.8],
            tomb: [0.42, 0.2, 1],
            fountain: [1.7, 1.7, 1.6],
            pond: [2, 2, 0.4],
          }[p.kind] || (trees.test(p.kind) ? [0.48, 0.48, 4] : null);
      if (solid) {
        const [rx, rz, tall] = solid.map((v) => v * size),
          cos = Math.abs(Math.cos(p.rot)),
          sin = Math.abs(Math.sin(p.rot));
        obs(p.x, p.z, cos * rx + sin * rz, sin * rx + cos * rz, tall, !trees.test(p.kind));
      }
    }
  }
  // Towns are planted by their plans in src/towns.js; only the country between them is seeded.
  const occupied = [];
  function canPlant(x, z) {
    if (
      sites.some((s) => Math.hypot(s.x - x, s.z - z) < 2.6) ||
      // Nobody stands in a tree, or behind one from where they are spoken to.
      people.some((n) => Math.hypot(n.x - x, n.z - z) < 2.2) ||
      insideBuilding(x, z, 1.4) ||
      shore(x, z) < 2.9 ||
      roadDistance(x, z) < 2.4 ||
      inTown(x, z, 1.5, 19.5)
    )
      return false;
    return true;
  }
  // Each place in the woods draws its own numbers, from where it is on the map. A change to a
  // town plan, a trail or a building then only adds or removes the trees it touches: the rest
  // of the forest stands exactly where it stood.
  let row = 0;
  for (let z = -124; z < 236; z += 5.7, row++)
    for (let x = -119, column = 0; x < 247; x += 5.7, column++) {
      const rng = rand32(190801 + row * 7919 + column * 104729);
      let px = x + rng() * 4.8,
        pz = z + rng() * 4.8,
        forest = Math.hypot((px + 3) / 24, (pz + 20) / 39) < 1,
        thicket = noise(px * 0.045, pz * 0.045),
        p = pathInfo(px, pz);
      if (!canPlant(px, pz) || rng() > (forest ? 0.9 : 0.22 + thicket * 0.39)) continue;
      const high = height(px, pz) > 13,
        coast = shore(px, pz) < 8,
        roll = forest || high || (!coast && thicket <= 0.6) ? rng() : 0,
        ti = townInfo(px, pz),
        alpine =
          high ||
          ti.town.id === 'indigo' ||
          ['mountain', 'cave', 'plateau'].includes(p.route?.biome);
      let kind = forest
        ? 'forest'
        : alpine
          ? roll < 0.8
            ? 'pine'
            : 'birch'
          : coast
            ? pz > 140 || (px > 40 && pz > 50)
              ? 'palm'
              : 'birch'
            : ti.town.id === 'celadon' && ti.d < 46
              ? 'sakura'
              : thicket > 0.6 || roll < 0.5
                ? 'oak'
                : 'birch';
      let scale = (forest ? 0.95 : 0.75) + rng() * (forest ? 0.4 : 0.53);
      if (p.route?.biome === 'cave' && p.d < 12) {
        kind = 'boulder';
        scale = 0.8 + rng() * 1.9;
      }
      if (kind !== 'boulder' && pz > 179 && townInfo(px, pz).town.id === 'cinnabar') kind = 'palm';
      pp(kind, px, pz, scale, rng() * 6.28, rng() > 0.5 ? 1 : 0);
      obs(
        px,
        pz,
        kind === 'boulder' ? scale : 0.48 * scale,
        kind === 'boulder' ? scale : 0.48 * scale,
        4 * scale,
      );
    }
  // Hand-planted verges and banks, not a uniformly random forest.
  for (const [x, z, k, sz] of [
    [-14, 82, 'oak', 1.13],
    [14, 80, 'birch', 1.1],
    [-18, 93, 'oak', 1.14],
    [17, 106, 'oak', 0.92],
    [-7, 112, 'birch', 0.96],
    [15, 68, 'oak', 1.18],
    [-10, 59, 'birch', 1.04],
    [9, 51, 'oak', 0.95],
    [-7, 80, 'flowerbed', 1.6],
    [4.3, 78, 'flowerbed', 1.3],
    [-13, 103, 'flowerbed', 1.5],
    [46, -77, 'crystal', 1.4],
    [58, -86, 'crystal', 1.1],
    [77, -79, 'crystal', 1.3],
    [216, -55, 'crystal', 1.3],
    [220, -68, 'crystal', 1.2],
  ]) {
    pp(k, x, z, sz, rng() * 6.28);
    if (['oak', 'birch'].includes(k)) obs(x, z, 0.55, 0.55, 4.8);
  }
  // The undergrowth likewise: each of its 1300 places has numbers of its own.
  for (let i = 0; i < 1300; i++) {
    const rng = rand32(5000011 + i * 9973);
    let x = -116 + rng() * 355,
      z = -125 + rng() * 365,
      sh = shore(x, z),
      r = roadDistance(x, z);
    if (sh < -2 || r < 0.65 || insideBuilding(x, z, 0.6) || inTown(x, z, 4, 17)) continue;
    const c =
      sh < 4
        ? 'rock'
        : height(x, z) > 14
          ? rng() < 0.42
            ? 'boulder'
            : 'rock'
          : rng() < 0.53
            ? noise(x * 0.31 + 9, z * 0.31) > 0.55
              ? 'bush'
              : 'fern'
            : rng() < 0.45
              ? 'rock'
              : 'flowerbed';
    pp(c, x, z, 0.55 + rng() * (c === 'boulder' ? 1.65 : 1), rng() * 6.28, rng() < 0.5 ? 0 : 1);
  }
  for (const [x, z, rot] of [
    [47, -80, -0.62],
    [74, -78, 0.72],
    [204, -81, 1.08],
    [216, -56, -0.2],
    [-92, -32, 0.67],
  ]) {
    place('arch', () => makeProp('arch'), x, z, 1, rot, height(x, z) - 0.42, 132);
    // The arch is a tunnel of boulders, each about 2.3 m across and 7 m deep. Those standing on
    // the ground are walls; the ones overhead only stop the camera from ending up inside rock.
    // Heights are measured from the floor of the passage, not from the slope each rock sits on.
    const floor = height(x, z),
      rock = (lx, lz, low, high) =>
        obs(
          x + lx * Math.cos(rot) + lz * Math.sin(rot),
          z - lx * Math.sin(rot) + lz * Math.cos(rot),
          2.3,
          2.3,
          high,
          false,
          low,
          floor,
        );
    for (let i = 0; i <= 10; i++) {
      const turn = (i * Math.PI) / 10,
        lx = 5.75 * Math.cos(turn),
        ly = 5.5 * Math.sin(turn);
      for (const lz of [-2.6, 0, 2.6]) rock(lx, lz, ly < 2 ? 0 : Math.max(1.9, ly - 2.7), ly + 2.4);
    }
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++) rock(side * (6 + j * 0.7), -2 + j * 0.8, 0, 4);
  }
  const millX = -24,
    millZ = 75;
  place('windmill', () => makeProp('windmill'), millX, millZ, 1, 0.38, height(millX, millZ), 167);
  let sails = made(makeProp('sails'));
  sails.position.set(
    millX + Math.sin(0.38) * 2.42,
    height(millX, millZ) + 6.4,
    millZ + Math.cos(0.38) * 2.42,
  );
  sails.rotation.order = 'YXZ';
  sails.rotation.y = 0.38;
  scene.add(sails);
  obs(millX, millZ, 2.7, 2.7, 8);
  place('lighthouse', () => makeProp('lighthouse'), -20, 119, 1, 0.14, height(-20, 119), 180);
  obs(-20, 119, 2.1, 2.1, 11);
  place('lighthouse', () => makeProp('lighthouse'), 160, 76, 0.82, 0, height(160, 76), 180);
  obs(160, 76, 1.75, 1.75, 9);
  place('liner', () => makeProp('liner'), 149, 86, 1.1, 1.18, -0.15, 180);
  for (const offset of [1.1, 3.8])
    airSources.push({
      kind: 'plume',
      x: 149 + 1.1 * offset * Math.sin(1.18),
      y: -0.15 + 7.02 * 1.1,
      z: 86 + 1.1 * offset * Math.cos(1.18),
    });
  // The hull, as a row of overlapping circles along its keel, so nobody surfs through the ship.
  for (let along = -9; along <= 9.5; along += 3.7)
    obs(149 + along * 1.1 * Math.sin(1.18), 86 + along * 1.1 * Math.cos(1.18), 3.7, 3.7, 9);
  for (const [x, z, len] of [
    [-0.7, 118, 14],
    [143, 74, 17],
    [-5, 221, 13],
    [70, 144, 14],
  ])
    place('dock' + len, () => makeProp('pier', { length: len }), x, z, 1, 0, 1.02);
  // A pier on the other side of Kanto must not force every bridge into this eye or shadow map.
  const decks = new Map();
  let plankPart = 0;
  for (const b of crossings) {
    const key = Math.floor(b.x / 28) + ',' + Math.floor(b.z / 28);
    if (!decks.has(key)) decks.set(key, new T.Group());
    const walkway = decks.get(key);
    const plank = makeProp('plank', {
      length: b.len / Math.cos(Math.atan(b.lean)),
      variant: plankPart++,
    });
    plank.position.set(b.x, b.y, b.z);
    walkway.add(plank);
    plank.rotation.order = 'YXZ';
    plank.rotation.set(-Math.atan(b.lean), b.rot, 0);
    if (b.post)
      for (const s of [-1, 1]) {
        const x = b.x + s * 1.8 * Math.cos(b.rot),
          z = b.z - s * 1.8 * Math.sin(b.rot);
        // Posts run from the rail down into the bank or the water.
        const foot = Math.min(height(x, z), 0) - 0.25,
          head = b.y + 0.86;
        const post = makeProp('bridgepost', { height: head - foot });
        post.position.set(x, foot, z);
        walkway.add(post);
        plankPart++;
      }
  }
  for (const deck of decks.values()) scene.add(made(deck));
  scene.add(letterBoards(signs));
  // Short white garden fences frame the opening, without obstructing the through road.
  for (const [x, z, n] of [
    [-15.4, 94, 3],
    [4.6, 91, 1],
    [10.4, 91, 2],
    [-13, 108.8, 3],
    [-13.2, 82, 3],
    [4.8, 81, 3],
  ])
    for (let j = 0; j < n; j++) pp('fence', x + j * 2.08, z, 0.83, 0);
  const depth = fieldDepth(scene, low),
    plants = new Map();
  for (const { matrices, key, ix, iz, range } of cells.values()) {
    const close = cache.get(key),
      far = cache.get('far:' + key),
      material = close.attributes.crownUv
        ? crownMaterial(true)
        : melts.test(key)
          ? softMat
          : bakedMat,
      x = (ix + 0.5) * 42,
      z = (iz + 0.5) * 42;
    for (const m of matrices) depth.add(close, far, m);
    if (far) {
      if (!plants.has(key)) plants.set(key, { key, near: close, far, material, rows: [] });
      const { rows } = plants.get(key);
      for (const matrix of matrices)
        rows.push({ matrix, cx: x, cz: z, range: range + (low ? -16 : 8) });
    } else {
      const m = new T.InstancedMesh(close, material, matrices.length);
      matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix));
      m.computeBoundingSphere();
      m.receiveShadow = true;
      m.visible = false;
      scene.add(m);
      buckets.push({ m, x, z, range });
    }
  }
  cells.clear();
  depth.finish();
  const plantFocus = foliageView(scene, plants, low);
  function blocked(x, z, pad = 0.38, y = null) {
    const near = obstacles.get(Math.floor(x / 10) + ',' + Math.floor(z / 10));
    if (!near) return false;
    for (const o of near) {
      if (y === null ? o.overhead : y > o.top || y < o.bottom) continue;
      let dx = x - o.x,
        dz = z - o.z;
      if (
        o.rect
          ? Math.abs(dx) < o.rx + pad && Math.abs(dz) < o.rz + pad
          : (dx * dx) / (o.rx + pad) ** 2 + (dz * dz) / (o.rz + pad) ** 2 < 1
      )
        return true;
    }
    return false;
  }
  /** The solid shapes within r metres of a point, into `out`: { x, z, rx, rz, rect, bottom, top,
   * model: { key, x, y, z, rot, s } | null }.
   * For something that must know where their faces are, not only whether a point is inside. */
  function around(x, z, r, out) {
    out.length = 0;
    for (let a = Math.floor((x - r) / 10); a <= Math.floor((x + r) / 10); a++)
      for (let b = Math.floor((z - r) / 10); b <= Math.floor((z + r) / 10); b++) {
        const near = obstacles.get(a + ',' + b);
        if (!near) continue;
        for (const o of near)
          if (Math.abs(o.x - x) < o.rx + r && Math.abs(o.z - z) < o.rz + r && !out.includes(o))
            out.push(o);
      }
    return out;
  }
  // After dark each street lamp gets a warm halo and a pool of light on the ground. They are
  // additive pictures, not real lights: twenty lamps would otherwise cost twenty light sources.
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const ink = glow.getContext('2d'),
    fade = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,226,160,1)');
  fade.addColorStop(0.22, 'rgba(255,200,120,.62)');
  fade.addColorStop(0.6, 'rgba(255,176,96,.16)');
  fade.addColorStop(1, 'rgba(255,170,90,0)');
  ink.fillStyle = fade;
  ink.fillRect(0, 0, 64, 64);
  const glowMap = new T.CanvasTexture(glow),
    lit = {
      map: glowMap,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    },
    haloPaint = new T.SpriteMaterial({ ...lit, opacity: 0 }),
    poolPaint = new T.MeshBasicMaterial({ ...lit, opacity: 0 }),
    pools = [],
    lamplight = new T.Group();
  lamplight.visible = false;
  scene.add(lamplight);
  for (const lamp of props.filter((p) => p.kind === 'lamp')) {
    const ground = height(lamp.x, lamp.z),
      halo = new T.Sprite(haloPaint),
      pool = makeGroundPool(lamp.x, lamp.z, 4.2, poolPaint);
    halo.position.set(lamp.x, ground + 3 * lamp.scale, lamp.z);
    halo.scale.setScalar(2.1);
    lamplight.add(halo);
    pools.push(pool);
  }
  const bank = groundPoolBatch(pools, poolPaint);
  if (bank) {
    lamplight.add(bank.mesh);
    const prior = scene.onBeforeRender;
    scene.onBeforeRender = function (r, s, camera, ...args) {
      prior.call(this, r, s, camera, ...args);
      if (lamplight.visible) bank.select(camera);
    };
  }
  let lastX = Infinity,
    lastZ = Infinity;
  function update(x, z, t, night = 0) {
    sails.rotation.z = 0.5 + t * 0.19;
    // Lamps come on at dusk and are fully lit at night.
    const glowing = Math.min(1, Math.max(0, (night - 0.25) / 0.45));
    lamplight.visible = glowing > 0.01;
    haloPaint.opacity = glowing * 0.7;
    poolPaint.opacity = glowing * 0.42;
    plantFocus(x, z);
    if (Math.hypot(x - lastX, z - lastZ) < 3) return;
    lastX = x;
    lastZ = z;
    depth.update(x, z);
    for (const b of buckets) b.m.visible = Math.hypot(x - b.x, z - b.z) < b.range + (low ? -16 : 8);
  }
  /** The baked model of a placement's `key`, as it is drawn (see `around`: an obstacle's `model`). */
  const shape = (key) => cache.get(key) || null;
  return { blocked, around, shape, update, airSources, signs }; // battle staging avoids the drawn signboards
}
