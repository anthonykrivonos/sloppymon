import * as T from 'three';
import data from './red-hair.json';
import tips from './red-tips.json';
import { cutHair } from './locks.js';
import { SURF, surface } from '../../../render/surfaces.js';
import { fieldMaterial } from '../../../render/surfaces/shader.js';
const typed = (s, K) => new K(Uint8Array.from(atob(s), (v) => v.charCodeAt(0)).buffer);
let mat;
function fibres() {
  if (mat) return mat;
  mat = fieldMaterial('Red · cut hair', SURF, { actor: true, double: true });
  const fallback = new T.DataTexture(new Uint8Array([51, 40, 34, 255]), 1, 1);
  fallback.colorSpace = T.SRGBColorSpace;
  fallback.needsUpdate = true;
  mat.map = fallback;
  mat.alphaTest = 0.21;
  mat.alphaToCoverage = true;
  const compile = mat.onBeforeCompile;
  mat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
      #if defined(ALPHA_TO_COVERAGE) && defined(USE_MAP)
       if(vMapUv.x>.8001 && sfLow<.5){
        // The tip atlas already contains the area covered by sub-pixel fibres. Preserve
        // that coverage in MSAA rather than turning a half-covered hair into black wire.
        diffuseColor.a=smoothstep(.045,.95,diffuseColor.a);if(diffuseColor.a<.025)discard;
       }else{
        #include <alphatest_fragment>
       }
      #else
       #include <alphatest_fragment>
      #endif`,
    );
  };
  mat.customProgramCacheKey = () => 'Red-cropped-fibre-coverage-1';
  // RGBA cutouts, not translucent sheets: solid surviving samples write normal depth and shadow.
  // Neither the map nor its normals contain painted highlights.
  if (typeof Image !== 'undefined' && typeof document !== 'undefined') {
    const image = (bytes) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = 'data:image/webp;base64,' + bytes;
      });
    const load = async (name, key, space) => {
      const [img, strip] = await Promise.all([
        image(data[key]),
        key === 'map' ? image(tips) : null,
      ]);
      if (!img) return false;
      let source = img;
      if (strip) {
        // Replace only the loose-fibre UV strip. Use the same single RGBA atlas in the colour
        // and shadow passes, including their mipmaps; no sorted transparent triangles.
        source = document.createElement('canvas');
        source.width = img.width;
        source.height = img.height;
        const ctx = source.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          ctx.clearRect(1024, 0, 256, 1024);
          ctx.drawImage(strip, 1024, 0, 256, 1024);
        } else source = img;
      }
      const tex = new T.Texture(source);
      tex.name = name;
      tex.colorSpace = space;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      mat[key] = tex;
      mat.needsUpdate = true;
      if (key === 'map') fallback.dispose();
      return true;
    };
    Object.defineProperty(mat.userData, 'portraitReady', {
      value: Promise.all([
        load('Red · hair fibres', 'map', T.SRGBColorSpace),
        load('Red · strand relief', 'normalMap', T.NoColorSpace),
      ]),
    });
  }
  mat.normalScale.set(0.34, 0.34);
  return mat;
}
export function redGroom(joint, radii, detail) {
  const pos = typed(data.position, Int16Array),
    ns = typed(data.normal, Int8Array),
    u = typed(data.uv, Uint16Array),
    ix = typed(detail >= 0.8 ? data.index : data.levels[detail >= 0.48 ? 0 : 1], Uint16Array),
    cut = cutHair({ pos, nor: ns, uv: u, index: ix }, detail),
    count = cut.P.length / 3;
  const p = new Float32Array(cut.P.length),
    n = new Float32Array(cut.N.length),
    d = new Float32Array(cut.D.length),
    c = new Float32Array(cut.C),
    sf = new Float32Array(count * 4),
    v = new T.Vector3(),
    lay = new T.Vector3();
  const r = radii.map((x, i) => x / joint.scale.toArray()[i]),
    brush = surface('hair', { size: 0.0024, finish: 0.29 });
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) p[i * 3 + k] = cut.P[i * 3 + k] * r[k];
    v.set(cut.N[i * 3] / r[0], cut.N[i * 3 + 1] / r[1], cut.N[i * 3 + 2] / r[2])
      .normalize()
      .toArray(n, i * 3);
    lay
      .set(cut.D[i * 3] * r[0], cut.D[i * 3 + 1] * r[1], cut.D[i * 3 + 2] * r[2])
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
    ['color', c, 4],
    ['surf', sf, 4],
    ['glow', new Float32Array(count), 1],
  ])
    geom.setAttribute(key, new T.BufferAttribute(array, size));
  geom.setAttribute('uv', new T.Float32BufferAttribute(cut.U, 2));
  geom.setIndex(new T.Uint16BufferAttribute(cut.I, 1));
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  const m = new T.Mesh(geom, fibres());
  m.name = 'Red · cropped groom';
  m.castShadow = m.receiveShadow = true;
  joint.add(m);
}
