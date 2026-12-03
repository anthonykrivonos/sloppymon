// The loading screen (docs/LOADING-SCREEN.md) is drawn at build time and sits in the static
// page: it must be whole in both built pages before any script, say its lines through the
// names catalog, move with transform and opacity alone, show the stages src/main.js really
// reaches, leave by itself within 0.6 s of the game being ready, offer nothing that skips or
// calms it, and give way to the recovery dialog when the start fails.
import { afterEach, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parse } from 'acorn';
import { build } from '../tools/build.js';
import { renderShell } from '../src/page-shell.js';
import { BOOT_STAGES, bootJokes, bootLines, bootScene, bootTips, bootTurns, pixelArt } from '../src/boot-scene.js';
import { catalogs } from '../src/locales/catalogs.js';
import { overrideCopy } from '../src/locales/messages.js';
import { copy } from '../src/locales/ui/index.js';
import { copy as catalogCopy } from '../src/locales/system/index.js';
import * as N from '../src/locales/names/index.js';
import { composites } from './composites.js';
import { makePage } from './fixtures/mini-dom.js';

const root = new URL('../', import.meta.url).pathname,
  read = (file) => readFileSync(path.join(root, file), 'utf8'),
  html = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  facts = { megabytes: 4.2 };
let undo = [];
afterEach(() => {
  for (const f of undo.splice(0).reverse()) f();
});
/** The text of every item of the list in the text box, as the page holds it. */
const listed = (page) => {
  const list = /<ol id="boot-lines">(.*?)<\/ol>/s.exec(page);
  return list ? [...list[1].matchAll(/<li(?: data-tip)?>(.*?)<\/li>/g)].map((m) => m[1]) : null;
};
/** What a rule of the style sheet declares, as written: block('.boot-lcd') → 'position: relative; …'. */
const css = read('src/boot.css');
/** Whether a page holds a piece, as a yes or no: a failure names the piece, not the whole page. */
const holds = (page, piece) => (piece instanceof RegExp ? piece.test(page) : page.includes(piece));
const blocks = (source) => [...source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2].trim()]);

