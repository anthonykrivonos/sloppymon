// The stream as numbers (src/stream/sim.js, marks.js): the flight of a drop, what it does where
// it lands, how the jet comes on and goes, and that nothing here grows or allocates.
import { test, expect } from 'bun:test';
import { heapStats } from 'bun:jsc';
import {
  createSim,
  STEP,
  GRAVITY,
  JET,
  SPRAY,
  DRIP,
  DEAD,
  SOFT,
  HARD,
  WALL,
  WATER,
  BODY,
  JET_SPEED,
} from '../src/stream/sim.js';
import { createMarks, PATCH, STREAK, RING, STEAM, MARK, DRY_SOFT, DRY_HARD } from '../src/stream/marks.js';

// Level ground at a height, with nothing on it.
const plain = (level = 0, surface = SOFT, more = {}) => ({
  top: level + 0.01,
  ground: () => level,
  surface: () => surface,
  slope(x, z, out) {
    out[0] = out[1] = 0;
  },
  solid: () => 0,
  normal() {},
  bodyN: 0,
  body: new Float32Array(5),
  ...more,
});
// The jet leaves from 0.76 m over the origin, towards +z.
const hips = () => new Float32Array([0, 0.76, 0, 0, 1, 0, 0]);
const recorder = () => {
  const landed = [];
  return {
    landed,
    land(surface, x, y, z, nx, ny, nz, amount, body, from) {
      landed.push({ surface, x, y, z, nx, ny, nz, amount, body, from });
    },
  };
};
/** Runs a stream held for `hold` seconds out of `total`, in frames given by `frame(n)`. */
function run({ hold = 2, total = 3, frame = () => 1 / 60, probe = plain(), sim = createSim(), sink = recorder() }) {
  let t = 0,
    n = 0;
  const at = hips();
  while (t < total - 1e-9) {
    const dt = frame(n++);
    sim.advance(dt, t < hold, at, probe, sink);
    t += dt;
  }
  return { sim, sink };
}
const jetLandings = (sink) => sink.landed.filter((l) => l.from === JET);

test('the same drops land in the same places at 30, 60, 120 frames a second and with uneven frames', () => {
  const at = (frame) => jetLandings(run({ frame }).sink).map((l) => [l.x, l.y, l.z]);
  const sixty = at(() => 1 / 60);
  expect(sixty.length).toBeGreaterThan(200);
  // Frames whose lengths are whole steps: the very same steps are taken, so the very same numbers.
  for (const hz of [30, 120]) {
    const other = at(() => 1 / hz);
    expect(other.slice(0, 200)).toEqual(sixty.slice(0, 200));
  }
  // Uneven frames (a slow device, a hitch, a fast screen): each drop still lands where it did.
  let seed = 7;
  const uneven = at(() => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return 1 / 144 + (seed / 4294967296) * (1 / 24 - 1 / 144);
  });
  expect(uneven.slice(0, 200)).toEqual(sixty.slice(0, 200));
  const ms = at((n) => [0.0069, 0.0167, 0.0333, 0.05, 0.0111][n % 5]);
  expect(ms.slice(0, 200)).toEqual(sixty.slice(0, 200));
});

