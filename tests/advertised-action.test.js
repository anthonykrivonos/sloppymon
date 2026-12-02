import { expect, test } from 'bun:test';
import { pickFieldPrompt } from '../src/field-prompts.js';
const hiker = { id: 'trainer-hiker' },
  sentry = { species: 'Mankey' },
  other = { species: 'Mankey' };
const talk = (d) => ({ kind: 'person', v: hiker, prompt: 'Talk to Mountain trainer', d });
const fight = (v, d) => ({ kind: 'wild', v, prompt: 'Encounter Mankey · Bold', d });
test('E on Talk does not start a fight when a wild resident slips ahead of the trainer between frames', () => {
  const screen = pickFieldPrompt([talk(1.04), fight(sentry, 1.12)]).shown;
  const newest = [talk(1.04), fight(sentry, 0.98)];
  expect(pickFieldPrompt(newest).shown).toBe(newest[1]);
  expect(pickFieldPrompt(newest, screen).confirmed).toBe(newest[0]);
});
test('a vanished subject refreshes the prompt without activating its replacement, even a lookalike of the same species', () => {
  const original = fight(sentry, 1.5),
    newcomer = fight(other, 1.22);
  expect(pickFieldPrompt([newcomer], original)).toEqual({ shown: newcomer, confirmed: null });
  expect(pickFieldPrompt([], original)).toEqual({ shown: null, confirmed: null });
  expect(pickFieldPrompt([newcomer], null)).toEqual({ shown: newcomer, confirmed: null });
  expect(pickFieldPrompt([newcomer], newcomer).confirmed).toBe(newcomer);
});
test('an opened or closed plot gate or partition may invalidate the advertised action; equal distances keep author order', () => {
  const obj = { id: 'legendary-mewtwo' },
    a = { kind: 'site', v: obj, prompt: 'Read the seal', d: 1 },
    b = { ...a, prompt: 'Enter Cerulean Cave' };
  expect(pickFieldPrompt([b], a)).toEqual({ shown: b, confirmed: null });
  expect(pickFieldPrompt([fight(other, 0.8)], talk(0.9)).confirmed).toBeNull();
  const same = [talk(1), fight(sentry, 1)];
  expect(pickFieldPrompt(same).shown).toBe(same[0]);
});
