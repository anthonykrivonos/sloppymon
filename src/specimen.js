import * as T from 'three';
import { makeCreature, animateActor } from './art/actors.js';
import { SPECIES, habitatFamilies } from './core/content.js';
import { fitCreature, dexHeight, yellowHeight } from './scale.js';
import { setupPicture } from './render/light.js';
import { warmSurfaces } from './render/surfaces.js';
import { lightSpecimen } from './studio-light.js';
import { scrollReading } from './ui/reader.js';
import { placeName, speciesName, term, typeName } from './locales/names/index.js';
import { copy } from './locales/ui/index.js';
const ordered =
  'Bulbasaur Ivysaur Venusaur Charmander Charmeleon Charizard Squirtle Wartortle Blastoise Caterpie Metapod Butterfree Weedle Kakuna Beedrill Pidgey Pidgeotto Pidgeot Rattata Raticate Spearow Fearow Ekans Arbok Pikachu Raichu Sandshrew Sandslash Nidoran♀ Nidorina Nidoqueen Nidoran♂ Nidorino Nidoking Clefairy Clefable Vulpix Ninetales Jigglypuff Wigglytuff Zubat Golbat Oddish Gloom Vileplume Paras Parasect Venonat Venomoth Diglett Dugtrio Meowth Persian Psyduck Golduck Mankey Primeape Growlithe Arcanine Poliwag Poliwhirl Poliwrath Abra Kadabra Alakazam Machop Machoke Machamp Bellsprout Weepinbell Victreebel Tentacool Tentacruel Geodude Graveler Golem Ponyta Rapidash Slowpoke Slowbro Magnemite Magneton Farfetch’d Doduo Dodrio Seel Dewgong Grimer Muk Shellder Cloyster Gastly Haunter Gengar Onix Drowzee Hypno Krabby Kingler Voltorb Electrode Exeggcute Exeggutor Cubone Marowak Hitmonlee Hitmonchan Lickitung Koffing Weezing Rhyhorn Rhydon Chansey Tangela Kangaskhan Horsea Seadra Goldeen Seaking Staryu Starmie Mr._Mime Scyther Jynx Electabuzz Magmar Pinsir Tauros Magikarp Gyarados Lapras Ditto Eevee Vaporeon Jolteon Flareon Porygon Omanyte Omastar Kabuto Kabutops Aerodactyl Snorlax Articuno Zapdos Moltres Dratini Dragonair Dragonite Mewtwo Mew'
    .split(' ')
    .map((s) => s.replace('_', ' ').replace('’', "'"));
/** The type names on a specimen card, from the names catalog; this card shows them in lower case. */
export const specimenTypes = (name) => SPECIES[name].types.map((t) => typeName(t).toLowerCase());
/** The names of the habitats where a species is regularly found in the wild. */
export const specimenHabitats = (name) =>
  habitatFamilies()
    .filter(([, b]) => b.pool.some(([n, w]) => n === name && w > 0))
    .map(([, b]) => placeName(b.name));
