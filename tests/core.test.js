import { describe, expect, test } from 'bun:test';
import {
  BADGES,
  BIOMES,
  GYMS,
  LEGENDARIES,
  MOVES,
  SHOP,
  SPECIES,
  STORY_FLAGS,
  TRAINERS,
  VERSION,
  battleAction,
  biomePools,
  buy,
  catchChance,
  createGame,
  createMonster,
  deposit,
  deserialize,
  encounter,
  estimateDamage,
  interact,
  objective,
  objectiveTarget,
  serialize,
  speciesNames,
  swapBox,
  switchLead,
  typeEffectiveness,
  usePotion,
} from '../src/core/game.js';

import * as N from '../src/locales/names/index.js';
const zero = () => 0;
function seed(n = 12345) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function registered() {
  const s = createGame();
  interact(s, 'mart');
  interact(s, 'oak');
  return s;
}
const action = (s, type, index, rng = zero) => battleAction(s, { type, index }, rng);

// Test fixture for isolated reward/transition logic, never used in the full-campaign balance test.
function winFixture(s) {
  const trainer = s.battle.trainer,
    rng = seed(48);
  let turns = 0;
  while (s.battle && turns++ < 120) {
    const m = s.party[s.battle.active];
    const scores = m.moves.map((move) => (move.pp ? estimateDamage(m, s.battle.enemy, move) : -1));
    const index = scores.indexOf(Math.max(...scores));
    action(s, 'move', index, rng);
  }
  expect(s.battle, `${trainer} should finish`).toBeNull();
}

