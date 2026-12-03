import { temperamentFor, trailHash } from './core/temperament.js';

// Metres and active field seconds. Even a bold charge is slower than Red's 7 m/s sprint.
const profiles = {
  Bold: { notice: 6.6, leash: 8.4, speed: 4.8, stop: 1.08, duration: 4.6, chance: 0.74 },
  Curious: { notice: 5.1, leash: 5.5, speed: 2.0, stop: 2.05, duration: 4.2, chance: 0.72 },
  Timid: { notice: 3.8, leash: 4.8, speed: 2.45, stop: 4.2, duration: 2.1, chance: 1 },
  Calm: { notice: 3.8, leash: 2.6, speed: 0.8, stop: 2.4, duration: 1.6, chance: 0 },
};
const slow = new Set('Caterpie Weedle Metapod Kakuna Oddish Slowpoke Magikarp Geodude'.split(' '));
const homeDistance = (e, x, z) => Math.hypot(x - e.baseX, z - e.baseZ);
const active = (e) =>
  e.behavior === 'chase' || (e.behavior === 'alert' && e.temperament === 'Bold');
const hashRoll = (e, visit) => trailHash(`${e.identity}:approach:${visit}`) / 4294967296;
/**
 * The number between 0 and 1 from which this individual's level comes (see `fieldLevel` in
 * src/core/battle.js). It is drawn when the individual appears and kept for as long as it can
 * be seen, so what the field shows is what the fight gives. After a fight it goes out of sight
 * (`hidden`); the one that comes back is a new appearance and draws again. Each draw depends
 * only on who it is and which appearance this is, never on the clock or the battle rolls.
 */
export function wildRoll(e) {
  if (e.rolledAt !== e.hidden) {
    e.rolledAt = e.hidden;
    e.appearance = (e.appearance ?? -1) + 1;
    e.roll = trailHash(`${e.identity}:level:${e.appearance}`) / 4294967296;
  }
  return e.roll;
}
export function wildIndividual(species, biome, x, z, phase, authored) {
  const identity = `${species}:${biome}:${x.toFixed(2)}:${z.toFixed(2)}`;
  return {
    species,
    biome,
    identity,
    baseX: x,
    baseZ: z,
    x,
    z,
    phase,
    temperament: authored || temperamentFor(species, identity),
    behavior: 'roam',
    heading: phase,
    speed: 0,
    hidden: 0,
    visits: 0,
    readyAt: 0,
    until: 0,
    noticed: false,
    failedFor: 0,
    nextSight: 0,
    trail: [],
  };
}
// Route points are authored before trees, mailboxes and rocks are instantiated. Resolve a
// blocked home once, before it can be seen, without changing its identity or habitat type.
export function settleWildHomes(herd, free) {
  return herd.filter((e) => {
    if (free(e, e.x, e.z)) return true;
    // A giant may need to clear the whole roof of a cave entrance, not just its jamb.
    for (let ring = 1; ring <= (e.pad > 0.8 ? 35 : 14); ring++)
      for (let k = 0; k < 16; k++) {
        const angle = e.phase + (k * Math.PI) / 8,
          x = e.x + 0.34 * ring * Math.sin(angle),
          z = e.z + 0.34 * ring * Math.cos(angle);
        if (!free(e, x, z)) continue;
        e.x = e.baseX = x;
        e.z = e.baseZ = z;
        return true;
      }
    return false;
  });
}
function returnHome(e, t) {
  e.behavior = 'return';
  e.readyAt = t + 4.5;
  e.failedFor = 0;
}
function turn(e, dx, dz, dt) {
  if (Math.abs(dx) + Math.abs(dz) < 1e-7) return;
  const want = Math.atan2(dx, dz) - e.heading;
  e.heading += Math.atan2(Math.sin(want), Math.cos(want)) * (1 - Math.exp(-13 * dt));
}
// Each short swept step must clear the same obstacle/shore rule. A detour must always
// make progress; a wall may stop a chase but must never make the animal cut a corner.
function stride(e, tx, tz, pace, dt, free, radius) {
  const dx = tx - e.x,
    dz = tz - e.z,
    length = Math.hypot(dx, dz);
  if (length < 0.025) return false;
  const s = Math.min(length, pace * dt),
    a = Math.atan2(dx, dz),
    side = e.phase < Math.PI ? -1 : 1;
  for (const bend of [0, 0.57 * side, -0.57 * side, 1.08 * side, -1.08 * side]) {
    const sx = s * Math.sin(a + bend),
      sz = s * Math.cos(a + bend);
    const n = Math.max(1, Math.ceil(s / 0.13));
    let pass = true;
    for (let j = 1; j <= n; j++) {
      const x = e.x + (sx * j) / n,
        z = e.z + (sz * j) / n;
      if (homeDistance(e, x, z) > radius || !free(e, x, z)) {
        pass = false;
        break;
      }
    }
    if (!pass) continue;
    e.x += sx;
    e.z += sz;
    e.speed = s / dt;
    turn(e, sx, sz, dt);
    return true;
  }
  return false;
}
function canSee(e, player, dist, free) {
  const n = Math.max(1, Math.ceil(dist / 0.35));
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    if (!free(e, e.x + (player.x - e.x) * u, e.z + (player.z - e.z) * u)) return false;
  }
  return true;
}
export function wildRange(e) {
  return profiles[e.temperament].leash;
}
/**
 * How this individual closes on the player: metres a second, and how near it comes before it
 * stands. The same figures `advanceWildlife` moves it by; nothing here moves anything.
 */
