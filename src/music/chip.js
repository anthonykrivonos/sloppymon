// A Game Boy style voice set on Web Audio: two pulse channels with the four duty cycles and the
// hardware's stepped volume envelope, the wave channel with the game's own 32-step waves, and
// the noise channel with the game's drum instruments (the hardware's shift-register noise,
// rendered once per instrument). The notes come from the Sequencer (src/music/yellow/timing.js),
// which counts in display frames from the start of the song; this file only turns a frame into
// a time on the audio clock and schedules a little ahead. Nothing is fetched and nothing is
// decoded: the single-file edition plays exactly the same.
import { WAVES, hertz } from './yellow/sequence.js';
import { FRAME_RATE, Sequencer } from './yellow/timing.js';

const AHEAD = 0.36; // seconds scheduled ahead of the audio clock
// One channel at full volume, before the game's own master gain and compressor. Chosen by
// measurement, not by ear: a full song then sits near -24 dB RMS at the output, its loudest
// notes about as strong as a creature's call, so that calls and menu sounds stay in front.
const LEVEL = 0.085;
const HARMONICS = 192;
const DUTY = [1 / 8, 1 / 4, 1 / 2, 3 / 4];
const ENVELOPE_TICK = 1 / 64; // the hardware steps the volume in 64ths of a second
const SWEEP_TICK = 1 / 128;

// ---------------------------------------------------------------------------------------------
// Pure parts: usable (and tested) without an audio context.

/** Fourier series of a pulse of the given duty between +1 and -1, without its DC part. */
export function pulseSeries(duty, harmonics = HARMONICS) {
  const real = new Float32Array(harmonics + 1),
    imag = new Float32Array(harmonics + 1);
  for (let n = 1; n <= harmonics; n++) {
    const a = 2 * Math.PI * n * duty;
    real[n] = (2 * Math.sin(a)) / (Math.PI * n);
    imag[n] = (2 * (1 - Math.cos(a))) / (Math.PI * n);
  }
  return { real, imag };
}

/** Fourier series of a 32-step wave (values 0 to 15) at output level 1, 2 or 3 (full, half, quarter). */
export function waveSeries(samples, level = 1, harmonics = HARMONICS) {
  const real = new Float32Array(harmonics + 1),
    imag = new Float32Array(harmonics + 1),
    n = samples.length,
    held = samples.map((v) => (v >> (level - 1)) / 7.5 - 1);
  for (let k = 1; k <= harmonics; k++) {
    // c_k of a function that holds each sample for 1/n of the period.
    let re = 0,
      im = 0;
    for (let j = 0; j < n; j++) {
      const a = (-2 * Math.PI * k * j) / n,
        b = (-2 * Math.PI * k * (j + 1)) / n;
      // (e^{ia} - e^{ib}) / (2πik)
      re += (held[j] * (Math.sin(a) - Math.sin(b))) / (2 * Math.PI * k);
      im += (held[j] * (Math.cos(b) - Math.cos(a))) / (2 * Math.PI * k);
    }
    real[k] = 2 * re;
    imag[k] = -2 * im;
  }
  return { real, imag };
}

/** The hardware envelope: [seconds, volume 0 to 15] steps from a start volume and a fade nibble. */
export function envelopeSteps(volume, fade) {
  const period = fade & 7,
    up = !!(fade & 8),
    steps = [[0, volume]];
  if (!period) return steps;
  for (let v = volume, k = 1; up ? v < 15 : v > 0; k++) steps.push([k * period * ENVELOPE_TICK, (v += up ? 1 : -1)]);
  return steps;
}

/** Channel 1's frequency sweep: [seconds, register] steps; a register of -1 is the overflow that silences it. */
export function sweepSteps(reg, sweep, seconds) {
  const pace = (sweep >> 4) & 7,
    down = !!(sweep & 8),
    shift = sweep & 7,
    steps = [];
  if (!pace || !shift) return steps;
  for (let k = 1; k * pace * SWEEP_TICK < seconds; k++) {
    reg = down ? reg - (reg >> shift) : reg + (reg >> shift);
    if (reg > 2047) {
      steps.push([k * pace * SWEEP_TICK, -1]);
      break;
    }
    steps.push([k * pace * SWEEP_TICK, reg]);
  }
  return steps;
}

