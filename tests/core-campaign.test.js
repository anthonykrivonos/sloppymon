// The whole campaign from a seed with real commands (tests/fixtures/journey.js): the rival,
// catches, the gifts, every trainer of the road who sees the player, every trainer of each
// gym, eight leaders, the story's fights, the League. It never edits HP, levels, items, teams
// or results, and it saves and reloads on the way into every fight. A simulation of the
// rules, not a recording of somebody walking the map: but who is fought comes from the real
// map (who sees a walker on the bed of each road). docs/BALANCE.md has the tables.
import { expect, test } from 'bun:test';
import { BADGES, GYMS, LEAGUE, deserialize, interact, objective, serialize } from '../src/core/game.js';
import { people } from '../src/atlas.js';
import { approaches } from '../src/trainer-sight.js';
import { campaign, indoors, plan, roadside } from './fixtures/journey.js';
import * as N from '../src/locales/names/index.js';

const SEEDS = Array.from({ length: 10 }, (_, i) => 1947 + i * 389);
const runs = new Map();
const journey = (seed) => runs.get(seed) ?? runs.set(seed, campaign(seed)).get(seed);

test('who a walker meets: the trainers whose lane covers the bed of a road, from the real map', () => {
  const roads = roadside(),
    met = new Set(Object.values(roads).flat()),
    all = people.filter(approaches).map((p) => p.id);
  // Seventy-four of the eighty are seen from the bed of a road; the rest stand back from it
  // (a quay, a side street, a pier) and are fought by somebody who goes to them.
  expect(all).toHaveLength(80);
  expect(all.filter((id) => !met.has(id)).sort()).toEqual(
    ['celadon-rocket-east', 'trail-12-min', 'trail-19-kai', 'trail-safari-ren', 'trainer-swimmer', 'vermilion-quay-sailor'].sort(),
  );
  // In the order the road meets them: Route 1 from Pallet, the forest from its south end.
  expect(roads['Route 1']).toEqual(['trail-01-pip', 'trail-01-nell']);
  expect(roads['Viridian Forest']).toEqual(['trail-02-otto', 'trail-forest-beck', 'trail-forest-rue', 'trainer-bugcatcher', 'trail-forest-fenn']);
  // Each gym has trainers of its own, and all of them are fought before its leader.
  for (const gym of GYMS) expect(indoors()[gym.id].length, gym.id).toBeGreaterThanOrEqual(2);
});

test('complete Kanto: parcel, rival, catches, starters, the roads, all eight gyms, Elite Four and Champion, with ordinary XP and no cheats', () => {
  const a = journey(SEEDS[0]),
    b = campaign(SEEDS[0]);
  // The same seed is the same journey.
  expect([b.gyms, b.champion, b.end, b.fights, b.losses]).toEqual([a.gyms, a.champion, a.end, a.fights, a.losses]);
  const s = a.state;
  expect(s.badges).toEqual(BADGES);
  expect(s.flags.champion).toBe(true);
  expect(s.flags.leagueStep).toBe(LEAGUE.length);
  expect(s.party).toHaveLength(6);
  expect(interact(s, 'league').started).not.toBe(true);
  for (const gym of GYMS) expect(interact(s, gym.id).started).not.toBe(true);
  expect(objective(s)).toContain(N.term('champion'));
  expect(deserialize(serialize(s))).toEqual(s);
  // Nothing is left waiting: every "forget which move?" was answered on the way.
  expect(s.party.some((mon) => mon.learning)).toBe(false);
  expect(s.party.every((mon) => mon.moves.length === 4)).toBe(true);
});

test('the team arrives at each gym about level with its leader, and at the Champion at 33 to 38', () => {
  for (const seed of SEEDS) {
    const run = journey(seed);
    expect(run.gyms.map((g) => g.id)).toEqual(GYMS.map((g) => g.id));
    for (const gym of run.gyms) {
      // The strongest partner: from two levels below the leader's strongest to three above.
      expect(gym.top, `${gym.id} seed ${seed}`).toBeGreaterThanOrEqual(gym.ace - 2);
      expect(gym.top, `${gym.id} seed ${seed}`).toBeLessThanOrEqual(gym.ace + 3);
    }
    expect(run.champion.top, `seed ${seed}`).toBeGreaterThanOrEqual(33);
    expect(run.champion.top, `seed ${seed}`).toBeLessThanOrEqual(38);
    // No extra grinding: a wild fight is fought only after a second loss to the same opponent.
    expect(run.practice, `seed ${seed}`).toBeLessThanOrEqual(30);
  }
});

test('with sensible play a leader falls at the first or second attempt; the hardest of them at the third at worst', () => {
  const tries = Object.fromEntries(GYMS.map((g) => [g.id, []]));
  for (const seed of SEEDS) for (const gym of journey(seed).gyms) tries[gym.id].push(gym.tries);
  for (const gym of GYMS) {
    if (gym.id === 'gym-saffron') continue;
    expect(Math.max(...tries[gym.id]), gym.id).toBeLessThanOrEqual(2);
  }
  // Sabrina's Kadabra and Alakazam outrun and outhit a team of their own level (docs/BALANCE.md):
  // most journeys beat her at the first attempt, and none needs more than three.
  const sabrina = tries['gym-saffron'].slice().sort((x, y) => x - y);
  expect(sabrina[Math.floor(sabrina.length / 2)]).toBe(1);
  expect(sabrina.filter((n) => n <= 2).length).toBeGreaterThanOrEqual(7);
  expect(sabrina.at(-1)).toBeLessThanOrEqual(3);
  // The League: every member within three attempts.
  for (const seed of SEEDS) {
    const run = journey(seed);
    for (const who of [...run.league, run.champion]) expect(who.tries, `${who.id} seed ${seed}`).toBeLessThanOrEqual(3);
  }
});

test('careless play loses: more fights are lost, and leaders take more attempts', () => {
  let sensible = 0,
    careless = 0;
  for (const seed of SEEDS.slice(0, 5)) {
    sensible += journey(seed).losses;
    careless += campaign(seed, { careless: true, reload: false }).losses;
  }
  expect(careless).toBeGreaterThan(sensible * 1.5);
});

test('a player who avoids every trainer needs practice fights, and still gets there', () => {
  for (const seed of SEEDS.slice(0, 3)) {
    const run = campaign(seed, { avoid: true, reload: false });
    expect(run.state.flags.champion).toBe(true);
    expect(run.practice, `seed ${seed}`).toBeGreaterThanOrEqual(10);
    expect(run.practice, `seed ${seed}`).toBeLessThanOrEqual(80);
  }
});

test('the choices of the way come from the seed, and each is a way the map offers', () => {
  const ways = SEEDS.map((seed) => journey(seed).way);
  for (const key of ['celadon', 'fuchsia', 'cinnabar', 'bridge'])
    expect(new Set(ways.map((w) => w[key])).size, key).toBe(2);
  let n = 7;
  expect(Object.keys(plan(() => (n = (n * 16807) % 2147483647) / 2147483647))).toEqual(Object.keys(ways[0]));
});
