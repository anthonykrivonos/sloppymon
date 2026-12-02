import { TOWER_LAYOUT } from './story/tower-plan.js';
import { futureSpinner } from './spinners/save.js';
// The key names are the ones every edition has used. Web Storage replaces one key atomically;
// the second key is a last-good checkpoint, not a transaction or a cloud backup.
// `upgrade` (src/core/save-migration.js) turns the stored string of an older edition into
// today's. `inspect` writes its result back over the primary slot and over the backup copy; when
// that write fails the old string stays and `decode`, which upgrades too, still reads it. A save
// that `newer` recognises is never rewritten.
export const JOURNEY = 'kanto.field.journey.v1';
export const PREVIOUS = JOURNEY + '.previous';
const unseen = Symbol('storage not read');
export function journeyStore(storage, decode, newer = () => false, upgrade = (raw) => raw) {
  let observed = unseen,
    good = null;
  const unpack = (raw) => {
    try {
      return raw ? decode(raw) : null;
    } catch {
      return null;
    }
  };
  const current = (db, key) => {
    const raw = db.getItem(key);
    if (raw === null || newer(raw)) return raw;
    let next;
    try {
      next = upgrade(raw);
    } catch {
      return raw;
    }
    if (typeof next !== 'string' || next === raw) return raw;
    try {
      db.setItem(key, next);
      return next;
    } catch {
      return raw; // still the old string in storage; decode upgrades what it reads
    }
  };
  const inspect = () => {
    try {
      const db = storage(),
        raw = current(db, JOURNEY);
      observed = raw;
      const value = unpack(raw);
      if (value) {
        good = raw;
        try {
          current(db, PREVIOUS); // the backup copy is brought up to date with it
        } catch {}
        return { value, occupied: true, status: 'current' };
      }
      good = null;
      // Do not silently downgrade a journey written by a future edition.
      if (newer(raw)) return { value: null, occupied: true, status: 'newer' };
      const previous = current(db, PREVIOUS),
        fallback = unpack(previous);
      if (fallback) return { value: fallback, occupied: true, status: 'recovered' };
      const occupied = raw !== null || previous !== null;
      return {
        value: null,
        occupied,
        status: newer(previous) ? 'newer' : occupied ? 'damaged' : 'empty',
      };
    } catch {
      return { value: null, occupied: false, status: 'unavailable' };
    }
  };
  const write = (packet, fresh = false, force = false) => {
    try {
      const db = storage(),
        current = db.getItem(JOURNEY);
      // A sleeping second tab must not replace a newer save on pagehide. This catches stale
      // snapshots; localStorage is not a multi-tab transaction/lock for simultaneous writers.
      if (
        observed === unseen
          ? current !== null || db.getItem(PREVIOUS) !== null
          : current !== observed
      )
        return 'conflict';
      const next = JSON.stringify(packet);
      if (current === next && !fresh && !force) return 'saved';
      const prior = current !== null && current === good ? current : null;
      db.setItem(JOURNEY, next); // If this throws, neither existing slot has been changed.
      observed = good = next;
      try {
        if (fresh || (prior && current !== next) || db.getItem(PREVIOUS) === null)
          db.setItem(PREVIOUS, fresh ? next : (prior ?? next));
      } catch {
        // Backups are best effort under quota. Do not recover a different journey after NEW GAME.
        if (fresh)
          try {
            db.removeItem(PREVIOUS);
          } catch {}
      }
      return 'saved';
    } catch {
      return 'unavailable';
    }
  };
  return { inspect, write };
}

export function fromNewerEdition(raw, supported) {
  if (!raw) return false;
  try {
    const p = JSON.parse(raw), version = JSON.parse(p.game).version;
    return futureSpinner(p) || (Number.isInteger(version) && version > supported) || (p.room === 'tower' && Number.isInteger(p.towerLayout) && p.towerLayout > TOWER_LAYOUT);
  } catch {
    return false;
  }
}
