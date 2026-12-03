// The stream, as numbers: a jet of drops thrown from one point, each one flying under gravity
// and a little air drag until it meets something. Nothing here draws, makes a sound or knows
// about the game; `createSim` is given a place to ask about the world (a probe) and a place to
// report what the drops did (a sink). It is cosmetic: it reads no rule and writes no state.
//
// Time moves in fixed steps of 1/120 s, however long a frame is: the same drop lands in the
// same place at 30, 60 and 120 frames a second. With no drag a step is exact (the closed-form
// arc); with drag the acceleration is taken at the start of the step.
//
// The jet is a chain: each drop knows whether it is still joined to the one thrown after it.
// A wave runs along the chain and grows as it ages; where it pinches, the chain parts into
// ligaments and then into single drops, large at a crest and small in a trough. That is what a
// real stream does (the Plateau-Rayleigh instability), at a scale the camera can see.
//
// All storage is made once. A step allocates nothing.

export const STEP = 1 / 120,
  GRAVITY = 9.81;
/** What a slot holds. */
export const DEAD = 0,
  JET = 1, // the stream itself
  SPRAY = 2, // thrown up where it lands: bounces once, then is gone
  DRIP = 3; // falls from the foot of a streak on a wall
/** What a drop met. */
export const SOFT = 1, // earth and grass: it soaks in
  HARD = 2, // paving, planks, a floor, the top of a thing: it lies and spreads
  WALL = 3, // an upright face: it runs down
  WATER = 4,
  BODY = 5; // someone, or a SloppyMon

/** How the jet leaves: metres a second at full pressure, its lift, and the radius drawn. */
export const JET_SPEED = 2.75,
  JET_LIFT = (14 * Math.PI) / 180,
  JET_RADIUS = 0.0125;

const TAU = Math.PI * 2;

/**
 * probe: {
 *   top                      no ground near the stream is higher than this
 *   ground(x, z)             the height a drop lands at: land, planks, floor or the water
 *   surface(x, z)            SOFT, HARD or WATER there
 *   slope(x, z, out)         out[0], out[1]: the rise of that ground per metre east and south
 *   solid(x, y, z)           0 where nothing stands, else the number of the thing that does
 *   normal(id, x, y, z, out) out[0], out[1]: which way thing `id` faces there, level (x, z)
 *   bodyN, body              upright bodies, round on top, 5 numbers each: x, foot y, z, radius, head y
 * }
 * sink: { land(surface, x, y, z, nx, ny, nz, amount, body, kind) }
 */
