// The sound effects of the original, played as its sound engine plays them (docs/SOUND-EFFECTS.md).
//
// An effect has a number and one to three of the four hardware channels. A request is refused
// while a channel it needs is held by a sound with a lower number; an equal or higher one is
// replaced there. A call takes all four channels until its first one has ended. While an effect
// holds a channel the music is silent on it, and the low-health alarm holds the first pulse
// channel against every effect but a call. The number is looked up in the sound bank of the
// song that is playing, so a request the game makes with another bank loaded plays here what
// it plays there.
//
// Time is the wall clock: what holds a channel, and whether a text waits, is the same with the
// sound muted or the audio context still locked. Only the notes need the context.
import { ChipTrack } from '../music/chip.js';
import { CUES } from '../music/cues.js';
import { importedSong } from '../music/yellow/sequence.js';
import { FRAME_RATE, Sequencer, measure } from '../music/yellow/timing.js';
import { CRY_END, CRY_FIRST, CRY_MOVES, animationSounds, cryOf, effectSong, moveSound, musicBank, numberOf, resolve } from '../music/yellow/effects.js';

const LOG = 48;
/** Battle effects (the bank of the battle songs): the numbers that take a pitch and a tempo. */
export const BATTLE_FIRST = numberOf('SFX_PECK'),
  BATTLE_LAST = numberOf('SFX_TRAINER_APPEARED');
const hw = (chan) => (chan - 1) & 3;

// The alarm writes the first pulse channel directly: a high tone, ten frames later a low one,
// and the high one again thirty-one frames after the first (audio/low_health_alarm.asm).
const ALARM = Object.freeze({
  id: 'LOW_HEALTH_ALARM',
  channels: [
    {
      chan: 5,
      loop: 0,
      events: [
        { k: 'square', u: 10, volume: 14, fade: 2, duty: 2, reg: 0x750, sweep: 0 },
        { k: 'square', u: 21, volume: 14, fade: 2, duty: 2, reg: 0x6ee, sweep: 0 },
      ],
    },
  ],
});

/** A song restarted every `every` frames, `count` times: what a caller does that asks for a sound again and again. */
export function repeated(song, every, count) {
  return {
    ...song,
    channels: song.channels.map((channel) => {
      const once = [];
      let left = every;
      for (const e of channel.events) {
        if (left <= 0) break;
        if (!e.u) once.push(e);
        else {
          once.push(e.u > left ? { ...e, u: left } : e);
          left -= e.u;
        }
      }
      return { ...channel, loop: -1, events: Array.from({ length: count }, () => once).flat() };
    }),
  };
}

const spanCache = new Map();
/** Frames each channel of a song holds (its data), and frames until the song is silent. */
export function spans(song, key = null) {
  if (key !== null && spanCache.has(key)) return spanCache.get(key);
  const seq = new Sequencer(song);
  seq.advance(Infinity, () => {});
  const out = { ends: seq.tracks.map((t) => [t.channel.chan, t.at]), end: seq.endFrame, lastSound: measure(song).lastSound };
  if (key !== null) spanCache.set(key, out);
  return out;
}

