// What each species knows and learns is the original Yellow's own (src/core/yellow/learnsets.json),
// at levels this game maps from the original's (docs/MOVES.md). Every one of the 164 moves a
// creature can know is one a player can come to own by the level of the Champion's strongest.
import { describe, expect, test } from 'bun:test';
import reference from '../src/core/yellow/learnsets.json';
import moves from '../src/core/yellow/moves.json';
import { BIOMES, LEAGUE, LEGENDARIES, MOVES, SPECIES } from '../src/core/content.js';
import { attackWorth, learnLevel, learnMove } from '../src/core/moves.js';
import { MACHINE_LEVELS, learnedAt, learnedOnEvolving, learnsetOf, movesAt } from '../src/core/learnsets.js';
import { createGame, createMonster, grantXp, xpForNext } from '../src/core/state.js';
import { BADGES } from '../src/core/game.js';
import { boardPartner, walkDayCare } from '../src/core/daycare.js';
import { battleAction, startBattle } from '../src/core/battle.js';
import * as N from '../src/locales/names/index.js';

const names = (mon) => mon.moves.map((m) => m.name);
/** Enough experience to gain exactly one level. */
const level = (state, mon, lines = []) => (grantXp(state, mon, xpForNext(mon.level) - mon.xp, lines), lines);

describe('learn levels', () => {
  test('the first five levels are the original’s; above them two of its levels are one', () => {
    for (let l = 1; l <= 5; l++) expect(learnLevel(l)).toBe(l);
    // 6 -> 6, 7 -> 6, 8 -> 7, 9 -> 7 …: 5 + (L - 5) / 2, a half rounded up.
    expect([6, 7, 8, 9, 10, 15, 20, 26, 33, 41, 50, 81, 100].map(learnLevel)).toEqual([6, 6, 7, 7, 8, 10, 13, 16, 19, 23, 28, 43, 53]);
    for (let l = 1; l < 100; l++) expect(learnLevel(l + 1)).toBeGreaterThanOrEqual(learnLevel(l));
    // Why a half: this game's trainers stand at about that share of the original's levels.
    // The original Yellow's aces (Brock 12, Misty 21, Lt. Surge 28, Erika 32, Giovanni 55, Lance 62,
    // the Champion 65) against this game's (8, 12, 15, 18, 28, 34, 35).
    const aces = [[12, 8], [21, 12], [28, 15], [32, 18], [55, 28], [62, 34], [65, 35]];
    for (const [original, here] of aces) expect(Math.abs(learnLevel(original) - here)).toBeLessThanOrEqual(3);
  });
  test('every species has the original’s starting moves and level-up moves, in order, at the mapped levels', () => {
    expect(Object.keys(reference)).toHaveLength(151);
    let rows = 0;
    for (const [id, entry] of Object.entries(reference)) {
      const list = learnsetOf(id);
      expect(SPECIES[id].learnset, id).toBe(list);
      expect(list.filter((row) => row.start).map((row) => row.name), id).toEqual(entry.start);
      // In level order. (The original lists Primeape's Thrash, 46, before its Screech, 45: the one
      // list it has out of order. A level teaches by its number, so the order changes nothing.)
      expect(list.filter((row) => row.from).map((row) => [row.from, row.name]), id).toEqual(
        entry.levels.map((row, i) => [row, i]).sort(([a, i], [b, j]) => a[0] - b[0] || i - j).map(([row]) => row),
      );
      for (const row of list.filter((r) => r.from)) expect(row.level, `${id} ${row.name}`).toBe(learnLevel(row.from));
      for (const row of list.filter((r) => r.start)) expect(row.level).toBe(1);
      for (let i = 1; i < list.length; i++) expect(list[i].level).toBeGreaterThanOrEqual(list[i - 1].level);
      rows += entry.start.length + entry.levels.length;
    }
    expect(rows).toBe(Object.values(SPECIES).reduce((n, s) => n + s.learnset.filter((r) => !r.machine).length, 0));
    // The partner of Yellow: Thunder Shock and Growl, Tail Whip at 6, as the original has it.
    expect(movesAt('Pikachu', 5)).toEqual(['Thunder Shock', 'Growl']);
    expect(movesAt('Pikachu', 6)).toEqual(['Thunder Shock', 'Growl', 'Tail Whip']);
    expect(learnsetOf('Pikachu').find((r) => r.name === 'Thunderbolt')).toMatchObject({ from: 26, level: 16 });
  });
  test('the moves the original taught only by machine are learned by level by species that could take the machine', () => {
    const byLevel = new Set(Object.values(reference).flatMap((s) => [...s.start, ...s.levels.map(([, name]) => name)])),
      machineOnly = moves.moves.map((m) => m.id).filter((id) => !byLevel.has(id) && id !== 'Struggle');
    expect(machineOnly).toHaveLength(17);
    expect(MACHINE_LEVELS.map(([name]) => name).sort()).toEqual([...machineOnly].sort());
    for (const [name, at, species] of MACHINE_LEVELS) {
      expect(species.length, name).toBeGreaterThan(0);
      for (const id of species) {
        expect(reference[id].machines, `${id} could not take ${name}`).toContain(name);
        expect(learnsetOf(id).find((row) => row.machine && row.name === name)?.level, `${id} ${name}`).toBe(at);
      }
    }
    // Where the leader who handed the machine out fields the species, it shows the move.
    for (const [species, at, name] of [['Onix', 8, 'Bide'], ['Starmie', 12, 'Bubble Beam'], ['Tangela', 16, 'Mega Drain'], ['Venomoth', 21, 'Toxic'], ['Kadabra', 22, 'Psywave'], ['Arcanine', 25, 'Fire Blast'], ['Dugtrio', 25, 'Fissure'], ['Rhydon', 28, 'Rock Slide']])
      expect(movesAt(species, at), `${species} at ${at}`).toContain(name);
  });
});

