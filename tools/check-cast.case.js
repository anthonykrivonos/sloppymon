import { test, expect } from 'bun:test';
import { Group, Scene, Box3, Vector3 } from 'three';
import { census } from '../tools/cast-census.js';
import { fieldCard, roomHost, roomGuest, opposingCast, storyCard } from '../src/cast/identity.js';
import { performer } from '../src/cast/performer.js';
import { ticketFor } from '../src/cast/ledger.js';
import { lookFor, warmWardrobe } from '../src/cast/wardrobe.js';
import { fieldActorTemplate, animateActor } from '../src/art/actors.js';
import { people, buildings } from '../src/atlas.js';
import { interiorFor, floorsOf } from '../src/interiors.js';
import { World } from '../src/world.js';
import { BattleView } from '../src/encounter-scene.js';
import { ballHand } from '../src/trainer-acting.js';
test('actual room entry, leave and re-entry keep both lab aides and the local counter attendant', () =>
  canvas(() => {
    const g = () => new Group(),
      w = Object.assign(Object.create(World.prototype), {
        scene: new Scene(),
        indoor: new Scene(),
        roomCache: new Map(),
        fieldAir: { clear() {} },
        brush: { clear() {} },
        red: g(),
        buddy: g(),
        sh: g(),
        psh: g(),
        marker: g(),
      });
    const lab = buildings.find((b) => b.id === 'oak-lab'),
      a = w.roomSet(lab, 1),
      first = a.cast.filter((c) => c.name === 'Aide').map((c) => c.obj);
    expect(first.map((a) => a.userData.castId)).toEqual([
      'room:oak-lab:1:aide-research',
      'room:oak-lab:1:aide-field',
    ]);
    w.roomSet(null);
    expect(
      w
        .roomSet(lab, 1)
        .cast.filter((c) => c.name === 'Aide')
        .map((c) => c.obj.uuid),
    ).toEqual(first.map((a) => a.uuid));
    const clerk = w.roomSet(
      buildings.find((b) => b.id === 'mart-pewter'),
      1,
    ).patron;
    expect(clerk.userData.castId).toBe('post:mart-pewter');
  }));
