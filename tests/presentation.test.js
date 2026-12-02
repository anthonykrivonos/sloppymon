import { test, expect } from 'bun:test';
import * as T from 'three';
import { makePerson, makeCreature, animateActor } from '../src/art/actors.js';
import { makeBuilding, makeProp } from '../src/art/scenery.js';
import { bake, walkableGround, walkHeight } from '../src/setpieces.js';
import { interiorFor } from '../src/interiors.js';
import { buildings, people, routes, shore, insideBuilding } from '../src/atlas.js';
import { BIOMES, GYMS, SPECIES } from '../src/core/game.js';
import { registerNumber } from '../src/specimen.js';
const bounds = (g) => new T.Box3().setFromObject(g);
test('every battle species constructs a finite, nonempty, animated 3D actor; Ickatchu has its own articulated model', () => {
  for (const s of Object.keys(SPECIES)) {
    const a = makeCreature(s),
      bb = bounds(a);
    expect(a.isGroup).toBe(true);
    expect(bb.isEmpty()).toBe(false);
    expect(Number.isFinite(bb.max.y)).toBe(true);
    expect(bb.max.y - bb.min.y).toBeGreaterThan(0.25);
    a.position.set(7, 2, -1);
    animateActor(a, 3.1, 1, 'attack');
    expect(a.position.toArray()).toEqual([7, 2, -1]);
  }
  const p = makeCreature('Ickatchu');
  let names = [];
  p.traverse((o) => names.push(o.name));
  expect(names.some((n) => n.includes('tail'))).toBe(true);
  expect(names.some((n) => n.includes('ear'))).toBe(true);
});
test('trainers, all buildings and dissimilar interiors render with valid geometry', () => {
  for (const k of new Set(['red', ...buildings.map((b) => b.role), ...people.map((n) => n.role)])) {
    const p = makePerson(k);
    expect(bounds(p).max.y).toBeGreaterThan(1.1);
  }
  for (const b of buildings) {
    const m = makeBuilding(b.kind, { town: b.town, label: b.label });
    const buf = bake(m);
    expect(buf.attributes.position.count).toBeGreaterThan(90);
    expect(buf.attributes.normal.count).toBe(buf.attributes.position.count);
    expect(buf.index.count % 3).toBe(0);
    expect(Number.isFinite(buf.boundingSphere.radius)).toBe(true);
  }
  for (const id of ['home', 'oak-lab', 'center-pewter', 'gym-cerulean', 'league']) {
    const i = interiorFor(buildings.find((b) => b.id === id));
    expect(i.obj.geometry.attributes.position.count).toBeGreaterThan(300);
    expect(i.exit.z).toBeGreaterThan(i.npc.z);
  }
});
test('every non-sea trail centerline remains traversable before Surf, southern seas require Surf, and boundaries hold', () => {
  let wetBridge = 0;
  for (const r of routes.filter((r) => !r.water))
    for (let i = 1; i < r.points.length; i++) {
      const [x1, z1] = r.points[i - 1],
        [x2, z2] = r.points[i];
      for (let k = 0; k <= 24; k++) {
        const x = x1 + ((x2 - x1) * k) / 24,
          z = z1 + ((z2 - z1) * k) / 24;
        expect(walkableGround(x, z, false)).toBe(true);
        expect(walkHeight(x, z)).toBeGreaterThan(0);
        if (shore(x, z) < -0.8) wetBridge++;
      }
    }
  expect(wetBridge).toBeGreaterThan(8);
  expect(walkableGround(-3, 153, false)).toBe(false);
  expect(walkableGround(-3, 153, true)).toBe(true);
  expect(walkableGround(999, 999, true)).toBe(false);
});
test('the specimen viewer gives every species its own Sloppydex number, 1 to 151', () => {
  const numbers = Object.keys(SPECIES).map(registerNumber);
  expect(new Set(numbers).size).toBe(151);
  expect(Math.min(...numbers)).toBe(1);
  expect(Math.max(...numbers)).toBe(151);
  expect(registerNumber('Bulbasaur')).toBe(1);
  expect(registerNumber('Ickatchu')).toBe(25);
  expect(registerNumber('Nidoran♂')).toBe(32);
  expect(registerNumber('Mew')).toBe(151);
  expect(registerNumber('MissingNo.')).toBe(0);
});
