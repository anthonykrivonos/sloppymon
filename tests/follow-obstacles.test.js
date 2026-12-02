import { expect, test } from 'bun:test';
import { clearView, followClearance, terrainReach } from '../src/camera.js';
import { createFollowArm } from '../src/follow-arm.js';
const full = 6.25,
  at = { x: 0, y: 1.22, z: 0 };
test('a crest tangent does not switch from fully extended to a two-metre camera in one frame', () => {
  const hill = (x, z) => 2.1 - 1.05 * (z - 2.9) ** 2 + x,
    r = (x) => terrainReach({ ...at, x }, 0, 1, full, 1.85, hill);
  expect(terrainReach(at, 0, 1, full, 1.85, () => 0)).toBe(full);
  let prev = r(-2);
  for (let x = -1.99; x < 1; x += 0.01) {
    const next = r(x),
      hard = clearView({ ...at, x }, 0, 1, full, 1.85, (x, y, z) => hill(x, z) > y - 0.18);
    expect(Math.abs(next - prev)).toBeLessThan(0.13);
    expect(next).toBeLessThanOrEqual(hard + 1e-8);
    prev = next;
  }
});
test('a slow orbit beside a wall anticipates the corner without clipping or changing the orbit input', () => {
  const solid = (x, y, z, pad = 0.18) => Math.abs(x) < 3.43 + pad && z < -1.8 + pad && y < 7.4,
    range = followClearance(solid, { height: () => 0 }),
    arm = createFollowArm(solid, () => 0),
    player = { ...at };
  for (const hz of [20, 30, 60]) {
    const dt = 1 / hz;
    let prev = null;
    for (let i = 0; i <= hz * 2; i++) {
      const yaw = 0.3 + i * dt * 1.7,
        s = Math.sin(yaw),
        c = Math.cos(yaw),
        safe = range(at, s, c, full, 2.1),
        d = arm.track(at, player, yaw, full, 2.1, safe, dt, i === 0);
      expect(d).toBeLessThanOrEqual(safe.wall);
      expect(solid(s * d, at.y + (2.1 * d) / full, c * d, 0)).toBe(false);
      if (prev !== null) expect(Math.abs(d - prev)).toBeLessThan(16 * dt);
      prev = d;
    }
  }
});
test('an advisory approach cannot retract the camera through a wall behind the player, and a location reset cannot inherit velocity', () => {
  const solid = (x, y, z, pad = 0.18) => z < -pad && y < 8,
    range = followClearance(solid, { height: () => 0 }),
    arm = createFollowArm(solid, () => 0);
  let a = { x: 0, y: 1.22, z: 1.65 },
    p = { ...a };
  for (let i = 0; i < 28; i++) {
    p.z = Math.max(0.4, 1.65 - (i * 7) / 30);
    a.z += (p.z - a.z) * (1 - Math.exp(-8 / 30));
    const d = arm.track(a, p, 0, full, 2.3, range(a, 0, 1, full, 2.3), 1 / 30, i === 0);
    expect(d).toBe(full);
  }
  a = { x: 32, y: 4, z: 21 };
  expect(arm.track(a, a, Math.PI, full, 2.3, range(a, 0, -1, full, 2.3), 0.075, true)).toBe(full);
});
