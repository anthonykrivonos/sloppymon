// Trainers see the player (docs/TRAINER-SIGHT.md). As in the original, a trainer who has not
// been beaten watches a narrow lane of ground in the direction they face. Step into it and they
// come over and the fight starts; keep out of it and you may pass. This file is the rule and its
// data: who watches, how far, who turns on the spot, what is in the way. It draws nothing and
// moves nobody (src/walk-up.js walks them, src/spot.js runs the scene).
import { TRAINERS } from './core/game.js';
import { buildings, insideBuilding, towns } from './atlas.js';
import { walkableGround, walkHeight } from './setpieces.js';

/** How long one tile of the original is here, in metres: rooms are built about one metre to
 * the tile, the open world about one and a half (Route 1 is 36 tiles there and 55 m here). */
export const TILE = Object.freeze({ field: 1.5, room: 1 });
/** Half the width of the lane a trainer watches: one tile wide, as in the original. */
export const LANE = Object.freeze({ field: 0.75, room: 0.5 });
/** Nearer than this a trainer is being bumped into, not walked past. */
export const NEAR = 0.3;
/** Nobody is seen this close to the place they arrived at (a door mat, a landing, a pad). */
export const SAFE = 0.9;
/** How high a watcher's and the player's eyes are above their feet. */
const EYE = 1.35;
/** A rise of the ground steeper than this (1.2 m in a metre, 50 degrees) is a ledge. */
const LEDGE = 1.2;

// Sight in tiles, by class (the role a trainer is cast in). The original gave each trainer 1
// to 5 of them; these follow its habits: keen youngsters and veterans, short-sighted gentlemen
// and anglers who mostly watch their float.
const TILES = Object.freeze({
  ace: 4,
  beauty: 3,
  blackbelt: 3,
  bugcatcher: 3,
  channeler: 2,
  fisher: 2,
  gentleman: 2,
  hiker: 3,
  juggler: 4,
  lass: 3,
  psychic: 3,
  rocket: 4,
  sailor: 3,
  scientist: 3,
  supernerd: 3,
  swimmer: 3,
  tamer: 4,
  youngster: 4,
});
const DEFAULT_TILES = 3;
// The few who differ from their class, by their permanent ids.
const TILES_BY_ID = Object.freeze({
  'trail-17-redge': 5, // a biker with the whole Cycling Road in front of him
  'trail-23-vesper': 5, // the last check before Victory Road
  'trail-13-reed': 1, // an angler who has a bite
  'trail-12-len': 1,
  // Trimmed so that nobody is seen on a door mat or where a stair, a lift or a pad sets them
  // down (tests/trainer-sight.test.js proves it for everyone, these included).
});
// Trainers who turn on the spot to look about, as some of the original's did: a quarter turn
// every few seconds, there and back to each side. All others keep to the way they face.
export const TURNERS = Object.freeze([
  'trail-forest-rue', // a lass looking for the way out of the forest
  'trail-09-dex', // a camper on the open ground of Route 9
  'trail-17-lyn', // a biker circling on Cycling Road
  'trail-23-pax', // a black belt shadow-boxing on Route 23
  'trail-victory-uma',
  'gym-fuchsia:kayden', // Koga's jugglers spin, as they did
  'gym-fuchsia:nate',
  'gym-viridian:jason', // and a tamer in Giovanni's gym
]);
const turns = new Set(TURNERS);
const TURN = Object.freeze({ hold: 2.6, swing: 0.4, steps: [0, 1, 0, -1] });

// People who carry a team and never come over, and why.
export const EXCLUDED = Object.freeze({
  'cerulean-rocket': 'a story fight: the burglar hides behind the burgled house and waits to be found',
  'hideout:guard': 'a story fight: he guards the poster and is fought by speaking to him',
  'dojo:koichi': 'the master of the dojo waits at the back, as a gym leader does',
});
/** Rooms whose trainers have a sight rule of their own (src/story/tower-step.js): there the
 * room's rule says who has seen the player and this file only walks them over. */
export const OWN_SIGHT = Object.freeze({ tower: true });
// The three roadside trainers the rules keep by a flag, not in the list of beaten ones.
const FLAGGED = Object.freeze(['trainer-bugcatcher', 'trainer-hiker', 'trainer-swimmer']);
const flagged = new Set(FLAGGED);

/** True for someone who walks up to the player: an ordinary trainer with a team the rules
 * know, on a route, in a cave or in a building. Gym leaders, the League, the rival, the Rocket
 * pair and the legends are never in a cast with a team, so they are never asked. */
