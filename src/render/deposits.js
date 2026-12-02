// Physical height samples, in metres. Soil contains sparse angular fragments embedded to
// different depths; bedrock has joints between solid plates; sand has fine quartz and a few
// shell chips. A slope is computed from the neighbouring physical heights, not painted as a
// bright-and-dark pair. Each layer has the same footprint, NOT the same distribution of stones.
import * as T from 'three';
import { rand32 } from '../atlas.js';
import { trailBeds } from './trail-bed.js';
const N = 384,
  SPAN = 1.92,
  cell = SPAN / N,
  wrap = (i) => ((i % N) + N) % N;
export function depositTile() {
  const bytes = new Uint8Array(N * N * 4 * 5);
  for (let layer = 0; layer < 3; layer++) {
    const rand = rand32(521 + layer * 3457),
      h = new Float32Array(N * N),
      m = new Float32Array(N * N),
      a = new Float32Array(N * N);
    for (let i = 0; i < h.length; i++) {
      m[i] = 0.43 + 0.1 * rand();
      h[i] = (rand() - 0.5) * (layer === 2 ? 0.00085 : 0.0018);
    }
    if (layer === 1) {
      // Folded mineral laminae run through the host rock. Real joints terminate or branch;
      // a Voronoi cell boundary around every patch looked like masonry in the close-up.
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const x = (6.283185 * (i + 0.5)) / N,
            y = (6.283185 * (j + 0.5)) / N,
            k = j * N + i;
          const fold = 0.84 * Math.sin(2 * x + y) + 0.29 * Math.sin(3 * y - x),
            bed = Math.sin(2 * x + 3 * y + fold),
            vein =
              Math.exp(
                -7.5 * Math.abs(Math.sin(2 * x + 5 * y + fold * 1.8 + 0.27 * Math.sin(5 * x))),
              ) * Math.max(0, Math.sin(x - y + 0.72 * Math.cos(3 * y)) - 0.12);
          const lamina = Math.max(0, bed) * (0.42 + 0.28 * Math.cos(x - 2 * y));
          h[k] += 0.0039 * lamina + 0.0024 * vein;
          m[k] = 0.44 + 0.09 * bed + 0.32 * vein + 0.095 * (rand() - 0.5);
          a[k] = 0.56 - 0.29 * vein + 0.12 * lamina;
        }
      for (let j = 0; j < 8; j++) {
        let x = rand() * N,
          y = rand() * N,
          ang = rand() * 6.283;
        const steps = 4 + Math.floor(rand() * 7),
          width = 1.25 + rand() * 2.4;
        for (let s = 0; s < steps; s++) {
          ang += (rand() - 0.5) * 0.7;
          const len = 5 + rand() * 22,
            dx = Math.cos(ang),
            dy = Math.sin(ang),
            rad = width * Math.sin((Math.PI * (s + 0.6)) / (steps + 0.4));
          for (let t = 0; t < len; t += 0.8)
            for (let w = -Math.ceil(rad * 2); w <= rad * 2; w++) {
              const px = wrap(Math.floor(x + dx * t - dy * w)),
                py = wrap(Math.floor(y + dy * t + dx * w)),
                k = py * N + px,
                g = Math.max(0, 1 - Math.abs(w) / (rad + 0.4));
              h[k] = Math.min(h[k], -0.0055 * g + 0.002);
              m[k] = Math.min(m[k], 0.44 - 0.23 * g);
              a[k] = Math.max(a[k], 0.57 + 0.31 * g);
            }
          x += dx * len;
          y += dy * len;
        }
      }
    }
    // Rasterize irregular cut stones into soil, smaller grit into the sand, crystalline flecks
    // into the rock. Subpixel fines make a rough base; only the protruding cap changes its normal.
    const fragments = layer === 0 ? 3600 : layer === 1 ? 4600 : 3000;
    for (let j = 0; j < fragments; j++) {
      const x = rand() * N,
        y = rand() * N,
        size = Math.pow(rand(), 4.4),
        lx =
          (layer === 0
            ? 0.0045 + 0.034 * size
            : layer === 1
              ? 0.003 + 0.0145 * size
              : 0.0025 + 0.01 * size) / cell,
        ly = lx * (0.4 + 0.55 * rand()),
        ang = rand() * 6.283,
        co = Math.cos(ang),
        si = Math.sin(ang),
        cut = rand() - 0.5,
        rise = cell * lx * (layer === 1 ? 0.12 : 0.21 + rand() * 0.26),
        col = layer === 2 ? 0.46 + rand() * 0.47 : 0.14 + rand() * 0.71,
        exposure = 0.21 + 0.78 * rand(),
        reach = Math.ceil(lx + 1);
      for (let py = Math.floor(y) - reach; py <= y + reach; py++)
        for (let px = Math.floor(x) - reach; px <= x + reach; px++) {
          const dx = px + 0.5 - x,
            dy = py + 0.5 - y,
            u = (co * dx + si * dy) / lx,
            v = (-si * dx + co * dy) / ly;
          const face =
            1 -
            Math.max(
              Math.abs(u),
              Math.abs(v),
              0.72 * Math.abs(u + v * 0.79 + cut * 0.31),
              0.85 * Math.abs(v - u * 0.53),
            );
          if (face <= 0) continue;
          const k = wrap(py) * N + wrap(px),
            cap = Math.min(1, face * 3.5) * exposure;
          h[k] += rise * Math.min(0.96, face * 2.2) * exposure;
          // A margin of trapped fine earth around a seated chip, not per-frame contrast.
          m[k] += (col - m[k]) * cap;
          if (layer === 0) m[k] -= 0.16 * exposure * Math.max(0, 1 - Math.abs(face - 0.13) * 6.4);
          a[k] = Math.min(1, a[k] + cap * (1 - a[k]));
        }
    }
    const at = (i, j) => h[wrap(j) * N + wrap(i)],
      pack = (v) => Math.round(255 * Math.max(0, Math.min(1, v)));
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = j * N + i,
          o = 4 * (k + layer * N * N);
        bytes[o] = pack(0.5 + (0.25 * (at(i + 1, j) - at(i - 1, j))) / cell);
        bytes[o + 1] = pack(0.5 + (0.25 * (at(i, j + 1) - at(i, j - 1))) / cell);
        bytes[o + 2] = pack(m[k]);
        bytes[o + 3] = pack(a[k]);
      }
  }
  trailBeds(bytes, N, SPAN);
  const t = new T.DataArrayTexture(bytes, N, N, 5);
  t.name = 'Loose earth, bedrock, sand, hardpack and settled litter';
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
// A separate hand-lens scale: the centimetre-sized flints above cannot also resolve a
// submillimetre sand grain. Bake actual pits, cleavage flakes or grains, including their
// normal and polish. This small atlas is never created on the low path.
export function microTile() {
  const size = 192,
    metres = 0.112,
    pitch = metres / size,
    wrap = (i) => ((i % size) + size) % size,
    bytes = new Uint8Array(3 * size * size * 4);
  for (let layer = 0; layer < 3; layer++) {
    const rand = rand32(922 + layer * 1081),
      y = new Float32Array(size * size),
      pigment = new Float32Array(y.length).fill(0.5),
      polish = new Float32Array(y.length);
    const count = layer === 2 ? 17500 : layer === 0 ? 7800 : 11000;
    for (let g = 0; g < count; g++) {
      const x = rand() * size,
        z = rand() * size,
        r =
          (layer === 2 ? 0.00035 + 0.00115 * rand() ** 2 : 0.00045 + 0.0021 * rand() ** 3) / pitch,
        v = r * (layer === 1 ? 0.24 + 0.55 * rand() : 0.53 + 0.44 * rand()),
        a = layer === 1 ? 0.57 + (rand() - 0.5) * 0.9 : rand() * 6.283,
        co = Math.cos(a),
        si = Math.sin(a),
        deep = layer === 0 && rand() < 0.46,
        value = deep
          ? 0.1 + 0.2 * rand()
          : layer === 2 && rand() < 0.085
            ? 0.08 + 0.16 * rand()
            : 0.28 + 0.66 * rand(),
        height = pitch * r * (deep ? -0.46 : layer === 1 ? 0.14 : 0.32),
        radius = Math.ceil(r);
      for (let j = Math.floor(z) - radius; j <= z + radius; j++)
        for (let i = Math.floor(x) - radius; i <= x + radius; i++) {
          const dx = i + 0.5 - x,
            dz = j + 0.5 - z,
            A = (dx * co + dz * si) / r,
            B = (dz * co - dx * si) / v,
            edge =
              1 -
              (layer === 1
                ? Math.max(Math.abs(A), Math.abs(B), 0.72 * Math.abs(A + B))
                : A * A + B * B);
          if (edge <= 0) continue;
          const k = wrap(j) * size + wrap(i),
            weight = Math.min(1, edge * 2.4),
            h = height * (layer === 1 ? weight : Math.sqrt(edge));
          y[k] = deep ? Math.min(y[k], h) : Math.max(y[k], h);
          pigment[k] += (value - pigment[k]) * weight;
          polish[k] = Math.max(polish[k], weight * (deep ? 0.12 : layer === 1 ? 0.95 : 0.58));
        }
    }
    const at = (i, j) => y[wrap(j) * size + wrap(i)],
      pack = (v) => Math.round(255 * Math.max(0, Math.min(1, v)));
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const k = j * size + i,
          b = 4 * (k + size * size * layer);
        bytes[b] = pack(0.5 + (0.25 * (at(i + 1, j) - at(i - 1, j))) / pitch);
        bytes[b + 1] = pack(0.5 + (0.25 * (at(i, j + 1) - at(i, j - 1))) / pitch);
        bytes[b + 2] = pack(pigment[k]);
        bytes[b + 3] = pack(polish[k]);
      }
  }
  const t = new T.DataArrayTexture(bytes, size, size, 3);
  t.name = 'Loam pores, mica flakes, sorted sand';
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
// Adjacent patches have different provenance (bearing, grain scale and world offset). Blend
// on a triangular lattice using explicit texture gradients; the mip width must NOT come from
// the jumps between hashed sectors. Rotate each height gradient back to the surface basis.
export const depositsGLSL = `uniform highp sampler2DArray deposits;
 #ifdef KANTO_MICRO
 uniform highp sampler2DArray microBed;
 vec4 grainBed(vec2 p,vec2 dx,vec2 dy,float layer){
  // Local compression and orientation vary over the deposit. Keep correct derivatives so
  // small features integrate into roughness instead of shimmering when seen obliquely.
  mat2 R=mat2(.866,.5,-.5,.866);float a=dot(p,vec2(7.4,-3.7)),b=dot(p,vec2(4.9,8.3));
  vec2 uv=(R*p)/.112+.25*vec2(sin(a),sin(b));
  mat2 J=R/.112+mat2(1.85*cos(a),1.225*cos(b),-.925*cos(a),2.075*cos(b));
  vec4 s=textureGrad(microBed,vec3(uv,layer),J*dx,J*dy);return vec4((s.rg*2.-1.)*(J*.112),s.ba);}
 #endif
 // Explicit bilinear interpolation of the coast distance. Differentiating hardware-filtered
 // UNORM bytes at portrait scale quantizes the slope into visible dashes.
 vec3 coastBed(sampler2D map,vec2 uv){ivec2 size=textureSize(map,0);vec2 p=uv*vec2(size)-.5,f=fract(p);ivec2 i=clamp(ivec2(floor(p)),ivec2(0),size-2);
  float a=texelFetch(map,i,0).a,b=texelFetch(map,i+ivec2(1,0),0).a,c=texelFetch(map,i+ivec2(0,1),0).a,d=texelFetch(map,i+ivec2(1),0).a;
  return vec3(29.*mix(mix(a,b,f.x),mix(c,d,f.x),f.y)-12.,29.*vec2(size)/vec2(425.,424.)*vec2(mix(b-a,d-c,f.y),mix(c-a,d-b,f.x)));}
 vec3 patchHash(vec2 id){vec3 p=fract(vec3(id.xyx)*vec3(.1031,.11369,.13787));p+=dot(p,p.yxz+19.19);return fract((p.xxy+p.yzz)*p.zyx);}
 vec4 fragmentBed(vec2 q,vec2 dx,vec2 dy,vec2 id,float layer,float grade){
  vec3 rnd=patchHash(id+vec2(13.8*layer,7.1));float ang=6.283185*rnd.x;vec2 v=vec2(cos(ang),sin(ang));mat2 R=mat2(v.x,v.y,-v.y,v.x);
  float scale=grade*mix(.76,1.43,rnd.y),f=1./(1.92*scale);
  vec2 centre=vec2(id.x+.5*id.y,.8660254*id.y)*3.8;
  vec4 s=textureGrad(deposits,vec3(R*(q-centre)*f+rnd.yz,layer),R*dx*f,R*dy*f);
  return vec4((s.rg*2.-1.)*R/scale,s.ba);
 }
 vec4 deposit(vec2 q,vec2 dx,vec2 dy,float layer,float grade){vec2 g=vec2(q.x-.577350269*q.y,1.15470054*q.y)/3.8;
  vec2 cell=floor(g),f=fract(g);float upper=step(1.,f.x+f.y);vec2 corner=cell+upper;
  vec3 w=vec3(abs(1.-f.x-f.y),mix(f.x,1.-f.y,upper),mix(f.y,1.-f.x,upper));w*=w;w*=w;w/=max(dot(w,vec3(1.)),.0001);
  return w.x*fragmentBed(q,dx,dy,corner,layer,grade)+w.y*fragmentBed(q,dx,dy,cell+vec2(1,0),layer,grade)+w.z*fragmentBed(q,dx,dy,cell+vec2(0,1),layer,grade);
 }`;
