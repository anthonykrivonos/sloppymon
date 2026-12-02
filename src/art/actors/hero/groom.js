import * as T from 'three';
import data from './red-hair.json';
import { SURF, surface } from '../../../render/surfaces.js';
import { fieldMaterial } from '../../../render/surfaces/shader.js';
const typed = (s, K) => new K(Uint8Array.from(atob(s), (v) => v.charCodeAt(0)).buffer);
let mat;
function fibres() {
  if (mat) return mat;
  mat = fieldMaterial('Red · cut hair', SURF, { actor: true, double: true });
  mat.alphaTest = 0.38;
  mat.alphaToCoverage = true;
  // RGBA cutouts, not translucent sheets: solid surviving samples write normal depth and shadow.
  // Neither the map nor its normals contain painted highlights.
  if (typeof Image !== 'undefined' && typeof document !== 'undefined') {
    const load = (name, key, space) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const tex = new T.Texture(img);
          tex.name = name;
          tex.colorSpace = space;
          tex.anisotropy = 4;
          tex.needsUpdate = true;
          mat[key] = tex;
          mat.needsUpdate = true;
          resolve();
        };
        img.onerror = resolve;
        img.src = 'data:image/webp;base64,' + data[key];
      });
    Object.defineProperty(mat.userData, 'portraitReady', {
      value: Promise.all([
        load('Red · hair fibres', 'map', T.SRGBColorSpace),
        load('Red · strand relief', 'normalMap', T.NoColorSpace),
      ]),
    });
  }
  mat.normalScale.set(0.28, 0.28);
  return mat;
}
export function redGroom(joint, radii, detail) {
  const pos = typed(data.position, Int16Array),
    ns = typed(data.normal, Int8Array),
    u = typed(data.uv, Uint16Array),
    ix = typed(detail >= 0.8 ? data.index : data.levels[detail >= 0.48 ? 0 : 1], Uint16Array),
    count = pos.length / 3;
  const p = new Float32Array(pos.length),
    n = new Float32Array(pos.length),
    d = new Float32Array(pos.length),
    c = new Float32Array(pos.length).fill(1),
    sf = new Float32Array(count * 4),
    v = new T.Vector3(),
    lay = new T.Vector3();
  const r = radii.map((x, i) => x / joint.scale.toArray()[i]),
    brush = surface('hair', { size: 0.0025, finish: 0.47 });
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) p[i * 3 + k] = (pos[i * 3 + k] / 16000) * r[k];
    v.set(ns[i * 3] / r[0], ns[i * 3 + 1] / r[1], ns[i * 3 + 2] / r[2])
      .normalize()
      .toArray(n, i * 3);
    lay
      .set(0.11, -0.86, -0.58)
      .addScaledVector(v, -v.dot(lay))
      .normalize()
      .toArray(d, i * 3);
    sf.set(brush, i * 4);
  }
  const geom = new T.BufferGeometry();
  for (const [key, array, size] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['flow', d, 3],
    ['color', c, 3],
    ['surf', sf, 4],
    ['glow', new Float32Array(count), 1],
  ])
    geom.setAttribute(key, new T.BufferAttribute(array, size));
  geom.setAttribute('uv', new T.BufferAttribute(u, 2, true));
  geom.setIndex(new T.BufferAttribute(ix, 1));
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  const m = new T.Mesh(geom, fibres());
  m.name = 'Red · cropped groom';
  m.castShadow = m.receiveShadow = true;
  joint.add(m);
}
