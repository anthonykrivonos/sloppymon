// No animation or cutscene can be ended early (docs/REQUIRED-BEATS.md). Each scene below is
// the game's own module, driven the ways a player can reach it: keys, held keys, taps, a pad's
// A button, hiding the page, changing a preference. Each is also played on a device that an
// older build left with "Battle animations: Off" stored and whose system asks for reduced
// motion: it must get the same full-motion scene. The 3D pictures are not drawn here; what is
// checked is that time, and only time, moves a scene on, and that nothing is lost or repeated.
import { afterEach, expect, setSystemTime, test } from 'bun:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as T from 'three';
import { createUI } from '../src/interface.js';
import { Opening, openingBeatSeconds, openingCuts } from '../src/opening.js';
import { createBattleEntry } from '../src/presentation/battle-entry.js';
import { entryTiming } from '../src/presentation/battle-slate.js';
import { createEvolutionView, evolutionTiming } from '../src/presentation/evolution-view.js';
import { firstCommandGate } from '../src/presentation/first-command.js';
import { continueReady, offerContinue, requiredBeat } from '../src/presentation/required-beat.js';
import { BattleView } from '../src/encounter-scene.js';
import { createEffects } from '../src/render/effects.js';
import { palletPlay } from '../src/story/pallet-play.js';
import { newPalletJourney } from '../src/story/pallet.js';
import { serialize, deserialize } from '../src/core/game.js';
import { measuredPlates } from '../tools/evolution-measures.js';
import originalPlates from '../src/presentation/plates.generated.json';
import {
  BALL,
  arrivalSeconds,
  beatSeconds,
  closingSeconds,
  impact,
  readSeconds,
} from '../src/turn.js';
import { TEXT_PACE, splitSpeech } from '../src/ui/handheld.js';
import { makePage, nameOf } from './fixtures/mini-dom.js';

import * as N from '../src/locales/names/index.js';
const FRAME = 1 / 60;
const CONFIRM = ['Enter', 'Space', 'KeyZ', 'KeyE'],
  CANCEL = ['Escape', 'KeyX', 'Backspace'],
  OTHER = ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'Digit1'],
  KEYS = [...CONFIRM, ...CANCEL, ...OTHER];
const flush = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r));
};
let undo = null;
afterEach(() => {
  undo?.();
  undo = null;
  setSystemTime(); // the real clock again, whatever a test did with its page
});
function page(options) {
  const p = makePage(options);
  undo = p.install();
  return p;
}
/** Everything a player can try on a scene, at once: keys, held keys, and every control in it. */
function hammer(p, scope) {
  for (const k of KEYS) {
    p.key(k);
    p.key(k, { repeat: true });
  }
  for (const b of scope?.querySelectorAll('button') || []) if (continueReady(b)) p.tap(b);
}
// The scenes are drawn by the game's own interface (docs/MENU-SYSTEM-AUDIT.md). These read it
// as a player meets it: the one text window, its speaker tab, its line and its ▼.
const shown = (el) => !!el && !el.closest('[hidden],[inert]');
const windowOf = (p) => {
  const q = (s) => p.root.querySelector(s);
  return {
    talk: q('.pk-talk'),
    more: q('.pk-more'),
    speaker: () => q('#pk-speaker').textContent,
    line: () => q('#pk-fullspeech').textContent,
    printed: () => q('#fu-speech').textContent,
    note: () => (shown(q('.pk-talk-note')) ? q('.pk-talk-note').textContent : null),
    /** Every control of the interface a finger, a mouse or Tab could reach right now. */
    controls: () => p.root.querySelectorAll('button,select,a,input,[role=button]').filter(shown),
  };
};
/** The page holds the canvas, the interface and the boot notice, and nothing beside them. */
const oneTree = (p) => expect(p.game.children.map((e) => e.id)).toEqual(['world', 'interface', 'boot']);

test('a required beat is moved by time alone', () => {
  const b = requiredBeat(1);
  expect([b.state, b.finished, b.remaining]).toEqual(['pending', false, 1]);
  // The whole surface: nothing to call that ends it.
  expect(Object.keys(b).sort()).toEqual(['elapsed', 'finished', 'remaining', 'seconds', 'state', 'step']);
  for (const bad of [0, -1, NaN, Infinity, undefined, '5']) expect(b.step(bad)).toBe(false);
  expect(b.elapsed).toBe(0);
  for (let i = 0; i < 59; i++) b.step(FRAME);
  expect(b.state).toBe('pending');
  b.step(FRAME);
  b.step(FRAME);
  expect([b.state, b.finished, b.remaining, b.elapsed]).toEqual(['finished', true, 0, 1]);
  const el = makePage().doc.createElement('button');
  offerContinue(el, false);
  expect([el.getAttribute('aria-disabled'), el.disabled, continueReady(el)]).toEqual(['true', false, false]);
  offerContinue(el, true);
  expect([el.hasAttribute('aria-disabled'), continueReady(el)]).toEqual([false, true]);
  el.hidden = true;
  expect(continueReady(el)).toBe(false);
});

// A device that used an older build: "Battle animations: Off" and "Event scenes: Standard" are
// still in its storage and its system asks for reduced motion. Every scene below must play on
// it exactly as on a new one.
const LEGACY = {
  'kanto.field.preferences.v1': JSON.stringify({ mute: false, reduced: true }),
  'kanto.yellow.enhanced-events': 'off',
};
const device = (legacy) => (legacy ? { reducedMotion: true, storage: { ...LEGACY } } : {});
const named = (legacy) => (legacy ? 'a device with stored Off and Standard and a system asking for less motion' : 'a new device');
/** Nothing asked the system about motion, and what the device had stored is untouched. */
function untouched(p, legacy) {
  expect(p.win.mediaAsked.filter((q) => /reduced-motion/.test(q))).toEqual([]);
  if (legacy) for (const key in LEGACY) expect(p.storage[key], key).toBe(LEGACY[key]);
}

