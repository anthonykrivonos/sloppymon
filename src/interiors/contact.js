// Static local ambient visibility, not a sun/shadow rig. Furniture, intact walls and actual
// open space are projected from five directions in the upper hemisphere. The resulting diffuse
// visibility goes into a single-channel AO map: charts for the large receivers, a lookup ramp
// for vertex samples on furniture. It is not pigment or direct lighting and never runs per frame.
const SKY = [
  [0.12, 0.08],
  [-0.84, 0.52],
  [0.97, 0.43],
  [-0.48, -1.04],
  [0.58, -0.91],
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Conservative enough for small fasteners, without treating a nearly vertical surface as a
// roof. Integer pixel centres are used by both the rasteriser and the bilinear sampler.
function raster(P, I, U, V, D, w, h, allow) {
  for (let it = 0; it < I.length; it += 3) {
    const a = I[it],
      b = I[it + 1],
      c = I[it + 2],
      ya = P[a * 3 + 1],
      yb = P[b * 3 + 1],
      yc = P[c * 3 + 1];
    if (!allow(ya, yb, yc)) continue;
    const u = U[a],
      v = V[a],
      ex = U[b] - u,
      ez = V[b] - v,
      fx = U[c] - u,
      fz = V[c] - v,
      det = ex * fz - ez * fx;
    if (Math.abs(det) < 0.005) continue;
    const c0 = Math.max(0, Math.ceil(Math.min(u, U[b], U[c]) - 0.5)),
      c1 = Math.min(w - 1, Math.floor(Math.max(u, U[b], U[c]) - 0.5)),
      r0 = Math.max(0, Math.ceil(Math.min(v, V[b], V[c]) - 0.5)),
      r1 = Math.min(h - 1, Math.floor(Math.max(v, V[b], V[c]) - 0.5));
    for (let iz = r0; iz <= r1; iz++)
      for (let ix = c0; ix <= c1; ix++) {
        const px = ix + 0.5 - u,
          pz = iz + 0.5 - v,
          s = (px * fz - pz * fx) / det,
          t = (ex * pz - ez * px) / det;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const at = iz * w + ix,
          yy = ya + (yb - ya) * s + (yc - ya) * t;
        if (yy > D[at]) D[at] = yy;
      }
  }
}
function sample(D, w, h, u, v, y) {
  const ix = Math.floor(u),
    iz = Math.floor(v);
  if (ix < 0 || iz < 0 || ix + 1 >= w || iz + 1 >= h) return 0;
  const fu = u - ix,
    fv = v - iz,
    at = iz * w + ix;
  let occ = 0;
  for (let k = 0; k < 4; k++) {
    const dep = D[at + (k & 1) + (k >> 1) * w] - y;
    if (dep > 0)
      occ +=
        ((k & 1 ? fu : 1 - fu) * (k > 1 ? fv : 1 - fv) * Math.min(1, dep / 0.13)) /
        (1 + 0.52 * dep * dep);
  }
  return occ;
}
const board = (origin, du, dv, n, w, h) => ({
  origin,
  du,
  dv,
  n,
  w,
  h,
  shade: new Float32Array(w * h),
  weight: 0,
});
export function contactPaint(l, e, I = l.receivers ? l.i.concat(l.receivers) : l.i) {
  if (!I.length || !e || e.open) return null;
  const P = l.p,
    N = l.n,
    top = e.h - 0.042,
    hw = e.hw,
    north = e.north,
    south = e.south,
    len = south - north,
    cell = 0.105,
    np = P.length / 3,
    access = new Float32Array(np),
    wt = new Float32Array(np),
    U = new Float32Array(np),
    V = new Float32Array(np),
    across = Math.ceil((2 * hw) / cell),
    deep = Math.ceil(len / cell),
    high = Math.ceil(e.h / cell),
    boards = [
      board([-hw, 0.069, north], [hw * 2, 0, 0], [0, 0, len], [0, 1, 0], across, deep),
      board([-hw, 0, north + 0.009], [hw * 2, 0, 0], [0, e.h, 0], [0, 0, 1], across, high),
      board([-hw + 0.009, 0, north], [0, 0, len], [0, e.h, 0], [1, 0, 0], deep, high),
      board([hw - 0.009, 0, north], [0, 0, len], [0, e.h, 0], [-1, 0, 0], deep, high),
    ];
  // Water and holes in the deck must remain visible. Only actual walk-height inlays receive
  // floor occlusion; an abstract 14x12 black rectangle through the pool is not a lightmap.
  const floorMask = new Float32Array(across * deep).fill(-99);
  for (let i = 0; i < np; i++) {
    U[i] = ((P[i * 3] + hw) * across) / (hw * 2);
    V[i] = ((P[i * 3 + 2] - north) * deep) / len;
  }
  raster(
    P,
    I,
    U,
    V,
    floorMask,
    across,
    deep,
    (a, b, c) => Math.min(a, b, c) >= 0.014 && Math.max(a, b, c) <= 0.095,
  );
  for (const [dx, dz] of SKY) {
    const x0 = -hw - 1 - Math.max(0, dx * top),
      z0 = north - 1 - Math.max(0, dz * top),
      w = Math.ceil((hw * 2 + 2 + Math.abs(dx) * top) / cell) + 2,
      h = Math.ceil((len + 2 + Math.abs(dz) * top) / cell) + 2,
      D = new Float32Array(w * h).fill(-99),
      inverse = 1 / Math.hypot(dx, 1, dz);
    for (let i = 0; i < np; i++) {
      const j = i * 3;
      U[i] = (P[j] - dx * P[j + 1] - x0) / cell;
      V[i] = (P[j + 2] - dz * P[j + 1] - z0) / cell;
    }
    raster(P, I, U, V, D, w, h, (a, b, c) => Math.min(a, b, c) < top && Math.max(a, b, c) > 0.095);
    for (let i = 0; i < np; i++) {
      const j = i * 3,
        nx = N[j],
        ny = N[j + 1],
        nz = N[j + 2],
        weight = 0.18 + 0.82 * Math.max(0, (nx * dx + ny + nz * dz) * inverse),
        u = U[i] - 0.5 + (0.05 / cell) * (nx - dx * ny),
        v = V[i] - 0.5 + (0.05 / cell) * (nz - dz * ny);
      access[i] += weight * sample(D, w, h, u, v, P[j + 1] + 0.054 + 0.034 * ny);
      wt[i] += weight;
    }
    for (const [k, b] of boards.entries()) {
      const [ax, ay, az] = b.origin,
        [ux, , uz] = b.du,
        [, vy, vz] = b.dv,
        [nx, ny, nz] = b.n,
        weight = 0.16 + 0.84 * Math.max(0, (nx * dx + ny + nz * dz) * inverse);
      b.weight += weight;
      for (let j = 0; j < b.h; j++) {
        const t = (j + 0.5) / b.h,
          py = ay + vy * t,
          pu = (ax + nx * 0.029 - dx * (py + ny * 0.029) - x0) / cell - 0.5,
          pv = (az + vz * t + nz * 0.029 - dz * (py + ny * 0.029) - z0) / cell - 0.5;
        for (let i = 0; i < b.w; i++) {
          const ix = j * b.w + i;
          if (k === 0 && floorMask[ix] < 0) continue;
          const s = (i + 0.5) / b.w;
          b.shade[ix] +=
            weight *
            sample(D, w, h, pu + (ux * s) / cell, pv + (uz * s) / cell, py + 0.025 + ny * 0.025);
        }
      }
    }
  }
  // Two guard texels around each chart. The top row is a grey ramp: projecting per-vertex
  // visibility onto it interpolates correctly on small parts with no extra map or draw.
  const width = Math.max(...boards.map((b) => b.w)) + 4,
    height = 4 + boards.reduce((sum, b) => sum + b.h + 4, 0),
    image = new Uint8Array(width * height).fill(255),
    uv = new Float32Array(np * 2);
  for (let x = 0; x < width; x++) image[x] = Math.round((255 * x) / (width - 1));
  let row = 5;
  for (const b of boards) {
    const base = row;
    b.uv = [2 / width, row / height, (2 + b.w) / width, (row + b.h) / height];
    for (let j = -1; j <= b.h; j++)
      for (let i = -1; i <= b.w; i++) {
        const x = clamp(i, 0, b.w - 1),
          y = clamp(j, 0, b.h - 1),
          get = (du, dv) => b.shade[clamp(y + dv, 0, b.h - 1) * b.w + clamp(x + du, 0, b.w - 1)],
          v =
            (0.4 * get(0, 0) + 0.15 * (get(-1, 0) + get(1, 0) + get(0, -1) + get(0, 1))) / b.weight;
        image[(base + j) * width + 2 + i] = Math.round(255 * (1 - Math.min(0.82, v * 0.85)));
      }
    row += b.h + 4;
  }
  const charts = new Int8Array(np),
    parent = new Int32Array(np);
  const root = (i) => {
    while (i !== parent[i]) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  for (let i = 0; i < np; i++) {
    const j = i * 3,
      x = P[j],
      y = P[j + 1],
      z = P[j + 2];
    let chart = -1,
      u,
      v;
    if (y >= 0.014 && y < 0.095 && N[j + 1] > 0.96) {
      chart = 0;
      u = (x + hw) / (2 * hw);
      v = (z - north) / len;
    } else if (Math.abs(z - north) < 0.055 && N[j + 2] > 0.96) {
      chart = 1;
      u = (x + hw) / (2 * hw);
      v = y / e.h;
    } else if (Math.abs(Math.abs(x) - hw) < 0.06 && Math.sign(x) * N[j] < -0.96) {
      chart = x < 0 ? 2 : 3;
      u = (z - north) / len;
      v = y / e.h;
    }
    parent[i] = i;
    charts[i] = chart;
    if (chart !== -1) {
      const [u0, v0, u1, v1] = boards[chart].uv;
      uv[i * 2] = u0 + (u1 - u0) * clamp(u, 0, 1);
      uv[i * 2 + 1] = v0 + (v1 - v0) * clamp(v, 0, 1);
    }
  }
  // Never interpolate between unrelated charts on a bevel. An island that leaves its receiver
  // plane uses the furniture ramp throughout; flat tiles and isolated wall faces keep their chart.
  for (let k = 0; k < I.length; k += 3) {
    const a = root(I[k]);
    for (let j = 1; j <= 2; j++) {
      const b = root(I[k + j]);
      if (a === b) continue;
      if (charts[a] !== charts[b]) charts[a] = -1;
      parent[b] = a;
    }
  }
  for (let i = 0; i < np; i++) {
    if (charts[root(i)] === -1) {
      const visibility = 1 - 0.75 * clamp(access[i] / (wt[i] || 1), 0, 1);
      uv[i * 2] = (0.5 + visibility * (width - 1)) / width;
      uv[i * 2 + 1] = 0.5 / height;
    }
  }
  return { boards, image, width, height, uv };
}
