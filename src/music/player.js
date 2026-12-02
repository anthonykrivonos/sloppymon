import { CUES, cueId } from './cues.js';
import { hasMark, playMark, scheduleBed } from './stand-in.js';

// One map/battle bed, one foreground fanfare. No timers touch game state or block controls.
export class CuePlayer {
  constructor(sound, clock = () => performance.now() / 1000) {
    this.sound = sound;
    this.clock = clock;
    this.base = null;
    this.preview = null;
    this.event = null;
    this.queue = [];
    this.pack = new Map();
    this.lanes = { bgm: null, event: null };
    this.history = [];
  }
  setPack(pack) {
    this.pack = pack;
    this.clearEvents();
    this.retire('bgm');
    this.retire('event');
    this.tick();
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
      this.event = {
        id,
        start: now,
        end: now + (this.pack.get(id)?.buffer.duration || CUES[id].seconds),
      };
    }
    const music =
      this.event && CUES[this.event.id].exclusive ? null : this.preview?.id || this.base;
    this.apply('bgm', music, 0);
    this.apply('event', this.event?.id || null, this.event?.start || 0);
  }
  retire(which) {
    const lane = this.lanes[which];
    if (lane?.gain) {
      const at = this.sound.ctx.currentTime,
        gain = lane.gain;
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.004);
      if (lane.node) {
        try {
          lane.node.stop(at + 0.025);
        } catch {}
      }
      // Music notes may already have been scheduled. Disconnect THIS bus, not cries/menu/footsteps.
      setTimeout(() => gain.disconnect(), 32);
    }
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
      const source = id ? (this.pack.has(id) ? 'local-pack' : 'stand-in') : 'off';
      this.history.push({ lane: which, id, source });
      if (this.history.length > 32) this.history.shift();
    }
    if (!id) return;
    if (!lane) lane = this.lanes[which] = { id, start, gain: null, node: null };
    if (!enabled) {
      if (lane.gain) {
        this.retire(which);
        this.lanes[which] = { id, start, gain: null, node: null };
      }
      return;
    }
    const cue = CUES[id],
      asset = this.pack.get(id),
      now = ctx.currentTime;
    if (!lane.gain) {
      lane.gain = ctx.createGain();
      lane.gain.connect(sound.main);
      lane.step = 0;
      lane.next = now + 0.015;
      const offset = which === 'event' ? Math.max(0, this.clock() - start) : 0;
      if (asset) {
        const node = ctx.createBufferSource();
        node.buffer = asset.buffer;
        node.loop = !!asset.loop;
        if (asset.loop) [node.loopStart, node.loopEnd] = asset.loop;
        node.connect(lane.gain);
        node.onended = () => node.disconnect();
        lane.node = node;
        if (offset < asset.buffer.duration) node.start(now, offset);
      } else if (hasMark(cue.family)) playMark(sound, lane, cue, now + 0.01, offset);
    }
    if (!asset && !hasMark(cue.family)) scheduleBed(sound, lane, cue, now);
  }
  status() {
    const view = (lane) =>
      lane && {
        id: lane.id,
        source: this.pack.has(lane.id) ? 'local-pack' : 'stand-in',
        started: !!lane.gain,
      };
    return {
      base: this.base,
      bgm: view(this.lanes.bgm),
      event: view(this.lanes.event),
      muted: this.sound.muted,
      context: this.sound.ctx?.state || 'locked',
      packCues: this.pack.size,
      recent: this.history.map((change) => ({ ...change })),
    };
  }
}
