// A save written before the internal IDs lost the old franchise word (version 1) loads into the
// state it always gave, with only the renamed strings changed, and is stored back as version 2
// in both slots. docs/ID-MIGRATION.md.
//
// The old strings are built from parts here too: nothing in the repository spells them out.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  OLD_IDS,
  OLD_VERSION,
  RENAMED_VERSION,
  renameId,
  renameWords,
  upgradeGame,
  upgradeJourney,
} from '../src/core/save-migration.js';
import { journeyStore, fromNewerEdition, JOURNEY, PREVIOUS } from '../src/journey-store.js';
import { createGame, createMonster, deserialize, interact, serialize, VERSION } from '../src/core/game.js';
import { fieldBook } from '../src/fieldbook.js';
import { readInduction } from '../src/hall-record.js';
import { fieldFlute, readLavenderLegacy } from '../src/lavender.js';
import { keyItems } from '../src/ui/roster.js';
import { towerLocation } from '../src/story/tower-save.js';
import { TOWER_LAYOUT } from '../src/story/tower-plan.js';
import { buildings } from '../src/atlas.js';
import { itemName, term } from '../src/locales/names/index.js';
import { overrideCopy } from '../src/locales/messages.js';
import pallet from '../tools/pallet-legacy-example.json';
import celadon from '../tools/celadon-legacy-scope-example.json';
import tower from '../tools/tower7-03-examples.json';

const root = join(import.meta.dir, '..');
const preLocales = readFileSync(join(root, 'tests/fixtures/pre-locales-save.json'), 'utf8').trim();
const [OLD_LAB] = Object.keys(OLD_IDS),
  NEW_LAB = OLD_IDS[OLD_LAB];
const P = 'Pok',
  CAPS = 'POK';
const oldMon = `${P}émon`,
  oldBall = `${P}é Ball`,
  oldDex = `${P}édex`;

/** A state of today, as an edition before the migration would have written it. */
const asOld = (g, change = () => {}) => {
  const data = JSON.parse(serialize(g));
  data.version = OLD_VERSION;
  change(data);
  return JSON.stringify(data);
};
const withVersion = (raw, version) => JSON.stringify({ ...JSON.parse(raw), version });
function registered() {
  const g = createGame();
  interact(g, 'mart');
  interact(g, 'oak');
  return g;
}
function memory(entries = {}) {
  const data = new Map(Object.entries(entries));
  return {
    data,
    writes: [],
    fail: new Set(),
    getItem: (k) => data.get(k) ?? null,
    removeItem: (k) => data.delete(k),
    setItem(k, v) {
      if (this.fail.has(k)) throw Error('QuotaExceededError');
      this.writes.push(k);
      data.set(k, v);
    },
  };
}
// The envelope is decoded the way src/main.js does it: upgraded, then the rules' state read.
const decode = (raw) => {
  const packet = JSON.parse(upgradeJourney(raw));
  if (packet.room === 'tower' && packet.towerLayout > TOWER_LAYOUT) return null;
  const g = deserialize(packet.game);
  return g && { g, packet };
};
const store = (db) => journeyStore(() => db, decode, (raw) => fromNewerEdition(raw, VERSION), upgradeJourney);
const envelope = (game, rest = {}) => JSON.stringify({ game, field: {}, visited: ['pallet'], day: 0, room: null, floor: 1, ...rest });

describe('the table of old strings', () => {
  test('the version moved from 1 to 2, and the table is built from parts', () => {
    expect([OLD_VERSION, RENAMED_VERSION, VERSION]).toEqual([1, 2, 2]);
    expect(createGame().version).toBe(2);
    expect(Object.keys(OLD_IDS)).toHaveLength(1);
    expect(OLD_LAB).toMatch(/^p.{6}-lab$/);
    expect(NEW_LAB).toBe('mon-lab');
    expect(buildings.some((b) => b.id === NEW_LAB)).toBe(true);
    expect(buildings.some((b) => b.id === OLD_LAB)).toBe(false);
  });
  test('an ID is renamed whole or as a part of a longer ID, once', () => {
    expect(renameId(OLD_LAB)).toBe(NEW_LAB);
    expect(renameId(`room:${OLD_LAB}:1:scientist`)).toBe(`room:${NEW_LAB}:1:scientist`);
    expect(renameId(NEW_LAB)).toBe(NEW_LAB);
    expect(renameId(renameId(OLD_LAB))).toBe(NEW_LAB);
    for (const id of ['center-viridian', 'tower', 'oak-lab', 'silph:rocket-lab', '', null, 7]) expect(renameId(id)).toBe(id);
  });
  test('old words in stored text become what the names catalog shows today', () => {
    expect(renameWords(`You threw a ${oldBall}!`)).toBe(`You threw a ${term('ball')}!`);
    expect(renameWords(`The wild ${oldMon} fled. Your ${oldDex} was updated.`)).toBe(
      `The wild ${term('sloppymon')} fled. Your ${term('dex')} was updated.`,
    );
    expect(renameWords(`${CAPS}éMON · ${CAPS}éDEX · ${CAPS}é BALL`)).toBe(`${term('monCaps')} · ${term('dexCaps')} · ${term('ballCaps')}`);
    expect(renameWords(`${P}é Mart, ${P}é Flute, ${P}é Doll`)).toBe(`${term('mart')}, ${itemName('Sloppy Flute')}, ${itemName('Sloppy Doll')}`);
    // The species and ordinary words are not the old word.
    for (const line of ['Slowpoke used Yawn.', 'Nothing was spoken.', 'Pikachu used Thunder Shock.']) expect(renameWords(line)).toBe(line);
    const again = renameWords(renameWords(`A ${oldBall}.`));
    expect(again).toBe(renameWords(`A ${oldBall}.`));
    // It follows a rename of the catalog: the word shown is looked up, never written here.
    const undo = overrideCopy({ 'names:terms.ball': 'Catch Ball', 'names:terms.sloppymon': 'Critter' });
    try {
      expect(renameWords(`A ${oldBall} for a ${oldMon}.`)).toBe('A Catch Ball for a Critter.');
    } finally {
      undo();
    }
  });
});