describe('four moves', () => {
  test('with four known the earliest makes room, but never the strongest attack', () => {
    expect(learnMove(['Tackle'], 'Growl')).toEqual(['Tackle', 'Growl']);
    expect(learnMove(['Tackle', 'Growl'], 'Growl')).toEqual(['Tackle', 'Growl']);
    // Oldest out.
    expect(learnMove(['Growl', 'Tail Whip', 'Tackle', 'Scratch'], 'Leer', ['normal'])).toEqual(['Tail Whip', 'Tackle', 'Scratch', 'Leer']);
    // The oldest is the strongest attack: the next one goes.
    expect(learnMove(['Thunder Shock', 'Growl', 'Tail Whip', 'Thunder Wave'], 'Quick Attack', ['electric'])).toEqual([
      'Thunder Shock',
      'Tail Whip',
      'Thunder Wave',
      'Quick Attack',
    ]);
    // The new move is the stronger attack: the old one may go.
    expect(learnMove(['Thunder Shock', 'Quick Attack', 'Double Team', 'Slam'], 'Thunderbolt', ['electric'])).toEqual([
      'Quick Attack',
      'Double Team',
      'Slam',
      'Thunderbolt',
    ]);
    expect(attackWorth('Growl')).toBe(0);
    expect(attackWorth('Thunderbolt', ['electric'])).toBeGreaterThan(attackWorth('Thunderbolt', ['normal']));
  });
  test('every species at every level has one to four moves, all known to the rules, and an attack if it ever learns one', () => {
    for (const id of Object.keys(SPECIES))
      for (const at of [1, 2, 5, 9, 14, 20, 27, 35, 45, 60, 100]) {
        const known = movesAt(id, at);
        expect(known.length, `${id} ${at}`).toBeGreaterThanOrEqual(1);
        expect(known.length, `${id} ${at}`).toBeLessThanOrEqual(4);
        expect(new Set(known).size).toBe(known.length);
        for (const name of known) expect(MOVES[name], name).toBeTruthy();
        expect(createMonster(id, at).moves.map((m) => m.name)).toEqual(known);
        if (learnsetOf(id).some((row) => row.level <= at && MOVES[row.name].damaging))
          expect(known.some((name) => MOVES[name].damaging), `${id} ${at}: ${known}`).toBe(true);
      }
  });
});

