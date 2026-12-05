// SloppyMon has one presentation: full motion. There is no in-game setting for less, an old
// stored "Battle animations: Off" is not read, and a system's request for reduced motion is
// not asked for. These tests take the game's own modules through a new device and through a
// device with both of those in place, and read every source file for a way back in.
// (The scenes themselves are played on both devices in required-beats and center-menu.)
import { afterEach, expect, setSystemTime, test } from 'bun:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as T from 'three';
import { createUI } from '../src/interface.js';
import { createGame } from '../src/core/game.js';
import { storedMute, storeMute } from '../src/ui/preferences.js';
import { expSharePreference } from '../src/ui/exp-share.js';
import { BattleView } from '../src/encounter-scene.js';
import { createEffects } from '../src/render/effects.js';
import { getSurfaceQuality, setSurfaceQuality } from '../src/render/surfaces.js';
import { noCoats } from '../src/render/surfaces/quality.js';
import { MOVE_BUDGET } from '../src/moves/draw.js';
import { moveTiming } from '../src/moves/scores.js';
import { performanceAt } from '../src/moves/acting.js';
import { trainerCue } from '../src/trainer-acting.js';
import { treatmentFrame } from '../src/center/treatment.js';
import { openingBeatSeconds } from '../src/opening.js';
import { entryTiming } from '../src/presentation/battle-slate.js';
import { evolutionTiming } from '../src/presentation/evolution-view.js';
import * as edition from '../src/presentation/event-edition.js';
import * as roomKit from '../src/interiors/kit.js';
import { BALL, STRIKE, arrivalSeconds, ballLands, beatSeconds, closingSeconds, impact, moveStarts } from '../src/turn.js';
import { makePage } from './fixtures/mini-dom.js';

import * as N from '../src/locales/names/index.js';
const KEY = 'kanto.field.preferences.v1',
  OFF = JSON.stringify({ mute: false, reduced: true });
let undo = null;
afterEach(() => {
  undo?.();
  undo = null;
  setSystemTime();
});
/** A device as an older build left it, in a system that asks for reduced motion. */
function legacyDevice(extra = {}) {
  const p = makePage({ reducedMotion: true, storage: { [KEY]: OFF, ...extra } });
  undo = p.install();
  return p;
}
const askedAboutMotion = (p) => p.win.mediaAsked.filter((q) => /reduced-motion/.test(q));

test('the sound choice is the only thing read from the stored record; an old motion entry is kept and ignored', () => {
  const store = (initial) => {
    const data = { ...initial };
    return Object.assign(() => ({ getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) }), { data });
  };
  // A new device, an old one with Off stored, an old muted one, and damaged records.
  expect(storedMute(false, store({}))).toBe(false);
  expect(storedMute(true, store({ [KEY]: OFF }))).toBe(false);
  expect(storedMute(false, store({ [KEY]: JSON.stringify({ mute: true, reduced: true }) }))).toBe(true);
  expect(storedMute(false, store({ [KEY]: JSON.stringify({ reduced: true }) }))).toBe(false);
  // Without a readable record the session keeps what it has: a choice made while storage is
  // blocked is not undone when a journey starts.
  for (const bad of ['', 'null', '[]', '7', '{', '"x"'])
    for (const session of [false, true]) expect(storedMute(session, store({ [KEY]: bad }))).toBe(session);
  for (const session of [false, true]) {
    expect(storedMute(session, () => { throw Error('storage is blocked'); })).toBe(session);
    expect(storedMute(session, () => null)).toBe(session);
  }
  // Changing the sound keeps whatever else the device had stored, and never throws.
  const old = store({ [KEY]: OFF });
  storeMute(true, old);
  expect(JSON.parse(old.data[KEY])).toEqual({ mute: true, reduced: true });
  expect(storedMute(false, old)).toBe(true);
  const fresh = store({});
  storeMute(false, fresh);
  expect(JSON.parse(fresh.data[KEY])).toEqual({ mute: false });
  expect(() => storeMute(true, () => { throw Error('storage is blocked'); })).not.toThrow();
  expect(() => storeMute(true, () => ({ getItem: () => OFF, setItem() { throw Error('full'); } }))).not.toThrow();
  // Exp. Share, the other device preference, is untouched by any of this: still On by default.
  expect(expSharePreference(store({ [KEY]: OFF })).enabled).toBe(true);
});

