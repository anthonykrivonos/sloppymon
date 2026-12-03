// When the stream may run, and which keys ask for it. The rule is here, by itself, so that it
// can be read and tested without the rest of the game: src/main.js gathers the facts.

/** The keyboard shortcuts of the field: the page a key opens. P is the stream's (held, not
 * pressed), so the party is on T, for team. */
export const SHORTCUTS = Object.freeze({
  KeyM: 'map',
  KeyT: 'party',
  KeyJ: 'journal',
  KeyI: 'journal',
  KeyV: 'photo',
  KeyH: 'controls',
  KeyF: 'photo',
  KeyB: 'party',
});
/** The key that is held for the stream, and the pad button that does the same (X). */
export const STREAM_KEY = 'KeyP',
  STREAM_PAD_BUTTON = 2;

/**
 * True when the player may make water: whenever they could also walk. Every fact is true when
 * the thing it names is going on. Not in a fight (decided or staged), a menu, dialogue, a
 * scene, the opening, photo mode, on the title screen, on a spinner ride, at the counter of a
 * Center, or while the game has taken the controls.
 */
export function streamAllowed(facts) {
  return (
    !!facts.playing &&
    !facts.battle &&
    !facts.staged &&
    !facts.locked &&
    !facts.photo &&
    !facts.modal &&
    !facts.opening &&
    !facts.riding &&
    !facts.treatment &&
    !facts.scene &&
    !facts.entry
  );
}
/** True while the stream is asked for: P, the pad's X, or the touch pad's own P button. */
export const streamWanted = (keys, touch, pad) => keys.has(STREAM_KEY) || !!touch || !!pad;
