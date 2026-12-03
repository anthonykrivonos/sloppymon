// Individual values (src/core/values.js, docs/INDIVIDUAL-VALUES.md): the formula, who has
// values of their own and who stays neutral, how EVs are earned and when they count, and that a
// wild SloppyMon is one individual before the fight, in it, in the party and in a save.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BIOMES,
  EV_MAX,
  GYMS,
  IV_MAX,
  LEAGUE,
  LEGENDARIES,
  SPECIES,
  TRAINERS,
  VALUE_STATS,
  battleAction,
  boardPartner,
  collectPartner,
  createGame,
  createMonster,
  deposit,
  deserialize,
  encounter,
  fieldLevel,
  individualValues,
  interact,
  serialize,
  speciesNames,
  statValue,
  statsFor,
  swapBox,
  walkDayCare,
  wildIvs,
  wildPreview,
  BADGES,
} from '../src/core/game.js';
import { startBattle, startTrainer } from '../src/core/battle.js';
import { grantXp, xpForNext } from '../src/core/state.js';
import { evBonus, gainEvs, hpIv, readEvs, readIvs } from '../src/core/values.js';
import { fieldBook } from '../src/fieldbook.js';
import { partyPage } from '../src/ui/roster.js';
import { overrideCopy } from '../src/locales/messages.js';
import { term } from '../src/locales/names/index.js';
import { registerInduction } from '../src/hall-record.js';
import { trailResidents } from '../src/world.js';
import { wildRoll } from '../src/wild-behavior.js';
import pallet from '../tools/pallet-legacy-example.json';
import celadon from '../tools/celadon-legacy-scope-example.json';
import tower from '../tools/tower7-03-examples.json';

const root = join(import.meta.dir, '..');
const STATS = ['maxHp', 'attack', 'defense', 'special', 'speed'];
const stats = (mon) => Object.fromEntries(STATS.map((k) => [k, mon[k]]));
// The rule of the game before there were individual values, written out again.
const oldStats = (species, level) => {
  const [hp, attack, defense, special, speed] = SPECIES[species].base.map((b) =>
    Math.floor(((2 * b + 15) * level) / 100),
  );
  return {
    maxHp: hp + level + 10,
    attack: attack + 5,
    defense: defense + 5,
    special: special + 5,
    speed: speed + 5,
  };
};
const ready = (...team) => {
  const g = createGame();
  g.flags.dex = true;
  g.flags.route2Scouted = true;
  if (team.length) g.party = team.map(([species, level, values]) => createMonster(species, level, false, values));
  return g;
};
const lcg = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const IVS = { attack: 8, defense: 13, speed: 5, special: 9 };
/** Ends the opponent with the first damaging move. */
const kill = (g, settings) => {
  g.battle.enemy.hp = 1;
  const hero = g.party[g.battle.active];
  return battleAction(g, { type: 'move', index: hero.moves.findIndex((m) => m.power > 0) }, () => 0.25, settings);
};

describe('the formula', () => {
  test('hand-checked against the published formula of the original', () => {
    // The worked example the published formula is usually shown with: a level 81 individual of
    // base 35/55/30/90/50 (HP/Attack/Defense/Speed/Special) with IVs 8/13/5/9 (so HP 7) and EVs
    // 22850/23140/17280/24795/19625 has 189 HP and 137/101/190/128.
    //   HP:      floor(((35 + 7) * 2 + floor(ceil(sqrt(22850)) / 4)) * 81 / 100) + 81 + 10
    //          = floor((84 + floor(152 / 4)) * 0.81) + 91 = floor(122 * 0.81) + 91 = 98 + 91
    //   Attack:  floor((126 + floor(153 / 4)) * 0.81) + 5 = floor(164 * 0.81) + 5 = 132 + 5
    //   Defense: floor((86 + floor(132 / 4)) * 0.81) + 5 = floor(119 * 0.81) + 5 = 96 + 5
    //   Speed:   floor((190 + floor(158 / 4)) * 0.81) + 5 = floor(229 * 0.81) + 5 = 185 + 5
    //   Special: floor((118 + floor(141 / 4)) * 0.81) + 5 = floor(153 * 0.81) + 5 = 123 + 5
    expect(hpIv(IVS)).toBe(7);
    expect(statValue(35, 7, 22850, 81, true)).toBe(189);
    expect(statValue(55, 8, 23140, 81)).toBe(137);
    expect(statValue(30, 13, 17280, 81)).toBe(101);
    expect(statValue(90, 5, 24795, 81)).toBe(190);
    expect(statValue(50, 9, 19625, 81)).toBe(128);
    // The same individual through the game's own species data and monster maker.
    expect(SPECIES.Pikachu.base).toEqual([35, 55, 30, 50, 90]);
    const evs = { hp: 22850, attack: 23140, defense: 17280, speed: 24795, special: 19625 };
    expect(statsFor('Pikachu', 81, IVS, evs)).toEqual({ maxHp: 189, attack: 137, defense: 101, special: 128, speed: 190 });
    expect(stats(createMonster('Pikachu', 81, false, { ivs: IVS, evs, evsApplied: evs }))).toEqual({
      maxHp: 189, attack: 137, defense: 101, special: 128, speed: 190,
    });
    // The highest numbers the original can show: base 250 HP gives 703, base 154 gives 406.
    //   floor((265 * 2 + 63) * 100 / 100) + 110 = 703;  floor((169 * 2 + 63)) + 5 = 406
    expect(statValue(250, 15, 65535, 100, true)).toBe(703);
    expect(statValue(154, 15, 65535, 100)).toBe(406);
    // The lowest: a level 1 individual of base 5 with nothing: floor(10 / 100) + 5 = 5.
    expect(statValue(5, 0, 0, 1)).toBe(5);
    // Without EVs, at level 50, base 100: IV 0 gives 105, IV 15 gives 120, neutral 112.
    expect([statValue(100, 0, 0, 50), statValue(100, 15, 0, 50), statValue(100, null, 0, 50)]).toEqual([105, 120, 112]);
  });
  test('an EV counter adds floor(ceil(sqrt(EV)) / 4), from 0 to 63', () => {
    expect([0, 1, 2, 9, 10, 16, 17, 255, 256, 257].map(evBonus)).toEqual([0, 0, 0, 0, 1, 1, 1, 4, 4, 4]);
    // 225 is 15 squared (3), 226 needs a root of 16 (4)
    expect([225, 226, 2500, 2501, 10000, 40000].map(evBonus)).toEqual([3, 4, 12, 12, 25, 50]);
    // the root is one byte in the original: 255 at most, so 63 and never 64
    expect([63 * 63 * 16, 64009, 65025, 65026, 65535, 70000, -4, NaN].map(evBonus)).toEqual([63, 63, 63, 63, 63, 63, 0, 0]);
    let last = 0;
    for (let ev = 0; ev <= EV_MAX; ev++) {
      const bonus = evBonus(ev);
      // by whole numbers alone: the smallest root whose square reaches the counter
      let root = 0;
      while (root * root < ev) root++;
      if (bonus !== Math.floor(Math.min(255, root) / 4) || bonus < last) throw new Error(`EV ${ev}: ${bonus}`);
      last = bonus;
    }
    expect(last).toBe(63);
  });
  test('the HP value is the low bit of Attack, Defense, Speed and Special, as 8, 4, 2 and 1', () => {
    expect(hpIv({ attack: 15, defense: 15, speed: 15, special: 15 })).toBe(15);
    expect(hpIv({ attack: 14, defense: 14, speed: 14, special: 14 })).toBe(0);
    expect(hpIv({ attack: 1, defense: 0, speed: 0, special: 0 })).toBe(8);
    expect(hpIv({ attack: 0, defense: 1, speed: 0, special: 0 })).toBe(4);
    expect(hpIv({ attack: 0, defense: 0, speed: 1, special: 0 })).toBe(2);
    expect(hpIv({ attack: 0, defense: 0, speed: 0, special: 1 })).toBe(1);
    expect(hpIv({ attack: 10, defense: 13, speed: 12, special: 7 })).toBe(5); // 0, 1, 0, 1
    let n = 0;
    for (let attack = 0; attack <= IV_MAX; attack++)
      for (let defense = 0; defense <= IV_MAX; defense++)
        for (let speed = 0; speed <= IV_MAX; speed++)
          for (let special = 0; special <= IV_MAX; special++) {
            const ivs = { attack, defense, speed, special };
            if (hpIv(ivs) !== (attack % 2) * 8 + (defense % 2) * 4 + (speed % 2) * 2 + (special % 2)) throw new Error(JSON.stringify(ivs));
            n++;
          }
    expect(n).toBe(65536);
    expect(individualValues(createMonster('Pidgey', 9, false, { ivs: IVS })).ivs).toEqual({ hp: 7, ...IVS });
  });
});

