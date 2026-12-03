// The guard of the menu system (docs/MENU-SYSTEM-AUDIT.md). Everything a player reads or presses
// is inside the game's one interface, #interface.gb-ui, and is drawn in its four shades, its two
// faces, square and flat. These tests fail when a surface appears beside the interface, or a
// style sheet gains a font, a corner, a shadow or a colour that is not of the system.
//
//   (a) walks every surface the game builds (tools/menu-surfaces.js: title, field, every menu
//       page, a fight, speech, a counter, Oak's scene, an evolution, the battle entrance, the
//       model viewer, the Hall record, the notebook) in the small test document and looks at
//       the whole page each time;
//   (b) reads the style sheets (tools/menu-style-scan.js).
// What is painted (a real cascade, real sizes) is read by /menus on the QA server.
import { afterEach, expect, setSystemTime, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as T from 'three';
import { createUI } from '../src/interface.js';
import { atlas } from '../src/atlas.js';
import { Opening } from '../src/opening.js';
import { createBattleEntry } from '../src/presentation/battle-entry.js';
import { createEvolutionView } from '../src/presentation/evolution-view.js';
import { Specimens } from '../src/specimen.js';
import { pages } from '../src/ui/pages.js';
import { menuSurfaces, reviewJourney } from '../tools/menu-surfaces.js';
import {
  BASELINE,
  EXCEPTIONS,
  OUTSIDE,
  SHADES,
  declarations,
  excepted,
  offColours,
  readBaseline,
  row,
  scan,
} from '../tools/menu-style-scan.js';
import { measuredPlates } from '../tools/evolution-measures.js';
import originalPlates from '../src/presentation/plates.generated.json';
import { makePage } from './fixtures/mini-dom.js';

const root = join(import.meta.dir, '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
let undo = null;
afterEach(() => {
  undo?.();
  undo = null;
  setSystemTime();
});

// ------------------------------------------------------------------ (a) where things are
// What may hold words or a control outside the interface, and why. Nothing else may.
const BESIDE = [
  ['#world', 'the 3D picture: a canvas that takes the camera and has a name for a screen reader'],
  ['#boot, #boot *', 'the loading screen, which is there before the interface exists, and the start-up failure notice it turns into'],
  ['script', 'data and code, never shown'],
];
const beside = (el) => BESIDE.some(([selector]) => el.matches(selector));
const ownText = (el) => el.childNodes.some((n) => !n.localName && String(n.textContent).trim());
const CONTROL = 'button,select,input,textarea,a,dialog,[role=button],[role=dialog],[role=alertdialog],[tabindex],[contenteditable]';
/** Every element of the page that carries words or can be pressed, and is not in the interface. */
function strays(p) {
  const out = [];
  for (const el of p.doc.documentElement.querySelectorAll('*')) {
    if (p.root.contains(el) || beside(el)) continue;
    if (ownText(el) || el.matches(CONTROL)) out.push(el.localName + (el.id ? '#' + el.id : '') + (el.className ? '.' + el.className : ''));
  }
  return out;
}
function stage() {
  const p = makePage({ storage: { 'kanto.yellow.text-speed': 'instant' } });
  undo = p.install();
  // What the model viewer and the tooltips ask of a browser, and this small document lacks.
  const extras = {
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    requestIdleCallback: () => 0,
  };
  const had = Object.fromEntries(Object.keys(extras).map((k) => [k, globalThis[k]]));
  Object.assign(globalThis, extras);
  Object.assign(p.win, extras);
  const restore = undo;
  undo = () => {
    for (const k in had) had[k] === undefined ? delete globalThis[k] : (globalThis[k] = had[k]);
    restore();
  };
  // The portable edition's embedded photographs, so that the evolution scene has its plates.
  // (The same three as tests/required-beats.test.js: the plate book is read once a process.)
  const book = measuredPlates(originalPlates),
    plates = p.doc.createElement('script');
  plates.id = 'ev-local-plates';
  plates.textContent = JSON.stringify(
    Object.fromEntries(['Caterpie', 'Metapod', 'Butterfree'].map((n) => [n, book[n]])),
  );
  p.doc.body.append(plates);
  const ui = createUI(p.root, () => {}, atlas),
    { state, info } = reviewJourney();
  // The 3D parts are stood in for: nothing here draws a picture.
  const part = () => ({ visible: true });
  const world = {
    low: true,
    cam: { aspect: 1.6 },
    scene: new T.Scene(),
    red: part(),
    buddy: part(),
    sh: part(),
    psh: part(),
    npcs: [],
    wild: [],
    daylight: { update() {} },
    sets: { update() {} },
    land: { update() {} },
    sun: {},
    fog: { color: {} },
    finish: { render() {} },
    resetCamera() {},
  };
  const sound = { fx() {}, music: { clearEvents() {}, events() {} } };
  const opening = new Opening(world, p.root, sound, () => {}, ui);
  const specimens = new Specimens(p.root);
  Object.assign(specimens, {
    renderer: { domElement: p.doc.createElement('canvas'), setSize() {}, render() {} },
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(33, 1, 0.01, 50),
  });
  const wait = async (ms) => {
    for (let t = 0; t < ms; t += 100) {
      p.win.advance(100);
      if (opening.active) for (let i = 0; i < 6; i++) opening.frame(1 / 60);
      await new Promise((r) => setImmediate(r));
    }
  };
  const env = {
    ui,
    root: p.root,
    state,
    info,
    wait,
    opening,
    endOpening() {
      // Its ▼ twice: each cut has been played by now.
      for (let i = 0; i < 2 && opening.active; i++) ui.confirm();
    },
    evolution: createEvolutionView(p.root, () => ui),
    entry: createBattleEntry(p.root, () => ui),
    specimens,
  };
  return { p, ui, env, surfaces: menuSurfaces(env) };
}
test('every surface the game builds is inside its one interface; nothing with words or a control stands beside it', async () => {
  const { p, ui, surfaces } = stage(),
    names = surfaces.map((s) => s.name),
    seen = [];
  // The walk covers what it says: every menu page by name, and each scene.
  for (const name of Object.keys(pages)) expect(names, name).toContain('page ' + name);
  for (const part of ['title', 'field', 'fight: command', 'fight: moves', 'speech', 'counter service', 'Oak', 'evolution', 'entrance', 'model viewer', 'page hall', 'page notebook', 'approach card'])
    expect(names.some((n) => n.includes(part)), part).toBe(true);
  // "Forget which move?": each of its windows.
  for (const part of ['the question', 'which of the four', 'stop learning', 'learned', 'not learned'])
    expect(names, part).toContain('move prompt: ' + part);
  expect(p.root.classList.contains('gb-ui')).toBe(true);
  expect(p.root.id).toBe('interface');
  let last = null;
  for (const s of surfaces) {
    last?.hide?.();
    await s.show();
    last = s;
    // One tree: the canvas, the interface, the boot notice. No window of its own anywhere.
    expect(p.game.children.map((e) => e.id), s.name).toEqual(['world', 'interface', 'boot']);
    expect(p.doc.body.children.map((e) => e.localName + (e.id ? '#' + e.id : '')), s.name).toEqual(['main#game', 'script#ev-local-plates']);
    expect(strays(p), s.name).toEqual([]);
    expect(p.doc.querySelectorAll('dialog'), s.name).toEqual([]);
    // The interface is neither switched off nor hidden for a surface: it draws them all.
    expect([p.root.inert, p.root.hidden, p.root.style.visibility], s.name).toEqual([false, false, undefined]);
    // And each surface really was on screen: it put words inside the interface.
    const words = p.root.querySelectorAll('*').filter((el) => ownText(el) && !el.closest('[hidden],[inert]')).length;
    expect(words, s.name).toBeGreaterThan(0);
    seen.push(s.name);
  }
  last?.hide?.();
  expect(seen).toEqual(names);
  expect(seen.length).toBeGreaterThanOrEqual(44);
  ui.title(true, true);
  expect(strays(p)).toEqual([]);
  // The check sees a window that is put beside the interface, and words put on the page.
  const card = p.doc.createElement('section');
  card.innerHTML = '<h2>Example</h2><button type="button">Go</button>';
  p.game.append(card);
  expect(strays(p)).toEqual(['h2', 'button']);
  card.remove();
  const note = p.doc.createElement('p');
  note.textContent = 'Example';
  p.doc.body.append(note);
  expect(strays(p)).toEqual(['p']);
});
test('the scenes are built from the shared components: the text window, a box, the shared Back button', async () => {
  const { p, surfaces } = stage(),
    q = (s) => p.root.querySelector(s),
    show = async (part) => {
      const s = surfaces.find((s) => s.name.includes(part));
      await s.show();
      return s;
    };
  // "Forget which move?" has nothing of its own: the service text window, the choice box and
  // its menu rows, the window's own Continue.
  let s = await show('move prompt: which of the four');
  expect(q('.pk-talk').classList.contains('pk-service')).toBe(true);
  expect(q('.pk-talk').classList.contains('pk-scene')).toBe(false);
  expect(q('.pk-talk-choices').hidden).toBe(false);
  const rows = q('.pk-talk-choices .pk-choices.pk-box').querySelectorAll('button.pk-row[data-fu="service"]');
  expect(rows.map((r) => r.dataset.val)).toEqual(['forget:0', 'forget:1', 'forget:2', 'forget:3', 'back']);
  expect(p.root.querySelectorAll('.pk-talk > *').map((el) => el.className.split(' ')[0])).toEqual(['pk-talk-choices', 'pk-box']);
  s.hide();
  s = await show('move prompt: learned');
  expect(q('.pk-talk-choices').hidden).toBe(true);
  expect(q('.pk-speechbox .pk-more').hidden).toBe(false);
  expect(q('#pk-fullspeech').textContent).toContain('Poof!');
  s.hide();
  expect(q('.pk-talk').hidden).toBe(true);
  s = await show('evolution');
  expect(q('.ev-film').classList.contains('pk-box')).toBe(true);
  expect(q('.ev-film').dataset.art).toBe('plates');
  expect(q('.ev-stage').parentNode).toBe(q('.pk-talk'));
  expect(q('.pk-talk').classList.contains('pk-scene')).toBe(true);
  expect(q('.ev-film').querySelectorAll('button')).toEqual([]);
  expect(q('.pk-speechbox .pk-more').hidden).toBe(false); // settled: the window's own ▼
  s.hide();
  s = await show('Oak');
  expect(q('.pk-talk').classList.contains('pk-scene')).toBe(true);
  expect(p.doc.querySelector('.prologue')).toBeNull();
  s.hide();
  s = await show('entrance');
  expect(q('.be-plane').parentNode).toBe(p.root);
  expect(q('.be-plane').querySelectorAll('button,[tabindex]')).toEqual([]);
  s.hide();
  s = await show('model viewer');
  expect(q('.sp-backdrop').parentNode).toBe(p.root);
  expect(q('.sp-card').classList.contains('pk-box')).toBe(true);
  expect(q('.sp-card button').classList.contains('pk-back')).toBe(true);
  s.hide();
  expect(q('.sp-backdrop')).toBeNull();
});
// No module mounts a window beside the interface, or opens a native dialog.
const sources = (dir = join(root, 'src')) =>
  readdirSync(dir).flatMap((f) => {
    const path = join(dir, f);
    if (statSync(path).isDirectory()) return f === 'site' && dir === join(root, 'src') ? [] : sources(path);
    return /\.js$/.test(f) && !/\.test\.js$/.test(f) ? [path] : [];
  });
test('no module puts a window beside the interface or opens a native dialog', () => {
  const beside = [
    /createElement\(\s*['"]dialog['"]\s*\)/,
    /\.showModal\(/,
    /document\.body\.(append|prepend|appendChild|insertBefore)\(/,
    /\.parentElement\.(append|prepend|appendChild|insertBefore)\(/,
    /getElementById\(\s*['"]game['"]\s*\)\.(append|prepend|appendChild|insertBefore)\(/,
    /insertAdjacent(HTML|Element)\(/,
  ];
  // [file, pattern source, reason]: none today.
  const allowed = [];
  const hits = [];
  const files = sources();
  expect(files.length).toBeGreaterThan(150);
  for (const f of files)
    for (const [i, line] of readFileSync(f, 'utf8').split('\n').entries())
      for (const re of beside)
        if (re.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line) && !allowed.some(([file, src]) => f.endsWith(file) && src === re.source))
          hits.push(`${f.slice(root.length + 1)}:${i + 1}: ${line.trim().slice(0, 100)}`);
  expect(hits).toEqual([]);
  // The page itself: the game is the canvas, the interface and the boot notice. What stands
  // after it is the public site's About section, which the game covers (docs/SEO.md).
  const page = read('index.html'),
    main = page.slice(page.indexOf('<main id="game">'), page.indexOf('</main>'));
  expect(main.match(/<(canvas|div|section) id="[\w-]+"/g)).toEqual(['<canvas id="world"', '<div id="interface"', '<section id="boot"']);
  expect(page.slice(page.indexOf('</main>') + 7).replace(/\s+/g, ' ').trim()).toBe('__SITE_ABOUT__ <script type="module" src="./app.js"></script> </body> </html>');
  // Lettering written into markup (an SVG label) is in the system's faces too.
  const faces = [];
  for (const f of files)
    for (const m of readFileSync(f, 'utf8').matchAll(/font-family=\\?["']([^"'\\]+)/g))
      if (!/^PocketInk,ui-monospace,monospace$/.test(m[1].replace(/\s+/g, ''))) faces.push(`${f.slice(root.length + 1)}: ${m[1]}`);
  expect(faces).toEqual([]);
});

// ------------------------------------------------------------------ (b) how things look
test('the scan reads a sheet: fonts, corners, soft shadows and colours beside the four shades', () => {
  const css = `
    /* a comment with #ff0000 in it */
    .a { color: #081820; background: #E0F8D0; border: 1px solid #08182066; outline: 2px dashed rgb(52, 104, 86); }
    .b { color: #222b39; background: linear-gradient(#88c070, white 50%, rgba(8, 24, 32, 0.6)); }
    @media (max-width: 500px) { .c { border-radius: 0 0 6px 6px; } .d { border-radius: 0; } }
    .e { box-shadow: 2px 2px 0 var(--ink), inset 0 0 0 2px var(--mist); }
    .f { box-shadow: 0 12px 56px #07140fb3; text-shadow: 1px 1px #081820; filter: drop-shadow(0 4px 1px #081820); }
    .g { font: 400 clamp(26px, 7.2vw, 60px)/1.12 PocketInk, ui-monospace, monospace; }
    .h { font: 700 14px system-ui, sans-serif; font-family: Georgia, serif; }
    .i { font: 600 var(--size) / 1.34 var(--font); --tone: #ff00ff; }
    @keyframes k { from { color: #123456; } to { color: #654321; } }
  `;
  const d = declarations(css);
  expect(d.find((x) => x.selector === '.c')).toEqual({ selector: '.c', prop: 'border-radius', value: '0 0 6px 6px' });
  expect(d.some((x) => /^(from|to)$/.test(x.selector))).toBe(false);
  expect(offColours('1px solid #08182066')).toEqual([]);
  expect(offColours('linear-gradient(#88c070, white 50%, rgba(8, 24, 32, 0.6))')).toEqual(['white']);
  expect(offColours('rgb(52, 104, 86)')).toEqual([]);
  expect(offColours('#222b39')).toEqual(['#222b39']);
  expect(SHADES).toEqual(['#081820', '#346856', '#88c070', '#e0f8d0']);
});
test('no style sheet of the game has a font, a corner, a soft shadow or a colour that is not of the menu system', () => {
  const found = scan(),
    files = new Set(found.map((f) => f.file));
  // The scan saw the sheets it is about (and none of the public site's).
  for (const f of ['src/interface.css', 'src/ui/team.css', 'src/ui/cartridge.css', 'src/boot.css'])
    expect(files.has(f), f).toBe(true);
  expect([...files].some((f) => OUTSIDE.some(([dir]) => f.startsWith(dir)))).toBe(false);
  // Every exception is used, names a sheet that exists, and says why.
  for (const [file, selector, kind, reason] of EXCEPTIONS) {
    expect(existsSync(join(root, file)), file).toBe(true);
    expect(reason.length, `${file} ${selector}`).toBeGreaterThan(20);
    expect(found.some((f) => f.file === file && f.kind === kind && (selector === '*' || f.selector.includes(selector))), `unused exception: ${file} ${selector} ${kind}`).toBe(true);
  }
  for (const [, reason] of OUTSIDE) expect(reason.length).toBeGreaterThan(20);
  const rows = [...new Set(found.filter((f) => !excepted(f)).map(row))].sort(),
    baseline = readBaseline();
  // A new off-system declaration: use the system's tokens (var(--ink), var(--ink2), var(--mist),
  // var(--paper)), its faces (PocketInk, var(--font)), square corners and hard shadows; or, when
  // it is not a menu, add an exception with its reason to tools/menu-style-scan.js.
  expect(rows.filter((r) => !baseline.includes(r))).toEqual([]);
  // The baseline only shrinks: a declaration that is gone is taken off the list
  // (bun tools/menu-style-scan.js --write).
  expect(baseline.filter((r) => !rows.includes(r)), `stale rows in ${BASELINE}`).toEqual([]);
  expect(baseline.length).toBeLessThanOrEqual(219);
  // The sheets of the scenes and windows that were moved into the interface owe nothing.
  for (const sheet of ['src/presentation/', 'src/specimen.css', 'src/navigation.css', 'src/ui/hall-record.css', 'src/ui/trail-notebook.css', 'src/ui/classic.css', 'src/ui/handheld-layout.css', 'src/shell.css'])
    expect(baseline.filter((r) => r.startsWith(sheet)), sheet).toEqual([]);
  // Old windows do not come back under their old names.
  const all = [...sources(), ...['src/interface.css', 'src/ui/handheld-layout.css', 'src/specimen.css'].map((f) => join(root, f))].map((f) => readFileSync(f, 'utf8')).join('\n');
  for (const gone of ['.prologue', 'pro-next', 'ev-presenting', 'ev-next', 'ev-actions', 'sp-card header:before', 'dialog.be-plane'])
    expect(all.includes(gone), gone).toBe(false);
  expect(existsSync(join(root, 'src/opening.css'))).toBe(false);
});
