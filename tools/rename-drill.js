// bun tools/rename-drill.js                 in memory: every plain value of the names catalog is
//                                           replaced, everything the game can say is rendered, and
//                                           each text must be the English it was once the new
//                                           names are put back. Nothing is written. Exit 1 on a
//                                           difference.
// bun tools/rename-drill.js --list          also prints every text that differs.
// bun tools/rename-drill.js --typed         also lists the texts that still show an old name
//                                           after the rename: a name typed out in a catalog or in
//                                           code instead of being read from the names catalog
//                                           (or an ordinary word that is also a name).
// bun tools/rename-drill.js --suite         in the working tree: 40 assorted names are replaced in
//                                           src/locales/names/copy.en.json, the WHOLE suite is run,
//                                           and the file is put back byte for byte.
// bun tools/rename-drill.js --suite --all   the same with every plain value replaced.
// bun tools/rename-drill.js --suite --flat  the same with EVERY value replaced, composite names
//                                           too, each by a string of its own (also: --flat alone,
//                                           in memory).
//     … --log FILE                          also writes the full output of the test run to FILE
//     … -- tests/one.test.js                runs only the named test files
//
// A plain value is one without a $t(…) reference: `species.pikachu`, `places.pewter`,
// `people.oak`. Composite names (`$t(names:places.pewter) City`) follow from them. Each is
// replaced by a string of another length and another number of words: a marker word, then the
// value written backwards (`Pikachu` → `Zq24q uhcakiP`). The marker makes the new name unique, so
// it can be put back wherever it was shown, in any case and inside HTML; and anything that cuts a
// shown name up (its first word, its first ten letters) leaves a piece that cannot be put back,
// which is reported.
//
// What is rendered, once with the catalog as it is and once renamed, each in its own process so
// that names read while the modules load are renamed too:
//   names      every lookup for every ID of ids.json, the status tags and the short badge names
//   messages   every message of every catalog, each {{value}} filled with ‹value›
//   screens    the party, summary, bag, Trainer Card, Sloppydex and its entries, key items,
//              the battle-entry slate, the specimen card
//   dialogue   the dialogue inventory: every sign, person, room, service, scene and battle line
//   save       the old save fixture, loaded and written again (IDs must not move)
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalogPath = join(root, 'src/locales/names/copy.en.json');
const args = process.argv.slice(2);

/** [address, value] of every plain value of the names catalog, in file order. */
export function plainNames(catalog) {
  const out = [];
  for (const [group, entries] of Object.entries(catalog))
    for (const [key, value] of Object.entries(entries)) if (!value.includes('$t(')) out.push([`${group}.${key}`, value]);
  return out;
}
/** The English of a names value, its references resolved. */
export const english = (catalog, value) =>
  value.replace(/\$t\(names:([A-Za-z0-9]+)\.([A-Za-z0-9]+)\)/g, (_, group, key) => english(catalog, catalog[group][key]));
/** [address, value] of every value of the names catalog, composite ones too. */
export const everyName = (catalog) => Object.entries(catalog).flatMap(([group, entries]) => Object.entries(entries).map(([key, value]) => [`${group}.${key}`, value]));
/** A different string, of a different length and word count, that can be recognised again. */
export const renamed = (value, index) => `Zq${index}q ${[...value].reverse().join('')}`;
/**
 * { 'group.key': new value } for every plain value, or for the picked addresses only. With
 * `flat`, for EVERY value: a composite name (`$t(names:terms.professor) $t(names:people.oak)`)
 * gets a string of its own too, as when someone rewrites it without its references.
 */
