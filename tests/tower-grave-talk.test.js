import { test, expect } from 'bun:test';
import { buildings } from '../src/atlas.js';
import { interiorFor } from '../src/interiors.js';
import { roomFree, roomSpeechClear } from '../src/roomwalk.js';
import { createGame } from '../src/core/game.js';
import { towerWalkEvent } from '../src/story/tower-step.js';

const floor = interiorFor(buildings.find(b => b.id === 'tower'), 3);
const trainer = floor.cast.find(c => c.id === 'tower:lower-center');

test('3F: the grave that blocks walking also blocks talking to the nearby Channeler', () => {
  const behind = { x: -1.35, z: -1.85 };
  expect(roomFree(floor, behind.x, behind.z)).toBe(true);
  expect(roomFree(floor, -1.35, -1.25)).toBe(false);
  expect(Math.hypot(behind.x - trainer.x, behind.z - trainer.z)).toBeLessThan(2.2);
  expect(roomSpeechClear(floor, behind, trainer)).toBe(false);
});

test('3F: the same trainer can be spoken to around the stone and still sees an open approach', () => {
  const side = { x: 0.35, z: -0.15 }, outside = { x: 0.35, z: 0.75 }, ahead = { x: -0.45, z: 0.75 };
  for (const p of [side, outside, ahead]) expect(roomFree(floor, p.x, p.z)).toBe(true);
  expect(Math.hypot(side.x - trainer.x, side.z - trainer.z)).toBeLessThan(2.2);
  expect(roomSpeechClear(floor, side, trainer)).toBe(true);
  expect(towerWalkEvent(createGame(), 3, outside, ahead, floor)?.id).toBe(trainer.id);
});
