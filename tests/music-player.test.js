import { expect, test } from 'bun:test';
import { CuePlayer, cueSeconds } from '../src/music/player.js';
import { CUES } from '../src/music/cues.js';
import { FRAME_RATE } from '../src/music/yellow/timing.js';
import { FakeAudioContext } from './fixtures/music-fake-audio.js';

function stage() {
  const ctx = new FakeAudioContext(),
    sound = { ctx, muted: false, main: ctx.createGain() },
    music = new CuePlayer(sound, () => ctx.currentTime);
  const run = (seconds) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      ctx.advance(1 / 60);
      music.tick();
    }
  };
  return { ctx, sound, music, run };
}
const starts = (ctx, from = 0) => ctx.started.filter((n) => n.startTime >= from);

test('a bed plays through the chip voices, keeps playing across places that share it, and restarts on a change', () => {
  const { ctx, music, run } = stage();
  music.select('town.viridian');
  run(1);
  const first = music.lanes.bgm.track;
  expect(music.status().bgm).toEqual({ id: 'MUSIC_CITIES1', source: 'yellow', started: true });
  expect(starts(ctx).length).toBeGreaterThan(5);
  music.select('town.pewter');
  run(0.5);
  expect(music.lanes.bgm.track).toBe(first);
  music.select('route.1');
  expect(first.dead).toBe(true);
  expect(music.lanes.bgm.track).not.toBe(first);
  expect(music.status().recent.map((c) => c.id)).toEqual(['MUSIC_CITIES1', 'MUSIC_ROUTES1']);
  expect(music.status().recent.every((c) => c.lane === 'bgm' && c.source === 'yellow')).toBe(true);
});

test('mute and a locked context start nothing; unmute starts the selected song', () => {
  const { ctx, sound, music, run } = stage();
  sound.muted = true;
  music.select('town.pallet');
  run(0.5);
  expect(music.status().bgm).toEqual({ id: 'MUSIC_PALLET_TOWN', source: 'yellow', started: false });
  expect(ctx.started).toHaveLength(0);
  sound.muted = false;
  run(0.5);
  expect(music.status().bgm.started).toBe(true);
  const track = music.lanes.bgm.track;
  sound.muted = true;
  music.tick();
  expect(track.dead).toBe(true);
  expect(music.status().bgm.started).toBe(false);
  ctx.state = 'suspended';
  sound.muted = false;
  music.tick();
  expect(music.status().bgm.started).toBe(false);
  const locked = new CuePlayer({ ctx: null, muted: false });
  locked.select('title');
  expect(locked.status()).toMatchObject({ base: 'MUSIC_TITLE_SCREEN', context: 'locked', bgm: { started: false } });
});

test('the lengths of the cues that end come from the songs themselves', () => {
  expect(cueSeconds('MUSIC_PKMN_HEALED')).toBeCloseTo(135 / FRAME_RATE, 6);
  // An effect lasts as long as its data, plus the moment its last note needs to fade.
  for (const [id, frames] of [['SFX_GET_KEY_ITEM', 120], ['SFX_GET_ITEM_1', 72], ['SFX_LEVEL_UP', 132], ['SFX_CAUGHT_MON', 144]]) {
    expect(cueSeconds(id)).toBeGreaterThanOrEqual(frames / FRAME_RATE);
    expect(cueSeconds(id)).toBeLessThan(frames / FRAME_RATE + 0.25);
  }
  // One ball of the machine every 30 frames, as the game spaces them.
  expect(cueSeconds('SFX_HEALING_MACHINE')).toBeCloseTo(30 / FRAME_RATE, 6);
  // The flute's trailing rest is not waited for.
  expect(cueSeconds('SFX_POKEFLUTE')).toBeCloseTo(432 / FRAME_RATE, 6);
  expect(cueSeconds('MUSIC_PALLET_TOWN')).toBe(Infinity);
  for (const [id, cue] of Object.entries(CUES)) expect(Number.isFinite(cueSeconds(id)), id).toBe(!cue.loop);
});

test('a heal: one machine sound per ball, the healed jingle once, the bed silent meanwhile and back afterwards', () => {
  const { music, run } = stage();
  music.select('room.center');
  run(1);
  const bed = music.lanes.bgm.track;
  music.events(['SFX_HEALING_MACHINE', 'SFX_HEALING_MACHINE', 'SFX_HEALING_MACHINE', 'MUSIC_PKMN_HEALED']);
  expect(bed.dead).toBe(true);
  expect(music.status().bgm).toBeNull();
  run(3 * (30 / FRAME_RATE) + 0.2);
  expect(music.status().event.id).toBe('MUSIC_PKMN_HEALED');
  expect(music.status().bgm).toBeNull();
  run(135 / FRAME_RATE);
  expect(music.status().event).toBeNull();
  expect(music.status().bgm).toEqual({ id: 'MUSIC_POKECENTER', source: 'yellow', started: true });
  const events = music.status().recent.filter((c) => c.lane === 'event').map((c) => c.id);
  expect(events).toEqual(['SFX_HEALING_MACHINE', 'SFX_HEALING_MACHINE', 'SFX_HEALING_MACHINE', 'MUSIC_PKMN_HEALED', null]);
});

