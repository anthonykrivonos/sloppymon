// What each of the 151 species knows and learns. The starting moves and the level-up lists are
// the original Yellow's own (src/core/yellow/learnsets.json, written by tools/moves-import.js).
// Two things are this game's, and both are explained in docs/MOVES.md: the level at which a
// move is learned (the original's level run through `learnLevel`, because this game's levels
// are about half the original's), and the short list below of moves the original only taught
// by machine, which a few of the species that could take that machine learn here by level.
import reference from './yellow/learnsets.json';
import { MOVES, learnLevel, learnMove } from './moves.js';

/**
 * Machine moves by level: [move, level in this game, the species that learn it]. Every species
 * named could take that machine in the original (tests/learnsets.test.js). The level is where
 * this game's story reaches the place the original handed the machine out.
 */
export const MACHINE_LEVELS = Object.freeze([
  ['Bide', 8, ['Onix']],
  ['Bubble Beam', 12, ['Staryu', 'Starmie']],
  ['Flash', 14, ['Abra']],
  ['Cut', 15, ["Farfetch'd"]],
  ['Mega Drain', 16, ['Tangela']],
  ['Soft-Boiled', 18, ['Chansey']],
  ['Toxic', 19, ['Venonat', 'Venomoth']],
  ['Fly', 20, ['Pidgeotto', 'Pidgeot', 'Fearow']],
  ['Mimic', 20, ['Mr. Mime']],
  ['Razor Wind', 21, ['Golbat']],
  ['Surf', 21, ['Wartortle', 'Blastoise', 'Lapras', 'Gyarados']],
  ['Egg Bomb', 22, ['Chansey', 'Exeggutor']],
  ['Psywave', 22, ['Kadabra', 'Alakazam']],
  ['Strength', 24, ['Machoke', 'Machamp']],
  ['Fire Blast', 25, ['Arcanine', 'Magmar']],
  ['Fissure', 25, ['Dugtrio']],
  ['Rock Slide', 28, ['Rhydon', 'Golem']],
]);

const lists = Object.create(null);
for (const [id, entry] of Object.entries(reference)) {
  const rows = [
    ...entry.start.map((name) => ({ name, level: 1, start: true })),
    ...entry.levels.map(([from, name]) => ({ name, level: learnLevel(from), from })),
    ...MACHINE_LEVELS.filter(([, , species]) => species.includes(id)).map(([name, level]) => ({
      name,
      level,
      machine: true,
    })),
  ];
  for (const row of rows) if (!MOVES[row.name]) throw new Error(`${id} learns an unknown ${row.name}`);
  // By level; at one level in the order of the original list, a machine move last.
  lists[id] = Object.freeze(
    rows
      .map((row, i) => [row, i])
      .sort(([a, i], [b, j]) => a.level - b.level || i - j)
      .map(([row]) => Object.freeze(row)),
  );
}
/** Every move of a species in the order it learns them: [{ name, level, start | from | machine }]. */
export const learnsetOf = (species) => lists[species] ?? [];
/** The original's own rows of a species: { start, levels, machines, types, base }. */
export const yellowSpecies = (species) => reference[species] ?? null;
/** The moves a species learns exactly at `level` (never its starting moves). */
export const learnedAt = (species, level) =>
  learnsetOf(species)
    .filter((row) => row.level === level && !row.start)
    .map((row) => row.name);
/** The moves (IDs, oldest first) a creature of this species has at `level`, raised or met wild. */
export function movesAt(species, level, types = reference[species]?.types ?? []) {
  let known = [];
  for (const row of learnsetOf(species)) if (row.level <= level) known = learnMove(known, row.name, types);
  return known;
}
/**
 * What a creature learns the moment it evolves into `species` at `level`: the moves the new
 * form has by that level that the form it was could not have had by then. The original teaches
 * only a move listed at exactly that level; this game's evolution levels and learn levels were
 * compressed apart, so the rule is widened to keep what the original's player would have had.
 * A starting move of the new form that neither form ever learns by level comes with it too
 * (Kinesis, which the original only shows on a Kadabra met wild; this game has none).
 */
export function learnedOnEvolving(from, species, level) {
  const before = learnsetOf(from),
    after = learnsetOf(species),
    had = new Set(before.filter((row) => row.level <= level).map((row) => row.name)),
    ever = new Set([...before, ...after.filter((row) => !row.start)].map((row) => row.name));
  return [
    ...new Set([
      ...after.filter((row) => row.start && !ever.has(row.name)).map((row) => row.name),
      ...after.filter((row) => !row.start && row.level <= level && !had.has(row.name)).map((row) => row.name),
    ]),
  ];
}