// ---------------------------------------------------------------- Oak at the northern grass
function grass({ preview = false, legacy = false, speed = 'instant' } = {}) {
  const d = device(legacy);
  const p = page({ ...d, storage: { ...d.storage, 'kanto.yellow.text-speed': speed } });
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
  const log = { cues: [], ended: 0, fx: [] };
  const sound = {
    fx: (k) => log.fx.push(k),
    music: { clearEvents() {}, events: (e) => log.cues.push(...e) },
  };
  const ui = createUI(p.root, () => {});
  if (!preview) ui.play();
  const opening = new Opening(world, p.root, sound, () => log.ended++, ui);
  // The second argument is what an old caller passed for reduced motion. It is not read.
  opening.open(preview ? null : () => log.ended++, legacy);
  const w = windowOf(p);
  return {
    p,
    ui,
    opening,
    log,
    w,
    next: () => w.more,
    scene: () => p.root.querySelector('.pk-talk.pk-scene'),
    frames(seconds) {
      for (let t = 0; t < seconds - 1e-9; t += FRAME) opening.frame(FRAME, legacy);
    },
  };
}
for (const preview of [false, true])
  for (const legacy of [false, true])
    test(`Oak's two cuts play in full ${preview ? 'in the title preview' : 'on a new journey'}, ${named(legacy)}; one control, which waits for each`, () => {
      const g = grass({ preview, legacy });
      // The shared text window of the interface, and nothing beside the interface.
      expect(g.scene()).toBe(g.w.talk);
      expect(shown(g.w.talk)).toBe(true);
      oneTree(g.p);
      expect(g.p.doc.querySelector('.prologue')).toBeNull();
      expect(g.p.root.inert).toBe(false);
      expect(g.p.root.style.visibility).toBeUndefined();
      // Nothing else of the interface is on screen with it: not the title, not the field.
      expect(shown(g.p.root.querySelector('.pk-title'))).toBe(false);
      expect(shown(g.p.root.querySelector('.pk-field'))).toBe(false);
      expect(g.p.doc.querySelector('.pro-skip')).toBeNull();
      expect(g.opening.state).toBe('pending');
      for (let cut = 0; cut < openingCuts; cut++) {
        const seconds = openingBeatSeconds(cut, legacy);
        expect(seconds).toBe(openingBeatSeconds(cut)); // one length on every device
        expect(g.opening.phase).toBe(cut);
        // Who speaks is on the speaker tab and the line is in the window.
        expect(g.w.speaker()).toBe(cut ? `Wild ${N.speciesName('Pikachu')}` : N.personName('Professor Oak'));
        expect(g.w.line().length).toBeGreaterThan(40);
        // While the cut plays there is no control at all, and the window itself has the focus.
        expect(g.w.controls()).toEqual([]);
        expect(g.p.doc.activeElement).toBe(g.w.talk);
        expect(continueReady(g.next())).toBe(false);
        // Every frame but the last of this cut: nothing a player does moves it on.
        for (let t = FRAME; t < seconds - FRAME; t += FRAME) {
          g.opening.frame(FRAME, legacy);
          if (Math.round(t / FRAME) % 7 === 0) {
            hammer(g.p, g.scene());
            g.p.tap(g.next());
            g.opening.next();
            g.ui.confirm(); // a pad's A
            g.ui.close(); // nothing but its owner ends a scene
          }
          expect(g.opening.phase).toBe(cut);
          expect(g.w.controls()).toEqual([]);
          // Oak's throw is thrown in full: the ball is in the air for its whole flight.
          if (cut === 1 && t < BALL.release + 0.95 - FRAME) expect(g.log.cues).toEqual([]);
        }
        expect(g.opening.state).toBe('pending');
        expect(g.opening.active).toBe(true);
        g.frames(3 * FRAME);
        expect(g.opening.state).toBe('finished');
        // Played: the window's own ▼ is the one control, named for what it does, with the cursor.
        expect(g.w.controls()).toEqual([g.next()]);
        expect(continueReady(g.next())).toBe(true);
        expect(g.p.doc.activeElement).toBe(g.next());
        expect(nameOf(g.next())).toMatch(cut ? (preview ? /^Return to title$/ : /^Follow \S+ to the lab$/) : /^Look at the grass$/);
        // It waits for the player, and Cancel is still not a way out.
        g.frames(2);
        for (const k of CANCEL) g.p.key(k);
        g.p.key('Enter', { repeat: true });
        expect(g.opening.phase).toBe(cut);
        expect(g.opening.active).toBe(true);
        if (cut === 0) expect(g.log.cues).toEqual([]); // nothing of the catch has happened yet
        [() => g.p.key('Enter'), () => g.p.key('KeyE'), () => g.p.tap(g.next()), () => g.ui.confirm()][
          (2 * cut + +preview + 2 * +legacy) % 4
        ]();
      }
      expect(g.opening.active).toBe(false);
      expect(g.scene()).toBeNull();
      expect(g.ui.talking()).toBe(false);
      expect(g.p.root.inert).toBe(false);
      // The interface is as it was before: the title in the preview, the field on a journey.
      expect(shown(g.p.root.querySelector(preview ? '.pk-title' : '.pk-field'))).toBe(true);
      // The catch was shown and its cue sounded exactly once; the scene ended exactly once.
      expect(g.log.cues).toEqual(['SFX_CAUGHT_MON']);
      expect(g.log.ended).toBe(1);
      untouched(g.p, legacy);
    });
