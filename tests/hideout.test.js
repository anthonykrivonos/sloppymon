import { test, expect } from 'bun:test';
import {
  createGame,
  createMonster,
  interact,
  battleAction,
  serialize,
  deserialize,
  registerTrainer,
  objectiveTarget,
} from '../src/core/game.js';
import { fieldBook, studyList } from '../src/fieldbook.js';
import { useSite } from '../src/expeditions.js';
import { towerStair, readLavenderLegacy } from '../src/lavender.js';
import { hideoutVisible, hideoutFlags } from '../src/core/hideout.js';
import { bindHideout } from '../src/hideout.js';
import { buildings } from '../src/atlas.js';
import { interiorFor, trainersIn, floorsOf } from '../src/interiors.js';
import { keyItems } from '../src/ui/roster.js';
import * as N from '../src/locales/names/index.js';
const addr = buildings.find((b) => b.id === 'game-corner');
const load = (g) => deserialize(serialize(g)),
  ready = () => {
    const g = createGame();
    interact(g, 'mart');
    interact(g, 'oak');
    g.party = [createMonster('Blastoise', 65)];
    g.dex.seen.push('Blastoise');
    g.dex.caught.push('Blastoise');
    return g;
  };
const win = (g) => {
  let r;
  for (let i = 0; g.battle && i < 20; i++)
    r = battleAction(g, { type: 'move', index: 0 }, () => 0.5);
  expect(r?.outcome).toBe('won');
};
const count = (g, f, id) => keyItems(g, { field: f }).filter(([i]) => i === id).length;
const actions = {
  switcher: { action: 'hideout-switch' },
  key: { action: 'hideout-key' },
  scope: { action: 'hideout-scope' },
  up: { action: 'floor', floor: 1 },
  down: { action: 'floor', floor: 2 },
  toStore: { action: 'floor', floor: 3 },
  call: { action: 'floor', floor: 7 },
  B4: { action: 'floor', floor: 6 },
  back: { action: 'lift-back' },
};
function driver(raw = ready(), book = {}) {
  let g = raw,
    f = book,
    loc = ['game-corner', 1],
    text,
    ok = true,
    cues = 0,
    saves = 0,
    refreshes = 0;
  const building = { ...addr },
    h = bindHideout({
      building,
      game: () => g,
      field: () => f,
      where: () => loc,
      battle: () => {},
      dialog: (who, s) => {
        text = [who, s];
      },
      floorTo: (spot) => {
        loc[1] = spot.floor;
      },
      refresh: () => {
        refreshes++;
      },
      save: () => {
        saves++;
        return ok;
      },
      sync: () => {},
      keyItem: () => {
        cues++;
      },
    });
  return {
    h,
    b: building,
    n: (n) => (loc[1] = n),
    at: (id, n) => (loc = [id, n]),
    reload: () => {
      g = load(g);
      f = fieldBook(JSON.parse(JSON.stringify(f)));
    },
    ok: (v) => (ok = v),
    get g() {
      return g;
    },
    get f() {
      return f;
    },
    get text() {
      return text;
    },
    get cues() {
      return cues;
    },
    get refreshes() {
      return refreshes;
    },
    get saves() {
      return saves;
    },
    get loc() {
      return loc;
    },
  };
}
const talk = (d, n, id) => {
  d.n(n);
  return d.h.act(
    'company',
    id === 'corner-poster-rocket' ? { id: 'hideout:guard' } : { hideoutFight: id },
  );
};
const spot = (d, n, what) => {
  d.n(n);
  return d.h.act('spot', actions[what]);
};
const view = (d, n) => d.b.roomView(interiorFor(d.b, n), n);
const mesh = (d, n, key) =>
  view(d, n).obj.children.find((o) => o.userData.hideoutPart === key)?.visible;
