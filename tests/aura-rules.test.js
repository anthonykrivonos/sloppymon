// The rule of the auras (src/core/aura.js) and the truth of a field creature's level: what the
// field shows is the level of the fight that follows, and nothing in the rules or the save moved.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  AURA_TIERS,
  BIOMES,
  auraAgainst,
  auraTier,
  battleAction,
  boardPartner,
  collectPartner,
  createGame,
  createMonster,
  deposit,
  deserialize,
  encounter,
  fieldLevel,
  foeAura,
  interact,
  partyTop,
  registerTrainer,
  serialize,
  swapBox,
} from '../src/core/game.js';
import { grantXp } from '../src/core/state.js';
import { upgradeGame } from '../src/core/save-migration.js';
import { fieldFlute } from '../src/lavender.js';
import { sleeperLevel, sleeperSpecies, sleepers } from '../src/core/lavender-sites.js';
import { trailResidents } from '../src/world.js';
import { wildRoll } from '../src/wild-behavior.js';

const NONE = 0,
  BLUE = 1,
  PINK = 2,
  RED = 3;
const ready = (...levels) => {
  const g = createGame();
  g.flags.dex = true;
  g.flags.route2Scouted = true;
  g.party = levels.map((level) => createMonster('Pikachu', level));
  return g;
};

describe('the tier of a gap', () => {
  test('every boundary: more than 10 blue, more than 20 purple-pink, more than 30 red', () => {
    const top = 12;
    const at = (gap) => auraTier(top + gap, top);
    expect([at(-40), at(-1), at(0), at(1), at(10)]).toEqual([NONE, NONE, NONE, NONE, NONE]);
    expect([at(11), at(15), at(20)]).toEqual([BLUE, BLUE, BLUE]);
    expect([at(21), at(25), at(30)]).toEqual([PINK, PINK, PINK]);
    expect([at(31), at(60), at(88)]).toEqual([RED, RED, RED]);
    expect(AURA_TIERS).toEqual(['none', 'blue', 'pink', 'red']);
    expect(auraTier(NaN, 5)).toBe(NONE);
    expect(auraTier(undefined, 5)).toBe(NONE);
  });
  test('the party counts by its highest level, in any of the six places, fainted or not', () => {
    const g = ready(7, 31, 12, 9, 30, 3);
    expect(partyTop(g.party)).toBe(31);
    g.party[1].hp = 0; // the highest has fainted: it still counts
    expect(partyTop(g.party)).toBe(31);
    expect(auraAgainst(g, 41)).toBe(NONE);
    expect(auraAgainst(g, 42)).toBe(BLUE);
    expect(auraAgainst(g, 52)).toBe(PINK);
    expect(auraAgainst(g, 62)).toBe(RED);
  });
  test('an empty party counts as level 0', () => {
    expect(partyTop([])).toBe(0);
    expect(partyTop(null)).toBe(0);
    expect(auraTier(10, partyTop([]))).toBe(NONE);
    expect(auraTier(11, partyTop([]))).toBe(BLUE);
    expect(auraTier(21, partyTop([]))).toBe(PINK);
    expect(auraTier(31, partyTop([]))).toBe(RED);
    expect(auraAgainst({ party: [] }, 31)).toBe(RED);
    expect(auraAgainst(undefined, 5)).toBe(NONE);
  });
  test('storage and the Day Care are not the party', () => {
    const g = ready(40, 5);
    g.box.push(createMonster('Pidgey', 90));
    expect(partyTop(g.party)).toBe(40);
    expect(foeAura(g)).toBe(NONE); // no fight, no opponent
  });
});

