import { expect, test } from 'bun:test';
import * as T from 'three';
import { gymSet } from '../src/arena.js';
import { spots, lens } from '../src/stage.js';

// Every indoor fight the game can stage, and a few it cannot, which must still get a hall.
const bouts = [
  ['pewter', { room: 'gym-pewter', trainer: 'brock' }],
  ['cerulean', { room: 'gym-cerulean', trainer: 'misty' }],
  ['cerulean', { room: 'cerulean-cave', trainer: '' }],
  ['vermilion', { room: 'gym-vermilion', trainer: 'lt. surge' }],
  ['celadon', { room: 'gym-celadon', trainer: 'erika' }],
  ['fuchsia', { room: 'gym-fuchsia', trainer: 'koga' }],
  ['saffron', { room: 'gym-saffron', trainer: 'sabrina' }],
  ['cinnabar', { room: 'gym-cinnabar', trainer: 'blaine' }],
  ['viridian', { room: 'gym-viridian', trainer: 'giovanni' }],
  ['indigo', { room: 'league', trainer: 'lorelei' }],
  ['indigo', { room: 'league', trainer: 'bruno' }],
  ['indigo', { room: 'league', trainer: 'agatha' }],
  ['indigo', { room: 'league', trainer: 'lance' }],
  ['indigo', { room: 'league', trainer: 'champion blue' }],
  ['saffron', { room: 'silph', trainer: 'jessie & james' }],
  ['lavender', { room: 'tower', trainer: 'channeler' }],
  ['saffron', { room: 'fighting-dojo', trainer: 'black belt' }],
  ['viridian', { room: 'nowhere', trainer: '' }],
  ['indigo', null],
];
const floor = 0.058; // the top of a hall's floor, which the game sets on the ground

test('every indoor fight has a hall with a clear field', () => {
  const shapes = new Set();
  for (const [town, bout] of bouts) {
    const group = new T.Group(),
      name = `${town} ${bout ? bout.room + ' / ' + bout.trainer : '-'}`,
      glow = gymSet(group, town, bout);
    group.updateMatrixWorld(true);
    let triangles = 0,
      inField = 0;
    const v = new T.Vector3();
    group.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (![v.x, v.y, v.z].every(Number.isFinite)) throw new Error(`${name}: broken vertex`);
        // Nothing stands on the field, nothing tall stands close to it, and nothing stands
        // between the fighters and the camera in the south.
        const from = Math.hypot(v.x, v.z),
          raised = v.y > floor + 0.04;
        if (
          (from < 4.6 && raised) ||
          (from < 5 && v.y > 1.25) ||
          (v.z > -1 && Math.abs(v.x) < 6.2 && raised)
        )
          inField++;
      }
    });
    expect(inField, name).toBe(0);
    expect(triangles, name).toBeGreaterThan(5000);
    expect(triangles, name).toBeLessThan(60000);
    // What glows comes back apart from the hall, as one mesh or none.
    expect(glow === null || glow.isMesh, name).toBe(true);
    shapes.add(Math.round(triangles));
  }
  // Each gym, each League chamber and Silph have halls of their own.
  expect(shapes.size).toBeGreaterThanOrEqual(14);
});
test('everyone on the stage stands inside the clear field', () => {
  for (const [who, [x, z]] of Object.entries(spots))
    expect(Math.hypot(x, z), who).toBeLessThan(4.6);
  // The camera looks from the south, over ground the halls keep free.
  expect(lens[2]).toBeGreaterThan(0);
  expect(Math.abs(lens[0])).toBeLessThan(6.2);
});
