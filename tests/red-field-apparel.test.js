import { test, expect } from 'bun:test';
import { Group } from 'three';
import { makePerson, animateActor, gaitFor } from '../src/art/actors.js';
import { redVest } from '../src/art/actors/hero/cloth.js';
import { packDock, sackLoad, harnessPoint, sackPanel } from '../src/art/actors/hero/rucksack.js';
import { strapU } from '../src/art/actors/hero/cloth-load.js';
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const zero = [0, 0, 0];

// End points, not just two arbitrary points in the same coordinate frame: these are the
// actual garment pattern and pack panel functions the baked triangles are cut from.
test('both strap widths meet the top and lower pack seams; shoulders follow the fitted vest', () => {
  const halves = redVest(new Group(), 0.55, 0.166, 0.147);
  for (const h of halves)
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      for (const [top, t] of [
        [true, 0],
        [false, 1],
      ]) {
        const anchor = packDock(h.side, top, u);
        expect(gap(harnessPoint(h, u, t, 0.006), anchor)).toBeLessThan(0.000001);
        expect(gap(sackLoad(...anchor), zero)).toBeLessThan(0.000001);
      }
      for (const t of [0.12, 0.21, 0.3, 0.49, 0.68]) {
        const front = t > 0.3,
          v = front ? 1 - ((t - 0.3) * 0.61) / 0.38 : 0.77 + ((t - 0.12) * 0.23) / 0.18;
        const fabric = h.cut(front, strapU(front, v, u), v),
          pad = harnessPoint(h, u, t, 0.005);
        expect(gap(fabric, pad)).toBeLessThan(0.0051);
        expect(gap(fabric, pad)).toBeGreaterThan(0.0034);
      }
      for (const t of [0.12, 0.3, 0.68, 0.81, 0.86])
        expect(
          gap(harnessPoint(h, u, t - 0.000001, 0.003), harnessPoint(h, u, t + 0.000001, 0.003)),
        ).toBeLessThan(0.00002);
    }
  expect(gap(sackPanel(0.5, 0.5, 0), sackPanel(0.5, 0.5, 1))).toBeGreaterThan(0.095);
});

const shadeAndOffset = (mesh, key) => {
  const g = mesh.geometry,
    i = mesh.morphTargetDictionary[key];
  const p = g.morphAttributes.position[i],
    n = g.morphAttributes.normal[i],
    pos = g.attributes.position;
  let moved = 0,
    lit = 0,
    max = 0,
    peak = 0,
    pinned = 0,
    held = 0;
  for (let j = 0; j < p.count; j++) {
    const shift = Math.hypot(p.getX(j), p.getY(j), p.getZ(j)),
      bend = Math.hypot(n.getX(j), n.getY(j), n.getZ(j));
    if (shift > 0.001) moved++;
    if (bend > 0.035) lit++;
    if (shift < 0.00002) pinned++;
    max = Math.max(max, shift);
    peak = Math.max(peak, bend);
    // Coordinates here are post-fit: Red's lumbar curve ships in the merged torso, not
    // the undeformed pattern. The cargo may move, never the fitted spine side of the pad.
    if (
      (key === 'redHemBias' && pos.getY(j) > 0.806) ||
      (key === 'redPackLoad' && pos.getZ(j) > -0.14)
    )
      held = Math.max(held, shift);
  }
  expect(held).toBe(0);
  expect(moved).toBeGreaterThan(40);
  expect(lit).toBeGreaterThan(22);
  expect(pinned).toBeGreaterThan(5);
  expect(peak).toBeLessThan(2.001);
  expect(max).toBeGreaterThan(0.008);
  expect(max).toBeLessThan(0.03);
};
test('rendered sleeves, outer pack and free waist change surface position and light; fitting stays pinned at two detail levels', () => {
  for (const detail of [1, 0.35]) {
    const a = makePerson('red', { detail }),
      m = gaitFor(a, 4.4);
    animateActor(a, 0, m);
    const body = a.getObjectByName('torso paint');
    shadeAndOffset(body, 'redHemBias');
    shadeAndOffset(body, 'redPackLoad');
    for (const side of ['L', 'R'])
      shadeAndOffset(a.getObjectByName('arm' + side + ' paint'), 'redCuffBias');
  }
});

test('opposed sleeves and the weighted pack respond to a real gait without animating a second Red', () => {
  const a = makePerson('red'),
    b = makePerson('red'),
    m = gaitFor(a, 4.4),
    root = a.getObjectByName('torso paint'),
    other = b.getObjectByName('torso paint'),
    left = a.getObjectByName('armL paint'),
    right = a.getObjectByName('armR paint');
  animateActor(a, 0, m);
  animateActor(b, 0, 0);
  expect(root.geometry).toBe(other.geometry);
  expect(root.morphTargetInfluences).not.toBe(other.morphTargetInfluences);
  const packs = [],
    cuffs = [],
    waists = [];
  let opposed = 0;
  for (let j = 0; j < 72; j++) {
    animateActor(a, j / 60, m);
    const l = left.morphTargetInfluences[0],
      r = right.morphTargetInfluences[0];
    if (l * r < -0.08) opposed++;
    packs.push(root.morphTargetInfluences[root.morphTargetDictionary.redPackLoad]);
    cuffs.push(l);
    waists.push(root.morphTargetInfluences[root.morphTargetDictionary.redHemBias]);
  }
  expect(opposed).toBeGreaterThan(27);
  expect(Math.max(...packs)).toBeGreaterThan(0.92);
  expect(Math.min(...packs)).toBeLessThan(0.06);
  for (const vals of [cuffs, waists]) {
    expect(Math.max(...vals)).toBeGreaterThan(0.55);
    expect(Math.min(...vals)).toBeLessThan(-0.5);
  }
  expect(other.morphTargetInfluences[other.morphTargetDictionary.redPackLoad]).toBe(0);
  animateActor(a, 1.3, 0);
  expect(root.morphTargetInfluences[root.morphTargetDictionary.redPackLoad]).toBe(0);
});

test('the new construction stays in Red’s existing three apparel draws; other bag-wearing roles keep their old rig', () => {
  const a = makePerson('red'),
    parts = ['torso', 'armL', 'armR'];
  let triangles = 0,
    count = 0;
  a.traverse((o) => {
    if (!o.isMesh || o.userData.actorCoat) return;
    triangles += o.geometry.index.count / 3;
    count++;
  });
  expect(count).toBe(12);
  expect(triangles).toBeLessThan(60000);
  for (const j of parts)
    expect(
      a.getObjectByName(j).children.filter((o) => o.isMesh && !o.userData.actorCoat),
    ).toHaveLength(1);
  for (const role of ['hiker', 'ace', 'bugcatcher', 'blue']) {
    const b = makePerson(role, { detail: 0.35 });
    animateActor(b, 1, 1);
    for (const j of parts) {
      const g = b.getObjectByName(j + ' paint');
      expect(g?.morphTargetDictionary?.redPackLoad).toBeUndefined();
      expect(g?.morphTargetDictionary?.redCuffBias).toBeUndefined();
    }
  }
});