test("Oak's line is printed letter by letter like any other; the ▼ waits for the line and for the cut", () => {
  const g = grass({ speed: 'normal' }),
    full = g.w.line();
  // The cut is played long before the line is out: the ▼ is still not there.
  g.frames(openingBeatSeconds(0) + 0.1);
  expect(g.opening.state).toBe('finished');
  g.p.win.advance(TEXT_PACE.normal * 20);
  expect(g.w.printed()).toBe(full.slice(0, 21));
  expect(g.w.controls()).toEqual([]);
  expect(g.opening.next()).toBe(true); // (the scene itself could go on: it is the window that waits)
  expect(g.opening.phase).toBe(1);
  // Second cut: this time the line is out long before the throw has been thrown.
  const second = g.w.line();
  g.p.win.advance(TEXT_PACE.normal * (second.length + 2));
  expect(g.w.printed()).toBe(second);
  expect(g.opening.state).toBe('pending');
  expect(g.w.controls()).toEqual([]);
  for (const k of CONFIRM) g.p.key(k);
  expect(g.opening.phase).toBe(1);
  g.frames(openingBeatSeconds(1) + 0.1);
  expect(g.w.controls()).toEqual([g.next()]);
  // Hurrying a line is not leaving a cut: Confirm completes the print and moves nothing on.
  const h = grass({ speed: 'slow' });
  h.p.win.advance(TEXT_PACE.slow * 3);
  expect(h.w.printed().length).toBeLessThan(6);
  h.p.key('Enter');
  expect(h.w.printed()).toBe(h.w.line());
  expect([h.opening.phase, h.opening.state]).toEqual([0, 'pending']);
  expect(h.w.controls()).toEqual([]);
});
test('a text window that something else closed is put back while Oak’s scene plays', () => {
  const g = grass();
  g.frames(0.2);
  g.ui.play(); // as a new journey would: the interface drops everything it shows
  expect(g.ui.scening()).toBe(false);
  g.frames(FRAME);
  expect(g.ui.scening()).toBe(true);
  expect(g.w.speaker()).toBe(N.personName('Professor Oak'));
  expect(g.opening.phase).toBe(0);
});
test("Oak's scene shows one Red: the player's own figure stays away while it plays", () => {
  // On a new journey the scene opens from a step, in the middle of a frame; the field is then
  // drawn once more and shows the player and the partner again (src/world.js). The scene has
  // its own actors, so the field's are put away again on each of its frames.
  const g = grass();
  const parts = ['red', 'buddy', 'sh', 'psh'].map((k) => g.opening.world[k]);
  for (const part of parts) expect(part.visible).toBe(false);
  for (const part of parts) part.visible = true; // what the rest of that frame does
  g.opening.frame(FRAME);
  for (const part of parts) expect(part.visible).toBe(false);
  // And when the scene has been played, the player is back.
  g.frames(openingBeatSeconds(0) + 0.1);
  g.p.tap(g.next());
  for (const part of parts) part.visible = true;
  g.frames(openingBeatSeconds(1) + 0.1);
  for (const part of parts) expect(part.visible).toBe(false);
  g.p.tap(g.next());
  expect(g.opening.active).toBe(false);
  expect(g.opening.world.red.visible).toBe(true);
  expect(g.opening.world.sh.visible).toBe(true);
});
test("Oak's cuts last long enough to read, and the throw is never shorter than its flight", () => {
  expect(openingBeatSeconds(0)).toBeGreaterThanOrEqual(1.5);
  expect(openingBeatSeconds(1)).toBeGreaterThanOrEqual(Math.max(1.5, BALL.release + 0.95));
  expect(readSeconds('x'.repeat(500))).toBe(1.7);
});
test('closing the page during Oak’s scene replays it from its start, and gives nothing twice', () => {
  // The stage is saved before the scene opens and moves on only when the scene has ended.
  const game = newPalletJourney();
  game.flags.pallet = 'grass';
  let saved = null,
    captures = 0,
    finish = null,
    room = null;
  const hooks = (g) => ({
    game: () => g,
    room: () => room,
    openRoom: (b) => (room = b),
    redraw() {},
    capture: (done) => (captures++, (finish = done)),
    battle() {},
    say() {},
    toast() {},
    persist: () => (saved = serialize(g)),
  });
  const play = palletPlay(hooks(game));
  expect(play.step({ x: 0, z: 75 }, 0, 77)).toBe(true);
  expect([game.flags.pallet, captures, JSON.parse(JSON.stringify(deserialize(saved).flags.pallet))]).toEqual(['catch', 1, 'catch']);
  expect(game.party).toHaveLength(0);
  // Reload mid-scene: Continue opens the same scene again from the saved stage.
  const resumed = deserialize(saved);
  room = null;
  const again = palletPlay(hooks(resumed));
  again.resume(false);
  expect([captures, resumed.flags.pallet, resumed.party.length]).toEqual([2, 'catch', 0]);
  // Only its end moves the story on, once; a reload after that does not open it again.
  finish();
  expect([resumed.flags.pallet, room?.id, resumed.party.length]).toEqual(['table', 'oak-lab', 0]);
  const after = deserialize(saved);
  palletPlay(hooks(after)).resume(false);
  expect(captures).toBe(2);
  expect(after.flags.pallet).toBe('table');
});

