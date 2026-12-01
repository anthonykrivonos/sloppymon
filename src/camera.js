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
