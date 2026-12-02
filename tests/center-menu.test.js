// The SloppyMon Center counter on the game's own Game Boy interface. These run the real
// interface (src/interface.js), the real visit (src/center/visit.js), the real treatment clock
// and the real rules, in a small document (tests/fixtures/mini-dom.js). Only the 3D counter is
// stood in for. Nothing here measures pixels: sizes are checked from the style sheets below,
// and on a screen by the replay in docs/REQUIRED-BEATS.md.
import { afterEach, expect, setSystemTime, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createUI } from '../src/interface.js';
import { centerVisit } from '../src/center/visit.js';
import { MAX_FRAME, treatmentFrame, treatmentPace } from '../src/center/treatment.js';
import { createGame, createMonster, interact, serialize, deserialize } from '../src/core/game.js';
import { blackout } from '../src/core/state.js';
import { buildings } from '../src/atlas.js';
import { makePage, nameOf } from './fixtures/mini-dom.js';

import * as N from '../src/locales/names/index.js';
const FRAME = 1 / 60;
const species = ['Pikachu', 'Eevee', 'Pidgey', 'Mankey', 'Butterfree', 'Spearow'];
const building = buildings.find((b) => b.id === 'center-viridian');
let undo = null;
afterEach(() => {
  undo?.();
  undo = null;
  setSystemTime(); // the real clock again, whatever a test did with its page
});
function injured(n) {
  const g = createGame();
  g.party = species.slice(0, n).map((s) => createMonster(s, 11));
  g.party.forEach((m, i) => {
    m.hp = i ? 0 : 1;
    m.status = 'sleep';
    m.moves[0].pp = 0;
  });
  Object.assign(g.player, { x: building.door.x, z: building.door.z });
  g.money = 1000;
  return g;
}
const whole = (g) =>
  g.party.every((m) => m.hp === m.maxHp && !m.status && m.moves.every((v) => v.pp === v.maxPp));
/** A counter as main.js wires it: every action goes through the visit's own routing. */
// `legacy` is a device that used an older build: "Battle animations: Off" is still in its
// storage and its system asks for reduced motion. It must get the same game as a new device.
const LEGACY = { 'kanto.field.preferences.v1': JSON.stringify({ mute: false, reduced: true }) };
function counter({ party = 3, legacy = false, saveFails = false, speed = 'normal', game = injured(party) } = {}) {
  const page = makePage({
    reducedMotion: legacy,
    storage: { 'kanto.yellow.text-speed': speed, ...(legacy ? LEGACY : {}) },
  });
  undo = page.install();
  const log = { heals: 0, cues: 0, returned: [], sent: [], painted: 0, locked: false },
    pos = { x: 0, z: -1.4 },
    room = { id: building.id, kind: 'center', service: 'center' },
    stage = {
      start() {},
      paint() {
        log.painted++;
      },
      stop() {},
      afterBuddy() {},
      state: () => [],
      perched: false,
    };
  let care;
  const ui = createUI(page.root, (action, payload) => {
    log.sent.push([action, payload]);
    if (action === 'menu-sound') return;
    care.route(action, payload);
  });
  ui.play();
  ui.sync(game, legacy ? { reduced: true } : {}); // what an old caller would still pass along
  care = centerVisit({
    ui: () => ui,
    world: () => ({}),
    room: () => room,
    at: () => pos,
    game: () => game,
    ...(legacy && { reduced: () => true }),
    lock: (on) => (log.locked = on),
    restore() {
      const r = interact(game, 'center');
      if (r.healed) log.heals++;
      return !saveFails;
    },
    cue: () => log.cues++,
    returned: (recovery, accepted) => log.returned.push([recovery, accepted]),
    stage,
  });
  const q = (s) => page.root.querySelector(s),
    all = (s) => page.root.querySelectorAll(s),
    shown = (el) => !!el && !el.closest('[hidden],[inert]'),
    view = () => ({
      open: shown(q('.pk-talk')),
      speaker: q('#pk-speaker').textContent,
      status: q('#pk-fullspeech').textContent,
      printed: q('#fu-speech').textContent,
      note: shown(q('.pk-talk-note')) ? q('.pk-talk-note').textContent : null,
      rows: all('.pk-talk-choices .pk-row').filter(shown).map((r) => r.textContent.trim()),
      more: shown(q('.pk-more')) ? nameOf(q('.pk-more')) : null,
      focus: page.doc.activeElement,
    }),
    /** Every control in the window a finger, a mouse or Tab could reach right now. */
    reachable = () => all('.pk-talk button').filter(shown),
    frames = (n, dt = FRAME) => {
      for (let i = 0; i < n; i++) care.frame(dt, 0);
    },
    /** Plays frames until the treatment is over; returns the statuses seen and for how long. */
    play = (each = () => {}) => {
      const seen = [];
      for (let i = 0; i < 4000 && care.inspect().state === 'pending'; i++) {
        care.frame(FRAME, 0);
        const s = view().status;
        // `each` is what a player tries while the treatment is still running.
        if (care.inspect().state === 'pending') each(i);
        if (seen.at(-1)?.[0] === s) seen.at(-1)[1]++;
        else seen.push([s, 1]);
      }
      return seen;
    };
  return { page, ui, care, log, game, pos, q, all, view, reachable, frames, play, shown };
}
const KEYS = ['Enter', 'Space', 'KeyZ', 'KeyE', 'Escape', 'KeyX', 'Backspace', 'Tab'];
const MOVES = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'Digit1'];

