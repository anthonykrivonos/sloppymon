// The imported sound effects (sfx.json, written by tools/sfx-import.js): every effect of the
// original as the bytes the game itself reads, the number each has in each of the four sound
// banks, the call of every species and the sound of every move. This file only reads them;
// src/sound/effects.js decides what plays. Nothing here knows about audio.
import data from './sfx.json';
import { bytesOf, flattenChannel } from './sequence.js';

export const EFFECT_SOURCE = data.source;
export const EFFECT_IDS = Object.freeze(Object.keys(data.effects));
export const BANKS = Object.freeze([1, 2, 3, 4]);
/** Numbers 1 to 19 are the drums of the music, 20 to 133 the 38 calls (three channels each). */
export const CRY_FIRST = 20,
  CRY_END = 134;
export const CRY_BASES = 38;
/** The moves whose sound is the user's own call (Growl and Roar), by move number. */
export const CRY_MOVES = Object.freeze([45, 46]);

const pad = (n) => n.toString(16).toUpperCase().padStart(2, '0');
export const cryKey = (base) => `SFX_CRY_${pad(base)}`;

// Each bank's table: number → [effect, which of its channels this number starts at].
const tables = Object.create(null),
  numbers = Object.create(null);
for (const bank of BANKS) {
  const table = (tables[bank] = new Map()),
    own = (numbers[bank] = Object.create(null));
  for (let b = 0; b < CRY_BASES; b++) {
    for (let c = 0; c < 3; c++) table.set(CRY_FIRST + b * 3 + c, [cryKey(b), c]);
    own[cryKey(b)] = CRY_FIRST + b * 3;
  }
  let n = CRY_END;
  for (const key of data.banks[bank]) {
    const count = data.effects[key].channels.length;
    for (let c = 0; c < count; c++) table.set(n + c, [key, c]);
    own[key.replace(/@\d$/, '')] = n;
    n += count;
  }
}
/** The bank whose table defines an effect's number (the constant of the disassembly). */
export const homeBank = (id) => BANKS.find((bank) => id in numbers[bank]) ?? null;
/** The number the game's code means by an effect ID: its place in the bank that has it. */
export const numberOf = (id) => numbers[homeBank(id)]?.[id] ?? null;
/** Every effect ID a bank can play by its own name. */
export const bankEffects = (bank) => Object.keys(numbers[bank]);
/**
 * What a request for `id` plays while `bank` is loaded: { key, from, number }. `key` is the
 * effect whose data is used and `from` the first of its channels that sounds. The number is
 * looked up in the loaded bank's own table, as the game does, so a request made with the wrong
 * bank loaded plays what the game plays: another effect, or the later channels of one.
 */
export function resolve(id, bank = homeBank(id)) {
  const number = numberOf(id);
  if (number === null) return null;
  const hit = tables[bank]?.get(number);
  return hit ? { key: hit[0], from: hit[1], number } : null;
}

const flat = new Map();
function channelsOf(key) {
  if (!flat.has(key)) {
    const entry = data.effects[key],
      code = bytesOf(entry.code);
    flat.set(key, entry.channels.map(([chan, at]) => flattenChannel(code, at, chan)));
  }
  return flat.get(key);
}
/**
 * An effect as a song the Sequencer plays: { id, channels, mods? }. `from` leaves out the
 * channels before that one (see resolve). `mods` is { pitch, tempo, battle } for a call or a
 * battle effect, the two bytes the game sets before it asks for the sound.
 */
export function effectSong(key, { from = 0, mods = null } = {}) {
  if (!Object.hasOwn(data.effects, key)) return null;
  const channels = channelsOf(key).slice(from);
  return mods ? { id: key, channels, mods } : { id: key, channels };
}
/** A species' call by its number in the register (1 to 151): { key, pitch, tempo }. */
export function cryOf(dex) {
  const row = data.cries[dex - 1];
  return row ? { key: cryKey(row[0]), pitch: row[1], tempo: row[2] } : null;
}
/** The sound of a move by its number (1 to 165, 166 the spare row): { id, pitch, tempo }. */
export function moveSound(move) {
  const row = data.moves[move - 1];
  return row ? { id: row[0], pitch: row[1], tempo: row[2] } : null;
}
/** The sounds an animation plays: [[frames after its start, move number whose sound it is]]. */
export const animationSounds = (animation) => data.anims[animation - 1] || [];
/** The animations that are not moves (a status taking hold, a thrown ball), by name. */
export const ANIMATIONS = Object.freeze({ ...data.animIds });
export const BANK_COPIES = Object.freeze(data.variants.slice());
/** The bank a song is in (1 to 4): a sound is looked up in the bank of the song that plays. */
export const musicBank = (id) => data.musicBanks[id] || 1;
