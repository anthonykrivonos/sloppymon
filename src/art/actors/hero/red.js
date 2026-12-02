// Red's fitted HM08 character sculpt. Geometry, three distance meshes, expressions and a cropped
// UV colour map are embedded, including in the offline edition. Provenance: docs/characters/RED.md.
import * as T from 'three';
import baked from './red-face.json';
import { fitCornea, portraitOptics, rimAndLashes, socket } from './eyes.js';
import { croppedRoots } from './locks.js';
import { articulateFace, RedSpeechMesh, speechNormals } from './speech.js';
import { oralCavity } from './oral.js';
import { fieldMaterial } from '../../../render/surfaces/shader.js';
import { SURF, surface } from '../../../render/surfaces.js';

const read = (text, Type) => {
  const raw = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Type(raw.buffer);
};
let streams, material;
function unpack() {
  if (!streams) {
    const shapes = {};
    for (const [name, [ids, values]] of Object.entries(baked.moves))
      shapes[name] = [read(ids, Uint16Array), read(values, Int16Array)];
    streams = {
      pos: read(baked.position, Int16Array),
      norm: read(baked.normal, Int8Array),
      uv: read(baked.uv, Uint16Array),
      kind: read(baked.tissue, Uint8Array),
      shapes,
      levels: baked.levels.map((x) => read(x, Uint16Array)),
    };
  }
  return streams;
}
// Only this face receives this UV sheet. No global colour conversion, lighting adjustment or
// replacement skin on another character. No retries/CDN; use a sensible complexion while decoding.
function portraitPaint() {
  if (material) return material;
  const mat = (material = fieldMaterial('Red · portrait', SURF, { actor: true }));
  portraitOptics(mat);
  const pixel = new T.DataTexture(new Uint8Array([217, 172, 140, 255]), 1, 1);
  pixel.colorSpace = T.SRGBColorSpace;
  pixel.needsUpdate = true;
  mat.map = pixel;
  if (typeof Image !== 'undefined' && typeof document !== 'undefined') {
    const img = new Image();
    const ready = new Promise((resolve) => {
      img.onload = () => {
        const tex = new T.Texture(img);
        tex.name = 'Red · face and eyes';
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        mat.map = tex;
        mat.needsUpdate = true;
        pixel.dispose();
        resolve(true);
      };
      img.onerror = () => resolve(false);
    });
    Object.defineProperty(mat.userData, 'portraitReady', { value: ready });
    img.src = 'data:image/jpeg;base64,' + baked.albedo;
  }
  return mat;
}
const skin = surface('skin', { size: 0.00093, finish: 0.34, thin: 0.063 }),
  eye = surface('eye', { size: 0.00044, finish: 0.82 }),
  lining = surface('skin', { size: 0.00059, finish: 0.49 });