test('the offer is the shared text window and the shared choice window, inside the Game Boy interface', () => {
  const c = counter();
  expect(c.care.begin()).toBe(true);
  // One document tree: the canvas, the interface and the boot notice. No window of its own.
  expect(c.page.game.children.map((e) => e.id)).toEqual(['world', 'interface', 'boot']);
  expect(c.page.doc.querySelector('.center-care')).toBeNull();
  expect(c.page.root.classList.contains('gb-ui')).toBe(true);
  expect(c.page.root.inert).toBe(false);
  expect(c.page.root.style.visibility).toBeUndefined();
  const talk = c.q('.pk-talk');
  expect(talk.getAttribute('role')).toBe('dialog');
  expect(talk.getAttribute('aria-modal')).toBe('true');
  expect(talk.getAttribute('aria-labelledby')).toBe('pk-speaker');
  expect(talk.dataset.service).toBe('offer');
  // The same nodes ordinary speech uses, not copies of them.
  expect(c.all('.pk-talk')).toHaveLength(1);
  expect(c.all('.pk-speechbox')).toHaveLength(1);
  expect(c.q('.pk-speechbox').classList.contains('pk-box')).toBe(true);
  expect(c.q('#pk-fullspeech').getAttribute('aria-live')).toBe('polite');
  expect(c.view().speaker).toBe(N.placeName('SloppyMon Center'));
  expect(c.view().status).toBe('Heal your party?');
  // The question is printed like speech. Its rows wait for it, and so does every key.
  expect(c.view().printed).toBe('H');
  expect(c.view().rows).toEqual([]);
  expect(c.reachable()).toEqual([]);
  for (const k of [...KEYS, ...MOVES]) c.page.key(k);
  expect(c.care.inspect()).toMatchObject({ phase: 'offer', state: 'offer' });
  expect(c.log.sent.filter(([a]) => a === 'service')).toEqual([]);
  c.page.win.advance(600);
  expect(c.view().printed).toBe('Heal your party?');
  expect(c.view().rows).toEqual(['HEAL', 'CANCEL']);
  expect(c.view().note).toBe('3 in party');
  expect(c.view().more).toBeNull();
  const [heal, cancel] = c.all('.pk-talk-choices .pk-row');
  for (const row of [heal, cancel]) {
    expect(row.localName).toBe('button');
    expect(row.dataset.fu).toBe('service');
    expect(row.querySelector('.pk-cursor')).not.toBeNull();
    expect(row.closest('.pk-choices').classList.contains('pk-box')).toBe(true);
  }
  // The cursor starts on HEAL, as a keyboard, a pad and a screen reader all find it.
  expect(c.view().focus).toBe(heal);
  expect(heal.classList.contains('pk-current')).toBe(true);
  expect(c.log.locked).toBe(true);
  expect([c.log.heals, c.log.cues]).toEqual([0, 0]);
});