// ---------------------------------------------------------------------- battle entrance
const wild = () => ({ kind: 'wild', biome: 'route1', enemy: { species: 'Mankey', level: 7 } });
const leader = () => ({ kind: 'trainer', trainer: 'Brock', opponentId: 'gym-pewter', enemy: { species: 'Geodude', level: 12 } });
function entrance(bout, { legacy = false, low = false, fight = false } = {}) {
  const p = page(device(legacy));
  const sent = [],
    ui = createUI(p.root, (a, v) => sent.push([a, v]));
  if (fight) {
    // A fight is on screen beneath the entrance, with its command menu and the cursor on FIGHT.
    ui.play();
    ui.battle(fightState(), 'A wild Mankey appeared!');
  }
  const view = createBattleEntry(p.root, () => ui),
    // `reduced` is what an old caller passed. It is not read.
    shown = view.show(bout, { fresh: true, location: 'Route 1', reduced: legacy, low });
  const plane = () => p.doc.querySelector('.be-plane');
  return { p, ui, sent, view, shown, plane, q: (s) => plane()?.querySelector(s) };
}
test('the battle entrance moves in, holds its reading time and leaves by itself, on every device; nothing ends it sooner', () => {
  for (const [bout, kind] of [[wild(), 'wild'], [leader(), 'gym']])
    for (const low of [false, true])
      for (const legacy of [false, true]) {
        const e = entrance(bout, { low, legacy }),
          t = entryTiming(kind);
        expect(e.shown).toBe(true);
        // A slate of the interface itself, over everything the interface draws: no window of
        // its own beside it, and the interface is neither hidden nor switched off for it.
        expect(e.plane().localName).toBe('section');
        expect(e.plane().parentNode).toBe(e.p.root);
        expect(e.p.root.lastElementChild).toBe(e.plane());
        oneTree(e.p);
        expect(e.p.doc.querySelector('dialog')).toBeNull();
        expect(e.p.root.inert).toBe(false);
        expect(e.ui.isModal()).toBe(true);
        // It starts by moving in. There is no still caption and no button that enters the fight.
        expect(e.plane().dataset.phase).toBe('enter');
        expect(e.plane().dataset.motion).toBeUndefined();
        expect(e.plane().dataset.detail).toBe(low ? 'low' : 'full');
        expect(e.plane().style['--be-in']).toBe('245ms');
        expect(e.plane().style['--be-out']).toBe('230ms');
        // No control of any kind and no edition label: the slate names the fight, nothing else.
        expect(e.plane().querySelectorAll('button')).toEqual([]);
        expect(e.q('.be-hold')).toBeNull();
        expect(e.q('.be-go')).toBeNull();
        expect(e.q('#be-edition')).toBeNull();
        expect(e.plane().getAttribute('aria-describedby')).toBe('be-place be-partner');
        expect(e.plane().textContent).not.toMatch(/Enhanced|Hold text|Resume/);
        const total = t.enter + t.hold + t.leave;
        for (let ms = 0; ms < total - 1; ms += 50) {
          // Every key, held or not, and the pad's A: nothing.
          hammer(e.p, e.plane());
          expect(e.view.confirm()).toBe(true); // taken, so it reaches nothing beneath
          expect(e.view.active).toBe(true);
          // The bars come in and hold where they arrive; then they leave.
          expect(e.plane().dataset.phase).toBe(ms < t.enter + t.hold ? 'enter' : 'leave');
          e.p.win.advance(Math.min(50, total - 1 - ms));
        }
        expect(e.view.active).toBe(true);
        expect(e.plane().dataset.phase).toBe('leave');
        e.p.win.advance(1);
        expect(e.view.active).toBe(false);
        expect(e.plane()).toBeNull();
        expect(e.p.root.inert).toBe(false);
        expect(e.ui.isModal()).toBe(false);
        expect(e.p.win.pendingTimers).toBe(0);
        expect(e.sent.filter(([a]) => a !== 'menu-sound')).toEqual([]);
        untouched(e.p, legacy);
        undo();
        undo = null;
      }
});
test('the battle entrance offers no button; Enter, Space, Escape, a pad and the pointer neither hold it nor end it, and it ends by itself on time', () => {
  for (const [bout, kind] of [[wild(), 'wild'], [leader(), 'gym']]) {
    const e = entrance(bout, { fight: true }),
      t = entryTiming(kind),
      total = t.enter + t.hold + t.leave;
    // Nothing to press, nothing to tab to, and no word that offers a pause.
    for (const control of ['button', 'a', 'input', 'select', '[role]', '[tabindex]', '[aria-pressed]'])
      expect(e.plane().querySelectorAll(control), control).toEqual([]);
    expect(e.plane().textContent).not.toMatch(/Hold|Resume|Enhanced|Skip|Continue/);
    for (let ms = 0; ms < total - 1; ms += 25) {
      for (const k of ['Enter', 'Space', 'Escape', 'KeyZ', 'KeyE', 'KeyX', 'Backspace', 'Tab', 'Digit1', 'ArrowDown']) {
        // Taken, so that it reaches nothing beneath the entrance; and it does nothing here.
        expect(e.p.key(k).defaultPrevented, k).toBe(true);
        expect(e.p.key(k, { repeat: true }).defaultPrevented, k).toBe(true);
      }
      // The pointer: on the entrance itself and on every part of it.
      e.plane().click();
      for (const part of ['.be-north', '.be-south', '.be-copy', '.be-bill', '#be-name', '#be-place']) e.p.tap(e.q(part));
      expect(e.view.confirm()).toBe(true); // a pad's A: taken, and nothing happens
      expect(e.view.active).toBe(true);
      // Never held: the bars are coming in or reading until their time is up, then they leave.
      expect(e.plane().dataset.phase).toBe(ms < t.enter + t.hold ? 'enter' : 'leave');
      e.p.win.advance(Math.min(25, total - 1 - ms));
    }
    expect(e.view.active).toBe(true);
    // The fight beneath was given no command, by key or by pointer, while the slate was up.
    expect(e.sent.filter(([a]) => a !== 'menu-sound')).toEqual([]);
    e.p.win.advance(1); // its normal length to the millisecond: not sooner, not later
    expect(e.view.active).toBe(false);
    expect(e.plane()).toBeNull();
    expect(e.p.root.inert).toBe(false);
    expect(e.p.win.pendingTimers).toBe(0);
    // The fight has the keys again, with the cursor on its first command.
    expect(e.p.doc.activeElement.dataset.fu).toBe('fight');
    e.p.key('Enter');
    expect(e.sent.filter(([a]) => a !== 'menu-sound')).toEqual([]); // FIGHT opens the move list
    expect(e.ui.isModal()).toBe(true); // (no longer the command menu)
    undo();
    undo = null;
  }
});
test('the entrance survives a hidden page and a system that starts asking for less motion', () => {
  const t = entryTiming('wild');
  // Hidden part-way: held, then its whole reading time once the player is back.
  let e = entrance(wild());
  e.p.win.advance(t.enter + 600);
  e.p.visibility(true);
  e.p.win.advance(600_000);
  expect(e.view.active).toBe(true);
  e.p.visibility(false);
  e.p.win.advance(t.hold - 1);
  expect(e.plane().dataset.phase).toBe('read');
  e.p.win.advance(1 + t.leave);
  expect(e.view.active).toBe(false);
  undo();
  // The system starts asking for less motion part-way: nobody is listening. Same bars, same time.
  e = entrance(wild());
  e.p.win.advance(t.enter + 200);
  e.p.win.setMedia('(prefers-reduced-motion: reduce)', true);
  expect(e.plane().dataset.phase).toBe('enter');
  expect(e.plane().querySelectorAll('button')).toEqual([]);
  e.p.win.advance(t.hold - 200 - 1);
  expect(e.plane().dataset.phase).toBe('enter');
  e.p.win.advance(1);
  expect(e.plane().dataset.phase).toBe('leave');
  e.p.win.advance(t.leave);
  expect(e.view.active).toBe(false);
  untouched(e.p, false);
});
test('every new fight has its entrance, once, whatever a device stored; a resumed fight has none', () => {
  // "Event scenes: Standard" stored by an older build is not read: the entrance still plays.
  const p = page({ storage: { 'kanto.yellow.enhanced-events': 'off' } });
  const ui = createUI(p.root, () => {}),
    view = createBattleEntry(p.root, () => ui),
    a = wild(),
    t = entryTiming('wild');
  expect(view.confirm()).toBe(false); // nothing on screen: the pad's A belongs to the game
  expect(view.show(wild(), { fresh: false, location: 'Route 1' })).toBe(false); // Continue
  expect(p.doc.querySelector('.be-plane')).toBeNull();
  expect(view.show(a, { fresh: true, location: 'Route 1' })).toBe(true);
  expect(p.root.querySelectorAll('.be-plane')).toHaveLength(1);
  expect(view.show(wild(), { fresh: true, location: 'Route 1' })).toBe(false); // one at a time
  expect(p.root.querySelectorAll('.be-plane')).toHaveLength(1);
  p.win.advance(t.enter + t.hold + t.leave);
  expect(view.active).toBe(false);
  expect(view.show(a, { fresh: true, location: 'Route 1' })).toBe(false); // that fight has begun
  expect(p.storage['kanto.yellow.enhanced-events']).toBe('off'); // left as it was found
});

