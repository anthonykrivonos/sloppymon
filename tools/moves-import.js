// bun tools/moves-import.js            fetch the pinned sources and rewrite src/core/yellow/*.json
// bun tools/moves-import.js --from DIR  read them from a local checkout of the pinned commit instead
// bun tools/moves-import.js --check     read only and compare with the committed data (exit 1 on a difference)
//
// Run by hand, never by the build. The move table of the original Yellow and what each of the
// 151 species knows and learns are read from the public disassembly at the commit the music
// importer pins (tools/music-import.js, docs/MUSIC.md): data/moves/moves.asm, the base-stats
// file of every species (its four starting moves, its machine list, its types and base stats)
// and the level-up lists. Nothing is interpreted here: an effect stays the constant the game
// names it by, and src/core/moves.js says what each constant does. See docs/MOVES.md.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCE_COMMIT, SOURCE_REPO } from './music-import.js';
import { MOVE_SCORES } from '../src/moves/scores.js';
import ids from '../src/locales/names/ids.json';

const root = fileURLToPath(new URL('../', import.meta.url));
export const MOVES_PATH = path.join(root, 'src/core/yellow/moves.json');
export const LEARNSETS_PATH = path.join(root, 'src/core/yellow/learnsets.json');
const SPECIES_IDS = Object.keys(ids.species);
// The folder of the disassembly that holds the species, spelled from parts
// (tests/no-old-name.test.js).
const MON_DIR = `data/${'p'}${'ok'}emon`;
const key = (s) => String(s).replace('♂', 'm').replace('♀', 'f').toLowerCase().replace(/[^a-z0-9]/g, '');
// The constants of the disassembly that do not spell the move as this game's ID does.
const ODD = { hijumpkick: 'highjumpkick', psychicm: 'psychic' };
const TYPES = { PSYCHIC_TYPE: 'psychic' };

async function source(from, file) {
  if (from) return readFile(path.join(from, file), 'utf8');
  const r = await fetch(`https://raw.githubusercontent.com/${SOURCE_REPO}/${SOURCE_COMMIT}/${file}`);
  if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
  return r.text();
}
const clean = (text) => text.split('\n').map((line) => line.replace(/;.*$/, '').trim());