test('declining before the service begins is free, by key, by row and by tap; nothing is healed or played', () => {
  for (const decline of [
    (c) => c.page.key('Escape'),
    (c) => c.page.key('KeyX'),
    (c) => c.page.key('Backspace'),
    (c) => (c.page.key('ArrowDown'), c.page.key('Enter')),
    (c) => (c.page.key('Tab'), c.page.key('KeyZ')),
    (c) => c.page.tap(c.all('.pk-talk-choices .pk-row')[1]),
  ]) {
    const c = counter();
    c.care.begin();
    c.page.win.advance(600);
    c.frames(30); // waiting at the offer does not start anything
    expect(c.care.inspect().state).toBe('offer');
    decline(c);
    expect(c.care.active).toBe(false);
    expect([c.log.heals, c.log.cues, c.log.returned]).toEqual([0, 0, [[false, false]]]);
    expect(c.game.party[0].hp).toBe(1);
    expect(c.game.money).toBe(1000);
    expect(c.log.locked).toBe(false);
    // The field is back, the window is ordinary speech again, and the counter may be asked again.
    expect(c.view().open).toBe(false);
    expect(c.shown(c.q('.pk-field'))).toBe(true);
    expect(c.q('.pk-talk').classList.contains('pk-service')).toBe(false);
    expect(c.view().focus.id).toBe('world');
    expect(c.care.blocked()).toBe(false);
    expect(c.care.begin()).toBe(true);
    undo();
    undo = null;
  }
});

for (const legacy of [false, true])
  for (const party of [1, 3, 6])
    test(`accepted, ${party} in party, ${legacy ? 'a device with stored Off and a system asking for less motion' : 'a new device'}: every part plays in full motion, nothing ends it early, one heal and one cue`, () => {
      const c = counter({ party, legacy });
      c.care.begin();
      // The question is printed, not shown at once, on either device.
      expect(c.view().printed).toBe('H');
      expect(c.page.root.classList.contains('pk-reduced')).toBe(false);
      c.page.win.advance(600);
      c.page.key('Enter'); // HEAL
      expect(c.care.inspect()).toMatchObject({ phase: 'handoff', state: 'pending' });
      // No row, no arrow, no button: nothing in the window can be pressed while it runs.
      expect(c.view().rows).toEqual([]);
      expect(c.view().more).toBeNull();
      expect(c.reachable()).toEqual([]);
      expect(c.view().focus).toBe(c.q('.pk-talk'));
      const length = treatmentFrame(party, 0).duration;
      expect(length).toBeCloseTo(0.82 + party * (0.4 + 0.27 + 0.3) + 0.68 + 0.69, 9); // the moving treatment
      let frames = 0;
      const seen = c.play((i) => {
        frames++;
        // Every way a player could try: each key, held keys, taps, a pad's A, a long frame.
        const k = [...KEYS, ...MOVES][i % (KEYS.length + MOVES.length)];
        c.page.key(k);
        c.page.key(k, { repeat: true });
        for (const b of c.all('.pk-talk button')) c.page.tap(b);
        c.care.route('interact');
        c.care.route('service', 'done');
        c.care.route('service', 'cancel');
        c.care.route('service', 'skip');
        if (i % 50 === 0) c.care.frame(0, 0);
      });
      // It took exactly its own length in frames, whatever was pressed.
      expect(frames).toBeGreaterThanOrEqual(Math.floor(length / FRAME));
      expect(frames).toBeLessThanOrEqual(Math.ceil(length / FRAME) + 1);
      expect(seen.map(([s]) => s)).toEqual([
        'Receiving party',
        `Placing ${N.term('ball')}s`,
        'Healing party',
        `Returning ${N.term('ball')}s`,
        'Returning party',
        'Party restored',
      ]);
      // Each status line stays long enough to read, with or without motion.
      for (const [status, n] of seen.slice(0, -1))
        expect(n * FRAME, status).toBeGreaterThanOrEqual(0.3);
      expect([c.log.heals, c.log.cues]).toEqual([1, 1]);
      expect(whole(c.game)).toBe(true);
      expect(c.game.money).toBe(1000); // a visit is free
      // Finished: one Continue, focused, named for what it does.
      expect(c.care.inspect()).toMatchObject({ phase: 'done', state: 'finished' });
      expect(c.view()).toMatchObject({ status: 'Party restored', more: 'Done', rows: [] });
      expect(c.view().note).toBe(`${party} in party`);
      expect(c.reachable()).toEqual([c.q('.pk-more')]);
      expect(c.view().focus).toBe(c.q('.pk-more'));
      expect(c.care.active).toBe(true);
      c.frames(120); // it waits for the player; it does not close itself
      expect(c.care.active).toBe(true);
      c.page.key('Enter', { repeat: true }); // a key still held from before is not a press
      expect(c.care.active).toBe(true);
      c.page.key('Enter');
      expect(c.care.active).toBe(false);
      expect(c.log.returned).toEqual([[false, true]]);
      expect([c.log.heals, c.log.cues]).toEqual([1, 1]);
      expect(c.view().open).toBe(false);
      expect(c.view().focus.id).toBe('world');
      // Standing at the same counter does not start a second visit by itself.
      expect(c.care.blocked()).toBe(true);
      expect(c.care.begin()).toBe(false);
      // Nothing asked the system whether it prefers less motion, and the stored record is intact.
      expect(c.page.win.mediaAsked.filter((q) => /reduced-motion/.test(q))).toEqual([]);
      if (legacy) expect(c.page.storage['kanto.field.preferences.v1']).toBe(LEGACY['kanto.field.preferences.v1']);
    });

