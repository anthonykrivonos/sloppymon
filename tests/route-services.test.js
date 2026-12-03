import { expect, test } from 'bun:test';
import { buildings } from '../src/atlas.js';
import { floorsOf, interiorFor } from '../src/interiors.js';
import { roomFree } from '../src/roomwalk.js';
import {
  boardPartner,
  collectPartner,
  walkDayCare,
  createGame,
  createMonster,
  deserialize,
  serialize,
  interact,
  joinParty,
  deposit,
  swapBox,
  switchLead,
  battleAction,
  encounter,
  BADGES,
} from '../src/core/game.js';
import { careFee, CARE_MAX } from '../src/core/daycare.js';
import { grantXp } from '../src/core/state.js';
import { dayCarePage } from '../src/ui/daycare.js';
import * as N from '../src/locales/names/index.js';
const reload = (s) => deserialize(serialize(s));
const options = () => {
  const s = createGame();
  s.badges = BADGES.slice(0, 1); // one badge vouches for level 12 (tests/balance.test.js)
  s.flags.dex = true; // as anybody with a badge has
  joinParty(s, createMonster('Pidgey', 10));
  return s;
};
const find = (id) => buildings.find((b) => b.id === id);
const count = (s) => s.party.length + s.box.length + Number(!!s.dayCare);
const unchanged = (s, fn) => {
  const before = serialize(s);
  expect(fn().ok).toBeFalsy();
  expect(serialize(s)).toBe(before);
};

test('Route 5 keeper is a service; old saves with no boarding record still load normally', () => {
  const s = options();
  delete s.dayCare;
  expect(interact(s, find('day-care').service).dayCare).toBe(true);
  expect(reload(s)).toEqual({ ...s, dayCare: null });
});

test('same-species guests are identifiable by slot and known field temperament, without inventing one for old partners', () => {
  const s = options();
  joinParty(s, createMonster('Pidgey', 10));
  expect(dayCarePage(s, {})).not.toContain('Field temperament');
  s.party[1].temperament = 'Bold';
  s.party[2].temperament = 'Curious';
  const offered = dayCarePage(s, {});
  expect(offered).toContain(`Party slot 2 · Field temperament: ${N.temperamentName('Bold')}`);
  expect(offered).toContain(`Party slot 3 · Field temperament: ${N.temperamentName('Curious')}`);
  expect(dayCarePage(s, { section: 'care-confirm', careSlot: 2 })).toContain(
    `Party slot 3 · Field temperament: ${N.temperamentName('Curious')}`,
  );
  boardPartner(s, 2);
  expect(dayCarePage(reload(s), {})).toContain(`Field temperament: ${N.temperamentName('Curious')}`);
  expect(dayCarePage(reload(s), {})).not.toContain('Field temperament: Bold');
});

test('all four lobbies lead to a walkable two-ended passage; both stair landings are usable', () => {
  for (const [start, other] of [
    [5, 6],
    [6, 5],
    [7, 8],
    [8, 7],
  ]) {
    const b = find(`underground-${start}`),
      mate = find(`underground-${other}`);
    const lobby = interiorFor(b, 1),
      path = interiorFor(b, 2),
      down = lobby.spots.find((s) => s.floor === 2);
    expect(floorsOf(b)).toBe(2);
    expect(down.prompt).toContain(N.placeName(`Route ${other}`));
    expect(path.exit).toBeNull();
    expect(path.spots).toHaveLength(2);
    expect(path.label).toContain(start < other ? `${start}–${other}` : `${other}–${start}`);
    const back = path.spots.find((s) => !s.destination),
      through = path.spots.find((s) => s.destination);
    expect(through.destination).toBe(mate.id);
    expect(Math.hypot(back.x - down.arrive.x, back.z - down.arrive.z)).toBeLessThan(back.reach);
    expect(Math.abs(through.x - back.x)).toBeGreaterThan(8);
    for (let i = 0; i <= 100; i++)
      expect(roomFree(path, back.x + ((through.x - back.x) * i) / 100, down.arrive.z)).toBe(true);
    for (const [up, end] of [
      [back, b],
      [through, mate],
    ]) {
      expect(up.floor).toBe(1);
      const landing = interiorFor(end, up.floor),
        at = up.arrive;
      expect(roomFree(landing, at.x, at.z)).toBe(true);
      expect(landing.exit).toEqual({ x: 0, z: 4.74 });
      const again = landing.spots.find((s) => s.floor === 2);
      expect(Math.hypot(again.x - at.x, again.z - at.z)).toBeLessThan(again.reach);
    }
  }
});

