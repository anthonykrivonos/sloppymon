import { test, expect } from 'bun:test';
import { Ray, Vector3 } from 'three';
import { makePerson, animateActor } from '../src/art/actors.js';
import { ballHand } from '../src/trainer-acting.js';
const details = [1, 0.6, 0.35],
  radii = [0.10485, 0.131645, 0.1165];
const head = (r) => r.getObjectByName('head paint');
const point = (x, y, z) => new Vector3(x * radii[0], y * radii[1], z * radii[2]);
function talk(r, t) {
  animateActor(r, 2.26, 0, 'idle');
  animateActor(r, 2.28, 0, 'talk');
  animateActor(r, 2.28 + t, 0, 'talk');
}
// Test the actual morphed, front-facing triangles that the game submits. No depth texture,
// hand-picked camera pixel, unlit backing quad, closed-mouth substitution or image fixture.
function intersectAtPose(h) {
  const g = h.geometry,
    ix = g.index.array,
    a = g.attributes,
    p = Array.from({ length: a.position.count }, (_, i) => h.getVertexPosition(i, new Vector3()));
  const tris = [];
  for (let j = 0; j < ix.length; j += 3) {
    const u = ix[j],
      v = ix[j + 1],
      w = ix[j + 2],
      A = p[u],
      B = p[v],
      C = p[w];
    if (Math.max(A.y, B.y, C.y) < -0.147 || Math.min(A.y, B.y, C.y) > -0.04) continue;
    tris.push([A, B, C, a.redLens.getW(u)]);
  }
  const ray = new Ray(),
    hit = new Vector3();
  return (o, d) => {
    ray.set(o, d);
    let near = Infinity,
      tag = null;
    for (const [a, b, c, id] of tris) {
      if (ray.intersectTriangle(a, b, c, true, hit)) {
        const cost = hit.distanceToSquared(o);
        if (cost < near) {
          near = cost;
          tag = id;
        }
      }
    }
    return tag;
  };
}
test('each arcade is separate closed crowns, never an open fitting sheet; only the lower arch travels with the jaw', () => {
  for (const [level, detail] of details.entries()) {
    const h = head(makePerson('red', { detail })),
      g = h.geometry,
      a = g.attributes,
      ix = g.index.array,
      move = g.morphAttributes.position[h.morphTargetDictionary.speech];
    for (const id of [-4, -5]) {
      const adj = new Map(),
        edges = new Map();
      for (let j = 0; j < ix.length; j += 3) {
        const tri = [ix[j], ix[j + 1], ix[j + 2]];
        if (a.redLens.getW(tri[0]) !== id) continue;
        for (let k = 0; k < 3; k++) {
          const i = tri[k],
            b = tri[(k + 1) % 3];
          if (a.redLens.getW(b) !== id) throw Error('mixed oral patch');
          if (!adj.has(i)) adj.set(i, new Set());
          adj.get(i).add(b);
          const key = [Math.min(i, b), Math.max(i, b)].join('/'),
            edge = edges.get(key) || [0, 0];
          edge[0]++;
          edge[1] += i < b ? 1 : -1;
          edges.set(key, edge);
        }
      }
      expect([...edges.values()].every(([n, w]) => n === 2 && w === 0)).toBe(true);
      const seen = new Set();
      let crowns = 0;
      for (const i of adj.keys()) {
        if (seen.has(i)) continue;
        crowns++;
        let todo = [i];
        while (todo.length) {
          const k = todo.pop();
          if (seen.has(k)) continue;
          seen.add(k);
          todo.push(...adj.get(k));
        }
      }
      expect(crowns).toBe([10, 8, 6][level]);
      expect(
        [...adj.keys()].every((v) =>
          id === -4 ? Math.abs(move.getY(v)) < 1e-8 : move.getY(v) < -0.012,
        ),
      ).toBe(true);
    }
  }
});
test('the lined oral volume blocks rays into either cheek or the palate, and exterior rays see the lips seal over both arcades', () => {
  for (const detail of details) {
    const r = makePerson('red', { detail }),
      h = head(r);
    r.userData.phase = 0.27;
    talk(r, 1.14);
    const close = intersectAtPose(h);
    for (const t of [0.3, 0.54, 0.78]) {
      talk(r, t);
      const opened = intersectAtPose(h);
      let dark = 0,
        enamel = 0;
      for (const angle of [-1.03, -0.48, 0, 0.48, 1.03]) {
        const eye = new Vector3(Math.sin(angle), 0.012, Math.cos(angle)).normalize(),
          dir = eye.clone().negate();
        // A rounded vowel may expose less than 2 mm of incisal edge. Sample it, rather than
        // requiring a tooth to occupy a coarse fixed row in every exposure.
        for (const x of [-0.155, -0.093, -0.031, 0.031, 0.093, 0.155])
          for (let j = 0; j < 11; j++) {
            const o = point(x, -0.578 - j * 0.016, 0.83).addScaledVector(eye, 0.23),
              id = opened(o, dir);
            expect(id).not.toBeNull();
            if (id <= -3) dark++;
            if (id === -4 || id === -5) enamel++;
            expect(close(o, dir)).toBe(0);
          }
      }
      expect(dark).toBeGreaterThan(5);
      expect(enamel).toBeGreaterThan(0);
      for (const x of [-0.14, 0, 0.14])
        for (const z of [0.48, 0.66])
          for (const aim of [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 0, -1],
            [0, 0.27, -1],
            [0.6, -0.17, -1],
            [-0.6, -0.17, -1],
          ]) {
            const id = opened(point(x, -0.696, z), new Vector3(...aim).normalize());
            expect(id).not.toBeNull();
            expect(id).toBeLessThanOrEqual(-3);
          }
    }
  }
});
test('speech travels into the chin and cheeks; the lip-corner shape anticipates vowels and is zero on contact or cue exit', () => {
  for (const detail of details) {
    const r = makePerson('red', { detail }),
      h = head(r),
      g = h.geometry,
      a = g.attributes,
      d = h.morphTargetDictionary,
      w = h.morphTargetInfluences;
    r.userData.phase = 0.27;
    talk(r, 0.3);
    expect(w[d.vowel]).toBeLessThan(-0.24);
    const first = w.slice();
    talk(r, 0.54);
    expect(w[d.vowel]).toBeGreaterThan(0.65);
    talk(r, 0.3);
    expect(w).toEqual(first);
    const deformed = (V) => {
      let best = Infinity,
        j = -1;
      for (let i = 0; i < a.position.count; i++) {
        if (a.surf.getX(i) !== 2 || a.redLens.getW(i) !== 0) continue;
        const D = new Vector3().fromBufferAttribute(a.position, i).distanceToSquared(V);
        if (D < best) {
          best = D;
          j = i;
        }
      }
      const v = new Vector3(),
        nm = new Vector3(),
        s = new Vector3();
      for (const k of [d.speech, d.vowel]) {
        v.addScaledVector(s.fromBufferAttribute(g.morphAttributes.position[k], j), w[k]);
        nm.addScaledVector(s.fromBufferAttribute(g.morphAttributes.normal[k], j), w[k]);
      }
      return { v, nm };
    };
    const chin = deformed(point(0, -0.867, 0.916)),
      cheek = deformed(point(0.435, -0.482, 0.869)),
      corner = deformed(point(0.29, -0.597, 0.883));
    expect(chin.v.y).toBeLessThan(-0.01);
    expect(cheek.v.length()).toBeGreaterThan(0.0016);
    expect(corner.v.length()).toBeGreaterThan(0.003);
    expect(cheek.nm.length()).toBeGreaterThan(0.01);
    const v = g.morphAttributes.position[d.vowel];
    for (let i = 0; i < a.position.count; i++) {
      if (
        a.surf.getX(i) === 6 &&
        Math.abs(v.getX(i)) + Math.abs(v.getY(i)) + Math.abs(v.getZ(i)) > 0
      )
        throw Error('vowel affects globe');
    }
    talk(r, 1.14);
    expect(w[d.speech]).toBe(0);
    expect(w[d.vowel]).toBe(0);
    talk(r, 0.54);
    animateActor(r, 3.9, 0, 'throw');
    animateActor(r, 4.2, 0, 'throw');
    expect(w[d.vowel]).toBe(0);
    r.updateMatrixWorld(true);
    const hand = r.getObjectByName('forearmR');
    expect(
      ballHand(r).distanceTo(hand.localToWorld(new Vector3(...hand.userData.ballSocket))),
    ).toBeLessThan(1e-7);
  }
});
