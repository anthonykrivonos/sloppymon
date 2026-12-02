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
import { splitSpeech } from '../src/ui/handheld.js';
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
function grass({ preview = false, legacy = false } = {}) {
  const p = page(device(legacy));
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
  createUI(p.root, () => {});
  const opening = new Opening(world, p.root, sound, () => log.ended++);
  // The second argument is what an old caller passed for reduced motion. It is not read.
  opening.open(preview ? null : () => log.ended++, legacy);
  const next = () => p.doc.querySelector('.pro-next');
  return {
    p,
    opening,
    log,
    next,
    scene: () => p.doc.querySelector('.prologue'),
    frames(seconds) {
      for (let t = 0; t < seconds - 1e-9; t += FRAME) opening.frame(FRAME, legacy);
    },
  };
}
for (const preview of [false, true])
  for (const legacy of [false, true])
    test(`Oak's two cuts play in full ${preview ? 'in the title preview' : 'on a new journey'}, ${named(legacy)}; one control, which waits for each`, () => {
      const g = grass({ preview, legacy });
      expect(g.scene()).not.toBeNull();
      // One control, no way out beside it, and it holds the focus from the first frame.
      expect(g.scene().querySelectorAll('button')).toEqual([g.next()]);
      expect(g.p.doc.querySelector('.pro-skip')).toBeNull();
      expect(g.p.doc.activeElement).toBe(g.next());
      expect(g.next().disabled).toBe(false);
      expect(g.opening.state).toBe('pending');
      for (let cut = 0; cut < openingCuts; cut++) {
        const seconds = openingBeatSeconds(cut, legacy);
        expect(seconds).toBe(openingBeatSeconds(cut)); // one length on every device
        expect(g.opening.phase).toBe(cut);
        expect(continueReady(g.next())).toBe(false);
        // Every frame but the last of this cut: nothing a player does moves it on.
        for (let t = FRAME; t < seconds - FRAME; t += FRAME) {
          g.opening.frame(FRAME, legacy);
          if (Math.round(t / FRAME) % 7 === 0) {
            hammer(g.p, g.scene());
            g.p.tap(g.next());
            g.opening.next();
          }
          expect(g.opening.phase).toBe(cut);
          // Oak's throw is thrown in full: the ball is in the air for its whole flight.
          if (cut === 1 && t < BALL.release + 0.95 - FRAME) expect(g.log.cues).toEqual([]);
        }
        expect(g.opening.state).toBe('pending');
        expect(g.opening.active).toBe(true);
        g.frames(3 * FRAME);
        expect(g.opening.state).toBe('finished');
        expect(continueReady(g.next())).toBe(true);
        // Played: it waits for the player, and Cancel is still not a way out.
        g.frames(2);
        for (const k of CANCEL) g.p.key(k);
        g.p.key('Enter', { repeat: true });
        expect(g.opening.phase).toBe(cut);
        expect(g.opening.active).toBe(true);
        if (cut === 0) expect(g.log.cues).toEqual([]); // nothing of the catch has happened yet
        g.p.key(['Enter', 'KeyE', 'Space', 'KeyZ'][(cut + +preview + 2 * +legacy) % 4]);
      }
      expect(g.opening.active).toBe(false);
      expect(g.scene()).toBeNull();
      expect(g.p.root.inert).toBe(false);
      // The catch was shown and its cue sounded exactly once; the scene ended exactly once.
      expect(g.log.cues).toEqual(['SFX_CAUGHT_MON']);
      expect(g.log.ended).toBe(1);
      untouched(g.p, legacy);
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
function entrance(bout, { legacy = false, low = false } = {}) {
  const p = page(device(legacy));
  const view = createBattleEntry(p.root),
    // `reduced` is what an old caller passed. It is not read.
    shown = view.show(bout, { fresh: true, location: 'Route 1', reduced: legacy, low });
  const plane = () => p.doc.querySelector('dialog.be-plane');
  return { p, view, shown, plane, q: (s) => plane()?.querySelector(s) };
}
test('the battle entrance moves in, holds its reading time and leaves by itself, on every device; nothing ends it sooner', () => {
  for (const [bout, kind] of [[wild(), 'wild'], [leader(), 'gym']])
    for (const low of [false, true])
      for (const legacy of [false, true]) {
        const e = entrance(bout, { low, legacy }),
          t = entryTiming(kind);
        expect(e.shown).toBe(true);
        expect(e.plane().open).toBe(true);
        expect(e.p.root.inert).toBe(true);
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
          // Every key, held or not, the pad's A and Escape on the native dialog: nothing.
          hammer(e.p, e.plane());
          expect(e.view.confirm()).toBe(true); // taken, so it reaches nothing beneath
          const cancel = { type: 'cancel', preventDefault() { this.stopped = true; } };
          e.plane().dispatchEvent(Object.assign(cancel, { bubbles: false }));
          expect(cancel.stopped).toBe(true);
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
        expect(e.p.win.pendingTimers).toBe(0);
        untouched(e.p, legacy);
        undo();
        undo = null;
      }
});
test('the battle entrance offers no button; Enter, Space, Escape, a pad and the pointer neither hold it nor end it, and it ends by itself on time', () => {
  for (const [bout, kind] of [[wild(), 'wild'], [leader(), 'gym']]) {
    const e = entrance(bout),
      t = entryTiming(kind),
      total = t.enter + t.hold + t.leave;
    // Nothing to press, nothing to tab to, and no word that offers a pause.
    for (const control of ['button', 'a', 'input', 'select', '[role]', '[tabindex]', '[aria-pressed]'])
      expect(e.plane().querySelectorAll(control), control).toEqual([]);
    expect(e.plane().textContent).not.toMatch(/Hold|Resume|Enhanced|Skip|Continue/);
    for (let ms = 0; ms < total - 1; ms += 25) {
      for (const k of ['Enter', 'Space', 'Escape', 'KeyZ', 'KeyE', 'KeyX', 'Backspace', 'Tab']) {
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
    e.p.win.advance(1); // its normal length to the millisecond: not sooner, not later
    expect(e.view.active).toBe(false);
    expect(e.plane()).toBeNull();
    expect(e.p.root.inert).toBe(false);
    expect(e.p.win.pendingTimers).toBe(0);
    undo();
    undo = null;
  }
});
test('the entrance survives a hidden page, a system that starts asking for less motion and a browser that closes its dialog', () => {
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
  undo();
  // A dialog the browser closed by itself is put back, and still plays out.
  e = entrance(wild());
  e.p.win.advance(t.enter + 100);
  e.plane().close();
  expect(e.plane().open).toBe(true);
  expect(e.view.active).toBe(true);
  e.p.win.advance(t.hold + t.leave);
  expect(e.view.active).toBe(false);
});
test('every new fight has its entrance, once, whatever a device stored; a resumed fight has none', () => {
  // "Event scenes: Standard" stored by an older build is not read: the entrance still plays.
  const p = page({ storage: { 'kanto.yellow.enhanced-events': 'off' } });
  const view = createBattleEntry(p.root),
    a = wild(),
    t = entryTiming('wild');
  expect(view.confirm()).toBe(false); // nothing on screen: the pad's A belongs to the game
  expect(view.show(wild(), { fresh: false, location: 'Route 1' })).toBe(false); // Continue
  expect(p.doc.querySelector('.be-plane')).toBeNull();
  expect(view.show(a, { fresh: true, location: 'Route 1' })).toBe(true);
  expect(p.doc.querySelector('.be-plane').open).toBe(true);
  expect(view.show(wild(), { fresh: true, location: 'Route 1' })).toBe(false); // one at a time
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
function evolution({ changes = chain(), legacy = false, low = false, hidden = false } = {}) {
  const p = page(device(legacy));
  // The portable edition's embedded photographs, for the species in these tests only.
  const book = measuredPlates(originalPlates),
    plates = p.doc.createElement('script');
  plates.id = 'ev-local-plates';
  plates.textContent = JSON.stringify(
    Object.fromEntries(['Caterpie', 'Metapod', 'Butterfree'].map((n) => [n, book[n]])),
  );
  p.doc.body.append(plates);
  const report = p.doc.createElement('button');
  report.className = 'report';
  p.root.append(report);
  report.focus();
  const view = createEvolutionView(p.root),
    bout = {};
  view.record(bout, { evolutions: changes });
  p.doc.hidden = hidden;
  view.show(bout, low);
  const film = () => p.doc.querySelector('dialog.ev-film');
  return { p, view, bout, film, report, q: (s) => film()?.querySelector(s), name: () => film()?.querySelector('.ev-name').textContent };
}
test('each evolution plays old form, change and new form, on every device; Continue waits for each one in turn', async () => {
  for (const low of [false, true])
    for (const legacy of [false, true]) {
      const e = evolution({ low, legacy }),
        t = evolutionTiming();
      await flush();
      expect(e.film().open).toBe(true);
      expect(e.p.root.inert).toBe(true);
      // One control. Nothing that ends a scene or passes over the rest.
      expect(e.film().querySelectorAll('button')).toEqual([e.q('.ev-next')]);
      expect(e.q('.ev-end')).toBeNull();
      expect(e.p.doc.activeElement).toBe(e.q('.ev-next'));
      // The heading names the scene and carries no edition label.
      expect(e.q('header').textContent).toBe(`${N.term('dex').toUpperCase()} / EVOLUTION`);
      expect(e.film().querySelectorAll('header small')).toEqual([]);
      expect(e.film().textContent).not.toMatch(/Enhanced/);
      for (const [i, change] of chain().entries()) {
        const last = i === chain().length - 1;
        expect(e.view.state).toBe('pending');
        expect(nameOf(e.q('.ev-next'))).toBe(last ? 'Return to report' : 'Next evolution');
        expect(continueReady(e.q('.ev-next'))).toBe(false);
        expect(e.q('.ev-next').disabled).toBe(false);
        // Photographs, dissolving: never a still pair. A low device only sends fewer flecks.
        expect(e.film().dataset.motion).toBeUndefined();
        expect([e.film().dataset.art, e.film().dataset.detail]).toEqual(['plates', low ? 'low' : 'full']);
        expect(e.q('.ev-photos').querySelectorAll('.ev-exposure')).toHaveLength(2);
        expect([e.film().dataset.phase, e.name()]).toEqual(['before', N.speciesName(change.from)]);
        expect(e.q('.ev-index').textContent).toContain(`0${i + 1} / 02`);
        for (let ms = 0; ms < t.settled - 1; ms += 100) {
          hammer(e.p, e.film());
          e.p.tap(e.q('.ev-next'));
          e.view.confirm();
          expect(e.view.state).toBe('pending');
          expect(e.name()).toBe(N.speciesName(change.from));
          expect(e.film().dataset.phase).toBe(ms < t.change ? 'before' : 'change');
          e.p.win.advance(Math.min(100, t.settled - 1 - ms));
        }
        expect(e.q('.ev-dust').children).toHaveLength(low ? 3 : 7);
        e.p.win.advance(1);
        expect([e.view.state, e.film().dataset.phase, e.name()]).toEqual(['finished', 'after', N.speciesName(change.to)]);
        expect(continueReady(e.q('.ev-next'))).toBe(true);
        // Shown: it waits, and Cancel is still not a way out or a way past the next one.
        e.p.win.advance(60_000);
        for (const k of [...CANCEL, ...OTHER]) e.p.key(k);
        e.p.key('Enter', { repeat: true });
        expect([e.view.active, e.name()]).toEqual([true, N.speciesName(change.to)]);
        [() => e.p.key('Enter'), () => e.view.confirm()][i]();
        await flush();
      }
      expect(e.view.active).toBe(false);
      expect(e.film()).toBeNull();
      expect(e.p.root.inert).toBe(false);
      expect(e.p.doc.activeElement).toBe(e.report); // back on the report it interrupted
      expect(e.p.win.pendingTimers).toBe(0);
      untouched(e.p, legacy);
      undo();
      undo = null;
    }
  expect(evolutionTiming(true)).toEqual(evolutionTiming()); // nothing to ask for
  expect(evolutionTiming()).toEqual({ change: 1100, settled: 2400 });
});
test('an evolution whose photographs cannot be made shows its written receipt for the same length', async () => {
  const change = { slot: 0, from: 'Pidgey', to: 'Pidgeotto', level: 18 }, // no photograph in this book
    e = evolution({ changes: [change] }),
    t = evolutionTiming();
  await flush();
  expect([e.film().dataset.art, e.film().dataset.phase, e.name()]).toEqual(['text', 'before', N.speciesName('Pidgey')]);
  expect(e.q('.ev-photos').textContent).toBe(`${N.speciesName('Pidgey')} → ${N.speciesName('Pidgeotto')}`);
  for (let ms = 0; ms < t.settled - 1; ms += 100) {
    hammer(e.p, e.film());
    e.view.confirm();
    expect([e.view.state, e.name()]).toEqual(['pending', N.speciesName('Pidgey')]);
    e.p.win.advance(Math.min(100, t.settled - 1 - ms));
  }
  e.p.win.advance(1);
  expect([e.view.state, e.film().dataset.phase, e.name()]).toEqual(['finished', 'after', N.speciesName('Pidgeotto')]);
  e.p.key('Space');
  expect(e.view.active).toBe(false);
});
test('an evolution survives a hidden page, a system that starts asking for less motion and a closed dialog', async () => {
  const t = evolutionTiming();
  // Hidden part-way: this evolution is played again from its old form when the player is back.
  const e = evolution();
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
  // A dialog the browser closed by itself is put back.
  e.film().close();
  expect([e.film().open, e.view.active]).toEqual([true, true]);
  e.p.win.advance(1);
  expect([e.view.state, e.name()]).toEqual(['finished', N.speciesName('Butterfree')]);
  e.p.key('KeyZ');
  expect(e.view.active).toBe(false);
  untouched(e.p, false);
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
  const e = evolution({ legacy: true, changes: [chain()[0]] });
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
  const fresh = createEvolutionView(e.p.root);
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
