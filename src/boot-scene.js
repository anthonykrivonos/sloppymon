// The loading screen, drawn at build time. tools/build.js writes it into the static page through
// src/page-shell.js, so it paints from HTML and CSS alone while app.js is still on its way.
// Nothing in the game imports this file; it is not in the bundle. Styles: src/boot.css.
//
// The picture is a handheld: a lens with a 160 x 144 screen, and a body under it. On the screen
// a battle is going badly: the foe is the wait itself, the partner is asleep, and a ball keeps
// failing to catch anything. The body carries the wordmark and three lamps, one for each stage
// that src/main.js reports. See docs/LOADING-SCREEN.md.
import { copy } from './locales/ui/index.js';

const escapeHtml = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ------------------------------------------------------------------------------- pixel maps
// One character is one screen pixel. '.' is clear; 1 ink, 2 dark green, 3 light green, 4 paper;
// 6 to 9 are the wordmark's two yellows, its blue and its navy shadow.
const mirror = (half) => half.map((row) => row + [...row].reverse().join(''));
const overlay = (rows, x, y, patch) =>
  rows.map((row, j) => {
    const line = patch[j - y];
    if (!line) return row;
    const cells = [...row];
    [...line].forEach((c, i) => {
      if (c !== '_') cells[x + i] = c;
    });
    return cells.join('');
  });

/** The ball as the four-shade menus draw it, twelve dots across: a paper shell in an ink
    outline, four ink stripes across it, and the plate in the second-lightest shade in the
    middle. It is too small for the number. */
const BALL = [
  '....1111....',
  '..11444411..',
  '.1111111111.',
  '.1444444441.',
  '111111111111',
  '144133331441',
  '144133331441',
  '111111111111',
  '.1444444441.',
  '.1111111111.',
  '..11444411..',
  '....1111....',
];
/** The flash when the ball hits and when it bursts open again. */
const BURST = [
  '.......11.......',
  '.......11.......',
  '..1....11....1..',
  '...1........1...',
  '....1......1....',
  '................',
  '................',
  '1111........1111',
  '1111........1111',
  '................',
  '................',
  '....1......1....',
  '...1........1...',
  '..1....11....1..',
  '.......11.......',
  '.......11.......',
];
const EYE = ['11111', '_111_', '_111_'];
/** The foe: an hourglass with half-shut eyes and a smirk, drawn as its left half and mirrored. */
const FOE = overlay(
  overlay(
    overlay(
      mirror([
        '..11111111111111',
        '.122222222222222',
        '.122222222222222',
        '..11111111111111',
        '...1444444444444',
        '...1444444444444',
        '...1444444444444',
        '...1444444444444',
        '...1444444444444',
        '...1444444444444',
        '....144444444444',
        '.....14333333333',
        '......1433333333',
        '.......143333333',
        '........14333333',
        '.........1433333',
        '..........143333',
        '...........14333',
        '............1433',
        '.............143',
        '.............143',
        '............1443',
        '...........14443',
        '..........144443',
        '.........1444443',
        '........14444443',
        '.......144444433',
        '......1444444333',
        '.....14444443333',
        '....144444333333',
        '...1444433333333',
        '...1443333333333',
        '...1433333333333',
        '...1433333333333',
        '..11111111111111',
        '.122222222222222',
        '.122222222222222',
        '..11111111111111',
        '.....1111.......',
        '....11111.......',
      ]),
      7,
      5,
      EYE,
    ),
    20,
    5,
    EYE,
  ),
  12,
  8,
  ['_______1', '1_____1_', '_11111__'],
);
/** The partner from behind, as the player sees it in a battle: ears, back stripes, bolt tail. */
const PARTNER = [
  '.11...................11............',
  '.111.................111............',
  '.1111...............1111............',
  '..1111.............1111.............',
  '..14411...........11441.............',
  '...14441.........14441..............',
  '...144441.......144441..............',
  '....14444111111144441...............',
  '....144444444444444441..............',
  '...14444444444444444441.....11111...',
  '..1444444444444444444431...1444441..',
  '..1444444444444444444431..14444441..',
  '..1444444444444444444431.1444441....',
  '..1444444444444444444431144441......',
  '...14444444444444444331.14441.......',
  '....133333333333333331..144441......',
  '...14444444444444444441..144441.....',
  '..1444222244444422224431.14441......',
  '..144444444444444444443114441.......',
  '.14442222244444422222443141.........',
  '.14444444444444444444443311.........',
  '.1444444444444444444444331..........',
  '.1444444444444444444444331..........',
  '.1444444444444444444444331..........',
  '.1444444444444444444444331..........',
  '.1444444444444444444444331..........',
];
// The wordmark's letters, four pixels thick. Capitals are 16 rows, small letters start 5 rows
// down, tails hang 5 rows under the line.
const LETTERS = {
  S: ['..11111111..', '.1111111111.', '111111111111', '1111....1111', '1111.....111', '11111.......', '.11111111...', '..111111111.', '....11111111', '.......11111', '111.....1111', '1111....1111', '1111....1111', '111111111111', '.1111111111.', '..11111111..'],
  l: Array(16).fill('1111'),
  o: ['..1111111..', '.111111111.', '11111111111', ...Array(5).fill('1111...1111'), '11111111111', '.111111111.', '..1111111..'],
  p: ['111111111..', '1111111111.', '11111111111', ...Array(5).fill('1111...1111'), '11111111111', '1111111111.', '111111111..', ...Array(5).fill('1111.......')],
  y: [...Array(7).fill('1111...1111'), '11111111111', '.1111111111', '..111111111', '.......1111', '.......1111', '1111...1111', '11111111111', '.111111111.', '..1111111..'],
  M: ['1111........1111', '11111......11111', '111111....111111', '1111111..1111111', '1111111111111111', '1111111111111111', '1111.111111.1111', '1111..1111..1111', '1111...11...1111', ...Array(7).fill('1111........1111')],
  n: ['111111111..', '1111111111.', '11111111111', ...Array(8).fill('1111...1111')],
};
// Each letter: its glyph, the row it starts on, and how far it has slipped. It is a sloppy logo.
const WORD = [['S', 0, 0], ['l', 0, 1], ['o', 5, 0], ['p', 5, -1], ['p', 5, 1], ['y', 5, 0], ['M', 0, -1], ['o', 5, 1], ['n', 5, 0]];
/** The wordmark as a pixel map: yellow letters, a blue rim two pixels wide, a navy drop shadow. */
function wordmark() {
  const pad = 3,
    gap = 2,
    width = WORD.reduce((sum, [g]) => sum + LETTERS[g][0].length + gap, -gap) + pad * 2,
    height = 21 + pad * 2 + 3,
    fill = Array.from({ length: height }, () => Array(width).fill(false));
  let x = pad;
  for (const [g, top, slip] of WORD) {
    LETTERS[g].forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === '1') fill[pad + top + slip + j][x + i] = true;
      }),
    );
    x += LETTERS[g][0].length + gap;
  }
  const rim = fill.map((row, y) =>
    row.map((_, at) => {
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) if (i * i + j * j <= 5 && fill[y + j]?.[at + i]) return true;
      return false;
    }),
  );
  return fill.map((row, y) =>
    row.map((on, at) => (on ? (y < pad + 9 ? '6' : '7') : rim[y][at] ? '8' : rim[y - 2]?.[at] ? '9' : '.')).join(''),
  );
}

