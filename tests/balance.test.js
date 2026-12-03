// The experience side of the game (docs/BALANCE.md): what a knock-out pays, what badges vouch
// for, who shares, and the levels of the wild places. Every figure here was worked out by
// hand; the arithmetic is beside it. The whole journey is tests/core-campaign.test.js.
import { describe, expect, test } from 'bun:test';
import {
  BADGES,
  BENCH_SHARE,
  BIOMES,
  GYMS,
  LEAGUE,
  ROAD_HABITATS,
  battleAction,
  createGame,
  createMonster,
  deserialize,
  encounter,
  habitatFamilies,
  habitatFamily,
  habitatLook,
  serialize,
  vouchFactor,
  vouchedLevel,
  xpFor,
  xpForNext,
} from '../src/core/game.js';
import { startBattle } from '../src/core/battle.js';
import { VOUCH_MARGIN, VOUCH_REST, grantXp } from '../src/core/state.js';
import { boardPartner, walkDayCare } from '../src/core/daycare.js';
import { placeAt, routes } from '../src/atlas.js';
import { stageOf } from '../src/story/stages.js';
import { trailResidents } from '../src/world.js';
import { placeName } from '../src/locales/names/index.js';

const ace = (trainer) => Math.max(...trainer.team.map(([, level]) => level));

describe('what a knock-out pays', () => {
  test('a level costs what it always did: 12 + 4 x the level', () => {
    expect([5, 10, 20, 35, 99].map(xpForNext)).toEqual([32, 52, 92, 152, 408]);
    expect(xpForNext(100)).toBe(0);
  });
  test('by hand: a trainer’s, a wild one, a stronger one, a weaker one, the bench', () => {
    // A trainer's level 5 to a level 5: 20 + 2.3 x 5 = 31.5, so 32: exactly the level.
    expect(xpFor(5, 5, { trainer: true })).toBe(32);
    expect(xpFor(5, 5, { trainer: true })).toBe(xpForNext(5));
    // Even levels at 10: wild 14 + 1.9 x 10 = 33, a trainer's 20 + 2.3 x 10 = 43.
    expect(xpFor(10, 10)).toBe(33);
    expect(xpFor(10, 10, { trainer: true })).toBe(43);
    // A weaker one pays by the square: a wild 3 to a 5 is 19.7 x (7/9)^2 = 11.9.
    expect(xpFor(3, 5)).toBe(12);
    // ... down to a fifth: a wild 5 to a 30 is 23.5 x 0.2 = 4.7 (the square would be 0.07).
    expect(xpFor(5, 30)).toBe(5);
    // A stronger one pays more, to half again: a wild 20 to a 10 is 52 x 1.5 (24/14 is 1.71).
    expect(xpFor(20, 10)).toBe(78);
    // ... in proportion below that: a wild 12 to a 10 is 36.8 x 16/14 = 42.06.
    expect(xpFor(12, 10)).toBe(42);
    // Sitting it out pays half: 33 / 2 = 16.5, rounded as the rules round.
    expect(BENCH_SHARE).toBe(0.5);
    expect(xpFor(10, 10, { share: BENCH_SHARE })).toBe(17);
    // Never nothing.
    expect(xpFor(2, 99)).toBeGreaterThanOrEqual(1);
  });
  test('about three knock-outs to a level through the middle of the game', () => {
    // An opponent of the same level, a trainer's: the cost of the level over what it pays.
    const perLevel = (level) => xpForNext(level) / xpFor(level, level, { trainer: true });
    expect(perLevel(5)).toBe(1);
    expect(perLevel(10)).toBeCloseTo(52 / 43, 5);
    expect(perLevel(20)).toBeCloseTo(92 / 66, 5);
    expect(perLevel(30)).toBeCloseTo(132 / 89, 5);
    // It was less than one knock-out to a level at every level before (10 + 5 x level).
    for (const level of [5, 10, 20, 30]) expect(perLevel(level)).toBeGreaterThan(xpForNext(level) / (10 + 5 * level));
  });
});

