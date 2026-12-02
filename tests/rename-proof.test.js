// Renaming anything in src/locales/names/copy.en.json is an edit of that file and nothing else
// (docs/LOCALIZATION.md, "A rename breaks nothing"):
//   the game only ever SHOWS a displayed name: it never compares, cuts, measures or keys one;
//   with every name renamed in memory, everything the game can say reads exactly as before once
//   the names are put back (tools/rename-drill.js), and the same with composite names replaced;
//   the checks under tools/ read names through the same lookups, with IDs that exist.
// The whole suite on a renamed working tree is `bun tools/rename-drill.js --suite` (not run here).
import { expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ALLOWED, nameUses } from '../tools/name-uses.js';
import { english, everyName, pick, plainNames, renamed, renames, restorer } from '../tools/rename-drill.js';
import { root } from '../tools/copy-catalog.js';
import * as names from '../src/locales/names/index.js';
import { overrideCopy } from '../src/locales/messages.js';
import { composites } from './composites.js';
import { said, saidAnyCase } from '../tools/qa-names.js';
import catalog from '../src/locales/names/copy.en.json';

test('the game computes with IDs: a displayed name is only ever shown', () => {
  const uses = nameUses();
  expect(uses.filter((u) => !u.allowed).map((u) => `${u.file}:${u.line} ${u.lookup} ${u.use}: ${u.text}`)).toEqual([]);
  // Every exception is still needed.
  for (const a of ALLOWED) expect(uses.some((u) => u.allowed === a.why), `${a.file}: ${a.line}`).toBe(true);
});

