import { clearView } from './camera.js';
// All lengths are relative to the smoothed field target. Predicted contact is advisory;
// an actual wall always wins, including the first picture after a door or a teleport.
export function createFollowArm(wall, ground) {
  let arm = 0,
    hold = 0,
    lift = 0,
    tx,
    tz,
    px,
    pz,
    heading;
  const scratch = {},
    motion = { ground, turn: 0, px: 0, pz: 0, arm: 0, dt: 0, closing: 0 };
  function step(full, safe, forecast, dt, reset = false, closing = 0) {
    const goal = Math.min(full, safe, forecast);
    if (reset || !arm) {
      arm = goal;
      hold = 0;
    }
    if (dt > 0) {
      if (goal < arm - 0.0001) {
        // Bound a speculative retreat unless the measured time to contact requires more.
        arm -= Math.min(
          (arm - goal) * (1 - Math.exp(-22 * dt)),
          Math.max(2.15 * full, closing) * dt,
        );
        if (goal < full - 0.06) hold = 0.18;
      } else if (hold > 0) hold = Math.max(0, hold - dt);
      else arm += Math.min((goal - arm) * (1 - Math.exp(-4.8 * dt)), 1.2 * full * dt);
    }
    return (arm = Math.max(0.1, Math.min(arm, safe, full)));
  }
  return {
    step,
    track(at, player, yaw, full, rise, clearance, dt, reset) {
      let ahead = full;
      motion.closing = 0;
      if (!reset && heading !== undefined && dt > 0) {
        const da = yaw - heading;
        motion.turn = Math.max(-4, Math.min(4, Math.atan2(Math.sin(da), Math.cos(da)) / dt));
        motion.px = (player.x - px) / dt;
        motion.pz = (player.z - pz) / dt;
        motion.arm = arm;
        motion.dt = dt;
        ahead = forecastWall(
          at,
          (at.x - tx) / dt,
          (at.z - tz) / dt,
          Math.sin(yaw),
          Math.cos(yaw),
          full,
          rise,
          wall,
          scratch,
          motion,
        );
      }
      tx = at.x;
      tz = at.z;
      px = player.x;
      pz = player.z;
      heading = yaw;
      return step(
        full,
        clearance.free,
        Math.min(clearance.shoulder, ahead),
        dt,
        reset,
        motion.closing,
      );
    },
    floor(base, ground, dt, reset = false) {
      const needed = Math.max(0, ground - base);
      lift = reset ? needed : Math.max(needed, lift * Math.exp(-7 * Math.max(0, dt)));
      return base + lift;
    },
  };
}
// Sweep the advancing AND turning ray. Estimate the future damped target from its current
// velocity and Red's velocity, following the real grade. No scene meshes or extra draws.
export function forecastWall(at, vx, vz, sx, sz, full, rise, solid, scratch, motion) {
  const px = motion?.px ?? vx,
    pz = motion?.pz ?? vz,
    turn = motion?.turn ?? 0,
    travel = Math.max(Math.hypot(vx, vz), Math.hypot(px, pz)),
    rate = travel + Math.abs(turn) * full;
  if (rate < 0.5) return full;
  const land = travel > 0 && motion?.ground,
    level = land ? land(at.x, at.z) : 0,
    lead = 0.52,
    n = Math.min(15, Math.max(4, Math.ceil((rate * lead) / 0.33)));
  let reach = full;
  for (let i = 1; i <= n; i++) {
    const t = (lead * i) / n,
      f = Math.max(0, (t - 0.07) / (lead - 0.07)),
      mix = f * f * (3 - 2 * f);
    if (mix * full >= reach) break;
    const residual = (1 - Math.exp(-8 * t)) / 8;
    scratch.x = at.x + px * t + (vx - px) * residual;
    scratch.z = at.z + pz * t + (vz - pz) * residual;
    scratch.y = land ? at.y + land(scratch.x, scratch.z) - level : at.y;
    // Do not move the view in anticipation of a player walking through an impassable wall.
    if (solid(scratch.x, scratch.y, scratch.z)) break;
    const c = Math.cos(turn * t),
      s = Math.sin(turn * t),
      stop = clearView(scratch, sx * c + sz * s, sz * c - sx * s, full, rise, solid);
    if (motion) motion.closing = Math.max(motion.closing, (motion.arm - stop) / (t + motion.dt));
    reach = Math.min(reach, stop + (full - stop) * mix);
  }
  return reach;
}