test('both built pages carry the whole scene and every line before the game script', async () => {
  const out = await mkdtemp(path.join(tmpdir(), 'sloppymon-boot-'));
  try {
    await build(false, out);
    const size = ((await stat(path.join(out, 'app.js'))).size / 1e6).toFixed(1),
      lines = bootLines().map(html);
    expect(lines.length).toBeGreaterThanOrEqual(24);
    for (const file of ['index.html', 'SloppyMon.html']) {
      const page = await readFile(path.join(out, file), 'utf8'),
        script = page.indexOf('<script type="module"'),
        // The single file carries the whole program after this point; the screen is before it.
        shell = page.slice(0, script);
      expect(script, file).toBeGreaterThan(0);
      // Nothing is left to fill, in the page or in what it says.
      expect(holds(shell, '__COPY_'), file).toBe(false);
      expect(holds(shell.slice(shell.indexOf('<body>')), /\$t\(|\{\{|\}\}/), file).toBe(false);
      // The scene: the lens and its screen, the two fighters, the ball, both flashes, the
      // wordmark, three lamps, and the list of lines.
      for (const part of ['boot-lens', 'boot-lcd', 'boot-hud-foe', 'boot-hud-you', 'boot-say', 'boot-battery', 'boot-brand', 'boot-stages', 'boot-fine', 'boot-grille'])
        expect(holds(shell, new RegExp(`class="(?:[a-z-]+ )*${part}"`)), `${file} ${part}`).toBe(true);
      for (const [art, count] of Object.entries({ foe: 1, partner: 1, ball: 1, burst: 2, wordmark: 1 }))
        expect(shell.split(`<svg class="boot-art boot-art-${art}"`).length - 1, `${file} ${art}`).toBe(count);
      expect(holds(shell, '<div class="boot-console" aria-hidden="true"><div class="boot-lens">'), file).toBe(true);
      expect(shell.split('<ol class="boot-stages">')[1].split('</ol>')[0].split('<li>').length - 1, file).toBe(BOOT_STAGES.length);
      // Every line, in order, with its names resolved.
      expect(listed(shell), file).toEqual(lines);
      // The first lamp says how much game is on its way: the size of the app.js just built.
      expect(holds(shell, `<span>${html(copy('boot.stageFetch', { size }))}</span>`), `${file} ${size} MB`).toBe(true);
      // A reader of the screen hears one sentence; the no-JavaScript notice is inside the screen.
      expect(holds(shell, `<h1>${html(copy('page.loading'))}<span>…</span></h1>`), file).toBe(true);
      expect(holds(shell, `<noscript>${html(copy('page.noscript'))}</noscript>`), file).toBe(true);
      expect(shell.indexOf('<noscript>'), file).toBeLessThan(shell.indexOf('</section>'));
      // The few lines that turn the list are in the page itself, after the list they turn.
      expect(shell.indexOf("getElementById('boot-lines')"), file).toBeGreaterThan(shell.indexOf('id="boot-lines"'));
      // The style is there with it: linked beside the page, or inside the single file.
      const style = file === 'index.html' ? await readFile(path.join(out, 'app.css'), 'utf8') : shell;
      if (file === 'index.html') expect(holds(shell, '<link rel="stylesheet" href="./app.css" />')).toBe(true);
      for (const rule of ['.boot-lcd{', '.boot-console{', '@keyframes boot-throw', '@keyframes boot-fade', '#boot[role=status][data-stage=ready]', '#boot[role=alertdialog]'])
        expect(holds(style, rule), `${file} ${rule}`).toBe(true);
      // PocketInk, the face of the menus, is in that style as data: nothing else is fetched.
      expect(holds(style, /@font-face\{font-family:PocketInk;src:url\(data:font\/woff;base64,/), file).toBe(true);
      expect(shell.match(/<(?:img|link|script|iframe|object|embed|source|video|audio)\b[^>]*\b(?:src|href)="(?!data:)[^"]*"/g) ?? [], file).toEqual(
        // The page on the web also names where it lives, its icons and its manifest (docs/SEO.md):
        // none of them holds up the screen. The single file names nothing at all.
        file === 'index.html'
          ? ['<link rel="icon" href="./fieldmark.svg"', '<link rel="stylesheet" href="./app.css"', '<link rel="canonical" href="https://sloppymon.com/"', '<link rel="icon" href="./icons/favicon-96.png"', '<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png"', '<link rel="manifest" href="./site.webmanifest"']
          : [],
      );
    }
  } finally {
    await rm(out, { recursive: true, force: true });
  }
}, 30000);

test('there are at least 24 lines, each a message of its own that reads its names from the catalog', () => {
  const lines = bootJokes(),
    written = catalogs.ui.bootLines;
  // Every message of the group is on the screen, once.
  expect(lines).toHaveLength(Object.keys(written).length);
  expect(lines.length).toBeGreaterThanOrEqual(24);
  expect(new Set(lines).size).toBe(lines.length);
  for (const line of lines) expect(bootLines()).toContain(line);
  const source = read('src/boot-scene.js');
  for (const key of Object.keys(written)) expect(source.split(`copy('bootLines.${key}'`).length - 1, key).toBe(1);
  for (const [key, message] of Object.entries(written)) {
    // A sentence, short enough for the text box, with no dash of the long kind.
    expect(message, key).toMatch(/[.!?]$/);
    expect(message, key).not.toMatch(/[—–]/);
    // What is typed (not a name, not a value) is in the face of the handheld: letters, digits
    // and the marks tools/make-pocket-font.py draws.
    const typed = message.replace(/\$t\([^)]*\)/g, '').replace(/{{[^}]*}}/g, '');
    expect(typed, key).toMatch(/^[A-Za-z0-9 .,:;!?'’()\/+-]*$/);
    expect(typed.length, key).toBeLessThanOrEqual(56);
  }
  // Most lines are about somebody: they nest a name and type none.
  const nesting = Object.values(written).filter((m) => /\$t\(names:[a-zA-Z]+\.[a-zA-Z0-9]+\)/.test(m));
  expect(nesting.length).toBeGreaterThanOrEqual(24);
  const names = ['Pikachu', 'Snorlax', 'Ditto', 'Geodude', 'Meowth', 'Psyduck'].map((id) => N.speciesName(id));
  for (const name of [...names, N.personName('Professor Oak'), N.term('kanto'), N.term('sloppymon'), N.term('ball'), N.term('dex')])
    for (const [key, message] of Object.entries({ ...written, ...catalogs.ui.boot })) expect(message.toLowerCase(), `${key} types ${name}`).not.toContain(name.toLowerCase());
  expect(lines).toContain(copy('bootLines.carpet'));
  expect(copy('bootLines.carpet')).toContain(N.speciesName('Pikachu'));
  expect(copy('bootLines.sober')).toContain(N.personName('Professor Oak'));
  expect(lines[0]).toBe(copy('bootLines.wild', { foe: copy('boot.foe').toUpperCase() }));
  // A rename is followed by the page, and what it writes is escaped.
  undo.push(overrideCopy({ ...composites, 'names:species.pikachu': 'Sparky <3', 'names:terms.kanto': 'Johto', 'names:people.oak': 'Elm' }));
  const scene = bootScene(facts);
  expect(listed(scene)).toContain('Rubbing Sparky &lt;3 on the carpet for power.');
  expect(listed(scene)).toContain(`Sobering up ${html(N.personName('Professor Oak'))}.`);
  expect(N.personName('Professor Oak')).toContain('Elm');
  expect(holds(scene, '<span>Build and paint Johto</span>')).toBe(true);
  expect(listed(renderShell(read('index.html'), facts))).toContain('Rubbing Sparky &lt;3 on the carpet for power.');
});

/** A line as the text box breaks it: whole words, 22 characters to a row. */
const rows = (line) =>
  line.split(' ').reduce((all, word) => {
    const last = all[all.length - 1];
    if (last && `${last} ${word}`.length <= 22) all[all.length - 1] = `${last} ${word}`;
    else all.push(word);
    return all;
  }, []);

test('the tips say how the game is played, are marked as tips, and one is never more than a line away', () => {
  const tips = bootTips(),
    written = catalogs.ui.bootTips,
    turns = bootTurns(),
    source = read('src/boot-scene.js');
  // Every message of the group is a tip of the screen, once, and reads as one.
  expect(tips).toHaveLength(Object.keys(written).length);
  expect(tips.length).toBeGreaterThanOrEqual(12);
  expect(new Set(tips).size).toBe(tips.length);
  for (const key of Object.keys(written)) expect(source.split(`copy('bootTips.${key}')`).length - 1, key).toBe(1);
  for (const [key, message] of Object.entries(written)) {
    const tip = copy('boot.tip', { tip: copy(`bootTips.${key}`) });
    expect(tips, key).toContain(tip);
    expect(tip.startsWith('Tip: '), key).toBe(true);
    expect(message, key).toMatch(/[.!?]$/);
    expect(message, key).not.toMatch(/[—–]/);
    const typed = message.replace(/\$t\([^)]*\)/g, '');
    expect(typed, key).toMatch(/^[A-Za-z0-9 .,:;!?'’()\/+-]*$/);
    // No name of the catalog is typed: a rename is followed.
    for (const name of [N.term('sloppymon'), N.term('ball'), N.term('dex'), N.term('monCenter'), N.itemName('map'), N.personName('Red')])
      expect(typed.toLowerCase(), `${key} types ${name}`).not.toContain(name.toLowerCase());
  }
  // The action of the P button is called pissing, on the screen and in the game.
  expect(tips[0]).toBe('Tip: Hold P to piss. It does nothing useful.');
  expect(tips.filter((tip) => /\bpiss\b/.test(tip)).length).toBe(3);
  for (const said of [...Object.values(written), copy('options.streamButtonNote'), copy('controlHints.keysStream'), copy('controlHints.touchStream'), copy('shell.holdToPiss'), copy('shell.pissCaption'), copy('tips.streamOn')])
    expect(said).not.toMatch(/leak/i);
  expect(copy('controlHints.keysStream')).toBe('Piss');
  expect(copy('shell.pissCaption')).toBe('PISS');
  // What a tip says about the controls is what the game does (src/stream/control.js and the legend).
  const control = read('src/stream/control.js');
  expect(control).toMatch(/STREAM_KEY = 'KeyP',\s*STREAM_PAD_BUTTON = 2;/);
  expect(control).toMatch(/KeyT: 'party'/);
  expect(control).toMatch(/KeyV: 'photo'/);
  expect(copy('controlHints.keysRunHow')).toBe('Hold Shift');
  expect(copy('controlHints.keysInteractHow')).toBe('E');
  expect(copy('controlHints.touchRunHow')).toContain('Hold B');
  expect(copy('controlHints.touchInteractHow')).toContain('Tap A');
  expect(copy('options.speedInstant')).toBe('Instant');
  expect(copy('options.textSpeed')).toBe('Text speed');
  expect(copy('tips.hintsLabel')).toBe('Hints');
  expect(read('src/main.js')).toMatch(/\/\^Digit\[1-4\]\$\/\.test\(e\.code\)/);
  // Every line of the text box, joke or tip, fits its three rows of 22 characters.
  for (const { text } of turns) expect(rows(text).length, text).toBeLessThanOrEqual(3);
  // The order: a joke first (the page without scripts shows it), then a tip after every two.
  expect(turns).toHaveLength(tips.length + bootJokes().length);
  expect(turns.map((turn) => turn.text)).toEqual(bootLines());
  turns.forEach((turn, i) => expect(turn.tip, turn.text).toBe(i % 3 === 1));
  expect(turns.filter((turn) => turn.tip).map((turn) => turn.text)).toEqual(tips);
  // The page marks each tip, so the lines that turn the list can begin near one.
  const scene = bootScene(facts),
    marked = [...scene.matchAll(/<li data-tip>(.*?)<\/li>/g)].map((m) => m[1]);
  expect(marked).toEqual(tips.map(html));
  expect(/<ol id="boot-lines">(.*?)<\/ol>/s.exec(scene)[1].split('<li>').length - 1).toBe(bootJokes().length);
  // A rename is followed by a tip as by a joke.
  undo.push(overrideCopy({ ...composites, 'names:terms.ball': 'Slop Orb' }));
  expect(bootTips()).toContain(`Tip: Weaken a ${N.term('sloppymon')} before you throw a Slop Orb.`);
});

test('the scene is drawn from pixel maps, and the size of the game is a fact of the build', () => {
  // A map becomes one path for each shade; equal runs under each other become one rectangle.
  expect(pixelArt(['.11.', '.11.', '2..2'], 'sample')).toBe(
    '<svg class="boot-art boot-art-sample" viewBox="0 0 4 3" style="width:4em;height:3em" shape-rendering="crispEdges" focusable="false"><path class="s1" d="M1 0h2v2h-2z"/><path class="s2" d="M0 2h1v1h-1zM3 2h1v1h-1z"/></svg>',
  );
  expect(pixelArt(['11'], 'twice', 2)).toContain('style="width:4em;height:2em"');
  expect(() => pixelArt(['11', '1'], 'ragged')).toThrow('unequal');
  for (const bad of [undefined, 0, -1, NaN, '4']) expect(() => bootScene({ megabytes: bad })).toThrow('size of app.js');
  const scene = bootScene({ megabytes: 4.1967 });
  expect(holds(scene, `<span>${html(copy('boot.stageFetch', { size: '4.2' }))}</span>`)).toBe(true);
  expect(holds(scene, `<span>${html(copy('boot.foeLevel', { size: '4.2' }))}</span>`)).toBe(true);
  // The screen is 160 x 144 and everything on it is a whole number of its pixels.
  for (const [, w, h] of scene.matchAll(/style="width:([\d.]+)em;height:([\d.]+)em"/g)) expect([w, h].every((n) => /^\d+$/.test(n))).toBe(true);
  expect(blocks(css).find(([s]) => s === '.boot-lcd')[1]).toMatch(/width: 160em;\s*height: 144em;/);
  // No picture is fetched and nothing in it can take focus or a press.
  expect(scene.match(/<(img|image|use|a|button|input|select|textarea|iframe|script|style|link)\b|\bhref=|\bsrc=|url\(|tabindex|\bon[a-z]+=/gi)).toBeNull();
  // The build passes the size of the bundle it has just written.
  expect(read('tools/build.js')).toMatch(/renderShell\([^;]*megabytes: result\.outputs\.find\(\(o\) => path\.basename\(o\.path\) === 'app\.js'\)\.size \/ 1e6/s);
});

test('only transform and opacity move, and the screen fits a phone either way up', () => {
  const sheet = css.replace(/\/\*[\s\S]*?\*\//g, '');
  // Every keyframe sets transform, opacity or its own easing: nothing that lays out or paints.
  const frames = [...sheet.matchAll(/@keyframes ([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)];
  expect(frames.length).toBeGreaterThanOrEqual(18);
  const used = new Set();
  for (const [, name, body] of frames) {
    expect(name, name).toMatch(/^boot-/);
    for (const [, declarations] of body.matchAll(/\{([^{}]*)\}/g))
      for (const d of declarations.split(';').map((d) => d.trim()).filter(Boolean)) {
        const property = d.split(':')[0].trim();
        used.add(property);
        expect(['transform', 'opacity', 'animation-timing-function'], `${name}: ${d}`).toContain(property);
      }
  }
  expect([...used].sort()).toEqual(['animation-timing-function', 'opacity', 'transform']);
  // Every animation named in a rule exists, and every keyframe is used.
  const named = new Set([...sheet.matchAll(/\bboot-[a-z-]+(?=\s+[\d.]+s\b)|animation-name:\s*(boot-[a-z-]+)/g)].map((m) => m[1] || m[0]));
  expect([...named].sort()).toEqual(frames.map(([, name]) => name).sort());
  for (const [selector, body] of blocks(sheet)) {
    for (const [, what] of body.matchAll(/\btransition(?:-property)?:\s*([a-z-]+)/g)) expect(what, selector).toBe('transform');
    expect(body, selector).not.toMatch(/animation-play-state|will-change|filter:|backdrop-filter/);
  }
  // No calmer edition and no way to hurry: see also tests/full-motion.test.js.
  expect(css).not.toMatch(/prefers-reduced|reduced-motion|reduce\)|prefers-/i);
  // Sizes come from the viewport, less the safe areas, in one unit; a wide window or a phone
  // on its side puts the lettering beside the screen.
  expect(sheet).toMatch(/--unit: min\(\s*calc\(\(100vw - var\(--safe-x\) - 20px\) \/ 196\),\s*calc\(\(var\(--tall\) - var\(--safe-y\) - 20px\) \/ 304\),\s*4px\s*\)/);
  expect(sheet).toMatch(/@media \(min-aspect-ratio: 5\/4\) \{\s*#boot \{\s*--unit: min\(\s*calc\(\(100vw - var\(--safe-x\) - 16px\) \/ 356\),\s*calc\(\(var\(--tall\) - var\(--safe-y\) - 12px\) \/ 178\),/);
  for (const side of ['top', 'right', 'bottom', 'left']) expect(sheet.split(`env(safe-area-inset-${side}, 0px)`).length - 1, side).toBeGreaterThanOrEqual(2);
  expect(sheet).toMatch(/\.boot-console \{\s*font-size: var\(--unit\);/);
  // The old spinner is gone from the shell's own sheet, and the game loads this one with it.
  expect(read('src/shell.css')).not.toMatch(/boot/);
  expect(read('src/main.js')).toMatch(/import '\.\/shell\.css';\nimport '\.\/boot\.css';/);
});

test('the lamps and the foe show the stages main.js really reaches, and nothing else', () => {
  const main = read('src/main.js');
  // The stages, in the order they are reported: at the top of the module (the script has
  // arrived), after the world is built, and when the game is ready.
  const reported = [...main.matchAll(/\bbootStage\('([a-z]+)'\)/g)].map((m) => [m[1], m.index]);
  expect(reported.map(([stage]) => stage)).toEqual(BOOT_STAGES);
  expect(BOOT_STAGES).toEqual(['script', 'world', 'ready']);
  const at = Object.fromEntries(reported);
  expect(main).toMatch(/const bootStage = \(stage\) => \{\n  boot\.dataset\.stage = stage;\n  performance\.mark\(`boot:\$\{stage\}`\);\n\};\nbootStage\('script'\);/);
  expect(at.script).toBeLessThan(main.indexOf('(async () => {'));
  expect(main.slice(at.world - 40, at.world)).toContain('world = new World(canvas);');
  expect(main.indexOf('showTitle();', at.world)).toBeLessThan(at.ready);
  expect(main.indexOf('requestAnimationFrame(loop);', at.ready) - at.ready).toBeLessThan(160);
  // Each stage has its lamp and takes its share of the foe's bar; no other value is styled.
  const styled = new Set([...css.matchAll(/\[data-stage='([a-z]+)'\]/g)].map((m) => m[1]));
  expect([...styled].sort()).toEqual([...BOOT_STAGES].sort());
  const bar = (stage) => Number(new RegExp(`#boot\\[data-stage='${stage}'\\] \\.boot-hud-foe u \\{\\s*transform: scaleX\\(([\\d.]+)\\)`).exec(css)[1]);
  expect(BOOT_STAGES.map(bar)).toEqual([0.66, 0.3, 0]);
  // Before the script runs the page knows nothing: the first lamp blinks, the bar is full,
  // and no number moves. The only bar that moves by the clock is labelled as patience.
  expect(css).toMatch(/#boot:not\(\[data-stage\]\) \.boot-stages li:first-child i,[^{]*\{\s*background: var\(--lamp\);\s*animation: boot-blink/);
  expect(css).toMatch(/\.boot-hud-you u \{\s*animation: boot-patience 48s steps\(24\) forwards;/);
  expect(css).not.toMatch(/\.boot-hud-foe u \{[^}]*animation/);
  // Nothing on the screen is a percentage or a meter (the lines may joke about one).
  const scene = bootScene(facts).replace(/<ol id="boot-lines">.*?<\/ol>/s, '');
  expect(scene.match(/%|<progress|<meter|aria-valuenow|role="progressbar"/gi)).toBeNull();
  expect(holds(scene, `<div class="boot-hud boot-hud-you"><b>${html(copy('boot.patience'))}</b>`)).toBe(true);
});

test('the screen leaves by itself within 0.6 s of the game being ready; nothing skips or holds it', () => {
  const main = read('src/main.js'),
    page = read('index.html');
  // One place hides it: a timer set when the game is ready, while the loop already runs.
  expect(main.split('boot.hidden = true').length - 1).toBe(1);
  const leave = /bootStage\('ready'\);\n\s*setTimeout\(\(\) => \{\n\s*if \(!interrupted\) boot\.hidden = true;\n\s*\}, (\d+)\);\n\s*requestAnimationFrame\(loop\);/.exec(main);
  expect(leave).not.toBeNull();
  expect(Number(leave[1])).toBeLessThanOrEqual(600);
  // The flourish is the same length or shorter, and takes no press away from the title.
  const out = blocks(css).find(([s]) => s === "#boot[role='status'][data-stage='ready']")[1];
  expect(out).toMatch(/pointer-events: none;/);
  const lengths = [...out.matchAll(/([\d.]+)s\b/g)].map((m) => Number(m[1]));
  expect(lengths).toEqual([0.56, 0.56]);
  expect(Math.max(...lengths) * 1000).toBeLessThanOrEqual(Number(leave[1]));
  // Nothing listens for a key, a tap or a click on it, in the page or in the game.
  const inline = /<script>([\s\S]*?)<\/script>/.exec(page)[1];
  expect(inline).not.toMatch(/addEventListener|\bon[a-z]+\s*=|key|click|pointer|touch|mouse|hidden\s*=|remove\(|matchMedia|prefers/i);
  expect(page).not.toMatch(/\son[a-z]+=|<button|<a\s|skip/i);
  expect(main).not.toMatch(/boot\.(addEventListener|on[a-z]+\s*=|remove\(\))|boot-console|boot-lines/);
  // The game is never made to wait for the screen: after the build, one frame to show the stage.
  const start = main.slice(main.indexOf('(async () => {'));
  expect(start.match(/await /g)).toHaveLength(2);
  expect(holds(start, "bootStage('world');\n    // One frame for the loading screen to show it, as before the build.\n    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));")).toBe(true);
  expect(start).not.toMatch(/setTimeout\([^)]*,\s*\d{2,}\)[^;]*;\s*\n\s*(world|ui) =/);
});

/** The lines that turn the list, taken from the page and run against a page of the fixture. */
function turning(random) {
  const p = makePage();
  undo.push(p.install());
  const boot = p.doc.getElementById('boot');
  boot.hidden = false;
  boot.innerHTML = `<div class="boot-console">${bootScene(facts)}</div>`;
  const timers = [],
    cleared = [];
  const code = /<script>([\s\S]*?)<\/script>/.exec(read('index.html'))[1];
  new Function('document', 'Math', 'setInterval', 'clearInterval', code)(
    p.doc,
    { floor: Math.floor, random: () => random },
    (run, ms) => (timers.push({ run, ms }), timers.length),
    (id) => cleared.push(id),
  );
  const list = p.doc.getElementById('boot-lines');
  return { boot, list, timers, cleared, shown: () => list.children.map((li, i) => (li.className === 'on' ? i : null)).filter((i) => i !== null) };
}

test('the text box starts on a tip or the line before one, turns to the next one, and stops with the screen', () => {
  const count = bootLines().length,
    tip = (i) => bootTurns()[i % count].tip,
    // A joke with another joke after it is passed over: the next line is the one before a tip.
    begin = (random) => {
      let at = Math.floor(random * count);
      while (!tip(at) && !tip(at + 1)) at = (at + 1) % count;
      return at;
    };
  // Wherever chance points, the first or the second line shown is a tip.
  for (let at = 0; at < count; at++) {
    const first = begin(at / count);
    expect(tip(first) || tip(first + 1), `from ${at}`).toBe(true);
    expect(turning(at / count).shown(), `from ${at}`).toEqual([first]);
    for (const f of undo.splice(0).reverse()) f();
  }
  expect(begin(0)).toBe(0);
  expect(begin(1 / count)).toBe(1);
  expect(begin(2 / count)).toBe(3);
  expect(begin(0.999)).toBe(0);
  for (const [random, first] of [[0, 0], [0.5, begin(0.5)], [0.999, 0]]) {
    const t = turning(random);
    expect(t.shown()).toEqual([first]);
    expect(t.list.getAttribute('data-turn')).toBe('0');
    expect(t.timers).toHaveLength(1);
    expect(t.timers[0].ms).toBeGreaterThanOrEqual(3000);
    // Each turn shows the next line alone and changes data-turn, which restarts the typing.
    let at = first;
    for (let turn = 1; turn <= count + 2; turn++) {
      t.timers[0].run();
      at = (at + 1) % count;
      expect(t.shown()).toEqual([at]);
      expect(t.list.getAttribute('data-turn')).toBe(String(turn % 2));
    }
    expect(t.cleared).toEqual([]);
    // Hidden with the game ready, or emptied for the recovery dialog: the timer ends.
    if (random) t.boot.hidden = true;
    else t.boot.replaceChildren();
    t.timers[0].run();
    expect(t.cleared).toEqual([1]);
    expect(t.shown()).toEqual([at]);
    for (const f of undo.splice(0).reverse()) f();
  }
  // Without the script the first line stands, and the style restarts the typing by the turn.
  expect(css).toMatch(/#boot-lines li \{\s*display: none;\s*\}\s*#boot-lines li\.on,\s*#boot-lines:not\(\[data-turn\]\) li:first-child \{\s*display: block;/);
  expect(css).toMatch(/#boot-lines\[data-turn='1'\] ~ i \{\s*animation-name: boot-type-odd;/);
});

test('when the game’s file never arrives the page says so and offers a reload; nothing else sets it off', () => {
  // Found in play: with app.js cut off, the scene waited for ever with its first lamp blinking.
  const source = read('index.html'),
    tag = /<script data-failed="__COPY_FAILED__" data-why="__COPY_FAILED_WHY__" data-reload="__COPY_RELOAD__">([\s\S]*?)<\/script>/.exec(source);
  expect(tag).not.toBeNull();
  // It stands before the game's script, so it is listening when that file is asked for.
  expect(source.indexOf(tag[0])).toBeLessThan(source.indexOf('<script type="module" src="./app.js">'));
  const p = makePage();
  undo.push(p.install());
  const boot = p.doc.getElementById('boot');
  boot.hidden = false;
  boot.setAttribute('role', 'status');
  boot.innerHTML = `<div class="boot-console">${bootScene(facts)}</div>`;
  const heard = [];
  let reloads = 0;
  new Function('window', 'document', 'location', tag[1])(
    { addEventListener: (type, fn, capture) => heard.push({ type, fn, capture }) },
    {
      getElementById: (id) => p.doc.getElementById(id),
      createElement: (name) => p.doc.createElement(name),
      currentScript: { dataset: { failed: 'It could not start', why: 'A file did not load.', reload: 'Load again' } },
    },
    { reload: () => reloads++ },
  );
  // One listener, for errors, in the capture phase (a file that fails does not bubble).
  expect(heard.map((h) => [h.type, h.capture])).toEqual([['error', true]]);
  const from = (tagName, src) => ({ target: { tagName, getAttribute: (name) => (name === 'src' ? src : null) } });
  // An image, another script, an error of the game itself: the scene stays.
  for (const e of [from('IMG', './app.js'), from('SCRIPT', '/_vercel/insights/script.js'), from('SCRIPT', null), { target: null }, {}]) {
    heard[0].fn(e);
    expect(boot.getAttribute('role')).toBe('status');
    expect(boot.querySelector('.boot-console')).not.toBeNull();
  }
  // The game's own file: the dialog of a failed start, with the page's words.
  heard[0].fn(from('SCRIPT', './app.js'));
  expect(boot.hidden).toBe(false);
  expect(boot.getAttribute('role')).toBe('alertdialog');
  expect(boot.getAttribute('aria-modal')).toBe('true');
  expect(boot.getAttribute('aria-labelledby')).toBe('recovery-title');
  expect(boot.children.map((el) => [el.tagName.toLowerCase(), el.textContent])).toEqual([
    ['h1', 'It could not start'],
    ['p', 'A file did not load.'],
    ['button', 'Load again'],
  ]);
  expect(boot.children[0].id).toBe('recovery-title');
  expect(p.doc.activeElement).toBe(boot.children[2]);
  expect(reloads).toBe(0);
  boot.children[2].click();
  expect(reloads).toBe(1);
  // The built page carries the words of the catalog, and the same box as a failed start.
  const page = renderShell(source, facts);
  expect(page).toContain(`data-failed="${html(catalogCopy('recovery.couldNotStart'))}"`);
  expect(page).toContain(`data-why="${html(catalogCopy('recovery.resourceFailed'))}"`);
  expect(page).toContain(`data-reload="${html(catalogCopy('recovery.reload'))}"`);
  for (const s of ["#boot[role='alertdialog'] > h1", "#boot[role='alertdialog'] > p", "#boot[role='alertdialog'] > button"]) expect(css).toContain(s);
});
test('a failed start replaces the scene with the recovery dialog, and the timer leaves it alone', () => {
  const main = read('src/main.js');
  const tree = parse(main, { ecmaVersion: 'latest', sourceType: 'module' });
  const fn = tree.body.find((n) => n.type === 'FunctionDeclaration' && n.id.name === 'recoveryScreen');
  expect(fn).toBeDefined();
  const p = makePage();
  undo.push(p.install());
  const boot = p.doc.getElementById('boot');
  // The screen as the page has it while the game starts: the scene, at the stage it reached.
  boot.hidden = false;
  boot.setAttribute('role', 'status');
  boot.setAttribute('data-stage', 'script');
  boot.innerHTML = `<h1>x</h1><div class="boot-console" aria-hidden="true">${bootScene(facts)}</div>`;
  expect(boot.querySelector('#boot-lines')).not.toBeNull();
  const calls = [];
  const game = new Function(
    'boot', 'document', 'stopTurn', 'sound', 'systemCopy', 'location',
    `let interrupted = false; ${main.slice(fn.start, fn.end)}; return { recoveryScreen, interrupted: () => interrupted };`,
  )(boot, p.doc, () => calls.push('stop'), { setMute: (on) => calls.push(`mute ${on}`) }, (key) => `[${key}]`, { reload: () => calls.push('reload') });
  game.recoveryScreen('It broke', 'Try again.');
  expect(game.interrupted()).toBe(true);
  expect(calls).toEqual(['stop', 'mute true']);
  expect(boot.hidden).toBe(false);
  expect(boot.getAttribute('role')).toBe('alertdialog');
  expect(boot.getAttribute('aria-modal')).toBe('true');
  expect(boot.getAttribute('aria-labelledby')).toBe('recovery-title');
  expect(boot.children.map((el) => el.tagName.toLowerCase())).toEqual(['h1', 'p', 'button']);
  expect(boot.children.map((el) => el.textContent)).toEqual(['It broke', 'Try again.', '[recovery.reload]']);
  expect(boot.children[0].id).toBe('recovery-title');
  for (const gone of ['.boot-console', '.boot-lcd', '#boot-lines', 'svg', 'ol']) expect(boot.querySelector(gone), gone).toBeNull();
  expect(p.doc.activeElement).toBe(boot.children[2]);
  for (const el of p.game.children) expect(el.inert, el.id).toBe(el !== boot);
  boot.children[2].onclick();
  expect(calls.at(-1)).toBe('reload');
  // The leaving flourish and its timer are for the loading screen only: the dialog is another
  // role, and the timer does nothing once the game is interrupted.
  expect(main).toMatch(/if \(!interrupted\) boot\.hidden = true;/);
  const selectors = blocks(css).map(([s]) => s);
  expect(selectors).toContain("#boot[role='status'][data-stage='ready']");
  expect(selectors).toContain("#boot[role='status'] > h1");
  for (const s of ["#boot[role='alertdialog']", "#boot[role='alertdialog']::before", "#boot[role='alertdialog'] > h1", "#boot[role='alertdialog'] > p", "#boot[role='alertdialog'] > button"]) expect(selectors, s).toContain(s);
  // Nothing of the scene is styled by the stage alone in a way that reaches the dialog:
  // every stage rule names a part of the scene or the status role.
  for (const s of selectors.filter((s) => s.includes('data-stage'))) for (const one of s.split(/,\s*(?![^()]*\))/)) expect(one, one).toMatch(/\.boot-|\[role='status'\]/);
  // The page's own notice for a browser without scripts is a box of the same kind.
  expect(css).toMatch(/#boot noscript,\s*#boot\[role='alertdialog'\]::before \{\s*border: 6px double var\(--ink\);/);
});
