import { test, expect } from 'bun:test';
import {
  createGame,
  createMonster,
  interact,
  serialize,
  deserialize,
  battleAction,
  trainerFor,
  VERSION,
} from '../src/core/game.js';
import { fieldBook } from '../src/fieldbook.js';
import { bindLavender, homeGift, readLavenderLegacy } from '../src/lavender.js';
import {
  towerRival,
  towerRivalTeam,
  towerTrainers,
  TOWER_LAYOUT,
} from '../src/story/tower-plan.js';
import { towerLocation, towerStand } from '../src/story/tower-save.js';
import { towerWalkEvent } from '../src/story/tower-step.js';
import { roomFree } from '../src/roomwalk.js';
import { interiorFor } from '../src/interiors.js';
import { fromNewerEdition } from '../src/journey-store.js';
import { battleSlate } from '../src/presentation/battle-slate.js';
import { mapCue, encounterCue } from '../src/music/cues.js';
import { roomGuest, opposingCast } from '../src/cast/identity.js';
import { auditTower, tower } from '../tools/tower7-geometry.js';
import old from '../tools/tower7-03-examples.json';
import * as N from '../src/locales/names/index.js';
import { strike, withCurrentMoves, withNeutralStates } from './fixtures/pilot.js';
const fresh = () => {
  const g = createGame();
  interact(g, 'mart');
  interact(g, 'oak');
  g.party = [createMonster('Blastoise', 65)];
  return g;
};
const room = (n) => interiorFor(tower, n),
  clone = structuredClone,
  reload = (g) => deserialize(serialize(g));
