import * as T from 'three';
import {
  buildings,
  people,
  props,
  townById,
  towns,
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
import { nearFade } from './dissolve.js';
import { makeBuilding, makeProp } from './art/scenery.js';
const box = new T.BoxGeometry(1, 1, 1),
  ball = new T.SphereGeometry(1, 12, 8),
  cone = new T.ConeGeometry(1, 1, 12),
  cyl = new T.CylinderGeometry(1, 1, 1, 14),
  v3 = new T.Vector3();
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
const cylinder = (g, c, x, y, z, r, h) => piece(g, cyl, c, x, y, z, r, h, r);
function rod(g, a, b, r, color) {
  let start = new T.Vector3(...a),
    end = new T.Vector3(...b),
    m = piece(g, cyl, color, 0, 0, 0, r, start.distanceTo(end), r);
  m.position.addVectors(start, end).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize());
  return m;
}
const paint = () =>
  new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91, side: T.DoubleSide });
const bakedMat = paint();
// Trees and boulders use this paint: a crown or rock that comes between the camera and the
// player dissolves, right at the lens and all along the line of sight, instead of hiding them.
// Buildings stay solid; the camera stays out.
const softMat = nearFade(paint(), 1.4, 4.2, true);
const melts = /^p:(oak|pine|birch|sakura|palm|deadTree|boulder)|^arch$/;
// Fuse each art prototype to a single indexed, vertex-coloured mesh before instancing.
// This preserves the shape and per-face paint without paying one draw per shingle or leaf.
export function bake(group) {
  group.updateMatrixWorld(true);
  const geo = new T.BufferGeometry(),
    parts = [];
  let verts = 0,
    faces = 0;
  group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry,
      p = g?.attributes.position;
    if (!p) return;
    let mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const push = (matrix, c) => {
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
    indices = verts > 65535 ? new Uint32Array(faces) : new Uint16Array(faces);
  const norm = new T.Matrix3(),
    tmp = new T.Vector3(),
    cn = new T.Color();
  let k = 0,
    j = 0;
  for (const { g, p, mat, matrix, vc } of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal,
      c = g.attributes.color;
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
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      indices[j++] = k + (g.index?.getX(i) ?? i);
    k += p.count;
  }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3, true));
  geo.setIndex(new T.BufferAttribute(indices, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
export function made(group) {
  const mesh = new T.Mesh(bake(group), bakedMat);
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}
function mill() {
  const g = new T.Group();
  piece(g, new T.CylinderGeometry(2, 3.0, 7, 14), '#e8cf9b', 0, 3.5, 0);
  cylinder(g, '#80664d', 0, 0.5, 0, 3.05, 0.92);
  piece(g, cone, '#557875', 0, 8.3, 0, 2.68, 2.8, 2.68);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    rod(
      g,
      [2.85 * Math.sin(a), 0.6, 2.85 * Math.cos(a)],
      [1.98 * Math.sin(a), 6.9, 1.98 * Math.cos(a)],
      0.075,
      '#a78d65',
    );
  }
  cube(g, '#705747', 0, 1.36, 2.76, 1.18, 2.4, 0.28);
  return g;
}
function blades() {
  const g = new T.Group();
  for (let i = 0; i < 4; i++) {
    const arm = new T.Group();
    g.add(arm);
    arm.rotation.z = (i * Math.PI) / 2;
    cube(arm, '#745a42', 0, 2.05, 0, 0.13, 4.6, 0.16);
    cube(arm, '#e8d5a8', 0.34, 2.62, 0.01, 0.63, 2.8, 0.09);
    for (let j = 0; j < 6; j++) cube(arm, '#af9871', 0.35, 1.3 + j * 0.5, 0.09, 0.72, 0.048, 0.08);
    cube(arm, '#917351', 0.68, 2.62, 0.09, 0.065, 2.85, 0.08);
  }
  piece(g, ball, '#91694b', 0, 0, 0.11, 0.28, 0.28, 0.21);
  return g;
}
function liner() {
  const g = new T.Group(),
    hull = new T.Shape();
  hull.moveTo(0, -11);
  hull.bezierCurveTo(-2, -10, -3.5, -7, -3.5, -4);
  hull.lineTo(-3.5, 7);
  hull.quadraticCurveTo(-2.9, 10, 0, 11.8);
  hull.quadraticCurveTo(2.9, 10, 3.5, 7);
  hull.lineTo(3.5, -4);
  hull.quadraticCurveTo(3.5, -9, 0, -11);
  const hullGeo = new T.ExtrudeGeometry(hull, {
    depth: 2.5,
    bevelEnabled: true,
    bevelThickness: 0.38,
    bevelSize: 0.32,
    bevelSegments: 2,
    curveSegments: 8,
  });
  hullGeo.rotateX(-Math.PI / 2);
  piece(g, hullGeo, '#254859', 0, 0, 0);
  cube(g, '#cc7653', 0, 0.41, 0, 7.32, 0.35, 13.2);
  cube(g, '#d5b28a', 0, 2.72, 0, 6.7, 0.36, 16.2);
  cube(g, '#f0e7cf', 0, 3.66, 0, 5.35, 1.8, 11.8);
  cube(g, '#75a6a1', 0, 4.67, 0, 5.8, 0.25, 12.5);
  cube(g, '#f7ead1', 0, 5.3, -2, 4.25, 1.1, 5.5);
  cube(g, '#e7cc82', 0, 5.97, -2, 4.75, 0.23, 6.2);
  for (let side of [-1, 1])
    for (let j = 0; j < 8; j++) {
      cube(g, '#4a707b', side * 2.69, 3.8, -4.8 + j * 1.38, 0.08, 0.63, 0.84);
      rod(g, [side * 3.17, 2.7, -7 + j * 2], [side * 3.17, 3.49, -7 + j * 2], 0.045, '#f4e6c8');
    }
  for (let side of [-1, 1])
    rod(g, [side * 3.17, 3.45, -8], [side * 3.17, 3.45, 7.9], 0.055, '#e5d8bb');
  for (let z of [1.1, 3.8]) {
    cylinder(g, '#bb5c49', 0, 5.75, z, 0.63, 2.3);
    cylinder(g, '#374f53', 0, 6.83, z, 0.65, 0.37);
  }
  rod(g, [0, 3, -8], [0, 10, -8], 0.09, '#846f51');
  rod(g, [0, 9.6, -8], [0, 4, -2], 0.031, '#6c6c60');
  const flag = cube(g, '#de6b4f', 0.52, 9.73, -8, 1.13, 0.52, 0.055);
  flag.rotation.z = 0.1;
  return g;
}
function lighthouse() {
  const g = new T.Group();
  piece(g, new T.CylinderGeometry(1.35, 2.05, 9, 16), '#f0e3c7', 0, 4.5, 0);
  piece(g, new T.CylinderGeometry(1.56, 1.72, 2.1, 16), '#bd6253', 0, 5.1, 0);
  cylinder(g, '#5c7878', 0, 9.15, 0, 1.78, 0.35);
  cylinder(g, '#eec572', 0, 9.94, 0, 1.04, 1.3);
  for (let i = 0; i < 8; i++)
    rod(
      g,
      [Math.sin(i * 0.785) * 1.12, 9.2, Math.cos(i * 0.785) * 1.12],
      [Math.sin(i * 0.785) * 1.12, 10.7, Math.cos(i * 0.785) * 1.12],
      0.085,
      '#50656a',
    );
  piece(g, cone, '#ba654f', 0, 11.18, 0, 1.6, 1.38, 1.6);
  return g;
}
function caveArch() {
  const g = new T.Group();
  const rng = rand32(842);
  const base = new T.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 11; i++) {
    const a = (i * Math.PI) / 10,
      x = 5.75 * Math.cos(a),
      y = 5.5 * Math.sin(a);
    const m = piece(
      g,
      base,
      ['#988f79', '#ada78b', '#939580', '#82826b'][i % 4],
      x,
      y,
      0,
      1.7 + rng() * 0.8,
      1.5 + rng() * 0.7,
      3 + rng() * 1.2,
    );
    m.rotation.z = a * 0.4;
    m.rotation.y = rng() * 0.8;
  }
  for (let side of [-1, 1])
    for (let j = 0; j < 4; j++)
      piece(g, base, '#8e917b', side * (6 + j * 0.7), 1.3, -2 + j * 0.8, 2.1, 2.2, 2.2);
  return g;
}
function pier(len = 12, w = 3.0) {
  const g = new T.Group();
  for (let i = 0; i < len; i++) {
    cube(g, i % 3 === 0 ? '#cba475' : '#b7946e', 0, 0, i * 0.68, w, 0.23, 0.65);
    if (i % 4 === 0)
      for (let s of [-1, 1]) {
        cylinder(g, '#876f54', s * (w * 0.5 - 0.11), -0.62, i * 0.68, 0.125, 2.6);
        cube(g, '#ead7a7', s * (w * 0.5 - 0.11), 0.7, i * 0.68, 0.28, 0.12, 0.28);
      }
  }
  return g;
}
function cityDecor() {
  const g = new T.Group();
  cylinder(g, '#8f9990', 0, 0.11, 0, 1.77, 0.22);
  cylinder(g, '#ccd0b2', 0, 0.33, 0, 1.4, 0.26);
  cylinder(g, '#7db9b2', 0, 0.48, 0, 1.17, 0.12);
  cylinder(g, '#8faaa0', 0, 0.96, 0, 0.25, 0.88);
  piece(g, ball, '#b3d8bd', 0, 1.52, 0, 0.43, 0.5, 0.43);
  return g;
}
function trailPost(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 104;
  const p = canvas.getContext('2d');
  p.fillStyle = '#344e43';
  p.fillRect(0, 0, 512, 104);
  p.strokeStyle = '#ccb57e';
  p.lineWidth = 4;
  p.strokeRect(5, 5, 502, 94);
  p.fillStyle = '#f7e7ae';
  p.font = 'bold 41px system-ui';
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.fillText(name.toUpperCase(), 256, 54, 470);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const g = new T.Group();
  let m = new T.Mesh(new T.PlaneGeometry(2.5, 0.51), new T.MeshBasicMaterial({ map: tex }));
  m.position.y = 1.6;
  g.add(m);
  // A plain board behind the lettering, so the back of a sign does not show mirrored writing.
  cube(g, '#3b5548', 0, 1.6, -0.03, 2.5, 0.51, 0.05);
  for (let x of [-0.83, 0.83]) cube(g, '#8c7255', x, 0.82, -0.1, 0.14, 1.64, 0.14);
  return g;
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
  const fixed = [];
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
  }
  function pp(kind, x, z, s = 1, rot = 0, v = 0) {
    place('p:' + kind + v, () => makeProp(kind, { variant: v }), x, z, s, rot);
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
    const t = townById[b.town];
    place(
      'b:' + b.id,
      () => makeBuilding(b.kind, { town: b.town, label: b.label, variant: styleOf(b.id) }),
      b.x,
      b.z,
      1,
      b.rot,
      height(b.x, b.z),
      156,
    );
    obs(b.x, b.z, b.w * 0.49, b.d * 0.49, 7.4, true);
    if (['gym', 'lab', 'center', 'mart', 'league'].includes(b.kind)) {
      const sign = trailPost(
        b.kind === 'lab'
          ? 'Oak Laboratory'
          : b.kind === 'gym'
            ? t.name.split(' ')[0] + ' Gym'
            : b.kind === 'center'
              ? 'Pokémon Center'
              : b.kind === 'mart'
                ? 'Poké Mart'
                : 'Indigo League',
      );
      sign.position.set(b.door.x + 0.3 * b.w, height(b.door.x, b.door.z), b.door.z + 0.1);
      sign.rotation.y = 0.02;
      scene.add(sign);
      fixed.push(sign);
    }
  }
  for (const p of props) {
    if (p.kind === 'sign') {
      let s = trailPost(p.label || 'Kanto trail');
      s.position.set(p.x, height(p.x, p.z), p.z);
      s.rotation.y = p.rot;
      scene.add(s);
      fixed.push(s);
    } else {
      pp(p.kind, p.x, p.z, p.scale, p.rot, 0);
      if (['bench', 'well', 'lamp', 'mailbox', 'crate', 'barrel'].includes(p.kind)) {
        const rx = p.kind === 'bench' ? 1.22 : p.kind === 'well' ? 1.0 : 0.22,
          rz = p.kind === 'bench' ? 0.36 : rx;
        obs(
          p.x,
          p.z,
          Math.abs(Math.cos(p.rot)) * rx + Math.abs(Math.sin(p.rot)) * rz,
          Math.abs(Math.sin(p.rot)) * rx + Math.abs(Math.cos(p.rot)) * rz,
          p.kind === 'lamp' ? 2.65 : 1.1,
          true,
        );
      }
    }
  }
  for (const t of towns) {
    let city = t.id !== 'pallet' && t.id !== 'indigo';
    for (const [dx, dz] of [
      [-16, -12],
      [-16, 1],
      [17, 2],
      [15, 12],
      [-16, 15],
      [5, -16],
    ]) {
      const x = t.x + dx,
        z = t.z + dz;
      if (insideBuilding(x, z, 0.7) || shore(x, z) < 3 || roadDistance(x, z) < 1.35) continue;
      const kind =
        t.id === 'cinnabar' || t.id === 'vermilion'
          ? 'palm'
          : t.id === 'celadon' || t.id === 'fuchsia' || t.id === 'lavender'
            ? 'sakura'
            : dx > 0
              ? 'oak'
              : 'birch';
      pp(kind, x, z, 0.86 + rng() * 0.2, rng() * 6.28, dx > 0 ? 1 : 0);
      obs(x, z, 0.56, 0.56, 4.2);
    }
    if (city) {
      for (const [dx, dz] of [
        [4, 4],
        [-5, 1],
        [3, 13],
      ])
        if (!insideBuilding(t.x + dx, t.z + dz, 0.4))
          pp('flowerbed', t.x + dx, t.z + dz, 0.94, rng() * 0.15);
      if (['cerulean', 'celadon', 'saffron'].includes(t.id))
        place('fountain', cityDecor, t.x + 4, t.z + 0.4, 1, 0);
    }
  }
  const occupied = [];
  function canPlant(x, z) {
    if (
      sites.some((s) => Math.hypot(s.x - x, s.z - z) < 2.6) ||
      insideBuilding(x, z, 1.4) ||
      shore(x, z) < 2.9 ||
      roadDistance(x, z) < 2.4 ||
      inTown(x, z, 1.5, 19.5)
    )
      return false;
    return true;
  }
  for (let z = -124; z < 236; z += 5.7)
    for (let x = -119; x < 247; x += 5.7) {
      let px = x + rng() * 4.8,
        pz = z + rng() * 4.8,
        forest = Math.hypot((px + 3) / 24, (pz + 20) / 39) < 1,
        thicket = noise(px * 0.045, pz * 0.045),
        p = pathInfo(px, pz);
      if (!canPlant(px, pz) || rng() > (forest ? 0.9 : 0.22 + thicket * 0.39)) continue;
      let kind = forest
        ? rng() < 0.67
          ? 'oak'
          : 'pine'
        : height(px, pz) > 13
          ? rng() < 0.85
            ? 'pine'
            : 'birch'
          : shore(px, pz) < 8
            ? pz > 140
              ? 'palm'
              : 'birch'
            : thicket > 0.6
              ? 'oak'
              : rng() < 0.43
                ? 'pine'
                : 'birch';
      let scale = (forest ? 1.02 : 0.75) + rng() * 0.53;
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
  for (let i = 0; i < 1300; i++) {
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
            ? 'fern'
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
    place('arch', caveArch, x, z, 1, rot, height(x, z) - 0.42, 132);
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
  place('windmill', mill, millX, millZ, 1, 0.38, height(millX, millZ), 167);
  let sails = made(blades());
  sails.position.set(
    millX + Math.sin(0.38) * 2.42,
    height(millX, millZ) + 6.4,
    millZ + Math.cos(0.38) * 2.42,
  );
  sails.rotation.order = 'YXZ';
  sails.rotation.y = 0.38;
  scene.add(sails);
  obs(millX, millZ, 2.7, 2.7, 8);
  place('lighthouse', lighthouse, -20, 119, 1, 0.14, height(-20, 119), 180);
  obs(-20, 119, 2.1, 2.1, 11);
  place('lighthouse', lighthouse, 160, 76, 0.82, 0, height(160, 76), 180);
  obs(160, 76, 1.75, 1.75, 9);
  place('liner', liner, 149, 86, 1.1, 1.18, -0.15, 180);
  // The hull, as a row of overlapping circles along its keel, so nobody surfs through the ship.
  for (let along = -9; along <= 9.5; along += 3.7)
    obs(149 + along * 1.1 * Math.sin(1.18), 86 + along * 1.1 * Math.cos(1.18), 3.7, 3.7, 9);
  for (const [x, z, len] of [
    [-0.7, 118, 14],
    [143, 74, 17],
    [-5, 221, 13],
    [70, 144, 14],
  ])
    place('dock' + len, () => pier(len), x, z, 1, 0, 1.02);
  const walkway = new T.Group();
  for (const b of crossings) {
    const plank = cube(
      walkway,
      '#bca580',
      b.x,
      b.y,
      b.z,
      3.85,
      0.22,
      b.len / Math.cos(Math.atan(b.lean)),
    );
    plank.rotation.order = 'YXZ';
    plank.rotation.set(-Math.atan(b.lean), b.rot, 0);
    if (b.post)
      for (const s of [-1, 1]) {
        const x = b.x + s * 1.8 * Math.cos(b.rot),
          z = b.z - s * 1.8 * Math.sin(b.rot);
        // Posts run from the rail down into the bank or the water.
        const foot = Math.min(height(x, z), 0) - 0.25,
          head = b.y + 0.86;
        cylinder(walkway, '#887b63', x, (head + foot) / 2, z, 0.12, head - foot);
        cube(walkway, '#ded0a2', x, b.y + 0.87, z, 0.29, 0.12, 0.29);
      }
  }
  scene.add(made(walkway));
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
  for (const cell of cells.values()) {
    const { matrices, key, ix, iz, range } = cell,
      m = new T.InstancedMesh(
        cache.get(key),
        melts.test(key) ? softMat : bakedMat,
        matrices.length,
      );
    for (let i = 0; i < matrices.length; i++) m.setMatrixAt(i, matrices[i]);
    m.computeBoundingSphere();
    m.receiveShadow = true;
    m.castShadow = true;
    m.visible = false;
    scene.add(m);
    buckets.push({ m, x: (ix + 0.5) * 42, z: (iz + 0.5) * 42, range });
  }
  cells.clear();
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
    poolShape = new T.CircleGeometry(4.2, 28).rotateX(-Math.PI / 2),
    lamplight = new T.Group();
  lamplight.visible = false;
  scene.add(lamplight);
  for (const lamp of props.filter((p) => p.kind === 'lamp')) {
    const ground = height(lamp.x, lamp.z),
      halo = new T.Sprite(haloPaint),
      pool = new T.Mesh(poolShape, poolPaint);
    halo.position.set(lamp.x, ground + 3 * lamp.scale, lamp.z);
    halo.scale.setScalar(2.1);
    pool.position.set(lamp.x, ground + 0.07, lamp.z);
    pool.renderOrder = 2;
    lamplight.add(halo, pool);
  }
  let lastX = Infinity,
    lastZ = Infinity;
  function update(x, z, t, reduced, night = 0) {
    sails.rotation.z = reduced ? 0.5 : 0.5 + t * 0.19;
    // Lamps come on at dusk and are fully lit at night.
    const glowing = Math.min(1, Math.max(0, (night - 0.25) / 0.45));
    lamplight.visible = glowing > 0.01;
    haloPaint.opacity = glowing * 0.7;
    poolPaint.opacity = glowing * 0.42;
    if (Math.hypot(x - lastX, z - lastZ) < 3) return;
    lastX = x;
    lastZ = z;
    for (const b of buckets) {
      const d = Math.hypot(x - b.x, z - b.z);
      b.m.visible = d < b.range + (low ? -16 : 8);
      b.m.castShadow = d < 62;
    }
    for (const s of fixed) s.visible = Math.hypot(x - s.position.x, z - s.position.z) < 38;
  }
  return { blocked, update };
}
