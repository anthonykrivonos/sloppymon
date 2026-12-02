import { test, expect } from 'bun:test';
import { Vector3 } from 'three';
import {
  plans,
  CELL,
  SPIN_LAYOUT,
  DIR,
  center,
  cellAt,
  tile,
  isArrow,
  b1Walk,
  B1_GATE_X,
  landing,
  traceRide,
  planFor,
} from '../src/spinners/board.js';
import { blockedRideAction, createSpinner, manualSpinnerStep } from '../src/spinners/motion.js';
import { ruleJourney } from '../tools/spinner-rule-journey.js';
import {
  futureSpinner,
  usesSpinnerLayout,
  spinnerStand,
  spinnerEnvelope,
} from '../src/spinners/save.js';
import { spinnerView } from '../src/spinners/view.js';
import { plate } from '../src/interiors/spinner-floor.js';
import { roomFree, roomSpeechClear } from '../src/roomwalk.js';
import { interiorFor, floorsOf } from '../src/interiors.js';
import { buildings } from '../src/atlas.js';
import { createGame, deserialize, serialize, interact } from '../src/core/game.js';
import { keyItems } from '../src/ui/roster.js';
import { fieldBook } from '../src/fieldbook.js';
import { bindHideout } from '../src/hideout.js';
import { fromNewerEdition, journeyStore, JOURNEY, PREVIOUS } from '../src/journey-store.js';
import { auditSpinners, projection, sampleRides } from '../tools/spinner-audit.js';
import old from './fixtures/spinner-celadon03.json';
const b = buildings.find((b) => b.id === 'game-corner'),
  room = (n) => interiorFor(b, n),
  pos = (c, r) => center(c, r),
  free = (n) => (x, z) => roomFree(room(n), x, z);
