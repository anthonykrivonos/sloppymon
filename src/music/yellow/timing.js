// The engine's clock. A song's events become sounds at whole frames of the Game Boy's display
// (about 59.73 a second), computed exactly as the game computes them: note length × note speed
// × tempo, in 1/256 of a frame, with the fraction carried per channel. Because every time is a
// frame counted from the start of the song, a loop of any length never drifts and the channels
// never slide against each other.
import { DRUMS, registerOf } from './sequence.js';

export const FRAME_RATE = 4194304 / 70224; // 59.7275 Hz
export const DEFAULT_TEMPO = 0x100;

/**
 * Sequencer over a song ({ channels: [{ chan, events, loop }] }). `advance(frame, emit)` hands
 * every sound that starts before `frame` to `emit`, in frame order:
 *   { k: 'pulse', chan, frame, frames, reg, volume, fade, duty, steps, duties, ring, master }
 *   { k: 'wave',  chan, frame, frames, reg, wave, level, steps, master }
 *   { k: 'drum',  chan, frame, segments, master }       one hit of the noise channel
 *   { k: 'cut',   chan, frame }                         the noise channel is silenced
 *   { k: 'sweep', chan, frame, frames, reg, volume, fade, duty, sweep, ring, master }
 * `steps` are [frame offset, register] changes inside the note (vibrato, pitch slide),
 * `duties` are [frame offset, duty] changes of a rotating duty pattern. `ring` marks the last
 * note of an effect channel, which the hardware lets fade by itself instead of cutting.
 * A note may also carry the fields a quirk added (bend, wobble, droop); they pass through.
 */