test('without drag a drop flies the closed-form arc and lands where the arc meets the ground', () => {
  const sim = createSim({ drag: 0 }),
    sink = recorder(),
    probe = plain(0),
    at = hips();
  // One step: the first drop exists, one step old.
  sim.advance(STEP, true, at, probe, sink);
  const i = sim.kind.indexOf(JET);
  expect(i).toBeGreaterThanOrEqual(0);
  const p0 = [sim.x[i], sim.y[i], sim.z[i]],
    v0 = [sim.vx[i], sim.vy[i], sim.vz[i]];
  expect(Math.hypot(...v0)).toBeGreaterThan(0.25 * JET_SPEED);
  // Every later step sits on the parabola through that state, to the precision of the storage.
  let worst = 0;
  for (let n = 1; n <= 40 && sim.kind[i] === JET; n++) {
    sim.advance(STEP, true, at, probe, sink);
    if (sim.kind[i] !== JET) break;
    const t = n * STEP;
    worst = Math.max(
      worst,
      Math.abs(sim.x[i] - (p0[0] + v0[0] * t)),
      Math.abs(sim.y[i] - (p0[1] + v0[1] * t - 0.5 * GRAVITY * t * t)),
      Math.abs(sim.z[i] - (p0[2] + v0[2] * t)),
    );
  }
  expect(worst).toBeLessThan(2e-5);
  // And it lands where the arc comes down to the ground.
  while (!jetLandings(sink).length) sim.advance(STEP, true, at, probe, sink);
  const land = jetLandings(sink)[0],
    T = (v0[1] + Math.sqrt(v0[1] * v0[1] + 2 * GRAVITY * p0[1])) / GRAVITY;
  expect(land.y).toBe(0);
  expect(Math.abs(land.x - (p0[0] + v0[0] * T))).toBeLessThan(1e-3);
  expect(Math.abs(land.z - (p0[2] + v0[2] * T))).toBeLessThan(1e-3);
  // With drag it falls a little short of that, never beyond it.
  const dragged = jetLandings(run({ sim: createSim(), hold: 0.02, total: 1.5 }).sink)[0],
    free = jetLandings(run({ sim: createSim({ drag: 0 }), hold: 0.02, total: 1.5 }).sink)[0];
  expect(dragged.z).toBeLessThan(free.z);
  expect(free.z - dragged.z).toBeLessThan(0.08);
});

test('it comes on over a moment, and when the button is let go it tapers, drips a few times and ends', () => {
  const sim = createSim(),
    sink = recorder(),
    probe = plain(),
    at = hips();
  // The ramp: not at full pressure at once, nearly there in half a second.
  sim.advance(0.05, true, at, probe, sink);
  expect(sim.pressure).toBeGreaterThan(0.1);
  expect(sim.pressure).toBeLessThan(0.5);
  for (let n = 0; n < 60; n++) sim.advance(1 / 60, true, at, probe, sink);
  expect(sim.pressure).toBeGreaterThan(0.99);
  expect(sim.flowing).toBe(true);
  const reach = Math.max(...jetLandings(sink).map((l) => l.z));
  expect(reach).toBeGreaterThan(1.0);
  expect(reach).toBeLessThan(1.6);
  // Let go: the pressure falls, and the arc shortens as it does.
  sink.landed.length = 0;
  let last = sim.pressure,
    emittedAfter = 0,
    seconds = 0,
    dripsSeen = 0,
    wasEmpty = false;
  const before = new Set();
  for (let i = 0; i < sim.jetCap; i++) if (sim.kind[i] === JET && sim.age[i] < 0.02) before.add(i);
  while (sim.active && seconds < 6) {
    sim.advance(1 / 60, false, at, probe, sink);
    seconds += 1 / 60;
    expect(sim.pressure).toBeLessThanOrEqual(last);
    last = sim.pressure;
    // a drip: something new leaves after the pressure has gone
    let fresh = 0;
    for (let i = 0; i < sim.jetCap; i++) if (sim.kind[i] === JET && sim.age[i] < 1 / 60 + 1e-6) fresh++;
    if (sim.pressure === 0 && fresh && wasEmpty) dripsSeen++;
    wasEmpty = fresh === 0;
    emittedAfter += fresh;
  }
  expect(seconds).toBeGreaterThan(0.6); // not cut off
  expect(seconds).toBeLessThan(3); // and not for ever
  expect(dripsSeen).toBe(3);
  expect(sim.active).toBe(false);
  expect(sim.flowing).toBe(false);
  expect(sim.live).toBe(0);
  expect(sim.pressure).toBe(0);
  // What left while it tapered fell short of the full arc, and the drips shortest of all.
  const late = jetLandings(sink).map((l) => l.z);
  expect(Math.min(...late)).toBeLessThan(0.45);
  // Once it has ended nothing more ever leaves.
  const live = sim.live;
  for (let n = 0; n < 120; n++) sim.advance(1 / 60, false, at, probe, sink);
  expect(sim.live).toBe(live);
  // halt() is the hard stop (a menu, a fight): no taper and no drips, what is in the air falls.
  const cut = createSim();
  for (let n = 0; n < 30; n++) cut.advance(1 / 60, true, at, probe, null);
  cut.halt();
  expect(cut.pressure).toBe(0);
  expect(cut.flowing).toBe(false);
  let newest = Infinity;
  for (let n = 0; n < 90; n++) {
    cut.advance(1 / 60, false, at, probe, null);
    for (let i = 0; i < cut.jetCap; i++) if (cut.kind[i] === JET) newest = Math.min(newest, cut.age[i]);
  }
  expect(newest).toBeGreaterThan(1 / 60); // nothing was thrown after the halt
  expect(cut.live).toBe(0);
});

