// Who sees the player, how far, and what is in the way (src/trainer-sight.js,
// docs/TRAINER-SIGHT.md). Run against the real scenery and the real rooms.
import { expect, test } from 'bun:test';
import { GYMS, LEAGUE, LEGENDARIES, TRAINERS, createGame } from '../src/core/game.js';
import { buildings, people } from '../src/atlas.js';
import { roomFree } from '../src/roomwalk.js';
import {
  EXCLUDED,
  LANE,
  NEAR,
  OWN_SIGHT,
  TILE,
  TURNERS,
  approaches,
  beaten,
  fieldArrivals,
  fieldEnv,
  headingAt,
  headingsOf,
  laneDepth,
  roomArrivals,
  roomEnv,
  sees,
  sightOf,
} from '../src/trainer-sight.js';
import { walkHeight } from '../src/setpieces.js';
import { everyCast, fieldStage, roomStages } from './fixtures/sight-world.js';

const open = { clear: () => true };
const south = { x: 0, z: 0, rot: 0 };

test('a tile is a metre and a half outdoors and a metre in a room; the lane is one tile wide', () => {
  expect(TILE).toEqual({ field: 1.5, room: 1 });
  expect(LANE).toEqual({ field: 0.75, room: 0.5 });
  const lass = { id: 'x', role: 'lass' };
  expect(sightOf(lass, false)).toEqual({ tiles: 3, range: 4.5, half: 0.75, turns: false });
  expect(sightOf(lass, true)).toEqual({ tiles: 3, range: 3, half: 0.5, turns: false });
  // An unknown class sees three tiles; nobody sees fewer than one or more than five.
  expect(sightOf({ id: 'y', role: 'astronaut' }, true).tiles).toBe(3);
  for (const p of people.filter(approaches)) {
    const tiles = sightOf(p).tiles;
    expect(tiles, p.id).toBeGreaterThanOrEqual(1);
    expect(tiles, p.id).toBeLessThanOrEqual(5);
  }
});

test('sight geometry: in the lane, beside it, behind, too far, too near', () => {
  const cfg = { range: 4.5, half: 0.75 };
  // rot 0 faces south: the lane runs toward +z.
  expect(laneDepth(south, 0, { x: 0, z: 3 }, cfg)).toBeCloseTo(3);
  expect(sees(south, 0, { x: 0, z: 3 }, cfg, open)).toBe(true);
  expect(sees(south, 0, { x: 0.7, z: 4.4 }, cfg, open)).toBe(true);
  expect(sees(south, 0, { x: 0.8, z: 3 }, cfg, open), 'beside the lane').toBe(false);
  expect(sees(south, 0, { x: -2, z: 1 }, cfg, open), 'well to the side').toBe(false);
  expect(sees(south, 0, { x: 0, z: -2 }, cfg, open), 'behind').toBe(false);
  expect(sees(south, 0, { x: 0, z: 4.6 }, cfg, open), 'too far').toBe(false);
  expect(sees(south, 0, { x: 0, z: NEAR / 2 }, cfg, open), 'on their toes').toBe(false);
  // Facing east (a quarter turn): the lane runs toward +x.
  expect(sees(south, Math.PI / 2, { x: 3, z: 0 }, cfg, open)).toBe(true);
  expect(sees(south, Math.PI / 2, { x: 0, z: 3 }, cfg, open)).toBe(false);
  // Half a turn faces north.
  expect(sees(south, Math.PI, { x: 0, z: -3 }, cfg, open)).toBe(true);
  // In the lane but not clear: not seen. And never where the player has just been set down.
  expect(sees(south, 0, { x: 0, z: 3 }, cfg, { clear: () => false })).toBe(false);
  expect(sees(south, 0, { x: 0, z: 3 }, cfg, open, [{ x: 0.3, z: 3.5 }])).toBe(false);
  expect(sees(south, 0, { x: 0, z: 3 }, cfg, open, [{ x: 3, z: 3 }])).toBe(true);
});

test('a wall, a counter or a partition of a room hides the player; so does another floor', () => {
  const room = {
      bounds: { minX: -6, maxX: 6, minZ: -4, maxZ: 5 },
      solids: [{ x: 0, z: 2, w: 3, d: 0.3 }],
      cast: [],
    },
    env = roomEnv(room),
    cfg = { range: 4, half: 0.5 };
  expect(sees(south, 0, { x: 0, z: 3.5 }, cfg, env), 'through the wall').toBe(false);
  expect(sees(south, 0, { x: 0, z: 1.5 }, cfg, env), 'this side of it').toBe(true);
  // Past the end of the wall the look is clear again.
  expect(env.clear({ x: 2, z: 0 }, { x: 2, z: 3.5 })).toBe(true);
  expect(env.clear({ x: 1.4, z: 0 }, { x: 1.4, z: 3.5 })).toBe(false);
  // Another floor is another room: its people are not among this floor's watchers at all.
  for (const stage of roomStages())
    for (const other of roomStages())
      if (other.b === stage.b && other.floor !== stage.floor)
        for (const t of other.trainers)
          expect(stage.room.cast.some((c) => c.id === t.id), `${t.id} on two floors`).toBe(false);
});

