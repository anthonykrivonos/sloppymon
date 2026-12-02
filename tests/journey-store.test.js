import { test, expect } from 'bun:test';
import { journeyStore, fromNewerEdition, JOURNEY, PREVIOUS } from '../src/journey-store.js';
import { createGame, serialize, deserialize, VERSION, interact } from '../src/core/game.js';
function memory() {
  const data = new Map();
  return {
    data,
    fail: new Set(),
    getItem: (k) => data.get(k) ?? null,
    removeItem: (k) => data.delete(k),
    setItem(k, v) {
      if (this.fail.has(k)) throw Error('QuotaExceededError');
      data.set(k, v);
    },
  };
}
const store = (db) =>
  journeyStore(
    () => db,
    (r) => deserialize(JSON.parse(r).game),
    (r) => fromNewerEdition(r, VERSION),
  );
const pack = (g) => ({ game: serialize(g), visited: ['pallet'], day: 33, field: {} });
test('v1 loads untouched; a good older save survives truncated bytes and is not replaced by corruption on repair', () => {
  const db = memory(),
    g = createGame(),
    a = pack(g),
    s = store(db);
  db.setItem(JOURNEY, JSON.stringify(a));
  expect(s.inspect().status).toBe('current');
  expect(db.data.size).toBe(1);
  interact(g, 'mart');
  const b = pack(g);
  expect(s.write(b)).toBe('saved');
  expect(db.getItem(PREVIOUS)).toBe(JSON.stringify(a));
  db.setItem(JOURNEY, '{"game":');
  const r = store(db);
  const recovered = r.inspect();
  expect(recovered.status).toBe('recovered');
  expect(recovered.value.flags.parcel).toBe(false);
  expect(db.getItem(JOURNEY)).toBe('{"game":');
  expect(r.write(a)).toBe('saved');
  expect(db.getItem(PREVIOUS)).toBe(JSON.stringify(a));
  expect(store(db).inspect().status).toBe('current');
});
test('quota failure changes neither slot; a failed optional backup cannot undo a durable primary', () => {
  const db = memory(),
    g = createGame(),
    s = store(db);
  s.inspect();
  const a = pack(g);
  s.write(a, true);
  interact(g, 'mart');
  const b = pack(g);
  db.fail.add(JOURNEY);
  expect(s.write(b)).toBe('unavailable');
  expect([...db.data.values()]).toEqual([JSON.stringify(a), JSON.stringify(a)]);
  db.fail.clear();
  db.fail.add(PREVIOUS);
  expect(s.write(b)).toBe('saved');
  expect(store(db).inspect().value.flags.parcel).toBe(true);
});
test('a suspended old tab cannot roll back a newer journey or fill a slot cleared by another tab', () => {
  const db = memory(),
    g = createGame(),
    a = store(db),
    b = store(db);
  a.inspect();
  a.write(pack(g), true);
  b.inspect();
  interact(g, 'mart');
  a.write(pack(g));
  const protectedValue = db.getItem(JOURNEY);
  expect(b.write(pack(createGame()))).toBe('conflict');
  expect(db.getItem(JOURNEY)).toBe(protectedValue);
  db.removeItem(JOURNEY);
  expect(a.write(pack(g), false, true)).toBe('conflict');
  expect(db.getItem(JOURNEY)).toBeNull();
});
test('future primary versions are not replaced with a stale backup; damaged data is still marked occupied', () => {
  const db = memory(),
    g = createGame();
  db.setItem(PREVIOUS, JSON.stringify(pack(g)));
  g.version = VERSION + 1;
  db.setItem(JOURNEY, JSON.stringify(pack(g)));
  expect(store(db).inspect()).toEqual({ value: null, occupied: true, status: 'newer' });
  db.setItem(PREVIOUS, 'bad as well');
  db.setItem(JOURNEY, 'broken');
  expect(store(db).inspect()).toEqual({ value: null, occupied: true, status: 'damaged' });
});
test('a confirmed fresh journey seeds both copies, and a failed manual save is never reported as saved', () => {
  const db = memory(),
    g = createGame(),
    s = store(db);
  interact(g, 'mart');
  db.setItem(JOURNEY, JSON.stringify(pack(g)));
  s.inspect();
  const fresh = pack(createGame());
  expect(s.write(fresh, true)).toBe('saved');
  expect(db.getItem(PREVIOUS)).toBe(JSON.stringify(fresh));
  db.fail.add(JOURNEY);
  expect(s.write(fresh, false, true)).toBe('unavailable');
});
test('an origin that denies storage can start without a crash and never claims a successful write', () => {
  const s = journeyStore(
    () => {
      throw Error('SecurityError');
    },
    () => null,
  );
  expect(s.inspect().status).toBe('unavailable');
  expect(s.write(pack(createGame()))).toBe('unavailable');
});
