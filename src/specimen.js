import * as T from 'three';
import { makeCreature, animateActor } from './art/actors.js';
import { SPECIES, BIOMES } from './core/content.js';
import { pokedexHeight } from './scale.js';
import { setupPicture } from './render/light.js';
import { warmSurfaces } from './render/surfaces.js';
const ordered =
  'Bulbasaur Ivysaur Venusaur Charmander Charmeleon Charizard Squirtle Wartortle Blastoise Caterpie Metapod Butterfree Weedle Kakuna Beedrill Pidgey Pidgeotto Pidgeot Rattata Raticate Spearow Fearow Ekans Arbok Pikachu Raichu Sandshrew Sandslash Nidoran♀ Nidorina Nidoqueen Nidoran♂ Nidorino Nidoking Clefairy Clefable Vulpix Ninetales Jigglypuff Wigglytuff Zubat Golbat Oddish Gloom Vileplume Paras Parasect Venonat Venomoth Diglett Dugtrio Meowth Persian Psyduck Golduck Mankey Primeape Growlithe Arcanine Poliwag Poliwhirl Poliwrath Abra Kadabra Alakazam Machop Machoke Machamp Bellsprout Weepinbell Victreebel Tentacool Tentacruel Geodude Graveler Golem Ponyta Rapidash Slowpoke Slowbro Magnemite Magneton Farfetch’d Doduo Dodrio Seel Dewgong Grimer Muk Shellder Cloyster Gastly Haunter Gengar Onix Drowzee Hypno Krabby Kingler Voltorb Electrode Exeggcute Exeggutor Cubone Marowak Hitmonlee Hitmonchan Lickitung Koffing Weezing Rhyhorn Rhydon Chansey Tangela Kangaskhan Horsea Seadra Goldeen Seaking Staryu Starmie Mr._Mime Scyther Jynx Electabuzz Magmar Pinsir Tauros Magikarp Gyarados Lapras Ditto Eevee Vaporeon Jolteon Flareon Porygon Omanyte Omastar Kabuto Kabutops Aerodactyl Snorlax Articuno Zapdos Moltres Dratini Dragonair Dragonite Mewtwo Mew'
    .split(' ')
    .map((s) => s.replace('_', ' ').replace('’', "'"));
const notes = {
  Pikachu:
    'A twitch of the ears comes before the spark. When Pikachu is curious, watch the tip of its tail: it rises before the rest of its body moves.',
  Pidgey:
    'Pidgey keeps close to the trail edge. If disturbed, it kicks dust across its tracks before lifting into the trees.',
  Rattata:
    'Its whiskers touch the ground before each quick change of direction. Look for paired tooth marks on fallen nuts.',
  Mankey:
    'An amber flash in the brush often gives it away. The balance in its toes lets it spring before its opponent can settle.',
  Eevee:
    'Eevee tests an unfamiliar sound with one ear at a time. The pale collar breaks up its silhouette among dry leaves.',
  Onix: 'A string of giant boulders is not always a ridge. Fine stone powder at the base betrays an Onix that has just moved.',
  Butterfree:
    'Look under the canopy, where the air is still. The scales on its wings catch the light like pollen.',
  Starmie:
    'The outer arms turn against one another, keeping the central jewel steady even in a strong current.',
  Snorlax:
    'Grass folds outward around its resting place. Tall stems spring back only long after it moves on.',
  Mewtwo:
    'The cave is unusually still. Its long tail makes precise corrections while the rest of its body appears weightless.',
};
/** National Pokédex number, 1–151; 0 for a name outside the Kanto register. */
export const registerNumber = (s) =>
  ordered.findIndex(
    (k) =>
      k.toLowerCase().replace(/[^a-z0-9♀♂]/g, '') ===
      s.toLowerCase().replace(/[^a-z0-9♀♂]/g, ''),
  ) + 1;
