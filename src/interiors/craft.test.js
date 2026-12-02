import { expect, test } from 'bun:test';
import * as T from 'three';
import { Room } from './kit.js';
import { dye } from './shell.js';
import { pierced, ellipse } from './sculpt.js';
import { contactPaint } from './contact.js';
import { fireVolume } from './plume.js';
import { gymSet } from '../arena.js';

test('an orbital opening is negative space through the specimen, including its bevel', () => {
  const r = new Room();
  pierced(
    r,
    dye('fossil', '#a98c70'),
    0,
    0,
    0,
    [
      [-1, -0.7],
      [1, -0.7],
      [1, 0.7],
      [-1, 0.7],
    ],
    [ellipse(0, 0, 0.29, 0.27, 22)],
    { ry: 0, depth: 0.05, edge: 0.009 },
  );
  const m = r.build();
  m.updateMatrixWorld(true);
  const cast = (x) =>
    new T.Raycaster(new T.Vector3(x, 0, 1), new T.Vector3(0, 0, -1)).intersectObject(m, false);
  expect(cast(0)).toHaveLength(0);
  expect(cast(0.64).length).toBeGreaterThan(0);
});
test('contact is baked under the actual timber, not painted onto an absent floor', () => {
  const r = new Room();
  r.rect('#999999', 0, 0, 3.1, 3.1, 0.04);
  r.box('#777777', 0, 0.31, 0, 1.4, 0.11, 1.4);
  const area = { hw: 2, north: -2, south: 2, h: 3 },
    l = r.layer('matte');
  expect(contactPaint(l, { ...area, open: true })).toBeNull();
  const { boards } = contactPaint(l, area),
    floor = boards[0];
  const at = (x, z) =>
    floor.shade[
      Math.floor(((z + 2) * floor.h) / 4) * floor.w + Math.floor(((x + 2) * floor.w) / 4)
    ] / floor.weight;
  expect(at(0, 0)).toBeGreaterThan(0.42);
  expect(at(1.8, 1.8)).toBe(0);
  expect(at(1.32, 1.3)).toBeLessThan(0.09);
});
test('an animated gas batch preserves local anchors, backfills older fixtures and also works after the hall handoff', () => {
  const r = new Room();
  r.panel([1, 1, 1], 0, 1, 1, 1, 0, { m: 'glow:flame' });
  r.at(1, 2, -3, Math.PI / 2, () => fireVolume(r, 0, 0.5, 1, 0.12, 0.65, 2), 2);
  r.panel([1, 1, 1], 1, 1, 1, 1, 0, { m: 'glow:flame' });
  const g = r.build().getObjectByName('room:glow:flame').geometry,
    { plumeOrigin: o, plumeUV: u, position: p } = g.attributes;
  expect(o.count).toBe(p.count);
  expect(u.count).toBe(p.count);
  expect(u.getZ(0)).toBe(0);
  expect(u.getZ(u.count - 1)).toBe(0);
  expect([o.getX(4), o.getY(4), o.getZ(4)]).toEqual([3, 3, -3]);
  expect(o.getW(4)).toBeCloseTo(1.3);
  expect(u.getW(4)).toBeCloseTo(0.24);
  const group = new T.Group(),
    lights = gymSet(group, 'cinnabar', { room: 'gym-cinnabar', trainer: 'blaine' });
  expect(lights.geometry.attributes.plumeUV.count).toBe(lights.geometry.attributes.position.count);
  group.traverse((m) => {
    if (m.isMesh) expect(m.geometry.attributes.plumeUV).toBeUndefined();
  });
});
