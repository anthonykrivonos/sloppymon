// Long-range diffuse occlusion from the sky, NOT a second cast shadow. The map records the
// missing solid angle, blocker height and horizontal first moment: a cheek facing a nearby
// house loses more sky than the other cheek. Above a crown/eave the dome opens up again.
import * as T from 'three';
import { buildings } from '../atlas.js';
import { SURF } from './surfaces.js';
import { field } from './ground.js';
const N = 256,
  cache = new WeakMap(),
  shapes = new WeakMap(),
  addresses = new Map(buildings.map((b) => [`${Math.round(b.x * 10)},${Math.round(b.z * 10)}`, b]));
let current = null;
// Built-in uniform sets are cloned for each material; all of them sample the currently bound
// scene map. Do not duplicate this resource when Three clones its uniform descriptors.
export const skyAccessTexture = new T.DataTexture(new Uint8Array(N * N * 4), N, N, T.RGBAFormat);
skyAccessTexture.name = 'Sky visibility, height and horizon direction';
skyAccessTexture.minFilter = skyAccessTexture.magFilter = T.LinearFilter;
skyAccessTexture.needsUpdate = true;
skyAccessTexture.clone = () => skyAccessTexture;
function crown(g) {
  if (shapes.has(g)) return shapes.get(g);
  const p = g.attributes.position,
    s = g.attributes.surf;
  let n = 0;
  const box = new T.Box3(),
    v = new T.Vector3();
  if (p && s)
    for (let i = 0, step = Math.max(1, Math.floor(p.count / 640)); i < p.count; i += step) {
      if (Math.round(s.getX(i)) === SURF.leaf) {
        box.expandByPoint(v.fromBufferAttribute(p, i));
        n++;
      }
    }
  const span = box.getSize(v),
    r = 0.46 * Math.sqrt(span.x * span.z);
  const shape =
    n >= 9 && box.max.y > 2.3 && r > 0.65
      ? { r, center: box.getCenter(new T.Vector3()), top: box.max.y }
      : null;
  shapes.set(g, shape);
  return shape;
}
const clamp = (v) => Math.min(1, Math.max(0, v));
function survey(scene) {
  const sums = new Float32Array(N * N * 4),
    m = new T.Matrix4(),
    world = new T.Matrix4(),
    v = new T.Vector3();
  let count = 0;
  function splat(cx, cz, r, h, top, box) {
    const reach = box ? r + Math.min(16, h * 2.4) : 2.65 * r + 1.1;
    const i0 = Math.max(0, Math.floor(((cx - reach - field.left) * N) / field.width)),
      i1 = Math.min(N - 1, Math.floor(((cx + reach - field.left) * N) / field.width)),
      j0 = Math.max(0, Math.floor(((cz - reach - field.top) * N) / field.depth)),
      j1 = Math.min(N - 1, Math.floor(((cz + reach - field.top) * N) / field.depth));
    const r2 = r * r,
      h2 = h * h;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = field.left + ((i + 0.5) * field.width) / N - cx,
          z = field.top + ((j + 0.5) * field.depth) / N - cz,
          d2 = x * x + z * z;
        if (d2 >= reach * reach) continue;
        let occlusion;
        if (box) {
          const u = Math.abs(x * box.cos - z * box.sin) - box.w * 0.5,
            v = Math.abs(x * box.sin + z * box.cos) - box.d * 0.5,
            wall = Math.hypot(Math.max(0, u), Math.max(0, v));
          occlusion = (1.12 * Math.atan2(r, wall + 0.2) * (0.64 * h2)) / (0.64 * h2 + wall * wall);
        } else {
          const den = r2 + h2 + d2;
          occlusion = (1.45 * r2 * (r2 + h2)) / (den * den);
        }
        occlusion *= 1 - d2 / (reach * reach);
        const k = (j * N + i) * 4,
          norm = 1 / Math.sqrt(d2 + (box ? 0.22 : 0.8) * h2 + 0.02);
        sums[k] += occlusion;
        sums[k + 1] += occlusion * top;
        sums[k + 2] -= occlusion * x * norm;
        sums[k + 3] -= occlusion * z * norm;
      }
  }
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh) continue;
    const c = crown(mesh.geometry);
    mesh.updateWorldMatrix(true, false);
    for (let k = 0; k < mesh.count; k++) {
      mesh.getMatrixAt(k, m);
      world.multiplyMatrices(mesh.matrixWorld, m);
      const e = world.elements,
        s = Math.hypot(e[0], e[1], e[2]),
        b = addresses.get(`${Math.round(e[12] * 10)},${Math.round(e[14] * 10)}`);
      if (b) {
        const g = mesh.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const h = g.boundingBox.max.y * s;
        if (h < 2.6 || g.boundingBox.max.x - g.boundingBox.min.x < b.w * 0.6) continue;
        splat(b.x, b.z, Math.hypot(b.w, b.d) * 0.5, h, e[13] + h, {
          ...b,
          cos: Math.cos(b.rot),
          sin: Math.sin(b.rot),
        });
        count++;
      } else if (c) {
        v.copy(c.center).applyMatrix4(world);
        splat(v.x, v.z, c.r * s, Math.max(1.2, c.center.y * s), e[13] + c.top * s, null);
        count++;
      }
    }
  }
  const data = new Uint8Array(sums.length);
  for (let k = 0; k < data.length; k += 4) {
    const a = sums[k],
      n = 1 / Math.max(a, 0.0001);
    data[k] = Math.round(255 * (1 - Math.exp(-a)));
    data[k + 1] = Math.round(255 * clamp((sums[k + 1] * n + 5) / 60));
    data[k + 2] = Math.round(127.5 + 127.5 * sums[k + 2] * n);
    data[k + 3] = Math.round(127.5 + 127.5 * sums[k + 3] * n);
  }
  return { count, data };
}
export function bindSkyAccess(scene) {
  let a = cache.get(scene);
  if (!a) {
    a = survey(scene);
    cache.set(scene, a);
  }
  if (a.count && a !== current) {
    skyAccessTexture.image.data = a.data;
    skyAccessTexture.needsUpdate = true;
    current = a;
  }
  return a.count > 0;
}
export const accessGLSL = `uniform sampler2D kantoSkyAccess;
 float openDome(vec3 p,vec3 n){if(kantoShear.z<.5)return 1.;vec2 uv=(p.xz-vec2(${field.left}.,${field.top}.))/vec2(${field.width}.,${field.depth}.);
 vec4 shade=texture2D(kantoSkyAccess,clamp(uv,0.,1.));float top=shade.g*60.-5.;float below=1.-smoothstep(top-2.4,top+.35,p.y);
 vec3 nw=n*mat3(viewMatrix);float blocked=shade.r*below*clamp(.69+.21*nw.y+.68*dot(nw.xz,shade.ba*2.-1.),.14,1.10);
 return 1.-min(.83,blocked);}`;