describe('a creature without values of its own is neutral', () => {
  test('all 151 species at levels 1, 5, 50 and 100 have the stats they always had', () => {
    expect(speciesNames).toHaveLength(151);
    let checked = 0;
    for (const species of speciesNames)
      for (const level of [1, 5, 50, 100]) {
        const mon = createMonster(species, level);
        expect(stats(mon), `${species} ${level}`).toEqual(oldStats(species, level));
        expect(mon.hp).toBe(mon.maxHp);
        expect('ivs' in mon || 'evs' in mon || 'evsApplied' in mon).toBe(false);
        expect(statsFor(species, level)).toEqual(oldStats(species, level));
        checked++;
      }
    expect(checked).toBe(604);
    // and every level of a few
    for (const species of ['Pikachu', 'Chansey', 'Mewtwo', 'Magikarp', 'Snorlax'])
      for (let level = 1; level <= 100; level++) expect(stats(createMonster(species, level))).toEqual(oldStats(species, level));
  });
  test('it reads as neutral: no IVs to show, EVs at 0, and the constant is an IV of 7.5', () => {
    const mon = createMonster('Bulbasaur', 30);
    expect(individualValues(mon)).toEqual({
      neutral: true,
      ivs: null,
      evs: { hp: 0, attack: 0, defense: 0, speed: 0, special: 0 },
      applied: { hp: 0, attack: 0, defense: 0, speed: 0, special: 0 },
    });
    expect(individualValues(null).neutral).toBe(true);
    for (const base of [5, 45, 100, 255])
      for (const level of [1, 7, 35, 100]) {
        expect(statValue(base, null, 0, level)).toBe(Math.floor(((base + 7.5) * 2 * level) / 100) + 5);
        expect(statValue(base, null, 0, level)).toBeGreaterThanOrEqual(statValue(base, 7, 0, level));
        expect(statValue(base, null, 0, level)).toBeLessThanOrEqual(statValue(base, 8, 0, level));
      }
  });
  test('trainers, the League, gifts, the starter, set encounters and their catches are neutral', () => {
    const neutral = (mon, label) => {
      expect(individualValues(mon).neutral, label).toBe(true);
      expect(stats(mon), label).toEqual(oldStats(mon.species, mon.level));
    };
    neutral(createGame().party[0], 'starter');
    let fights = 0;
    for (const id of [...GYMS.map((g) => g.id), ...LEAGUE.map((l) => l.id), ...Object.keys(TRAINERS)]) {
      const g = ready(['Mewtwo', 70]);
      g.flags.pallet = undefined;
      if (!startTrainer(g, id).started) continue;
      for (const mon of [g.battle.enemy, ...g.battle.remaining]) neutral(mon, id);
      fights++;
    }
    expect(fights).toBeGreaterThanOrEqual(GYMS.length + LEAGUE.length);
    // the three story gifts
    const g = ready(['Pikachu', 30]);
    g.badges = GYMS.slice(0, 3).map((gym) => gym.badge);
    for (const id of ['gift-bulbasaur', 'gift-charmander', 'gift-squirtle']) expect(interact(g, id).ok, id).toBe(true);
    for (const mon of g.party.slice(1)) neutral(mon, 'gift');
    expect(g.party).toHaveLength(4);
    // a legendary site, in the fight and once caught
    for (const site of Object.values(LEGENDARIES)) {
      const s = ready(['Mewtwo', 70]);
      s.badges = GYMS.map((gym) => gym.badge);
      s.flags.champion = true;
      s.flags.leagueStep = LEAGUE.length;
      s.bag.balls = 5;
      const shown = wildPreview(s, site.biome, site.species, 0.37);
      expect(encounter(s, site.biome, () => 0.37, site.species).started, site.id).toBe(true);
      neutral(s.battle.enemy, site.id);
      expect(stats(shown)).toEqual(stats(s.battle.enemy));
      expect(individualValues(shown).neutral).toBe(true);
      s.battle.enemy.hp = 1;
      expect(battleAction(s, { type: 'ball' }, () => 0).outcome).toBe('caught');
      neutral(s.party.at(-1), site.id);
    }
    // the set first fight of Route 2: shown, fought and caught as the same neutral Mankey
    const scout = ready(['Pikachu', 9]);
    scout.flags.route2Scouted = false;
    scout.bag.balls = 3;
    const shown = wildPreview(scout, 'route2', 'Mankey', 0.9);
    expect(shown.level).toBe(7);
    expect(fieldLevel(scout, 'route2', 'Mankey', 0.9)).toBe(7);
    encounter(scout, 'route2', () => 0.9, 'Mankey', 'Bold');
    expect(scout.battle.enemy).toEqual({ ...shown, temperament: 'Bold' });
    neutral(scout.battle.enemy, 'scout');
    // after it, a Route 2 Mankey is an individual like any other
    expect(individualValues(wildPreview(scout, 'route2', 'Mankey', 0.9)).neutral).toBe(false);
  });
});

