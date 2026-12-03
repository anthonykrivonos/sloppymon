// The stream's controls and its sound: which key, which rule says it may run, the touch pad's
// own button and the setting that shows it (in the game's real interface, in a small test
// document), and the trickle (src/sound.js) on a recording stand-in for the Web Audio API.
import { test, expect, afterEach } from 'bun:test';
import { readFileSync } from 'node:fs';
import { makePage, makeEvent } from './fixtures/mini-dom.js';
import { FakeAudioContext } from './fixtures/music-fake-audio.js';
import { createUI } from '../src/interface.js';
import { atlas, towns, routes } from '../src/atlas.js';
import { createGame } from '../src/core/game.js';
import { FieldSound } from '../src/sound.js';
import { controlHints } from '../src/ui/control-hints.js';
import { pageBody } from '../src/ui/pages.js';
import { optionCard } from '../src/ui/tooltip-book.js';
import { streamButtonPreference } from '../src/ui/stream-button.js';
import { SHORTCUTS, STREAM_KEY, STREAM_PAD_BUTTON, streamAllowed, streamWanted } from '../src/stream/control.js';
import { copy } from '../src/locales/ui/index.js';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const undo = [];
afterEach(() => {
  while (undo.length) undo.pop()();
});
function interfaceOn(info = {}) {
  const page = makePage(),
    sent = [];
  undo.push(page.install());
  const ui = createUI(page.root, (action, payload) => sent.push([action, payload]), { towns, routes, bounds: atlas.bounds }),
    game = createGame();
  ui.play();
  ui.sync(game, info);
  return { page, ui, sent, game };
}

test('P is the stream and T is the party', () => {
  expect(STREAM_KEY).toBe('KeyP');
  expect(SHORTCUTS.KeyP).toBeUndefined();
  expect(SHORTCUTS.KeyT).toBe('party');
  expect(SHORTCUTS.KeyB).toBe('party'); // as before
  expect(SHORTCUTS.KeyM).toBe('map');
  expect(Object.values(SHORTCUTS)).not.toContain('stream'); // it is held, never a page
  // The game takes its shortcuts from that table and holds P like a movement key.
  const main = read('src/main.js');
  expect(main).toContain('const bindings = SHORTCUTS;');
  expect(main).not.toMatch(/KeyP:\s*'party'/);
  expect(main).toMatch(/'KeyX',\s*STREAM_KEY,\s*\]\.includes\(e\.code\)/);
  expect(main).toContain('gamepad?.buttons[STREAM_PAD_BUTTON]?.pressed');
  expect(STREAM_PAD_BUTTON).toBe(2); // X: A is 0 (interact) and B is 1 (run)
  // Held by any of the three.
  expect(streamWanted(new Set(), false, false)).toBe(false);
  expect(streamWanted(new Set(['KeyP']), false, false)).toBe(true);
  expect(streamWanted(new Set(['KeyT']), false, false)).toBe(false);
  expect(streamWanted(new Set(), true, false)).toBe(true);
  expect(streamWanted(new Set(), false, true)).toBe(true);
  // What the controls list says.
  const keys = controlHints(false).legend,
    touch = controlHints(true).legend;
  expect(keys).toContainEqual([expect.stringContaining('Party'), 'M / T']);
  expect(keys).toContainEqual(['Take a leak', 'Hold P']);
  expect(touch).toContainEqual(['Take a leak', 'Hold P. Turn the button on in Options']);
  expect(JSON.stringify([keys, touch])).not.toContain('M / P');
});

