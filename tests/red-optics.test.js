import { test, expect } from 'bun:test';
import { Matrix4, Ray, Raycaster, Vector3 } from 'three';
import { makePerson, animateActor } from '../src/art/actors.js';
import { SURF } from '../src/render/surfaces.js';
import { ballHand } from '../src/trainer-acting.js';
const levels = [1, 0.6, 0.35];
const headOf = (a) => a.getObjectByName('head paint');

test('the clear cornea projects in front of the iris plane; blink changes the skin normals, not the eyeball colour', () => {
  for (const detail of levels) {
    const m = headOf(makePerson('red', { detail })),
      g = m.geometry,
      a = g.attributes,
      b = m.morphTargetDictionary.blink,
      bn = g.morphAttributes.normal[b],
      bp = g.morphAttributes.position[b];
    let cornea = 0,
      tear = 0,
      movingWet = 0,
      bendingSkin = 0;
    for (let i = 0; i < a.position.count; i++) {
      const k = a.surf.getX(i),
        optic = a.redLens,
        w = optic.getW(i);
      if (k === SURF.eye && Math.hypot(optic.getX(i), optic.getY(i)) < 0.7)
        cornea = Math.max(cornea, optic.getZ(i));
      if (k === SURF.skin && w > 1.5) tear++;
      if (
        k === SURF.skin &&
        bp.getY(i) < -0.001 &&
        Math.hypot(bn.getX(i), bn.getY(i), bn.getZ(i)) > 0.05
      )
        bendingSkin++;
      if (
        k === SURF.skin &&
        g.morphAttributes.position[m.morphTargetDictionary.focusUp].getY(i) > 0.0001
      )
        movingWet++;
    }
    expect(cornea).toBeGreaterThan(0.24);
    expect(tear).toBeGreaterThan(12);
    expect(bendingSkin).toBeGreaterThan(8);
    expect(movingWet).toBeGreaterThan(4);
  }
});
test('both canthi and the central pupil disappear behind actual skin from front and oblique views at every portrait LOD', () => {
  for (const detail of levels) {
    const red = makePerson('red', { detail }),
      m = headOf(red),
      sf = m.geometry.attributes.surf,
      d = m.morphTargetDictionary,
      b = m.morphTargetInfluences;
    red.updateMatrixWorld(true);
    const rays = [];
    for (const side of [-1, 1])
      for (const angle of [-0.72, 0, 0.92])
        for (const x of [0.281, 0.326, 0.391, 0.437, 0.479, 0.5, 0.52])
          for (const y of [-0.045, -0.024, 0.001]) {
            const axis = new Vector3(-Math.sin(angle), 0, -Math.cos(angle)),
              o = new Vector3(side * x * 0.10485, y * 0.131645, 0.099).addScaledVector(axis, -0.22);
            const r = new Raycaster(
              o.applyMatrix4(m.matrixWorld),
              axis.transformDirection(m.matrixWorld),
            );
            const hit = r.intersectObject(m, false)[0];
            if (hit && sf.getX(hit.face.a) === SURF.eye) rays.push(r);
          }
    expect(rays.length).toBeGreaterThan(45);
    b[d.blink] = 1;
    b[d.blinkArc] = 0;
    for (const ray of rays) {
      const hit = ray.intersectObject(m, false)[0];
      expect(hit && sf.getX(hit.face.a)).toBe(SURF.skin);
    }
  }
});
test('the short crop, tapered packets and dark decoding fallback share one compact cutout draw', () => {
  for (const detail of levels) {
    const r = makePerson('red', { detail }),
      m = r.getObjectByName('Red · cropped groom'),
      g = m.geometry,
      a = g.attributes;
    expect(m.material.transparent).toBe(false);
    expect(m.material.depthWrite).toBe(true);
    expect(m.material.map).toBeDefined();
    expect(new Set(g.index.array).size).toBe(a.position.count);
    expect(a.uv.count).toBe(a.position.count);
    let paper = 0,
      fade = 0;
    const n = new Vector3(),
      f = new Vector3();
    for (let i = 0; i < a.position.count; i++) {
      if (a.uv.getX(i) > 0.8) paper++;
      if (a.color.getW(i) < 0.4) fade++;
      if (i % 19 === 0) {
        n.fromBufferAttribute(a.normal, i);
        f.fromBufferAttribute(a.flow, i);
        expect(n.length()).toBeCloseTo(1, 4);
        expect(f.length()).toBeCloseTo(1, 4);
        expect(Math.abs(n.dot(f))).toBeLessThan(0.001);
      }
    }
    expect(paper).toBeGreaterThan(100);
    expect(fade).toBeGreaterThan(0);
  }
});
// Inside the sleeve if both transverse rays meet its inner/outer tube. Test actual cloth,
// not just its bounding box, against the proximal skin vertices throughout the throw.
function sleeveContains(m, p) {
  const g = m.geometry,
    a = g.attributes.position,
    ix = g.index.array,
    r = new Ray(),
    dir = new Vector3(),
    v0 = new Vector3(),
    v1 = new Vector3(),
    v2 = new Vector3(),
    hit = new Vector3();
  for (const sign of [-1, 1]) {
    r.set(p, dir.set(0, 0, sign));
    let met = false;
    for (let j = 0; j < ix.length; j += 3) {
      if (
        r.intersectTriangle(
          v0.fromBufferAttribute(a, ix[j]),
          v1.fromBufferAttribute(a, ix[j + 1]),
          v2.fromBufferAttribute(a, ix[j + 2]),
          false,
          hit,
        )
      ) {
        met = true;
        break;
      }
    }
    if (!met) return false;
  }
  return true;
}
test('bare elbows remain seated in the real cloth during windup, release and recovery; the grip socket still belongs to the forearm', () => {
  for (const detail of levels) {
    const red = makePerson('red', { detail });
    red.userData.phase = 0.27;
    animateActor(red, 0, 0, 'battle');
    animateActor(red, 1, 0, 'throw');
    for (const t of [0.07, 0.19, 0.3, 0.53, 0.89]) {
      animateActor(red, 1 + t, 0, 'throw');
      red.updateMatrixWorld(true);
      for (const side of ['L', 'R']) {
        const upper = red.getObjectByName('arm' + side + ' paint'),
          fore = red.getObjectByName('forearm' + side + ' paint'),
          toUpper = new Matrix4().copy(upper.matrixWorld).invert().multiply(fore.matrixWorld),
          attrs = fore.geometry.attributes,
          p = new Vector3();
        let seated = 0;
        for (let i = 0; i < attrs.position.count; i++) {
          if (attrs.surf.getX(i) !== SURF.skin || attrs.position.getY(i) < -0.014) continue;
          p.fromBufferAttribute(attrs.position, i).applyMatrix4(toUpper);
          if (sleeveContains(upper, p) && ++seated === 3) break;
        }
        expect(seated).toBe(3);
      }
      const hand = red.getObjectByName('forearmR');
      expect(
        ballHand(red).distanceTo(hand.localToWorld(new Vector3(...hand.userData.ballSocket))),
      ).toBeLessThan(1e-7);
    }
  }
});
