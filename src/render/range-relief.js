// Two distant belts of folded terrain. Positions and object-space normals come from the same
// measured bare-earth elevations. Rock/wood is reflectance, never a baked direction of light.
import * as T from 'three';
import { encoded, size } from './highland-samples.js';
import * as east from './highland-east.js';
import { lodgeGrid, surveyDetail } from './lodge-detail.js';
const TAU = Math.PI * 2,
  W = 1024,
  H = 96,
  clamp = (n) => Math.max(0, Math.min(1, n)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t);
let heights, eastHeights, maps;
function decode(source, width, height) {
  const bytes = atob(source),
    out = new Uint16Array(width * height);
  let o = 0;
  for (let j = 0; j < height; j++) {
    let prior = 0;
    for (let i = 0; i < width; i++) {
      let code = 0,
        shift = 0,
        b;
      do {
        b = bytes.charCodeAt(o++);
        code |= (b & 127) << shift;
        shift += 7;
      } while (b & 128);
      prior += code & 1 ? -((code + 1) >> 1) : code >> 1;
      out[j * width + i] = prior;
    }
  }
  if (o !== bytes.length) throw Error('Invalid terrain survey');
  return out;
}
function sample(a, width, x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    k = j * width + i;
  return mix(mix(a[k], a[k + 1], x - i), mix(a[k + width], a[k + width + 1], x - i), z - j);
}
function altitude(x, z) {
  return sample((heights ??= decode(encoded, size, size)), size, x, z);
}
// Bounds are in source pixel-centre coordinates, not longitude/latitude. The join is
// between two overlapping pieces of the same survey; neither is stretched to fit a ring.
const cs = Math.cos(lodgeGrid.angle) / lodgeGrid.scale,
  sn = Math.sin(lodgeGrid.angle) / lodgeGrid.scale;
export function lodgeAspect(u) {
  const a = 360 * u;
  return ease(clamp((a - 177) / 20)) * ease(clamp((260 - a) / 20));
}
const band = (depth, part) => 276 + depth * (166 + 168 * part);
export function coarseAltitude(px, pz) {
  return px < 397
    ? altitude(px - 102, pz - 202)
    : sample(
        (eastHeights ??= decode(east.encoded, east.width, east.height)),
        east.width,
        px - 396,
        pz - 248,
      );
}
function measured(x, z) {
  const px = 250 + cs * x - sn * z,
    pz = 255 + sn * x + cs * z;
  return surveyDetail(px, pz, coarseAltitude(px, pz), coarseAltitude);
}
function cut(layer, dx, dz, v, part) {
  const depth = (layer + v) * 0.5,
    r = 8 + 134 * depth,
    a = altitude(148 + dx * r, 148 + dz * r),
    north = (1 - dz) * 0.5;
  const h = (a - 1220) * 0.057 * (0.84 + 0.16 * north) + 4;
  // Two chunks of ONE continuous watershed. A second skirt crossing the nearer slope made
  // an artificial horizontal ribbon, especially when the sun was low behind the lodge.
  const old = mix(-23, h, ease(clamp(depth / 0.13)));
  if (!part) return old;
  const R = band(depth, part),
    dem = measured(dx * R, dz * R);
  // Bury the foot beyond all travel and the remote edge on the far side of the divides.
  // Neither is a vertical skirt. Everything in between is a continuous planimetric survey.
  const taper = ease(clamp((R - 276) / 56)) * ease(clamp((610 - R) / 64));
  return mix(old, mix(-23, (dem - 1160) * 0.072, taper), part);
}
export function rangeCut(layer, u, v) {
  const a = (u % 1) * TAU,
    dx = Math.cos(a),
    dz = Math.sin(a),
    part = lodgeAspect(u),
    r = band((layer + v) * 0.5, part);
  return [60 + dx * r, cut(layer, dx, dz, v, part), 45 + dz * r];
}
export function rangeUV(layer, u, v) {
  return [u, (layer * H + 0.5 + v * (H - 1)) / (2 * H)];
}
export function rangeMaps() {
  if (maps) return maps;
  const ys = new Float32Array(W * 2 * H),
    norm = new Uint8Array(4 * ys.length),
    col = new Uint8Array(norm.length),
    directions = Array.from({ length: W }, (_, i) => [
      Math.cos((TAU * i) / W),
      Math.sin((TAU * i) / W),
      lodgeAspect(i / W),
    ]);
  for (let layer = 0; layer < 2; layer++)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const [dx, dz, part] = directions[i];
        ys[(layer * H + j) * W + i] = cut(layer, dx, dz, j / (H - 1), part);
      }
  for (let layer = 0; layer < 2; layer++)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const v = j / (H - 1),
          [dx, dz, part] = directions[i],
          k = (layer * H + j) * W + i,
          t = 4 * k,
          y = ys[k],
          depth = (layer + v) * 0.5,
          R = band(depth, part),
          j0 = Math.max(0, j - 1),
          j1 = Math.min(H - 1, j + 1),
          ym = ys[k - i + ((i + W - 1) % W)],
          yp = ys[k - i + ((i + 1) % W)],
          y0 = ys[(layer * H + j0) * W + i],
          y1 = ys[(layer * H + j1) * W + i],
          radial = (y1 - y0) / (((j1 - j0) / (H - 1)) * (83 + 84 * part)),
          // The feathered sector changes radius around the ring. Compare y at equal R.
          dR = depth * 168 * (directions[(i + 1) % W][2] - directions[(i + W - 1) % W][2]),
          around = (yp - ym - radial * dR) / (2 * R * Math.sin(TAU / W)),
          nx = dz * around - dx * radial,
          nz = -dx * around - dz * radial,
          len = Math.hypot(nx, 1, nz),
          steep = clamp((1 - 1 / len) * 2.5),
          convex = clamp(0.5 + (y - 0.25 * (ym + yp + y0 + y1)) * 0.85),
          // Granite comes through the steep ledges and narrow divides. A wooded foot and gullies
          // stay cool; talus aprons meet outcrops below the rim. No input photo or hillshade.
          altitudeBand = (layer + v) * 0.5,
          exposure = ease(clamp(0.08 + 0.83 * steep + 0.43 * convex + 0.24 * altitudeBand - 0.3)),
          cover = ease(clamp(1.16 - exposure * 1.1 - 0.36 * altitudeBand + (1 - convex) * 0.18)),
          rock = mix(126, 204, clamp(steep * 0.76 + convex * 0.29)),
          wood = 68 + 16 * convex;
        norm[t] = Math.round(127.5 * (1 + nx / len));
        norm[t + 1] = Math.round(127.5 * (1 + 1 / len));
        norm[t + 2] = Math.round(127.5 * (1 + nz / len));
        norm[t + 3] = 255;
        col[t] = Math.round(mix(rock + 5, wood, cover));
        col[t + 1] = Math.round(mix(rock + 2, wood + 18, cover));
        col[t + 2] = Math.round(mix(rock - 2, wood + 10, cover));
        col[t + 3] = Math.round(255 * (0.72 + 0.28 * convex));
      }
  const make = (data, name, srgb) => {
    const tex = new T.DataTexture(data, W, 2 * H, T.RGBAFormat);
    tex.name = name;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.ClampToEdgeWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  return (maps = {
    map: make(col, 'Kanto · rock and wooded slopes', true),
    normalMap: make(norm, 'Kanto · surveyed ridge normals', false),
  });
}
