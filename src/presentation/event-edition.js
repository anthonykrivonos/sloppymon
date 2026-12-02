// Presentation preference only. Do not put an illustration or playback cursor in a journey.
const key = 'kanto.yellow.enhanced-events';
let enabled;
export function enhancedEvents() {
  if (enabled === undefined) {
    try {
      enabled = globalThis.localStorage?.getItem(key) === 'on';
    } catch {
      enabled = false;
    }
  }
  return enabled;
}
export function setEnhancedEvents(value) {
  enabled = value === true;
  try {
    globalThis.localStorage?.setItem(key, enabled ? 'on' : 'off');
  } catch {}
}
export function stillEvents(reduced) {
  return !!reduced || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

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
