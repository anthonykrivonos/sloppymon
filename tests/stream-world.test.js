// The stream in the game's own world: it stops at the terrain as drawn, at the face of a real
// wall and trunk, at the water and at a room's floor and furniture (src/stream/probe.js,
// shapes.js, built from the real scenery and rooms); nothing leaves without control; a frame
// allocates nothing; and nothing it does reaches a save (src/stream/index.js, reactions.js).
import { test, expect, beforeAll } from 'bun:test';
import { heapStats } from 'bun:jsc';
import * as T from 'three';
import { createSets } from '../src/setpieces.js';
import { buildings } from '../src/atlas.js';
import { interiorFor } from '../src/interiors.js';
import { groundContact } from '../src/field-contact.js';
import { createGame, serialize } from '../src/core/game.js';
import { fieldBook } from '../src/fieldbook.js';
import { createObserver } from '../src/trail-survey.js';
import { wildIndividual, advanceWildlife } from '../src/wild-behavior.js';
import { animateActor } from '../src/art/actors.js';
import { performer } from '../src/cast/performer.js';
import { storyCard } from '../src/cast/identity.js';
import { createSim, JET, SOFT, HARD, WALL, WATER } from '../src/stream/sim.js';
import { fieldProbe, roomProbe, measureRoom, WATER_LEVEL, ROOM_FLOOR } from '../src/stream/probe.js';
import { measureShape, shapeSolid } from '../src/stream/shapes.js';
import { startle, settle, isHot } from '../src/stream/reactions.js';
import { createStream, STREAM_PACE } from '../src/stream/index.js';
import { PATCH, STEAM } from '../src/stream/marks.js';

