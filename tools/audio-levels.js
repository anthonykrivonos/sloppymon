// Levels of the sound that is made, not recorded: the stream's trickle on each kind of surface
// and songs of the soundtrack, rendered through the game's own Web Audio graph (FieldSound:
// main gain, compressor, echo; the chip voices of the music player) into an
// OfflineAudioContext, and measured. Nothing here is in the game; the QA server bundles it for
// /levels. Nobody hears anything: the page renders faster than real time into memory.
//   await review.run()                      the trickle on earth, a hard floor and water, five songs
//   await review.song('MUSIC_GYM')          one song, through its first loop point
//   await review.stream({ soft: 1 })        three seconds of the trickle
//   await review.all()                      every looping song; all({ ends: true }) the jingles
//   await review.effects()                  every sound effect, call and move sound (docs/SOUND-EFFECTS.md)
//   await review.effect('SFX_PURCHASE')     one effect; effect(25) the call of number 25
//   await review.calls()                    every call as samples in .playtest/tour, to set beside a recording
// Each result: peak and RMS in dB below full scale, samples at full scale (clipping), the mean
// (DC offset), and for a song the longest silence within a second of its loop point and the
// longest anywhere else (a rest in the tune is silence too).
import { FieldSound } from '../src/sound.js';
import { CUES, cueId } from '../src/music/cues.js';
import { quirkedSong } from '../src/music/quirks.js';
import { FRAME_RATE, measure } from '../src/music/yellow/timing.js';
import { EFFECT_IDS, cryOf, effectSong, homeBank, moveSound } from '../src/music/yellow/effects.js';

const RATE = 44100,
  FRAME = 1 / 60,
  SILENT = 0.001; // -60 dB: below this a moment counts as silence
const db = (v) => (v > 0 ? +(20 * Math.log10(v)).toFixed(1) : -Infinity);

/** The game's sound on a context that renders into memory. `frame(sound, t)` is called 60 times a second of sound. */
async function render(seconds, frame) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  // The game makes sound only on a running context; one that renders offline says "suspended"
  // whenever it has stopped to be told what comes next.
  Object.defineProperty(ctx, 'state', { get: () => 'running' });
  const Real = window.AudioContext,
    sound = new FieldSound();
  window.AudioContext = function () {
    return ctx;
  };
  try {
    sound.unlock();
  } finally {
    window.AudioContext = Real;
  }
  const arm = (t) => {
    if (t >= seconds) return;
    ctx.suspend(t).then(() => {
      frame(sound, t);
      arm(t + FRAME);
      ctx.resume();
    });
  };
  frame(sound, 0);
  arm(FRAME);
  return ctx.startRendering();
}
/** Peak, RMS, clipping and DC of a rendered buffer between two times, over both channels. */
function levels(buffer, from = 0, to = buffer.duration) {
  let peak = 0,
    sum = 0,
    mean = 0,
    clipped = 0,
    n = 0;
  const a = Math.floor(from * RATE),
    b = Math.min(buffer.length, Math.floor(to * RATE));
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const x = buffer.getChannelData(c);
    for (let i = a; i < b; i++) {
      const v = x[i],
        m = Math.abs(v);
      if (m > peak) peak = m;
      if (m >= 0.999) clipped++;
      sum += v * v;
      mean += v;
      n++;
    }
  }
  return { peakDb: db(peak), rmsDb: db(Math.sqrt(sum / n)), clipped, dc: +(mean / n).toFixed(5) };
}
/** The longest run of silence (both channels under -60 dB) between two times, in seconds. */
function longestSilence(buffer, from, to) {
  const l = buffer.getChannelData(0),
    r = buffer.getChannelData(buffer.numberOfChannels - 1),
    a = Math.max(0, Math.floor(from * RATE)),
    b = Math.min(buffer.length, Math.floor(to * RATE));
  let run = 0,
    best = 0;
  for (let i = a; i < b; i++) {
    if (Math.abs(l[i]) < SILENT && Math.abs(r[i]) < SILENT) {
      if (++run > best) best = run;
    } else run = 0;
  }
  return +(best / RATE).toFixed(3);
}
/** Three seconds of the trickle with everything landing as told: { soft, hard, water } shares. */
async function stream(shares = { soft: 1 }, seconds = 3) {
  const audio = { level: 1, soft: 0, hard: 0, water: 0, ...shares };
  const buffer = await render(seconds, (sound) => sound.trickle(audio));
  // (the first half second is its rise)
  return { seconds, ...levels(buffer, 0.5), whole: levels(buffer) };
}
/** A footstep, for comparison: the same noise, as the game plays it outdoors. */
async function footstep() {
  const buffer = await render(0.4, (sound, t) => {
    if (t === 0) sound.rustle(0.02, 0.092, 770, 0.34);
  });
  return levels(buffer, 0.02, 0.12);
}
/** A song through its first loop point and three seconds more (or all of one that ends). */
async function song(key, most = 240) {
  const id = cueId(key);
  if (!id) throw new Error('No cue ' + key);
  const length = measure(quirkedSong(id)),
    loop = length.loops
      ? Math.max(...length.channels.filter((c) => c.laps).map((c) => c.intro + c.laps[0])) / FRAME_RATE
      : null,
    seconds = Math.min(most, length.loops ? loop + 3 : length.lastSound / FRAME_RATE + 0.5);
  const buffer = await render(seconds, (sound, t) => {
    // (a song that loops is the bed; one that ends is a fanfare over it)
    if (t === 0) CUES[id].loop ? sound.music.select(id) : sound.music.events([id]);
    else sound.music.tick();
  });
  const out = { id, seconds: +seconds.toFixed(1), ...levels(buffer, 0.1) };
  if (loop !== null && loop + 1 < seconds) {
    out.loopAt = +loop.toFixed(2);
    out.silenceAtLoop = longestSilence(buffer, loop - 1, loop + 1);
    out.silenceElsewhere = Math.max(longestSilence(buffer, 0.2, loop - 1), longestSilence(buffer, loop + 1, seconds));
    out.beforeLoopDb = levels(buffer, loop - 1, loop).rmsDb;
    out.afterLoopDb = levels(buffer, loop, loop + 1).rmsDb;
  }
  return out;
}
const FIVE = ['MUSIC_TITLE_SCREEN', 'MUSIC_PALLET_TOWN', 'MUSIC_WILD_BATTLE', 'MUSIC_CENTER', 'MUSIC_LAVENDER'];
async function run() {
  const out = { stream: {}, songs: [] };
  for (const [name, shares] of [
    ['earth', { soft: 1 }],
    ['hard floor', { hard: 1 }],
    ['water', { water: 1 }],
  ])
    out.stream[name] = await stream(shares);
  out.footstep = await footstep();
  for (const id of FIVE) out.songs.push(await song(id));
  return out;
}
/** Every song that loops; `ends: true` gives the jingles and effects that end instead. */
async function all({ ends = false } = {}) {
  const out = [];
  for (const id of Object.keys(CUES)) if (!CUES[id].loop === ends) out.push(await song(id));
  return out;
}
/**
 * One sound effect alone through the game's output: `id` as in docs/SOUND-EFFECTS.md, or a
 * species' number in the register for its call. `options` are those of EffectPlayer.play.
 */