test('the interface on an old device: no motion option, no reduced class, text printed, the system not asked', () => {
  for (const legacy of [false, true]) {
    const p = legacy ? legacyDevice() : makePage();
    if (!legacy) undo = p.install();
    const sent = [];
    const ui = createUI(p.root, (a, v) => sent.push([a, v]));
    const game = createGame();
    ui.play();
    // What an older main.js passed along with every sync. It is not a field any more.
    ui.sync(game, legacy ? { reduced: true } : {});
    expect(p.root.classList.contains('pk-reduced')).toBe(false);
    expect(p.root.classList.contains('gb-ui')).toBe(true);
    // Speech is printed letter by letter at the chosen text speed, not shown at once.
    ui.dialogue('Example', 'Example words for this test only.');
    const printed = () => p.root.querySelector('#fu-speech').textContent;
    expect(printed()).toBe('E');
    p.win.advance(21 * 9);
    expect(printed()).toBe('Example wo');
    p.win.advance(2000);
    expect(printed()).toBe('Example words for this test only.');
    ui.close();
    // A field notice is printed the same way.
    ui.toast('Example notice.');
    expect(p.root.querySelector('.pk-toast').firstElementChild.textContent).toBe('E');
    // Battle narration too.
    const mon = (species) => ({ species, hp: 20, maxHp: 20, level: 5, status: null, xp: 0, xpNext: 10, moves: [{ name: 'Tackle', type: 'normal', pp: 5, maxPp: 5 }] });
    ui.battle({ party: [mon('Pikachu')], bag: {}, battle: { enemy: mon('Rattata'), active: 0, remaining: [] } }, 'x');
    expect(p.root.querySelector('.pk-bline').textContent).toBe('W'); // "What will PIKACHU do?"
    ui.battle(null);
    // Options: the choices that exist, in order. Nothing about animations or motion.
    ui.panel('settings', game);
    const options = p.root.querySelectorAll('.pk-option legend').map((l) => l.textContent);
    expect(options).toEqual(['Text speed', N.itemName('Exp. Share'), 'Sound', 'P button', 'Hints']);
    expect(p.root.querySelector('[data-fu=event-edition]')).toBeNull();
    expect(p.root.querySelector('[data-fu=anim]')).toBeNull();
    expect(p.root.querySelector('.pk-body').textContent).not.toMatch(/animation|motion|reduced/i);
    // A press of every option value reaches the game as that option and nothing else.
    sent.length = 0;
    for (const b of p.root.querySelectorAll('.pk-option button')) p.tap(b);
    expect(sent.map(([a]) => a).filter((a) => a !== 'menu-sound' && a !== 'text-speed' && a !== 'exp-share' && a !== 'sound' && a !== 'stream-button')).toEqual([]);
    expect(sent.some(([a]) => a === 'reduced')).toBe(false);
    expect(askedAboutMotion(p)).toEqual([]);
    if (legacy) expect(p.storage[KEY]).toBe(OFF);
    undo();
    undo = null;
  }
});

test('the timing of every scene is one number: asking for less motion, or a low device, changes none', () => {
  legacyDevice();
  const move = { kind: 'move', move: 'Thunderbolt', result: 'hit', side: 'own', text: 'Pikachu used Thunderbolt. It lost 12 HP.' };
  expect(moveTiming(move, true)).toEqual(moveTiming(move));
  expect(moveTiming(move).land).toBeGreaterThan(0.14); // not the old 0.14 s stationary cue
  expect(moveStarts(move, true)).toBe(STRIKE.command);
  expect(performanceAt(move, moveTiming(move).land, true)).not.toBeNull();
  for (const beat of [
    move,
    { kind: 'faint', side: 'foe', text: 'Rattata fainted.' },
    { kind: 'send', side: 'foe', text: 'Lass sent out Pidgey.' },
    { kind: 'switch', text: 'Come back!' },
    { kind: 'item', text: 'Used a Potion.' },
    { kind: 'hurt', text: 'Hurt by poison.' },
    { kind: 'heal', cause: 'drain', text: 'Energy returned.' },
    { kind: 'stuck', text: 'It is fast asleep.' },
    { kind: 'ball', shakes: 2, caught: false, text: 'It broke free!' },
    { kind: 'ball', shakes: 3, caught: true, text: 'Caught!' },
  ]) {
    expect(beatSeconds(beat, true), beat.kind).toBe(beatSeconds(beat));
    expect(impact(beat, true), beat.kind).toBe(impact(beat));
  }
  expect(beatSeconds({ kind: 'faint', text: 'x' })).toBe(1);
  expect(impact({ kind: 'heal', cause: 'drain' })).toBe(0.32);
  expect(ballLands(true)).toBe(BALL.release + BALL.fly);
  expect(arrivalSeconds(true)).toBe(BALL.release + 0.5);
  expect(closingSeconds(true, false, true)).toBe(1.2);
  expect(closingSeconds(false, false, true)).toBe(0.9);
  expect(trainerCue({ kind: 'cheer', age: 0.2 }, 'own', true)).toBe('win');
  for (const n of [1, 6]) expect(treatmentFrame(n, 0, true).duration).toBe(treatmentFrame(n, 0).duration);
  expect(treatmentFrame(1, 0).duration).toBeCloseTo(3.16, 9);
  expect(openingBeatSeconds(1, true)).toBe(openingBeatSeconds(1));
  expect(evolutionTiming(true)).toEqual({ change: 1100, settled: 2400 });
  for (const kind of ['wild', 'gym', 'champion']) expect(entryTiming(kind, true)).toEqual(entryTiming(kind, false));
  expect(Object.keys(MOVE_BUDGET).sort()).toEqual(['low', 'normal', 'solids']);
  expect(Object.keys(edition)).toEqual(['evolutionQueue']); // no still mode, no edition choice
  expect(roomKit.calm).toBeUndefined();
});