test('Done answers to every ordinary way of continuing, and only once', () => {
  for (const done of [
    (c) => c.page.key('Space'),
    (c) => c.page.key('KeyZ'),
    (c) => c.page.key('KeyE'),
    (c) => c.page.key('Escape'),
    (c) => c.page.tap(c.q('.pk-more')),
    (c) => c.care.route('interact'), // a pad's A
  ]) {
    const c = counter({ party: 1 });
    c.care.begin();
    c.page.win.advance(600);
    c.page.tap(c.all('.pk-talk-choices .pk-row')[0]);
    c.play();
    done(c);
    done(c);
    expect(c.care.active).toBe(false);
    expect([c.log.heals, c.log.cues, c.log.returned]).toEqual([1, 1, [[false, true]]]);
    undo();
    undo = null;
  }
});

test('a long frame cannot run a treatment past what was drawn', () => {
  const c = counter({ party: 6 });
  c.care.begin();
  c.page.win.advance(600);
  c.page.key('Enter');
  c.care.frame(1e6, 0);
  c.care.frame(Infinity, 0);
  c.care.frame(NaN, 0);
  c.care.frame(-5, 0);
  expect(c.care.inspect()).toMatchObject({ phase: 'handoff', state: 'pending' });
  expect(treatmentFrame(6, MAX_FRAME).phase).toBe('handoff');
  expect([c.log.heals, c.log.cues]).toEqual([0, 0]);
});

test('the treatment has one pace: there is no still or shorter telling to ask for', () => {
  expect(treatmentPace()).toEqual({ hand: 0.82, load: 0.4, light: 0.27, hold: 0.68, back: 0.3, end: 0.69 });
  expect(treatmentPace(true)).toBe(treatmentPace());
  for (const n of [1, 2, 3, 6]) {
    const total = treatmentFrame(n, 0).duration;
    for (let t = 0; t <= total + 0.05; t += 0.05)
      expect(treatmentFrame(n, t, true)).toEqual(treatmentFrame(n, t));
    // Balls travel: part-way through loading the first ball is between the hand and the machine.
    const mid = treatmentFrame(n, 0.82 + 0.2);
    expect(mid.slots[0].into).toBeGreaterThan(0);
    expect(mid.slots[0].into).toBeLessThan(1);
  }
  // The 3D counter has no still branch left to take.
  const stage = readFileSync(new URL('../src/center/stage.js', import.meta.url), 'utf8');
  expect(/\bstill\b|reduced/.test(stage)).toBe(false);
});