export class Sequencer {
  constructor(song) {
    this.song = song;
    this.tempo = DEFAULT_TEMPO;
    this.master = 0x77;
    this.pan = 0xff;
    this.drumBusyUntil = -1;
    this.tracks = song.channels.map((channel) => ({
      channel,
      c: channel.chan - 1,
      i: 0,
      at: 0, // frame of the next event
      frac: 0,
      done: channel.events.length === 0,
      laps: 0, // how many times the loop point has been passed
      lapFrames: [], // frame at which each lap began
      vibDelay: 0,
      vibCount: 0,
      vibUp: false,
      lo: 0,
      pattern: 0,
      slide: null,
    }));
  }
  get finished() {
    return this.tracks.every((t) => t.done);
  }
  /** Frame at which the last channel ends; Infinity while a channel loops. */
  get endFrame() {
    return this.finished ? Math.max(0, ...this.tracks.map((t) => t.at)) : Infinity;
  }
  /**
   * The pitch and tempo a call or a battle effect is played with (`song.mods`, absent for
   * every other sound). The engine asks before every note whether the sound "is a call": it
   * looks at what channel 5 is playing. So a call's other channels lose both once its channel
   * 5 has ended; a battle effect keeps them while its channel 5 or its noise channel runs.
   * A channel is "playing" until it reads the end of its data, which comes after its last
   * note has sounded for its whole length: channel 5's own last note has both.
   */
  mods(t, frame) {
    const m = this.song.mods;
    if (!m) return null;
    const alive = (chan) => {
      const x = this.tracks.find((y) => y.channel.chan === chan);
      if (!x || x.done) return false;
      if (x === t) return true; // it is reading a note: the end of its data is still to come
      return !(x.i >= x.channel.events.length && x.at <= frame);
    };
    return alive(5) || (m.battle && alive(8)) ? m : null;
  }
  delay(t, u) {
    if (t.c >= 4) {
      // Effect channels run at tempo $100, the noise channel always; the pulse and wave
      // channels of a call or a battle effect at $80 plus its tempo modifier.
      const m = t.c === 7 ? null : this.mods(t, t.at);
      if (!m) return u & 255 || 256;
      const total = (t.frac + u * (0x80 + (m.tempo & 255))) & 0xffff;
      t.frac = total & 255;
      return total >> 8 || 256;
    }
    const total = (t.frac + u * this.tempo) & 0xffff;
    t.frac = total & 255;
    return total >> 8 || 256; // a counter of 0 wraps round: 256 frames
  }
  advance(frame, emit) {
    for (;;) {
      // The engine serves channel 1 first in every frame, so a tempo it sets applies to the
      // others in that same frame.
      let t = null;
      for (const x of this.tracks) if (!x.done && x.at < frame && (!t || x.at < t.at)) t = x;
      if (!t) return;
      this.step(t, emit);
    }
  }
  step(t, emit) {
    const { events, loop } = t.channel;
    if (t.i >= events.length) {
      if (loop < 0) {
        t.done = true;
        return;
      }
      t.i = loop;
      t.laps++;
    }
    if (t.i === loop) t.lapFrames.push(t.at);
    const e = events[t.i++],
      last = t.i >= events.length && loop < 0;
    switch (e.k) {
      case 'tempo':
        this.tempo = e.value;
        for (const x of this.tracks) if (x.c < 4) x.frac = 0;
        return;
      case 'master':
        this.master = e.value;
        return;
      case 'pan':
        this.pan = e.value;
        return;
    }
    const frame = t.at,
      // (asked before the delay: a channel 5 that ends with this note is still running)
      mods = t.c >= 4 ? this.mods(t, frame) : null,
      shift = mods ? mods.pitch & 255 : 0,
      frames = this.delay(t, e.u),
      master = ((this.master >> 4) + (this.master & 7) + 2) / 16;
    t.at += frames;
    if (e.vibSet) t.vibCount = e.vib[3];
    if (e.patternSet) t.pattern = e.pattern;
    t.vibDelay = e.vib ? e.vib[0] : 0;
    t.slide = null;
    if (e.k === 'rest') {
      this.effects(t, e, frames, 0, null, null);
      // A rest on the music noise channel silences it, unless an instrument is still running.
      if (t.c === 3 && frame > this.drumBusyUntil) emit({ k: 'cut', chan: 4, frame });
      return;
    }
    if (e.k === 'drum') {
      // The engine refuses a drum while the previous instrument has not finished.
      if (frame > this.drumBusyUntil) {
        const segments = e.segments || DRUMS[e.ins - 1]; // a quirk may bring its own instrument
        this.drumBusyUntil = frame + segments.reduce((sum, s) => sum + s[0], 0);
        emit({ k: 'drum', chan: 4, frame, segments, master });
      }
      return;
    }
    if (e.k === 'noise') {
      // The pitch modifier is added to the polynomial byte as it is to a frequency's low byte.
      emit({ k: 'drum', chan: t.channel.chan, frame, segments: [[frames, e.volume, e.fade, (e.poly + shift) & 255]], master });
      return;
    }
    const ring = last && t.c >= 4;
    if (e.k === 'square') {
      // A rotating duty pattern turns on every frame of a note after its first.
      const duties = [];
      this.effects(t, e, frames, 0, null, duties);
      emit({ k: 'sweep', chan: t.channel.chan, frame, frames, reg: (e.reg + shift) & 0x7ff, volume: e.volume, fade: e.fade, duty: e.duty, duties, sweep: e.sweep, ring, master });
      return;
    }
    const wave = t.c === 2 || t.c === 6,
      base = registerOf(e.key),
      plain = registerOf(e.key, e.perfect),
      reg = (plain + shift) & 0x7ff,
      steps = [],
      duties = [];
    if (e.slide) this.startSlide(t, base, registerOf(e.slide.key), frames, e.slide.modifier);
    // The engine keeps the low byte for the vibrato before it adds a pitch modifier: a note
    // of a battle effect that wavers does so about its unmodified pitch (the high bits stay).
    t.lo = plain & 255;
    this.effects(t, e, frames, reg, steps, duties);
    const out = wave
      ? { k: 'wave', chan: t.channel.chan, frame, frames, reg, wave: e.wave, level: e.level, steps, master }
      : { k: 'pulse', chan: t.channel.chan, frame, frames, reg, volume: e.volume, fade: e.fade, duty: e.duty, steps, duties, ring, master };
    for (const extra of ['bend', 'wobble', 'droop']) if (e[extra]) out[extra] = e[extra];
    emit(out);
  }
  // Audio1_InitPitchSlideVars, with its borrow bug kept.
  startSlide(t, from, to, frames, modifier) {
    let n = frames - modifier;
    if (n < 0) n = 1;
    if (n === 0) throw new Error('A pitch slide of no frames');
    const s = (t.slide = { hi: from >> 8, lo: from & 255, toHi: to >> 8, toLo: to & 255, down: false, step: 0, stepFrac: 0, frac: 0 });
    let e = s.lo - s.toLo,
      borrow = e < 0 ? 1 : 0,
      d;
    e &= 255;
    const high = ((s.hi - borrow) & 255) - s.toHi;
    if (high >= 0) {
      d = high;
      s.down = true;
    } else {
      e = s.toLo - s.lo;
      borrow = e < 0 ? 1 : 0;
      e &= 255;
      d = (s.toHi - ((s.hi - borrow) & 255)) & 255;
    }
    let quotient = 0;
    for (;;) {
      quotient = (quotient + 1) & 255;
      e -= n;
      if (e >= 0) continue;
      e &= 255;
      if (d === 0) break;
      d--;
    }
    s.step = quotient;
    s.stepFrac = s.frac = (e + n) & 255;
  }
  // Audio1_ApplyPitchSlide: one frame. Returns the new register, or null when the slide is over.
  slideFrame(s) {
    let hi, lo;
    if (!s.down) {
      let v = ((s.hi << 8) | s.lo) + s.step;
      const f = s.frac + s.stepFrac;
      s.frac = f & 255;
      v = (v + (f >> 8)) & 0xffff;
      hi = v >> 8;
      lo = v & 255;
      if (s.toHi < hi || (s.toHi === hi && s.toLo < lo)) return null;
    } else {
      let v = ((s.hi << 8) | s.lo) - s.step;
      const f = s.stepFrac * 2; // the engine doubles the fraction instead of accumulating it
      s.stepFrac = f & 255;
      v = (v - (f >> 8)) & 0xffff;
      hi = v >> 8;
      lo = v & 255;
      if (hi < s.toHi || (hi === s.toHi && lo < s.toLo)) return null;
    }
    s.hi = hi;
    s.lo = lo;
    return ((hi & 7) << 8) | lo;
  }
  // The frames of a note after its first: Audio1_ApplyMusicAffects.
  effects(t, e, frames, reg, steps, duties) {
    const vib = e.vib,
      active = vib && (vib[1] || vib[2]);
    if (!t.slide && !active && e.pattern === undefined) {
      // Nothing can change the sound; only the vibrato delay counts down.
      t.vibDelay = Math.max(0, t.vibDelay - (frames - 1));
      return;
    }
    let high = reg & 0x700;
    for (let j = 1; j < frames; j++) {
      if (e.pattern !== undefined) {
        t.pattern = ((t.pattern << 2) | (t.pattern >> 6)) & 255;
        duties?.push([j, t.pattern >> 6]);
      }
      if (t.slide) {
        const next = this.slideFrame(t.slide);
        if (next === null) t.slide = null;
        else {
          high = next & 0x700;
          steps?.push([j, next]);
        }
        continue;
      }
      if (t.vibDelay) {
        t.vibDelay--;
        continue;
      }
      if (!active) continue;
      if (t.vibCount) {
        t.vibCount--;
        continue;
      }
      t.vibCount = vib[3];
      t.vibUp = !t.vibUp;
      const lo = t.vibUp ? Math.min(255, t.lo + vib[1]) : Math.max(0, t.lo - vib[2]);
      steps?.push([j, high | lo]);
    }
  }
}

