import { expect, test } from 'bun:test';
import { interiorFor } from '../src/interiors.js';
import { buildings } from '../src/atlas.js';
import { roomFree } from '../src/roomwalk.js';

// Walks a room on a 10 cm grid from where the player comes in, by the game's own rule.
function walk(room) {
  const step = 0.1,
    seen = new Set(['0,30']),
    queue = [[0, 30]];
  let nearest = Infinity,
    mat = false;
  while (queue.length) {
    const [i, j] = queue.pop(),
      x = i * step,
      z = j * step;
    nearest = Math.min(nearest, Math.hypot(x - room.npc.x, z - room.npc.z));
    if (Math.hypot(x, z - 4.74) < 0.3) mat = true;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const key = `${i + di},${j + dj}`;
      if (!seen.has(key) && roomFree(room, (i + di) * step, (j + dj) * step)) {
        seen.add(key);
        queue.push([i + di, j + dj]);
      }
    }
  }
  return { nearest, mat, floor: seen.size * step * step, seen };
}
const rooms = buildings.map((b) => [b, interiorFor(b)]);

test('every building has its own room, and the player can cross it', () => {
  expect(rooms.length).toBe(buildings.length);
  for (const [b, room] of rooms) {
    // The contract with the game.
    expect(room.exit, b.id).toEqual({ x: 0, z: 4.74 });
    expect(room.bounds, b.id).toBeDefined();
    expect(Array.isArray(room.solids), b.id).toBe(true);
    expect(room.label, b.id).toBe(b.label);
    // The player comes in at (0, 3), can leave by the mat and can walk up to the person inside.
    expect(roomFree(room, 0, 3), `${b.id} entry`).toBe(true);
    const { nearest, mat, floor } = walk(room);
    expect(mat, `${b.id} mat`).toBe(true);
    expect(nearest, `${b.id} person`).toBeLessThan(2);
    expect(floor, `${b.id} floor`).toBeGreaterThan(20);
    // Anyone else in the room can be reached, and so can everything in it that can be used.
    const { seen } = walk(room),
      reachable = (x, z, within) =>
        [...seen].some((key) => {
          const [i, j] = key.split(',').map(Number);
          return Math.hypot(i * 0.1 - x, j * 0.1 - z) < within;
        });
    for (const c of room.cast || []) {
      expect(c.species || c.role, `${b.id} cast`).toBeTruthy();
      expect(c.name && c.text, `${b.id} cast ${c.name}`).toBeTruthy();
      expect(reachable(c.x, c.z, 2), `${b.id} cast ${c.name}`).toBe(true);
    }
    for (const s of room.spots || []) {
      expect(s.prompt, `${b.id} spot`).toBeTruthy();
      expect(s.action === 'storage' || !!s.text, `${b.id} spot ${s.prompt}`).toBe(true);
      expect(reachable(s.x, s.z, (s.reach || 1.6) - 0.2), `${b.id} spot ${s.prompt}`).toBe(true);
    }
  }
});
test('rooms are sound geometry at a cost the game can draw', () => {
  const designs = new Set();
  for (const [b, room] of rooms) {
    let triangles = 0,
      draws = 0;
    room.obj.traverse((o) => {
      if (!o.isMesh) return;
      draws++;
      const g = o.geometry,
        p = g.attributes.position.array;
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      for (let i = 0; i < p.length; i++)
        if (!Number.isFinite(p[i])) throw new Error(`${b.id} has a broken vertex`);
    });
    expect(triangles, b.id).toBeGreaterThan(3000);
    expect(triangles, b.id).toBeLessThan(45000);
    expect(draws, b.id).toBeLessThan(16);
    designs.add(`${Math.round(triangles)}/${draws}`);
  }
  // The Centers share a room and so do the Marts; everything else is its own design.
  expect(designs.size).toBeGreaterThanOrEqual(20);
});
