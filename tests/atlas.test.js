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
  GATES,
  GATE_BED,
  GATE_BED_SEA,
} from '../src/atlas.js';
import { GYMS, INTERACTION_IDS, BIOMES } from '../src/core/game.js';
import { walkHeight } from '../src/setpieces.js';
import { ahead, recommended, stageOf } from '../src/story/stages.js';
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
test('dry ground beside a town is never called by the sea route that starts there', () => {
  // Found in play: ten metres west of Red's house, by the well, the place board read
  // "Route 21 / Recommended: 6 Badges" and the grass there held Route 21's wild SloppyMon.
  const pallet = townById.pallet;
  // All round the town, just outside it: dry ground level with the houses is the road's.
  for (let a = 0; a < 6.28; a += 0.05)
    for (const far of [0.4, 1.5, 3, 5]) {
      const x = pallet.x + Math.sin(a) * (pallet.r + far),
        z = pallet.z + Math.cos(a) * (pallet.r + far);
      if (shore(x, z) <= 1.5 || z > pallet.z + 8) continue; // the beach is the sea route's
      expect(routes.find((r) => r.name === placeAt(x, z).id)?.water, `${x.toFixed(1)}, ${z.toFixed(1)}`).toBeFalsy();
    }
  expect(placeAt(-19.5, 99).id).toBe('Route 1'); // the well beside Red's house
  expect(placeAt(19.5, 99).id).toBe('Route 1');
  // The sea itself, its jetty and its islands are still the sea routes'.
  expect(placeAt(0, 125).id).toBe('Route 21');
  expect(placeAt(0, 118).id).toBe('Route 21');
  expect(placeAt(38.5, 178.5).id).toBe('Route 20 · Seafoam');
  expect(placeAt(70, 160).id).toBe('Route 19');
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
test('every building stands on level, dry ground, and so does its doorstep', () => {
  for (const b of buildings) {
    const floor = height(b.x, b.z),
      spots = [];
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 6; j++)
        spots.push([b.x - b.w / 2 + (b.w * i) / 6, b.z - b.d / 2 + (b.d * j) / 6]);
    // The doorstep, and the two metres a visitor crosses to reach it.
    for (const dx of [-1.5, 0, 1.5])
      for (const dz of [0, 1, 2]) spots.push([b.door.x + dx, b.door.z + dz]);
    for (const [x, z] of spots) {
      expect(Math.abs(height(x, z) - floor), `${b.id} is not level at ${x}, ${z}`).toBeLessThan(
        0.12,
      );
      expect(shore(x, z), `${b.id} is at the waterline at ${x}, ${z}`).toBeGreaterThan(2.5);
    }
    expect(floor, `${b.id} floor`).toBeCloseTo(townById[b.town].elevation, 5);
  }
});
test('no trail is steeper than a comfortable walk, including the ramps onto its bridges', () => {
  const limit = Math.tan((24 * Math.PI) / 180);
  for (const r of routes.filter((r) => !r.water))
    for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1],
        [bx, bz] = r.points[i],
        len = Math.hypot(bx - ax, bz - az),
        n = Math.ceil(len / 0.5);
      let last = walkHeight(ax, az);
      for (let k = 1; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n,
          z = az + ((bz - az) * k) / n,
          here = walkHeight(x, z);
        expect(
          Math.abs(here - last) / (len / n),
          `${r.name} is too steep at ${x.toFixed(1)}, ${z.toFixed(1)}`,
        ).toBeLessThan(limit);
        // Over water the walking surface is a deck, well clear of the surface.
        if (shore(x, z) < 0) expect(here, `${r.name} deck at ${x}, ${z}`).toBeGreaterThan(1.2);
        last = here;
      }
    }
});
test('the ground has no sudden step inside a bend, at a junction or beside a building', () => {
  // A graded trail, a building pad and the open land all meet smoothly: across 5 cm the ground
  // never differs by more than a steep bank would (0.2 m is a 76° slope; a cliff is far more).
  const seen = new Set();
  let worst = 0,
    where = '';
  for (const r of routes.filter((r) => !r.water))
    for (const [vx, vz] of r.points) {
      const key = vx + ',' + vz;
      if (seen.has(key)) continue;
      seen.add(key);
      for (let x = vx - 9; x <= vx + 9; x += 0.75)
        for (let z = vz - 9; z <= vz + 9; z += 0.75) {
          if (shore(x, z) < 1) continue;
          const here = height(x, z),
            jump = Math.max(
              Math.abs(height(x + 0.05, z) - here),
              Math.abs(height(x, z + 0.05) - here),
            );
          if (jump > worst) {
            worst = jump;
            where = `${x.toFixed(2)}, ${z.toFixed(2)}`;
          }
        }
    }
  expect(seen.size).toBeGreaterThan(90);
  expect(worst, `step at ${where}`).toBeLessThan(0.2);
});
test('no building stands on a trail', () => {
  // A trail is 2 m to each side of its line; a building keeps clear of that and of a walker.
  // These four were built before this rule and clip a trail with a corner: the canon town
  // plans must clear them, and nothing may be added to the list.
  const known = new Set([]);
  const onTrail = [];
  for (const b of buildings) {
    let nearest = Infinity;
    for (let u = -b.w / 2; u <= b.w / 2 + 1e-6; u += 0.5)
      for (let v = -b.d / 2; v <= b.d / 2 + 1e-6; v += 0.5) {
        const p = pathInfo(b.x + u, b.z + v);
        if (p.route && !p.route.water) nearest = Math.min(nearest, p.d);
      }
    if (nearest < 2.3 && !known.has(b.id)) onTrail.push(`${b.id} ${nearest.toFixed(2)} m`);
  }
  expect(onTrail).toEqual([]);
});

