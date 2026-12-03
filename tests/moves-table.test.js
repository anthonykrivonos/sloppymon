// The move table of the rules is the original Yellow's: every one of the 165 moves, by ID, has
// the type, power, accuracy, PP and effect of the public disassembly (src/core/yellow/moves.json,
// written by tools/moves-import.js at the commit the music importer pins). Every deliberate
// difference is named here and in docs/MOVES.md, and nothing else may differ.
import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import reference from '../src/core/yellow/moves.json';
import learnsets from '../src/core/yellow/learnsets.json';
import { MOVES, SPECIES } from '../src/core/content.js';
import { MOVE_IDS, SHARP_MOVES, SPECIAL_TYPES, YELLOW_MOVES } from '../src/core/moves.js';
import { typeEffectiveness } from '../src/core/state.js';
import { MOVE_SCORES } from '../src/moves/scores.js';
import { MOVE_KEYS, moveName } from '../src/locales/names/index.js';
import { moveCard } from '../src/ui/tooltip-book.js';
import { LEARNSETS_PATH, MOVES_PATH, assemble } from '../tools/moves-import.js';
import { SOURCE_COMMIT } from '../tools/music-import.js';

/** Every place the table departs from the original, and why. docs/MOVES.md lists the same. */
const DIFFERENT = {
  // Normal in the original, where two Ghosts out of PP could never end their fight.
  Struggle: { type: ['normal', 'typeless'] },
};

test('all 165 moves of the original are moves of the rules, by ID and number', () => {
  expect(reference.moves).toHaveLength(165);
  expect(MOVE_IDS).toHaveLength(165);
  expect(MOVE_IDS).toEqual(reference.moves.map((row) => row.id));
  expect(reference.moves.map((row) => row.number)).toEqual(Array.from({ length: 165 }, (_, i) => i + 1));
  expect(Object.isFrozen(MOVES)).toBe(true);
  for (const row of YELLOW_MOVES) expect(Object.isFrozen(MOVES[row.id]), row.id).toBe(true);
});

test('type, power, accuracy, PP and effect equal the reference for all 165, apart from the named differences', () => {
  let same = 0;
  const found = {};
  for (const row of reference.moves) {
    const move = MOVES[row.id],
      mine = { type: move.type, power: move.power, accuracy: move.accuracy, pp: move.maxPp, effect: move.effect },
      theirs = { type: row.type, power: row.power, accuracy: row.accuracy, pp: row.pp, effect: row.effect },
      differs = Object.keys(theirs).filter((key) => mine[key] !== theirs[key]);
    if (!differs.length) same++;
    else found[row.id] = Object.fromEntries(differs.map((key) => [key, [theirs[key], mine[key]]]));
    expect(move.number).toBe(row.number);
    expect(move.name).toBe(row.id);
  }
  expect(found).toEqual(DIFFERENT);
  expect(same).toBe(165 - Object.keys(DIFFERENT).length);
  expect(same).toBe(164);
});

test('the table also equals the second, older record of the original kept with the scores', () => {
  // tests/fixtures/yellow-moves.tsv: id, label, slug, effect, power, type, accuracy, PP. It was
  // written by hand from the original before there was an importer; the two agree.
  const rows = readFileSync(new URL('fixtures/yellow-moves.tsv', import.meta.url), 'utf8').trim().split('\n').slice(1).map((line) => line.split('\t'));
  expect(rows).toHaveLength(165);
  for (const [number, , , effect, power, type, accuracy, pp] of rows) {
    const row = reference.moves[number - 1];
    expect([row.effect, row.power, row.type, row.accuracy, row.pp], row.id).toEqual([effect, +power, type, +accuracy, +pp]);
  }
});