test('it may run only while the player has control', () => {
  const free = { playing: true };
  expect(streamAllowed(free)).toBe(true);
  for (const taken of ['battle', 'staged', 'locked', 'photo', 'modal', 'opening', 'riding', 'treatment', 'scene', 'entry'])
    expect(streamAllowed({ ...free, [taken]: true }), taken).toBe(false);
  expect(streamAllowed({ playing: false })).toBe(false); // the title screen
  expect(streamAllowed({})).toBe(false);
  // The game asks with every one of those facts, on every frame, and draws by the answer.
  const main = read('src/main.js');
  for (const fact of ['playing', 'battle', 'staged', 'locked', 'photo', 'modal', 'opening', 'riding', 'treatment', 'scene', 'entry'])
    expect(main, fact).toMatch(new RegExp(`f\\.${fact} = `));
  expect(main).toContain('stream: (streamFree = mayStream()) && wantsStream(),');
  // and a locked game drops a held touch button
  expect(main).toMatch(/lock\(on\) \{[^\n]*heldSprint = heldStream = false/);
});

test('the touch button is there only with the setting on: a device preference, on by default', () => {
  const store = {},
    storage = () => ({ getItem: (k) => store[k] ?? null, setItem: (k, v) => void (store[k] = v) });
  let pref = streamButtonPreference(storage);
  expect(pref.enabled).toBe(true); // a new device shows it
  expect(store).toEqual({}); // and nothing is written until the player chooses
  pref.set(false);
  expect(pref.enabled).toBe(false);
  expect(store).toEqual({ 'kanto.yellow.stream-button': 'off' });
  expect(streamButtonPreference(storage).enabled).toBe(false); // remembered by the device
  pref.set('yes'); // not a choice
  expect(pref.enabled).toBe(false);
  pref.set(true);
  expect(streamButtonPreference(storage).enabled).toBe(true);
  expect(store).toEqual({ 'kanto.yellow.stream-button': 'on' });
  // Storage that cannot be read: on, and the choice still holds for the session.
  const broken = streamButtonPreference(() => {
    throw new Error('unavailable');
  });
  expect(broken.enabled).toBe(true);
  broken.set(false);
  expect(broken.enabled).toBe(false);
  // It is no part of a journey: the key is its own, like the text speed's.
  expect(read('src/ui/stream-button.js')).not.toMatch(/journey-store|serialize\(|core\//);

  // Off: the pad is exactly as it was.
  const { page, ui, sent, game } = interfaceOn({ streamButton: false });
  const pad = page.root.querySelector('.pk-thumb-buttons');
  const names = () => pad.querySelectorAll('button').map((b) => b.textContent.trim());
  expect(names()).toEqual(['A', 'B']);
  expect(page.root.querySelector('.fu-touch-stream')).toBeNull();
  expect(page.root.classList.contains('has-stream-button')).toBe(false);
  // On: a third button, after B in the pad.
  ui.sync(game, { streamButton: true });
  expect(names()).toEqual(['A', 'B', 'P']);
  const p = page.root.querySelector('.fu-touch-stream');
  expect(p.parentElement).toBe(pad);
  expect(p.getAttribute('aria-label')).toBe('Hold to take a leak');
  expect(p.getAttribute('data-caption')).toBe('LEAK');
  expect(p.getAttribute('type')).toBe('button');
  expect(page.root.classList.contains('has-stream-button')).toBe(true);
  ui.sync(game, { streamButton: true }); // drawn again: still one
  expect(page.root.querySelectorAll('.fu-touch-stream').length).toBe(1);
  // Held with a finger: the stream runs for as long as it is held.
  sent.length = 0;
  const down = makeEvent('pointerdown', { pointerType: 'touch', pointerId: 21, button: 0 });
  p.dispatchEvent(down);
  expect(sent).toEqual([['stream', true]]);
  expect(down.defaultPrevented).toBe(true); // no selection, no callout, no zoom from a held finger
  expect(p.classList.contains('held')).toBe(true);
  // a second finger on it changes nothing, and neither does another finger lifting elsewhere
  p.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 22, button: 0 }));
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 22 }));
  expect(sent).toEqual([['stream', true]]);
  // The stick and B work at the same time, each with its own finger.
  const stick = page.root.querySelector('.fu-stick'),
    run = page.root.querySelector('.fu-touch-run');
  stick.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 23, button: 0, clientX: 0, clientY: 0 }));
  run.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 24, button: 0 }));
  expect(sent.some(([a]) => a === 'joystick')).toBe(true);
  expect(sent.at(-1)).toEqual(['sprint', true]);
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 24 }));
  expect(sent.at(-1)).toEqual(['sprint', false]);
  expect(p.classList.contains('held')).toBe(true); // B's finger lifting did not end it
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 23 }));
  expect(sent.filter(([a]) => a === 'stream')).toEqual([['stream', true]]);
  // Its own finger lifts, wherever it lifts: it ends, once.
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 21 }));
  expect(sent.at(-1)).toEqual(['stream', false]);
  expect(p.classList.contains('held')).toBe(false);
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 21 }));
  expect(sent.filter(([a]) => a === 'stream').length).toBe(2);
  // A cancelled touch, a lost capture, a hidden page and a lost window all let go.
  for (const end of [
    () => page.win.dispatchEvent(makeEvent('pointercancel', { pointerId: 30 })),
    () => page.win.dispatchEvent(makeEvent('lostpointercapture', { pointerId: 30 })),
    () => page.visibility(true),
    () => page.win.dispatchEvent(makeEvent('blur')),
  ]) {
    page.visibility(false);
    p.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 30, button: 0 }));
    expect(sent.at(-1)).toEqual(['stream', true]);
    end();
    expect(sent.at(-1)).toEqual(['stream', false]);
  }
  page.visibility(false);
  // The long press that asks other options what they are never starts on it: no card comes up
  // over the game while it is held, and its release is not swallowed.
  p.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 31, button: 0 }));
  page.win.advance(2000);
  expect(ui.tips.shown).toBe(null);
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 31 }));
  expect(sent.at(-1)).toEqual(['stream', false]);
  // The keyboard holds it too (Space or Enter on the button).
  p.dispatchEvent(makeEvent('keydown', { code: 'Space' }));
  expect(sent.at(-1)).toEqual(['stream', true]);
  p.dispatchEvent(makeEvent('keydown', { code: 'Space', repeat: true }));
  p.dispatchEvent(makeEvent('keyup', { code: 'Space' }));
  expect(sent.at(-1)).toEqual(['stream', false]);
  // A menu over the field lets go of it.
  p.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 32, button: 0 }));
  expect(sent.at(-1)).toEqual(['stream', true]);
  page.key('Enter'); // the Start menu
  ui.sync(game, { streamButton: true });
  expect(sent.filter(([a]) => a === 'stream').at(-1)).toEqual(['stream', false]);
  page.key('Escape');
  // Turned off while held: it lets go and is gone, and the pad is as it was.
  ui.sync(game, { streamButton: true });
  const again = page.root.querySelector('.fu-touch-stream');
  again.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 33, button: 0 }));
  ui.sync(game, { streamButton: false });
  expect(sent.filter(([a]) => a === 'stream').at(-1)).toEqual(['stream', false]);
  expect(page.root.querySelector('.fu-touch-stream')).toBeNull();
  expect(names()).toEqual(['A', 'B']);
  expect(page.root.classList.contains('has-stream-button')).toBe(false);
  // It has a card of its own for a pointer that rests on it, the one of its setting.
  ui.sync(game, { streamButton: true });
  const button = page.root.querySelector('.fu-touch-stream');
  expect(button.getAttribute('data-tip')).toBe('stream-button:on');
  expect(ui.tips.optionOf(button)).toBe(button);
  expect(ui.tips.read(button)[0].title).toBe('P button');
});

