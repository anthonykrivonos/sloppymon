// Review of the menu system in a real browser: every surface of tools/menu-surfaces.js is put
// on screen in the game's own interface over a plain backdrop, and what was painted is read
// back. Nothing here is in the game; the QA server bundles it for /menus.
//   /menus?show=evolution%20scene    leaves one surface on screen (a part of its name)
// window.review: { ui, names, show(name), audit(), walk() }
// `audit()` reads the surface on screen and lists what is not of the system:
//   outside   words or a control that are not inside #interface
//   font      lettering that is neither the pixel face nor the menu's own text face
//   radius    a rounded corner on something that is drawn (a border, a fill or a shadow)
//   shadow    a soft shadow
//   colour    a colour outside the four shades, where no LCD filter lies over it
// `walk()` does that for every surface and returns { surface: [findings] }, only the ones with
// findings. The exceptions the system has on purpose are in EXEMPT below, each with its reason;
// docs/MENU-SYSTEM-AUDIT.md is the written result.
import { createUI } from '../src/interface.js';
import { atlas } from '../src/atlas.js';
import { createEvolutionView } from '../src/presentation/evolution-view.js';
import { createBattleEntry } from '../src/presentation/battle-entry.js';
import { Specimens } from '../src/specimen.js';
import { menuSurfaces, reviewJourney } from './menu-surfaces.js';

const root = document.querySelector('#interface'),
  ui = createUI(root, () => {}, atlas),
  { state, info } = reviewJourney(),
  evolution = createEvolutionView(root, () => ui),
  entry = createBattleEntry(root, () => ui),
  specimens = new Specimens(root),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  surfaces = menuSurfaces({ ui, root, state, info, wait, evolution, entry, specimens });
ui.play();
ui.sync(state, info);

const SHADES = ['8,24,32', '52,104,86', '136,192,112', '224,248,208'];
// What is off the four shades, square corners and flat boxes on purpose.
const EXEMPT = [
  ['.pk-brand, .pk-brand *', 'the yellow and blue wordmark: the title, not a menu'],
  ['.ev-plate, .ev-plate *', 'the evolution plate: photographs of the 3D world in a frame'],
  ['.sp-frame, .sp-frame *', 'the model viewer: the live 3D model in a frame'],
  ['.sp-view', 'the turntable ring under the model is a circle'],
  ['.pk-thumb-buttons button, .fu-stick, .fu-stick *, .pk-stream-button', 'the pad: round buttons and a round stick, as on the handheld'],
  ['.pk-ball, .pk-ball *', 'the ball emblem is round'],
  ['.pk-lens, .pk-lens *, .pk-leds i, .pk-seen-dot, .pk-map-display .you', 'round shapes: the Sloppydex lens, lamps and seen mark, the map mark of where you are'],
  ['.sv-filed > svg', 'the stamp of a filed survey is a ring'],
  ['#game', 'the page behind the 3D picture, which covers it'],
  ['#world', 'the 3D picture: its keyboard focus ring is drawn on the picture, not on a menu'],
  ['#interface > svg, #interface > svg *', 'the LCD filter itself: a definition, nothing painted'],
  ['.pk-sr', 'words kept for a screen reader, not painted'],
];
const exempt = (el) => EXEMPT.find(([s]) => el.matches(s))?.[1];
const rgb = (c) => {
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(c);
  return m ? { key: `${+m[1]},${+m[2]},${+m[3]}`, a: m[4] === undefined ? 1 : +m[4] } : null;
};
const off = (c) => {
  const v = rgb(c);
  return v && v.a > 0 && !SHADES.includes(v.key) ? c : null;
};
const filtered = (el) => {
  for (let n = el; n && n !== document.documentElement; n = n.parentElement)
    if (getComputedStyle(n).filter.includes('sloppy-lcd')) return true;
  return false;
};
const label = (el) =>
  `${el.localName}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
const ownText = (el) =>
  [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
function audit() {
  const found = new Map(),
    add = (kind, el, what) => {
      const key = `${kind}: ${label(el)} ${what}`;
      found.set(key, (found.get(key) || 0) + 1);
    };
  for (const el of document.body.querySelectorAll('*')) {
    if (['script', 'style', 'link', 'defs', 'filter'].includes(el.localName) || el.closest('defs')) continue;
    if (!el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const control = el.matches('button,select,input,a[href],[role=button]'),
      text = ownText(el);
    if ((text || control) && !root.contains(el)) add('outside', el, '');
    if (exempt(el)) continue;
    if (text) {
      const face = cs.fontFamily.split(',')[0].trim().replace(/["']/g, '');
      if (!['PocketInk', 'ui-monospace'].includes(face)) add('font', el, face);
    }
    const border = ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs[`border${s}Width`]) > 0),
      fill = rgb(cs.backgroundColor)?.a > 0 || cs.backgroundImage !== 'none',
      shadow = cs.boxShadow !== 'none',
      ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
    if (el.namespaceURI !== 'http://www.w3.org/2000/svg') {
      const r = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((c) => cs[`border${c}Radius`]);
      if ((border || fill || shadow || ring) && r.some((v) => parseFloat(v) > 0))
        add('radius', el, r.find((v) => parseFloat(v) > 0));
      // A soft shadow has a blur: the third length of a box shadow.
      for (const part of cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/)) {
        const lengths = part.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+px/g) || [];
        if (parseFloat(lengths[2]) > 0) add('shadow', el, part.trim());
      }
      if (cs.textShadow !== 'none' && /px\s+[\d.]+px\s+[1-9]/.test(cs.textShadow)) add('shadow', el, 'text ' + cs.textShadow);
    }
    if (filtered(el)) continue;
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') {
      for (const p of ['fill', 'stroke']) if (off(cs[p])) add('colour', el, `${p} ${cs[p]}`);
      continue;
    }
    if (text && off(cs.color)) add('colour', el, `text ${cs.color}`);
    if (off(cs.backgroundColor)) add('colour', el, `fill ${cs.backgroundColor}`);
    if (border) {
      const c = ['Top', 'Right', 'Bottom', 'Left']
        .filter((s) => parseFloat(cs[`border${s}Width`]) > 0)
        .map((s) => off(cs[`border${s}Color`]))
        .find(Boolean);
      if (c) add('colour', el, `border ${c}`);
    }
    if (ring && off(cs.outlineColor)) add('colour', el, `outline ${cs.outlineColor}`);
    for (const part of shadow ? cs.boxShadow.split(/,(?![^(]*\))/) : []) {
      const c = /rgba?\([^)]*\)/.exec(part)?.[0];
      if (c && off(c)) add('colour', el, `shadow ${c}`);
    }
  }
  return [...found].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k));
}
let current = null;
async function show(name) {
  current?.hide?.();
  current = surfaces.find((s) => s.name === name) || surfaces.find((s) => s.name.includes(name));
  if (!current) throw new Error('No surface named ' + name);
  await current.show();
  for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations !== Infinity) a.finish();
  return current.name;
}
async function walk() {
  const out = {};
  for (const s of surfaces) {
    await show(s.name);
    const f = audit();
    if (f.length) out[s.name] = f;
  }
  current?.hide?.();
  current = null;
  return out;
}
window.review = { ui, names: surfaces.map((s) => s.name), show, audit, walk, state, info };
const only = new URLSearchParams(location.search).get('show');
if (only) show(only);
