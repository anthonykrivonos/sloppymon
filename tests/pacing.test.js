import { expect, test } from 'bun:test';
import { createPacer } from '../src/pacing.js';

const feed = (pacer, fps, times) => {
  const changes = [];
  for (let i = 0; i < times; i++) {
    const next = pacer.sample(fps);
    if (next !== null) changes.push(+next.toFixed(4));
  }
  return changes;
};
test('a device that cannot keep up loses resolution in steps and stops at the floor', () => {
  const pacer = createPacer(1);
  expect(feed(pacer, 20, 2)).toEqual([]);
  expect(feed(pacer, 20, 1)).toEqual([0.85]);
  expect(feed(pacer, 20, 60)).toEqual([0.7225, 0.66]);
  expect(pacer.scale).toBe(0.66);
  const sharp = createPacer(1.65);
  feed(sharp, 12, 200);
  expect(sharp.scale).toBe(0.66);
});
test('a browser that rations frames never costs resolution', () => {
  const pacer = createPacer(1.65);
  // Covered window or locked screen: about one frame a second. Also broken measurements.
  for (const fps of [1, 0.4, 3, 7.9, 0, NaN, Infinity, -5, undefined])
    expect(feed(pacer, fps, 40)).toEqual([]);
  // Power saving modes cap at 30 frames a second; that is a steady picture, not a slow device.
  expect(feed(pacer, 29.7, 200)).toEqual([]);
  expect(feed(pacer, 30, 200)).toEqual([]);
  expect(pacer.scale).toBe(1.65);
  // Rationed samples in between also break up a run of slow ones.
  expect(feed(pacer, 20, 2)).toEqual([]);
  expect(feed(pacer, 1, 1)).toEqual([]);
  expect(feed(pacer, 20, 2)).toEqual([]);
  expect(pacer.scale).toBe(1.65);
});
test('a few bad seconds are forgiven after a long smooth stretch', () => {
  const pacer = createPacer(1);
  expect(feed(pacer, 15, 3)).toEqual([0.85]);
  expect(feed(pacer, 60, 11)).toEqual([]);
  expect(feed(pacer, 60, 1)).toEqual([1]);
  expect(pacer.scale).toBe(1);
  expect(feed(pacer, 75, 500)).toEqual([]);
  // A middling frame rate is neither punished nor rewarded.
  const steady = createPacer(1);
  feed(steady, 15, 3);
  expect(feed(steady, 40, 500)).toEqual([]);
  expect(steady.scale).toBe(0.85);
});
test('a scale that failed twice is not tried a third time', () => {
  const pacer = createPacer(1),
    changes = [];
  // Slow at full resolution, smooth one step down.
  for (let i = 0; i < 4000; i++) {
    const next = pacer.sample(pacer.scale > 0.9 ? 18 : 60);
    if (next !== null) changes.push(+next.toFixed(4));
  }
  expect(changes).toEqual([0.85, 1, 0.85]);
  expect(pacer.scale).toBe(0.85);
});
