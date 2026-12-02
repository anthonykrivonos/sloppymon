// SloppyMon's own twist on every song. The import (src/music/yellow) stays as the game has it;
// each song is bent here, when it is first played, by the few small alterations listed for it
// in QUIRKS. docs/MUSIC.md says in plain words what each one does. Everything is deterministic:
// the same song is bent the same way every time.
//
// A quirk is [name, ...numbers]. Lengths are in the engine's units (12 = a sixteenth at the
// usual note speed, 48 = a beat, 192 = a 4/4 bar). A role is 'lead' (pulse 2), 'harmony'
// (pulse 1), 'bass' (wave) or a channel number; jingles use the effect channels of the same kind.
import { importedSong } from './yellow/sequence.js';

const ROLE = { harmony: 1, lead: 2, bass: 3, drums: 4 };
// Noise settings of the two percussion sounds the quirks add: [frames, volume, fade, polynomial].
// Both use the short 7-step noise, which the hardware turns into a pitched, tinny clank.
const TICKS = {
  cowbell: [[1, 8, 2, 0x29]],
  block: [[1, 7, 1, 0x18]],
  bell: [[1, 8, 3, 0x08]],
};

const channelOf = (song, role) => {
  const n = ROLE[role] ?? role;
  return song.channels.find((c) => c.chan === n) || song.channels.find((c) => c.chan === n + 4) || null;
};
const need = (song, role) => {
  const c = channelOf(song, role);
  if (!c) throw new Error(`${song.id} has no ${role} channel`);
  return c;
};
const unitsOf = (events, from = 0, to = events.length) => {
  let u = 0;
  for (let i = from; i < to; i++) u += events[i].u || 0;
  return u;
};
/** Units before the loop point and in one loop of a channel (loop 0 when it ends). */
export const shapeOf = (c) => ({
  intro: unitsOf(c.events, 0, c.loop < 0 ? c.events.length : c.loop),
  loop: c.loop < 0 ? 0 : unitsOf(c.events, c.loop),
});
// Where the song's bars start: the position of the place the source marks as the loop start.
const originOf = (song) => {
  const c = channelOf(song, 'lead') || song.channels[0];
  return unitsOf(c.events, 0, Math.max(0, c.mark ?? 0));
};
// Replace events one by one; fn returns undefined (keep), an event or a list. Keeps the loop
// and mark indices pointing at the same place.
function rewrite(c, fn) {
  const out = [];
  let loop = c.loop,
    mark = c.mark ?? -1,
    pos = 0;
  c.events.forEach((e, i) => {
    if (i === c.loop) loop = out.length;
    if (i === c.mark) mark = out.length;
    const r = e.u ? fn(e, pos, i) : undefined;
    pos += e.u || 0;
    if (r === undefined) out.push(e);
    else out.push(...[].concat(r));
  });
  c.events = out;
  c.loop = loop;
  c.mark = mark;
}
const plain = (e) => {
  const { vibSet, patternSet, slide, ...rest } = e;
  return rest;
};
const sounding = (e) => e.k === 'note' || e.k === 'square';
const shiftKey = (e, semis) => {
  const key = e.key + semis;
  return key >= 0 && key < 96 ? key : e.key - semis;
};

