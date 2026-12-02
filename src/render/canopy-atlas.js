// Rest-space botanical prints. A texel belongs to a leaf, a twig, or open sky. RG store
// tangent slopes, B pigment variation, A coverage. No photographs, downloads or canvas.
import * as T from 'three';
const N = 128,
  SIDE = 4 * N,
  unit = (n) => Math.min(1, Math.max(0, n));
export const barkUV = 0.875; // solid patch: trunks also use this map in the native shadow pass
let texture;
const profiles = [];
function print(data, row, col) {
  let seed = 438391 + row * 3331 + col * 167;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ink = (x, y, cov, u, v, value) => {
    if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1 || cov <= 0) return;
    const k = 4 * ((row * N + y) * SIDE + col * N + x),
      old = data[k + 3] / 255,
      a = cov + (1 - cov) * old,
      w = cov / a;
    for (const [i, q] of [
      [0, 0.5 + u * 0.5],
      [1, 0.5 + v * 0.5],
      [2, value],
    ])
      data[k + i] = Math.round(data[k + i] * (1 - w) + 255 * unit(q) * w);
    data[k + 3] = Math.round(255 * a);
  };
  // Tapered branchlets. The ends really meet the woody carrier; gaps between the
  // blades are open right to the depth buffer, including the little petiole gaps.
  function stick(x, y, X, Y, r, R) {
    const dx = X - x,
      dy = Y - y,
      len = dx * dx + dy * dy || 1;
    const pad = Math.max(r, R) + 1;
    for (let j = Math.floor(Math.min(y, Y) - pad); j <= Math.ceil(Math.max(y, Y) + pad); j++)
      for (let i = Math.floor(Math.min(x, X) - pad); i <= Math.ceil(Math.max(x, X) + pad); i++) {
        const t = unit(((i + 0.5 - x) * dx + (j + 0.5 - y) * dy) / len),
          d = Math.hypot(i + 0.5 - x - t * dx, j + 0.5 - y - t * dy);
        ink(i, j, unit(0.5 + r + (R - r) * t - d), -0.08, 0.2, 0.16 + 0.13 * t);
      }
  }
  const leaves = [];
  function blade(x, y, angle, len, width, value) {
    const dx = Math.cos(angle),
      dy = Math.sin(angle),
      X = x + dx * len,
      Y = y + dy * len,
      roll = (rnd() - 0.5) * 0.9,
      pitch = (rnd() - 0.48) * 0.75,
      curl = (rnd() - 0.5) * width * 0.62,
      asym = 0.86 + 0.28 * rnd(),
      lobes = row === 0 ? 3.5 : row === 2 && col % 2 ? 2.6 : 0,
      phase = rnd();
    for (
      let j = Math.max(1, Math.floor(Math.min(y, Y) - width * 1.48));
      j <= Math.min(N - 2, Math.ceil(Math.max(y, Y) + width * 1.48));
      j++
    )
      for (
        let i = Math.max(1, Math.floor(Math.min(x, X) - width * 1.48));
        i <= Math.min(N - 2, Math.ceil(Math.max(x, X) + width * 1.48));
        i++
      ) {
        const lx = i + 0.5 - x,
          ly = j + 0.5 - y,
          t = (lx * dx + ly * dy) / len;
        if (t <= 0 || t >= 1) continue;
        const rib = curl * Math.sin(Math.PI * t),
          s = -lx * dy + ly * dx - rib,
          shape = Math.pow(
            Math.sin(Math.PI * (row === 1 ? t ** 0.83 : t)),
            row === 1 ? 0.76 : 0.64,
          ),
          lobed = lobes
            ? 0.82 + 0.18 * Math.cos(2 * Math.PI * (lobes * t + phase + (s < 0 ? 0.24 : 0)))
            : 0.955 + 0.045 * Math.sin(43 * t + phase),
          span = width * shape * lobed * (s < 0 ? asym : 1),
          cover = unit(0.5 + span - Math.abs(s));
        if (!cover) continue;
        const across = s / Math.max(1, span),
          fold = roll + (0.46 * Math.tanh(s * 0.85) - 0.23 * across),
          bend = pitch + 0.37 * (t - 0.4) + 0.14 * across * across,
          midrib = Math.max(0, 1 - Math.abs(s) / 0.72),
          sap = 0.09 * midrib * (1 - t) + 0.038 * t - 0.032 * Math.abs(across);
        ink(i, j, cover, -dy * fold + dx * bend, dx * fold + dy * bend, value + sap);
      }
  }
  // An uneven terminal extension with alternate, secondary leaf-bearing shoots. Different
  // ages/lengths/overlap stop the silhouette reading as a fern or one stamped star shape.
  const bend = (rnd() - 0.5) * 14,
    curve = (rnd() - 0.5) * 9,
    top = 110 + 4 * rnd(),
    axis = (t) => [N * 0.5 + bend * t + curve * Math.sin(3.6 * t), 2 + (top - 2) * t];
  for (let j = 0; j < 6; j++) {
    const a = axis(j / 6),
      b = axis((j + 1) / 6);
    stick(...a, ...b, 1.18 - (0.82 * j) / 6, 1.18 - (0.82 * (j + 1)) / 6);
  }
  for (let j = 0; j < 10; j++) {
    const t = (j + 0.28 + rnd() * 0.32) / 11.1,
      side = (j + col) % 2 ? 1 : -1,
      a = axis(t),
      out =
        (16 + 31 * Math.sin((0.15 + 0.79 * t) * Math.PI)) * (0.79 + 0.25 * rnd()) * (1 - 0.47 * t),
      lift = (11 + 12 * rnd()) * (1 - 0.42 * t),
      arch = (rnd() - 0.35) * 9,
      at = (f) => [a[0] + side * out * f, a[1] + lift * f + arch * Math.sin(f * Math.PI)],
      n = row === 1 ? 6 : 5;
    let prev = a;
    for (let k = 1; k <= 3; k++) {
      const pt = at(k / 3);
      stick(...prev, ...pt, 0.68 - (0.28 * (k - 1)) / 3, 0.68 - (0.28 * k) / 3);
      prev = pt;
    }
    const baseAngle = Math.atan2(lift, out * side);
    for (let k = 0; k <= n; k++) {
      const u = (k + 0.48) / (n + 1),
        p = at(u),
        sign = (k % 2 ? 1 : -1) * side,
        ang = baseAngle + (k === n ? 0.22 * (rnd() - 0.5) : sign * (0.64 + rnd() * 1.03)),
        L =
          (row === 1 ? 11.8 : row === 2 ? 14.7 : 14.8) *
          (0.72 + 0.57 * rnd()) *
          (0.93 + 0.19 * Math.sin(u * Math.PI)),
        W = L * (row === 1 ? 0.25 : row === 2 ? 0.28 : 0.3) * (0.78 + 0.42 * rnd()),
        petiole = 0.8 + 1.25 * rnd(),
        X = p[0] + Math.cos(ang) * petiole,
        Y = p[1] + Math.sin(ang) * petiole;
      stick(...p, X, Y, 0.45, 0.29);
      leaves.push([X, Y, ang, L, W, 0.24 + 0.45 * rnd() + u * 0.09 + t * 0.075]);
    }
  }
  const end = axis(1);
  leaves.push([...end, 1.52 + (rnd() - 0.5) * 0.75, 13, 3.7, 0.69]);
  for (const leaf of leaves) blade(...leaf);
}
// Preserve the area passing the half-coverage test when a shoot minifies. Ordinary
// averaged alpha would erase a tree just as it crosses a map-cell LOD or a shadow cascade.
function nextLevel(src) {
  const n = src.width / 2,
    data = new Uint8Array(n * n * 4),
    a = src.data;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x),
        p = 4 * (2 * y * src.width + 2 * x),
        pp = [p, p + 4, p + src.width * 4, p + (src.width + 1) * 4];
      const w = pp.reduce((s, k) => s + a[k + 3], 0);
      for (let j = 0; j < 3; j++)
        data[i + j] = w ? Math.round(pp.reduce((s, k) => s + a[k + j] * a[k + 3], 0) / w) : 128;
      data[i + 3] = Math.round(w * 0.25);
    }
  const tile = n / 4;
  if (tile >= 2)
    for (let ty = 0; ty < 3; ty++)
      for (let tx = 0; tx < 4; tx++) {
        const hist = new Uint16Array(256);
        let solid = 0;
        for (let y = ty * tile; y < (ty + 1) * tile; y++)
          for (let x = tx * tile; x < (tx + 1) * tile; x++) {
            const i = 4 * (y * n + x) + 3,
              p = 4 * (2 * y * src.width + 2 * x) + 3;
            hist[data[i]]++;
            solid +=
              (a[p] >= 128) +
              (a[p + 4] >= 128) +
              (a[p + src.width * 4] >= 128) +
              (a[p + (src.width + 1) * 4] >= 128);
          }
        let cutoff = 255,
          left = Math.max(1, Math.round(solid * 0.25));
        while (cutoff > 1 && left > hist[cutoff]) left -= hist[cutoff--];
        const gain = Math.min(1.9, Math.max(0.86, 128 / Math.max(1, cutoff)));
        for (let y = ty * tile; y < (ty + 1) * tile; y++)
          for (let x = tx * tile; x < (tx + 1) * tile; x++) {
            const k = 4 * (y * n + x) + 3;
            data[k] = Math.min(255, Math.round(data[k] * gain));
          }
      }
  return { data, width: n, height: n };
}
// Conservative strip hulls around the actual print. Clip carrier area, not the leaves:
// less transparent overdraw for both the camera and the shadow maps. The middle is a
// support line; solve for the narrowest tip and base still outside every occupied texel.
function profile(data, row, col) {
  const widths = Array.from({ length: N }, () => [0, 0]);
  let middle = [0, 0];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (data[4 * ((row * N + y) * SIDE + col * N + x) + 3] > 10) {
        const u = ((x + 0.5) / N - 0.5) / 0.493,
          side = +(u > 0);
        const edge = Math.min(1, Math.abs(u) + 0.042);
        widths[y][side] = Math.max(widths[y][side], edge);
        middle[side] = Math.max(middle[side], edge);
      }
  const ends = [
    [0.12, 0.12],
    [0.12, 0.12],
  ];
  for (let y = 0; y < N; y++) {
    const t = unit(((y + 0.5) / N - 0.007) / 0.986),
      e = +(t > 0.47),
      mix = e ? (1 - t) / 0.53 : t / 0.47;
    if (mix > 0.9999) continue;
    for (let s = 0; s < 2; s++)
      ends[e][s] = Math.max(ends[e][s], (widths[y][s] - mix * middle[s]) / (1 - mix));
  }
  return [ends[0], middle, ends[1]];
}
export function sprigFootprint(row, col) {
  canopyAtlas();
  return profiles[row * 4 + col];
}
export function canopyAtlas() {
  if (texture) return texture;
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 4; x++) {
      print(data, y, x);
      profiles[y * 4 + x] = profile(data, y, x);
    }
  // Linear sampling on an antialiased edge must tend to a neutral normal, not (-1,-1).
  for (let k = 0; k < data.length; k += 4)
    if (!data[k + 3]) data[k] = data[k + 1] = data[k + 2] = 128;
  // A single inset swatch, not an opaque fourth row: its edge must never leak into
  // forest shoots through trilinear sampling at the end of a grazing branch.
  for (let y = 3 * N + 48; y < 3 * N + 80; y++)
    for (let x = 3 * N + 48; x < 3 * N + 80; x++)
      data.set([128, 128, 128, 255], 4 * (y * SIDE + x));
  const levels = [{ data, width: SIDE, height: SIDE }];
  while (levels.at(-1).width > 1) levels.push(nextLevel(levels.at(-1)));
  texture = new T.DataTexture(data, SIDE, SIDE, T.RGBAFormat);
  texture.name = 'Broadleaf shoot: fold, pigment, coverage';
  texture.mipmaps = levels;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}
export function canopyCover(u, v) {
  return (
    canopyAtlas().image.data[
      4 *
        (Math.min(SIDE - 1, Math.floor(unit(v) * SIDE)) * SIDE +
          Math.min(SIDE - 1, Math.floor(unit(u) * SIDE))) +
        3
    ] / 255
  );
}