/**
 * A pixel map as one inline SVG, a path for each shade. Equal runs in rows under each other
 * become one taller rectangle. `scale` draws every pixel that many screen pixels wide, as the
 * handheld did with the back of a partner.
 */
export function pixelArt(rows, name, scale = 1) {
  const height = rows.length,
    width = rows[0].length,
    taken = new Set(),
    shades = {};
  for (const row of rows) if (row.length !== width) throw new Error(`${name}: rows of unequal length`);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; ) {
      const c = rows[y][x];
      let n = 1;
      while (x + n < width && rows[y][x + n] === c) n++;
      if (c !== '.' && !taken.has(`${x} ${y}`)) {
        let tall = 1;
        const same = (row) => row && row.slice(x, x + n) === c.repeat(n) && row[x - 1] !== c && row[x + n] !== c;
        while (same(rows[y + tall])) taken.add(`${x} ${y + tall++}`);
        shades[c] = (shades[c] || '') + `M${x} ${y}h${n}v${tall}h-${n}z`;
      }
      x += n;
    }
  const paths = Object.keys(shades)
    .sort()
    .map((c) => `<path class="s${c}" d="${shades[c]}"/>`)
    .join('');
  return `<svg class="boot-art boot-art-${name}" viewBox="0 0 ${width} ${height}" style="width:${width * scale}em;height:${height * scale}em" shape-rendering="crispEdges" focusable="false">${paths}</svg>`;
}

/** What the wait says for a laugh. Each is a message of its own. */
export const bootJokes = () => [
  copy('bootLines.wild', { foe: copy('boot.foe').toUpperCase() }),
  copy('bootLines.carpet'),
  copy('bootLines.sitting'),
  copy('bootLines.wait'),
  copy('bootLines.cartridge'),
  copy('bootLines.sober'),
  copy('bootLines.samesies'),
  copy('bootLines.goodbye'),
  copy('bootLines.bail'),
  copy('bootLines.splash'),
  copy('bootLines.nurse'),
  copy('bootLines.pipes'),
  copy('bootLines.server'),
  copy('bootLines.room'),
  copy('bootLines.polish'),
  copy('bootLines.dex'),
  copy('bootLines.sushi'),
  copy('bootLines.item'),
  copy('bootLines.north'),
  copy('bootLines.flake'),
  copy('bootLines.fridge'),
  copy('bootLines.hater'),
  copy('bootLines.smell'),
  copy('bootLines.bar'),
  copy('bootLines.joke'),
  copy('bootLines.count'),
  copy('bootLines.blame'),
  copy('bootLines.dropped'),
  copy('bootLines.power'),
  copy('bootLines.chance'),
  copy('bootLines.later'),
  copy('bootLines.hose'),
  copy('bootLines.underground'),
  copy('bootLines.mow'),
  copy('bootLines.headache'),
  copy('bootLines.untangle'),
];

