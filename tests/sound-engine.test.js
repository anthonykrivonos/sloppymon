// The rules of the original's sound engine, as src/sound/effects.js keeps them: what cuts
// what, what the music gives up, what a text waits for, the alarm, the banks.
import { expect, test } from 'bun:test';
import { EffectPlayer, repeated, spans } from '../src/sound/effects.js';
import { CuePlayer } from '../src/music/player.js';
import { effectSong, numberOf } from '../src/music/yellow/effects.js';
import { FRAME_RATE } from '../src/music/yellow/timing.js';
import { FakeAudioContext } from './fixtures/music-fake-audio.js';

function stage({ muted = false, locked = false } = {}) {
  const ctx = new FakeAudioContext(),
    sound = { ctx: locked ? null : ctx, muted, main: ctx.createGain() },
    clock = () => ctx.currentTime;
  sound.music = new CuePlayer(sound, clock);
  sound.effects = new EffectPlayer(sound, clock);
  const run = (seconds) => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / 120) {
      ctx.advance(1 / 120);
      sound.music.tick();
      sound.effects.tick();
    }
  };
  return { ctx, sound, fx: sound.effects, music: sound.music, run };
}
const frames = (n) => n / FRAME_RATE;
const last = (fx) => fx.recent.at(-1);

test('a lower or equal number takes a channel; a higher one is refused while it is held', () => {
  const { fx, run } = stage();
  expect(numberOf('SFX_PRESS_AB')).toBeLessThan(numberOf('SFX_SWITCH'));
  expect(fx.play('SFX_SWITCH', { why: 'a' }).ok).toBe(true);
  run(frames(3));
  expect(fx.play('SFX_COLLISION', { why: 'b' })).toEqual({ ok: false, why: 'SFX_SWITCH' });
  expect(last(fx)).toMatchObject({ id: 'SFX_COLLISION', why: 'b', refused: 'SFX_SWITCH' });
  expect(fx.play('SFX_PRESS_AB').ok).toBe(true); // lower: it cuts in
  expect(fx.status().channels).toEqual(['SFX_PRESS_AB', null, null, null]);
  expect(fx.play('SFX_PRESS_AB').ok).toBe(true); // equal: it starts again
  run(frames(17));
  expect(fx.status().channels).toEqual([null, null, null, null]);
  expect(fx.play('SFX_COLLISION').ok).toBe(true);
  // Another channel is nobody's business: a noise effect plays beside a pulse one.
  expect(fx.play('SFX_GO_INSIDE').ok).toBe(true);
  expect(fx.status().channels).toEqual(['SFX_COLLISION', null, null, 'SFX_GO_INSIDE']);
  // `force` is the game clearing the effect channels first.
  expect(fx.play('SFX_SAFARI_ZONE_PA', { force: true }).ok).toBe(true);
});

test('a call takes all four channels until its first has ended, and the music is silent under it', () => {
  const { fx, music, run, ctx } = stage();
  music.select('MUSIC_PALLET_TOWN');
  run(0.5);
  const bed = music.lanes.bgm.track,
    r = fx.cry(25, { why: 'test' });
  expect(r.ok).toBe(true);
  expect(last(fx)).toMatchObject({ id: 'SFX_CRY_0F', pitch: 0xee, tempo: 0x01, why: 'test' });
  expect(fx.status().channels).toEqual(['SFX_CRY_0F', 'SFX_CRY_0F', 'SFX_CRY_0F', 'SFX_CRY_0F']);
  expect(fx.play('SFX_PRESS_AB').ok).toBe(false); // nothing cuts a call but a call
  expect(fx.cry(1).ok).toBe(true);
  const at = ctx.currentTime;
  run(0.1);
  for (const c of [0, 1, 2, 3]) expect(bed.channels[c].gain.events.some(([kind, value, time]) => kind === 'set' && value === 0 && time >= at - 0.2), `channel ${c}`).toBe(true);
  run(3);
  expect(fx.status().channels).toEqual([null, null, null, null]);
  for (const c of [0, 1, 2, 3]) expect(bed.opens[c]).toBeLessThan(ctx.currentTime);
  expect(fx.cry(0).ok).toBe(false);
  expect(fx.cry(152).ok).toBe(false);
});