// --------------------------------------------------------------------------- evolution
const chain = () => [
  { slot: 1, from: 'Caterpie', to: 'Metapod', level: 7 },
  { slot: 2, from: 'Metapod', to: 'Butterfree', level: 10 },
];
function evolution({ changes = chain(), legacy = false, low = false, hidden = false, speed = 'normal', report = true } = {}) {
  const d = device(legacy);
  const p = page({ ...d, storage: { ...d.storage, 'kanto.yellow.text-speed': speed } });
  // The portable edition's embedded photographs, for the species in these tests only.
  const book = measuredPlates(originalPlates),
    plates = p.doc.createElement('script');
  plates.id = 'ev-local-plates';
  plates.textContent = JSON.stringify(
    Object.fromEntries(['Caterpie', 'Metapod', 'Butterfree'].map((n) => [n, book[n]])),
  );
  p.doc.body.append(plates);
  const sent = [],
    ui = createUI(p.root, (a, v) => sent.push([a, v]));
  ui.play();
  // As after a fight: the battle report is in the text window when the scene comes due.
  if (report) ui.dialogue('Battle report', 'Example report.');
  const view = createEvolutionView(p.root, () => ui),
    bout = {};
  view.record(bout, { evolutions: changes });
  p.doc.hidden = hidden;
  view.show(bout, low);
  const film = () => p.doc.querySelector('.ev-film'),
    w = windowOf(p);
  return { p, ui, sent, view, bout, film, w, more: w.more, q: (s) => film()?.querySelector(s), name: () => (film() ? w.speaker() : undefined) };
}
/** Milliseconds a line takes to be printed at the normal text speed, with a little to spare. */
const printTime = (line) => TEXT_PACE.normal * (line.length + 2);
test('each evolution plays old form, change and new form, on every device; the ▼ waits for each one in turn', async () => {
  for (const low of [false, true])
    for (const legacy of [false, true]) {
      const e = evolution({ low, legacy }),
        t = evolutionTiming();
      await flush();
      // The scene is the interface's own text window with a box of the menu system above it.
      // No window of its own beside the interface, which is neither hidden nor switched off.
      expect(e.film().parentNode.parentNode).toBe(e.w.talk);
      expect(e.film().classList.contains('pk-box')).toBe(true);
      expect(e.w.talk.classList.contains('pk-scene')).toBe(true);
      expect(shown(e.w.talk)).toBe(true);
      oneTree(e.p);
      expect(e.p.doc.querySelector('dialog')).toBeNull();
      expect(e.p.root.inert).toBe(false);
      expect(e.p.root.querySelectorAll('.pk-talk')).toHaveLength(1);
      expect(e.p.root.querySelectorAll('.pk-speechbox')).toHaveLength(1);
      expect(e.q('.ev-end')).toBeNull();
      // The heading names the scene and carries no edition label.
      expect(e.q('.ev-kind').textContent).toBe(`${N.term('dex').toUpperCase()} / EVOLUTION`);
      expect(e.film().querySelectorAll('header small')).toEqual([]);
      expect(e.film().textContent).not.toMatch(/Enhanced/);
      expect(e.film().querySelectorAll('button,a,input,select,[tabindex]')).toEqual([]);
      for (const [i, change] of chain().entries()) {
        const last = i === chain().length - 1,
          from = N.speciesName(change.from),
          to = N.speciesName(change.to);
        expect(e.view.state).toBe('pending');
        // Nothing to press: no control anywhere in the interface, and the window has the focus.
        expect(e.w.controls()).toEqual([]);
        expect(continueReady(e.more)).toBe(false);
        expect(e.p.doc.activeElement).toBe(e.w.talk);
        // The old form: its name on the speaker tab, its measure in the window, its slot beneath.
        expect(e.name()).toBe(from);
        expect(e.w.line()).toMatch(new RegExp(`^No\\. \\d{3}\\s+·\\s+${N.term('dex')} measure \\d+\\.\\d m$`));
        expect(e.w.note()).toMatch(new RegExp(`^PARTY 0${change.slot + 1}\\s+/\\s+LV\\. ${change.level}$`));
        // Photographs, dissolving: never a still pair. A low device only sends fewer flecks.
        expect(e.film().dataset.motion).toBeUndefined();
        expect([e.film().dataset.art, e.film().dataset.detail]).toEqual(['plates', low ? 'low' : 'full']);
        expect(e.q('.ev-photos').querySelectorAll('.ev-exposure')).toHaveLength(2);
        expect(e.film().dataset.phase).toBe('before');
        expect(e.q('.ev-index').textContent).toContain(`0${i + 1} / 02`);
        for (let ms = 0; ms < t.settled - 1; ms += 100) {
          hammer(e.p, e.w.talk);
          e.p.tap(e.more);
          e.view.confirm();
          e.ui.close(); // nothing but its owner ends a scene
          expect(e.view.state).toBe('pending');
          expect(e.name()).toBe(from);
          expect(e.w.controls()).toEqual([]);
          expect(e.film().dataset.phase).toBe(ms < t.change ? 'before' : 'change');
          // The line is printed letter by letter, like every other line of the game.
          if (ms === 100 && !legacy) expect(e.w.printed()).toBe(e.w.line().slice(0, 1 + Math.floor(100 / TEXT_PACE.normal)));
          e.p.win.advance(Math.min(100, t.settled - 1 - ms));
        }
        expect(e.w.printed()).toBe(e.w.line());
        expect(e.q('.ev-dust').children).toHaveLength(low ? 3 : 7);
        e.p.win.advance(1);
        // The new form has settled: its name and its own line, which is printed first.
        expect([e.view.state, e.film().dataset.phase, e.name()]).toEqual(['finished', 'after', to]);
        expect(e.w.line()).toMatch(new RegExp(`^${from} → ${to}\\s+·\\s+${N.term('dex')} measure \\d+\\.\\d m$`));
        expect(e.w.controls()).toEqual([]);
        hammer(e.p, e.w.talk);
        e.view.confirm();
        expect([e.view.active, e.name(), e.q('.ev-index').textContent.slice(-7)]).toEqual([true, to, `0${i + 1} / 02`]);
        e.p.win.advance(printTime(e.w.line()));
        // Printed: the window's own ▼ is the one control, with the cursor, named for what it does.
        expect(e.w.printed()).toBe(e.w.line());
        expect(e.w.controls()).toEqual([e.more]);
        expect(continueReady(e.more)).toBe(true);
        expect(e.p.doc.activeElement).toBe(e.more);
        expect(nameOf(e.more)).toBe(last ? 'Return to report' : 'Next evolution');
        // Shown: it waits, and Cancel is still not a way out or a way past the next one.
        e.p.win.advance(60_000);
        for (const k of [...CANCEL, ...OTHER]) e.p.key(k);
        e.p.key('Enter', { repeat: true });
        expect([e.view.active, e.name()]).toEqual([true, to]);
        [() => e.p.key('Enter'), () => e.view.confirm()][i]();
        await flush();
      }
      expect(e.view.active).toBe(false);
      expect(e.film()).toBeNull();
      expect(e.p.root.inert).toBe(false);
      // Back on the report it interrupted: the same window, from its first page, as plain speech.
      expect(e.ui.talking()).toBe(true);
      expect(e.ui.scening()).toBe(false);
      expect(e.w.talk.classList.contains('pk-scene')).toBe(false);
      expect([e.w.speaker(), e.w.line(), e.w.note()]).toEqual(['Battle report', 'Example report.', null]);
      expect(e.p.doc.activeElement).toBe(e.more);
      e.p.win.advance(60_000); // the report is printed, and nothing of the scene is left running
      expect(e.w.printed()).toBe('Example report.');
      expect(e.p.win.pendingTimers).toBe(0);
      e.p.key('Enter');
      expect(e.ui.talking()).toBe(false);
      expect(e.sent.filter(([a]) => a !== 'menu-sound')).toEqual([['close', undefined]]);
      untouched(e.p, legacy);
      undo();
      undo = null;
    }
  expect(evolutionTiming(true)).toEqual(evolutionTiming()); // nothing to ask for
  expect(evolutionTiming()).toEqual({ change: 1100, settled: 2400 });
});
test('an evolution whose photographs cannot be made shows its written receipt for the same length', async () => {
  const change = { slot: 0, from: 'Pidgey', to: 'Pidgeotto', level: 18 }, // no photograph in this book
    e = evolution({ changes: [change], speed: 'instant' }),
    t = evolutionTiming();
  await flush();
  expect([e.film().dataset.art, e.film().dataset.phase, e.name()]).toEqual(['text', 'before', N.speciesName('Pidgey')]);
  expect(e.q('.ev-photos').textContent).toBe(`${N.speciesName('Pidgey')} → ${N.speciesName('Pidgeotto')}`);
  for (let ms = 0; ms < t.settled - 1; ms += 100) {
    hammer(e.p, e.w.talk);
    e.view.confirm();
    expect([e.view.state, e.name()]).toEqual(['pending', N.speciesName('Pidgey')]);
    e.p.win.advance(Math.min(100, t.settled - 1 - ms));
  }
  e.p.win.advance(1);
  expect([e.view.state, e.film().dataset.phase, e.name()]).toEqual(['finished', 'after', N.speciesName('Pidgeotto')]);
  e.p.key('Space');
  expect(e.view.active).toBe(false);
});
test('an evolution survives a hidden page, a system that starts asking for less motion and whatever else wants the text window', async () => {
  const t = evolutionTiming();
  // Hidden part-way: this evolution is played again from its old form when the player is back.
  const e = evolution({ speed: 'instant' });
  await flush();
  e.p.win.advance(t.change + 200);
  expect(e.film().dataset.phase).toBe('change');
  e.p.visibility(true);
  e.p.win.advance(600_000);
  expect([e.view.state, e.name()]).toEqual(['pending', N.speciesName('Caterpie')]);
  e.p.visibility(false);
  await flush();
  expect(e.film().dataset.phase).toBe('before');
  e.p.win.advance(t.settled - 1);
  expect(e.view.state).toBe('pending');
  e.p.win.advance(1);
  expect([e.view.state, e.name()]).toEqual(['finished', N.speciesName('Metapod')]);
  // Once shown, hiding the page neither replays it nor moves on.
  e.p.visibility(true);
  e.p.visibility(false);
  await flush();
  expect([e.view.state, e.name(), e.view.active]).toEqual(['finished', N.speciesName('Metapod'), true]);
  e.p.key('Enter');
  await flush();
  expect([e.view.state, e.name()]).toEqual(['pending', N.speciesName('Metapod')]);
  // The system starts asking for less motion part-way: nobody is listening. The dissolve goes
  // on from where it was and settles at its own time.
  e.p.win.advance(t.change + 100);
  e.p.win.setMedia('(prefers-reduced-motion: reduce)', true);
  await flush();
  expect([e.view.active, e.film().dataset.art, e.film().dataset.phase, e.name()]).toEqual([true, 'plates', 'change', N.speciesName('Metapod')]);
  expect(e.q('.ev-dust').children).toHaveLength(7);
  e.p.win.advance(t.settled - t.change - 100 - 1);
  expect(e.view.state).toBe('pending');
  // Nothing else gets the text window while the scene plays. A counter's service waits; a
  // menu does not open; closing does nothing; what is said meanwhile is read after the scene.
  e.ui.service({ key: 'offer', name: 'Example', text: 'Example offer?', choices: [{ id: 'yes', label: 'YES' }] });
  e.ui.panel('party', { party: [] });
  e.ui.close();
  e.ui.dialogue('Example', 'Said meanwhile.');
  expect([e.ui.scening(), e.name(), e.view.active]).toEqual([true, N.speciesName('Metapod'), true]);
  expect(e.w.controls()).toEqual([]);
  e.p.win.advance(1);
  expect([e.view.state, e.name()]).toEqual(['finished', N.speciesName('Butterfree')]);
  e.p.key('KeyZ');
  expect(e.view.active).toBe(false);
  expect([e.w.speaker(), e.w.line()]).toEqual(['Example', 'Said meanwhile.']);
  untouched(e.p, false);
});
test('a scene whose window the interface itself takes away ends; the game is never left behind it', async () => {
  for (const take of ['title', 'play', 'battle']) {
    const e = evolution({ speed: 'instant' });
    await flush();
    e.p.win.advance(500);
    if (take === 'battle') e.ui.battle(fightState(), 'A wild Rattata appeared!');
    else e.ui[take]();
    expect([e.view.active, e.film(), e.ui.scening()]).toEqual([false, null, false]);
    expect(e.w.talk.classList.contains('pk-scene')).toBe(false);
    e.p.win.advance(60_000);
    expect(e.p.win.pendingTimers).toBe(0);
    expect(e.view.confirm()).toBe(false);
    undo();
    undo = null;
  }
});
test('an evolution with no report beneath it (after a lost fight) returns to the field', async () => {
  const e = evolution({ changes: [chain()[0]], speed: 'instant', report: false });
  await flush();
  expect(e.ui.scening()).toBe(true);
  e.p.win.advance(evolutionTiming().settled);
  e.p.tap(e.more);
  expect([e.view.active, e.ui.talking()]).toEqual([false, false]);
  expect(shown(e.p.root.querySelector('.pk-field'))).toBe(true);
});
test('a scene that came due on a hidden page waits for the player, and is shown once', async () => {
  const e = evolution({ hidden: true });
  await flush();
  expect([e.view.active, e.film()]).toEqual([false, null]);
  e.p.win.advance(600_000);
  e.p.visibility(false);
  await flush();
  expect(e.view.active).toBe(true);
  expect(e.name()).toBe(N.speciesName('Caterpie'));
  // It is taken once: showing again, or a later fight, cannot play it a second time.
  e.view.reset();
  expect(e.view.active).toBe(false);
  e.view.show(e.bout, false);
  await flush();
  expect(e.view.active).toBe(false);
});
test('every evolution has its scene, whatever a device stored; it is shown once and never after a reload', async () => {
  // "Event scenes: Standard" stored by an older build is not read: the scene still plays.
  const e = evolution({ legacy: true, changes: [chain()[0]], speed: 'instant' });
  await flush();
  expect([e.view.active, e.name()]).toEqual([true, N.speciesName('Caterpie')]);
  e.p.win.advance(evolutionTiming().settled);
  e.p.key('Enter');
  expect(e.view.active).toBe(false);
  // Nothing is queued any more: showing again plays nothing.
  e.view.show(e.bout, false);
  await flush();
  expect([e.view.active, e.view.confirm()]).toEqual([false, false]);
  // A reload is a new page: a new view has nothing queued, so nothing is replayed or regranted.
  const fresh = createEvolutionView(e.p.root, () => e.ui);
  fresh.show(e.bout, false);
  await flush();
  expect(fresh.active).toBe(false);
  untouched(e.p, true);
});

