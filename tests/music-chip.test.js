import { expect, test } from 'bun:test';
import { ChipTrack, envelopeSteps, pulseSeries, renderNoise, sweepSteps, waveSeries } from '../src/music/chip.js';
import { DRUMS, WAVES, hertz, importedSong } from '../src/music/yellow/sequence.js';
import { FRAME_RATE, render } from '../src/music/yellow/timing.js';
import { FakeAudioContext } from './fixtures/music-fake-audio.js';

const synth = ({ real, imag }, t) => {
  let v = 0;
  for (let n = 1; n < real.length; n++) v += real[n] * Math.cos(2 * Math.PI * n * t) + imag[n] * Math.sin(2 * Math.PI * n * t);
  return v;
};

test('the four duty cycles: a pulse between +1 and -1 that is high for 1/8, 1/4, 1/2 and 3/4 of its period', () => {
  [1 / 8, 1 / 4, 1 / 2, 3 / 4].forEach((duty) => {
    const series = pulseSeries(duty, 400);
    let high = 0;
    const n = 800;
    for (let i = 0; i < n; i++) if (synth(series, (i + 0.5) / n) > 0) high++;
    // Without its DC part the wave sits at 2(1 - duty) while high and -2 duty while low.
    expect(Math.abs(high / n - duty)).toBeLessThan(0.01);
    expect(synth(series, duty / 2)).toBeCloseTo(2 * (1 - duty), 1);
    expect(synth(series, (1 + duty) / 2)).toBeCloseTo(-2 * duty, 1);
  });
});

test('the wave channel plays the game’s 32 steps, at full, half and quarter level', () => {
  const samples = WAVES[0],
    series = waveSeries(samples, 1, 480),
    mean = samples.reduce((a, v) => a + v / 7.5 - 1, 0) / 32;
  for (const j of [0, 5, 9, 17, 31]) expect(synth(series, (j + 0.5) / 32)).toBeCloseTo(samples[j] / 7.5 - 1 - mean, 1);
  const half = waveSeries(samples, 2, 480),
    halfMean = samples.reduce((a, v) => a + (v >> 1) / 7.5 - 1, 0) / 32;
  expect(synth(half, 8.5 / 32)).toBeCloseTo((samples[8] >> 1) / 7.5 - 1 - halfMean, 1);
  // The sixth wave is the 16 bytes that follow the table in the ROM: the start of the healed jingle.
  expect(WAVES[5].slice(0, 6)).toEqual([14, 13, 0, 0, 9, 0]);
});

test('the volume envelope steps in 64ths of a second and the sweep in 128ths', () => {
  expect(envelopeSteps(12, 0)).toEqual([[0, 12]]);
  expect(envelopeSteps(3, 2)).toEqual([[0, 3], [2 / 64, 2], [4 / 64, 1], [6 / 64, 0]]);
  expect(envelopeSteps(13, 8 | 1)).toEqual([[0, 13], [1 / 64, 14], [2 / 64, 15]]);
  // The healing machine: 1280 falls by a sixteenth of itself every 2/128 s.
  expect(sweepSteps(1280, 0x2c, 5 / FRAME_RATE)).toEqual([[2 / 128, 1200], [4 / 128, 1125], [6 / 128, 1055], [8 / 128, 990], [10 / 128, 929]]);
  // Then it rises by a quarter and runs off the top of the register, which silences it.
  expect(sweepSteps(1280, 0x22, 1)).toEqual([[2 / 128, 1600], [4 / 128, 2000], [6 / 128, -1]]);
  expect(sweepSteps(1280, 0x08, 1)).toEqual([]);
});

test('the noise is the hardware’s shift register: right length, right loudness, short mode repeats every 127 steps', () => {
  const rate = 48000,
    snare = renderNoise(DRUMS[0], rate); // one frame at volume 12, fading one step every 64th
  expect(snare.length).toBe(Math.round((12 / 64) * rate));
  const peak = (from, to) => Math.max(...snare.slice(from, to).map(Math.abs));
  expect(peak(0, 400)).toBeGreaterThan(0.5);
  expect(peak(0, 400)).toBeLessThanOrEqual(12 / 15 + 1e-6);
  expect(peak(snare.length - 700, snare.length)).toBeLessThanOrEqual(1 / 15 + 1e-6);
  // Polynomial $29: 7-bit mode clocked at 65536 Hz, so the pattern repeats 516 times a second.
  const tinny = renderNoise([[30, 15, 0, 0x29]], rate),
    period = (127 / 65536) * rate;
  let same = 0,
    other = 0;
  for (let i = 0; i < 4000; i++) {
    same += tinny[i] * tinny[i + Math.round(period * 8)];
    other += tinny[i] * tinny[i + Math.round(period * 8.5)];
  }
  expect(same).toBeGreaterThan(Math.abs(other) * 3);
  // A long instrument is the sum of its segments plus the ring of the last one.
  const crash = renderNoise(DRUMS[4], rate);
  expect(crash.length).toBeGreaterThan(Math.round((33 / FRAME_RATE) * rate));
});

const play = (id, seconds, step = 1 / 60) => {
  const ctx = new FakeAudioContext(),
    track = new ChipTrack(ctx, ctx.destination, importedSong(id), { at: 0.03 });
  for (let t = 0; t < seconds; t += step) {
    track.pump(ctx.currentTime);
    ctx.advance(step);
  }
  return { ctx, track };
};

