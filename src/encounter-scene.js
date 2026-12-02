import * as T from 'three';
import { makeCreature, makePerson, animateActor } from './art/actors.js';
import { makeProp } from './art/scenery.js';
import { gymSet } from './arena.js';
import { piece, cube, made } from './setpieces.js';
import { rand32, clamp } from './atlas.js';
import { fitCreature } from './scale.js';
import { spots, lens } from './stage.js';
import { lightHall } from './render/light.js';
import { roomMaterial } from './render/surfaces.js';
import { trainerFor } from './core/game.js';
import { createEffects } from './render/effects.js';
import { BALL, STRIKE, ballLands, breakout, moveStarts } from './turn.js';
import { actTrainer, ballHand } from './trainer-acting.js';
const cyl = new T.CylinderGeometry(1, 1, 1, 32),
  rock = new T.IcosahedronGeometry(1, 0);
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
  const result = made(g, indoor ? roomMaterial() : undefined);
  // The glow is kept apart from the baked hall, unlit, so the finishing pass makes it bloom.
  // It is already placed for the baked hall's lowered floor.
  if (glow) result.add(glow);
  return result;
}
// A Sloppymon comes out of its ball a little small and springs to its size.
const spring = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
export class BattleView {
  constructor(low = false) {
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
    // where the player met the Sloppymon, so the fight happens in the place itself.
    this.cast = new T.Group();
    this.scene.add(this.cast);
    this.field = null;
    this.lift = { a: 0, b: 0, trainer: 0, red: 0 };
    this.aim = new T.Vector3();
    this.shadows.forEach((s) => this.cast.add(s));
    // What a move, a ball, an arrival and a fall look like: src/render/effects.js.
    this.effects = createEffects(this.cast);
    lightHall(this.scene, low);
    // The beat being acted out (see play), who lies beaten, and whether the fight is won.
    this.beat = null;
    this.down = { a: false, b: false };
    this.won = false;
    this.active = false;
    this.encounterAge = 0;
    this.framed = null; // the height the camera is framed for
    this.red = makePerson('red');
    this.red.position.set(-3.1, 0.005, -1.64);
    this.red.rotation.y = 1.09;
    this.cast.add(this.red);
    this.trainerShadow = shadow(0.66);
    this.redShadow = shadow(0.67);
    this.redShadow.position.set(-3.1, 0.035, -1.64);
    this.cast.add(this.redShadow, this.trainerShadow);
  }
  /** Puts a Sloppymon on one side: `which` is 'a' for the player's, 'b' for the opponent's. */
  setActor(which, name) {
    if (this[which]?.userData.fieldName !== name) {
      if (this[which]) this.cast.remove(this[which]);
      const m = makeCreature(name);
      m.userData.fieldName = name;
      // Sizes follow the Sloppydex, drawn closer together than in the field so both fit the stage.
      const fit = fitCreature(m, name, 'battle');
      m.userData.battleHeight = fit.height;
      m.userData.fitScale = fit.scale;
      this.shadows[which === 'a' ? 0 : 1].scale.setScalar(clamp(fit.radius / 0.62, 0.42, 2.3));
      this[which] = m;
      this.cast.add(m);
    }
    this[which].visible = true;
    this[which].scale.setScalar(this[which].userData.fitScale);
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
      this.lift = {
        a: rise(spots.a),
        b: rise(spots.b),
        trainer: rise(spots.trainer),
        red: rise(spots.red),
      };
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
  /** Puts the two Sloppymon and the opposing trainer on the stage as the rules have them now:
   * at the start of a fight, and again after each turn has been acted out. */
  join(state) {
    const fresh = !this.active;
    if (fresh) {
      this.encounterAge = 0;
      this.framed = null;
    }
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
    const own = state.party[state.battle.active],
      foe = state.battle.enemy;
    this.setActor('a', own.species);
    this.setActor('b', foe.species);
    // Whoever is still standing after the last turn starts the next one on its feet.
    this.down = { a: own.hp <= 0, b: foe.hp <= 0 };
    this.a.visible = !this.down.a;
    this.b.visible = !this.down.b;
    this.won = false;
    this.active = true;
    // A new fight opens with the Sloppymon coming out; a wild one is simply there.
    this.beat = fresh ? { kind: 'arrive', trainer: !!who, age: 0, done: {} } : null;
  }
  /**
   * Acts out one beat of a turn (see src/core/battle.js and src/turn.js): a move and how it
   * came out, a fall, a Sloppymon sent out, a switch, a thrown ball, a potion. The beat says how
   * both sides stand after it. { kind: 'cheer' } closes a fight that was won.
   */
  play(beat) {
    // An impatient player may act before their send-out light has finished.
    if (this.beat?.kind === 'arrive')
      for (const m of [this.a, this.b]) {
        m.visible = true;
        m.scale.setScalar(m.userData.fitScale);
      }
    this.beat = { ...beat, age: 0, done: {} };
    if (beat.kind === 'cheer') this.won = true;
  }
  leave() {
    this.active = false;
    this.beat = null;
    this.won = false;
    this.down = { a: false, b: false };
    if (this.field) {
      this.field.scene.remove(this.cast);
      this.scene.add(this.cast);
      this.cast.position.set(0, 0, 0);
      this.cast.rotation.y = 0;
      this.field = null;
      this.lift = { a: 0, b: 0, trainer: 0, red: 0 };
      this.red.visible = this.redShadow.visible = true;
    }
    this.effects.clear();
  }
  update(t, dt, aspect, reduced, fieldRed = null) {
    this.cam.aspect = aspect;
    this.cam.fov = aspect < 0.88 ? 55 : 40;
    this.cam.updateProjectionMatrix();
    const beat = this.beat;
    if (beat) beat.age += dt;
    const red = fieldRed || this.red;
    this.redCue = actTrainer(red, t + 0.4, beat, 'own', reduced);
    this.foeCue = this.trainerActor?.visible
      ? actTrainer(this.trainerActor, t + 0.92, beat, 'foe', reduced)
      : null;
    const A = new T.Vector3(spots.a[0], this.lift.a, spots.a[1]),
      B = new T.Vector3(spots.b[0], this.lift.b, spots.b[1]),
      base = { a: A, b: B },
      tall = (w) => this[w].userData.battleHeight,
      // Moves leave from and land on the middle of each body, whatever its size.
      mid = (w) => base[w].clone().add(new T.Vector3(0, tall(w) * 0.55, 0)),
      // Things happen once, at their moment in the beat.
      once = (key, at, fn) => {
        if (beat.age < at || beat.done[key]) return;
        beat.done[key] = true;
        fn();
      },
      // Out of the ball: unseen, then small, then sprung to its size.
      emerge = (w, from) => {
        const k = clamp((beat.age - from) / 0.24);
        this[w].visible = k > 0;
        this[w].scale.setScalar(this[w].userData.fitScale * (reduced ? 1 : 0.3 + 0.7 * spring(k)));
      },
      arrive = (w, at) =>
        once('light:' + w, at, () =>
          this.effects.play('send', { to: mid(w), size: tall(w), duration: 0.5 }),
        );
    this.a.position.copy(A);
    this.b.position.copy(B);
    this.a.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
    this.b.rotation.y = this.a.rotation.y + Math.PI;
    // Each side strikes when its move comes and reels when it is struck. Whoever was put down
    // stays down, and the player's Sloppymon jumps for joy over a win.
    const mood = {
      a: this.down.a ? 'faint' : this.won ? 'happy' : 'idle',
      b: this.down.b ? 'faint' : 'idle',
    };
    if (beat) {
      const me = beat.side === 'foe' ? 'b' : 'a',
        you = me === 'a' ? 'b' : 'a';
      if (beat.kind === 'move') {
        const start = moveStarts(beat, reduced),
          u = (beat.age - start) / STRIKE.lasts,
          self = beat.on === 'self' || beat.result === 'heal',
          to = self ? me : you;
        if (u >= 0 && u < 1 && beat.result !== 'fail') {
          mood[me] = 'attack';
          if (!reduced && !self) this[me].position.lerp(base[you], Math.sin(u * Math.PI) * 0.16);
        }
        if (beat.result === 'hit' && !this.down[you]) {
          if (u > 0.5 && u < 1.9) mood[you] = 'hurt';
          if (!reduced && u > 0.55 && u < 1)
            this[you].position.y += Math.abs(Math.sin(u * 27)) * 0.095;
        }
        if (beat.result !== 'fail')
          once('strike', start, () => {
            const target = mid(to),
              from = mid(me);
            // A miss goes wide of its mark; a move on oneself comes down from above.
            if (beat.result === 'miss')
              target.add(new T.Vector3(0.2, 0.35, me === 'a' ? -1.2 : 1.2));
            if (self) from.y += tall(me) * 0.7;
            this.effects.play(beat.result === 'heal' ? 'heal' : beat.type, {
              from,
              to: target,
              size: tall(to),
              fromSize: tall(me),
              duration: STRIKE.lasts,
            });
          });
      } else if (beat.kind === 'faint') {
        this.down[me] = true;
        mood[me] = 'faint';
        once('fall', 0.3, () =>
          this.effects.play('faint', { to: mid(me), size: tall(me), duration: 0.7 }),
        );
        // It is gone once the light has taken it.
        if (beat.age > 0.82) this[me].visible = false;
      } else if (beat.kind === 'send') {
        once('out', 0, () => {
          this.setActor(me, (me === 'a' ? beat.own : beat.foe).species);
          this.down[me] = false;
          mood[me] = 'idle';
          this[me].position.copy(base[me]);
          this[me].rotation.y = (me === 'a' ? 0 : Math.PI) + Math.atan2(B.x - A.x, B.z - A.z);
        });
        arrive(me, 0);
        emerge(me, 0.12);
      } else if (beat.kind === 'switch') {
        // Back into its ball in a wink of light, then the next one out.
        if (!beat.done.out) {
          arrive('a', 0);
          const k = clamp(beat.age / 0.3);
          this.a.scale.setScalar(this.a.userData.fitScale * (reduced ? 1 : 1 - 0.75 * k));
          this.a.visible = k < 1;
        }
        once('out', 0.4, () => {
          this.setActor('a', beat.own.species);
          this.down.a = false;
          this.a.position.copy(A);
          this.a.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
          this.a.visible = false;
          beat.done['light:a'] = false;
        });
        if (beat.done.out) {
          arrive('a', 0.4);
          emerge('a', 0.52);
        }
      } else if (beat.kind === 'ball') {
        const lands = ballLands(reduced),
          opens = lands + breakout(beat.shakes);
        once('throw', reduced ? 0 : BALL.release, () =>
          this.effects.play('ball', {
            from: this.cast.worldToLocal(ballHand(red)),
            to: mid('b'),
            size: tall('b'),
            duration: BALL.fly,
          }),
        );
        once('shut', lands, () =>
          this.effects.play('catch', {
            to: mid('b'),
            size: tall('b'),
            ground: B.y,
            duration: BALL.shut,
            shakes: beat.shakes,
            held: beat.caught,
          }),
        );
        // The red light takes it into the ball; if the ball does not hold, it bursts out again.
        if (beat.age > lands + 0.15 * BALL.shut) this.b.visible = false;
        if (!beat.caught && beat.age > opens) {
          const k = clamp((beat.age - opens) / 0.2);
          this.b.visible = true;
          this.b.scale.setScalar(this.b.userData.fitScale * (reduced ? 1 : 0.3 + 0.7 * spring(k)));
        }
      } else if (beat.kind === 'item') {
        if (beat.index === undefined || beat.index === beat.active)
          once('mend', 0.1, () =>
            this.effects.play('heal', { to: mid('a'), size: tall('a'), duration: 0.8 }),
          );
      } else if (beat.kind === 'heal') {
        once('mend', 0, () =>
          this.effects.play('heal', { to: mid(me), size: tall(me), duration: 0.7 }),
        );
      } else if (beat.kind === 'hurt') {
        if (beat.age < 0.45 && !this.down[me]) mood[me] = 'hurt';
        if (beat.cause === 'poison')
          once('sting', 0, () => {
            const from = mid(me);
            from.y += tall(me) * 0.6;
            this.effects.play('poison', { from, to: mid(me), size: tall(me), duration: 0.3 });
          });
      } else if (beat.kind === 'arrive') {
        const release = reduced ? 0 : BALL.release;
        arrive('a', release);
        emerge('a', release + 0.12);
        if (beat.trainer) {
          arrive('b', release);
          emerge('b', release + 0.12);
        }
      }
    }
    this.effects.update(t, dt, reduced);
    this.shadows[0].position.set(this.a.position.x, 0.031 + this.lift.a, this.a.position.z);
    this.shadows[1].position.set(this.b.position.x, 0.031 + this.lift.b, this.b.position.z);
    this.shadows[0].visible = this.a.visible;
    this.shadows[1].visible = this.b.visible;
    animateActor(this.a, t, 0, mood.a);
    animateActor(this.b, t + 1.4, 0, mood.b);
    this.encounterAge += dt;
    // The camera makes room for a tall Sloppymon and comes closer for two small ones. When a new
    // one is sent out it eases to its new place instead of jumping there.
    const tallest = Math.max(tall('a'), tall('b'));
    this.framed =
      this.framed === null || reduced
        ? tallest
        : this.framed + (tallest - this.framed) * (1 - Math.exp(-dt * 4.5));
    const scaleRoom = Math.max(0, this.framed - 1.6),
      // Two small Sloppymon are watched from a little closer.
      small = clamp((1.2 - this.framed) / 0.6);
    // A tall, narrow screen sees less to either side, so the camera stands further back until
    // both Sloppymon are in frame.
    let distance =
      (aspect < 0.9 ? Math.max(1.27, 0.79 / aspect) : 1) +
      scaleRoom * 0.17 -
      small * 0.13 +
      (reduced ? 0 : 0.13 * Math.exp(-this.encounterAge * 3));
    // A hard hit shakes the picture; the effects say how hard.
    const shake = reduced ? 0 : Math.sin(t * 61) * 0.04 * this.effects.shake;
    this.cam.position.set(
      (lens[0] + Math.sin(t * 0.18) * 0.15) * distance + shake,
      lens[1] * distance + shake * 0.5,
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