test('nothing leaves without a source, a held button, or time', () => {
  const sim = createSim(),
    probe = plain();
  for (let n = 0; n < 60; n++) sim.advance(1 / 60, true, null, probe, null); // nobody to make it
  expect(sim.live).toBe(0);
  expect(sim.active).toBe(false);
  for (let n = 0; n < 60; n++) sim.advance(1 / 60, false, hips(), probe, null); // not held
  expect(sim.live).toBe(0);
  for (let n = 0; n < 60; n++) sim.advance(0, true, hips(), probe, null); // a stopped clock
  expect(sim.live).toBe(0);
  sim.advance(NaN, true, hips(), probe, null);
  expect(sim.live).toBe(0);
});

test('the jet is one chain near its source and parts into ligaments and then single drops', () => {
  const { sim } = run({ hold: 1.2, total: 1.2 });
  const joined = [],
    loose = [];
  for (let i = 0; i < sim.jetCap; i++) {
    if (sim.kind[i] !== JET) continue;
    const before = (i + sim.jetCap - 1) % sim.jetCap,
      linked = sim.link[i] === 1 || (sim.link[before] === 1 && sim.kind[before] === JET);
    (linked ? joined : loose).push(sim.age[i]);
  }
  expect(joined.length).toBeGreaterThan(15);
  expect(loose.length).toBeGreaterThan(4);
  // Everything young is in the chain; everything that is alone is older than the first parting.
  expect(Math.min(...loose)).toBeGreaterThan(0.2);
  const young = [];
  for (let i = 0; i < sim.jetCap; i++)
    if (sim.kind[i] === JET && sim.age[i] < 0.2 && sim.age[i] > 1.5 * STEP) young.push(sim.link[i]);
  expect(young.every((l) => l === 1)).toBe(true);
  // and the wave on it grows with age, from almost nothing
  expect(sim.swell(0)).toBeLessThan(0.05);
  expect(sim.swell(0.15)).toBeLessThan(sim.swell(0.3));
  expect(sim.swell(5)).toBeLessThanOrEqual(0.72);
});

test('where a drop of the jet lands it throws up a small crown that bounces once and is gone', () => {
  const sim = createSim(),
    sink = recorder(),
    at = hips(),
    probe = plain(0, HARD);
  let most = 0;
  const bounced = new Set();
  for (let n = 0; n < 240; n++) {
    const before = new Map();
    for (let i = sim.jetCap; i < sim.cap; i++) if (sim.kind[i] === SPRAY) before.set(i, sim.vy[i]);
    sim.advance(1 / 120, n < 120, at, probe, sink);
    for (const [i, vy] of before)
      if (sim.kind[i] === SPRAY && vy < -0.3 && sim.vy[i] > 0) {
        // it was falling and now rises: a bounce, and each drop has only one
        expect(bounced.has(i + ':' + Math.round(sim.age[i] * 1000 - (n % 1)))).toBe(false);
        bounced.add(i);
      }
    let spray = 0;
    for (let i = sim.jetCap; i < sim.cap; i++) if (sim.kind[i] === SPRAY) spray++;
    most = Math.max(most, spray);
  }
  expect(most).toBeGreaterThan(8);
  expect(bounced.size).toBeGreaterThan(5);
  // Every drop of the jet reported one landing; the spray reported its own small ones.
  const jets = jetLandings(sink),
    small = sink.landed.filter((l) => l.from === SPRAY);
  expect(jets.every((l) => l.surface === HARD && l.ny === 1 && l.amount === 1)).toBe(true);
  expect(small.length).toBeGreaterThan(10);
  expect(small.every((l) => l.amount < 0.2)).toBe(true);
  // They do not live on: half a second after the last landing the air is empty.
  for (let n = 0; n < 200; n++) sim.advance(1 / 120, false, at, probe, sink);
  expect(sim.live).toBe(0);
});