describe('EVs are earned with experience', () => {
  const make = (enemies = [['Pidgey', 3]]) => {
    const g = ready(['Pikachu', 12], ['Pidgey', 12], ['Caterpie', 12], ['Rattata', 12], ['Golem', 100]);
    g.badges = BADGES.slice(0, 1); // one badge vouches for level 12 (tests/balance.test.js)
    g.party[3].hp = 0;
    g.box = [createMonster('Gastly', 12)];
    startBattle(g, null, enemies.map(([species, level]) => createMonster(species, level)), 'route1');
    return g;
  };
  const evs = (g) => g.party.map((m) => individualValues(m).evs);
  const none = { hp: 0, attack: 0, defense: 0, speed: 0, special: 0 };
  // Pidgey's base stats: 40 HP, 45 Attack, 40 Defense, 35 Special, 56 Speed.
  const pidgey = { hp: 40, attack: 45, defense: 40, speed: 56, special: 35 };
  const shared = { hp: 20, attack: 22, defense: 20, speed: 28, special: 17 }; // floor of half

  test('Exp. Share On: the one that fought adds the base stats, the bench half, as with experience', () => {
    const g = make();
    expect(SPECIES.Pidgey.base).toEqual([40, 45, 40, 35, 56]);
    expect(kill(g).outcome).toBe('won');
    // a fainted one, a level 100 one and one in storage earn no experience and no EVs
    expect(evs(g)).toEqual([pidgey, shared, shared, none, none]);
    expect(individualValues(g.box[0]).evs).toEqual(none);
    expect(g.party.map((m) => m.xp > 0)).toEqual([true, true, true, false, false]);
    expect('evs' in g.party[3] || 'evs' in g.party[4] || 'evs' in g.box[0]).toBe(false);
    // the preference left out is On
    const again = make(),
      on = make();
    kill(again);
    kill(on, { expShare: true });
    expect(on).toEqual(again);
  });
  test('Exp. Share Off: only those that fought, each the full base stats', () => {
    const g = make([['Pidgey', 3], ['Rattata', 3]]);
    battleAction(g, { type: 'switch', index: 1 }, () => 0.25, { expShare: false });
    kill(g, { expShare: false });
    expect(evs(g)).toEqual([pidgey, pidgey, none, none, none]);
    // the next opponent counts those in front of it only: Rattata is 30/56/35/25/72
    expect(SPECIES.Rattata.base).toEqual([30, 56, 35, 25, 72]);
    expect(kill(g, { expShare: false }).outcome).toBe('won');
    expect(evs(g)).toEqual([pidgey, { hp: 70, attack: 101, defense: 75, speed: 128, special: 60 }, none, none, none]);
  });
  test('a counter stops at 65535, and a full one earns nothing more', () => {
    const g = make();
    g.party[0].evs = { hp: EV_MAX - 10, attack: EV_MAX, defense: 0, speed: 65500, special: 65499 };
    kill(g);
    expect(g.party[0].evs).toEqual({ hp: EV_MAX, attack: EV_MAX, defense: 40, speed: EV_MAX, special: 65534 });
    const mon = createMonster('Mew', 50);
    expect(gainEvs(mon, 'Chansey')).toEqual({ hp: 250, attack: 5, defense: 5, speed: 50, special: 105 });
    for (let i = 0; i < 20000; i++) gainEvs(mon, 'Mewtwo');
    expect(mon.evs).toEqual({ hp: EV_MAX, attack: EV_MAX, defense: EV_MAX, speed: EV_MAX, special: EV_MAX });
    expect(gainEvs(mon, 'Mewtwo')).toEqual(none);
    expect(gainEvs(mon, 'nobody')).toBeNull();
  });
  test('a trainer’s SloppyMon gives EVs like a wild one, and an individual keeps its IVs while it earns', () => {
    const g = ready(['Pikachu', 30, { ivs: IVS }]);
    expect(startTrainer(g, GYMS[1].id).started).toBe(true);
    const foe = g.battle.enemy.species,
      [hp, attack, defense, special, speed] = SPECIES[foe].base;
    kill(g);
    expect(g.party[0].evs).toEqual({ hp, attack, defense, speed, special });
    expect(g.party[0].ivs).toEqual(IVS);
    expect(individualValues(g.party[0])).toMatchObject({ neutral: false, ivs: { hp: 7, ...IVS } });
  });
});