describe('the rules’ state', () => {
  test('version 1 becomes version 2; version 2 and later versions are returned untouched', () => {
    const old = JSON.parse(asOld(registered()));
    expect(upgradeGame(old)).toBe(old);
    expect(old.version).toBe(2);
    const now = JSON.parse(serialize(registered())),
      before = JSON.stringify(now);
    expect(upgradeGame(now)).toBe(now);
    expect(JSON.stringify(now)).toBe(before);
    const later = { version: 3, beaten: [OLD_LAB], party: [] };
    expect(upgradeGame(later)).toEqual({ version: 3, beaten: [OLD_LAB], party: [] });
    for (const odd of [null, 7, 'x', [], {}, { version: '1' }]) expect(upgradeGame(odd)).toBe(odd);
    expect(deserialize(JSON.stringify({ ...JSON.parse(serialize(createGame())), version: 3 }))).toBeNull();
    expect(deserialize(JSON.stringify({ ...JSON.parse(serialize(createGame())), version: 0 }))).toBeNull();
  });
  test('every legacy fixture loads as the state it gives with only its version moved, and a second load changes nothing', () => {
    const raws = {
      'pre-locales save (mid-battle)': preLocales,
      'pallet legacy example': pallet.game,
      'celadon legacy scope example': celadon.game,
      ...Object.fromEntries(Object.entries(tower.examples).map(([name, e]) => [`tower 03: ${name}`, e.game])),
    };
    expect(Object.keys(raws).length).toBeGreaterThanOrEqual(10);
    for (const [name, raw] of Object.entries(raws)) {
      expect(JSON.parse(raw).version, name).toBe(1);
      const state = deserialize(raw);
      expect(state, name).not.toBeNull();
      expect(state.version, name).toBe(2);
      // None of these holds a renamed string, so the migration is the version alone.
      expect(state, name).toEqual(deserialize(withVersion(raw, 2)));
      const written = serialize(state);
      expect(serialize(deserialize(written)), name).toBe(written);
      expect(JSON.stringify(upgradeGame(JSON.parse(written))), name).toBe(written);
    }
  });
  test('a save holding the Flute keeps it, and one without it is never given one', () => {
    const g = registered();
    g.flags.flute = true;
    const old = deserialize(asOld(g));
    expect(old.flags.flute).toBe(true);
    expect(keyItems(old, {}).filter(([id]) => id === 'flute')).toHaveLength(1);
    expect(old).toEqual(deserialize(serialize(g)));
    expect(fieldFlute(old, true).ok).toBeUndefined(); // indoors: it is there but nothing stirs
    const none = deserialize(asOld(registered()));
    readLavenderLegacy(none, { towerQuiet: true, thankedFuji: true });
    expect(none.flags.flute).toBe(false);
    expect(keyItems(none, {}).some(([id]) => id === 'flute')).toBe(false);
  });
  test('a save in the middle of a fight resumes the same fight, and its log reads in today’s words', () => {
    const data = JSON.parse(preLocales);
    data.battle.log.push(`You threw a ${oldBall}!`, `The wild ${oldMon} broke free.`);
    const today = deserialize(withVersion(preLocales, 2)),
      old = deserialize(JSON.stringify(data));
    expect(old.battle.log.slice(-2)).toEqual([`You threw a ${term('ball')}!`, `The wild ${term('sloppymon')} broke free.`]);
    expect(old.battle.log.slice(0, -2)).toEqual(today.battle.log);
    expect({ ...old.battle, log: null }).toEqual({ ...today.battle, log: null });
    expect({ ...old, battle: null }).toEqual({ ...today, battle: null });
    expect(old.battle.enemy.species).toBe('Mankey');
    expect(old.battle.opponentId).toBe('wild');
    // Once written, the old words are gone for good.
    expect(serialize(old).toLowerCase()).not.toContain(`${P}é`.toLowerCase());
    expect(serialize(deserialize(serialize(old)))).toBe(serialize(old));
  });
});

