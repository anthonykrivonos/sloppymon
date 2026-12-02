import { test, expect } from 'bun:test';
import * as T from 'three';
import { makePerson, animateActor } from '../src/art/actors.js';
import { SURF } from '../src/render/surfaces.js';
const baseMeshes = (actor) => {
  const out = [];
  actor.traverse((m) => {
    if (m.isMesh && !m.userData.actorCoat) out.push(m);
  });
  return out;
};

test('Red, including player aliases, uses the sculpt; other roles do not inherit his identity', () => {
  for (const name of ['red', 'player', 'ash'])
    expect(makePerson(name).getObjectByName('head paint').userData.portrait).toBe('red');
  for (const name of ['blue', 'brock', 'oak', 'nurse', 'mom'])
    expect(makePerson(name).getObjectByName('head paint').userData.portrait).toBeUndefined();
  const a = makePerson('red'),
    b = makePerson('red'),
    f = a.getObjectByName('head paint'),
    g = b.getObjectByName('head paint');
  expect(f.geometry).toBe(g.geometry);
  expect(f.material).toBe(g.material);
  expect(f.morphTargetInfluences).not.toBe(g.morphTargetInfluences);
});
test('in all three distance meshes, closing both lids physically covers the corneas', () => {
  for (const detail of [1, 0.6, 0.35]) {
    const a = makePerson('red', { detail }),
      m = a.getObjectByName('head paint'),
      sf = m.geometry.attributes.surf;
    a.updateMatrixWorld(true);
    for (const side of [-1, 1]) {
      const origin = new T.Vector3(side * 0.0386, -0.0002, 0.25).applyMatrix4(m.matrixWorld),
        dir = new T.Vector3(0, 0, -1).transformDirection(m.matrixWorld),
        ray = new T.Raycaster(origin, dir);
      for (const [v, kind] of [
        [0, SURF.eye],
        [1, SURF.skin],
      ]) {
        m.morphTargetInfluences[m.morphTargetDictionary.blink] = v;
        const hit = ray.intersectObject(m, false)[0];
        expect(hit).toBeDefined();
        expect(sf.getX(hit.face.a)).toBe(kind);
      }
    }
    const buf = m.geometry;
    for (const attr of [
      buf.attributes.normal,
      buf.attributes.uv,
      ...buf.morphAttributes.position,
      ...buf.morphAttributes.normal,
    ]) {
      expect(attr.count).toBe(buf.attributes.position.count);
      expect(attr.array.every(Number.isFinite)).toBe(true);
    }
  }
});
test('Red’s jeans follow the actual knee in a run; dialogue and gaze deform the head independently', () => {
  const a = makePerson('red'),
    f = a.getObjectByName('head paint');
  a.userData.phase = 0.2;
  let bend = 0,
    talk = 0;
  animateActor(a, 0, 0, 'idle');
  for (let k = 0; k < 30; k++) {
    animateActor(a, 1 + 0.03 * k, 2, 'idle');
    for (const side of ['L', 'R']) {
      const j = a.getObjectByName('shin' + side),
        l = a.getObjectByName('leg' + side).getObjectByName('Red · continuous denim');
      expect(l.morphTargetInfluences[0]).toBeCloseTo(Math.sin(j.rotation.x), 6);
      expect(l.morphTargetInfluences[1]).toBeCloseTo(1 - Math.cos(j.rotation.x), 6);
      bend = Math.max(bend, j.rotation.x);
    }
  }
  const glance = f.morphTargetInfluences[f.morphTargetDictionary.glance];
  for (let k = 0; k < 30; k++) {
    animateActor(a, 4 + k * 0.05, 0, 'talk');
    talk = Math.max(talk, f.morphTargetInfluences[f.morphTargetDictionary.speech]);
  }
  expect(bend).toBeGreaterThan(0.8);
  expect(talk).toBeGreaterThan(0.3);
  expect(
    Math.abs(f.morphTargetInfluences[f.morphTargetDictionary.glance] - glance),
  ).toBeGreaterThan(0.01);
});
test('Red fits the trainer triangle budget and distance meshes actually cost less', () => {
  const tri = (d) =>
      baseMeshes(makePerson('red', { detail: d })).reduce(
        (s, m) => s + m.geometry.index.count / 3,
        0,
      ),
    f = tri(1);
  expect(f).toBeLessThanOrEqual(50000);
  expect(tri(0.6)).toBeLessThan(f * 0.5);
  expect(tri(0.35)).toBeLessThan(f * 0.25);
});
