// Every effect, every call and every move sound rendered to samples: it sounds, it cannot
// clip, and it is as loud as the music's own voices (tests/fixtures/chip-render.js; the real
// output is measured in a browser by tools/audio-levels.js, `review.effects()`).
import { expect, test } from 'bun:test';
import { EFFECT_IDS, cryOf, effectSong, moveSound } from '../src/music/yellow/effects.js';
import { quirkedSong } from '../src/music/quirks.js';
import { levels, renderSong } from './fixtures/chip-render.js';

// Songs rendered the same way: what "the level of the music" is here.
const music = ['MUSIC_PALLET_TOWN', 'MUSIC_WILD_BATTLE', 'MUSIC_CENTER'].map((id) => levels(renderSong(quirkedSong(id), 60 * 12))),
  loudest = Math.max(...music.map((m) => m.rmsDb)),
  quietest = Math.min(...music.map((m) => m.rmsDb));

function check(song, name) {
  const l = levels(renderSong(song));
  expect(l.sounding, `${name} is silent`).toBeGreaterThan(0.02);
  expect(l.peak, `${name} could clip`).toBeLessThan(0.5); // four voices at full volume are 0.19
  // One to three voices of the same chip: never louder than a full song by much, never lost under it.
  expect(l.rmsDb, `${name} is too loud`).toBeLessThan(loudest + 6);
  expect(l.rmsDb, `${name} is too quiet`).toBeGreaterThan(quietest - 16);
  return l;
}

test('the music rendered this way is where the browser measurement has it, within a few decibels', () => {
  for (const m of music) {
    expect(m.rmsDb).toBeGreaterThan(-32);
    expect(m.rmsDb).toBeLessThan(-18);
    expect(m.peak).toBeLessThan(0.5);
  }
});

test('every effect renders: not silent, not clipping, at the level of the music', () => {
  const seen = [];
  for (const id of EFFECT_IDS) seen.push(check(effectSong(id), id).rmsDb);
  expect(seen.length).toBe(EFFECT_IDS.length);
  expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(22);
});

test('all 151 calls render with their own pitch and length', () => {
  for (let dex = 1; dex <= 151; dex++) {
    const c = cryOf(dex);
    check(effectSong(c.key, { mods: { pitch: c.pitch, tempo: c.tempo } }), `call ${dex}`);
  }
});

test('every move sound renders with its own pitch and tempo', () => {
  for (let move = 1; move <= 165; move++) {
    const m = moveSound(move);
    check(effectSong(m.id, { mods: { pitch: m.pitch, tempo: m.tempo, battle: true } }), `move ${move}`);
  }
});