test('Options has the setting, with its explanation and a card for each choice', () => {
  const game = createGame(),
    row = (info) => pageBody('settings', game, info, {});
  const off = row({});
  expect(off).toContain('<legend>P button</legend>');
  expect(off).toContain(
    'On: a P button sits above B on the touch pad. Hold it and Rick takes a leak on whatever is in front of him. It does nothing useful.',
  );
  expect(off).not.toContain('—');
  expect(off).toMatch(/data-fu="stream-button"[^>]*data-val="off"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-fu="stream-button"[^>]*data-val="off"|data-val="off"[^>]*aria-pressed="true"/);
  // In the real interface: tapping On asks the game for it, and only when it would change.
  const { page, ui, sent } = interfaceOn({ streamButton: false });
  ui.panel('settings', game);
  const choice = (v) => page.root.querySelectorAll('[data-fu=stream-button]').find((b) => b.dataset.val === v);
  expect(choice('off').getAttribute('aria-pressed')).toBe('true');
  expect(choice('on').getAttribute('aria-pressed')).toBe('false');
  sent.length = 0;
  page.tap(choice('off'));
  expect(sent.filter(([a]) => a === 'stream-button')).toEqual([]);
  page.tap(choice('on'));
  expect(sent.filter(([a]) => a === 'stream-button')).toEqual([['stream-button', true]]);
  ui.sync(game, { streamButton: true });
  expect(choice('on').getAttribute('aria-pressed')).toBe('true');
  page.tap(choice('off'));
  expect(sent.filter(([a]) => a === 'stream-button').at(-1)).toEqual(['stream-button', false]);
  ui.panel(null, game);
  // The game keeps the choice on the device and tells the interface.
  const main = read('src/main.js');
  expect(main).toContain("if (action === 'stream-button') {");
  expect(main).toContain('streamButton: streamPad.enabled,');
  // Each choice has its tooltip.
  for (const value of ['on', 'off']) {
    const card = optionCard('stream-button', value, { info: { streamButton: value === 'on' } });
    expect(card.title).toBe('P button');
    expect(card.text.join(' ')).toContain('This is the setting in use.');
  }
  expect(copy('options.streamButton')).toBe('P button');
});