const OPS = {
  // The whole song a few percent faster (positive) or slower.
  lean(song, percent) {
    let any = false;
    for (const c of song.channels)
      for (const e of c.events)
        if (e.k === 'tempo') {
          e.value = Math.max(1, Math.round((e.value * 100) / (100 + percent)));
          any = true;
        }
    if (!any) throw new Error(`${song.id} sets no tempo to lean on`);
  },
  // Straight pairs become long-short: within every `grid` units the midpoint moves `shift` later.
  swing(song, grid, shift) {
    const half = grid / 2,
      origin = originOf(song) % grid;
    const warp = (p) => {
      const q = (((p - origin) % grid) + grid) % grid,
        base = p - q;
      return Math.round(base + (q <= half ? (q * (half + shift)) / half : half + shift + ((q - half) * (half - shift)) / half));
    };
    for (const c of song.channels) {
      const { intro, loop } = shapeOf(c);
      if (loop % grid) throw new Error(`${song.id} channel ${c.chan}: a loop of ${loop} cannot swing in ${grid}`);
      let pos = 0,
        at = 0;
      const first = warp(0);
      for (const e of c.events) {
        if (!e.u) continue;
        pos += e.u;
        const end = Math.max(at + 1, warp(pos) - first);
        e.u = end - at;
        at = end;
      }
      const now = shapeOf(c);
      // The loop must keep its length exactly, or the channels would drift apart.
      if (now.loop !== loop || (c.loop < 0 && now.intro !== warp(intro) - first))
        throw new Error(`${song.id} channel ${c.chan}: swing changed the loop length`);
    }
  },
  // A thinner (or fatter) pulse on one voice. 0 is the thinnest, the kazoo.
  kazoo(song, role, duty) {
    for (const e of need(song, role).events)
      if (sounding(e)) {
        e.duty = e.duty === duty ? (duty + 1) & 3 : duty;
        delete e.pattern;
      }
  },
  // Long notes are approached from below, like a slide whistle.
  slide(song, role, min, cents, frames) {
    for (const e of need(song, role).events) if (e.k === 'note' && e.u >= min && !e.slide) e.bend = { cents, frames };
  },
  // Long notes wobble far wider and slower than the game's own vibrato.
  wobble(song, role, min, cents, hertz) {
    for (const e of need(song, role).events) if (e.k === 'note' && e.u >= min) e.wobble = { cents, hertz };
  },
  // Long notes sag in pitch as they end.
  sag(song, role, min, cents, frames) {
    for (const e of need(song, role).events) if (e.k === 'note' && e.u >= min) e.droop = { cents, frames };
  },
  // The note that runs into the loop point (or ends the song) falls away.
  droop(song, role, cents, frames) {
    const c = need(song, role),
      { events } = c,
      { intro, loop } = shapeOf(c),
      origin = unitsOf(events, 0, Math.max(0, c.mark ?? 0));
    // Of the notes inside the loop, the one that ends nearest before the bar line it loops at.
    let best = -1,
      bestGap = Infinity,
      pos = 0;
    events.forEach((e, i) => {
      pos += e.u || 0;
      if (e.k !== 'note' || (loop && pos <= intro)) return;
      const gap = loop ? (((origin - pos) % loop) + loop) % loop : -pos;
      if (gap < bestGap) [best, bestGap] = [i, gap];
    });
    if (best < 0) throw new Error(`${song.id} has no note to droop`);
    events[best] = { ...events[best], droop: { cents, frames } };
  },
  // Every nth long note starts on the wrong pitch and resolves late.
  oops(song, role, nth, semis, min) {
    let count = 0,
      done = 0;
    rewrite(need(song, role), (e) => {
      if (e.k !== 'note' || e.u < min || e.slide || ++count % nth) return undefined;
      const wrong = Math.max(1, Math.round(e.u / 3));
      done++;
      return [
        { ...e, u: wrong, key: shiftKey(e, semis) },
        { ...plain(e), u: e.u - wrong },
      ];
    });
    if (!done) throw new Error(`${song.id}: no note for oops`);
  },
  // Every nth note is preceded by a tiny grace note, a hiccup.
  hiccup(song, role, nth, semis, min) {
    let count = 0,
      done = 0;
    rewrite(need(song, role), (e) => {
      if (e.k !== 'note' || e.u < min || e.slide || ++count % nth) return undefined;
      const grace = Math.max(2, Math.min(5, Math.round(e.u / 6)));
      done++;
      return [
        { ...e, u: grace, key: shiftKey(e, semis) },
        { ...plain(e), u: e.u - grace },
      ];
    });
    if (!done) throw new Error(`${song.id}: no note for hiccup`);
  },
  // Where the bass repeats a pitch, every second repeat steps away and back.
  walk(song, role, semis) {
    let previous = null,
      run = 0,
      done = 0;
    for (const e of need(song, role).events) {
      if (e.k !== 'note') continue;
      if (e.key === previous) {
        if (++run % 2) {
          e.key = shiftKey(e, semis);
          done++;
        }
      } else {
        previous = e.key;
        run = 0;
      }
    }
    if (!done) throw new Error(`${song.id}: the ${role} never repeats a pitch`);
  },
  // A register shift for the raw-frequency notes of an effect.
  tune(song, role, cents) {
    for (const e of need(song, role).events)
      if (e.k === 'square') e.reg = Math.max(0, Math.min(2047, Math.round(2048 - (2048 - e.reg) / 2 ** (cents / 1200))));
  },
  // The noise of an effect switches to the short, tinny pattern.
  rattle(song) {
    let done = 0;
    for (const c of song.channels)
      for (const e of c.events)
        if (e.k === 'noise') {
          e.poly ^= 8;
          done++;
        }
    if (!done) throw new Error(`${song.id} has no noise to rattle`);
  },
  // An extra percussion tick every `every` units, `offset` units after the bar line.
  tick(song, kind, every, offset) {
    const segments = TICKS[kind];
    if (!segments) throw new Error(`Unknown tick ${kind}`);
    const origin = originOf(song),
      due = (p) => (((p - origin - offset) % every) + every) % every === 0,
      hit = (u) => ({ k: 'drum', u, ins: 0, segments });
    let drums = song.channels.find((c) => c.chan === 4);
    if (!drums) {
      // No drummer in this song: one sits in. The new channel is cut into exactly the same
      // lengths as the channel that sets the tempo, because the engine times every note from
      // the tempo at the moment it starts: only then do the two stay together for ever.
      const ref = song.channels.find((c) => c.events.some((e) => e.k === 'tempo')) || channelOf(song, 'lead') || song.channels[0],
        events = [];
      let loop = ref.loop,
        mark = ref.mark ?? -1;
      ref.events.forEach((e, i) => {
        if (i === ref.loop) loop = events.length;
        if (i === ref.mark) mark = events.length;
        if (e.u) events.push({ k: 'rest', u: e.u, vib: null });
      });
      drums = { chan: 4, events, loop, mark };
      song.channels.push(drums);
    }
    if (shapeOf(drums).loop % every) throw new Error(`${song.id}: the drum loop cannot be counted in ${every}`);
    rewrite(drums, (e, pos) => {
      const out = [];
      let from = pos,
        kind = e;
      for (let p = pos; p < pos + e.u; p++) {
        if (!due(p)) continue;
        if (p === pos) {
          if (e.k === 'rest') kind = hit(0);
          continue;
        }
        out.push({ ...kind, u: p - from });
        kind = hit(0);
        from = p;
      }
      out.push({ ...kind, u: pos + e.u - from });
      // Only the first piece may keep the flags of the original event.
      return out.map((x, i) => (i ? plain(x) : x));
    });
  },
  // The drummer misses: every `period` units, the hits in a window of `span` become rests.
  miss(song, period, from, span) {
    const drums = need(song, 4),
      origin = originOf(song);
    if (shapeOf(drums).loop % period) throw new Error(`${song.id}: the drum loop cannot be counted in ${period}`);
    let done = 0;
    rewrite(drums, (e, pos) => {
      const q = (((pos - origin) % period) + period) % period;
      if (e.k !== 'drum' || q < from || q >= from + span) return undefined;
      done++;
      return { k: 'rest', u: e.u, vib: null };
    });
    if (!done) throw new Error(`${song.id}: nothing for the drummer to miss`);
  },
};