async function effect(id, options = {}) {
  const call = typeof id === 'number' ? cryOf(id) : null,
    mods = call ? { pitch: call.pitch, tempo: call.tempo } : options.pitch !== undefined ? { pitch: options.pitch, tempo: options.tempo, battle: true } : null,
    seconds = measure(effectSong(call ? call.key : id, { mods })).lastSound / FRAME_RATE + 0.4;
  let now = 0;
  const buffer = await render(seconds, (sound, t) => {
    now = t;
    sound.effects.clock = () => now;
    if (t === 0) call ? sound.effects.cry(id, { force: true }) : sound.effects.play(id, { ...options, bank: options.bank || homeBank(id.replace(/@\d$/, '')), direct: true, force: true });
    else sound.effects.tick();
  });
  return { id: call ? `call ${id}` : id, seconds: +seconds.toFixed(2), ...levels(buffer, 0), ...(options.keep && { buffer }) };
}
/**
 * Every call as the game sounds it, written to `.playtest/tour/call-NNN.txt` (base64 of 16-bit
 * mono samples at 44.1 kHz), to set beside a recording of the original. What is played is
 * held note for note by tests/sound-reference.test.js; this is for the voices themselves.
 */
async function calls(from = 1, to = 151) {
  for (let dex = from; dex <= to; dex++) {
    const { buffer } = await effect(dex, { keep: true }),
      l = buffer.getChannelData(0),
      r = buffer.getChannelData(1),
      pcm = new Int16Array(buffer.length);
    for (let i = 0; i < pcm.length; i++) pcm[i] = Math.max(-1, Math.min(1, (l[i] + r[i]) / 2)) * 32767;
    let text = '';
    const bytes = new Uint8Array(pcm.buffer);
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const put = await fetch(`/shots/call-${String(dex).padStart(3, '0')}.txt`, { method: 'PUT', body: btoa(text) });
    if (!put.ok) throw new Error(`call ${dex} was not saved`);
  }
  return to - from + 1;
}
/** Every effect, every call and every move sound: a summary, and the rows that are silent or clip. */
async function effects() {
  const rows = [];
  // (the flute as a fight plays it has no number of its own: nothing can ask for it)
  for (const id of EFFECT_IDS.filter((id) => homeBank(id.replace(/@\d$/, '')) !== null)) rows.push(await effect(id.replace(/@\d$/, ''), /@(\d)$/.test(id) ? { bank: Number(id.slice(-1)) } : {}));
  for (let dex = 1; dex <= 151; dex++) rows.push(await effect(dex));
  for (let move = 1; move <= 165; move++) {
    const m = moveSound(move);
    rows.push({ ...(await effect(m.id, { pitch: m.pitch, tempo: m.tempo, bank: 2 })), id: `move ${move} ${m.id}` });
  }
  const sounding = rows.filter((r) => r.peakDb > -60),
    by = (key) => [...sounding].sort((a, b) => a[key] - b[key]);
  return {
    count: rows.length,
    silent: rows.filter((r) => !(r.peakDb > -60)).map((r) => r.id),
    rmsDb: [by('rmsDb')[0].rmsDb, by('rmsDb').at(-1).rmsDb],
    clipped: rows.filter((r) => r.clipped).map((r) => r.id),
    peakDb: [by('peakDb')[0].peakDb, by('peakDb').at(-1).peakDb],
    loudestPeak: by('peakDb').at(-1).id,
    quietestPeak: by('peakDb')[0].id,
    rows,
  };
}
window.review = { run, all, song, stream, footstep, effect, effects, calls, FIVE };
const log = document.querySelector('#log');
document.querySelector('#run')?.addEventListener('click', async () => {
  log.textContent = 'Rendering…';
  log.textContent = JSON.stringify(await run(), null, 2);
});