/** What the wait says that is true and of use: how the game is played. Each is a message of its
    own and is shown as a tip, so that nobody takes a joke for advice or advice for a joke. */
export const bootTips = () =>
  [
    copy('bootTips.piss'),
    copy('bootTips.run'),
    copy('bootTips.interact'),
    copy('bootTips.pissPhone'),
    copy('bootTips.hints'),
    copy('bootTips.sight'),
    copy('bootTips.party'),
    copy('bootTips.aura'),
    copy('bootTips.look'),
    copy('bootTips.catch'),
    copy('bootTips.pissPad'),
    copy('bootTips.heal'),
    copy('bootTips.speed'),
    copy('bootTips.travel'),
    copy('bootTips.moves'),
    copy('bootTips.device'),
    copy('bootTips.photo'),
    copy('bootTips.controls'),
  ].map((tip) => copy('boot.tip', { tip }));

/** What the text box shows, one at a time and in this order: the tips spread evenly through the
    jokes, each after a joke (two jokes for every tip as the lists stand, so a tip is never more
    than one line away). `tip` says which they are. */
export const bootTurns = () => {
  const jokes = bootJokes(),
    tips = bootTips(),
    turns = [];
  let next = 0;
  jokes.forEach((text, i) => {
    turns.push({ text, tip: false });
    while (next < tips.length && Math.floor((next * jokes.length) / tips.length) === i) turns.push({ text: tips[next++], tip: true });
  });
  return turns;
};
export const bootLines = () => bootTurns().map((turn) => turn.text);

/** The stages src/main.js reports with boot.dataset.stage, in order, and the lamp each lights. */
export const BOOT_STAGES = ['script', 'world', 'ready'];

/**
 * The markup inside `.boot-console`. `megabytes` is the size of app.js as built: the first lamp
 * says how much is being fetched, and the foe's level is that number.
 */
export function bootScene({ megabytes }) {
  if (!Number.isFinite(megabytes) || megabytes <= 0) throw new Error('bootScene needs the size of app.js in megabytes');
  const size = megabytes.toFixed(1),
    put = (text) => escapeHtml(text),
    bar = `<p class="boot-hp"><em>${put(copy('boot.hp'))}</em><i><u></u></i></p>`,
    burst = pixelArt(BURST, 'burst'),
    snore = put(copy('boot.snore')),
    stages = [copy('boot.stageFetch', { size }), copy('boot.stageWorld'), copy('boot.stageTitle')];
  return [
    '<div class="boot-lens">',
    `<p class="boot-lens-top"><i></i><span>${put(copy('boot.lens'))}</span><i></i></p>`,
    '<div class="boot-lcd">',
    `<div class="boot-hud boot-hud-foe"><b>${put(copy('boot.foe'))}</b><span>${put(copy('boot.foeLevel', { size }))}</span>${bar}</div>`,
    `<div class="boot-foe"><div class="boot-foe-hit"><div class="boot-foe-catch">${pixelArt(FOE, 'foe')}<i class="boot-sand"></i></div></div></div>`,
    `<div class="boot-burst boot-burst-hit">${burst}</div><div class="boot-burst boot-burst-pop">${burst}</div>`,
    `<div class="boot-ball"><div class="boot-ball-rise">${pixelArt(BALL, 'ball')}</div></div>`,
    `<div class="boot-partner">${pixelArt(PARTNER, 'partner', 2)}</div>`,
    `<b class="boot-snore">${snore}</b><b class="boot-snore boot-snore-late">${snore}</b>`,
    `<div class="boot-hud boot-hud-you"><b>${put(copy('boot.patience'))}</b>${bar}</div>`,
    `<div class="boot-say"><ol id="boot-lines">${bootTurns()
      .map((turn) => `<li${turn.tip ? ' data-tip' : ''}>${put(turn.text)}</li>`)
      .join('')}</ol><i></i><i></i><i></i><b></b></div>`,
    '</div>',
    `<p class="boot-battery"><i></i><span>${put(copy('boot.battery'))}</span></p>`,
    '</div>',
    '<div class="boot-side">',
    `<div class="boot-brand">${pixelArt(wordmark(), 'wordmark')}<p><i></i><span>${put(copy('boot.console'))}</span></p></div>`,
    `<ol class="boot-stages">${stages.map((label) => `<li><i></i><span>${put(label)}</span></li>`).join('')}</ol>`,
    `<p class="boot-fine"><span>${put(copy('boot.fine'))}</span><i class="boot-grille"></i></p>`,
    '</div>',
  ].join('');
}