describe('stats are made again at a level and at an evolution, and not before', () => {
  test('EVs wait for the next level', () => {
    const g = ready(['Pikachu', 40, { ivs: IVS }]);
    const mon = g.party[0],
      before = stats(mon);
    expect(before).toEqual(statsFor('Pikachu', 40, IVS, null));
    for (let i = 0; i < 40; i++) gainEvs(mon, 'Chansey'); // 10000 HP, 200 Attack and Defense, 2000 Speed, 4200 Special
    expect(mon.evs).toEqual({ hp: 10000, attack: 200, defense: 200, speed: 2000, special: 4200 });
    expect(stats(mon)).toEqual(before);
    expect(individualValues(mon).applied).toEqual({ hp: 0, attack: 0, defense: 0, speed: 0, special: 0 });
    // a save in between gives the same numbers back, not the ones the EVs would give
    const loaded = deserialize(serialize(g)).party[0];
    expect(loaded).toEqual(mon);
    expect(stats(loaded)).toEqual(before);
    // experience short of a level changes nothing
    grantXp(g, mon, xpForNext(40) - 1, []);
    expect(mon.level).toBe(40);
    expect(stats(mon)).toEqual(before);
    grantXp(g, mon, 1, []);
    expect(mon.level).toBe(41);
    expect(stats(mon)).toEqual(statsFor('Pikachu', 41, IVS, mon.evs));
    expect(stats(mon)).not.toEqual(statsFor('Pikachu', 41, IVS, null));
    // by hand, HP: floor(((35 + 7) * 2 + floor(100 / 4)) * 41 / 100) + 41 + 10 = floor(44.69) + 51
    expect(mon.maxHp).toBe(95);
    // Special: floor(((50 + 9) * 2 + floor(ceil(sqrt(4200)) / 4)) * 0.41) + 5 = floor(134 * 0.41) + 5
    expect(mon.special).toBe(59);
    expect(individualValues(mon).applied).toEqual(mon.evs);
    expect(mon.hp).toBe(mon.maxHp); // it was whole, and the new HP came with the level
  });
  test('the level won from an opponent already counts that opponent', () => {
    const g = ready(['Pidgey', 12, { ivs: IVS }]);
    g.party[0].xp = g.party[0].xpNext - 1;
    startBattle(g, null, [createMonster('Machop', 5)], 'route1');
    kill(g);
    const mon = g.party[0];
    expect(mon.level).toBeGreaterThan(12);
    expect(SPECIES.Machop.base).toEqual([70, 80, 50, 35, 35]);
    expect(mon.evs).toEqual({ hp: 70, attack: 80, defense: 50, speed: 35, special: 35 });
    expect(mon.evsApplied).toEqual(mon.evs);
    expect(stats(mon)).toEqual(statsFor('Pidgey', mon.level, IVS, mon.evs));
  });
  test('an evolution keeps the individual: the same IVs and EVs, the new species’ stats with them', () => {
    const g = ready(['Caterpie', 6, { ivs: IVS }]);
    const mon = g.party[0];
    for (let i = 0; i < 30; i++) gainEvs(mon, 'Onix');
    const evs = { ...mon.evs };
    grantXp(g, mon, xpForNext(6), []);
    expect(mon.species).toBe('Metapod');
    expect(mon.level).toBe(7);
    expect(mon.ivs).toEqual(IVS);
    expect(mon.evs).toEqual(evs);
    expect(stats(mon)).toEqual(statsFor('Metapod', 7, IVS, evs));
    expect(stats(mon)).not.toEqual(oldStats('Metapod', 7));
    // a neutral one that evolves stays neutral, with its EVs
    const old = ready(['Caterpie', 6]).party[0];
    gainEvs(old, 'Chansey');
    grantXp(ready(), old, xpForNext(6), []);
    expect(old.species).toBe('Metapod');
    expect(individualValues(old)).toMatchObject({ neutral: true, ivs: null, evs: { hp: 250 }, applied: { hp: 250 } });
    expect(stats(old)).toEqual(statsFor('Metapod', 7, null, old.evs));
    expect(old.maxHp).toBe(oldStats('Metapod', 7).maxHp + Math.floor((4 * 7) / 100)); // sqrt(250) is 16 at most: +4 before the level
    // and without EVs a neutral one grows exactly as it always did
    const plain = ready(['Caterpie', 6]).party[0];
    grantXp(ready(), plain, 5000, []);
    expect(stats(plain)).toEqual(oldStats(plain.species, plain.level));
    expect(plain.species).toBe('Butterfree');
    expect('evs' in plain || 'ivs' in plain || 'evsApplied' in plain).toBe(false);
  });
});