test('boarding refuses an empty, invalid, or last conscious slot, an occupied pen, and an active fight', () => {
  const s = createGame();
  unchanged(s, () => boardPartner(s, 0));
  unchanged(s, () => collectPartner(s));
  const fainted = createMonster('Pidgey', 5);
  fainted.hp = 0;
  joinParty(s, fainted);
  for (const i of [0, -1, 7, 0.5, '1', NaN]) unchanged(s, () => boardPartner(s, i));
  expect(encounter(s, 'route1', () => 0.25).ok).toBe(true);
  unchanged(s, () => boardPartner(s, 1));
  battleAction(s, { type: 'run' }, () => 0.1);
  expect(boardPartner(s, 1).ok).toBe(true);
  expect(s.dayCare.mon).toBe(fainted);
  unchanged(s, () => boardPartner(s, 0));
  expect(count(s)).toBe(2);
  const lead = s.party[0];
  encounter(s, 'route1', () => 0.25);
  unchanged(s, () => collectPartner(s));
  const before = serialize(s);
  walkDayCare(s, 100);
  expect(serialize(s)).toBe(before);
  expect(s.party[0]).toBe(lead);
  const during = reload(s);
  expect(during.battle.kind).toBe('wild');
  expect(during.dayCare.mon.hp).toBe(0);
});

test('walking keeps fractional metres and condition through a save; normal moves and stats grow', () => {
  let s = options();
  const p = s.party[1];
  p.xp = p.xpNext - 1;
  p.moves[1].pp = 3;
  p.hp -= 4;
  p.status = 'sleep';
  p.sleepTurns = 1;
  expect(boardPartner(s, 1).ok).toBe(true);
  expect(s.money).toBe(500);
  expect(careFee(s.dayCare)).toBe(100);
  for (const d of [0, -1, Infinity, NaN]) walkDayCare(s, d);
  walkDayCare(s, 0.75);
  s = reload(s);
  expect(s.dayCare.metres).toBe(0.75);
  walkDayCare(s, 1.25);
  const m = s.dayCare.mon;
  expect(m.level).toBe(11);
  expect(m.xp).toBe(0);
  expect(m.xpNext).toBe(createMonster('Pidgey', 11).xpNext);
  // The original's Pidgey learns nothing at this level: it keeps its moves, in order, with their PP.
  // (A Day Care level that does teach a move is in tests/learnsets.test.js.)
  expect(m.moves.map((v) => v.name)).toEqual(['Gust', 'Sand Attack', 'Quick Attack']);
  expect(m.moves[1].pp).toBe(3);
  expect(m.maxHp - m.hp).toBe(4);
  expect(m.status).toBe('sleep');
  expect(m.sleepTurns).toBe(1);
  expect(careFee(s.dayCare)).toBe(200);
  expect(s.party[0].xp).toBe(0);
  expect(collectPartner(s).fee).toBe(200);
  expect(s.money).toBe(300);
  expect(s.party.at(-1)).toBe(m);
  expect(reload(s)).toEqual(s);
  unchanged(s, () => collectPartner(s));
});

test('a full party or insufficient funds never consume a guest, charge a fee or silently switch partners', () => {
  let s = options();
  const spare = createMonster('Pidgey', 10);
  spare.hp = 1;
  joinParty(s, spare);
  const guest = s.party[1];
  expect(boardPartner(s, 1).ok).toBe(true);
  while (s.party.length < 6) joinParty(s, createMonster('Spearow', 3));
  unchanged(s, () => collectPartner(s));
  expect(s.party.includes(guest)).toBe(false);
  expect(s.dayCare.mon).toBe(guest);
  expect(deposit(s, 5).ok).toBe(true);
  s.money = 99;
  unchanged(s, () => collectPartner(s));
  s = reload(s);
  expect(s.dayCare.mon.hp).toBe(guest.hp);
  expect(s.party.find((m) => m.species === 'Pidgey').hp).toBe(1);
  s.money = 100;
  expect(collectPartner(s).ok).toBe(true);
  expect(count(s)).toBe(7);
  expect(s.money).toBe(0);
  expect(s.party.filter((m) => m.species === 'Pidgey')).toHaveLength(2);
  expect(s.box).toHaveLength(1);
  expect(swapBox(s, 0, 2).ok).toBe(true);
  expect(count(reload(s))).toBe(7);
});