test('a fight on an old device: the fall, the shake and the trainers’ acting are all played', () => {
  legacyDevice();
  const mon = (species) => ({ species, hp: 10 });
  const view = new BattleView(true),
    state = { party: [mon('Pikachu')], battle: { enemy: mon('Rattata'), active: 0, remaining: [], trainer: 'Lass' } };
  view.enter(state, 'route1', null, null);
  const played = [],
    play = view.effects.play;
  view.effects.play = (kind, o) => (played.push(kind), play(kind, o));
  let t = 0;
  // The fourth argument is where an old caller passed "reduced". It changes nothing.
  const frames = (seconds) => {
    for (const end = t + seconds; t < end - 1e-9; ) view.update((t += 1 / 60), 1 / 60, 1.6, true);
  };
  frames(1);
  expect(played.filter((k) => k === 'send')).toHaveLength(2); // both come out in their light
  view.play({ kind: 'faint', side: 'foe', foe: { species: 'Rattata', hp: 0 } });
  frames(0.25);
  expect(view.b.visible).toBe(true); // still falling: it used to vanish at 0.22 s
  expect(played.includes('faint')).toBe(false);
  frames(0.4);
  expect(played.includes('faint')).toBe(true);
  expect(view.b.visible).toBe(true);
  frames(0.3);
  expect(view.b.visible).toBe(false);
  view.play({ kind: 'cheer' });
  frames(0.1);
  expect([view.redCue, view.foeCue]).toEqual(['win', 'lose']);
  view.effects.dispose();
  // The effects themselves: a hit jolts the picture whatever flag an old caller still passes.
  const fx = createEffects(new T.Group());
  fx.update(0, 1 / 60, true);
  fx.play('ground', { from: new T.Vector3(-1, 0.5, 0), to: new T.Vector3(1, 0.5, 0), size: 1.6, duration: 0.39, reduced: true });
  let most = 0;
  for (let i = 0; i < 60; i++) {
    fx.update(i / 60, 1 / 60, true);
    most = Math.max(most, fx.shake);
  }
  expect(most).toBeGreaterThan(0.5);
  fx.dispose();
});

test('detail is a matter of the device, never of a motion setting', () => {
  const p = legacyDevice();
  const was = getSurfaceQuality();
  try {
    setSurfaceQuality({ low: false, maxLayers: 8, reducedMotion: true });
    expect(Object.keys(getSurfaceQuality()).sort()).toEqual(['extraTriangles', 'far', 'low', 'maxLayers', 'near']);
    // A wide device with stored Off and a system asking for less motion still draws its coats.
    expect(noCoats()).toBe(false);
    // A low or narrow device draws none, as before: that is a budget, and it removes no motion.
    setSurfaceQuality({ low: true });
    expect(noCoats()).toBe(true);
    setSurfaceQuality({ low: false, maxLayers: 0 });
    expect(noCoats()).toBe(true);
  } finally {
    setSurfaceQuality(was);
  }
  expect(askedAboutMotion(p)).toEqual([]);
  expect(p.storage[KEY]).toBe(OFF);
});