describe('a field creature shows the level it will fight at', () => {
  const herd = trailResidents();
  test('over every resident and many appearances, in every habitat', () => {
    const biomes = new Set(),
      tiers = new Set();
    let fights = 0;
    for (const e of herd) {
      const field = BIOMES[e.biome];
      for (let appearance = 0; appearance < 12; appearance++) {
        // the party's highest moves about, so that each tier comes up somewhere
        const g = ready(appearance % 3 ? 2 + ((appearance * 7) % 30) : 2);
        const roll = wildRoll(e),
          shown = fieldLevel(g, e.biome, e.species, roll),
          tier = auraAgainst(g, shown);
        expect(wildRoll(e)).toBe(roll); // it keeps its draw for as long as it is in sight
        let draws = 0;
        const rng = () => (draws++, wildRoll(e));
        const r = encounter(g, e.biome, rng, e.species, e.temperament);
        expect(r.started).toBe(true);
        expect(draws).toBe(1); // as before: one number, for the level
        expect(g.battle.enemy.species).toBe(e.species);
        expect(g.battle.enemy.level).toBe(shown);
        expect(foeAura(g)).toBe(tier);
        expect(shown).toBeGreaterThanOrEqual(field.min);
        expect(shown).toBeLessThanOrEqual(field.max);
        // the level is the one the rules always gave for this number
        expect(shown).toBe(field.min + Math.floor(roll * (field.max - field.min + 1)));
        e.hidden = 38 + appearance * 61.5; // it goes out of sight; the next one draws again
        biomes.add(e.biome);
        tiers.add(tier);
        fights++;
      }
    }
    expect(fights).toBeGreaterThan(700);
    expect(biomes.size).toBeGreaterThanOrEqual(10);
    expect([...tiers].sort()).toEqual([NONE, BLUE, PINK, RED]);
  });
  test('the draws are spread evenly over the levels of a habitat, as the old roll was', () => {
    const fresh = trailResidents();
    for (const biome of ['route17', 'route13', 'cave']) {
      const field = BIOMES[biome],
        span = field.max - field.min + 1,
        counts = Array(span).fill(0);
      let n = 0;
      for (const e of fresh.filter((e) => e.biome === biome))
        for (let appearance = 0; appearance < 400; appearance++) {
          counts[fieldLevel(ready(5), biome, e.species, wildRoll(e)) - field.min]++;
          e.hidden = appearance + 1;
          n++;
        }
      for (const c of counts) {
        expect(c / n).toBeGreaterThan((1 / span) * 0.85);
        expect(c / n).toBeLessThan((1 / span) * 1.15);
      }
    }
  });
  test('a draw depends only on who it is and which appearance, and differs between neighbours', () => {
    const a = trailResidents(),
      b = trailResidents();
    expect(a.map(wildRoll)).toEqual(b.map(wildRoll));
    for (const e of a) e.hidden = 99;
    for (const e of b) e.hidden = 12.25;
    expect(a.map(wildRoll)).toEqual(b.map(wildRoll)); // the second appearance, whenever it came
    expect(new Set(a.map(wildRoll)).size).toBeGreaterThan(a.length * 0.95);
    for (const e of a) {
      expect(e.roll).toBeGreaterThanOrEqual(0);
      expect(e.roll).toBeLessThan(1);
    }
  });
  test('the set Route 2 fight shows its own level until it has been fought', () => {
    const g = ready(5);
    g.flags.route2Scouted = false;
    for (const roll of [0, 0.5, 0.999]) expect(fieldLevel(g, 'route2', 'Mankey', roll)).toBe(7);
    expect(fieldLevel(g, 'route2', 'Pidgey', 0.999)).toBe(BIOMES.route2.max); // another species keeps its draw
    encounter(g, 'route2', () => 0.999, 'Mankey');
    expect(g.battle.enemy.level).toBe(7);
    g.battle = null;
    expect(fieldLevel(g, 'route2', 'Mankey', 0)).toBe(BIOMES.route2.min); // and now it draws like any other
    encounter(g, 'route2', () => 0, 'Mankey');
    expect(g.battle.enemy.level).toBe(BIOMES.route2.min);
  });
  test('no level where no fight would start; a legend shows the level of its site', () => {
    const g = ready(5);
    expect(fieldLevel(g, 'nowhere', 'Pidgey', 0.5)).toBeNull();
    expect(fieldLevel(g, 'route1', 'Missingno', 0.5)).toBeNull();
    expect(fieldLevel(g, 'route1', null, 0.5)).toBeNull();
    expect(fieldLevel(g, 'cave', 'Mewtwo', 0.1)).toBe(45);
    expect(fieldLevel(g, 'route1', 'Pidgey', NaN)).toBe(4); // as the rules read a bad number
    expect(fieldLevel(g, 'route1', 'Pidgey', 7)).toBe(5);
  });
  test('a sleeper wakes at the level the field shows', () => {
    const g = ready(8);
    g.flags.flute = true;
    Object.assign(g.player, { x: sleepers[0].x, z: sleepers[0].z });
    expect(auraAgainst(g, sleeperLevel)).toBe(PINK);
    expect(fieldFlute(g).started).toBe(true);
    expect(g.battle.enemy.species).toBe(sleeperSpecies);
    expect(g.battle.enemy.level).toBe(sleeperLevel);
    expect(foeAura(g)).toBe(PINK);
  });
});

