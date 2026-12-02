import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { SONG_IDS, importedSong, registerOf } from '../src/music/yellow/sequence.js';
import { QUIRKS, bend, quirkedSong, quirksOf, shapeOf } from '../src/music/quirks.js';
import { Sequencer, measure, render } from '../src/music/yellow/timing.js';
import { CUES } from '../src/music/cues.js';

const stream = (song) => JSON.stringify(song.channels);

test('every imported song has a quirk of its own and no song is left as imported', () => {
  expect(Object.keys(QUIRKS)).toEqual(SONG_IDS);
  const seen = new Map();
  for (const id of SONG_IDS) {
    const imported = importedSong(id),
      before = stream(imported),
      quirked = quirkedSong(id);
    expect(stream(quirked), id).not.toBe(before);
    expect(stream(imported), `${id}: the import itself must stay untouched`).toBe(before);
    // What reaches the voices differs too, not only the lists.
    expect(JSON.stringify(render(quirked, 4000).sounds), id).not.toBe(JSON.stringify(render(imported, 4000).sounds));
    if (typeof QUIRKS[id] === 'string') {
      expect(quirksOf(id)).toBe(QUIRKS[QUIRKS[id]]);
      continue;
    }
    const spec = JSON.stringify(QUIRKS[id]);
    expect(seen.get(spec), `${id} has the same quirks as ${seen.get(spec)}`).toBeUndefined();
    seen.set(spec, id);
    expect(QUIRKS[id].length >= 1 && QUIRKS[id].length <= 3).toBe(true);
  }
  expect(quirkedSong('MUSIC_PALLET_TOWN')).toBe(quirkedSong('MUSIC_PALLET_TOWN'));
  expect(quirkedSong('MUSIC_TYPO')).toBeNull();
});

test('a quirk never changes the length of a loop, and every length stays one the engine can count', () => {
  for (const id of SONG_IDS) {
    const imported = importedSong(id),
      quirked = quirkedSong(id);
    for (const c of quirked.channels) {
      const original = imported.channels.find((x) => x.chan === c.chan);
      if (original) expect(shapeOf(c).loop, `${id} channel ${c.chan}`).toBe(shapeOf(original).loop);
      expect(c.loop).toBeLessThan(c.events.length);
      for (const e of c.events) {
        if (e.u !== undefined) expect(Number.isInteger(e.u) && e.u >= 1 && e.u <= 255, `${id} length ${e.u}`).toBe(true);
        if (e.k === 'note') expect(() => registerOf(e.key)).not.toThrow();
        if (e.k === 'tempo') expect(e.value >= 1 && e.value <= 0xffff).toBe(true);
      }
    }
    // A song that ended still ends, a song that looped still loops.
    expect(measure(quirked).loops, id).toBe(measure(imported).loops);
  }
});

test('the channels of a quirked song stay together for ever', () => {
  for (const id of SONG_IDS) {
    const seq = new Sequencer(quirkedSong(id)),
      looping = seq.tracks.filter((t) => t.channel.loop >= 0);
    if (!looping.length) continue;
    for (let frame = 0; looping.some((t) => t.lapFrames.length < 9); ) seq.advance((frame += 3000), () => {});
    const byLength = new Map();
    for (const t of looping) {
      const units = shapeOf(t.channel).loop;
      byLength.set(units, [...(byLength.get(units) || []), t.lapFrames[8] - t.lapFrames[0]]);
    }
    for (const spans of byLength.values()) expect(Math.max(...spans) - Math.min(...spans), id).toBeLessThanOrEqual(1);
  }
});