test('a drop stops at a wall face, on the top of a thing, on water and on someone', () => {
  // A wall across the way at z = 0.8, from the ground to 2 m; a low block beyond it is never reached.
  const wall = plain(0, SOFT, {
    solid: (x, y, z) => (z > 0.8 && z < 1.0 && y < 2 ? 1 : 0),
    normal(id, x, y, z, out) {
      out[0] = 0;
      out[1] = -1;
    },
  });
  let { sink } = run({ probe: wall, hold: 1, total: 2 });
  let jets = jetLandings(sink);
  // nothing got past it (what fell short while the jet came on and went landed on the ground)
  expect(jets.every((l) => l.z <= 0.8 + 1e-6)).toBe(true);
  expect(sink.landed.every((l) => l.z <= 0.8 + 1e-6)).toBe(true);
  expect(jets.filter((l) => l.surface !== WALL).every((l) => l.surface === SOFT && l.y === 0 && l.z < 0.8)).toBe(true);
  jets = jets.filter((l) => l.surface === WALL);
  expect(jets.length).toBeGreaterThan(80);
  for (const l of jets) {
    expect(l.z).toBeGreaterThan(0.8 - 0.03); // within a step of the face
    expect(l.z).toBeLessThanOrEqual(0.8 + 1e-6); // and never inside it
    expect([l.nx, l.ny, l.nz]).toEqual([0, 0, -1]);
    expect(l.y).toBeGreaterThan(0);
  }
  // A block 0.3 m high under the arc: drops come down onto its top, and the ones that fall
  // short of that meet its side. None goes through it.
  const block = plain(0, SOFT, {
    solid: (x, y, z) => (z > 0.9 && z < 1.6 && Math.abs(x) < 0.5 && y < 0.3 ? 1 : 0),
    normal(id, x, y, z, out) {
      out[0] = 0;
      out[1] = -1;
    },
  });
  ({ sink } = run({ probe: block, hold: 1, total: 2 }));
  jets = jetLandings(sink);
  const onTop = jets.filter((l) => l.surface === HARD),
    onSide = jets.filter((l) => l.surface === WALL);
  expect(onTop.length).toBeGreaterThan(60);
  expect(onSide.length).toBeGreaterThan(0);
  for (const l of onTop) {
    expect(l.z).toBeGreaterThan(0.9 - 0.03);
    expect(Math.abs(l.y - 0.3)).toBeLessThan(0.03);
    expect(l.ny).toBe(1);
  }
  for (const l of onSide) {
    expect(Math.abs(l.z - 0.9)).toBeLessThan(0.03);
    expect(l.y).toBeLessThan(0.3);
  }
  expect(jets.every((l) => l.surface !== SOFT || l.z < 0.9)).toBe(true);
  // Water: at its level, and reported as water.
  ({ sink } = run({ probe: plain(0.096, WATER), hold: 1, total: 2 }));
  jets = jetLandings(sink);
  expect(jets.length).toBeGreaterThan(80);
  expect(jets.every((l) => l.surface === WATER && Math.abs(l.y - 0.096) < 1e-6 && l.ny === 1)).toBe(true);
  // Someone 0.8 m ahead, 1.7 m tall: every drop that reaches them stops on them.
  const person = plain();
  person.bodyN = 1;
  person.body.set([0, 0, 0.8, 0.21, 1.7]);
  ({ sink } = run({ probe: person, hold: 1, total: 2 }));
  expect(jetLandings(sink).every((l) => l.z < 0.8)).toBe(true); // none came out of their back
  jets = jetLandings(sink).filter((l) => l.z > 0.6);
  expect(jets.length).toBeGreaterThan(60);
  for (const l of jets) {
    expect(l.surface).toBe(BODY);
    expect(l.body).toBe(0);
    expect(Math.hypot(l.x, l.z - 0.8)).toBeLessThanOrEqual(0.21 + 1e-6);
    expect(l.nz).toBeLessThan(0); // off the side that faces the stream
  }
  // A drop that begins inside something is simply gone.
  const inside = plain(0, SOFT, { solid: () => 1 });
  ({ sink } = run({ probe: inside, hold: 0.5, total: 0.6 }));
  expect(sink.landed.length).toBe(0);
});

