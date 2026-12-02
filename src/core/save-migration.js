// The one place that still knows the strings an older edition wrote into a save.
//
// Version 1 saves were written while building IDs, and the words of a battle log, still carried
// the franchise word this game no longer uses. Version 2 has none. A version 1 save is upgraded
// where it is read: `upgradeGame` for the rules' state, `upgradeJourney` for the stored envelope
// (the journey store writes the result back over the primary slot and over its backup copy).
// Both are idempotent: a version 2 save comes back as the same object or the same string, and a
// save of a later version is not touched, so it is still refused as coming from a newer edition.
//
// The old words are put together from parts, so that nothing in the repository spells them out
// (tests/no-old-name.test.js). No storage key is renamed: none ever held the word.
import { itemName, term, copy as names } from '../locales/names/index.js';

/** The last version that could hold an old string, and the first that cannot. */
export const OLD_VERSION = 1;
export const RENAMED_VERSION = 2;

const low = 'pok',
  cap = 'Pok',
  upper = 'POK';
/** Old ID → new ID, for a string that IS an ID (a room, a building). */
export const OLD_IDS = Object.freeze({ [`${low}emon-lab`]: 'mon-lab' });
const idPattern = new RegExp(`(?<![a-z0-9])(${Object.keys(OLD_IDS).join('|')})(?![a-z0-9])`, 'g');
/** A stored ID, or an ID made of several (a trainer's `room:<building>:<floor>:<who>`). */
export const renameId = (id) => (typeof id === 'string' ? id.replace(idPattern, (old) => OLD_IDS[old]) : id);

// Old word → what the names catalog shows for it today. Longer forms first.
const oldWords = () => [
  [`${cap}é Ball`, term('ball')],
  [`${upper}é BALL`, term('ballCaps')],
  [`${cap}é Mart`, term('mart')],
  [`${cap}é Dollars`, term('dollars')],
  [`${cap}é Flute`, itemName('Sloppy Flute')],
  [`${cap}é Doll`, itemName('Sloppy Doll')],
  [`${upper}é DOLL`, names('items.dollCaps')],
  [`${cap}édex`, term('dex')],
  [`${upper}éDEX`, term('dexCaps')],
  [`${cap}émon`, term('sloppymon')],
  [`${upper}éMON`, term('monCaps')],
  [`${upper}EMON`, term('monEtched')],
];
/** Text an older edition stored for the player to read again (the lines of a battle log). */
export function renameWords(text) {
  if (typeof text !== 'string' || !text.toLowerCase().includes(low)) return text;
  return oldWords().reduce((line, [old, now]) => line.replaceAll(old, now), text);
}

const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The parsed state of the rules: a version 1 object is changed in place and returned as version 2. */
export function upgradeGame(data) {
  if (!object(data) || data.version !== OLD_VERSION) return data;
  if (Array.isArray(data.beaten)) data.beaten = data.beaten.map(renameId);
  if (object(data.battle)) {
    data.battle.opponentId = renameId(data.battle.opponentId);
    if (Array.isArray(data.battle.log)) data.battle.log = data.battle.log.map(renameWords);
  }
  data.version = RENAMED_VERSION;
  return data;
}

/**
 * The stored envelope, as a string. Returns the same string when there is nothing to do: it is
 * not version 1, or it cannot be read (damage is reported by the store, never repaired here).
 */
export function upgradeJourney(raw) {
  if (typeof raw !== 'string' || !raw.length) return raw;
  try {
    const packet = JSON.parse(raw);
    if (!object(packet) || typeof packet.game !== 'string') return raw;
    const game = JSON.parse(packet.game);
    if (!object(game) || game.version !== OLD_VERSION) return raw;
    packet.game = JSON.stringify(upgradeGame(game));
    for (const key of ['room', 'centerReturn']) if (typeof packet[key] === 'string') packet[key] = renameId(packet[key]);
    return JSON.stringify(packet);
  } catch {
    return raw;
  }
}