// ---------------------------------------------------------------- where a town ends
// Found by playing it through: Route 5 read "Sad Frog City" for its south half and Route 7
// for its east half (a town's level ground is wide and the roads are short), so the trainers
// of those roads fought "in" the city and the place board said "Recommended: 3 Badges" on a
// road that was due. A town now ends at a gate on each road (GATES in src/atlas.js).
const roadOf = (id) => {
  const numbered = /^trail-(\d+)-/.exec(id);
  if (numbered) return 'Route ' + Number(numbered[1]);
  return {
    'trail-forest': 'Viridian Forest',
    'trail-moon': 'Mt. Moon',
    'trail-nugget': 'Route 24',
    'trail-rock': 'Rock Tunnel',
    'trail-plant': 'Power Plant',
    'trail-safari': 'Safari Zone',
    'trail-victory': 'Victory Road',
    'trainer-bugcatcher': 'Viridian Forest',
    'trainer-hiker': 'Route 4',
    'trainer-swimmer': 'Route 19',
  }[id.split('-').slice(0, 2).join('-')];
};
const ofTheRoad = (b) => b.look === 'underground' || b.id === 'day-care';
/** How far along a road a point is from the end at `town`, and how far to the side of it. */
function alongFrom(town, route, x, z) {
  const points = route.points[0][0] === town.x && route.points[0][1] === town.z ? route.points : [...route.points].reverse();
  let along = 0,
    best = { off: Infinity, at: 0 };
  for (let j = 1; j < points.length; j++) {
    const [ax, az] = points[j - 1],
      [bx, bz] = points[j],
      l = Math.hypot(bx - ax, bz - az),
      t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))),
      off = Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
    if (off < best.off) best = { off, at: along + t * l };
    along += l;
  }
  return best;
}

test('every trainer of a road stands on that road, not in a town', () => {
  const roadside = people.filter((p) => p.team || /^trainer-/.test(p.id)).filter((p) => roadOf(p.id));
  expect(roadside).toHaveLength(77);
  for (const p of roadside) {
    const place = placeAt(p.x, p.z);
    expect(place.town, `${p.id} reads ${place.id}`).toBeNull();
    expect(place.id.startsWith(roadOf(p.id)), `${p.id} reads ${place.id}`).toBe(true);
    // ...and a wild fight there, if there is grass, is the road's.
    expect(place.habitat).toBe(routes.find((r) => r.name === place.id).habitat);
  }
  // The three who stand in a town and carry a team are people of that town.
  for (const [id, town] of [['vermilion-quay-sailor', 'vermilion'], ['celadon-rocket-east', 'celadon'], ['saffron-rocket-silph', 'saffron']])
    expect(placeAt(...['x', 'z'].map((k) => people.find((p) => p.id === id)[k])).id).toBe(town);
});

