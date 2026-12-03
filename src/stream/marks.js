// What the stream leaves where it lands. On the ground a wet patch: it darkens the surface,
// grows while the stream holds there, creeps downhill on a slope and dries away in half a
// minute; on a hard floor it lies as a film and spreads, on earth and grass it soaks in. On an
// upright face a streak that runs down it and drips from its foot. On water, rings. Over
// something hot, a puff of steam. Numbers only: src/render/stream.js draws them.
//
// Every mark lives in a fixed table; a new one takes the place of the faintest. Nothing here
// allocates after `createMarks`, and nothing is kept between visits: it is not saved.
import { SOFT, HARD, WALL, WATER, BODY, DRIP, JET } from './sim.js';

export const PATCH = 0,
  STREAK = 1,
  RING = 2,
  STEAM = 3;
/** Seconds for a patch to dry once the stream has left it. */
export const DRY_SOFT = 22,
  DRY_HARD = 36;

const F = 16; // numbers a mark
// x y z, normal x y z, size, length, wet, seed, hard, fed (seconds ago), age, a b c (its own use)
const X = 0,
  Y = 1,
  Z = 2,
  NX = 3,
  NY = 4,
  NZ = 5,
  SIZE = 6,
  LEN = 7,
  WET = 8,
  SEED = 9,
  HARDNESS = 10,
  FED = 11,
  AGE = 12,
  A = 13,
  B = 14,
  C = 15;
export const MARK = { X, Y, Z, NX, NY, NZ, SIZE, LEN, WET, SEED, HARDNESS, FED, AGE, A, B, C, F };

