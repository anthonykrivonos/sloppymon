import { expect, test } from 'bun:test';
import { createFollowYaw } from '../src/follow-yaw.js';

const ROPE = 5.3;
// Camera-relative walking, as the game does it: ax is screen right, az is toward the camera.
function walk(cam, p, yaw, ax, az, speed, dt) {
  p.x += (Math.cos(yaw) * ax + Math.sin(yaw) * az) * speed * dt;
  p.z += (-Math.sin(yaw) * ax + Math.cos(yaw) * az) * speed * dt;
  return cam.step(yaw, p.x, p.z, ROPE, dt);
}

test('running straight away from or toward the camera never touches the heading, at any frame rate', () => {
  for (const start of [0, 0.7311, -2.4, 3.1])
    for (const az of [-1, 1])
      for (const base of [1 / 20, 1 / 60, 1 / 120]) {
        const cam = createFollowYaw(),
          p = { x: 31.7, z: -8.2 };
        let yaw = cam.step(start, p.x, p.z, ROPE, 0, false, true);
        for (let i = 0; i < 240; i++)
          yaw = walk(cam, p, yaw, 0, az, 7, base * (i % 2 ? 0.78 : 1.22));
        expect(yaw).toBe(start);
      }
});

test('a sideways run swings the camera round smoothly: eased in, bounded, and eased out', () => {
  for (const side of [1, -1]) {
    const cam = createFollowYaw(),
      p = { x: 0, z: 0 },
      dt = 1 / 60;
    let yaw = cam.step(0, 0, 0, ROPE, 0, false, true),
      prevRate = 0,
      biggestJump = 0;
    for (let i = 0; i < 180; i++) {
      const next = walk(cam, p, yaw, side, 0, 4.4, dt),
        r = (next - yaw) / dt;
      biggestJump = Math.max(biggestJump, Math.abs(r - prevRate));
      expect(Math.abs(r)).toBeLessThanOrEqual(1.5 + 1e-9);
      prevRate = r;
      yaw = next;
    }
    // Moving screen-right turns the view the same way as dragging toward it would.
    expect(Math.sign(yaw)).toBe(-side);
    expect(Math.abs(prevRate)).toBeGreaterThan(0.5);
    expect(Math.abs(prevRate)).toBeLessThan(4.4 / ROPE);
    expect(biggestJump).toBeLessThan(0.08); // rad/s between frames: no visible kick
    // Stop: the turn dies away instead of halting on one frame, then rests exactly.
    const after = walk(cam, p, yaw, 0, 0, 0, dt);
    expect(Math.abs(after - yaw)).toBeGreaterThan(0);
    yaw = after;
    for (let i = 0; i < 240; i++) yaw = walk(cam, p, yaw, 0, 0, 0, dt);
    expect(walk(cam, p, yaw, 0, 0, 0, dt)).toBe(yaw);
    expect(cam.rate).toBe(0);
  }
});

test('the player panning always wins: a held gesture, keys or a stick stop the automatic turn', () => {
  const cam = createFollowYaw(),
    p = { x: 0, z: 0 },
    dt = 1 / 60;
  let yaw = cam.step(0, 0, 0, ROPE, 0, false, true);
  for (let i = 0; i < 60; i++) yaw = walk(cam, p, yaw, 1, 0, 7, dt);
  expect(yaw).not.toBe(0);
  // A finger held still on the screen while running sideways.
  for (let i = 0; i < 90; i++) {
    p.x += 7 * dt;
    expect(cam.step(yaw, p.x, p.z, ROPE, dt, true)).toBe(yaw);
  }
  // Keys or a gamepad write the heading themselves; every frame of it is left alone.
  for (let i = 0; i < 90; i++) {
    yaw += 1.9 * dt;
    p.x += 7 * dt;
    expect(cam.step(yaw, p.x, p.z, ROPE, dt)).toBe(yaw);
  }
  // Letting go does not snap back or fight the chosen view: nothing for a moment…
  const chosen = yaw;
  for (let i = 0; i < 36; i++) yaw = walk(cam, p, yaw, 1, 0, 7, dt);
  expect(yaw).toBe(chosen);
  // …and a player who stands still keeps that view for good.
  const idle = createFollowYaw();
  let held = idle.step(1.1, 4, 4, ROPE, 0, false, true);
  held = idle.step(2.2, 4, 4, ROPE, dt);
  for (let i = 0; i < 600; i++) held = idle.step(held, 4, 4, ROPE, dt);
  expect(held).toBe(2.2);
  // Then the turn eases back in from rest.
  let first = 0;
  for (let i = 0; i < 120; i++) {
    const next = walk(cam, p, yaw, 1, 0, 7, dt);
    if (!first && next !== yaw) first = Math.abs(next - yaw) / dt;
    yaw = next;
  }
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(0.15);
  expect(yaw).toBeLessThan(chosen);
});

test('doors, warps and the first frame are not treated as a step to the side', () => {
  const cam = createFollowYaw(),
    dt = 1 / 60;
  let yaw = cam.step(0.4, 0, 0, ROPE, dt);
  expect(yaw).toBe(0.4);
  yaw = cam.step(yaw, 60, -40, ROPE, dt);
  expect(yaw).toBe(0.4);
  yaw = cam.step(yaw, 61, -40, ROPE, dt, false, true);
  expect(yaw).toBe(0.4);
  expect(cam.step(yaw, 61, -40, ROPE, 0)).toBe(0.4);
});