describe('a wild SloppyMon is one individual', () => {
  const herd = trailResidents();
  test('what the field shows is what is fought and what is caught, over every resident and many appearances', () => {
    const biomes = new Set(),
      seen = new Set();
    const sums = { attack: 0, defense: 0, speed: 0, special: 0, hp: 0 },
      values = { attack: new Set(), defense: new Set(), speed: new Set(), special: new Set(), hp: new Set() };
    let fights = 0;
    for (const e of herd) {
      for (let appearance = 0; appearance < 10; appearance++) {
        const g = ready(['Mewtwo', 80]);
        g.bag.balls = 2;
        const roll = wildRoll(e),
          shown = wildPreview(g, e.biome, e.species, roll),
          v = individualValues(shown);
        expect(wildPreview(g, e.biome, e.species, wildRoll(e))).toEqual(shown); // asked again, the same
        expect(g.battle).toBeNull();
        expect(shown.level).toBe(fieldLevel(g, e.biome, e.species, roll));
        if (shown.species in LEGENDARIES || Object.values(LEGENDARIES).some((s) => s.species === e.species)) continue;
        expect(v.neutral).toBe(false);
        expect(stats(shown)).toEqual(statsFor(e.species, shown.level, shown.ivs, null));
        let draws = 0;
        const r = encounter(g, e.biome, () => (draws++, wildRoll(e)), e.species, e.temperament);
        expect(r.started).toBe(true);
        expect(draws).toBe(1); // one number, as before: none is drawn for the IVs
        const foe = g.battle.enemy;
        expect(foe).toEqual({ ...shown, temperament: e.temperament });
        expect(individualValues(foe)).toEqual(v);
        // a save in the middle of the fight resumes with it
        expect(deserialize(serialize(g)).battle.enemy).toEqual(foe);
        // caught: the same individual, in the party
        foe.hp = 1;
        expect(battleAction(g, { type: 'ball' }, () => 0).outcome).toBe('caught');
        const mine = g.party[1];
        expect(individualValues(mine)).toEqual(v);
        expect({ ...mine, hp: mine.maxHp }).toEqual({ ...shown, temperament: e.temperament });
        expect(deserialize(serialize(g)).party[1]).toEqual(mine);
        for (const stat of Object.keys(sums)) {
          sums[stat] += v.ivs[stat];
          values[stat].add(v.ivs[stat]);
        }
        seen.add(`${v.ivs.attack}/${v.ivs.defense}/${v.ivs.speed}/${v.ivs.special}`);
        biomes.add(e.biome);
        fights++;
        e.hidden = 38 + appearance * 61.5; // out of sight; the next one is another individual
      }
    }
    expect(fights).toBeGreaterThan(600);
    expect(biomes.size).toBeGreaterThanOrEqual(10);
    // individuals differ, every value from 0 to 15 comes up for every stat, and they average 7.5
    expect(seen.size).toBeGreaterThan(fights * 0.97);
    for (const stat of Object.keys(sums)) {
      expect(values[stat].size, stat).toBe(16);
      expect(Math.abs(sums[stat] / fights - 7.5), stat).toBeLessThan(0.6);
    }
  });
  test('the IVs come from who it is and which appearance, and from nothing else', () => {
    const a = trailResidents(),
      b = trailResidents();
    const ivs = (list) => list.map((e) => wildIvs(e.species, wildRoll(e)));
    expect(ivs(a)).toEqual(ivs(b));
    for (const e of [...a, ...b]) e.hidden = 99;
    for (const e of b) e.x += 3; // where it has wandered, the clock and the party do not matter
    expect(ivs(a)).toEqual(ivs(b));
    const g = ready(['Pikachu', 5]),
      strong = ready(['Mewtwo', 90]);
    for (const e of a.slice(0, 40)) {
      const one = wildPreview(g, e.biome, e.species, wildRoll(e));
      expect(wildPreview(strong, e.biome, e.species, wildRoll(e))).toEqual(one);
    }
    expect(wildPreview(g, 'nowhere', 'Pidgey', 0.5)).toBeNull();
    expect(wildPreview(g, 'route1', 'nobody', 0.5)).toBeNull();
    expect(wildPreview(g, '__proto__', 'Pidgey', 0.5)).toBeNull();
    // a number that is not one is the middle, as for the level
    expect(wildPreview(g, 'route1', 'Pidgey', NaN)).toEqual(wildPreview(g, 'route1', 'Pidgey', 0.5));
    expect(wildIvs('Pidgey', 0.5)).toEqual(wildIvs('Pidgey', 0.5));
    expect(wildIvs('Pidgey', 0.5)).not.toEqual(wildIvs('Rattata', 0.5));
    expect(wildIvs('Pidgey', 0.5)).not.toEqual(wildIvs('Pidgey', 0.5000001));
  });
});

describe('step encounters keep their species, their levels and their stream of numbers', () => {
  // The encounter of the game before individual values, written out again: one number for the
  // species, one for the level.
  const before = (biome, rng) => {
    const field = BIOMES[biome],
      unit = () => Math.min(1 - Number.EPSILON, Math.max(0, rng()));
    let draw = unit() * field.pool.reduce((total, [, weight]) => total + weight, 0);
    const species = field.pool.find(([, weight]) => (draw -= weight) < 0)?.[0] ?? field.pool.at(-1)[0];
    return { species, level: field.min + Math.floor(unit() * (field.max - field.min + 1)) };
  };
  test('under pinned seeds, in every habitat: the same species and level, two numbers drawn, and IVs from the second', () => {
    let fights = 0;
    const kinds = new Set();
    for (const seed of [1, 7, 20260, 0xdecade, 4178]) {
      const now = lcg(seed),
        then = lcg(seed);
      for (let round = 0; round < 40; round++)
        for (const biome of Object.keys(BIOMES)) {
          const g = ready(['Pikachu', 50]);
          const numbers = [];
          expect(encounter(g, biome, () => (numbers.push(now()), numbers.at(-1))).started).toBe(true);
          const old = before(biome, then),
            foe = g.battle.enemy;
          expect(numbers).toHaveLength(2);
          expect({ species: foe.species, level: foe.level }).toEqual(old);
          expect(foe.ivs).toEqual(wildIvs(foe.species, numbers[1]));
          expect(stats(foe)).toEqual(statsFor(foe.species, foe.level, foe.ivs, null));
          expect('temperament' in foe).toBe(false);
          // the streams stay in step, fight after fight
          expect(now()).toBe(then());
          kinds.add(JSON.stringify(foe.ivs));
          fights++;
        }
    }
    expect(fights).toBeGreaterThan(2000);
    expect(kinds.size).toBeGreaterThan(fights * 0.9);
  });
  test('the numbers existing tests use give the fights they always gave', () => {
    const g = ready(['Pikachu', 12]);
    encounter(g, 'route1', () => 0);
    expect([g.battle.enemy.species, g.battle.enemy.level]).toEqual([BIOMES.route1.pool[0][0], BIOMES.route1.min]);
    const h = ready(['Pikachu', 12]);
    encounter(h, 'route1', () => 0.999, 'Pidgey');
    expect([h.battle.enemy.species, h.battle.enemy.level]).toEqual(['Pidgey', BIOMES.route1.max]);
    // the same number, the same individual, whichever way it was met
    const i = ready(['Pikachu', 12]);
    encounter(i, 'route1', () => 0.999, 'Pidgey', 'Calm');
    expect({ ...h.battle.enemy, temperament: 'Calm' }).toEqual(i.battle.enemy);
  });
});

