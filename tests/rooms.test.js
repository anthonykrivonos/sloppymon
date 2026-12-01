import { expect, test } from 'bun:test';
import { interiorFor } from '../src/interiors.js';
import { buildings } from '../src/atlas.js';
import { roomFree, padAt } from '../src/roomwalk.js';

// Walks a room on a 10 cm grid from where the player comes in, by the game's own rule,
// stepping through its warp pads as the player would.
function walk(room, from = { x: 0, z: 3 }) {
  const step = 0.1,
    start = [Math.round(from.x / step), Math.round(from.z / step)],
    seen = new Set([start.join(',')]),
    queue = [start];
  let nearest = Infinity,
    mat = false;
  while (queue.length) {
    const [i, j] = queue.pop(),
      x = i * step,
      z = j * step;
    if (room.npc) nearest = Math.min(nearest, Math.hypot(x - room.npc.x, z - room.npc.z));
    if (Math.hypot(x, z - 4.74) < 0.3) mat = true;
    const pad = padAt(room, x, z);
    if (pad) {
      const to = [Math.round(pad.to.x / step), Math.round(pad.to.z / step)];
      if (!seen.has(to.join(','))) {
        seen.add(to.join(','));
        queue.push(to);
      }
    }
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
test('warp pads lead somewhere the player can stand', () => {
  const room = { npc: { x: 0, z: -3 }, warps: [{ x: 2, z: 1, to: { x: -2, z: 1 } }] };
  expect(padAt(room, 2.2, 1.1)).toBe(room.warps[0]);
  expect(padAt(room, 3, 1)).toBeNull();
  expect(padAt({ npc: room.npc }, 2, 1)).toBeNull();
  for (const [b, built] of rooms)
    for (const w of built.warps || []) {
      expect(roomFree(built, w.x, w.z), `${b.id} pad`).toBe(true);
      expect(roomFree(built, w.to.x, w.to.z), `${b.id} pad target`).toBe(true);
    }
});
test('every floor of a building can be reached, walked and left again', () => {
  for (const b of buildings) {
    const floors = new Map([[1, { room: interiorFor(b, 1), arrive: { x: 0, z: 3 } }]]),
      down = new Map(); // floor → the floors its stairs lead to
    for (const [n, { room, arrive }] of floors) {
      expect(roomFree(room, arrive.x, arrive.z), `${b.id} floor ${n} arrival`).toBe(true);
      // Only the ground floor has the doormat.
      if (n === 1) expect(room.exit, b.id).toEqual({ x: 0, z: 4.74 });
      else expect(room.exit ?? null, `${b.id} floor ${n}`).toBeNull();
      const stairs = (room.spots || []).filter((s) => s.action === 'floor');
      down.set(
        n,
        stairs.map((s) => s.floor),
      );
      for (const s of stairs) {
        expect(Number.isInteger(s.floor) && s.floor >= 1 && s.floor < 20, `${b.id} ${n}`).toBe(
          true,
        );
        expect(s.floor, `${b.id} floor ${n} stair`).not.toBe(n);
        if (!floors.has(s.floor))
          floors.set(s.floor, {
            room: interiorFor(b, s.floor),
            arrive: s.arrive || { x: 0, z: 3 },
          });
      }
      expect(floors.size, b.id).toBeLessThan(13);
    }
    // The person of the house stands on one of its floors, within reach of where the player
    // can walk, and each stair can be walked up to from where the player arrives.
    expect([...floors.values()].filter((f) => f.room.npc).length, `${b.id} person`).toBeGreaterThan(
      0,
    );
    for (const [n, { room, arrive }] of floors) {
      const { seen, nearest } = walk(room, arrive);
      if (room.npc) expect(nearest, `${b.id} floor ${n} person`).toBeLessThan(2);
      for (const s of (room.spots || []).filter((s) => s.action === 'floor'))
        expect(
          [...seen].some((key) => {
            const [i, j] = key.split(',').map(Number);
            return Math.hypot(i * 0.1 - s.x, j * 0.1 - s.z) < (s.reach || 1.6) - 0.2;
          }),
          `${b.id} floor ${n} stair to ${s.floor}`,
        ).toBe(true);
    }
    // From every floor some chain of stairs leads back to the door.
    for (const n of floors.keys()) {
      const seen = new Set([n]),
        queue = [n];
      while (queue.length)
        for (const next of down.get(queue.pop()) || [])
          if (!seen.has(next)) (seen.add(next), queue.push(next));
      expect(seen.has(1), `${b.id}: no way down from floor ${n}`).toBe(true);
    }
  }
});
