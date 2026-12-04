// A plain renderer of the chip voices for tests: the sounds a Sequencer emits, summed into
// samples at the level the game plays them at (one channel at full volume is LEVEL, through a
// main gain of 0.56). It is not the Web Audio graph (tools/audio-levels.js measures that, in a
// browser): no compressor and no band limit. It is enough to say whether an effect sounds,
// whether it could clip, and how loud it is against a song rendered the same way.
import { renderNoise, envelopeSteps, sweepSteps } from '../../src/music/chip.js';
import { WAVES, hertz } from '../../src/music/yellow/sequence.js';
import { FRAME_RATE, render } from '../../src/music/yellow/timing.js';

export const RATE = 11025;
const LEVEL = 0.085 * 0.56,
  DUTY = [1 / 8, 1 / 4, 1 / 2, 3 / 4];

export function renderSong(song, limitFrames = 60 * 20) {
  const { sounds } = render(song, limitFrames),
    seconds = Math.min(limitFrames, Math.max(1, ...sounds.map((v) => v.frame + (v.frames || 80)))) / FRAME_RATE + 0.3,
    out = new Float32Array(Math.ceil(seconds * RATE)),
    cuts = [[], [], [], []]; // when each hardware channel is next written
  for (const v of sounds) cuts[(v.chan - 1) & 3].push(v.frame / FRAME_RATE);
  for (const v of sounds) {
    const t0 = v.frame / FRAME_RATE,
      c = (v.chan - 1) & 3,
      next = cuts[c].find((t) => t > t0 + 1e-9) ?? Infinity,
      start = Math.round(t0 * RATE);
    if (v.k === 'cut') continue;
    if (v.k === 'drum') {
      const noise = renderNoise(v.segments, RATE),
        n = Math.min(noise.length, Math.round((next - t0) * RATE), out.length - start);
      for (let i = 0; i < n; i++) out[start + i] += noise[i] * v.master * LEVEL;
      continue;
    }
    if (v.k === 'wave' && !v.level) continue;
    const env = v.k === 'wave' ? [[0, 15]] : envelopeSteps(v.volume, v.fade),
      fades = v.k !== 'wave' && v.fade & 7 && !(v.fade & 8);
    let length = v.frames / FRAME_RATE;
    if (v.ring && fades) length = Math.max(length, env.at(-1)[0]);
    const steps = v.k === 'sweep' && c === 0 ? sweepSteps(v.reg, v.sweep, length).map(([dt, reg]) => [dt, reg]) : (v.steps || []).map(([f, reg]) => [f / FRAME_RATE, reg]),
      duties = (v.duties || []).map(([f, d]) => [f / FRAME_RATE, d]),
      n = Math.min(Math.round(Math.min(length, next - t0) * RATE), out.length - start);
    let phase = 0,
      reg = v.reg,
      duty = v.duty,
      si = 0,
      di = 0,
      ei = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      while (si < steps.length && steps[si][0] <= t) reg = steps[si++][1];
      while (di < duties.length && duties[di][0] <= t) duty = duties[di++][1];
      while (ei + 1 < env.length && env[ei + 1][0] <= t) ei++;
      if (reg < 0) break; // the sweep ran over: the channel is off
      phase = (phase + hertz(reg, v.k === 'wave') / RATE) % 1;
      const s = v.k === 'wave' ? (WAVES[v.wave][Math.floor(phase * 32)] >> (v.level - 1)) / 7.5 - 1 : phase < DUTY[duty] ? 1 : -1;
      out[start + i] += s * (env[ei][1] / 15) * v.master * LEVEL;
    }
  }
  return out;
}
/** Peak, and RMS over the part that sounds (above -60 dB), in decibels. */
export function levels(samples) {
  let peak = 0,
    sum = 0,
    n = 0;
  for (const x of samples) {
    const a = Math.abs(x);
    if (a > peak) peak = a;
    if (a > 0.001) {
      sum += x * x;
      n++;
    }
  }
  const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
  return { peak, peakDb: db(peak), rmsDb: n ? db(Math.sqrt(sum / n)) : -Infinity, sounding: n / RATE };
}