test('a save that could not be written is said in the same window; the party is still restored once', () => {
  const c = counter({ party: 2, saveFails: true });
  c.care.begin();
  c.page.win.advance(600);
  c.page.key('Enter');
  c.play();
  expect(c.view()).toMatchObject({ status: 'Party restored · save unavailable', more: 'Done' });
  expect(c.view().printed).toBe('Party restored · save unavailable');
  expect([c.log.heals, c.log.cues]).toEqual([1, 1]);
  expect(whole(c.game)).toBe(true);
  c.page.key('Enter');
  expect(c.care.active).toBe(false);
});

test('a blackout arrives already healed and charged once: the same window, no offer, no second heal or fee', () => {
  const game = injured(3);
  interact(game, 'center'); // registers this Center
  game.party.forEach((m) => (m.hp = 0));
  game.money = 1000;
  blackout(game); // the rules: one fee, one restore
  expect(game.money).toBe(920);
  expect(whole(game)).toBe(true);
  const saved = serialize(game);
  for (const reload of [false, true]) {
    // `reload`: the page was closed during the scene and the journey continued from the save.
    const c = counter({ game: reload ? deserialize(JSON.parse(JSON.stringify(saved))) : game });
    expect(c.care.begin(true)).toBe(true);
    expect(c.care.inspect()).toMatchObject({ phase: 'handoff', state: 'pending', blackout: true, paid: true });
    expect(c.view()).toMatchObject({ speaker: N.placeName('SloppyMon Center'), status: 'Receiving party', rows: [], more: null });
    expect(c.reachable()).toEqual([]);
    for (const k of [...KEYS, ...MOVES]) c.page.key(k);
    c.care.route('service', 'cancel');
    expect(c.care.active).toBe(true);
    const seen = c.play();
    expect(seen.map(([s]) => s).at(-1)).toBe('Party restored');
    expect(seen).toHaveLength(6);
    expect([c.log.heals, c.log.cues]).toEqual([0, 1]);
    expect(c.care.inspect().normalRestores).toBe(0);
    expect(c.game.money).toBe(920);
    c.page.key('Enter');
    expect(c.log.returned).toEqual([[true, true]]);
    undo();
    undo = null;
  }
});

test('closing the page during a visit: before the heal nothing happened, after it nothing happens twice', () => {
  // Before the last ball is seated the rules have not been asked for anything.
  const early = counter({ party: 3 });
  early.care.begin();
  early.page.win.advance(600);
  early.page.key('Enter');
  early.frames(30);
  expect(early.care.inspect().paid).toBe(false);
  const before = deserialize(JSON.parse(JSON.stringify(serialize(early.game))));
  expect(before.party[0].hp).toBe(1);
  expect(before.money).toBe(1000);
  undo();
  // A journey continued from that save stands at the counter and can simply ask again.
  const again = counter({ game: before });
  expect(again.care.begin()).toBe(true);
  again.page.win.advance(600);
  again.page.key('Enter');
  again.play();
  expect([again.log.heals, again.log.cues]).toEqual([1, 1]);
  // After the heal the save already holds the restored party; continuing from it needs no
  // scene, plays no cue and restores nothing a second time.
  const after = deserialize(JSON.parse(JSON.stringify(serialize(again.game))));
  expect(whole(after)).toBe(true);
  undo();
  const later = counter({ game: after });
  expect(later.care.active).toBe(false);
  expect([later.log.heals, later.log.cues]).toEqual([0, 0]);
  expect(later.view().open).toBe(false);
});

