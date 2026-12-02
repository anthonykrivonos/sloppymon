// Town interiors read their text from src/locales/world/interiors.en.json (list A of
// docs/copy-split.md). These are the conversions most likely to go wrong: values put into a
// message, names nested inside a sentence, capitals made from a name, and the two spot names
// that the Pallet opening still uses as identifiers.
import { describe, expect, test } from 'bun:test';
import { buildings } from '../src/atlas.js';
import { floorsOf, interiorFor } from '../src/interiors.js';
import { undergroundRoom } from '../src/interiors/route-services.js';
import { redsRoom } from '../src/interiors/upstairs.js';
import { overrideCopy } from '../src/locales/messages.js';
import { copy } from '../src/locales/world/index.js';
import { itemName, personName, speciesName, term } from '../src/locales/names/index.js';
import interiors from '../src/locales/world/interiors.en.json';

import * as N from '../src/locales/names/index.js';
import { composites } from './composites.js';
const find = (id) => buildings.find((b) => b.id === id);
const spot = (room, prompt) => room.spots.find((s) => s.prompt === prompt);
const says = (room, name) => room.cast.find((c) => c.name === name)?.text;
// A room straight from its design, not from the cache of built rooms: what the builder was told.
const fresh = (room) => room.obj.userData;

describe('town interiors read from the catalog', () => {
  test('the rooms say what they said before', () => {
    const center = interiorFor(find('center-pewter'), 1);
    expect(spot(center, 'Read the notice board').text).toBe(
      `“Lost: one ${N.speciesName('Slowpoke')}. Answers to anything, eventually.” “${N.term('trainer')}s: your team is healed free of charge, as often as you need.”`,
    );
    expect(spot(center, `Use the ${N.term('pc')}`).name).toBe(N.term('storageSystem'));
    expect(says(center, 'Hiker')).toBe(
      `${N.personName('Brock')}’s rocks shrug off a spark. Kicks and vines are what they fear. I learned that the slow way.`,
    );
    expect(says(interiorFor(find('league-center'), 1), 'Black Belt')).toBe(
      `${N.personName('Bruno')} is second in the ${N.term('league')}. He trains ${N.speciesName('Onix')} alongside his ${N.typeName('fighting')} ${N.term('sloppymon')}.`,
    );
    const rival = interiorFor(find('rival-home'), 1);
    expect(spot(rival, 'Look at the trophies').name).toBe(`${N.personName('Blue')}’s trophies`);
    expect(spot(rival, 'Look up the stairs').text).toBe(
      `${N.personName('Blue')}’s room is upstairs. A sign hangs on the banister: KEEP OUT. ESPECIALLY ${N.personName('Red').toUpperCase()}.`,
    );
    const prizes = interiorFor(find('prize-corner'), 1).spots.filter((s) => s.prompt === 'Look at the prize');
    expect(prizes.map((s) => s.name)).toEqual(['Abra', 'Clefairy', 'Porygon']); // species IDs
    expect(prizes[2].text).toBe(
      `A ${N.term('ball')} under two locks. The card says ${N.speciesName('Porygon').toUpperCase()}. The price has more figures than the card has room for.`,
    );
    const silph = find('silph');
    expect(spot(interiorFor(silph, 2), 'Look at the screen').text).toBe(
      `A spreadsheet: ${N.itemName('Potion').toUpperCase()} sales by town. Somebody has added a row at the bottom in red: ${N.itemName('Master Ball').toUpperCase()}, units: 1.`,
    );
    expect(spot(interiorFor(silph, 4), 'Try the door').text).toBe(`The reader blinks red: ${N.itemName('Card Key').toUpperCase()} REQUIRED.`);
    expect(says(interiorFor(silph, 1), 'Receptionist')).toStartWith(`Welcome to ${N.placeName('Silph')} Co. All appointments are cancelled today.`);
    expect(spot(interiorFor(find('mansion'), 3), 'Look at the key').text).toStartWith(`A heavy key on a tag: ${N.term('gym').toUpperCase()}. ${N.personName('Blaine')}’s, then.`);
    expect(spot(interiorFor(find('museum'), 1), 'Look at the desk').text).toStartWith(`“Admission ${N.term('currency')}50. Children and ${N.speciesName('Pikachu')} free.”`);
  });

  test('the underground paths name their routes in prompts, and the room label stays a place ID', () => {
    for (const [here, there] of [[5, 6], [6, 5], [7, 8], [8, 7]]) {
      const b = find(`underground-${here}`);
      expect(floorsOf(b)).toBe(2);
      const lobby = interiorFor(b, 1),
        path = interiorFor(b, 2);
      expect(lobby.spots.map((s) => s.prompt)).toEqual([`Descend to the path for ${N.placeName(`Route ${there}`)}`]);
      expect(path.spots.map((s) => s.prompt).sort()).toEqual([`Climb to ${N.placeName(`Route ${here}`)}`, `Climb to ${N.placeName(`Route ${there}`)}`].sort());
      const low = Math.min(here, there);
      expect(path.label).toBe(`Underground Path · Routes ${low}–${low + 1}`);
    }
    expect(copy('routeServices.plateTo', { route: 'ROUTE 6' })).toBe('TO ROUTE 6');
    expect(() => copy('routeServices.climbPrompt')).toThrow('Missing value {{route}}');
  });

  test('capitals on signs, cards and plates are made from the names', () => {
    expect(copy('center.signTitle')).toBe(`${N.term('monEtched')} CENTER`);
    expect(copy('center.signService', { region: term('kanto').toUpperCase() })).toBe(`${N.term('kanto').toUpperCase()} HEALTH SERVICE`);
    expect(copy('museum.signTitle', { town: 'PEWTER' })).toBe('PEWTER MUSEUM');
    expect(copy('museum.aerodactylCaptionNumber', { item: itemName('amber').toUpperCase() })).toBe(`${N.itemName('Old Amber').toUpperCase()} / 142`);
    expect(copy('museum.kabutopsCaptionNumber', { item: itemName('dome').toUpperCase() })).toBe(`${N.itemName('Dome Fossil').toUpperCase()} / 141`);
    expect(copy('instruments.recoveryModel', { region: term('kanto').toUpperCase() })).toBe(`${N.term('kanto').toUpperCase()}  /  RU-6`);
    expect(copy('places.copycatDollsText')).toContain(`labelled ${N.copy('items.dollCaps')}, and is empty.`);
  });

  test('a rename reaches the sentences, the prompts and the capitals of a room built afterwards', () => {
    const undo = overrideCopy({
      ...composites,
      'names:people.red': 'Ash',
      'names:people.mom': 'Delia',
      'names:species.pikachu': 'Sparky',
      'names:species.porygon': 'Polygon',
      'names:places.route6': 'Trail 6',
      'names:places.pallet': 'Maple',
      'names:terms.pc': 'Terminal',
      'names:terms.ball': 'Catch Ball',
      'names:items.potion': 'Tonic',
      'names:people.koichi': 'Kenji',
      'names:badges.thunder': 'Volt',
      'names:statuses.poison': 'venom',
    });
    try {
      const room = fresh(redsRoom());
      const by = (prompt) => room.spots.find((s) => s.prompt === prompt);
      expect(by('Use the Terminal').name).toBe('Ash’s Terminal');
      expect(by('Look at the bed').text).toBe('Made, and tucked in tight. Delia has been in again. Under the pillow: a spare cap.');
      expect(by('Look out of the window').text).toStartWith('Maple Town from above:');
      expect(by('Play the console').text).toContain('but Sparky is tapping its foot by the stairs.');
      const lobby = fresh(undergroundRoom(find('underground-5'), 1, [5, 6]));
      expect(lobby.spots.map((s) => s.prompt)).toEqual(['Descend to the path for Trail 6']);
      expect(copy('shops.prizeCornerPorygon', { species: speciesName('Porygon').toUpperCase() })).toContain('A Catch Ball under two locks. The card says POLYGON.');
      expect(copy('cottages.rivalStairsText', { player: personName('Red').toUpperCase() })).toEndWith('KEEP OUT. ESPECIALLY ASH.');
      expect(copy('people.martViridianLass')).toBe('Catch Balls first, Tonics second. That is the whole secret of a first journey.');
      expect(copy('places.dojoHitmonleePrizeText')).toContain('Master Kenji decides.');
      expect(personName('Karate Master Koichi')).toBe(`${N.trainerClassName('Karate Master')} Kenji`);
      expect(copy('houses.badgesText')).toStartWith(`${N.badgeShortName('Boulder Badge')}, ${N.badgeShortName('Cascade Badge')}, Volt, ${N.badgeShortName('Rainbow Badge')}, ${N.badgeShortName('Soul Badge')}, ${N.badgeShortName('Marsh Badge')}, ${N.badgeShortName('Volcano Badge')}, ${N.badgeShortName('Earth Badge')}: all eight`);
      expect(copy('cottages.schoolConditionsText')).toStartWith(`The five conditions: ${N.statusName('sleep')}, venom, ${N.statusName('paralysis')}, ${N.statusName('burn')}, ${N.statusName('freeze')}.`);
      // The stones of the department store are not the badge of the same word.
      expect(copy('department.groundStonesText')).toStartWith('Fire, Water, Thunder, Leaf and Moon: five stones');
    } finally {
      undo();
    }
    expect(fresh(redsRoom()).spots.find((s) => s.action === 'storage').name).toBe(`${N.personName('Red')}’s ${N.term('pc')}`);
  });

  test('the Pallet opening knows its two spots by what they are; their names come from the catalog', () => {
    // src/story/pallet-play.js looks for `thing`, never for what a spot is called.
    const spots = fresh(redsRoom()).spots,
      names = spots.map((s) => s.name);
    expect(spots.filter((s) => s.thing).map((s) => s.thing)).toEqual(['console', 'basket']);
    expect(spots.find((s) => s.thing === 'basket').name).toBe(`${N.speciesName('Pikachu')}’s basket`);
    expect(spots.find((s) => s.thing === 'console').name.trim().length).toBeGreaterThan(0);
    const home = find('home');
    expect(interiorFor(home, 2).spots.map((s) => s.name)).toEqual(names);
  });

  test('every message of the interiors catalog is a group of its source module', () => {
    expect(Object.keys(interiors)).toEqual([
      'places', 'cottages', 'shops', 'houses', 'department', 'silph', 'museum', 'mansion', 'people', 'lab',
      'safari', 'center', 'upstairs', 'homes', 'mart', 'ceruleanCave', 'kit', 'instruments', 'routeServices',
    ]);
    for (const [group, entries] of Object.entries(interiors))
      for (const [key, message] of Object.entries(entries)) {
        expect(key, `${group}.${key}`).toMatch(/^[a-z][A-Za-z0-9]*$/);
        // a name is nested, never a value typed into the catalog of another area
        expect(message, `${group}.${key}`).not.toMatch(/\$t\((?!names:)/);
      }
  });
});