export function approaches(who) {
  if (!who || typeof who.id !== 'string' || who.species) return false;
  if (Object.hasOwn(EXCLUDED, who.id)) return false;
  return Array.isArray(who.team) ? who.team.length > 0 : flagged.has(who.id);
}
/** True once this trainer has been beaten: they have stopped looking. */
export function beaten(state, who) {
  if (state.beaten?.includes(who.id)) return true;
  const flag = Object.hasOwn(TRAINERS, who.id) && TRAINERS[who.id].flag;
  return !!flag && !!state.flags?.[flag];
}
/** How far and how wide this trainer sees, in metres: { range, half, tiles, turns }. */
export function sightOf(who, indoors = false) {
  const tiles = TILES_BY_ID[who.id] ?? TILES[who.role] ?? DEFAULT_TILES;
  return {
    tiles,
    range: tiles * (indoors ? TILE.room : TILE.field),
    half: indoors ? LANE.room : LANE.field,
    turns: turns.has(who.id),
  };
}
const offset = (id) => {
  let n = 0;
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 997;
  return (n / 997) * TURN.hold * TURN.steps.length;
};
/** The way a trainer faces at a time, in radians (0 is south). Most never turn. */
export function headingAt(who, time = 0) {
  const base = who.rot || 0;
  if (!turns.has(who.id)) return base;
  const t = (time + offset(who.id)) / TURN.hold,
    n = TURN.steps.length,
    i = ((Math.floor(t) % n) + n) % n,
    from = TURN.steps[i],
    to = TURN.steps[(i + 1) % n],
    // Stands, then swings round in the last part of each hold.
    k = Math.max(0, (t - Math.floor(t)) * TURN.hold - (TURN.hold - TURN.swing)) / TURN.swing,
    ease = k * k * (3 - 2 * k);
  return base + (from + (to - from) * ease) * (Math.PI / 2);
}
/** Every way a trainer ever faces: one for most, three for one who turns. */
export function headingsOf(who) {
  const base = who.rot || 0;
  return turns.has(who.id) ? [base, base + Math.PI / 2, base - Math.PI / 2] : [base];
}
/** How far along a trainer's lane a point is, in metres, or -1 outside it. */
export function laneDepth(actor, heading, p, cfg) {
  const dx = p.x - actor.x,
    dz = p.z - actor.z,
    s = Math.sin(heading),
    c = Math.cos(heading),
    depth = dx * s + dz * c;
  if (depth < NEAR || depth > cfg.range || Math.abs(dx * c - dz * s) > cfg.half) return -1;
  return depth;
}
/**
 * True when the trainer at `actor` ({ x, z }), facing `heading`, sees a player at `p`:
 * inside the lane, nothing solid between them (env.clear), and not standing where they have
 * just arrived (`safe`: a list of points, or nothing).
 */
export function sees(actor, heading, p, cfg, env, safe) {
  if (laneDepth(actor, heading, p, cfg) < 0) return false;
  if (safe)
    for (const q of safe) if (Math.hypot(p.x - q.x, p.z - q.z) < SAFE) return false;
  return env.clear(actor, p);
}

// ---------------------------------------------------------------- what is in the way
/**
 * The open world as a watcher and a walker meet it. `sets` is the scenery (src/setpieces.js),
 * `npcs` the people standing in it.
 *   clear(a, b)       nothing between two people at eye height: no building, tree, rock or
 *                     wall, no rise in the ground, and no ledge or terrace edge on the way;
 *   free(x, z, self)  a person may stand there: dry walkable ground clear of scenery and of
 *                     everyone but themselves;
 *   step(ax, az, bx, bz)  the ground between two near points can be walked, not climbed.
 */
