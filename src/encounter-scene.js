import * as T from 'three';
import { makeCreature, makePerson, animateActor } from './art/actors.js';
import { makeProp } from './art/scenery.js';
import { gymSet } from './arena.js';
import { piece, cube, made } from './setpieces.js';
import { rand32, clamp } from './atlas.js';
import { fitCreature } from './scale.js';
import { spots, lens } from './stage.js';
import { lightHall } from './render/light.js';
import { trainerFor } from './core/game.js';
const pallet = {
  electric: 0xffd551,
  fire: 0xff8951,
  water: 0x72d8ed,
  grass: 0x99da78,
  poison: 0xbb8fe0,
  psychic: 0xec88ba,
  rock: 0xd3ad7e,
  ground: 0xb99766,
  bug: 0xbfd67d,
  fighting: 0xff986f,
  ice: 0xb3eaff,
  ghost: 0xa899dc,
  flying: 0xb8dad8,
  normal: 0xffefcb,
  ball: 0xffb755,
};
const sphere = new T.SphereGeometry(1, 12, 8),
  cyl = new T.CylinderGeometry(1, 1, 1, 32),
  rock = new T.IcosahedronGeometry(1, 0),
  ring = new T.TorusGeometry(1, 0.047, 6, 40);
const lmat = (c) => new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false });
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d'),
    r = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  // Near-black, so the patch is darker than the ground at night too, not a pale halo.
  r.addColorStop(0, 'rgba(6,10,8,.5)');
  r.addColorStop(0.48, 'rgba(6,10,8,.28)');
  r.addColorStop(1, 'rgba(6,10,8,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
let shadowMat;
export function shadow(size = 0.8) {
  shadowMat ??= new T.MeshBasicMaterial({
    map: shadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const m = new T.Mesh(
    new T.PlaneGeometry(size * 2.2, size * 1.6).rotateX(-Math.PI / 2),
    shadowMat,
  );
  m.renderOrder = 1;
  return m;
}
function stageEnv(biome, indoor, town, bout) {
  const g = new T.Group(),
    rng = rand32(90),
    cave = biome === 'cave' || biome === 'plateau',
    sea = biome === 'coast' || biome === 'island',
    grass = biome === 'forest' ? '#98b573' : cave ? '#acaa8b' : sea ? '#d7c69a' : '#b5c783';
  const disc = (color, x, y, z, r, h, s = 1) => piece(g, cyl, color, x, y, z, r, h, r * s);
  let glow = null; // what glows in a hall: lamps, flames, lightning, pads and screens
  if (indoor) {
    const court = new T.Group();
    // The hall also learns which room the fight is in and who the opponent is, so the League
    // can give each of its five trainers a chamber and Silph its own floor.
    glow = gymSet(court, town, bout);
    court.position.y = -0.058;
    g.add(court);
  } else {
    cube(g, grass, 0, -0.25, 0, 130, 0.48, 110);
    for (let i = 0; i < 3; i++) {
      const n = 36,
        poss = [],
        inds = [],
        colors = [];
      for (let j = 0; j <= n; j++) {
        const x = -65 + (j * 130) / n,
          y =
            (i + 1) * 2 +
            3.7 * Math.sin(j * 0.68 + i * 0.91) +
            2.8 * Math.sin(j * 1.46 + i) +
            rng() * 2;
        poss.push(x, -1, -21 - i * 9, x, y, -21 - i * 9);
        if (j < n) {
          let k = 2 * j;
          inds.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
        }
      }
      let geom = new T.BufferGeometry();
      geom.setAttribute('position', new T.Float32BufferAttribute(poss, 3));
      geom.setIndex(inds);
      geom.computeVertexNormals();
      const mesh = new T.Mesh(
        geom,
        new T.MeshBasicMaterial({
          color: ['#94ad92', '#9db8ad', '#b3c9be'][i],
          side: T.DoubleSide,
        }),
      );
      g.add(mesh);
    }
    const cache = {};
    for (let i = 0; i < 36; i++) {
      const x = (rng() - 0.5) * 66,
        z = -7 - rng() * 16;
      if (Math.abs(x) < 3 && z > -10) continue;
      let kind = cave ? 'boulder' : sea ? 'palm' : rng() < 0.47 ? 'oak' : 'birch';
      cache[kind] ??= made(makeProp(kind, { variant: 1 }));
      const tree = cache[kind].clone();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(cave ? 1 + rng() * 2 : 0.68 + rng() * 0.55);
      g.add(tree);
    }
    for (let i = 0; i < 200; i++) {
      const x = (rng() - 0.5) * 32,
        z = (rng() - 0.5) * 21;
      if (Math.abs(z) < 2.6 && Math.abs(x) < 3.4) continue;
      const mat = ['#acba7e', '#c7ce90', '#96ad74', '#e2dc9f'][i % 4];
      piece(g, rock, mat, x, 0.045, z, 0.08 + rng() * 0.17, 0.08 + rng() * 0.16, 0.12);
    }
    disc(cave ? '#c0b39b' : sea ? '#dfcf9e' : '#c2c888', -1.67, -0.013, 0.66, 1.5, 0.038, 0.71);
    disc(cave ? '#c0b39b' : sea ? '#dfcf9e' : '#c2c888', 1.74, -0.013, -0.7, 1.48, 0.04, 0.7);
  }
  const result = made(g);
  // The glow is kept apart from the baked hall, unlit, so the finishing pass makes it bloom.
  // It is already placed for the baked hall's lowered floor.
  if (glow) result.add(glow);
  return result;
}
function ballModel() {
  const g = new T.Group();
  const half = (color, start) =>
    new T.Mesh(
      new T.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, start, Math.PI / 2),
      new T.MeshStandardMaterial({ color }),
    );
  g.add(half(0xc94e41, 0), half(0xf3e8ce, Math.PI / 2));
  const belt = new T.Mesh(
    new T.CylinderGeometry(0.163, 0.163, 0.032, 16),
    new T.MeshStandardMaterial({ color: 0x34424a }),
  );
  g.add(belt);
  piece(g, sphere, '#34424a', 0, 0, 0.15, 0.056, 0.056, 0.02);
  piece(g, sphere, '#ffefcb', 0, 0, 0.165, 0.035, 0.035, 0.014);
  return g;
}
export class BattleView {
  constructor() {
    this.scene = new T.Scene();
    this.scene.background = new T.Color('#b9d2c6');
    this.scene.fog = new T.FogExp2('#b6cbbd', 0.026);
    this.cam = new T.PerspectiveCamera(42, 1, 0.08, 170);
    this.env = null;
    this.a = null;
    this.b = null;
    this.shadows = [shadow(1.05), shadow(1.1)];
    // Everything that takes part in a fight hangs on one group. Indoors it stands in the hall
    // of this view's own scene; outdoors the world lends its scene and the group is set down
    // where the player met the Pokémon, so the fight happens in the place itself.
    this.cast = new T.Group();
    this.scene.add(this.cast);
    this.field = null;
    this.lift = { a: 0, b: 0, trainer: 0 };
    this.aim = new T.Vector3();
    this.shadows.forEach((s) => this.cast.add(s));
    this.fxGroup = new T.Group();
    this.cast.add(this.fxGroup);
    this.ball = ballModel();
    this.cast.add(this.ball);
    this.ball.visible = false;
    lightHall(this.scene);
    this.fx = null;
    this.active = false;
    this.encounterAge = 0;
    this.red = makePerson('red');
    this.red.position.set(-3.1, 0.005, -1.64);
    this.red.rotation.y = 1.09;
    this.cast.add(this.red);
    this.trainerShadow = shadow(0.66);
    this.redShadow = shadow(0.67);
    this.redShadow.position.set(-3.1, 0.035, -1.64);
    this.cast.add(this.redShadow, this.trainerShadow);
    this.bits = Array.from({ length: 25 }, (_, i) => {
      const mesh = new T.Mesh(i < 2 ? ring : i % 3 ? rock : sphere, lmat(0xffd886));
      this.fxGroup.add(mesh);
      return mesh;
    });
    this.bolt = new T.Line(
      new T.BufferGeometry().setAttribute(
        'position',
        new T.Float32BufferAttribute(new Float32Array(30), 3),
      ),
      new T.LineBasicMaterial({ color: 0xffed95, transparent: true }),
    );
    this.fxGroup.add(this.bolt);
    this.fxGroup.visible = false;
  }
  setActor(which, name) {
    if (this[which]?.userData.fieldName === name) return;
    if (this[which]) this.cast.remove(this[which]);
    const m = makeCreature(name);
    m.userData.fieldName = name;
    // Sizes follow the Pokédex, drawn closer together than in the field so both fit the stage.
    const fit = fitCreature(m, name, 'battle');
    m.userData.battleHeight = fit.height;
    this.shadows[which === 'a' ? 0 : 1].scale.setScalar(clamp(fit.radius / 0.62, 0.42, 2.3));
    this[which] = m;
    this.cast.add(m);
  }
  /** `field` is null for a fight indoors. Outdoors the world passes the spot it chose:
   * { scene, x, y, z, yaw, ground(x, z) } — its own scene, where this view's origin goes, how it
   * is turned, and the height of the ground (or the water) at any point. */
  enter(state, biome, room, field = null) {
    if (field !== this.field) {
      (this.field ? this.field.scene : this.scene).remove(this.cast);
      (field ? field.scene : this.scene).add(this.cast);
      this.field = field;
      this.cast.position.set(field?.x || 0, field?.y || 0, field?.z || 0);
      this.cast.rotation.y = field?.yaw || 0;
      this.cast.updateMatrixWorld(true);
      // Outdoors each fighter stands on the ground under it, and the world's own Red is there.
      const rise = ([x, z]) => {
        if (!field) return 0;
        const p = this.cast.localToWorld(new T.Vector3(x, 0, z));
        return field.ground(p.x, p.z) - field.y;
      };
      this.lift = { a: rise(spots.a), b: rise(spots.b), trainer: rise(spots.trainer) };
      this.red.visible = this.redShadow.visible = !field;
    }
    if (field) return this.join(state);
    const bout = room
      ? { room: room.id, trainer: String(state.battle.trainer || '').toLowerCase() }
      : null;
    let k = (room ? `room:${room.town}:${bout.room}:${bout.trainer}` : biome) || 'route1';
    if (k !== this.key) {
      if (this.env) {
        this.scene.remove(this.env);
        this.env.geometry.dispose();
        this.env.children[0]?.geometry.dispose();
      }
      this.key = k;
      this.env = stageEnv(biome, !!room, room?.town, bout);
      this.scene.add(this.env);
      this.scene.background.set(room ? '#b7baa8' : '#b8d3ce');
      this.scene.fog.color.copy(this.scene.background);
    }
    this.join(state);
  }
  /** Puts the two Pokémon and the opposing trainer on the stage. */
  join(state) {
    if (!this.active) this.encounterAge = 0;
    // Whoever is still standing after the last turn starts the next one on its feet.
    this.end = {
      ownDown: state.party[state.battle.active].hp <= 0,
      foeDown: state.battle.enemy.hp <= 0,
    };
    const id = state.battle.opponentId,
      who = state.battle.trainer,
      // An ordinary trainer brings the model they have in the world; the story's trainers
      // are known by name.
      role =
        trainerFor(id)?.role ||
        {
          brock: 'brock',
          misty: 'misty',
          'lt. surge': 'surge',
          erika: 'erika',
          koga: 'koga',
          sabrina: 'sabrina',
          blaine: 'blaine',
          giovanni: 'giovanni',
          lorelei: 'lorelei',
          bruno: 'bruno',
          agatha: 'agatha',
          lance: 'lance',
        }[String(who).toLowerCase()] ||
        (/jessie/.test(id)
          ? 'jessie'
          : /blue|champion/.test(id)
            ? 'blue'
            : /bug/.test(id)
              ? 'bugcatcher'
              : 'hiker');
    if (who && this.trainerRole !== role) {
      if (this.trainerActor) this.cast.remove(this.trainerActor);
      this.trainerActor = makePerson(role);
      this.trainerActor.rotation.y = -1.0;
      this.cast.add(this.trainerActor);
      this.trainerRole = role;
    }
    if (this.trainerActor) {
      this.trainerActor.visible = !!who;
      this.trainerActor.position.set(spots.trainer[0], 0.005 + this.lift.trainer, spots.trainer[1]);
    }
    this.trainerShadow.visible = !!who;
    this.trainerShadow.position.set(spots.trainer[0], 0.035 + this.lift.trainer, spots.trainer[1]);
    this.setActor('a', state.party[state.battle.active].species);
    this.setActor('b', state.battle.enemy.species);
    this.active = true;
  }
  /** Plays a turn. `end` says how it came out: { foeDown, ownDown, won }. */
  effect(type = 'normal', enemyType = 'normal', end = {}) {
    this.fx = { type, enemyType, age: 0, end };
    this.end = end;
  }
  leave() {
    this.active = false;
    this.end = null;
    if (this.field) {
      this.field.scene.remove(this.cast);
      this.scene.add(this.cast);
      this.cast.position.set(0, 0, 0);
      this.cast.rotation.y = 0;
      this.field = null;
      this.lift = { a: 0, b: 0, trainer: 0 };
      this.red.visible = this.redShadow.visible = true;
    }
    this.fx = null;
    this.fxGroup.visible = false;
    this.ball.visible = false;
  }
  update(t, dt, aspect, reduced) {
    this.cam.aspect = aspect;
    this.cam.fov = aspect < 0.88 ? 55 : 40;
    this.cam.updateProjectionMatrix();
    const f = this.fx;
    if (f) f.age += dt;
    // The opponent answers in the second half of the turn, unless the first half put it down.
    let swap = f?.age > 0.46 && f?.type !== 'ball' && !f.end.foeDown,
      tm = f ? (f.age - (swap ? 0.46 : 0)) / 0.39 : 1,
      act = f && tm >= 0 && tm < 1,
      phase = act ? Math.sin(tm * Math.PI) : 0,
      lunge = reduced ? 0 : phase * 0.45,
      type = f ? (swap ? f.enemyType : f.type) : 'normal';
    const A = new T.Vector3(spots.a[0], this.lift.a, spots.a[1]),
      B = new T.Vector3(spots.b[0], this.lift.b, spots.b[1]),
      from = swap ? B : A,
      to = swap ? A : B;
    this.a.position.copy(A);
    this.b.position.copy(B);
    this.a.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
    this.b.rotation.y = this.a.rotation.y + Math.PI;
    if (act) {
      (swap ? this.b : this.a).position.lerp(to, lunge * 0.36);
      (swap ? this.a : this.b).position.y += tm > 0.55 ? Math.abs(Math.sin(tm * 27)) * 0.095 : 0;
    }
    this.shadows[0].position.set(this.a.position.x, 0.031 + this.lift.a, this.a.position.z);
    this.shadows[1].position.set(this.b.position.x, 0.031 + this.lift.b, this.b.position.z);
    // Each side strikes in its half of the turn and reels when it is struck. Whoever was put
    // down stays down, and the player's Pokémon jumps for joy over a win.
    const end = this.end || {},
      struck = act && tm > 0.5,
      landed = f ? f.age > 0.22 : true,
      rest = (down, joy) => (down && landed ? 'faint' : joy && landed ? 'happy' : 'idle');
    animateActor(
      this.a,
      t,
      0,
      act && !swap
        ? 'attack'
        : struck && swap
          ? 'hurt'
          : rest(end.ownDown && (!f || (swap && !act)), end.won),
    );
    animateActor(
      this.b,
      t + 1.4,
      0,
      act && swap
        ? 'attack'
        : struck && !swap && type !== 'ball' && !end.foeDown
          ? 'hurt'
          : rest(end.foeDown, false),
    );
    this.fxGroup.visible = !!act;
    this.ball.visible = !!(act && type === 'ball');
    if (act) {
      const col = pallet[type] || pallet.normal,
        // Moves leave from and land on the middle of each body, whatever its size.
        target = swap ? this.a : this.b,
        striker = swap ? this.b : this.a,
        hit = to.clone().add(new T.Vector3(0, target.userData.battleHeight * 0.55, 0)),
        origin = from.clone().add(new T.Vector3(0, striker.userData.battleHeight * 0.55, 0)),
        point = origin.clone().lerp(hit, clamp(tm * 1.6));
      if (this.ball.visible) {
        this.ball.position.copy(point);
        this.ball.position.y += Math.sin(tm * Math.PI) * 1.2;
        this.ball.rotation.x = -tm * 9;
      }
      for (let i = 0; i < this.bits.length; i++) {
        let m = this.bits[i],
          theta = i * 2.399 + 0.12 * t,
          rx = Math.cos(theta),
          rz = Math.sin(theta),
          burst = clamp((tm - 0.46) * 2),
          s =
            (i < 2 ? 0.27 + 0.78 * burst : 0.025 + 0.072 * (1 - burst)) *
            (type === 'ball' ? 1 : 1.15);
        m.scale.setScalar(s);
        m.material.color.setHex(i % 4 === 0 ? 0xfffae2 : col);
        m.material.opacity =
          type === 'ball' && tm < 0.5 ? 0 : (i < 2 ? 0.57 : 0.93) * Math.sin(tm * Math.PI);
        m.position.copy(point);
        m.position.x += rx * (burst * (i < 2 ? 0.06 : 0.74));
        m.position.z += rz * burst * 0.37;
        m.position.y += i < 2 ? 0.04 : Math.sin(i * 3.8) * 0.7 * burst;
        m.rotation.set(0.26 + i * 0.03, t + i, theta);
      }
      this.bolt.visible = type === 'electric';
      if (this.bolt.visible) {
        let attr = this.bolt.geometry.attributes.position;
        for (let i = 0; i < 10; i++) {
          const p = origin.clone().lerp(point, i / 9);
          if (i !== 0 && i !== 9) {
            p.y += Math.sin(i * 2.3 + tm * 38) * 0.31;
            p.z += Math.cos(i * 3.7 + tm * 32) * 0.14;
          }
          attr.setXYZ(i, p.x, p.y, p.z);
        }
        attr.needsUpdate = true;
        this.bolt.frustumCulled = false;
      }
    }
    if (f && f.age > (f.type === 'ball' ? 0.46 : 0.9)) {
      this.fx = null;
      this.fxGroup.visible = false;
      this.ball.visible = false;
    }
    animateActor(this.red, t + 0.4, 0, 'battle');
    if (this.trainerActor?.visible) animateActor(this.trainerActor, t + 0.92, 0, 'battle');
    this.encounterAge += dt;
    const tallest = Math.max(this.a.userData.battleHeight, this.b.userData.battleHeight),
      scaleRoom = Math.max(0, tallest - 1.6),
      // Two small Pokémon are watched from a little closer.
      small = clamp((1.2 - tallest) / 0.6);
    // A tall, narrow screen sees less to either side, so the camera stands further back until
    // both Pokémon are in frame.
    let distance =
      (aspect < 0.9 ? Math.max(1.27, 0.79 / aspect) : 1) +
      scaleRoom * 0.17 -
      small * 0.13 +
      (reduced ? 0 : 0.13 * Math.exp(-this.encounterAge * 3));
    const shake = reduced || !act ? 0 : Math.sin(tm * 48) * 0.033 * phase;
    this.cam.position.set(
      (lens[0] + Math.sin(t * 0.18) * 0.15) * distance + shake,
      lens[1] * distance,
      lens[2] * distance,
    );
    this.aim.set(0.1, (aspect < 0.85 ? 0.48 : 0.33) + scaleRoom * 0.36 - small * 0.08, -0.2);
    if (this.field) {
      // Outdoors the same framing is set down in the world, level with the two fighters and
      // never below the ground it stands over.
      const level = (this.lift.a + this.lift.b) / 2;
      this.cam.position.y += level;
      this.aim.y += level;
      this.cast.updateMatrixWorld(true);
      this.cast.localToWorld(this.cam.position);
      this.cast.localToWorld(this.aim);
      this.cam.position.y = Math.max(
        this.cam.position.y,
        this.field.ground(this.cam.position.x, this.cam.position.z) + 0.55,
      );
    }
    this.cam.lookAt(this.aim);
    return this.cam;
  }
}