test('outdoors a building, a tree and a rise in the ground hide the player; a clear road does not', () => {
  const { sets, env } = fieldStage();
  // Across the corner of a building: Oak's laboratory in Pallet.
  const lab = buildings.find((b) => b.id === 'oak-lab');
  expect(env.clear({ x: lab.x - lab.w / 2 - 1, z: lab.z }, { x: lab.x + lab.w / 2 + 1, z: lab.z })).toBe(false);
  // Along the open road of Route 1 between its two trainers' posts.
  expect(env.clear({ x: 0, z: 76 }, { x: 0, z: 72 })).toBe(true);
  // Every standing shape that reaches eye height hides whoever is behind it.
  const shapes = [];
  sets.around(0, 70, 30, shapes);
  const tall = shapes.find((o) => !o.overhead && !o.rect && o.rx < 1.5 && o.top - walkHeight(o.x, o.z) > 2.5);
  expect(tall).toBeDefined();
  const flat = fieldEnv({ around: (x, z, r, out) => ((out.length = 0), out.push(tall), out) });
  expect(flat.clear({ x: tall.x - 2, z: tall.z }, { x: tall.x + 2, z: tall.z })).toBe(false);
  expect(flat.clear({ x: tall.x - 2, z: tall.z + 3 }, { x: tall.x + 2, z: tall.z + 3 })).toBe(true);
});

test('who comes over: every ordinary trainer of the routes, caves and buildings', () => {
  const outdoors = people.filter(approaches).map((p) => p.id),
    stages = roomStages(),
    indoors = stages.flatMap((s) => s.trainers.map((t) => t.id)),
    own = stages.filter((s) => OWN_SIGHT[s.b.id]).flatMap((s) => s.trainers.map((t) => t.id));
  // 77 with a team of their own (the 78th, the burglar, is a story fight) and the three the
  // rules keep by a flag.
  expect(outdoors).toHaveLength(80);
  expect(people.filter((p) => p.team && !approaches(p)).map((p) => p.id)).toEqual(['cerulean-rocket']);
  for (const id of ['trainer-bugcatcher', 'trainer-hiker', 'trainer-swimmer']) {
    expect(outdoors).toContain(id);
    expect(TRAINERS[id].flag).toBeTruthy();
  }
  // 25 in the gyms, Silph's lobby and the dojo, and the 13 of the tower, who have their own
  // sight rule.
  expect(indoors).toHaveLength(38);
  expect(own).toHaveLength(13);
  expect(own.every((id) => id.startsWith('tower:'))).toBe(true);
  for (const g of GYMS) {
    const mine = indoors.filter((id) => id.startsWith(`${g.id}:`));
    if (g.id !== 'gym-pewter') expect(mine.length, g.id).toBeGreaterThanOrEqual(2);
  }
  // Nobody is listed twice, and every id is a permanent one of the game.
  expect(new Set([...outdoors, ...indoors]).size).toBe(118);
});

test('who never comes over, and why', () => {
  // The three with a team who wait: each has a reason, and each is really in the game.
  expect(Object.keys(EXCLUDED).sort()).toEqual(['cerulean-rocket', 'dojo:koichi', 'hideout:guard']);
  for (const reason of Object.values(EXCLUDED)) expect(reason.length).toBeGreaterThan(20);
  const everybody = [...people, ...everyCast()];
  for (const id of Object.keys(EXCLUDED)) expect(everybody.some((p) => p.id === id), id).toBe(true);
  // Gym leaders, the League, the rival, the Rocket pair, the legends and the sleepers: the
  // rules know them by these ids, and nobody with one of them comes over.
  const story = [
    ...GYMS.map((g) => g.id),
    ...LEAGUE.map((l) => l.id),
    ...Object.keys(LEGENDARIES),
    ...Object.keys(TRAINERS).filter((id) => !/^trainer-/.test(id)),
    'league',
    'oak',
    'blue',
    'blue-route22',
    'jessie',
    'james',
    'snorlax',
    'snorlax-route12',
  ];
  for (const p of everybody) if (story.includes(p.id)) expect(approaches(p), p.id).toBe(false);
  for (const id of story) expect(approaches({ id, role: 'ace' }), id).toBe(false);
  // A SloppyMon on show, somebody without a team and nobody at all never do.
  expect(approaches({ id: 'fuchsia-chansey', species: 'Chansey', team: [['Chansey', 5]] })).toBe(false);
  expect(approaches({ id: 'pallet-girl', role: 'lass' })).toBe(false);
  expect(approaches({ id: 'x', role: 'lass', team: [] })).toBe(false);
  expect(approaches(null)).toBe(false);
});

