// The battle entrance, the evolution scene and the ball's release detail are part of the game
// for every player. There is no setting that leaves them out: the old "Event scenes: Standard /
// Enhanced" choice is gone, and what a device stored for it (`kanto.yellow.enhanced-events`) is
// never read. Do not put an illustration or playback cursor in a journey.

// One in-memory mailbag per actual fight. A repeated result, stale finish callback, reload or
// discarded battle cannot replay an observation. Multiple slots and chained stages keep order.
export function evolutionQueue() {
  let owner = null,
    changes = [];
  const seen = new WeakSet();
  return {
    record(bout, result) {
      if (!bout || !result?.evolutions?.length || seen.has(result)) return;
      seen.add(result);
      if (owner !== bout) {
        owner = bout;
        changes = [];
      }
      changes.push(...result.evolutions);
    },
    take(bout) {
      if (bout !== owner) return [];
      const out = changes;
      owner = null;
      changes = [];
      return out;
    },
    clear() {
      owner = null;
      changes = [];
    },
  };
}