export function createSim({ thin = false, drag = 0.045, seed = 0x51f0e7 } = {}) {
  const every = thin ? 2 : 1, // a drop every so many steps
    jetCap = thin ? 96 : 192,
    sprayCap = thin ? 40 : 96,
    cap = jetCap + sprayCap,
    f32 = () => new Float32Array(cap),
    x = f32(),
    y = f32(),
    z = f32(),
    vx = f32(),
    vy = f32(),
    vz = f32(),
    age = f32(),
    life = f32(),
    rad = f32(), // the radius it has as a single drop
    thick = f32(), // the radius of the jet where it left
    wave = f32(), // where on the wave along the jet it sits (radians)
    parts = f32(), // the age at which it parts from the one thrown after it
    kind = new Uint8Array(cap),
    link = new Uint8Array(cap), // 1: joined to the next slot
    once = new Uint8Array(cap), // 1: a spray drop that has bounced
    slope = new Float32Array(2),
    // where the jet leaves and which way, at the end of the last frame and of this one
    pose = new Float32Array(8),
    last = new Float32Array(8);
  let rng = seed >>> 0 || 1,
    probe = null,
    sink = null,
    acc = 0,
    steps = 0, // counted since the sim was made
    pressure = 0,
    held = false,
    drips = 0,
    nextDrip = 0,
    phase = 0,
    head = -1, // the slot of the newest drop of the jet
    headStep = -9,
    cursor = jetCap,
    credit = 0, // spray the next landings may throw up
    posed = false;
  const sim = {
    cap,
    jetCap,
    x,
    y,
    z,
    vx,
    vy,
    vz,
    age,
    rad,
    thick,
    wave,
    kind,
    link,
    live: 0,
    /** The part of a step that has not been taken yet, in seconds: for drawing between steps. */
    ahead: 0,
    /** 0 to 1: how hard it is going. */
    pressure: 0,
    /** The slot of the newest drop of the jet while the jet is still attached, or -1. */
    attached: -1,
    /** True while anything is in the air or still to come. */
    active: false,
    /** True while the jet is leaving its source, the last drips included. */
    flowing: false,
    seconds: 0,
    advance,
    spawn,
    clear,
    halt,
    /** The height of the wave on the jet at an age: it grows until the jet parts. */
    swell: (a) => Math.min(0.72, 0.03 + 7 * a * a),
  };
  const random = () => {
    rng ^= rng << 13;
    rng ^= rng >>> 17;
    rng ^= rng << 5;
    return (rng >>> 0) / 4294967296;
  };
  function kill(i) {
    if (kind[i] === DEAD) return;
    kind[i] = DEAD;
    link[i] = 0;
    sim.live--;
  }
  function clear() {
    kind.fill(0);
    link.fill(0);
    sim.live = 0;
    acc = 0;
    pressure = sim.pressure = 0;
    drips = 0;
    held = false;
    head = sim.attached = -1;
    headStep = -9;
    credit = 0;
    posed = false;
    sim.ahead = 0;
    sim.active = sim.flowing = false;
  }
  /** Stops the jet at once, with no taper: what is in the air still falls. */
  function halt() {
    pressure = sim.pressure = 0;
    drips = 0;
    held = false;
    sim.attached = -1;
    sim.flowing = false;
    sim.active = sim.live > 0;
  }
  /** A drop that is not of the jet. Returns its slot, or -1 when every slot is in the air. */
  function spawn(k, px, py, pz, ux, uy, uz, radius, lasts) {
    for (let n = 0; n < sprayCap; n++) {
      const i = cursor;
      cursor = cursor + 1 < cap ? cursor + 1 : jetCap;
      if (kind[i] !== DEAD) continue;
      kind[i] = k;
      x[i] = px;
      y[i] = py;
      z[i] = pz;
      vx[i] = ux;
      vy[i] = uy;
      vz[i] = uz;
      age[i] = 0;
      life[i] = lasts;
      rad[i] = thick[i] = radius;
      wave[i] = random() * TAU;
      link[i] = 0;
      once[i] = 0;
      sim.live++;
      return i;
    }
    return -1;
  }
  function emit(f, speed, width) {
    // where the jet leaves at this moment of the frame, and which way
    const ex = last[0] + (pose[0] - last[0]) * f,
      ey = last[1] + (pose[1] - last[1]) * f,
      ez = last[2] + (pose[2] - last[2]) * f,
      t = steps * STEP;
    let dx = last[3] + (pose[3] - last[3]) * f,
      dz = last[4] + (pose[4] - last[4]) * f;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    // it never leaves quite straight: a slow sway and a quick tremble, a degree or so
    const sway = 0.021 * Math.sin(t * 5.3) + 0.012 * Math.sin(t * 13.1 + 1.7),
      lift = JET_LIFT + 0.019 * Math.sin(t * 8.9 + 0.6) + 0.01 * Math.sin(t * 17.3),
      // and the pressure pulses
      v = speed * (1 + 0.05 * Math.sin(t * 6.9) + 0.025 * Math.sin(t * 23.2 + 1)),
      ch = Math.cos(lift) * v,
      cs = Math.cos(sway),
      sn = Math.sin(sway),
      i = (head + 1) % jetCap,
      prev = head;
    if (kind[i] !== DEAD) kill(i); // the oldest one, far gone: the ring never grows
    kind[i] = JET;
    x[i] = ex;
    y[i] = ey;
    z[i] = ez;
    vx[i] = (dx * cs + dz * sn) * ch + pose[5];
    vy[i] = Math.sin(lift) * v;
    vz[i] = (dz * cs - dx * sn) * ch + pose[6];
    age[i] = 0;
    life[i] = 3;
    // the wave along the jet: one crest every few drops, never quite regular
    phase += TAU / ((thin ? 3 : 4.3) + 0.9 * Math.sin(t * 1.9) + 0.5 * (random() - 0.5));
    if (phase > TAU) phase -= TAU;
    wave[i] = phase;
    thick[i] = JET_RADIUS * width;
    rad[i] = JET_RADIUS * width * (1.05 + 0.4 * Math.cos(phase));
    // it parts first where the wave pinches, and last at a crest
    parts[i] = 0.24 + 0.075 * (1 + Math.cos(phase + 0.7)) + 0.04 * random();
    link[i] = 0;
    once[i] = 0;
    sim.live++;
    // joined to the one before when that left on the step before this one
    if (prev >= 0 && kind[prev] === JET && steps - headStep === every) link[prev] = 1;
    head = i;
    headStep = steps;
  }
  // What a drop of the jet throws up where it lands.
  function crown(surface, cx, cy, cz, nx, ny, nz, ux, uy, uz) {
    const want = surface === HARD || surface === BODY ? 3 : surface === WATER ? 1 : 2,
      speed = Math.hypot(ux, uy, uz),
      un = ux * nx + uy * ny + uz * nz,
      // what is left of its way along the surface
      tx = ux - un * nx,
      ty = uy - un * ny,
      tz = uz - un * nz;
    // two directions across the surface
    let ax = Math.abs(ny) > 0.9 ? 1 : -nz,
      ay = 0,
      az = Math.abs(ny) > 0.9 ? 0 : nx;
    const an = ax * nx + ay * ny + az * nz;
    ax -= an * nx;
    ay -= an * ny;
    az -= an * nz;
    const al = Math.hypot(ax, ay, az) || 1;
    ax /= al;
    ay /= al;
    az /= al;
    const bx = ny * az - nz * ay,
      by = nz * ax - nx * az,
      bz = nx * ay - ny * ax;
    for (let k = 0; k < want; k++) {
      if (credit < 1) return;
      credit--;
      const out = speed * (surface === WALL ? 0.08 + 0.14 * random() : 0.17 + 0.25 * random()),
        along = surface === WATER ? 0.1 : 0.14 + 0.3 * random(),
        a = random() * TAU,
        spread = speed * (0.1 + 0.2 * random()),
        ca = Math.cos(a) * spread,
        sa = Math.sin(a) * spread;
      spawn(
        SPRAY,
        cx + nx * 0.004,
        cy + ny * 0.004,
        cz + nz * 0.004,
        nx * out + tx * along + ax * ca + bx * sa,
        ny * out + ty * along + ay * ca + by * sa,
        nz * out + tz * along + az * ca + bz * sa,
        JET_RADIUS * (0.34 + 0.34 * random()),
        0.9,
      );
    }
  }
  function met(i, surface, cx, cy, cz, nx, ny, nz, body) {
    const k = kind[i];
    if (k === JET) {
      sink?.land(surface, cx, cy, cz, nx, ny, nz, every, body, JET);
      crown(surface, cx, cy, cz, nx, ny, nz, vx[i], vy[i], vz[i]);
      kill(i);
      return;
    }
    const un = vx[i] * nx + vy[i] * ny + vz[i] * nz;
    if (k === SPRAY && !once[i] && (surface === SOFT || surface === HARD) && un < -0.3) {
      // one low bounce, with most of its way lost
      once[i] = 1;
      vx[i] = (vx[i] - un * nx) * 0.55 - un * nx * 0.28;
      vy[i] = (vy[i] - un * ny) * 0.55 - un * ny * 0.28;
      vz[i] = (vz[i] - un * nz) * 0.55 - un * nz * 0.28;
      x[i] = cx + nx * 0.002;
      y[i] = cy + ny * 0.002;
      z[i] = cz + nz * 0.002;
      return;
    }
    sink?.land(surface, cx, cy, cz, nx, ny, nz, k === DRIP ? 0.5 : 0.12, body, k);
    kill(i);
  }
  function move(i) {
    const h = STEP,
      x0 = x[i],
      y0 = y[i],
      z0 = z[i],
      ux = vx[i],
      uy = vy[i],
      uz = vz[i],
      // a small drop is slowed more than a large one
      c = drag ? (drag * Math.hypot(ux, uy, uz) * JET_RADIUS) / Math.max(rad[i], 0.002) : 0,
      ax = -c * ux,
      ay = -GRAVITY - c * uy,
      az = -c * uz,
      x1 = x0 + ux * h + 0.5 * ax * h * h,
      y1 = y0 + uy * h + 0.5 * ay * h * h,
      z1 = z0 + uz * h + 0.5 * az * h * h;
    vx[i] = ux + ax * h;
    vy[i] = uy + ay * h;
    vz[i] = uz + az * h;
    x[i] = x1;
    y[i] = y1;
    z[i] = z1;
    if (!probe) return;
    // someone in the way
    const B = probe.body;
    for (let b = 0, o = 0; b < probe.bodyN; b++, o += 5) {
      const r = B[o + 3],
        dx = x1 - B[o],
        dz = z1 - B[o + 2];
      if (dx * dx + dz * dz > r * r) continue;
      // the nearest point of the line from the feet to the head: upright to the ground, round on top
      const lo = B[o + 1],
        hi = Math.max(lo, B[o + 4] - r),
        dy = y1 - (y1 < lo ? lo : y1 > hi ? hi : y1),
        d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > r * r) continue;
      const d = Math.sqrt(d2) || 1;
      met(i, BODY, x1, y1, z1, dx / d, dy / d, dz / d, b);
      return;
    }
    // something solid in the way
    const id = probe.solid(x1, y1, z1);
    if (id) {
      // (a drop that began inside a thing is simply gone)
      if (probe.solid(x0, y0, z0)) {
        kill(i);
        return;
      }
      // where along the step it went in: halve the step a few times
      let lo = 0,
        hi = 1;
      for (let n = 0; n < 6; n++) {
        const t = (lo + hi) / 2;
        if (probe.solid(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)) hi = t;
        else lo = t;
      }
      const cx = x0 + (x1 - x0) * lo,
        cy = y0 + (y1 - y0) * lo,
        cz = z0 + (z1 - z0) * lo,
        ix = x0 + (x1 - x0) * hi,
        iz = z0 + (z1 - z0) * hi;
      // free at the height it came from: it came down onto the top of the thing
      if (uy < 0 && !probe.solid(ix, cy + 0.004, iz)) {
        met(i, HARD, cx, cy, cz, 0, 1, 0, -1);
        return;
      }
      probe.normal(id, ix, y0 + (y1 - y0) * hi, iz, slope);
      let nx = slope[0],
        nz = slope[1];
      if (!nx && !nz) {
        // (no telling which way it faces: straight back the way the drop came)
        const l = Math.hypot(ux, uz) || 1;
        nx = -ux / l;
        nz = -uz / l;
      }
      met(i, WALL, cx, cy, cz, nx, 0, nz, -1);
      return;
    }
    // the ground, a floor or the water
    if (y1 > probe.top) return;
    const g = probe.ground(x1, z1);
    if (y1 > g) return;
    const t = y0 > g ? (y0 - g) / Math.max(1e-6, y0 - y1) : 0,
      cx = x0 + (x1 - x0) * t,
      cz = z0 + (z1 - z0) * t,
      surface = probe.surface(cx, cz);
    if (surface === WATER) {
      met(i, WATER, cx, g, cz, 0, 1, 0, -1);
      return;
    }
    probe.slope(cx, cz, slope);
    const l = Math.hypot(slope[0], 1, slope[1]);
    met(i, surface, cx, g, cz, -slope[0] / l, 1 / l, -slope[1] / l, -1);
  }
  function step(f) {
    steps++;
    // the pressure: up quickly, down over half a second, then a few last drips
    if (held) {
      pressure += (1 - pressure) * (1 - Math.exp(-STEP / 0.13));
      drips = 0;
    } else if (pressure > 0) {
      pressure *= Math.exp(-STEP / 0.24);
      if (pressure < 0.16) {
        pressure = 0;
        drips = 3;
        nextDrip = steps + Math.round(0.14 / STEP);
      }
    }
    credit = Math.min(8, credit + STEP * (thin ? 55 : 150));
    if (posed && pressure > 0 && steps % every === 0) {
      // a weak jet is slower and thinner, so the arc shortens as it stops
      emit(f, JET_SPEED * (0.3 + 0.7 * pressure), Math.sqrt(0.35 + 0.65 * pressure));
    } else if (drips > 0 && steps >= nextDrip) {
      // two drops together, slower each time
      if (posed && (steps === nextDrip || steps === nextDrip + every))
        emit(f, 0.35 + 0.28 * drips, 0.8);
      if (steps >= nextDrip + every) {
        drips--;
        nextDrip = steps + Math.round((0.52 - 0.11 * drips) / STEP);
      }
    }
    for (let i = 0; i < cap; i++) {
      if (kind[i] === DEAD) continue;
      age[i] += STEP;
      if (age[i] > life[i] || y[i] < -8) {
        kill(i);
        continue;
      }
      if (link[i] && age[i] >= parts[i]) link[i] = 0;
      move(i);
    }
  }
  /**
   * Moves the stream on by `dt` seconds. `on`: the button is held. `at`: where the jet leaves
   * and which way [x, y, z, dir x, dir z, the source's own speed x, z], or null when there is
   * nobody to make one. Returns the steps taken.
   */
  function advance(dt, on, at, world, report) {
    probe = world || null;
    sink = report || null;
    held = !!on && !!at;
    if (at) {
      if (!posed) for (let k = 0; k < 7; k++) last[k] = at[k];
      else last.set(pose);
      for (let k = 0; k < 7; k++) pose[k] = at[k];
      posed = true;
    } else posed = false;
    if (!(dt > 0) || !Number.isFinite(dt)) {
      sim.flowing = pressure > 0 || drips > 0;
      sim.active = sim.live > 0 || sim.flowing;
      return 0;
    }
    acc += Math.min(dt, 0.1);
    let n = Math.floor(acc / STEP + 1e-6);
    acc = Math.max(0, acc - n * STEP);
    n = Math.min(n, 12);
    for (let k = 0; k < n; k++) step((k + 1) / n);
    sim.ahead = acc;
    sim.pressure = pressure;
    sim.seconds = steps * STEP;
    sim.attached =
      head >= 0 && kind[head] === JET && pressure > 0 && steps - headStep < every ? head : -1;
    sim.flowing = pressure > 0 || drips > 0;
    sim.active = sim.live > 0 || sim.flowing;
    return n;
  }
  return sim;
}
