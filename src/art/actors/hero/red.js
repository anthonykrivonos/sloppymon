// Red's fitted HM08 character sculpt. Geometry, three distance meshes, expressions and a cropped
// UV colour map are embedded, including in the offline edition. Provenance: docs/characters/RED.md.
import * as T from 'three';
import baked from './red-face.json';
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
  // The corneal tear film resolves the real window/sky at higher angular detail than skin.
  // Replace only the missing sharp part of the probe, not a white dot fixed to the eye.
  const photo = { value: null },
    active = { value: 0 },
    baseRender = mat.onBeforeRender,
    compile = mat.onBeforeCompile;
  mat.onBeforeRender = function (r, scene, ...args) {
    baseRender.call(this, r, scene, ...args);
    photo.value = scene.userData.look?.radianceMap || null;
    active.value = photo.value ? 1 : 0;
  };
  mat.onBeforeCompile = function (s, r) {
    compile.call(this, s, r);
    s.uniforms.portraitSky = photo;
    s.uniforms.portraitProbe = active;
    s.fragmentShader =
      'uniform sampler2D portraitSky; uniform float portraitProbe;\n' +
      s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
      if(sfKind==S_eye && portraitProbe>.5){
        vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
        vec2 eyeUV=vec2(atan(ray.z,ray.x)*.15915494+.5,asin(clamp(ray.y,-1.,1.))*.31830989+.5);
        vec3 sharp=textureLod(portraitSky,eyeUV,0.).rgb, broad=textureLod(portraitSky,eyeUV,3.).rgb;
        float f=.026+.974*pow(1.-max(0.,dot(normal,geometryViewDir)),5.);
        reflectedLight.indirectSpecular+=max(sharp-broad,vec3(0.))*f;
      }`,
      );
  };
  mat.customProgramCacheKey = () => 'Red-portrait-optics-1';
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
  enamel = surface('horn', { size: 0.001, finish: 0.67 }),
  tongue = surface('slime', { size: 0.00068, finish: 0.68 });
const v3 = (arr, itemSize) => new T.BufferAttribute(arr, itemSize);
export function redPortrait(joint, radii, detail) {
  const a = unpack(),
    source = a.levels[detail >= 0.8 ? 0 : detail >= 0.48 ? 1 : 2];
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
    // The colour lies on the iris; the specular normal belongs to the convex tear film above it.
    if (k === SURF.eye)
      v.set(
        (x - Math.sign(x) * 0.369) / (0.191 * 0.191 * radii[0]),
        (y + 0.0025) / (0.129 * 0.129 * radii[1]),
        (z - 0.697) / (0.156 * 0.156 * radii[2]),
      )
        .normalize()
        .toArray(nor, i * 3);
    sf.set(
      k === SURF.eye ? eye : k === SURF.horn ? enamel : k === SURF.slime ? tongue : skin,
      i * 4,
    );
    if (k === SURF.skin) {
      if (Math.abs(x) > 0.83 && y < 0.15 && y > -0.53) sf[i * 4 + 3] = 0.5;
      sf[i * 4 + 2] +=
        0.15 *
        Math.max(0, 1 - Math.abs(x) / 0.25) *
        Math.max(0, 1 - Math.abs(y + 0.26) / 0.22) *
        Math.max(0, Math.min(1, z));
    }
    colour.set(
      k === SURF.horn ? [0.67, 0.57, 0.43] : k === SURF.slime ? [0.35, 0.078, 0.083] : [1, 1, 1],
      i * 3,
    );
    uvs.set([a.uv[id * 2] / 65535, a.uv[id * 2 + 1] / 65535], i * 2);
  }
  const geo = new T.BufferGeometry();
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['color', colour, 3],
    ['uv', uvs, 2],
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
  const eyeCentre = [0.369 * radii[0], -0.0025 * radii[1], 0.697 * radii[2]];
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
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mesh = new T.Mesh(geo, portraitPaint());
  mesh.name = 'head paint';
  mesh.userData.portrait = 'red';
  mesh.castShadow = mesh.receiveShadow = true;
  joint.add(mesh);
  return mesh;
}
