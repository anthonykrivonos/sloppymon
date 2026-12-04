// The sound of the game: the music player (the original Yellow soundtrack on chip voices, each
// song with its quirks; see docs/MUSIC.md), the original's sound effects on the same voices
// (src/sound/effects.js, docs/SOUND-EFFECTS.md), and SloppyMon's own footsteps, birdsong,
// surf and trickle, which the original has nothing for.
import { CuePlayer } from './music/player.js';
import { EffectPlayer } from './sound/effects.js';
import { CRY_MOMENTS, MOMENTS } from './sound/moments.js';
const mtof = (n) => 440 * 2 ** ((n - 69) / 12);
export class FieldSound {
  constructor() {
    this.muted = false;
    this.ctx = null;
    this.music = new CuePlayer(this);
    this.effects = new EffectPlayer(this);
    this.lastFoot = 0;
    this.lastBird = 0;
  }
  unlock() {
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        this.ctx = new C();
        this.main = this.ctx.createGain();
        this.main.gain.value = this.muted ? 0 : 0.56;
        const comp = this.ctx.createDynamicsCompressor();
        this.main.connect(comp);
        comp.connect(this.ctx.destination);
        this.echo = this.ctx.createDelay(0.9);
        this.echo.delayTime.value = 0.245;
        const echoGain = this.ctx.createGain();
        echoGain.gain.value = 0.15;
        this.echo.connect(echoGain);
        echoGain.connect(this.main);
        this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 1.1, this.ctx.sampleRate);
        const arr = this.noise.getChannelData(0);
        let b = 0;
        for (let i = 0; i < arr.length; i++) {
          b = (b + Math.random() * 0.08 - 0.04) / 1.025;
          arr[i] = b;
        }
      }
      this.ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional. */
    }
  }
  setMute(v) {
    this.muted = v;
    if (this.ctx) this.main.gain.setTargetAtTime(v ? 0 : 0.56, this.ctx.currentTime, 0.06);
    this.music.tick();
  }
  note(n, start, dur, amp = 0.07, kind = 'triangle', slide = 0, bus = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx,
      o = ctx.createOscillator(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    o.type = kind;
    f.type = 'lowpass';
    f.frequency.value = kind === 'sawtooth' ? 900 : 2700;
    o.frequency.setValueAtTime(mtof(n), start);
    if (slide) o.frequency.exponentialRampToValueAtTime(mtof(n + slide), start + dur * 0.72);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(amp, start + Math.min(0.055, dur * 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(f);
    f.connect(g);
    g.connect(bus || this.main);
    if (!bus) g.connect(this.echo);
    o.start(start);
    o.stop(start + dur + 0.02);
    o.onended = () => {
      o.disconnect();
      f.disconnect();
      g.disconnect();
    };
  }
  rustle(at, dur = 0.1, freq = 600, amp = 0.16, bus = null) {
    if (!this.ctx || this.muted) return;
    const s = this.ctx.createBufferSource(),
      f = this.ctx.createBiquadFilter(),
      g = this.ctx.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.62;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(amp, at + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f);
    f.connect(g);
    g.connect(bus || this.main);
    s.start(at);
    s.stop(at + dur + 0.01);
    s.onended = () => {
      s.disconnect();
      f.disconnect();
      g.disconnect();
    };
  }
  tick(cue, mode, walk, time, indoors) {
    this.music.select(cue);
    this.effects.tick();
    if (!this.ctx || this.muted || this.ctx.state !== 'running' || !mode) return;
    const now = this.ctx.currentTime,
      combat = mode === 'battle',
      sea = mode === 'coast' || mode === 'island',
      bare = mode === 'cave' || mode === 'plateau';
    if (walk > 0.15 && time - this.lastFoot > (walk > 0.82 ? 0.27 : 0.38)) {
      this.lastFoot = time;
      this.rustle(now, 0.092, sea ? 1080 : indoors ? 435 : 770, indoors ? 0.48 : 0.34);
    }
    if (!combat && !indoors && !bare && time - this.lastBird > 7.3) {
      this.lastBird = time + Math.random() * 3;
      if (sea) this.rustle(now, 0.78, 640, 0.32);
      else {
        const n = 83 + Math.random() * 8;
        this.note(n, now, 0.115, 0.024, 'sine', 5);
        this.note(n + 5, now + 0.16, 0.17, 0.022, 'sine', -4);
      }
    }
  }
  /**
   * The stream (src/stream): one continuous trickle, made of the same noise as a footstep.
   * `audio` is { level 0..1, soft, hard, water }: how much is landing, and the shares of it
   * that land on earth, on something hard and on water. Earth is a dull patter, a floor a
   * brighter one, water a lower gurgle whose pitch wanders. Call it every frame; it starts by
   * itself, follows what it is told and is gone when the level is.
   */
  trickle(audio) {
    const level = audio?.level || 0,
      voice = this.stream;
    if (!this.ctx || this.muted || this.ctx.state !== 'running' || level < 0.004) {
      if (voice) {
        // let it die away, then take it apart
        const now = this.ctx.currentTime;
        voice.out.gain.setTargetAtTime(0, now, 0.04);
        voice.source.stop(now + 0.3);
        this.stream = null;
      }
      return;
    }
    const now = this.ctx.currentTime;
    let v = voice;
    if (!v) {
      const ctx = this.ctx,
        source = ctx.createBufferSource(),
        band = ctx.createBiquadFilter(),
        gurgle = ctx.createBiquadFilter(),
        dry = ctx.createGain(),
        wet = ctx.createGain(),
        out = ctx.createGain();
      source.buffer = this.noise;
      source.loop = true;
      band.type = 'bandpass';
      band.Q.value = 0.8;
      gurgle.type = 'bandpass';
      gurgle.Q.value = 7;
      dry.gain.value = wet.gain.value = out.gain.value = 0;
      source.connect(band);
      band.connect(dry);
      source.connect(gurgle);
      gurgle.connect(wet);
      dry.connect(out);
      wet.connect(out);
      out.connect(this.main);
      source.start(now);
      source.onended = () => {
        for (const node of [source, band, gurgle, dry, wet, out]) node.disconnect();
      };
      v = this.stream = { source, band, gurgle, dry, wet, out, turn: 0, seed: 0x9e3779b9 };
    }
    const soft = audio.soft || 0,
      hard = audio.hard || 0,
      water = audio.water || 0,
      sum = Math.max(0.001, soft + hard + water);
    // where the patter sits: earth low, a floor high
    v.band.frequency.setTargetAtTime((1500 * soft + 3300 * hard + 1900 * water) / sum, now, 0.05);
    v.dry.gain.setTargetAtTime((0.9 * soft + 1.5 * hard + 0.5 * water) / sum, now, 0.05);
    v.wet.gain.setTargetAtTime((2.6 * water) / sum, now, 0.05);
    // the gurgle of water into water: its pitch jumps about, a dozen times a second
    if (now >= v.turn) {
      // (numbers of its own: it takes nothing from the dice the game rolls)
      v.seed = (Math.imul(v.seed, 1664525) + 1013904223) >>> 0;
      const a = v.seed / 4294967296,
        b = ((v.seed >>> 8) & 0xffff) / 65536;
      v.turn = now + 0.05 + a * 0.06;
      v.gurgle.frequency.setTargetAtTime(420 + b * 620, now, 0.012);
    }
    v.out.gain.setTargetAtTime(0.5 * Math.min(1, level), now, 0.045);
  }
  /**
   * One of the original's effects, by the moment it belongs to (src/sound/moments.js). `more`
   * adds to what the moment says (see EffectPlayer.play). Returns its answer.
   */
  play(moment, more = {}) {
    const m = MOMENTS[moment];
    if (!m) throw new Error(`No sound moment "${moment}"`);
    const { id, ...how } = m;
    return this.effects.play(id, { ...how, ...more, why: more.why || moment });
  }
  /**
   * A species' call at one of the moments a call is heard (CRY_MOMENTS). `who` is its number
   * in the register (1 to 151) or its register entry.
   */
  cry(who, moment = 'cry.dex', more = {}) {
    const m = CRY_MOMENTS[moment];
    if (!m) throw new Error(`No call moment "${moment}"`);
    const dex = typeof who === 'number' ? who : who?.id;
    if (!(dex >= 1 && dex <= 151)) return { ok: false, why: 'unknown' };
    return this.effects.cry(dex, { ...m, ...more, why: `${moment}:${dex}` });
  }
  // What the menus ask for. Moving the cursor is silent, as in the original; choosing and
  // going back are the same press. `computer` is true in the menus of the storage computer:
  // the original turns the press off there, so that only the machine and the calls are heard.
  menu(kind, computer = false) {
    if (kind === 'confirm' || kind === 'back') return computer ? null : this.play('menu.press');
    if (kind === 'start') return this.play('menu.start');
    if (kind === 'next') return this.play('text.next');
    return null;
  }
  /** True while a text must wait for a sound, as the original's texts do. */
  holding() {
    return this.effects.holding();
  }
}
