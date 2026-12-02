// The cap interrupts the comb at both temples. Compress a curved, ridged root against the
// scalp; a few short families part from it in different planes and finish back on the skin.
// This REPLACES the long flat end cards in this sector. No translucent layer or extra draw.
const mix = (a, b, t) => a + (b - a) * t,
  smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
export function templeLock(
  add,
  I,
  radius,
  { a, yEnd, width, top, tint, layer, slot, seed, tier, rnd },
) {
  const side = Math.sign(a),
    ang = Math.abs(a),
    phase = seed * 5.231 + layer * 2.61 + side * 0.839,
    hash = (n) => {
      const u = Math.sin(phase + n * 13.472) * 753.37;
      return u - Math.floor(u);
    },
    sideburn = smooth((ang - 1.09) / 0.2) * (1 - smooth((ang - 1.39) / 0.19)),
    rake =
      side * (0.16 + 0.18 * (1 - sideburn) + 0.062 * Math.sin(a * 3.5 + 0.4)) +
      (hash(1) - 0.5) * 0.16,
    bend = (hash(2) - 0.46) * 0.165 + side * 0.065 * Math.cos(4.2 * ang),
    // Different ends, not a succession of equal-length pointed shoulders following the visor.
    bottom = yEnd + 0.017 * (1 - sideburn) + 0.036 * (hash(3) - 0.38) + (layer === 2 ? 0.009 : 0),
    short = layer === 0 ? 0.028 : layer === 3 ? 0.033 : layer === 1 ? 0.023 : 0.008,
    terminal = layer === 1 ? 2 : layer === 2 ? 1 : 0;
  function path(t, s, branch, r) {
    const b = branch !== null,
      frac = b ? smooth((t - 0.5) / 0.5) : 0,
      hook = b ? (r - 0.5) * 0.124 : 0,
      y = mix(top, bottom + short, t) + (b ? (-short - 0.065 * (0.25 + 0.75 * r)) * frac : 0),
      trunk =
        a -
        rake * (1 - t) * (1 - 0.37 * t) -
        bend * Math.sin(t * Math.PI) +
        (0.009 + 0.017 * hash(1)) * Math.sin(2 * t * Math.PI + phase) * (1 - t),
      turn =
        trunk +
        (b
          ? branch * width * (0.43 - 0.21 * frac) +
            hook * frac * frac -
            0.037 * side * Math.sin(frac * Math.PI)
          : 0),
      // The terminal wisps narrow independently of the root and turn over towards the face.
      breadth = b
        ? width * (0.175 + 0.1 * r) * (1 - 0.948 * frac)
        : width * (1.16 - 0.49 * t) * (1 - 0.79 * smooth((t - 0.69) / 0.31)),
      twist = (0.36 + 0.45 * hash(4)) * Math.sin(t * Math.PI * (1.05 + 0.36 * r) + phase * 0.47),
      angle = turn + s * breadth * Math.cos(twist),
      yp = y + s * breadth * 0.32 * Math.sin(twist),
      seat = 0.026 + 0.046 * Math.sin(t * Math.PI) ** 2 + 0.015 * (1 - s * s) * (1 - 0.55 * t),
      radial =
        radius(yp, angle) +
        seat +
        0.012 * s * breadth * Math.sin(twist) +
        (b
          ? 0.012 + 0.018 * Math.sin(frac * Math.PI) + (0.013 + 0.018 * r) * frac
          : 0.014 * (1 - t)) -
        0.138 * smooth((yp - 0.218) / 0.186);
    return [Math.sin(angle) * radial, yp, -0.04 + Math.cos(angle) * radial];
  }
  function strip(branch, r) {
    const b = branch !== null,
      rows = b
        ? tier === 0
          ? [0.46, 0.63, 0.81, 0.92, 1]
          : [0.48, 0.76, 1]
        : tier === 0
          ? [0, 0.26, 0.51, 0.73, 0.88, 1]
          : tier === 1
            ? [0, 0.36, 0.7, 1]
            : [0, 0.6, 1],
      cols = !b && tier === 0 && layer === 0 ? 3 : 2;
    let last = null;
    for (const t of rows) {
      const row = [];
      for (let j = 0; j < cols; j++) {
        const s = (2 * j) / (cols - 1) - 1,
          pp = path(t, s, branch, r),
          lo = path(Math.max(0, t - 0.001), s, branch, r),
          hi = path(Math.min(1, t + 0.001), s, branch, r),
          left = path(t, s - 0.001, branch, r),
          right = path(t, s + 0.001, branch, r),
          D = hi.map((x, i) => x - lo[i]),
          E = right.map((x, i) => x - left[i]),
          N = [D[1] * E[2] - D[2] * E[1], D[2] * E[0] - D[0] * E[2], D[0] * E[1] - D[1] * E[0]],
          // A terminal packet samples a narrower patch of fibres than its parent so a half-pixel
          // wisp cannot resolve as a sharp repetition of the entire five-stripe texture atlas.
          band = b ? 0.5 + (r - 0.5) * 0.45 + s * 0.185 : j / (cols - 1),
          tt = b ? 0.31 + (0.67 * (t - 0.46)) / 0.54 : t,
          u = (1024 + (slot % 2) * 128 + 1 + band * 126) / 1280,
          v = 1 - (Math.floor(slot / 2) * 256 + 1 + tt * 254) / 1024,
          fade = b ? 1 - 0.73 * smooth((t - 0.84) / 0.16) : 1 - 0.6 * smooth((t - 0.73) / 0.27),
          pigment = tint * (b ? 1.085 : 1.0) * (0.98 + 0.07 * r);
        row.push(add(pp, N, [u, v], D, [pigment * 1.13, pigment * 1.015, pigment * 0.9, fade]));
      }
      if (last)
        for (let j = 1; j < cols; j++)
          I.push(last[j - 1], row[j - 1], row[j], last[j - 1], row[j], last[j]);
      last = row;
    }
  }
  // Foundation sections have broad coverage and a short return. Only selected outer sections
  // split to the tips; don't cover a child's temple in thick spikes or hundreds of alpha sheets.
  if (layer !== 2) strip(null, rnd);
  const count = tier === 0 ? terminal : tier === 1 ? Math.min(1, terminal) : layer === 2 ? 1 : 0;
  for (let k = 0; k < count; k++)
    strip(count === 2 ? k * 1.2 - 0.6 : (hash(5) - 0.5) * 0.82, hash(k + 6));
}