describe('saves', () => {
  const preLocales = readFileSync(join(root, 'tests/fixtures/pre-locales-save.json'), 'utf8').trim();
  test('every older save loads with the stats it had: nothing is rolled, nothing changes', () => {
    const raws = {
      'pre-locales save (mid-battle)': preLocales,
      'pallet legacy example': pallet.game,
      'celadon legacy scope example': celadon.game,
      ...Object.fromEntries(Object.entries(tower.examples).map(([name, e]) => [`tower 03: ${name}`, e.game])),
    };
    let monsters = 0;
    for (const [name, raw] of Object.entries(raws)) {
      const saved = JSON.parse(raw),
        state = deserialize(raw);
      expect(state, name).not.toBeNull();
      const pairs = [
        ...saved.party.map((m, i) => [m, state.party[i]]),
        ...(saved.box || []).map((m, i) => [m, state.box[i]]),
        ...(saved.dayCare ? [[saved.dayCare.mon, state.dayCare.mon]] : []),
        ...(state.battle ? [[saved.battle.enemy, state.battle.enemy], ...saved.battle.remaining.map((m, i) => [m, state.battle.remaining[i]])] : []),
      ];
      for (const [was, is] of pairs) {
        expect(individualValues(is).neutral, name).toBe(true);
        expect('ivs' in is || 'evs' in is || 'evsApplied' in is, name).toBe(false);
        // as the save wrote them (a borrowed form aside), and as the old rule gives them
        if (!was.form) expect(stats(is), name).toEqual(stats(was));
        if (!was.form) expect(stats(is), name).toEqual(oldStats(is.species, is.level));
        expect(is.hp, name).toBe(was.hp);
        monsters++;
      }
      // and the save written back holds no new field
      expect(serialize(state).includes('"ivs"') || serialize(state).includes('"evs'), name).toBe(false);
    }
    expect(monsters).toBeGreaterThan(20);
  });
  test('the version is as it was, and a save of a later edition is still refused', () => {
    const g = ready(['Pikachu', 20, { ivs: IVS }]);
    expect(JSON.parse(serialize(g)).version).toBe(2);
    expect(deserialize(serialize(g)).party[0].ivs).toEqual(IVS);
    expect(deserialize(JSON.stringify({ ...JSON.parse(serialize(g)), version: 3 }))).toBeNull();
  });
  test('a save in the middle of a fight resumes with the same individuals, byte for byte', () => {
    let g = ready(['Pikachu', 14, { ivs: IVS }], ['Pidgey', 9]);
    g.bag.balls = 4;
    g = deserialize(serialize(g)); // the journal knows the party
    encounter(g, 'route1', lcg(99));
    kill(g); // both earn EVs: one fought, one shares
    expect(g.party[0].evs).toBeDefined();
    expect(g.party[1].evs).toBeDefined();
    encounter(g, 'forest', () => 0.61, 'Caterpie', 'Timid');
    battleAction(g, { type: 'move', index: 2 }, lcg(5));
    expect(g.battle).not.toBeNull();
    expect(individualValues(g.battle.enemy).neutral).toBe(false);
    const raw = serialize(g),
      loaded = deserialize(raw);
    expect(loaded).toEqual(g);
    expect(serialize(loaded)).toBe(raw);
    // both go on to the same end
    const a = lcg(31),
      b = lcg(31);
    g.battle.enemy.hp = loaded.battle.enemy.hp = 1;
    expect(battleAction(loaded, { type: 'ball' }, b)).toEqual(battleAction(g, { type: 'ball' }, a));
    expect(loaded).toEqual(g);
    expect(loaded.party.at(-1).ivs).toEqual(wildIvs('Caterpie', 0.61));
  });
  test('values in a save are checked: damaged IVs are neutral, EVs are held to their range, no stat is read', () => {
    const g = ready(['Pikachu', 30, { ivs: IVS }]);
    for (let i = 0; i < 30; i++) gainEvs(g.party[0], 'Snorlax');
    grantXp(g, g.party[0], xpForNext(30), []);
    const good = JSON.parse(serialize(g));
    const load = (change) => {
      const data = structuredClone(good);
      change(data.party[0]);
      return deserialize(JSON.stringify(data)).party[0];
    };
    expect(load(() => {})).toEqual(g.party[0]);
    for (const ivs of [null, 7, 'x', [], { attack: 16, defense: 1, speed: 1, special: 1 }, { attack: 1, defense: 1, speed: 1 }, { attack: -1, defense: 1, speed: 1, special: 1 }, { attack: 1.5, defense: 1, speed: 1, special: 1 }]) {
      const mon = load((m) => (m.ivs = ivs));
      expect(individualValues(mon).neutral).toBe(true);
      expect('ivs' in mon).toBe(false);
      expect(stats(mon)).toEqual(statsFor('Pikachu', 31, null, g.party[0].evsApplied));
    }
    // stats written into a save are not believed
    const forged = load((m) => Object.assign(m, { attack: 999, maxHp: 999, hp: 999, speed: 999 }));
    expect(forged).toEqual(g.party[0]);
    // counters outside their range, and applied EVs above the earned ones
    const big = load((m) => {
      m.evs = { hp: 1e9, attack: -5, defense: 'x', speed: 2.5, special: 70000 };
      m.evsApplied = { hp: 1e9, attack: 400, defense: 400, speed: 400, special: 70000 };
    });
    expect(big.evs).toEqual({ hp: EV_MAX, attack: 0, defense: 0, speed: 0, special: EV_MAX });
    expect(big.evsApplied).toEqual({ hp: EV_MAX, attack: 0, defense: 0, speed: 0, special: EV_MAX });
    expect(stats(big)).toEqual(statsFor('Pikachu', 31, IVS, big.evs));
    const none = load((m) => (m.evs = { hp: 0 }));
    expect('evs' in none || 'evsApplied' in none).toBe(false);
    expect(readIvs({ ...IVS, extra: 3 })).toEqual(IVS);
    expect(readEvs({ hp: 3, extra: 9 })).toEqual({ hp: 3, attack: 0, defense: 0, speed: 0, special: 0 });
    // an authored opponent cannot be given values by a save
    const t = ready(['Pikachu', 30]);
    startTrainer(t, GYMS[0].id);
    const fight = JSON.parse(serialize(t));
    fight.battle.enemy.ivs = { attack: 15, defense: 15, speed: 15, special: 15 };
    fight.battle.enemy.evs = { hp: 65535 };
    fight.battle.remaining[0].ivs = { attack: 0, defense: 0, speed: 0, special: 0 };
    expect(deserialize(JSON.stringify(fight))).toEqual(t);
    // nor a wild one EVs
    const w = ready(['Pikachu', 30]);
    encounter(w, 'route1', () => 0.3);
    const wild = JSON.parse(serialize(w));
    wild.battle.enemy.evs = { hp: 65535, attack: 65535, defense: 65535, speed: 65535, special: 65535 };
    wild.battle.enemy.evsApplied = wild.battle.enemy.evs;
    expect(deserialize(JSON.stringify(wild))).toEqual(w);
  });
  test('a borrowed form is the target’s own stats, in the fight and after a save', () => {
    const hero = ['Pikachu', 30, { ivs: { attack: 15, defense: 0, speed: 15, special: 0 } }];
    const g = ready(hero);
    for (let i = 0; i < 60; i++) gainEvs(g.party[0], 'Snorlax');
    grantXp(g, g.party[0], xpForNext(30), []);
    encounter(g, 'meadow', () => 0.999, 'Ditto');
    const ditto = g.battle.enemy,
      own = { ...stats(ditto) };
    // it goes first when it is slower only if Pikachu holds back: let the turn play
    battleAction(g, { type: 'move', index: g.party[0].moves.findIndex((m) => m.name === 'Agility') }, () => 0.5);
    expect(ditto.form?.species).toBe('Pikachu');
    for (const stat of ['attack', 'defense', 'special', 'speed']) expect(ditto[stat]).toBe(g.party[0][stat]);
    expect(ditto.maxHp).toBe(own.maxHp);
    const loaded = deserialize(serialize(g));
    expect(loaded).toEqual(g);
    // run: the form is dropped; caught instead, it is itself again with its own IVs
    loaded.bag.balls = 1;
    loaded.battle.enemy.hp = 1;
    expect(battleAction(loaded, { type: 'ball' }, () => 0).outcome).toBe('caught');
    const caught = loaded.party[1];
    expect(caught.species).toBe('Ditto');
    expect(caught.form).toBeUndefined();
    expect({ ...stats(caught) }).toEqual(own);
    expect(caught.ivs).toEqual(wildIvs('Ditto', 0.999));
  });
});

