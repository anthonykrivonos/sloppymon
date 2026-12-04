import * as T from 'three';
import { makeCreature, animateActor } from './art/actors.js';
import { performer } from './cast/performer.js';
import { storyCard } from './cast/identity.js';
import { actorContact } from './field-contact.js';
import { height } from './atlas.js';
import { shadow } from './encounter-scene.js';
import { fitCreature } from './scale.js';
import { ballHand } from './trainer-acting.js';
import { BALL, readSeconds } from './turn.js';
import { requiredBeat } from './presentation/required-beat.js';
import { starterBall } from './story/pallet-lab.js';
import { personName } from './locales/names/index.js';
import { copy } from './locales/ui/index.js';

// Original staging, not a recreation of cartridge frames. New Game reaches this scene on
// foot, with an empty party. The same short scene can be previewed separately from the title.
const cuts = [
  [
    copy('opening.areaGrass'),
    personName('Professor Oak'),
    copy('opening.oakWarning'),
  ],
  [
    copy('opening.areaRoute1'),
    copy('opening.wildPikachu'),
    copy('opening.oakCatch'),
  ],
];
// Each cut is where it takes place (for the dialogue inventory; never shown), who speaks and
// the line. The picture is the 3D world through this scene's own camera. The words are in the
// game's shared text window (src/interface.js, `scene`): who speaks on the speaker tab, the
// line printed letter by letter, and the window's own ▼ as the one control. The interface
// offers the ▼ only when the cut on screen has been played and its line is printed.
/** Seconds of Oak's throw after its release: the ball's flight to the Pikachu. */
const THROW = 0.95;
/**
 * Seconds each of the two cuts must play before its Continue answers: long enough to read its
 * line, and for the second also Oak's whole throw.
 */
export function openingBeatSeconds(phase) {
  const read = readSeconds(cuts[phase][2]);
  return phase === 1 ? Math.max(read, BALL.release + THROW) : read;
}
export const openingCuts = cuts.length;
/**
 * How the scene is framed for a screen: `aspect` is its width over its height, `height` its
 * height in CSS pixels (0 when unknown). The actors stand about three metres across (Red, Oak
 * and the Pikachu that runs in), and the text window lies over the bottom of the picture.
 *   upright  a phone held upright shows a narrow strip: the camera stands further back, so
 *            that nobody is cut by the sides;
 *   lift     a phone held sideways is so low that the text window covers the lower third,
 *            where everybody stood: the picture is moved up by this share of its height.
 */
