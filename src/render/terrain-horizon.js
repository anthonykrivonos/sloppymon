// A loading-time survey, not a per-frame shadow effect. Keep all eight bearings, sample
// distances, grid bounds and double-precision slopes from the authored horizon calculation.
const radii = [3, 6, 11, 19, 32, 52, 80, 122, 176];
export function terrainHorizon(ys, w, h, stride, step, bearings) {
  const sw = w / stride,
    sh = h / stride;
  const horizon = new Uint8Array(4 * sw * sh),
    open = new Uint8Array(sw * sh);
  const taps = radii.length,
    n = taps * bearings.length;
  const dx = new Int16Array(n),
    dz = new Int16Array(n),
    delta = new Int32Array(n),
    inv = new Float64Array(n);
  for (let d = 0, m = 0; d < bearings.length; d++) {
    const [ux, uz] = bearings[d];
    for (const distance of radii) {
      dx[m] = Math.round(ux * distance);
      dz[m] = Math.round(uz * distance);
      delta[m] = dx[m] + dz[m] * w;
      inv[m++] = 1 / (distance * step);
    }
  }
  for (let j = 0, k = 0; j < sh; j++) {
    const z = j * stride + (stride >> 1),
      row = z * w;
    for (let i = 0; i < sw; i++, k++) {
      const x = i * stride + (stride >> 1),
        at = row + x,
        y = ys[at];
      let sky = 0;
      for (let d = 0, m = 0; d < bearings.length; d++) {
        let slope = 0;
        for (const end = m + taps; m < end; m++) {
          const X = x + dx[m],
            Z = z + dz[m];
          if (X < 0 || Z < 0 || X >= w || Z >= h) continue;
          slope = Math.max(slope, (ys[at + delta[m]] - y) * inv[m]);
        }
        sky += 1 / (1 + slope * slope);
        if (d < 4) horizon[4 * k + d] = Math.round(((Math.atan(slope) * 2) / Math.PI) * 255);
      }
      open[k] = Math.round((255 * sky) / bearings.length);
    }
  }
  return { horizon, open };
}