function afterGuard(d) {
  talk(d, 1, 'corner-poster-rocket');
  win(d.g);
  spot(d, 1, 'switcher');
}
function afterKey(d) {
  afterGuard(d);
  talk(d, 5, 'hideout-key-rocket');
  win(d.g);
  spot(d, 5, 'key');
}
function afterBoss(d) {
  afterKey(d);
  d.n(6);
  d.h.arrived();
  win(d.g);
  talk(d, 6, 'hideout-giovanni');
  win(d.g);
}
test('locked exterior and indoor posters, old B1 save and unrelated wins cannot give a Scope or unlock stairs', () => {
  const d = driver();
  d.g.flags.jessie = d.g.flags.towerRockets = d.g.flags.fujiHome = true;
  d.g.beaten.push('hideout:rocket-2');
  for (let i = 0; i < 3; i++) {
    expect(useSite(d.g, d.f, 'silph-scope').item).toBeUndefined();
    spot(d, 1, 'switcher');
    d.reload();
  }
  expect(mesh(d, 1, 'stairs')).toBe(false);
  expect(view(d, 1).spots.some((s) => s.hideoutWhen === 'stairs')).toBe(false);
  expect(spot(d, 2, 'toStore')).toBe(true);
  expect(spot(d, 2, 'up')).toBe(false);
  expect(d.g.flags.hideoutOpen).toBe(false);
  for (const id of ['hideout-key-rocket', 'hideout-pair', 'hideout-giovanni'])
    expect(interact(d.g, id).started).toBeUndefined();
  expect(towerStair(d.g, d.f).started).toBeUndefined();
  expect(d.g.dex.seen).not.toContain('Marowak');
  expect(count(d.g, d.f, 'scope')).toBe(0);
  expect(count(d.g, d.f, 'lift-key')).toBe(0);
});
test('one Rocket guard, one switch, separate stair: guard defeat and switch both persist; repeat is inert', () => {
  const d = driver();
  talk(d, 1, 'corner-poster-rocket');
  expect([d.g.battle.enemy, ...d.g.battle.remaining].map((m) => [m.species, m.level])).toEqual([
    ['Raticate', 20],
    ['Zubat', 20],
  ]);
  win(d.g);
  d.reload();
  expect(d.b.present({ id: 'hideout:guard' })).toBe(false);
  expect(mesh(d, 1, 'stairs')).toBe(false);
  expect(d.g.flags.hideoutOpen).toBe(false);
  d.ok(false);
  spot(d, 1, 'switcher');
  expect(mesh(d, 1, 'stairs')).toBe(false);
  d.ok(true);
  spot(d, 1, 'switcher');
  d.reload();
  spot(d, 1, 'switcher');
  expect(mesh(d, 1, 'stairs')).toBe(true);
  expect(view(d, 1).spots.filter((s) => s.hideoutWhen === 'stairs')).toHaveLength(1);
  expect(d.loc[1]).toBe(1);
  expect(d.cues).toBe(0);
  expect(!d.f.silphScope).toBe(true);
});
test('elevator has the three Yellow stops; no key, no travel; the cabin can be left even on Continue', () => {
  const d = driver();
  afterGuard(d);
  expect(floorsOf(d.b)).toBe(7);
  const cab = view(d, 7);
  expect(cab.spots.filter((s) => s.action === 'floor').map((s) => s.floor)).toEqual([2, 3, 6]);
  expect(
    view(d, 4)
      .spots.filter((s) => s.action === 'floor')
      .map((s) => s.floor),
  ).toEqual([3, 5]);
  expect(view(d, 5).spots.some((s) => s.floor === 6)).toBe(false);
  for (const from of [2, 3]) {
    expect(spot(d, from, 'call')).toBe(false);
    d.reload();
    expect(d.f.hideoutLiftFrom).toBe(from);
    expect(spot(d, 7, 'B4')).toBe(true);
    expect(d.text[1]).toContain(N.itemName('Lift Key'));
    spot(d, 7, 'back');
    expect(d.loc[1]).toBe(from);
  }
  expect(fieldBook({ hideoutLiftFrom: '6' }).hideoutLiftFrom).toBeUndefined();
  d.f.hideoutLiftFrom = 6;
  spot(d, 7, 'back');
  expect(d.loc[1]).toBe(2);
});
test('store Rocket wins, then visible key pickup; denied save and repeated use change neither quantity nor cues', () => {
  const d = driver();
  afterGuard(d);
  spot(d, 5, 'key');
  expect(mesh(d, 5, 'key-drop')).toBe(false);
  talk(d, 5, 'hideout-key-rocket');
  expect(d.g.battle.enemy.species).toBe('Koffing');
  win(d.g);
  d.reload();
  expect(mesh(d, 5, 'key-drop')).toBe(true);
  expect(view(d, 5).spots.some((s) => s.action === 'hideout-key')).toBe(true);
  expect(count(d.g, d.f, 'lift-key')).toBe(0);
  d.ok(false);
  spot(d, 5, 'key');
  expect(d.g.flags.liftKey).toBe(false);
  expect(mesh(d, 5, 'key-drop')).toBe(true);
  d.ok(true);
  spot(d, 5, 'key');
  d.reload();
  spot(d, 5, 'key');
  expect(count(d.g, d.f, 'lift-key')).toBe(1);
  expect(mesh(d, 5, 'key-drop')).toBe(false);
  expect(d.cues).toBe(1);
  expect(spot(d, 7, 'B4')).toBe(false);
});
test('B4 ambush precedes first Giovanni; distinct teams and budgets, no shared badge/Flute/victory, no pickup from boss win', () => {
  const d = driver();
  afterKey(d);
  const goal = objectiveTarget(d.g);
  expect(interact(d.g, 'hideout-giovanni').started).toBeUndefined();
  d.reload();
  d.n(6);
  d.h.arrived();
  const team = () => [d.g.battle.enemy, ...d.g.battle.remaining].map((m) => [m.species, m.level]);
  expect(team()).toEqual([
    ['Ekans', 25],
    ['Meowth', 25],
    ['Koffing', 25],
  ]);
  win(d.g);
  d.h.arrived();
  expect(d.g.battle).toBeNull();
  const before = d.g.money;
  talk(d, 6, 'hideout-giovanni');
  expect(team()).toEqual([
    ['Onix', 25],
    ['Rhyhorn', 24],
    ['Persian', 29],
  ]);
  battleAction(d.g, { type: 'move', index: 0 }, () => 0.5);
  d.reload();
  expect(d.g.battle.enemy.species).toBe('Rhyhorn');
  win(d.g);
  expect(d.g.money - before).toBe(2871);
  expect(d.g.flags.hideoutBoss).toBe(true);
  expect(d.g.flags.flute || d.g.flags.jessie || d.g.flags.towerRockets).toBe(false);
  expect(d.g.badges).toEqual([]);
  expect(objectiveTarget(d.g)).toBe(goal);
  expect(count(d.g, d.f, 'scope')).toBe(0);
  expect(mesh(d, 6, 'scope-drop')).toBe(true);
  d.reload();
  expect(mesh(d, 6, 'scope-drop')).toBe(true);
  expect(d.b.present({ hideoutFight: 'hideout-giovanni' })).toBe(false);
  expect(towerStair(d.g, d.f).started).toBeUndefined();
});
test('only B4 east floor pickup works; rejected write rolls back, reload before/after preserves exactly one Bag entry', () => {
  const d = driver();
  const stage = (floor) => spot(d, floor, 'scope');
  stage(6);
  expect(count(d.g, d.f, 'scope')).toBe(0);
  afterBoss(d);
  d.reload();
  d.at('tower', 4);
  expect(d.h.act('spot', actions.scope)).toBe(false);
  d.at('game-corner', 5);
  expect(stage(5)).toBe(false);
  expect(count(d.g, d.f, 'scope')).toBe(0);
  d.ok(false);
  stage(6);
  expect(d.f.silphScope).toBeUndefined();
  expect(mesh(d, 6, 'scope-drop')).toBe(true);
  d.ok(true);
  stage(6);
  expect(count(d.g, d.f, 'scope')).toBe(1);
  expect(mesh(d, 6, 'scope-drop')).toBe(false);
  expect(d.cues).toBe(2);
  const money = d.g.money;
  d.reload();
  stage(6);
  d.h.arrived();
  expect(count(d.g, d.f, 'scope')).toBe(1);
  expect(d.cues).toBe(2);
  expect(interact(d.g, 'hideout-giovanni').started).toBeUndefined();
  expect(d.g.money).toBe(money);
  expect(towerStair(d.g, d.f).started).toBe(true);
  expect(d.g.battle.enemy).toMatchObject({ species: 'Marowak', level: 30 });
  expect(d.g.dex.caught).not.toContain('Marowak');
  expect(studyList(d.g, d.f)[2][1]).toContain('last staircase');
});
test('legacy Scope and already-settled spirit survive old packets: no inferred boss, lift, or guard; no second Scope even after optional replay', () => {
  const old = ready();
  for (const k of Object.keys(hideoutFlags)) delete old.flags[k];
  old.flags.flute = true;
  old.flags.snorlax = true;
  const d = driver(load(old), fieldBook({ silphScope: true }));
  d.reload();
  expect(count(d.g, d.f, 'scope')).toBe(1);
  expect(d.g.flags.hideoutBoss || d.g.flags.hideoutOpen || d.g.flags.liftKey).toBe(false);
  expect(towerStair(d.g, d.f).started).toBe(true);
  battleAction(d.g, { type: 'run' });
  afterBoss(d);
  expect(mesh(d, 6, 'scope-drop')).toBe(false);
  spot(d, 6, 'scope');
  expect(d.cues).toBe(1);
  expect(count(d.g, d.f, 'scope')).toBe(1);
  expect(d.g.flags.flute && d.g.flags.snorlax).toBe(true);
  const bare = load(old);
  readLavenderLegacy(bare, { towerQuiet: true });
  expect(towerStair(bare, {})).toBeNull();
  expect(count(bare, {}, 'scope')).toBe(0);
});
test('old ground guard fight and its historical win remain valid without granting either item', () => {
  for (const t of trainersIn(addr)) registerTrainer(t);
  const d = driver();
  interact(d.g, 'hideout:guard');
  expect(d.g.battle.enemy.level).toBe(15);
  d.reload();
  expect(d.g.battle.opponentId).toBe('hideout:guard');
  win(d.g);
  d.reload();
  expect(d.g.beaten).toContain('hideout:guard');
  expect(d.b.present({ id: 'hideout:guard' })).toBe(false);
  expect(interact(d.g, 'corner-poster-rocket').started).toBeUndefined();
  expect(d.g.flags.cornerGuard).toBe(false);
  spot(d, 1, 'switcher');
  expect(hideoutVisible(d.g, d.f, 'stairs')).toBe(true);
  expect(count(d.g, d.f, 'scope')).toBe(0);
});
test('losing the boss fight neither pays nor drops the Scope, and reloaded stale gated battles cannot advance it', () => {
  const d = driver();
  afterKey(d);
  d.n(6);
  d.h.arrived();
  win(d.g);
  d.g.party = [createMonster('Rattata', 2)];
  d.g.party[0].hp = 1;
  talk(d, 6, 'hideout-giovanni');
  const forg = load(d.g);
  forg.flags.hideoutPair = false;
  expect(load(forg).battle).toBeNull();
  let r;
  for (let i = 0; d.g.battle && i < 30; i++)
    r = battleAction(d.g, { type: 'move', index: 0 }, () => 0.5);
  expect(r.outcome).toBe('blackout');
  expect(d.g.flags.hideoutBoss).toBe(false);
  expect(mesh(d, 6, 'scope-drop')).toBe(false);
  d.reload();
  expect(interact(d.g, 'hideout-giovanni').started).toBe(true);
});
