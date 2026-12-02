import { test, expect } from 'bun:test';
import { createGame, createMonster } from '../src/core/game.js';
import { fieldBook } from '../src/fieldbook.js';
import { registerInduction } from '../src/hall-record.js';
test('induction freezes the first winning party, before switching, training or another win', () => {
  const g = createGame(),
    f = fieldBook();
  g.party.push(createMonster('Mankey', 24));
  expect(registerInduction(f, g, false, 11)).toBe(false);
  g.flags.champion = true;
  expect(registerInduction(f, g, false, 2520.98)).toBe(true);
  g.party.reverse();
  g.party[0].level = 40;
  expect(registerInduction(f, g, true, 2640)).toBe(false);
  expect(fieldBook(JSON.parse(JSON.stringify(f))).induction).toEqual({
    seconds: 2520,
    team: [
      { species: 'Pikachu', level: 5 },
      { species: 'Mankey', level: 24 },
    ],
  });
});
test('a missing, damaged or oversized record does not invent historical partners or award a title', () => {
  for (const induction of [
    undefined,
    { seconds: 1, team: [] },
    { seconds: 1, team: [{ species: 'bogus', level: 10 }] },
    { seconds: 1, team: [{ species: 'Pikachu', level: 0 }] },
    { seconds: 1, team: Array(7).fill({ species: 'Pikachu', level: 1 }) },
  ])
    expect(fieldBook({ induction }).induction).toBeUndefined();
  const g = createGame();
  fieldBook({ induction: { seconds: 1, team: [{ species: 'Pikachu', level: 5 }] } });
  expect(g.flags.champion).toBe(false);
});