const distinct = (r) => [...new Map(r.map((c) => [c.id, c])).values()];
const ctx = { fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }) };
function canvas(fn) {
  const saved = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    return fn();
  } finally {
    if (saved) globalThis.document = saved;
    else delete globalThis.document;
  }
}
test('each shipped placement resolves independent of travel order, floor filtering or translation; every trainer matches their own staging card', () => {
  const rows = census(),
    cards = distinct(rows),
    looks = new Map(),
    ids = new Map();
  // Seven-floor Tower adds 13 new people; Blue, four named-in-source Channelers, the mourner,
  // the duo, Fuji and the relocated guide all keep their existing cards.
  // The nine locals at the ways into later places (src/story/early.js) are nine more.
  expect(cards.length).toBe(366);
  expect(rows.length).toBe(536);
  expect(opposingCast('blue-tower','Blue')[0].id).toBe('person:blue');
  expect(rows.filter(r=>r.path==='room-guest'&&r.place==='tower/2').map(r=>r.id)).toEqual(['person:blue','room:tower:1:channeler-channeler']);
  expect(rows.filter(r => r.place === 'hideout-pair' && r.path === 'battle').map(r => r.id)).toEqual(['person:jessie','person:james']);
  expect(opposingCast('hideout-giovanni','Giovanni')[0].id).toBe('person:giovanni');
  expect(opposingCast('corner-poster-rocket','Rocket')[0].id).toBe('hideout:guard');
  expect(opposingCast('hideout-key-rocket','Rocket')[0].id).toBe('hideout:key-keeper');
  expect(rows.filter(r => r.place === 'tower/7' && r.path === 'room-guest').map(r => r.id)).toEqual(['person:jessie', 'person:james', 'person:fuji']);
  expect(rows.filter(r => r.place === 'tower-rockets' && r.path === 'battle').map(r => r.id)).toEqual(['person:jessie', 'person:james']);
  expect(rows.some(r => r.path === 'static-event' && r.id === 'person:fuji')).toBe(false);
  for (const c of rows) {
    expect(c.id).toMatch(/^[a-z0-9:-]+$/);
    if (ids.has(c.id)) expect(c.role).toBe(ids.get(c.id));
    ids.set(c.id, c.role);
    if (c.path === 'battle' && c.id !== 'person:red')
      expect(
        rows.some((r) => r.id === c.id && r.path !== 'battle') || c.id === 'person:lance',
      ).toBe(true);
  }
  for (const c of cards) {
    if (c.locked) continue;
    const t = ticketFor(c.id);
    expect(t?.role, c.id).toBe(c.role);
    const look = lookFor(c);
    if (!looks.has(c.role)) looks.set(c.role, []);
    looks.get(c.role).push(look);
  }
  for (const group of looks.values())
    for (let i = 0; i < group.length; i++)
      for (const b of group.slice(i + 1))
        expect(
          ['dye', 'cut', 'build', 'groom', 'accent'].filter((k) => group[i][k] !== b[k]).length,
        ).toBeGreaterThanOrEqual(4);
  const r = interiorFor(buildings.find((b) => b.id === 'oak-lab')),
    a = r.cast.filter((c) => c.name === 'Aide');
  expect(a.length).toBe(2);
  expect(a[0].castSlot).not.toBe(a[1].castSlot);
  expect(roomGuest({ id: 'oak-lab' }, 1, a[0]).id).toBe(
    roomGuest({ id: 'oak-lab' }, 1, { ...a[0], name: 'Translated', x: 7 }).id,
  );
  for (const p of people)
    if (!p.species) expect(fieldCard({ ...p, name: 'Translated' })).toEqual(fieldCard(p));
  for (const b of buildings)
    for (let f = 1; f <= floorsOf(b); f++)
      for (const c of interiorFor(b, f).cast.filter((c) => !c.species)) {
        const id = roomGuest(b, f, c);
        expect(id.id).not.toStartWith('unassigned:');
        expect(roomGuest(b, f, { ...c, name: 'Translated' })).toEqual(id);
      }
  expect(roomHost({ id: 'league', role: 'lance' }).id).not.toBe(storyCard('lance').id);
});
test('the same person at field and battle detail keeps their look; warming and dressing never mutate the shared original, face or another individual', () => {
  const f = people.find((p) => p.id === 'trail-01-pip'),
    a = fieldCard(f),
    b = fieldCard(people.find((p) => p.id === 'trail-02-otto'));
  const master = fieldActorTemplate(a.role, true, 0.6),
    face = master.getObjectByName('head paint').geometry,
    org = master.getObjectByName('torso paint').geometry;
  warmWardrobe(master, a);
  const first = performer(a, { detail: 0.6 }),
    other = performer(b, { detail: 0.6 }),
    again = performer(a, { detail: 0.6 });
  expect(first.getObjectByName('head paint').geometry.attributes.position).toBe(
    face.attributes.position,
  );
  expect(first.getObjectByName('head paint').geometry.morphAttributes).toBe(face.morphAttributes);
  expect(master.getObjectByName('torso paint').geometry).toBe(org);
  expect(first.getObjectByName('torso paint').geometry.attributes.position).toBe(
    org.attributes.position,
  );
  expect(first.getObjectByName('torso paint').geometry.attributes.color).not.toBe(
    org.attributes.color,
  );
  expect(first.getObjectByName('torso paint').geometry).toBe(
    again.getObjectByName('torso paint').geometry,
  );
  expect(first.getObjectByName('cast: personal workwear').geometry).not.toBe(
    other.getObjectByName('cast: personal workwear').geometry,
  );
  for (const detail of [0.3, 0.35, 0.6, 1]) {
    const c = performer(a, { detail });
    const s = c.scale.toArray(),
      y = c.getObjectByName('hair').scale.y;
    for (const mood of ['battle', 'talk', 'command', 'throw', 'win', 'lose']) {
      animateActor(c, 1.5, 0, mood);
      expect(c.scale.toArray()).toEqual(s);
      expect(c.getObjectByName('hair').scale.y).toBeCloseTo(y, 7);
      expect(ballHand(c).toArray().every(Number.isFinite)).toBe(true);
    }
    expect(c.userData.castId).toBe(a.id);
    expect(c.userData.castLook).toEqual(first.userData.castLook);
    expect(new Box3().setFromObject(c, true).min.y).toBeGreaterThan(-0.08);
  }
});
test('actual field swaps and two consecutive same-class battles use identity rather than a class name; the Rocket pair leaves together', () =>
  canvas(() => {
    const rows = census(),
      v = new BattleView(true),
      s = (id, trainer) => ({
        party: [{ species: 'Pikachu', hp: 5 }],
        battle: { enemy: { species: 'Onix', hp: 5 }, active: 0, opponentId: id, trainer },
      });
    const w = Object.assign(Object.create(World.prototype), { scene: new Scene(), low: false });
    const ppl = ['trail-01-pip', 'trail-02-otto'].map((id) => ({
      ...people.find((p) => p.id === id),
    }));
    for (const p of ppl) {
      p.cast = fieldCard(p);
      w.fieldActor(p, p.role, true, 2);
      const near = p.obj;
      w.fieldActor(p, p.role, true, 25);
      expect(p.obj.userData.castId).toBe(near.userData.castId);
      w.fieldActor(p, p.role, true, 2);
      expect(p.obj).toBe(near);
      v.enter(s(p.id, p.name), 'cave', { town: 'pewter', id: 'gym-pewter' });
      expect(v.trainerActor.userData.castId).toBe(p.cast.id);
      expect(v.trainerActor.userData.castLook).toEqual(near.userData.castLook);
    }
    v.join(s('jessie', 'Jessie & James'));
    expect([v.trainerActor.userData.castId, v.partnerActor.userData.castId]).toEqual([
      'person:jessie',
      'person:james',
    ]);
    expect(v.trainerActor.position.distanceTo(v.partnerActor.position)).toBeGreaterThan(0.8);
    const cam = v.update(1, 0.02, 390 / 844);
    cam.updateMatrixWorld(true);
    for (const who of [v.trainerActor, v.partnerActor]) {
      const p = who.getWorldPosition(new Vector3());
      p.y += who.userData.height * 0.94;
      p.project(cam);
      expect(Math.abs(p.x)).toBeLessThan(0.93);
      expect(p.y).toBeLessThan(0.8);
    }
    v.join(s('wild', null));
    expect(v.partnerActor.visible || v.partnerShadow.visible || v.trainerActor.visible).toBe(false);
    v.join(s('trainer-swimmer', 'Swimmer Bay'));
    expect(v.trainerActor.userData.role).toBe('swimmer');
    v.leave();
    v.effects.dispose();
  }));