test('a beaten trainer has stopped looking: the list of the beaten, or the flag the rules keep', () => {
  const g = createGame();
  expect(beaten(g, { id: 'trail-01-pip' })).toBe(false);
  g.beaten.push('trail-01-pip');
  expect(beaten(g, { id: 'trail-01-pip' })).toBe(true);
  expect(beaten(g, { id: 'trainer-hiker' })).toBe(false);
  g.flags[TRAINERS['trainer-hiker'].flag] = true;
  expect(beaten(g, { id: 'trainer-hiker' })).toBe(true);
  expect(beaten(g, { id: 'trainer-bugcatcher' })).toBe(false);
});

test('a few turn on the spot, a quarter turn to each side and back; the rest never turn', () => {
  const all = new Set([...people.filter(approaches), ...roomStages().flatMap((s) => s.trainers)].map((p) => p.id));
  expect(TURNERS).toHaveLength(8);
  for (const id of TURNERS) expect(all.has(id), id).toBe(true);
  const turner = { id: TURNERS[0], rot: 0.4 },
    seen = new Set();
  let was = headingAt(turner, 0),
    most = 0;
  for (let t = 0; t < 30; t += 1 / 30) {
    const h = headingAt(turner, t);
    most = Math.max(most, Math.abs(h - was));
    was = h;
    seen.add(Math.round(((h - 0.4) / (Math.PI / 2)) * 100) / 100);
  }
  // It rests facing each of its three ways and swings between them without a jump.
  expect(seen.has(0) && seen.has(1) && seen.has(-1)).toBe(true);
  expect(most).toBeLessThan(0.2);
  expect(headingsOf(turner)).toEqual([0.4, 0.4 + Math.PI / 2, 0.4 - Math.PI / 2]);
  const still = { id: 'trail-01-pip', rot: 0.98 };
  for (let t = 0; t < 30; t += 0.7) expect(headingAt(still, t)).toBe(0.98);
  expect(headingsOf(still)).toEqual([0.98]);
  expect(sightOf(turner).turns).toBe(true);
  expect(sightOf(still).turns).toBe(false);
});

// Every place a player stands without having walked there, against every way every trainer
// ever faces. Pure geometry: the game's own grace after an arrival is not counted on here.
test('nobody is seen on a door mat, where a journey starts, in the middle of a town, on a landing or where a pad lets go', () => {
  const { npcs, env } = fieldStage(),
    arrivals = fieldArrivals();
  // Every door of the game, every town and the start.
  expect(arrivals).toHaveLength(buildings.length + 11 + 1);
  let asked = 0;
  for (const a of npcs.filter(approaches)) {
    const cfg = sightOf(a, false);
    for (const h of headingsOf(a))
      for (const q of arrivals) {
        asked++;
        expect(sees(a, h, q, cfg, env), `${a.id} sees ${q.what}`).toBe(false);
      }
  }
  expect(asked).toBeGreaterThan(80 * 80);
  let landings = 0;
  for (const stage of roomStages()) {
    const points = roomArrivals(stage.floors, stage.floor);
    // Floor 1 has the door and its mat; an upper floor has at least the stair that led there.
    expect(points.length, `${stage.b.id} ${stage.floor}`).toBeGreaterThanOrEqual(stage.floor === 1 ? 2 : 1);
    for (const a of stage.trainers) {
      const cfg = sightOf(a, true);
      for (const h of headingsOf(a))
        for (const q of points) {
          landings++;
          expect(roomFree(stage.room, q.x, q.z) || q.what === 'mat', `${stage.b.id}: ${q.what}`).toBe(true);
          expect(sees(a, h, q, cfg, stage.env), `${a.id} sees ${q.what}`).toBe(false);
        }
    }
  }
  expect(landings).toBeGreaterThan(100);
});

test('a Center is where a lost fight ends: no trainer stands in one, and none sees its door', () => {
  const centers = buildings.filter((b) => b.kind === 'center');
  expect(centers).toHaveLength(10);
  for (const stage of roomStages()) expect(stage.b.kind).not.toBe('center');
  const { npcs, env } = fieldStage();
  for (const b of centers)
    for (const a of npcs.filter(approaches))
      for (const h of headingsOf(a))
        // Not on the mat, and not for the first step away from it either.
        for (const [dx, dz] of [[0, 0], [0, 0.6], [0.6, 0.3], [-0.6, 0.3]])
          expect(sees(a, h, { x: b.door.x + dx, z: b.door.z + 0.38 + dz }, sightOf(a), env), `${a.id} at ${b.id}`).toBe(false);
});

test('everybody who looks for a fight can be walked past: some free ground near them is out of their sight', () => {
  const { npcs, env } = fieldStage();
  for (const a of npcs.filter(approaches)) {
    const cfg = sightOf(a, false);
    // Behind them, two metres off: free ground that no way they face covers.
    let passable = 0;
    for (let turn = 0; turn < 6.28; turn += 0.35) {
      const p = { x: a.x + Math.sin(turn) * 2.2, z: a.z + Math.cos(turn) * 2.2 };
      if (env.free(p.x, p.z, null) && !headingsOf(a).some((h) => sees(a, h, p, cfg, env))) passable++;
    }
    expect(passable, a.id).toBeGreaterThan(3);
  }
});
