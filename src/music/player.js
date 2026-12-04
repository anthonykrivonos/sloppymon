import { CUES, cueId } from './cues.js';
import { ChipTrack } from './chip.js';
import { quirkedSong } from './quirks.js';
import { FRAME_RATE, measure } from './yellow/timing.js';

// The game sounds the healing machine once per ball and waits 30 frames each time, although
// the effect itself is shorter (engine/overworld/healing_machine.asm of the reference).
const SLOT_FRAMES = { SFX_HEALING_MACHINE: 30 };
const lengths = new Map();
/** Seconds a cue that ends takes: up to its last sound, as the quirked song plays it. */
export function cueSeconds(id) {
  if (!lengths.has(id)) {
    const length = measure(quirkedSong(id));
    lengths.set(id, length.loops ? Infinity : Math.max(length.lastSound, SLOT_FRAMES[id] || 0) / FRAME_RATE);
  }
  return lengths.get(id);
}
// The hardware channels (0 to 3) a jingle takes from the music under it.
const channelsOf = (id) => quirkedSong(id).channels.map((c) => (c.chan - 1) & 3);

// Two songs are written far quieter than the rest: rendered through the output and measured
// (/levels on the QA server), they sat five decibels under the middle of the 44 that loop and
// six under the loudest. They are turned up to within four of the loudest. By measurement,
// not by ear.
const TRIM = { MUSIC_LAVENDER: 1.4, MUSIC_DEFEATED_WILD_MON: 1.4 };

// One map/battle bed, one foreground fanfare. No timers touch game state or block controls.
// Both play the imported Yellow songs through the chip voices, each with its quirks.
export class CuePlayer {
  constructor(sound, clock = () => performance.now() / 1000) {
    this.sound = sound;
    this.clock = clock;
    this.base = null;
    this.preview = null;
    this.event = null;
    this.queue = [];
    this.lanes = { bgm: null, event: null };
    this.history = [];
  }
  select(id) {
    const key = cueId(id);
    this.base = key && CUES[key].loop ? key : null;
    this.tick();
  }
  previewUntilInput(id, seconds = 1.4) {
    const key = cueId(id);
    this.preview = key && CUES[key].loop ? { id: key, end: this.clock() + seconds } : null;
    this.tick();
  }
  endPreview() {
    this.preview = null;
    this.tick();
  }
  clearEvents() {
    this.event = null;
    this.queue = [];
    this.preview = null;
  }
  events(ids, append = false) {
    const next = ids.map(cueId).filter((id) => id && !CUES[id].loop);
    if (!next.length) return;
    if (!append) {
      this.event = null;
      this.queue = [];
    }
    this.queue.push(...next);
    this.tick();
  }
  tick() {
    const now = this.clock();
    if (this.preview && now >= this.preview.end) this.preview = null;
    if (this.event && now >= this.event.end) this.event = null;
    if (!this.event && this.queue.length) {
      const id = this.queue.shift();
      this.event = { id, start: now, end: now + cueSeconds(id) };
      // The effects know of it: it takes its channels from them and is in their log.
      this.sound.effects?.jingleStarted(id);
    }
    const music =
      this.event && CUES[this.event.id].exclusive ? null : this.preview?.id || this.base;
    this.apply('bgm', music, 0);
    this.apply('event', this.event?.id || null, this.event?.start || 0);
    // A fanfare that does not stop the music takes its channels, as the hardware does: the bed
    // goes on underneath, unheard on those channels until the fanfare is over.
    const bed = this.lanes.bgm,
      fanfare = this.lanes.event;
    if (bed?.track && fanfare?.track && bed.ducked !== fanfare.start) {
      bed.ducked = fanfare.start;
      const from = fanfare.track.t0,
        to = from + cueSeconds(fanfare.id);
      bed.track.duck(channelsOf(fanfare.id), from, to);
    }
  }
  retire(which) {
    this.lanes[which]?.track?.stop();
    this.lanes[which] = null;
  }
  apply(which, id, start) {
    const sound = this.sound,
      ctx = sound.ctx,
      enabled = !!ctx && ctx.state === 'running' && !sound.muted;
    let lane = this.lanes[which];
    if ((lane?.id || null) !== id || (lane && lane.start !== start)) {
      this.retire(which);
      lane = null;
      this.history.push({ lane: which, id, source: id ? 'yellow' : 'off' });
      if (this.history.length > 32) this.history.shift();
    }
    if (!id) return;
    if (!lane) lane = this.lanes[which] = { id, start, track: null, ducked: null };
    if (!enabled) {
      if (lane.track) {
        this.retire(which);
        this.lanes[which] = { id, start, track: null, ducked: null };
      }
      return;
    }
    if (!lane.track) {
      // A fanfare that began while the sound was off is joined where it would be by now.
      const late = which === 'event' ? Math.max(0, this.clock() - start) : 0;
      lane.track = new ChipTrack(ctx, sound.main, quirkedSong(id), {
        from: Math.round(late * FRAME_RATE),
        gain: TRIM[id] || 1,
      });
    }
    lane.track.pump(ctx.currentTime);
  }
  status() {
    const view = (lane) => lane && { id: lane.id, source: 'yellow', started: !!lane.track };
    return {
      base: this.base,
      bgm: view(this.lanes.bgm),
      event: view(this.lanes.event),
      muted: this.sound.muted,
      context: this.sound.ctx?.state || 'locked',
      recent: this.history.map((change) => ({ ...change })),
    };
  }
}
