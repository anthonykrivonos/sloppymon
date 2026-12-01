import { test, expect } from 'bun:test';
import {
  atlas,
  towns,
  routes,
  buildings,
  people,
  townById,
  height,
  shore,
  pathInfo,
  roadDistance,
  rand32,
  placeAt,
  insideBuilding,
  bounds,
  grassHabitat,
} from '../src/atlas.js';
import { GYMS, INTERACTION_IDS, BIOMES } from '../src/core/game.js';
test('every settlement has an overland or maritime connection and a dry, clear travel arrival', () => {
  const coord = (x, z) => x + ':' + z,
    graph = new Map();
  for (const r of routes) {
    expect(BIOMES[r.biome]).toBeDefined();
    for (let i = 0; i < r.points.length; i++) {
      let a = coord(...r.points[i]);
      if (!graph.has(a)) graph.set(a, new Set());
      if (i) {
        const b = coord(...r.points[i - 1]);
        graph.get(a).add(b);
        graph.get(b).add(a);
      }
    }
  }
  const tok = new Set(),
    q = [coord(towns[0].x, towns[0].z)];
  while (q.length) {
    const k = q.pop();
    if (tok.has(k)) continue;
    tok.add(k);
    q.push(...(graph.get(k) || []));
  }
  for (const t of towns) {
    expect(tok.has(coord(t.x, t.z))).toBe(true);
    expect(shore(t.x, t.z + 3)).toBeGreaterThan(0);
    expect(insideBuilding(t.x, t.z + 3, 0.4)).toBe(false);
    expect(placeAt(t.x, t.z).id).toBe(t.id);
  }
  expect(new Set(towns.map((t) => t.id)).size).toBe(towns.length);
});
test('every badge, league challenge and necessary story service is reachable from a door or NPC', () => {
  for (const b of buildings) {
    expect(insideBuilding(b.door.x, b.door.z, 0.35)).toBe(false);
    expect(shore(b.door.x, b.door.z)).toBeGreaterThan(-0.75);
    expect(townById[b.town]).toBeTruthy();
  }
  for (const n of people) {
    expect(insideBuilding(n.x, n.z, 0.3)).toBe(false);
    expect(shore(n.x, n.z)).toBeGreaterThan(-0.8);
  }
  const ids = new Set([...buildings.map((b) => b.service), ...people.map((p) => p.id)]);
  for (const id of [
    ...GYMS.map((g) => g.id),
    'league',
    'mart',
    'center',
    'oak',
    'blue',
    'jessie',
    'gift-bulbasaur',
    'gift-squirtle',
    'gift-charmander',
    'snorlax',
  ])
    expect(ids.has(id)).toBe(true);
  for (const id of buildings.map((b) => b.service).filter(Boolean))
    expect(INTERACTION_IDS).toContain(id);
});
test('seeded geography is finite, continuous and repeats; central trails are safe and have visible encounter verges', () => {
  const r = rand32(2026),
    r2 = rand32(2026);
  for (let i = 0; i < 12; i++) expect(r()).toBe(r2());
  for (let i = 0; i < 900; i++) {
    let x = bounds.minX + r() * (bounds.maxX - bounds.minX),
      z = bounds.minZ + r() * (bounds.maxZ - bounds.minZ),
      a = height(x, z),
      b = height(x + 0.025, z - 0.012);
    expect(Number.isFinite(a)).toBe(true);
    expect(Math.abs(b - a)).toBeLessThan(0.8);
  }
  for (const rt of routes) {
    for (let i = 1; i < rt.points.length; i++) {
      const [a, b] = rt.points[i - 1],
        [c, d] = rt.points[i],
        x = (a + c) / 2,
        z = (b + d) / 2;
      expect(pathInfo(x, z).d).toBeLessThan(0.00001);
      if (!rt.water) expect(roadDistance(x, z)).toBeLessThan(0);
      expect(grassHabitat(x, z)).toBe(false);
    }
  }
  let squares = 0;
  for (let z = 56; z <= 76; z += 1)
    for (let x = -10; x < 14; x += 1) if (grassHabitat(x, z)) squares++;
  expect(squares).toBeGreaterThan(50);
});
