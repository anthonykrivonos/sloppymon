// Every call, every move sound and every effect is what the original's engine writes to the
// sound chip: the same notes on the same frames at the same pitch, envelope and duty, the same
// turns of a rotating duty, the same wavering of a note. The reference
// (tests/fixtures/yellow-sound-registers.json) is an emulator's log of the original's own
// code playing each one (tools/sound-reference); the Sequencer's events are put in the same
// form and compared.
import { expect, test } from 'bun:test';
import reference from './fixtures/yellow-sound-registers.json';
import { Sequencer } from '../src/music/yellow/timing.js';
import { BANKS, CRY_END, CRY_FIRST, CRY_MOVES, bankEffects, cryOf, effectSong, moveSound, resolve } from '../src/music/yellow/effects.js';
import { BATTLE_FIRST, BATTLE_LAST } from '../src/sound/effects.js';
import { differences, fromEvents } from '../tools/sound-reference/registers.js';

function played(song, call = false) {
  const seq = new Sequencer(song),
    events = [];
  seq.advance(Infinity, (e) => events.push(e));
  return fromEvents(events, { call });
}
const callOf = (dex, more = {}) => {
  const c = cryOf(dex);
  return played(effectSong(c.key, { mods: { pitch: c.pitch, tempo: c.tempo, ...more } }), true);
};

test('all 151 calls are note for note what the original plays, in the field and in a fight', () => {
  expect(Object.keys(reference.calls)).toHaveLength(151);
  const wrong = [];
  for (let dex = 1; dex <= 151; dex++) {
    const d = differences(reference.calls[dex], callOf(dex));
    if (d.length) wrong.push(`call ${dex}: ${d[0]}`);
    // (a call asked for while a battle song's bank is loaded is the same sound)
    expect(callOf(dex, { battle: false })).toEqual(callOf(dex));
  }
  expect(wrong).toEqual([]);
});

test("the last note of a call's first channel has the species' pitch and length too", () => {
  // Number 25: SFX_CRY_0F at pitch $EE, tempo $01. Its channel 5 ends with a note of 9 units
  // at 1600: with the pitch that is 1838, and at tempo $81 it lasts 5 frames, not 9.
  const here = callOf(25),
    last = here[5].n.at(-1);
  expect(last[1]).toBe(1600 + 0xee);
  expect(here.end5 - last[0]).toBe(5);
  expect(here.end5).toBe(reference.calls[25].end5);
  // Every call with a pitch of its own carries it on that note.
  let carried = 0;
  for (let dex = 1; dex <= 151; dex++) {
    const c = cryOf(dex),
      plain = played(effectSong(c.key, { mods: { pitch: 0, tempo: c.tempo } }), true)[5].n.at(-1)[1];
    if (c.pitch && callOf(dex)[5].n.at(-1)[1] === ((plain + c.pitch) & 0x7ff)) carried++;
    else if (c.pitch) throw new Error(`call ${dex} loses its pitch on the last note`);
  }
  expect(carried).toBeGreaterThan(100);
});

test('every move sound is note for note what the original plays', () => {
  const wrong = [];
  let checked = 0;
  for (let move = 1; move <= 165; move++) {
    if (CRY_MOVES.includes(move)) continue; // the user's call: the first test, with the move's modifiers added
    const m = moveSound(move),
      hit = resolve(m.id, 2),
      battle = hit.number >= BATTLE_FIRST && hit.number <= BATTLE_LAST,
      original = reference.moves[`${hit.number},${m.pitch},${m.tempo}`];
    expect(original, `move ${move} has a reference`).toBeTruthy();
    const d = differences(original, played(effectSong(hit.key, { from: hit.from, mods: battle ? { pitch: m.pitch, tempo: m.tempo, battle } : null })));
    if (d.length) wrong.push(`move ${move} ${m.id}: ${d[0]}`);
    checked++;
  }
  expect(wrong).toEqual([]);
  expect(checked).toBe(163);
});

test('a battle effect that wavers does so about its unmodified pitch, as the engine does', () => {
  // SFX_BATTLE_35 (moves 95 and 138): the vibrato rewrites the low byte the engine kept
  // before it added the move's pitch.
  const m = moveSound(95),
    hit = resolve(m.id, 2),
    here = played(effectSong(hit.key, { from: hit.from, mods: { pitch: m.pitch, tempo: m.tempo, battle: true } })),
    plain = played(effectSong(hit.key, { from: hit.from, mods: { pitch: 0, tempo: m.tempo, battle: true } }));
  expect(m.pitch).toBeGreaterThan(0);
  expect(here[5].n[0][1]).toBe(plain[5].n[0][1] + m.pitch);
  expect(here[5].s.length).toBeGreaterThan(10);
  expect(here[5].s).toEqual(plain[5].s);
});

test('every effect that sounds on the effect channels is note for note what the original plays', () => {
  const wrong = [];
  let checked = 0;
  for (const bank of BANKS)
    for (const id of bankEffects(bank)) {
      const hit = resolve(id, bank);
      if (!hit || (hit.number >= CRY_FIRST && hit.number < CRY_END)) continue;
      const original = reference.effects[`${bank}:${hit.number}`];
      if (!original) {
        expect(reference.notCompared, `${id} in bank ${bank}`).toContain(`${bank}:${hit.number}`);
        continue;
      }
      const battle = bank === 2 && hit.number >= BATTLE_FIRST && hit.number <= BATTLE_LAST,
        d = differences(original, played(effectSong(hit.key, { from: hit.from, mods: battle ? { pitch: 0, tempo: 0x80, battle } : null })));
      if (d.length) wrong.push(`${id} in bank ${bank}: ${d[0]}`);
      checked++;
    }
  expect(wrong).toEqual([]);
  expect(checked).toBeGreaterThan(140);
  expect(reference.notCompared.length).toBeLessThan(12);
});
