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
  for (const k of ['position', 'normal', 'color', 'surf', 'flow', 'dye'])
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
// Guard hairs: single strands of fur, each a narrow ribbon that turns to the camera, rooted all
// over a pelt. Shells seen edge-on are a stack of sheets, so an outline of shells is a dither;
// these are what an outline of fur is made of, hairs that stand past it and cross each other.
// One strand is one instance of a five-point ribbon; where it stands, how its skin faces, its
// lay, pigment and length are read off the fused mesh once. Any prefix of the list covers the
// whole pelt, so the count can follow the size of a hair on the screen.
const strandCache = new WeakMap();
function stranded(g, kinds) {
  if (strandCache.has(g)) return strandCache.get(g);
  strandCache.set(g, null);
  const s = g.getAttribute('surf'),
    pos = g.getAttribute('position'),
    nor = g.getAttribute('normal'),
    col = g.getAttribute('color'),
    flow = g.getAttribute('flow'),
    dye = g.getAttribute('dye'),
    clear = cache.get(g)?.getAttribute('sfClear'),
    src = g.index;
  if (!s || !nor || !col || !flow || !src) return null;
  // A strand does not follow a morph: none grows where a jaw, a lid or a cheek moves the skin
  // by more than a fraction of its own length.
  const moved = new Float32Array(s.count);
  for (const m of g.morphAttributes.position || [])
    for (let i = 0; i < s.count; i++)
      moved[i] = Math.max(moved[i], Math.hypot(m.getX(i), m.getY(i), m.getZ(i)));
  const tris = [],
    sums = [];
  let total = 0,
    area = 0;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const begin = g.drawRange.start,
    end = Math.min(src.count, begin + g.drawRange.count);
  for (let i = begin; i + 2 < end; i += 3) {
    const ia = src.getX(i),
      ib = src.getX(i + 1),
      ic = src.getX(i + 2);
    if (s.getX(ia) !== kinds.fur || s.getX(ib) !== kinds.fur || s.getX(ic) !== kinds.fur) continue;
    const len = (s.getY(ia) + s.getY(ib) + s.getY(ic)) / 3 || 0.018;
    if (Math.max(moved[ia], moved[ib], moved[ic]) > 0.12 * len) continue;
    a.fromBufferAttribute(pos, ia);
    b.fromBufferAttribute(pos, ib).sub(a);
    c.fromBufferAttribute(pos, ic).sub(a);
    const size = 0.5 * b.cross(c).length();
    if (!(size > 0)) continue;
    // a nap of a millimetre or two has no hair to show; a long coat shows more of them
    const weight = size * Math.min(1.5, Math.max(0.12, len / 0.007));
    area += size;
    total += weight;
    tris.push(ia, ib, ic);
    sums.push(total);
  }
  const count = Math.min(STRANDS, Math.floor(area * 15000));
  if (count < 240) return null;
  const root = new Float32Array(count * 3),
    facing = new Float32Array(count * 3),
    pigment = new Float32Array(count * 3),
    lay = new Float32Array(count * 3),
    tag = new Float32Array(count * 4),
    seed = new Float32Array(count),
    near = clear ? new Float32Array(count) : null;
  // a fixed sequence: the same pelt has the same hairs on every visit
  let state = 0x9e3779b9 ^ (count * 2654435761);
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  // No hair is rooted in the skin that lies under a globe: it would stand through the eye.
  const globes = [];
  for (let i = 0, seen = 0; i < s.count; i++)
    if (s.getX(i) === kinds.eye && seen++ % 3 === 0)
      globes.push(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i));
  const underGlobe = (x, y, z) => {
    let best = Infinity,
      behind = false;
    for (let j = 0; j < globes.length; j += 6) {
      const dx = x - globes[j],
        dy = y - globes[j + 1],
        dz = z - globes[j + 2],
        d = dx * dx + dy * dy + dz * dz;
      if (d < best) {
        best = d;
        behind = dx * globes[j + 3] + dy * globes[j + 4] + dz * globes[j + 5] < 0.15 * Math.sqrt(d);
      }
    }
    return behind && best < 0.02;
  };
  const blend = (attr, out, at, ia, ib, ic, u, v, w, n = 3) => {
    for (let k = 0; k < n; k++)
      out[at * n + k] =
        attr.getComponent(ia, k) * u + attr.getComponent(ib, k) * v + attr.getComponent(ic, k) * w;
  };
  for (let i = 0, tries = 0; i < count; i++) {
    const pick = random() * total;
    let lo = 0,
      hi = sums.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sums[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const ia = tris[3 * lo],
      ib = tris[3 * lo + 1],
      ic = tris[3 * lo + 2];
    let u = random(),
      v = random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    blend(pos, root, i, ia, ib, ic, w, u, v);
    if (globes.length && tries < 4 * count && underGlobe(root[3 * i], root[3 * i + 1], root[3 * i + 2])) {
      tries++;
      i--;
      continue;
    }
    blend(nor, facing, i, ia, ib, ic, w, u, v);
    blend(col, pigment, i, ia, ib, ic, w, u, v);
    blend(flow, lay, i, ia, ib, ic, w, u, v);
    blend(s, tag, i, ia, ib, ic, w, u, v, 4);
    if (dye) {
      // a hair is of one pigment or of the other (see `marking` in the actor kit)
      const share = dye.getW(ia) * w + dye.getW(ib) * u + dye.getW(ic) * v;
      if (share > 0.004 && share < 0.996) {
        const whole = (share + 0.12 * (random() - 0.5) > 0.5 ? 1 : 0) - share;
        for (let k = 0; k < 3; k++)
          pigment[3 * i + k] = Math.max(
            0,
            pigment[3 * i + k] +
              whole * (dye.getComponent(ia, k) * w + dye.getComponent(ib, k) * u + dye.getComponent(ic, k) * v),
          );
      }
    }
    tag[4 * i] = kinds.fur;
    tag[4 * i + 1] = tag[4 * i + 1] || 0.018;
    // how far it is to an eye, in the units of the mesh: the picture crops a strand by it
    if (clear) near[i] = clear.getX(ia) * w + clear.getX(ib) * u + clear.getX(ic) * v;
    seed[i] = random();
  }
  const out = new T.BufferGeometry();
  // across the ribbon, along it: two steps to a point, so a hair can bend
  out.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 0.5, 0, 1, 0.5, 0, 0, 1, 0], 3),
  );
  out.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]);
  const each = (array, n) => new T.InstancedBufferAttribute(array, n);
  out.setAttribute('sfRoot', each(root, 3));
  out.setAttribute('normal', each(facing, 3));
  out.setAttribute('color', each(pigment, 3));
  out.setAttribute('flow', each(lay, 3));
  out.setAttribute('surf', each(tag, 4));
  out.setAttribute('sfSeed', each(seed, 1));
  if (near) out.setAttribute('sfClear', each(near, 1));
  out.userData.strands = count;
  out.userData.pileHeight = cache.get(g)?.userData.pileHeight ?? 0.01;
  out.boundingSphere = cache.get(g).boundingSphere.clone();
  out.boundingBox = cache.get(g).boundingBox.clone();
  strandCache.set(g, out);
  return out;
}
/** The most strands one fused joint grows, and the size of a pile on the screen, in pixels,
 * at which the first and the last of them are drawn. */