// ------------------------------------------------------------------- the turn of a fight
const mon = (species, hp = 20) => ({ species, hp, maxHp: 20, level: 5, status: null, xp: 0, xpNext: 10, moves: [{ name: 'Tackle', type: 'normal', pp: 5, maxPp: 5 }] });
const fightState = () => ({ party: [mon('Pikachu')], bag: { balls: 3, potions: 0 }, battle: { enemy: mon('Rattata'), active: 0, remaining: [] } });
test('while a turn is told, and while a ball is in the air, no key or control shortens anything', () => {
  for (const legacy of [false, true]) {
    const p = page(device(legacy)),
      sent = [];
    const ui = createUI(p.root, (a, v) => sent.push([a, v]));
    ui.play();
    const s = fightState();
    ui.battle(s, 'A wild Rattata appeared!');
    ui.battle(s, 'You threw a Sloppy Ball!', { busy: true, ball: true });
    const fight = p.root.querySelector('.pk-fight');
    // The text window of a busy turn has no control in it at all.
    expect(fight.querySelectorAll('button').filter((b) => !b.closest('[hidden]'))).toEqual([]);
    expect(p.root.querySelector('.ev-skip-ball')).toBeNull();
    expect(fight.textContent).not.toMatch(/skip/i);
    sent.length = 0;
    for (const k of KEYS) {
      const e = p.key(k);
      p.key(k, { repeat: true });
      // Taken by the busy turn, so it reaches nothing else either. (E is not a key of a
      // fight at all: nothing listens for it here.)
      if (k !== 'KeyE') expect(e.defaultPrevented, k).toBe(true);
    }
    expect(sent.filter(([a]) => a !== 'menu-sound')).toEqual([]);
    expect(ui.confirm()).toBe(false); // a pad's A has nothing to confirm
    undo();
    undo = null;
  }
});
test('a thrown ball and its release detail have no early end', () => {
  const view = new BattleView(true);
  expect(view.skipBallDetail).toBeUndefined();
  const fx = createEffects(new T.Group());
  expect(fx.skipRelease).toBeUndefined();
  expect(Object.keys(fx).some((k) => /skip/i.test(k))).toBe(false);
  fx.dispose();
  view.effects.dispose();
  // The ball's beat is as long as its wind-up, its flight, its shakes and its answer.
  for (const shakes of [0, 1, 2, 3])
    for (const caught of [false, true]) {
      const beat = { kind: 'ball', shakes, caught };
      expect(impact(beat)).toBeGreaterThanOrEqual(BALL.release + BALL.fly);
      expect(beatSeconds(beat)).toBeGreaterThan(impact(beat) + 0.55);
    }
});
test('the send-out of a new fight plays before the first command; the command is kept, not dropped', () => {
  const p = page();
  const view = new BattleView(true),
    s = fightState();
  view.enter(s, 'route1', null, null);
  expect(view.arriving).toBe(true);
  const gate = firstCommandGate(() => view.arriving),
    bout = s.battle,
    played = [];
  let t = 0;
  const frame = () => {
    view.update((t += FRAME), FRAME, 1.6);
    const cmd = gate.release(bout);
    if (cmd) played.push([cmd, t]);
  };
  frame();
  // The player picks a move at once, then keeps pressing.
  expect(gate.hold({ type: 'move', index: 0 }, bout)).toBe(true);
  expect(gate.hold({ type: 'run' }, bout)).toBe(true);
  expect(gate.waiting).toBe(true);
  while (t < arrivalSeconds() - 2 * FRAME) {
    frame();
    gate.hold({ type: 'ball' }, bout);
    expect(played).toEqual([]);
    expect(view.beat.kind).toBe('arrive'); // nothing has replaced the arrival
  }
  for (let i = 0; i < 4; i++) frame();
  expect(played).toHaveLength(1);
  expect(played[0][0]).toEqual({ type: 'move', index: 0 }); // the first one, exactly once
  expect(played[0][1]).toBeGreaterThanOrEqual(arrivalSeconds());
  expect(view.arriving).toBe(false);
  expect(gate.hold({ type: 'move', index: 1 }, bout)).toBe(false); // afterwards: straight through
  expect(gate.waiting).toBe(false);
  view.effects.dispose();
  // A resumed fight has no arrival to wait for, and a command kept for a fight that ended is dropped.
  const resumed = new BattleView(true),
    again = fightState();
  resumed.enter(again, 'route1', null, null);
  resumed.enter(again, 'route1', null, null); // as after a turn: no fresh send-out
  expect(resumed.arriving).toBe(false);
  let arriving = true;
  const other = firstCommandGate(() => arriving);
  other.hold({ type: 'run' }, again.battle);
  arriving = false;
  expect(other.release({})).toBeNull();
  expect(other.waiting).toBe(false);
  other.hold({ type: 'run' }, again.battle);
  other.clear();
  expect(other.release(again.battle)).toBeNull();
  resumed.effects.dispose();
  p.done();
});
test('the send-out and the closing moment of a fight have one length each', () => {
  expect(arrivalSeconds()).toBeCloseTo(BALL.release + 0.5);
  expect(arrivalSeconds(true)).toBe(arrivalSeconds());
  for (const won of [true, false])
    for (const trainer of [true, false]) {
      expect(closingSeconds(won, trainer)).toBe(won || trainer ? 1.2 : 0.9);
      expect(closingSeconds(won, trainer, true)).toBe(closingSeconds(won, trainer));
    }
});
test('a pad’s A on speech turns its page like Confirm; it no longer closes the window unread', () => {
  const p = page({ storage: { 'kanto.yellow.text-speed': 'instant' } }),
    sent = [];
  const ui = createUI(p.root, (a) => sent.push(a));
  ui.play();
  const words = Array.from({ length: 70 }, (_, i) => 'word' + i).join(' '), // example text
    pages = splitSpeech(words, 145);
  expect(pages.length).toBeGreaterThan(2);
  ui.dialogue('Example', words);
  const speech = () => p.root.querySelector('#pk-fullspeech').textContent;
  for (const [i, text] of pages.entries()) {
    // Every page is put on screen, in order; the window closes only after the last one.
    expect(ui.talking()).toBe(true);
    expect(speech()).toBe(text);
    expect(sent.includes('close')).toBe(false);
    expect(ui.confirm(), 'page ' + i).toBe(true);
  }
  expect(sent.filter((a) => a === 'close')).toHaveLength(1);
  expect(ui.talking()).toBe(false);
  expect(ui.confirm()).toBe(false);
});