const close = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 1e-6;
function enter(n, at, side, offset = 0) {
  const board = plans[n],
    drive = createSpinner(),
    [x, z] = side,
    q = center(...at),
    p = { x: q.x + x * CELL * 0.46 - z * offset, z: q.z + z * CELL * 0.46 + x * offset },
    start = { x: q.x + x * CELL * 0.54 - z * offset, z: q.z + z * CELL * 0.54 + x * offset },
    face = 0.673;
  expect(free(n)(p.x, p.z)).toBe(true);
  expect(free(n)(start.x, start.z)).toBe(true);
  expect(drive.enter(board, start, p, face)).toBe(true);
  return { drive, p, start, face, board, n };
}
function run(sample, { dt = 1 / 60, reduced = false, ix = 0, iz = 0 } = {}) {
  const { drive, p, n } = sample,
    steps = [],
    can = free(n);
  let elapsed = 0,
    scans = 0;
  while (drive.active && steps.length < 1500) {
    const prev = { ...p },
      r = drive.advance(
        p,
        dt,
        (x, z) => {
          scans++;
          return can(x, z);
        },
        reduced,
        ix,
        iz,
      );
    elapsed += dt;
    if (Math.hypot(prev.x - p.x, prev.z - p.z) > Math.min(dt, 0.075) * 3.65 + 1e-7)
      throw Error('Warp / frame jump');
    if (!can(p.x, p.z)) throw Error('Entered solid');
    steps.push({ p: { ...p }, face: r.face, done: r.done });
  }
  expect(drive.active).toBe(false);
  expect(drive.inspect().last.blocked).toBe(false);
  return { steps, scans, elapsed };
}
test('only B2F / B3F spin; adjacent-room links have free landings and original Lift Key/Scope spots remain in the two B4 wings', () => {
  expect(Array.from({ length: 7 }, (_, i) => !!room(i + 1).spinner)).toEqual([
    false,
    false,
    true,
    true,
    false,
    false,
    false,
  ]);
  expect(planFor('tower', 3)).toBe(null);
  expect(floorsOf(b)).toBe(7);
  for (let n = 1; n <= 7; n++)
    for (const s of room(n).spots.filter((s) => s.action === 'floor'))
      expect(roomFree(room(s.floor), s.arrive.x, s.arrive.z), `${n}→${s.floor}`).toBe(true);
  expect(
    room(3)
      .spots.filter((s) => s.action === 'floor')
      .map((s) => s.floor),
  ).toEqual([2, 4, 7, 2]);
  expect(
    room(4)
      .spots.filter((s) => s.action === 'floor')
      .map((s) => s.floor),
  ).toEqual([3, 5]);
  expect(
    room(7)
      .spots.filter((s) => s.action === 'floor')
      .map((s) => s.floor),
  ).toEqual([2, 3, 6]);
  expect(room(5).spots.filter((s) => s.action === 'hideout-key')).toHaveLength(1);
  expect(room(6).spots.filter((s) => s.action === 'hideout-scope')).toHaveLength(1);
  for (let n of [2, 3, 4])
    expect(room(n).spots.some((s) => /hideout-(key|scope)/.test(s.action))).toBe(false);
});
test('physical graph including diagonal walks: all brake choices and ports reachable, no rested sample stranded, meaningful compulsory rides', () => {
  const [a, b] = auditSpinners();
  for (const r of [a, b]) {
    expect(r.unsafeReachablePoints).toBe(0);
    expect(r.allRestPointsWithReturn).toBe(r.allRestPoints);
    expect(r.brakes.every((x) => Number.isFinite(x.minRidesFromEntrance))).toBe(true);
    expect(r.reachableRestPoints).toBeGreaterThan(350);
  }
  expect(a.minRidesToActivate['Down to B3F']).toBe(0);
  expect(a.minRidesToActivate['Enter the lift']).toBe(3);
  expect(a.minRidesToActivate['Up to B1F west landing']).toBe(3);
  expect(b.minRidesToActivate['Down to B4F storeroom']).toBe(3);
  expect(a.brakes).toHaveLength(6);
  expect(b.brakes).toHaveLength(5);
  expect(a.routes).toHaveLength(16);
  expect(b.routes).toHaveLength(18);
});
test('B1 return is a walk-through one-way gate; the old main aisle cannot reach a lift or west stair through it or its rails', () => {
  const r = room(2),
    x = B1_GATE_X,
    z = 2.86;
  for (let z = -4.8; z <= 5.28; z += 0.11)
    expect(b1Walk({ x: x + 0.04, z }, { x: x - 0.04, z })).toBe(false);
  for (let v = -3.65; v <= -1.8; v += 0.05) {
    expect(roomFree(r, v, z)).toBe(true);
    expect(b1Walk({ x: v, z }, { x: v + 0.05, z })).toBe(true);
  }
  const lift = r.spots.find((s) => s.prompt === 'Enter the lift'),
    stair = r.spots.find((s) => s.prompt === 'Down to B2F lift bank');
  let across = 0;
  for (let xx = x; xx < 6.51; xx += 0.07)
    for (let zz = -4.8; zz < 5.29; zz += 0.08)
      if (roomFree(r, xx, zz))
        for (let s of [lift, stair])
          if (Math.hypot(xx - s.x, zz - s.z) < s.reach && roomSpeechClear(r, { x: xx, z: zz }, s))
            across++;
  expect(across).toBe(0);
  expect(roomFree(r, x, 1)).toBe(false);
});
test('independent decision table: correct, return and optional alcove branches route to their own ends', () => {
  for (const [n, from, to] of [
    [3, [8, 2], [2, 2]],
    [3, [8, 3], [4, 3]],
    [3, [3, 4], [9, 3]],
    [3, [2, 5], [5, 7]],
    [3, [4, 8], [2, 9]],
    [3, [5, 8], [9, 9]],
    [3, [9, 7], [5, 7]],
    [3, [5, 6], [9, 3]],
    [4, [10, 3], [9, 2]],
    [4, [8, 2], [4, 4]],
    [4, [3, 4], [2, 2]],
    [4, [3, 2], [4, 4]],
    [4, [4, 5], [8, 7]],
    [4, [9, 7], [9, 2]],
    [4, [8, 8], [4, 9]],
    [4, [4, 8], [8, 7]],
  ]) {
    const r = traceRide(plans[n], ...from);
    expect(r.at(-1)).toEqual(to);
    for (let i = 1; i < r.length; i++)
      expect(Math.abs(r[i][0] - r[i - 1][0]) + Math.abs(r[i][1] - r[i - 1][1])).toBe(1);
  }
  expect(() => traceRide({ floor: 3, rows: ['####', '#EW#', '####'] }, 1, 1)).toThrow(/cycle/);
  expect(() => traceRide({ floor: 3, rows: ['###', '#E#', '###'] }, 1, 1)).toThrow(/bulkhead/);
});
test('continuous turns, timing and input release agree at multiple frame rates; reduced motion translates without rotating', () => {
  const expected = center(9, 2),
    dur = [];
  let ref;
  for (const fps of [24, 30, 60, 120])
    for (const reduced of [true, false]) {
      const s = enter(4, [9, 7], [-1, 0], 0.075);
      const { steps, elapsed, scans } = run(s, { dt: 1 / fps, reduced });
      expect(close(s.p, expected)).toBe(true);
      expect(steps.length).toBeGreaterThan(55);
      expect(scans).toBeGreaterThan(125);
      expect(
        steps.some((f) => Math.abs(f.p.x - 4.4) < 0.001 && f.p.z > -0.95 && f.p.z < 1.75),
      ).toBe(true);
      expect(
        reduced
          ? steps.every((f) => f.face === s.face)
          : steps.some((f) => Math.abs(f.face - s.face) > 1),
      ).toBe(true);
      expect(s.drive.mayWalk(1, 0)).toBe(true);
      dur.push(elapsed);
      const { distance } = s.drive.inspect().last;
      ref ??= distance;
      expect(distance).toBeCloseTo(ref, 8);
    }
  expect(Math.max(...dur) - Math.min(...dur)).toBeLessThan(1 / 24 + 0.001);
});
test('changing motion preference during a ride freezes the current pose without snapping or changing its stop', () => {
  const s = enter(4, [10, 3], [0, -1]);
  let m;
  for (let i = 0; i < 23; i++) m = s.drive.advance(s.p, 1 / 60, free(4), false);
  const face = m.face,
    start = { ...s.p };
  for (let i = 0; i < 25; i++) expect(s.drive.advance(s.p, 1 / 60, free(4), true).face).toBe(face);
  expect(close(s.p, start)).toBe(false);
  expect(s.drive.advance(s.p, 1 / 60, free(4), false).face).not.toBe(face);
  run(s, { dt: 1 / 60 });
  expect(s.p).toEqual(center(9, 2));
});
test('every off-center free approach and axis order survives the complete physical lane without clipping, loops or premature release', () => {
  let count = 0;
  for (const n of [3, 4]) {
    const b = plans[n],
      can = free(n);
    for (let r = 0; r < 11; r++)
      for (let c = 0; c < 13; c++)
        if (isArrow(tile(b, c, r)))
          for (const [x, z] of Object.values(DIR)) {
            const prevT = tile(b, c + x, r + z);
            if (prevT === '#' || isArrow(prevT)) continue;
            const q = center(c, r);
            for (const off of [-0.44, -0.22, 0, 0.22, 0.44]) {
              const p = { x: q.x + x * 0.59 - z * off, z: q.z + z * 0.59 + x * off };
              if (!can(p.x, p.z) || !can(p.x - x * 0.17, p.z - z * 0.17)) continue;
              const drive = createSpinner();
              expect(manualSpinnerStep(b, drive, p, -x * 0.17, -z * 0.17, can, 0)).toBe(true);
              const start = drive.checkpoint(p);
              expect(!isArrow(tile(b, ...cellAt(start)))).toBe(true);
              const original = { ...p };
              manualSpinnerStep(b, drive, p, 0.29, -0.29, can, 0);
              expect(p).toEqual(original);
              let ticks = 0;
              while (drive.active && ticks++ < 550) drive.advance(p, 1 / 30, can, true, 0, 0);
              if (drive.active || drive.inspect().last.blocked || tile(b, ...cellAt(p)) !== 'o')
                throw Error('Invalid physical path ' + [n, c, r, x, z, off]);
              count++;
            }
          }
  }
  expect(count).toBeGreaterThan(160);
});
test('brake cannot repeat from standing, held input does not leak, intent change or neutral releases, and a deliberate walk-off can re-enter', () => {
  const s = enter(3, [9, 4], [0, -1]);
  run(s, { ix: 0, iz: 0.9 });
  expect(s.drive.mayWalk(0, 0.72)).toBe(false);
  expect(s.drive.mayWalk(0, 0)).toBe(true);
  expect(s.drive.mayWalk(0, 0.9)).toBe(true);
  const before = { ...s.p };
  for (let i = 0; i < 500; i++)
    expect(s.drive.advance(s.p, 1 / 60, free(3), true, 0, 1)).toBeNull();
  expect(s.p).toEqual(before);
  expect(s.drive.inspect().rides).toBe(1);
  for (let i = 0; i < 10 && !s.drive.active; i++)
    manualSpinnerStep(plans[3], s.drive, s.p, 0, 0.13, free(3), s.face);
  expect(s.drive.active).toBe(true);
  run(s, { ix: 0, iz: 1 });
  expect(s.drive.mayWalk(0, 1)).toBe(false);
  expect(s.drive.mayWalk(-0.9, 0)).toBe(true);
  expect(s.drive.inspect().rides).toBe(2);
});
test('pauses, a long frame, opposing input or an unexpected physical obstruction cannot warp, wedge or overwrite the pre-launch checkpoint', () => {
  const s = enter(4, [8, 2], [1, 0]);
  const prev = { ...s.p };
  for (const bad of [0, -1, NaN, Infinity]) {
    s.drive.advance(s.p, bad, free(4), false);
    expect(s.p).toEqual(prev);
  }
  expect(s.drive.mayWalk(0, -1)).toBe(false);
  s.drive.advance(s.p, 100, free(4), false);
  expect(Math.hypot(s.p.x - prev.x, s.p.z - prev.z)).toBeLessThan(0.276);
  const last = { ...s.p };
  const r = s.drive.advance(s.p, 1 / 30, () => false, true, 1, 0);
  expect(r).toMatchObject({ done: true, blocked: true });
  expect(s.drive.active).toBe(false);
  expect(s.p).toEqual(last);
  expect(s.drive.checkpoint(s.p)).toEqual(s.start);
  expect(s.drive.mayWalk(0, -1)).toBe(true);
  s.drive.reset();
  expect(s.drive.inspect().heldAtBrake).toBe(false);
});
test('autosave and manual/paused checkpoint, repeated Continue, and eventual stop save use safe coordinates with unchanged game/field data', () => {
  const original = old.examples['B3-before-key'];
  const g = deserialize(original.game),
    f = fieldBook(original.field),
    s = enter(4, [8, 2], [1, 0], 0.025);
  const map = new Map(),
    store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  const db = journeyStore(
    () => store,
    JSON.parse,
    (raw) => fromNewerEdition(raw, 1),
  );
  db.inspect();
  let sawStop = false;
  for (let i = 0; s.drive.active && i < 300; i++) {
    const enc = spinnerEnvelope('game-corner', 4, s.p, s.face + i * 0.01, s.drive);
    expect(enc).toMatchObject({
      roomPos: s.start,
      facing: s.face,
      spinnerLayout: 1,
      spinnerRetry: true,
    });
    const p = { ...original, game: serialize(g), field: f, ...enc };
    expect(db.write(p, false, i % 3 === 0)).toBe('saved');
    const loaded = db.inspect().value;
    const q = spinnerStand(
      loaded.room,
      loaded.floor,
      room(4),
      loaded.roomPos,
      loaded.spinnerLayout,
      g.flags,
      f,
    );
    expect(q).toEqual(s.start);
    expect(createSpinner().active).toBe(false);
    const moved = s.drive.advance(s.p, 1 / 48, free(4), true);
    sawStop ||= moved.done;
  }
  expect(sawStop).toBe(true);
  const final = {
    ...original,
    game: serialize(g),
    field: f,
    ...spinnerEnvelope('game-corner', 4, s.p, s.face, s.drive),
  };
  expect(final.spinnerRetry).toBeUndefined();
  expect(final.roomPos).toEqual(center(4, 4));
  db.write(final);
  expect(JSON.parse(store.getItem(JOURNEY)).roomPos).toEqual(center(4, 4));
  expect(JSON.parse(store.getItem(PREVIOUS)).roomPos).toEqual(s.start);
  expect(spinnerStand('game-corner', 4, room(4), final.roomPos, 1, g.flags, f)).toEqual(
    final.roomPos,
  );
  expect(!!(g.flags.liftKey || g.flags.hideoutBoss || f.silphScope)).toBe(false);
  expect(g.bag).toEqual(JSON.parse(original.game).bag);
  expect(g.money).toBe(JSON.parse(original.game).money);
});
for (const [name, p] of Object.entries(old.examples))
  test(
    '03 envelope: ' + name + ' retains site, item, team and battle state without a guessed ride',
    () => {
      const raw = JSON.parse(p.game),
        g = deserialize(p.game),
        f = fieldBook(p.field),
        bld = { ...b };
      bindHideout({ building: bld, game: () => g, field: () => f, where: () => [bld.id, p.floor] });
      const all = room(p.floor),
        r = bld.roomView({ ...all, cast: all.cast.filter(bld.present) }, p.floor);
      if (name.startsWith('B4-office-')) {
        expect(r.cast.some((c) => c.role === 'giovanni')).toBe(false);
        expect(r.spots.some((s) => s.action === 'hideout-scope')).toBe(!f.silphScope);
      }
      if (name.startsWith('B4-west-'))
        expect(r.spots.some((s) => s.action === 'hideout-key')).toBe(!g.flags.liftKey);
      expect(g.battle).toEqual(raw.battle);
      expect(g.party).toEqual(raw.party);
      expect(g.money).toEqual(raw.money);
      expect(g.bag).toEqual(raw.bag);
      for (const k in raw.flags) expect(g.flags[k]).toBe(raw.flags[k]);
      expect(f.silphScope === true).toBe(p.field.silphScope === true);
      const mapped = spinnerStand(p.room, p.floor, r, p.roomPos, p.spinnerLayout, g.flags, f);
      if (usesSpinnerLayout(p.room, p.floor)) {
        expect(roomFree(r, mapped.x, mapped.z)).toBe(true);
        if (p.floor > 2) {
          expect(tile(plans[p.floor], ...cellAt(mapped))).not.toBe('#');
          expect(isArrow(tile(plans[p.floor], ...cellAt(mapped)))).toBe(false);
        }
        expect(spinnerStand(p.room, p.floor, r, mapped, SPIN_LAYOUT, g.flags, f)).toEqual(mapped);
        if (name === 'B3-after-key') expect(mapped).toEqual(landing(4, 'key'));
        if (name === 'B3-before-key') expect(mapped).toEqual(landing(4, 'entry'));
        if (name === 'B2-old-lift') expect(mapped).toEqual(landing(3, 'lift'));
      } else {
        expect(mapped).toBeNull();
        expect(roomFree(r, p.roomPos.x, p.roomPos.z)).toBe(true);
        expect(spinnerEnvelope(p.room, p.floor, p.roomPos, p.facing, createSpinner())).toEqual({});
      }
      if (g.battle)
        expect(g.battle).toMatchObject({
          opponentId: 'hideout-giovanni',
          enemy: { species: 'Rhyhorn' },
          defeated: 1,
        });
    },
  );