describe('growing', () => {
  test('a level keeps the moves a creature has and adds what its species learns at exactly that level', () => {
    const state = createGame(),
      mon = createMonster('Pikachu', 5);
    // An individual with moves of its own, as an older save or a player's choices leave it.
    mon.moves = createMonster('Pikachu', 5).moves.slice(0, 1);
    mon.moves[0].pp = 7;
    expect(level(state, mon)).toEqual([
      `${N.speciesName('Pikachu')} learned ${N.moveName('Tail Whip')}.`,
      `${N.speciesName('Pikachu')} reached Lv. 6.`,
    ]);
    expect(names(mon)).toEqual(['Thunder Shock', 'Tail Whip']);
    expect(mon.moves[0].pp).toBe(7);
    expect(learnedAt('Pikachu', 7)).toEqual(['Thunder Wave']);
    level(state, mon);
    expect(names(mon)).toEqual(['Thunder Shock', 'Tail Whip', 'Thunder Wave']);
    // A level that teaches nothing changes nothing.
    const before = JSON.stringify(mon.moves);
    mon.level = 20;
    mon.xp = 0;
    expect(learnedAt('Pikachu', 21)).toEqual([]);
    level(state, mon);
    expect(JSON.stringify(mon.moves)).toBe(before);
  });
  test('the fifth move is told with the one that made room for it', () => {
    const state = createGame(),
      mon = createMonster('Pikachu', 7);
    expect(names(mon)).toEqual(['Thunder Shock', 'Growl', 'Tail Whip', 'Thunder Wave']);
    expect(level(state, mon)[0]).toBe(
      `${N.speciesName('Pikachu')} forgot ${N.moveName('Growl')} and learned ${N.moveName('Quick Attack')}.`,
    );
    expect(names(mon)).toEqual(['Thunder Shock', 'Tail Whip', 'Thunder Wave', 'Quick Attack']);
  });
  test('evolving teaches what the new form would otherwise have missed', () => {
    // Abra knows Teleport (and Flash, from the machine list). The original's Kadabra learns
    // Confusion at 16, Disable at 20 and Psybeam at 27: levels this game has folded under its
    // own evolution level of 16. Kinesis is a move the original's Kadabra simply has.
    expect(SPECIES.Abra.evolution).toEqual({ level: 16, species: 'Kadabra' });
    expect(learnedOnEvolving('Abra', 'Kadabra', 16)).toEqual(['Kinesis', 'Confusion', 'Disable', 'Psybeam']);
    const state = createGame(),
      abra = createMonster('Abra', 15),
      lines = level(state, abra);
    expect(abra.species).toBe('Kadabra');
    expect(lines[0]).toBe(`${N.speciesName('Abra')} evolved into ${N.speciesName('Kadabra')}!`);
    expect(names(abra)).toEqual(['Kinesis', 'Confusion', 'Disable', 'Psybeam']);
    // Magikarp's Splash and Tackle become a Gyarados that bites.
    const karp = createMonster('Magikarp', 19);
    level(state, karp);
    expect(karp.species).toBe('Gyarados');
    expect(names(karp)).toEqual(expect.arrayContaining(['Bite', 'Dragon Rage']));
    // A form whose moves the earlier form already had learns nothing twice.
    expect(learnedOnEvolving('Charmeleon', 'Charizard', 32)).toEqual([]);
    expect(learnedOnEvolving('Zubat', 'Golbat', 21)).toEqual(['Screech', 'Razor Wind']);
    // Every evolution of the game leaves a creature that can attack.
    for (const from of Object.values(SPECIES).filter((s) => s.evolution)) {
      const mon = createMonster(from.name, from.evolution.level - 1);
      level(state, mon);
      expect(mon.species).toBe(from.evolution.species);
      expect(mon.moves.length).toBeLessThanOrEqual(4);
      if (from.name !== 'Caterpie' && from.name !== 'Weedle') expect(mon.moves.some((m) => MOVES[m.name].damaging), mon.species).toBe(true);
    }
  });
  test('a level in the Day Care teaches a move like any other level', () => {
    const state = createGame();
    state.badges = BADGES.slice(0, 1); // one badge vouches for level 12
    state.party.push(createMonster('Pidgey', 11));
    expect(boardPartner(state, 1).ok).toBe(true);
    expect(learnedAt('Pidgey', 12)).toEqual(['Whirlwind']);
    walkDayCare(state, 2 * xpForNext(11));
    expect(state.dayCare.mon.level).toBe(12);
    expect(names(state.dayCare.mon)).toEqual(['Gust', 'Sand Attack', 'Quick Attack', 'Whirlwind']);
  });
});