/** Every sound of a song up to `limit` frames (for tests and for measuring jingles). */
export function render(song, limit = 60 * 60 * 20) {
  const seq = new Sequencer(song),
    out = [];
  seq.advance(limit, (v) => out.push(v));
  return { sounds: out, seq };
}

/**
 * Lengths of a song in frames. For a song that ends: `end`, the frame at which the data ends,
 * and `lastSound`, the frame at which it falls silent (trailing rests are not counted, the ring
 * of an effect's last note is). For a looping song: the frame at which each channel first
 * reaches its loop point and the length of each channel's loop.
 */
export function measure(song) {
  const seq = new Sequencer(song),
    sounds = [];
  if (song.channels.every((c) => c.loop < 0)) {
    seq.advance(Infinity, (v) => sounds.push(v));
    // The last note of an effect channel rings until its envelope has stepped down to nothing.
    const fadeFrames = (volume, fade) => (fade & 7 && !(fade & 8) ? Math.ceil(((volume * (fade & 7)) / 64) * FRAME_RATE) : 0);
    const drumFrames = (segments) =>
      segments.reduce((n, s, i) => n + (i === segments.length - 1 ? Math.max(s[0], fadeFrames(s[1], s[2])) : s[0]), 0);
    const lastSound = Math.max(
      0,
      ...sounds.map((v) =>
        v.k === 'drum'
          ? v.frame + drumFrames(v.segments)
          : v.frames
            ? v.frame + Math.max(v.frames, v.ring ? fadeFrames(v.volume, v.fade) : 0)
            : 0,
      ),
    );
    return { loops: false, end: seq.endFrame, lastSound };
  }
  // Run until every looping channel has gone round three times; report the second lap.
  let frame = 0;
  const looping = seq.tracks.filter((t) => t.channel.loop >= 0);
  while (looping.some((t) => t.lapFrames.length < 4)) {
    frame += 600;
    if (frame > 60 * 60 * 60) throw new Error(`${song.id}: no loop within an hour`);
    seq.advance(frame, () => {});
  }
  return {
    loops: true,
    channels: seq.tracks.map((t) =>
      t.channel.loop < 0
        ? { chan: t.channel.chan, ends: t.at }
        : { chan: t.channel.chan, intro: t.lapFrames[0], laps: [t.lapFrames[1] - t.lapFrames[0], t.lapFrames[2] - t.lapFrames[1], t.lapFrames[3] - t.lapFrames[2]] },
    ),
  };
}
