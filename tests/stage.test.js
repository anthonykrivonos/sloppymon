import { expect, test } from 'bun:test';
import { spots, stageAt, chooseStage } from '../src/stage.js';

const heading = ([ax, az], [bx, bz]) => Math.atan2(bx - ax, bz - az),
  turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

test('an outdoor fight is set down around the player, not the player moved to it', () => {
  for (const [x, z, yaw] of [
    [0, 0, 0],
    [12.5, -40, 1.1],
    [-90, 61, -2.7],
  ]) {
    const stage = stageAt(x, z, yaw),
      [rx, rz] = stage.at(spots.red);
    expect(rx).toBeCloseTo(x, 9);
    expect(rz).toBeCloseTo(z, 9);
    // The stage keeps its shape: everyone is as far from Red as on the plan.
    for (const who of ['a', 'b', 'trainer']) {
      const [px, pz] = stage.at(spots[who]);
      expect(Math.hypot(px - x, pz - z)).toBeCloseTo(
        Math.hypot(spots[who][0] - spots.red[0], spots[who][1] - spots.red[1]),
        9,
      );
    }
  }
});
test('the opponent appears where it was met when the ground there is free', () => {
  for (const want of [0, 0.9, Math.PI / 2, -2.2, Math.PI]) {
    const stage = chooseStage(5, 7, want, () => 6, 6);
    expect(turn(heading([5, 7], stage.at(spots.b)), want)).toBeLessThan(1e-9);
    expect(stage.score).toBe(6);
  }
});
test('the stage turns away from an obstacle, as little as it can', () => {
  // A wall stands across the first choice and the first turn to one side.
  const wall = (stage) => {
    const [bx, bz] = stage.at(spots.b),
      at = heading([0, 0], [bx, bz]);
    return turn(at, 0) < 0.3 || turn(at, Math.PI / 9) < 0.3 ? 5 : 6;
  };
  // Straight ahead and the first turn (20° one way) are walled; the next try is 20° the other way.
  const stage = chooseStage(0, 0, 0, wall, 6);
  expect(stage.score).toBe(6);
  expect(turn(heading([0, 0], stage.at(spots.b)), -Math.PI / 9)).toBeLessThan(1e-9);
  // Hemmed in on every side, it keeps the best it found rather than none.
  let calls = 0;
  const boxed = chooseStage(0, 0, 0, () => (calls++ === 4 ? 4 : 3), 6);
  expect(calls).toBe(18);
  expect(boxed.score).toBe(4);
});