describe('what badges vouch for', () => {
  const with_ = (n, champion = false) => ({ badges: BADGES.slice(0, n), flags: { champion } });
  test('two levels past the strongest of the next leader; with all eight, of the Champion', () => {
    expect([VOUCH_MARGIN, VOUCH_REST]).toEqual([2, 0.03]);
    expect(GYMS.map(ace)).toEqual([8, 12, 15, 18, 21, 23, 25, 28]);
    expect(ace(LEAGUE.at(-1))).toBe(35);
    expect(BADGES.map((_, n) => vouchedLevel(with_(n)))).toEqual([10, 14, 17, 20, 23, 25, 27, 30]);
    expect(vouchedLevel(with_(8))).toBe(37);
    expect(vouchedLevel(with_(8, true))).toBe(100);
    expect(vouchedLevel({})).toBe(10);
  });
  test('at the vouched level everything; above it 3 percent', () => {
    expect([9, 10, 11, 12, 40].map((level) => vouchFactor(level, 10))).toEqual([1, 1, 0.03, 0.03, 0.03]);
    expect(vouchFactor(99)).toBe(1);
    // A trainer's 10 to a 10 pays 43; to an 11 it pays 43 x (14/15)^2 = 37.46, and with no
    // badges 3 percent of that: 1.12.
    expect(xpFor(10, 10, { trainer: true, cap: 10 })).toBe(43);
    expect(xpFor(10, 11, { trainer: true })).toBe(37);
    expect(xpFor(10, 11, { trainer: true, cap: 10 })).toBe(1);
  });
  const duel = (level, foeLevel, badges, bench = []) => {
    const g = createGame();
    g.flags.dex = true;
    g.badges = BADGES.slice(0, badges);
    g.party = [createMonster('Snorlax', level), ...bench];
    g.party[0].attack = 1e6;
    g.party[0].speed = 1e6;
    startBattle(g, 'trainer-hiker', [createMonster('Geodude', foeLevel)]);
    g.battle.enemy.hp = 1;
    return g;
  };
  const strike = (g) => battleAction(g, { type: 'move', index: g.party[0].moves.findIndex((m) => m.power > 0) }, () => 0.5);
  test('in a fight: the report says so, and the bench is judged each by its own level', () => {
    // No badges vouch for 10. A level 12 that fights and a level 9 that sits out, a trainer's 10.
    const g = duel(12, 10, 0, [createMonster('Pidgey', 9)]),
      r = strike(g);
    // 43 x (14/16)^2 = 32.9, 3 percent of it 0.99: 1. The bench: 43 x 14/13 = 46.3, half: 23.
    expect(g.party[0].xp).toBe(1);
    expect(g.party[1].xp).toBe(23);
    expect(r.events.join(' ')).toContain('gained 1 XP. It has outgrown your badges and is coasting.');
    // With one badge (14) the same fight pays in full: 33.
    const h = duel(12, 10, 1),
      s = strike(h);
    expect(h.party[0].xp).toBe(33);
    expect(s.events.join(' ')).toContain('gained 33 XP.');
    expect(s.events.join(' ')).not.toContain('coasting');
  });
  test('what was earned in full and is left over on the level above is cut too', () => {
    // A level 10 with 50 of 52, no badges: 40 more make level 11 with 38 over; 3 percent: 1.
    const g = createGame(),
      mon = createMonster('Rattata', 10);
    mon.xp = 50;
    grantXp(g, mon, 40, [], { vouched: 10 });
    expect([mon.level, mon.xp]).toEqual([11, 1]);
    // Below the vouched level nothing is cut: 9 to 10 keeps what is left (50 + 40 - 48 = 42).
    const low = createMonster('Rattata', 9);
    low.xp = 50;
    grantXp(g, low, 40, [], { vouched: 10 });
    expect([low.level, low.xp]).toEqual([10, 42]);
    // Without a vouched level (the old callers) nothing is cut.
    const free = createMonster('Rattata', 10);
    free.xp = 50;
    grantXp(g, free, 40, []);
    expect([free.level, free.xp]).toEqual([11, 38]);
  });
  test('the Day Care keeps to it: a guest above the level learns as slowly as in a fight', () => {
    const g = createGame();
    g.party.push(createMonster('Pidgey', 10), createMonster('Rattata', 11));
    expect(boardPartner(g, 1).ok).toBe(true);
    // Level 10 is vouched for: 104 metres are 52 XP, the level.
    walkDayCare(g, 104);
    expect([g.dayCare.mon.level, g.dayCare.mon.xp]).toEqual([11, 0]);
    // Level 11 is not: 2000 metres are 1000 XP, of which 3 percent is 30. Level 11 costs 56.
    walkDayCare(g, 2000);
    expect([g.dayCare.mon.level, g.dayCare.mon.xp]).toEqual([11, 30]);
    // A badge more and it grows again.
    g.badges = BADGES.slice(0, 1);
    walkDayCare(g, 2 * (56 - 30));
    expect(g.dayCare.mon.level).toBe(12);
  });
  test('nothing of it is in a save: the same version, the same fields', () => {
    const g = createGame(),
      raw = JSON.parse(serialize(g));
    expect(raw.version).toBe(2);
    expect(Object.keys(raw.party[0])).not.toContain('learning');
    expect(serialize(deserialize(serialize(g)))).toBe(serialize(g));
  });
});

