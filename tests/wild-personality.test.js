import { expect, test } from 'bun:test';
import { advanceWildlife, wildIndividual, wildRange } from '../src/wild-behavior.js';
import { temperaments, temperamentFor, knownTemperament } from '../src/core/temperament.js';
import {
  createGame,
  serialize,
  deserialize,
  encounter,
  battleAction,
  deposit,
  swapBox,
} from '../src/core/game.js';
import { grantXp } from '../src/core/state.js';
import { partyPage } from '../src/ui/roster.js';

import * as N from '../src/locales/names/index.js';
const open = () => true;
const rat = (nature = 'Bold') => wildIndividual('Rattata', 'route1', -0.3, 64.1, 2, nature);
const relative = (e, dx, dz) => ({ x: e.baseX + dx, z: e.baseZ + dz });
const off = (e) => Math.hypot(e.x - e.baseX, e.z - e.baseZ);
const gap = (e, p) => Math.hypot(e.x - p.x, e.z - p.z);
function clock(herd, hz = 60, free = open) {
  let t = 0;
  const notices = [];
  const frames = (n, p, safe = false) => {
    for (let i = 0; i < n; i++) {
      const signal = advanceWildlife(herd, p, 1 / hz, (t += 1 / hz), free, safe);
      if (signal) notices.push(signal);
    }
  };
  return {
    frames,
    notices,
    seconds: (s, p, safe) => frames(Math.round(s * hz), p, safe),
    get t() {
      return t;
    },
  };
}
test('disposition is stable per individual, with species leanings rather than one decision per species', () => {
  const counts = (name) => Array.from({ length: 1200 }, (_, i) => temperamentFor(name, i));
  const a = counts('Mankey'),
    b = counts('Caterpie');
  expect(a).toEqual(counts('Mankey'));
  expect(new Set(a)).toEqual(new Set(temperaments));
  expect(a.filter((n) => n === 'Bold').length).toBeGreaterThan(
    2 * b.filter((n) => n === 'Bold').length,
  );
  expect(b.filter((n) => n === 'Timid').length).toBeGreaterThan(
    2 * a.filter((n) => n === 'Timid').length,
  );
});
test('a bold individual notices, turns, pursues, stops short of the player then returns', () => {
  const e = rat(),
    p = relative(e, 4.8, 0),
    c = clock([e]);
  c.seconds(0.3, p);
  expect(e.behavior).toBe('alert');
  expect(off(e)).toBe(0);
  c.seconds(1.6, p);
  expect(c.notices.length).toBe(1);
  expect(e.behavior).toBe('chase');
  expect(gap(e, p)).toBeCloseTo(1.08, 1);
  c.seconds(14, p);
  expect(c.notices.length).toBe(1);
  expect(off(e)).toBeLessThan(1.5);
  expect(e.visits).toBe(1);
});
test('standing nearby never rerolls an approach; a later approach by the same bold animal may be ignored', () => {
  const e = wildIndividual('Mankey', 'route2', -7.5, 11.7, 1, 'Bold'),
    p = relative(e, 4, 0),
    c = clock([e]);
  c.seconds(2, p);
  expect(c.notices.length).toBe(1);
  c.seconds(9, relative(e, 15, 0));
  c.seconds(3, p);
  expect(e.visits).toBe(2);
  expect(c.notices.length).toBe(1);
});
test('a curious animal trails at a respectful distance; timid gives ground; calm does not chase', () => {
  const curious = rat('Curious'),
    shy = rat('Timid'),
    calm = rat('Calm');
  let p = relative(curious, 3.5, 0),
    c = clock([curious]);
  c.seconds(2.5, p);
  expect(curious.behavior).toBe('follow');
  expect(gap(curious, p)).toBeCloseTo(2.05, 1);
  expect(c.notices).toHaveLength(0);
  p = relative(shy, 1, 0);
  c = clock([shy]);
  c.seconds(1, p);
  expect(shy.behavior).toBe('flee');
  expect(gap(shy, p)).toBeGreaterThan(2.6);
  c = clock([calm]);
  c.seconds(1, p);
  expect(calm.behavior).toBe('watch');
  expect(off(calm)).toBe(0);
  expect(c.notices).toHaveLength(0);
});
test('only one bold SloppyMon pursues, Red can outrun it, no boundary overshoot or teleport through the leash', () => {
  const a = rat(),
    b = rat();
  b.baseZ += 0.5;
  b.z += 0.5;
  const c = clock([a, b]),
    p = relative(a, 2.2, 0);
  c.seconds(1, p);
  expect(c.notices.length).toBe(1);
  for (let i = 0; i < 96; i++) {
    p.x += 7 / 60;
    const x = a.x,
      z = a.z;
    c.frames(1, p);
    expect(off(a)).toBeLessThanOrEqual(wildRange(a) + 1e-8);
    expect(Math.hypot(a.x - x, a.z - z)).toBeLessThan(0.081);
  }
  expect(['return', 'roam']).toContain(a.behavior);
  expect(c.notices).toHaveLength(1);
});
test('a wall, water or a town refuge cuts off detection and an in-progress chase', () => {
  const e = rat(),
    p = relative(e, 5, 0);
  let wall = true;
  const free = (_, x) => !wall || x < e.baseX + 2 || x > e.baseX + 2.7;
  const c = clock([e], 60, free);
  c.seconds(2, p);
  expect(e.visits).toBe(0);
  wall = false;
  c.seconds(0.9, p);
  expect(e.behavior).toBe('chase');
  wall = true;
  c.seconds(0.4, p);
  expect(e.x).toBeLessThan(e.baseX + 2);
  expect(e.behavior).not.toBe('chase');
  wall = false;
  c.seconds(10, relative(e, 14, 0));
  c.seconds(2, p, true);
  expect(c.notices.length).toBe(1);
  const e2 = rat(),
    c2 = clock([e2]);
  c2.seconds(1, p);
  c2.seconds(0.1, p, true);
  expect(e2.behavior).not.toBe('chase');
});
test('hidden individual cannot pursue; frame rate and zero-time draws do not choose new reactions', () => {
  const a = rat(),
    b = rat(),
    p = relative(a, 4.5, 0),
    c1 = clock([a], 30),
    c2 = clock([b], 60);
  for (const [c, e] of [
    [c1, a],
    [c2, b],
  ]) {
    e.hidden = 1.5;
    c.seconds(1, p);
    expect(e.visits).toBe(0);
    c.seconds(2, p);
    expect(e.behavior).toBe('chase');
  }
  expect(a.x).toBeCloseTo(b.x, 2);
  const state = JSON.stringify(a);
  advanceWildlife([a], p, 0, 123, open);
  expect(JSON.stringify(a)).toBe(state);
});
test('field temperament survives mid-battle save, capture, growth, PC and reload as an optional, non-stat field', () => {
  let g = createGame();
  g.flags.dex = true;
  g.bag.balls = 8;
  encounter(g, 'route1', () => 0.1, 'Rattata', 'Bold');
  expect(g.battle.enemy.temperament).toBe('Bold');
  let legacy = createGame();
  encounter(legacy, 'route1', () => 0.1, 'Rattata');
  const { temperament, ...normal } = g.battle.enemy;
  expect(normal).toEqual(legacy.battle.enemy);
  g = deserialize(serialize(g));
  expect(g.battle.enemy.temperament).toBe('Bold');
  battleAction(g, { type: 'ball' }, () => 0.01);
  expect(g.party.at(-1).temperament).toBe('Bold');
  grantXp(g, g.party.at(-1), 120, []);
  expect(g.party.at(-1).temperament).toBe('Bold');
  deposit(g, 1);
  g = deserialize(serialize(g));
  expect(g.box[0].temperament).toBe('Bold');
  swapBox(g, 0);
  expect(partyPage(g, { member: 1, section: 'summary' })).toContain(
    `Field temperament</small><strong>${N.temperamentName('Bold')}`,
  );
  g.party[1].temperament = 'fake';
  expect(deserialize(serialize(g)).party[1]).not.toHaveProperty('temperament');
  expect(knownTemperament(null)).toBe(false);
  expect(deserialize(serialize(legacy)).battle.enemy).not.toHaveProperty('temperament');
});
