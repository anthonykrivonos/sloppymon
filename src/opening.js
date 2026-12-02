import * as T from 'three';
import { makePerson, makeCreature, animateActor } from './art/actors.js';
import { height, buildings } from './atlas.js';
import { interiorFor } from './interiors.js';
import { shadow } from './encounter-scene.js';
import { fitCreature } from './scale.js';
import { lightRoom } from './render/light.js';
import { ballHand } from './trainer-acting.js';
import { BALL } from './turn.js';
const cuts = [
  [
    'Route 1 · Pallet outskirts',
    'Professor Oak',
    'Wait! That grass is full of wild Sloppymon. A trainer shouldn’t take the first step alone.',
  ],
  [
    'Route 1 · The first meeting',
    'Field notes',
    'A yellow shape shoots from the grass. Oak makes one quick throw. For a moment, even the birds go quiet.',
  ],
  [
    'Pallet Town · Oak’s Laboratory',
    'Blue',
    'Gramps, you said you had a Sloppymon for me! That Eevee on the table? I’ll take it.',
  ],
  [
    'Pallet Town · A different partner',
    'Professor Oak',
    'Well, that leaves the one we met on the trail. Ickatchu has a mind of its own. Think you two could travel together?',
  ],
  [
    'Pallet Town · The journey begins',
    'Field notes',
    'Ickatchu slips straight back out of its Sloppy Ball. It looks up at you, then at the open door. Some partners would rather walk.',
  ],
];
export class Opening {
  constructor(world, root, sound, onEnd) {
    this.world = world;
    this.root = root;
    this.sound = sound;
    this.end = onEnd;
    this.active = false;
    this.cam = new T.PerspectiveCamera(40, 1, 0.09, 1000);
  }
  init() {
    if (this.outdoor) return;
    this.outdoor = new T.Group();
    this.inside = new T.Scene();
    lightRoom(this.inside, this.world.low);
    this.inside.add(interiorFor(buildings.find((b) => b.id === 'oak-lab')).obj);
    this.actors = Object.fromEntries(
      ['red', 'oak', 'blue', 'Ickatchu', 'Eevee'].map((k) => {
        const creature = k[0] === k[0].toUpperCase(),
          g = creature ? makeCreature(k) : makePerson(k);
        return [k, { g, s: shadow(creature ? fitCreature(g, k).radius * 1.5 : 0.66) }];
      }),
    );
    this.ball = new T.Group();
    for (const [begin, color] of [
      [0, '#c75649'],
      [Math.PI / 2, '#fff0da'],
    ])
      this.ball.add(
        new T.Mesh(
          new T.SphereGeometry(0.125, 16, 12, 0, Math.PI * 2, begin, Math.PI / 2),
          new T.MeshStandardMaterial({ color }),
        ),
      );
    const m = new T.Mesh(
      new T.CylinderGeometry(0.127, 0.127, 0.026, 16),
      new T.MeshStandardMaterial({ color: '#394748' }),
    );
    this.ball.add(m);
    // A ball that sits in a hand, beside a Ickatchu at its canon 0.4 m.
    this.ball.scale.setScalar(0.62);
  }
  open(hasSave) {
    if (this.active) return;
    this.init();
    this.hasSave = hasSave;
    this.active = true;
    this.phase = 0;
    this.root.inert = true;
    this.root.style.visibility = 'hidden';
    const d = document.createElement('section');
    d.className = 'prologue';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', 'The Yellow prologue');
    d.innerHTML =
      '<div class="pro-top"><span>Sloppymon YELLOW &nbsp;/&nbsp; OPENING</span><button class="pro-skip">Skip opening</button></div><article><p class="pro-kicker"></p><h2></h2><p class="pro-line"></p><div class="pro-foot"><span></span><button class="pro-next"></button></div></article>';
    document.getElementById('game').appendChild(d);
    this.el = d;
    d.querySelector('.pro-skip').onclick = () => this.close(false);
    d.querySelector('.pro-next').onclick = () => this.next();
    this.press = (e) => {
      if (
        e.code === 'Escape' ||
        (['Enter', 'Space', 'KeyE'].includes(e.code) &&
          !(e.code === 'Enter' && document.activeElement?.className === 'pro-skip'))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        e.code === 'Escape' ? this.close(false) : this.next();
      }
    };
    window.addEventListener('keydown', this.press, true);
    this.world.scene.add(this.outdoor);
    this.world.red.visible =
      this.world.buddy.visible =
      this.world.sh.visible =
      this.world.psh.visible =
        false;
    this.world.npcs.forEach((n) => {
      if (n.obj) n.obj.visible = n.shadow.visible = false;
    });
    this.world.wild.forEach((n) => {
      if (n.obj) n.obj.visible = n.shadow.visible = false;
    });
    this.show();
    d.querySelector('.pro-next').focus();
  }
  next() {
    if (this.phase >= cuts.length - 1) return this.close(!this.hasSave);
    this.phase++;
    this.show();
  }
  show() {
    const [k, n, line] = cuts[this.phase],
      q = (s) => this.el.querySelector(s);
    q('.pro-kicker').textContent = k;
    q('h2').textContent = n;
    q('.pro-line').textContent = line;
    q('.pro-foot span').textContent = '0' + (this.phase + 1) + '   /   05';
    q('.pro-next').textContent =
      this.phase === 4
        ? this.hasSave
          ? 'Return to title'
          : 'Set out with Ickatchu  →'
        : 'Next scene  →';
    this.elapsed = 0;
    this.release = null;
    if (this.phase === 4) this.sound.fx('buddy');
    else if (this.phase !== 1) this.sound.fx('talk'); // the throw sounds at release
  }
  place(k, on, sc, x, z, y, face, moving, mood = 'idle') {
    const { g, s } = this.actors[k];
    g.visible = s.visible = on;
    if (!on) return;
    if (g.parent !== sc) sc.add(g, s);
    g.position.set(x, y, z);
    g.rotation.y = face;
    s.position.set(x, y + 0.045, z);
    animateActor(g, this.elapsed + k.length * 0.32, moving, mood);
  }
  frame(dt, reduced) {
    const w = this.world,
      t = (this.elapsed += dt),
      phase = this.phase,
      field = phase < 2,
      sc = field ? this.outdoor : this.inside,
      portrait = w.cam.aspect < 0.85,
      wave = reduced ? 0 : Math.sin(t * 0.45) * 0.1;
    this.cam.aspect = w.cam.aspect;
    this.cam.fov = portrait ? 48 : 39;
    this.cam.updateProjectionMatrix();
    let xx, zz;
    if (field) {
      xx = -1.0;
      zz = 74;
      const pos = (k, x, z, rot, move, mood) =>
        this.place(k, true, sc, x, z, height(x, z), rot, move, mood);
      if (phase === 0) {
        pos('red', -1.22, 74.5, 0.62, 0);
        pos('oak', 0.52, 75.75, -2.23, 0, reduced ? 'idle' : 'talk');
        pos('Ickatchu', 1.55, 72.7, -0.31, 0);
      } else {
        pos('red', -1.46, 74.7, 0.94, 0);
        pos('oak', 0.0, 74.1, 2.22, 0, !reduced && t < 0.94 ? 'throw' : 'idle');
        const f = 1 - Math.exp(-t * 2.1);
        pos('Ickatchu', 1.75 - 0.4 * f, 72.1 + 0.75 * f, -0.66, 0.5);
      }
      this.place('blue', false);
      this.place('Eevee', false);
      let h = height(xx, zz);
      this.cam.position.set(-2.6 + wave, h + (portrait ? 2.15 : 1.72), 79 + (portrait ? 1.5 : 0));
      this.cam.lookAt(0.18, h + 0.82, 73.7);
      if (phase === 1) {
        sc.add(this.ball);
        this.ball.visible = true;
        const start = reduced ? 0 : BALL.release;
        if (t < start) this.ball.position.copy(ballHand(this.actors.oak.g));
        else {
          if (!this.release) {
            this.release = ballHand(this.actors.oak.g);
            this.sound.fx('ball');
          }
          const u = Math.min(1, (t - start) / 0.95),
            end = this.actors.Ickatchu.g.position;
          this.ball.position.copy(this.release).lerp(end, u);
          this.ball.position.y += 0.22 * u;
          if (!reduced) this.ball.position.y += 3.2 * u * (1 - u);
        }
      } else this.ball.visible = false;
      w.daylight.update(0, xx, h, zz);
      w.sets.update(xx, zz, t, reduced);
      w.land.update(xx, zz, t, this.cam, w.sun, 0.99, 0.06, w.fog.color, reduced);
      w.finish.render(w.scene, this.cam);
    } else {
      const pos = (k, on, x, z, y, rot, move = 0, mood) =>
        this.place(k, on, sc, x, z, y, rot, move, mood);
      // Oak stands beside the table with Blue, then steps clear of Red for the last two scenes.
      if (phase === 2) pos('oak', true, -1.3, -1.85, 0.06, 0.55);
      else pos('oak', true, -2.3, -1.2, 0.06, 0.95, 0, phase === 3 && !reduced ? 'talk' : 'idle');
      pos('blue', phase === 2, 1.2, -1.6, 0.06, -0.32, 0.06, reduced ? 'idle' : 'talk');
      pos('Eevee', phase === 2, 0.75, -2.68, 1.22, 0.28);
      pos('red', true, phase === 2 ? -0.52 : -0.65, 0.35, 0.06, phase === 2 ? 2.86 : 1.15);
      pos(
        'Ickatchu',
        phase !== 2,
        0.53,
        phase === 4 ? 0.78 : -0.53,
        0.06,
        phase === 4 ? -0.64 : -0.83,
        0,
        phase === 4 ? 'happy' : 'idle',
      );
      sc.add(this.ball);
      this.ball.visible = true;
      this.ball.position.set(
        phase === 4 ? 0.69 : -0.41,
        phase === 4 ? 0.143 : 1.243,
        phase === 4 ? 0.4 : -2.68,
      );
      this.cam.position.set(
        phase === 2 ? -2.62 : 1.42 + wave,
        phase === 2 ? 2.25 : 1.4,
        phase === 2 ? 5.28 : 4.58 + (portrait ? 1.1 : 0),
      );
      this.cam.lookAt(0.05, phase === 2 ? 0.88 : 0.69, phase === 2 ? -1.28 : 0.0);
      w.finish.render(sc, this.cam, null, 0);
    }
  }
  close(begin) {
    if (!this.active) return;
    this.active = false;
    window.removeEventListener('keydown', this.press, true);
    this.el.remove();
    this.root.inert = false;
    this.root.style.visibility = '';
    this.world.scene.remove(this.outdoor);
    this.world.red.visible =
      this.world.sh.visible =
      this.world.buddy.visible =
      this.world.psh.visible =
        true;
    this.world.resetCamera();
    this.end(begin);
  }
}