test('no evolution or free healing in care; normal battle XP can evolve the returned partner', () => {
  const s = createGame(),
    m = createMonster('Caterpie', 6);
  m.hp = 0;
  m.xp = m.xpNext - 1;
  joinParty(s, m);
  boardPartner(s, 1);
  walkDayCare(s, 2);
  expect(m.level).toBe(7);
  expect(m.species).toBe('Caterpie');
  expect(m.hp).toBe(0);
  expect(s.dex.caught).not.toContain('Metapod');
  expect(collectPartner(s).ok).toBe(true);
  interact(s, 'center');
  grantXp(s, m, m.xpNext, []);
  expect(m.species).toBe('Metapod');
  expect(s.dex.caught).toContain('Metapod');
});

test('a caught partner earns no battle share while boarded and can fight normally after collection', () => {
  let s = createGame();
  interact(s, 'mart');
  interact(s, 'oak');
  const rng = () => 0.05;
  encounter(s, 'route1', rng, 'Pidgey', 'Curious');
  expect(battleAction(s, { type: 'ball' }, rng).outcome).toBe('caught');
  expect(s.party[1].temperament).toBe('Curious');
  expect(boardPartner(s, 1).ok).toBe(true);
  const first = s.dayCare.mon.level;
  walkDayCare(s, s.dayCare.mon.xpNext * 2);
  s = reload(s);
  expect(s.dayCare.mon.temperament).toBe('Curious');
  const receipt = JSON.stringify(s.dayCare);
  encounter(s, 'route1', rng, 'Caterpie');
  for (let i = 0; s.battle && i < 12; i++) battleAction(s, { type: 'move', index: 0 }, rng);
  expect(s.battle).toBeNull();
  expect(JSON.stringify(s.dayCare)).toBe(receipt);
  expect(collectPartner(s).fee).toBe(200);
  s = reload(s);
  expect(switchLead(s, 1).ok).toBe(true);
  encounter(s, 'route1', rng, 'Caterpie');
  expect(s.party[s.battle.active].species).toBe('Pidgey');
  expect(s.party[s.battle.active].level).toBe(first + 1);
  expect(s.party[s.battle.active].temperament).toBe('Curious');
  const pp = s.party[s.battle.active].moves[0].pp;
  expect(battleAction(s, { type: 'move', index: 0 }, rng).ok).toBe(true);
  expect(s.party[0].moves[0].pp).toBe(pp - 1);
  expect(count(s)).toBe(2);
});

test('an irreplaceable guest can still reach its final evolution after even the longest stay', () => {
  for (const [species, cap, final] of [
    ['Bulbasaur', 98, 'Venusaur'],
    ['Omanyte', 99, 'Omastar'],
  ]) {
    const s = createGame(),
      m = createMonster(species, 12);
    joinParty(s, m);
    boardPartner(s, 1);
    walkDayCare(s, 1e9);
    expect(m.level).toBe(cap);
    expect(m.species).toBe(species);
    expect(collectPartner(s).ok).toBe(true);
    unchanged(s, () => boardPartner(s, 1));
    grantXp(s, m, 1e9, []);
    expect(m.level).toBe(100);
    expect(m.species).toBe(final);
  }
});

test('level 100 and pickup fee have hard caps; distance never creates a second copy', () => {
  const s = createGame();
  joinParty(s, createMonster('Ditto', 10));
  boardPartner(s, 1);
  walkDayCare(s, 1e9);
  expect(s.dayCare.mon.level).toBe(100);
  expect(s.dayCare.mon.xp).toBe(0);
  expect(careFee(s.dayCare)).toBe(CARE_MAX);
  const before = serialize(s);
  walkDayCare(s, 1000);
  expect(serialize(s)).toBe(before);
  expect(collectPartner(s).fee).toBe(CARE_MAX);
  expect(s.money).toBe(0);
  expect(count(s)).toBe(2);
  unchanged(s, () => boardPartner(s, 1));
  expect(reload(s)).toEqual(s);
});

test('damaged receipt metadata is bounded, bad occupant is not discarded and derived stats cannot be imported', () => {
  const s = options();
  boardPartner(s, 1);
  const held = s.dayCare.mon;
  held.attack = 12345;
  s.dayCare.startLevel = -100;
  s.dayCare.metres = 1e10;
  s.dex = { seen: [], caught: [] };
  const read = reload(s);
  expect(read.dayCare.mon.attack).toBe(createMonster('Pidgey', 10).attack);
  expect(read.dayCare.metres).toBe(0);
  expect(read.dayCare.startLevel).toBe(10);
  expect(read.dex.caught).toContain('Pidgey');
  s.dayCare.mon.species = 'not a species';
  expect(reload(s)).toBeNull();
});
