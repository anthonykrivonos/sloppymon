import { purified, southThreshold, summitLane, blueNear, towerRival } from './tower-plan.js';
import { roomSpeechClear } from '../roomwalk.js';
// A movement edge, not a frame timer. Continue or standing still inside a trigger is inert;
// retreat and re-entry remain possible. Walls/stone banks break a Channeler's sight line.
function sees(c, p, room) {
  const dx = p.x - c.x,
    dz = p.z - c.z,
    s = Math.sin(c.rot || 0),
    k = Math.cos(c.rot || 0),
    depth = dx * s + dz * k;
  if (
    depth < 0.05 ||
    depth > 2.12 ||
    Math.abs(dx * k - dz * s) > 0.46 ||
    !roomSpeechClear(room, c, p)
  )
    return false;
  return !(room.solids || []).some((b) => {
    // The lanes are cardinal. Test the line segment against the footprint itself, not against
    // Red's expanded walking radius, which would make a neighboring marker block sight.
    let lo = 0,
      hi = 1;
    for (const [a, v, mid, half] of [
      [c.x, dx, b.x, b.w / 2],
      [c.z, dz, b.z, b.d / 2],
    ]) {
      if (Math.abs(v) < 1e-8) {
        if (Math.abs(a - mid) >= half) return false;
      } else {
        const t0 = (mid - half - a) / v,
          t1 = (mid + half - a) / v;
        lo = Math.max(lo, Math.min(t0, t1));
        hi = Math.min(hi, Math.max(t0, t1));
      }
    }
    return lo < hi;
  });
}
export function towerWalkEvent(g, n, prev, pos, room = {}) {
  if (g.battle || (prev.x === pos.x && prev.z === pos.z)) return null;
  if (n === 5 && purified(pos)) return purified(prev) ? null : { kind: 'heal' };
  if (n === 2 && !g.flags.towerRival && !blueNear(prev) && blueNear(pos))
    return { kind: 'battle', id: towerRival };
  if (n === 6 && !g.flags.towerSpirit && !southThreshold(prev) && southThreshold(pos))
    return { kind: 'spirit' };
  if (
    n === 7 &&
    g.flags.towerSpirit &&
    !g.flags.towerRockets &&
    !summitLane(prev) &&
    summitLane(pos)
  )
    return { kind: 'pair' };
  if (n >= 3 && n <= 6)
    for (const c of room.cast || [])
      if (c.team && !g.beaten.includes(c.id) && sees(c, pos, room) && !sees(c, prev, room))
        return { kind: 'battle', id: c.id, actor: c };
  return null;
}