export function wildApproach(e) {
  const p = profiles[e.temperament];
  return {
    speed: p.speed * (slow.has(e.species) ? 0.56 : 1),
    stop: Math.max(p.stop, (e.pad || 0) + 0.25),
  };
}
export function advanceWildlife(herd, player, dt, t, free, safe = false) {
  if (!(dt > 0) || !Number.isFinite(dt)) return null;
  dt = Math.min(dt, 0.075); // no catch-up jump after tab suspension
  let owner = herd.find((e) => active(e) && e.hidden <= t),
    signal = null;
  for (const e of herd) {
    const p = profiles[e.temperament],
      home = homeDistance(e, player.x, player.z),
      stop = Math.max(p.stop, (e.pad || 0) + 0.25),
      // Only physical steps have this clearance. A sight ray may still reach Red.
      stepFree = e.pad
        ? (m, x, z) =>
            free(m, x, z) &&
            (Math.hypot(x - player.x, z - player.z) >= m.pad + 0.22 ||
              Math.hypot(x - player.x, z - player.z) >= Math.hypot(m.x - player.x, m.z - player.z))
        : free;
    e.speed = 0;
    // Beyond the draw distance plus the longest leash, bringing an animal home is invisible.
    if (home > 34 || e.hidden > t) {
      if (e.behavior !== 'roam' || e.noticed || e.x !== e.baseX || e.z !== e.baseZ) {
        e.x = e.baseX;
        e.z = e.baseZ;
        e.behavior = 'roam';
        e.noticed = false;
        e.trail.length = 0;
        e.failedFor = 0;
      }
      if (owner === e) owner = null;
      continue;
    }
    if (home > 25 && e.behavior === 'roam') continue;
    let dx = player.x - e.x,
      dz = player.z - e.z;
    const distance = Math.hypot(dx, dz),
      size = slow.has(e.species) ? 0.56 : 1;
    if (distance > p.notice + 1.7) e.noticed = false;
    if (
      !e.noticed &&
      !safe &&
      t >= e.readyAt &&
      (e.behavior === 'roam' || e.behavior === 'watch') &&
      distance <= p.notice &&
      t >= e.nextSight
    ) {
      e.nextSight = t + 0.25;
      if (canSee(e, player, distance, free)) {
        e.noticed = true;
        const choice = hashRoll(e, ++e.visits);
        if (choice < p.chance && (e.temperament !== 'Bold' || !owner)) {
          e.behavior = 'alert';
          e.trail.length = 0;
          e.trail.push({ x: e.x, z: e.z });
          e.until = t + (e.temperament === 'Timid' ? 0.24 : 0.58);
          if (e.temperament === 'Bold') owner = e;
        } else {
          e.behavior = 'watch';
          e.until = t + 1.6;
        }
      }
    }
    if (
      e.behavior === 'alert' ||
      e.behavior === 'chase' ||
      e.behavior === 'follow' ||
      e.behavior === 'flee'
    ) {
      if (safe || distance > p.notice + 2 || home > p.leash + stop + 0.6) returnHome(e, t);
      else if (e.behavior === 'alert') {
        turn(e, dx, dz, dt);
        if (t < e.until) continue;
        if (!canSee(e, player, distance, free)) returnHome(e, t);
        else {
          e.behavior =
            e.temperament === 'Bold' ? 'chase' : e.temperament === 'Timid' ? 'flee' : 'follow';
          if (e.behavior === 'chase') signal = e;
          e.until = t + p.duration;
          e.nextSight = t + 0.25;
        }
      } else if (t >= e.until) returnHome(e, t);
      if (e.behavior === 'chase' || e.behavior === 'follow' || e.behavior === 'flee') {
        if (t >= e.nextSight) {
          e.nextSight = t + 0.25;
          if (!canSee(e, player, distance, free)) returnHome(e, t);
        }
        if (e.behavior !== 'return') {
          const fleeing = e.behavior === 'flee';
          if (fleeing ? distance >= stop : distance <= stop + 0.02) {
            turn(e, dx, dz, dt);
            continue;
          }
          if (distance < 0.001) {
            dx = Math.sin(e.phase);
            dz = Math.cos(e.phase);
          }
          const advance = fleeing ? -1 : 1,
            span = Math.max(0.001, Math.hypot(dx, dz)),
            target = fleeing ? stop - distance : distance - stop;
          const moved = stride(
            e,
            e.x + ((advance * dx) / span) * target,
            e.z + ((advance * dz) / span) * target,
            p.speed * size,
            dt,
            stepFree,
            p.leash,
          );
          const last = e.trail.at(-1);
          if (moved && (!last || Math.hypot(last.x - e.x, last.z - e.z) > 0.18))
            e.trail.push({ x: e.x, z: e.z });
          e.failedFor = moved ? 0 : e.failedFor + dt;
          if (e.failedFor > 0.45) returnHome(e, t);
          continue;
        }
      }
    }
    if (e.behavior === 'return') {
      if (Math.hypot(e.baseX - e.x, e.baseZ - e.z) < 0.14) {
        e.behavior = 'roam';
        e.trail.length = 0;
      } else {
        // Retrace the legal bends taken on the way out rather than sliding into the back
        // of a hedge when the direct line to home is blocked. Only visible journeys allocate.
        while (e.trail.length && Math.hypot(e.x - e.trail.at(-1).x, e.z - e.trail.at(-1).z) < 0.075)
          e.trail.pop();
        const next = e.trail.at(-1);
        stride(
          e,
          next?.x ?? e.baseX,
          next?.z ?? e.baseZ,
          1.55 * size,
          dt,
          stepFree,
          p.leash + 0.01,
        );
        continue;
      }
    }
    if (e.behavior === 'watch') {
      if (t < e.until) {
        turn(e, dx, dz, dt);
        continue;
      }
      e.behavior = 'roam';
    }
    // A quiet, continuous forage close to home, never an absolute-position jump after pursuit.
    stride(
      e,
      e.baseX + 1.1 * Math.sin(t * 0.28 + e.phase),
      e.baseZ + 0.73 * Math.sin(t * 0.38 + e.phase),
      0.53 * size,
      dt,
      stepFree,
      1.6,
    );
  }
  return signal;
}
