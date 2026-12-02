import { expect, test } from 'bun:test';
import { Box3, Vector3 } from 'three';
import { fitCreature, pokedexHeight, shownSize } from '../src/scale.js';
import { speciesNames } from '../src/core/content.js';
import { makeCreature, makePerson } from '../src/art/actors.js';

const measure = (actor) => new Box3().setFromObject(actor).getSize(new Vector3());

test('every species has a Sloppydex height', () => {
  expect(speciesNames.length).toBe(151);
  for (const name of speciesNames) {
    expect(pokedexHeight(name), name).toBeGreaterThanOrEqual(0.2);
    expect(pokedexHeight(name), name).toBeLessThanOrEqual(8.8);
  }
  expect(pokedexHeight('Ickatchu')).toBe(0.4);
  expect(pokedexHeight('Onix')).toBe(8.8);
  expect(pokedexHeight("Farfetch'd")).toBe(0.8);
  expect(pokedexHeight('Missingno')).toBeUndefined();
});
test('in the field every model stands at its canon size', () => {
  const red = measure(makePerson('red')).y;
  for (const name of speciesNames) {
    const actor = makeCreature(name),
      { stature, height } = actor.userData,
      fit = fitCreature(actor, name),
      size = measure(actor),
      longest = Math.max(size.x, size.y, size.z),
      canon = shownSize(name),
      // The body without raised wings, arms, tails, flames or feelers, as the Sloppydex has it.
      body = size.y * (stature / height);
    // Either the body is as tall as the figure, or the model's longest side is (fish, bats,
    // crawlers).
    const off = Math.min(Math.abs(body - canon), Math.abs(longest - canon)) / canon;
    expect(off, name).toBeLessThan(0.02);
    expect(fit.height, name).toBeCloseTo(size.y, 5);
    expect(fit.radius * 2, name).toBeCloseTo(Math.max(size.x, size.z), 5);
  }
  const tall = (name) => fitCreature(makeCreature(name), name).height;
  expect(tall('Ickatchu')).toBeCloseTo(0.4, 2);
  expect(tall('Ickatchu') / red).toBeLessThan(0.3);
  expect(tall('Onix')).toBeGreaterThan(2.5 * red);
  // A serpent rears a part of its length; it does not stand on its tail.
  expect(tall('Onix')).toBeLessThan(pokedexHeight('Onix') * 0.6);
  // Charizard's body is its 1.7 m, and its wings rise above that.
  expect(tall('Charizard')).toBeGreaterThan(1.75);
  expect(tall('Charizard')).toBeGreaterThan(red);
});
test('a battle keeps the order of sizes but brings them closer together', () => {
  const sizes = speciesNames.map((name) => [shownSize(name), shownSize(name, 'battle')]);
  for (const [field, battle] of sizes) {
    expect(battle).toBeGreaterThan(0.45);
    expect(battle).toBeLessThan(3);
    // Small Sloppymon are drawn larger than life and giants smaller, never the other way round.
    if (field < 1.6) expect(battle).toBeGreaterThan(field);
    if (field > 1.6) expect(battle).toBeLessThan(field);
  }
  sizes.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < sizes.length; i++)
    expect(sizes[i][1]).toBeGreaterThanOrEqual(sizes[i - 1][1]);
  // Fitting the same model again for the other view replaces the scale; it does not compound.
  const Ickatchu = makeCreature('Ickatchu');
  const battle = fitCreature(Ickatchu, 'Ickatchu', 'battle').height,
    field = fitCreature(Ickatchu, 'Ickatchu').height;
  expect(field).toBeCloseTo(0.4, 2);
  expect(battle).toBeCloseTo(shownSize('Ickatchu', 'battle'), 2);
  expect(measure(Ickatchu).y).toBeCloseTo(0.4, 2);
});