let sets, red;
beforeAll(() => {
  // The real scenery, with a stub for the one canvas it letters signs on. No GPU.
  const old = globalThis.document,
    ink = { fillRect() {}, strokeRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
  try {
    globalThis.document = { createElement: () => ({ getContext: () => ink }) };
    sets = createSets(new T.Scene(), false);
  } finally {
    if (old === undefined) delete globalThis.document;
    else globalThis.document = old;
  }
  red = performer(storyCard('red'));
});

/** A stream held for `hold` seconds from x, z towards `face`, on a probe; returns the landings. */
function pour(probe, x, z, face, { hold = 1.5, total = 2.5, y = null } = {}) {
  const sim = createSim(),
    landed = [],
    sink = {
      land(surface, lx, ly, lz, nx, ny, nz, amount, body, from) {
        landed.push({ surface, x: lx, y: ly, z: lz, nx, ny, nz, from });
      },
    },
    foot = y ?? probe.ground(x, z),
    at = new Float32Array([x + 0.12 * Math.sin(face), foot + 0.76, z + 0.12 * Math.cos(face), Math.sin(face), Math.cos(face), 0, 0]);
  probe.locate(at[0] + at[3] * 0.7, at[2] + at[4] * 0.7, true);
  for (let t = 0; t < total; t += 1 / 60) sim.advance(1 / 60, t < hold, at, probe, sink);
  return landed;
}
const jets = (landed) => landed.filter((l) => l.from === JET);

test('on open ground every drop stops on the terrain as it is drawn, and soaks in', () => {
  const probe = fieldProbe(sets),
    landed = jets(pour(probe, -2, 104.5, -Math.PI / 2));
  expect(landed.length).toBeGreaterThan(150);
  for (const l of landed) {
    expect(l.surface).toBe(SOFT);
    expect(Math.abs(l.y - groundContact(l.x, l.z))).toBeLessThan(2e-3);
    // the normal of the ground there, pointing up
    expect(l.ny).toBeGreaterThan(0.9);
  }
  // It went the way he faces, about a metre and a quarter.
  const far = Math.min(...landed.map((l) => l.x));
  expect(far).toBeLessThan(-2 - 1.0);
  expect(far).toBeGreaterThan(-2 - 1.8);
  // A paved street of another town is hard ground; Mullet Town's own paths are earth.
  const viridian = jets(pour(probe, 0, 30, 0));
  expect(viridian.length).toBeGreaterThan(100);
  const kinds = new Set([...viridian.map((l) => l.surface), ...landed.map((l) => l.surface)]);
  expect([...kinds].every((k) => k === SOFT || k === HARD)).toBe(true);
});

test('it stops at the face of a real wall, not at the box that keeps walkers off it', () => {
  // Rick's own house: a lot of 7 by 6 m at (-9, 90); its walls stand inside the lot.
  const home = buildings.find((b) => b.id === 'home'),
    probe = fieldProbe(sets),
    boxFace = home.z + home.d * 0.49, // where the walking collision ends
    x = home.x - 2,
    landed = jets(pour(probe, x, boxFace + 0.45, Math.PI)).filter((l) => l.surface === WALL);
  expect(landed.length).toBeGreaterThan(100);
  const shape = measureShape(sets.shape('b:home'));
  expect(shape.nx * shape.nz).toBeGreaterThan(5000);
  for (const l of landed) {
    // well inside the walking box: at the wall itself
    expect(l.z).toBeLessThan(boxFace - 0.2);
    expect(l.z).toBeGreaterThan(boxFace - 0.75);
    // the face looks back at him
    expect(l.nz).toBeGreaterThan(0.85);
    // and the model really is there: solid just behind the point, free just before it
    const local = (dz) => shapeSolid(shape, l.x - home.x, l.y - groundContact(home.x, home.z), l.z + dz - home.z);
    expect(local(-0.02) || local(-0.05)).toBe(true);
    expect(local(0.08)).toBe(false);
    expect(probe.solid(l.x, l.y, l.z + 0.08)).toBe(0);
  }
  // all on one plane, to the width of a cell
  const zs = landed.filter((l) => l.y > 0.45).map((l) => l.z);
  expect(Math.max(...zs) - Math.min(...zs)).toBeLessThan(0.12);
  // Nothing got into the house.
  expect(jets(pour(probe, x, boxFace + 0.45, Math.PI)).every((l) => l.z > boxFace - 0.8)).toBe(true);
});

test('it meets the trunk of a tree, inside the circle that stops walkers at its roots', () => {
  const probe = fieldProbe(sets),
    near = [];
  // an oak of the woods with open ground to its south
  let tree = null;
  for (let x = -40; x < 60 && !tree; x += 6)
    for (let z = 40; z < 90 && !tree; z += 6)
      for (const o of sets.around(x, z, 6, near))
        if (!o.rect && o.model && /^p:(oak|birch|forest)/.test(o.model.key) && !sets.blocked(o.x, o.z + o.rz + 0.45) && !sets.blocked(o.x, o.z + o.rz + 1.2)) {
          tree = o;
          break;
        }
  expect(tree).not.toBeNull();
  const landed = jets(pour(probe, tree.x, tree.z + tree.rz + 0.45, Math.PI)).filter((l) => l.surface === WALL);
  expect(landed.length).toBeGreaterThan(60);
  for (const l of landed) {
    const d = Math.hypot(l.x - tree.x, l.z - tree.z);
    expect(d).toBeLessThan(tree.rx * 0.97); // inside the walkers' circle
    expect(d).toBeGreaterThan(0.04); // on its bark, not at its heart
    // the bark faces outwards from the trunk
    expect(l.nx * (l.x - tree.x) + l.nz * (l.z - tree.z)).toBeGreaterThan(0);
  }
});

test('over water it stops at the surface', () => {
  const probe = fieldProbe(sets),
    landed = jets(pour(probe, -8, 114.7, 0)),
    wet = landed.filter((l) => l.surface === WATER);
  expect(wet.length).toBeGreaterThan(100);
  for (const l of wet) {
    expect(l.y).toBeCloseTo(WATER_LEVEL, 5);
    expect(groundContact(l.x, l.z)).toBeLessThan(WATER_LEVEL); // the bed is under it
    expect([l.nx, l.ny, l.nz]).toEqual([0, 1, 0]);
  }
  // what fell short of the waterline landed on the beach
  for (const l of landed.filter((l) => l.surface !== WATER)) expect(l.y).toBeGreaterThanOrEqual(WATER_LEVEL - 0.02);
});

test('in a room it stops on the floor, at the furniture and at the walls', () => {
  const mart = buildings.find((b) => b.id === 'mart-viridian'),
    room = interiorFor(mart, 1),
    probe = roomProbe(room),
    { walls, tops } = measureRoom(room);
  // The walls are measured from the room as drawn: a little beyond where the player may walk.
  expect(walls.north).toBeLessThan(room.bounds.minZ - 0.1);
  expect(walls.north).toBeGreaterThan(room.bounds.minZ - 1);
  expect(walls.west).toBeLessThan(room.bounds.minX - 0.1);
  expect(walls.east).toBeGreaterThan(room.bounds.maxX + 0.1);
  // and so is the height of every solid thing in it
  expect(tops.length).toBe(room.solids.length);
  for (const t of tops) {
    expect(t).toBeGreaterThan(0.3);
    expect(t).toBeLessThanOrEqual(3.2);
  }
  // Open floor.
  let landed = jets(pour(probe, -0.5, 2.6, Math.PI / 2, { y: ROOM_FLOOR }));
  expect(landed.length).toBeGreaterThan(150);
  for (const l of landed) {
    expect(l.surface).toBe(HARD);
    expect(l.y).toBeCloseTo(ROOM_FLOOR, 5);
  }
  // A shelf: the stream meets its front, a metre away.
  const shelf = room.solids.find((s) => s.w > 3 && Math.abs(s.z + 1.25) < 0.01),
    front = shelf.z + shelf.d / 2;
  landed = jets(pour(probe, shelf.x, front + 1.0, Math.PI, { y: ROOM_FLOOR }));
  const onShelf = landed.filter((l) => l.surface === WALL);
  expect(onShelf.length).toBeGreaterThan(100);
  for (const l of onShelf) {
    expect(Math.abs(l.z - front)).toBeLessThan(0.03);
    expect(l.nz).toBe(1);
    expect(l.y).toBeLessThan(tops[room.solids.indexOf(shelf)]);
  }
  expect(landed.every((l) => l.z >= front - 1e-6)).toBe(true);
  // The west wall, from beside it.
  landed = jets(pour(probe, room.bounds.minX + 0.1, 3.3, -Math.PI / 2, { y: ROOM_FLOOR }));
  const onWall = landed.filter((l) => l.surface === WALL);
  expect(onWall.length).toBeGreaterThan(100);
  for (const l of onWall) {
    expect(Math.abs(l.x - walls.west)).toBeLessThan(0.03);
    expect(l.nx).toBe(1);
  }
  // Every room of the game can be measured.
  for (const b of buildings.slice(0, 12)) expect(() => roomProbe(interiorFor(b, 1))).not.toThrow();
});

// A World as far as the stream needs one.
function fakeWorld({ thin = false, room = null } = {}) {
  red.position.set(-2, groundContact(-2, 104.5), 104.5);
  red.visible = true;
  red.userData.relief = red.userData.shake = 0;
  const buddy = new T.Group();
  buddy.visible = false;
  return {
    low: thin,
    sets,
    red,
    buddy,
    npcs: [],
    nearWild: [],
    wild: [],
    wildTime: 0,
    room,
    renderer: { getDrawingBufferSize: (v) => v.set(1348, 890) },
  };
}
const stage = () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(51, 1348 / 890, 0.12, 1000);
  camera.position.set(-2, 3, 108);
  camera.lookAt(-2, 1, 104.5);
  camera.updateMatrixWorld(true);
  return { scene, camera };
};
const live = (s) => s.sim.live;