test('the alarm holds the first pulse channel against every effect but a call, and nothing waits while it sounds', () => {
  const { fx, music, run, ctx } = stage();
  music.select('MUSIC_WILD_BATTLE');
  run(0.3);
  expect(fx.bank).toBe(2);
  fx.alarm(true, 'red');
  fx.alarm(true, 'red'); // told again: nothing new
  expect(fx.recent.filter((e) => e.id === 'LOW_HEALTH_ALARM')).toEqual([{ id: 'LOW_HEALTH_ALARM', at: expect.any(Number), why: 'red', alarm: 'on' }]);
  run(0.2);
  expect(fx.alarmTrack).not.toBeNull();
  expect(music.lanes.bgm.track.opens[0]).toBe(Infinity); // the bed's first pulse channel is the alarm's
  expect(fx.status()).toMatchObject({ alarm: true, holding: false, channels: ['LOW_HEALTH_ALARM', null, null, null] });
  expect(fx.play('SFX_PRESS_AB')).toEqual({ ok: false, why: 'alarm' });
  expect(fx.play('SFX_BALL_POOF', { wait: true })).toEqual({ ok: false, why: 'alarm' }); // pulse and noise: all of it is refused
  expect(fx.play('SFX_DAMAGE', { pitch: 0x20, tempo: 0x30, wait: true }).ok).toBe(true); // noise alone
  expect(fx.busy()).toBe(false);
  expect(fx.holding()).toBe(false);
  expect(fx.cry(25).ok).toBe(true); // a call interrupts it
  expect(fx.status().channels[0]).toBe('SFX_CRY_0F');
  run(2);
  expect(fx.status().channels[0]).toBe('LOW_HEALTH_ALARM');
  fx.alarm(false, 'healed');
  run(0.1);
  expect(fx.alarmTrack).toBeNull();
  expect(music.lanes.bgm.track.opens[0]).toBeLessThanOrEqual(ctx.currentTime);
  expect(fx.play('SFX_PRESS_AB').ok).toBe(true);
  // The two tones, 10 and 21 frames, are the original's registers.
  const tones = ctx.started.filter((n) => n.kind === 'oscillator').map((n) => n.frequency.events[0]?.[1]).filter(Boolean);
  expect(tones.some((hz) => Math.abs(hz - 131072 / (2048 - 0x750)) < 0.01)).toBe(true);
  expect(tones.some((hz) => Math.abs(hz - 131072 / (2048 - 0x6ee)) < 0.01)).toBe(true);
});

test('a sound that is waited for holds the text; one asked for "after" starts when the one before it has ended', () => {
  const { fx, run } = stage();
  const first = fx.play('SFX_PURCHASE', { wait: true, why: 'buy' });
  expect(first.seconds).toBeCloseTo(frames(16), 6);
  expect(fx.holding()).toBe(true);
  expect(fx.play('SFX_SAVE', { after: true, wait: true, why: 'then' })).toMatchObject({ ok: true, deferred: true });
  expect(fx.recent.map((e) => e.id)).toEqual(['SFX_PURCHASE']);
  run(frames(8));
  expect(fx.recent.map((e) => e.id)).toEqual(['SFX_PURCHASE']);
  run(frames(10));
  expect(fx.recent.map((e) => e.id)).toEqual(['SFX_PURCHASE', 'SFX_SAVE']);
  expect(fx.recent[1].at).toBeGreaterThanOrEqual(fx.recent[0].at + first.seconds - 1e-3);
  expect(fx.holding()).toBe(true);
  run(1.2);
  expect(fx.holding()).toBe(false);
  expect(fx.busy()).toBe(false);
  // A press that is not waited for holds nothing.
  fx.play('SFX_PRESS_AB');
  expect(fx.holding()).toBe(false);
  expect(fx.playing('SFX_PRESS_AB')).toBe(true);
  expect(fx.playing('SFX_COLLISION')).toBe(false);
  // A waited sound that itself waits its turn holds the text from the moment it is asked for,
  // also behind a sound nobody waits for (the fall before the thud of a faint).
  run(1);
  fx.play('SFX_FAINT_FALL', { bank: 2, pitch: 0, tempo: 0 });
  fx.play('SFX_FAINT_THUD', { bank: 2, after: true, wait: true });
  for (let i = 0; i < 20; i++) {
    expect(fx.holding(), `frame ${i}`).toBe(true);
    run(frames(1));
  }
  expect(fx.recent.at(-1).id).toBe('SFX_FAINT_THUD');
  expect(fx.holding()).toBe(true);
  // Sounds that wait their turn keep their order when frames are slow: a second one asked for
  // after the first has ended, but before a frame has started the one in between, goes behind it.
  run(1);
  const { fx: slow, ctx } = stage();
  slow.play('SFX_TRAINER_APPEARED', { bank: 2, pitch: 0, tempo: 0x80, wait: true });
  slow.cry(50, { bank: 2, after: true, wait: true });
  ctx.advance(1); // no frame in a whole second
  slow.play('SFX_BALL_POOF', { bank: 2, after: true });
  slow.cry(7, { bank: 2, after: true, wait: true });
  expect(slow.recent.map((e) => e.id)).toEqual(['SFX_TRAINER_APPEARED']);
  for (let i = 0; i < 8; i++) {
    slow.tick();
    ctx.advance(1);
  }
  expect(slow.recent.map((e) => e.id)).toEqual(['SFX_TRAINER_APPEARED', 'SFX_CRY_0B', 'SFX_BALL_POOF', 'SFX_CRY_1D']);
  run(1);
  expect(fx.holding()).toBe(false);
});

