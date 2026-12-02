import { expect, test } from 'bun:test';
import { SONG_IDS, flattenChannel, hertz, importedSong, registerOf } from '../src/music/yellow/sequence.js';
import { FRAME_RATE, Sequencer, measure, render } from '../src/music/yellow/timing.js';

const sounds = (id, chan, frames = 4000) => render(importedSong(id), frames).sounds.filter((s) => s.chan === chan);

test('pitches: the register arithmetic of the engine and the hardware’s frequencies', () => {
  // Octave 1 C is register $02C on the hardware: 131072 / (2048 - 44) Hz.
  expect(registerOf(0)).toBe(0x02c);
  expect(hertz(registerOf(0))).toBeCloseTo(65.41, 1);
  // A in octave 4 on a pulse channel is 880 Hz; the wave channel sounds an octave lower.
  const a4 = registerOf(3 * 12 + 9);
  expect(Math.abs(hertz(a4) - 880)).toBeLessThan(1.5);
  expect(Math.abs(hertz(a4, true) - 440)).toBeLessThan(0.75);
  // Each octave up halves the distance to 2048, within the rounding of the shift. (That
  // rounding grows towards the top: the highest octaves are a few percent out, as on the hardware.)
  for (let pitch = 0; pitch < 12; pitch++)
    for (let octave = 0; octave < 4; octave++)
      expect(Math.abs(hertz(registerOf(octave * 12 + pitch + 12)) / hertz(registerOf(octave * 12 + pitch)) - 2)).toBeLessThan(0.02);
  // "Perfect pitch" adds one to the low byte only.
  expect(registerOf(45, true)).toBe(a4 + 1);
  expect(() => registerOf(96)).toThrow();
});

test('tempo arithmetic, checked by hand against two songs', () => {
  // Pallet Town: tempo 160, note speed 12. An eighth (two sixteenths) is 2 × 12 × 160 / 256 =
  // 15 frames exactly; the loop of 256 sixteenths is 256 × 12 × 160 / 256 = 1920 frames.
  const pallet = sounds('MUSIC_PALLET_TOWN', 2);
  expect(pallet.slice(0, 8).map((s) => s.frames)).toEqual(Array(8).fill(15));
  const laps = measure(importedSong('MUSIC_PALLET_TOWN')).channels;
  for (const c of laps) expect(c.laps).toEqual([1920, 1920, 1920]);
  expect(1920 / FRAME_RATE).toBeCloseTo(32.146, 2);
  // Wild battle: tempo 104, sixteenths of 12 × 104 = 1248 / 256 = 4.875 frames. The fraction is
  // carried: 4 (224 left), then 224 + 1248 = 1472 → 5 (192 left), and so on: 4,5,5,5,5,5,5,5,
  // 39 frames for every eight sixteenths, with nothing left over.
  const wild = sounds('MUSIC_WILD_BATTLE', 1);
  expect(wild.slice(0, 16).map((s) => s.frames)).toEqual([4, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5]);
  expect(wild[16].frame).toBe(78);
  // Its loop: 4608 units × 104 / 256 = 1872 frames, 31.34 s.
  for (const c of measure(importedSong('MUSIC_WILD_BATTLE')).channels) expect(c.laps).toEqual([1872, 1872, 1872]);
  // Lavender, channel 2: 192 units × 152 / 256 = 114 frames, exactly.
  expect(measure(importedSong('MUSIC_LAVENDER')).channels[1].laps).toEqual([114, 114, 114]);
});

test('a loop that is not a whole number of frames carries its fraction instead of drifting', () => {
  // The Mansion's channel 1 loops every 4140 units at tempo 144: 2328.75 frames.
  const seq = new Sequencer(importedSong('MUSIC_CINNABAR_MANSION')),
    track = seq.tracks[0];
  seq.advance(2329 * 9 + 100, () => {});
  const marks = track.lapFrames.slice(0, 9),
    laps = marks.slice(1).map((f, i) => f - marks[i]);
  expect(laps.every((n) => n === 2328 || n === 2329)).toBe(true);
  expect(marks[8] - marks[0]).toBe(Math.round(8 * 2328.75));
});

test('channels with the same loop never slide against each other', () => {
  for (const id of SONG_IDS) {
    const song = importedSong(id),
      seq = new Sequencer(song),
      looping = seq.tracks.filter((t) => t.channel.loop >= 0);
    if (!looping.length) continue;
    for (let frame = 0; looping.some((t) => t.lapFrames.length < 9); ) seq.advance((frame += 3000), () => {});
    const byLength = new Map();
    for (const t of looping) {
      const units = t.channel.events.slice(t.channel.loop).reduce((n, e) => n + (e.u || 0), 0);
      byLength.set(units, [...(byLength.get(units) || []), t.lapFrames[8] - t.lapFrames[0]]);
    }
    for (const spans of byLength.values()) expect(Math.max(...spans) - Math.min(...spans), id).toBeLessThanOrEqual(1);
  }
});