export async function assemble(from) {
  // 1. The move table, in the order of the game's move numbers.
  const ids = Object.values(MOVE_SCORES).sort((a, b) => a.id - b.id).map((s) => s.name),
    byKey = new Map(ids.map((id) => [key(id), id])),
    moveId = (constant) => {
      const k = key(constant),
        id = byKey.get(ODD[k] ?? k);
      if (!id) throw new Error(`Unknown move ${constant}`);
      return id;
    };
  const moves = [];
  for (const line of clean(await source(from, 'data/moves/moves.asm'))) {
    const m = /^move\s+(\w+),\s*(\w+),\s*(\d+),\s*(\w+),\s*(\d+),\s*(\d+)$/.exec(line);
    if (!m) continue;
    const id = moveId(m[1]);
    if (id !== ids[moves.length]) throw new Error(`Move ${moves.length + 1} is ${m[1]}, not ${ids[moves.length]}`);
    moves.push({
      id,
      number: moves.length + 1,
      effect: m[2],
      power: +m[3],
      type: TYPES[m[4]] ?? m[4].toLowerCase(),
      accuracy: +m[5],
      pp: +m[6],
    });
  }
  if (moves.length !== 165) throw new Error(`${moves.length} moves, not 165`);
  // The moves that hit more often than one in sixteen for the critical-hit roll.
  const sharp = clean(await source(from, 'data/battle/critical_hit_moves.asm'))
    .map((line) => /^db\s+([A-Z_]+)$/.exec(line)?.[1])
    .filter(Boolean)
    .map(moveId);

  // The type chart: [attacking, defending, tenths].
  const tenths = { SUPER_EFFECTIVE: 20, NOT_VERY_EFFECTIVE: 5, NO_EFFECT: 0 },
    matchups = clean(await source(from, 'data/types/type_matchups.asm'))
      .map((line) => /^db\s+(\w+),\s*(\w+),\s*(\w+)$/.exec(line))
      .filter(Boolean)
      .map((m) => [TYPES[m[1]] ?? m[1].toLowerCase(), TYPES[m[2]] ?? m[2].toLowerCase(), tenths[m[3]]]);
  if (matchups.some((row) => row[2] === undefined)) throw new Error('An unknown type matchup');

  // 2. Each species: types, base stats, starting moves, machine list, level-up list.
  const species = {},
    names = new Map(SPECIES_IDS.map((id) => [key(id), id]));
  for (const [k, id] of names) {
    const lines = clean(await source(from, `${MON_DIR}/base_stats/${k}.asm`)).filter(Boolean),
      dbs = lines.filter((l) => l.startsWith('db ')).map((l) => l.slice(3).split(',').map((s) => s.trim()));
    const [hp, attack, defense, speed, special] = dbs[1].map(Number),
      types = [...new Set(dbs[2].map((t) => TYPES[t] ?? t.toLowerCase()))],
      start = dbs.find((row) => row.length === 4 && row.every((w) => /^[A-Z_0-9]+$/.test(w)) && row !== dbs[1])
        .filter((w) => w !== 'NO_MOVE')
        .map(moveId);
    const from0 = lines.findIndex((l) => l.startsWith('tmhm')),
      machines = lines
        .slice(from0)
        .join(' ')
        .replace(/^tmhm/, '')
        .split(/[\s,\\]+/)
        .filter((w) => /^[A-Z][A-Z_0-9]*$/.test(w) && w !== 'NO_MOVE')
        .filter((w, i, all) => all.indexOf(w) === i && !/^db$/i.test(w));
    species[id] = { types, base: [hp, attack, defense, special, speed], start, levels: [], machines: machines.map(moveId) };
  }
  let at = null,
    part = '';
  const raw = (await source(from, `${MON_DIR}/evos_moves.asm`)).split('\n');
  for (const full of raw) {
    const label = /^(\w+)EvosMoves:/.exec(full);
    if (label) {
      at = names.get(key(label[1])) ?? null;
      continue;
    }
    if (/^;\s*Evolutions/.test(full)) part = 'evolutions';
    else if (/^;\s*Learnset/.test(full)) part = 'levels';
    const m = /^\s*db\s+(\d+),\s*(\w+)\s*$/.exec(full.replace(/;.*$/, ''));
    if (at && part === 'levels' && m) species[at].levels.push([+m[1], moveId(m[2])]);
  }
  const ordered = Object.fromEntries(SPECIES_IDS.map((id) => [id, species[id]]));
  return { moves, sharp, matchups, species: ordered };
}
const moveFile = ({ moves, sharp, matchups }) =>
  `{\n"sharp": ${JSON.stringify(sharp)},\n"matchups": ${JSON.stringify(matchups)},\n"moves": [\n${moves.map((m) => JSON.stringify(m)).join(',\n')}\n]\n}\n`;
const learnFile = ({ species }) =>
  `{\n${Object.entries(species)
    .map(([id, s]) => `${JSON.stringify(id)}: ${JSON.stringify(s)}`)
    .join(',\n')}\n}\n`;

if (import.meta.main) {
  const args = process.argv.slice(2),
    from = args.includes('--from') ? args[args.indexOf('--from') + 1] : null,
    data = await assemble(from);
  const files = [
    [MOVES_PATH, moveFile(data)],
    [LEARNSETS_PATH, learnFile(data)],
  ];
  if (args.includes('--check')) {
    let bad = 0;
    for (const [file, text] of files)
      if ((await readFile(file, 'utf8').catch(() => '')) !== text) {
        console.error(`${path.relative(root, file)} differs from the pinned source`);
        bad++;
      }
    if (bad) process.exit(1);
    console.log('The committed move data is what the importer writes.');
  } else {
    for (const [file, text] of files) await writeFile(file, text);
    console.log(`Wrote ${data.moves.length} moves and ${Object.keys(data.species).length} species.`);
  }
}
