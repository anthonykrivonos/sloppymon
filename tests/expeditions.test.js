import { expect, test } from 'bun:test';
import * as THREE from 'three';
import { sites, makeRelic, querySite, useSite } from '../src/expeditions.js';
import {
  buildings,
  people,
  props,
  insideBuilding,
  pathInfo,
  roadDistance,
  shore,
} from '../src/atlas.js';
import { bake } from '../src/setpieces.js';
import { fieldBook } from '../src/fieldbook.js';
import { interiorFor } from '../src/interiors.js';
import {
  BADGES,
  createGame,
  createMonster,
  interact,
  battleAction,
  objectiveTarget,
  serialize,
  deserialize,
} from '../src/core/game.js';
import { joinParty } from '../src/core/state.js';

import * as N from '../src/locales/names/index.js';
function register(game = createGame()) {
  interact(game, 'mart');
  interact(game, 'oak');
  return game;
}
const own = (g, species) => [...g.party, ...g.box].filter((m) => m.species === species);
const packet = (g, f) => JSON.stringify({ game: serialize(g), field: f });
const reload = (data) => {
  const p = JSON.parse(data);
  return [deserialize(p.game), fieldBook(p.field)];
};
const ticket = 'ss-ticket',
  berth = 'ss-anne-berth',
  captain = 'ss-anne-captain',
  grove = 'museum-grove',
  amber = 'old-amber',
  lab = 'cinnabar-lab';
const scope = 'silph-scope',
  bell = 'tower-bell',
  fuji = 'mr-fuji';

test('sites are dry, beside a route or local street, and clear of buildings, people and existing interaction points', () => {
  expect(new Set(sites.map((s) => s.id)).size).toBe(sites.length);
  const other = [...people, ...props, ...buildings.map((b) => b.door)];
  for (const s of sites) {
    expect(s.name.length).toBeGreaterThan(3);
    expect(s.hint.length).toBeGreaterThan(20);
    expect(Number.isFinite(s.rot)).toBe(true);
    expect(shore(s.x, s.z), s.id).toBeGreaterThan(0.75); // even the captain can be reached without Surf
    expect(insideBuilding(s.x, s.z, 1.1), s.id).toBe(false);
    expect(Math.min(pathInfo(s.x, s.z).d, Math.max(0, roadDistance(s.x, s.z))), s.id).toBeLessThan(
      5,
    );
    expect(Math.min(...other.map((o) => Math.hypot(s.x - o.x, s.z - o.z))), s.id).toBeGreaterThan(
      2,
    );
  }
});

test('every relic is a fresh, grounded Group under three metres; its colour and normals survive production baking', () => {
  for (const { kind } of sites) {
    const a = makeRelic(kind),
      b = makeRelic(kind);
    expect(a.isGroup).toBe(true);
    expect(b).not.toBe(a);
    const geo = bake(a),
      dims = geo.boundingBox.getSize(new THREE.Vector3());
    expect(Math.abs(geo.boundingBox.min.y), kind).toBeLessThan(1e-4);
    expect(dims.y, kind).toBeGreaterThan(1);
    expect(Math.max(dims.x, dims.y, dims.z), kind).toBeLessThan(3);
    expect(geo.index.count / 3, kind).toBeGreaterThan(60);
    expect(geo.index.count / 3, kind).toBeLessThan(4000);
    expect(geo.attributes.normal.array.every(Number.isFinite)).toBe(true);
    const { array } = geo.attributes.color,
      colors = new Set();
    for (let i = 0; i < array.length; i += 3)
      colors.add((array[i] << 16) | (array[i + 1] << 8) | array[i + 2]);
    expect(colors.size, kind).toBeGreaterThan(4);
    geo.dispose();
  }
});

test('scouting is read-only, hidden prompts are empty, and no site can pay out during another battle', () => {
  const g = createGame(),
    f = {},
    before = packet(g, f);
  for (const s of sites) {
    const q = querySite(g, f, s);
    expect(typeof q.visible).toBe('boolean');
    expect(typeof q.prompt).toBe('string');
    expect(Boolean(q.prompt)).toBe(q.visible);
  }
  expect(querySite(g, f, 'not-a-site')).toEqual({ visible: false, prompt: '' });
  expect(useSite(g, f, 'not-a-site').text).toBeTruthy();
  expect(useSite(g, null, ticket).text).toBeTruthy();
  expect(packet(g, f)).toBe(before);
  interact(g, 'blue');
  const fighting = packet(g, f);
  for (const s of sites) expect(useSite(g, f, s).text).toContain('battle');
  expect(packet(g, f)).toBe(fighting);
});