test('ordinary speech is unchanged, and takes the window back after a service', () => {
  const c = counter({ party: 1, speed: 'instant' });
  c.care.begin();
  c.page.key('Escape');
  c.ui.dialogue('Nurse', 'Example words for this test only.');
  expect(c.view()).toMatchObject({ open: true, speaker: 'Nurse', rows: [], note: null, more: 'Continue dialogue' });
  expect(c.q('.pk-talk').classList.contains('pk-service')).toBe(false);
  expect(c.q('.pk-talk').hasAttribute('tabindex')).toBe(false);
  expect(c.q('.pk-talk').dataset.service).toBeUndefined();
  expect(c.view().focus).toBe(c.q('.pk-more'));
  c.page.key('Enter');
  expect(c.view().open).toBe(false);
  // A menu cannot be opened over a service, which would leave it running unseen.
  c.care.begin();
  c.ui.panel('party', c.game);
  expect(c.view()).toMatchObject({ open: true, status: 'Heal your party?' });
  expect(c.care.active).toBe(true);
  // And if anything else closes the window, the visit puts it back on its next frame:
  // nobody is left locked at a counter with nothing on screen.
  c.page.key('Enter');
  c.frames(20);
  c.ui.close();
  expect(c.view().open).toBe(false);
  c.frames(1);
  expect(c.view()).toMatchObject({ open: true, status: 'Receiving party', rows: [], more: null });
  c.play();
  c.ui.close();
  c.frames(1);
  expect(c.view()).toMatchObject({ open: true, status: 'Party restored', more: 'Done' });
  expect(c.view().focus).toBe(c.q('.pk-more'));
  expect([c.log.heals, c.log.cues]).toEqual([1, 1]);
});

// What cannot be measured without a screen is pinned to the style sheets themselves.
const css = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const block = (sheet, selector) => {
  const i = sheet.indexOf(selector + ' {');
  expect(i, selector).toBeGreaterThanOrEqual(0);
  return sheet.slice(i, sheet.indexOf('}', i));
};
test('the counter has no style sheet, markup or colours of its own', () => {
  expect(existsSync(new URL('../src/center/visit.css', import.meta.url))).toBe(false);
  for (const f of readdirSync(new URL('../src/center/', import.meta.url))) {
    const src = readFileSync(new URL('../src/center/' + f, import.meta.url), 'utf8');
    expect(f.endsWith('.css'), f).toBe(false);
    if (f === 'stage.js') continue; // the 3D counter
    for (const banned of ['.css', 'createElement', 'innerHTML', 'className', 'style', 'addEventListener', 'querySelector', 'system-ui'])
      expect(src.includes(banned), `${f}: ${banned}`).toBe(false);
  }
  const base = css('interface.css'),
    from = base.indexOf('/* A counter service'),
    service = base.slice(from, base.indexOf('.pk-toast {', from));
  expect(from).toBeGreaterThan(0);
  // Layout only: every colour, border, radius, shadow and face comes from the shared boxes.
  for (const banned of [/#[0-9a-f]{3,8}\b/i, /rgb|hsl/, /border(?!-box)/, /radius/, /shadow/, /font-family|system-ui|sans-serif/, /background/])
    expect(banned.test(service), String(banned)).toBe(false);
  expect(service).toContain('color: var(--ink2)');
  const classic = css('ui/classic.css');
  for (const shared of ['.gb-ui .pk-box,', '    .pk-choices,', '.gb-ui .pk-row.pk-current,', '.gb-ui .pk-cursor {', '.gb-ui .pk-talk-note,'])
    expect(classic.includes(shared), shared).toBe(true);
});
test('rows and Continue are thumb-sized on every input, and the words sit in their own row', () => {
  const base = css('interface.css'),
    row = block(base, '.pk-ui .pk-talk-choices .pk-row'),
    more = block(base, '.pk-ui .pk-service .pk-more');
  expect(row).toContain('min-inline-size: 44px');
  expect(row).toContain('min-block-size: 44px');
  expect(more).toContain('min-width: 44px');
  expect(more).toContain('min-height: 44px');
  // A column of flow boxes: the choice window and the text window cannot overlap.
  const service = block(base, '.pk-talk.pk-service');
  expect(service).toContain('flex-direction: column');
  expect(service).toContain('justify-content: flex-end');
  for (const sel of ['.pk-talk-choices', '.pk-talk-choices .pk-choices', '.pk-service .pk-speechbox', '.pk-talk-note'])
    expect(/position:\s*(absolute|fixed)/.test(block(base, sel)), sel).toBe(false);
  // On a handheld the count shares the action row and keeps it one height, with or without ▼.
  const note = block(css('ui/mobile-commentary.css'), '#interface.gb-ui .pk-speechbox .pk-talk-note');
  expect(note).toContain('grid-area: 2 / 1');
  expect(note).toContain('min-block-size: 44px');
});
