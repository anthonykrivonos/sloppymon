// Guards for the locale catalogs (docs/LOCALIZATION.md): missing copy throws, every key and
// value the game uses exists, every name the game can show is in the names catalog, a rename
// in the catalog reaches the screen without touching IDs or saves, and no new English is
// written inline in the source.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createMessages, overrideCopy } from '../src/locales/messages.js';
import { catalogs } from '../src/locales/catalogs.js';
import * as names from '../src/locales/names/index.js';
import { copy as uiCopy } from '../src/locales/ui/index.js';
import { copy as storyCopy } from '../src/locales/story/index.js';
import {
  allCopyUsages,
  allMessages,
  catalogFiles,
  lookups,
  nestedKeys,
  placeholders,
  root,
} from '../tools/copy-catalog.js';
import { compareBaselines, lintSource } from '../tools/copy-lint.js';
import { listOf, lists } from '../tools/copy-lists.js';
import { i18n, locale } from '../src/locales/messages.js';
import { GYMS, MOVES, SPECIES, BIOMES, TRAINERS, SHOP } from '../src/core/content.js';
import { deserialize, serialize } from '../src/core/game.js';
import { temperaments } from '../src/core/temperament.js';
import { MOVE_SCORES } from '../src/moves/scores.js';
import { towerTrainers, oldChannelerAwards } from '../src/story/tower-plan.js';
import { buildings, people, routes, towns, placeAt } from '../src/atlas.js';
import { floorsOf, interiorFor, trainersIn } from '../src/interiors.js';
import { sites, expeditionRoom } from '../src/expeditions.js';
import { bagPage, dexPage, keyItems, partyPage, trainerPage } from '../src/ui/roster.js';
import { bindLavender } from '../src/lavender.js';
import { specimenHabitats, specimenTypes } from '../src/specimen.js';
import { battleSlate } from '../src/presentation/battle-slate.js';

import * as N from '../src/locales/names/index.js';
import { composites } from './composites.js';
const {
  NAME_KEYS,
  SPECIES_KEYS,
  MOVE_KEYS,
  PERSON_KEYS,
  speciesName,
  moveName,
  itemName,
  typeName,
  statusName,
  statusCode,
  temperamentName,
  badgeName,
  badgeShortName,
  personName,
  trainerClassName,
  placeName,
  term,
  displayName,
} = names;
const plural = /_(zero|one|two|few|many|other)$/;
const messages = allMessages();
const usages = allCopyUsages();
import { asWrittenToday } from './fixtures/pilot.js';
const fixture = readFileSync(join(root, 'tests/fixtures/pre-locales-save.json'), 'utf8').trim();
// The fixture holds none of the strings the version 2 migration renames. Written back today it
// is the same save as version 2, with each move's numbers as the move table now has them (no
// number of a move is read from a save) and a fight's newer optional fields at their neutral
// values: tests/fixtures/pilot.js says exactly which.
const written = JSON.stringify(asWrittenToday(JSON.parse(fixture)));