describe('in a fight', () => {
  // The player's SloppyMon wins each exchange and is kept from growing, so every tier is a set
  // number.
  const strike = (g) => {
    const own = g.party[g.battle.active];
    Object.assign(own, { hp: 9999, maxHp: 9999, speed: 9999, attack: 9999, special: 9999 });
    own.xp = -1e9;
    g.battle.enemy.hp = 1;
    return battleAction(g, { type: 'move', index: 0 }, () => 0.5);
  };
  test('each SloppyMon a trainer sends out has the tier of its own level', () => {
    registerTrainer({
      id: 'test-aura-ace',
      name: 'Ace Vera',
      team: [
        ['Pidgey', 18],
        ['Onix', 19],
        ['Arcanine', 29],
        ['Gyarados', 39],
        ['Dragonite', 70],
      ],
    });
    const g = ready();
    g.party = [createMonster('Rattata', 8)]; // its Tackle hits all five
    interact(g, 'test-aura-ace');
    const seen = [[g.battle.enemy.species, foeAura(g)]];
    for (let turn = 0; turn < 12 && g.battle; turn++) {
      const r = strike(g);
      if (g.battle) seen.push([g.battle.enemy.species, foeAura(g)]);
      else expect(r.outcome).toBe('won');
    }
    expect(seen).toEqual([
      ['Pidgey', NONE],
      ['Onix', BLUE],
      ['Arcanine', PINK],
      ['Gyarados', RED],
      ['Dragonite', RED],
    ]);
    expect(foeAura(g)).toBe(NONE);
  });
  test('the tier follows the party as it changes, in the fight and out of it', () => {
    const g = ready(9, 4);
    encounter(g, 'meadow', () => 0.999, 'Ditto'); // level 21
    expect(g.battle.enemy.level).toBe(21);
    expect(foeAura(g)).toBe(BLUE);
    while (g.party[0].level < 11) grantXp(g, g.party[0], g.party[0].xpNext, []);
    expect(foeAura(g)).toBe(NONE); // it grew in the middle of the fight
    g.battle = null;
    // storage: the strong one goes into the box and comes back
    const h = ready(40, 5);
    expect(auraAgainst(h, 30)).toBe(NONE);
    expect(deposit(h, 0).ok).toBe(true);
    expect(auraAgainst(h, 30)).toBe(PINK);
    expect(auraAgainst(h, 36)).toBe(RED);
    expect(swapBox(h, 0).ok).toBe(true);
    expect(auraAgainst(h, 36)).toBe(NONE);
    // the Day Care
    expect(h.party.map((m) => m.level)).toEqual([5, 40]);
    expect(boardPartner(h, 1).ok).toBe(true);
    expect(auraAgainst(h, 30)).toBe(PINK);
    h.money = 9999;
    expect(collectPartner(h).ok).toBe(true);
    expect(auraAgainst(h, 30)).toBe(NONE);
    // growing, and changing shape with it
    const e = ready(15);
    e.party = [createMonster('Charmander', 15)];
    expect(auraAgainst(e, 26)).toBe(BLUE);
    grantXp(e, e.party[0], e.party[0].xpNext, []);
    expect(e.party[0].species).toBe('Charmeleon');
    expect(auraAgainst(e, 26)).toBe(NONE);
  });
});

describe('saves', () => {
  test('a fight begun from the field is saved exactly as one begun by the same roll', () => {
    const e = trailResidents().find((e) => e.biome === 'plateau'),
      viaField = ready(3),
      plain = ready(3),
      roll = wildRoll(e);
    encounter(viaField, e.biome, () => wildRoll(e), e.species, e.temperament);
    encounter(plain, e.biome, () => roll, e.species, e.temperament);
    const saved = serialize(viaField);
    expect(saved).toBe(serialize(plain));
    expect(saved).not.toMatch(/aura|"roll"|appearance|rolledAt/);
    const back = deserialize(saved);
    expect(back.battle.enemy.level).toBe(viaField.battle.enemy.level);
    expect(foeAura(back)).toBe(foeAura(viaField));
    expect(foeAura(back)).toBeGreaterThanOrEqual(PINK);
    expect(serialize(back)).toBe(saved); // and it resumes the same
  });
  test('a save from before the auras, taken in the middle of a fight, loads with its tier', () => {
    const raw = readFileSync(join(import.meta.dir, 'fixtures/pre-locales-save.json'), 'utf8').trim();
    const old = deserialize(JSON.stringify(upgradeGame(JSON.parse(raw))));
    expect(old.battle).toBeTruthy();
    expect(foeAura(old)).toBe(auraTier(old.battle.enemy.level, partyTop(old.party)));
    const top = partyTop(old.party),
      level = old.battle.enemy.level;
    old.party = [createMonster('Pidgey', 2)];
    expect(foeAura(old)).toBe(auraTier(level, 2));
    expect(top).toBeGreaterThan(0);
  });
});