const v3 = (arr, itemSize) => new T.BufferAttribute(arr, itemSize);
export function redPortrait(joint, radii, detail) {
  const a = unpack(),
    // The donor's open dental fitting guides and suspended tongue proxy are NOT mouth surfaces.
    source = a.levels[detail >= 0.8 ? 0 : detail >= 0.48 ? 1 : 2].filter(
      (id) => a.kind[id] !== SURF.horn && a.kind[id] !== SURF.slime,
    );
  // Compact each distance mesh. Faraway Red does not allocate or process the full portrait's
  // expressions; identical detail levels on different Red instances share the result via buildActor.
  const verts = [],
    map = new Map(),
    ix = Uint16Array.from(source, (id) => {
      if (!map.has(id)) {
        map.set(id, verts.length);
        verts.push(id);
      }
      return map.get(id);
    });
  const count = verts.length,
    pos = new Float32Array(count * 3),
    nor = new Float32Array(count * 3),
    colour = new Float32Array(count * 3),
    uvs = new Float32Array(count * 2),
    lens = new Float32Array(count * 4),
    sf = new Float32Array(count * 4),
    v = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const id = verts[i],
      k = a.kind[id];
    for (let d = 0; d < 3; d++) pos[i * 3 + d] = (a.pos[id * 3 + d] / 16000) * radii[d];
    v.set(a.norm[id * 3] / radii[0], a.norm[id * 3 + 1] / radii[1], a.norm[id * 3 + 2] / radii[2])
      .normalize()
      .toArray(nor, i * 3);
    const x = pos[i * 3] / radii[0],
      y = pos[i * 3 + 1] / radii[1],
      z = pos[i * 3 + 2] / radii[2];
    if (k === SURF.eye) fitCornea(x, y, z, radii, pos, nor, lens, i);
    sf.set(k === SURF.eye ? eye : skin, i * 4);
    if (k === SURF.skin) {
      lens[i * 4 + 2] = -croppedRoots(x, y, z);
      if (Math.abs(x) > 0.83 && y < 0.15 && y > -0.53) sf[i * 4 + 3] = 0.5;
      sf[i * 4 + 2] +=
        0.15 *
        Math.max(0, 1 - Math.abs(x) / 0.25) *
        Math.max(0, 1 - Math.abs(y + 0.26) / 0.22) *
        Math.max(0, Math.min(1, z));
    }
    colour.set([1, 1, 1], i * 3);
    uvs.set([a.uv[id * 2] / 65535, a.uv[id * 2 + 1] / 65535], i * 2);
    // This UV island is the continuous inner lips, buccal walls, floor and palate. It meets
    // the vermilion at a welded position; no dark card or duplicate shell in the aperture.
    if (k === SURF.skin && uvs[2 * i] > 0.75 && uvs[2 * i + 1] < 0.14) {
      sf.set(lining, i * 4);
      lens.set([...radii, -3], i * 4);
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['color', colour, 3],
    ['uv', uvs, 2],
    ['redLens', lens, 4],
    ['surf', sf, 4],
    ['flow', new Float32Array(count * 3), 3],
    ['glow', new Float32Array(count), 1],
  ])
    geo.setAttribute(name, v3(data, size));
  geo.setIndex(v3(ix, 1));
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = Object.entries(a.shapes).map(([name, [ids, delta]]) => {
    const shape = new Float32Array(count * 3);
    for (let i = 0; i < ids.length; i++) {
      const idx = map.get(ids[i]);
      if (idx === undefined) continue;
      for (let d = 0; d < 3; d++) shape[idx * 3 + d] = (delta[i * 3 + d] / 48000) * radii[d];
    }
    const res = v3(shape, 3);
    res.name = name;
    return res;
  });
  const eyeCentre = socket.map((v, i) => v * radii[i]);
  for (const side of ['glance', 'focusUp']) {
    const a0 = new Float32Array(count * 3),
      n0 = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      if (a.kind[verts[i]] !== SURF.eye) continue;
      const x = pos[i * 3] - Math.sign(pos[i * 3]) * eyeCentre[0],
        y = pos[i * 3 + 1] - eyeCentre[1],
        z = pos[i * 3 + 2] - eyeCentre[2];
      a0.set(side === 'glance' ? [z * 0.075, 0, -x * 0.075] : [0, z * 0.049, -y * 0.049], i * 3);
      const [nx, ny, nz] = nor.subarray(i * 3, i * 3 + 3);
      n0.set(
        side === 'glance' ? [nz * 0.075, 0, -nx * 0.075] : [0, nz * 0.049, -ny * 0.049],
        i * 3,
      );
    }
    const b = v3(a0, 3);
    b.name = side;
    geo.morphAttributes.position.push(b);
    if (!geo.morphAttributes.normal)
      geo.morphAttributes.normal = Object.keys(a.shapes).map((name) => {
        const v = v3(new Float32Array(count * 3), 3);
        v.name = name;
        return v;
      });
    const nm = v3(n0, 3);
    nm.name = side;
    geo.morphAttributes.normal.push(nm);
  }
  rimAndLashes(geo, radii, detail);
  articulateFace(geo, radii, detail);
  oralCavity(geo, radii, detail);
  speechNormals(geo);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mesh = new RedSpeechMesh(geo, portraitPaint());
  mesh.name = 'head paint';
  mesh.userData.portrait = 'red';
  mesh.castShadow = mesh.receiveShadow = true;
  joint.add(mesh);
  return mesh;
}