describe('the message reader', () => {
  // A catalog of its own, so that nothing here depends on (or adds to) the game's text.
  const probe = createMessages(
    'probe',
    { greet: { hello: 'Hello {{who}}, meet $t(names:species.pikachu)!', plain: 'OAK: That one. a.b' } },
    {
      greet: { caught_one: '{{count}} $t(names:terms.sloppymon) caught', caught_other: '{{count}} $t(names:terms.sloppymon) were caught' },
      broken: { nest: 'See $t(names:species.missingno).' },
    },
  );
  test('fills {{value}}, picks plurals and resolves a name from another area', () => {
    expect(probe.copy('greet.hello', { who: 'Red' })).toBe(`Hello Red, meet ${N.speciesName('Pikachu')}!`);
    expect(probe.copy('greet.caught', { count: 1 })).toBe(`1 ${N.term('sloppymon')} caught`);
    expect(probe.copy('greet.caught', { count: 3 })).toBe(`3 ${N.term('sloppymon')} were caught`);
    expect(probe.copy('greet.plain')).toBe('OAK: That one. a.b');
    expect(probe.has('greet.caught')).toBe(true);
    expect(probe.has('greet.nothing')).toBe(false);
  });
  test('a missing key, a missing nested name and a missing value all throw instead of showing the key', () => {
    expect(() => probe.copy('greet.nothing')).toThrow('Missing en copy for probe:greet.nothing');
    expect(() => probe.copy('species.pikachu')).toThrow('Missing en copy');
    expect(() => probe.copy('broken.nest')).toThrow('Missing en copy for names:species.missingno');
    expect(() => probe.copy('greet.hello')).toThrow('Missing value {{who}}');
    expect(() => uiCopy('fight.noSuchLine')).toThrow('Missing en copy for ui:fight.noSuchLine');
    expect(() => speciesName('Missingno')).toThrow('Unknown species "Missingno"');
    expect(() => term('noSuchTerm')).toThrow('Missing en copy for names:terms.noSuchTerm');
  });
  test('a value is text, never a second template', () => {
    expect(probe.copy('greet.plain', { extra: '{{who}}' })).toBe('OAK: That one. a.b');
    expect(() => createMessages('probe', {})).toThrow('defined twice');
    expect(() => createMessages('probe2', { a: { b: 'x' } }, { a: { b: 'y' } })).toThrow('two catalog files');
    expect(() => createMessages('probe3', { a: { b: 1 } })).toThrow('must be a string');
  });
  test('an in-memory override changes what is read and can be undone', () => {
    const was = speciesName('Pikachu');
    expect(was).not.toBe('Sparky');
    const undo = overrideCopy({ 'names:species.pikachu': 'Sparky' });
    try {
      expect(probe.copy('greet.hello', { who: 'Red' })).toBe('Hello Red, meet Sparky!');
      expect(speciesName('Pikachu')).toBe('Sparky');
    } finally {
      undo();
    }
    expect(speciesName('Pikachu')).toBe(was);
    expect(() => overrideCopy({ 'names:species.missingno': 'x' })).toThrow('Missing en copy');
  });
});

