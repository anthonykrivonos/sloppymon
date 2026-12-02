import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Group, Scene } from 'three';
import {
  fitCreature,
  pokedexHeight,
  yellowHeight,
  creatureSize,
  fieldRadius,
  fieldCeiling,
} from '../src/scale.js';
import { speciesNames } from '../src/core/content.js';
import { register } from '../src/ui/register.js';
import { makeCreature, makePerson, animateActor } from '../src/art/actors.js';
import { Specimens, registerNumber } from '../src/specimen.js';
import { measureSize, measureMode } from './fixtures/measure-size.js';
const rows = readFileSync(new URL('./fixtures/yellow-sizes.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(','));
const masses = readFileSync(new URL('./fixtures/yellow-masses.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(','));
const slug = (n) =>
  n.toLowerCase().replace('♀', '-f').replace('♂', '-m').replace('. ', '-').replace(/[’']/g, '');
test('151 metric records individually match English Yellow feet/inches (rounded display)', () => {
  expect(new Set(rows.map((r) => r[1])).size).toBe(151);
  expect(speciesNames.length).toBe(151);
  for (const name of speciesNames) {
    const [dex, id, ft, inch, dm] = rows[registerNumber(name) - 1];
    expect(+dex).toBe(registerNumber(name));
    expect(id).toBe(slug(name));
    expect(pokedexHeight(name), name).toBe(dm / 10);
    expect(Math.round(pokedexHeight(name) / 0.0254)).toBe(12 * ft + Number(inch));
    expect(yellowHeight(name)).toBe(`${ft}′${inch}″`);
    const [key, lb, kg] = masses[dex - 1];
    expect(key).toBe(id);
    expect(register[dex - 1].kg).toBe(+kg);
    // Yellow stores coarse pounds; these are not exact modern tenths of a kilogram.
    expect(Math.abs(+lb - kg * 2.20462262)).toBeLessThan(0.62);
  }
  expect(pokedexHeight('Missingno')).toBeUndefined();
});
for (const detail of [0.3, 0.35, 0.55, 0.6, 1])
  test(`base-skin metre tape at shipping detail ${detail}: all 151`, () => {
    for (const name of speciesNames) {
      const actor = makeCreature(name, { detail }),
        fit = fitCreature(actor, name),
        m = measureSize(actor);
      const dim = measureMode(m, fit.mode);
      expect(actor.userData.fallback, name).toBeUndefined();
      expect(Math.abs(m.box.min.y), name).toBeLessThan(0.0001);
      expect(Math.abs(m.height - fit.height), name).toBeLessThan(0.0001);
      expect(Math.abs(dim - fit.nominal), name).toBeLessThan(0.0001);
      expect(m.endSkin, name).toBeLessThan(0.025 * fit.nominal + 0.006);
      expect(m.radial, name).toBeLessThan(fit.radius * 1.05 + 0.012);
      if (detail === 1) {
        expect(fieldRadius(name), name).toBe(Math.ceil(m.radial * 100) / 100);
        expect(fieldCeiling(name), name).toBe(Math.ceil(m.height * 100 - 1e-6) / 100);
      }
    }
  }, 45000);
test('no size change through camera changes, re-fit, pose, parent rotation, or inventory portraits', () => {
  const s = Object.assign(Object.create(Specimens.prototype), { scene: new Scene() });
  for (const name of speciesNames) {
    s.model(name);
    expect(s.actor.scale.toArray()).toEqual(Array(3).fill(creatureSize(name).scale));
  }
  const a = makeCreature('Onix'),
    parent = new Group();
  parent.add(a);
  parent.rotation.y = 1.3;
  parent.position.set(12, 4, -3);
  animateActor(a, 1, 0, 'attack');
  a.scale.setScalar(0.05);
  a.rotation.z = 0.2;
  expect(fitCreature(a, 'Onix').scale).toBe(creatureSize('Onix').scale);
  expect(a.scale.x).toBe(a.scale.z);
  expect(creatureSize('Diglett').height).toBe(0.2);
  expect(creatureSize('Pikachu').height).toBe(0.4);
  expect(creatureSize('Onix').height).toBeLessThan(6);
  expect(creatureSize('Onix').height).toBeGreaterThan(3);
  expect(creatureSize('Charizard').stature).toBeCloseTo(1.7, 5);
  expect(creatureSize('Charizard').height).toBeGreaterThan(1.7);
  expect(measureSize(makePerson('red')).height).toBeCloseTo(1.61, 3);
}, 45000);
