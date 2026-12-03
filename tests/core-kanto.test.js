import { describe, expect, test } from 'bun:test';
import {
  BADGES,
  BIOMES,
  INTERACTION_IDS,
  LEGENDARIES,
  SPECIES,
  battleAction,
  catchChance,
  createGame,
  createMonster,
  deserialize,
  encounter,
  interact,
  joinParty,
  objective,
  serialize,
  speciesNames,
  switchLead,
} from '../src/core/game.js';

import * as N from '../src/locales/names/index.js';
import { fightOn, slotOf } from './fixtures/pilot.js';
const zero = () => 0;
const acted = (s, type, index, rng = zero) => battleAction(s, { type, index }, rng);
function ready(n = 5, champion = false) {
  const s = createGame();
  interact(s, 'mart');
  interact(s, 'oak');
  s.badges = BADGES.slice(0, n);
  s.flags.champion = champion;
  s.flags.leagueStep = champion ? 5 : 0;
  return s;
}
const loaded = (s) => deserialize(serialize(s));
const gateState = (site) => (site.requires === 'champion' ? ready(8, true) : ready());

describe('the original Kanto register', () => {
  test('151 distinct display names, five Gen I stats, original typings, and distinct legendary attacks', () => {
    expect(speciesNames).toHaveLength(151);
    expect(new Set(speciesNames).size).toBe(151);
    for (const name of [
      "Farfetch'd",
      'Mr. Mime',
      'Nidoran♀',
      'Nidoran♂',
      'Ditto',
      'Porygon',
      'Mew',
    ])
      expect(SPECIES[name]?.name).toBe(name);
    const expected = {
      Jigglypuff: ['normal', 115, 45, 20, 25, 20],
      'Mr. Mime': ['psychic', 40, 45, 65, 100, 90],
      Omanyte: ['rock/water', 35, 40, 100, 90, 35],
      Kabuto: ['rock/water', 30, 80, 90, 45, 55],
      Articuno: ['ice/flying', 90, 85, 100, 125, 85],
      Zapdos: ['electric/flying', 90, 90, 85, 125, 100],
      Moltres: ['fire/flying', 90, 100, 90, 125, 90],
      Mewtwo: ['psychic', 106, 110, 90, 154, 130],
      Mew: ['psychic', 100, 100, 100, 100, 100],
    };
    for (const [name, [type, ...stats]] of Object.entries(expected)) {
      expect(SPECIES[name].types).toEqual(type.split('/'));
      expect(SPECIES[name].base).toEqual(stats);
    }
    for (const [name, move] of [
      ['Articuno', 'Ice Beam'],
      ['Zapdos', 'Drill Peck'],
      ['Moltres', 'Fire Spin'], // the original's Moltres never learns Flamethrower
      ['Mewtwo', 'Psychic'],
    ])
      expect(
        createMonster(name, LEGENDARIES[`legendary-${name.toLowerCase()}`].level).moves.map(
          (m) => m.name,
        ),
      ).toContain(move);
    for (const site of Object.values(LEGENDARIES)) {
      expect(INTERACTION_IDS).toContain(site.id);
      expect(Object.values(BIOMES).some((b) => b.pool.some(([n]) => site.species === n))).toBe(
        false,
      );
    }
  });
  for (const [base, evolved] of [
    ['Omanyte', 'Omastar'],
    ['Kabuto', 'Kabutops'],
  ])
    test(`${base}: a registered fossil gift evolves through ordinary battle XP`, () => {
      const s = ready(),
        mon = createMonster(base, 39);
      expect(joinParty(s, mon)).toBe('party');
      expect(s.dex.caught).toContain(base);
      switchLead(s, 1);
      mon.xp = mon.xpNext - 1;
      encounter(s, 'route1', zero, 'Rattata');
      expect(acted(s, 'move', 0).outcome).toBe('won');
      expect(mon.species).toBe(evolved);
      expect(mon.level).toBe(40);
      expect(s.dex.caught).toContain(evolved);
      expect(loaded(s)).toEqual(s);
    });
  test('either Mt. Moon choice leaves the entire Sloppydex attainable: Oak has the other museum fossil after the League', () => {
    for (const [first, second] of [
      ['Omanyte', 'Kabuto'],
      ['Kabuto', 'Omanyte'],
    ]) {
      const s = ready(8, true);
      joinParty(s, createMonster(first, 25));
      interact(s, 'oak');
      expect(acted(s, 'ball').outcome).toBe('caught');
      expect(interact(s, 'oak').gift).toBe(second);
      const restored = loaded(s);
      expect(restored.flags.museumFossil).toBe(true);
      expect(restored.dex.caught).toContain(second);
      expect(interact(restored, 'oak').gift).toBeUndefined();
    }
  });
  test('public joinParty stores a fossil and records unique ownership when the party is full', () => {
    const s = ready();
    for (let i = 1; i < 6; i++) joinParty(s, createMonster('Pidgey', 5));
    expect(joinParty(s, createMonster('Omanyte', 25))).toBe('box');
    expect(s.box[0].species).toBe('Omanyte');
    expect(s.dex.caught.filter((n) => n === 'Omanyte')).toHaveLength(1);
    expect(loaded(s)).toEqual(s);
  });
});