export class EffectPlayer {
  constructor(sound, clock = () => performance.now() / 1000) {
    this.sound = sound;
    this.clock = clock;
    this.slots = [null, null, null, null]; // per hardware channel: { number, until, voice }
    this.voices = [];
    this.pending = [];
    this.recent = [];
    this.holdUntil = 0;
    this.quietUntil = 0;
    this.alarmOn = false;
    this.alarmPause = 0; // a call silences the alarm until this time
    this.alarmTrack = null;
    this.forcedBank = null;
    this.mods = { pitch: 0, tempo: 0x80 }; // the two bytes the game leaves set between sounds
    this.jingleWhy = []; // why each jingle handed to the music player was asked for
  }
  /** The bank that is loaded: that of the song that plays. */
  get bank() {
    const music = this.sound.music;
    return this.forcedBank || musicBank(music?.preview?.id || music?.base || '');
  }
  get audible() {
    const s = this.sound;
    return !!s.ctx && s.ctx.state === 'running' && !s.muted;
  }
  note(entry) {
    this.recent.push(entry);
    if (this.recent.length > LOG) this.recent.shift();
    return entry;
  }
  /** What holds a hardware channel now: an effect, the alarm on the first, or a fanfare of the music player. */
  holder(c, now) {
    const slot = this.slots[c];
    if (slot && slot.until > now) return slot;
    if (c === 0 && this.alarmOn && now >= this.alarmPause) return { number: CRY_END, alarm: true, until: Infinity };
    const fanfare = this.fanfare();
    return fanfare && fanfare.channels.includes(c) ? fanfare : null;
  }
  // A jingle the music player is playing: it holds its channels like any effect.
  fanfare() {
    const event = this.sound.music?.event;
    if (!event || event.id.startsWith('MUSIC_')) return null;
    return {
      id: event.id,
      number: numberOf(event.id) ?? CRY_END,
      until: event.end,
      channels: (importedSong(event.id)?.channels || []).map((c) => hw(c.chan)),
    };
  }
  /** The music player tells of a jingle it starts: it takes its channels from any effect. */
  jingleStarted(id, why = 'jingle') {
    const now = this.clock(),
      channels = (importedSong(id)?.channels || []).map((c) => hw(c.chan));
    for (const c of channels) {
      const slot = this.slots[c];
      if (slot && slot.until > now) this.cut(slot.voice, c, now);
      this.slots[c] = null;
    }
    const asked = this.jingleWhy.shift() || why;
    if (!id.startsWith('MUSIC_')) this.note({ id, at: +now.toFixed(3), why: asked, bank: this.bank, jingle: true });
  }
  /** True while a sound the game waits for is still playing (never while the alarm sounds, as there). */
  busy(now = this.clock()) {
    if (this.alarmOn) return false;
    return [0, 1, 3].some((c) => this.slots[c] && this.slots[c].until > now) || !!this.fanfare();
  }
  /** True while the first pulse channel still plays this effect (the original asks before it bumps again). */
  playing(id, now = this.clock()) {
    const slot = this.slots[0];
    return !!slot && slot.id === id && slot.until > now;
  }
  /** True while a text must not go on: a sound that was asked to be waited for has not ended. */
  holding(now = this.clock()) {
    if (this.alarmOn) return false;
    const music = this.sound.music;
    return now < this.holdUntil || this.pending.some((p) => p.options.wait) || !!(music && (music.event || music.queue?.length));
  }
  /**
   * Ask for an effect by the ID the game's code uses at this moment. Options:
   *   why     what happened, for the log
   *   pitch, tempo   the modifiers the game sets first (calls and battle effects use them)
   *   wait    the game waits for it to end (texts hold)
   *   after   the game first waits for the sound before it (it is started when that has ended)
   *   force   the game clears the effect channels first (it cannot be refused)
   *   bank    the bank that is loaded, when it is not the playing song's
   * Returns { ok, seconds } (the time until its data has ended) or { ok: false, why }.
   */
  play(id, options = {}) {
    const now = this.clock();
    // (behind whatever already waits its turn, also when a slow frame has not started it yet)
    if (options.after && (this.pending.length || this.busy(now))) {
      this.pending.push({ id, options: { ...options, after: false } });
      if (options.wait) this.holdUntil = Math.max(this.holdUntil, now + 0.05);
      return { ok: true, seconds: 0, deferred: true };
    }
    if (options.pitch !== undefined || options.tempo !== undefined) this.mods = { pitch: options.pitch ?? 0, tempo: options.tempo ?? 0x80 };
    const bank = options.bank || this.bank,
      hit = resolve(id, bank),
      base = { id, at: +now.toFixed(3), why: options.why || '', bank };
    if (!hit) return { ok: false, why: this.note({ ...base, refused: 'bank' }).refused };
    // The eight jingles the music player keeps (each with its quirk) stay with it: it plays
    // them one after another and the text waits for them.
    if (hit.from === 0 && CUES[hit.key] && !CUES[hit.key].loop && this.sound.music && !options.direct) {
      this.jingleWhy.push(options.why || '');
      this.sound.music.events([hit.key], options.append !== false);
      return { ok: true, seconds: 0, jingle: true };
    }
    const cry = hit.number >= CRY_FIRST && hit.number < CRY_END,
      battle = bank === 2 && hit.number >= BATTLE_FIRST && hit.number <= BATTLE_LAST,
      mods = cry || battle ? { ...this.mods, battle } : null,
      whole = effectSong(hit.key, { from: hit.from, mods }),
      again = options.repeat,
      song = again ? repeated(whole, again.every, again.count) : whole,
      span = spans(song, `${hit.key}/${hit.from}/${mods ? `${mods.pitch}.${mods.tempo}.${battle}` : ''}/${again ? `${again.every}x${again.count}` : ''}`),
      channels = song.channels.map((c) => hw(c.chan));
    // The engine's own rule, from the last channel of the header to the first.
    if (!options.force)
      for (const c of [...channels].reverse()) {
        const held = this.holder(c, now);
        if (held && hit.number > held.number)
          return { ok: false, why: this.note({ ...base, ...(hit.key !== id && { plays: hit.key }), refused: held.alarm ? 'alarm' : held.id }).refused };
      }
    const voice = { id, key: hit.key, number: hit.number, start: now, track: null, song, span, cry, channels, shut: new Set() };
    // A call takes all four channels until its first channel has ended.
    const first = span.ends.find(([chan]) => chan === 5)?.[1] ?? 0,
      ends = new Map(span.ends.map(([chan, frames]) => [hw(chan), frames]));
    for (const c of cry ? [0, 1, 2, 3] : channels) {
      const frames = cry ? Math.max(first, ends.get(c) ?? 0) : ends.get(c),
        old = this.slots[c];
      if (old && old.until > now && old.voice !== voice) this.cut(old.voice, c, now);
      this.slots[c] = { number: hit.number, id, until: now + frames / FRAME_RATE, voice };
    }
    voice.end = now + Math.max(span.lastSound, span.end) / FRAME_RATE;
    if (cry) this.alarmPause = Math.max(this.alarmPause, now + first / FRAME_RATE);
    if (options.wait) this.holdUntil = Math.max(this.holdUntil, now + span.end / FRAME_RATE);
    // The original stops or pauses the music for some sounds: the bed is silent under them.
    if (options.quiet) this.quietUntil = Math.max(this.quietUntil, now + span.end / FRAME_RATE);
    // A fanfare of the music player that this sound cuts into gives up those channels.
    this.sound.music?.lanes?.event?.track?.duck(channels, this.audioNow(), this.audioNow() + span.end / FRAME_RATE);
    this.voices.push(voice);
    this.note({ ...base, ...(hit.key !== id && { plays: hit.key }), ...(hit.from && { fromChannel: hit.from + 1 }), ...(mods && { pitch: mods.pitch, tempo: mods.tempo }), seconds: +(span.end / FRAME_RATE).toFixed(3) });
    this.tick();
    return { ok: true, seconds: span.end / FRAME_RATE };
  }
  /** A species' call (number 1 to 151 in the register), with what a move adds to its pitch and tempo. */
  cry(dex, options = {}) {
    const c = cryOf(dex);
    if (!c) return { ok: false, why: 'unknown' };
    return this.play(c.key, {
      ...options,
      pitch: (c.pitch + (options.pitch || 0)) & 255,
      tempo: (c.tempo + (options.tempo || 0)) & 255,
      why: options.why || `cry:${dex}`,
    });
  }
  /**
   * The sounds a move's animation plays: [{ seconds, play() }], each `seconds` after its start
   * (the frames of the original's animation). `user` is the register number of the species
   * that uses it: Growl and Roar sound its call.
   */
  animation(move, user, why) {
    return animationSounds(move).map(([frames, sound]) => ({
      seconds: frames / FRAME_RATE,
      play: () => {
        const s = moveSound(sound);
        // Growl and Roar: the moment 'cry.move' of src/sound/moments.js.
        if (CRY_MOVES.includes(move)) return this.cry(user, { pitch: s.pitch, tempo: s.tempo, bank: 2, why: `${'cry.move'}:${user}` });
        return this.play(s.id, { pitch: s.pitch, tempo: s.tempo, bank: 2, why });
      },
    }));
  }
  /** The alarm of a red health bar. It sounds until it is turned off; a call interrupts it. */
  alarm(on, why = '') {
    on = !!on;
    if (on === this.alarmOn) return;
    this.alarmOn = on;
    this.note({ id: 'LOW_HEALTH_ALARM', at: +this.clock().toFixed(3), why, alarm: on ? 'on' : 'off' });
    if (!on) {
      // Turning it off frees the channel at once, whatever was written there.
      const slot = this.slots[0];
      if (slot && slot.until > this.clock()) this.cut(slot.voice, 0, this.clock());
      this.slots[0] = null;
    }
    this.tick();
  }
  /** Everything stops: a new fight, a scene that clears the sound. */
  stop() {
    for (const v of this.voices) v.track?.stop();
    this.voices = [];
    this.pending = [];
    this.slots = [null, null, null, null];
    this.holdUntil = this.quietUntil = 0;
    this.alarm(false, 'stopped');
  }
  audioNow() {
    return this.sound.ctx?.currentTime ?? 0;
  }
  // One channel of a voice is taken from it.
  cut(voice, c, now) {
    if (!voice || voice.shut.has(c)) return;
    voice.shut.add(c);
    if (voice.track) voice.track.duck([c], this.audioNow(), Infinity);
  }
  /** Call every frame: starts what waited, schedules notes, gives channels back to the music. */
  tick() {
    const now = this.clock(),
      audible = this.audible,
      ctx = this.sound.ctx;
    while (this.pending.length && !this.busy(now)) {
      const p = this.pending.shift();
      this.play(p.id, p.options);
    }
    this.voices = this.voices.filter((v) => {
      if (now < v.end + 0.4) return true;
      v.track?.stop();
      return false;
    });
    for (const v of this.voices) {
      if (!audible) {
        v.track?.stop();
        v.track = null;
        continue;
      }
      if (!v.track) {
        // Joined where it would be by now, when the sound came on after it began.
        const late = Math.max(0, now - v.start);
        if (now >= v.end) continue;
        v.track = new ChipTrack(ctx, this.sound.main, v.song, { from: Math.round(late * FRAME_RATE) });
        for (const c of v.shut) v.track.duck([c], ctx.currentTime, Infinity);
        // With the alarm on, the first pulse channel of a sound that was let through is the alarm's.
        if (this.alarmOn && !v.cry && v.channels.includes(0)) v.track.duck([0], ctx.currentTime, Infinity);
      }
      v.track?.pump(ctx.currentTime);
    }
    // The alarm itself.
    if (this.alarmOn && audible) {
      if (!this.alarmTrack) {
        this.alarmTrack = new ChipTrack(ctx, this.sound.main, ALARM);
        this.alarmDucked = 0;
      }
      if (this.alarmPause > now && this.alarmDucked !== this.alarmPause) {
        this.alarmDucked = this.alarmPause;
        this.alarmTrack.duck([0], ctx.currentTime, ctx.currentTime + (this.alarmPause - now));
      }
      this.alarmTrack.pump(ctx.currentTime);
    } else if (this.alarmTrack) {
      this.alarmTrack.stop();
      this.alarmTrack = null;
    }
    this.duckMusic(now, audible);
  }
  // The music is silent on a channel while an effect (or the alarm) holds it.
  duckMusic(now, audible) {
    const bed = this.sound.music?.lanes?.bgm?.track;
    if (!bed || !audible) return;
    if (this.bed !== bed) {
      this.bed = bed;
      this.bedOpen = [0, 0, 0, 0];
      this.bedAlarm = false;
    }
    const at = this.audioNow();
    for (let c = 0; c < 4; c++) {
      const slot = this.slots[c],
        until = Math.max(slot && slot.until > now ? slot.until : 0, this.quietUntil > now ? this.quietUntil : 0);
      if (until > this.bedOpen[c] + 1e-3) {
        this.bedOpen[c] = until;
        bed.duck([c], at, at + (until - now));
      }
    }
    if (this.alarmOn !== this.bedAlarm) {
      this.bedAlarm = this.alarmOn;
      if (this.alarmOn) bed.duck([0], at, Infinity);
      else bed.open([0], at);
    }
  }
  /** For kantoDiagnostics(): the bank, the alarm, what holds each channel and the last requests. */
  status() {
    const now = this.clock();
    return {
      bank: this.bank,
      alarm: this.alarmOn,
      holding: this.holding(now),
      channels: [0, 1, 2, 3].map((c) => {
        const h = this.holder(c, now);
        return h ? (h.alarm ? 'LOW_HEALTH_ALARM' : h.id) : null;
      }),
      recent: this.recent.map((e) => ({ ...e })),
    };
  }
}
