const KEY = 'kanto.yellow.hints';

// Whether this device shows the tooltips (src/ui/tooltips.js). A device preference, like the
// text speed: it is no part of a journey or a save. Off unless the player turns it on in
// Options, on a new device and when storage cannot be read.
export function hintsPreference(storage = () => globalThis.localStorage) {
  let enabled = false;
  try {
    enabled = storage()?.getItem(KEY) === 'on';
  } catch {
    /* unavailable storage: Off */
  }
  return {
    get enabled() {
      return enabled;
    },
    set(on) {
      if (typeof on !== 'boolean') return;
      enabled = on;
      try {
        storage()?.setItem(KEY, on ? 'on' : 'off');
      } catch {
        /* still honoured for this session */
      }
    },
  };
}
