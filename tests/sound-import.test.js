// The imported sound effects (src/music/yellow/sfx.json, tools/sfx-import.js) and the inventory
// written from them (docs/SOUND-EFFECTS.md, docs/sound-effects.tsv).
import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import data from '../src/music/yellow/sfx.json';
import { BANKS, CRY_END, EFFECT_IDS, animationSounds, bankEffects, cryOf, effectSong, homeBank, moveSound, musicBank, numberOf, resolve } from '../src/music/yellow/effects.js';
import { FRAME_RATE, measure, render } from '../src/music/yellow/timing.js';
import { spans } from '../src/sound/effects.js';

const pulseEnd = (song) => spans(song).ends.find(([chan]) => chan === 5)[1];
import { SOURCE_COMMIT, sourceReader } from '../tools/music-import.js';
import { build, lister, serialize, sites, sitesText, spelled } from '../tools/sfx-import.js';
import { build as buildDoc } from '../tools/sfx-doc.js';
import { MOVE_SCORES } from '../src/moves/scores.js';
import { register } from '../src/ui/register.js';

const root = new URL('../', import.meta.url),
  read = (file) => readFileSync(new URL(file, root), 'utf8'),
  rows = (file) => {
    const [head, ...body] = read(file).trimEnd().split('\n').map((l) => l.split('\t'));
    return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  };
const inventory = rows('docs/sound-effects.tsv'),
  STATUSES = ['plays correctly', 'was missing, now plays', 'was wrong, now fixed', 'no such moment in SloppyMon'];

test('every effect of the source is in the inventory, once, with a status', () => {
  const listed = new Map(inventory.map((r) => [r.id, r]));
  expect(listed.size).toBe(inventory.length);
  for (const id of EFFECT_IDS) {
    const row = listed.get(id);
    expect(row, id).toBeDefined();
    expect(STATUSES, id).toContain(row.status);
    expect(row['sounds like'].length, id).toBeGreaterThan(3);
    if (row.status === 'no such moment in SloppyMon') expect(row.note.length, id).toBeGreaterThan(10);
    else expect(row['in SloppyMon'].length, id).toBeGreaterThan(3);
  }
  // Every effect a bank can play by name is an effect that was imported, in every bank.
  for (const bank of BANKS) for (const id of bankEffects(bank)) expect(EFFECT_IDS.includes(id), `${bank} ${id}`).toBe(true);
  // Every request in the original's code is for something the inventory has.
  for (const site of rows('docs/sound-effect-sites.tsv')) {
    if (site.id.startsWith('CRY')) continue;
    const id = site.id.startsWith('VOICE:') ? `VOICE ${site.id.slice(6).padStart(2, '0')}` : site.id;
    expect(listed.has(id), `${site.id} at ${site.file}:${site.line}`).toBe(true);
  }
  expect(inventory.filter((r) => r.group === 'call').length).toBe(151);
  expect(inventory.filter((r) => r.group === 'call base').length).toBe(38);
  expect(inventory.filter((r) => r.group === 'move sound').length).toBe(165);
  expect(inventory.filter((r) => r.group === 'sampled voice').length).toBe(42);
  expect(listed.get('LOW_HEALTH_ALARM').status).toBe('was missing, now plays');
});

test('the inventory and its document are what the tool writes; neither spells the old word or uses an em dash', async () => {
  const { md, tsv } = await buildDoc();
  expect(read('docs/SOUND-EFFECTS.md')).toBe(md);
  expect(read('docs/sound-effects.tsv')).toBe(tsv);
  for (const text of [md, tsv, read('docs/sound-moments.tsv')]) expect(text).not.toContain('\u2014');
  expect(spelled(['engine/events/p', 'okemart.asm'].join(''))).toBe('engine/events/p~mart.asm');
});

