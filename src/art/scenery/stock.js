// Physical stock of the scenery workshop. A colour is a stain or pigment, not a material.
// Recipes are in metres. 'across' runs down successive masonry courses (horizontal joints),
// 'long' follows the long dimension of a sawn member, 'fall' drains down a curved roof.
import * as T from 'three';
import { surface, sceneryMaterial } from '../../render/surfaces.js';
import { groundScenery } from './contact.js';
import { crownMaterial } from '../../render/canopy-material.js';
import { pigment } from './pigment.js';

const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  NONE = [0, 0, 0];
const stocks = {
  wood: [0.14, 0.35, 0, 'long'],
  bark: [0.038, 0.18, 0, Y],
  leaf: [0.075, 0.38, 0.88, Y],
  stone: [0.43, 0.22, 0, 'across'],
  rock: [0.13, 0.16, 0, X],
  brick: [0.22, 0.18, 0, 'across'],
  plaster: [0.005, 0.23, 0, NONE],
  tile: [0.26, 0.44, 0, 'fall'],
  glass: [0.006, 0.91, 0, NONE],
  paint: [0.0025, 0.43, 0, 'long'],
  metal: [0.012, 0.55, 0, 'long'],
  cloth: [0.0014, 0.25, 0.29, Y],
  soil: [0.032, 0.14, 0, NONE],
  leather: [0.006, 0.39, 0, 'long'],
  skin: [0.007, 0.38, 0.12, Y],
  hair: [0.028, 0.46, 0.22, [0, -1, 0]],
  eye: [0.01, 0.95, 0, NONE],
  plastic: [0.005, 0.5, 0, NONE],
  ember: [0.042, 0.3, 0.3, Y],
  horn: [0.035, 0.52, 0, Y],
};
const recipes = new Map(),
  specs = new WeakMap(),
  pigments = new WeakMap(),
  emissions = new WeakMap();
const shaded = new WeakMap(),
  solids = new Map();
export function recipe(kind, options = {}) {
  const [s, f, t, d] = stocks[kind];
  const { size = s, finish = f, thin = t, flow = d } = options;
  const key = `${kind}:${size}:${finish}:${thin}:${flow}`;
  if (!recipes.has(key))
    recipes.set(key, { key, kind, data: surface(kind, { size, finish, thin }), flow });
  return recipes.get(key);
}
// Use on a single part or on a whole assembly. A more specific child overrides its parent.
export function madeOf(object, kind, options) {
  specs.set(object, recipe(kind, options));
  return object;
}
// A recipe passed through the ordinary geometric primitives in place of a colour.
export function stock(kind, color, options) {
  return { color, recipe: recipe(kind, options) };
}
export function paintedMesh(geo, color, spec) {
  const m = new T.Mesh(geo, sceneryMaterial());
  pigments.set(m, color);
  if (spec) specs.set(m, spec);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function luminous(m, value) {
  emissions.set(m, value);
  return m;
}
function constant(count, numbers) {
  const key = count + ':' + numbers.length + ':' + numbers;
  if (!solids.has(key)) {
    const a = new Float32Array(count * numbers.length);
    for (let i = 0; i < a.length; i += numbers.length) a.set(numbers, i);
    solids.set(key, new T.BufferAttribute(a, numbers.length));
  }
  return solids.get(key);
}
function lay(g, m, dir) {
  if (dir === 'long') {
    if (g.type === 'CylinderGeometry') return Y;
    if (!g.boundingBox) g.computeBoundingBox();
    const d = g.boundingBox.getSize(new T.Vector3()).multiply(m.scale);
    return d.y >= d.x && d.y >= d.z ? Y : d.z > d.x ? Z : X;
  }
  if (dir === 'across' || dir === 'fall' || dir === 'siding') return dir;
  const v = new T.Vector3(...dir).normalize();
  return v.toArray();
}
function finishGeometry(m, r) {
  const src = m.geometry,
    a = src.attributes,
    count = a.position.count;
  const c = pigment(pigments.get(m) ?? '#ffffff'),
    light = emissions.get(m) ?? 0;
  const dir = a.flow ? NONE : lay(src, m, r.flow);
  const key = `${c.r},${c.g},${c.b}|${a.surf ? 'authored' : r.key}|${dir}|${light}`;
  let entries = shaded.get(src);
  if (!entries) shaded.set(src, (entries = new Map()));
  if (entries.has(key)) return entries.get(key);
  // Geometry wrappers share shape, normals and topology. Never stamp into a cube or cylinder
  // that another object uses: only pigment, grain, and emission belong to this finish.
  const g = new T.BufferGeometry();
  g.setIndex(src.index);
  for (const [k, v] of Object.entries(a)) g.setAttribute(k, v);
  if (!a.color) g.setAttribute('color', constant(count, c.toArray()));
  else if (c.r !== 1 || c.g !== 1 || c.b !== 1) {
    const color = new Float32Array(count * 3);
    for (let i = 0; i < count; i++)
      color.set([a.color.getX(i) * c.r, a.color.getY(i) * c.g, a.color.getZ(i) * c.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(color, 3));
  }
  if (!a.surf) g.setAttribute('surf', constant(count, r.data));
  if (!a.flow) {
    if (typeof dir === 'string') {
      const v = new T.Vector3(),
        axis = new T.Vector3(0, -1, 0),
        flows = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        v.fromBufferAttribute(a.normal, i).normalize();
        if (dir === 'siding') v.set(v.z, 0, -v.x);
        else {
          const s = v.dot(axis);
          v.multiplyScalar(-s).add(axis);
        }
        if (v.lengthSq() < 0.0001) v.set(0, 0, 1);
        else v.normalize();
        v.toArray(flows, i * 3);
      }
      g.setAttribute('flow', new T.BufferAttribute(flows, 3));
    } else g.setAttribute('flow', constant(count, dir));
  }
  if (!a.glow || light) g.setAttribute('glow', constant(count, [light]));
  g.boundingBox = src.boundingBox;
  g.boundingSphere = src.boundingSphere;
  entries.set(key, g);
  return g;
}
export function finishScenery(root, fallback = 'paint') {
  function visit(o, inherited) {
    const r = specs.get(o) ?? inherited;
    if (o.isMesh) {
      o.geometry = finishGeometry(o, r);
      o.material = o.geometry.attributes.crownUv ? crownMaterial() : sceneryMaterial();
    }
    for (const child of o.children) visit(child, r);
  }
  visit(root, recipe(fallback));
  return groundScenery(root);
}
