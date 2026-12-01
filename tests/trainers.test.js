import { expect, test } from 'bun:test';
import {
  battleAction,
  createGame,
  createMonster,
  deserialize,
  interact,
  isChallenger,
  registerTrainer,
  serialize,
  trainerFor,
} from '../src/core/game.js';
import { people, buildings } from '../src/atlas.js';
import * as rooms from '../src/interiors.js';

const ready = () => {
  const game = createGame();
  game.flags.dex = true;
  game.party = [createMonster('Pikachu', 60)];
  return game;
};
const win = (game) => {
  for (let turn = 0; turn < 40 && game.battle; turn++)
    battleAction(game, { type: 'move', index: 0 }, () => 0.5);
  return !game.battle;
};

test('a place can name an ordinary trainer, and only a sound one', () => {
  const t = registerTrainer({
    id: 'test-lass',
    name: 'Lass Iris',
    role: 'lass',
    team: [
      ['Pidgey', 9],
      ['Rattata', 10],
    ],
  });
  expect(t.payout).toBe(240);
  expect(isChallenger('test-lass')).toBe(true);
  expect(trainerFor('test-lass').role).toBe('lass');
  expect(isChallenger('gym-pewter')).toBe(false);
  const bad = (entry) => expect(() => registerTrainer(entry)).toThrow();
  bad({ id: 'Bad Id', name: 'x', team: [['Pidgey', 5]] });
  bad({ id: 'gym-pewter', name: 'x', team: [['Pidgey', 5]] });
  bad({ id: 'test-empty', name: 'x', team: [] });
  bad({ id: 'test-seven', name: 'x', team: Array(7).fill(['Pidgey', 5]) });
  bad({ id: 'test-fake', name: 'x', team: [['Missingno', 5]] });
  bad({ id: 'test-level', name: 'x', team: [['Pidgey', 99]] });
  expect(isChallenger('test-fake')).toBe(false);
});
test('an ordinary trainer fights once, pays out and remembers', () => {
  registerTrainer({ id: 'test-camper', name: 'Camper Liam', team: [['Geodude', 9]], payout: 180 });
  const novice = createGame();
  expect(interact(novice, 'test-camper').text).toMatch(/Pokédex/);
  expect(novice.battle).toBeNull();
  const game = ready(),
    money = game.money;
  interact(game, 'test-camper');
  expect(game.battle.trainer).toBe('Camper Liam');
  expect(game.battle.enemy.species).toBe('Geodude');
  // A trainer's Pokémon cannot be caught and the fight cannot be fled.
  expect(battleAction(game, { type: 'ball' }, () => 0).text).toMatch(/already has a Trainer/);
  expect(battleAction(game, { type: 'run' }, () => 0).text).toMatch(/cannot be fled/);
  expect(game.battle.enemy.species).toBe('Geodude');
  // Electric moves do nothing to Geodude, so Pikachu wins this one with Quick Attack.
  const quick = game.party[0].moves.findIndex((m) => m.type === 'normal');
  for (let turn = 0; turn < 40 && game.battle; turn++)
    battleAction(game, { type: 'move', index: quick }, () => 0.5);
  expect(game.battle).toBeNull();
  expect(game.money).toBe(money + 180);
  expect(game.beaten).toEqual(['test-camper']);
  const again = interact(game, 'test-camper');
  expect(game.battle).toBeNull();
  expect(again.beaten).toBe(true);
});
test('wins over ordinary trainers survive a save, and a beaten one cannot be fought again by one', () => {
  registerTrainer({ id: 'test-sailor', name: 'Sailor Dov', team: [['Machop', 18]] });
  const game = ready();
  interact(game, 'test-sailor');
  // A save in the middle of the fight comes back into the same fight.
  const during = deserialize(serialize(game));
  expect(during.battle.opponentId).toBe('test-sailor');
  expect(during.battle.trainer).toBe('Sailor Dov');
  expect(win(game)).toBe(true);
  const after = deserialize(serialize(game));
  expect(after.beaten).toEqual(['test-sailor']);
  // A doctored save cannot stage the fight again, or smuggle in anything but ids.
  const forged = JSON.parse(serialize(game));
  forged.battle = JSON.parse(serialize(during)).battle;
  forged.beaten = ['test-sailor', 'test-sailor', 42, 'Not An Id', { id: 'x' }, 'old-place:gone'];
  const loaded = deserialize(JSON.stringify(forged));
  expect(loaded.battle).toBeNull();
  expect(loaded.beaten).toEqual(['test-sailor', 'old-place:gone']);
  // A save from before this feature has no list and loads with an empty one.
  const old = JSON.parse(serialize(createGame()));
  delete old.beaten;
  expect(deserialize(JSON.stringify(old)).beaten).toEqual([]);
});
test('everyone in the world who carries a team is a trainer the rules accept', () => {
  const outdoors = people.filter((p) => p.team),
    indoors = buildings.flatMap((b) => rooms.trainersIn?.(b) || []),
    all = [...outdoors, ...indoors],
    ids = all.map((t) => t.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const t of all) {
    // Registering checks the id, the species and the levels; a bad entry throws here.
    const known = registerTrainer(t);
    expect(known.team.length, t.id).toBeGreaterThan(0);
    expect(known.name.length, t.id).toBeGreaterThan(2);
  }
  // Whoever fights outdoors has something to say before and after.
  for (const p of outdoors) {
    expect(typeof p.text === 'string' && p.text.length > 10, p.id).toBe(true);
    expect(typeof p.after === 'string' && p.after.length > 10, p.id).toBe(true);
  }
  // In a room, every trainer the room names stands in its cast with the same id.
  for (const b of buildings) {
    const named = rooms.trainersIn?.(b) || [];
    if (!named.length) continue;
    const cast = rooms.interiorFor(b).cast || [];
    for (const t of named)
      expect(
        cast.some((c) => c.id === t.id && c.team),
        t.id,
      ).toBe(true);
  }
});
