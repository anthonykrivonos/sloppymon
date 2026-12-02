import { test, expect } from 'bun:test';
import * as T from 'three';
import { speciesNames } from '../src/core/content.js';
import { creatureSize } from '../src/scale.js';
import { encounterLayout, shotCorners, duelShot } from '../src/duel-frame.js';
import { BattleView } from '../src/encounter-scene.js';
import { World } from '../src/world.js';
import { ballHand } from '../src/trainer-acting.js';
import { Opening } from '../src/opening.js';
import { dressLab } from '../src/story/pallet-lab.js';
import { roomGuest, storyCard } from '../src/cast/identity.js';
import { partnerMark } from '../src/field-contact.js';
import { stageAt } from '../src/stage.js';
import { buildings } from '../src/atlas.js';
import { interiorFor } from '../src/interiors.js';
const mon = (species) => ({ species, hp: 10 }),
  state = (a, b, reserve = []) => ({
    party: [mon(a), ...reserve.map(mon)],
    battle: { enemy: mon(b), active: 0, remaining: [], trainer: 'Brock' },
  });
const lens = (aspect) => new T.PerspectiveCamera(aspect < 0.88 ? 50 : 39, aspect, 0.08, 170);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function shadowCanvas(fn) {
  const old = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
    }),
  };
  try {
    return fn();
  } finally {
    if (old) globalThis.document = old;
    else delete globalThis.document;
  }
}
test('22,801 ordered pairs: clear stations, trainer setback and full outline inside the frustum', () => {
  let maxX = 0,
    minY = 1,
    maxY = -1,
    clearance = Infinity;
  for (const a of speciesNames)
    for (const b of speciesNames) {
      const A = creatureSize(a),
        B = creatureSize(b),
        plan = encounterLayout(state(a, b));
      clearance = Math.min(
        clearance,
        gap(plan.a, plan.b) - A.front - B.front - 0.57 * Math.max(A.height, B.height),
        gap(plan.red, plan.a) - A.radius,
        gap(plan.trainer, plan.b) - B.radius,
        gap(plan.trainer, plan.a) - A.radius,
        gap(plan.red, plan.b) - B.radius,
      );
      const pts = shotCorners(plan, A, B, { a: 0.12, b: -0.16 });
      for (const aspect of [16 / 9, 390 / 844, 844 / 390]) {
        const c = lens(aspect),
          { eye, aim, fov } = duelShot(pts, aspect);
        c.fov = fov;
        c.updateProjectionMatrix();
        c.position.copy(eye);
        c.lookAt(aim);
        c.updateMatrixWorld();
        for (const p of pts) {
          const q = p.clone().project(c);
          if (q.z <= -1 || q.z >= 1) throw Error(`${a} / ${b} depth`);
          maxX = Math.max(maxX, Math.abs(q.x));
          minY = Math.min(minY, q.y);
          maxY = Math.max(maxY, q.y);
        }
      }
    }
  expect(clearance).toBeGreaterThan(0.6);
  expect(maxX).toBeLessThan(0.84);
  expect(minY).toBeGreaterThan(-0.26);
  expect(maxY).toBeLessThan(0.75);
}, 45000);
test('arrive/switch/send/ball/recoil/fall: scales never animate; throw starts at Red’s moving palm and hits the fitted actor', () =>
  shadowCanvas(() => {
    for (const reduced of [false, true]) {
      const view = new BattleView(reduced),
        s = state('Diglett', 'Gyarados', ['Onix']);
      view.enter(s, 'cave', { town: 'pewter', id: 'gym-pewter' });
      const log = [],
        actual = view.effects.play;
      view.effects.play = (k, o) => {
        log.push([k, o]);
        actual(k, o);
      };
      let time = 0;
      const frames = (n) => {
        for (let i = 0; i < n; i++) {
          const c = view.update((time += 1 / 50), 1 / 50, reduced ? 390 / 844 : 16 / 9, reduced);
          c.updateMatrixWorld();
          for (const g of [view.a, view.b])
            expect(g.scale.toArray()).toEqual(
              Array(3).fill(creatureSize(g.userData.fieldName).scale),
            );
        }
      };
      frames(35);
      const foeStation = view.b.position.clone(),
        coach = view.red.position.clone();
      view.play({ kind: 'switch', side: 'own', own: mon('Onix') });
      frames(40);
      expect(view.a.userData.fieldName).toBe('Onix');
      expect(view.b.position.equals(foeStation)).toBe(true);
      expect(view.red.position.equals(coach)).toBe(true);
      view.play({ kind: 'send', side: 'foe', foe: mon('Gyarados') });
      frames(36);
      view.play({ kind: 'move', side: 'own', move: 'Rock Throw', type: 'rock', result: 'hit' });
      frames(45);
      const hit = log.find(([k, o]) => k === 'move-score' && o.beat.move === 'Rock Throw')[1];
      expect(hit.ground).toBe(0);
      expect(hit.fromGround).toBe(0);
      const b = new T.Box3().setFromObject(view.b, true);
      expect(b.containsPoint(hit.to)).toBe(true);
      view.play({ kind: 'ball', shakes: 0, caught: false });
      while (!log.some(([k]) => k === 'ball')) frames(1);
      const ball = log.find(([k]) => k === 'ball')[1];
      expect(ball.from.distanceTo(ballHand(view.red))).toBeLessThan(1e-6);
      frames(90);
      view.play({ kind: 'faint', side: 'foe' });
      frames(43);
      expect(view.b.visible).toBe(false);
      expect(view.red.scale.toArray()).toEqual([1, 1, 1]);
      view.leave();
      view.effects.dispose();
    }
  }));
