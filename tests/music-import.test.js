import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { assemble, parseHeaders, parseLine, build, serialize, DATA_PATH, SOURCE_COMMIT } from '../tools/music-import.js';
import {
  DRUMS,
  PITCHES,
  SONG_IDS,
  SOURCE,
  WAVES,
  flattenChannel,
  importedSong,
  songSource,
  unrolledChannel,
} from '../src/music/yellow/sequence.js';
import { CUES } from '../src/music/cues.js';

const bytes = (text) => [...assemble(text, 'fixture').bytes];

test('the assembler writes the byte layout of the game’s own macros', () => {
  expect(
    bytes(`
Song_Ch1::
	tempo 144 ; a comment
	volume 7, 7
	duty_cycle 2
	toggle_perfect_pitch
	vibrato 8, 2, 4
	note_type 12, 11, 3
	note_type 12, 11, -3
.loop:
	octave 4
	note C_, 1
	note B_, 16
	rest 4
	pitch_slide 1, 4, B_
	note E_, 2
	sound_call .sub
	sound_loop 2, .loop
	sound_loop 0, Song_Ch1
.sub
	stereo_panning 15, 3
	duty_cycle_pattern 2, 2, 1, 1
	execute_music
	sound_ret
Song_Ch4:
	drum_speed 6
	drum_note 17, 2
`),
  ).toEqual([
    0xed, 0x00, 0x90, 0xf0, 0x77, 0xec, 0x02, 0xe8, 0xea, 0x08, 0x24, 0xdc, 0xb3, 0xdc, 0xbb,
    0xe4, 0x00, 0xbf, 0xc3, 0xeb, 0x00, 0x4b, 0x41, 0xfd, 34, 0, 0xfe, 2, 15, 0, 0xfe, 0, 0, 0,
    0xee, 0xf3, 0xfc, 0xa5, 0xf8, 0xff, 0xd6, 0xb1, 17,
  ]);
  expect(bytes('A:\n\tpitch_sweep 2, -4\n\tsquare_note 4, 15, 2, 1280\n\tnoise_note 0, 12, 1, 51\n')).toEqual([
    0x10, 0x2c, 0x24, 0xf2, 0x00, 0x05, 0x20, 0xc1, 51,
  ]);
  const { labels } = assemble('A::\n\tnote C_, 1\n.x:\n\tsound_ret\nB:\n.x:\n\tsound_ret\n', 'f');
  expect(labels).toEqual({ A: 0, 'A.x': 1, B: 2, 'B.x': 2 });
});

test('an unknown command, a wrong argument or a missing label stops the import', () => {
  for (const [text, message] of [
    ['A:\n\tnote C_, 1\n\tglissando 3\n', /unknown command "glissando"/],
    ['A:\n\tnote C_\n', /takes 2 arguments/],
    ['A:\n\tnote H_, 1\n', /not a pitch/],
    ['A:\n\tnote C_, 17\n', /outside 1\.\.16/],
    ['A:\n\toctave 9\n', /outside 1\.\.8/],
    ['A:\n\tsound_call .nowhere\n', /not defined/],
    ['A:\n\tnote C_, 1\nA:\n', /defined twice/],
    ['\tnote C_, 1\n.x:\n', /before any label/],
    ['A:\n\tdb $ff\n', /unknown command "db"/],
    ['A:\n\tnote C_, 1 + 1\n', /not a number/],
    ['; nothing\n', /no commands/],
  ])
    expect(() => assemble(text, 'f')).toThrow(message);
  expect(() => parseLine('  @here', 'f:1')).toThrow(/cannot read/);
  expect(() => assemble('A:\n\tld a, [hl]\n', 'f')).toThrow(/unknown command "ld"/);
  expect(() => parseHeaders('A::\n\tchannel_count 2\n\tchannel 1, A_Ch1\n', 'h')).toThrow(/announces 2/);
  expect(() => parseHeaders('A::\n\tsomething 2\n', 'h')).toThrow(/unknown header command/);
});

test('the reader of the stored bytes refuses a byte it does not know', () => {
  const walk = (list, chan = 1) => flattenChannel(Uint8Array.from(list), 0, chan);
  expect(walk([0xe4, 0x01, 0xff]).events).toHaveLength(1);
  for (const unknown of [0xe9, 0xef, 0xf1, 0xf7, 0xf9, 0xfb, 0xd0 + 0x100])
    if (unknown < 256) expect(() => walk([0xe4, unknown, 0x00, 0x00, 0xff])).toThrow(/Unknown command byte/);
  expect(() => walk([0x01, 0xff])).toThrow(/before any octave/);
  expect(() => walk([0xe4, 0x01])).toThrow(/past the end/);
  expect(() => walk([0xfe, 0x00, 0x00, 0x00])).toThrow(/without a note|never ends/);
  expect(() => walk([0xb1, 20, 0xff], 4)).toThrow(/Drum 20/);
  expect(() => walk([0x31, 0xff], 4)).toThrow(/one-byte drum/);
  expect(() => walk([0xd1, 0x16, 0xe4, 0x01, 0xff], 3)).toThrow(/Wave 6/);
});

