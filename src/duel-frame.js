// Battle blocking and optics, in metres. Never rescale the cast to fit a composition.
import { Vector3 } from 'three';
import { creatureSize } from './scale.js';
import { spots } from './stage.js';

// Reserve space behind the stance for a rig's recoil and the trainer's throwing arm.
export const coachRadius = (fit) => fit.radius + 0.63 + 0.24 * fit.height;
export function encounterLayout(state) {
  // Reserve room for the whole bench. A switch must not teleport Red, a trainer, or the
  // surviving opponent; a large replacement needs safe ground before the first throw.
  const reserve = (team, opposite) => {
    const possible = team.some((m) => m.species === 'Ditto') ? [...team, ...opposite] : team;
    const sizes = possible.map((m) => creatureSize(m.form?.species || m.species));
    return Object.fromEntries(
      ['height', 'radius', 'front', 'back', 'side'].map((k) => [
        k,
        Math.max(...sizes.map((s) => s[k])),
      ]),
    );
  };
  const visitors = [state.battle.enemy, ...(state.battle.remaining || [])];
  const a = reserve(state.party, visitors),
    b = reserve(visitors, state.party);
  const tall = Math.max(a.height, b.height),
    open = 0.62 + Math.min(0.85, tall * 0.38) + tall * 0.57;
  const apart = Math.max(1.05, a.front + b.front + open);
  // Block a very small fighter nearer the audience so the scale contrast is readable
  // in perspective. This is staging in depth, not a different transform for the model.
  const contrast = Math.min(1, Math.max(0, (tall / Math.min(a.height, b.height) - 2) / 5)),
    az = -0.368 + (b.height < a.height ? 1.03 : -0.36) * contrast,
    ax = Math.sqrt(1 - az * az);
  const at = (d) => [ax * d, az * d],
    left = at(-apart / 2),
    right = at(apart / 2);
  const coach = (preferred, animal, fit) => {
    const [x, z] = preferred,
      side = x - animal[0],
      clearance = coachRadius(fit);
    if (Math.hypot(side, z - animal[1]) >= clearance) return preferred;
    // Remain on the open court rather than back into the far-wall set dressing.
    const zz = Math.max(
      -3.65,
      Math.min(z, animal[1] - Math.sqrt(Math.max(0, clearance * clearance - side * side))),
    );
    return [
      Math.sign(x) *
        Math.max(
          Math.abs(x),
          Math.sign(x) * animal[0] + Math.sqrt(Math.max(0, clearance ** 2 - (zz - animal[1]) ** 2)),
        ),
      zz,
    ];
  };
  return {
    a: left,
    b: right,
    red: coach(spots.red, left, a),
    trainer: coach(spots.trainer, right, b),
    reserve: { a, b },
    yaw: Math.atan2(ax, az),
    apart,
  };
}
export function shotCorners(plan, a, b, lift) {
  const out = [],
    ax = Math.sin(plan.yaw),
    az = Math.cos(plan.yaw);
  for (const [id, shape, sign] of [
    ['a', a, 1],
    ['b', b, -1],
  ]) {
    const [x, z] = plan[id],
      p = Math.max(0.028, shape.height * 0.045);
    // Standing height excludes hover distance; frame the *outline*, lifted wings included.
    for (const u of [-shape.side - p, shape.side + p])
      for (const v of [-shape.back - p, shape.front + p])
        for (const y of [-p, shape.height + 2 * p])
          out.push(
            new Vector3(x + sign * (az * u + ax * v), lift[id] + y, z + sign * (-ax * u + az * v)),
          );
  }
  return out;
}
/** Exact perspective fit of points inside an off-centre rectangle. Intersect the admissible
 * horizontal and vertical eye-position intervals: the command tray gets the lower screen.
 * Output eye/aim are stage-local, so field placement can check this very lens BEFORE entry. */
function solve(points, aspect, fov) {
  const portrait = aspect < 0.88,
    pitch = portrait ? 0.24 : 0.185,
    yaw = -0.115,
    n = new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ),
    u = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)),
    v = new Vector3().crossVectors(n, u),
    ty = Math.tan((fov * Math.PI) / 360),
    right = ty * aspect * 0.83,
    left = -right,
    top = ty * (portrait ? 0.62 : 0.74),
    bottom = -ty * (portrait ? 0.14 : 0.25);
  let xl = -Infinity,
    xh = Infinity,
    yl = -Infinity,
    yh = Infinity,
    zn = -Infinity;
  for (const p of points) {
    const x = p.dot(u),
      y = p.dot(v),
      z = p.dot(n);
    xl = Math.max(xl, x + right * z);
    xh = Math.min(xh, x + left * z);
    yl = Math.max(yl, y + top * z);
    yh = Math.min(yh, y + bottom * z);
    zn = Math.max(zn, z);
  }
  const d = Math.max((xl - xh) / (right - left), (yl - yh) / (top - bottom), zn + 1.05) + 0.06,
    x = (xl + xh - (right + left) * d) / 2,
    y = (yl + yh - (top + bottom) * d) / 2,
    eye = n.clone().multiplyScalar(d).addScaledVector(u, x).addScaledVector(v, y);
  return { eye, aim: eye.clone().addScaledVector(n, -Math.max(1, d)), fov };
}
export function duelShot(points, aspect) {
  const normal = aspect < 0.88 ? 50 : 39;
  let shot = solve(points, aspect, normal);
  // The halls have an open south side at z=10. Do not back out through the set:
  // use a wider lens first, retaining the same projected safe rectangle.
  if (shot.eye.z > 8.4) {
    let lo = normal,
      hi = 110;
    for (let i = 0; i < 8; i++) {
      const f = (lo + hi) / 2;
      if (solve(points, aspect, f).eye.z > 8.4) lo = f;
      else hi = f;
    }
    shot = solve(points, aspect, hi);
  }
  return shot;
}
