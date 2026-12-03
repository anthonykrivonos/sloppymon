// How somebody walks over to the player (docs/TRAINER-SIGHT.md): a real walk on free ground,
// round what is in the way, to a pace in front of them. Never a slide and never a jump. The
// way is found once, on a small grid about the two of them, and then followed at a walking
// pace. Where there is no way (water, a ledge, a wall) the walk ends as near as it can get.
// Nothing here knows the game: `env` is fieldEnv or roomEnv of src/trainer-sight.js.

const CELL = 0.35,
  NEIGHBOURS = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

/** Where the walker stops: a pace from the player on the walker's side, or the free place at
 * that distance nearest to it. Null when the player is hemmed in all round. */
export function standPoint(from, player, env, self) {
  const pace = env.pace,
    toward = Math.atan2(from.x - player.x, from.z - player.z);
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.2, -2.2, Math.PI]) {
    const x = player.x + Math.sin(toward + turn) * pace,
      z = player.z + Math.cos(toward + turn) * pace;
    if (env.free(x, z, self)) return { x, z };
  }
  return null;
}
/**
 * The way from `from` to `goal` ({ x, z }) for the walker `self`: { points, reached, length }.
 * `points` starts where the walker stands. `reached` is false when the goal cannot be walked
 * to: the points then lead to the place nearest to it that can. At most `reach` metres of
 * ground are searched about the two ends, and no way is longer than `limit` metres: a longer
 * one is cut there.
 */
export function routeTo(from, goal, env, self, { reach = 4, limit = 14 } = {}) {
  const ox = from.x,
    oz = from.z,
    key = (i, j) => (i + 512) * 1024 + (j + 512),
    at = (i, j) => [ox + i * CELL, oz + j * CELL],
    gi = Math.round((goal.x - ox) / CELL),
    gj = Math.round((goal.z - oz) / CELL),
    lo = [Math.min(0, gi) - Math.ceil(reach / CELL), Math.min(0, gj) - Math.ceil(reach / CELL)],
    hi = [Math.max(0, gi) + Math.ceil(reach / CELL), Math.max(0, gj) + Math.ceil(reach / CELL)],
    known = new Map(),
    // The walker's own feet are free ground whatever stands beside them.
    free = (i, j) => {
      if (i === 0 && j === 0) return true;
      if (i < lo[0] || i > hi[0] || j < lo[1] || j > hi[1]) return false;
      const k = key(i, j);
      let v = known.get(k);
      if (v === undefined) {
        const [x, z] = at(i, j);
        known.set(k, (v = env.free(x, z, self)));
      }
      return v;
    },
    left = (i, j) => Math.hypot((gi - i) * CELL, (gj - j) * CELL);
  const open = [{ i: 0, j: 0, g: 0, f: left(0, 0), from: null }],
    best = new Map([[key(0, 0), 0]]),
    done = new Set();
  let nearest = open[0],
    arrived = null;
  for (let guard = 0; open.length && guard < 6000; guard++) {
    let pick = 0;
    for (let n = 1; n < open.length; n++) if (open[n].f < open[pick].f) pick = n;
    const node = open.splice(pick, 1)[0],
      k = key(node.i, node.j);
    if (done.has(k)) continue;
    done.add(k);
    if (left(node.i, node.j) < left(nearest.i, nearest.j) - 1e-6) nearest = node;
    if (node.i === gi && node.j === gj) {
      arrived = node;
      break;
    }
    const [x, z] = at(node.i, node.j);
    for (const [di, dj, cost] of NEIGHBOURS) {
      const i = node.i + di,
        j = node.j + dj,
        nk = key(i, j);
      if (done.has(nk) || !free(i, j)) continue;
      // No cutting a corner between two blocked squares, and no step up a ledge.
      if (di && dj && (!free(node.i + di, node.j) || !free(node.i, node.j + dj))) continue;
      const [nx, nz] = at(i, j);
      if (!env.step(x, z, nx, nz)) continue;
      const g = node.g + cost * CELL;
      if (g > limit || g >= (best.get(nk) ?? Infinity)) continue;
      best.set(nk, g);
      open.push({ i, j, g, f: g + left(i, j), from: node });
    }
  }
  const end = arrived || nearest,
    cells = [];
  for (let n = end; n; n = n.from) cells.unshift(n);
  let points = cells.map((n) => at(n.i, n.j));
  // The last step is to the goal itself, not to the middle of its square.
  if (arrived) points[points.length - 1] = [goal.x, goal.z];
  points = straighten(points, env, self);
  let length = 0;
  for (let n = 1; n < points.length; n++)
    length += Math.hypot(points[n][0] - points[n - 1][0], points[n][1] - points[n - 1][1]);
  return { points, reached: !!arrived, length };
}
// A walk along squares zigzags. Wherever the straight line between two of its points is free
// ground, the points between them are dropped.
function straighten(points, env, self) {
  if (points.length < 3) return points;
  const open = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.ceil(d / 0.2);
    let px = a[0],
      pz = a[1];
    for (let i = 1; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n,
        z = a[1] + ((b[1] - a[1]) * i) / n;
      if ((i < n && !env.free(x, z, self)) || !env.step(px, pz, x, z)) return false;
      px = x;
      pz = z;
    }
    return true;
  };
  const out = [points[0]];
  let i = 0;
  while (i < points.length - 1) {
    let j = points.length - 1;
    while (j > i + 1 && !open(points[i], points[j])) j--;
    out.push(points[j]);
    i = j;
  }
  return out;
}
const turnTo = (from, to, most) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-most, Math.min(most, d));
};
/**
 * Walks `actor` ({ x, z }) along a way from routeTo, a frame at a time. Returns the walk:
 *   step(dt)  moves the actor and returns true once it has arrived;
 *   heading   the way the walker faces now (it turns into each stretch, it does not snap);
 *   pace      metres a second over the ground now, for the walk cycle.
 */
export function walkAlong(actor, route, speed, heading = 0) {
  const points = route.points;
  let next = 1;
  const walk = {
    heading,
    pace: 0,
    done: points.length < 2,
    step(dt) {
      if (walk.done || dt <= 0) {
        if (walk.done) walk.pace = 0;
        return walk.done;
      }
      let room = speed * dt;
      const fromX = actor.x,
        fromZ = actor.z;
      while (room > 0 && next < points.length) {
        const [tx, tz] = points[next],
          d = Math.hypot(tx - actor.x, tz - actor.z);
        if (d <= room) {
          actor.x = tx;
          actor.z = tz;
          room -= d;
          next++;
        } else {
          actor.x += ((tx - actor.x) / d) * room;
          actor.z += ((tz - actor.z) / d) * room;
          room = 0;
        }
      }
      const moved = Math.hypot(actor.x - fromX, actor.z - fromZ);
      if (moved > 1e-5)
        walk.heading = turnTo(walk.heading, Math.atan2(actor.x - fromX, actor.z - fromZ), dt * 9);
      walk.pace = moved / dt;
      if (next >= points.length) {
        walk.done = true;
      }
      return walk.done;
    },
  };
  return walk;
}
/** Turns an angle toward another by at most `most` radians. */
export { turnTo };