describe('field journal, shops and roster', () => {
  test('Pallet start, repeatable guidance, parcel and supplies only once; all actions return text', () => {
    const s = createGame();
    expect(s.version).toBe(VERSION);
    expect(s.player).toMatchObject({ x: 0, z: 99 });
    expect(s.party).toHaveLength(1);
    expect(s.party[0]).toMatchObject({ species: 'Pikachu', level: 5 });
    expect(s.dex).toEqual({ seen: ['Pikachu'], caught: ['Pikachu'] });
    expect(s.battle).toBeNull();
    expect(objective(s)).toContain(N.placeName('Viridian'));
    expect(interact(s, 'oak').text).toMatch(/parcel/i);
    expect(interact(s, 'gym-pewter').text).toContain(N.personName('Professor Oak'));
    expect(s.battle).toBeNull();
    expect(interact(s, 'mart').text).toContain(N.copy('places.palletTownCaps')); // as lettered on the parcel
    expect(objective(s)).toMatch(/Return the parcel/);
    interact(s, 'mart');
    expect(s.flags.parcel).toBe(true);
    expect(s.bag.balls).toBe(0);
    expect(interact(s, 'oak').text).toContain(`8 ${N.term('ball')}s`);
    interact(s, 'oak');
    expect(s.bag.balls).toBe(8);
    expect(s.flags.dex).toBe(true);
    expect(s.flags.parcel).toBe(false);
    expect(objective(s)).toContain(N.personName('Brock'));
    expect(interact(s, 'museum').text).toContain(N.speciesName('Mankey'));
    expect(interact(s, 'not-on-map').text.length).toBeGreaterThan(0);
  });
  test('the Sloppy Mart charges exactly once, rejects invalid or unaffordable purchases', () => {
    const s = registered(),
      before = s.money;
    expect(interact(s, 'mart').shop).toBe(true);
    expect(buy(s, 'Sloppy Ball', 2).ok).toBe(true);
    expect(s.money).toBe(before - 2 * SHOP.balls.price);
    expect(s.bag.balls).toBe(10);
    expect(buy(s, 'potion').ok).toBe(true);
    expect(s.bag.potions).toBe(4);
    const snap = serialize(s);
    for (const args of [
      ['ball', 99],
      ['ball', 0],
      ['ball', -2],
      ['ball', 1.5],
      ['toString'],
      ['potion', NaN],
    ])
      expect(buy(s, ...args).ok).not.toBe(true);
    expect(serialize(s)).toBe(snap);
  });
  test('every biome, kit and trainer refers to real playable content', () => {
    for (const [id, b] of Object.entries(BIOMES)) {
      for (const [species, weight] of b.pool) {
        expect(SPECIES[species]).toBeTruthy();
        expect(weight).toBeGreaterThan(0);
      }
      for (const rng of [zero, () => 0.51, () => 1]) {
        const s = registered();
        expect(encounter(s, id, rng).started).toBe(true);
        expect(s.battle.enemy.level).toBeGreaterThanOrEqual(b.min);
        expect(s.battle.enemy.level).toBeLessThanOrEqual(b.max);
      }
    }
    for (const s of Object.values(SPECIES)) {
      if (s.evolution) expect(SPECIES[s.evolution.species]).toBeTruthy();
      for (const step of s.learnset) expect(MOVES[step.name]).toBeTruthy();
      for (const level of [1, 5, 15, 25, 100]) {
        const mon = createMonster(s.name, level);
        expect(mon.moves.length).toBeWithin(1, 5);
        for (const move of mon.moves) expect(move.pp).toBe(move.maxPp);
      }
    }
    for (const t of Object.values(TRAINERS))
      for (const [n, l] of t.team) expect(createMonster(n, l)?.level).toBe(l);
    const s = registered();
    expect(encounter(s, '__proto__').started).not.toBe(true);
    expect(s.battle).toBeNull();
  });
  test('every field-guide species has a reachable catch, gift, or evolution', () => {
    const reachable = new Set([
      'Pikachu',
      'Snorlax',
      'Bulbasaur',
      'Charmander',
      'Squirtle',
      'Omanyte',
      'Kabuto',
      ...Object.values(LEGENDARIES).map((site) => site.species),
    ]);
    for (const field of Object.values(BIOMES))
      for (const [species] of field.pool) reachable.add(species);
    for (const species of reachable) {
      const evo = SPECIES[species].evolution;
      if (evo) reachable.add(evo.species);
    }
    expect([...reachable].sort()).toEqual(Object.keys(SPECIES).sort());
  });
  test('visible species override random grass, save anywhere, and preserve Route 2’s guaranteed Mankey', () => {
    const s = registered();
    encounter(s, 'route1', zero, 'Dragonite');
    expect(s.battle.enemy.species).toBe('Dragonite');
    expect(s.battle.enemy.level).toBe(BIOMES.route1.min);
    expect(deserialize(serialize(s))).toEqual(s);
    action(s, 'run');
    encounter(s, 'route2', zero, 'Nidoran♀');
    expect(s.battle.enemy.species).toBe('Nidoran♀');
    action(s, 'run');
    encounter(s, 'route2', () => 0.99, 'unknown');
    expect(s.battle.enemy.species).toBe('Mankey');
    expect(s.battle.enemy.level).toBe(7);
  });
  test('invalid overrides produce the same encounter as omitting the argument, including RNG consumption', () => {
    for (const invalid of ['MissingNo.', 'constructor', '__proto__', {}, 0, null]) {
      const a = registered(),
        b = registered(),
        ra = seed(97),
        rb = seed(97);
      encounter(a, 'meadow', ra);
      encounter(b, 'meadow', rb, invalid);
      expect(b).toEqual(a);
      expect(rb()).toBe(ra());
    }
  });
  test('public map catalogs match the engine, and objective targets follow the parcel, gyms, League, and ending', () => {
    expect(speciesNames).toEqual(Object.keys(SPECIES));
    for (const [id, field] of Object.entries(BIOMES))
      expect(biomePools[id]).toEqual(field.pool.map(([n]) => n));
    const s = createGame();
    expect(s.flags).toEqual(STORY_FLAGS);
    expect(s.flags).not.toBe(STORY_FLAGS);
    expect(objectiveTarget(s)).toBe('mart');
    interact(s, 'mart');
    expect(objectiveTarget(s)).toBe('oak');
    interact(s, 'oak');
    for (const gym of GYMS) {
      expect(objectiveTarget(s)).toBe(gym.id);
      s.badges.push(gym.badge);
    }
    expect(s.badges).toEqual(BADGES);
    expect(objectiveTarget(s)).toBe('league');
    s.flags.leagueStep = 5;
    s.flags.champion = true;
    expect(objectiveTarget(s)).toBeNull();
  });
  test('early counter, Sloppydex uniqueness, six-member party, storage swaps and deposit guard', () => {
    const s = registered();
    encounter(s, 'route2', () => 0.99);
    expect(s.battle.enemy.species).toBe('Mankey');
    expect(s.battle.enemy.moves.map((m) => m.name)).toContain('Low Kick');
    const potential = s.battle.enemy,
      full = catchChance(potential);
    potential.hp = 1;
    expect(catchChance(potential)).toBeGreaterThan(full);
    expect(action(s, 'ball').outcome).toBe('caught');
    expect(s.party[1].hp).toBe(1);
    for (let i = 0; i < 5; i++) {
      encounter(s, 'route1', zero);
      action(s, 'ball');
    }
    expect(s.party).toHaveLength(6);
    expect(s.box).toHaveLength(1);
    expect(s.dex.caught).toEqual(['Pikachu', 'Mankey', 'Pidgey']);
    expect(swapBox(s, 0, 1).ok).toBe(true);
    expect(s.box[0].species).toBe('Mankey');
    expect(deposit(s, 0).ok).toBe(true);
    expect(s.party).toHaveLength(5);
    expect(swapBox(s, 0).ok).toBe(true);
    expect(s.party).toHaveLength(6);
    expect(switchLead(s, 5).ok).toBe(true);
    expect(s.party[0].species).toBe('Mankey');
    expect(deposit(createGame(), 0).ok).not.toBe(true);
  });
  test('potions do not revive or waste inventory; center and Mom restore HP/PP/status and update checkpoint', () => {
    const s = registered(),
      m = s.party[0];
    expect(usePotion(s).ok).not.toBe(true);
    expect(s.bag.potions).toBe(3);
    m.hp = 1;
    expect(usePotion(s).ok).toBe(true);
    expect(m.hp).toBe(m.maxHp);
    expect(s.bag.potions).toBe(2);
    m.hp = 0;
    m.moves[0].pp = 0;
    m.status = 'poison';
    expect(usePotion(s).ok).not.toBe(true);
    Object.assign(s.player, { x: 12.5, z: -4.75 });
    interact(s, 'center');
    expect(s.lastCenter).toEqual({ x: 12.5, z: -4.75 });
    expect(m.hp).toBe(m.maxHp);
    expect(m.moves[0].pp).toBe(m.moves[0].maxPp);
    expect(m.status).toBeNull();
    interact(s, 'mom');
    expect(s.lastCenter).toEqual({ x: 0, z: 99 });
  });
});

