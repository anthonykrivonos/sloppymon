import { expect, test } from 'bun:test';
import { interiorFor } from '../src/interiors.js';
import { buildings } from '../src/atlas.js';
import * as walk from '../src/roomwalk.js';

const heard = walk.roomSpeechClear;
const room = (id) =>
  interiorFor(
    buildings.find((b) => b.id === id),
    1,
  );

test('Saffron: the entrance-side floor is within earshot but the closed wall prevents a challenge', () => {
  const r = room('gym-saffron'),
    from = { x: 0.9, z: 2.16 };
  expect(walk.roomFree(r, from.x, from.z)).toBe(true);
  expect(walk.padAt(r, from.x, from.z)).toBeNull();
  expect(Math.hypot(from.x - r.npc.x, from.z - r.npc.z)).toBeLessThan(2.6);
  expect(heard(r, from, r.npc)).toBe(false);
  const landing = { x: -1.55, z: 0.8 };
  expect(walk.roomFree(r, landing.x, landing.z)).toBe(true);
  expect(heard(r, landing, r.npc)).toBe(true);
});

test('speech is allowed at a regular counter and between partners in the same chamber', () => {
  for (const id of ['center-viridian', 'mart-viridian']) {
    const r = room(id),
      customer = { x: r.npc.x, z: r.npc.z + 1.8 };
    expect(heard(r, customer, r.npc)).toBe(true);
  }
  const partition = { x: 0, z: 0, w: 2, d: 0.3, blocksTalk: true };
  expect(heard({ solids: [partition] }, { x: 1.6, z: -1 }, { x: 1.8, z: 1 })).toBe(true);
  expect(heard({ solids: [partition] }, { x: 0, z: -1 }, { x: 0, z: 1 })).toBe(false);
  expect(
    heard({ solids: [{ ...partition, blocksTalk: false }] }, { x: 0, z: -1 }, { x: 0, z: 1 }),
  ).toBe(true);
});