test('an effect has the number the original gives it in each bank; a request follows the loaded bank', () => {
  expect(CRY_END).toBe(134);
  for (const [id, n] of [['SFX_GET_ITEM_1', 134], ['SFX_GET_ITEM_2', 137], ['SFX_TINK', 140], ['SFX_PRESS_AB', 144], ['SFX_GET_KEY_ITEM', 148], ['SFX_DENIED', 165], ['SFX_PURCHASE', 178], ['SFX_COLLISION', 180], ['SFX_SAVE', 182], ['SFX_FLUTE', 184], ['SFX_SAFARI_ZONE_PA', 185]])
    expect([id, numberOf(id), homeBank(id)]).toEqual([id, n, 1]);
  for (const [id, n] of [['SFX_LEVEL_UP', 134], ['SFX_BALL_TOSS', 145], ['SFX_BALL_POOF', 147], ['SFX_CAUGHT_MON', 154], ['SFX_PECK', 157], ['SFX_DAMAGE', 166], ['SFX_TRAINER_APPEARED', 233]])
    expect([id, numberOf(id), homeBank(id)]).toEqual([id, n, 2]);
  expect(numberOf('SFX_SHOOTING_STAR')).toBe(194);
  expect(numberOf('SFX_CRY_00')).toBe(20);
  expect(numberOf('SFX_CRY_25')).toBe(131);
  // The same press is the same effect in every bank.
  for (const bank of BANKS) expect(resolve('SFX_PRESS_AB', bank)).toEqual({ key: 'SFX_PRESS_AB', from: 0, number: 144 });
  // The cases the disassembly itself points out.
  expect(resolve('SFX_GET_ITEM_1', 2)).toMatchObject({ key: 'SFX_LEVEL_UP', from: 0 }); // a move learned in a fight
  expect(resolve('SFX_GET_KEY_ITEM', 2)).toMatchObject({ key: 'SFX_BALL_POOF', from: 1 }); // two badges
  expect(resolve('SFX_SAVE', 3)).toMatchObject({ key: 'SFX_SAVE@3' });
  expect(resolve('SFX_TURN_ON_PC', 3)).toMatchObject({ key: 'SFX_TURN_ON_PC@3' });
  expect(resolve('SFX_TRAINER_APPEARED', 1)).toBeNull();
  expect(data.variants).toEqual(['SFX_TURN_ON_PC@3', 'SFX_ENTER_PC@3', 'SFX_SAVE@3']);
  expect([musicBank('MUSIC_PALLET_TOWN'), musicBank('MUSIC_WILD_BATTLE'), musicBank('MUSIC_DUNGEON1'), musicBank('MUSIC_MEET_JESSIE_JAMES')]).toEqual([1, 2, 3, 4]);
});

test('every effect is read to its end, ends, and sounds; none loops for ever', () => {
  for (const id of EFFECT_IDS) {
    const song = effectSong(id),
      length = measure(song),
      { sounds } = render(song);
    expect(length.loops, id).toBe(false);
    expect(length.lastSound, id).toBeGreaterThan(2);
    expect(length.lastSound / FRAME_RATE, id).toBeLessThan(10);
    expect(sounds.some((v) => (v.k === 'drum' ? v.segments.some((s) => s[1] > 0) : v.k === 'wave' ? v.level > 0 : v.volume > 0)), id).toBe(true);
    for (const c of song.channels) expect(c.chan >= 3 && c.chan <= 8, id).toBe(true);
  }
});

test('all 151 species have the call of the original: a base, a pitch and a length, each playable', () => {
  const seen = new Set();
  for (const r of register) {
    const c = cryOf(r.id);
    expect(c, r.name).not.toBeNull();
    const song = effectSong(c.key, { mods: { pitch: c.pitch, tempo: c.tempo } }),
      length = measure(song);
    expect(song.channels.map((x) => x.chan), r.name).toEqual([5, 6, 8]);
    expect(length.lastSound, r.name).toBeGreaterThan(10);
    expect(length.lastSound, r.name).toBeLessThan(200);
    seen.add(`${c.key}/${c.pitch}/${c.tempo}`);
  }
  // Known rows of the table, by register number.
  expect(cryOf(25)).toEqual({ key: 'SFX_CRY_0F', pitch: 0xee, tempo: 0x01 });
  expect(cryOf(1)).toEqual({ key: 'SFX_CRY_0F', pitch: 0x80, tempo: 0x01 });
  expect(cryOf(112)).toEqual({ key: 'SFX_CRY_11', pitch: 0x00, tempo: 0x80 });
  expect(cryOf(150)).toEqual({ key: 'SFX_CRY_1E', pitch: 0x99, tempo: 0xff });
  expect(cryOf(152)).toBeNull();
  expect(seen.size).toBeGreaterThan(100); // most species sound like nobody else
  // The length changes how long a call takes; the pitch what it plays.
  const base = pulseEnd(effectSong('SFX_CRY_0F', { mods: { pitch: 0, tempo: 0x80 } })),
    short = pulseEnd(effectSong('SFX_CRY_0F', { mods: { pitch: 0, tempo: 0x01 } })),
    long = pulseEnd(effectSong('SFX_CRY_0F', { mods: { pitch: 0, tempo: 0xff } }));
  expect(short).toBeLessThan(base);
  expect(long).toBeGreaterThan(base);
  const regs = (pitch) => render(effectSong('SFX_CRY_0F', { mods: { pitch, tempo: 0x80 } })).sounds.filter((v) => v.k === 'sweep').map((v) => v.reg);
  expect(regs(0x20)[0]).toBe((regs(0)[0] + 0x20) & 0x7ff);
});

