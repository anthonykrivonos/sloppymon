// Enumerate the adaptation's actual human appearances. Ordinary trainer records are
// registered just as main.js registers them; only visible patrons count (blank floors do not).
import { people, buildings } from '../src/atlas.js';
import { floorsOf, interiorFor, trainersIn } from '../src/interiors.js';
import { TRAINERS, registerTrainer, trainerFor } from '../src/core/content.js';
import { storyCard, fieldCard, roomHost, roomGuest, opposingCast } from '../src/cast/identity.js';
export function census() {
  const rows = [],
    records = new Set(Object.keys(TRAINERS));
  const row = (path, place, label, oldRole, card, extra = {}) =>
    rows.push({ path, place, label, oldRole, ...card, ...extra });
  row('field', 'player', 'Red', 'red', storyCard('red'));
  for (const e of people) {
    if (e.species) continue;
    row('field', e.id, e.name, e.role, fieldCard(e));
    if (e.team) {
      registerTrainer(e);
      records.add(e.id);
    }
  }
  for (const b of [...buildings, { id: 'cerulean-cave', kind: 'cavern' }])
    for (let f = 1; f <= floorsOf(b); f++) {
      for (const t of trainersIn(b, f)) {
        registerTrainer(t);
        records.add(t.id);
      }
      const r = interiorFor(b, f),
        addr = `${b.id}/${f}`;
      if (r.npc) row('room-host', addr, b.label || b.id, b.role, roomHost(b));
      for (const c of r.cast || [])
        if (!c.species)
          row(
            'room-guest',
            addr,
            c.name,
            c.castPerson === 'james' ? null : c.role,
            roomGuest(b, f, c),
            { slot: c.castSlot || c.id || '' },
          );
    }
  const oldBattle = (id, name, role) =>
    role ||
    {
      Brock: 'brock',
      Misty: 'misty',
      'Lt. Surge': 'surge',
      Erika: 'erika',
      Koga: 'koga',
      Sabrina: 'sabrina',
      Blaine: 'blaine',
      Giovanni: 'giovanni',
      Lorelei: 'lorelei',
      Bruno: 'bruno',
      Agatha: 'agatha',
      Lance: 'lance',
    }[name] ||
    (/jessie/.test(id)
      ? 'jessie'
      : /blue|champion/.test(id)
        ? 'blue'
        : /bug/.test(id)
          ? 'bugcatcher'
          : 'hiker');
  row('battle', 'player', 'Red', 'red', storyCard('red'));
  for (const id of records) {
    const t = trainerFor(id);
    for (const [i, c] of opposingCast(id, t.name, t).entries())
      row('battle', id, t.name, i ? null : oldBattle(id, t.name, t.role), c);
  }
  for (const n of ['red', 'oak']) row('opening', 'northern grass', n, n, storyCard(n));
  // Fuji now moves between two rooms; the retired garden discovery is not a visible person.
  row('static-event', 'captain', 'captain', 'sailor', storyCard('captain'));
  return rows;
}
if (import.meta.main) console.log(JSON.stringify(census()));
