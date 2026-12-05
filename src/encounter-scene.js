import * as T from 'three';
import { makeCreature, animateActor } from './art/actors.js';
import { performer } from './cast/performer.js';
import { opposingCast,storyCard } from './cast/identity.js';
import { makeProp } from './art/scenery.js';
import { gymSet, hallAir } from './arena.js';
import { piece, cube, made } from './setpieces.js';
import { rand32, clamp } from './atlas.js';
import { fitCreature } from './scale.js';
import { encounterLayout, shotCorners, duelShot } from './duel-frame.js';
import { lightHall } from './render/light.js';
import { roomMaterial } from './render/surfaces.js';
import { trainerFor } from './core/game.js';
import { createEffects } from './render/effects.js';
import { BALL, arrivalSeconds, ballLands, breakout } from './turn.js';
import { scoredBeat, directMove } from './moves/stage.js';
import { actTrainer, ballHand } from './trainer-acting.js';
const cyl = new T.CylinderGeometry(1, 1, 1, 32),
  rock = new T.IcosahedronGeometry(1, 0);
const invCast = new T.Matrix4(),
  jointTransform = new T.Matrix4(),
  silhouette = new T.Box3(),
  jointBounds = new T.Box3();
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
      if (Math.abs(z) < 4.4 && Math.abs(x) < 6.7) continue;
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
    // where the player met the SloppyMon, so the fight happens in the place itself.
    this.cast = new T.Group();
    this.scene.add(this.cast);
    this.field = null;
    this.lift = { a: 0, b: 0, trainer: 0, red: 0 };
    this.aim = new T.Vector3();
    this.shadows.forEach((s) => this.cast.add(s));
    // What a move, a ball, an arrival and a fall look like: src/render/effects.js.
    this.effects = createEffects(this.cast);
    this.lowMoveDetail = low;
    lightHall(this.scene, low);
    // The beat being acted out (see play), who lies beaten, and whether the fight is won.
    this.beat = null;
    this.down = { a: false, b: false };
    this.won = false;
    this.active = false;
    // The level of the opposing SloppyMon that stands on the stage now, for its aura: the
    // rules are a turn ahead of what is being acted out.
    this.foeLevel = null;
    this.encounterAge = 0;
    this.shot = null; // resting two-shot, cached until a switch or aspect change
    this.red = performer(storyCard('red'));
    this.red.position.set(-3.1, 0.005, -1.64);
    this.red.rotation.y = 1.09;
    this.cast.add(this.red);
    this.trainerShadow = shadow(0.66);
    this.redShadow = shadow(0.67);
    this.redShadow.position.set(-3.1, 0.035, -1.64);
    this.cast.add(this.redShadow, this.trainerShadow);
  }
  /** Puts a SloppyMon on one side: `which` is 'a' for the player's, 'b' for the opponent's. */
  setActor(which, name, keepFrame = false) {
    if (this[which]?.userData.fieldName !== name) {
      if (this[which]) this.cast.remove(this[which]);
      const m = makeCreature(name);
      m.userData.fieldName = name;
      const fit = fitCreature(m, name);
      m.userData.fit = fit;
      if (!keepFrame) this.shot = null;
      m.userData.battleHeight = fit.height;
      m.userData.fitScale = fit.scale;
      this.shadows[which === 'a' ? 0 : 1].scale.setScalar(fit.radius / 0.84);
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
    if (!this.active || field !== this.field || !this.layout) {
      this.layout = field?.layout || encounterLayout(state);
      this.shot = null;
    }
    const spots = this.layout;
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
    this.red.position.set(spots.red[0], this.lift.red + 0.005, spots.red[1]);
    this.redShadow.position.set(spots.red[0], this.lift.red + 0.035, spots.red[1]);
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
      const air = room && hallAir(room.town, bout);
      this.scene.background.set(air ? air.background : '#b8d3ce');
      this.scene.fog = air
        ? new T.Fog(air.fog, air.near, air.far)
        : new T.FogExp2(this.scene.background, 0.026);
    }
    this.join(state);
  }
  /** Puts the two SloppyMon and the opposing trainer on the stage as the rules have them now:
   * at the start of a fight, and again after each turn has been acted out. */
  join(state) {
    const fresh = !this.active,
      spots = this.layout;
    if (fresh) this.encounterAge = 0;
    const id = state.battle.opponentId,
      who = state.battle.trainer,
      cards=opposingCast(id,who,trainerFor(id));
    this.performers=new Set(cards.map(c=>c.id));
    const [lead,partner]=cards;
    if (lead && this.trainerActor?.userData.castId !== lead.id) {
      if (this.trainerActor) this.cast.remove(this.trainerActor);
      this.trainerActor = performer(lead);
      this.trainerActor.rotation.y = -1.0;
      this.cast.add(this.trainerActor);
      this.trainerRole = lead.role;
    }
    if(partner && !this.partnerActor) {
      this.partnerActor=performer(partner,{detail:.6,ensemble:true});this.partnerShadow=shadow(.61);
      this.cast.add(this.partnerActor,this.partnerShadow);
    }
    if(this.partnerActor){
      this.partnerActor.visible=this.partnerShadow.visible=!!partner;
      if(partner){
        const mark=[[.79,-.39],[.87,.01],[.14,-.92],[-.80,-.57]].map(([dx,dz])=>[spots.trainer[0]+dx,spots.trainer[1]+dz]).find(([x,z])=>{
          const p=this.cast.localToWorld(new T.Vector3(x,0,z));
          return (!this.field?.mateFree||this.field.mateFree(p.x,p.z)) && ['a','b'].every(s=>Math.hypot(x-spots[s][0],z-spots[s][1])>(spots.reserve?.[s]?.radius||.55)+.48);
        });
        if(mark){const [x,z]=mark,p=this.cast.localToWorld(new T.Vector3(x,0,z)),y=this.field?this.field.ground(p.x,p.z)-this.field.y:0;
          this.partnerActor.position.set(x,y+.005,z);this.partnerActor.rotation.y=-.86;this.partnerShadow.position.set(x,y+.034,z);}
        else {this.partnerActor.visible=this.partnerShadow.visible=false;this.performers.delete(partner.id);} // Leave the real trail actor in place.
      }
    }
    if (this.trainerActor) {
      this.trainerActor.visible = !!who;
      this.trainerActor.position.set(spots.trainer[0], 0.005 + this.lift.trainer, spots.trainer[1]);
    }
    this.trainerShadow.visible = !!who;
    this.trainerShadow.position.set(spots.trainer[0], 0.035 + this.lift.trainer, spots.trainer[1]);
    const own = state.party[state.battle.active],
      foe = state.battle.enemy;
    this.setActor('a', own.form?.species || own.species);
    this.setActor('b', foe.form?.species || foe.species);
    this.foeLevel = foe.level;
    // Whoever is still standing after the last turn starts the next one on its feet.
    this.down = { a: own.hp <= 0, b: foe.hp <= 0 };
    this.a.visible = !this.down.a;
    this.b.visible = !this.down.b;
    this.won = false;
    this.active = true;
    // A new fight opens with the SloppyMon coming out; a wild one is simply there.
    this.beat = fresh ? { kind: 'arrive', trainer: !!who, age: 0, done: {} } : null;
  }
  /**
   * Acts out one beat of a turn (see src/core/battle.js and src/turn.js): a move and how it
   * came out, a fall, a SloppyMon sent out, a switch, a thrown ball, a potion. The beat says how
   * both sides stand after it. { kind: 'cheer' } closes a fight that was won.
   */
  play(beat, clock = null) {
    this.effects.clearMove();
    // Only for a caller that plays a beat directly: in the game the first command waits for
    // the send-out light (`arriving`), so this never cuts an arrival short.
    if (this.beat?.kind === 'arrive')
      for (const m of [this.a, this.b]) {
        m.visible = true;
        m.scale.setScalar(m.userData.fitScale);
      }
    this.beat = {
      ...beat,
      age: 0,
      clock: scoredBeat(beat) ? clock : null,
      began: clock?.(),
      done: {},
    };
    if (beat.kind === 'cheer') this.won = true;
  }
  /**
   * True while a new fight's send-out is still playing (see `arrivalSeconds` in src/turn.js).
   * The first command waits for it: main keeps the command and plays it afterwards.
   */
  get arriving() {
    return this.beat?.kind === 'arrive' && this.beat.age < arrivalSeconds();
  }
  leave() {
    this.active = false;
    this.foeLevel = null;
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
  update(t, dt, aspect, fieldRed = null) {
    this.cam.aspect = aspect;
    const beat = this.beat,
      prev = beat?.age || 0,
      cues = {};
    if (beat) beat.age = beat.clock ? Math.max(prev, beat.clock() - beat.began) : prev + dt;
    // Only a figure is a field trainer. (An old caller's motion flag in this place is not one.)
    const red = fieldRed?.isObject3D ? fieldRed : this.red;
    if(this.partnerActor?.visible)animateActor(this.partnerActor,t+.27,0,beat?.kind==='cheer'?'lose':'battle');
    this.redCue = actTrainer(red, t + 0.4, beat, 'own');
    this.foeCue = this.trainerActor?.visible
      ? actTrainer(this.trainerActor, t + 0.92, beat, 'foe')
      : null;
    const spots = this.layout,
      A = new T.Vector3(spots.a[0], this.lift.a, spots.a[1]),
      B = new T.Vector3(spots.b[0], this.lift.b, spots.b[1]),
      base = { a: A, b: B },
      tall = (w) => this[w].userData.battleHeight,
      // Target a point in the animal, not the midpoint of a box inflated by its wings or horn.
      mid = (w) => {
        const [x, y, z] = this[w].userData.fit.focus,
          a = spots.yaw + (w === 'b' ? Math.PI : 0);
        return base[w]
          .clone()
          .add(
            new T.Vector3(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)),
          );
      },
      atBody = (kind, w, options = {}) =>
        this.effects.play(kind, { to: mid(w), size: tall(w), ground: base[w].y, ...options }),
      // Things happen once, at their moment in the beat.
      once = (key, at, fn) => {
        if (beat.age < at || beat.done[key]) return;
        beat.done[key] = true;
        fn();
      },
      // A flash masks the cut. Every visible frame has the same physical scale.
      emerge = (w, from) => {
        this[w].visible = beat.age >= from;
      },
      arrive = (w, at) => once('light:' + w, at, () => atBody('send', w, { duration: 0.5 }));
    this.a.position.copy(A);
    this.b.position.copy(B);
    this.a.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
    this.b.rotation.y = this.a.rotation.y + Math.PI;
    // Each side strikes when its move comes and reels when it is struck. Whoever was put down
    // stays down, and the player's SloppyMon jumps for joy over a win.
    const mood = {
      a: this.down.a ? 'faint' : this.won ? 'happy' : 'idle',
      b: this.down.b ? 'faint' : 'idle',
    };
    if (beat) {
      const me = beat.side === 'foe' ? 'b' : 'a';
      if (scoredBeat(beat)) {
        directMove(this, beat, prev, base, mid, tall, mood, cues, once);
      } else if (beat.kind === 'faint') {
        this.down[me] = true;
        mood[me] = 'faint';
        once('fall', 0.3, () => atBody('faint', me, { duration: 0.7 }));
        if (beat.age > 0.82) this[me].visible = false;
      } else if (beat.kind === 'send') {
        once('out', 0, () => {
          this.setActor(me, (me === 'a' ? beat.own : beat.foe).species);
          if (me === 'b' && Number.isFinite(beat.foe.level)) this.foeLevel = beat.foe.level;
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
        const lands = ballLands(),
          opens = lands + breakout(beat.shakes),
          // The ball turns its number plate to the camera, wherever the camera stands.
          face = () => {
            const eye = this.cast.worldToLocal(this.cam.position.clone()),
              at = mid('b');
            return Math.atan2(eye.x - at.x, eye.z - at.z);
          };
        once('throw', BALL.release, () =>
          this.effects.play('ball', {
            from: this.cast.worldToLocal(ballHand(red)),
            to: mid('b'),
            size: tall('b'),
            duration: BALL.fly,
            face: face(),
          }),
        );
        once('shut', lands, () => {
          beat.lidLead = this.effects.play('catch', {
            to: mid('b'),
            size: tall('b'),
            ground: B.y,
            duration: BALL.shut,
            shakes: beat.shakes,
            held: beat.caught,
            face: face(),
          });
        });
        // The red light takes it into the ball; if the ball does not hold, it bursts out again.
        if (beat.age > lands + 0.15 * BALL.shut) this.b.visible = false;
        const bodyAt = opens + (beat.lidLead || 0);
        if (!beat.caught && beat.age > bodyAt) this.b.visible = true;
      } else if (beat.kind === 'item') {
        if (beat.index === undefined || beat.index === beat.active)
          once('mend', 0.1, () => atBody('heal', 'a', { duration: 0.8 }));
      } else if (beat.kind === 'heal') {
        once('mend', 0, () => atBody('heal', me, { duration: 0.7 }));
      } else if (beat.kind === 'hurt') {
        if (beat.age < 0.45 && !this.down[me]) mood[me] = 'hurt';
      } else if (beat.kind === 'arrive') {
        const release = BALL.release;
        arrive('a', release);
        emerge('a', release + 0.12);
        if (beat.trainer) {
          arrive('b', release);
          emerge('b', release + 0.12);
        }
      }
    }
    this.effects.update(t, dt, beat?.clock ? beat.age - prev : null);
    this.shadows[0].position.set(this.a.position.x, 0.031 + this.lift.a, this.a.position.z);
    this.shadows[1].position.set(this.b.position.x, 0.031 + this.lift.b, this.b.position.z);
    this.shadows[0].visible = this.a.visible;
    this.shadows[1].visible = this.b.visible;
    animateActor(this.a, t, 0, mood.a, cues.a);
    animateActor(this.b, t + 1.4, 0, mood.b, cues.b);
    this.encounterAge += dt;
    // Fit real footprints and vertical outlines independently. Cut on a send-out rather
    // than easing through the giant replacement.
    if (!this.shot || this.shot.aspect !== aspect) {
      // Reserve a borrowable silhouette before Transform; do not cut the lens at contact.
      const fit = (w) =>
        this[w].userData.fieldName === 'Ditto' ? spots.reserve[w] : this[w].userData.fit;
      const pts = shotCorners(spots, fit('a'), fit('b'), this.lift);
      this.shot = { ...duelShot(pts, aspect), pts, aspect };
    }
    let shot = this.shot;
    // A toppled rock snake or joy jump changes silhouette, not size. Union the posed
    // render bounds with the two-shot for these short beats; don't scan vertices per frame.
    if (beat?.kind === 'faint' || this.down.a || this.down.b || this.won) {
      const pts = [...shot.pts];
      this.cast.updateWorldMatrix(true, true);
      invCast.copy(this.cast.matrixWorld).invert();
      for (const actor of [this.a, this.b])
        if (actor.visible && (this.won || this.down[actor === this.a ? 'a' : 'b'])) {
          silhouette.makeEmpty();
          actor.traverse((m) => {
            if (!m.isMesh || m.userData.actorCoat || !m.geometry.boundingBox) return;
            jointTransform.multiplyMatrices(invCast, m.matrixWorld);
            silhouette.union(jointBounds.copy(m.geometry.boundingBox).applyMatrix4(jointTransform));
          });
          if (!silhouette.isEmpty())
            for (const x of [silhouette.min.x, silhouette.max.x])
              for (const y of [silhouette.min.y, silhouette.max.y])
                for (const z of [silhouette.min.z, silhouette.max.z])
                  pts.push(new T.Vector3(x, y, z));
        }
      shot = duelShot(pts, aspect);
    }
    this.cam.position.copy(shot.eye);
    this.aim.copy(shot.aim);
    this.cam.fov = shot.fov;
    // On an extreme matchup a move gets a brief optical insert on the small actor. The
    // two-shot still shows both at their true size.
    const little = tall('a') < tall('b') ? 'a' : 'b',
      other = little === 'a' ? 'b' : 'a';
    if (
      beat?.kind === 'move' &&
      beat.move !== 'Transform' &&
      (beat.side === 'foe' ? 'b' : 'a') === little &&
      tall(little) <= 0.6 &&
      tall(other) > 7 * tall(little)
    ) {
      this.aim.copy(mid(little));
      const distance = this.cam.position.distanceTo(this.aim),
        half = (shot.fov * Math.PI) / 360,
        wanted = Math.atan((tall(little) * 4.1) / Math.max(0.2, distance));
      this.cam.fov = (360 / Math.PI) * Math.max(half * 0.22, Math.min(half, wanted));
    }
    this.cam.updateProjectionMatrix();
    this.cam.position.x += Math.sin(t * 61) * 0.012 * this.effects.shake;
    if (this.field) {
      this.cast.updateMatrixWorld(true);
      this.cast.localToWorld(this.cam.position);
      this.cast.localToWorld(this.aim);
      this.cam.position.y = Math.max(
        this.cam.position.y,
        this.field.ground(this.cam.position.x, this.cam.position.z) + 0.24,
      );
    }
    this.cam.lookAt(this.aim);
    // A narrow command/arrival shot otherwise loses both members beyond the right
    // edge. Widen only the lens for a paired cast; never move the validated eye, grow a
    // combatant, or change the regular action and free-roam cameras.
    if(this.partnerActor?.visible && aspect<.9 && (!beat || ['arrive','text','cheer'].includes(beat.kind))){
      this.cam.updateMatrixWorld(true);
      let tan=Math.tan(this.cam.fov*Math.PI/360);
      const eye=this.cam.matrixWorldInverse,p=new T.Vector3();
      for(const g of [this.trainerActor,this.partnerActor]){
        g.getWorldPosition(p).applyMatrix4(eye);
        const depth=Math.max(.2,-p.z-.24),h=g.userData.height*g.scale.y;
        tan=Math.max(tan,(Math.abs(p.x)+.33)/(depth*aspect*.90),(p.y+h)/(depth*.78));
      }
      this.cam.fov=Math.min(120,Math.atan(tan)*360/Math.PI);this.cam.updateProjectionMatrix();
    }
    return this.cam;
  }
}