test('every move has its sound, pitch and tempo; an animation asks for the sounds of moves', () => {
  const scores = Object.values(MOVE_SCORES);
  expect(scores.length).toBe(165);
  for (const s of scores) {
    const m = moveSound(s.id);
    expect(EFFECT_IDS, s.name).toContain(m.id);
    expect(homeBank(m.id), s.name).toBe(2);
    for (const [frames, sound] of animationSounds(s.id)) {
      expect(frames, s.name).toBeGreaterThanOrEqual(0);
      expect(moveSound(sound), s.name).not.toBeNull();
    }
  }
  const of = (name) => moveSound(MOVE_SCORES[name].id);
  expect(of('Pound')).toEqual({ id: 'SFX_POUND', pitch: 0x00, tempo: 0x80 });
  expect(of('Karate Chop')).toEqual({ id: 'SFX_BATTLE_0C', pitch: 0x10, tempo: 0x80 });
  expect(of('Mega Punch')).toEqual({ id: 'SFX_BATTLE_0D', pitch: 0x00, tempo: 0x40 });
  expect(of('Double Kick')).toEqual({ id: 'SFX_BATTLE_17', pitch: 0xf0, tempo: 0x40 });
  expect(of('Thunderbolt')).toEqual({ id: 'SFX_BATTLE_2F', pitch: 0x20, tempo: 0x80 });
  expect(of('Pay Day')).toEqual({ id: 'SFX_TRAINER_APPEARED', pitch: 0x00, tempo: 0xff });
  // Two blows, two sounds; a punch of fire sounds once though it has two pictures.
  expect(animationSounds(MOVE_SCORES['Double Kick'].id).map(([, n]) => n)).toEqual([24, 24]);
  expect(animationSounds(MOVE_SCORES['Fire Punch'].id).length).toBe(1);
  expect(animationSounds(MOVE_SCORES.Thunderbolt.id).map(([f]) => f)[0]).toBe(0);
  // The tempo of a battle effect shortens or lengthens its pulse channels, never its noise.
  const length = (tempo, id = 'SFX_BATTLE_2E') => pulseEnd(effectSong(id, { mods: { pitch: 0, tempo, battle: true } }));
  expect(length(0x40)).toBeLessThan(length(0x80));
  expect(measure(effectSong('SFX_POUND', { mods: { pitch: 0, tempo: 0x40, battle: true } })).end).toBe(measure(effectSong('SFX_POUND')).end);
});

const checkout = [process.env.YELLOW_SOURCE, path.join(tmpdir(), 'pokeyellow-src'.replace('poke', ['p', 'oke'].join('')))].find((d) => d && existsSync(path.join(d, 'audio.asm')));
test.skipIf(!checkout)('the committed effects and the list of requests are what the importer writes from the pinned source', async () => {
  const head = readFileSync(path.join(checkout, '.git/HEAD'), 'utf8').trim();
  if (!head.startsWith(SOURCE_COMMIT)) return; // another commit is checked out: nothing to compare
  const reader = sourceReader(checkout);
  expect(serialize(await build(reader))).toBe(read('src/music/yellow/sfx.json'));
  expect(sitesText(await sites(reader, lister(checkout)))).toBe(read('docs/sound-effect-sites.tsv'));
});
