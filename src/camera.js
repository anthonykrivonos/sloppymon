/**
 * How far behind its target the follow camera may sit before something solid is in the way.
 * The camera looks at `target` from `horiz` metres behind it (unit direction sx, sz on the ground)
 * and `rise` metres above it. `solid(x, y, z)` says whether a point is inside a wall, tree or hill.
 * The answer always stops short of the first obstacle, so the view never comes from inside one;
 * with a wall right behind the player it shrinks to almost nothing, and the caller hides the player.
 */
export function clearView(target, sx, sz, horiz, rise, solid) {
  const step = 0.25;
  for (let d = step; d < horiz + step; d += step) {
    const at = Math.min(d, horiz);
    if (solid(target.x + sx * at, target.y + (rise * at) / horiz, target.z + sz * at))
      return Math.max(0.1, at - 0.45);
  }
  return horiz;
}

// A hill crest that grazes the ray is not a vertical wall. Begin drawing in while the ray
// still has some air beneath it; at contact the old hard terrain limit is preserved.
export function terrainReach(at, sx, sz, full, rise, height) {
  let reach = full;
  for (let i = 0.25; i < full + 0.25; i += 0.25) {
    const d = Math.min(i, full),
      near = Math.max(0.1, d - 0.45);
    if (near >= reach) break;
    const gap = at.y + (rise * d) / full - height(at.x + sx * d, at.z + sz * d) - 0.18;
    const band = Math.min(1.35, 0.34 + 0.28 * d);
    if (gap >= band) continue;
    const f = Math.max(0, gap / band);
    reach = Math.min(reach, near + (full - near) * f * f * (3 - 2 * f));
  }
  return reach;
}

// A camera resting just outside a corner cannot predict which way the next thumb drag will go.
// Give the current ray a feathered shoulder as well as its solid core. Never query beyond the
// 1 m halo stored in the existing collision grid. Starting 0.8 m out ignores a wall behind Red.
function shoulderReach(at, sx, sz, full, rise, wall) {
  let reach = full;
  for (let i = 0.8; i < full + 0.25; i += 0.25) {
    const d = Math.min(i, full),
      near = Math.max(0.1, d - 0.5);
    if (near >= reach) break;
    const x = at.x + sx * d,
      y = at.y + (rise * d) / full,
      z = at.z + sz * d;
    if (!wall(x, y, z, 0.98)) continue;
    let lo = 0.18,
      hi = 0.98;
    for (let j = 0; j < 5; j++) {
      const m = (lo + hi) / 2;
      if (wall(x, y, z, m)) hi = m;
      else lo = m;
    }
    const f = (lo - 0.18) / 0.8;
    reach = Math.min(reach, near + (full - near) * f * f * (3 - 2 * f));
  }
  return reach;
}

// The outdoor blockers and height field are static; the camera and target are not. A held
// camera should not re-survey the same hill dozens of times every frame. Exact equality only:
// even submillimetre moves, a turn, a zoom or a pitch change must use a new clearance sample.
// A binary hill probe retains the exact legacy sweep. The field supplies {height} for
// continuous terrain clearance and a pad-aware wall probe for the optical shoulder.
export function followClearance(wall, hill) {
  const height = hill?.height;
  let x, y, z, dx, dz, range, up;
  const result = { wall: Infinity, free: Infinity };
  return (at, sx, sz, horiz, rise) => {
    if (
      x === at.x &&
      y === at.y &&
      z === at.z &&
      dx === sx &&
      dz === sz &&
      range === horiz &&
      up === rise
    )
      return result;
    x = at.x;
    y = at.y;
    z = at.z;
    dx = sx;
    dz = sz;
    range = horiz;
    up = rise;
    result.wall = clearView(at, sx, sz, horiz, rise, wall);
    const ground = height
      ? terrainReach(at, sx, sz, horiz, rise, height)
      : clearView(at, sx, sz, horiz, rise, hill);
    result.free = Math.min(result.wall, Math.max(0.22 * horiz, ground));
    if (height) result.shoulder = shoulderReach(at, sx, sz, horiz, rise, wall);
    return result;
  };
}
