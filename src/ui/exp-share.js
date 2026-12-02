const KEY = 'kanto.yellow.exp-share';

// A device preference, like text speed. It doesn't alter the journey or require a save migration.
// Default On preserves the existing bench XP rate for new games, old saves and callers without options.
export function expSharePreference(storage = () => globalThis.localStorage) {
  let enabled = true;
  try { enabled = storage()?.getItem(KEY) !== 'off'; } catch { /* unavailable storage: default On */ }
  return {
    get enabled() { return enabled; },
    set(on) {
      if (typeof on !== 'boolean') return;
      enabled = on;
      try { storage()?.setItem(KEY, on ? 'on' : 'off'); } catch { /* still honored for this session */ }
    },
  };
}
