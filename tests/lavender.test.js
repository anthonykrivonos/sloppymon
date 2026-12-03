import { test, expect } from 'bun:test';
import {
  createGame,
  createMonster,
  battleAction,
  interact,
  serialize,
  deserialize,
} from '../src/core/game.js';
import {
  fieldFlute,
  towerStair,
  lavenderPresent,
  bindLavender,
  readLavenderLegacy,
  homeGift,
} from '../src/lavender.js';
import { sleepers, ghostId, rocketId } from '../src/core/lavender-sites.js';
import { buildings, people, placeAt } from '../src/atlas.js';
import { interiorFor } from '../src/interiors.js';
import { keyItems, bagPage } from '../src/ui/roster.js';
import { fieldBook, studyList } from '../src/fieldbook.js';
import { querySite, useSite } from '../src/expeditions.js';
import { walkableGround } from '../src/setpieces.js';
import * as N from '../src/locales/names/index.js';
import { strike } from './fixtures/pilot.js';
const reload = (g) => deserialize(serialize(g));
function ready() {
  const g = createGame();
  interact(g, 'mart');
  interact(g, 'oak');
  g.party = [createMonster('Blastoise', 65)];
  g.dex.caught.push('Blastoise');
  g.dex.seen.push('Blastoise');
  return g;
}
const move = (g) => strike(g, () => 0.5);
const win = (g) => {
  let r;
  for (let i = 0; g.battle && i < 30; i++) r = move(g);
  expect(r?.outcome).toBe('won');
  return r;
};
const go = (g, s) => Object.assign(g.player, { x: s.x + 1.9, z: s.z });
const itemCount = (g) => keyItems(g, {}).filter(([id]) => id === 'flute').length;
const floor = (b, n) =>
  interiorFor(
    buildings.find((v) => v.id === b),
    n,
  );
