import { expect, test } from 'bun:test';
import { MOVES, createMonster, typeEffectiveness } from '../src/core/game.js';
test('uses Kanto-era move typings and the cartridge’s peculiar type chart', () => {
  for (const name of ['Bite', 'Gust', 'Karate Chop']) expect(MOVES[name].type).toBe('normal');
  expect(typeEffectiveness('ghost', 'psychic')).toBe(0);
  expect(typeEffectiveness('ice', 'fire')).toBe(1);
  expect(typeEffectiveness('poison', 'bug')).toBe(2);
  expect(typeEffectiveness('bug', 'poison')).toBe(2);
  expect(createMonster('Mankey', 12).moves.map((m) => m.name)).toContain('Low Kick');
});
