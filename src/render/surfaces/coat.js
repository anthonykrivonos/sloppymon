import * as T from 'three';
import { device, narrowDevice, noCoats, getSurfaceQuality } from './quality.js';

const cache = new WeakMap();
// A second, small index only. Reuse the source vertex buffers (including the colours of markings),
// and *never* multiply the eye, mouth or the bare underside of the wing by the number of shells.
function coated(g, kinds) {
  if (cache.has(g)) return cache.get(g);
  const s = g.getAttribute('surf');
  if (!s || !g.getAttribute('normal')) return null;
  const src = g.index,
    total = src?.count ?? s.count,
    indices = [];
  const begin = g.drawRange.start,
    end = Math.min(total, begin + g.drawRange.count);
  const eligible = (k) => k === kinds.fur || k === kinds.feathers || k === kinds.hair;
  for (let i = begin; i + 2 < end; i += 3) {
    const a = src ? src.getX(i) : i,
      b = src ? src.getX(i + 1) : i + 1,
      c = src ? src.getX(i + 2) : i + 2;
    if (eligible(s.getX(a)) && eligible(s.getX(b)) && eligible(s.getX(c))) indices.push(a, b, c);
  }
  if (!indices.length) {
    cache.set(g, null);
    return null;
  }
  const out = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color', 'surf', 'flow'])
    if (g.attributes[k]) out.setAttribute(k, g.attributes[k]);
  out.setIndex(indices);
  // Comb the coat short around inset eyes. The base head is usually still present behind the
  // iris, so just omitting the eye's own triangles would grow hairs through a flush lid.
  const pos = g.attributes.position,
    eyes = [];
  let lengths = 0,
    samples = 0;
  for (let i = 0; i < s.count; i++) {
    const k = s.getX(i);
    if (k === kinds.eye) eyes.push(i);
    if (eligible(k)) {
      const length = s.getY(i) || (k === kinds.hair ? 0.065 : k === kinds.feathers ? 0.042 : 0.018);
      // It is the pile standing above the base, not the full length of a laid-down feather,
      // that needs separate layers in a distant silhouette.
      lengths += length * (k === kinds.feathers ? 0.29 : k === kinds.hair ? 0.37 : 0.57);
      samples++;
    }
  }
  out.userData.pileHeight = lengths / Math.max(samples, 1);
  if (eyes.length) {
    const clear = new Float32Array(s.count),
      sites = [],
      stride = Math.max(1, Math.ceil(eyes.length / 220));
    for (let j = 0; j < eyes.length; j += stride) {
      const i = eyes[j];
      sites.push(pos.getX(i), pos.getY(i), pos.getZ(i));
    }
    for (let i = 0; i < s.count; i++) {
      if (!eligible(s.getX(i))) continue;
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      let nearest = 1e6;
      for (let j = 0; j < sites.length; j += 3) {
        const dx = x - sites[j],
          dy = y - sites[j + 1],
          dz = z - sites[j + 2];
        nearest = Math.min(nearest, dx * dx + dy * dy + dz * dz);
      }
      clear[i] = Math.sqrt(nearest);
    }
    out.setAttribute('sfClear', new T.BufferAttribute(clear, 1));
  }
  out.computeBoundingSphere();
  out.computeBoundingBox();
  cache.set(g, out);
  return out;
}
const centre = new T.Vector3(),
  eye = new T.Vector3();
// Three clones cached actors recursively. A prototype callback, not an instance closure, keeps
// the LOD live on every clone. The requested count and last drawn count are instance-local.
class FieldCoat extends T.InstancedMesh {
  constructor(geometry, material, n = 0) {
    super(geometry, material, n);
    this._capacity = n;
    this._lod = n;
    if (geometry) {
      this.boundingBox = geometry.boundingBox.clone();
      this.boundingSphere = geometry.boundingSphere.clone();
      this.boundingSphere.radius += Math.max(0.035, this.boundingSphere.radius * 0.08); // cull bounds, never stature
    }
    this.renderOrder = 2; // after the ordinary opaque surfaces: headroom and early Z are known
  }
  get count() {
    const q = getSurfaceQuality();
    return noCoats()
      ? 0
      : Math.min(this._requested, this._capacity ?? 24, this._lod ?? 24, q.maxLayers);
  }
  set count(n) {
    this._requested = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  }
  copy(source, recursive) {
    super.copy(source, recursive);
    this._requested = source._requested;
    this._capacity = source._capacity;
    this._lod = this._capacity;
    return this;
  }
  raycast() {} // gameplay collision, selection and character measurements belong to the base
  onBeforeRender(renderer, scene, camera) {
    this._lod = 0;
    if (!this._requested || noCoats()) return;
    const d = device(renderer);
    if (d.soft) return;
    const q = getSurfaceQuality(),
      sphere = this.boundingSphere;
    centre.copy(sphere.center).applyMatrix4(this.matrixWorld);
    eye.setFromMatrixPosition(camera.matrixWorld);
    const distance = Math.max(
      0.02,
      centre.distanceTo(eye) - sphere.radius * this.matrixWorld.getMaxScaleOnAxis(),
    );
    if (distance >= q.far) return;
    const h = renderer.getRenderTarget()?.height ?? renderer.domElement.height;
    const pixels =
      (this.geometry.userData.pileHeight * 0.5 * h * camera.projectionMatrix.elements[5]) /
      (camera.isOrthographicCamera ? 1 : distance);
    if (pixels < 0.6) return; // a base strand and a mip-filtered sheen are already the whole pixel
    const weight = 1 - Math.max(0, (distance - q.near) / (q.far - q.near));
    const desired = Math.max(
      1,
      Math.ceil(Math.min(this._requested, this._capacity, q.maxLayers, 0.82 * pixels) * weight),
    );
    const stats = renderer.info.render,
      b = scene.userData.coatBudget;
    if (stats.frame !== d.frame || d.scene !== scene || d.camera !== camera) {
      d.frame = stats.frame;
      d.scene = scene;
      d.camera = camera;
      d.spent = 0;
    }
    // A scene may reserve room for its transparent passes: e.g. {triangles: 286000,calls: 112}
    // in a room. 'extraTriangles' is the cap for shells alone across all actors in this render.
    if (stats.calls >= (b?.calls ?? 308)) return;
    const tris = this.geometry.index.count / 3,
      headroom = Math.min(
        (b?.extraTriangles ?? q.extraTriangles) - d.spent,
        (b?.triangles ?? 880000) - stats.triangles,
      );
    this._lod = Math.max(0, Math.min(desired, Math.floor(headroom / tris)));
    d.spent += this.count * tris;
  }
}
export function makeCoat(mesh, layers, kinds, material) {
  const n = Math.min(24, Math.floor(layers));
  if (!(n > 0) || narrowDevice() || !mesh?.isMesh || mesh.isInstancedMesh) return null;
  const prior = mesh.children.find((o) => o.userData.surfaceCoat);
  if (prior) return prior;
  const geometry = coated(mesh.geometry, kinds);
  if (!geometry) return null;
  const child = new FieldCoat(geometry, material(), n);
  child.name = 'Surface coat';
  child.userData.surfaceCoat = true;
  child.castShadow = false;
  child.receiveShadow = mesh.receiveShadow;
  mesh.add(child);
  return child;
}
