import * as T from 'three';
import { makePerson, makeCreature, animateActor } from './art/actors.js';
import { height, buildings } from './atlas.js';
import { interiorFor } from './interiors.js';
import { shadow } from './encounter-scene.js';
import { fitCreature } from './scale.js';
const cuts = [
  [
    'Route 1 · Pallet outskirts',
    'Professor Oak',
    'Wait! That grass is full of wild Pokémon. A trainer shouldn’t take the first step alone.',
  ],
  [
    'Route 1 · The first meeting',
    'Field notes',
    'A yellow shape shoots from the grass. Oak makes one quick throw. For a moment, even the birds go quiet.',
  ],
  [
    'Pallet Town · Oak’s Laboratory',
    'Blue',
    'Gramps, you said you had a Pokémon for me! That Eevee on the table? I’ll take it.',
  ],
  [
    'Pallet Town · A different partner',
    'Professor Oak',
    'Well, that leaves the one we met on the trail. Pikachu has a mind of its own. Think you two could travel together?',
  ],
  [
    'Pallet Town · The journey begins',
    'Field notes',
    'Pikachu slips straight back out of its Poké Ball. It looks up at you, then at the open door. Some partners would rather walk.',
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
    this.inside.background = new T.Color('#c0c5af');
    this.inside.add(new T.HemisphereLight('#fffada', '#b8b79b', 2.25));
    const sun = new T.DirectionalLight('#ffe4b7', 2.16);
    sun.position.set(-5, 9, 6);
    this.inside.add(sun);
    this.inside.add(interiorFor(buildings.find((b) => b.id === 'oak-lab')).obj);
    this.actors = Object.fromEntries(
      ['red', 'oak', 'blue', 'Pikachu', 'Eevee'].map((k) => {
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
    // A ball that sits in a hand, beside a Pikachu at its canon 0.4 m.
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
      '<div class="pro-top"><span>KANTO FIELD FILMS &nbsp;/&nbsp; PICTURE 01</span><button class="pro-skip">Skip opening</button></div><article><p class="pro-kicker"></p><h2></h2><p class="pro-line"></p><div class="pro-foot"><span></span><button class="pro-next"></button></div></article>';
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
          : 'Set out with Pikachu  →'
        : 'Next scene  →';
    this.elapsed = 0;
    if (this.phase === 1) this.sound.fx('ball');
    else if (this.phase === 4) this.sound.fx('buddy');
    else this.sound.fx('talk');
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
      const pos = (k, x, z, rot, move) => this.place(k, true, sc, x, z, height(x, z), rot, move);
      if (phase === 0) {
        pos('red', -1.22, 74.5, 0.62, 0);
        pos('oak', 0.52, 75.75, -2.23, 0);
        pos('Pikachu', 1.55, 72.7, -0.31, 0);
      } else {
        pos('red', -1.46, 74.7, 0.94, 0);
        pos('oak', 0.0, 74.1, 2.22, 0);
        const f = 1 - Math.exp(-t * 2.1);
        pos('Pikachu', 1.75 - 0.4 * f, 72.1 + 0.75 * f, -0.66, 0.5);
      }
      this.place('blue', false);
      this.place('Eevee', false);
      let h = height(xx, zz);
      this.cam.position.set(-2.6 + wave, h + (portrait ? 2.15 : 1.72), 79 + (portrait ? 1.5 : 0));
      this.cam.lookAt(0.18, h + 0.82, 73.7);
      if (phase === 1) {
        sc.add(this.ball);
        this.ball.visible = true;
        const u = Math.min(1, t / 1.25);
        this.ball.position.set(
          0.04 + 1.34 * u,
          h + 0.85 + Math.sin(u * Math.PI) * 1.25 - u * 0.57,
          74.1 - u * 1.13,
        );
      } else this.ball.visible = false;
      w.sets.update(xx, zz, t, reduced);
      w.land.update(xx, zz, t, this.cam, w.sun, 0.99, 0.06, w.fog.color, reduced);
      w.finish.render(w.scene, this.cam);
    } else {
      const pos = (k, on, x, z, y, rot, move = 0, mood) =>
        this.place(k, on, sc, x, z, y, rot, move, mood);
      // Oak stands beside the table with Blue, then steps clear of Red for the last two scenes.
      if (phase === 2) pos('oak', true, -1.3, -1.85, 0.06, 0.55);
      else pos('oak', true, -2.3, -1.2, 0.06, 0.95);
      pos('blue', phase === 2, 1.2, -1.6, 0.06, -0.32, 0.06);
      pos('Eevee', phase === 2, 0.75, -2.68, 1.22, 0.28);
      pos('red', true, phase === 2 ? -0.52 : -0.65, 0.35, 0.06, phase === 2 ? 2.86 : 1.15);
      pos(
        'Pikachu',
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
      w.finish.render(sc, this.cam);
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