describe('turn resolution and campaign events', () => {
  test('type chart handles double weaknesses, dual-type immunities and STAB; moves spend PP against an immunity', () => {
    expect(typeEffectiveness('electric', 'Onix')).toBe(0);
    expect(typeEffectiveness('ground', 'Pikachu')).toBe(2);
    expect(typeEffectiveness('ground', 'Pidgey')).toBe(0);
    expect(typeEffectiveness('water', 'Rhydon')).toBe(4);
    expect(typeEffectiveness('ice', 'Dragonite')).toBe(4);
    expect(typeEffectiveness('fighting', 'Gastly')).toBe(0);
    expect(typeEffectiveness('normal', ['ghost', 'poison'])).toBe(0);
    expect(typeEffectiveness('grass', 'Charizard')).toBe(0.25);
    const s = registered();
    interact(s, 'gym-pewter');
    const hp = s.battle.enemy.hp,
      pp = s.party[0].moves[0].pp;
    const r = action(s, 'move', 0);
    expect(r.text).toMatch(/no effect/);
    expect(s.battle.enemy.hp).toBe(hp);
    expect(s.party[0].moves[0].pp).toBe(pp - 1);
    expect(estimateDamage(s.party[0], s.battle.enemy, 'Thunder Shock')).toBe(0);
  });
  test('trainer cannot be caught or fled, invalid move does not consume turns; wild attempts can fail or flee', () => {
    const s = registered();
    interact(s, 'blue');
    expect(s.battle.trainer).toBe('Blue');
    expect(s.battle.enemy.species).toBe('Eevee');
    const old = serialize(s);
    for (const [type, index] of [['run'], ['ball'], ['move', 99], ['switch', 0], ['other']])
      expect(action(s, type, index).ok).not.toBe(true);
    expect(serialize(s)).toBe(old);
    const w = registered();
    encounter(w, 'route1', zero);
    const hp = w.party[0].hp;
    action(w, 'ball', undefined, () => 0.99);
    expect(w.bag.balls).toBe(7);
    expect(w.battle.turn).toBe(1);
    expect(w.party[0].hp).toBeLessThanOrEqual(hp);
    expect(action(w, 'run').outcome).toBe('fled');
    expect(w.battle).toBe(null);
  });
  test('a switch spends a turn, forced replacement prevents free hits, blackout uses the nearest visited rest point', () => {
    const s = registered();
    s.player.x = 22;
    s.player.z = -19;
    interact(s, 'center');
    s.player.x = 77;
    s.player.z = 3;
    s.party.push(createMonster('Pidgey', 3));
    interact(s, 'blue');
    expect(action(s, 'switch', 1).ok).toBe(true);
    expect(s.battle.active).toBe(1);
    expect(s.battle.turn).toBe(1);
    s.party[1].hp = 1;
    const hp = s.party[0].hp;
    action(s, 'move', 0);
    expect(s.battle.active).toBe(0);
    expect(s.party[0].hp).toBe(hp);
    s.party[0].hp = 1;
    const money = s.money;
    // Growl: the partner cannot win this turn, and Eevee's Tackle ends it.
    expect(s.party[0].moves[1].name).toBe('Growl');
    expect(action(s, 'move', 1).outcome).toBe('blackout');
    expect(s.player).toMatchObject({ x: 22, z: -19 });
    expect(s.flags.blue).toBe(false);
    expect(s.money).toBeLessThan(money);
    for (const mon of s.party) {
      expect(mon.hp).toBe(mon.maxHp);
      expect(mon.moves.every((m) => m.pp === m.maxPp)).toBe(true);
    }
  });
  test('depleted moves reject when alternatives exist; total exhaustion uses Struggle', () => {
    const s = registered();
    encounter(s, 'route1', zero);
    s.party[0].moves[0].pp = 0;
    expect(action(s, 'move', 0).ok).not.toBe(true);
    expect(s.battle.turn).toBe(0);
    s.party[0].moves.forEach((m) => {
      m.pp = 0;
    });
    expect(action(s, 'move', 0).text).toContain(N.moveName('Struggle'));
  });
  test('shared XP evolves and records partners, keeps fainted partners fainted', () => {
    const s = registered();
    s.party = [
      createMonster('Pikachu', 20),
      createMonster('Caterpie', 6),
      createMonster('Rattata', 5),
    ];
    const caterpie = s.party[1];
    caterpie.xp = caterpie.xpNext - 1;
    s.party[2].hp = 0;
    encounter(s, 'route1', zero);
    action(s, 'move', s.party[0].moves.findIndex((m) => m.name === 'Thunderbolt'));
    expect(s.battle).toBeNull();
    expect(caterpie.species).toBe('Metapod');
    expect(s.dex.caught).toContain('Metapod');
    expect(caterpie.hp).toBeGreaterThan(0);
    expect(s.party[2].hp).toBe(0);
  });
  test('gifts are one-time, badge gated and stored when full; the shared Rocket battle never awards a Flute', () => {
    const s = registered();
    expect(interact(s, 'gift-squirtle').gift).toBeUndefined();
    expect(interact(s, 'snorlax').started).not.toBe(true);
    s.party = [createMonster('Alakazam', 55)];
    s.badges = BADGES.slice(0, 3);
    for (const [id, n] of [
      ['gift-bulbasaur', 'Bulbasaur'],
      ['gift-charmander', 'Charmander'],
      ['gift-squirtle', 'Squirtle'],
    ]) {
      expect(interact(s, id).gift).toBe(n);
      expect(interact(s, id).gift).toBeUndefined();
      expect(s.dex.caught).toContain(n);
    }
    interact(s, 'jessie');
    expect(s.battle.trainer).toBe('Jessie & James');
    winFixture(s);
    expect(s.flags.jessie).toBe(true);
    expect(s.flags.flute).toBe(false);
    expect(deserialize(serialize(s)).flags.flute).toBe(false);
    expect(s.flags.snorlax).toBe(false);
    expect(interact(s, 'snorlax').started).not.toBe(true);
  });
});