test('songs that end, end: the lengths of the jingles in frames', () => {
  const end = (id) => measure(importedSong(id));
  // 20 sixteenths × 12 × 144 / 256 = 135 frames, 2.26 s.
  expect(end('MUSIC_PKMN_HEALED')).toEqual({ loops: false, end: 135, lastSound: 135 });
  // Effect channels always run at tempo 256: one unit is one frame.
  expect(end('SFX_GET_KEY_ITEM').end).toBe(120);
  expect(end('SFX_GET_ITEM_1').end).toBe(72);
  expect(end('SFX_LEVEL_UP').end).toBe(132);
  expect(end('SFX_CAUGHT_MON').end).toBe(144);
  expect(end('SFX_DEX_PAGE_ADDED').end).toBe(32);
  expect(end('SFX_HEALING_MACHINE').end).toBe(10);
  // The flute plays on music channel 3 after all music was stopped, which leaves tempo 256;
  // its last twelve sixteenths are a rest.
  expect(end('SFX_POKEFLUTE')).toEqual({ loops: false, end: 576, lastSound: 432 });
});

const song = (channels) => ({ id: 'test', channels: channels.map(([chan, list]) => flattenChannel(Uint8Array.from(list), 0, chan)) });

test('vibrato waits, then moves the low byte up and down at its rate', () => {
  // vibrato delay 2, extent 3 (2 above, 1 below), rate 1; speed 12; octave 4; C for 16 units.
  const { sounds: out } = render(song([[1, [0xea, 2, 0x31, 0xdc, 0xa0, 0xe4, 0x0f, 0xff]]]));
  const base = registerOf(36);
  expect(out[0].reg).toBe(base);
  expect(out[0].frames).toBe(192);
  // Frames 1 and 2 count the delay down; frame 3 finds the rate counter at 1 and counts it;
  // frame 4 moves up, 5 waits, 6 moves down, and so on.
  expect(out[0].steps.slice(0, 4)).toEqual([
    [4, base + 2],
    [6, base - 1],
    [8, base + 2],
    [10, base - 1],
  ]);
});

test('the pitch slide is the engine’s own, with the borrow bug that stops it short', () => {
  const healed = sounds('MUSIC_PKMN_HEALED', 1, 200);
  // B in octave 3 towards B in octave 4 over 14 frames: the buggy difference is $284, not $84,
  // so it climbs 46 or 47 a frame and stops when the next step would pass the target.
  expect(healed[0].reg).toBe(registerOf(2 * 12 + 11, true));
  expect(healed[0].steps).toEqual([
    [1, 1829],
    [2, 1876],
  ]);
  expect(registerOf(3 * 12 + 11)).toBe(1915);
  // The second slides down from the same B to E in octave 3, eleven frames of 11 or 12.
  expect(healed[1].steps.map((s) => s[1])).toEqual([1771, 1760, 1749, 1738, 1727, 1716, 1704, 1693, 1682, 1671, 1660]);
  expect(registerOf(2 * 12 + 4)).toBeLessThanOrEqual(1660);
});

test('drums: an instrument that is still running refuses the next hit; a rest cuts a finished one', () => {
  // drum_speed 1; instrument 5 (33 frames long) for 16, snare 3 for 16, snare for 16, rest 4.
  const { sounds: out } = render(song([[4, [0xd1, 0xbf, 5, 0xbf, 3, 0xbf, 3, 0xbf, 3, 0xc3, 0xff]]]));
  expect(out.map((s) => [s.k, s.frame])).toEqual([
    ['drum', 0],
    // frame 16 and frame 32 fall inside the 33 frames of the first instrument, 33 is its last
    ['drum', 48],
    ['cut', 64],
  ]);
  expect(out[0].segments.reduce((n, s) => n + s[0], 0)).toBe(33);
});

test('effect channels: raw notes, the sweep setting and the ring of the last note', () => {
  const { sounds: out } = render(importedSong('SFX_HEALING_MACHINE'));
  expect(out.map((s) => [s.k, s.frame, s.frames, s.reg, s.volume, s.fade, s.sweep, s.ring])).toEqual([
    ['sweep', 0, 5, 1280, 15, 2, 0x2c, false],
    ['sweep', 5, 3, 1280, 15, 1, 0x22, false],
    ['sweep', 8, 2, 0, 0, 0, 0x08, true],
  ]);
  const poof = render(importedSong('YELLOW_BADGE_POOF_CH2')).sounds;
  expect(poof).toEqual([{ k: 'drum', chan: 8, frame: 0, segments: [[16, 10, 2, 34]], master: 1 }]);
});
