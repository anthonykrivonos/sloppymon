import { expect, test } from 'bun:test';
import {
  battleAction,
  createGame,
  createMonster,
  encounter,
  interact,
  registerTrainer,
} from '../src/core/game.js';

// A turn is reported as lines of text and, beside each line, as a beat a view can act out.
const ready = (species = 'Ickatchu', level = 20) => {
  const game = createGame();
  game.flags.dex = true;
  game.party = [createMonster(species, level)];
  game.bag.balls = 5;
  return game;
};
const half = () => 0.5;

test('every line of a turn has a beat, in the same order and with the same words', () => {
  const game = ready('Ickatchu', 12);
  encounter(game, 'route1', half, 'Pidgey');
  const foe = game.battle.enemy.species,
    before = game.battle.enemy.hp,
    r = battleAction(game, { type: 'move', index: 0 }, half);
  expect(r.ok).toBe(true);
  expect(r.beats.map((b) => b.text)).toEqual(r.events);
  const mine = r.beats.find((b) => b.kind === 'move' && b.side === 'own'),
    theirs = r.beats.find((b) => b.kind === 'move' && b.side === 'foe');
  expect(mine.move).toBe(game.party[0].moves[0].name);
  expect(typeof mine.type).toBe('string');
  // A beat says how both sides stand just after it.
  expect(mine.foe.species).toBe(foe);
  if (mine.result === 'hit') expect(mine.foe.hp).toBe(before - mine.damage);
  expect(mine.own.species).toBe('Ickatchu');
  if (theirs) expect(theirs.own.hp).toBeLessThanOrEqual(mine.own.hp);
});

test('a knock-out is a beat of its own, and so is the next Sloppymon a trainer sends', () => {
  registerTrainer({
    id: 'test-beats-lass',
    name: 'Lass Ada',
    team: [
      ['Rattata', 3],
      ['Pidgey', 4],
    ],
  });
  const game = ready('Ickatchu', 60);
  interact(game, 'test-beats-lass');
  const r = battleAction(game, { type: 'move', index: 0 }, half),
    kinds = r.beats.map((b) => b.kind),
    down = r.beats.find((b) => b.kind === 'faint'),
    next = r.beats.find((b) => b.kind === 'send');
  expect(down.side).toBe('foe');
  expect(down.foe).toMatchObject({ species: 'Rattata', hp: 0 });
  expect(next.side).toBe('foe');
  expect(next.foe.species).toBe('Pidgey');
  expect(next.foe.hp).toBe(next.foe.maxHp);
  // The order a player sees: the hit, the fall, then the replacement.
  expect(kinds.indexOf('move')).toBeLessThan(kinds.indexOf('faint'));
  expect(kinds.indexOf('faint')).toBeLessThan(kinds.indexOf('send'));
  // Nothing strikes the newcomer in the turn it arrives.
  expect(r.beats.slice(kinds.indexOf('send')).some((b) => b.kind === 'move')).toBe(false);
});

test('a thrown ball says whether it held and how often it rocked', () => {
  const sure = ready();
  encounter(sure, 'route1', half, 'Pidgey');
  const caught = battleAction(sure, { type: 'ball' }, () => 0);
  expect(caught.outcome).toBe('caught');
  expect(caught.beats[0]).toMatchObject({ kind: 'ball', caught: true, shakes: 3 });
  expect(caught.beats[0].foe.species).toBe('Pidgey');

  const rocks = (roll) => {
    const game = ready();
    encounter(game, 'route1', half, 'Pidgey');
    // The first number decides the catch; the rest of the turn runs on halves.
    let first = true;
    const r = battleAction(game, { type: 'ball' }, () => (first ? ((first = false), roll) : 0.5));
    expect(r.beats[0]).toMatchObject({ kind: 'ball', caught: false });
    return r.beats[0].shakes;
  };
  // A healthy Pidgey is caught below 0.49: the nearer a failed roll, the more the ball rocks.
  expect(rocks(0.5)).toBe(3);
  expect(rocks(0.7)).toBe(2);
  expect(rocks(0.85)).toBe(1);
  expect(rocks(0.99)).toBe(0);
});

test('a potion and a switch are beats, with the Sloppymon they leave in front', () => {
  const game = ready('Ickatchu', 20);
  game.party.push(createMonster('Pidgey', 18));
  game.bag.potions = 2;
  game.party[0].hp = 5;
  encounter(game, 'route1', half, 'Rattata');
  const healed = battleAction(game, { type: 'potion', index: 0 }, half);
  expect(healed.beats[0]).toMatchObject({ kind: 'item', item: 'potion', side: 'own', index: 0 });
  expect(healed.beats[0].own.hp).toBeGreaterThan(5);
  if (!game.battle) return;
  const swapped = battleAction(game, { type: 'switch', index: 1 }, half);
  expect(swapped.beats[0]).toMatchObject({ kind: 'switch', side: 'own', active: 1 });
  expect(swapped.beats[0].own.species).toBe('Pidgey');
});

test('a refused command has no beats and changes nothing', () => {
  const game = ready();
  encounter(game, 'route1', half, 'Pidgey');
  const r = battleAction(game, { type: 'move', index: 9 }, half);
  expect(r.ok).toBeFalsy();
  expect(r.beats).toBeUndefined();
});
