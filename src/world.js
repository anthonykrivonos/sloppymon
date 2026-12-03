import * as T from 'three';
import { makeCreature, makePerson, animateActor, gaitFor } from './art/actors.js';
import { fieldCard,roomHost,roomGuest,storyCard } from './cast/identity.js';
import { performer } from './cast/performer.js';
import { createLandscape } from './landscape.js';
import { sites, querySite, makeRelic } from './expeditions.js';
import { createSets, walkableGround, made } from './setpieces.js';
import { actorContact, groundContact, partnerMark, footingSlope } from './field-contact.js';
import { Finish } from './finish.js';
import { createFieldAir } from './field-air.js';
import { wildIndividual, wildRoll, advanceWildlife, settleWildHomes } from './wild-behavior.js';
import { wildBrush } from './render/wild-brush.js';
import { createAuras } from './render/aura.js';
import { createStream } from './stream/index.js';
import { auraTier, partyTop } from './core/aura.js';
import { fieldLevel } from './core/battle.js';
import { sleeperLevel } from './core/lavender-sites.js';
import { createPacer } from './pacing.js';
import { clearView, followClearance } from './camera.js';
import { createFollowArm } from './follow-arm.js';
import { createFollowYaw } from './follow-yaw.js';
import { sightFocus } from './dissolve.js';
import { roomFree } from './roomwalk.js';
import { spinnerView } from './spinners/view.js';
import { frameTower } from './tower-view.js';
import { creatureSize, fieldRadius, fieldCeiling, fitCreature, soleSamples } from './scale.js';
import { encounterLayout, shotCorners, duelShot, coachRadius } from './duel-frame.js';
import { setupPicture, createDaylight, lightRoom } from './render/light.js';
import { setSurfaceQuality, warmSurfaces } from './render/surfaces.js';
import { BattleView, shadow } from './encounter-scene.js';
import { chooseStage } from './stage.js';
import { interiorFor } from './interiors.js';
import { hidePalletPerson, palletPending } from './story/pallet.js';
import { dressLab } from './story/pallet-lab.js';
import {
  people,
  deckHeight,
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
  mix = T.MathUtils.lerp,
  sidePoint = vec();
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
  return (x, z, t) => {
    birds.visible = Math.hypot(x + 19, z - 86) < 83;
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
// A 5 m rock snake needs ground for the entire coil AND clearance beneath an arch.
// Check actual terrain/deck planes, not just the centre where the renderer puts its root.
export function wildFooting(sets, npcs, e, x, z) {
  const pad = e.pad + 0.045;
  if (
    inTown(x, z, 6) ||
    sets.blocked(x, z, pad) ||
    (e.aquatic ? shore(x, z) >= -0.75 : !walkableGround(x, z, false)) ||
    npcs.some((n) => Math.hypot(n.x - x, n.z - z) < e.pad + (n.reach || 0.37))
  )
    return false;
  if (e.cap < 1.55 && e.pad < 0.8) return true;
  const y = actorContact(x, z),
    [gx, gz] = footingSlope(x, z, e.pad);
  if (!e.aquatic && Math.hypot(gx, gz) > 0.36) return false;
  for (let h = 0.45; h < e.cap + 0.36; h += 0.65)
    if (sets.blocked(x, z, pad + Math.min(0.65, h * 0.18), y + h)) return false;
  for (let i = 0; i < 8; i++) {
    const xx = x + e.pad * Math.sin((i * Math.PI) / 4),
      zz = z + e.pad * Math.cos((i * Math.PI) / 4);
    if (
      !e.aquatic &&
      (Math.abs(actorContact(xx, zz) - y - gx * (xx - x) - gz * (zz - z)) > 0.072 ||
        !walkableGround(xx, zz, false))
    )
      return false;
    if (sets.blocked(xx, zz, 0.08, y + e.cap * 0.65) || sets.blocked(xx, zz, 0.08, y + e.cap))
      return false;
  }
  return true;
}
const standUp = new T.Vector3(0, 1, 0),
  standYaw = new T.Quaternion(),
  standPoint = new T.Vector3();
export function settleBroadStance(e, x, z) {
  const q = e.obj.quaternion;
  if (
    e.support &&
    Math.abs(e.support.x - x) + Math.abs(e.support.z - z) < 0.025 &&
    Math.abs(e.support.a - e.heading) < 0.025
  ) {
    q.copy(e.support.q);
    return e.support.y;
  }
  const [gx, gz] = footingSlope(x, z, e.pad);
  q.setFromUnitVectors(standUp, standPoint.set(-gx, 1, -gz).normalize()).multiply(
    standYaw.setFromAxisAngle(standUp, e.heading),
  );
  let y = -Infinity;
  for (const pt of soleSamples(e.species)) {
    const p = standPoint.copy(pt).applyQuaternion(q);
    y = Math.max(y, actorContact(x + p.x, z + p.z) - p.y);
  }
  if (!Number.isFinite(y)) y = actorContact(x, z);
  e.support = { x, z, a: e.heading, q: q.clone(), y };
  return y;
}
export function trailResidents() {
  const out = [],
    rs = rand32(216);
  let seq = 0;
  const add = (species, biome, x, z, temperament) =>
    out.push({
      key: 'wild' + seq++,
      ...wildIndividual(species, biome, x, z, rs() * 6.28, temperament),
      aquatic: shore(x, z) < -0.75,
      pad: fieldRadius(species),
      cap: fieldCeiling(species),
    });
  // These trail residents teach the difference. The others draw an individual disposition.
  add('Pidgey', 'route1', 2.85, 78.8, 'Curious');
  add('Rattata', 'route1', -0.3, 64.1, 'Bold');
  add('Mankey', 'route2', -7.5, 11.7, 'Bold');
  add('Caterpie', 'forest', 1.1, -12.6, 'Timid');
  add('Mankey', 'route2', -27, 36.4, 'Calm');
  for (const r of routes) {
    const field = BIOMES[r.habitat];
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
      add(species, r.habitat, x, z);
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
    const cameraWall = (x, y, z, pad = 0.18) => this.sets.blocked(x, z, pad, y);
    this.followArm = createFollowArm(cameraWall, actorContact);
    this.followClearance = followClearance(cameraWall, { height });
    this.followYaw = createFollowYaw();
    // A pointer resting on the view is a pan in progress, also while it is not moving.
    const pans = new Set();
    this.panning = () => pans.size > 0;
    canvas.addEventListener('pointerdown', (e) => pans.add(e.pointerId));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      canvas.addEventListener(type, (e) => pans.delete(e.pointerId));
    addEventListener('blur', () => pans.clear());
    this.fieldAir = createFieldAir(this.scene, this.sets.airSources, this.low);
    this.birds = distantBirds(this.scene);
    this.red = performer(storyCard('red')); // identity only; unmodified player model
    this.buddy = makeCreature('Pikachu');
    const buddySize = fitCreature(this.buddy, 'Pikachu');
    this.sh = shadow(0.62);
    this.psh = shadow(buddySize.radius * 1.5);
    this.scene.add(this.red, this.buddy, this.sh, this.psh);
    this.buddyPos = vec();
    this.buddyInit = false;
    this.yaw = 0;
    this.pitch = 0.34;
    // Close enough that a 0.4 m Pikachu and the wild SloppyMon read at their canon sizes.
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
    // Reserve the room's real furniture/actor shadow submissions and the finish passes.
    // Only extra fibre shells yield this space; never change a cast member's visible body.
    this.indoor.userData.coatBudget = { triangles: 230000, calls: 106 };
    lightRoom(this.indoor, this.low);
    this.roomCache = new Map();
    this.relics = new Map();
    this.happyUntil = 0;
    this.battle = new BattleView(this.low);
    this.battle.scene.userData.coatBudget = battleCoatBudget;
    this.npcs = people.map(p => p.species?{...p}:{...p,cast:fieldCard(p)});
    this.wildTime = 0;
    this.brush = wildBrush();
    this.wildFree = (e, x, z) => wildFooting(this.sets, this.npcs, e, x, z);
    this.wild = settleWildHomes(trailResidents(), this.wildFree);
    this.nearWild = [];
    this.auras = createAuras(this.low);
    this.stream = createStream(this); // the joke on P: cosmetic, see src/stream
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
    this.viewHeight = h; // CSS pixels; independent of dynamic render resolution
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
    this.stream?.clear(); // (a World made in part, for a check, has none)
    this.brush.clear();
    if (this.room) {
      this.indoor.remove(this.room.obj, this.room.patron, this.room.ps);
      if (this.room.palletBall) this.indoor.remove(this.room.palletBall);
      for (const c of this.room.cast || []) this.indoor.remove(c.obj, c.shadow);
      this.room = null;
    }
    if (b) {
      const key = `${b.id}:${floor}`;
      if (!this.roomCache.has(key)) {
        const room = interiorFor(b, floor);
        // Cull rigid layers separately for the eye and for the lamp. Keep the root ticking
        // and respect the authored bounds policy of camera-facing flames and animated veils.
        for (const layer of room.obj.children)
          if (
            layer.isMesh &&
            /^room:(matte|gloss|glass)(:|$)/.test(layer.name) &&
            !layer.geometry.attributes.plumeUV
          )
            layer.frustumCulled = true;
        // The person of the house stands on the floor that names a place for them.
        room.patron = room.npc ? performer(roomHost(b)) : makePerson(b.role);
        room.ps = shadow(0.64);
        room.patron.visible = room.ps.visible = !!room.npc;
        if (room.npc) {
          room.patron.position.set(room.npc.x, 0, room.npc.z);
          room.ps.position.set(room.npc.x, 0.084, room.npc.z);
        }
        // A room may have more company: other people, or SloppyMon at their canon size.
        const storyFloor = floor; // not the model's physical support plane
        for (const c of room.cast || []) {
          // Rooms hold up to eight others; they get the thinner models of the townspeople.
          c.obj = c.species
            ? makeCreature(c.species, { detail: 0.6 })
            : performer(roomGuest(b, storyFloor, c), { detail: 0.6, ensemble: c.castOnly === true });
          const body = c.species ? fitCreature(c.obj, c.species) : null;
          if (body) c.reach = Math.max(0.45, body.radius + 0.2);
          // Room-local support: fish tub, staff platform, or the default tile surface.
          const floor = c.supportY ?? c.standY ?? (body ? 0.04 : 0);
          c.obj.position.set(c.x, floor, c.z);
          c.obj.rotation.y = c.rot || 0;
          c.shadow = shadow(body ? clamp(body.radius * 1.5, 0.2, 1.9) : 0.64);
          c.shadow.position.set(c.x, c.supportY ?? ((c.standY || 0) + 0.084), c.z);
        }
        this.roomCache.set(key, room);
      }
      const cached = this.roomCache.get(key);
      // The same live cast drives rendering, prompts and collision. Preserve the prototype
      // so an escaped encounter still waits, without leaving a retired actor or shadow.
      this.room = b.present ? { ...cached, cast: cached.cast.filter(b.present) } : cached;
      if (b.id === 'oak-lab') this.room = dressLab(this.room, this.palletFlags);
      this.indoor.add(this.room.obj, this.room.patron, this.room.ps);
      if (this.room.palletBall) this.indoor.add(this.room.palletBall);
      for (const c of this.room.cast || []) this.indoor.add(c.obj, c.shadow);
      if (b.roomView) this.room = b.roomView(this.room, floor); // same state for the visible drop and its prompt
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
      // (somebody walking back to their post is walked past: src/spot.js)
      !this.npcs.some((n) => n.obj?.visible && !n.passing && Math.hypot(x - n.x, z - n.z) < (n.reach || 0.37)) &&
      !this.nearWild.some((e) => {
        const d = Math.hypot(x - e.x, z - e.z);
        // If a save opens on an animal, walking *out* of contact is always legal.
        return (
          e.obj.visible &&
          d < e.pad + 0.22 &&
          d < Math.hypot(this.red.position.x - e.x, this.red.position.z - e.z)
        );
      })
    );
  }
  /** Chooses where an outdoor fight is staged. Red stays where he stands; the opponent appears
   * towards `toward` (a point, or straight ahead when there is none); and the stage is turned
   * until both SloppyMon and the other trainer stand on free ground and the camera sees them.
   * Test the real pads and lens. If the site cannot fit, return null: cut to the biome's
   * clear battle set, never push a giant into a wall or move the player/save. */
  battleSpot(x, z, face, toward, state) {
    // A grounded combatant cannot stand on the open sea. Stage the battle on the
    // shore cutaway, unless Red and both throws really have land/planks underneath.
    if (shore(x, z) < -0.7 && deckHeight(x, z) === null) return null;
    const ground = actorContact,
      far = toward && Math.hypot(toward.x - x, toward.z - z) > 0.3,
      heading = far ? Math.atan2(toward.x - x, toward.z - z) : face,
      // Free ground: dry (unless the fight is on the water), clear of buildings, trees and rocks,
      // and not where a bystander or a shrine stands. The one who started the fight makes room.
      crowd = [
        ...this.npcs,
        ...sites,
        ...(this.sets.signs || []).map((p) => ({ ...p, kind: 'sign' })),
      ]
        .filter((o) => (!toward?.id || o.id !== toward.id) && Math.hypot(x - o.x, z - o.z) < 28)
        .map((o) => ({
          ...o,
          pad: o.kind === 'sign' ? 0.95 : o.reach || (o.species ? fieldRadius(o.species) : 0.45),
          floor: ground(o.x, o.z),
        })),
      layout = encounterLayout(state),
      options = (mons) => [...new Set(mons.map((m) => m.species))].map(creatureSize),
      ours = options(state.party),
      theirs = options([state.battle.enemy, ...(state.battle.remaining || [])]),
      free = (px, pz, r, h) => {
        const floor = ground(px, pz);
        if (
          insideBuilding(px, pz, r) ||
          this.sets.blocked(px, pz, r) ||
          this.sets.blocked(px, pz, r, floor + h * 0.65) ||
          this.sets.blocked(px, pz, r, floor + h) ||
          crowd.some((o) => Math.hypot(o.x - px, o.z - pz) < r + o.pad)
        )
          return false;
        for (let i = 0; i < 8; i++) {
          const xx = px + r * Math.sin((i * Math.PI) / 4),
            zz = pz + r * Math.cos((i * Math.PI) / 4);
          if (
            (shore(xx, zz) < 0.15 && deckHeight(xx, zz) === null) ||
            Math.abs(ground(xx, zz) - floor) > Math.min(0.105, 0.026 + 0.065 * h)
          )
            return false;
        }
        return true;
      };
    const judge = ({ at }) => {
      const lift = {},
        originGround = ground(...at([0, 0]));
      for (const id of ['a', 'b']) {
        const [px, pz] = at(layout[id]),
          body = layout.reserve[id];
        if (!free(px, pz, body.radius + 0.08, body.height)) return -1;
        // Sample the inward step reserved for a strike too.
        const other = layout[id === 'a' ? 'b' : 'a'],
          k = Math.min(0.25, (0.4 * body.height) / layout.apart),
          step = layout[id].map((p, i) => p + (other[i] - p) * k);
        if (!free(...at(step), body.radius + 0.03, body.height)) return -1;
        lift[id] = ground(px, pz) - originGround;
      }
      if (state.battle.trainer && !free(...at(layout.trainer), 0.4, 1.8)) return -1;
      // The active and reserve cameras all need safe sightlines, including a rotation
      // between a phone's portrait and landscape while a turn is in progress.
      for (const A of ours)
        for (const B of theirs)
          for (const aspect of new Set([this.cam.aspect, 390 / 844, 844 / 390])) {
            const shot = duelShot(shotCorners(layout, A, B, lift), aspect),
              [cx, cz] = at([shot.eye.x, shot.eye.z]),
              cy = originGround + shot.eye.y,
              solid = (tx, ty, tz) =>
                this.sets.blocked(tx, tz, 0.16, ty) ||
                crowd.some(
                  (o) => ty < o.floor + 2.25 && Math.hypot(tx - o.x, tz - o.z) < o.pad + 0.08,
                ),
              // A Diglett's face can be only 10 cm above ground. Use the rendered triangle
              // and centimetre clearance, not the shoulder camera's 18 cm hill padding.
              hill = (tx, ty, tz) => ground(tx, tz) > ty - 0.012,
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
            if (insideBuilding(cx, cz, 0.2) || solid(cx, cy, cz) || cy < ground(cx, cz) + 0.24)
              return -1;
            for (const [i, id] of ['a', 'b'].entries())
              if (
                seen(layout[id], [A, B][i].focus[1], solid) < 0.93 ||
                seen(layout[id], [A, B][i].focus[1], hill) < 0.88
              )
                return -1;
          }
      return 1;
    };
    const nominalRed = layout.red;
    let stage;
    // On a narrow trail try a neighbouring patch before cutting away. Red remains fixed
    // in world coordinates; only the proposed rectangle relative to Red is changed.
    for (const [dx, dz] of [
      [0, 0],
      [-0.9, 0],
      [0, -1],
      [0.8, -0.7],
      [-1.65, -0.7],
      [0, 1],
      [1.4, 0.6],
    ]) {
      layout.red = [nominalRed[0] + dx, nominalRed[1] + dz];
      if (
        ['a', 'b'].some(
          (id) =>
            Math.hypot(layout.red[0] - layout[id][0], layout.red[1] - layout[id][1]) <
            coachRadius(layout.reserve[id]) - 0.001,
        )
      )
        continue;
      stage = chooseStage(x, z, heading, judge, 1, layout);
      if (stage.score === 1) break;
    }
    if (stage?.score !== 1) return null;
    const [bx, bz] = stage.at(layout.b);
    return {
      scene: this.scene,
      layout,
      x: stage.x,
      y: ground(stage.x, stage.z),
      z: stage.z,
      yaw: stage.yaw,
      ground,
      // The Rocket pair has two real people. Check the second mark before bringing
      // the field's James onto it; unlike an actor's silhouette a prop is not passable.
      mateFree: (x,z)=>walkableGround(x,z,false) && !insideBuilding(x,z,.36) && !this.sets.blocked(x,z,.36) && !this.npcs.some(n=>n.cast?.id!=='person:james'&&n.cast?.id!=='person:jessie'&&Math.hypot(n.x-x,n.z-z)<.74),
      redYaw: Math.atan2(bx - x, bz - z), // Red turns to face the opponent's SloppyMon
      rival: toward?.id, // whoever started the fight has stepped onto the field
    };
  }
  actor(group, kind, isPerson = false, detail = isPerson ? 0.6 : 0.55) {
    group.detail = detail;
    group.obj = isPerson && group.cast ? performer(group.cast,{detail}) : isPerson ? makePerson(kind, { detail }) : makeCreature(kind, { detail });
    this.scene.add(group.obj);
    // SloppyMon stand at their Sloppydex height beside the 1.6 m trainers. One that stands in the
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
      const obj = isPerson && group.cast ? performer(group.cast,{detail}) : isPerson ? makePerson(kind, { detail }) : makeCreature(kind, { detail });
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
        if (s.id === 'ss-anne-captain') obj.userData.castId = storyCard('captain').id;
        obj.position.set(s.x, actorContact(s.x, s.z), s.z);
        obj.rotation.y = s.rot || 0;
        this.scene.add(obj);
        this.relics.set(s.id, obj);
      }
      obj.visible = true;
    }
  }
  /** Where a point of the world is in the picture, in CSS pixels from its top left corner:
   * [x, y], or null when it is behind the camera. For a mark the interface hangs over a head. */
  screenAt(x, y, z) {
    sidePoint.set(x, y, z).project(this.cam);
    if (sidePoint.z > 1 || sidePoint.z < -1) return null;
    return [
      (sidePoint.x * 0.5 + 0.5) * (this.canvas.clientWidth || innerWidth),
      (0.5 - sidePoint.y * 0.5) * (this.canvas.clientHeight || innerHeight),
    ];
  }
  /** Which half of the picture a point of the field is in: -1 the left, 1 the right. */
  screenSide(x, z) {
    return sidePoint.set(x, actorContact(x, z) + 0.4, z).project(this.cam).x < 0 ? -1 : 1;
  }
  /** The rng of a fight with this field individual: its level is the one it has shown. */
  levelDraw(e) {
    return () => wildRoll(e);
  }
  /**
   * Shows the aura of every SloppyMon in sight that is not the player's and stands far above
   * the party (src/core/aura.js): the opponent of a fight, the wild ones on the trail at the
   * level they will fight at, a sleeper. Asked again every frame, so it follows the party.
   */
  auraPass(state, scene, camera, dt) {
    const auras = this.auras,
      top = partyTop(state.party),
      fight = this.battle;
    auras.begin();
    if (fight.active && fight.b)
      auras.show(
        fight.b,
        fight.b,
        fight.down.b ? 0 : auraTier(fight.foeLevel, top),
        fight.b.userData.fieldName,
      );
    if (scene === this.scene) {
      for (const e of this.nearWild)
        auras.show(
          e,
          e.obj,
          auraTier(fieldLevel(state, e.biome, e.species, wildRoll(e)), top),
          e.species,
          Math.min(1, (23 - e.sight) / 3),
        );
      for (const n of this.npcs)
        if (n.sleepFlag && n.obj?.visible)
          auras.show(n, n.obj, auraTier(sleeperLevel, top), n.species, Math.min(1, (32 - n.sight) / 3));
    }
    auras.end(scene, camera, dt);
  }
  stepWildlife(player, dt) {
    // This is called only by the field simulation, never the renderer, bench or photo step.
    this.wildTime += dt;
    const notice = advanceWildlife(
      this.wild,
      player,
      dt,
      this.wildTime,
      this.wildFree,
      inTown(player.x, player.z, 6),
    );
    if (!this.low) this.brush.step(this.wild, player, dt);
    return notice;
  }
  wilds(x, z, t, flags, fight, speaker, fieldActive) {
    this.nearWild = [];
    // While a fight is on, wild SloppyMon keep off the field, and the trainer who is fighting
    // has stepped onto it.
    const field = fight ? this.battle.aim : null;
    for (const e of this.wild) {
      const d = Math.hypot(e.x - x, e.z - z);
      if (
        palletPending(flags) || d > 23 ||
        e.hidden > this.wildTime ||
        (field && Math.hypot(e.x - field.x, e.z - field.z) < 9)
      ) {
        if (e.obj) e.obj.visible = e.shadow.visible = false;
        continue;
      }
      const nx = e.x,
        nz = e.z;
      this.fieldActor(e, e.species, false, d);
      e.obj.visible = e.shadow.visible = true;
      const broad = !e.aquatic && e.pad >= 0.8 && !['fly', 'hover'].includes(e.obj.userData.gait);
      const h = e.aquatic
        ? Math.max(groundContact(nx, nz) + 0.012, 0.055 - creatureSize(e.species).height * 0.44)
        : broad
          ? settleBroadStance(e, nx, nz)
          : actorContact(nx, nz);
      if (e.aquatic) e.shadow.visible = false; // immersed feet/fins do not cast a decal on the water
      e.obj.position.set(nx, h, nz);
      if (!broad) e.obj.rotation.set(0, e.heading, 0);
      if (broad) e.shadow.quaternion.copy(e.obj.quaternion);
      const pace = fieldActive ? e.speed : 0;
      animateActor(e.obj, t + e.phase, gaitFor(e.obj, pace), this.stream.mood(e, pace > 0.04 ? 'walk' : 'idle'));
      e.shadow.position.set(nx, h + 0.035, nz);
      e.sight = d;
      this.nearWild.push(e);
    }
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (hidePalletPerson(flags, n.id) || d > 32 || (n.sleepFlag && flags?.[n.sleepFlag]) || (fight && (fight.rival === n.id || this.battle.performers?.has(n.cast?.id)))) {
        if (n.obj) n.obj.visible = n.shadow.visible = false;
        continue;
      }
      this.fieldActor(n, n.species || n.role, !n.species, d, speaker);
      n.obj.visible = n.shadow.visible = true;
      n.sight = d;
      const h = actorContact(n.x, n.z);
      n.obj.position.set(n.x, h, n.z);
      // A trainer who watches, walks over or has finished is turned, paced and posed by
      // src/spot.js (face, pace, mood); everybody else looks round at whoever comes near.
      n.obj.rotation.y = n.face ?? (d < 3 ? Math.atan2(x - n.x, z - n.z) : n.rot);
      n.clock ??= n.x * 0.35; // of the post: a walk does not shift the animation's time
      animateActor(n.obj, t + n.clock, gaitFor(n.obj, n.pace || 0), speaker === n.obj ? 'talk' : this.stream.mood(n, n.mood || 'idle'));
      n.shadow.position.set(n.x, h + 0.04, n.z);
    }
  }
  buddyAt(x, z, h, dt, move, face, inRoom, title, t) {
    const p = this.buddyPos;
    this.buddyNeedsSpace = false;
    if (title) {
      p.set(-7.77, actorContact(-7.77, 104.4), 104.4);
      this.buddy.rotation.y = -0.63;
      this.buddyInit = false;
    } else {
      const pad = fieldRadius('Pikachu'),
        free = (px, pz) => (inRoom ? roomFree(this.room, px, pz) : !this.sets.blocked(px, pz, pad)),
        mark = partnerMark(x, z, face, free);
      if (!mark) {
        this.buddyNeedsSpace = true;
        this.buddyInit = false;
        return;
      }
      const target = vec(mark[0], 0, mark[1]);
      if (!this.buddyInit || Math.hypot(p.x - x, p.z - z) > 7 || !free(p.x, p.z)) {
        p.copy(target);
        this.buddyInit = true;
      }
      const dist = Math.hypot(x - p.x, z - p.z),
        f = 1 - Math.exp(-dt * (dist > 2.6 ? 6.5 : 3.6));
      // (it comes round behind when it would stand in the stream)
      if (dist > 1.15 || move > 0.2 || this.stream.inWay(p.x, p.z, x, z, face)) {
        const dx = target.x - p.x,
          dz = target.z - p.z;
        if (Math.abs(dx) + Math.abs(dz) > 0.1)
          this.buddy.rotation.y = dirLerp(
            this.buddy.rotation.y,
            Math.atan2(dx, dz),
            Math.min(1, dt * 7.5),
          );
        const nx = p.x + dx * f,
          nz = p.z + dz * f;
        if (free(nx, nz) && free((p.x + nx) / 2, (p.z + nz) / 2)) {
          p.x = nx;
          p.z = nz;
        }
      } else if (!move)
        this.buddy.rotation.y = dirLerp(
          this.buddy.rotation.y,
          Math.atan2(x - p.x, z - p.z),
          Math.min(1, dt * 1.2),
        );
      p.y = inRoom ? 0.04 : actorContact(p.x, p.z);
    }
    // Pikachu's pace follows how fast it really moves to keep up.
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
      this.wasField = false;
      this.stream.cut();
      const c = this.battle.update(t, dt, this.cam.aspect);
      this.auraPass(state, this.battle.scene, c, dt);
      this.finish.render(
        this.battle.scene,
        c,
        { at: this.battle.a, through: this.battle.b, mode: 'battle' },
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
    this.stream.pose(this.red, dt, !fight && !title);
    if (!fight) animateActor(this.red, t, stride, 'idle');
    this.buddyAt(x, z, h, dt, fight ? 0 : move, face, inRoom, title, t);
    // Pikachu walks behind Red, except while it is the one out on the field fighting.
    const fighting =
      fight && state.battle && state.party[state.battle.active]?.species === 'Pikachu';
    this.buddy.visible = this.psh.visible =
      (title || (!palletPending(state.flags) && state.party.some((p) => p.species === 'Pikachu' && p.hp > 0))) &&
      !fighting && !this.buddyNeedsSpace;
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
      this.buddy.position.set(
        x - Math.sin(face) * 0.69,
        this.surfMesh.position.y + 0.19 * Math.sqrt(1 - (0.69 / 1.21) ** 2),
        z - Math.cos(face) * 0.69,
      );
      this.psh.visible = false; // no separate patch on the water below a passenger
    } else if (this.surfMesh) this.surfMesh.visible = false;
    this.centerCare?.perch(this, local); // CENTER: partner waits on the counter until Red moves.
    // The written prompt is enough for objects underfoot. Never hang a bright cursor across
    // Red's face when a pier, sign or quest item is closer to the camera than the trainer.
    if (marker && !title && Math.hypot(marker.x - x, marker.z - z) > 1.85) {
      this.marker.visible = true;
      this.marker.position.set(
        marker.x,
        (inRoom ? 0.05 : actorContact(marker.x, marker.z)) +
          (marker.h || 2.18) +
          Math.sin(t * 3) * 0.045,
        marker.z,
      );
      this.marker.rotation.y = t * 1.75;
    } else this.marker.visible = false;
    const fit = 1 - Math.exp(-dt * 8),
      target = this.target,
      desired = vec();
    const fieldCamera = !fight && !title && !inRoom;
    let towerTrack = 0;
    if (fight) {
      const c = this.battle.update(t, dt, this.cam.aspect, this.red);
      desired.copy(c.position);
      target.copy(this.battle.aim);
      this.cam.fov = c.fov;
    } else if (title) {
      const phase = Math.sin(t * 0.062),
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
      this.cam.fov = this.room.spinner && !photo ? spinnerView(desired,target,x,z) : 49;
      const towerFloor = this.room.obj.userData.towerFloor;
      if (towerFloor && !photo)
        towerTrack = frameTower(desired, target, towerFloor, x, z, this.cam.aspect, this.viewHeight);
      animateActor(
        this.room.patron,
        t + 0.8,
        0,
        data.speaker === this.room.patron ? 'talk' : this.stream.mood(this.room.patron, 'idle'),
      );
      for (const c of this.room.cast || []) {
        // (src/spot.js turns, moves and poses a trainer of the room, as outdoors)
        if (c.face !== undefined || c.moved) c.obj.rotation.y = c.face ?? (c.rot || 0);
        if (c.moved) {
          c.obj.position.x = c.shadow.position.x = c.x;
          c.obj.position.z = c.shadow.position.z = c.z;
        }
        c.clock ??= c.x;
        animateActor(c.obj, t + c.clock, gaitFor(c.obj, c.pace || 0), data.speaker === c.obj ? 'talk' : this.stream.mood(c.obj, c.mood || 'idle'));
      }
    } else {
      const dist = this.distance * (this.cam.aspect < 0.8 ? 1.16 : 1),
        pitch = this.pitch,
        reset = !this.cameraInit || !this.wasField;
      // Turn with Red as he moves across the view; a pan by the player, or photo mode, holds it.
      this.yaw = this.followYaw.step(
        this.yaw,
        x,
        z,
        Math.cos(pitch) * dist,
        dt,
        photo || this.panning(),
        reset,
      );
      const yaw = this.yaw,
        desiredAim = vec(x, h + 1.22, z);
      if (reset) this.aim.copy(desiredAim);
      else this.aim.lerp(desiredAim, fit);
      target.copy(this.aim);
      let horiz = Math.cos(pitch) * dist,
        v = Math.sin(pitch) * dist + 0.32;
      const sx = Math.sin(yaw),
        sz = Math.cos(yaw),
        // A solid stops the eye. A hill draws it partly in, then the height floor below lifts it.
        clearance = this.followClearance(target, sx, sz, horiz, v),
        arm = this.followArm.track(target, desiredAim, yaw, horiz, v, clearance, dt, reset);
      desired.set(target.x + sx * arm, target.y + v * (arm / horiz), target.z + sz * arm);
      desired.y = this.followArm.floor(desired.y, height(desired.x, desired.z) + 0.47, dt, reset);
      this.cam.fov = photo ? 44 : 51;
    }
    const reach = (p) => Math.hypot(p.x - target.x, p.z - target.z);
    // Field follow has its own dampers; the battle director already fits the physical cast.
    // A second world-space lerp would snap on sprints and cut through fighters on entry.
    if (fieldCamera || fight || !this.cameraInit || title !== this.wasTitle) {
      this.cameraPoint.copy(desired);
      this.cameraInit = true;
    } else this.cameraPoint.lerp(desired, 1 - Math.exp(-dt * (title ? 2.4 : 11)));
    if (towerTrack) {
      // Carry the same follow lag into the aim; a quick reversal must not swing the lens.
      target.x += (this.cameraPoint.x - desired.x) * towerTrack;
      target.z += (this.cameraPoint.z - desired.z) * towerTrack;
    }
    this.wasTitle = title;
    this.wasField = fieldCamera;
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
        t,
        this.cam,
        this.sun,
        day,
        dusk,
        this.fog.color,
        title || fight || this.low ? null : this.brush.strip,
      );
      this.sets.update(x, z, t, 1 - day);
      this.wilds(x, z, t, state.flags, fight, data.speaker, data.wildActive);
      this.relicsAt(x, z, state, data.field);
      this.fieldAir.update(x, z, dt, {
        day,
        water: board,
        heading: face,
        moving: !title && !photo && !fight && data.speed > 0,
        camera: this.cam,
      });
      this.birds(x, z, t);
    }
    this.stream.frame(
      !!data.stream && !fight && !title,
      !!data.streamOk && !fight && !title,
      dt,
      inRoom ? this.indoor : this.scene,
      this.cam,
      x,
      z,
      face,
    );
    this.auraPass(state, inRoom ? this.indoor : this.scene, this.cam, dt);
    const focus = fight
      ? { at: this.battle.a, through: this.battle.b, mode: 'battle' }
      : !title && photo
        ? { at: this.red, mode: 'photo' }
        : !title && data.speaker
          ? { at: this.red, through: data.speaker, mode: 'talk' }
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