test('cab Leave returns to a real B2 landing with or without its key; no spinner reward, gate or ghost flags synthesized', () => {
  for (const p of [old.examples['cab-before-key'], old.examples['cab-after-key']]) {
    const g = deserialize(p.game),
      f = fieldBook(p.field);
    let dest, text;
    const h = bindHideout({
      building: { ...b },
      game: () => g,
      field: () => f,
      where: () => [b.id, 7],
      floorTo: (s) => (dest = s),
      dialog: (s, t) => (text = t),
    });
    const before = serialize(g);
    if (!g.flags.liftKey) {
      expect(h.act('spot', { action: 'floor', floor: 6 })).toBe(true);
      expect(text).toContain('Lift Key');
    }
    h.act('spot', { action: 'lift-back' });
    expect(dest).toMatchObject({ floor: 3, arrive: landing(3, 'lift') });
    expect(roomFree(room(3), dest.arrive.x, dest.arrive.z)).toBe(true);
    expect(serialize(g)).toBe(before);
    expect(!f.silphScope).toBe(true);
  }
});
test('pause and save stay usable; end-of-ride releases every field command; rejected storage and two-tab conflict do not replace either checkpoint', () => {
  for (const a of ['travel', 'photo', 'play-flute', 'interact']) {
    expect(blockedRideAction(true, a, false)).toBe(true);
    expect(blockedRideAction(false, a, false)).toBe(false);
  }
  for (const a of ['close', 'save', 'settings', 'joystick', 'reduced'])
    expect(blockedRideAction(true, a, false)).toBe(false);
  expect(blockedRideAction(true, 'interact', true)).toBe(false);
  let deny = false;
  const memory = new Map(),
    slot = {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => {
        if (deny) throw new Error('quota fixture');
        memory.set(k, v);
      },
    };
  const db = journeyStore(() => slot, JSON.parse),
    rival = journeyStore(() => slot, JSON.parse);
  db.inspect();
  const orig = old.examples['B3-before-key'];
  db.write(orig, true);
  rival.inspect();
  const s = enter(4, [8, 2], [1, 0]);
  s.drive.advance(s.p, 1 / 30, free(4), false);
  const partial = { ...orig, ...spinnerEnvelope('game-corner', 4, s.p, s.face, s.drive) };
  const before = [...memory.entries()];
  deny = true;
  expect(db.write(partial)).toBe('unavailable');
  expect([...memory.entries()]).toEqual(before);
  deny = false;
  rival.write({ ...orig, playTime: 2999 });
  const newer = [...memory.entries()];
  expect(db.write(partial)).toBe('conflict');
  expect([...memory.entries()]).toEqual(newer);
});
test('integrated rule walk earns the real Key and Scope in order in both motion modes; no spinner flag substitutes for a fight', async () => {
  const runs = await Promise.all([ruleJourney(true), ruleJourney(false)]);
  for (const r of runs) {
    expect(r.rides).toBe(16);
    expect(r.checkpoints.map((s) => [s.key, s.scope])).toEqual([
      [false, false],
      [false, false],
      [true, false],
      [true, false],
      [true, true],
    ]);
    expect(r.scopeIdentifies).toBe('Marowak');
    expect(r.checkpoints.every((s) => !s.ghost && !s.flute)).toBe(true);
  }
  expect(runs[0].walkedAndCarriedM).toBe(runs[1].walkedAndCarriedM);
});
test('malformed and future puzzle coordinates are not accepted behind the maze; non-spinner addresses (including all Tower floors) are untouched', () => {
  for (const n of [3, 4])
    for (const point of [center(8, 2), center(0, 0), { x: NaN, z: 0 }, { x: 1e6, z: 2 }, null])
      expect(spinnerStand('game-corner', n, room(n), point, 1)).toEqual(landing(n, 'entry'));
  const p = { room: 'game-corner', floor: 3, spinnerLayout: 9, game: serialize(createGame()) };
  expect(futureSpinner(p)).toBe(true);
  expect(fromNewerEdition(JSON.stringify(p), 1)).toBe(true);
  for (const id of ['tower', 'lavender-home', 'gym-viridian'])
    for (let i = 1; i <= 7; i++) {
      expect(planFor(id, i)).toBeNull();
      expect(spinnerEnvelope(id, i, {}, 0, createSpinner())).toEqual({});
      expect(spinnerStand(id, i, {}, null, 9)).toBeNull();
      expect(futureSpinner({ ...p, room: id, floor: i })).toBe(false);
    }
});
test('arrow geometry actually points N/E/S/W; stop is a different shape; fixed-bearing phone projection holds steady in both motion modes', () => {
  for (const [d, [dx, dz]] of Object.entries(DIR)) {
    const faces = [],
      rects = [],
      capture = {
        slab() {},
        rect(...args) {
          rects.push(args);
        },
        floor(col, pts) {
          faces.push(pts);
        },
      };
    plate(capture, 0, 0, d, 3);
    expect(faces).toHaveLength(2);
    expect(faces[0][0][0] * dx + faces[0][0][1] * dz).toBeGreaterThan(0.39);
    expect(faces[1].every(([x, z]) => x * dx + z * dz < -0.26)).toBe(true);
  }
  const faces = [],
    rects = [],
    fake = {
      slab() {},
      rect(...a) {
        rects.push(a);
      },
      floor(c, p) {
        faces.push(p);
      },
    };
  plate(fake, 0, 0, 'o', 4);
  expect(faces.length).toBe(2);
  expect(rects.length).toBe(3);
  expect(faces[0].length).toBeGreaterThanOrEqual(8);
  for (const n of [3, 4]) {
    const p = projection(n);
    expect(p.allFourGlyphEnvelopeCornersInFrame).toBe(true);
    expect(p.minEnvelopeWidthCSSpx).toBeGreaterThan(45);
    expect(p.minEnvelopeHeightCSSpx).toBeGreaterThan(40);
  }
  const a = new Vector3(),
    e = new Vector3(),
    f = spinnerView(e, a, 0, 0),
    u = e.clone().sub(a);
  spinnerView(e, a, 2, 3);
  expect(f).toBe(47);
  expect(e.clone().sub(a).distanceTo(u)).toBeLessThan(1e-8);
});