test('every imported song and jingle reads to its end or to an exact loop', () => {
  const kinds = { song: 0, jingle: 0, variant: 0 };
  for (const id of SONG_IDS) {
    const { entry } = songSource(id),
      song = importedSong(id);
    kinds[entry.of ? 'variant' : entry.jingle ? 'jingle' : 'song']++;
    expect(song.channels.length).toBeGreaterThan(0);
    for (const c of song.channels) {
      expect(c.events.some((e) => e.u > 0)).toBe(true);
      for (const e of c.events) {
        if (e.u !== undefined) expect(e.u >= 1 && e.u <= 255).toBe(true);
        if (e.k === 'note') expect(e.key >= 0 && e.key < 96).toBe(true);
      }
      expect(c.loop).toBeLessThan(c.events.length);
    }
  }
  // 49 songs have a header in Yellow, two more are in the ROM without one.
  expect(kinds).toEqual({ song: 51, jingle: 8, variant: 3 });
  expect(SONG_IDS.filter((id) => songSource(id).entry.orphan)).toEqual(['MUSIC_INTRO_BATTLE', 'MUSIC_UNUSED_SONG']);
  expect(SOURCE).toBe(`pret/pokeyellow@${SOURCE_COMMIT}`);
  expect(PITCHES).toHaveLength(12);
  expect(WAVES).toHaveLength(6);
  expect(DRUMS).toHaveLength(19);
  expect(DRUMS[4]).toEqual([
    [8, 8, 4, 55], [7, 8, 4, 54], [6, 8, 3, 53], [5, 8, 3, 52], [4, 8, 2, 51], [3, 8, 1, 50],
  ]);
});

test('loop points are exact: the list with its loop equals the data followed command by command', () => {
  for (const id of SONG_IDS) {
    const { code, channels, octave } = songSource(id),
      song = importedSong(id);
    channels.forEach(([chan, at], i) => {
      const { events, loop } = song.channels[i];
      if (loop < 0) {
        expect(unrolledChannel(code, at, chan, events.length + 50, octave)).toEqual(events);
        return;
      }
      // Three times round, compared with the plain walk of the same length.
      const lap = events.slice(loop),
        expected = [...events, ...lap, ...lap, ...lap];
      expect(unrolledChannel(code, at, chan, expected.length, octave)).toEqual(expected);
      expect(lap.some((e) => e.u > 0)).toBe(true);
    });
  }
});

test('loop lengths counted by hand in the source files', () => {
  const units = (id, chan) => {
    const c = importedSong(id).channels.find((x) => x.chan === chan),
      sum = (list) => list.reduce((n, e) => n + (e.u || 0), 0);
    return c.loop < 0 ? [sum(c.events), 0] : [sum(c.events.slice(0, c.loop)), sum(c.events.slice(c.loop))];
  };
  // Pallet Town, channels 2 and 3: 256 sixteenths between .mainloop and the loop command, speed 12.
  expect(units('MUSIC_PALLET_TOWN', 2)).toEqual([0, 256 * 12]);
  expect(units('MUSIC_PALLET_TOWN', 3)[1]).toBe(256 * 12);
  // Lavender, channel 2: four notes of four sixteenths, for ever.
  expect(units('MUSIC_LAVENDER', 2)[1]).toBe(16 * 12);
  // The Mansion on Cinnabar, channel 1: a figure of 21 sixteenths 14 times, then 51 more.
  expect(units('MUSIC_CINNABAR_MANSION', 1)[1]).toBe((21 * 14 + 51) * 12);
  // The healed jingle has no loop: 20 sixteenths in every channel.
  for (const chan of [1, 2, 3]) expect(units('MUSIC_PKMN_HEALED', chan)).toEqual([240, 0]);
});

test('every cue the game can ask for is in the import, looping exactly when the cue table says so', () => {
  for (const [id, cue] of Object.entries(CUES)) {
    const song = importedSong(id);
    expect(song, id).not.toBeNull();
    expect(song.channels.some((c) => c.loop >= 0), id).toBe(cue.loop);
  }
  expect(importedSong('MUSIC_TYPO')).toBeNull();
});

// With the pinned sources at hand (the importer's cache or YELLOW_MUSIC_SOURCE), assemble them
// again: the committed data must be exactly what the importer writes.
const source = [process.env.YELLOW_MUSIC_SOURCE, path.join(tmpdir(), `yellow-music-${SOURCE_COMMIT.slice(0, 12)}`)].find(
  (dir) => dir && existsSync(path.join(dir, 'audio/music/pallettown.asm')),
);
test.skipIf(!source)('the committed data is what the importer writes from the pinned source', async () => {
  const data = await build(async (file) => readFileSync(path.join(source, file), 'utf8'));
  expect(serialize(data)).toBe(readFileSync(DATA_PATH, 'utf8'));
});