export class Specimens {
  constructor(root) {
    this.root = root;
    this.cache = new Map();
    this.yaw = 0.42;
    this.pitch = 0.05;
    this.failed = false;
    this.dirty = false;
    const observer = new MutationObserver(() => this.queue());
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden'],
    });
    this.queue();
  }
  init() {
    if (this.renderer) return true;
    if (this.failed) return false;
    try {
      this.renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'low-power',
      });
      this.renderer.setClearColor(0, 0);
      // The same picture settings as the game, so a model has the colours it has in the field.
      setupPicture(this.renderer);
      warmSurfaces(this.renderer); // the Pokédex viewer has its own WebGL context
      this.renderer.shadowMap.enabled = false;
      this.scene = new T.Scene();
      this.scene.add(new T.HemisphereLight('#fff3d6', '#c7d7c6', 1.9));
      for (const [c, i, x, y, z] of [
        ['#fff2d5', 2.3, -4, 7, 5],
        ['#b8dcde', 1.05, 3, 3, -3],
      ]) {
        let l = new T.DirectionalLight(c, i);
        l.position.set(x, y, z);
        this.scene.add(l);
      }
      this.camera = new T.PerspectiveCamera(33, 1, 0.01, 50);
      return true;
    } catch {
      this.failed = true;
      return false;
    }
  }
  model(name) {
    if (this.modelName === name) return;
    if (this.actor) this.scene.remove(this.actor);
    this.actor = makeCreature(name);
    this.scene.add(this.actor);
    this.modelName = name;
    const bb = new T.Box3().setFromObject(this.actor);
    this.center = bb.getCenter(new T.Vector3());
    const dims = bb.getSize(new T.Vector3());
    this.radius = Math.max(0.19, dims.y * 0.5, dims.x * 0.52, dims.z * 0.44);
  }
  draw(w, h, thumb = false, time = 0) {
    const r = this.renderer;
    if (r.domElement.width !== w || r.domElement.height !== h) r.setSize(w, h, false);
    const pitch = thumb ? 0.14 : this.pitch,
      yaw = thumb ? 0.43 : this.yaw;
    const aspect = w / h;
    this.camera.aspect = aspect;
    const d =
      (this.radius / (Math.tan((0.5 * this.camera.fov * Math.PI) / 180) * Math.min(1, aspect))) *
      (thumb ? 1.19 : 1.3);
    this.camera.position.set(
      this.center.x + d * Math.sin(yaw) * Math.cos(pitch),
      this.center.y + d * Math.sin(pitch),
      this.center.z + d * Math.cos(yaw) * Math.cos(pitch),
    );
    this.camera.lookAt(this.center);
    this.camera.updateProjectionMatrix();
    animateActor(this.actor, time, 0, 'idle');
    r.render(this.scene, this.camera);
  }
  queue() {
    if (this.dirty || this.dialog) return;
    this.dirty = true;
    const cb = () => {
      this.dirty = false;
      if (this.dialog) return;
      const marks = [
        ...this.root.querySelectorAll('.model-portrait[data-model]:not([data-rendered])'),
      ].filter((n) => !n.closest('[hidden],[inert]'));
      if (!marks.length || !this.init()) return;
      let generated = 0;
      for (const mark of marks) {
        const name = mark.dataset.model;
        if (!this.cache.has(name)) {
          if (generated >= 2) {
            this.queue();
            continue;
          }
          this.model(name);
          this.draw(152, 152, true);
          this.cache.set(name, this.renderer.domElement.toDataURL('image/png'));
          generated++;
        }
        mark.dataset.rendered = '1';
        const img = new Image();
        img.alt = '';
        img.src = this.cache.get(name);
        mark.appendChild(img);
      }
    };
    if (window.requestIdleCallback) requestIdleCallback(cb, { timeout: 600 });
    else setTimeout(cb, 50);
  }
  open(name, reduce = false) {
    if (!Object.hasOwn(SPECIES, name) || !this.init() || this.dialog) return false;
    const spec = SPECIES[name];
    this.model(name);
    this.yaw = 0.4;
    this.pitch = 0.14;
    this.reduce = reduce;
    this.focus = document.activeElement;
    this.root.inert = true;
    const d = document.createElement('section');
    this.dialog = d;
    d.className = 'sp-backdrop';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', name + ' model study');
    d.innerHTML =
      '<article class="sp-card"><header><span>FIELD ATLAS &nbsp; / &nbsp; SPECIMEN STUDY</span><button aria-label="Close specimen viewer">×</button></header><div class="sp-layout"><div class="sp-view"><i class="sp-floor"></i><div class="sp-frame"></div><small>DRAG TO ROTATE</small></div><div class="sp-copy"><small class="sp-number"></small><h2></h2><p class="sp-types"></p><p class="sp-note"></p><div class="sp-meta"><b>RECORDED HABITAT</b><span></span></div><footer><i></i> KANTO EXPEDITIONS</footer></div></div></article>';
    document.getElementById('game').append(d);
    const sel = (s) => d.querySelector(s);
    sel('h2').textContent = name;
    sel('.sp-number').textContent =
      'KANTO REGISTER    /    Nº ' + String(registerNumber(name)).padStart(3, '0');
    sel('.sp-types').textContent = [...spec.types, `${pokedexHeight(name).toFixed(1)} m`].join(
      '  ·  ',
    );
    const habitat = Object.values(BIOMES)
      .filter((b) => b.pool.some(([n, w]) => n === name && w > 0))
      .map((b) => b.name);
    sel('.sp-note').textContent =
      notes[name] ||
      `This ${spec.types.join(' and ')}-type Pokémon is part of the original Kanto field register.${spec.evolution ? ' Under the right conditions it can evolve into ' + spec.evolution.species + '.' : ''}`;
    sel('.sp-meta span').textContent =
      habitat.join('  ·  ') || 'Special encounter, training or evolution';
    sel('.sp-frame').append(this.renderer.domElement);
    const close = () => this.close();
    sel('button').onclick = close;
    sel('button').focus();
    this.keys = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        sel('button').focus();
      } else if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.yaw += e.key === 'ArrowLeft' ? -0.13 : 0.13;
      }
    };
    window.addEventListener('keydown', this.keys, true);
    let ptr = null,
      last = 0;
    const v = sel('.sp-frame');
    v.onpointerdown = (e) => {
      ptr = [e.clientX, e.clientY];
      v.setPointerCapture(e.pointerId);
    };
    v.onpointermove = (e) => {
      if (ptr) {
        this.yaw -= (e.clientX - ptr[0]) * 0.012;
        this.pitch = Math.max(-0.4, Math.min(0.9, this.pitch + (e.clientY - ptr[1]) * 0.009));
        ptr = [e.clientX, e.clientY];
      }
    };
    v.onpointerup = v.onpointercancel = () => {
      ptr = null;
    };
    const render = (t) => {
      if (!this.dialog) return;
      const rect = v.getBoundingClientRect(),
        dt = last ? Math.min(50, t - last) : 0;
      last = t;
      if (!ptr && !reduce) this.yaw += dt * 0.00014;
      this.draw(
        Math.max(1, Math.round(rect.width)),
        Math.max(1, Math.round(rect.height)),
        false,
        t / 1000,
      );
      this.frame = requestAnimationFrame(render);
    };
    this.frame = requestAnimationFrame(render);
    return true;
  }
  close() {
    if (!this.dialog) return;
    cancelAnimationFrame(this.frame);
    window.removeEventListener('keydown', this.keys, true);
    this.dialog.remove();
    this.dialog = null;
    this.root.inert = false;
    this.focus?.focus?.();
    this.queue();
  }
}
