// The stream, in the game. Hold the button and Rick makes water: a jet from the front of his
// hips, forward and a little up. src/stream/sim.js flies the drops, src/stream/probe.js tells
// them what they meet, src/stream/marks.js keeps what they leave and src/render/stream.js
// draws it. This file joins them to the World: where the jet leaves from, who stands in its
// way and what they make of it, and what it sounds like.
//
// It is a joke and nothing else. It reads the world and writes nothing a save holds: no flag,
// no step, no roll of any dice the rules use. People and SloppyMon it lands on flinch once.
import * as T from 'three';
import { createSim, SOFT, HARD, WALL, WATER, BODY, JET } from './sim.js';
import { createMarks } from './marks.js';
import { fieldProbe, roomProbe, ROOM_FLOOR } from './probe.js';
import { startle, settle, isHot } from './reactions.js';
import { createStreamView } from '../render/stream.js';
import { creatureSize } from '../scale.js';

/** How fast Rick may walk while it runs, in metres a second. */
export const STREAM_PACE = 1.25;
/** How long someone it lands on flinches, in seconds. */
const FLINCH = 0.6,
  // and how long it must leave them alone before they flinch again
  CALM = 4;

/**
 * world: the World of src/world.js (its red, npcs, nearWild, buddy, room, sets, renderer).
 * Call `frame` once for every picture drawn.
 */
