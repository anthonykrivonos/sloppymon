import { rand32 } from '../atlas.js';
// Nine shoots in 21 triangles, the previous tuft's exact budget. Spend the joints on long
// leaves that can arch back towards the soil. Small shoots need only a tapered silhouette.
export function meadowBlades() {
  const rng = rand32(17115),
    position = [],
    lean = [],
    blade = [],
    index = [];
  for (let b = 0; b < 9; b++) {
    const rows = b < 2 ? [0, 0.43, 0.77, 1] : b < 4 ? [0, 0.57, 1] : [0, 1],
      az = b * 2.39996 + rng() * 0.82,
      face = az + (rng() - 0.5) * 1.4,
      ox = Math.cos(az),
      oz = Math.sin(az),
      sx = -oz,
      sz = ox,
      mature = b < 4,
      height = (b < 2 ? 0.91 : b < 4 ? 0.71 : 0.35) + rng() * (mature ? 0.24 : 0.32),
      fold = (mature ? 0.2 : 0.06) + rng() * (mature ? 0.28 : 0.13),
      leanBy = (mature ? 0.3 : 0.12) + rng() * 0.4,
      curl = (rng() - 0.5) * 0.44,
      roll = (rng() - 0.5) * 1.05,
      root = 0.015 + rng() * 0.125,
      sideRoot = (rng() - 0.5) * 0.135,
      wide = (mature ? 0.73 : 0.39) + rng() * 0.32,
      pigment = Math.floor(rng() * 16);
    let prior = -1;
    for (const t of rows) {
      const end = t === 1,
        k = position.length / 3,
        a = face + roll * t,
        nx = Math.cos(a),
        nz = Math.sin(a),
        wx = -nz,
        wz = nx,
        // Broadest just above the sheath; a mature tip droops before it tapers to a point.
        width = wide * (1 - 0.66 * t * t),
        y = height * (t - fold * t * t * t),
        out = root + leanBy * (0.17 * t + 0.83 * t * t),
        across = sideRoot + curl * t * t * t;
      for (const side of end ? [0] : [-1, 1]) {
        position.push(wx * side * width, y, wz * side * width);
        lean.push(ox * out + sx * across, oz * out + sz * across);
        // Signed cross section for the fold, plus an integer colour band and tip fraction.
        blade.push(nx, nz, side, 2 * pigment + t);
      }
      if (prior >= 0) {
        index.push(prior, prior + 1, k);
        if (!end) index.push(prior + 1, k + 1, k);
      }
      prior = k;
    }
  }
  return { position, lean, blade, index };
}