/**
 * One drum instrument as samples: each segment [frames, volume, fade, polynomial] restarts the
 * hardware's 15-bit (or 7-bit) shift register and its envelope; the last one rings until its
 * envelope reaches zero. Each output sample is the average of the register's output over it.
 */
export function renderNoise(segments, sampleRate, maxTail = 1.2) {
  const parts = segments.map(([frames, volume, fade, poly], i) => {
    const env = envelopeSteps(volume, fade),
      last = i === segments.length - 1,
      fades = (fade & 7) && !(fade & 8);
    let seconds = frames / FRAME_RATE;
    if (last) seconds = fades ? Math.max(seconds, env[env.length - 1][0]) : Math.min(Math.max(seconds, 0.25), maxTail);
    return { env, poly, count: Math.max(1, Math.round(Math.min(seconds, last ? maxTail : seconds) * sampleRate)) };
  });
  const out = new Float32Array(parts.reduce((n, p) => n + p.count, 0));
  let at = 0;
  for (const { env, poly, count } of parts) {
    const divisor = poly & 7,
      short = !!(poly & 8),
      clock = (divisor ? 262144 / divisor : 524288) / 2 ** (poly >> 4),
      perSample = clock / sampleRate;
    let lfsr = 0x7fff,
      phase = 0,
      step = 0;
    for (let i = 0; i < count; i++) {
      const t = i / sampleRate;
      while (step + 1 < env.length && env[step + 1][0] <= t) step++;
      let left = 1,
        sum = 0;
      while (phase + left * perSample >= 1) {
        const dt = (1 - phase) / perSample;
        sum += (lfsr & 1 ? -1 : 1) * dt;
        left -= dt;
        phase = 0;
        const bit = (lfsr ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
        if (short) lfsr = (lfsr & ~0x40) | (bit << 6);
      }
      sum += (lfsr & 1 ? -1 : 1) * left;
      phase += left * perSample;
      out[at++] = (sum * env[step][1]) / 15;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Web Audio.

const shared = new WeakMap();
function resources(ctx) {
  let r = shared.get(ctx);
  if (!r) {
    const wave = ({ real, imag }) => ctx.createPeriodicWave(real, imag, { disableNormalization: true });
    r = { pulse: DUTY.map((d) => wave(pulseSeries(d))), waves: new Map(), noise: new Map(), wave };
    shared.set(ctx, r);
  }
  return r;
}

/** One playing song: a Sequencer bound to the audio clock, with its own output bus. */
export class ChipTrack {
  /** `at` is the audio time at which it starts; the first `from` frames of the song are passed over in silence. */
  constructor(ctx, out, song, { at = ctx.currentTime + 0.03, gain = 1, from = 0 } = {}) {
    this.ctx = ctx;
    this.song = song;
    this.seq = new Sequencer(song);
    if (from > 0) this.seq.advance(from, () => {});
    this.res = resources(ctx);
    this.t0 = at - from / FRAME_RATE;
    this.voices = 0;
    this.scheduled = 0;
    this.dead = false;
    this.noise = null;
    this.mutes = [[], [], [], []];
    this.opens = [-Infinity, -Infinity, -Infinity, -Infinity]; // when each channel's gain returns
    this.bus = ctx.createGain();
    this.bus.gain.value = LEVEL * gain;
    this.bus.connect(out);
    this.channels = [0, 1, 2, 3].map(() => {
      const g = ctx.createGain();
      g.connect(this.bus);
      return g;
    });
    this.emit = this.emit.bind(this);
  }
  timeOf(frame) {
    return this.t0 + frame / FRAME_RATE;
  }
  /** Schedule everything that starts within the next moments. Call it every frame. */
  pump(now = this.ctx.currentTime) {
    if (this.dead) return;
    let next = Infinity;
    for (const t of this.seq.tracks) if (!t.done && t.at < next) next = t.at;
    if (next === Infinity) return;
    // After a pause (a hidden tab, a long stall) carry on from where the song stopped instead
    // of throwing the missed notes out at once: the song's clock moves, the song does not.
    if (this.timeOf(next) < now + 0.004) this.t0 = now + 0.02 - next / FRAME_RATE;
    this.seq.advance(Math.ceil((now + AHEAD - this.t0) * FRAME_RATE), this.emit);
  }
  /** True once a song that ends has played out. */
  ended(now = this.ctx.currentTime) {
    return this.seq.finished && now >= this.timeOf(this.seq.endFrame);
  }
  /**
   * Silence hardware channels (0 to 3) between two audio times, as an effect does to the music
   * under it. `to` may be Infinity (until `open`). Where two effects overlap on a channel it
   * opens when the later one has ended.
   */
  duck(channels, from, to) {
    const now = this.ctx.currentTime;
    for (const c of channels) {
      this.mutes[c].push([from, to]);
      const g = this.channels[c].gain,
        start = Math.max(from, now);
      if (this.opens[c] > start) {
        if (to <= this.opens[c]) continue;
        if (this.opens[c] !== Infinity) g.cancelScheduledValues(this.opens[c] - 1e-4);
      } else g.setValueAtTime(0, start);
      if (to !== Infinity) g.setValueAtTime(1, Math.max(to, now));
      this.opens[c] = to;
    }
  }
  /** Let channels shut with `duck(…, Infinity)` through again from an audio time on. */
  open(channels, at = this.ctx.currentTime) {
    for (const c of channels) {
      if (this.opens[c] !== Infinity) continue;
      for (const m of this.mutes[c]) if (m[1] === Infinity) m[1] = at;
      this.channels[c].gain.setValueAtTime(1, Math.max(at, this.ctx.currentTime));
      this.opens[c] = at;
    }
  }
  stop(at = this.ctx.currentTime) {
    if (this.dead) return;
    this.dead = true;
    const { bus } = this;
    bus.gain.cancelScheduledValues(at);
    bus.gain.setTargetAtTime(0, at, 0.004);
    // Notes are already scheduled ahead: disconnect this bus only, a moment after the fade.
    setTimeout(() => bus.disconnect(), 60);
  }
  emit(v) {
    const t = this.timeOf(v.frame),
      hw = (v.chan - 1) & 3;
    if (this.mutes[hw].some(([from, to]) => t >= from && t < to)) return;
    this.scheduled++;
    if (v.k === 'cut') return this.cut(t);
    if (v.k === 'drum') return this.drum(v, t);
    const seconds = v.frames / FRAME_RATE;
    if (v.k === 'wave') {
      if (!v.level) return;
      const key = v.wave * 4 + v.level;
      if (!this.res.waves.has(key)) this.res.waves.set(key, this.res.wave(waveSeries(WAVES[v.wave], v.level)));
      return this.tone(v, t, t + seconds, [[0, 15]], this.res.waves.get(key), true, hw);
    }
    const env = envelopeSteps(v.volume, v.fade),
      fades = (v.fade & 7) && !(v.fade & 8);
    if (!v.volume && !(v.fade & 8)) return; // volume 0, not rising: the hardware's way to write a rest
    // The last note of an effect channel is not cut: it rings until its envelope is done.
    let end = t + (v.ring && fades ? Math.max(seconds, env[env.length - 1][0]) : seconds),
      steps = v.steps;
    // The sweep unit belongs to the first pulse channel alone.
    if (v.k === 'sweep' && hw === 0) {
      steps = [];
      for (const [dt, reg] of sweepSteps(v.reg, v.sweep, end - t)) {
        if (reg < 0) {
          end = Math.min(end, t + dt);
          break;
        }
        steps.push([dt * FRAME_RATE, reg]);
      }
    }
    this.tone({ ...v, steps }, t, end, env, null, false, hw);
  }
  // One note of a pulse or wave channel.
  tone(v, t, end, env, periodic, wave, hw) {
    const { ctx } = this,
      length = end - t;
    if (length <= 0) return;
    const gain = ctx.createGain(),
      amp = (volume) => (volume / 15) * v.master,
      release = Math.min(0.004, length / 4);
    let level = env[0][1];
    gain.gain.setValueAtTime(amp(level), t);
    for (let i = 1; i < env.length && t + env[i][0] < end - release; i++) gain.gain.setValueAtTime(amp((level = env[i][1])), t + env[i][0]);
    gain.gain.setValueAtTime(amp(level), end - release);
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(this.channels[hw]);
    // A rotating duty pattern needs one oscillator per duty, each let through in its frames.
    const spans = new Map();
    if (!wave) {
      let duty = v.duty,
        from = 0;
      for (const [frame, next] of [...(v.duties || []), [Infinity, -1]]) {
        if (next === duty) continue;
        spans.set(duty, [...(spans.get(duty) || []), [from, frame]]);
        duty = next;
        from = frame;
      }
    } else spans.set(-1, [[0, Infinity]]);
    const single = spans.size === 1;
    for (const [duty, list] of spans) {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(periodic || this.res.pulse[duty]);
      osc.frequency.setValueAtTime(hertz(v.reg, wave), t);
      for (const [frame, reg] of v.steps || []) {
        const at = t + frame / FRAME_RATE;
        if (at < end) osc.frequency.setValueAtTime(hertz(reg, wave), at);
      }
      this.expression(v, osc, t, end);
      let target = gain;
      if (!single) {
        target = ctx.createGain();
        target.gain.setValueAtTime(0, t);
        for (const [a, b] of list) {
          target.gain.setValueAtTime(1, Math.min(end, t + a / FRAME_RATE));
          if (b !== Infinity) target.gain.setValueAtTime(0, Math.min(end, t + b / FRAME_RATE));
        }
        target.connect(gain);
      }
      osc.connect(target);
      osc.start(t);
      osc.stop(end + 0.002);
      this.voices++;
      osc.onended = () => {
        this.voices--;
        osc.disconnect();
        if (target !== gain) target.disconnect();
        gain.disconnect();
      };
    }
  }
  // What the quirks add to a note: a slide into it, a wide wobble, a droop at its end.
  expression(v, osc, t, end) {
    const { ctx } = this;
    let free = t; // detune automation must be written in time order
    if (v.bend) {
      const until = Math.min(end, t + v.bend.frames / FRAME_RATE);
      osc.detune.setValueAtTime(v.bend.cents, t);
      osc.detune.linearRampToValueAtTime(0, until);
      free = until;
    }
    if (v.droop) {
      const from = Math.max(free, end - v.droop.frames / FRAME_RATE);
      if (from < end) {
        osc.detune.setValueAtTime(0, from);
        osc.detune.linearRampToValueAtTime(v.droop.cents, end);
      }
    }
    if (v.wobble) {
      const start = t + Math.min(0.09, (end - t) / 3),
        lfo = ctx.createOscillator(),
        depth = ctx.createGain();
      lfo.frequency.value = v.wobble.hertz;
      depth.gain.value = v.wobble.cents;
      lfo.connect(depth);
      depth.connect(osc.detune);
      lfo.start(start);
      lfo.stop(end + 0.002);
      lfo.onended = () => {
        lfo.disconnect();
        depth.disconnect();
      };
    }
  }
  drum(v, t) {
    const { ctx } = this,
      key = v.segments.map((s) => s.join('.')).join('/');
    let buffer = this.res.noise.get(key);
    if (!buffer) {
      const samples = renderNoise(v.segments, ctx.sampleRate);
      buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
      buffer.getChannelData(0).set(samples);
      this.res.noise.set(key, buffer);
    }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = buffer;
    gain.gain.value = v.master;
    src.connect(gain);
    gain.connect(this.channels[3]);
    this.cut(t); // a new hit restarts the channel
    src.start(t);
    this.noise = src;
    this.voices++;
    src.onended = () => {
      this.voices--;
      src.disconnect();
      gain.disconnect();
      if (this.noise === src) this.noise = null;
    };
  }
  cut(t) {
    try {
      this.noise?.stop(t);
    } catch {
      /* already stopped */
    }
  }
}
