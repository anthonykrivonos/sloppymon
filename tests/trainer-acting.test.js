import { test, expect } from 'bun:test';
import { Vector3 } from 'three';
import { makePerson, animateActor } from '../src/art/actors.js';
import { trainerCue, actTrainer, ballHand } from '../src/trainer-acting.js';
import { BALL, ballLands, STRIKE, impact, moveStarts } from '../src/turn.js';

const weight = (g, name) => {
  let v = 0;
  g.traverse((o) => {
    const i = o.morphTargetDictionary?.[name];
    if (i !== undefined) v = Math.max(v, o.morphTargetInfluences[i]);
  });
  return v;
};
test('the public trainer cues reach the face and the free hand independently', () => {
  const red = makePerson('red'),
    other = makePerson('red');
  animateActor(red, 0, 0, 'talk');
  animateActor(red, 0.25, 0, 'talk');
  expect(weight(red, 'speech')).toBeGreaterThan(0.6);
  expect(weight(other, 'speech')).toBe(0);
  const beat = { kind: 'move', side: 'own', age: 0.27 };
  expect(actTrainer(red, 2, beat, 'own')).toBe('command');
  expect(weight(red, 'point')).toBeCloseTo(1, 4);
  // The trainer always acts: an old caller's fifth argument does not hold the hand still.
  expect(actTrainer(red, 2.1, beat, 'own', true)).toBe('command');
  expect(weight(red, 'point')).toBeGreaterThan(0.5);
  for (const [side, mood] of [
    ['own', 'win'],
    ['foe', 'lose'],
  ])
    expect(trainerCue({ kind: 'cheer', age: 0.4 }, side)).toBe(mood);
  animateActor(red, 3, 0, 'win');
  animateActor(red, 3.4, 0, 'win');
  expect(weight(red, 'smile')).toBeGreaterThan(0.7);
});
test('the moving palm, not a fixed point on the stage, releases a thrown ball', () => {
  const red = makePerson('red');
  const beat = { kind: 'ball', age: 0.19 };
  actTrainer(red, 1, beat, 'own');
  const back = ballHand(red);
  expect(weight(red, 'grasp')).toBeGreaterThan(0.9);
  beat.age = BALL.release;
  actTrainer(red, 1.11, beat, 'own');
  const release = ballHand(red);
  expect(weight(red, 'grasp')).toBeLessThan(0.05);
  expect(back.distanceTo(release)).toBeGreaterThan(0.1);
  red.position.set(4, 2, -1);
  expect(ballHand(red).distanceTo(release.add(new Vector3(4, 2, -1)))).toBeLessThan(0.00001);
  expect(ballLands()).toBeCloseTo(BALL.release + BALL.fly, 6);
  expect(ballLands(true)).toBe(ballLands()); // one flight, whatever is asked
  expect(impact({ kind: 'ball', caught: true, shakes: 3 })).toBeCloseTo(
    BALL.release + BALL.fly + BALL.shut,
    6,
  );
});
test('a move waits for its trainer’s pointing hand; a wild foe does not; there is no shorter telling', () => {
  for (const [side, trainer, delay] of [
    ['own', false, STRIKE.command],
    ['foe', true, STRIKE.command],
    ['foe', false, 0],
  ]) {
    const beat = { kind: 'move', result: 'hit', side, trainer, age: 0.1 };
    expect(moveStarts(beat)).toBe(delay);
    expect(moveStarts(beat, true)).toBe(delay);
    expect(impact(beat)).toBeCloseTo(delay + STRIKE.lands, 6);
    expect(trainerCue(beat, side === 'own' ? 'foe' : 'own')).toBe('battle');
  }
});
