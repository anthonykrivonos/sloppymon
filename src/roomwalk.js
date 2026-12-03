// Where the player may stand in a room built by src/interiors.js. The world uses this for every
// step, and the tests use the same rule to walk every room.

/** How close the player may come to the middle of someone standing in a room. */
export const reachOf = (being) => being.reach || 0.54;
/** True when x, z is free floor: inside the room's bounds, clear of its furniture boxes, of the
 * person behind the counter and of anyone else in its cast. */
export function roomFree(room, x, z) {
  const { minX = -6.42, maxX = 6.42, minZ = -4.32, maxZ = 5.28 } = room.bounds || {};
  if (x < minX || x > maxX || z < minZ || z > maxZ) return false;
  if (room.npc && Math.hypot(x - room.npc.x, z - room.npc.z) < 0.54) return false;
  for (const s of room.solids || [])
    if (Math.abs(x - s.x) < s.w / 2 + 0.24 && Math.abs(z - s.z) < s.d / 2 + 0.24) return false;
  // (somebody walking back to their post is walked past: src/spot.js)
  for (const c of room.cast || []) if (!c.passing && Math.hypot(x - c.x, z - c.z) < reachOf(c)) return false;
  return true;
}
/** A conversation must not cross a puzzle partition. Counters still permit service. Only
 * consider a marked wall intersecting the segment between these two people, not a nearby wall.
 * The separating axes of a line and an axis-aligned box are x, z and the line's normal. */
export function roomSpeechClear(room, from, to) {
  const dx = (to.x - from.x) / 2,
    dz = (to.z - from.z) / 2;
  for (const wall of room.solids || []) {
    if (!wall.blocksTalk) continue;
    const x = from.x + dx - wall.x,
      z = from.z + dz - wall.z;
    const w = wall.w / 2,
      d = wall.d / 2;
    if (Math.abs(x) > Math.abs(dx) + w || Math.abs(z) > Math.abs(dz) + d) continue;
    if (Math.abs(dx * z - dz * x) <= Math.abs(dx) * d + Math.abs(dz) * w) return false;
  }
  return true;
}
/** The warp pad under x, z, or null. A room lists its pads as { x, z, to: { x, z }, r }: stepping
 * onto one carries the player to `to`, as in Saffron Gym. */
export function padAt(room, x, z) {
  return (room.warps || []).find((w) => Math.hypot(x - w.x, z - w.z) < (w.r || 0.42)) || null;
}