test('a real-size Ditto copying Onix holds both stations and the same lens throughout Transform', () =>
  shadowCanvas(() => {
    for (const [user, target, side] of [
      ['Ditto', 'Onix', 'own'],
      ['Onix', 'Ditto', 'foe'],
    ]) {
      const view = new BattleView(true),
        st = state(user, target),
        w = side === 'own' ? 'a' : 'b';
      const plan = encounterLayout(st);
      expect(plan.reserve[w].front).toBeGreaterThanOrEqual(creatureSize('Onix').front);
      view.enter(st, 'cave', { town: 'pewter', id: 'gym-pewter' });
      view.beat = null;
      view.update(0, 0, 390 / 844, true);
      const eye = view.cam.position.clone(),
        aim = view.aim.clone(),
        fov = view.cam.fov,
        coach = view.red.position.clone();
      view.play({
        kind: 'move',
        move: 'Transform',
        side,
        trainer: true,
        result: 'copy',
        copied: 'Onix',
      });
      for (let i = 0; i < 45; i++) {
        view.update((i + 1) / 30, 1 / 30, 390 / 844, false);
        expect(view.cam.position.distanceTo(eye)).toBeLessThan(1e-8);
        expect(view.aim.distanceTo(aim)).toBeLessThan(1e-8);
        expect(view.cam.fov).toBe(fov);
      }
      expect(view[w].userData.fieldName).toBe('Onix');
      expect(view[w].scale.x).toBe(creatureSize('Onix').scale);
      expect(view.red.position.toArray()).toEqual(coach.toArray());
      view.leave();
      view.effects.dispose();
    }
  }));