describe('stationary expedition encounters', () => {
  for (const site of Object.values(LEGENDARIES)) {
    test(`${site.species} checks its gate, persists a live battle, allows retries and cannot be caught twice`, () => {
      const locked = ready(site.requires === 'champion' ? 8 : 4);
      const before = serialize(locked);
      expect(interact(locked, site.id).text).toContain(
        site.requires === 'champion' ? N.term('champion') : N.badgeName('Soul Badge'),
      );
      expect(encounter(locked, 'route1', zero, site.species).started).not.toBe(true);
      expect(serialize(locked)).toBe(before);
      const s = gateState(site),
        hero = createMonster('Snorlax', 70);
      joinParty(s, hero);
      switchLead(s, 1);
      expect(interact(s, site.id).started).toBe(true);
      expect(s.battle).toMatchObject({
        kind: 'wild',
        opponentId: site.id,
        trainer: null,
        biome: site.biome,
      });
      expect(s.battle.enemy).toMatchObject({ species: site.species, level: site.level });
      expect(s.dex.seen).toContain(site.species);
      expect(s.dex.caught).not.toContain(site.species);
      expect(acted(s, 'run').outcome).toBe('fled');
      expect(s.flags[site.flag]).toBe(false);
      expect(encounter(s, 'route1', zero, site.species).started).toBe(true);
      expect(s.battle.opponentId).toBe(site.id);
      expect(s.battle.enemy.level).toBe(site.level);
      expect(acted(s, 'ball', undefined, () => 0.99).outcome).toBeUndefined();
      expect(s.battle.turn).toBe(1);
      const save = loaded(s);
      expect(save).toEqual(s);
      expect(catchChance(save.battle.enemy)).toBeLessThan(catchChance(createMonster('Pidgey', 5)));
      expect(acted(save, 'ball').outcome).toBe('caught');
      expect(save.flags[site.flag]).toBe(true);
      expect(save.dex.caught).toContain(site.species);
      expect(save.party.filter((p) => p.species === site.species)).toHaveLength(1);
      const settled = loaded(save),
        snap = serialize(settled);
      expect(interact(settled, site.id).started).not.toBe(true);
      expect(encounter(settled, 'island', zero, site.species).started).not.toBe(true);
      expect(serialize(settled)).toBe(snap);
    });
  }
  test('a knockout ends the optional fight and pays once, while a player blackout leaves the shrine available', () => {
    const s = ready(),
      site = LEGENDARIES['legendary-zapdos'];
    s.player.x = -19;
    s.player.z = 51;
    interact(s, 'center');
    s.player.x = 120;
    interact(s, site.id);
    s.party[0].hp = 1;
    expect(acted(s, 'move', slotOf(s.party[0], 'Growl')).outcome).toBe('blackout');
    expect(s.player.x).toBe(-19);
    expect(s.flags.zapdos).toBe(false);
    expect(s.dex.caught).not.toContain('Zapdos');
    const strong = createMonster('Golem', 90);
    joinParty(s, strong);
    switchLead(s, 1);
    const prior = s.money;
    interact(s, site.id);
    const result = fightOn(s, zero, 10);
    expect(result.outcome).toBe('won');
    expect(s.flags.zapdos).toBe(true);
    expect(s.money).toBeGreaterThan(prior);
    expect(s.dex.caught).not.toContain('Zapdos');
    const restored = loaded(s),
      old = serialize(restored);
    interact(restored, site.id);
    expect(serialize(restored)).toBe(old);
  });
  test('corrupted event saves cannot turn an unearned, cleared, or substituted shrine into a live battle', () => {
    const s = ready();
    interact(s, 'legendary-articuno');
    for (const mutate of [
      (g) => {
        g.badges = [];
      },
      (g) => {
        g.flags.articuno = true;
      },
      (g) => {
        g.battle.enemy = createMonster('Mewtwo', 30);
      },
      (g) => {
        g.battle.enemy = createMonster('Articuno', 31);
      },
      (g) => {
        g.battle.biome = 'power';
      },
      (g) => {
        g.battle.opponentId = 'wild';
      },
    ]) {
      const altered = JSON.parse(serialize(s));
      mutate(altered);
      const out = loaded(altered);
      expect(out.battle).toBeNull();
      expect(out.money).toBe(s.money);
    }
    const legacy = ready();
    for (const site of Object.values(LEGENDARIES)) delete legacy.flags[site.flag];
    const upgraded = loaded(legacy);
    expect(upgraded.flags.articuno).toBe(false);
    expect(interact(upgraded, 'legendary-articuno').started).toBe(true);
  });
  test('Mew, originally an event SloppyMon, can actually be found by a Champion at Oak’s existing lab', () => {
    const s = ready(8, true);
    expect(objective(s)).toContain(N.personName('Professor Oak'));
    expect(interact(s, 'oak').started).toBe(true);
    expect(s.battle.enemy.species).toBe('Mew');
    acted(s, 'run');
    expect(interact(s, 'oak').started).toBe(true);
    expect(acted(s, 'ball').outcome).toBe('caught');
    expect(interact(s, 'oak').started).not.toBe(true);
    expect(s.flags.mew).toBe(true);
  });
});