test('Routes 5 and 7 read as themselves between the towns, with their own stage', () => {
  // Route 5 runs south from Cerulean (z = -73) to Saffron (z = -6).
  const names = (points) => points.map(([x, z]) => placeAt(x, z).id);
  expect(names([[132.3, -66], [133, -55], [134, -50], [136, -44], [138, -37], [140, -31], [140, -29], [140, -27], [140, -20]])).toEqual([
    'cerulean', 'cerulean', 'Route 5', 'Route 5', 'Route 5', 'Route 5', 'Route 5', 'saffron', 'saffron',
  ]);
  // Route 7 runs east from Celadon (x = 66) to Saffron (x = 140).
  expect(names([[90, -6], [97, -5.5], [99, -5.5], [105, -5.2], [111, -5], [114, -5], [116, -5.2], [125, -5.5]])).toEqual([
    'celadon', 'celadon', 'Route 7', 'Route 7', 'Route 7', 'Route 7', 'saffron', 'saffron',
  ]);
  // Each is itself for a good stretch: it was 7 m of Route 5 and 11 m of Route 7.
  const own = (name) => {
    const r = routes.find((x) => x.name === name);
    let metres = 0;
    for (const s of r.segments) {
      const l = Math.sqrt(s.den);
      for (let u = 0.25; u < l; u += 0.5) if (placeAt(s.ax + (s.dx * u) / l, s.az + (s.dz * u) / l).id === name) metres += 0.5;
    }
    return metres;
  };
  expect(own('Route 5')).toBeGreaterThan(25);
  expect(own('Route 7')).toBeGreaterThan(16);
  expect(own('Route 6')).toBeGreaterThan(20);
  expect(own('Route 8')).toBeGreaterThan(25);
  // With two badges Route 5 is due and Saffron is not: the board warns in the city only.
  const two = { flags: { dex: true }, badges: ['Boulder Badge', 'Cascade Badge'] };
  expect([stageOf('Route 5'), stageOf('saffron'), stageOf('Route 7')]).toEqual([3, 4, 4]);
  expect(recommended('Route 5')).toEqual({ badges: 2 });
  expect(ahead(two, placeAt(140, -31).id)).toBe(0); // by Gentleman Vivian, where it said "3 Badges"
  expect(ahead(two, placeAt(140, -20).id)).toBe(1);
  // The Day Care and the Underground Path house of Route 5 stand on Route 5.
  for (const id of ['day-care', 'underground-5']) {
    const b = buildings.find((x) => x.id === id);
    expect(placeAt(b.door.x, b.door.z + 0.38).id, id).toBe('Route 5');
  }
});

test('every gate stands between the last thing of its town and the first thing of the road', () => {
  expect(Object.keys(GATES).sort()).toEqual(['cerulean', 'cinnabar', 'fuchsia', 'indigo', 'lavender', 'pewter', 'saffron']);
  for (const [id, gates] of Object.entries(GATES)) {
    const town = towns.find((t) => t.id === id);
    for (const [name, gate] of Object.entries(gates)) {
      const route = routes.find((r) => r.name === name),
        bed = route.water ? GATE_BED_SEA : GATE_BED;
      expect(route, name).toBeDefined();
      expect(gate, `${id} ${name}`).toBeGreaterThan(8);
      expect(gate, `${id} ${name}`).toBeLessThan(town.r);
      // The first trainer of the road inside the town's level ground is past the gate.
      for (const p of people.filter((p) => roadOf(p.id) && name.startsWith(roadOf(p.id)))) {
        if (Math.hypot(p.x - town.x, p.z - town.z) >= town.r) continue;
        const at = alongFrom(town, route, p.x, p.z);
        expect(at.at, `${p.id} at ${at.at.toFixed(1)} of ${name} from ${id}`).toBeGreaterThan(gate);
        expect(at.off, p.id).toBeLessThanOrEqual(bed);
      }
    }
    // Every door of the town's own buildings is the town, and so is everybody who lives there.
    for (const b of buildings.filter((b) => b.town === id && !ofTheRoad(b)))
      expect(placeAt(b.door.x, b.door.z + 0.38).id, `the door of ${b.id}`).toBe(id);
    for (const p of people.filter((p) => p.id.startsWith(id + '-') && !roadOf(p.id)))
      if (Math.hypot(p.x - town.x, p.z - town.z) < town.r) expect(placeAt(p.x, p.z).id, p.id).toBe(id);
  }
  // Saffron is what is inside its four guards.
  for (const side of ['north', 'south', 'west', 'east']) {
    const guard = people.find((p) => p.id === 'saffron-guard-' + side);
    expect(placeAt(guard.x, guard.z).id, side).toBe('saffron');
  }
});

test('along every road the names come in order: a town, the road, a town; never back and forth', () => {
  for (const r of routes) {
    const seen = [];
    for (const s of r.segments) {
      const l = Math.sqrt(s.den);
      for (let u = 0; u < l; u += 0.25) {
        const id = placeAt(s.ax + (s.dx * u) / l, s.az + (s.dz * u) / l).id;
        if (seen.at(-1) !== id) seen.push(id);
      }
    }
    expect(new Set(seen).size, `${r.name}: ${seen.join(' > ')}`).toBe(seen.length);
    expect(seen, r.name).toContain(r.name);
    // No road is called by a town it does not lead to.
    for (const id of seen) {
      const town = towns.find((t) => t.id === id);
      if (town) expect([r.points[0], r.points.at(-1)].some(([x, z]) => Math.hypot(x - town.x, z - town.z) < town.r + 1), `${r.name} reads ${id}`).toBe(true);
    }
  }
  // The middle of every town, where the Town Map sets a traveller down, is that town.
  for (const t of towns) expect(placeAt(t.x, t.z + 3).id).toBe(t.id);
});
