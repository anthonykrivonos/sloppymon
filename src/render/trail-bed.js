// Track the walks the atlas actually connects. A narrow doorstep path gets a narrow tread;
// a fork joins two used centres instead of painting a hard ring around the whole junction.
import { clamp, smooth, rand32, townPavings } from '../atlas.js';
export function trafficAt(x, z, p, t) {
  let use = 0;
  function lane(ax, az, dx, dz, width, phase) {
    const length = Math.hypot(dx, dz);
    if (length < 0.01) return;
    const ux = dx / length,
      uz = dz / length,
      a = clamp((x - ax) * ux + (z - az) * uz, 0, length),
      f = Math.min(1, a, length - a),
      // Only decimetres of wander; anchors meet exactly at a bend or a doorstep.
      offset =
        width *
        f *
        (0.087 * Math.sin(0.39 * a + phase) + 0.057 * Math.sin(0.78 * a + phase * 0.62)),
      d = Math.hypot(x - ax - a * ux + uz * offset, z - az - a * uz - ux * offset) / width;
    use = Math.max(use, 1 - smooth(0.2, 0.91, d));
  }
  if (p.route && !p.route.water && p.d < 3.1) {
    for (const s of p.route.segments) {
      if (p.along < s.from - 3 || p.along > s.from + Math.sqrt(s.den) + 3) continue;
      lane(s.ax, s.az, s.dx, s.dz, p.route.biome === 'cave' ? 2.5 : 2, 0.28 * s.from);
    }
  }
  if (t.d < t.town.r + 5)
    for (const s of townPavings[t.town.id]) {
      if (
        x < Math.min(s.ax, s.bx) - s.width - 0.3 ||
        x > Math.max(s.ax, s.bx) + s.width + 0.3 ||
        z < Math.min(s.az, s.bz) - s.width - 0.3 ||
        z > Math.max(s.az, s.bz) + s.width + 0.3
      )
        continue;
      lane(s.ax, s.az, s.bx - s.ax, s.bz - s.az, s.width, s.ax * 0.7 + s.az * 0.3);
    }
  return use;
}
// Two additional physical substrates in the existing array, no second draw. Layer 3 is
// consolidated silt with shallow grain pockets and rare seated chips. Layer 4 is settled
// debris: tapered curled leaf laminae with a midrib, snapped twigs, fragments of straw.
export function trailBeds(bytes, N, span) {
  const pitch = span / N,
    wrap = (i) => ((i % N) + N) % N,
    pack = (x) => Math.round(255 * clamp(x));
  for (const layer of [3, 4]) {
    const rng = rand32(87111 + layer * 47),
      h = new Float32Array(N * N),
      tone = new Float32Array(N * N).fill(0.47),
      mask = new Float32Array(N * N);
    const stamp = (x, z, L, W, ang, callback) => {
      const co = Math.cos(ang),
        si = Math.sin(ang),
        r = Math.ceil(Math.hypot(L, W) / pitch) + 1;
      for (let j = Math.floor(z) - r; j <= z + r; j++)
        for (let i = Math.floor(x) - r; i <= x + r; i++) {
          const dx = (i + 0.5 - x) * pitch,
            dz = (j + 0.5 - z) * pitch,
            u = (co * dx + si * dz) / L,
            v = (co * dz - si * dx) / W;
          if (Math.abs(u) > 1.06 || Math.abs(v) > 1.45) continue;
          callback(wrap(j) * N + wrap(i), u, v);
        }
    };
    if (layer === 3) {
      for (let i = 0; i < h.length; i++) {
        h[i] = 0.00042 * (rng() - 0.5);
        tone[i] += 0.08 * (rng() - 0.5);
      }
      // Flattened patches of settled silt vary over several boot widths. Their broken lips
      // stand only 0.4–1.8 mm proud; pooled fines change the material as well as its slope.
      for (let i = 0; i < 155; i++) {
        const x = rng() * N,
          z = rng() * N,
          L = 0.038 + 0.17 * rng() ** 2,
          W = L * (0.16 + 0.48 * rng()),
          t = 0.22 + 0.56 * rng(),
          thick = 0.0004 + 0.0014 * rng(),
          phase = rng() * 7;
        stamp(x, z, L, W, rng() * 6.283, (k, u, v) => {
          const f = 1 - u * u - v * v + 0.16 * Math.sin(8 * u + phase) * Math.sin(5 * v - phase);
          if (f < 0) return;
          const ledge = clamp(f * 4.7);
          h[k] += thick * ledge;
          tone[k] += (t - tone[k]) * 0.73 * ledge;
        });
      }
      for (let i = 0; i < 3460; i++) {
        const x = rng() * N,
          z = rng() * N,
          r = i < 105 ? 0.007 + 0.011 * rng() : 0.002 + 0.0085 * rng() ** 5,
          t = 0.17 + 0.57 * rng(),
          lip = (i < 105 ? 0.0013 : 0.00045) + 0.0014 * rng();
        stamp(x, z, r, r * (0.46 + 0.47 * rng()), rng() * 6.283, (k, u, v) => {
          const f = Math.max(
            0,
            1 - Math.max(Math.abs(u) * 0.94, Math.abs(v), 0.72 * Math.abs(u + v)),
          );
          if (f <= 0) return;
          const a = Math.min(1, f * 2.2);
          h[k] += a * lip;
          mask[k] = Math.max(mask[k], a);
          tone[k] += (t - tone[k]) * a;
        });
      }
    } else {
      for (let i = 0; i < 570; i++) {
        const x = rng() * N,
          z = rng() * N,
          type = rng(),
          L = type < 0.22 ? 0.024 + 0.038 * rng() : 0.018 + 0.042 * rng() ** 1.5,
          W = L * (type < 0.22 ? 0.038 + 0.035 * rng() : 0.24 + 0.28 * rng()),
          curl = (rng() - 0.5) * 0.45,
          turn = rng() * 6.283,
          bright = 0.1 + 0.84 * rng(),
          chip = rng(),
          side = rng() > 0.5 ? 1 : -1;
        stamp(x, z, L, W, turn, (k, u, v) => {
          if (Math.abs(u) > 1) return;
          const axis = curl * (1 - u * u),
            across = v - axis,
            profile =
              type < 0.22
                ? 0.88 - 0.26 * u
                : Math.max(0, 1 - u * u) * (0.7 + 0.26 * u + 0.045 * Math.cos(16 * u + chip * 17));
          // A bite out of one side and a narrow folded midrib keep leaves from reading as dots.
          const edge =
            profile -
            Math.abs(across) -
            (chip > 0.62 && across * side > 0
              ? 0.4 * Math.max(0, 1 - Math.abs(u - chipShift(chip)) * 6)
              : 0);
          if (edge <= 0) return;
          const cover = Math.min(1, ((edge * W) / pitch) * 2.1),
            rachis = Math.max(0, 1 - 9 * Math.abs(across)),
            fold =
              type < 0.22
                ? 0.0019 * (1 - across * across)
                : 0.0018 +
                  0.0034 * Math.abs(across) +
                  0.0009 * rachis +
                  0.0025 * Math.max(0, u) ** 3;
          h[k] = Math.max(h[k], fold * cover);
          tone[k] = clamp(bright + 0.12 * rachis - 0.1 * across * side);
          mask[k] = Math.max(mask[k], cover);
        });
      }
    }
    const at = (i, j) => h[wrap(j) * N + wrap(i)];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = j * N + i,
          o = 4 * (k + layer * N * N);
        bytes[o] = pack(0.5 + (0.25 * (at(i + 1, j) - at(i - 1, j))) / pitch);
        bytes[o + 1] = pack(0.5 + (0.25 * (at(i, j + 1) - at(i, j - 1))) / pitch);
        bytes[o + 2] = pack(tone[k]);
        bytes[o + 3] = pack(mask[k]);
      }
  }
}
const chipShift = (t) => 0.6 * t - 0.42;
