// A limewashed wall is laid in overlapping passes. The shader makes the millimetre grit;
// this is the larger-scale pigment left by the brush and a little runoff beside the two shoes.
// All samples are on the original wall, not a second coplanar mesh or a baked sun/shadow.
export function washWall(corners, w, d, h) {
  const ring = [],
    levels = [0, Math.min(0.37, h * 0.1)];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i],
      b = corners[(i + 1) % corners.length],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      n = Math.ceil(Math.hypot(dx, dz) / 1.18),
      at = new Set(Array.from({ length: n }, (_, j) => j / n));
    // An extra sample at either side of the spout keeps a rain trace narrow on a long elevation.
    if (Math.abs(dx) > 2 && Math.abs(a[1]) > d / 2 - 0.01) {
      for (const off of [0.24, 0.42]) {
        const u = (Math.sign(a[1]) * (w / 2 - off) - a[0]) / dx;
        if (u > 0.001 && u < 0.999) at.add(u);
      }
    }
    for (const u of [...at].sort((x, y) => x - y)) ring.push(a.map((x, k) => x + (b[k] - x) * u));
  }
  const lo = levels[1];
  for (let i = 1, n = Math.ceil((h - lo) / 1.12); i <= n; i++) levels.push(lo + ((h - lo) * i) / n);
  function shade(p, y) {
    const [x, z] = p,
      a = 1.71 * x + 1.19 * z + 0.14 * y,
      float =
        0.57 * Math.sin(a + 1.12 * Math.sin(y * 1.65 + z * 0.63)) +
        0.43 * Math.cos(x * 2.2 - z * 0.79 + y * 2.81),
      dx = x - Math.sign(z) * (w / 2 - 0.25),
      run =
        Math.exp((-dx * dx) / 0.032 - (Math.abs(z) - d / 2) ** 2 / 0.045) *
        (0.36 + 0.64 * Math.exp(-y / 1.1)),
      film = 0.943 + 0.052 * float - 0.1 * run;
    return [film, film * (1 + 0.007 * float), film * (1 - 0.014 * float - 0.019 * run)];
  }
  return { ring, levels, shade };
}
