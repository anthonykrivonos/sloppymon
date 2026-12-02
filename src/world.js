import * as T from 'three';
import { makeCreature, makePerson, animateActor, gaitFor } from './art/actors.js';
import { createLandscape } from './landscape.js';
import { sites, querySite, makeRelic } from './expeditions.js';
import { createSets, walkableGround, made } from './setpieces.js';
import { actorContact } from './field-contact.js';
import { Finish } from './finish.js';
import { createFieldAir } from './field-air.js';
import { createPacer } from './pacing.js';
import { clearView } from './camera.js';
import { sightFocus } from './dissolve.js';
import { roomFree } from './roomwalk.js';
import { fitCreature } from './scale.js';
import { setupPicture, createDaylight, lightRoom } from './render/light.js';
import { setSurfaceQuality, warmSurfaces } from './render/surfaces.js';
import { BattleView, shadow } from './encounter-scene.js';
import { spots, lens, chooseStage } from './stage.js';
import { interiorFor } from './interiors.js';
import {
  people,
  routes,
  shore,
  insideBuilding,
  rand32,
  clamp,
  height,
  inTown,
  pathInfo,
  roadDistance,
} from './atlas.js';
import { BIOMES } from './core/game.js';
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = T.MathUtils.lerp;
// Leave headroom for effects and transparent objects drawn after the fur and feather layers.
const fieldCoatBudget = { triangles: 880000, calls: 308 },
  battleCoatBudget = { triangles: 1180000, calls: 188 };