function driver(initial, field = {}, at = ['tower', 7]) {
  let g = initial,
    where = at,
    words,
    receipt = true,
    writes = 0,
    trips = 0,
    cues = 0;
  const bs = buildings
    .filter((b) => ['lavender-home', 'tower'].includes(b.id))
    .map((b) => ({ ...b }));
  const ui = bindLavender({
    buildings: bs,
    game: () => g,
    field: () => field,
    where: () => where,
    battle: () => {},
    dialog: (who, text) => (words = [who, text]),
    home: (b) => {
      where = [b.id, 1];
      trips++;
    },
    save: () => {
      writes++;
      return receipt;
    },
    sync: () => {},
    keyItem: () => cues++,
  });
  return {
    ui,
    bs,
    setWhere: (v) => (where = v),
    load: () => (g = reload(g)),
    refuse: (v) => (receipt = !v),
    get g() {
      return g;
    },
    get where() {
      return where;
    },
    get words() {
      return words;
    },
    get writes() {
      return writes;
    },
    get trips() {
      return trips;
    },
    get cues() {
      return cues;
    },
  };
}
test('early home, locked stair and early old top-floor Fuji cannot complete any reward', () => {
  const g = ready(),
    f = fieldBook(),
    d = driver(g, f, ['lavender-home', 1]);
  expect(lavenderPresent(g, 'lavender-home', { role: 'fuji' })).toBe(false);
  d.ui.act('service', {});
  expect(d.words).toEqual([N.personName('Volunteer'), expect.stringContaining(N.placeName('SloppyMon Tower'))]);
  expect(homeGift(g).ok).toBeUndefined();
  expect(towerStair(g, f).started).toBeUndefined();
  d.setWhere(['tower', 7]);
  d.ui.act('company', { role: 'fuji' });
  d.ui.finishEscort();
  expect(d.trips).toBe(0);
  expect(interact(g, rocketId).started).toBeUndefined();
  expect(g.battle).toBeNull();
  expect(itemCount(g)).toBe(0);
});
test('Scope → uncapturable Marowak; run or blackout leaves the stair guarded; ordinary victory alone clears it', () => {
  let g = ready();
  const f = { silphScope: true }; // Starting inventory for this isolated ghost battle test.
  expect(useSite(g, f, 'silph-scope').item).toBeUndefined();
  useSite(g, f, 'tower-bell');
  expect(g.flags.towerSpirit).toBe(false);
  towerStair(g, f);
  expect(g.battle.enemy).toMatchObject({ species: 'Marowak', level: 30 });
  g = reload(g);
  expect(g.battle.opponentId).toBe(ghostId);
  const balls = g.bag.balls;
  expect(battleAction(g, { type: 'ball' }, () => 0).outcome).not.toBe('caught');
  expect(g.bag.balls).toBe(balls - 1);
  expect(g.dex.caught).not.toContain('Marowak');
  battleAction(g, { type: 'run' });
  expect(g.flags.towerSpirit).toBe(false);
  g.party = [createMonster('Rattata', 2)];
  g.party[0].hp = 1;
  towerStair(g, f);
  let r;
  for (let i = 0; g.battle && i < 12; i++) r = move(g);
  expect(r.outcome).toBe('blackout');
  expect(g.flags.towerSpirit).toBe(false);
  g.party = [createMonster('Blastoise', 65)];
  towerStair(g, f);
  win(g);
  expect(g.flags.towerSpirit).toBe(true);
  expect(towerStair(g, f)).toBeNull();
  expect(itemCount(g)).toBe(0);
});
test('the Tower pair is a separate one-time trainer; save the exact team; talk at the summit then again at home', () => {
  const d = driver(ready(), { silphScope: true });
  const g = d.g;
  g.flags.jessie = true;
  g.flags.towerSpirit = true;
  const potions = g.bag.potions,
    coins = g.money;
  d.ui.step({x:0,z:1.9},{x:0,z:1.6},{});
  expect(g.battle.opponentId).toBe(rocketId);
  expect([g.battle.enemy, ...g.battle.remaining].map((m) => [m.species, m.level])).toEqual([
    ['Meowth', 27],
    ['Arbok', 27],
    ['Weezing', 27],
  ]);
  move(g);
  d.load();
  expect(d.g.battle.enemy.species).toBe('Arbok');
  win(d.g);
  expect(d.g.money - coins).toBe(810);
  expect(d.g.flags.fujiHome).toBe(false);
  expect(itemCount(d.g)).toBe(0);
  expect(homeGift(d.g).ok).toBeUndefined();
  d.ui.step({x:0,z:1.9},{x:0,z:1.6},{});
  expect(d.g.battle).toBeNull();
  d.ui.act('company', { role: 'fuji' });
  expect(d.words[0]).toBe(N.personName('Mr. Fuji'));
  expect(d.trips).toBe(0);
  // If reloaded mid-speech, reconstruct a fresh driver, then talk to the summit actor again.
  const e = driver(reload(d.g));
  e.ui.finishEscort();
  expect(e.trips).toBe(0);
  e.ui.act('company', { role: 'fuji' });
  e.ui.finishEscort();
  e.ui.finishEscort();
  expect(e.trips).toBe(1);
  expect(e.where).toEqual(['lavender-home', 1]);
  expect(e.g.flags.fujiHome).toBe(true);
  expect(e.g.flags.flute).toBe(false);
  const anchor = e.bs.find((b) => b.id === 'lavender-home').door;
  expect(e.g.player).toMatchObject({ x: anchor.x, z: anchor.z + 0.38 });
  e.load();
  e.refuse(true);
  e.ui.act('company', { role: 'fuji' });
  expect(e.g.flags.flute).toBe(false);
  expect(e.cues).toBe(0);
  e.refuse(false);
  e.ui.act('company', { role: 'fuji' });
  e.load();
  e.ui.act('company', { role: 'fuji' });
  expect(e.cues).toBe(1);
  expect(itemCount(e.g)).toBe(1);
  expect(e.g.bag.potions).toBe(potions);
  expect(studyList(e.g, fieldBook())[2][2]).toBe(true);
});
test('render, room collision and prompts share one cast filter: one Fuji across the two interiors, zero exterior', () => {
  const g = ready(),
    d = driver(g),
    visible = (id, fl) =>
      floor(id, fl)
        .cast.filter(d.bs.find((b) => b.id === id).present)
        .map((c) => c.role);
  expect(visible('tower', 7).filter((r) => r === 'fuji')).toHaveLength(1);
  expect(visible('lavender-home', 1)).not.toContain('fuji');
  expect(visible('tower', 7)).toEqual(expect.arrayContaining(['jessie', 'james']));
  g.flags.towerRockets = true;
  expect(visible('tower', 7)).not.toContain('jessie');
  expect(visible('tower', 7)).not.toContain('james');
  g.flags.fujiHome = true;
  expect(visible('tower', 7)).not.toContain('fuji');
  expect(visible('lavender-home', 1).filter((r) => r === 'fuji')).toHaveLength(1);
  expect(querySite(g, { towerQuiet: true }, 'mr-fuji').visible).toBe(false);
  expect(useSite(g, { towerQuiet: true }, 'mr-fuji').ok).toBeUndefined();
});
for (const [label, oldFlags, field] of [
  ['shared Rocket win only', { jessie: true }, {}],
  ['pre-patch bell and Potions', {}, { towerQuiet: true, thankedFuji: true }],
  ['already owned Flute', { flute: true, jessie: true }, {}],
  ['cleared Route 16, key present', { snorlax: true, flute: true }, {}],
  ['cleared Route 16, no key', { snorlax: true }, {}],
])
  test('v1 legacy: ' + label, () => {
    const raw = ready();
    raw.version = 1; // written by an edition before the save migration: read through it
    raw.flags = { ...raw.flags, ...oldFlags };
    for (const k of ['fujiHome', 'towerRockets', 'towerSpirit', 'snorlax12']) delete raw.flags[k];
    const p = raw.bag.potions,
      cash = raw.money,
      g = reload(raw);
    readLavenderLegacy(g, field);
    expect(g.flags.flute).toBe(!!oldFlags.flute);
    expect(g.flags.snorlax).toBe(!!oldFlags.snorlax);
    expect(g.flags.snorlax12).toBe(false);
    expect(g.flags.fujiHome).toBe(false);
    expect(g.flags.towerRockets).toBe(false);
    expect(g.flags.towerSpirit).toBe(!!field.towerQuiet);
    expect(homeGift(g).ok).toBeUndefined();
    expect(reload(g).flags).toEqual(g.flags);
    expect(g.bag.potions).toBe(p);
    expect(g.money).toBe(cash);
    if (oldFlags.flute) {
      go(g, sleepers[0]);
      expect(!!fieldFlute(g).started).toBe(!oldFlags.snorlax);
      if (g.battle) battleAction(g, { type: 'run' });
      go(g, sleepers[1]);
      expect(fieldFlute(g).started).toBe(true);
    }
  });
