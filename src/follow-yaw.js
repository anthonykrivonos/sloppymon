// The field camera trails Red like a kite on a line: it holds its place and turns to keep him in
// view, so a step to the side swings the lens round and a step straight away or straight back
// does not turn it at all. The turn rate is eased in and out, never set outright.
// A hand on the camera always wins: while the player pans, and for a moment after, nothing here
// moves the lens, and afterwards it carries on from wherever the player left it.
const GAIN = 0.8, // 1 pivots on the spot; a little less lets a sideways run cover ground
  LIMIT = 1.5, // rad/s
  EASE = 5.5, // 1/s
  GRACE = 0.7, // seconds without help after the player lets go
  STILL = 1e-7; // rad; rounding in a dead-straight run must leave the heading bit-identical
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function createFollowYaw() {
  let px,
    pz,
    left,
    rate = 0,
    grace = 0;
  return {
    get rate() {
      return rate;
    },
    /**
     * `yaw` is the current heading, `x, z` the player's place, `rope` the level distance from
     * player to camera. `held` is true while a pan gesture is down. Returns the heading to use.
     */
    step(yaw, x, z, rope, dt, held = false, reset = false) {
      const dx = x - px,
        dz = z - pz,
        fresh = reset || px === undefined,
        // Keys, a gamepad stick and a drag all write the heading between frames.
        panned = held || (left !== undefined && yaw !== left);
      px = x;
      pz = z;
      left = yaw;
      if (fresh || !(dt > 0) || !(rope > 0.5)) {
        rate = 0;
        return yaw;
      }
      if (panned) {
        rate = 0;
        grace = GRACE;
        return yaw;
      }
      if (grace > 0) {
        grace = Math.max(0, grace - dt);
        return yaw;
      }
      let want = 0;
      // A door, a warp or a blackout is not a step to the side.
      if (Math.hypot(dx, dz) <= Math.max(0.6, 16 * dt)) {
        const sx = Math.sin(yaw) * rope - dx,
          sz = Math.cos(yaw) * rope - dz,
          swing = wrap(Math.atan2(sx, sz) - yaw);
        if (Math.abs(swing) > STILL) want = Math.max(-LIMIT, Math.min(LIMIT, (swing / dt) * GAIN));
      }
      rate += (want - rate) * (1 - Math.exp(-EASE * dt));
      if (want === 0 && Math.abs(rate) < 1e-3) rate = 0;
      if (rate === 0) return yaw;
      return (left = yaw + rate * dt);
    },
  };
}