describe('the catalogs', () => {
  test('seven areas; groups and keys are camelCase; every message is a string that renders', () => {
    // The seventh, site, is the public pages around the game (docs/SEO.md); the game does not import it.
    expect(Object.keys(catalogs)).toEqual(['names', 'ui', 'battle', 'story', 'world', 'system', 'site']);
    for (const m of messages) {
      expect(m.group, `${m.area}:${m.key}`).toMatch(/^[a-z][A-Za-z0-9]*$/);
      expect(m.name.replace(plural, ''), `${m.area}:${m.key}`).toMatch(/^[a-z][A-Za-z0-9]*$/);
      const values = Object.fromEntries(placeholders(m.message).map((n) => [n, `‹${n}›`]));
      const text = i18n.t(m.base, { ...values, count: 2, ns: m.area, lng: locale });
      expect(text, `${m.area}:${m.key}`).not.toMatch(/\$t\(|{{/);
    }
  });
  test('every nested reference names an existing message; plurals come as _one and _other', () => {
    const known = new Set(messages.map((m) => `${m.area}:${m.key}`));
    for (const m of messages) {
      for (const n of nestedKeys(m.message)) expect(known.has(`${n.area}:${n.key}`), `${m.area}:${m.key} → ${n.area}:${n.key}`).toBe(true);
      expect((m.message.match(/\$t\(/g) || []).length, `${m.area}:${m.key} nests a key written in another form`).toBe(nestedKeys(m.message).length);
      if (plural.test(m.key))
        for (const form of ['one', 'other']) expect(known.has(`${m.area}:${m.base}_${form}`), `${m.area}:${m.base}_${form}`).toBe(true);
    }
  });
  test('every catalog file belongs to its area folder and a message is written once', () => {
    const seen = new Map();
    for (const { area, file, resource } of catalogFiles()) {
      expect(Object.keys(catalogs), file).toContain(area);
      for (const [group, entries] of Object.entries(resource))
        for (const key of Object.keys(entries)) {
          const at = `${area}:${group}.${key}`;
          expect(seen.get(at), `${at} is in ${seen.get(at)} and ${file}`).toBeUndefined();
          seen.set(at, file);
        }
    }
    expect(seen.size).toBe(messages.length);
  });
});

describe('what the game reads', () => {
  const byArea = (area) => new Map(messages.filter((m) => m.area === area).map((m) => [m.key, m]));
  test('every copy() key exists and is given exactly the values its message declares', () => {
    const problems = [];
    for (const u of usages.filter((u) => u.area)) {
      const at = `${u.file}:${u.line}`;
      if (u.dynamic) {
        problems.push(`${at} computes its key: write copy('group.key') with a literal key`);
        continue;
      }
      const table = byArea(u.area);
      const forms = [...table.values()].filter((m) => m.key === u.key || (m.base === u.key && m.key !== u.key));
      if (!forms.length) {
        problems.push(`${at} reads ${u.area}:${u.key}, which is not in the catalog`);
        continue;
      }
      if (u.values === null) continue; // values built elsewhere: the reader itself throws when one is missing
      const isPlural = forms.some((m) => m.key !== u.key);
      const declared = new Set(forms.flatMap((m) => placeholders(m.message)));
      if (isPlural) declared.add('count');
      for (const name of declared) if (!u.values.includes(name)) problems.push(`${at} ${u.area}:${u.key} is not given {{${name}}}`);
      for (const name of u.values) if (!declared.has(name)) problems.push(`${at} ${u.area}:${u.key} is given ${name}, which the message does not use`);
    }
    expect(problems).toEqual([]);
  });
  test('every ID written out in a name lookup is registered', () => {
    const problems = [];
    for (const u of usages.filter((u) => u.lookup && u.id !== null)) {
      try {
        names[u.lookup](u.id);
        if (u.lookup === 'displayName' && !names.isName(u.id)) throw new Error(`"${u.id}" is not a name ID`);
      } catch (e) {
        problems.push(`${u.file}:${u.line} ${u.lookup}: ${e.message}`);
      }
    }
    expect(problems).toEqual([]);
    expect(lookups.every((name) => typeof names[name] === 'function')).toBe(true);
  });
  test('no message is left unused', () => {
    // names is the rename surface: an entry is reachable by its ID, by a lookup variant, by
    // term(), or nested in another message. Everywhere else a message must be read by copy().
    const nested = new Set(messages.flatMap((m) => nestedKeys(m.message).map((n) => `${n.area}:${n.key}`)));
    const byId = new Set(Object.values(NAME_KEYS).flatMap((map) => Object.values(map)));
    const read = new Set(usages.filter((u) => u.area && !u.dynamic).map((u) => `${u.area}:${u.key}`));
    const unused = [];
    for (const m of messages) {
      const at = `${m.area}:${m.key}`;
      if (m.area === 'names') {
        const variant =
          (m.group === 'statuses' && m.name.endsWith('Code') && byId.has(`statuses.${m.name.slice(0, -4)}`)) ||
          (m.group === 'badges' && byId.has(`badges.${m.name}Badge`)) ||
          m.group === 'terms';
        if (!byId.has(m.key) && !nested.has(at) && !variant) unused.push(at);
      } else if (!read.has(at) && !read.has(`${m.area}:${m.base}`) && !nested.has(at)) unused.push(at);
    }
    expect(unused).toEqual([]);
  });
});

describe('the names catalog', () => {
  test('every ID maps to an existing entry that says something; an ID is never assumed to be its name', () => {
    for (const [group, map] of Object.entries(NAME_KEYS))
      for (const [id, path] of Object.entries(map)) {
        expect(names.has(path), `${group} "${id}" → ${path}`).toBe(true);
        // What the entry says is the catalog's business: only that it says something.
        expect(names.copy(path).trim().length, `${group} "${id}"`).toBeGreaterThan(0);
      }
    expect(Object.keys(SPECIES_KEYS)).toHaveLength(151);
    expect(Object.keys(MOVE_KEYS)).toHaveLength(165);
    expect(new Set(Object.values(SPECIES_KEYS)).size).toBe(151);
    expect(SPECIES_KEYS['Mr. Mime']).toBe('species.mrMime');
    expect(SPECIES_KEYS['Nidoran♀']).toBe('species.nidoranF');
    expect(SPECIES_KEYS['Nidoran♂']).toBe('species.nidoranM');
    expect(SPECIES_KEYS["Farfetch'd"]).toBe('species.farfetchd');
    expect(MOVE_KEYS['Thunder Shock']).toBe('moves.thunderShock');
    expect(PERSON_KEYS['Bug Catcher Ashby']).toBe('trainers.bugCatcherAshby');
  });
  test('each lookup reads the catalog entry its ID is registered under', () => {
    const at = (path) => names.copy(path); // what the catalog says today, whatever that is
    expect(speciesName('Pikachu')).toBe(at('species.pikachu'));
    expect(moveName('Soft-Boiled')).toBe(at('moves.softBoiled'));
    // A bag key, the shop's name for it and its English ID are three IDs of one entry.
    expect([itemName('balls'), itemName('potions'), itemName('Sloppy Ball')]).toEqual([at('items.ball'), at('items.potion'), at('items.ball')]);
    expect(itemName('balls')).toBe(itemName(SHOP.balls.name));
    expect(itemName('potions')).toBe(itemName(SHOP.potions.name));
    expect(['map', 'parcel', 'flute', 'ticket', 'cut', 'lift-key', 'scope', 'helix', 'dome', 'amber'].map(itemName)).toEqual(
      ['Town Map', 'Oak’s Parcel', 'Sloppy Flute', 'S.S. Ticket', 'HM01 · Cut', 'Lift Key', 'Silph Scope', 'Helix Fossil', 'Dome Fossil', 'Old Amber'].map(itemName),
    );
    expect([typeName('electric'), typeName('typeless')]).toEqual([at('types.electric'), at('types.typeless')]);
    // A status has a name and a three-letter tag, each its own entry.
    expect([statusName('sleep'), statusCode('sleep'), statusCode('fainted')]).toEqual([at('statuses.sleep'), at('statuses.sleepCode'), at('statuses.faintedCode')]);
    expect(temperaments.map(temperamentName)).toEqual(temperaments.map((t) => at(names.TEMPERAMENT_KEYS[t])));
    // A badge has its full name and the one word of the Trainer Card.
    expect([badgeName('Boulder Badge'), badgeShortName('Boulder Badge')]).toEqual([at('badges.boulderBadge'), at('badges.boulder')]);
    expect(GYMS.map((g) => badgeShortName(g.badge))).toEqual(GYMS.map((g) => at(names.BADGE_KEYS[g.badge].replace(/Badge$/, ''))));
    expect(personName('Professor Oak')).toBe(at('people.professorOak'));
    expect(personName('Chansey')).toBe(at('species.chansey')); // a SloppyMon standing in a room
    expect(trainerClassName('Bug Catcher')).toBe(at('trainerClasses.bugCatcher'));
    expect(placeName('Route 24 · Nugget Bridge')).toBe(at('places.route24NuggetBridge'));
    const terms = ['sloppymon', 'ball', 'dex', 'monCenter', 'mart', 'teamRocket', 'currency'];
    expect(terms.map(term)).toEqual(terms.map((key) => at(`terms.${key}`)));
    expect(displayName('Bookcase')).toBe('Bookcase'); // not a name: shown as written
    expect(displayName('Mr. Fuji')).toBe(personName('Mr. Fuji'));
  });
  test('everything the rules and the world can name is registered', () => {
    // A lookup throws on an ID that is not registered. What each says is not checked here.
    const said = (text, what) => expect(typeof text === 'string' && text.trim().length > 0, what).toBe(true);
    for (const id of Object.keys(SPECIES)) said(speciesName(id), id);
    for (const id of [...Object.keys(MOVES), ...Object.keys(MOVE_SCORES)]) said(moveName(id), id);
    for (const s of Object.values(SPECIES)) for (const t of s.types) said(typeName(t), t);
    for (const m of Object.values(MOVES)) said(typeName(m.type), m.type);
    for (const g of GYMS) said(badgeName(g.badge), g.badge);
    for (const b of Object.values(BIOMES)) said(placeName(b.name), b.name);
    for (const t of [...Object.values(TRAINERS), ...towerTrainers]) said(personName(t.name), t.name);
    for (const [name] of Object.values(oldChannelerAwards)) said(personName(name), name);
    for (const t of towns) said(placeName(t.name), t.id);
    for (const r of routes) said(placeName(r.name), r.name);
    for (const p of people) said(personName(p.name), p.id);
    for (const s of sites) said(placeName(s.area), s.id);
    for (const [x, z] of [[0, 96], [0, 70], [132, -100], [-91, -61], [200, -80]]) said(placeName(placeAt(x, z).name), `${x},${z}`);
    // Whoever keeps a room (main.js `noun`) and every speaker ID the scenes pass to a lookup.
    const keepers = /const noun = \{([\s\S]*?)\};/.exec(readFileSync(join(root, 'src/main.js'), 'utf8'))[1];
    const nouns = [...keepers.matchAll(/:\s*'([^']+)'/g)].map((m) => m[1]);
    expect(nouns.length).toBeGreaterThanOrEqual(9);
    for (const id of nouns) said(personName(id), id);
    const cave = expeditionRoom({ flags: { champion: true }, dex: { caught: [] } }, 'cerulean-cave');
    for (const b of [...buildings, cave]) {
      said(placeName(b.label), b.id);
      for (let floor = 1; floor <= floorsOf(b); floor++) {
        const room = interiorFor(b, floor);
        said(placeName(room.label), `${b.id}:${floor}`);
        for (const c of room.cast) said(personName(c.name), `${b.id}:${floor} ${c.name}`);
        for (const t of trainersIn(b, floor)) said(personName(t.name), t.id);
      }
    }
  });
});

describe('a rename in the names catalog', () => {
  const renames = {
    'names:species.pikachu': 'Sparky',
    'names:species.cubone': 'Marrow',
    'names:people.oak': 'Elm',
    'names:people.fuji': 'Fugue',
    'names:moves.thunderShock': 'Zap',
    'names:items.potion': 'Tonic',
    'names:places.pallet': 'Maple',
    'names:terms.sloppymon': 'MudMon',
    'names:terms.ball': 'Catch Ball',
    'names:badges.boulder': 'Pebble',
    'names:types.electric': 'Spark',
    'names:places.viridian': 'Verdant',
    'names:places.pewter': 'Slate',
    'names:people.surge': 'Volt',
    'names:people.brock': 'Flint',
    'names:terms.badge': 'Badge',
    'names:terms.gym': 'Gym',
    'names:terms.professor': 'Professor',
  };
  const lines = () => {
    const state = deserialize(fixture);
    const said = [];
    const tower = bindLavender({
      buildings: [{ id: 'lavender-home', door: { x: 0, z: 0 } }, { id: 'tower' }],
      game: () => ({ flags: { towerSpirit: true, towerRockets: true, fujiHome: false } }),
      field: () => ({}),
      where: () => ['tower', 7, { x: 0, z: 0 }],
      dialog: (speaker, text) => said.push(`${speaker}: ${text}`),
    });
    tower.act('company', { role: 'fuji' });
    return {
      state,
      roster: partyPage(state, {}),
      moves: partyPage(state, { section: 'summary', summary: 'moves' }),
      bag: bagPage(state, {}, { pocket: 'items' }),
      balls: bagPage(state, {}, { pocket: 'balls' }),
      card: trainerPage(state, { place: 'Pallet Town' }, {}),
      dex: dexPage(state, {}),
      battle: uiCopy('fight.whatWill', { species: speciesName(state.party[0].species).toUpperCase() }),
      dialogue: said[0],
      keyItem: keyItems({ flags: { parcel: true } }, {})[1][1],
      brand: term('sloppymon'),
      professor: personName('Professor Oak'),
      town: placeName('Pallet Town'),
      wild: battleSlate({ kind: 'wild', opponentId: 'wild', biome: 'forest', enemy: { species: 'Pikachu', level: 5 } }, 'somewhere'),
      gym: battleSlate({ kind: 'trainer', opponentId: 'gym-pewter', trainer: 'Lt. Surge', enemy: { species: 'Pikachu', level: 6 } }, 'somewhere'),
      specimen: [...specimenTypes('Pikachu'), ...specimenTypes('Charizard'), ...specimenHabitats('Caterpie')].join(' · '),
    };
  };
  test('shows everywhere, and leaves IDs, models and the save alone', () => {
    const before = lines(),
      was = speciesName('Pikachu');
    expect(before.roster).toContain(`<strong>${N.speciesName('Pikachu')}</strong>`);
    expect(before.moves).toContain(`<strong>${N.moveName('Thunder Shock')}</strong>`);
    expect(before.bag).toContain(`<b>${N.itemName('Potion')}</b>`);
    expect(before.balls).toContain(`<b>${N.itemName('Sloppy Ball')}</b>`);
    expect(before.card).toContain(`<span>${N.placeName('Pallet Town')}</span>`);
    expect(before.card).toContain(`title="${N.badgeName('Boulder Badge')} · ${N.personName('Brock')}"`);
    expect(before.card).toContain(`<small>${N.badgeShortName('Boulder Badge')}</small>`);
    expect(before.dex).toContain(`<b>${N.speciesName('Pikachu')}</b>`);
    expect(before.battle).toBe(`What will ${N.speciesName('Pikachu').toUpperCase()} do?`);
    expect(before.dialogue).toBe(`${N.personName('Mr. Fuji')}: ${N.speciesName('Cubone')}’s mother can rest now. Come down to my house with me.`);
    expect(before.keyItem).toBe(N.itemName('Oak’s Parcel'));
    expect([before.brand, before.professor, before.town]).toEqual([N.term('sloppymon'), N.personName('Professor Oak'), N.placeName('Pallet Town')]);
    expect([before.wild.name, before.wild.location]).toEqual([N.speciesName('Pikachu'), N.placeName('Viridian Forest')]);
    expect([before.gym.name, before.gym.location, before.gym.detail]).toEqual([N.personName('Lt. Surge'), N.placeName('Pewter Gym'), `${N.speciesName('Pikachu')} · Lv. 6`]);
    // The specimen card shows the catalog's type names in lower case, as it showed the type ids.
    expect(before.specimen).toBe(`${N.typeName('electric').toLowerCase()} · ${N.typeName('fire').toLowerCase()} · ${N.typeName('flying').toLowerCase()} · ${N.placeName('Viridian Forest')}`);
    for (const [id, s] of Object.entries(SPECIES)) expect(specimenTypes(id)).toEqual(s.types.map((t) => typeName(t).toLowerCase()));

    // The composite names (Professor Oak, Pewter Gym …) are stated too: a renamed name reaches them.
    const undo = overrideCopy({ ...composites, ...renames });
    try {
      const after = lines();
      expect(after.roster).toContain('<strong>Sparky</strong>');
      expect(after.roster).not.toContain(`>${was}<`);
      expect(after.roster).toContain('data-model="Pikachu"'); // the model is still looked up by ID
      expect(after.moves).toContain('<strong>Zap</strong>');
      expect(after.bag).toContain('<b>Tonic</b>');
      expect(after.balls).toContain('<b>Catch Ball</b>');
      expect(after.card).toContain('<span>Maple Town</span>');
      expect(after.card).toContain('title="Pebble Badge · Flint"');
      expect(after.card).toContain('<small>Pebble</small>');
      expect(after.dex).toContain('<b>Sparky</b>');
      expect(after.dex).toContain('data-val="Pikachu"'); // the entry is still chosen by ID
      expect(after.battle).toBe('What will SPARKY do?');
      expect(after.dialogue).toBe('Mr. Fugue: Marrow’s mother can rest now. Come down to my house with me.');
      expect(after.keyItem).toBe('Elm’s Parcel');
      expect([after.brand, after.professor, after.town]).toEqual(['MudMon', 'Professor Elm', 'Maple Town']);
      expect([after.wild.name, after.wild.location]).toEqual(['Sparky', 'Verdant Forest']);
      expect([after.gym.name, after.gym.location, after.gym.detail]).toEqual(['Lt. Volt', 'Slate Gym', 'Sparky · Lv. 6']);
      expect(after.specimen).toBe(`spark · ${typeName('fire').toLowerCase()} · ${typeName('flying').toLowerCase()} · Verdant Forest`);
      // The save made before the rename loads to the same state, with the same IDs, and is
      // written back byte for byte apart from the save version.
      expect(after.state).toEqual(before.state);
      expect(after.state.party[0].species).toBe('Pikachu');
      expect(after.state.party[0].moves[0].name).toBe('Thunder Shock');
      expect(after.state.badges).toEqual(['Boulder Badge', 'Cascade Badge']);
      expect(serialize(after.state)).toBe(written);
    } finally {
      undo();
    }
    expect(lines().roster).toContain(`<strong>${was}</strong>`);
  });
  test('a save written before the catalogs existed loads and is written back unchanged, as version 2', () => {
    const state = deserialize(fixture);
    expect(state).not.toBeNull();
    expect(written).not.toBe(fixture);
    expect(serialize(state)).toBe(written);
    expect(serialize(deserialize(written))).toBe(written);
    expect(state.battle.enemy.species).toBe('Mankey');
    expect(state.battle.log[0]).toBe('A wild Mankey appeared (Lv. 7)!');
    expect(state.party.map((m) => m.species)).toEqual(['Pikachu', 'Mr. Mime', "Farfetch'd", 'Nidoran♀']);
  });
  test('a scripted line read at run time follows the rename (story:lavender.fujiEscort)', () => {
    expect(storyCopy('lavender.fujiEscort')).toBe(`${N.speciesName('Cubone')}’s mother can rest now. Come down to my house with me.`);
  });
});

describe('the inline-text lint', () => {
  const run = (source) => lintSource('src/sample.js', source).map((f) => `${f.rule}: ${f.text}`);
  test('finds prose, markup, menu words and text written straight to the screen', () => {
    expect(run("const a = 'Would you like to save your game?';")).toEqual(['prose: Would you like to save your game?']);
    expect(run('const a = `${who} sent out ${mon}.`;')).toEqual(['prose: ${…} sent out ${…}.']);
    expect(run('const a = `<p class="q">Choose a SloppyMon.</p><b aria-label="Hit points">${x}</b>`;')).toEqual([
      'markup: Hit points',
      'markup: Choose a SloppyMon.',
    ]);
    expect(run("const rows = [['fight', 'FIGHT'], ['back', 'Back']];")).toEqual(['word: FIGHT', 'word: Back']);
    expect(run("node.textContent = ok ? 'done' : 'retry';")).toEqual(['sink: done', 'sink: retry']);
    expect(run("ui.toast('saved'); dialog('Mr. Fuji', text);")).toEqual(['sink: saved', 'sink: Mr. Fuji']);
    expect(run("el.setAttribute('aria-label', 'menu');")).toEqual(['sink: menu']);
    expect(run("const clause = ok ? 'joined your party' : 'was sent to your storage box';")).toHaveLength(2);
  });
  test('leaves IDs, catalog keys, errors, comparisons, selectors, shaders and identifier lists alone', () => {
    const quiet = `
      import { copy } from './locales/ui/index.js';
      import { personName } from './locales/names/index.js';
      const mon = createMonster('Mr. Mime', 5), move = MOVES['Thunder Shock'];
      const line = copy('fight.whatWill', { species: 'x' }), who = personName('Mr. Fuji');
      if (label === 'ROUTE 1' || kind !== 'Trail sign') throw new Error('Bad trainer id for this fight');
      console.warn('The save could not be read');
      node.querySelector('.pk-box .pk-line'); node.className = 'pk-box on';
      const kit = ['Thunder Shock>Thunderbolt@14', 'Quick Attack'], family = 'pikachu raichu magnemite';
      const mesh = 'raichu body', tokens = 'pk-box pk-btext', font = 'bold 41px system-ui';
      const glsl = \`uniform float uTime; void main() { gl_Position = vec4(0.0); }\`;
      const d = 'M4 12h15m-6-6 6 6-6 6', key = 'Enter', cue = 'SFX_GET_ITEM_1';
    `;
    expect(run(quiet)).toEqual([]);
  });
  test('the game has no inline text beyond the checked-in baselines, which only shrink', () => {
    const { fresh, counts } = compareBaselines();
    expect(fresh.map((f) => `${f.file}:${f.line} ${f.rule}: ${f.text}`)).toEqual([]);
    for (const list of Object.keys(lists)) expect(counts[list].findings).toBeLessThanOrEqual(counts[list].baseline);
    expect(listOf('src/interiors/mart.js')).toBe('a');
    expect(listOf('src/towns.js')).toBe('b');
    expect(listOf('src/interiors/tower.js')).toBe('b');
    expect(listOf('src/core/battle.js')).toBe('c');
    expect(listOf('src/interiors/gym-pewter.js')).toBe('c');
    expect(listOf('src/ui/roster.js')).toBe('d');
    expect(listOf('src/main.js')).toBe('d');
  });
});