function dirLerp(a, b, t) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
}
function distantBirds(scene) {
  const n = 18,
    g = new T.BufferGeometry(),
    p = new Float32Array(n * 18);
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  const birds = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#697e7d', side: T.DoubleSide }));
  birds.frustumCulled = false;
  scene.add(birds);
  return (x, z, t, reduced) => {
    birds.visible = !reduced && Math.hypot(x + 19, z - 86) < 83;
    if (!birds.visible) return;
    for (let i = 0; i < n; i++) {
      const a = t * 0.08 + i * 0.23,
        px = -19 + 40 * Math.sin(a) + Math.cos(i * 2.3) * 8,
        pz = 86 + 22 * Math.cos(a * 0.95) + Math.sin(i * 3.51) * 12,
        y = 18 + Math.sin(t * 0.26 + i) * 1.15 + (i % 3) * 0.8,
        st = Math.sin(t * 5 + i * 6.5) * 0.19,
        dx = Math.cos(a) * 0.36,
        dz = -Math.sin(a) * 0.36,
        k = i * 18;
      p.set(
        [
          px,
          y,
          pz,
          px - dz,
          y + st,
          pz + dx,
          px - dx * 0.37,
          y - 0.075,
          pz - dz * 0.37,
          px,
          y,
          pz,
          px + dz,
          y + st,
          pz - dx,
          px - dx * 0.37,
          y - 0.075,
          pz - dz * 0.37,
        ],
        k,
      );
    }
    g.attributes.position.needsUpdate = true;
  };
}
function wildlife() {
  const out = [],
    rs = rand32(216);
  let seq = 0;
  const add = (species, biome, x, z) =>
    out.push({
      key: 'wild' + seq++,
      species,
      biome,
      baseX: x,
      baseZ: z,
      x,
      z,
      phase: rs() * 6.28,
      hidden: 0,
    });
  add('Pidgey', 'route1', 2.85, 78.8);
  add('Rattata', 'route1', -0.3, 64.1);
  add('Mankey', 'route2', -7.5, 11.7);
  add('Caterpie', 'forest', 1.1, -12.6);
  add('Mankey', 'route2', -27, 36.4);
  for (const r of routes) {
    const field = BIOMES[r.biome];
    if (!field) continue;
    for (let j = 1; j < r.points.length; j++) {
      const a = r.points[j - 1],
        b = r.points[j],
        frac = 0.28 + rs() * 0.4,
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz),
        side = (rs() > 0.5 ? 1 : -1) * (2.9 + rs() * 3),
        x = a[0] + dx * frac - (dz / l) * side,
        z = a[1] + dz * frac + (dx / l) * side;
      if (inTown(x, z, 2, 19) || insideBuilding(x, z, 1)) continue;
      const pool = field.pool || [];
      const species = pool[Math.floor(rs() * pool.length)]?.[0] || 'Pidgey';
      if (shore(x, z) < 0 && !r.water && r.biome !== 'coast') continue;
      add(species, r.biome, x, z);
    }
  }
  return out;
}
export class World {
  constructor(canvas) {
    this.canvas = canvas;
    const narrow = matchMedia('(max-width:760px)').matches;
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: !narrow,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext(),
      dbg = gl.getExtension('WEBGL_debug_renderer_info'),
      gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    this.low = narrow || /swiftshader|llvmpipe|software/i.test(gpu);
    setSurfaceQuality({ low: this.low }); // before constructing any actors
    this.gpu = gpu;
    this.cap = this.low ? 1 : Math.min(devicePixelRatio || 1, 1.65);
    this.pacer = createPacer(this.cap);
    this.renderer.setPixelRatio(this.cap);
    setupPicture(this.renderer);
    warmSurfaces(this.renderer); // upload the procedural textures behind the loading screen
    this.finish = new Finish(this.renderer, !this.low);
    this.scene = new T.Scene();
    this.daylight = createDaylight(this.scene, this.low);
    this.fog = this.daylight.fog;
    this.sun = this.daylight.sun;
    this.cam = new T.PerspectiveCamera(50, 1, 0.12, 1000);
    this.land = createLandscape(this.scene, this.low);
    this.sets = createSets(this.scene, this.low);
    this.fieldAir = createFieldAir(this.scene, this.sets.airSources, this.low);
    this.birds = distantBirds(this.scene);
    this.red = makePerson('red');
    this.buddy = makeCreature('Ickatchu');
    const buddySize = fitCreature(this.buddy, 'Ickatchu');
    this.sh = shadow(0.62);
    this.psh = shadow(buddySize.radius * 1.5);
    this.scene.add(this.red, this.buddy, this.sh, this.psh);
    this.buddyPos = vec();
    this.buddyInit = false;
    this.yaw = 0;
    this.pitch = 0.34;
    // Close enough that a 0.4 m Ickatchu and the wild Sloppymon read at their canon sizes.
    this.distance = 5.6;
    this.aim = vec();
    this.cameraPoint = vec();
    this.cameraInit = false;
    this.time = 0;
    this.frames = 0;
    this.fps = 60;
    this.fpsTime = 0;
    this.fpsFrames = 0;
    this.mode = 'title';
    this.room = null;
    this.indoor = new T.Scene();
    this.indoor.userData.coatBudget = { triangles: 286000, calls: 112 };
    lightRoom(this.indoor, this.low);
    this.roomCache = new Map();
    this.relics = new Map();
    this.happyUntil = 0;
    this.battle = new BattleView(this.low);
    this.battle.scene.userData.coatBudget = battleCoatBudget;
    this.wild = wildlife();
    this.nearWild = [];
    this.npcs = people.map((p) => ({ ...p }));
    this.compass = 0;
    this.target = vec();
    this.timers = {};
    this.surfMesh = null;
    this.waterborne = false;
    this.marker = new T.Mesh(
      new T.OctahedronGeometry(0.06),
      new T.MeshBasicMaterial({ color: '#ffdf75', depthTest: true }),
    );
    this.marker.renderOrder = 10;
    this.scene.add(this.marker);
    this.marker.visible = false;
    this.frameMs = 16;
    this.resize();
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  rotate(dx, dy) {
    this.yaw -= dx * 0.0063;
    this.pitch = clamp(this.pitch + dy * 0.0047, 0.05, 1.06);
  }
  zoom(d) {
    this.distance = clamp(this.distance + d * 0.008, 2.6, 12.6);
  }
  resetCamera() {
    this.cameraInit = false;
    this.buddyInit = false;
    this.yaw = 0;
    this.pitch = 0.34;
  }
  /** Shows the room of building `b` on the given floor, or the outdoors for null. */
  roomSet(b, floor = 1) {
    this.fieldAir.clear();
    if (this.room) {
      this.indoor.remove(this.room.obj, this.room.patron, this.room.ps);
      for (const c of this.room.cast || []) this.indoor.remove(c.obj, c.shadow);
      this.room = null;
    }
    if (b) {
      const key = `${b.id}:${floor}`;
      if (!this.roomCache.has(key)) {
        const room = interiorFor(b, floor);
        // The person of the house stands on the floor that names a place for them.
        room.patron = makePerson(b.role);
        room.ps = shadow(0.64);
        room.patron.visible = room.ps.visible = !!room.npc;
        if (room.npc) {
          room.patron.position.set(room.npc.x, 0, room.npc.z);
          room.ps.position.set(room.npc.x, 0.084, room.npc.z);
        }
        // A room may have more company: other people, or Sloppymon at their canon size.
        for (const c of room.cast || []) {
          // Rooms hold up to eight others; they get the thinner models of the townspeople.
          c.obj = c.species
            ? makeCreature(c.species, { detail: 0.6 })
            : makePerson(c.role, { detail: 0.6 });
          const body = c.species ? fitCreature(c.obj, c.species) : null;
          if (body) c.reach = Math.max(0.45, body.radius + 0.2);
          c.obj.position.set(c.x, 0, c.z);
          c.obj.rotation.y = c.rot || 0;
          c.shadow = shadow(body ? clamp(body.radius * 1.5, 0.2, 1.9) : 0.64);
          c.shadow.position.set(c.x, 0.084, c.z);
        }
        this.roomCache.set(key, room);
      }
      this.room = this.roomCache.get(key);
      this.indoor.add(this.room.obj, this.room.patron, this.room.ps);
      for (const c of this.room.cast || []) this.indoor.add(c.obj, c.shadow);
    }
    const sc = b ? this.indoor : this.scene;
    sc.add(this.red, this.buddy, this.sh, this.psh, this.marker);
    this.resetCamera();
    return this.room;
  }
  canMove(x, z, surf) {
    if (this.room) return roomFree(this.room, x, z);
    return (
      walkableGround(x, z, surf) &&
      !this.sets.blocked(x, z) &&
      !this.npcs.some((n) => n.obj?.visible && Math.hypot(x - n.x, z - n.z) < (n.reach || 0.37))
    );
  }
  /** Chooses where an outdoor fight is staged. Red stays where he stands; the opponent appears
   * towards `toward` (a point, or straight ahead when there is none); and the stage is turned
   * until both Sloppymon and the other trainer stand on free ground and the camera sees them.
   * `trainer` is true when a trainer stands on the far side. */
  battleSpot(x, z, face, toward, trainer = false) {
    const afloat = shore(x, z) < -0.7,
      ground = (px, pz) => (shore(px, pz) < -0.7 ? 0.14 : actorContact(px, pz)),
      far = toward && Math.hypot(toward.x - x, toward.z - z) > 0.3,
      heading = far ? Math.atan2(toward.x - x, toward.z - z) : face,
      // Free ground: dry (unless the fight is on the water), clear of buildings, trees and rocks,
      // and not where a bystander or a shrine stands. The one who started the fight makes room.
      crowd = [...this.npcs, ...sites].filter((o) => o.id !== toward?.id),
      free = (px, pz) =>
        (afloat || shore(px, pz) > 0.3) &&
        !insideBuilding(px, pz, 0.7) &&
        !this.sets.blocked(px, pz, 0.5) &&
        !crowd.some((o) => Math.hypot(o.x - px, o.z - pz) < 1.5);
    const stage = chooseStage(
      x,
      z,
      heading,
      ({ at }) => {
        // The camera stands a little further back for large Sloppymon; judge it from there.
        const [cx, cz] = at([lens[0] * 1.15, lens[2] * 1.15]),
          cy = ground(cx, cz) + lens[1] * 1.15,
          solid = (tx, ty, tz) => this.sets.blocked(tx, tz, 0.3, ty),
          hill = (tx, ty, tz) => height(tx, tz) > ty - 0.18,
          // How much of the way from a point on the field to the camera is clear.
          seen = ([lx, lz], up, wall) => {
            const [px, pz] = at([lx, lz]),
              from = vec(px, ground(px, pz) + up, pz),
              reach = Math.hypot(cx - px, cz - pz);
            return (
              clearView(from, (cx - px) / reach, (cz - pz) / reach, reach, cy - from.y, wall) /
              reach
            );
          };
        // A camera inside a rock or behind a wall spoils the fight; a fighter on a flower bed
        // does not. So the view counts for most, then the ground under the fighters.
        return (
          4 * (!insideBuilding(cx, cz, 0.6) && !this.sets.blocked(cx, cz, 0.7, cy)) +
          3 * (seen([0.1, -0.2], 0.8, solid) > 0.92) +
          2 * (seen(spots.a, 0.4, solid) > 0.92) +
          2 * (seen(spots.b, 0.4, solid) > 0.92) +
          2 * (seen([0.1, -0.2], 0.8, hill) > 0.8) +
          2 * free(...at(spots.a)) +
          2 * free(...at(spots.b)) +
          (!trainer || free(...at(spots.trainer)))
        );
      },
      18,
    );
    const [bx, bz] = stage.at(spots.b);
    return {
      scene: this.scene,
      x: stage.x,
      y: ground(stage.x, stage.z),
      z: stage.z,
      yaw: stage.yaw,
      ground,
      redYaw: Math.atan2(bx - x, bz - z), // Red turns to face the opponent's Sloppymon
      rival: toward?.id, // whoever started the fight has stepped onto the field
    };
  }
  actor(group, kind, isPerson = false, detail = isPerson ? 0.6 : 0.55) {
    group.detail = detail;
    group.obj = isPerson ? makePerson(kind, { detail }) : makeCreature(kind, { detail });
    this.scene.add(group.obj);
    // Sloppymon stand at their Sloppydex height beside the 1.6 m trainers. One that stands in the
    // way, like the sleeping Snorlax, blocks as much ground as its body covers.
    const body = isPerson ? null : fitCreature(group.obj, kind);
    if (body) group.reach = Math.max(0.37, body.radius + 0.15);
    group.shadow = shadow(body ? clamp(body.radius * 1.5, 0.2, 1.9) : 0.6);
    this.scene.add(group.shadow);
  }
  fieldActor(group, kind, isPerson, distance, speaker) {
    // Give detail to the silhouettes a player can actually inspect. Reuse both instances so
    // glancing over one's shoulder doesn't rebuild meshes or reset a conversation.
    const near = isPerson ? 0.6 : 0.55,
      far = this.low ? 0.3 : 0.35;
    const detail = distance < (group.detail === near ? 13 : 10) ? near : far;
    if (!group.obj) return this.actor(group, kind, isPerson, detail);
    if (group.detail === detail || group.obj === speaker) return;
    group.levels ??= new Map();
    group.levels.set(group.detail, group.obj);
    this.scene.remove(group.obj);
    if (!group.levels.has(detail)) {
      const obj = isPerson ? makePerson(kind, { detail }) : makeCreature(kind, { detail });
      if (!isPerson) fitCreature(obj, kind);
      group.levels.set(detail, obj);
    }
    group.detail = detail;
    group.obj = group.levels.get(detail);
    this.scene.add(group.obj);
  }
  cheer() {
    this.happyUntil = this.time + 3.3;
  }
  relicsAt(x, z, game, field) {
    for (const s of sites) {
      let obj = this.relics.get(s.id);
      if (Math.hypot(s.x - x, s.z - z) > 48 || !querySite(game, field, s).visible) {
        if (obj) obj.visible = false;
        continue;
      }
      if (!obj) {
        obj = made(makeRelic(s.kind));
        obj.position.set(s.x, actorContact(s.x, s.z), s.z);
        obj.rotation.y = s.rot || 0;
        this.scene.add(obj);
        this.relics.set(s.id, obj);
      }
      obj.visible = true;
    }
  }
  wilds(x, z, t, flags, fight, speaker) {
    this.nearWild = [];
    // While a fight is on, wild Sloppymon keep off the field, and the trainer who is fighting
    // has stepped onto it.
    const field = fight ? this.battle.aim : null;
    for (const e of this.wild) {
      let d = Math.hypot(e.baseX - x, e.baseZ - z);
      if (d > 23 || e.hidden > t || (field && Math.hypot(e.x - field.x, e.z - field.z) < 9)) {
        if (e.obj) e.obj.visible = e.shadow.visible = false;
        continue;
      }
      let nx = e.baseX + 1.1 * Math.sin(t * 0.28 + e.phase),
        nz = e.baseZ + 0.73 * Math.sin(t * 0.38 + e.phase);
      const stopped = this.sets.blocked(nx, nz, 0.16),
        elapsed = t - e.sampleTime;
      if (stopped) {
        nx = e.x;
        nz = e.z;
      }
      const dx = nx - e.x,
        dz = nz - e.z;
      if (elapsed > 0 && elapsed < 0.25) e.speed = Math.hypot(dx, dz) / elapsed;
      else if (elapsed !== 0)
        e.speed = stopped
          ? 0
          : Math.hypot(0.308 * Math.cos(t * 0.28 + e.phase), 0.2774 * Math.cos(t * 0.38 + e.phase));
      e.sampleTime = t;
      e.x = nx;
      e.z = nz;
      this.fieldActor(e, e.species, false, d);
      e.obj.visible = e.shadow.visible = true;
      let h = actorContact(nx, nz);
      e.obj.position.set(nx, h, nz);
      e.obj.rotation.y = Math.atan2(
        0.31 * Math.cos(t * 0.28 + e.phase),
        0.277 * Math.cos(t * 0.38 + e.phase),
      );
      animateActor(e.obj, t + e.phase, gaitFor(e.obj, e.speed || 0), 'walk');
      e.shadow.position.set(nx, h + 0.035, nz);
      this.nearWild.push(e);
    }
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (d > 32 || (n.id === 'snorlax' && flags?.snorlax) || (fight && fight.rival === n.id)) {
        if (n.obj) n.obj.visible = n.shadow.visible = false;
        continue;
      }
      this.fieldActor(n, n.species || n.role, !n.species, d, speaker);
      n.obj.visible = n.shadow.visible = true;
      const h = actorContact(n.x, n.z);
      n.obj.position.set(n.x, h, n.z);
      n.obj.rotation.y = d < 3 ? Math.atan2(x - n.x, z - n.z) : n.rot;
      animateActor(n.obj, t + n.x * 0.35, 0, speaker === n.obj ? 'talk' : 'idle');
      n.shadow.position.set(n.x, h + 0.04, n.z);
    }
  }
  buddyAt(x, z, h, dt, move, face, inRoom, title, t) {
    const p = this.buddyPos;
    if (title) {
      p.set(-7.77, height(-7.77, 104.4), 104.4);
      this.buddy.rotation.y = -0.63;
      this.buddyInit = false;
    } else {
      let target = vec(
        x - Math.sin(face) * 0.86 + 0.52 * Math.cos(face),
        0,
        z - Math.cos(face) * 0.86 - 0.52 * Math.sin(face),
      );
      if (!this.buddyInit || Math.hypot(p.x - x, p.z - z) > 7) {
        p.copy(target);
        this.buddyInit = true;
      }
      const dist = Math.hypot(x - p.x, z - p.z),
        f = 1 - Math.exp(-dt * (dist > 2.6 ? 6.5 : 3.6));
      if (dist > 1.15 || move > 0.2) {
        const dx = target.x - p.x,
          dz = target.z - p.z;
        if (Math.abs(dx) + Math.abs(dz) > 0.1)
          this.buddy.rotation.y = dirLerp(
            this.buddy.rotation.y,
            Math.atan2(dx, dz),
            Math.min(1, dt * 7.5),
          );
        p.x += dx * f;
        p.z += dz * f;
      } else if (!move)
        this.buddy.rotation.y = dirLerp(
          this.buddy.rotation.y,
          Math.atan2(x - p.x, z - p.z),
          Math.min(1, dt * 1.2),
        );
      p.y = inRoom ? 0.06 : actorContact(p.x, p.z);
    }
    // Ickatchu's pace follows how fast it really moves to keep up.
    const was = this.buddy.position,
      pace = title || dt <= 0 ? 0 : Math.hypot(p.x - was.x, p.z - was.z) / dt;
    this.buddyPace =
      (this.buddyPace || 0) + (Math.min(pace, 12) - (this.buddyPace || 0)) * Math.min(1, dt * 9);
    this.buddy.position.copy(p);
    this.psh.position.set(p.x, p.y + 0.038, p.z);
    animateActor(
      this.buddy,
      t + 0.45,
      this.buddyPace > 0.25 ? gaitFor(this.buddy, this.buddyPace) : 0,
      t < this.happyUntil ? 'happy' : 'idle',
    );
  }
  render(data, dt, rawDt) {
    this.frames++;
    this.frameMs = rawDt * 1000;
    this.time += dt;
    const t = this.time,
      {
        state,
        title,
        local,
        move = 0,
        face = Math.PI,
        reduced,
        photo,
        marker,
        daySeconds = 0,
      } = data;
    const inRoom = !!this.room;
    let x = local.x,
      z = local.z;
    // A fight indoors is drawn in its own hall. A fight outdoors is staged in this scene, where
    // the player stands, so everything below keeps running and only the camera changes.
    const fight = this.battle.active && this.battle.field;
    this.scene.userData.coatBudget = fight ? battleCoatBudget : fieldCoatBudget;
    if (this.battle.active && !fight) {
      const c = this.battle.update(t, dt, this.cam.aspect, reduced);
      this.finish.render(
        this.battle.scene,
        c,
        { at: this.battle.a, through: this.battle.b, mode: 'battle', still: reduced },
        daySeconds,
      );
      this.tickPerf(rawDt);
      return;
    }
    if (title) {
      x = -8.65;
      z = 103.3;
    }
    let h = inRoom ? 0.065 : actorContact(x, z);
    this.red.position.set(x, h, z);
    this.red.rotation.y = title ? -0.72 : fight ? fight.redYaw : face;
    this.sh.position.set(x, h + 0.04, z);
    // Red's stride matches the ground he covers, so his feet stay planted at any pace.
    const stride = fight || title ? 0 : gaitFor(this.red, data.speed || 0);
    if (!fight) animateActor(this.red, t, stride, 'idle');
    this.buddyAt(x, z, h, dt, fight ? 0 : move, face, inRoom, title, t);
    // Ickatchu walks behind Red, except while it is the one out on the field fighting.
    const fighting =
      fight && state.battle && state.party[state.battle.active]?.species === 'Ickatchu';
    this.buddy.visible = this.psh.visible =
      (title || state.party.some((p) => p.species === 'Ickatchu' && p.hp > 0)) && !fighting;
    const board =
      (!title && !inRoom && shore(x, z) < -0.7 && pathInfo(x, z).d > 2.12) ||
      (!title && !inRoom && shore(x, z) < -0.7 && pathInfo(x, z).route?.water);
    this.waterborne = !!board;
    if (board) {
      if (!this.surfMesh) {
        this.surfMesh = new T.Mesh(
          new T.SphereGeometry(1, 24, 10),
          new T.MeshStandardMaterial({ color: '#72a9ad', roughness: 0.47 }),
        );
        this.scene.add(this.surfMesh);
      }
      this.surfMesh.visible = true;
      this.surfMesh.position.set(x, 0.19 + 0.035 * Math.sin(t * 1.9), z);
      this.surfMesh.scale.set(0.67, 0.19, 1.21);
      this.surfMesh.rotation.y = face;
      this.red.position.y = 0.34;
      this.buddy.position.set(x - Math.sin(face) * 0.69, 0.34, z - Math.cos(face) * 0.69);
    } else if (this.surfMesh) this.surfMesh.visible = false;
    // The written prompt is enough for objects underfoot. Never hang a bright cursor across
    // Red's face when a pier, sign or quest item is closer to the camera than the trainer.
    if (marker && !title && Math.hypot(marker.x-x, marker.z-z)>1.85) {
      this.marker.visible = true;
      this.marker.position.set(
        marker.x,
        (inRoom ? 0.05 : actorContact(marker.x, marker.z)) +
          (marker.h || 2.18) +
          (reduced ? 0 : Math.sin(t * 3) * 0.045),
        marker.z,
      );
      this.marker.rotation.y = reduced ? 0 : t * 1.75;
    } else this.marker.visible = false;
    const fit = 1 - Math.exp(-dt * 8),
      target = this.target,
      desired = vec();
    let solid = Infinity; // how far behind the player the nearest wall is, outdoors
    if (fight) {
      const c = this.battle.update(t, dt, this.cam.aspect, reduced, this.red);
      desired.copy(c.position);
      target.copy(this.battle.aim);
      this.cam.fov = c.fov;
    } else if (title) {
      const phase = reduced ? 0 : Math.sin(t * 0.062),
        aspect = this.cam.aspect,
        portrait = aspect < 0.89;
      desired.set(
        -12.4 + phase * 0.43,
        height(-12, 108) + 2.08 + (portrait ? 0.8 : 0),
        108.4 + phase * 0.21 + (portrait ? 2.15 : 0),
      );
      target.set(portrait ? -7.5 : -6.5, h + (portrait ? 1.02 : 1.33), portrait ? 100 : 94.7);
      this.cam.fov = portrait ? 57 : 51;
    } else if (inRoom) {
      const back = photo ? this.distance : 6.55,
        ang = photo ? this.yaw : 0;
      desired.set(
        x * 0.55 + Math.sin(ang) * back,
        photo ? 3.5 + this.pitch * 2 : 3.65,
        z * 0.46 + Math.cos(ang) * back,
      );
      target.set(x * 0.69, 1.0, z * 0.64 - 1.2);
      this.cam.fov = 49;
      animateActor(
        this.room.patron,
        t + 0.8,
        0,
        !reduced && data.speaker === this.room.patron ? 'talk' : 'idle',
      );
      for (const c of this.room.cast || [])
        animateActor(c.obj, t + c.x, 0, !reduced && data.speaker === c.obj ? 'talk' : 'idle');
    } else {
      const dist = this.distance * (this.cam.aspect < 0.8 ? 1.16 : 1),
        yaw = this.yaw,
        pitch = this.pitch;
      const desiredAim = vec(x, h + 1.22, z);
      if (!this.cameraInit) this.aim.copy(desiredAim);
      else this.aim.lerp(desiredAim, fit);
      target.copy(this.aim);
      let horiz = Math.cos(pitch) * dist,
        v = Math.sin(pitch) * dist + 0.32;
      const sx = Math.sin(yaw),
        sz = Math.cos(yaw),
        // A building, tree or rock stops the camera short of itself, however close that is.
        wall = clearView(target, sx, sz, horiz, v, (tx, ty, tz) =>
          this.sets.blocked(tx, tz, 0.18, ty),
        ),
        // A hill behind the player only draws the camera part of the way in; it then rides
        // above the slope (see the height floor below) and looks down at the player.
        hill = clearView(target, sx, sz, horiz, v, (tx, ty, tz) => height(tx, tz) > ty - 0.18),
        free = Math.min(wall, Math.max(0.22 * horiz, hill));
      solid = wall;
      v *= free / horiz;
      horiz = free;
      desired.set(target.x + sx * horiz, target.y + v, target.z + sz * horiz);
      desired.y = Math.max(desired.y, height(desired.x, desired.z) + 0.47);
      this.cam.fov = photo ? 44 : 51;
    }
    const reach = (p) => Math.hypot(p.x - target.x, p.z - target.z);
    // Ease around, outward and over hills. But when the camera would be on the far side of a
    // wall, bring it in at once: easing there would drag the view through the wall.
    if (
      !this.cameraInit ||
      title !== this.wasTitle ||
      (fight && reduced) ||
      solid < reach(this.cameraPoint) - 0.3
    ) {
      this.cameraPoint.copy(desired);
      this.cameraInit = true;
    } else this.cameraPoint.lerp(desired, 1 - Math.exp(-dt * (title ? 2.4 : 11)));
    this.wasTitle = title;
    // With a wall at the player's back the camera is at their shoulder; show the view, not a head.
    this.red.visible = this.sh.visible =
      title || inRoom || !!fight || reach(this.cameraPoint) > 1.05;
    this.cam.position.copy(this.cameraPoint);
    this.cam.lookAt(target);
    this.cam.updateProjectionMatrix();
    // Soft scenery between the camera and the player melts away (not in photo mode, where the
    // picture is the player's to frame).
    if (inRoom || title || photo) sightFocus.value.set(0, 0, 0);
    else {
      this.cam.updateMatrixWorld();
      // In a fight the view is kept clear to the middle of the field, not to the player.
      if (fight) sightFocus.value.copy(this.battle.aim);
      else sightFocus.value.set(x, h + 1, z);
      sightFocus.value.applyMatrix4(this.cam.matrixWorldInverse);
    }
    if (!inRoom) {
      const { day, dusk } = this.daylight.update(title ? 0 : daySeconds, x, h, z);
      this.land.update(
        x,
        z,
        t * (reduced ? 0.18 : 1),
        this.cam,
        this.sun,
        day,
        dusk,
        this.fog.color,
        reduced,
      );
      this.sets.update(x, z, t, reduced, 1 - day);
      this.wilds(x, z, t, state.flags, fight, !reduced && data.speaker);
      this.relicsAt(x, z, state, data.field);
      this.fieldAir.update(x, z, dt, {
        still: reduced,
        day,
        water: board,
        heading: face,
        moving: !title && !photo && !fight && data.speed > 0,
        camera: this.cam,
      });
      this.birds(x, z, t, reduced);
    }
    const focus = fight
      ? { at: this.battle.a, through: this.battle.b, mode: 'battle', still: reduced }
      : !title && photo
        ? { at: this.red, mode: 'photo', still: reduced }
        : !title && data.speaker
          ? { at: this.red, through: data.speaker, mode: 'talk', still: reduced }
          : null;
    this.finish.render(inRoom ? this.indoor : this.scene, this.cam, focus, daySeconds);
    this.tickPerf(rawDt);
  }
  tickPerf(dt) {
    this.fpsTime += dt;
    this.fpsFrames++;
    if (this.fpsTime < 1.3) return;
    this.fps = this.fpsFrames / this.fpsTime;
    if (this.frames > 35) {
      const scale = this.pacer.sample(this.fps);
      if (scale !== null) {
        this.cap = scale;
        this.renderer.setPixelRatio(scale);
        this.resize();
      }
    }
    this.fpsTime = 0;
    this.fpsFrames = 0;
  }
}
