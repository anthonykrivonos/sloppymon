// Depth-only geometry at the resolution of the shadow, not the colour camera. Cluster positions
// within a joint/prototype, never between moving parts. No game or display geometry is rewritten.
import * as T from 'three';
const cache = new WeakMap();
export function shadowShape(g, pitch) {
  let sizes = cache.get(g);
  if (!sizes) cache.set(g, (sizes = new Map()));
  if (sizes.has(pitch)) return sizes.get(pitch);
  const p = g.attributes.position,
    index = g.index,
    count = index?.count ?? p.count;
  const cells = new Map(),
    remap = new Uint32Array(p.count),
    vertices = [],
    weights = [],
    faces = [];
  g.boundingBox ?? g.computeBoundingBox();
  const b = g.boundingBox,
    ny = 2 + Math.floor((b.max.y - b.min.y) / pitch),
    nz = 2 + Math.floor((b.max.z - b.min.z) / pitch);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const k =
      (Math.floor((x - b.min.x) / pitch) * ny + Math.floor((y - b.min.y) / pitch)) * nz +
      Math.floor((z - b.min.z) / pitch);
    let a = cells.get(k);
    if (a === undefined) {
      a = weights.length;
      cells.set(k, a);
      vertices.push(0, 0, 0);
      weights.push(0);
    }
    remap[i] = a;
    weights[a]++;
    vertices[3 * a] += x;
    vertices[3 * a + 1] += y;
    vertices[3 * a + 2] += z;
  }
  for (let i = 0; i < weights.length; i++)
    for (let j = 0; j < 3; j++) vertices[3 * i + j] /= weights[i];
  const unique = new Set(),
    n = weights.length,
    start = g.drawRange.start,
    end = Math.min(start + g.drawRange.count, count);
  for (let i = start; i + 2 < end; i += 3) {
    const a = remap[index ? index.getX(i) : i],
      b = remap[index ? index.getX(i + 1) : i + 1],
      c = remap[index ? index.getX(i + 2) : i + 2];
    if (a === b || a === c || b === c) continue;
    const lo = Math.min(a, b, c),
      hi = Math.max(a, b, c),
      key = (lo * n + (a + b + c - lo - hi)) * n + hi;
    if (unique.has(key)) continue;
    unique.add(key);
    faces.push(a, b, c);
  }
  const result = { p: new Float32Array(vertices), i: new Uint32Array(faces) };
  sizes.set(pitch, result);
  return result;
}
const invisiblePass = new T.MeshBasicMaterial({
  side: T.DoubleSide,
  depthWrite: false,
  colorWrite: false,
});
// The colour pass has zero instances (zero GL calls); the same ordinary renderer submits the
// geometry inside each light's own frustum. Off-camera objects still cast into the picture.
export function shadowMesh(g, select) {
  g.instanceCount = 0;
  const m = new T.Mesh(g, invisiblePass);
  m.castShadow = true;
  m.receiveShadow = false;
  m.onBeforeShadow = (_r, _obj, eye, lamp) => {
    g.instanceCount = select?.(eye, lamp) === false ? 0 : 1;
  };
  m.onAfterShadow = () => {
    g.instanceCount = 0;
  };
  m.raycast = () => {};
  return m;
}