test('battle and encounter songs stay tight: no swing, no missed beats, at most a few percent of tempo', () => {
  const tight = Object.keys(CUES).filter((id) => /BATTLE|MEET_|RIVAL/.test(id));
  expect(tight.length).toBeGreaterThanOrEqual(12);
  for (const id of tight) {
    const names = quirksOf(id).map((q) => q[0]);
    expect(names.some((n) => ['swing', 'miss', 'sag'].includes(n)), id).toBe(false);
    for (const q of quirksOf(id)) if (q[0] === 'lean') expect(q[1] > 0 && q[1] <= 4, id).toBe(true);
  }
  // Lavender and the Tower are bent in pitch and slowed, never made to stumble.
  for (const id of ['MUSIC_LAVENDER', 'MUSIC_POKEMON_TOWER'])
    expect(quirksOf(id).map((q) => q[0]).sort()).toEqual(['lean', 'sag', 'wobble']);
});

test('each kind of quirk does what its line says', () => {
  const song = importedSong('MUSIC_PALLET_TOWN'),
    lead = (s) => s.channels.find((c) => c.chan === 2),
    notes = (c) => c.events.filter((e) => e.k === 'note');
  // lean: 160 → 160 × 100 / 104, so the loop of 1920 frames becomes shorter.
  const fast = bend(song, [['lean', 4]]);
  expect(fast.channels[0].events.find((e) => e.k === 'tempo').value).toBe(154);
  expect(measure(fast).channels[1].laps[0]).toBe(Math.round((3072 * 154) / 256));
  // swing: pairs of 24 become 30 and 18, bars keep their length.
  const swung = bend(song, [['swing', 48, 6]]);
  expect(lead(swung).events.slice(0, 4).map((e) => e.u)).toEqual([30, 18, 30, 18]);
  expect(shapeOf(lead(swung))).toEqual(shapeOf(lead(song)));
  // kazoo: every note of the voice gets the thin duty.
  expect(new Set(notes(lead(bend(song, [['kazoo', 'lead', 0]]))).map((e) => e.duty))).toEqual(new Set([0]));
  // slide, wobble, sag mark the long notes only.
  const slid = notes(lead(bend(song, [['slide', 'lead', 72, -200, 7]])));
  expect(slid.every((e) => !!e.bend === e.u >= 72)).toBe(true);
  expect(slid.filter((e) => e.bend).length).toBeGreaterThan(5);
  expect(notes(lead(bend(song, [['wobble', 'lead', 96, 45, 5]]))).filter((e) => e.wobble).every((e) => e.u >= 96)).toBe(true);
  // droop: exactly one note, the one that ends on the loop's bar line.
  const drooped = lead(bend(song, [['droop', 'lead', -300, 20]]));
  expect(drooped.events.filter((e) => e.droop)).toHaveLength(1);
  expect(drooped.events.at(-1).droop).toEqual({ cents: -300, frames: 20 });
  // oops and hiccup split a note in two that together keep its length.
  for (const [name, semis] of [['oops', 1], ['hiccup', 12]]) {
    const before = lead(song).events,
      after = lead(bend(song, [[name, 'lead', 4, semis, 48]])).events;
    expect(after.length).toBeGreaterThan(before.length);
    const i = after.findIndex((e, k) => e.key !== before[k]?.key);
    expect(after[i].key).toBe(before[i].key + semis);
    expect(after[i].u + after[i + 1].u).toBe(before[i].u);
    expect(after[i + 1].key).toBe(before[i].key);
  }
  // walk: a repeated bass pitch steps away on every second repeat.
  const routes = importedSong('MUSIC_ROUTES4'),
    walked = bend(routes, [['walk', 'bass', 2]]).channels[2].events.filter((e) => e.k === 'note'),
    still = routes.channels[2].events.filter((e) => e.k === 'note');
  expect(still.slice(0, 4).map((e) => e.key)).toEqual([40, 40, 40, 40]);
  expect(walked.slice(0, 4).map((e) => e.key)).toEqual([40, 42, 40, 42]);
  // tick: a song without drums gets a fourth channel cut like the tempo channel; one with drums keeps its own.
  const ticked = bend(song, [['tick', 'cowbell', 96, 48]]),
    added = ticked.channels.find((c) => c.chan === 4);
  expect(shapeOf(added)).toEqual(shapeOf(ticked.channels[0]));
  expect(added.events.filter((e) => e.k === 'drum').length).toBe((shapeOf(added).intro + shapeOf(added).loop) / 96);
  let pos = 0;
  for (const e of added.events) {
    if (e.k === 'drum') expect(pos % 96).toBe(48);
    pos += e.u;
  }
  // miss: drums inside the window become rests of the same length.
  const cities = importedSong('MUSIC_CITIES1'),
    missed = bend(cities, [['miss', 3072, 2976, 96]]).channels[3];
  expect(shapeOf(missed)).toEqual(shapeOf(cities.channels[3]));
  expect(missed.events.filter((e) => e.k === 'rest').length).toBeGreaterThan(0);
  // Unknown quirks and quirks that find nothing to do fail loudly.
  expect(() => bend(song, [['glitter']])).toThrow(/Unknown quirk/);
  expect(() => bend(song, [['miss', 3072, 0, 48]])).toThrow();
  expect(() => bend(importedSong('SFX_GET_ITEM_1'), [['lean', 3]])).toThrow(/no tempo/);
  expect(() => bend(importedSong('MUSIC_CINNABAR_MANSION'), [['swing', 48, 6]])).toThrow(/cannot swing/);
});