describe('the values stay with the individual', () => {
  const trained = () => {
    const g = ready(['Pikachu', 20], ['Pidgey', 11, { ivs: IVS }], ['Rattata', 10]);
    g.badges = BADGES.slice(0, 2); // two badges vouch for level 15 (tests/balance.test.js)
    for (let i = 0; i < 25; i++) gainEvs(g.party[1], 'Onix');
    grantXp(g, g.party[1], xpForNext(11), []);
    return g;
  };
  test('storage: deposit, withdraw, swap, and a save with it in a box', () => {
    const g = trained(),
      was = structuredClone(g.party[1]);
    expect(deposit(g, 1).ok).toBe(true);
    expect(g.box[0]).toEqual(was);
    expect(deserialize(serialize(g)).box[0]).toEqual(was);
    expect(swapBox(g, 0, 0).ok).toBe(true);
    expect(g.party[0]).toEqual(was);
    expect(swapBox(g, 0).ok).toBe(true);
    expect(deposit(g, 0).ok).toBe(true);
    expect(swapBox(g, g.box.length - 1).ok).toBe(true);
    expect(g.party.at(-1)).toEqual(was);
    expect(stats(was)).toEqual(statsFor('Pidgey', 12, IVS, was.evs));
  });
  test('the Day Care: levels there are made with its IVs and EVs, and it comes back the same individual', () => {
    const g = trained();
    g.money = 5000;
    const { ivs, evs } = structuredClone(g.party[1]);
    gainEvs(g.party[1], 'Chansey'); // earned after its last level: waiting
    const waiting = structuredClone(g.party[1].evs);
    expect(boardPartner(g, 1).ok).toBe(true);
    expect(g.dayCare.mon.evsApplied).toEqual(evs);
    const held = deserialize(serialize(g));
    expect(held.dayCare.mon).toEqual(g.dayCare.mon);
    walkDayCare(g, 2 * xpForNext(12) + 2 * xpForNext(13));
    const mon = g.dayCare.mon;
    expect(mon.level).toBe(14);
    expect(mon.species).toBe('Pidgey'); // a guest does not evolve
    expect(mon.ivs).toEqual(ivs);
    expect(mon.evs).toEqual(waiting); // walking earns none
    expect(mon.evsApplied).toEqual(waiting);
    expect(stats(mon)).toEqual(statsFor('Pidgey', 14, ivs, waiting));
    expect(deserialize(serialize(g)).dayCare.mon).toEqual(mon);
    expect(collectPartner(g).ok).toBe(true);
    expect(g.party.at(-1)).toBe(mon);
    // a neutral guest grows as it always did
    const old = ready(['Pikachu', 20], ['Rattata', 10]);
    old.badges = BADGES.slice(0, 4); // four badges vouch for level 23
    boardPartner(old, 1);
    walkDayCare(old, 5000);
    expect(stats(old.dayCare.mon)).toEqual(oldStats('Rattata', old.dayCare.mon.level));
    expect(old.dayCare.mon.level).toBeGreaterThan(15);
  });
  test('the partner from Pallet earns and keeps EVs like anyone, with its own moves', () => {
    const g = ready();
    g.party = [createMonster('Pikachu', 5, true)];
    expect(individualValues(g.party[0]).neutral).toBe(true);
    startBattle(g, null, [createMonster('Pidgey', 3)], 'route1');
    kill(g);
    expect(g.party[0].evs).toEqual({ hp: 40, attack: 45, defense: 40, speed: 56, special: 35 });
    grantXp(g, g.party[0], xpForNext(5), []);
    const mon = g.party[0];
    expect(mon.level).toBe(6);
    expect(mon.palletPartner).toBe(true);
    expect(mon.moves.map((m) => m.name)).toEqual(['Thunder Shock', 'Growl', 'Tail Whip']);
    expect(mon.evsApplied).toEqual(mon.evs);
    expect(deserialize(serialize(g)).party[0]).toEqual(mon);
    expect(serialize(deserialize(serialize(g)))).toBe(serialize(g));
  });
  test('the Hall of Fame records the inductees with their values, and old records read as before', () => {
    const g = trained(),
      f = fieldBook();
    g.flags.champion = true;
    expect(registerInduction(f, g, false, 3600)).toBe(true);
    const { ivs, evs } = g.party[1];
    expect(f.induction.team).toEqual([
      { species: 'Pikachu', level: 20 },
      { species: 'Pidgey', level: 12, ivs, evs },
      { species: 'Rattata', level: 10 },
    ]);
    // the record is its own: training on does not move it
    gainEvs(g.party[1], 'Mewtwo');
    g.party[1].ivs.attack = 0;
    const again = fieldBook(JSON.parse(JSON.stringify(f))).induction;
    expect(again.team[1]).toEqual({ species: 'Pidgey', level: 12, ivs: IVS, evs });
    expect(again.team[1].evs).not.toEqual(g.party[1].evs);
    expect(fieldBook({ induction: { seconds: 1, team: [{ species: 'Pikachu', level: 5 }] } }).induction.team).toEqual([{ species: 'Pikachu', level: 5 }]);
    expect(fieldBook({ induction: { seconds: 1, team: [{ species: 'Pikachu', level: 5, ivs: { attack: 99 }, evs: 'x' }] } }).induction.team).toEqual([{ species: 'Pikachu', level: 5 }]);
  });
  test('the display order is HP, Attack, Defense, Speed, Special', () => {
    expect(VALUE_STATS).toEqual(['hp', 'attack', 'defense', 'speed', 'special']);
    const v = individualValues(trained().party[1]);
    expect(Object.keys(v.ivs)).toEqual(VALUE_STATS);
    expect(Object.keys(v.evs)).toEqual(VALUE_STATS);
    expect(Object.keys(v.applied)).toEqual(VALUE_STATS);
  });
});