// Field notes of the species that have one, read from the catalog when the card opens.
const notes = {
  Pikachu: () => copy('specimen.notePikachu'),
  Pidgey: () => copy('specimen.notePidgey'),
  Rattata: () => copy('specimen.noteRattata'),
  Mankey: () => copy('specimen.noteMankey'),
  Eevee: () => copy('specimen.noteEevee'),
  Onix: () => copy('specimen.noteOnix'),
  Butterfree: () => copy('specimen.noteButterfree'),
  Starmie: () => copy('specimen.noteStarmie'),
  Snorlax: () => copy('specimen.noteSnorlax'),
  Mewtwo: () => copy('specimen.noteMewtwo'),
};
/** National Sloppydex number, 1–151; 0 for a name outside the Kanto register. */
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
      warmSurfaces(this.renderer); // the Sloppydex viewer has its own WebGL context
      this.renderer.shadowMap.enabled = false;
      this.scene = new T.Scene();
      lightSpecimen(this.scene);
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
    this.fit = fitCreature(this.actor, name);
    this.scene.add(this.actor);
    this.modelName = name;
    const bb = new T.Box3().setFromObject(this.actor, true);
    this.center = bb.getCenter(new T.Vector3());
    const dims = bb.getSize(new T.Vector3());
    this.bounds = dims;
    // Even a portrait/thumbnail changes only the eye, never the animal's metres.
    this.radius = 0.5 * Math.hypot(dims.x, dims.y, dims.z);
  }
  draw(w, h, thumb = false, time = 0) {
    const r = this.renderer;
    if (r.domElement.width !== w || r.domElement.height !== h) r.setSize(w, h, false);
    const pitch = thumb ? 0.14 : this.pitch,
      yaw = thumb ? 0.43 : this.yaw;
    const aspect = w / h;
    this.camera.aspect = aspect;
    const d =
      (this.radius /
        Math.sin(Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * Math.min(1, aspect)))) *
      (thumb ? 1.04 : 1.1);
    this.camera.far = Math.max(50, d + this.radius * 2);
    if (!thumb && this.bar) {
      // Screen-plane scale bar, calibrated at the model centre, not at the near feet.
      const pxPerM = h / (2 * d * Math.tan((this.camera.fov * Math.PI) / 360));
      const length = [2, 1, 0.5, 0.25, 0.1, 0.05, 0.01].find((m) => m * pxPerM <= w * 0.27) || 0.01;
      this.bar.style.width = length * pxPerM + 'px';
      // Drawn every frame: the label is read from the catalog only when the bar changes step.
      if (this.bar.dataset.length !== String(length)) {
        this.bar.dataset.length = String(length);
        this.bar.textContent =
          length >= 1
            ? copy('specimen.barMetres', { length })
            : copy('specimen.barCentimetres', { length: Math.round(length * 100) });
      }
    }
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
  open(name) {
    if (!Object.hasOwn(SPECIES, name) || !this.init() || this.dialog) return false;
    const spec = SPECIES[name];
    this.model(name);
    this.yaw = 0.4;
    this.pitch = 0.14;
    this.focus = document.activeElement;
    // The viewer is a window of the game's own interface (docs/MENU-SYSTEM-AUDIT.md): a box of
    // the menu system with the menu's heading bar and Back button, and the 3D model in colour
    // inside its frame. Whatever else the interface shows waits behind it.
    this.waiting = [...this.root.children].filter((n) => n.localName !== 'svg' && !n.inert);
    for (const n of this.waiting) n.inert = true;
    const d = document.createElement('section');
    this.dialog = d;
    d.className = 'sp-backdrop';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', copy('specimen.dialogLabel', { species: speciesName(name) }));
    d.innerHTML = `<article class="sp-card pk-box"><header class="sp-head"><h3></h3><button type="button" class="pk-back">${copy('shell.back')}</button></header><div class="sp-layout" data-scroll tabindex="0" role="region"><div class="sp-view"><i class="sp-floor"></i><div class="sp-frame"></div><small>${copy('specimen.dragToRotate')}</small></div><div class="sp-copy"><small class="sp-number"></small><h2></h2><p class="sp-types"></p><p class="sp-note"></p><div class="sp-meta"><b>${copy('specimen.habitatHeading')}</b><span></span></div></div></div></article>`;
    d.querySelector('header h3').textContent = copy('specimen.heading');
    d.querySelector('header button').setAttribute('aria-label', copy('specimen.close'));
    d.querySelector('.sp-layout').setAttribute('aria-label', copy('specimen.regionLabel'));
    this.root.append(d);
    const sel = (s) => d.querySelector(s);
    sel('h2').textContent = speciesName(name);
    sel('.sp-number').textContent = copy('specimen.registerNumber', {
      region: term('kanto').toUpperCase(),
      number: String(registerNumber(name)).padStart(3, '0'),
    });
    this.bar = document.createElement('span');
    this.bar.className = 'sp-measure';
    this.bar.title = copy('specimen.barTitle');
    sel('.sp-view').append(this.bar);
    sel('.sp-view small').textContent = copy('specimen.inspectionZoom');
    const rule = {
      centreline: copy('specimen.ruleCentreline'),
      'length-z': copy('specimen.ruleLength'),
      stature: copy('specimen.ruleStature'),
    }[this.fit.mode];
    const types = specimenTypes(name);
    sel('.sp-types').textContent = [
      ...types,
      copy('specimen.dexLine', { imperial: yellowHeight(name), metres: dexHeight(name).toFixed(1) }),
      copy('specimen.modelLine', { rule }),
    ].join('  ·  ');
    const habitat = specimenHabitats(name),
      typeList = types.length
        ? types.reduce((first, second) => copy('specimen.typePair', { first, second }))
        : '';
    sel('.sp-note').textContent =
      notes[name]?.() ||
      (spec.evolution
        ? copy('specimen.genericNoteEvolves', { types: typeList, species: speciesName(spec.evolution.species) })
        : copy('specimen.genericNote', { types: typeList }));
    sel('.sp-meta span').textContent =
      habitat.join('  ·  ') || copy('specimen.noHabitat');
    sel('.sp-frame').append(this.renderer.domElement);
    const close = () => this.close(),
      reader = sel('.sp-layout'),
      exit = sel('button');
    sel('button').onclick = close;
    sel('button').focus();
    this.keys = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const canRead = reader.scrollHeight > reader.clientHeight + 1;
        (canRead && document.activeElement === exit ? reader : exit).focus({ preventScroll: true });
      } else if (
        !e.altKey &&
        !e.metaKey &&
        !e.ctrlKey &&
        scrollReading(reader, e.code, e.shiftKey, document.activeElement === reader)
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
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
      if (ptr || e.button !== 0) return;
      ptr = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try {
        v.setPointerCapture(e.pointerId);
      } catch {}
    };
    v.onpointermove = (e) => {
      if (ptr?.id === e.pointerId) {
        this.yaw -= (e.clientX - ptr.x) * 0.012;
        this.pitch = Math.max(-0.4, Math.min(0.9, this.pitch + (e.clientY - ptr.y) * 0.009));
        ptr.x = e.clientX;
        ptr.y = e.clientY;
      }
    };
    v.onpointerup =
      v.onpointercancel =
      v.onlostpointercapture =
        (e) => {
          if (ptr?.id === e.pointerId) ptr = null;
        };
    const render = (t) => {
      if (!this.dialog) return;
      const rect = v.getBoundingClientRect(),
        dt = last ? Math.min(50, t - last) : 0;
      last = t;
      if (!ptr) this.yaw += dt * 0.00014;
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
    this.bar = null;
    for (const n of this.waiting || []) n.inert = false;
    this.waiting = null;
    const opener = this.focus?.isConnected
      ? this.focus
      : [...this.root.querySelectorAll('[data-fu=inspect]')].find(
          (n) => n.dataset.val === this.modelName && !n.closest('[hidden],[inert]'),
        );
    opener?.focus({ preventScroll: true });
    this.queue();
  }
}