/** Song → its quirks. Every imported song has an entry of its own. */
export const QUIRKS = Object.freeze({
  MUSIC_PALLET_TOWN: [['slide', 'lead', 72, -200, 7], ['droop', 'lead', -350, 22]],
  MUSIC_POKECENTER: [['swing', 48, 6], ['tick', 'block', 96, 48]],
  MUSIC_GYM: [['oops', 'lead', 6, 1, 72], ['kazoo', 'harmony', 0]],
  MUSIC_CITIES1: [['wobble', 'lead', 96, 45, 5.5], ['miss', 3072, 2976, 96]],
  MUSIC_CITIES2: [['hiccup', 'lead', 5, 12, 24], ['lean', -3]],
  MUSIC_CELADON: [['kazoo', 'lead', 0], ['swing', 48, 5]],
  MUSIC_CINNABAR: [['walk', 'bass', -2], ['slide', 'lead', 48, -150, 5]],
  MUSIC_VERMILION: [['oops', 'lead', 5, 1, 72], ['miss', 1152, 1104, 48]],
  MUSIC_LAVENDER: [['wobble', 'bass', 96, 55, 3.3], ['sag', 'harmony', 96, -70, 30], ['lean', -4]],
  MUSIC_SS_ANNE: [['swing', 48, 6], ['slide', 'lead', 48, -100, 5]],
  MUSIC_MEET_PROF_OAK: [['hiccup', 'lead', 6, 12, 24], ['lean', 3]],
  MUSIC_MEET_RIVAL: [['kazoo', 'lead', 1], ['lean', 2]],
  MUSIC_MUSEUM_GUY: [['oops', 'lead', 4, -1, 36], ['slide', 'harmony', 72, -200, 6]],
  MUSIC_SAFARI_ZONE: [['slide', 'lead', 48, -300, 6], ['tick', 'cowbell', 48, 24]],
  MUSIC_PKMN_HEALED: [['oops', 'lead', 3, 1, 48]],
  MUSIC_ROUTES1: [['oops', 'lead', 3, 1, 72], ['swing', 48, 6]],
  MUSIC_ROUTES2: [['slide', 'lead', 72, -200, 6], ['miss', 1920, 1824, 96]],
  MUSIC_ROUTES3: [['wobble', 'lead', 72, 40, 6], ['kazoo', 'harmony', 0]],
  MUSIC_ROUTES4: [['walk', 'bass', 2], ['hiccup', 'lead', 7, 12, 32]],
  MUSIC_INDIGO_PLATEAU: [['kazoo', 'harmony', 0], ['miss', 3072, 2880, 192]],
  MUSIC_GYM_LEADER_BATTLE: [['lean', 2], ['kazoo', 'harmony', 1], ['tick', 'block', 96, 48]],
  MUSIC_TRAINER_BATTLE: [['lean', 2], ['hiccup', 'lead', 9, 12, 48]],
  MUSIC_WILD_BATTLE: [['lean', 3], ['tick', 'cowbell', 48, 0]],
  MUSIC_FINAL_BATTLE: [['lean', 3], ['slide', 'lead', 96, -100, 4]],
  MUSIC_DEFEATED_TRAINER: [['oops', 'lead', 2, 1, 48], ['tick', 'cowbell', 24, 12]],
  MUSIC_DEFEATED_WILD_MON: [['slide', 'lead', 96, -300, 8], ['droop', 'lead', -200, 14]],
  MUSIC_DEFEATED_GYM_LEADER: [['wobble', 'lead', 96, 50, 6.5], ['tick', 'cowbell', 96, 48]],
  MUSIC_TITLE_SCREEN: [['slide', 'lead', 96, -200, 6], ['miss', 2304, 2208, 96], ['droop', 'lead', -300, 18]],
  MUSIC_CREDITS: [['oops', 'lead', 9, 1, 96], ['droop', 'lead', -500, 40]],
  MUSIC_HALL_OF_FAME: [['wobble', 'harmony', 144, 35, 4.5], ['hiccup', 'lead', 4, 12, 24]],
  MUSIC_OAKS_LAB: [['swing', 48, 5], ['droop', 'lead', -250, 16]],
  MUSIC_JIGGLYPUFF_SONG: [['sag', 'lead', 72, -90, 26], ['lean', -5]],
  MUSIC_BIKE_RIDING: [['lean', 4], ['tick', 'bell', 192, 144]],
  MUSIC_SURFING: [['wobble', 'lead', 60, 50, 2.6], ['droop', 'lead', -200, 20]],
  MUSIC_GAME_CORNER: [['tick', 'cowbell', 48, 24], ['hiccup', 'lead', 6, 12, 24]],
  MUSIC_YELLOW_INTRO: [['hiccup', 'lead', 5, 12, 24], ['droop', 'lead', -400, 30]],
  MUSIC_DUNGEON1: [['kazoo', 'lead', 0], ['tick', 'block', 96, 72], ['lean', -2]],
  MUSIC_DUNGEON2: [['wobble', 'lead', 48, 40, 4], ['hiccup', 'harmony', 8, 12, 48]],
  MUSIC_DUNGEON3: [['slide', 'lead', 72, -150, 6], ['sag', 'lead', 96, -80, 24]],
  MUSIC_CINNABAR_MANSION: [['kazoo', 'harmony', 0], ['oops', 'lead', 7, 1, 48]],
  MUSIC_POKEMON_TOWER: [['wobble', 'lead', 96, 60, 3.8], ['sag', 'harmony', 84, -60, 24], ['lean', -2]],
  MUSIC_SILPH_CO: [['kazoo', 'lead', 0], ['tick', 'block', 48, 24]],
  MUSIC_MEET_EVIL_TRAINER: [['wobble', 'lead', 48, 45, 7], ['walk', 'harmony', 1]],
  MUSIC_MEET_FEMALE_TRAINER: [['hiccup', 'lead', 3, 12, 24], ['kazoo', 'harmony', 0]],
  MUSIC_MEET_MALE_TRAINER: [['oops', 'lead', 3, 1, 72], ['tick', 'block', 48, 24]],
  MUSIC_SURFING_PIKACHU: [['wobble', 'lead', 72, 45, 5], ['kazoo', 'harmony', 1]],
  MUSIC_MEET_JESSIE_JAMES: [['slide', 'lead', 48, -300, 7], ['tick', 'block', 96, 48]],
  MUSIC_YELLOW_UNUSED_SONG: [['kazoo', 'lead', 0], ['miss', 2304, 2208, 96]],
  MUSIC_GB_PRINTER: [['hiccup', 'bass', 11, 12, 12], ['tick', 'block', 96, 0]],
  MUSIC_INTRO_BATTLE: [['lean', 3], ['oops', 'lead', 5, 1, 48]],
  MUSIC_UNUSED_SONG: [['wobble', 'lead', 48, 40, 5], ['lean', -3]],
  SFX_HEALING_MACHINE: [['kazoo', 'harmony', 1], ['tune', 'harmony', 100]],
  SFX_GET_KEY_ITEM: [['wobble', 'lead', 40, 40, 7], ['hiccup', 'lead', 1, 12, 40]],
  SFX_GET_ITEM_1: [['slide', 'lead', 48, -300, 6]],
  SFX_CAUGHT_MON: [['droop', 'lead', -250, 20]],
  SFX_DEX_PAGE_ADDED: [['kazoo', 'lead', 0], ['tune', 'lead', -100]],
  SFX_LEVEL_UP: [['wobble', 'lead', 48, 60, 8], ['slide', 'harmony', 48, -200, 5]],
  SFX_POKEFLUTE: [['wobble', 'bass', 48, 50, 4.2], ['oops', 'bass', 6, 1, 24]],
  YELLOW_BADGE_POOF_CH2: [['rattle']],
  // The alternate entries are the same songs: they keep the quirks of the song they start.
  YELLOW_RIVAL_ALTERNATE_START: 'MUSIC_MEET_RIVAL',
  YELLOW_RIVAL_ALTERNATE_TEMPO: 'MUSIC_MEET_RIVAL',
  YELLOW_CITIES1_ALTERNATE_TEMPO: 'MUSIC_CITIES1',
});
export const quirksOf = (id) => {
  const q = QUIRKS[id];
  return typeof q === 'string' ? QUIRKS[q] : q || null;
};

/** Apply a list of quirks to a song; the song given is not changed. */
export function bend(song, quirks) {
  const out = { ...song, channels: song.channels.map((c) => ({ ...c, events: c.events.map((e) => ({ ...e })) })) };
  for (const [name, ...args] of quirks) {
    if (!Object.hasOwn(OPS, name)) throw new Error(`Unknown quirk ${name}`);
    OPS[name](out, ...args);
  }
  return out;
}

const cache = new Map();
/** The song as SloppyMon plays it, or null for an unknown ID. */
export function quirkedSong(id) {
  if (cache.has(id)) return cache.get(id);
  const song = importedSong(id),
    quirks = quirksOf(id);
  if (!song) return null;
  if (!quirks) throw new Error(`${id} has no quirk`);
  const out = bend(song, quirks);
  cache.set(id, out);
  return out;
}
