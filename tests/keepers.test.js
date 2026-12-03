// The name on a room's "Talk to …" prompt and the name on the speaker tab are the same thing.
// Found in play: in Mr. Fuji's house the prompt read "Talk to Volunteer SloppyMon House" (the
// building) while the window said "Volunteer". Both are decided in files that cannot be loaded
// without a page (src/main.js draws), so this reads them.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { buildings } from '../src/atlas.js';
import { PERSON_KEYS, personName, placeName } from '../src/locales/names/index.js';

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');

test('the keeper of Mr. Fuji’s house is the Volunteer who speaks there', () => {
  const main = read('main.js'),
    rule = /function sourceName\(b\) \{([\s\S]*?)\n\}/.exec(main)[1];
  // The prompt: whoever sourceName says keeps the room.
  expect(main).toMatch(/copy\('field\.talkToKeeper', \{ name: sourceLabel\(room\) \}\)/);
  expect(rule).toMatch(/b\.id === 'lavender-home'\) return 'Volunteer'/);
  // The window in that house names the same person.
  expect(read('lavender.js')).toMatch(/id === 'lavender-home' && kind === 'service'\) \{\s*dialog\(\s*personName\('Volunteer'\)/);
  // A person of the names catalog, and not the building's name.
  expect(Object.hasOwn(PERSON_KEYS, 'Volunteer')).toBe(true);
  const house = buildings.find((b) => b.id === 'lavender-home');
  expect(personName('Volunteer')).not.toBe(placeName(house.label));
});
