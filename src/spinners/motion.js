import { cellAt, isArrow, routeFor, sameCell, tile } from './board.js';
const SPEED = 3.65,
  EPS = 1e-7,
  SUBSTEP = 0.09;
const copy = (p) => ({ x: p.x, z: p.z });
// A pause/save/close is always legal. Only field actions that could interrupt, relocate or
// start a second scene are suppressed while the floor owns movement.
export const blockedRideAction = (active, action, modal = false) =>
  active &&
  ((action === 'interact' && !modal) ||
    action === 'travel' ||
    action === 'photo' ||
    action === 'play-flute');
const axis = (x, z) => [
  Math.abs(x) < 0.04 ? 0 : Math.sign(x),
  Math.abs(z) < 0.04 ? 0 : Math.sign(z),
];
// No game or DOM reference: motion can own the player's LOCAL position only. Both modes
// move along the same route and release at the same instant. Only presentation can rotate.
// Match the game's two-axis collision integration. Test each accepted axis, not just the
// diagonal endpoint, so a sprint can't cut across an arrow corner without engaging it.
export function manualSpinnerStep(board, drive, pos, dx, dz, free, facing) {
  if (drive.active) return false;
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false;
  for (const [ax, az] of [
    [dx, 0],
    [0, dz],
  ]) {
    if (!ax && !az) continue;
    const parts = Math.ceil(Math.min(1, Math.hypot(ax, az)) / 0.16),
      sx = Math.max(-1, Math.min(1, ax)) / parts,
      sz = Math.max(-1, Math.min(1, az)) / parts;
    for (let i = 0; i < parts; i++) {
      if (!free(pos.x + sx, pos.z + sz)) break;
      const prev = copy(pos);
      pos.x += sx;
      pos.z += sz;
      if (drive.enter(board, prev, pos, facing)) return true;
      drive.footing(board, pos);
    }
  }
  return false;
}
export function createSpinner() {
  let active = null,
    brakeInput = null,
    last = null,
    rollback = null,
    rides = 0;
  function enter(board, prev, pos, face = 0) {
    if (active || !board) return false;
    const a = cellAt(prev),
      b = cellAt(pos);
    if (sameCell(a, b) || !isArrow(tile(board, ...b))) return false;
    const path = routeFor(board, ...b);
    if (!path || isArrow(tile(board, ...a)) || tile(board, ...a) === '#') return false;
    active = {
      floor: board.floor,
      start: copy(prev),
      entry: b,
      path,
      next: 0,
      distance: 0,
      startFace: face,
      face,
    };
    brakeInput = null;
    last = null;
    rollback = null;
    rides++;
    return true;
  }
  function advance(pos, dt, free, reduced, inputX = 0, inputZ = 0) {
    const r = active;
    if (!r) return null;
    let budget = (Number.isFinite(dt) ? Math.max(0, Math.min(0.075, dt)) : 0) * SPEED,
      travelled = 0;
    function finish(blocked) {
      const dest = r.path.at(-1);
      const [x, z] = axis(inputX, inputZ);
      brakeInput = x || z ? [x, z] : null;
      rollback = blocked ? r : null;
      last = {
        floor: r.floor,
        launch: [...r.entry],
        stop: cellAt(pos),
        distance: r.distance,
        blocked,
      };
      active = null;
      return { done: true, blocked, travelled, face: r.face, target: dest };
    }
    // Center smoothly from the actual edge crossing before traveling square-by-square. Never
    // split a turn diagonally or tunnel through geometry on a delayed frame.
    while (budget > EPS && r.next < r.path.length) {
      const q = r.path[r.next],
        dx = q.x - pos.x,
        dz = q.z - pos.z,
        d = Math.hypot(dx, dz);
      if (d < EPS) {
        r.next++;
        continue;
      }
      const step = Math.min(SUBSTEP, budget, d),
        x = pos.x + (dx / d) * step,
        z = pos.z + (dz / d) * step;
      if (!free(x, z)) return finish(true);
      pos.x = x;
      pos.z = z;
      budget -= step;
      travelled += step;
      r.distance += step;
      if (!reduced)
        r.face = Math.atan2(Math.sin(r.face + step * 2.55), Math.cos(r.face + step * 2.55));
      if (d - step < EPS) {
        pos.x = q.x;
        pos.z = q.z;
        r.next++;
      }
    }
    return r.next === r.path.length ? finish(false) : { done: false, travelled, face: r.face };
  }
  function mayWalk(x, z) {
    if (active) return false;
    if (!brakeInput) return true;
    const a = axis(x, z);
    if (!sameCell(a, brakeInput)) {
      brakeInput = null;
      return true;
    }
    return false;
  }
  return {
    enter,
    advance,
    mayWalk,
    get active() {
      return !!active;
    },
    reset() {
      active = null;
      brakeInput = null;
      last = null;
      rollback = null;
    },
    footing(board, p) {
      if (rollback && !isArrow(tile(board, ...cellAt(p)))) rollback = null;
    },
    get retry() {
      return !!(active || rollback);
    },
    checkpoint(pos) {
      return copy((active || rollback)?.start ?? pos);
    },
    checkpointFace(face) {
      return (active || rollback)?.startFace ?? face;
    },
    inspect() {
      return {
        active: !!active,
        rides,
        heldAtBrake: !!brakeInput,
        last: last && { ...last, launch: [...last.launch], stop: [...last.stop] },
        ...(active && {
          floor: active.floor,
          launch: [...active.entry],
          next: active.next,
          distance: active.distance,
          rollback: copy(active.start),
        }),
      };
    },
  };
}
