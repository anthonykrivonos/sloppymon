const KEY = 'kanto.field.preferences.v1';

// What this device remembers about the field: whether sound is muted. Nothing else.
//
// Older builds also kept a motion setting in this record ("Battle animations: Off"). The game
// now has one presentation, full motion, on every device: that entry is never read, and neither
// is a system's request for less motion. The record itself is left as it was found, apart from
// the sound entry, so nothing a player stored is destroyed.
const record = (storage) => {
  try {
    const d = JSON.parse(storage()?.getItem(KEY) || 'null');
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  } catch {
    return {}; // unreadable or unavailable storage: the defaults, for this session
  }
};
/**
 * Whether this device asked for silence. A new device, or one whose storage cannot be read,
 * answers `otherwise`: what the session already has, so a choice made without storage holds.
 */
export function storedMute(otherwise = false, storage = () => globalThis.localStorage) {
  const r = record(storage);
  return 'mute' in r ? !!r.mute : !!otherwise;
}
/** Remembers the sound choice. A refused write is not an error: the choice holds this session. */
export function storeMute(mute, storage = () => globalThis.localStorage) {
  try {
    storage()?.setItem(KEY, JSON.stringify({ ...record(storage), mute: !!mute }));
  } catch {}
}
