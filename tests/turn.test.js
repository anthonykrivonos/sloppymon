import { expect, test } from 'bun:test';
import {
  battleAction,
  createGame,
  createMonster,
  interact,
  registerTrainer,
} from '../src/core/game.js';
import { beatSeconds, impact, lead, script, showBeat, breakout, BALL } from '../src/turn.js';

const half = () => 0.5;

test('a beat lasts long enough to act it out and to read its line', () => {
  const hit = { kind: 'move', result: 'hit', text: 'Pikachu used Thunderbolt. Pidgey lost 12 HP.' },
    long = { kind: 'text', text: 'x'.repeat(400) },
    short = { kind: 'text', text: 'Go!' };
  expect(beatSeconds(hit)).toBeGreaterThanOrEqual(1);
  expect(beatSeconds(long)).toBeLessThanOrEqual(1.7);
  expect(beatSeconds(short)).toBeGreaterThan(0.4);
  // There is one telling. A caller that still asks for a shorter one gets the same beat.
  expect(beatSeconds(hit, true)).toBe(beatSeconds(hit));
  expect(beatSeconds(short, true)).toBe(beatSeconds(short));
  expect(impact(hit, true)).toBe(impact(hit));
  // The result of a move shows as it lands, inside the beat.
  expect(impact(hit)).toBeGreaterThan(0);
  expect(impact(hit)).toBeLessThan(beatSeconds(hit));
});

test('a ball that breaks open is over sooner the less it rocked, and its line waits for the answer', () => {
  const ball = (caught, shakes) => ({ kind: 'ball', caught, shakes, text: 'Caught Pidgey!' });
  expect(breakout(0)).toBeLessThan(breakout(3));
  expect(breakout(3)).toBeLessThan(BALL.shut);
  expect(beatSeconds(ball(false, 0))).toBeLessThan(beatSeconds(ball(false, 3)));
  expect(beatSeconds(ball(false, 3))).toBeLessThan(beatSeconds(ball(true, 3)));
  for (const b of [ball(true, 3), ball(false, 1)]) {
    expect(lead(b)).toBeTruthy();
    expect(impact(b)).toBeGreaterThan(BALL.fly);
    expect(impact(b)).toBeLessThan(beatSeconds(b));
  }
  expect(lead({ kind: 'move', text: 'x' })).toBeNull();
});

test('when the fight is over the closing lines are told afterwards, not acted', () => {
  const beats = [
    { kind: 'move', text: 'A used B.' },
    { kind: 'faint', text: 'C fainted.' },
    { kind: 'text', text: 'A gained 9 XP.' },
    { kind: 'text', text: 'You earned ₽120!' },
  ];
  expect(script(beats, true)).toEqual({
    acted: beats.slice(0, 2),
    told: 'A gained 9 XP. You earned ₽120!',
  });
  expect(script(beats, false)).toEqual({ acted: beats, told: 'You earned ₽120!' });
  // A catch has nothing after it: its own line is the report.
  const caught = [{ kind: 'ball', caught: true, text: 'Caught Pidgey!' }];
  expect(script(caught, true)).toEqual({ acted: caught, told: 'Caught Pidgey!' });
  expect(script([], true)).toEqual({ acted: [], told: '' });
});

test('the plates follow the turn beat by beat and end where the rules ended', () => {
  registerTrainer({
    id: 'test-turn-lass',
    name: 'Lass Eve',
    team: [
      ['Rattata', 3],
      ['Pidgey', 4],
    ],
  });
  const game = createGame();
  game.flags.dex = true;
  game.party = [createMonster('Pikachu', 40)];
  interact(game, 'test-turn-lass');
  const shown = { party: structuredClone(game.party), battle: structuredClone(game.battle) },
    r = battleAction(game, { type: 'move', index: 0 }, half);
  expect(shown.battle.enemy.species).toBe('Rattata');
  let sawDown = false;
  for (const beat of r.beats) {
    showBeat(shown, beat);
    if (beat.kind === 'faint') {
      sawDown = true;
      // The plate still names the one that fell, at no HP, until the next is sent.
      expect(shown.battle.enemy).toMatchObject({ species: 'Rattata', hp: 0 });
    }
  }
  expect(sawDown).toBe(true);
  expect(shown.battle.enemy).toMatchObject({
    species: game.battle.enemy.species,
    hp: game.battle.enemy.hp,
    level: game.battle.enemy.level,
  });
  expect(shown.battle.defeated).toBe(game.battle.defeated);
  expect(shown.party[0].hp).toBe(game.party[0].hp);
});