test('the bank of the playing song decides what a request plays; the jingles stay with the music player', () => {
  const { fx, music, run } = stage();
  music.select('MUSIC_PALLET_TOWN');
  run(0.1);
  expect(fx.bank).toBe(1);
  expect(fx.play('SFX_TRAINER_APPEARED')).toEqual({ ok: false, why: 'bank' });
  expect(fx.play('SFX_SAVE').ok).toBe(true);
  expect(last(fx).plays).toBeUndefined();
  run(1);
  music.select('MUSIC_DUNGEON1');
  run(0.1);
  expect(fx.bank).toBe(3);
  fx.play('SFX_SAVE');
  expect(last(fx)).toMatchObject({ id: 'SFX_SAVE', plays: 'SFX_SAVE@3', bank: 3 });
  run(1);
  // A move learned in a fight: the text asks for the item jingle, the fight's bank has the level-up jingle there.
  fx.play('SFX_GET_ITEM_1', { bank: 2, why: 'learned' });
  run(0.05);
  expect(music.event.id).toBe('SFX_LEVEL_UP');
  expect(last(fx)).toMatchObject({ id: 'SFX_LEVEL_UP', why: 'learned', jingle: true });
  expect(fx.holding()).toBe(true); // a jingle is always waited for
  expect(fx.play('SFX_COLLISION').ok).toBe(false); // it holds its channels like any effect
  run(3);
  expect(fx.holding()).toBe(false);
  fx.forcedBank = 2;
  expect(fx.bank).toBe(2);
  // In the fight's bank a battle effect takes the two modifier bytes; elsewhere they are ignored.
  fx.play('SFX_DAMAGE', { pitch: 0x20, tempo: 0x30 });
  expect(last(fx)).toMatchObject({ pitch: 0x20, tempo: 0x30 });
  run(1.5);
  fx.play('SFX_PRESS_AB', { pitch: 9, tempo: 9 });
  expect(last(fx).pitch).toBeUndefined();
});

test('a jingle of the music player takes its channels from an effect; an effect that cuts into a jingle is let through', () => {
  const { fx, music, run } = stage();
  fx.play('SFX_PURCHASE');
  music.events(['SFX_GET_KEY_ITEM']);
  run(0.05);
  expect(fx.voices[0].shut.has(0)).toBe(true);
  expect(fx.status().channels.slice(0, 3)).toEqual(['SFX_GET_KEY_ITEM', 'SFX_GET_KEY_ITEM', 'SFX_GET_KEY_ITEM']);
  expect(fx.recent.map((e) => [e.id, !!e.jingle])).toEqual([['SFX_PURCHASE', false], ['SFX_GET_KEY_ITEM', true]]);
  expect(fx.play('SFX_PRESS_AB').ok).toBe(true); // 144 is lower than 148
  expect(music.lanes.event.track.mutes[0].length).toBe(1);
});

test('with the sound off or the context locked the same things are asked, held and logged; nothing is scheduled', () => {
  for (const options of [{ muted: true }, { locked: true }]) {
    const { fx, run, ctx } = stage(options);
    expect(fx.play('SFX_PURCHASE', { wait: true, why: 'buy' }).ok).toBe(true);
    expect(fx.holding()).toBe(true);
    expect(fx.play('SFX_COLLISION').ok).toBe(false);
    fx.alarm(true);
    run(1);
    expect(fx.recent.map((e) => e.id)).toEqual(['SFX_PURCHASE', 'SFX_COLLISION', 'LOW_HEALTH_ALARM']);
    expect(ctx.started).toHaveLength(0);
    expect(fx.status().recent).toHaveLength(3);
  }
  // Sound that comes on in the middle of an effect joins it where it is.
  const { fx, sound, run, ctx } = stage({ muted: true });
  fx.play('SFX_GET_ITEM_2', { direct: true });
  run(1);
  sound.muted = false;
  run(0.1);
  expect(ctx.started.length).toBeGreaterThan(0);
  expect(ctx.started.every((n) => n.startTime >= 1)).toBe(true);
});

test('the lift: the bump restarted every two frames a hundred times, with the music silent', () => {
  const once = effectSong('SFX_COLLISION'),
    many = repeated(once, 2, 100);
  expect(spans(many).end).toBe(200);
  expect(many.channels[0].events.length).toBe(100 * many.channels[0].events.length / 100);
  const { fx, music, run, ctx } = stage();
  music.select('MUSIC_DUNGEON1');
  run(0.2);
  const r = fx.play('SFX_COLLISION', { force: true, repeat: { every: 2, count: 100 }, quiet: true });
  expect(r.seconds).toBeCloseTo(frames(200), 6);
  fx.play('SFX_SAFARI_ZONE_PA', { after: true, quiet: true, wait: true });
  run(0.1);
  for (const c of [0, 1, 2, 3]) expect(music.lanes.bgm.track.opens[c]).toBeGreaterThan(ctx.currentTime + 3);
  run(frames(200));
  expect(last(fx).id).toBe('SFX_SAFARI_ZONE_PA');
  expect(last(fx).at).toBeGreaterThanOrEqual(0.2 + frames(200) - 0.02);
});

test('stop clears everything: a new fight begins in silence', () => {
  const { fx } = stage();
  fx.play('SFX_PURCHASE', { wait: true });
  fx.play('SFX_SAVE', { after: true });
  fx.alarm(true);
  fx.stop();
  expect(fx.status()).toMatchObject({ alarm: false, holding: false, channels: [null, null, null, null] });
  expect(fx.pending).toHaveLength(0);
});