export function fieldEnv(sets, npcs = []) {
  const others = (x, z, self) => {
    for (const n of npcs) {
      if (n === self || n.id === self?.id || n.passing || (n.obj && !n.obj.visible)) continue;
      if (Math.hypot(n.x - x, n.z - z) < (n.reach || 0.37) + 0.3) return true;
    }
    return false;
  };
  // What stands on the ground and reaches eye height hides a person: a trunk, a rock, a wall.
  // An arch or a bough overhead does not, and neither does a fence one can look over.
  const shapes = [];
  const hidden = (x, z, y) => {
    for (const o of shapes) {
      if (o.overhead || o.top < y) continue;
      const dx = x - o.x,
        dz = z - o.z;
      if (
        o.rect
          ? Math.abs(dx) < o.rx + 0.05 && Math.abs(dz) < o.rz + 0.05
          : (dx * dx) / (o.rx + 0.05) ** 2 + (dz * dz) / (o.rz + 0.05) ** 2 < 1
      )
        return true;
    }
    return false;
  };
  return {
    indoors: false,
    pace: 1.15,
    speed: 2.6,
    clear(a, b) {
      const d = Math.hypot(b.x - a.x, b.z - a.z),
        n = Math.max(1, Math.ceil(d / 0.3)),
        ya = walkHeight(a.x, a.z),
        yb = walkHeight(b.x, b.z);
      sets.around((a.x + b.x) / 2, (a.z + b.z) / 2, d / 2 + 0.5, shapes);
      let below = ya;
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          x = a.x + (b.x - a.x) * t,
          z = a.z + (b.z - a.z) * t,
          y = ya + (yb - ya) * t + EYE,
          ground = i === n ? yb : walkHeight(x, z);
        // A step in the ground no trail makes is a ledge or the edge of a terrace: nobody
        // looks over it. A slope is looked up and down like level ground.
        if (Math.abs(ground - below) > LEDGE * (d / n) + 0.05) return false;
        below = ground;
        if (i === n) break;
        if (insideBuilding(x, z, 0) || hidden(x, z, y)) return false;
        if (ground > y - 0.3) return false;
      }
      return true;
    },
    free(x, z, self) {
      return (
        walkableGround(x, z, false) &&
        !sets.blocked(x, z, 0.3) &&
        !insideBuilding(x, z, 0.25) &&
        !others(x, z, self)
      );
    },
    step(ax, az, bx, bz) {
      return (
        Math.abs(walkHeight(bx, bz) - walkHeight(ax, az)) <= 0.6 * Math.hypot(bx - ax, bz - az) + 0.06
      );
    },
  };
}
// Does the segment from a to b cross the box? (Slab test on the two axes.)
function crosses(a, b, box) {
  let lo = 0,
    hi = 1;
  for (const [from, by, mid, half] of [
    [a.x, b.x - a.x, box.x, box.w / 2],
    [a.z, b.z - a.z, box.z, box.d / 2],
  ]) {
    if (Math.abs(by) < 1e-9) {
      if (Math.abs(from - mid) >= half) return false;
    } else {
      const t0 = (mid - half - from) / by,
        t1 = (mid + half - from) / by;
      lo = Math.max(lo, Math.min(t0, t1));
      hi = Math.min(hi, Math.max(t0, t1));
    }
  }
  return lo < hi;
}
/** One floor of a building (a room of src/interiors.js) as a watcher and a walker meet it:
 * its furniture and partitions stop a look and a step, its walls bound both. */
export function roomEnv(room) {
  const { minX = -6.42, maxX = 6.42, minZ = -4.32, maxZ = 5.28 } = room.bounds || {};
  return {
    indoors: true,
    pace: 1,
    speed: 2.3,
    clear(a, b) {
      for (const s of room.solids || []) if (crosses(a, b, s)) return false;
      return true;
    },
    free(x, z, self) {
      if (x < minX || x > maxX || z < minZ || z > maxZ) return false;
      if (room.npc && Math.hypot(x - room.npc.x, z - room.npc.z) < 0.54 + 0.2) return false;
      for (const s of room.solids || [])
        if (Math.abs(x - s.x) < s.w / 2 + 0.28 && Math.abs(z - s.z) < s.d / 2 + 0.28) return false;
      for (const c of room.cast || []) {
        if (c === self || c.passing) continue;
        if (Math.hypot(x - c.x, z - c.z) < (c.reach || 0.54) + 0.2) return false;
      }
      return true;
    },
    step: () => true,
  };
}

// ---------------------------------------------------------------- where people arrive
/** Where a player is set down outdoors: before every door, in the middle of every town (the
 * Town Map and the ferries) and where a new journey begins. A Center's door is also where a
 * lost fight ends up once the player has walked out. */
export function fieldArrivals() {
  return [
    ...buildings.map((b) => ({ x: b.door.x, z: b.door.z + 0.38, what: `door:${b.id}` })),
    ...towns.map((t) => ({ x: t.x, z: t.z + 3, what: `town:${t.id}` })),
    { x: 0, z: 99, what: 'start' },
  ];
}
/** Where a player is set down on one floor: inside the door, on the mat, at the foot of each
 * stair and lift that leads here, and where each pad lets go. `floors` is every floor of the
 * building as interiorFor gives it, `floor` the number of this one. */
export function roomArrivals(floors, floor) {
  const here = floors[floor - 1],
    out = [];
  if (floor === 1)
    out.push({ x: 0, z: 3, what: 'entry' }, { x: 0, z: 4.74, what: 'mat' });
  floors.forEach((f, i) => {
    for (const s of f?.spots || [])
      if (s.action === 'floor' && s.floor === floor && !s.destination)
        out.push({ x: (s.arrive || { x: 0 }).x, z: (s.arrive || { z: 3 }).z, what: `floor:${i + 1}` });
  });
  for (const w of here?.warps || []) out.push({ x: w.to.x, z: w.to.z, what: 'pad' });
  return out;
}
