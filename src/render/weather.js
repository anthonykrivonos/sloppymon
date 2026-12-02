// A moving layer of condensed water over Kanto. Sky, sunlight on surfaces and the optical
// probe intersect the SAME layer. World metres fix a shadow to the land, not to the camera.
// R: column of cloud water; G: thin cirrus. The field is static; only two offsets change.
import * as T from 'three';
import { rand32 } from '../atlas.js';
import { accessGLSL, bindSkyAccess, shelterMaps } from './sky-access.js';
import { windowUniforms, windowFlux, windowSunGLSL } from './window-sun.js';
const SIDE = 256,
  SPAN = 768,
  BASE = 124,
  WIND = [1.32, -0.58],
  inv = 1 / SPAN;
const clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => x * x * (3 - 2 * x);
let deck;
const activeBeam = new Float32Array(4),
  activeSlope = new Float32Array(4);
function createDeck() {
  const rng = rand32(53019),
    grid = Float32Array.from({ length: 128 * 128 }, rng),
    out = new Uint8Array(SIDE * SIDE * 2);
  function value(u, v, k, off) {
    const x = u * k,
      y = v * k,
      i = Math.floor(x),
      j = Math.floor(y),
      s = ease(x - i),
      t = ease(y - j);
    const at = (i, j) =>
      grid[
        (((((j % k) + k) % k) + 37 * off) & 127) * 128 + (((((i % k) + k) % k) + 19 * off) & 127)
      ];
    const a = at(i, j),
      b = at(i + 1, j),
      c = at(i, j + 1),
      d = at(i + 1, j + 1);
    return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
  }
  for (let j = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++) {
      const u = (i + 0.5) / SIDE,
        v = (j + 0.5) / SIDE,
        x = u + 0.052 * (value(u, v, 4, 1) - 0.5),
        y = v + 0.048 * (value(u, v, 4, 4) - 0.5);
      const mass =
        0.48 * value(x, y, 8, 2) +
        0.26 * value(x, y, 16, 3) +
        0.16 * value(x, y, 32, 5) +
        0.1 * value(x, y, 64, 6);
      const anvil = ease(clamp((mass - 0.435) / 0.261)),
        streak = ease(
          clamp(
            (value(u * 2 + v, v, 8, 10) * 0.68 + value(u * 2 + v, v, 32, 8) * 0.32 - 0.48) / 0.35,
          ),
        );
      out[2 * (j * SIDE + i)] = Math.round(255 * anvil);
      out[2 * (j * SIDE + i) + 1] = Math.round(255 * streak);
    }
  const t = new T.DataTexture(out, SIDE, SIDE, T.RGFormat);
  t.name = 'Cloud water column (linear)';
  // Immutable, shared by the sky and all native material uniform sets.
  t.clone = () => t;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
export const cloudTexture = () => (deck ??= createDeck());
// One bilinear CPU sample; the look used by dust, grass and lights without a physical shader
// agrees with the beam on the actual player. Cloud *tops* always see the unobscured sun.
function column(u, v) {
  const a = cloudTexture().image.data,
    x = (u - Math.floor(u)) * SIDE - 0.5,
    y = (v - Math.floor(v)) * SIDE - 0.5,
    i = Math.floor(x),
    j = Math.floor(y),
    s = x - i,
    t = y - j;
  const at = (i, j) => {
    const k = ((j & 255) * SIDE + (i & 255)) * 2;
    return (1.85 * a[k] + 0.13 * a[k + 1]) / 255;
  };
  const A = at(i, j),
    B = at(i + 1, j),
    C = at(i, j + 1),
    D = at(i + 1, j + 1);
  return A + (B - A) * s + (C - A) * t + (A - B - C + D) * s * t;
}
export function cloudPhase(look, x, y, z, t) {
  const s = look.sunAt,
    alt = Math.max(0.045, s.y),
    k = 1 / Math.max(0.42, s.y),
    sx = s.x / alt,
    sz = s.z / alt;
  const u = (BASE * sx + t * WIND[0]) * inv + 0.306,
    v = (BASE * sz + t * WIND[1]) * inv + 0.478;
  const beam = (look.cloudBeam ??= new Float32Array(4)),
    slope = (look.cloudSlope ??= new Float32Array(2));
  beam[0] = u;
  beam[1] = v;
  beam[2] = s.y > 0 ? k : 0;
  beam[3] = inv;
  slope[0] = sx * inv;
  slope[1] = sz * inv;
  look.directTransmission =
    beam[2] > 0 ? Math.exp(-k * column(u + x * inv - y * slope[0], v + z * inv - y * slope[1])) : 1;
}
export const columnGLSL = `\n#ifndef KANTO_CLOUD_COLUMN\n#define KANTO_CLOUD_COLUMN\nuniform sampler2D kantoCloudWater;
 vec2 cloudUV(vec3 p,vec3 ray,float clock){return (p.xz+ray.xz*(124.-p.y)/max(.045,ray.y)+clock*vec2(1.32,-.58))/768.+vec2(.306,.478);}
 float cloudT(vec2 column,float extinction){return exp(-dot(column,vec2(1.85,.13))*extinction);}\n#endif\n`;
export const beamGLSL = `\n#ifndef KANTO_BEAM\n#define KANTO_BEAM\nuniform vec4 kantoBeam,kantoShear;
 float weatherSun(vec3 p){if(kantoBeam.z<=0.)return 1.;vec2 uv=kantoBeam.xy+p.xz*kantoBeam.w-p.y*kantoShear.xy;
 return cloudT(texture2D(kantoCloudWater,uv).rg,kantoBeam.z);}\n#endif\n`;
export const beamUniforms = () => ({
  kantoBeam: { value: activeBeam },
  kantoShear: { value: activeSlope },
  kantoCloudWater: { value: cloudTexture() },
  kantoShelter: { value: shelterMaps },
});
let installed = false;
/** Native Three materials, including a kit's own onBeforeCompile hooks, keep their own light
 * equations. Only the incoming flux of the first directional source is modulated. Shared
 * typed-array uniforms survive Three's standard-uniform cloning without per-material updates. */
export function installLightMasks() {
  if (!installed) {
    const anchor = 'getDirectionalLightInfo( directionalLight, directLight );',
      src = T.ShaderChunk.lights_fragment_begin;
    if (!src.includes(anchor)) throw Error('Directional sunlight hook missing');
    T.ShaderChunk.lights_pars_begin += `\n${columnGLSL}\n${beamGLSL}\n${accessGLSL}\n${windowSunGLSL}\n`;
    // Only the indirect sky component is occluded by crowns. Sun, lamps and emissions still
    // use their actual paths; the tops of the trees themselves are open to the sky.
    T.ShaderChunk.lights_fragment_end += `\n float kantoVisibleSky;vec3 kantoSkyReturn=skyTransfer(cameraPosition+geometryPosition*mat3(viewMatrix),geometryNormal,kantoVisibleSky);\n float kantoOpenSky=dot(kantoSkyReturn,vec3(.2126,.7152,.0722));reflectedLight.indirectDiffuse*=kantoSkyReturn;reflectedLight.indirectSpecular*=mix(1.,kantoVisibleSky,.72);\n`;
    T.ShaderChunk.lights_fragment_begin = windowFlux(
      src.replace(
        anchor,
        anchor +
          `\n#if UNROLLED_LOOP_INDEX == 0\n if(kantoBeam.z>0.)directLight.color*=weatherSun(cameraPosition+geometryPosition*mat3(viewMatrix));\n#endif\n`,
      ),
    );
    for (const name of ['standard', 'physical', 'phong', 'toon', 'lambert'])
      Object.assign(T.ShaderLib[name].uniforms, beamUniforms(), windowUniforms());
    installed = true;
  }
}
export function enableWeather(scene, look) {
  installLightMasks();
  const before = scene.onBeforeRender,
    after = scene.onAfterRender;
  // Nested renders (probes or thumbnails) do not leak this scene's sun into a room.
  const saved = new Float32Array(4),
    tilt = new Float32Array(4),
    priorMaps = [null, null, null];
  scene.onBeforeRender = function (...args) {
    before.apply(this, args);
    saved.set(activeBeam);
    tilt.set(activeSlope);
    activeBeam.set(look.cloudBeam);
    activeSlope.set(look.cloudSlope);
    for (let i = 0; i < 3; i++) priorMaps[i] = shelterMaps[i];
    activeSlope[2] = bindSkyAccess(scene, args[0]) ? 1 : 0;
  };
  scene.onAfterRender = function (...args) {
    activeBeam.set(saved);
    activeSlope.set(tilt);
    for (let i = 0; i < 3; i++) shelterMaps[i] = priorMaps[i];
    after.apply(this, args);
  };
  scene.addEventListener('dispose', () => {
    scene.onAfterRender = after;
  });
}