describe('the stored envelope', () => {
  test('a save standing in the Cinnabar lab moves to the lab’s new ID', () => {
    const g = registered(),
      raw = envelope(asOld(g), { room: OLD_LAB, roomPos: { x: 1, z: 2 }, facing: 1.5 }),
      up = upgradeJourney(raw),
      packet = JSON.parse(up);
    expect(packet.room).toBe(NEW_LAB);
    expect(JSON.parse(packet.game).version).toBe(2);
    expect({ ...packet, room: null, game: null }).toEqual({ ...JSON.parse(raw), room: null, game: null });
    expect(deserialize(packet.game)).toEqual(deserialize(serialize(g)));
    expect(upgradeJourney(up)).toBe(up); // the same string: nothing left to do
    expect(up).not.toContain(OLD_LAB);
  });
  test('inside a Center, with its return point: nothing but the version moves', () => {
    const g = registered(),
      raw = envelope(asOld(g), { room: 'center-viridian', centerReturn: 'center-viridian', roomPos: { x: 0, z: 1.9 } }),
      packet = JSON.parse(upgradeJourney(raw));
    expect([packet.room, packet.centerReturn, packet.roomPos]).toEqual(['center-viridian', 'center-viridian', { x: 0, z: 1.9 }]);
    expect(deserialize(packet.game)).toEqual(deserialize(serialize(g)));
    expect(buildings.some((b) => b.id === packet.room && b.kind === 'center')).toBe(true);
  });
  test('inside the Tower: the legacy scope save lands on the same floor as before', () => {
    const raw = JSON.stringify(celadon),
      up = upgradeJourney(raw),
      packet = JSON.parse(up),
      g = deserialize(packet.game);
    expect(packet.room).toBe('tower');
    expect(g).toEqual(deserialize(withVersion(celadon.game, 2)));
    expect(towerLocation(packet, g)).toEqual(towerLocation(celadon, deserialize(celadon.game)));
    expect(fieldBook(packet.field)).toEqual(fieldBook(celadon.field));
    // A Tower of a later layout is a newer edition's save: left exactly as stored.
    const later = envelope(asOld(registered()), { room: 'tower', towerLayout: TOWER_LAYOUT + 1, floor: 2 }),
      db = memory({ [JOURNEY]: later });
    expect(store(db).inspect().status).toBe('newer');
    expect(db.getItem(JOURNEY)).toBe(later);
    expect(db.writes).toEqual([]);
  });
  test('a Hall of Fame record is carried over as it was', () => {
    const raw = JSON.stringify(pallet),
      packet = JSON.parse(upgradeJourney(raw));
    expect(packet.field).toEqual(pallet.field);
    expect(readInduction(packet.field.induction)).toEqual(readInduction(pallet.field.induction));
    expect(fieldBook(packet.field).induction.team).toHaveLength(6);
    expect(deserialize(packet.game)).toEqual(deserialize(withVersion(pallet.game, 2)));
    expect([packet.room, packet.visited, packet.playTime]).toEqual([pallet.room, pallet.visited, pallet.playTime]);
  });
  test('damaged, foreign and later-version strings come back as the same string', () => {
    const later = envelope(withVersion(serialize(createGame()), 3), { room: OLD_LAB });
    for (const raw of ['', '{', 'null', '[]', '{"game":', '{"game":7}', '{"game":"{"}', JSON.stringify({ game: '[]' }), later, null, undefined, 7])
      expect(upgradeJourney(raw)).toBe(raw);
    const now = envelope(serialize(registered()), { room: 'center-pewter' });
    expect(upgradeJourney(now)).toBe(now);
  });
});