const hit = (g) => strike(g, () => 0.42);
const win = (g) => {
  let r;
  for (let i = 0; i < 30 && g.battle; i++) r = hit(g);
  expect(r?.outcome).toBe('won');
};
function scene(g = fresh(), f = {}) {
  let at = ['tower', 1, { x: 0, z: 3 }],
    msg,
    homeTrips = 0,
    writes = 0,
    receipts = 0;
  const addresses = [{ ...tower }, { id: 'lavender-home', door: { x: 225.5, z: -3.45 } }];
  const l = bindLavender({
    buildings: addresses,
    game: () => g,
    field: () => f,
    where: () => at,
    battle: () => {},
    dialog: (speaker, text) => (msg = { speaker, text }),
    home: (b) => {
      homeTrips++;
      at = [b.id, 1, { x: 0, z: 3 }];
    },
    save: () => {
      writes++;
      return true;
    },
    sync: () => {},
    keyItem: () => receipts++,
  });
  return {
    g,
    f,
    l,
    addresses,
    enter: (n, p = { x: 0, z: 3 }) => (at = ['tower', n, p]),
    get msg() {
      return msg;
    },
    get trips() {
      return homeTrips;
    },
    get writes() {
      return writes;
    },
    get receipts() {
      return receipts;
    },
    get at() {
      return at;
    },
  };
}
test('seven different geometry AND collision plans; every reciprocal staircase, host, cast and spot can be reached from each landing', () => {
  const fs = auditTower(),
    maps = new Set(fs.map((r) => r.geometrySHA256)),
    plans = new Set(fs.map((r) => JSON.stringify(room(r.floor).solids)));
  expect([fs.length, maps.size, plans.size]).toEqual([7, 7, 7]);
  for (const r of fs) {
    const n = r.floor;
    expect(r.finite).toBe(true);
    expect(r.triangles).toBeGreaterThan(3000);
    expect(r.triangles).toBeLessThan(45000);
    expect(r.meshes).toBeLessThan(16);
    expect(r.label).toContain(`${n}F`);
    expect(r.links.map((s) => s.floor)).toEqual([n - 1, n + 1].filter((i) => i > 0 && i < 8));
    expect(
      r.fromEachEntrance.every(
        (s) => s.freeAtArrival && s.walkableGridPoints > 900 && !s.missing.length,
      ),
      `${n}F ${JSON.stringify(r.fromEachEntrance)}`,
    ).toBe(true);
    for (const x of r.links) {
      const other = fs[x.floor - 1].links.find((k) => k.floor === n);
      expect(Math.hypot(x.arrive.x - other.x, x.arrive.z - other.z)).toBeLessThan(1.2);
    }
    expect(!!room(n).exit).toBe(n === 1);
    expect(mapCue(null, tower, n)).toBe('MUSIC_TOWER');
  }
  expect(
    fs.slice(0, 6).map((r) => {
      const s = r.links.find((k) => k.floor > r.floor);
      return s.z > 0 ? 'S' : s.x > 0 ? 'E' : 'W';
    }),
  ).toEqual(['E', 'W', 'E', 'W', 'E', 'S']);
});
test('authored cast: 3/3/4/3 battle Channelers plus two guides/one keeper; cast identity and one-time wins persist', () => {
  const by = Array.from({ length: 7 }, (_, i) => room(i + 1).cast.filter((c) => c.team));
  expect(by.map((a) => a.length)).toEqual([0, 0, 3, 3, 4, 3, 0]);
  expect(new Set(by.flat().map((c) => c.id)).size).toBe(13);
  for (const t of towerTrainers) {
    const c = room(t.floor).cast.find((c) => c.id === t.id);
    expect(c.name).toBe('Channeler');
    expect(roomGuest(tower, t.floor, c).id).toBe(t.id);
    expect(trainerFor(t.id).team).toEqual(t.team);
    const g = fresh();
    expect(interact(g, t.id).started).toBe(true);
    const stored = reload(g);
    expect(stored.battle.opponentId).toBe(t.id);
    win(stored);
    const saved = reload(stored),
      cash = saved.money;
    expect(saved.beaten).toContain(t.id);
    expect(interact(saved, t.id).started).toBeUndefined();
    expect(saved.money).toBe(cash);
  }
  expect(room(1).npc).not.toBeNull();
  expect(room(2).cast.filter((c) => c.role === 'channeler' && !c.team)).toHaveLength(1);
  expect(room(5).cast.filter((c) => c.role === 'channeler' && !c.team)).toHaveLength(1);
});
test('Yellow rival: 3 party branches, actual order and one distinct win, not the lab/Route 22 or a badge', () => {
  for (const [lab, r22, pair] of [
    [false, false, ['Vulpix', 'Magnemite']],
    [false, true, ['Vulpix', 'Magnemite']],
    [true, false, ['Magnemite', 'Shellder']],
    [true, true, ['Shellder', 'Vulpix']],
  ]) {
    const g = fresh();
    Object.assign(g.flags, { pallet: 'walking', blue: lab, blueRoute22: r22 });
    expect(towerRivalTeam(g.flags)).toEqual([
      ['Fearow', 25],
      [pair[0], 23],
      [pair[1], 22],
      ['Sandshrew', 20],
      ['Eevee', 25],
    ]);
    const s = scene(g);
    s.enter(2);
    expect(s.l.step({ x: 5.3, z: -2.6 }, { x: 4.9, z: -2.6 }, room(2))).toBe(true);
    expect(g.battle.opponentId).toBe(towerRival);
    expect(battleSlate(g.battle, room(2).label).kind).toBe('rival');
    expect(encounterCue(g.battle)).toBe('MUSIC_MEET_RIVAL');
    expect(opposingCast(towerRival, 'Blue')[0].id).toBe('person:blue');
    hit(g);
    const keep = reload(g);
    expect(keep.battle.enemy.species).toBe(pair[0]);
    win(keep);
    expect([
      keep.flags.towerRival,
      keep.flags.blue,
      keep.flags.blueRoute22,
      keep.flags.towerSpirit,
    ]).toEqual([true, lab, r22, false]);
    expect(keep.badges).toEqual([]);
    expect(interact(keep, towerRival).started).toBeUndefined();
  }
  const lose = fresh();
  lose.party = [createMonster('Rattata', 2)];
  lose.party[0].hp = 1;
  interact(lose, towerRival);
  for (let n = 0; n < 12 && lose.battle; n++) hit(lose);
  expect(lose.flags.towerRival).toBe(false);
  expect(interact(lose, towerRival).started).toBe(true);
});
test('5F heals on entry edges only; restores the entire party incl. faint/status/PP, never touches storage, cash, receipts or the blackout anchor', () => {
  const s = scene();
  s.enter(5);
  let g = s.g;
  g.party.push(createMonster('Pikachu', 25));
  g.party[0].hp = 0;
  g.party[1].hp = 2;
  g.party[1].status = 'sleep';
  g.party[1].sleepTurns = 2;
  g.party.forEach((m) => (m.moves[0].pp = 0));
  g.box = [createMonster('Mewtwo', 45)];
  g.box[0].hp = 5;
  const safe = clone({
    box: g.box,
    money: g.money,
    bag: g.bag,
    lastCenter: g.lastCenter,
    flags: g.flags,
  });
  expect(s.l.step({ x: 1.23, z: 0.35 }, { x: 1.03, z: 0.35 }, room(5))).toBe(true);
  expect(s.msg.speaker).toBe('Purified zone');
  expect(
    g.party.every(
      (m) =>
        m.hp === m.maxHp && !m.status && !m.sleepTurns && m.moves.every((v) => v.pp === v.maxPp),
    ),
  ).toBe(true);
  expect({
    box: g.box,
    money: g.money,
    bag: g.bag,
    lastCenter: g.lastCenter,
    flags: g.flags,
  }).toEqual(safe);
  expect(s.writes).toBe(1);
  expect(s.receipts).toBe(0);
  g.party[0].hp = 3;
  expect(s.l.step({ x: 0.9, z: 0.35 }, { x: 0.8, z: 0.35 }, room(5))).toBe(false);
  expect(g.party[0].hp).toBe(3);
  const resumed = scene(reload(g));
  resumed.enter(5);
  expect(resumed.l.step({ x: 0.8, z: 0.35 }, { x: 0.7, z: 0.35 }, room(5))).toBe(false);
  expect(resumed.g.party[0].hp).toBe(3);
  expect(resumed.l.step({ x: 1.3, z: 0.2 }, { x: 1.04, z: 0.2 }, room(5))).toBe(true);
  expect(towerWalkEvent(g, 7, { x: 1.3, z: 0.35 }, { x: 1, z: 0.35 }, {})).toBeNull();
});
test('Channeler sight is local, has a direction/range and stops at physical obstacles; the ward is neutral', () => {
  const g = fresh(),
    c = room(3).cast.find((x) => x.id === 'tower:hope');
  const a = { x: c.x - 2.23, z: c.z },
    b = { x: c.x - 1.92, z: c.z };
  expect(towerWalkEvent(g, 3, a, b, { cast: [c] }).id).toBe(c.id);
  expect(
    towerWalkEvent(g, 3, a, b, { cast: [c], solids: [{ x: c.x - 0.9, z: c.z, w: 0.4, d: 0.6 }] }),
  ).toBeNull();
  g.beaten.push(c.id);
  expect(towerWalkEvent(g, 3, a, b, { cast: [c] })).toBeNull();
  const d = scene();
  d.enter(5, { x: 0, z: 0.35 });
  d.l.act('company', { team: [['Gastly', 22]] });
  expect(d.g.battle).toBeNull();
  expect(d.msg.speaker).toBe('Purified zone');
});
test('6F identifies an uncapturable Marowak only with the Scope; 7F approach, battle, summit talk, home talk are four separate actions', () => {
  const s = scene(),
    g = s.g,
    upper = { action: 'floor', floor: 7 };
  s.enter(6);
  const enter = () => s.l.step({ x: 0, z: 3.2 }, { x: 0, z: 3.34 }, room(6));
  expect(enter()).toBe(true);
  expect(g.battle).toBeNull();
  expect(g.dex.seen.includes('Marowak')).toBe(false);
  expect(s.l.act('spot', upper)).toBe(true);
  s.f.silphScope = true;
  enter();
  expect(g.battle.enemy).toMatchObject({ species: 'Marowak', level: 30 });
  expect(battleAction(g, { type: 'ball' }, () => 0).outcome).not.toBe('caught');
  battleAction(g, { type: 'run' });
  expect(g.flags.towerSpirit).toBe(false);
  expect(s.l.act('spot', upper)).toBe(true);
  win(g);
  expect(s.l.act('spot', upper)).toBe(false);
  expect(g.flags.flute).toBe(false);
  s.enter(7);
  s.l.step({ x: 0, z: 2 }, { x: 0, z: 1.55 }, room(7));
  expect([g.battle.enemy, ...g.battle.remaining].map((m) => m.species)).toEqual([
    'Meowth',
    'Arbok',
    'Weezing',
  ]);
  win(g);
  expect(g.flags.fujiHome || g.flags.flute).toBe(false);
  expect(s.l.step({ x: 0, z: 2 }, { x: 0, z: 1.55 }, room(7))).toBe(false);
  s.l.act('company', { role: 'fuji' });
  expect(s.msg.speaker).toBe(N.personName('Mr. Fuji'));
  expect(s.trips).toBe(0);
  s.l.finishEscort();
  s.l.finishEscort();
  expect(s.trips).toBe(1);
  expect(s.at[0]).toBe('lavender-home');
  expect(g.flags.fujiHome).toBe(true);
  expect(g.flags.flute).toBe(false);
  s.l.act('company', { role: 'fuji' });
  s.l.act('company', { role: 'fuji' });
  expect(s.receipts).toBe(1);
  expect(g.flags.flute).toBe(true);
});
for (const [id, ex] of Object.entries(old.examples))
  test(
    'exact 03 staged packet: ' +
      id +
      ' preserves live state while moving to a safe contemporary floor',
    () => {
      const raw = JSON.parse(ex.game),
        g = deserialize(ex.game);
      readLavenderLegacy(g, ex.field);
      const described = towerLocation(ex, g),
        n = described.floor,
        expectFloor =
          id === 'hall'
            ? 7
            : id === 'ghost'
              ? 6
              : id.startsWith('rockets')
                ? 7
                : towerTrainers.find((t) => t.id === id).floor;
      expect(n).toBe(expectFloor);
      const d = scene(g, fieldBook(ex.field)),
        r = { ...room(n), cast: room(n).cast.filter(d.addresses[0].present) };
      const pos = towerStand(r, n, described.roomPos);
      expect(roomFree(r, pos.x, pos.z)).toBe(true);
      expect(g.flags.towerRival).toBe(false);
      const again = towerLocation(
        { ...ex, floor: n, roomPos: pos, towerLayout: TOWER_LAYOUT },
        reload(g),
      );
      expect(again).toEqual({ floor: n, roomPos: pos });
      expect(g.flags.flute).toBe(raw.flags.flute);
      expect(g.flags.snorlax).toBe(raw.flags.snorlax);
      expect(g.flags.snorlax12).toBe(raw.flags.snorlax12);
      expect(g.money).toBe(raw.money);
      expect(g.bag).toEqual(raw.bag);
      if (raw.battle) {
        expect(g.battle).toEqual(withNeutralStates(raw.battle));
        expect(g.party).toEqual(withCurrentMoves(raw.party));
        expect(g.flags.hideoutBoss).toBe(raw.flags.hideoutBoss);
      } else {
        expect(g.party).toEqual(withCurrentMoves(raw.party));
        expect(g.box).toEqual(withCurrentMoves(raw.box));
        expect(g.badges).toEqual(raw.badges);
        expect(d.f.induction.team).toHaveLength(6);
        expect(d.f.induction).toEqual(ex.field.induction);
      }
    },
  );
