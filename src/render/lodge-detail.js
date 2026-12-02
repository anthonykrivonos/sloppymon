// A nested, metric 3DEP crop on the lodge headwall. Only elevations ship; the following
// normals, sky opening, potential tree cover and directional horizon angles are derived.
import * as T from 'three';
import { encoded } from './highland-detail.js';
import { jointMap, jointGLSL } from './lodge-joints.js';
import { terrainHorizon } from './terrain-horizon.js';
export const lodgeGrid = {
  left: 298,
  top: 294,
  w: 608,
  h: 448,
  sub: 4,
  scale: 2.53,
  angle: (185 * Math.PI) / 180,
};
const { left, top, w, h, sub, scale, angle } = lodgeGrid,
  cs = Math.cos(angle),
  sn = Math.sin(angle);
const clamp = (t) => Math.max(0, Math.min(1, t)),
  smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
let elevations, cached;
function decode() {
  const out = new Int16Array(w * h),
    s = atob(encoded);
  let cur = 0;
  const bit = () => (s.charCodeAt(cur >> 3) >> (cur++ & 7)) & 1;
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k++) {
      let q = 0;
      while (!bit()) {
        if (++q > 4096 || cur > s.length * 8) throw Error('Invalid lodge relief');
      }
      const sym = 4 * q + bit() + 2 * bit(),
        l = i ? out[k - 1] : 0,
        up = j ? out[k - w] : 0,
        ul = i && j ? out[k - w - 1] : 0;
      const prediction = Math.max(Math.min(l, up), Math.min(Math.max(l, up), l + up - ul));
      out[k] = prediction + (sym & 1 ? -((sym + 1) >> 1) : sym >> 1);
    }
  if (Math.ceil(cur / 8) !== s.length) throw Error('Lodge relief size');
  return out;
}
function elevationGrid(coarseAltitude) {
  if (elevations) return elevations;
  const grid = new Float32Array(w * h),
    detail = decode();
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k++) {
      grid[k] =
        coarseAltitude(left + (i + 0.5) / sub - 0.5, top + (j + 0.5) / sub - 0.5) + detail[k];
    }
  return (elevations = grid);
}
export function surveyDetail(px, pz, base, coarseAltitude) {
  const x = (px + 0.5 - left) * sub - 0.5,
    z = (pz + 0.5 - top) * sub - 0.5;
  const margin = Math.min(x, z, w - 1 - x, h - 1 - z);
  if (margin <= 0) return base;
  const data = elevationGrid(coarseAltitude),
    i = Math.floor(x),
    j = Math.floor(z),
    k = j * w + i,
    u = x - i,
    v = z - j;
  const detail =
    (data[k] * (1 - u) + data[k + 1] * u) * (1 - v) +
    (data[k + w] * (1 - u) + data[k + w + 1] * u) * v;
  return base + (detail - base) * smooth(0, 10, margin);
}
function texture(bytes, width, height, name) {
  const t = new T.DataTexture(bytes, width, height, T.RGBAFormat);
  t.name = name;
  t.colorSpace = T.NoColorSpace;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
export function lodgeMaps(coarseAltitude) {
  if (cached) return cached;
  const raw = elevationGrid(coarseAltitude),
    ys = new Float32Array(w * h),
    field = new Uint8Array(4 * w * h);
  const step = scale / sub,
    source = 72.3608217225 / sub;
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k++) {
      const px = left + (i + 0.5) / sub - 0.5,
        pz = top + (j + 0.5) / sub - 0.5;
      const alt = raw[k];
      const R = Math.hypot(px - 250, pz - 255) * scale;
      ys[k] = -23 + ((alt - 1160) * 0.072 + 23) * smooth(276, 332, R) * (1 - smooth(546, 610, R));
    }
  const idx = (x, z) => Math.max(0, Math.min(w - 1, x)) + w * Math.max(0, Math.min(h - 1, z));
  // Derive convergence from downhill flow on the measured surface. Process height bins in
  // descending order: water can travel only to an already-lower bin, never around a loop.
  const heads = new Int32Array(14000).fill(-1),
    links = new Int32Array(w * h),
    flow = new Uint32Array(w * h).fill(1);
  for (let k = 0; k < raw.length; k++) {
    const q = Math.floor(raw[k] * 4);
    links[k] = heads[q];
    heads[q] = k;
  }
  for (let q = heads.length - 1; q >= 0; q--)
    for (let k = heads[q]; k >= 0; k = links[k]) {
      const x = k % w,
        z = (k - x) / w;
      let to = -1,
        best = 0;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const m = idx(x + dx, z + dz),
            drop = (raw[k] - raw[m]) * (dx && dz ? 0.7071 : 1);
          if (drop > best && Math.floor(raw[m] * 4) < q) {
            best = drop;
            to = m;
          }
        }
      if (to >= 0) flow[to] += flow[k];
    }
  // A distant stand has crowns, not a green painted cap. This is a height envelope for
  // lighting only, restricted below to plantable shelves; it adds no trees to the route.
  const tops = new Float32Array(w * h);
  let seed = 0x4b31c46a;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < h; j += 6)
    for (let i = 0; i < w; i += 6) {
      const x = i + random() * 6,
        z = j + random() * 6,
        rad = 2.6 + random() * 2.6,
        high = 0.65 + random() * 1.35;
      for (let y0 = Math.max(0, Math.floor(z - rad)); y0 <= Math.min(h - 1, z + rad); y0++)
        for (let x0 = Math.max(0, Math.floor(x - rad)); x0 <= Math.min(w - 1, x + rad); x0++) {
          const d = ((x - x0) ** 2 + (z - y0) ** 2) / (rad * rad),
            k = x0 + y0 * w;
          if (d < 1) tops[k] = Math.max(tops[k], high * (1 - d) ** 1.3);
        }
    }
  const stride = 4,
    sw = w / stride,
    sh = h / stride;
  // Four bearings enclose the game's entire east-to-west solar arc (and its moon).
  // For sky access, include the other side of the dome. Horizon samples are in ground metres.
  const bearings = [-145, -108.333333, -71.666667, -35, 10, 60, 110, 160].map((deg) => {
    const a = (deg * Math.PI) / 180 + angle;
    return [Math.cos(a), Math.sin(a)];
  });
  const { horizon, open } = terrainHorizon(ys, w, h, stride, step, bearings);
  // Adjacent texels share clamped row and column offsets. Reuse exactly those integer
  // addresses; no approximations to the measured heights or the material are involved.
  const offsets = (n, scale, d) =>
    Int32Array.from({ length: n }, (_, i) => scale * Math.max(0, Math.min(n - 1, i + d)));
  const [xm, xp, xm5, xp5, xm18, xp18] = [-1, 1, -5, 5, -18, 18].map((d) => offsets(w, 1, d));
  const [zm, zp, zm5, zp5, zm18, zp18] = [-1, 1, -5, 5, -18, 18].map((d) => offsets(h, w, d));
  const saturated = Math.ceil(2 ** 7.7 - 1);
  const chuteAt = Float64Array.from({ length: saturated + 1 }, (_, i) =>
    smooth(2, 7.7, Math.log2(1 + i)),
  );
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k++) {
      const row = j * w,
        l = row + xm[i],
        r = row + xp[i],
        t = zm[j] + i,
        b = zp[j] + i;
      // Derivatives on the actual metric surface, rotated from survey to world. Octahedral
      // storage retains the grazing normals on a cliff; no light direction is painted here.
      const f = 4 * k;
      const pitch =
        (Math.atan(Math.hypot(raw[r] - raw[l], raw[b] - raw[t]) / (2 * source)) * 180) / Math.PI;
      const bench =
        raw[k] - 0.25 * (raw[row + xm5[i]] + raw[row + xp5[i]] + raw[zm5[j] + i] + raw[zp5[j] + i]);
      const fracture = raw[k] - 0.25 * (raw[l] + raw[r] + raw[t] + raw[b]);
      // Steep continuous faces shed soil. Benches, alluvial toes and concave clefts retain
      // scree and conifers. The measurement is elevation; these cover types are an inference.
      const spur =
        raw[k] -
        0.25 * (raw[row + xm18[i]] + raw[row + xp18[i]] + raw[zm18[j] + i] + raw[zp18[j] + i]);
      const chute = chuteAt[Math.min(flow[k], saturated)];
      const bare = smooth(
        11,
        44,
        pitch + Math.max(-9, Math.min(8, bench * 0.28)) + (raw[k] - 2150) * 0.009 + 0.065 * spur,
      );
      const planted = (1 - bare) * (0.91 - 0.4 * chute);
      const gx = (ys[r] - ys[l] + planted * (tops[r] - tops[l])) / (2 * step),
        gz = (ys[b] - ys[t] + planted * (tops[b] - tops[t])) / (2 * step);
      const nx = -cs * gx - sn * gz,
        nz = sn * gx - cs * gz,
        n = 1 / (Math.abs(nx) + 1 + Math.abs(nz));
      field[f] = Math.round((nx * n * 0.5 + 0.5) * 255);
      field[f + 1] = Math.round((nz * n * 0.5 + 0.5) * 255);
      const stone = clamp(
        0.71 + 0.11 * Math.tanh(fracture * 0.43) + 0.16 * Math.tanh(bench * 0.1) - 0.27 * chute,
      );
      const soil =
        0.04 +
        0.1 * smooth(-18, 17, bench) +
        0.06 * smooth(1650, 2550, raw[k]) +
        0.11 * clamp(tops[k] / 1.6) -
        0.035 * chute;
      field[f + 2] = Math.round(255 * (soil + bare * (stone - soil)));
      field[f + 3] = Math.round(
        open[(i >> 2) + (j >> 2) * sw] * (1 - 0.27 * planted * (1 - clamp(tops[k] / 1.5))),
      );
    }
  return (cached = {
    face: texture(field, w, h, 'Kanto · measured headwall and plantable shelves'),
    horizon: texture(horizon, sw, sh, 'Kanto · local terrain horizon angles'),
  });
}
// The coarse range still has its own continuous maps. Mix only within the measured inset;
// keep the ordinary camera, lighting rig, fog density and all non-range objects unchanged.
export function lodgeShader(s, textures, light) {
  s.uniforms.lodgeFace = { value: textures.face };
  s.uniforms.lodgeHorizon = { value: textures.horizon };
  s.uniforms.lodgeLamp = { value: light };
  s.uniforms.lodgeJoints = { value: jointMap() };
  const vary = 'varying vec2 lodgeUv;varying vec3 lodgePosition;\n';
  s.vertexShader =
    vary +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' +
        `lodgePosition=position;lodgeUv=(vec2(250.5,255.5)+mat2(${cs / scale},${sn / scale},${-sn / scale},${cs / scale})*(position.xz-vec2(60.,45.))-vec2(${left}.,${top}.))/vec2(${w / sub}.,${h / sub}.);`,
    );
  s.fragmentShader =
    vary +
    jointGLSL +
    '\nuniform sampler2D lodgeFace,lodgeHorizon;uniform vec3 lodgeLamp;\n' +
    s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      vec2 edge=min(lodgeUv,1.-lodgeUv)*vec2(${w}.,${h}.);float layerWeight=smoothstep(177./360.,197./360.,vMapUv.x)*(1.-smoothstep(240./360.,260./360.,vMapUv.x));
      float lodgeBlend=layerWeight*smoothstep(.5,11.,min(edge.x,edge.y));vec4 faceData=vec4(.5,.5,0.,1.);float rockSun=1.;vec3 localRock=vec3(0.,1.,0.);
      if(lodgeBlend>.001){faceData=texture2D(lodgeFace,lodgeUv);
       float ledge=faceData.b;vec3 stand=vec3(.039,.061,.037),scree=vec3(.235,.206,.167),bed=vec3(.54,.49,.426);
       vec2 o=faceData.rg*2.-1.;localRock=normalize(vec3(o.x,max(0.,1.-abs(o.x)-abs(o.y)),o.y));
       vec3 grad;float fissure,block;outcrop(lodgePosition,localRock,grad,fissure,block);
       float exposed=smoothstep(.20,.70,ledge);localRock=normalize(localRock-exposed*1.18*grad);
       vec3 reflectance=mix(stand,scree,smoothstep(.07,.58,ledge));reflectance=mix(reflectance,bed,smoothstep(.46,.96,ledge));
       reflectance*=mix(1.,(.76+.39*block)*(1.-.64*fissure),exposed);
       diffuseColor.rgb=mix(diffuseColor.rgb,reflectance,lodgeBlend);
       diffuseColor.a=mix(diffuseColor.a,(.24+.76*faceData.a)*(1.-.65*fissure*exposed),lodgeBlend);
       float az=degrees(atan(lodgeLamp.z,lodgeLamp.x));float t=clamp((az+145.)/(110./3.),0.,3.);
       vec4 hor=texture2D(lodgeHorizon,lodgeUv);float barrier=t<1.?mix(hor.r,hor.g,t):(t<2.?mix(hor.g,hor.b,t-1.):mix(hor.b,hor.a,t-2.));
       float sunEl=asin(clamp(lodgeLamp.y,-1.,1.))*(2./3.14159265);rockSun=mix(1.,smoothstep(barrier-.025,barrier+.025,sunEl),lodgeBlend);
      }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      if(lodgeBlend>.001){normal=normalize(mix(normal,normalize(normalMatrix*localRock)*faceDirection,lodgeBlend));}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=rockSun;reflectedLight.directSpecular*=rockSun;',
      );
}