export function renames(catalog, only = null, flat = false) {
  const out = {};
  for (const [i, [address, value]] of (flat ? everyName(catalog) : plainNames(catalog)).entries())
    if (!only || only.has(address)) out[address] = renamed(english(catalog, value), i);
  return out;
}
// As tools/dialogue-audit/inventory.js makes a row ID from a label.
const slug = (s) => s.normalize('NFKD').replace(/\p{M}+/gu, '').replace(/♀/g, '-f').replace(/♂/g, '-m').toLowerCase().replace(/[^0-9a-z]+/g, '-').replace(/^-|-$/g, '');
const escapeHtml = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
/** Puts the original names back into a text rendered with the new ones. */
export function restorer(catalog, changes) {
  const pairs = [];
  for (const [address, now] of Object.entries(changes)) {
    const [group, key] = address.split('.'),
      was = english(catalog, catalog[group][key]);
    for (const f of [(s) => s, (s) => s.toUpperCase(), (s) => s.toLowerCase(), escapeHtml, (s) => escapeHtml(s).toUpperCase(), (s) => escapeHtml(s.toUpperCase()), (s) => escapeHtml(s.toLowerCase()), slug])
      pairs.push([f(now), f(was)]);
  }
  const map = new Map(pairs);
  const pattern = new RegExp([...map.keys()].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return (text) => text.replace(pattern, (m) => map.get(m));
}

// ---- one rendering, in its own process -------------------------------------------------------
async function render(changes) {
  const { overrideCopy, i18n, locale } = await import('../src/locales/messages.js');
  const names = await import('../src/locales/names/index.js');
  if (changes) overrideCopy(Object.fromEntries(Object.entries(changes).map(([address, value]) => [`names:${address}`, value])));
  // Everything else is loaded only now: a name read while a module loads is the new one.
  const out = {};
  const put = (key, text) => {
    if (typeof text !== 'string') throw new Error(`${key} is not text`);
    if (Object.hasOwn(out, key)) throw new Error(`${key} is rendered twice`);
    out[key] = text;
  };
  const lookupOf = {
    species: names.speciesName, moves: names.moveName, items: names.itemName, types: names.typeName, statuses: names.statusName,
    temperaments: names.temperamentName, badges: names.badgeName, people: names.personName, trainerClasses: names.trainerClassName, places: names.placeName,
  };
  for (const [group, ids] of Object.entries(names.NAME_KEYS))
    for (const id of Object.keys(ids)) {
      put(`names/${group}/${id}`, lookupOf[group](id));
      put(`names/display/${group}/${id}`, String(names.displayName(id)));
      if (group === 'statuses') put(`names/statusCode/${id}`, names.statusCode(id));
      if (group === 'badges') put(`names/badgeShort/${id}`, names.badgeShortName(id));
    }
  const { allMessages, placeholders } = await import('./copy-catalog.js');
  const plural = /_(zero|one|two|few|many|other)$/,
    seen = new Set();
  for (const m of allMessages()) {
    const values = Object.fromEntries(placeholders(m.message).map((name) => [name, `‹${name}›`]));
    if (plural.test(m.key)) {
      if (seen.has(`${m.area}:${m.base}`)) continue;
      seen.add(`${m.area}:${m.base}`);
      for (const count of [1, 3]) put(`messages/${m.area}:${m.base}{count=${count}}`, i18n.t(m.base, { ...values, count, ns: m.area, lng: locale }));
    } else put(`messages/${m.area}:${m.key}`, i18n.t(m.key, { ...values, ns: m.area, lng: locale }));
  }
  const { deserialize, serialize, createGame, createMonster, SPECIES } = await import('../src/core/game.js');
  const fixture = readFileSync(join(root, 'tests/fixtures/pre-locales-save.json'), 'utf8').trim();
  const state = deserialize(fixture);
  put('save/written', serialize(state));
  const roster = await import('../src/ui/roster.js');
  const { battleSlate } = await import('../src/presentation/battle-slate.js');
  const { specimenHabitats, specimenTypes } = await import('../src/specimen.js');
  const { recordFor } = await import('../src/ui/register.js');
  const { buildings, towns } = await import('../src/atlas.js');
  const full = createGame();
  full.flags.dex = true;
  full.flags.flute = true;
  full.badges = (await import('../src/core/content.js')).BADGES.slice();
  full.party = ['Pikachu', 'Mr. Mime', "Farfetch'd", 'Nidoran♀', 'Geodude', 'Slowpoke'].map((s, i) => createMonster(s, 12 + i));
  full.bag = { balls: 7, potions: 2 };
  for (const species of Object.keys(SPECIES)) {
    full.dex.seen.push(species);
    full.dex.caught.push(species);
  }
  for (const [label, g] of [['fixture', state], ['full', full]]) {
    put(`screens/${label}/party`, roster.partyPage(g, {}));
    for (const summary of ['info', 'moves']) put(`screens/${label}/summary/${summary}`, roster.partyPage(g, { section: 'summary', summary }));
    for (const pocket of ['items', 'balls', 'key']) put(`screens/${label}/bag/${pocket}`, roster.bagPage(g, {}, { pocket }));
    for (const t of towns) put(`screens/${label}/card/${t.id}`, roster.trainerPage(g, { place: t.name }, {}));
    put(`screens/${label}/dex`, roster.dexPage(g, {}));
    put(`screens/${label}/keyItems`, JSON.stringify(roster.keyItems(g, { silphScope: true, ssTicket: true, oldAmber: true, cut: true })));
  }
  for (const species of Object.keys(SPECIES)) {
    const record = recordFor(species);
    put(`screens/register/${species}`, [record.category, record.description].join('\t'));
    put(`screens/dex/entry/${species}`, roster.dexPage(full, { entry: species }));
    put(`screens/specimen/${species}`, [...specimenTypes(species), ...specimenHabitats(species)].join(' · '));
    put(`screens/slate/wild/${species}`, JSON.stringify(battleSlate({ kind: 'wild', opponentId: 'wild', biome: 'forest', enemy: { species, level: 5 } }, 'somewhere')));
  }
  const { GYMS, LEAGUE, trainerFor } = await import('../src/core/content.js');
  for (const g of [...GYMS, ...LEAGUE]) {
    const t = trainerFor(g.id, full.flags);
    put(`screens/slate/trainer/${g.id}`, JSON.stringify(battleSlate({ kind: 'trainer', opponentId: g.id, trainer: t.name, enemy: { species: t.team[0][0], level: t.team[0][1] } }, 'somewhere')));
  }
  put('screens/buildings', buildings.map((b) => `${b.id}=${names.displayName(b.label)}`).join('\n'));
  const { buildInventory } = await import('./dialogue-audit/inventory.js');
  for (const r of buildInventory().rows) {
    put(`dialogue/${r.id}`, r.text);
    put(`ids/dialogue/${r.id}`, [r.kind, r.form, r.speaker].join('\t')); // the speaker is an ID
  }
  return out;
}

function child(mode, changes) {
  const file = join(tmpdir(), `rename-drill-${process.pid}-${mode}.json`);
  const run = Bun.spawnSync([process.execPath, import.meta.path, '--render', mode, file], {
    cwd: root,
    stdin: changes ? new TextEncoder().encode(JSON.stringify(changes)) : undefined,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  try {
    if (run.exitCode) throw new Error(`The ${mode} rendering failed:\n${run.stderr.toString().slice(0, 4000)}`);
    return JSON.parse(readFileSync(file, 'utf8'));
  } finally {
    try {
      unlinkSync(file);
    } catch {}
  }
}

/** { texts, same, different: [{ key, was, now }], missing, extra, renamed } */
export function drill(flat = false) {
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8')),
    changes = renames(catalog, null, flat),
    restore = restorer(catalog, changes);
  const plain = child('plain', null),
    // The inventory makes the ID of a sign or a spot from its label: put the names back there too.
    scrambled = Object.fromEntries(Object.entries(child('renamed', changes)).map(([key, text]) => [restore(key), text]));
  const different = [];
  let same = 0,
    moved = 0;
  for (const [key, was] of Object.entries(plain)) {
    if (!Object.hasOwn(scrambled, key)) continue;
    const now = restore(scrambled[key]);
    if (scrambled[key] !== was) moved++;
    if (now === was) same++;
    else different.push({ key, was, now });
  }
  // A name that is typed out instead of being read from the catalog stays behind after a rename.
  // Reported, not failed: a short name is often an ordinary word too (Red, Cut, Gym).
  const typed = [];
  if (args.includes('--typed')) {
    const groups = new Set(['species', 'people', 'places', 'badges', 'trainers', 'trainerClasses', 'items', 'moves', 'terms']);
    const old = plainNames(catalog).filter(([address, value]) => groups.has(address.split('.')[0]) && value.length >= 4);
    const word = new RegExp(`(?<![\\p{L}\\p{N}])(${[...new Set(old.map(([, v]) => v))].sort((a, b) => b.length - a.length).map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
    for (const [key, text] of Object.entries(scrambled)) {
      if (key.startsWith('save/') || key.startsWith('ids/')) continue;
      const shown = text.replace(/<[^>]*>/g, ' '); // not IDs in data- attributes
      const hits = [...new Set([...shown.matchAll(word)].map((m) => m[0]))];
      if (hits.length) typed.push({ key, hits, text: shown.slice(0, 200) });
    }
  }
  return {
    texts: Object.keys(plain).length,
    same,
    moved,
    different,
    typed,
    missing: Object.keys(plain).filter((k) => !Object.hasOwn(scrambled, k)),
    extra: Object.keys(scrambled).filter((k) => !Object.hasOwn(plain, k)),
    renamed: Object.keys(changes).length,
  };
}

// ---- the suite on a renamed working tree -------------------------------------------------------
// By entry, not by what it says today: Pikachu, Geodude, Pewter, Pallet, Oak, Red, Blue, Brock,
// Misty, Kanto, Rocket, Potion, Tackle and Boulder as they were first called.
const mustInclude = [
  'species.pikachu', 'species.geodude', 'places.pewter', 'places.pallet', 'people.oak', 'people.red', 'people.blue',
  'people.brock', 'people.misty', 'terms.kanto', 'terms.rocket', 'items.potion', 'moves.tackle', 'badges.boulder',
];
/** The 14 names a rename is sure to touch, and others spread evenly over the whole catalog. */
export function pick(catalog, count = 40) {
  const all = plainNames(catalog),
    chosen = new Set(mustInclude);
  for (let i = 0; chosen.size < count && i < all.length * 2; i++) chosen.add(all[Math.floor(((i * 37 + 11) % all.length))][0]);
  return chosen;
}
function suite(everything, flat) {
  // After `--`: the test files to run instead of the whole suite (while working on one of them).
  const only_tests = args.includes('--') ? args.slice(args.indexOf('--') + 1) : ['tests', 'src'];
  const original = readFileSync(catalogPath); // bytes, to put back exactly
  const catalog = JSON.parse(original.toString('utf8')),
    only = everything || flat ? null : pick(catalog),
    changes = renames(catalog, only, flat);
  for (const address of only ?? []) if (!Object.hasOwn(changes, address)) throw new Error(`Cannot rename ${address}`);
  const next = structuredClone(catalog);
  for (const [address, value] of Object.entries(changes)) {
    const [group, key] = address.split('.');
    next[group][key] = value;
  }
  let code = 1;
  const restoreFile = () => writeFileSync(catalogPath, original);
  process.on('SIGINT', () => {
    restoreFile();
    process.exit(130);
  });
  try {
    writeFileSync(catalogPath, JSON.stringify(next, null, 2) + '\n');
    console.log(`Renamed ${Object.keys(changes).length} names in the working tree:`);
    console.log(Object.entries(changes).slice(0, 60).map(([address, value]) => `  ${address}: ${english(catalog, catalogValue(catalog, address))} → ${value}`).join('\n'));
    const run = Bun.spawnSync([process.execPath, 'test', ...only_tests], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
    const text = run.stdout.toString() + run.stderr.toString();
    if (args.includes('--log')) writeFileSync(args[args.indexOf('--log') + 1], text);
    const failed = [...new Set(text.split('\n').filter((line) => line.startsWith('(fail)')))];
    for (const line of failed) console.log(line);
    console.log(text.split('\n').filter((line) => /^\s*\d+ (pass|fail)$|^Ran \d+ tests/.test(line)).join('\n'));
    code = run.exitCode;
  } finally {
    restoreFile();
  }
  const back = readFileSync(catalogPath).equals(original),
    diff = Bun.spawnSync(['git', 'diff', '--stat', '--', 'src/locales/names/copy.en.json'], { cwd: root }).stdout.toString().trim();
  console.log(back ? 'The catalog is back, byte for byte.' : 'THE CATALOG WAS NOT RESTORED.');
  if (diff) console.log(`git diff --stat is not empty for the catalog (it was changed before the drill?):\n${diff}`);
  process.exit(code || (back ? 0 : 1));
}
const catalogValue = (catalog, address) => {
  const [group, key] = address.split('.');
  return catalog[group][key];
};

if (import.meta.main) {
  if (args[0] === '--render') {
    const changes = args[1] === 'renamed' ? JSON.parse(await Bun.stdin.text()) : null;
    writeFileSync(args[2], JSON.stringify(await render(changes)));
    process.exit(0); // modules of the game may leave timers behind
  } else if (args.includes('--suite')) suite(args.includes('--all'), args.includes('--flat'));
  else {
    const r = drill(args.includes('--flat'));
    console.log(`Renamed ${r.renamed} names in memory. Rendered ${r.texts} texts; ${r.moved} of them show a renamed name.`);
    console.log(`${r.same} read exactly as before once the names are put back.`);
    for (const [label, keys] of [['only without the rename', r.missing], ['only with the rename', r.extra]])
      if (keys.length) console.log(`${keys.length} ${label}:\n${keys.slice(0, 40).map((k) => `  ${k}`).join('\n')}`);
    if (r.different.length) {
      console.log(`${r.different.length} differ:`);
      for (const d of r.different.slice(0, args.includes('--list') ? Infinity : 25)) {
        const at = [...d.was].findIndex((c, i) => c !== [...d.now][i]),
          from = Math.max(0, at - 50);
        console.log(`  ${d.key}\n    was: ${d.was.slice(from, from + 150).replace(/\n/g, '\\n')}\n    now: ${d.now.slice(from, from + 150).replace(/\n/g, '\\n')}`);
      }
    }
    if (r.typed.length) {
      console.log(`${r.typed.length} texts still show an old name after the rename (typed out, or an ordinary word):`);
      for (const t of r.typed) console.log(`  ${t.key}\t${t.hits.join(', ')}`);
    }
    const failed = r.different.length + r.missing.length + r.extra.length;
    console.log(failed ? `FAILED: ${failed} texts depend on what a name says.` : 'OK: a rename changes nothing but the names.');
    process.exit(failed ? 1 : 0);
  }
}
