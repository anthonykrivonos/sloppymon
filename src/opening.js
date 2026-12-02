import * as T from 'three';
import { makeCreature, animateActor } from './art/actors.js';
import { performer } from './cast/performer.js';
import { storyCard } from './cast/identity.js';
import { actorContact } from './field-contact.js';
import { height } from './atlas.js';
import { shadow } from './encounter-scene.js';
import { fitCreature } from './scale.js';
import { ballHand } from './trainer-acting.js';
import { BALL } from './turn.js';
import { starterBall } from './story/pallet-lab.js';

// Original staging, not a recreation of cartridge frames. New Game reaches this scene on
// foot, with an empty party. The same short scene can be previewed separately from the title.
const cuts = [
  [
    'Pallet Town · Northern grass',
    'Professor Oak',
    'Hold on a moment. You haven’t a Pokémon to protect you out here. Come back from the grass.',
  ],
  [
    'Pallet Town · At the edge of Route 1',
    'Wild Pikachu',
    'The grass shakes. A Pikachu darts toward you! Oak throws one Poké Ball and catches it. He takes you back to his laboratory.',
  ],
];
export class Opening {
  constructor(world, root, sound, onPreviewEnd) {
    Object.assign(this, { world, root, sound, onPreviewEnd, active: false });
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
    this.root.inert = true;
    this.root.style.visibility = 'hidden';
    const d = document.createElement('section');
    d.className = 'prologue';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute(
      'aria-label',
      afterCatch ? 'SloppyMon · Oak at the northern grass' : 'SloppyMon · Northern grass preview',
    );
    d.innerHTML =
      '<div class="pro-top"><span>SloppyMon &nbsp;/&nbsp; PALLET TOWN</span><button class="pro-skip"></button></div><article><p class="pro-kicker"></p><h2></h2><p class="pro-line"></p><div class="pro-foot"><span></span><button class="pro-next"></button></div></article>';
    document.getElementById('game').appendChild(d);
    this.el = d;
    const skip = d.querySelector('.pro-skip');
    skip.textContent = afterCatch ? 'Skip animation · follow Oak' : 'Return to title';
    skip.onclick = () => this.close();
    d.querySelector('.pro-next').onclick = () => this.next();
    this.press = (e) => {
      if (e.code !== 'KeyE') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) this.next();
    };
    // interface.js already handles Return, Space, Z, Escape, Tab and the chosen button.
    window.addEventListener('keydown', this.press, true);
    this.world.scene.add(this.outdoor);
    this.world.red.visible =
      this.world.buddy.visible =
      this.world.sh.visible =
      this.world.psh.visible =
        false;
    for (const n of [...this.world.npcs, ...this.world.wild])
      if (n.obj) n.obj.visible = n.shadow.visible = false;
    this.show();
    d.querySelector('.pro-next').focus();
  }
  next() {
    if (this.phase === 1) return this.close();
    this.phase++;
    this.show();
  }
  show() {
    const [area, name, line] = cuts[this.phase],
      q = (s) => this.el.querySelector(s);
    q('.pro-kicker').textContent = area;
    q('h2').textContent = name;
    q('.pro-line').textContent = line;
    q('.pro-foot span').textContent = `${this.phase + 1} / ${cuts.length}`;
    q('.pro-next').textContent = this.phase
      ? this.after
        ? 'Follow Oak to the lab'
        : 'Return to title'
      : 'Look at the grass';
    this.musicScene = this.phase === 0 ? 'oak-warning' : 'oak-capture';
    this.elapsed = 0;
    this.release = null;
    if (!this.phase) this.sound.fx('talk');
  }
  frame(dt, reduced) {
    const w = this.world,
      t = (this.elapsed += dt),
      throwing = this.phase === 1,
      portrait = w.cam.aspect < 0.85;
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
    this.cam.fov = portrait ? 48 : 39;
    this.cam.updateProjectionMatrix();
    const h = height(-1, 74),
      start = reduced ? 0 : BALL.release,
      duration = reduced ? 0.18 : 0.95;
    put('red', -1.34, 74.66, 0.9);
    put(
      'oak',
      throwing ? 0 : 0.52,
      throwing ? 74.1 : 75.75,
      throwing ? 2.22 : -2.23,
      0,
      !reduced && throwing && t < 0.94 ? 'throw' : throwing ? 'idle' : 'talk',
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
          this.sound.fx('ball');
        }
        const u = Math.min(1, (t - start) / duration);
        if (u === 1 && !this.caughtCue) this.playCatchCue();
        this.ball.position.copy(this.release).lerp(this.actors.Pikachu.g.position, u);
        this.ball.position.y += 0.09 * u + (reduced ? 0 : 3.2 * u * (1 - u));
      }
    }
    this.cam.position.set(
      -2.6 + (reduced ? 0 : 0.1 * Math.sin(t * 0.45)),
      h + (portrait ? 2.15 : 1.72),
      portrait ? 80.5 : 79,
    );
    this.cam.lookAt(0.18, h + 0.82, 73.7);
    w.daylight.update(0, -1, h, 74);
    w.sets.update(-1, 74, t, reduced);
    w.land.update(-1, 74, t, this.cam, w.sun, 0.99, 0.06, w.fog.color, reduced);
    w.finish.render(w.scene, this.cam);
  }
  playCatchCue() {
    this.caughtCue = true;
    this.sound.music.events(['SFX_CAUGHT_MON']); // Oak's catch does not register in the player's Dex.
  }
  close() {
    if (!this.active) return;
    if (this.after && !this.caughtCue) this.playCatchCue();
    const done = this.after || this.onPreviewEnd;
    this.active = false;
    this.after = null;
    window.removeEventListener('keydown', this.press, true);
    this.el.remove();
    this.root.inert = false;
    this.root.style.visibility = '';
    this.world.scene.remove(this.outdoor);
    this.world.red.visible = this.world.sh.visible = true;
    this.world.resetCamera();
    done();
  }
}