describe('Ditto’s field form', () => {
  test('Transform borrows the opponent’s attacks with five PP, survives a save and reverts on capture', () => {
    const s = ready();
    encounter(s, 'meadow', zero, 'Ditto');
    acted(s, 'move', slotOf(s.party[0], 'Growl'));
    expect(s.battle.enemy.form?.species).toBe('Pikachu');
    expect(s.battle.enemy.types).toEqual(['electric']);
    expect(s.battle.enemy.moves.every((m) => m.maxPp === 5)).toBe(true);
    expect(loaded(s)).toEqual(s);
    const resumed = loaded(s);
    expect(acted(resumed, 'ball').outcome).toBe('caught');
    const mon = resumed.party.at(-1);
    expect(mon.species).toBe('Ditto');
    expect(mon.form).toBeUndefined();
    expect(mon.types).toEqual(['normal']);
    expect(mon.moves).toHaveLength(1);
    expect(mon.moves[0]).toMatchObject({ name: 'Transform', pp: 9, maxPp: 10 });
  });
  test('a trainer’s Ditto never brings copied moves or stats out of a switch, victory, or escape', () => {
    const s = ready(),
      ditto = createMonster('Ditto', 16);
    joinParty(s, ditto);
    switchLead(s, 1);
    for (const exit of ['switch', 'run', 'won']) {
      encounter(s, 'route1', zero, 'Pidgey');
      acted(s, 'move', 0);
      expect(ditto.form.species).toBe('Pidgey');
      expect(loaded(s)).toEqual(s);
      if (exit === 'switch') {
        acted(s, 'switch', 1);
        acted(s, 'run');
      } else if (exit === 'run') acted(s, 'run');
      else {
        let result;
        for (let i = 0; s.battle && i < 12; i++) result = acted(s, 'move', 0);
        expect(result.outcome).toBe('won');
      }
      expect(ditto.form).toBeUndefined();
      expect(ditto.types).toEqual(['normal']);
      expect(ditto.moves.map((m) => m.name)).toEqual(['Transform']);
      interact(s, 'center');
    }
  });
});