// ------------------------------------------------------------------------- enumeration
// Every way of ending a scene early that this game had, by name. None may come back, and a
// new one cannot be added under another spelling without changing this list on purpose.
const here = new URL('../src/', import.meta.url).pathname;
function sources(dir = here) {
  return readdirSync(dir).flatMap((f) => {
    const path = join(dir, f);
    if (statSync(path).isDirectory())
      return ['render', 'interiors', 'art'].includes(f) && dir === here ? [] : sources(path);
    return /\.(js|css)$/.test(f) && !/\.test\.js$/.test(f) ? [path] : [];
  });
}
test('no skip control, dispatch, class or call is left in the game', () => {
  const files = sources(),
    hits = [];
  expect(files.length).toBeGreaterThan(60);
  // Code and the words a player can read; a maintainer's comment is neither.
  const comment = (line) => /^(\/\/|\/\*|\*)/.test(line.trim());
  for (const f of files)
    for (const [i, line] of readFileSync(f, 'utf8').split('\n').entries())
      // (`skipOnVariables` is an option of the translation library, not a control.)
      if (/skip/i.test(line.replace('skipOnVariables', '')) && !comment(line))
        hits.push(`${f.slice(here.length)}:${i + 1}: ${line.trim()}`);
  // One sentence remains, and it is not a control: a move's art note.
  expect(hits.map((h) => h.replace(/:\d+:.*/, ''))).toEqual(['moves/scores.js']);
  expect(hits[0]).toContain('Pay Day|');
  const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  for (const gone of [
    'pro-skip',
    'ev-skip-ball',
    'ev-end',
    'be-go',
    'skip-ball-detail',
    'skipBallDetail',
    'skipRelease',
    'skipDetail',
    'center-care',
    "data-care",
    'Enter battle',
  ])
    expect(all.includes(gone), gone).toBe(false);
  // The scenes close themselves from one place each: their own end.
  const count = (file, needle) => readFileSync(here + file, 'utf8').split(needle).length - 1;
  expect(count('opening.js', 'this.close()')).toBe(1);
  expect(count('center/treatment.js', 'options.end?.(')).toBe(1);
  expect(count('main.js', 'battleEntry.close()')).toBe(1); // stopTurn: a new journey or recovery
  expect(count('main.js', 'evolutionView.reset()')).toBe(1);
});