describe('every move can be owned', () => {
  // The highest level the campaign puts in front of a player: the Champion's strongest.
  const CAP = Math.max(...LEAGUE.flatMap((t) => t.team.map(([, l]) => l)));
  // How a species is come by, as [lowest level, highest level]: in a field, as the partner, a
  // gift, a revived fossil, a sleeper on the road or a legend at its site.
  const met = {};
  const add = (species, lo, hi = lo) => (met[species] ??= []).push([lo, hi]);
  add('Pikachu', 5);
  add('Bulbasaur', 11, 24);
  add('Charmander', 12, 24);
  add('Squirtle', 13, 24);
  add('Snorlax', 30);
  for (const fossil of ['Omanyte', 'Kabuto', 'Aerodactyl']) add(fossil, 25);
  for (const site of Object.values(LEGENDARIES)) add(site.species, site.level);
  for (const field of Object.values(BIOMES)) for (const [species] of field.pool) add(species, field.min, field.max);
  const from = Object.fromEntries(Object.values(SPECIES).filter((s) => s.evolution).map((s) => [s.evolution.species, s]));
  /** The lowest level at which a player can own each species. */
  const own = Object.fromEntries(Object.entries(met).map(([id, spans]) => [id, Math.min(...spans.map(([lo]) => lo))]));
  for (let pass = 0; pass < 3; pass++)
    for (const [id, pre] of Object.entries(from))
      if (own[pre.name] !== undefined) own[id] = Math.min(own[id] ?? Infinity, Math.max(pre.evolution.level, own[pre.name] + 1));

  test('all 151 species can be owned, all but three by the level of the Champion’s strongest', () => {
    expect(CAP).toBe(35);
    expect(Object.keys(own).sort()).toEqual(Object.keys(SPECIES).sort());
    // Three wait for more: the fossils' second forms (level 40) and the one met after the League.
    expect(Object.keys(own).filter((id) => own[id] > CAP).sort()).toEqual(['Kabutops', 'Mewtwo', 'Omastar']);
  });
  test('each of the 164 moves is known by a creature a player meets, or learned by one they own, by that level', () => {
    const how = {};
    const note = (move, way) => (how[move] ??= []).push(way);
    for (const id of Object.keys(SPECIES)) {
      // Met with the move already known.
      for (const [lo, hi] of met[id] || [])
        for (let at = lo; at <= Math.min(hi, CAP); at++) for (const move of movesAt(id, at)) note(move, `${id} met at ${at}`);
      // Learned at a level after it is owned.
      for (const row of learnsetOf(id)) if (!row.start && row.level > own[id] && row.level <= CAP) note(row.name, `${id} at ${row.level}`);
      // Learned on evolving, at the earliest level that can happen.
      if (from[id] && own[id] <= CAP) for (const move of learnedOnEvolving(from[id].name, id, own[id])) note(move, `${id} on evolving at ${own[id]}`);
    }
    const missing = Object.keys(MOVES).filter((move) => !how[move]);
    expect(missing).toEqual(['Struggle']);
    expect(Object.keys(how)).toHaveLength(164);
    // The ones that take the longest are still inside the campaign.
    expect(how['Sky Attack']).toContain('Moltres at 33');
    expect(how['Kinesis']).toContain('Kadabra on evolving at 16');
    expect(how['Lovely Kiss'].some((way) => way.startsWith('Jynx met at 1'))).toBe(true);
  });
  test('Struggle is not learned: it is what a creature with no PP left does', () => {
    expect(Object.values(SPECIES).some((s) => s.learnset.some((row) => row.name === 'Struggle'))).toBe(false);
    const state = createGame();
    state.flags.dex = true;
    for (const slot of state.party[0].moves) slot.pp = 0;
    startBattle(state, 'wild', [createMonster('Rattata', 3)]);
    const r = battleAction(state, { type: 'move', index: 0 }, () => 0.5);
    expect(r.beats.find((b) => b.side === 'own' && b.kind === 'move').move).toBe('Struggle');
  });
});
