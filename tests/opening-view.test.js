// Oak's scene at the grass on a phone (src/opening.js, openingView). Found in play: held
// upright (390 x 844) Red and Oak stood at the very edges of the picture, cut by them; held
// sideways (844 x 390) the text window covered both from the chest down. Nothing is drawn in
// these tests: the scene's camera is built as the scene builds it and its actors are projected.
import { expect, test } from 'bun:test';
import * as T from 'three';
import { openingView } from '../src/opening.js';

const ground = 0; // the scene stands on nearly level ground; heights here are above it
/** Where a point of the scene lands on the screen: x and y from 0 to 1, y downward. */
function onScreen(aspect, height, [x, y, z]) {
  const view = openingView(aspect, height),
    cam = new T.PerspectiveCamera(view.fov, aspect, 0.09, 1000);
  if (view.lift) cam.setViewOffset(1000 * aspect, 1000, 0, 1000 * view.lift, 1000 * aspect, 1000);
  cam.updateProjectionMatrix();
  cam.position.set(-2.6, ground + view.rise, view.z);
  cam.lookAt(0.18, ground + 0.82, 73.7);
  cam.updateMatrixWorld();
  const p = new T.Vector3(x, y, z).project(cam);
  return [(p.x + 1) / 2, (1 - p.y) / 2];
}
// Where the scene puts its actors (src/opening.js, frame): Red, Oak in each cut, and the
// Pikachu from where it comes out of the grass to where the ball meets it.
const red = [-1.34, 74.66],
  oakTalking = [0.52, 75.75],
  oakThrowing = [0, 74.1],
  pikachuFar = [1.75, 72.1],
  pikachuNear = [1.35, 72.85];
const body = ([x, z], tall, half = 0.3) => [
  [x - half, 0, z],
  [x + half, 0, z],
  [x - half, tall, z],
  [x + half, tall, z],
];

test('a wide screen keeps the framing it had', () => {
  expect(openingView(1348 / 760, 760)).toEqual({ upright: false, fov: 39, rise: 1.72, z: 79, lift: 0 });
  expect(openingView(1920 / 1080, 1080).lift).toBe(0);
  // A page that cannot say how high it is (a test, a first frame) is not moved.
  expect(openingView(2.16, 0).lift).toBe(0);
});
test('held upright, nobody is cut by the sides of the picture', () => {
  for (const [w, h] of [[390, 844], [360, 740], [430, 932]]) {
    const all = [...body(red, 1.6), ...body(oakTalking, 1.8), ...body(oakThrowing, 1.8), ...body(pikachuFar, 0.4, 0.2), ...body(pikachuNear, 0.4, 0.2)];
    for (const point of all) {
      const [sx, sy] = onScreen(w / h, h, point);
      expect(sx, `${w}x${h} ${point}`).toBeGreaterThan(0.02);
      expect(sx, `${w}x${h} ${point}`).toBeLessThan(0.98);
      expect(sy, `${w}x${h} ${point}`).toBeGreaterThan(0.05);
    }
    // And they stand over the text window (the bottom fifth of an upright phone), not under it.
    for (const who of [red, oakTalking, oakThrowing]) expect(onScreen(w / h, h, [who[0], 1.0, who[1]])[1]).toBeLessThan(0.78);
  }
});
test('held sideways, the people are over the text window from the knee up', () => {
  for (const [w, h] of [[844, 390], [667, 375], [932, 430], [568, 320]]) {
    expect(openingView(w / h, h).lift).toBeGreaterThan(0);
    const windowTop = 1 - 150 / h; // the text window is about 145 px high at the bottom
    for (const [who, tall] of [[red, 1.6], [oakTalking, 1.8], [oakThrowing, 1.8]]) {
      const head = onScreen(w / h, h, [who[0], tall, who[1]])[1],
        knee = onScreen(w / h, h, [who[0], 0.5, who[1]])[1];
      expect(head, `${w}x${h}`).toBeGreaterThan(0.03); // not out of the top either
      expect(knee, `${w}x${h}`).toBeLessThan(Math.max(windowTop, 0.56) + 0.02);
    }
  }
});
