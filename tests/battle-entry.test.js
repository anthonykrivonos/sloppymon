import { test, expect } from 'bun:test';
import {
  createGame,
  interact,
  encounter,
  serialize,
  GYMS,
  LEAGUE,
  BADGES,
} from '../src/core/game.js';
import { battleSlate, entryGate, entryTiming } from '../src/presentation/battle-slate.js';
import { createBattleEntry } from '../src/presentation/battle-entry.js';
import { setEnhancedEvents } from '../src/presentation/event-edition.js';
import { fieldFlute, towerStair } from '../src/lavender.js';
import { sleepers, rocketId } from '../src/core/lavender-sites.js';

test('all leaders and League members are named from the actual bout; no unseen roster, plot or outcome', () => {
  for (const [n, t] of [...GYMS, ...LEAGUE].entries()) {
    const s = createGame();
    interact(s, 'mart');
    interact(s, 'oak');
    s.badges = BADGES.slice(0, Math.min(n, 8));
    s.flags.leagueStep = Math.max(0, n - 8);
    interact(s, n < 8 ? t.id : 'league');
    const raw = serialize(s),
      slate = battleSlate(s.battle, 'test location');
    expect(slate.name).toBe(t.name);
    expect(slate.kind).toBe(n < 8 ? 'gym' : n === 12 ? 'champion' : 'league');
    expect(slate.detail).toContain(s.battle.enemy.species);
    expect(slate.location).toBe(n < 8 ? t.city + ' Gym' : 'Indigo League');
    expect(Object.keys(slate).sort()).toEqual(['category', 'detail', 'kind', 'location', 'name']);
    expect(serialize(s)).toBe(raw);
  }
});
test('ordinary trainer, rival, Rocket, wild and stationary entrants use the actual instance', () => {
  const s = createGame();
  interact(s, 'mart');
  interact(s, 'oak');
  for (const [id, kind] of [
    ['trainer-hiker', 'trainer'],
    ['blue', 'rival'],
    ['jessie', 'rocket'],
    [rocketId, 'rocket'],
  ]) {
    s.battle = null;
    s.flags.towerSpirit = id === rocketId;
    interact(s, id);
    const p = battleSlate(s.battle, 'Field');
    expect(p.kind).toBe(kind);
    expect(p.name).toBe(s.battle.trainer || s.battle.enemy.species);
  }
  s.flags.flute = true;
  for (const site of sleepers) {
    s.battle = null;
    Object.assign(s.player, {x:site.x + 1.9, z:site.z});
    expect(interact(s, site.id).started).toBeUndefined();
    expect(fieldFlute(s).started).toBe(true);
    expect(battleSlate(s.battle, 'Field')).toMatchObject({kind:'event', name:'Snorlax', location:'Poké Flute encounter', detail:'Lv. 30'});
  }
  s.battle = null; s.flags.towerSpirit = false;
  expect(towerStair(s, {silphScope:true}).started).toBe(true);
  expect(battleSlate(s.battle, 'Pokémon Tower')).toMatchObject({kind:'event', name:'Marowak', location:'Pokémon Tower'});
  s.battle = null;
  encounter(s, 'route1', () => 0.27, 'Rattata');
  // The trainer may stand within a coarse town radius when interacting across Route 1's boundary.
  expect(battleSlate(s.battle, 'Pallet Town')).toEqual({
    kind: 'wild',
    category: 'Wild encounter',
    name: 'Rattata',
    location: 'Route 1',
    detail: 'Lv. ' + s.battle.enemy.level,
  });
  s.battle = null;
  s.badges = BADGES.slice(0, 5);
  interact(s, 'legendary-zapdos');
  expect(battleSlate(s.battle).category).toBe('Special encounter');
  expect(battleSlate(null)).toBe(null);
});
test('one fresh invitation per actual battle object, never for a resumed turn-zero save', () => {
  const first = entryGate(),
    a = { turn: 0 },
    b = { turn: 0 };
  expect(first('not a battle', true)).toBe(false);
  expect(first(a, false)).toBe(false);
  expect(first(a, true)).toBe(false);
  expect(first(b, true)).toBe(true);
  b.turn = 1;
  expect(first(b, true)).toBe(false);
  expect(first({ turn: 0 }, true)).toBe(true);
});
test('timings are bounded, and the same on every device: low detail is not less movement', () => {
  for (const kind of ['wild', 'trainer', 'gym', 'event', 'league', 'champion']) {
    const a = entryTiming(kind),
      b = entryTiming(kind, true);
    expect(b).toEqual(a);
    expect(a.enter).toBeGreaterThanOrEqual(245);
    expect(a.leave).toBeGreaterThanOrEqual(230);
    expect(a.enter + a.hold + a.leave).toBeLessThan(3000);
  }
});
test('Standard, missing native dialog and hidden-page paths cannot take over the game', () => {
  let made = 0;
  const root = {
    ownerDocument: {
      defaultView: { addEventListener() {} },
      addEventListener() {},
      createElement() {
        made++;
        return {};
      },
    },
  };
  const view = createBattleEntry(root),
    b = () => ({ kind: 'wild', enemy: { species: 'Mankey', level: 7 } });
  try {
    setEnhancedEvents(false);
    expect(view.show(b(), { fresh: true })).toBe(false);
    expect(made).toBe(0);
    setEnhancedEvents(true);
    root.ownerDocument.hidden = true;
    expect(view.show(b(), { fresh: true })).toBe(false);
    root.ownerDocument.hidden = false;
    expect(view.show(b(), { fresh: true })).toBe(false);
    expect(made).toBe(1);
    view.close();
    view.close();
    expect(view.active).toBe(false);
    expect(root.inert).toBeUndefined();
  } finally {
    setEnhancedEvents(false);
  }
});