for (const [choice, species, other] of [
  ['helix', 'Omanyte', 'dome'],
  ['dome', 'Kabuto', 'helix'],
]) {
  test(`choosing the ${choice} bed forecloses the other; Cinnabar registers one ${species}, even across reloads`, () => {
    let g = createGame(),
      f = {};
    const a = 'fossil-' + choice,
      b = 'fossil-' + other;
    expect(querySite(g, f, a).prompt).toContain('one fossil only');
    expect(querySite(g, f, b).visible).toBe(true);
    expect(useSite(g, f, lab).gift).toBeUndefined();
    expect(useSite(g, f, a).item).toMatch(/Fossil$/);
    expect(f.moonFossil).toBe(choice);
    expect(querySite(g, f, a).visible).toBe(false);
    expect(querySite(g, f, b).visible).toBe(false);
    expect(useSite(g, f, b).item).toBeUndefined();
    expect(useSite(g, f, lab).text).toContain(N.term('dex'));
    expect(f.moonRevived).toBeUndefined();
    register(g);
    [g, f] = reload(packet(g, f));
    const result = useSite(g, f, lab);
    expect(result.gift).toBe(species);
    expect(result.destination).toBe('party');
    expect(result.text).toContain(N.speciesName(species));
    expect(own(g, species)).toHaveLength(1);
    expect(own(g, species)[0]).toEqual(createMonster(species, 25));
    expect(g.dex.caught).toContain(species);
    expect(g.dex.seen).toContain(species);
    expect(f.moonRevived).toBe(true);
    [g, f] = reload(packet(g, f));
    const before = packet(g, f);
    for (const id of [a, b, lab, lab]) expect(useSite(g, f, id).gift).toBeUndefined();
    expect(packet(g, f)).toBe(before);
  });
}

test('Bill’s ticket → punched berth → captain’s Cut → cleared grove → physical Old Amber → one boxed Aerodactyl', () => {
  let g = register(),
    f = {};
  for (const species of ['Pidgey', 'Rattata', 'Geodude', 'Oddish', 'Mankey'])
    joinParty(g, createMonster(species, 8));
  const priorFlags = structuredClone(g.flags),
    priorMoves = structuredClone(g.party.map((p) => p.moves));
  expect(querySite(g, f, captain).visible).toBe(false);
  expect(querySite(g, f, amber).visible).toBe(false);
  for (const id of [captain, grove, amber, berth, lab]) expect(useSite(g, f, id).ok).not.toBe(true);
  expect(f).toEqual({});
  expect(useSite(g, f, berth).text).toContain(N.personName('Bill'));
  expect(useSite(g, f, grove).text).toContain(N.placeName('Vermilion'));
  expect(useSite(g, f, ticket).item).toBe('S.S. Ticket');
  expect(useSite(g, f, ticket).item).toBeUndefined();
  expect(useSite(g, f, captain).ok).not.toBe(true);
  expect(useSite(g, f, berth).ok).toBe(true);
  expect(useSite(g, f, berth).ok).not.toBe(true);
  expect(querySite(g, f, captain).visible).toBe(true);
  expect(useSite(g, f, captain).item).toBe('HM01 Cut');
  expect(useSite(g, f, captain).item).toBeUndefined();
  expect(querySite(g, f, grove).prompt).toContain(N.moveName('Cut'));
  expect(querySite(g, f, amber).visible).toBe(false);
  expect(useSite(g, f, grove).ok).toBe(true);
  [g, f] = reload(packet(g, f));
  expect(querySite(g, f, grove).visible).toBe(false);
  expect(querySite(g, f, amber).visible).toBe(true);
  expect(useSite(g, f, amber).item).toBe('Old Amber');
  expect(querySite(g, f, amber).visible).toBe(false);
  expect(useSite(g, f, lab)).toMatchObject({ gift: 'Aerodactyl', destination: 'box', ok: true });
  expect(g.party).toHaveLength(6);
  expect(g.box).toHaveLength(1);
  expect(g.dex.caught).toContain('Aerodactyl');
  expect(g.party.map((p) => p.moves)).toEqual(priorMoves);
  expect(g.flags).toEqual(priorFlags);
  expect(g.badges).toEqual([]);
  [g, f] = reload(packet(g, f));
  const done = packet(g, f);
  for (const id of [ticket, berth, captain, grove, amber, lab]) {
    const r = useSite(g, f, id);
    expect(r.item ?? r.gift).toBeUndefined();
  }
  expect(packet(g, f)).toBe(done);
});

test('a trainer carrying two specimens can revive both separately, including after a save between lab visits', () => {
  let g = register(),
    f = {};
  for (const id of [ticket, berth, captain, grove, amber, 'fossil-dome']) useSite(g, f, id);
  expect(querySite(g, f, lab).prompt).toContain(N.itemName('Dome Fossil'));
  expect(useSite(g, f, lab).text).toContain(N.itemName('Old Amber'));
  expect(own(g, 'Kabuto')).toHaveLength(1);
  [g, f] = reload(packet(g, f));
  expect(querySite(g, f, lab).prompt).toContain(N.itemName('Old Amber'));
  expect(useSite(g, f, lab).gift).toBe('Aerodactyl');
  expect(own(g, 'Aerodactyl')).toHaveLength(1);
  expect(useSite(g, f, lab).gift).toBeUndefined();
});