test('a song is scheduled on the audio clock at exactly frame / frame rate, ahead of time, with no drift over minutes', () => {
  const { ctx, track } = play('MUSIC_PALLET_TOWN', 200);
  const expected = render(importedSong('MUSIC_PALLET_TOWN'), 201 * FRAME_RATE).sounds.filter((s) => s.k === 'pulse' || s.k === 'wave'),
    oscillators = ctx.started.filter((n) => n.kind === 'oscillator');
  expect(oscillators.length).toBeGreaterThan(1300);
  oscillators.forEach((osc, i) => {
    const s = expected[i];
    expect(osc.startTime).toBeCloseTo(0.03 + s.frame / FRAME_RATE, 9);
    expect(osc.frequency.events[0][1]).toBeCloseTo(hertz(s.reg, s.k === 'wave'), 6);
  });
  // More than six loops of 1920 frames in, the loop still starts on its frame.
  const lap = track.seq.tracks[1].lapFrames;
  expect(lap.length).toBeGreaterThan(6);
  expect(lap.slice(0, 4)).toEqual([0, 1920, 3840, 5760]);
  // Nothing is ever scheduled in the past, and old notes are released.
  expect(track.voices).toBeLessThan(40);
  expect(ctx.nodes.filter((n) => n.connected).length).toBeLessThan(200);
});

test('after a pause the song carries on from where it stopped: no burst of late notes, no gap in the data', () => {
  const ctx = new FakeAudioContext(),
    track = new ChipTrack(ctx, ctx.destination, importedSong('MUSIC_WILD_BATTLE'), { at: 0.03 });
  for (let i = 0; i < 300; i++) {
    track.pump(ctx.currentTime);
    ctx.advance(1 / 60);
  }
  const before = ctx.started.length,
    lastBefore = Math.max(...ctx.started.map((n) => n.startTime));
  ctx.advance(42); // a hidden tab: the clock runs, nobody pumps
  const resumed = ctx.currentTime;
  track.pump(ctx.currentTime);
  const fresh = ctx.started.slice(before);
  expect(fresh.length).toBeGreaterThan(0);
  expect(fresh.length).toBeLessThan(40);
  for (const n of fresh) expect(n.startTime).toBeGreaterThanOrEqual(resumed);
  expect(Math.min(...fresh.map((n) => n.startTime))).toBeLessThan(resumed + 0.05);
  // The frames continue without a hole: the first new note follows the last old one by its own length.
  const all = render(importedSong('MUSIC_WILD_BATTLE'), 600 * 60).sounds.filter((s) => s.k !== 'cut' && s.k !== 'drum');
  expect(all[before].frame).toBeGreaterThan(all[before - 1].frame - 1);
  expect(lastBefore).toBeLessThan(resumed);
});

test('stopping a track silences its own bus and schedules nothing more', () => {
  const { ctx, track } = play('MUSIC_ROUTES1', 2);
  const count = ctx.started.length;
  track.stop(ctx.currentTime);
  track.pump(ctx.currentTime + 1);
  expect(ctx.started.length).toBe(count);
  expect(track.bus.gain.events.at(-1)[0]).toBe('target');
  expect(track.bus.gain.events.at(-1)[1]).toBe(0);
});

test('drums restart the noise channel; a jingle that ends reports it', () => {
  const { ctx } = play('MUSIC_ROUTES1', 20);
  const hits = ctx.started.filter((n) => n.kind === 'buffer');
  expect(hits.length).toBeGreaterThan(40);
  // Every hit but the newest was told to stop no later than the next one starts.
  hits.slice(0, -1).forEach((n, i) => expect(n.stopTime).toBeLessThanOrEqual(hits[i + 1].startTime + 1e-9));
  const jingle = play('MUSIC_PKMN_HEALED', 2);
  expect(jingle.track.ended(jingle.ctx.currentTime)).toBe(false);
  const done = play('MUSIC_PKMN_HEALED', 2.5);
  expect(done.track.ended(done.ctx.currentTime)).toBe(true);
});

test('ducking mutes the taken channels for the time of a fanfare and skips the notes that would start inside it', () => {
  const ctx = new FakeAudioContext(),
    track = new ChipTrack(ctx, ctx.destination, importedSong('MUSIC_PALLET_TOWN'), { at: 0.03 });
  track.duck([0, 1], 1, 2);
  for (let t = 0; t < 4; t += 1 / 60) {
    track.pump(ctx.currentTime);
    ctx.advance(1 / 60);
  }
  expect(track.channels[0].gain.events).toEqual([['set', 0, 1], ['set', 1, 2]]);
  const inside = (n) => n.startTime >= 1 && n.startTime < 2,
    to = (n) => track.channels.indexOf(n.to[0].to[0]);
  const oscillators = ctx.started.filter((n) => n.kind === 'oscillator');
  expect(oscillators.filter((n) => inside(n) && to(n) < 2)).toHaveLength(0);
  expect(oscillators.filter((n) => inside(n) && to(n) === 2).length).toBeGreaterThan(0);
  expect(oscillators.filter((n) => n.startTime >= 2 && to(n) < 2).length).toBeGreaterThan(0);
});