export const STRANDS = 16000,
  STRAND_PIXELS = [7, 20],
  STRAND_TRIANGLES = 150000;
const centre = new T.Vector3(),
  eye = new T.Vector3();
class FieldStrands extends T.InstancedMesh {
  constructor(geometry, material) {
    super(geometry, material, 1);
    this._drawn = 0;
    this.frustumCulled = true;
    if (geometry) this.fit(geometry);
    this.renderOrder = 3; // over the shells they stand in
  }
  fit(geometry) {
    this.boundingBox = new T.Box3(); // never part of an animal's measure
    this.boundingSphere = geometry.boundingSphere.clone();
    this.boundingSphere.radius += Math.max(0.05, this.boundingSphere.radius * 0.1);
  }
  get count() {
    return this._drawn ?? 0;
  }
  set count(n) {}
  copy(source, recursive) {
    super.copy(source, recursive);
    this._drawn = 0;
    this.fit(source.geometry);
    return this;
  }
  raycast() {}
  onBeforeRender(renderer, scene, camera) {
    this._drawn = 0;
    if (noCoats()) return;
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
    const share = (pixels - STRAND_PIXELS[0]) / (STRAND_PIXELS[1] - STRAND_PIXELS[0]);
    if (!(share > 0)) return;
    // Strands have a small allowance of their own in a picture, beside that of the shells.
    const stats = renderer.info.render,
      b = scene.userData.coatBudget;
    if (stats.frame !== d.hairFrame || d.hairScene !== scene || d.hairCamera !== camera) {
      d.hairFrame = stats.frame;
      d.hairScene = scene;
      d.hairCamera = camera;
      d.hairs = 0;
    }
    if (stats.calls >= (b?.calls ?? 308)) return;
    const headroom = Math.min(
      (b?.strandTriangles ?? STRAND_TRIANGLES) - d.hairs,
      (b?.triangles ?? 880000) - stats.triangles,
    );
    this._drawn = Math.max(
      0,
      Math.min(Math.floor(this.geometry.userData.strands * Math.min(1, share)), Math.floor(headroom / 3)),
    );
    d.hairs += this._drawn * 3;
  }
}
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
export function makeCoat(mesh, layers, kinds, material, strandMaterial = null) {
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
  // (a child of the shells, so a joint still has one coat: whoever skips a coat skips these)
  const hairs = strandMaterial && n >= 8 ? stranded(mesh.geometry, kinds) : null;
  if (hairs) {
    const strands = new FieldStrands(hairs, strandMaterial());
    strands.name = 'Surface strands';
    strands.userData.surfaceCoat = strands.userData.actorCoat = true;
    strands.castShadow = false;
    strands.receiveShadow = mesh.receiveShadow;
    child.add(strands);
  }
  return child;
}