test('the scan finds a name that is compared, cut, measured, searched or used as a key, also through a helper', () => {
  const dir = mkdtempSync(join(tmpdir(), 'name-uses-'));
  try {
    mkdirSync(join(dir, 'src'));
    writeFileSync(
      join(dir, 'src/a.js'),
      [
        "import { speciesName, placeName as place, term } from './locales/names/index.js';",
        'export const titleOf = (o) => (o.label ? place(o.label) : "");',
        'export function a(id, list, map) {',
        "  if (speciesName(id) === 'Pikachu') return 1;", // 4 compared
        '  const shown = place(id).toUpperCase();',
        "  const first = shown.split(' ')[0];", // 6 cut
        '  if (shown.length > 10) return 2;', // 7 measured
        "  const fine = `<b>${speciesName(id)}</b>` + term('gym').toLowerCase() + shown.trim();", // shown only
        '  list.sort((x, y) => speciesName(x).localeCompare(speciesName(y)));', // 9 sorted by
        "  map.get(term('gym'));", // 10 a key
        "  return map[place(id)] + first + fine + new RegExp(term('gym')) + titleOf(list).slice(0, 3);", // 11 ×3
        '}',
      ].join('\n'),
    );
    writeFileSync(join(dir, 'src/b.js'), "import { titleOf } from './a.js';\nexport const b = (o) => titleOf(o).split(' ')[0];\n");
    const found = nameUses(dir, ['src/a.js', 'src/b.js']).map((u) => `${u.file}:${u.line} ${u.use}`);
    expect(found).toEqual([
      'src/a.js:4 compared (===)',
      'src/a.js:6 .split (as shown)',
      'src/a.js:7 .length (as shown)',
      'src/a.js:9 .localeCompare',
      'src/a.js:10 looked up with .get()',
      'src/a.js:11 used as a key',
      'src/a.js:11 new RegExp',
      'src/a.js:11 .slice',
      'src/b.js:2 .split',
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('with every name renamed, everything the game says reads as before once the names are put back', async () => {
  const run = async (...flags) => {
    const p = Bun.spawn([process.execPath, 'tools/rename-drill.js', ...flags], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
    const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
    return { out, err, code };
  };
  // Every plain value; then every value, composite names too, each by a string of its own.
  const [plain, flat] = await Promise.all([run(), run('--flat')]);
  for (const r of [plain, flat]) {
    expect(r.out + r.err).toContain('OK: a rename changes nothing but the names.');
    expect(r.code).toBe(0);
    const [, count, texts, moved] = /Renamed (\d+) names in memory\. Rendered (\d+) texts; (\d+) of them show a renamed name\./.exec(r.out);
    expect(Number(count)).toBeGreaterThan(550);
    expect(Number(texts)).toBeGreaterThan(10000);
    expect(Number(moved)).toBeGreaterThan(4000); // the rename really reached the screen
  }
  // Composite names are renamed as well in the second run (as many, if the catalog has none left).
  expect(Number(/Renamed (\d+)/.exec(flat.out)[1])).toBeGreaterThanOrEqual(Number(/Renamed (\d+)/.exec(plain.out)[1]));
}, 120000);

test('a new name differs in length and words, is unique, and can be put back in any case and inside HTML', () => {
  const plain = plainNames(catalog),
    every = everyName(catalog),
    changes = renames(catalog),
    flat = renames(catalog, null, true);
  expect(Object.keys(changes)).toHaveLength(plain.length);
  expect(Object.keys(flat)).toHaveLength(every.length);
  expect(every.length).toBeGreaterThanOrEqual(plain.length);
  for (const [address, value] of plain) {
    expect(value).not.toContain('$t(');
    expect(changes[address]).not.toBe(value);
    expect(changes[address].length).not.toBe(value.length);
    expect(changes[address].split(' ').length).toBe(value.split(' ').length + 1);
  }
  expect(new Set(Object.values(flat)).size).toBe(every.length);
  expect(renamed('Pikachu', 24)).toBe('Zq24q uhcakiP');
  const back = restorer(catalog, changes),
    was = english(catalog, catalog.species.pikachu),
    now = changes['species.pikachu'];
  expect(back(`<b>${now}</b> and ${now.toUpperCase()} and ${now.toLowerCase()}`)).toBe(`<b>${was}</b> and ${was.toUpperCase()} and ${was.toLowerCase()}`);
  expect(back(now.split(' ')[0])).toBe(now.split(' ')[0]); // a piece of a name cannot be put back
  // The suite drill renames these fourteen (Pikachu, Geodude, Pewter, Pallet, Oak, Red, Blue,
  // Brock, Misty, Kanto, Rocket, Potion, Tackle, Boulder) and others spread over the catalog.
  const chosen = pick(catalog, 40);
  expect(chosen.size).toBe(40);
  for (const address of ['species.pikachu', 'species.geodude', 'places.pewter', 'places.pallet', 'people.oak', 'people.red', 'people.blue', 'people.brock', 'people.misty', 'terms.kanto', 'terms.rocket', 'items.potion', 'moves.tackle', 'badges.boulder'])
    expect(chosen.has(address), address).toBe(true);
});

test('a name is text: no markup and no template marks, and a reference is whole', () => {
  // The interface writes names into its markup, and a message nests them: these few characters
  // are the only thing a name may not contain. Anything else, of any length, is a valid name.
  for (const [address, value] of everyName(catalog)) {
    expect(value.trim(), address).toBe(value);
    expect(value.length, address).toBeGreaterThan(0);
    expect(/[<>`]|\{\{|\}\}/.test(value), `${address} "${value}": a name cannot contain < > \` {{ or }}`).toBe(false);
    const outside = value.replace(/\$t\(names:[A-Za-z0-9]+\.[A-Za-z0-9]+\)/g, '');
    expect(outside.includes('$t('), `${address} "${value}": write a reference as $t(names:group.key)`).toBe(false);
  }
});

test('the composite names that tests with their own renames state still exist in the catalog', () => {
  for (const [address, value] of Object.entries(composites)) {
    const [area, path] = address.split(':');
    expect(area).toBe('names');
    expect(names.has(path), address).toBe(true);
    expect(value).toContain('$t(names:');
  }
  // Stating them is harmless: with nothing else renamed, every name reads as the catalog has it
  // wherever the catalog still nests the same names.
  const before = names.personName('Professor Oak');
  const undo = overrideCopy({ ...composites, 'names:people.oak': 'Elm', 'names:terms.professor': 'Doctor' });
  try {
    expect(names.personName('Professor Oak')).toBe('Doctor Elm');
  } finally {
    undo();
  }
  expect(names.personName('Professor Oak')).toBe(before);
});

test('the checks under tools/ read names through lookups, with IDs that are registered', () => {
  const files = Bun.spawnSync(['git', 'ls-files', 'tools'], { cwd: root }).stdout.toString().trim().split('\n').filter((f) => /\.m?js$/.test(f));
  let lookups = 0;
  for (const file of files) {
    const source = readFileSync(join(root, file), 'utf8');
    for (const [call, fn, id] of source.matchAll(/\b(personName|placeName|itemName|speciesName|moveName|temperamentName|term)\('((?:[^'\\]|\\.)*)'\)/g)) {
      lookups++;
      expect(() => names[fn](id), `${file}: ${call}`).not.toThrow();
    }
  }
  expect(lookups).toBeGreaterThan(50);
  // The helper makes a pattern in which a name is matched literally, whatever it contains.
  expect(said`^Talk to ${'Mr. F(u)ji'}\.$`.source).toBe('^Talk to Mr\\. F\\(u\\)ji\\.$');
  expect(said`Talk to ${'A+B'}`.test('Talk to A+B now')).toBe(true);
  expect(saidAnyCase`sleeping ${'Dozer'}`.test('Inspect SLEEPING dozer')).toBe(true);
  expect(said`sleeping ${'Dozer'}`.test('Inspect SLEEPING dozer')).toBe(false);
});