describe('the IV and EV page of a summary', () => {
  const page = (g, member = 0) => partyPage(g, { member, section: 'summary', summary: 'values' });
  const rows = (html) =>
    [...html.matchAll(/<tr><th scope="row">([^<]*)<\/th><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)].map((m) => m.slice(1));
  test('five rows in the order HP, Attack, Defense, Speed, Special, with the IV and the EV counter', () => {
    const g = ready(['Pikachu', 30, { ivs: IVS }]);
    gainEvs(g.party[0], 'Pidgey');
    const html = page(g);
    expect(rows(html)).toEqual([
      ['HP', '7', '40'],
      ['Attack', '8', '45'],
      ['Defense', '13', '40'],
      ['Speed', '5', '56'],
      ['Special', '9', '35'],
    ]);
    expect(html).toContain(`<th scope="col">${term('iv')}</th><th scope="col">${term('ev')}</th>`);
    expect(html).toContain('class="pk-values"');
    // a tab of the summary like the others, and the other pages are as they were
    expect(html).toContain(`data-fu="summary-tab" data-val="values"`);
    expect(partyPage(g, { member: 0, section: 'summary', summary: 'stats' })).not.toContain('pk-values');
    expect(partyPage(g, { member: 0, section: 'summary' })).not.toContain('pk-values');
    expect(html).not.toContain('\u2014'); // no em dash
  });
  test('one without IVs of its own shows them as unknown, and its EVs from now on', () => {
    const g = ready(['Pikachu', 30]);
    const unknown = '<span aria-label="Unknown">\u2013</span>';
    expect(rows(page(g)).map((r) => r.slice(1))).toEqual(Array(5).fill([unknown, '0']));
    gainEvs(g.party[0], 'Rattata');
    expect(rows(page(g))).toEqual([
      ['HP', unknown, '30'],
      ['Attack', unknown, '56'],
      ['Defense', unknown, '35'],
      ['Speed', unknown, '72'],
      ['Special', unknown, '25'],
    ]);
  });
  test('the two labels are names: renaming them renames the page', () => {
    const g = ready(['Pikachu', 30, { ivs: IVS }]);
    const undo = overrideCopy({ 'names:terms.iv': 'GENES', 'names:terms.ev': 'GRIND' });
    try {
      const html = page(g);
      expect(html).toContain('<th scope="col">GENES</th><th scope="col">GRIND</th>');
      expect(html).toContain('>GENES/GRIND</button>');
      expect(html).not.toMatch(/\bIV\b|\bEV\b/);
    } finally {
      undo();
    }
    expect(page(g)).toContain('<th scope="col">IV</th><th scope="col">EV</th>');
  });
});