test('unknown legacy progress does not grant wins: old 2→3, 3→6, early summit → gate; bad coordinates, non-Tower, later version handled explicitly', () => {
  const g = fresh(),
    flags = clone(g.flags);
  for (const [oldN, next] of [
    [1, 1],
    [2, 3],
    [3, 6],
    [4, 6],
    [0, 1],
  ]) {
    const p = towerLocation({ room: 'tower', floor: oldN, roomPos: { x: 200, z: -50 } }, g);
    expect(p.floor).toBe(next);
    const r = room(next),
      pos = towerStand(r, next, p.roomPos);
    expect(roomFree(r, pos.x, pos.z)).toBe(true);
  }
  expect(towerLocation({ room: 'game-corner', floor: 4 }, g)).toBeNull();
  expect(g.flags).toEqual(flags);
  expect(homeGift(g).ok).toBeUndefined();
  g.flags.flute = true;
  expect(towerLocation({ room: 'tower', floor: 4 }, g).floor).toBe(6);
  g.flags.towerSpirit = true;
  expect(towerLocation({ room: 'tower', floor: 4 }, g).floor).toBe(7);
  for (let n = 1; n <= 7; n++) {
    const r = room(n),
      solid = r.solids[0];
    const p = towerStand(r, n, { x: solid.x, z: solid.z });
    expect(roomFree(r, p.x, p.z)).toBe(true);
  }
  expect(
    fromNewerEdition(JSON.stringify({ room: 'tower', towerLayout: 8, game: serialize(g) }), VERSION),
  ).toBe(true);
  expect(
    fromNewerEdition(
      JSON.stringify({ room: 'game-corner', towerLayout: 8, game: serialize(g) }),
      VERSION,
    ),
  ).toBe(false);
});
test('west 2F exit cannot skip an unplayed rival, but retreat downstairs is free and no later floor implies a win', () => {
  const s = scene();
  s.enter(2);
  expect(s.l.act('spot', { action: 'floor', floor: 1 })).toBe(false);
  expect(s.l.act('spot', { action: 'floor', floor: 3 })).toBe(true);
  expect(s.g.battle.opponentId).toBe('blue-tower');
  win(s.g);
  expect(s.l.act('spot', { action: 'floor', floor: 3 })).toBe(false);
  const oldSave = fresh();
  oldSave.flags.towerSpirit = true;
  const n = towerLocation({ room: 'tower', floor: 4 }, oldSave).floor;
  expect(n).toBe(7);
  expect(oldSave.flags.towerRival).toBe(false);
});
test('summit loss gives no Fuji or Flute; resuming a historical Channeler keeps their old prize', () => {
  const s = scene();
  s.g.flags.towerSpirit = true;
  s.g.party = [createMonster('Rattata', 2)];
  s.g.party[0].hp = 1;
  s.enter(7);
  s.l.step({ x: 0, z: 2 }, { x: 0, z: 1.4 }, room(7));
  let r;
  for (let i = 0; i < 12 && s.g.battle; i++) r = hit(s.g);
  expect(r.outcome).toBe('blackout');
  expect(s.g.flags.towerRockets || s.g.flags.fujiHome || s.g.flags.flute).toBe(false);
  const h = deserialize(old.examples['tower:carly'].game),
    wallet = h.money;
  win(h);
  expect(h.money - wallet).toBe(360);
  expect(h.beaten).toContain('tower:carly');
});
test('legacy compatibility admits only exact known squad tails, not a forged enemy or shifted level', () => {
  const ex = old.examples.rocketsMid,
    raw = JSON.parse(ex.game);
  expect(deserialize(ex.game).battle.enemy.species).toBe('Meowth');
  raw.battle.enemy.level = 26;
  expect(deserialize(JSON.stringify(raw)).battle).toBeNull();
  const other = JSON.parse(old.examples['tower:carly'].game);
  other.battle.remaining[0].species = 'Mewtwo';
  expect(deserialize(JSON.stringify(other)).battle).toBeNull();
});