export function openingView(aspect, height = 0) {
  const upright = aspect < 0.85,
    low = !upright && height > 0 && height < 480;
  return {
    upright,
    fov: upright ? 48 : 39,
    rise: upright ? 2.5 : 1.72, // the camera above the ground
    z: upright ? 83.6 : 79,
    lift: low ? 0.2 : 0,
  };
}
export class Opening {
  /** `ui` is the interface (src/interface.js): scene(view | null) and scening(). */
  constructor(world, root, sound, onPreviewEnd, ui) {
    Object.assign(this, { world, root, sound, onPreviewEnd, ui, active: false });
    this.cam = new T.PerspectiveCamera(40, 1, 0.09, 1000);
  }
  init() {
    if (this.outdoor) return;
    this.outdoor = new T.Group();
    this.actors = Object.fromEntries(
      ['red', 'oak', 'Pikachu'].map((k) => {
        const g = k === 'Pikachu' ? makeCreature(k) : performer(storyCard(k));
        const s = shadow(k === 'Pikachu' ? fitCreature(g, k).radius * 1.5 : 0.66);
        this.outdoor.add(g, s);
        return [k, { g, s }];
      }),
    );
    this.ball = starterBall();
    this.ball.scale.setScalar(0.62);
    this.outdoor.add(this.ball);
  }
  open(afterCatch = null) {
    if (this.active) return;
    this.init();
    this.after = afterCatch;
    this.caughtCue = false;
    this.sound.music.clearEvents();
    this.active = true;
    this.phase = 0;
    this.world.scene.add(this.outdoor);
    this.world.red.visible =
      this.world.buddy.visible =
      this.world.sh.visible =
      this.world.psh.visible =
        false;
    for (const n of [...this.world.npcs, ...this.world.wild])
      if (n.obj) n.obj.visible = n.shadow.visible = false;
    this.show();
  }
  /** 'pending' while the cut on screen is still playing, then 'finished'. */
  get state() {
    return this.active ? this.beat.state : null;
  }
  next() {
    if (!this.active || !this.beat.finished) return false;
    if (this.phase === 1 && !this.caughtCue) return false; // the ball has not landed yet
    if (this.phase === cuts.length - 1) this.close();
    else {
      this.phase++;
      this.show();
    }
    return true;
  }
  /** What the text window is asked to show: this cut's line, and whether its ▼ may answer. */
  present() {
    const [, name, line] = cuts[this.phase],
      played = this.beat.finished && (this.phase !== 1 || this.caughtCue);
    this.ui.scene({
      key: 'opening:' + this.phase,
      name,
      text: line,
      typed: true,
      hurry: true,
      // One control: the window's own ▼, named for what it does. It is held back until the cut
      // on screen has been played: there is no way to leave a cut early.
      ready: played,
      more: {
        id: 'next',
        label: this.phase
          ? this.after
            ? copy('opening.followOak')
            : copy('opening.returnToTitle')
          : copy('opening.lookAtGrass'),
      },
      act: () => this.next(),
    });
    this.offered = played;
  }
  show() {
    this.musicScene = this.phase === 0 ? 'oak-warning' : 'oak-capture';
    this.elapsed = 0;
    this.release = null;
    this.beat = requiredBeat(openingBeatSeconds(this.phase));
    this.present();
    // The demonstration is a fight in the original: it opens with the call of the wild one
    // (number 25 in the register).
    if (this.phase === 1) this.sound.cry?.(25, 'cry.wild');
  }
  frame(dt) {
    // The scene has its own Red, Oak and Pikachu. On a new journey it opens in the middle of a
    // frame of the field, which is then drawn once more and shows the player again; so the
    // field's own figures are put away on every frame of the scene, not only when it opens.
    const field = this.world;
    for (const part of [field.red, field.buddy, field.sh, field.psh]) if (part) part.visible = false;
    this.beat.step(dt);
    // Whatever else closed the text window, a scene in progress is never left without it; and
    // its ▼ is offered from the frame the cut has been played.
    if (!this.ui.scening() || (!this.offered && this.beat.finished && (this.phase !== 1 || this.caughtCue)))
      this.present();
    const w = this.world,
      t = (this.elapsed += dt),
      throwing = this.phase === 1,
      view = openingView(w.cam.aspect, this.root?.clientHeight || 0);
    const put = (k, x, z, rot, moving = 0, mood = 'idle', on = true) => {
      const { g, s } = this.actors[k];
      g.visible = s.visible = on;
      g.position.set(x, k === 'Pikachu' ? actorContact(x, z) : height(x, z), z);
      g.rotation.y = rot;
      s.position.copy(g.position);
      s.position.y += 0.045;
      if (on) animateActor(g, t + k.length * 0.32, moving, mood);
    };
    this.cam.aspect = w.cam.aspect;
    this.cam.fov = view.fov;
    // The picture moved up from under the text window (see openingView).
    if (view.lift) this.cam.setViewOffset(1000 * this.cam.aspect, 1000, 0, 1000 * view.lift, 1000 * this.cam.aspect, 1000);
    else if (this.cam.view) this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
    const h = height(-1, 74),
      start = BALL.release,
      duration = THROW;
    put('red', -1.34, 74.66, 0.9);
    put(
      'oak',
      throwing ? 0 : 0.52,
      throwing ? 74.1 : 75.75,
      throwing ? 2.22 : -2.23,
      0,
      throwing && t < 0.94 ? 'throw' : throwing ? 'idle' : 'talk',
    );
    const f = 1 - Math.exp(-2.1 * Math.min(t, start + duration));
    put(
      'Pikachu',
      1.75 - 0.4 * f,
      72.1 + 0.75 * f,
      -0.66,
      0.5,
      'idle',
      throwing && t < start + duration,
    );
    this.ball.visible = throwing;
    if (throwing) {
      if (t < start) this.ball.position.copy(ballHand(this.actors.oak.g));
      else {
        if (!this.release) {
          this.release = ballHand(this.actors.oak.g);
          this.sound.play?.('oak.ball');
        }
        const u = Math.min(1, (t - start) / duration);
        if (u === 1 && !this.caughtCue) {
          this.playCatchCue();
          if (this.beat.finished) this.present();
        }
        this.ball.position.copy(this.release).lerp(this.actors.Pikachu.g.position, u);
        this.ball.position.y += 0.09 * u + 3.2 * u * (1 - u);
      }
    }
    this.cam.position.set(-2.6 + 0.1 * Math.sin(t * 0.45), h + view.rise, view.z);
    this.cam.lookAt(0.18, h + 0.82, 73.7);
    w.daylight.update(0, -1, h, 74);
    w.sets.update(-1, 74, t);
    w.land.update(-1, 74, t, this.cam, w.sun, 0.99, 0.06, w.fog.color);
    w.finish.render(w.scene, this.cam);
  }
  playCatchCue() {
    this.caughtCue = true;
    // The ball closes, then the jingle. Oak's catch does not register in the player's Dex.
    if (this.sound.play) {
      this.sound.play('oak.poof');
      this.sound.play('battle.caught', { after: true });
    } else this.sound.music.events(['SFX_CAUGHT_MON']);
  }
  // Reached only from next(), after the last cut has played, so the catch has been shown and
  // its cue has sounded exactly once.
  close() {
    if (!this.active) return;
    const done = this.after || this.onPreviewEnd;
    this.active = false;
    this.after = null;
    this.ui.scene(null); // hands the text window back
    this.world.scene.remove(this.outdoor);
    this.world.red.visible = this.world.sh.visible = true;
    this.world.resetCamera();
    done();
  }
}