describe('saves', () => {
  test('round-trip new game, damaged monsters, active wild and mid-team trainer fights without changing HP/PP/turn order', () => {
    expect(deserialize(serialize(createGame()))).toEqual(createGame());
    const s = registered();
    encounter(s, 'route2', zero);
    action(s, 'move', 1);
    expect(s.battle).not.toBeNull();
    expect(deserialize(serialize(s))).toEqual(s);
    const a = deserialize(serialize(s)),
      b = deserialize(serialize(s));
    expect(action(a, 'ball', undefined, seed(93))).toEqual(action(b, 'ball', undefined, seed(93)));
    expect(a).toEqual(b);
    const t = registered();
    t.party.push(createMonster('Squirtle', 18));
    switchLead(t, 1);
    interact(t, 'gym-pewter');
    action(t, 'move', 0);
    expect(t.battle.defeated).toBe(1);
    expect(t.battle.enemy.species).toBe('Onix');
    // The directly inserted test partner must be documented as it would be by a capture or gift.
    t.dex.seen.push('Squirtle');
    t.dex.caught.push('Squirtle');
    expect(deserialize(serialize(t))).toEqual(t);
  });
  test('rejects corrupt/unversioned saves and repairs untrusted optional fields without paying out', () => {
    for (const raw of [
      null,
      '',
      '{',
      'null',
      '[]',
      '{}',
      JSON.stringify({ version: VERSION + 1, party: [] }),
    ])
      expect(deserialize(raw)).toBeNull();
    let s = registered();
    s.party[0].species = 'Constructor';
    expect(deserialize(serialize(s))).toBeNull();
    s = registered();
    interact(s, 'gym-pewter');
    s.battle.opponentId = 'league-champion';
    s.party[0].maxHp = 1000000;
    s.party[0].hp = 999999;
    s.party[0].moves[0].power = 2000;
    s.party[0].moves[0].pp = 999999;
    s.player = { x: 'oops', z: 100 };
    s.dex = { caught: null, seen: ['__proto__'] };
    s.flags.champion = true;
    s.flags.leagueStep = 4;
    const out = deserialize(serialize(s));
    expect(out.battle).toBeNull();
    expect(out.badges).toEqual([]);
    expect(out.money).toBe(s.money);
    expect(out.flags.champion).toBe(false);
    expect(out.player).toMatchObject({ x: 0, z: 99 });
    expect(out.dex.caught).toEqual(['Pikachu']);
    expect(out.party[0]).toEqual(createMonster('Pikachu', 5));
  });
});