test('the pool never grows: every table is made once, and a long run allocates nothing', () => {
  const sim = createSim(),
    marks = createMarks(),
    probe = plain(0, HARD),
    at = hips(),
    sink = { land: marks.land },
    tables = [sim.x, sim.y, sim.z, sim.vx, sim.vy, sim.vz, sim.age, sim.rad, sim.kind, sim.link, marks.data, marks.kind],
    sizes = tables.map((t) => t.length);
  expect(sim.cap).toBe(288);
  expect(createSim({ thin: true }).cap).toBe(136);
  let most = 0;
  const frame = (n) => {
    sim.advance(1 / 60, n % 400 < 300, at, probe, sink);
    marks.update(1 / 60, probe, sim.spawn);
    if (sim.live > most) most = sim.live;
  };
  for (let n = 0; n < 2500; n++) frame(n); // warm: every path taken, every table full
  expect(most).toBeLessThanOrEqual(sim.cap);
  expect(most).toBeGreaterThan(60);
  expect(marks.count).toBeLessThanOrEqual(marks.cap);
  expect([sim.x, sim.y, sim.z, sim.vx, sim.vy, sim.vz, sim.age, sim.rad, sim.kind, sim.link, marks.data, marks.kind]).toEqual(tables);
  expect(tables.map((t) => t.length)).toEqual(sizes);
  // A live count that agrees with the slots.
  let alive = 0;
  for (let i = 0; i < sim.cap; i++) if (sim.kind[i] !== DEAD) alive++;
  expect(alive).toBe(sim.live);
  // Now count the objects of the heap over three thousand more frames, with no collection asked
  // for in between: a frame that made even one object would leave thousands.
  Bun.gc(true);
  const before = heapStats().objectCount;
  for (let n = 0; n < 3000; n++) frame(n);
  const after = heapStats().objectCount;
  expect(after - before).toBeLessThan(60);
  // A thin device holds less, and is as bounded.
  const thin = createSim({ thin: true });
  let thinMost = 0;
  for (let n = 0; n < 600; n++) {
    thin.advance(1 / 30, true, at, probe, null);
    thinMost = Math.max(thinMost, thin.live);
  }
  expect(thinMost).toBeLessThanOrEqual(thin.cap);
  expect(thinMost).toBeGreaterThan(20);
});

test('on the ground it leaves a patch that grows while fed, runs downhill, and dries in half a minute', () => {
  const { X, Z, SIZE, LEN, WET, HARDNESS, NX, F } = MARK;
  const patches = (m) => {
    const out = [];
    for (let i = 0; i < m.cap; i++)
      if (m.kind[i] === PATCH) out.push({ i, size: m.data[i * F + SIZE], wet: m.data[i * F + WET], run: m.data[i * F + LEN], hard: m.data[i * F + HARDNESS], x: m.data[i * F + X], z: m.data[i * F + Z] });
    return out.sort((a, b) => b.size - a.size);
  };
  // Fed in one place for four seconds, on earth and on a floor.
  const feed = (surface, seconds, slopeX = 0) => {
    const m = createMarks(),
      l = Math.hypot(slopeX, 1);
    let grew = [];
    for (let n = 0; n < seconds * 60; n++) {
      for (let k = 0; k < 2; k++) m.land(surface, 0.01 * Math.sin(n), 0, 1.2 + 0.01 * Math.cos(n * 1.7), -slopeX / l, 1 / l, 0, 1, -1, JET);
      m.update(1 / 60, null, null);
      if (n % 60 === 59) grew.push(patches(m)[0].size);
    }
    return { m, grew };
  };
  const soil = feed(SOFT, 4),
    floor = feed(HARD, 4);
  // it grows all the while
  for (const { grew } of [soil, floor]) for (let k = 1; k < grew.length; k++) expect(grew[k]).toBeGreaterThan(grew[k - 1]);
  // a film spreads farther than a soak
  expect(patches(floor.m)[0].size).toBeGreaterThan(patches(soil.m)[0].size * 1.3);
  expect(patches(soil.m)[0].wet).toBe(1);
  expect(patches(soil.m)[0].hard).toBe(0);
  expect(patches(floor.m)[0].hard).toBe(1);
  expect(patches(soil.m)[0].size).toBeLessThanOrEqual(0.24);
  expect(patches(floor.m)[0].size).toBeLessThanOrEqual(0.42);
  // Level ground: it does not run. A slope: it runs downhill, and farther on a hard one.
  expect(patches(soil.m)[0].run).toBe(0);
  const bank = feed(SOFT, 4, 0.3),
    ramp = feed(HARD, 4, 0.3);
  expect(patches(bank.m)[0].run).toBeGreaterThan(0.1);
  expect(patches(ramp.m)[0].run).toBeGreaterThan(patches(bank.m)[0].run);
  expect(patches(ramp.m)[0].run).toBeLessThanOrEqual(0.75);
  // (downhill is the way the ground's normal leans: here towards -x)
  expect(bank.m.data[patches(bank.m)[0].i * F + NX]).toBeLessThan(0);
  // Left alone it dries: gone on earth after DRY_SOFT seconds, on a floor after DRY_HARD.
  const dry = (m, seconds) => {
    for (let n = 0; n < seconds * 10; n++) m.update(0.1, null, null);
    return patches(m).length;
  };
  expect(DRY_SOFT).toBeGreaterThanOrEqual(20);
  expect(DRY_HARD).toBeLessThanOrEqual(40);
  expect(dry(soil.m, DRY_SOFT - 3)).toBeGreaterThan(0);
  expect(dry(soil.m, 4)).toBe(0);
  expect(dry(floor.m, DRY_HARD - 3)).toBeGreaterThan(0);
  expect(dry(floor.m, 4)).toBe(0);
  expect(soil.m.count).toBe(0);
});