test('a move is physical or special by its type, as in the original, and a status move deals no damage', () => {
  for (const move of Object.values(MOVES)) {
    if (!move.damaging) expect(move.category, move.name).toBe('status');
    else expect(move.category, move.name).toBe(SPECIAL_TYPES.includes(move.type) ? 'special' : 'physical');
    if (move.category === 'status') expect(move.power, move.name).toBe(0);
  }
  // The original's physical types and special types, in full.
  expect([...SPECIAL_TYPES].sort()).toEqual(['dragon', 'electric', 'fire', 'grass', 'ice', 'psychic', 'water']);
  // The two the old table had moved into later generations' types are back where 1998 had them.
  for (const id of ['Bite', 'Gust', 'Karate Chop']) expect(MOVES[id].type).toBe('normal');
  // The four moves of the original's list of frequent critical hits, and no other.
  expect([...SHARP_MOVES].sort()).toEqual(['Crabhammer', 'Karate Chop', 'Razor Leaf', 'Slash']);
  expect(Object.values(MOVES).filter((m) => m.sharp).map((m) => m.name).sort()).toEqual([...SHARP_MOVES].sort());
  // Only Quick Attack goes first and only Counter goes last.
  expect(Object.values(MOVES).filter((m) => m.priority).map((m) => [m.name, m.priority])).toEqual([['Counter', -1], ['Quick Attack', 1]]);
});

test('the type chart is the original chart, pair for pair', () => {
  const types = [...new Set(reference.matchups.flatMap(([a, d]) => [a, d]))];
  expect(types).toHaveLength(15);
  const listed = new Map(reference.matchups.map(([a, d, tenths]) => [`${a}>${d}`, tenths / 10]));
  expect(listed.size).toBe(reference.matchups.length);
  for (const attacking of types)
    for (const defending of types)
      expect(typeEffectiveness(attacking, [defending]), `${attacking} on ${defending}`).toBe(listed.get(`${attacking}>${defending}`) ?? 1);
  // The original's oddities, by name: Ghost does nothing to Psychic, Bug and Poison hurt each other.
  expect(typeEffectiveness('ghost', ['psychic'])).toBe(0);
  expect(typeEffectiveness('bug', ['poison'])).toBe(2);
  expect(typeEffectiveness('poison', ['bug'])).toBe(2);
  expect(typeEffectiveness('ice', ['fire'])).toBe(1);
});

test('the species of the rules have the original types and base stats', () => {
  expect(Object.keys(learnsets).sort()).toEqual(Object.keys(SPECIES).sort());
  for (const [id, row] of Object.entries(learnsets)) {
    expect(SPECIES[id].types, id).toEqual(row.types);
    expect(SPECIES[id].base, id).toEqual(row.base); // HP, Attack, Defense, Special, Speed
  }
});

test('every move ID has a score, a display name, a tooltip card and a rule', () => {
  for (const id of MOVE_IDS) {
    expect(MOVE_SCORES[id]?.id, id).toBe(MOVES[id].number);
    expect(Object.hasOwn(MOVE_KEYS, id), id).toBe(true);
    expect(moveName(id).length, id).toBeGreaterThan(0);
    const card = moveCard(id);
    expect(card.title, id).toBe(moveName(id));
    expect(card.text.length, id).toBeGreaterThan(0);
    expect(typeof MOVES[id].family, id).toBe('string');
  }
  // A display name is never an ID of another move: nothing may look a move up by what it shows.
  expect(new Set(MOVE_IDS.map((id) => moveName(id))).size).toBe(165);
});

// With the pinned sources at hand (YELLOW_MOVES_SOURCE, YELLOW_MUSIC_SOURCE or a checkout in the
// temporary folder), read them again and compare with what is committed.
const source = [
  process.env.YELLOW_MOVES_SOURCE,
  process.env.YELLOW_MUSIC_SOURCE,
  path.join(tmpdir(), `yellow-source-${SOURCE_COMMIT.slice(0, 12)}`),
].find((dir) => dir && existsSync(path.join(dir, 'data/moves/moves.asm')));
test.skipIf(!source)('the committed move data is what the importer writes from the pinned source', async () => {
  const data = await assemble(source);
  expect(data.moves).toEqual(reference.moves);
  expect(data.sharp).toEqual(reference.sharp);
  expect(data.matchups).toEqual(reference.matchups);
  expect(data.species).toEqual(JSON.parse(readFileSync(LEARNSETS_PATH, 'utf8')));
  expect(JSON.parse(readFileSync(MOVES_PATH, 'utf8')).moves).toHaveLength(165);
});
