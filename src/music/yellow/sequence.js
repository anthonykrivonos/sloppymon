// The imported songs as event lists. data.json holds each song as the command bytes the game
// itself reads (written by tools/music-import.js); this file walks them the way the sound engine
// does and returns, per channel, a flat list of events with one exact loop point. Calls and
// counted loops are unrolled; the endless loop becomes `loop`, the index the list returns to.
// Nothing here knows about time in seconds: lengths stay in the engine's own units.
import data from './data.json';

export const SOURCE = data.source;
export const SONG_IDS = Object.freeze(Object.keys(data.songs));
export const PITCHES = Object.freeze(data.pitches.slice());
export const WAVES = Object.freeze(data.waves.map((w) => Object.freeze([...w].map((c) => parseInt(c, 16)))));

export function bytesOf(text) {
  const raw = atob(text),
    out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

// What the octave register holds when a song starts without setting it. Only the healed
// jingle does that (its first channel slides from whatever the Center's song left behind);
// the Center's own first channel sits in octave 3.
const INHERITED_OCTAVE = { MUSIC_PKMN_HEALED: 3 };

/** The 11-bit frequency register of a key; key = (octave - 1) * 12 + pitch, octave 1 to 8. */
export function registerOf(key, perfect = false) {
  const octave = Math.floor(key / 12),
    pitch = key - octave * 12;
  if (!(octave >= 0 && octave <= 7)) throw new RangeError(`key ${key} is outside octaves 1 to 8`);
  const signed = PITCHES[pitch] - 0x10000; // every table entry has its top bit set
  let reg = ((signed >> octave) + 0x800) & 0x7ff;
  // "Perfect pitch" adds one to the low byte only; the engine never carries into the high byte.
  if (perfect) reg = (reg & 0x700) | ((reg + 1) & 0xff);
  return reg;
}
/** Hertz of a register value on a pulse channel; the wave channel sounds an octave lower. */
export const hertz = (reg, wave = false) => (wave ? 65536 : 131072) / (2048 - reg);

const signature = (s) =>
  [s.octave, s.speed, s.volume, s.fade, s.wave, s.level, s.duty, s.pattern, s.vib?.join('.'), s.perfect, s.counter, s.ret, s.exec, s.sweep].join('|');

/**
 * Walk one channel. `chan` is the engine's channel number 1 to 8 (5 to 8 are the effect
 * channels, which read some bytes differently until `execute_music`).
 * Events:
 *   note  { k, u, key, perfect, volume, fade, duty | wave+level, vib, slide? , pattern? }
 *   rest  { k, u, vib, pattern? }
 *   drum  { k, u, ins }
 *   square{ k, u, volume, fade, duty, reg, sweep, pattern? }   effect channels 5 to 7
 *   noise { k, u, volume, fade, poly }                         effect channel 8
 *   tempo { k, value } · master { k, value } · pan { k, value }    take no time
 * `u` is note length × note speed, the number the engine multiplies by the tempo.
 * `vibSet` and `patternSet` mark the first timed event after the command that set them.
 * Returns { chan, events, loop, mark }: `loop` is the index the list returns to after its last
 * event (-1 when the channel ends); `mark` is the index of the first event after the place the
 * source loops back to, which is where the music's bars repeat (-1 when the channel ends).
 */
export function flattenChannel(code, start, chan, inheritedOctave = null) {
  // First find where the endless loops return to, then walk again and note the engine's state
  // each time one of those places is reached: the loop point is the first event of the first
  // pass that the channel later re-enters in exactly the same state.
  const targets = new Set();
  walkChannel(code, start, chan, inheritedOctave, targets, true);
  return earliestLoop(walkChannel(code, start, chan, inheritedOctave, targets, false));
}
// A first pass that differs from the later ones only in state the pass itself sets again (the
// octave left over at its end, say) yields the same events twice. Move the loop point back
// while the event before it equals the last event: the endless sequence stays the same.
function earliestLoop(channel) {
  const { events } = channel;
  let { loop } = channel;
  if (loop < 0) return channel;
  const text = events.map((e) => JSON.stringify(e));
  let end = events.length;
  while (loop > 0 && text[loop - 1] === text[end - 1]) {
    loop--;
    end--;
  }
  events.length = end;
  return { ...channel, loop };
}
/** The first `count` events of a channel with every loop simply followed (to check loop points). */
export const unrolledChannel = (code, start, chan, count, inheritedOctave = null) =>
  walkChannel(code, start, chan, inheritedOctave, new Set(), false, count).events.slice(0, count);
function walkChannel(code, start, chan, inheritedOctave, targets, scout, limit = 0) {
  const c = chan - 1,
    music = c < 4,
    waveChannel = c === 2 || c === 6,
    events = [],
    seen = new Map(),
    first = new Map();
  const s = {
    octave: inheritedOctave,
    speed: 1,
    volume: 0,
    fade: 0,
    wave: 0,
    level: 0,
    duty: 0,
    pattern: null,
    vib: null,
    perfect: false,
    counter: 1,
    ret: -1,
    exec: false,
    sweep: 8,
  };
  let pc = start,
    vibSet = false,
    patternSet = false,
    loop = -1,
    bars = -1,
    jumped = false,
    guard = 0;
  const where = () => `channel ${chan} at byte ${pc}`;
  const byte = () => {
    if (pc >= code.length) throw new Error(`Ran past the end of the data: ${where()}`);
    return code[pc++];
  };
  const word = () => {
    const lo = byte();
    return lo | (byte() << 8);
  };
  const timed = (e) => {
    if (vibSet) e.vibSet = true;
    if (patternSet) e.patternSet = true;
    vibSet = patternSet = false;
    events.push(e);
  };
  const keyOf = (octave, pitch) => {
    if (octave === null) throw new Error(`A note before any octave command: ${where()}`);
    return (octave - 1) * 12 + pitch;
  };
  // A note, rest or drum: the low nibble is its length, the high nibble what it is.
  const lengthed = (d, slide) => {
    const u = (((d & 15) + 1) * s.speed) & 255,
      kind = d & 0xf0;
    if (kind > 0xc0) throw new Error(`Unknown command byte ${d}: ${where()}`);
    if (kind === 0xc0) {
      const rest = { k: 'rest', u, vib: s.vib };
      if (s.pattern !== null && !waveChannel) rest.pattern = s.pattern;
      return timed(rest);
    }
    // On the music noise channel a byte below $B0 is a one-byte drum note; no song uses it.
    if (c === 3) throw new Error(`Unsupported one-byte drum note ${d}: ${where()}`);
    const e = { k: 'note', u, key: keyOf(s.octave, kind >> 4), perfect: s.perfect, vib: s.vib };
    if (waveChannel) Object.assign(e, { wave: s.wave, level: s.level });
    else Object.assign(e, { volume: s.volume, fade: s.fade, duty: s.duty });
    if (s.pattern !== null && !waveChannel) e.pattern = s.pattern;
    if (slide) e.slide = slide;
    timed(e);
  };
  for (;;) {
    if (++guard > 400000) throw new Error(`Channel ${chan} never ends or loops`);
    if (limit && events.length >= limit) break;
    if (!scout && targets.has(pc)) {
      const mark = `${pc}|${signature(s)}`;
      if (!first.has(pc)) first.set(pc, events.length);
      if (!seen.has(mark)) seen.set(mark, events.length);
      else if (jumped) {
        loop = seen.get(mark);
        bars = first.get(pc);
        if (loop === events.length) throw new Error(`An endless loop without a note: ${where()}`);
        break;
      }
    }
    jumped = false;
    const d = byte();
    if (d === 0xff) {
      if (s.ret < 0) break; // the channel is over
      pc = s.ret;
      s.ret = -1;
    } else if (d === 0xfd) {
      const to = word();
      s.ret = pc; // one level only, as in the engine: a call inside a call loses the outer return
      pc = to;
    } else if (d === 0xfe) {
      const count = byte(),
        to = word();
      if (count === 0) {
        if (scout) {
          if (targets.has(to)) break;
          targets.add(to);
        }
        pc = to;
        jumped = true;
      } else if (s.counter === count) s.counter = 1;
      else {
        s.counter++;
        pc = to;
      }
    } else if ((d & 0xf0) === 0xd0) {
      s.speed = d & 15;
      if (c !== 3) {
        const p = byte();
        if (waveChannel) {
          s.wave = p & 15;
          s.level = (p >> 4) & 3;
          if (s.wave > 5) throw new Error(`Wave ${s.wave} does not exist: ${where()}`);
        } else {
          s.volume = p >> 4;
          s.fade = p & 15;
        }
      }
    } else if (d === 0xe8) s.perfect = !s.perfect;
    else if (d === 0xea) {
      const delay = byte(),
        p = byte(),
        extent = p >> 4;
      // The extent is split: the larger half above the note, the smaller below.
      s.vib = Object.freeze([delay, (extent >> 1) + (extent & 1), extent >> 1, p & 15]);
      vibSet = true;
    } else if (d === 0xeb) {
      const modifier = byte(),
        p = byte(),
        target = keyOf(8 - (p >> 4), p & 15);
      lengthed(byte(), { modifier, key: target });
    } else if (d === 0xec) s.duty = byte() & 3;
    else if (d === 0xed) {
      const value = (byte() << 8) | byte();
      // On an effect channel the engine overwrites the tempo with $100 before every note.
      if (music) events.push({ k: 'tempo', value });
    } else if (d === 0xee) events.push({ k: 'pan', value: byte() });
    else if (d === 0xfc) {
      s.pattern = byte();
      s.duty = s.pattern >> 6;
      patternSet = true;
    } else if (d === 0xf0) events.push({ k: 'master', value: byte() });
    else if (d === 0xf8) s.exec = true;
    else if ((d & 0xf0) === 0xe0) {
      if (d > 0xe7) throw new Error(`Unknown command byte ${d}: ${where()}`);
      s.octave = 8 - (d & 15);
    } else if ((d & 0xf0) === 0x20 && c >= 4 && !s.exec) {
      const u = (((d & 15) + 1) * s.speed) & 255,
        p = byte();
      if (c === 7) timed({ k: 'noise', u, volume: p >> 4, fade: p & 15, poly: byte() });
      else {
        const e = { k: 'square', u, volume: p >> 4, fade: p & 15, duty: s.duty, reg: word(), sweep: s.sweep };
        if (s.pattern !== null) e.pattern = s.pattern;
        timed(e);
      }
    } else if (d === 0x10 && c >= 4 && !s.exec) s.sweep = byte();
    else if (d >= 0xd0) throw new Error(`Unknown command byte ${d}: ${where()}`);
    else if (c === 3 && (d & 0xf0) === 0xb0) {
      const ins = byte();
      if (!(ins >= 1 && ins <= 19)) throw new Error(`Drum ${ins} does not exist: ${where()}`);
      timed({ k: 'drum', u: (((d & 15) + 1) * s.speed) & 255, ins });
    } else lengthed(d, null);
  }
  return { chan, events, loop, mark: bars };
}

const cache = new Map();
/** The imported song, untouched: { id, jingle, channels: [{ chan, events, loop }] }. */
export function importedSong(id) {
  if (cache.has(id)) return cache.get(id);
  if (!Object.hasOwn(data.songs, id)) return null;
  const entry = data.songs[id],
    base = entry.of ? data.songs[entry.of] : entry,
    code = bytesOf(base.code);
  const song = {
    id,
    jingle: !!base.jingle,
    channels: entry.channels.map(([chan, at]) => flattenChannel(code, at, chan, INHERITED_OCTAVE[entry.of || id] ?? null)),
  };
  cache.set(id, song);
  return song;
}

/** Code bytes, channel entries and inherited octave of a song, for tools and tests. */
export function songSource(id) {
  const entry = data.songs[id],
    base = entry.of ? data.songs[entry.of] : entry;
  return { code: bytesOf(base.code), channels: entry.channels, octave: INHERITED_OCTAVE[entry.of || id] ?? null, entry };
}

/** The 19 drum instruments: each a list of [frames, volume, fade, polynomial]. */
export const DRUMS = Object.freeze(
  data.drums.map((text) =>
    Object.freeze(flattenChannel(bytesOf(text), 0, 8).events.map((e) => Object.freeze([e.u, e.volume, e.fade, e.poly]))),
  ),
);
