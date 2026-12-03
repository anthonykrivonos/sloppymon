import { expect, test } from 'bun:test';
import {
  createGame,
  createMonster,
  joinParty,
  interact,
  encounter,
  battleAction,
  serialize,
  deserialize,
  SPECIES,
} from '../src/core/game.js';
import { grantXp } from '../src/core/state.js';
import { evolutionQueue } from '../src/presentation/event-edition.js';
import { evolutionFraming } from '../src/presentation/evolution-plates.js';
import { escapeLid, LID_TIME, releaseFilaments } from '../src/presentation/ball-release.js';
import { beatSeconds, impact } from '../src/turn.js';
import { fitCreature } from '../src/scale.js';
import { makeCreature } from '../src/art/actors.js';
import { measuredPlates, packPlateBook } from '../tools/evolution-measures.js';
import originalPlates from '../src/presentation/plates.generated.json';
import { createEffects } from '../src/render/effects.js';
import { Group, Vector3 } from 'three';

test('one UTF-8 range returns only the right form, including after gender symbols', () => {
  const rows = Object.fromEntries(
      ['Nidoran♀', 'Nidoran♂', 'Metapod'].map((n) => [
        n,
        { box: [0, 1, 1, 1], at: [0, 0.5], webp: 'example' },
      ]),
    ),
    { text, ranges } = packPlateBook(rows),
    bytes = Buffer.from(text);
  for (const n of Object.keys(rows)) {
    const [l, r] = ranges[n];
    expect(JSON.parse(bytes.subarray(l, r + 1))).toEqual(JSON.parse(text)[n]);
    expect(JSON.parse(text)[n].name).toBe(n);
  }
});
import { strike } from './fixtures/pilot.js';
function ready() {
  const s = createGame();
  interact(s, 'mart');
  interact(s, 'oak');
  for (const [name, lv] of [
    ['Caterpie', 6],
    ['Metapod', 9],
  ]) {
    const mon = createMonster(name, lv);
    mon.xp = mon.xpNext - 1;
    joinParty(s, mon);
  }
  encounter(s, 'route1', () => 0.4, 'Pidgey');
  s.battle.enemy.hp = 1;
  return s;
}
test('each real XP transition returns its exact slot and level, without changing the saved or reloaded rules', () => {
  const s = ready(),
    bout = s.battle,
    q = evolutionQueue(),
    old = s.money;
  const turn = battleAction(s, { type: 'move', index: 0 }, () => 0.35),
    saved = serialize(s);
  expect(turn.evolutions).toEqual([
    { slot: 1, from: 'Caterpie', to: 'Metapod', level: 7 },
    { slot: 2, from: 'Metapod', to: 'Butterfree', level: 10 },
  ]);
  expect(turn.outcome).toBe('won');
  expect(s.money - old).toBe(16);
  expect(s.dex.caught.filter((n) => n === 'Metapod')).toHaveLength(1);
  q.record(bout, turn);
  q.record(bout, turn);
  expect(q.take({})).toEqual([]);
  expect(q.take(bout)).toEqual(turn.evolutions);
  q.record(bout, turn);
  expect(q.take(bout)).toEqual([]);
  expect(serialize(s)).toBe(saved);
  expect(saved).not.toContain('evolutions');
  expect(serialize(deserialize(saved))).toBe(saved);
  expect(battleAction(s, { type: 'move', index: 0 }).evolutions).toBeUndefined();
});
test('separate fights, interruptions and re-entrant turns cannot show a stale evolution', () => {
  const q = evolutionQueue(),
    a = {},
    b = {},
    r = { evolutions: ['a'] },
    s = { evolutions: ['b'] };
  q.record(a, r);
  q.clear();
  q.record(a, r);
  expect(q.take(a)).toEqual([]);
  q.record(b, s);
  expect(q.take(a)).toEqual([]);
  expect(q.take(b)).toEqual(['b']);
});
test('ordinary XP, Day Care and the Yellow starter do not fabricate a change; a true chain reports both', () => {
  const s = createGame(),
    events = [],
    onEvolution = (...e) => events.push(e);
  grantXp(s, s.party[0], 500, [], { onEvolution });
  expect(events).toEqual([]);
  const bug = createMonster('Caterpie', 6);
  grantXp(s, bug, 50, [], { evolve: false, onEvolution });
  expect(events).toEqual([]);
  const other = createMonster('Caterpie', 6);
  grantXp(s, other, 180, [], { onEvolution });
  expect(events).toEqual([
    ['Caterpie', 'Metapod', 7],
    ['Metapod', 'Butterfree', 10],
  ]);
});
test('a party growth observed between opponents waits for the real end, not the next send-out', () => {
  const s = ready();
  s.battle = null;
  s.party.reverse();
  interact(s, 'gym-pewter');
  s.battle.enemy.hp = 1;
  // The original's Metapod knows Harden and nothing else: out of PP, it Struggles.
  for (const slot of s.party[0].moves) slot.pp = 0;
  const bout = s.battle,
    q = evolutionQueue(),
    r = battleAction(s, { type: 'move', index: 0 }, () => 0.35);
  q.record(bout, r);
  expect(s.battle).toBe(bout);
  expect(bout.remaining).toHaveLength(0);
  expect(q.take({})).toEqual([]);
  s.battle.enemy.hp = 1;
  const last = strike(s, () => 0.35);
  expect(last.outcome).toBe('won');
  expect(q.take(bout).length).toBeGreaterThan(0);
  expect(s.badges).toEqual(['Boulder Badge']);
});
test('paired exposures use the field fitter, a single lens, identical floor origin and no camera motion', () => {
  const plates = measuredPlates(originalPlates);
  for (const s of Object.values(SPECIES).filter((s) => s.evolution)) {
    const pair = [s.name, s.evolution.species],
      frame = evolutionFraming(pair.map((n) => plates[n]));
    for (const [i, n] of pair.entries()) {
      expect(plates[n].webp.startsWith('UklGR')).toBe(true);
      const fit = fitCreature(makeCreature(n), n, 'field'),
        [x, y, w, h] = frame.rects[i];
      expect(w * frame.metres[0]).toBeCloseTo(originalPlates[n].box[2] * fit.scale, 5);
      expect(h * frame.metres[1]).toBeCloseTo(originalPlates[n].box[3] * fit.scale, 5);
      expect(x).toBeCloseTo(frame.floor[0] + plates[n].box[0] / frame.metres[0], 6);
      expect(y).toBeCloseTo(frame.floor[1] - plates[n].box[1] / frame.metres[1], 6);
      expect([x, y, x + w, y + h].every((v) => v >= 0 && v <= 1)).toBe(true);
    }
  }
});
test('breakout detail attaches to latch at the authoritative escape, ends within the old beat, and never jolts', () => {
  for (const shakes of [0, 1, 2, 3])
    for (const low of [false, true])
      for (const still of [false, true]) {
        const calls = [],
          e = { releaseSprite: (o) => calls.push(o), size: 0.7, B: [2, 2.64, 0], low, still },
          t = impact({ kind: 'ball', shakes, caught: false }) - 0.8;
        releaseFilaments(e, [2, 2.13, 0], t);
        // An old `still` flag is not read: the filaments are drawn, fewer only on a low device.
        expect(calls).toHaveLength(low ? 3 : 7);
        for (const o of calls) {
          expect(o.at[0]).toBeCloseTo(2, 0);
          expect(o.at[1]).toBeCloseTo(2.19, 2);
          expect(o.t).toBeGreaterThanOrEqual(t);
          expect(o.t + o.life + 0.8).toBeLessThan(
            beatSeconds({ kind: 'ball', shakes, caught: false }),
          );
          expect(o.v[1]).toBeGreaterThan(0);
        }
        expect(escapeLid(0)).toBe(0);
        expect(escapeLid(0.16)).toBe(1.28);
        expect(LID_TIME).toBeLessThan(0.6);
      }
});
test('a failed catch always retains the hinged shell past the escape point: no setting or motion flag removes it', () => {
  {
    // The second value is where an old caller passed "reduced". The release plays either way.
    for (const [calm, stays] of [
      [false, true],
      [true, true],
    ]) {
      const group = new Group(),
        fx = createEffects(group);
      fx.update(0, 0, calm);
      fx.play('catch', {
        to: new Vector3(0, 0.4, 0),
        size: 0.7,
        ground: 0,
        duration: 1.7,
        shakes: 0,
        held: false,
      });
      for (let i = 0; i < 67; i++) fx.update(0, 1 / 60, calm);
      expect(group.children.at(-1).visible).toBe(stays);
      expect(fx.shake).toBe(0);
      // Nothing can take the release off the screen early. It ends by itself, inside its beat.
      expect(fx.skipRelease).toBeUndefined();
      for (let i = 0; i < 60; i++) fx.update(0, 1 / 60, calm);
      expect(group.children.at(-1).visible).toBe(false);
      fx.clear();
      expect(fx.busy).toBe(false);
      fx.dispose();
    }
  }
});
