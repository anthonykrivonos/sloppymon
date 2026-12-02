// Contact colour, not a fake shadow plane. In metres in the assembled model's frame, so
// a dormer, the lamp globe and the house on the roof never get a second dirty 'ground'.
// Only pigment near the actual ground is changed; all other attributes and all bounds survive.
import * as T from 'three';
import { SURF } from '../../render/surfaces.js';
const affected = new Set(
  ['wood', 'bark', 'stone', 'brick', 'plaster', 'rock', 'paint', 'metal', 'soil'].map(
    (k) => SURF[k],
  ),
);
const variants = new WeakMap(),
  UP = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  w = new T.Vector3();
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
// Split the few tall boards, posts or wall triangles crossing the top of the splash band.
// An unsplit two-metre post would blend its dirty foot all the way to its clean top.
function divide(src, heights, level) {
  const attrs = src.attributes,
    n = attrs.position.count,
    index = src.index?.array ?? Array.from({ length: n }, (_, i) => i),
    keys = Object.keys(attrs),
    out = {},
    I = [],
    cuts = new Map();
  let used = n;
  for (const k of keys) out[k] = Array.from(attrs[k].array);
  const cross = (a, b) => {
    const key = Math.min(a, b) * n + Math.max(a, b);
    if (cuts.has(key)) return cuts.get(key);
    const t = (level - heights[a]) / (heights[b] - heights[a]),
      id = used++;
    for (const k of keys) {
      const A = attrs[k],
        size = A.itemSize,
        s = [];
      for (let j = 0; j < size; j++) {
        const x = A.getComponent(a, j),
          y = A.getComponent(b, j);
        s.push(k === 'surf' && j === 0 ? x : x + (y - x) * t);
      }
      if (k === 'normal' || k === 'flow') {
        const l = Math.hypot(...s) || 1;
        for (let j = 0; j < 3; j++) s[j] /= l;
      }
      out[k].push(...s);
    }
    cuts.set(key, id);
    return id;
  };
  for (let i = 0; i < index.length; i += 3) {
    const ids = [index[i], index[i + 1], index[i + 2]],
      ys = ids.map((k) => heights[k]);
    if (
      Math.min(...ys) >= level - 0.00001 ||
      Math.max(...ys) <= level + 0.00001 ||
      Math.max(...ys) - Math.min(...ys) < 0.49 ||
      !ids.every((k) => affected.has(attrs.surf.getX(k)))
    ) {
      I.push(...ids);
      continue;
    }
    const lo = [],
      hi = [];
    for (let j = 0; j < 3; j++) {
      const a = ids[j],
        b = ids[(j + 1) % 3],
        da = heights[a] - level,
        db = heights[b] - level;
      if (da <= 0) lo.push(a);
      if (da >= 0) hi.push(a);
      if (da * db < 0) {
        const k = cross(a, b);
        lo.push(k);
        hi.push(k);
      }
    }
    for (const poly of [lo, hi])
      for (let j = 1; j + 1 < poly.length; j++) I.push(poly[0], poly[j], poly[j + 1]);
  }
  if (!cuts.size) return src;
  const g = new T.BufferGeometry().setIndex(I);
  for (const k of keys)
    g.setAttribute(
      k,
      new T.BufferAttribute(
        new attrs[k].array.constructor(out[k]),
        attrs[k].itemSize,
        attrs[k].normalized,
      ),
    );
  g.boundingBox = src.boundingBox;
  g.boundingSphere = src.boundingSphere;
  return g;
}
function colourAtFoot(src, world, level, mode, key) {
  let m = variants.get(src);
  if (!m) variants.set(src, (m = new Map()));
  if (m.has(key)) return m.get(key);
  if (!src.boundingBox) src.computeBoundingBox();
  const low = src.boundingBox.clone().applyMatrix4(world);
  if (low.min.y - level > 0.43) {
    m.set(key, src);
    return src;
  }
  const p = src.attributes.position,
    n = p.count,
    heights = new Float32Array(n),
    e = world.elements;
  let active = false;
  for (let i = 0; i < n; i++) {
    const y = e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13] - level;
    heights[i] = y;
    if (y < 0.4 && affected.has(src.attributes.surf.getX(i))) active = true;
  }
  if (!active) {
    m.set(key, src);
    return src;
  }
  // Large combined plants already have a growth ring just above grade. The blade/membrane
  // vertices don't need copying into new topology and are never stained with the bark.
  const raw = n <= 1050 && low.max.y - level > 0.6 ? divide(src, heights, 0.37) : src,
    g = new T.BufferGeometry();
  g.setIndex(raw.index);
  for (const [k, a] of Object.entries(raw.attributes)) g.setAttribute(k, a);
  const a = g.attributes,
    colors = new Float32Array(a.color.array),
    pos = a.position,
    norm = new T.Matrix3().getNormalMatrix(world),
    salt = mode === 'tidal';
  for (let i = 0; i < pos.count; i++) {
    const kind = a.surf.getX(i);
    if (!affected.has(kind)) continue;
    v.fromBufferAttribute(pos, i).applyMatrix4(world);
    const y = v.y - level;
    if (y > 0.4) continue;
    const ripple = 0.5 + 0.5 * Math.sin(v.x * 3.71 + v.z * 2.13 + 0.54 * Math.sin(v.z * 6.6 + v.x)),
      h = 0.17 + 0.11 * ripple + (kind === SURF.bark ? 0.09 : 0),
      contact = 1 - smooth((y + 0.026) / h);
    if (contact <= 0) continue;
    w.fromBufferAttribute(a.normal, i).applyMatrix3(norm).normalize();
    const vertical = 1 - 0.42 * Math.max(0, w.dot(UP)),
      dark = (salt ? 0.19 : kind === SURF.bark ? 0.29 : 0.23) * contact * vertical,
      dust = (salt ? 0.023 : 0.045) * contact * (0.63 + 0.37 * ripple) * vertical;
    const dirt = salt ? [0.2, 0.22, 0.19] : [0.16, 0.108, 0.062];
    for (let j = 0; j < 3; j++)
      colors[i * 3 + j] = Math.max(0, colors[i * 3 + j] * (1 - dark - dust) + dust * dirt[j]);
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  g.boundingBox = raw.boundingBox;
  g.boundingSphere = raw.boundingSphere;
  m.set(key, g);
  return g;
}
export function groundScenery(root) {
  const kind = root.userData.kind;
  if (['sails', 'plank', 'pond'].includes(kind)) return root;
  const tidal = ['pier', 'liner', 'dock', 'boat'].includes(kind),
    level = kind === 'pier' ? -1.02 : kind === 'liner' ? 0.1 : 0,
    mode = tidal ? 'tidal' : 'land';
  root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isMesh) return;
    const mat = m.matrixWorld;
    const k =
      mode +
      ':' +
      level +
      ':' +
      mat.elements
        .slice(0, 15)
        .map((x) => Math.round(x * 1000))
        .join(',');
    m.geometry = colourAtFoot(m.geometry, mat, level, mode, k);
  });
  return root;
}