export function createMarks({ thin = false, seed = 0x2f6e2b } = {}) {
  const cap = thin ? 40 : 88,
    kind = new Int8Array(cap).fill(-1),
    data = new Float32Array(cap * F),
    // what each kind may hold, so that rings never push out the patches
    most = thin ? [18, 10, 8, 4] : [40, 22, 18, 8],
    held = [0, 0, 0, 0];
  let rng = seed >>> 0 || 1,
    lastRing = -1,
    clock = 0;
  const random = () => {
    rng ^= rng << 13;
    rng ^= rng >>> 17;
    rng ^= rng << 5;
    return (rng >>> 0) / 4294967296;
  };
  const marks = { cap, kind, data, count: 0, land, update, clear, steam, held };
  function clear() {
    kind.fill(-1);
    held.fill(0);
    marks.count = 0;
    lastRing = -1;
  }
  // A free row for a mark of kind k; when its kind is full, its faintest gives way.
  function take(k) {
    let slot = -1;
    if (held[k] < most[k]) for (let i = 0; i < cap && slot < 0; i++) if (kind[i] < 0) slot = i;
    if (slot < 0) {
      let least = Infinity;
      for (let i = 0; i < cap; i++)
        if (kind[i] === k) {
          const o = i * F,
            worth = k === RING || k === STEAM ? -data[o + AGE] : data[o + WET];
          if (worth < least) {
            least = worth;
            slot = i;
          }
        }
      if (slot < 0) return -1;
      held[k]--;
      marks.count--;
    }
    kind[slot] = k;
    held[k]++;
    marks.count++;
    const o = slot * F;
    data.fill(0, o, o + F);
    data[o + SEED] = random();
    return o;
  }
  /** A puff of steam at a point (a drop that met something hot). */
  function steam(x, y, z) {
    const o = take(STEAM);
    if (o < 0) return;
    data[o + X] = x + (random() - 0.5) * 0.08;
    data[o + Y] = y;
    data[o + Z] = z + (random() - 0.5) * 0.08;
    data[o + SIZE] = 0.09 + 0.06 * random();
    data[o + LEN] = 0.9 + 0.5 * random(); // how long it lasts
    data[o + WET] = 1;
  }
  /** The sink of src/stream/sim.js: a drop met `surface` at x, y, z, whose normal is n. */
  function land(surface, x, y, z, nx, ny, nz, amount, body, from) {
    if (surface === BODY) return;
    if (surface === WATER) {
      // a ring for each drop of the stream, but not more often than the eye can tell apart
      if (from !== JET && random() > 0.35) return;
      if (clock - lastRing < (thin ? 0.11 : 0.055)) return;
      lastRing = clock;
      const o = take(RING);
      if (o < 0) return;
      data[o + X] = x;
      data[o + Y] = y + 0.012;
      data[o + Z] = z;
      data[o + NY] = 1;
      data[o + SIZE] = (from === JET ? 0.3 : 0.16) * (0.8 + 0.5 * random());
      data[o + LEN] = 1.0 + 0.7 * random();
      data[o + WET] = from === JET ? 1 : 0.6;
      return;
    }
    if (surface === WALL) {
      // the streak whose head this is, or a new one
      for (let i = 0; i < cap; i++) {
        if (kind[i] !== STREAK) continue;
        const o = i * F,
          side = (x - data[o + X]) * data[o + NZ] - (z - data[o + Z]) * data[o + NX],
          off = (x - data[o + X]) * data[o + NX] + (z - data[o + Z]) * data[o + NZ];
        if (Math.abs(side) > data[o + SIZE] * 0.8 || Math.abs(off) > 0.05) continue;
        if (y > data[o + Y] + 0.07 || y < data[o + Y] - data[o + LEN] - 0.03) continue;
        data[o + WET] = Math.min(1, data[o + WET] + 0.1 * amount);
        data[o + FED] = 0;
        data[o + A] += amount; // what is waiting to run down
        if (y > data[o + Y]) {
          // (its head rises to the highest place that was hit)
          data[o + LEN] += y - data[o + Y];
          data[o + Y] = y;
        }
        return;
      }
      const o = take(STREAK);
      if (o < 0) return;
      data[o + X] = x + nx * 0.006;
      data[o + Y] = y;
      data[o + Z] = z + nz * 0.006;
      data[o + NX] = nx;
      data[o + NZ] = nz;
      data[o + SIZE] = 0.018 + 0.016 * random(); // half its width
      data[o + LEN] = 0.02;
      data[o + WET] = 0.45;
      data[o + A] = amount;
      data[o + B] = 0.28 + 0.5 * random(); // how far it runs before it drips
      data[o + C] = -1; // the ground at its foot, not asked yet
      return;
    }
    // the ground, a floor, the top of something
    const hard = surface === HARD,
      feed = amount * (hard ? 0.011 : 0.016);
    let best = -1,
      nearest = Infinity;
    for (let i = 0; i < cap; i++) {
      if (kind[i] !== PATCH) continue;
      const o = i * F,
        // (in the patch's own widths; one just begun still gathers what falls a hand away,
        // some a little farther than others, so that a trail of them is not evenly spaced)
        d =
          Math.hypot(x - data[o + X], z - data[o + Z]) /
          Math.max(data[o + SIZE], 0.05 + 0.05 * data[o + SEED]);
      if (Math.abs(y - data[o + Y]) < 0.12 && d < nearest) {
        nearest = d;
        best = o;
      }
    }
    if (best >= 0 && nearest < 0.62) {
      const o = best,
        full = hard ? 0.42 : 0.24, // metres: a film spreads farther than a soak
        r = data[o + SIZE];
      data[o + WET] = Math.min(1, data[o + WET] + feed * 2.2);
      data[o + FED] = 0;
      // it grows by what it is given, quickly at first
      data[o + SIZE] = Math.min(full, Math.sqrt(r * r + feed * (hard ? 0.026 : 0.0064)));
      // and leans towards where the stream now falls
      data[o + X] += (x - data[o + X]) * 0.03;
      data[o + Z] += (z - data[o + Z]) * 0.03;
      return;
    }
    // (what the splash throws about leaves a speck now and then, never at the cost of a patch)
    if (from !== JET && (held[PATCH] > most[PATCH] * 0.6 || random() > 0.3)) return;
    const o = take(PATCH);
    if (o < 0) return;
    data[o + X] = x;
    data[o + Y] = y;
    data[o + Z] = z;
    data[o + NX] = nx;
    data[o + NY] = ny;
    data[o + NZ] = nz;
    data[o + SIZE] = (hard ? 0.05 : 0.04) * (from === JET ? 0.7 + 0.9 * data[o + SEED] : 0.55);
    data[o + WET] = from === JET ? 0.2 : 0.14;
    data[o + HARDNESS] = hard ? 1 : 0;
  }
  /**
   * Moves every mark on by dt seconds. `probe` gives the ground under the foot of a streak;
   * `spawn(kind, x, y, z, vx, vy, vz, radius, life)` makes the drop that falls from it.
   */
  function update(dt, probe, spawn) {
    if (!(dt > 0)) return;
    clock += dt;
    for (let i = 0; i < cap; i++) {
      const k = kind[i];
      if (k < 0) continue;
      const o = i * F;
      data[o + AGE] += dt;
      data[o + FED] += dt;
      let gone = false;
      if (k === PATCH) {
        const hard = data[o + HARDNESS] > 0.5,
          fed = data[o + FED] < 0.25,
          // the fall of the ground: downhill is along the normal's own lean
          steep = Math.hypot(data[o + NX], data[o + NZ]);
        if (fed && steep > 0.03 && data[o + WET] > 0.5) {
          // it creeps downhill while it is fed, the faster the steeper, to a length
          const reach = Math.min(0.75, steep * (hard ? 3.2 : 1.6)),
            rate = steep * (hard ? 0.9 : 0.42);
          data[o + LEN] = Math.min(reach, data[o + LEN] + rate * dt);
        }
        // it holds while it is fed, then dries: slowly on a hard floor, sooner in the earth
        if (!fed) data[o + WET] -= dt / (hard ? DRY_HARD : DRY_SOFT);
        gone = data[o + WET] <= 0;
      } else if (k === STREAK) {
        const fed = data[o + FED] < 0.3;
        if (data[o + C] < 0 && probe)
          data[o + C] = probe.ground(data[o + X] + data[o + NX] * 0.03, data[o + Z] + data[o + NZ] * 0.03);
        const foot = data[o + Y] - data[o + LEN],
          floor = data[o + C] < 0 ? -Infinity : data[o + C];
        if (data[o + A] > 0) {
          // what it was given runs down the face
          const run = Math.min(data[o + A], dt * 9);
          data[o + A] -= run;
          if (data[o + LEN] < data[o + B] && foot > floor + 0.01)
            data[o + LEN] = Math.min(data[o + B], data[o + LEN] + run * 0.055, data[o + Y] - floor);
          else if (foot > floor + 0.05 && spawn) {
            // and where the streak ends above the ground, it drips
            data[o + HARDNESS] += run;
            if (data[o + HARDNESS] > 1.6) {
              data[o + HARDNESS] = 0;
              spawn(
                DRIP,
                data[o + X] + data[o + NX] * 0.012,
                foot,
                data[o + Z] + data[o + NZ] * 0.012,
                data[o + NX] * 0.05,
                -0.25,
                data[o + NZ] * 0.05,
                0.006,
                2.5,
              );
            }
          }
        }
        if (!fed) data[o + WET] -= dt / 26;
        gone = data[o + WET] <= 0;
      } else gone = data[o + AGE] >= data[o + LEN]; // a ring, a puff
      if (gone) {
        kind[i] = -1;
        held[k]--;
        marks.count--;
      }
    }
  }
  return marks;
}
