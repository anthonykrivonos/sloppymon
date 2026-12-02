import { expect, test } from 'bun:test';
import { FieldSound } from '../src/sound.js';
import { recordFor, register } from '../src/ui/register.js';

// Capture the note and noise envelopes that would be sent to Web Audio, not the hardware output.
function recorder() {
  const sound = new FieldSound(),
    notes = [],
    noise = [];
  sound.ctx = { currentTime: 3 };
  sound.note = (...args) => notes.push(args);
  sound.rustle = (...args) => noise.push(args);
  return { sound, notes, noise };
}

test('cursor, accept and cancel use short distinct cues; mute and unknown commands are silent', () => {
  const { sound, notes } = recorder();
  for (const cue of ['move', 'confirm', 'back']) sound.menu(cue);
  expect(notes).toHaveLength(4);
  expect(new Set(notes.map((v) => JSON.stringify(v))).size).toBe(4);
  expect(notes.every(([, , duration]) => duration <= 0.1)).toBe(true);
  sound.menu('unknown');
  sound.muted = true;
  sound.menu('confirm');
  sound.cry(recordFor('Ickatchu'));
  expect(notes).toHaveLength(4);
});

test('each of the 151 entries has its own finite audible call; repeated presses do not stack', () => {
  const calls = new Set();
  for (const record of register) {
    const { sound, notes, noise } = recorder();
    sound.cry(record);
    expect(notes).toHaveLength(2);
    expect(
      notes.every(
        ([pitch, at, length, amp]) => Number.isFinite(pitch) && at > 3 && length > 0 && amp > 0,
      ),
    ).toBe(true);
    calls.add(JSON.stringify([notes, noise]));
    sound.cry(record);
    expect(notes).toHaveLength(2);
    sound.ctx.currentTime = 5;
    sound.cry(record);
    expect(notes).toHaveLength(4);
  }
  expect(calls.size).toBe(151);
  const { sound, notes } = recorder();
  sound.cry(recordFor('unknown'));
  expect(notes).toHaveLength(0);
});