test('legacy route-16 battle resumes at 22 without releveling; new site never accepts an old level', () => {
  const g = ready();
  g.flags.flute = true;
  go(g, sleepers[0]);
  fieldFlute(g);
  g.battle.enemy = createMonster('Snorlax', 22);
  g.battle.enemy.hp = 7;
  g.version = 1;
  const old = reload(g);
  expect(old.version).toBe(2);
  expect(old.battle.enemy).toMatchObject({ species: 'Snorlax', level: 22, hp: 7 });
  g.battle.opponentId = sleepers[1].id;
  expect(reload(g).battle).toBeNull();
});
test('Bag Use works only outdoors within reach, never by Inspect; both Lv.30 encounters persist independently', () => {
  let g = ready();
  for (const s of sleepers) {
    const p = people.find((v) => v.id === s.id);
    expect(p).toMatchObject({ sleepFlag: s.flag, x: s.x, z: s.z });
    expect(walkableGround(s.x, s.z)).toBe(true);
  }
  expect(placeAt(sleepers[1].x, sleepers[1].z).name).toContain('Route 12');
  go(g, sleepers[1]);
  expect(fieldFlute(g).started).toBeUndefined();
  g.flags.flute = true;
  const f = {};
  expect(bagPage(g, { field: f }, { pocket: 'key', item: 'flute' })).toContain(
    'data-fu="play-flute"',
  );
  expect(fieldFlute(g, true).started).toBeUndefined();
  g.player.x += 8;
  expect(fieldFlute(g).started).toBeUndefined();
  go(g, sleepers[1]);
  expect(interact(g, sleepers[1].id).started).toBeUndefined();
  fieldFlute(g);
  expect(g.battle.enemy.level).toBe(30);
  g = reload(g);
  expect(g.battle.opponentId).toBe(sleepers[1].id);
  expect(fieldFlute(g).started).toBeUndefined();
  expect(battleAction(g, { type: 'ball' }, () => 0).outcome).toBe('caught');
  expect(g.flags.snorlax12).toBe(true);
  expect(g.flags.snorlax).toBe(false);
  expect(fieldFlute(g).started).toBeUndefined();
  go(g, sleepers[0]);
  fieldFlute(g);
  expect(g.battle.opponentId).toBe(sleepers[0].id);
  battleAction(g, { type: 'run' });
  g = reload(g);
  expect(g.flags.snorlax).toBe(true);
  expect(g.flags.snorlax12).toBe(true);
  expect(itemCount(g)).toBe(1);
  expect(fieldFlute(g).started).toBeUndefined();
});
test('losing to a sleeping encounter cannot re-lock an old cleared site or revoke a Flute; winning clears only this site', () => {
  const g = ready();
  g.flags.flute = true;
  g.flags.snorlax = true;
  g.party = [createMonster('Rattata', 2)];
  g.party[0].hp = 1;
  go(g, sleepers[1]);
  fieldFlute(g);
  let r;
  for (let i = 0; g.battle && i < 12; i++) r = move(g);
  expect(r.outcome).toBe('blackout');
  expect(g.flags.snorlax12).toBe(false);
  expect(g.flags.snorlax).toBe(true);
  go(g, sleepers[1]);
  g.party = [createMonster('Blastoise', 65)];
  fieldFlute(g);
  win(g);
  expect(g.flags.snorlax12).toBe(true);
  expect(g.flags.flute).toBe(true);
});