for (const alreadyHasFlute of [false, true]) {
  test(`no outdoor Fuji or bell rewards, including after reload (already owns Flute: ${alreadyHasFlute})`, () => {
    let g = register(),
      f = {};
    g.flags.flute = g.flags.jessie = alreadyHasFlute;
    const flags = { ...g.flags },
      goal = objectiveTarget(g),
      potions = g.bag.potions;
    expect(querySite(g, f, fuji).visible).toBe(false);
    expect(useSite(g, f, fuji).item).toBeUndefined();
    expect(useSite(g, f, bell).text).toContain(N.itemName('Silph Scope'));
    expect(f).toEqual({});
    expect(useSite(g, f, scope).item).toBeUndefined();
    expect(f.silphScope).toBeUndefined(); // The street notice is not an item dispenser.
    expect(querySite(g, f, bell).prompt).toContain('notice');
    expect(useSite(g, f, bell).seen).toBeUndefined();
    expect(g.dex.seen).not.toContain('Marowak');
    expect(querySite(g, f, fuji).visible).toBe(false);
    [g, f] = reload(packet(g, f));
    expect(useSite(g, f, fuji).item).toBeUndefined();
    expect(g.bag.potions).toBe(potions);
    [g, f] = reload(packet(g, f));
    const done = packet(g, f);
    for (const id of [scope, bell, fuji]) expect(useSite(g, f, id).ok).not.toBe(true);
    expect(packet(g, f)).toBe(done);
    expect(g.flags).toEqual(flags);
    expect(objectiveTarget(g)).toBe(goal);
    expect(interact(g, 'snorlax').started).toBeUndefined(); // Inspecting is not Bag → Use.
  });
}

for (const [species, biome, level] of [
  ['Zapdos', 'power', 30],
  ['Articuno', 'island', 30],
  ['Moltres', 'plateau', 30],
  ['Mewtwo', 'cave', 45],
]) {
  test(`${species}: locked landmark → core encounter → flee/retry → capture and retire`, () => {
    let g = register(),
      f = {};
    const id = 'legendary-' + species.toLowerCase(),
      s = sites.find((s) => s.id === id);
    g.badges = BADGES.slice(0, species === 'Mewtwo' ? 8 : 4);
    expect(querySite(g, f, s).visible).toBe(true);
    expect(useSite(g, f, s).encounter).toBeUndefined();
    if (species === 'Mewtwo') {
      g.flags.leagueStep = 5;
      g.flags.champion = true;
    } else g.badges.push('Soul Badge');
    const start = () => {
      const r = useSite(g, f, s);
      let interactionId;
      if (species === 'Mewtwo') {
        // Only the exterior trigger changed: the seal is a doorway, not a battle request.
        expect(r.encounter).toBeUndefined();
        expect(r.interactionId).toBeUndefined();
        expect(r.room.id).toBe('cerulean-cave');
        expect(interiorFor(r.room, 1).cast.filter(r.room.present)).toHaveLength(0);
        const cast = interiorFor(r.room, 2).cast.filter(r.room.present);
        expect(cast).toHaveLength(1);
        expect(cast[0]).toMatchObject({ species, encounter: id });
        interactionId = cast[0].encounter;
      } else {
        expect(r).toMatchObject({ interactionId: id, encounter: { species, biome, level } });
        expect(r.text).toContain(N.speciesName(species));
        interactionId = r.interactionId;
      }
      expect(g.battle).toBeNull();
      expect(interact(g, interactionId).started).toBe(true);
      expect(g.battle.enemy.species).toBe(species);
      expect(g.battle.enemy.level).toBe(level);
      expect(g.battle.biome).toBe(biome);
    };
    start();
    [g, f] = reload(packet(g, f));
    expect(g.battle.opponentId).toBe(id);
    expect(battleAction(g, { type: 'run' }).outcome).toBe('fled');
    start();
    expect(battleAction(g, { type: 'ball' }, () => 0).outcome).toBe('caught');
    [g, f] = reload(packet(g, f));
    const done = packet(g, f);
    expect(querySite(g, f, s).prompt).not.toContain('Call');
    expect(useSite(g, f, s).encounter).toBeUndefined();
    if (species === 'Mewtwo') {
      const { room } = useSite(g, f, s);
      expect(interiorFor(room, 2).cast.filter(room.present)).toHaveLength(0);
      expect(interact(g, id).started).toBeUndefined();
    }
    expect(packet(g, f)).toBe(done);
    expect(own(g, species)).toHaveLength(1);
  });
}

test('a defeated, uncaught legendary does not offer another battle or an unlimited research stipend', () => {
  const g = register(),
    f = {};
  g.badges = BADGES.slice(0, 5);
  g.party = [createMonster('Rhydon', 100)];
  const request = useSite(g, f, 'legendary-zapdos');
  interact(g, request.interactionId);
  for (let turn = 0; g.battle && turn < 6; turn++) {
    const i = g.party[0].moves.findIndex((m) => m.name === 'Rock Slide');
    expect(i).toBeGreaterThanOrEqual(0);
    battleAction(g, { type: 'move', index: i }, () => 0.1);
  }
  expect(g.flags.zapdos).toBe(true);
  expect(g.dex.caught).not.toContain('Zapdos');
  const reward = g.money;
  expect(useSite(g, f, 'legendary-zapdos').encounter).toBeUndefined();
  expect(g.money).toBe(reward);
});