describe('the wild places have the levels of their stage', () => {
  // The leader a stage leads to: stage 1 (the Sloppydex) to Brock, 2 to Misty, and so on; the
  // road to the League to the Champion.
  const leads = (stage) => (stage >= 9 ? ace(LEAGUE.at(-1)) : ace(GYMS[Math.max(0, stage - 1)]));
  const fields = routes.map((r) => ({ r, field: BIOMES[r.habitat], stage: stageOf(r.name) }));
  test('every road has a habitat, and it is one the rules know', () => {
    for (const { r, field, stage } of fields) {
      expect(field, r.name).toBeDefined();
      expect(stage, r.name).toBeGreaterThanOrEqual(0);
      expect(placeAt(r.points[1][0], r.points[1][1]).habitat === r.habitat || placeAt(r.points[1][0], r.points[1][1]).town !== null, r.name).toBe(true);
    }
    // Nineteen roads have levels of their own; each is named by its road.
    expect(ROAD_HABITATS).toHaveLength(19);
    for (const [id, name, family] of ROAD_HABITATS) {
      expect(routes.some((r) => r.habitat === id), id).toBe(true);
      expect(placeName(name)).toBeTruthy();
      expect(habitatFamily(id)).toBe(family);
      expect(BIOMES[family].family).toBeUndefined();
    }
  });
  test('by hand: Mt. Moon, Route 22, the roads round Cerulean, the sea', () => {
    const levels = (name) => {
      const field = BIOMES[routes.find((r) => r.name === name).habitat];
      return [field.min, field.max];
    };
    expect(levels('Route 1')).toEqual([2, 5]);
    expect(levels('Route 22')).toEqual([3, 6]); // was 15 to 21, beside Viridian
    expect(levels('Viridian Forest')).toEqual([4, 7]);
    expect(levels('Route 3')).toEqual([6, 9]);
    expect(levels('Mt. Moon')).toEqual([7, 10]); // was 12 to 18, the Rock Tunnel's
    expect(levels('Route 4')).toEqual([8, 11]);
    expect(levels('Route 24 · Nugget Bridge')).toEqual([8, 12]); // was 15 to 21
    expect(levels('Route 5')).toEqual([10, 14]);
    expect(levels('Rock Tunnel')).toEqual([14, 18]);
    expect(levels('Route 9')).toEqual([13, 17]); // was 19 to 26
    expect(levels('Route 19')).toEqual([19, 23]); // was 12 to 19
    expect(levels('Route 21')).toEqual([21, 25]); // was 12 to 19
    expect(levels('Victory Road')).toEqual([27, 34]);
    // Mt. Moon has the mountain's residents now, and still looks like a cave in a fight.
    expect(BIOMES.moon.pool.map(([species]) => species)).toEqual(BIOMES.mountain.pool.map(([species]) => species));
    expect(habitatLook('moon')).toBe('cave');
    expect(habitatLook('route22')).toBe('meadow');
    expect(habitatLook('route5')).toBe('meadow');
    expect(habitatLook('forest')).toBe('forest');
    expect(habitatLook('nowhere')).toBe(null);
  });
  test('no wild one of a stage is stronger than the leader that stage leads to', () => {
    for (const { r, field, stage } of fields) expect(field.max, r.name).toBeLessThanOrEqual(leads(stage));
  });
  test('two stages early is dangerous in the wild too: the weakest there matches the leader you are on your way to', () => {
    for (const { r, field, stage } of fields) {
      if (stage < 3) continue;
      // Somebody two stages behind is on their way to the leader of stage - 2.
      expect(field.min, r.name).toBeGreaterThanOrEqual(leads(stage - 2));
    }
    // And the levels never fall as the story goes on.
    const byStage = new Map();
    for (const { field, stage } of fields) byStage.set(stage, Math.min(byStage.get(stage) ?? 99, field.min));
    const order = [...byStage].sort((a, b) => a[0] - b[0]).map(([, min]) => min);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
  test('a resident below the level it would have evolved at is the form it grew from', () => {
    // The meadows have Pidgeotto (from 16); Nugget Bridge, 8 to 12, has Pidgey in its place.
    expect(BIOMES.meadow.pool.some(([species]) => species === 'Pidgeotto')).toBe(true);
    expect(BIOMES.route24.pool.map(([species]) => species)).toContain('Pidgey');
    expect(BIOMES.route24.pool.map(([species]) => species)).not.toContain('Pidgeotto');
    // The shores have Slowbro (from 30); no road of them is that high, so it is Slowpoke, once.
    for (const id of ['route25', 'route6', 'route12', 'route19', 'route21']) {
      const species = BIOMES[id].pool.map(([name]) => name);
      expect(species.filter((name) => name === 'Slowpoke'), id).toHaveLength(1);
      expect(species, id).not.toContain('Slowbro');
    }
    // The weights are kept: a pool adds up to what its family's does.
    const sum = (pool) => pool.reduce((total, [, weight]) => total + weight, 0);
    for (const [id, , family] of ROAD_HABITATS) expect(sum(BIOMES[id].pool), id).toBe(sum(BIOMES[family].pool));
  });
  test('who lives where is listed by kind of country, not road by road', () => {
    expect(habitatFamilies().map(([id]) => id)).toEqual(['route1', 'route2', 'forest', 'mountain', 'cave', 'coast', 'meadow', 'marsh', 'power', 'island', 'plateau']);
    // A family that is only roads now spans them.
    expect([BIOMES.meadow.min, BIOMES.meadow.max]).toEqual([8, 21]);
    expect([BIOMES.coast.min, BIOMES.coast.max]).toEqual([8, 25]);
    expect([BIOMES.mountain.min, BIOMES.mountain.max]).toEqual([6, 11]);
  });
  test('every resident of the field has the levels of the road it stands by', () => {
    for (const e of trailResidents()) {
      const field = BIOMES[e.biome];
      expect(field, e.identity).toBeDefined();
      expect(field.pool.some(([species]) => species === e.species), e.identity).toBe(true);
    }
    // The Mankey by the fence west of Viridian is the set fight of Route 2 and keeps its habitat.
    expect(trailResidents().filter((e) => e.species === 'Mankey').map((e) => e.biome)).toEqual(['route2', 'route2']);
  });
  test('a wild fight saved at a level a habitat used to have is still read back', () => {
    const g = createGame();
    g.flags.dex = g.flags.route2Scouted = true;
    g.party = [createMonster('Pikachu', 30)];
    for (const [biome, species, level, kept] of [
      ['cave', 'Geodude', 12, true], // Rock Tunnel went from 12 to 18 down to... up to 14 to 18
      ['marsh', 'Tauros', 25, true], // the marsh from 18 to 25 to 17 to 21
      ['meadow', 'Abra', 21, true],
      ['coast', 'Krabby', 12, true],
      ['island', 'Seel', 30, true],
      ['marsh', 'Tauros', 26, false], // never a level of the marsh
      ['route1', 'Pidgey', 6, false],
    ]) {
      encounter(g, biome, () => 0, species);
      const raw = JSON.parse(serialize(g));
      raw.battle.enemy.level = level;
      const back = deserialize(JSON.stringify(raw));
      expect(!!back.battle, `${biome} ${level}`).toBe(kept);
      if (kept) expect(back.battle.enemy.level).toBe(level);
      g.battle = null;
    }
  });
});