describe('the journey store', () => {
  const oldIn = (room, g = registered()) => envelope(asOld(g), { room });
  test('both slots are rewritten once; loading again writes nothing', () => {
    const g = registered(),
      earlier = oldIn('center-viridian'),
      primary = oldIn(OLD_LAB, g),
      db = memory({ [JOURNEY]: primary, [PREVIOUS]: earlier });
    const first = store(db).inspect();
    expect(first.status).toBe('current');
    expect(first.value.packet.room).toBe(NEW_LAB);
    expect(first.value.g).toEqual(deserialize(serialize(g)));
    expect(db.writes.sort()).toEqual([JOURNEY, PREVIOUS].sort());
    expect(db.getItem(JOURNEY)).toBe(upgradeJourney(primary));
    expect(db.getItem(PREVIOUS)).toBe(upgradeJourney(earlier));
    for (const key of [JOURNEY, PREVIOUS]) {
      expect(db.getItem(key)).not.toContain(OLD_LAB);
      expect(JSON.parse(JSON.parse(db.getItem(key)).game).version).toBe(2);
    }
    expect([...db.data.keys()].sort()).toEqual([JOURNEY, PREVIOUS].sort()); // no key was added, renamed or removed
    const stored = [...db.data.values()];
    db.writes.length = 0;
    const again = store(db).inspect();
    expect(again.status).toBe('current');
    expect(again.value).toEqual(first.value);
    expect(db.writes).toEqual([]);
    expect([...db.data.values()]).toEqual(stored);
  });
  test('with only the backup copy present, it is recovered and rewritten; the empty primary stays empty', () => {
    const g = registered(),
      db = memory({ [PREVIOUS]: oldIn(OLD_LAB, g) }),
      slot = store(db).inspect();
    expect(slot.status).toBe('recovered');
    expect(slot.value.packet.room).toBe(NEW_LAB);
    expect(slot.value.g).toEqual(deserialize(serialize(g)));
    expect(db.writes).toEqual([PREVIOUS]);
    expect(db.getItem(JOURNEY)).toBeNull();
    expect(db.getItem(PREVIOUS)).not.toContain(OLD_LAB);
    db.writes.length = 0;
    expect(store(db).inspect().status).toBe('recovered');
    expect(db.writes).toEqual([]);
  });
  test('a damaged primary is left as it is while its old backup is recovered', () => {
    const db = memory({ [JOURNEY]: '{"game":', [PREVIOUS]: oldIn(OLD_LAB) }),
      slot = store(db).inspect();
    expect(slot.status).toBe('recovered');
    expect(db.getItem(JOURNEY)).toBe('{"game":');
    expect(slot.value.packet.room).toBe(NEW_LAB);
  });
  test('a save of a newer edition is refused and not rewritten, in either slot', () => {
    const newer = envelope(withVersion(serialize(registered()), VERSION + 1), { room: OLD_LAB }),
      db = memory({ [JOURNEY]: newer, [PREVIOUS]: newer }),
      slot = store(db).inspect();
    expect(slot).toEqual({ value: null, occupied: true, status: 'newer' });
    expect(db.writes).toEqual([]);
    expect([...db.data.values()]).toEqual([newer, newer]);
    // A newer primary is not replaced by an older backup either.
    const mixed = memory({ [JOURNEY]: newer, [PREVIOUS]: oldIn('center-viridian') });
    expect(store(mixed).inspect().status).toBe('newer');
    expect(mixed.getItem(JOURNEY)).toBe(newer);
  });
  test('when storage is full the old strings stay stored and the save still loads; saving then works', () => {
    const g = registered(),
      primary = oldIn(OLD_LAB, g),
      db = memory({ [JOURNEY]: primary, [PREVIOUS]: primary });
    db.fail.add(JOURNEY).add(PREVIOUS);
    const s = store(db),
      slot = s.inspect();
    expect(slot.status).toBe('current');
    expect(slot.value.packet.room).toBe(NEW_LAB);
    expect([...db.data.values()]).toEqual([primary, primary]);
    db.fail.clear();
    const next = { game: serialize(slot.value.g), field: {}, visited: ['pallet'], day: 1, room: NEW_LAB, floor: 1 };
    expect(s.write(next)).toBe('saved');
    expect(db.getItem(JOURNEY)).toBe(JSON.stringify(next));
    expect(store(db).inspect().status).toBe('current');
  });
  test('after the rewrite the open game saves without a conflict, and the backup is the upgraded save', () => {
    const g = registered(),
      primary = oldIn(OLD_LAB, g),
      db = memory({ [JOURNEY]: primary }),
      s = store(db),
      slot = s.inspect();
    interact(slot.value.g, 'mom');
    const next = { game: serialize(slot.value.g), field: {}, visited: ['pallet'], day: 2, room: NEW_LAB, floor: 1 };
    expect(s.write(next)).toBe('saved');
    expect(db.getItem(PREVIOUS)).toBe(upgradeJourney(primary));
    expect(db.getItem(JOURNEY)).toBe(JSON.stringify(next));
  });
});

test('a party member that is the species Slowpoke is untouched by the migration', () => {
  const g = registered();
  g.party.push(createMonster('Slowpoke', 20));
  g.dex.seen.push('Slowpoke');
  g.dex.caught.push('Slowpoke');
  const old = deserialize(asOld(g));
  expect(old.party[1].species).toBe('Slowpoke');
  expect(old).toEqual(deserialize(serialize(g)));
});