test('the button sits directly above B, and what is written over the pad keeps clear of it', () => {
  // Sizes and overlap are measured in a browser (docs/screens, TESTING.md); here, the rules
  // that place it are held.
  const css = read('src/ui/stream-button.css'),
    rule = (selector) => {
      const at = css.indexOf(selector);
      expect(at, selector).toBeGreaterThanOrEqual(0);
      return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
    };
  const place = rule('.pk-thumb-buttons .fu-touch-stream,');
  expect(place).toMatch(/position:\s*absolute/);
  expect(place).toMatch(/right:\s*0/); // B is the last button of the pad: its right edge
  expect(place).toMatch(/bottom:\s*calc\(100% \+ 2px\)/); // over the pad's own height, B's caption included
  expect(place).toMatch(/user-select:\s*none/);
  expect(place).toMatch(/-webkit-touch-callout:\s*none/);
  // It is a button of the pad, so the pad's rules give it its face, its 44 px and no gestures.
  expect(read('src/interface.css')).toMatch(/\.pk-thumb-buttons button \{[^}]*touch-action:\s*none/);
  expect(read('src/ui/handheld-layout.css')).toMatch(/\.pk-thumb-buttons button,[^{]*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px/);
  // Every rule that moves anything else needs the button to be there.
  for (const block of css.split('}')) {
    const selector = block.slice(0, block.indexOf('{'));
    if (/fu-prompt|pk-toast|grid-template/.test(block)) expect(selector + block).toContain('.has-stream-button');
  }
  expect(css).not.toMatch(/prefers-reduced-motion/);
});

test('the trickle: one voice that follows what is landing, silent when muted, gone when it stops', () => {
  const sound = new FieldSound(),
    ctx = new FakeAudioContext(),
    Param = ctx.createGain().gain.constructor;
  // (the stand-in has no filter of its own: one with the two values a band-pass has)
  ctx.createBiquadFilter = () => Object.assign(ctx.createGain(), { kind: 'filter', frequency: new Param(350), Q: new Param(1) });
  // No audio yet: nothing happens, nothing throws.
  sound.trickle({ level: 1, soft: 1, hard: 0, water: 0 });
  sound.ctx = ctx;
  sound.main = ctx.createGain();
  sound.noise = ctx.createBuffer(1, 1000, 44100);
  const sources = () => ctx.started.filter((n) => n.kind === 'buffer');
  sound.trickle({ level: 0, soft: 0, hard: 0, water: 0 });
  expect(sources().length).toBe(0);
  // Something lands: one looping source of noise, through filters, into the game's own output.
  sound.trickle({ level: 0.8, soft: 1, hard: 0, water: 0 });
  expect(sources().length).toBe(1);
  const voice = sound.stream;
  expect(voice.source.loop).toBe(true);
  expect(voice.source.buffer).toBe(sound.noise);
  expect(voice.out.to).toContain(sound.main);
  const last = (param) => param.events.at(-1)[1];
  expect(last(voice.out.gain)).toBeGreaterThan(0.2);
  const earth = last(voice.band.frequency);
  // Every frame: the same voice, never another.
  for (let n = 0; n < 120; n++) {
    ctx.advance(1 / 60);
    sound.trickle({ level: 0.8, soft: 0, hard: 1, water: 0 });
  }
  expect(sources().length).toBe(1);
  expect(last(voice.band.frequency)).toBeGreaterThan(earth * 1.5); // a floor is brighter than earth
  expect(last(voice.wet.gain)).toBe(0);
  // Water: the gurgle comes in, and its pitch wanders.
  const pitches = new Set();
  for (let n = 0; n < 120; n++) {
    ctx.advance(1 / 60);
    sound.trickle({ level: 0.8, soft: 0, hard: 0, water: 1 });
    pitches.add(last(voice.gurgle.frequency));
  }
  expect(last(voice.wet.gain)).toBeGreaterThan(1);
  expect(pitches.size).toBeGreaterThan(8);
  for (const f of pitches) {
    expect(f).toBeGreaterThanOrEqual(420);
    expect(f).toBeLessThanOrEqual(1040);
  }
  // It stops: the voice dies away and is taken apart.
  sound.trickle({ level: 0, soft: 0, hard: 0, water: 0 });
  expect(sound.stream).toBe(null);
  expect(last(voice.out.gain)).toBe(0);
  expect(voice.source.stopTime).toBeGreaterThan(ctx.currentTime);
  ctx.advance(1);
  expect(voice.source.connected).toBe(false);
  expect(voice.out.connected).toBe(false);
  // Sound off in Options: no voice is made, and one that is sounding ends.
  sound.trickle({ level: 1, soft: 1, hard: 0, water: 0 });
  expect(sources().length).toBe(2);
  sound.muted = true;
  sound.trickle({ level: 1, soft: 1, hard: 0, water: 0 });
  expect(sound.stream).toBe(null);
  sound.trickle({ level: 1, soft: 1, hard: 0, water: 0 });
  expect(sources().length).toBe(2);
  // It takes no number from the dice the game rolls.
  expect(read('src/sound.js').match(/trickle\(audio\) \{[\s\S]*?\n  \}\n/)[0]).not.toContain('Math.random');
});