// The table for people: one row per song, in the order of QUIRKS, in plain words.
const TITLES = [
  'Pallet Town', 'Center', 'Gym', 'Cities, first tune', 'Cities, second tune', 'Celadon', 'Cinnabar', 'Vermilion',
  'Lavender', 'S.S. Anne', 'Professor Oak appears', 'Rival appears', 'Museum guide', 'Safari Zone', 'Healed',
  'Routes, first tune', 'Routes, second tune', 'Routes, third tune', 'Routes, fourth tune', 'Indigo Plateau',
  'Gym leader battle', 'Trainer battle', 'Wild battle', 'Final battle', 'Trainer defeated', 'Wild defeated',
  'Gym leader defeated', 'Title screen', 'Credits', 'Hall of Fame', 'Oak\'s Lab', 'Jigglypuff\'s song', 'Bicycle',
  'Surfing', 'Game Corner', 'Yellow intro', 'Dungeon, first tune', 'Dungeon, second tune', 'Dungeon, third tune',
  'Mansion on Cinnabar', 'Tower in Lavender', 'Silph Co.', 'Evil trainer appears', 'Female trainer appears',
  'Male trainer appears', 'Surfing minigame', 'Jessie and James appear', 'Yellow\'s unused song', 'Printer',
  'Intro battle', 'Unused song', 'Healing machine', 'Key item', 'Item', 'Caught', 'Register page added', 'Level up',
  'Flute', 'Badge poof', 'Rival, alternate start', 'Rival, alternate tempo', 'Cities, first tune, alternate tempo',
];
test('docs/MUSIC.md has one plain line per song, in order, without the franchise word or a long dash', () => {
  const text = readFileSync(new URL('../docs/MUSIC.md', import.meta.url), 'utf8'),
    table = text.slice(text.indexOf('## Every song and its twist'), text.indexOf('## Limits')),
    rows = table.split('\n').filter((line) => line.startsWith('| ') && !line.startsWith('| Song') && !line.startsWith('| ---'));
  expect(TITLES).toHaveLength(SONG_IDS.length);
  expect(rows.map((row) => row.split('|')[1].trim())).toEqual(TITLES);
  for (const row of rows) {
    const cells = row.split('|').slice(1, -1).map((c) => c.trim());
    expect(cells).toHaveLength(3);
    expect(cells[2].length).toBeGreaterThan(15);
  }
  expect(text).not.toMatch(/pok[eé]/i);
  expect(text).not.toMatch(/[\u2014\u2013]/);
});