export function createStream(world) {
  const thin = !!world.low,
    sim = createSim({ thin }),
    marks = createMarks({ thin }),
    view = createStreamView(thin),
    field = fieldProbe(world.sets),
    rooms = new WeakMap(), // a room's own probe, by the room as it is drawn
    wet = new WeakMap(), // someone it has landed on: { from, last }
    who = [], // who each capsule of the probe is, this frame
    at = new Float32Array(7),
    nozzle = { at: new T.Vector3(), dir: new T.Vector3() },
    // what landed on what in this frame, for the sound
    fell = new Float32Array(6),
    audio = { level: 0, soft: 0, hard: 0, water: 0 },
    stats = { live: 0, marks: 0, steps: 0 };
  const pixels = new T.Vector2(),
    provoked = []; // wild ones it has set off, until they are back at their own business
  let probe = field,
    clock = 0,
    shown = false,
    lastX = NaN,
    lastZ = NaN,
    hips = null,
    lastSteam = -1,
    stance = 0,
    shiver = 0,
    wasGoing = false;
  const sink = {
    land(surface, x, y, z, nx, ny, nz, amount, body, from) {
      if (from === JET) fell[surface] += amount;
      if (surface === BODY) {
        const target = who[body];
        if (target) soak(target, x, y, z);
        return;
      }
      marks.land(surface, x, y, z, nx, ny, nz, amount, body, from);
    },
  };
  // It has landed on someone: they flinch once, and a wild one takes it as it is minded to.
  function soak(target, x, y, z) {
    let state = wet.get(target);
    if (!state) wet.set(target, (state = { from: -Infinity, last: -Infinity }));
    if (clock - state.last > CALM) {
      state.from = clock;
      if (target.temperament && world.wild && startle(target, world.wild, world.wildTime))
        provoked.push(target);
    }
    state.last = clock;
    if (isHot(target.species) && clock - lastSteam > 0.07) {
      lastSteam = clock;
      marks.steam(x, y + 0.04, z);
    }
  }
  // Where the jet leaves: the front of the hips, wherever the pose has put them.
  function source(red, face, dt) {
    if (!hips || hips.red !== red) {
      const body = red.getObjectByName('body'),
        l = red.getObjectByName('legL'),
        r = red.getObjectByName('legR');
      hips = {
        red,
        body,
        // between the hip joints, in the body's own measure
        x: l && r ? (l.position.x + r.position.x) / 2 : 0,
        y: l ? l.position.y : 0.78,
        z: l ? l.position.z : 0,
      };
    }
    const model = red.children[0],
      s = (model?.scale.y ?? 1) * red.scale.y,
      b = hips.body,
      lx = ((b ? b.position.x : 0) + hips.x) * s,
      ly = ((b ? b.position.y : 0) + hips.y) * s - 0.035,
      lz = ((b ? b.position.z : 0) + hips.z) * s + 0.115,
      sin = Math.sin(face),
      cos = Math.cos(face),
      px = red.position.x,
      pz = red.position.z;
    at[0] = px + lx * cos + lz * sin;
    at[1] = red.position.y + ly;
    at[2] = pz - lx * sin + lz * cos;
    at[3] = sin;
    at[4] = cos;
    // it leaves with the speed he walks at
    const moved = dt > 0 && Math.hypot(px - lastX, pz - lastZ) < 1;
    at[5] = moved ? (px - lastX) / dt : 0;
    at[6] = moved ? (pz - lastZ) / dt : 0;
    lastX = px;
    lastZ = pz;
    nozzle.at.set(at[0], at[1], at[2]);
    nozzle.dir.set(sin, 0.2, cos).normalize();
  }
  const add = (target, bx, foot, bz, radius, tall) => {
    const k = probe.addBody(bx, foot, bz, radius, tall);
    if (k >= 0) who[k] = target;
  };
  const creature = (target, species, bx, foot, bz, pad) => {
    const size = creatureSize(species),
      girth = Math.max(0.1, Math.min(pad ?? size.radius ?? 0.3, 0.9) * 0.8);
    add(target, bx, foot, bz, girth, size.height);
  };
  // Everyone near enough to be hit, as upright capsules.
  function crowd(inRoom, x, z) {
    probe.bodyN = 0;
    who.length = 0;
    if (inRoom) {
      const room = world.room;
      if (room.npc && room.patron?.visible) add(room.patron, room.npc.x, 0, room.npc.z, 0.21, 1.66);
      for (const c of room.cast || []) {
        if (!c.obj?.visible || Math.hypot(c.x - x, c.z - z) > 4.5) continue;
        if (c.species) creature(c.obj, c.species, c.x, c.obj.position.y, c.z);
        else add(c.obj, c.x, c.obj.position.y, c.z, 0.21, 1.66);
      }
    } else {
      for (const n of world.npcs) {
        if (!n.obj?.visible || Math.hypot(n.x - x, n.z - z) > 4.5) continue;
        if (n.species) creature(n, n.species, n.x, n.obj.position.y, n.z);
        else add(n, n.x, n.obj.position.y, n.z, 0.21, 1.66);
      }
      for (const e of world.nearWild)
        if (e.obj?.visible && Math.hypot(e.x - x, e.z - z) < 5.5)
          creature(e, e.species, e.x, e.obj.position.y, e.z, e.pad);
    }
    const buddy = world.buddy;
    if (buddy?.visible && buddy.parent)
      creature(buddy, 'Pikachu', buddy.position.x, buddy.position.y, buddy.position.z);
  }
  function hush(dt) {
    const k = 1 - Math.exp(-dt * 9);
    audio.level += (0 - audio.level) * k;
  }
  /**
   * One picture. `on`: the button is held and the player may. `may`: the player has control
   * (when not, the jet stops at once with no taper). `scene` and `camera` are what is being
   * drawn; x, z, face: where Rick stands and which way he looks.
   */
  function frame(on, may, dt, scene, camera, x, z, face) {
    clock += Math.max(0, dt);
    const inRoom = !!world.room,
      idle = !on && !sim.active;
    // control was taken: the jet stops on this frame, and so do the last drips of one let go
    if (!may && sim.flowing) sim.halt();
    // a wild one it set off, back at its own business: the provocation is forgotten
    if (provoked.length) settle(provoked);
    if (idle && marks.count === 0) {
      if (shown) {
        view.hide();
        shown = false;
      }
      hush(dt);
      stats.live = stats.marks = stats.steps = 0;
      lastX = NaN;
      return;
    }
    if (inRoom) {
      probe = rooms.get(world.room.obj);
      if (!probe) rooms.set(world.room.obj, (probe = roomProbe(world.room)));
    } else probe = field;
    fell.fill(0);
    let steps = 0;
    if (idle) {
      // only the marks are left: they dry
      sim.advance(dt, false, null, probe, sink);
    } else {
      source(world.red, face, dt);
      // (what the stream can reach lies ahead of him)
      probe.locate(at[0] + at[3] * 0.7, at[2] + at[4] * 0.7);
      crowd(inRoom, x, z);
      steps = sim.advance(dt, on && may, world.red.visible ? at : null, probe, sink);
    }
    marks.update(dt, probe, sim.spawn);
    const size = world.renderer.getDrawingBufferSize(pixels);
    view.draw(sim, marks, scene, camera, size.y, sim.attached >= 0 ? nozzle : null);
    shown = true;
    // the sound follows what is landing, a little behind
    if (dt > 0) {
      const all = fell[SOFT] + fell[HARD] + fell[WALL] + fell[WATER] + fell[BODY],
        rate = all / dt / 120, // of the full jet
        k = 1 - Math.exp(-dt * 9),
        ease = (now, want) => now + (want - now) * k;
      audio.level = ease(audio.level, Math.min(1, rate));
      if (all > 0) {
        audio.soft = ease(audio.soft, (fell[SOFT] + 0.5 * fell[BODY]) / all);
        audio.hard = ease(audio.hard, (fell[HARD] + fell[WALL] + 0.5 * fell[BODY]) / all);
        audio.water = ease(audio.water, fell[WATER] / all);
      }
    }
    stats.live = sim.live;
    stats.marks = marks.count;
    stats.steps = steps;
  }
  return {
    sim,
    marks,
    view,
    stats,
    /** What it sounds like now: { level 0..1, soft, hard, water: shares of what it lands on }. */
    audio,
    frame,
    /** True while the jet is leaving him: the pose and the pace follow it. */
    get flowing() {
      return sim.flowing;
    },
    get pressure() {
      return sim.pressure;
    },
    /**
     * Gives the actor who makes it his stance, before he is animated: it comes on with the
     * jet, goes with it, and ends in a little shake. `may`: he is his own to pose just now.
     */
    pose(actor, dt, may) {
      const going = may && sim.flowing,
        k = 1 - Math.exp(-Math.max(0, dt) * (going ? 11 : 5));
      if (!may) stance = shiver = 0;
      else {
        if (wasGoing && !going) shiver = 0.55; // seconds of it left
        stance += ((going ? 1 : 0) - stance) * k;
        shiver = Math.max(0, shiver - Math.max(0, dt));
      }
      wasGoing = going;
      const data = actor.userData;
      data.relief = stance < 0.002 ? 0 : stance;
      data.shake = shiver > 0 ? Math.sin((Math.PI * shiver) / 0.55) : 0;
    },
    /** The mood to play for someone: a flinch just after the stream first lands on them. */
    mood(target, otherwise) {
      const state = wet.get(target);
      return state && clock - state.from < FLINCH ? 'hit' : otherwise;
    },
    /**
     * True when a follower at fx, fz stands where the stream goes (ahead of x, z along `face`),
     * so that it knows to come round behind.
     */
    inWay(fx, fz, x, z, face) {
      if (sim.pressure <= 0.02) return false;
      const dx = fx - x,
        dz = fz - z,
        ahead = dx * Math.sin(face) + dz * Math.cos(face),
        aside = dx * Math.cos(face) - dz * Math.sin(face);
      return ahead > -0.15 && ahead < 2.4 && Math.abs(aside) < 0.7;
    },
    /** A fight or a change of place: nothing is left in the air. The marks stay and dry. */
    cut() {
      sim.clear();
      lastX = NaN;
    },
    /** A new place: nothing is left at all. */
    clear() {
      sim.clear();
      marks.clear();
      view.hide();
      shown = false;
      audio.level = 0;
      lastX = NaN;
    },
    dispose() {
      view.dispose();
    },
  };
}
export { ROOM_FLOOR };