// ---------------------------------------------------------------------------- inventory
// Every source file of the game, with no directory left out: scenes, moves, the model
// viewer, menus, rooms, the landscape and the style sheets.
const src = new URL('../src/', import.meta.url).pathname,
  root = new URL('../', import.meta.url).pathname;
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const path = join(dir, f);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const files = [...walk(src).filter((f) => /\.(js|css)$/.test(f) && !/\.test\.js$/.test(f)), root + 'index.html'];
const read = (f) => readFileSync(f, 'utf8');
const comment = (line) => /^(\/\/|\/\*|\*)/.test(line.trim());
function lines(pattern, { code = false } = {}) {
  const hits = [];
  for (const f of files)
    for (const [i, line] of read(f).split('\n').entries())
      if (pattern.test(line) && !(code && comment(line))) hits.push(`${f.slice(root.length)}:${i + 1}`);
  return hits;
}
test('no file asks a system for reduced motion, in script or in a style sheet', () => {
  expect(files.length).toBeGreaterThan(270);
  expect(files.filter((f) => f.endsWith('.css')).length).toBeGreaterThanOrEqual(15);
  expect(lines(/prefers-reduced-motion/i)).toEqual([]);
  expect(lines(/prefers-reduced|reduced-motion|reduce\)/i)).toEqual([]);
  // Every media query the scripts ask is about the size or the pointer of the device.
  const asked = [];
  for (const f of files.filter((f) => f.endsWith('.js')))
    for (const m of read(f).matchAll(/matchMedia\??\.?\(\s*('[^']*'|"[^"]*"|`[^`]*`|[\w.]+)/g)) asked.push(m[1]);
  expect(asked.length).toBeGreaterThanOrEqual(4);
  for (const q of asked) expect(/^touchLayout$|^'\(max-width: ?760px\)'$/.test(q), q).toBe(true);
  // Every media condition in the style sheets, likewise.
  const conditions = new Set();
  for (const f of files.filter((f) => f.endsWith('.css')))
    for (const m of read(f).matchAll(/@media\s*([^{]+)\{/g))
      for (const feature of m[1].matchAll(/\(\s*([a-z-]+)/g)) conditions.add(feature[1]);
  expect([...conditions].sort()).toEqual([
    'any-pointer',
    'forced-colors',
    'hover',
    'max-height',
    'max-width',
    'min-aspect-ratio',
    'min-height',
    // how fine the screen is: the number on a small ball mark (tests/sloppy-ball.test.js)
    'min-resolution',
    'min-width',
    'orientation',
  ]);
});
test('no setting, class, option or branch for less motion is left in the game', () => {
  // Words: the old option and everything it was called on its way through the code.
  for (const gone of [
    /reducedMotion/,
    /stillEvents/,
    /pk-reduced/,
    /data-motion|dataset\.motion/,
    /savedReduced|motionSupplied/,
    /'anim'/,
    /MOVE_BUDGET\.reduced/,
    /\be\.calm\b|\ba\.calm\b|\bcalm\(\)/,
    /\.still\b/,
  ])
    expect(lines(gone), String(gone)).toEqual([]);
  // The old option's name survives in one place: the comment that says it is no longer read.
  expect(lines(/Battle animations/)).toEqual(['src/ui/preferences.js:5']);
  // `reduced` and `reduce` as a name in code. One comment about leaf light uses the word.
  expect(lines(/\breduced?\b(?!\()/, { code: true })).toEqual([]);
  expect(lines(/\breduced\b/)).toEqual(['src/render/shelter-columns.js:299']);
  // What an older build stored for "Event scenes" is named in one comment and read nowhere.
  expect(lines(/enhanced-events/)).toEqual(['src/presentation/event-edition.js:3']);
  expect(lines(/enhancedEvents|setEnhancedEvents|event-edition'/, { code: true })).toEqual([]);
  expect(lines(/'Standard'|'Enhanced'|Event scenes/, { code: true })).toEqual([]);
  // The stored record is read in one place, and only for sound.
  expect(lines(/kanto\.field\.preferences\.v1/)).toEqual(['src/ui/preferences.js:1']);
  const prefs = read(src + 'ui/preferences.js');
  expect(prefs.match(/\br\.\w+|'\w+' in r/g)).toEqual(["'mute' in r", 'r.mute']);
  // Nothing switches an animation or a transition off, with one standing exception: the
  // area caption, which has never had one.
  expect(lines(/animation(-name)?:\s*none|transition:\s*none|animation-play-state/)).toEqual(['src/ui/cartridge.css:415']);
  expect(read(src + 'ui/cartridge.css').split('\n').slice(413, 416).join('')).toContain('.pk-ui .pk-placeboard');
});