test('a fanfare that does not stop the music takes its three channels from the bed and gives them back', () => {
  const { ctx, music, run } = stage();
  music.select('route.1');
  run(1);
  const bed = music.lanes.bgm.track,
    at = ctx.currentTime;
  music.events(['SFX_GET_ITEM_1']);
  expect(music.lanes.bgm.track).toBe(bed);
  const from = music.lanes.event.track.t0,
    to = from + cueSeconds('SFX_GET_ITEM_1');
  expect(from).toBeGreaterThanOrEqual(at);
  for (const c of [0, 1, 2]) expect(bed.channels[c].gain.events).toEqual([['set', 0, from], ['set', 1, to]]);
  expect(bed.channels[3].gain.events).toEqual([]); // the drums go on
  run(2);
  expect(music.status().event).toBeNull();
  expect(music.lanes.bgm.track).toBe(bed);
  expect(bed.dead).toBe(false);
  // No note of the bed's three voices is started inside the fanfare (the few that were already
  // scheduled ahead are silenced by the channel gain); they start again after it.
  const voice = (n) => bed.channels.indexOf(n.to[0].to?.[0] ?? n.to[0]);
  const bedNotes = ctx.started.filter((n) => n.kind === 'oscillator' && voice(n) >= 0 && voice(n) < 3);
  expect(bedNotes.filter((n) => n.startTime >= from + 0.4 && n.startTime < to)).toHaveLength(0);
  expect(bedNotes.filter((n) => n.startTime >= to).length).toBeGreaterThan(3);
});

test('a fanfare that began while the sound was off is joined where it is, not played from the top', () => {
  const ctx = new FakeAudioContext(),
    sound = { ctx: null, muted: false, main: ctx.createGain() },
    music = new CuePlayer(sound, () => ctx.currentTime);
  music.events(['SFX_CAUGHT_MON']);
  ctx.advance(1);
  sound.ctx = ctx;
  music.tick();
  const track = music.lanes.event.track;
  expect(track.t0).toBeCloseTo(ctx.currentTime + 0.03 - Math.round(FRAME_RATE) / FRAME_RATE, 6);
  expect(ctx.started.every((n) => n.startTime >= ctx.currentTime)).toBe(true);
  expect(ctx.started.length).toBeGreaterThan(0);
});

test('an encounter preview gives way to the fight on input or after its time', () => {
  const { music, run } = stage();
  music.previewUntilInput('encounter.rival', 1.4);
  music.select('battle.rival');
  run(0.5);
  expect(music.status().bgm.id).toBe('MUSIC_MEET_RIVAL');
  music.endPreview();
  expect(music.status().bgm.id).toBe('MUSIC_TRAINER_BATTLE');
  music.previewUntilInput('encounter.jessie-james', 1);
  run(1.1);
  expect(music.status().bgm.id).toBe('MUSIC_TRAINER_BATTLE');
});

test('the music-pack feature is gone: no loader, no picker, no message, no mention', async () => {
  const { existsSync, readFileSync, readdirSync } = await import('node:fs');
  const root = new URL('../', import.meta.url),
    read = (file) => readFileSync(new URL(file, root), 'utf8');
  for (const file of ['src/music/local-pack.js', 'src/music/stand-in.js', 'docs/LOCAL-CUE-PACK.md'])
    expect(existsSync(new URL(file, root)), file).toBe(false);
  const prose = /local.?pack|cue.?pack|music.?pack|stand-in score|synthesized stand-in/i,
    names = /packCount|packMessage|packCues|importPack|resetPack|setPack|music-files|music-reset|local-music/;
  const files = [
    'src/main.js', 'src/sound.js', 'src/interface.js', 'src/ui/pages.js', 'src/locales/system/copy.en.json',
    'src/locales/ui/copy.en.json', 'public/NOTICE.txt', 'README.md', 'TESTING.md', 'tools/qa-music.html',
    'docs/YELLOW-MUSIC.md', 'docs/MUSIC.md', 'docs/yellow-cue-ids.tsv',
    ...readdirSync(new URL('src/music/', root)).filter((f) => f.endsWith('.js')).map((f) => `src/music/${f}`),
  ];
  for (const file of files) {
    expect(read(file).match(prose)?.[0], file).toBeUndefined();
    expect(read(file).match(names)?.[0], file).toBeUndefined();
  }
  // The catalogs keep no message of the old interface, and the player reports no pack.
  const system = JSON.parse(read('src/locales/system/copy.en.json'));
  expect(system.music).toBeUndefined();
  expect(system.localPack).toBeUndefined();
  const { music } = stage();
  expect(Object.keys(music.status()).sort()).toEqual(['base', 'bgm', 'context', 'event', 'muted', 'recent']);
  expect(music.pack).toBeUndefined();
  // What the notices say about the music.
  expect(read('public/NOTICE.txt')).toContain('The music is adapted from the soundtrack of the original Game Boy game');
  expect(system.notices.fanProject).toContain('every song is altered for parody');
});
