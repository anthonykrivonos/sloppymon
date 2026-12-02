// A fused joint can contain gas, eyes, lids, teeth and even other kinds of skin. Keep its opaque
// draw, morphs and depth. Only explicitly mist-tagged triangles get a second, colour-only draw.
// No colour, joint name, species or presumed shape is used to select them.
import * as T from 'three';
import { device, narrowDevice, noCoats } from './quality.js';

const views = new WeakMap();
function fogViews(g, kind) {
  if (views.has(g)) return views.get(g);
  const { surf: s, position: p, normal: n } = g.attributes;
  if (!s || !p || !n) return null;
  let i = 0;
  while (i < s.count && s.getX(i) !== kind) i++;
  if (i === s.count) {
    views.set(g, null);
    return null;
  }
  const src = g.index,
    start = g.drawRange.start,
    end = Math.min(src?.count ?? p.count, start + g.drawRange.count),
    indices = [];
  // Radius of curvature from neighbourhood edges: on a sphere dp = R dn exactly. It stands for
  // the absorption path through the local lobe, so a large dense centre shades differently from
  // a thin curl even when the artist gave them the same pigment and material. Flat sheets use
  // the material's own scale instead. Precompute once; no pixel derivatives or per-frame walks.
  const dp = new Float32Array(p.count),
    dn = new Float32Array(p.count);
  function edge(a, b) {
    let x = p.getX(a) - p.getX(b),
      y = p.getY(a) - p.getY(b),
      z = p.getZ(a) - p.getZ(b);
    const u = x * x + y * y + z * z;
    x = n.getX(a) - n.getX(b);
    y = n.getY(a) - n.getY(b);
    z = n.getZ(a) - n.getZ(b);
    const v = x * x + y * y + z * z;
    dp[a] += u;
    dp[b] += u;
    dn[a] += v;
    dn[b] += v;
  }
  for (let t = start; t + 2 < end; t += 3) {
    const a = src ? src.getX(t) : t,
      b = src ? src.getX(t + 1) : t + 1,
      c = src ? src.getX(t + 2) : t + 2;
    if (s.getX(a) !== kind || s.getX(b) !== kind || s.getX(c) !== kind) continue;
    indices.push(a, b, c);
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  if (!indices.length) {
    views.set(g, null);
    return null;
  }
  for (let v = 0; v < p.count; v++)
    dp[v] =
      s.getX(v) !== kind
        ? 0
        : dn[v] > 0.000001
          ? Math.max(0.000001, Math.sqrt(dp[v] / dn[v]))
          : 0.000001;
  // The material compares each lobe's radius with the entire joint in rest space. Scaling
  // the actor for a send-out doesn't turn a previously solid face transparent. This is a
  // curvature measure, not a colour/name classifier; solid lids remain solid regardless.
  if (!g.boundingBox) g.computeBoundingBox();
  const box = g.boundingBox,
    span = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z, 0.00001);
  const thickness = new Float32Array(p.count * 2);
  for (let v = 0; v < p.count; v++) {
    thickness[2 * v] = dp[v];
    thickness[2 * v + 1] = dp[v] / span;
  }
  const radius = new T.BufferAttribute(thickness, 2);
  const view = (Type) => {
    const o = new Type();
    o.name = g.name;
    for (const [k, v] of Object.entries(g.attributes)) o.setAttribute(k, v);
    o.setAttribute('sfMistRadius', radius);
    o.morphAttributes = g.morphAttributes;
    o.morphTargetsRelative = g.morphTargetsRelative;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    o.boundingSphere = g.boundingSphere;
    o.boundingBox = g.boundingBox;
    return o;
  };
  // Do not add an attribute to a shared source: a bare mesh using the source, without a veil,
  // must continue to render normally. Both views share the actual vertex and morph buffers.
  const core = view(T.BufferGeometry),
    veil = view(T.InstancedBufferGeometry);
  core.setIndex(src);
  core.setDrawRange(start, g.drawRange.count);
  core.groups = g.groups.slice();
  core.userData = g.userData;
  veil.setIndex(indices);
  veil.instanceCount = 1;
  const result = { core, veil };
  views.set(g, result);
  views.set(core, result);
  return result;
}
class Vapour extends T.Mesh {
  constructor(geometry, material) {
    super(geometry, material);
    this.morphTargetDictionary = undefined;
  }
  copy(source, recursive) {
    super.copy(source, recursive);
    this.morphTargetDictionary = undefined;
    return this;
  }
  raycast() {} // effect only; no new body to select
  onBeforeRender(renderer) {
    // One instance, or zero hardware draws. This also covers a runtime switch or a software
    // renderer reused by a specimen viewer. The opaque pass simultaneously reverts to cutouts.
    this.geometry.instanceCount = noCoats() || device(renderer).soft ? 0 : 1;
    this.morphTargetInfluences = this.parent?.morphTargetInfluences;
  }
}
export function prepareMist(mesh, layers, kind, material) {
  if (
    !(layers > 0) ||
    narrowDevice() ||
    !mesh?.isMesh ||
    mesh.isInstancedMesh ||
    mesh.userData.surfaceMist
  )
    return;
  if (mesh.children.some((o) => o.userData.surfaceMist)) return;
  const parts = fogViews(mesh.geometry, kind);
  if (!parts) return;
  mesh.geometry = parts.core;
  const overlay = new Vapour(parts.veil, material());
  overlay.name = 'Surface vapour';
  overlay.userData.surfaceMist = true;
  overlay.castShadow = false;
  overlay.receiveShadow = mesh.receiveShadow;
  overlay.layers.mask = mesh.layers.mask;
  mesh.add(overlay);
}