test('no legal outdoor pad returns a clearing, leaving the player location alone', () => {
  const w = { npcs: [], sets: { blocked: () => true }, cam: lens(16 / 9) },
    s = state('Diglett', 'Onix');
  expect(World.prototype.battleSpot.call(w, 2, 70, 0, null, s)).toBeNull();
  const p = encounterLayout(s);
  const rot = stageAt(2, 70, 0.92, p);
  expect(gap(rot.at(p.red), [2, 70])).toBeLessThan(1e-8);
});
test('a partner finds a free mark on the other side of Red without reducing its size', () => {
  const left = partnerMark(0, 0, 0, (x, z) => x < 0 && Math.hypot(x, z) < 2);
  expect(left[0]).toBeLessThan(0);
  expect(Math.hypot(...left)).toBeGreaterThan(0.9);
  expect(partnerMark(0, 0, 0, () => false)).toBeNull();
});
test('the full-size open jaw clears the floor and an Onix recoil clears both trainers', () =>
  shadowCanvas(() => {
    const v = new BattleView(true),
      p = new T.Vector3();
    for (const [a, b, acting] of [
      ['Charizard', 'Golbat', 'foe'],
      ['Diglett', 'Onix', 'own'],
      ['Onix', 'Diglett', 'foe'],
    ]) {
      v.leave();
      v.enter(state(a, b), 'cave', { town: 'pewter', id: 'gym-pewter' });
      v.beat = null;
      v.update(0, 0.01, 1.5, true);
      v.play({
        kind: 'move',
        move: (acting === 'foe' ? b : a) === 'Golbat' ? 'Bite' : 'Slash',
        side: acting,
        result: 'hit',
        type: 'normal',
      });
      let low = Infinity,
        gap = Infinity;
      for (let i = 1; i < 14; i++) {
        v.update(i * 0.045, 0.045, 390 / 844, false);
        v.cast.updateWorldMatrix(true, true);
        for (const g of [v.a, v.b])
          g.traverse((m) => {
            if (!m.isMesh || m.userData.actorCoat) return;
            for (let j = 0; j < m.geometry.attributes.position.count; j++) {
              m.getVertexPosition(j, p).applyMatrix4(m.matrixWorld);
              low = Math.min(low, p.y);
              if (p.y > 0.04 && p.y < 1.6)
                for (const h of [v.red, v.trainerActor])
                  gap = Math.min(gap, Math.hypot(p.x - h.position.x, p.z - h.position.z));
            }
          });
      }
      expect(low).toBeGreaterThan(-0.005);
      expect(gap).toBeGreaterThan(0.45);
    }
    v.effects.dispose();
  }));
test('the playable lab has one supported Eevee ball and the same Blue; Eevee emerges at physical scale in the duel', () =>
  shadowCanvas(() => {
    const o = new Opening({ low: true }, null, { fx() {} }, () => {});
    o.init();
    expect(Object.keys(o.actors).sort()).toEqual(['Pikachu','oak','red']);
    expect(o.actors.Pikachu.g.scale.x).toBe(creatureSize('Pikachu').scale);
    const b = buildings.find(b => b.id === 'oak-lab'), r = interiorFor(b);
    r.patron = new T.Group(); r.ps = new T.Group();
    r.obj.updateMatrixWorld(true);
    const support = new T.Raycaster(new T.Vector3(2.9, 1.3, -2.35), new T.Vector3(0, -1, 0)).intersectObject(r.obj, true)[0].point.y;
    const stage = dressLab(r, {pallet:'table'}), ball = stage.palletBall;
    expect(stage.obj.getObjectByName('pallet:table-ball')).toBeUndefined();
    expect(ball.visible).toBe(true);
    expect(Math.abs(support - (ball.position.y - 0.14))).toBeLessThan(0.002);
    expect(roomGuest(b, 1, stage.cast.find(c=>c.role==='blue'))).toEqual(storyCard('blue'));
    dressLab(r, {pallet:'gift'}); expect(ball.visible).toBe(false);
    expect(dressLab(r, {pallet:'walking'}).cast.some(c=>c.role==='blue')).toBe(false);
    const v = new BattleView(true), s = state('Pikachu','Eevee');
    s.battle.trainer = 'Blue'; s.battle.opponentId = 'blue';
    v.enter(s, 'route1', b, null);
    expect(v.b.scale.x).toBe(creatureSize('Eevee').scale);
    v.effects.dispose();
  }));