test('on a wall it leaves streaks that run down the face and drip; on water, rings; on a fire, steam', () => {
  const { Y, LEN, WET, AGE, F } = MARK,
    m = createMarks(),
    floor = { ground: () => 0 },
    drips = [];
  const spawn = (kind, x, y, z, vx, vy, vz) => drips.push({ kind, x, y, z, vy });
  // A stream held on a wall at z = 1, 0.9 m up, for three seconds.
  for (let n = 0; n < 180; n++) {
    for (let k = 0; k < 2; k++) m.land(WALL, 0.02 * Math.sin(n * 0.7), 0.9 + 0.02 * Math.cos(n), 1, 0, 0, -1, 1, -1, JET);
    m.update(1 / 60, floor, spawn);
  }
  const streaks = [];
  for (let i = 0; i < m.cap; i++) if (m.kind[i] === STREAK) streaks.push({ top: m.data[i * F + Y], len: m.data[i * F + LEN], wet: m.data[i * F + WET] });
  expect(streaks.length).toBeGreaterThan(0);
  expect(streaks.length).toBeLessThanOrEqual(22);
  // they have run down the face from where it was hit, and not into the ground
  expect(Math.max(...streaks.map((s) => s.len))).toBeGreaterThan(0.25);
  for (const s of streaks) {
    expect(s.top).toBeGreaterThan(0.85);
    expect(s.top - s.len).toBeGreaterThanOrEqual(-1e-6);
  }
  // and where one ended above the ground it dripped: drops that fall from its foot
  expect(drips.length).toBeGreaterThan(3);
  for (const d of drips) {
    expect(d.kind).toBe(DRIP);
    expect(d.y).toBeGreaterThan(0.05);
    expect(d.y).toBeLessThan(0.9);
    expect(d.vy).toBeLessThan(0);
    expect(d.z).toBeLessThan(1);
  }
  // They dry too.
  for (let n = 0; n < 300; n++) m.update(0.1, floor, spawn);
  expect(m.held[STREAK]).toBe(0);
  // Rings on water: they spread and are gone in a second or two, and never crowd out the rest.
  const w = createMarks();
  for (let n = 0; n < 240; n++) {
    for (let k = 0; k < 2; k++) w.land(WATER, 0, 0.096, 1.2, 0, 1, 0, 1, -1, JET);
    w.update(1 / 60, null, null);
  }
  expect(w.held[RING]).toBeGreaterThan(5);
  expect(w.held[RING]).toBeLessThanOrEqual(18);
  for (let i = 0; i < w.cap; i++) if (w.kind[i] === RING) expect(w.data[i * F + AGE]).toBeLessThan(w.data[i * F + LEN]);
  for (let n = 0; n < 120; n++) w.update(1 / 60, null, null);
  expect(w.count).toBe(0);
  // Steam.
  w.steam(0, 0.5, 0);
  expect(w.held[STEAM]).toBe(1);
  for (let n = 0; n < 120; n++) w.update(1 / 60, null, null);
  expect(w.count).toBe(0);
  // Someone it lands on leaves no mark of any kind.
  w.land(BODY, 0, 1, 0, 0, 0, -1, 1, 0, JET);
  expect(w.count).toBe(0);
});