test('nothing leaves without control: not when the button is up, and at once when control is taken', () => {
  const world = fakeWorld(),
    stream = createStream(world),
    { scene, camera } = stage(),
    go = (on, may, frames = 30) => {
      for (let n = 0; n < frames; n++) {
        stream.pose(world.red, 1 / 60, may);
        animateActor(world.red, n / 60, 0, 'idle');
        stream.frame(on, may, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
      }
    };
  go(false, true);
  expect(live(stream)).toBe(0);
  expect(stream.flowing).toBe(false);
  expect(stream.view.group.parent).toBeNull(); // not even in the scene
  // Asked for but not allowed (the caller never asks then; the stream would not run if it did).
  go(true, false);
  expect(live(stream)).toBe(0);
  // Allowed and asked for: it runs, from the front of his hips.
  go(true, true, 45);
  expect(live(stream)).toBeGreaterThan(40);
  expect(stream.flowing).toBe(true);
  expect(stream.view.group.parent).toBe(scene);
  expect(stream.view.liquid.visible).toBe(true);
  expect(world.red.userData.relief).toBeGreaterThan(0.9);
  const sim = stream.sim;
  let newest = -1;
  for (let i = 0; i < sim.jetCap; i++) if (sim.kind[i] === JET && (newest < 0 || sim.age[i] < sim.age[newest])) newest = i;
  expect(Math.hypot(sim.x[newest] - -2, sim.z[newest] - 104.5)).toBeLessThan(0.3);
  expect(sim.y[newest] - world.red.position.y).toBeGreaterThan(0.6);
  expect(sim.y[newest] - world.red.position.y).toBeLessThan(0.9);
  expect(sim.vx[newest]).toBeLessThan(-1.5); // the way he faces
  // Control is taken (a menu, a line of dialogue, a fight): the jet stops on that frame.
  go(true, false, 1);
  expect(stream.flowing).toBe(false);
  expect(stream.pressure).toBe(0);
  const ages = () => {
    let youngest = Infinity;
    for (let i = 0; i < sim.jetCap; i++) if (sim.kind[i] === JET) youngest = Math.min(youngest, sim.age[i]);
    return youngest;
  };
  const before = ages();
  go(true, false, 12);
  expect(ages()).toBeGreaterThan(before + 0.15); // nothing new: what is in the air only ages
  go(false, false, 90);
  expect(live(stream)).toBe(0);
  // and he stands as he always does
  expect(world.red.userData.relief).toBe(0);
  // Let go just before a menu opens: the last drips do not come out behind the menu either.
  go(true, true, 45);
  go(false, true, 40); // the taper is over, the drips are still to come
  expect(stream.pressure).toBe(0);
  expect(stream.flowing).toBe(true);
  go(false, false, 1);
  expect(stream.flowing).toBe(false);
  const drying = ages();
  go(false, false, 60);
  expect(ages() === Infinity || ages() > drying + 0.9).toBe(true);
  go(false, true, 60);
  expect(live(stream)).toBe(0);
  // A fight cuts what is in the air as well.
  go(true, true, 45);
  expect(live(stream)).toBeGreaterThan(40);
  stream.cut();
  expect(live(stream)).toBe(0);
  // A new place leaves nothing behind.
  go(true, true, 45);
  expect(stream.marks.count).toBeGreaterThan(0);
  stream.clear();
  expect(stream.marks.count).toBe(0);
  expect(live(stream)).toBe(0);
  expect(stream.view.group.parent).toBeNull();
  // The stance is small and his own: feet where they were, hips forward, hands low in front.
  const joint = (n) => world.red.getObjectByName(n).getWorldPosition(new T.Vector3());
  world.red.position.set(0, 0, 0);
  world.red.rotation.set(0, 0, 0);
  const pose = (relief) => {
    world.red.userData.relief = relief;
    animateActor(world.red, 1, 0, 'idle');
    world.red.updateMatrixWorld(true);
    const hand = (n) => world.red.getObjectByName(n).localToWorld(new T.Vector3(0, -0.24, 0));
    return { hips: joint('legL'), footL: joint('footL'), footR: joint('footR'), handL: hand('forearmL'), handR: hand('forearmR'), head: joint('head') };
  };
  const plain = pose(0),
    going = pose(1);
  expect(going.hips.z - plain.hips.z).toBeGreaterThan(0.015);
  expect(Math.abs(going.footL.z - plain.footL.z)).toBeLessThan(0.01);
  expect(Math.abs(going.footL.y - plain.footL.y)).toBeLessThan(0.01);
  expect(going.footR.x - going.footL.x).toBeGreaterThan(plain.footR.x - plain.footL.x + 0.04);
  for (const hand of [going.handL, going.handR]) {
    expect(Math.abs(hand.x)).toBeLessThan(0.16);
    expect(hand.z).toBeGreaterThan(0.12);
    expect(hand.y).toBeGreaterThan(0.6);
    expect(hand.y).toBeLessThan(0.95);
  }
  expect(going.head.z).toBeLessThan(plain.head.z); // leaning back a little
  world.red.userData.relief = 0;
  expect(STREAM_PACE).toBeLessThan(2);
});

test('a frame of the whole stream allocates nothing once it is warm, on either device path', () => {
  for (const thin of [false, true]) {
    const world = fakeWorld({ thin }),
      stream = createStream(world),
      { scene, camera } = stage();
    // someone in the way, so that the path through a body is warm too
    world.npcs.push({ x: -3.0, z: 104.5, obj: Object.assign(new T.Group(), { visible: true }) });
    world.npcs[0].obj.position.set(-3.0, groundContact(-3, 104.5), 104.5);
    const frame = (n) => stream.frame(n % 500 < 380, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
    for (let n = 0; n < 2000; n++) frame(n);
    expect(stream.sim.live).toBeLessThanOrEqual(stream.sim.cap);
    expect(stream.stats.marks).toBeLessThanOrEqual(stream.marks.cap);
    const liquid = stream.view.liquid.geometry,
      sizes = Object.values(liquid.attributes).map((a) => a.array.length);
    Bun.gc(true);
    const before = heapStats().objectCount;
    for (let n = 0; n < 2500; n++) frame(n);
    const after = heapStats().objectCount;
    expect(after - before).toBeLessThan(80);
    expect(Object.values(liquid.attributes).map((a) => a.array.length)).toEqual(sizes);
    // two draw calls at most: the liquid and the marks
    expect(stream.view.group.children.length).toBe(2);
    expect(stream.view.group.children.every((m) => m.isMesh)).toBe(true);
    stream.dispose();
  }
});

test('whoever it lands on flinches once, a wild one makes off or comes on, and no save can tell', () => {
  const world = fakeWorld(),
    stream = createStream(world),
    { scene, camera } = stage(),
    game = createGame(),
    book = fieldBook(),
    saved = () => JSON.stringify([serialize(game), book]),
    before = saved();
  const ground = (x, z) => groundContact(x, z),
    person = { id: 'someone', role: 'lass', x: -2.9, z: 104.5, rot: 0, obj: Object.assign(new T.Group(), { visible: true }) };
  person.obj.position.set(person.x, ground(person.x, person.z), person.z);
  const personAsWas = JSON.stringify({ ...person, obj: null });
  // a Timid, a Bold and a second Bold of the trail; a Fire type among them
  const timid = wildIndividual('Rattata', 'route1', -3.0, 104.5, 1, 'Timid'),
    bold = wildIndividual('Charmander', 'route1', -3.0, 104.5, 2, 'Bold'),
    other = wildIndividual('Mankey', 'route1', 20, 120, 3, 'Bold');
  for (const e of [timid, bold, other]) {
    e.pad = 0.3;
    e.obj = Object.assign(new T.Group(), { visible: true });
    e.obj.position.set(e.x, ground(e.x, e.z), e.z);
  }
  world.wild = [timid, bold, other];
  const identity = (e) => JSON.stringify([e.identity, e.species, e.biome, e.temperament, e.baseX, e.baseZ, e.visits, e.hidden, e.appearance, e.roll]);
  const was = [timid, bold, other].map(identity);
  const pour = (frames) => {
    for (let n = 0; n < frames; n++) stream.frame(true, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
  };
  // A person: before it reaches them nothing; then a flinch, once, for a moment.
  world.npcs = [person];
  expect(stream.mood(person, 'idle')).toBe('idle');
  let flinched = 0,
    frames = 0;
  for (let n = 0; n < 240; n++) {
    pour(1);
    if (stream.mood(person, 'idle') === 'hit') {
      flinched++;
      if (!frames) frames = n;
    }
  }
  expect(frames).toBeGreaterThan(10); // not before the stream had crossed the gap
  expect(flinched).toBeGreaterThan(20);
  expect(flinched).toBeLessThan(45); // about 0.6 s, though it kept landing on them for seconds
  expect(stream.mood(person, 'talk')).toBe('talk');
  // It splashed off them and left no mark on them.
  expect(JSON.stringify({ ...person, obj: null })).toBe(personAsWas);
  // Left alone for a while and then hit again: again.
  for (let n = 0; n < 330; n++) stream.frame(false, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
  pour(60);
  expect(stream.mood(person, 'idle')).toBe('hit');
  for (let n = 0; n < 200; n++) stream.frame(false, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
  // A Timid wild one: it flinches and makes off.
  world.npcs = [];
  world.nearWild = [timid];
  pour(60);
  expect(stream.mood(timid, 'walk')).toBe('hit');
  expect(timid.behavior).toBe('flee');
  expect(timid.provoked).toBe(true);
  // The notebook does not take a provoked flight for its nature.
  const observer = createObserver();
  timid.speed = 2;
  for (let n = 0; n < 60; n++) expect(observer.step(book.survey, [timid], 1 / 30, () => true, () => 'Route 1')).toBeNull();
  // (left to itself the same flight would have been a page)
  const control = fieldBook(),
    free = { ...timid, provoked: false };
  let page = null;
  const o2 = createObserver();
  for (let n = 0; n < 60 && !page; n++) page = o2.step(control.survey, [free], 1 / 30, () => true, () => 'Route 1');
  expect(page).toBe('Timid');
  // Its own behaviour carries on from there and ends as it always does: it goes home.
  const freeGround = () => true;
  let t = 0;
  for (let n = 0; n < 900; n++) advanceWildlife([timid], { x: -2, z: 104.5 }, 1 / 60, (t += 1 / 60), freeGround);
  expect(['return', 'roam']).toContain(timid.behavior);
  for (let n = 0; n < 900 && timid.behavior !== 'roam'; n++) advanceWildlife([timid], { x: 40, z: 160 }, 1 / 60, (t += 1 / 60), freeGround);
  stream.frame(false, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
  expect(timid.behavior).toBe('roam');
  expect(timid.provoked).toBe(false);
  // A Bold one comes on (and being a Fire type, steams).
  for (let n = 0; n < 300; n++) stream.frame(false, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
  world.nearWild = [bold];
  world.wildTime = t;
  pour(60);
  expect(bold.behavior).toBe('chase');
  expect(stream.marks.held[STEAM]).toBeGreaterThan(0);
  expect(isHot('Charmander')).toBe(true);
  expect(isHot('Rattata')).toBe(false);
  // Only one Bold individual comes for the player at a time: a second one makes off instead.
  expect(startle(other, world.wild, t)).toBe(true);
  expect(other.behavior).toBe('flee');
  // One that is already at it is left alone; one out of sight cannot be reached.
  expect(startle(bold, world.wild, t)).toBe(false);
  const hidden = wildIndividual('Pidgey', 'route1', 0, 0, 1, 'Calm');
  hidden.hidden = t + 5;
  expect(startle(hidden, world.wild, t)).toBe(false);
  expect(hidden.behavior).toBe('roam');
  settle([]);
  // Who they are has not changed, and neither has anything a save holds.
  expect([timid, bold, other].map(identity)).toEqual(was);
  expect(saved()).toBe(before);
  // The stream's own files read the world; none of them can write a journey.
  for (const f of ['index', 'sim', 'marks', 'probe', 'shapes', 'reactions', 'control']) {
    const src = require('node:fs').readFileSync(new URL(`../src/stream/${f}.js`, import.meta.url), 'utf8');
    expect(src).not.toMatch(/journey-store|localStorage|serialize|Math\.random|core\/(game|battle|state)\.js/);
  }
  const view = require('node:fs').readFileSync(new URL('../src/render/stream.js', import.meta.url), 'utf8');
  expect(view).not.toMatch(/journey-store|localStorage|Math\.random/);
});

test('a patch on the ground lies on the terrain where the stream fell', () => {
  const world = fakeWorld(),
    stream = createStream(world),
    { scene, camera } = stage();
  for (let n = 0; n < 240; n++) stream.frame(true, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
  const { data, kind, cap } = stream.marks;
  let widest = -1;
  for (let i = 0; i < cap; i++) if (kind[i] === PATCH && (widest < 0 || data[i * 16 + 6] > data[widest * 16 + 6])) widest = i;
  expect(widest).toBeGreaterThanOrEqual(0);
  const o = widest * 16;
  expect(data[o + 6]).toBeGreaterThan(0.12); // four seconds of it
  expect(Math.abs(data[o + 1] - groundContact(data[o], data[o + 2]))).toBeLessThan(0.02);
  expect(Math.hypot(data[o] - -2, data[o + 2] - 104.5)).toBeGreaterThan(0.9);
  expect(Math.hypot(data[o] - -2, data[o + 2] - 104.5)).toBeLessThan(1.7);
  // The sound follows: something is landing, and on earth.
  expect(stream.audio.level).toBeGreaterThan(0.5);
  expect(stream.audio.soft).toBeGreaterThan(0.8);
  for (let n = 0; n < 300; n++) stream.frame(false, true, 1 / 60, scene, camera, -2, 104.5, -Math.PI / 2);
  expect(stream.audio.level).toBeLessThan(0.01);
});
