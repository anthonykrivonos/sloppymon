// Tooltips on the game's own menus (src/ui/tooltips.js, src/ui/tooltip-book.js). The real
// interface is run in the small test document (tests/fixtures/mini-dom.js): real markup, focus,
// key, pointer and click events, and a clock that moves only when a test moves it. Nothing is
// laid out here; placement is in tests/tooltip-layout.test.js and the figures in
// tests/tooltip-rules.test.js.
import { afterEach, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createUI } from '../src/interface.js';
import { DESCRIPTION_ID, HOLD, PAGE_LEAST, PAGE_MOST, REST, SLOP, createTooltips, pageDwell, specOf } from '../src/ui/tooltips.js';
import {
  STACK_DEPTH,
  cardSentences,
  isKeyword,
  keywordCard,
  keywordIds,
  keywordsOf,
  keywordTitle,
  moveCard,
  optionCard,
  plainText,
  richText,
  stackOf,
} from '../src/ui/tooltip-book.js';
import { lockGameSurface } from '../src/ui/game-surface.js';
import { hintsPreference } from '../src/ui/hints.js';
import { serialize } from '../src/core/game.js';
import { approachFacts } from '../src/approach.js';
import { MOVES } from '../src/core/content.js';
import { createGame, createMonster } from '../src/core/game.js';
import { startBattle } from '../src/core/battle.js';
import { atlas } from '../src/atlas.js';
import { overrideCopy } from '../src/locales/messages.js';
import { catalogs } from '../src/locales/catalogs.js';
import { MOVE_KEYS, itemName, moveName, speciesName, statusName, typeName } from '../src/locales/names/index.js';
import { copy } from '../src/locales/ui/index.js';
import { makeEvent, makePage } from './fixtures/mini-dom.js';

const root = join(import.meta.dir, '..');
let undo = [];
afterEach(() => {
  for (const f of undo.splice(0).reverse()) f();
});

/** A journey well under way: something of everything a menu can show. */
function journey() {
  const g = createGame();
  g.flags.dex = true;
  g.flags.parcel = g.flags.flute = g.flags.liftKey = true;
  g.money = 1234;
  g.bag = { balls: 4, potions: 2 };
  g.badges = ['Boulder Badge', 'Cascade Badge'];
  g.party = [createMonster('Pikachu', 14), createMonster('Pidgey', 11), createMonster('Oddish', 12), createMonster('Geodude', 9)];
  g.party[0].temperament = 'Bold';
  g.party[1].hp = 7;
  g.party[1].status = 'poison';
  g.party[2].hp = 0;
  g.party[3].status = 'sleep';
  g.box = [createMonster('Rattata', 6), createMonster('Zubat', 8)];
  g.dex = { seen: ['Pikachu', 'Pidgey', 'Oddish', 'Geodude', 'Rattata', 'Zubat', 'Mankey'], caught: ['Pikachu', 'Pidgey', 'Oddish', 'Geodude', 'Rattata', 'Zubat'] };
  return g;
}
const details = () => ({
  place: 'Pewter City',
  visited: ['pallet', 'viridian'],
  textSpeed: 'normal',
  playTime: 4000,
  objective: 'Go on.',
  studies: [['A study', 'A hint', false]],
  field: { ssTicket: true, cut: true, silphScope: true, moonFossil: 'helix', oldAmber: true },
});
const HINTS_KEY = 'kanto.yellow.hints';
/**
 * The real interface on a device. Hints are a setting of the device and are off unless turned
 * on: every test of the tooltips themselves turns them ON here, explicitly; `hints: null` is a
 * new device.
 */
function interfaceOn(state = journey(), info = details(), { hints = 'on' } = {}) {
  const page = makePage({ storage: hints === null ? {} : { [HINTS_KEY]: hints } }),
    sent = [];
  undo.push(page.install());
  lockGameSurface(page.game);
  const ui = createUI(page.root, (action, payload) => sent.push([action, payload]), atlas);
  ui.play();
  ui.sync(state, info);
  return { page, ui, sent, state, info };
}
const shown = (page) =>
  page.root
    .querySelectorAll('[data-fu],[data-fu-select],[data-tip]')
    .filter((el) => !el.closest('[hidden],[inert]') && !el.closest('.pk-tips'));
const tap = (page, selector) => {
  const el = shown(page).find((n) => n.matches(selector));
  if (!el) throw new Error('nothing shown matches ' + selector);
  expect(page.tap(el), selector).toBe(true);
};
const pointer = (type, el, init = {}) => {
  const e = makeEvent(type, { pointerType: 'mouse', pointerId: 1, clientX: 20, clientY: 20, movementX: 1, movementY: 1, ...init });
  el.dispatchEvent(e);
  return e;
};
// Rows that say all there is to say in their label, and the controls of the field, which are
// not menu options. Everything else that can be activated must have a card.
const PLAIN = {
  back: 'goes back one window',
  bback: 'goes back one window of a fight',
  close: 'leaves a counter',
  advance: 'turns the page of a text window',
  service: 'a choice of a counter that its owner gave no card (Cancel)',
};

test('every option of every menu has a card: the real menus are walked row by row', () => {
  const seen = new Map(), // card id → an example of where it was found
    bare = [];
  let rows = 0;
  function walk(where, page, ui) {
    for (const el of shown(page)) {
      if (el.closest('.pk-field,.pk-photo') && !el.hasAttribute('data-tip')) continue; // the field's own controls
      const [op, value] = specOf(el),
        cards = ui.tips.read(el);
      rows++;
      if (cards.length) {
        seen.set(cards[0].id, where);
        expect(cards[0].title, `${where} ${op}:${value}`).toBeTruthy();
        expect(cards[0].text.length + cards[0].facts.length, `${where} ${op}:${value}`).toBeGreaterThan(0);
        // What the pointer would find for anything inside the row is the row itself.
        if (el.matches('button[data-fu]')) expect(ui.tips.optionOf(el.firstElementChild || el) === el, `${where} ${op}`).toBe(true);
      } else if (el.hasAttribute('data-tip')) {
        // A mark for something this edition has no keyword for (a status of an older save).
        expect(isKeyword(value), `${where}: ${op}:${value} names a keyword but has no card`).toBe(false);
      } else if (!Object.hasOwn(PLAIN, op) || (op === 'service' && el.hasAttribute('data-tip'))) bare.push(`${where}: ${op}:${value ?? ''}`);
    }
  }
  // The title screen, with and without a stored journey, and the question before a new one.
  {
    const { page, ui } = interfaceOn();
    ui.title(false);
    walk('title', page, ui);
    ui.title(true, true);
    walk('title with a save', page, ui);
    tap(page, '[data-fu=fresh]');
    walk('replace', page, ui);
  }
  // The Start menu and every page behind it.
  {
    const { page, ui, state, info } = interfaceOn();
    page.key('Enter');
    walk('start', page, ui);
    ui.panel('party', state);
    walk('party', page, ui);
    for (const member of [0, 1, 2]) {
      tap(page, `[data-fu=member][data-val="${member}"]`);
      walk('party actions', page, ui);
      tap(page, '[data-fu=party-item]');
      walk('party item', page, ui);
      page.key('Escape');
      page.key('Escape');
    }
    tap(page, '[data-fu=member][data-val="0"]');
    tap(page, '[data-fu=summary]');
    for (const tab of shown(page).filter((n) => n.matches('[data-fu=summary-tab]')).map((n) => n.dataset.val)) {
      tap(page, `[data-fu=summary-tab][data-val=${tab}]`);
      walk('summary ' + tab, page, ui);
    }
    ui.panel('guide', state);
    walk('dex', page, ui);
    tap(page, '[data-fu=entry][data-val=Pikachu]');
    walk('dex entry', page, ui);
    tap(page, '[data-fu=dex-area]');
    walk('dex area', page, ui);
    ui.panel('bag', state);
    for (const pocket of ['items', 'balls', 'key']) {
      tap(page, `[data-fu=pocket][data-val=${pocket}]`);
      walk('bag ' + pocket, page, ui);
      for (const item of shown(page).filter((n) => n.matches('[data-fu=item]')).map((n) => n.dataset.val)) {
        tap(page, `[data-fu=item][data-val="${item}"]`);
        walk(`bag ${pocket} ${item}`, page, ui);
      }
    }
    tap(page, '[data-fu=pocket][data-val=items]');
    tap(page, '[data-fu=use-item]');
    walk('bag use', page, ui);
    for (const name of ['card', 'notes', 'notebook', 'map', 'box', 'save', 'settings', 'credits', 'notices']) {
      ui.panel(name, state);
      walk(name, page, ui);
    }
    ui.panel('settings', state);
    tap(page, '[data-fu=legend]');
    walk('settings with the controls', page, ui);
    // The Mart, step by step, rich and poor.
    ui.panel('shop', state);
    walk('shop', page, ui);
    tap(page, '[data-fu=shop-stock]');
    walk('shop stock', page, ui);
    tap(page, '[data-fu=stock][data-val=potions]');
    walk('shop quantity', page, ui);
    ui.panel(null, state);
    state.money = 10;
    ui.sync(state, info);
    ui.panel('shop', state);
    tap(page, '[data-fu=shop-stock]');
    walk('shop stock, broke', page, ui);
    // The Day Care: choosing, confirming, collecting.
    state.money = 1234;
    ui.panel(null, state);
    ui.panel('daycare', state);
    walk('day care', page, ui);
    tap(page, '[data-fu=care-pick][data-val="0"]');
    walk('day care confirm', page, ui);
    ui.panel(null, state);
    state.dayCare = { mon: state.party.pop(), startLevel: 7, metres: 0 };
    ui.sync(state, info);
    ui.panel('daycare', state);
    walk('day care guest', page, ui);
    ui.panel('party', state);
    walk('party with a guest away', page, ui);
    // The Hall of Fame page exists only for a Champion.
    state.flags.champion = true;
    ui.sync(state, { ...info, field: { ...info.field, induction: { seconds: 5, team: [{ species: 'Pikachu', level: 50 }] } } });
    ui.panel('card', state);
    walk('card of a Champion', page, ui);
    ui.panel('hall', state);
    walk('hall', page, ui);
  }
  // A wild fight and a trainer's: commands, moves, the bag, both lists of the party.
  for (const as of ['wild', 'gym-pewter']) {
    const { page, ui, state } = interfaceOn();
    startBattle(state, as, [createMonster('Geodude', 40), createMonster('Onix', 12)]);
    state.battle.enemy.status = 'paralysis';
    ui.battle(state, '');
    walk(as + ' fight', page, ui);
    tap(page, '[data-fu=fight]');
    walk(as + ' moves', page, ui);
    page.key('Escape');
    tap(page, '[data-fu=bbag]');
    walk(as + ' bag', page, ui);
    tap(page, '[data-fu=potion]');
    walk(as + ' potion', page, ui);
    page.key('Escape');
    page.key('Escape');
    tap(page, '[data-fu=switch]');
    walk(as + ' switch', page, ui);
    page.key('Escape');
    // Out of PP: the one row left is Struggle.
    for (const slot of state.party[0].moves) slot.pp = 0;
    ui.battle(state, '');
    tap(page, '[data-fu=fight]');
    walk(as + ' struggle', page, ui);
    expect(ui.tips.read(shown(page).find((n) => n.matches('[data-fu=move]')))[0].title).toBe(moveName('Struggle'));
  }
  // The Center's counter: the choice its owner gave a card, and Cancel.
  {
    const { page, ui } = interfaceOn();
    expect(readFileSync(join(root, 'src/center/visit.js'), 'utf8')).toContain("tip: 'center:heal'");
    ui.service({ key: 'offer', name: 'Nurse', text: 'Shall I?', cancel: 'cancel', choices: [{ id: 'heal', label: 'HEAL', tip: 'center:heal' }, { id: 'cancel', label: 'CANCEL' }] });
    page.win.advance(2000);
    walk('center', page, ui);
    expect(ui.tips.read(shown(page).find((n) => n.dataset.val === 'heal'))[0].id).toBe('center:heal');
  }
  expect(bare).toEqual([]);
  expect(rows).toBeGreaterThan(600);
  // Every kind of option was met, each with a card of its own.
  const kinds = new Set([...seen.keys()].map((id) => id.split(':')[0]));
  for (const kind of ['title', 'start', 'member', 'party', 'tab', 'heal', 'inspect', 'open', 'dex', 'pocket', 'item', 'use', 'kw', 'save', 'speed', 'expshare', 'audio', 'options', 'shop', 'stock', 'qty', 'buy', 'care', 'box', 'town', 'travel', 'map', 'command', 'bag', 'move', 'target', 'plate', 'center', 'guest'])
    expect(kinds.has(kind), `no option of the kind "${kind}" was met`).toBe(true);
  expect(seen.size).toBeGreaterThan(230);
  // The four rows of a fight, every row of the Start menu and every setting, by name.
  for (const id of ['command:fight', 'command:bag', 'command:switch', 'command:run', 'start:guide', 'start:party', 'start:bag', 'start:card', 'start:save', 'start:settings', 'start:exit', 'speed:slow', 'speed:normal', 'speed:fast', 'speed:instant', 'expshare:on', 'expshare:off', 'audio:on', 'audio:off', 'options:controls', 'options:photo', 'item:potions', 'item:balls', 'item:map', 'item:parcel', 'item:flute', 'item:ticket', 'item:cut', 'item:lift-key', 'item:scope', 'item:fossil', 'item:amber'])
    expect(seen.has(id), id).toBe(true);
});

test('every keyword reference resolves, every keyword and every move has a card, and no text shows a raw mark', () => {
  // The catalog: each [[reference]] names a keyword of the glossary.
  const written = [];
  for (const group of ['glossary', 'tips'])
    for (const [key, message] of Object.entries(catalogs.ui[group])) {
      for (const [, id] of message.matchAll(/\[\[([^\]]*)\]\]/g)) written.push([`${group}.${key}`, id]);
      expect(message, `${group}.${key}`).not.toMatch(/\[\[(?![a-z]+\.[A-Za-z0-9-]+\]\])/);
      expect(message, `${group}.${key}: no em dash in copy`).not.toMatch(/—/);
    }
  expect(written.length).toBeGreaterThan(150);
  for (const [where, id] of written) expect(isKeyword(id), `${where} refers to [[${id}]]`).toBe(true);
  // Every keyword: a title, a mark and text that renders to plain sentences and to safe markup.
  const state = journey(),
    ids = keywordIds();
  expect(ids.length).toBeGreaterThanOrEqual(75);
  const clean = (text, at) => {
    expect(text, at).not.toMatch(/\[\[|\]\]|[\uE000\uE001]|\{\{|\$t\(|undefined|NaN/);
    expect(text.trim().length, at).toBeGreaterThan(0);
  };
  for (const id of ids) {
    const card = keywordCard(id, { state });
    expect(card.title, id).toBe(keywordTitle(id));
    expect(card.icon, id).toContain('<svg');
    clean(cardSentences(card), id);
    for (const p of card.text) expect(richText(p).replace(/<b class="pk-(kw|fig)">|<\/b>/g, ''), id).not.toMatch(/[<>]/);
    for (const ref of keywordsOf(card)) expect(isKeyword(ref), `${id} refers to [[${ref}]]`).toBe(true);
    expect(keywordsOf(card), `${id} refers to itself`).not.toContain(id);
  }
  // Every move of the rules, bare and in a fight.
  startBattle(state, 'wild', [createMonster('Gastly', 15)]);
  const fight = { b: state.battle, hero: state.party[0], foe: state.battle.enemy };
  for (const id of Object.keys(MOVES))
    for (const card of [moveCard(id), moveCard(id, { user: state.party[0], fight })]) {
      clean(cardSentences(card), id);
      expect(card.text.length, id).toBeGreaterThan(0);
      expect(card.facts.length, id).toBeGreaterThanOrEqual(3);
    }
  expect(Object.keys(MOVES).length).toBe(165);
  expect(optionCard('move', 'No Such Move', { state })).toBe(null);
  expect(optionCard('kw', 'status.frostbite', { state })).toBe(null);
  expect(() => keywordCard('status.frostbite')).toThrow();
  expect(() => richText('[[nothing.here]]')).toThrow();
});

test('a stack: the option, its keywords in the order they appear, then theirs; each once, no cycles, a bounded depth', () => {
  const state = journey();
  startBattle(state, 'wild', [createMonster('Geodude', 10)]);
  const ctx = { state },
    fight = { b: state.battle, hero: state.party[0], foe: state.battle.enemy };
  const firsts = [
    ...keywordIds().map((id) => keywordCard(id, ctx)),
    ...Object.keys(MOVES).map((id) => moveCard(id, { user: state.party[0], fight })),
    ...['fight', 'bbag', 'switch', 'run', 'ball', 'potion'].map((op) => optionCard(op, undefined, ctx)),
    optionCard('plate', 'foe', ctx),
    optionCard('member', '1', ctx),
  ];
  let largest = 0;
  for (const first of firsts) {
    const stack = stackOf(first, ctx);
    largest = Math.max(largest, stack.length);
    expect(stack[0].id).toBe(first.id);
    const keys = stack.slice(1).map((c) => c.keyword);
    expect(new Set(keys).size, first.id).toBe(keys.length);
    if (first.keyword) expect(keys, first.id).not.toContain(first.keyword);
    // Depth never goes back, starts at 0 and stops at the limit.
    stack.forEach((card, i) => {
      expect(card.depth).toBeLessThanOrEqual(STACK_DEPTH);
      if (i) expect(card.depth).toBeGreaterThanOrEqual(stack[i - 1].depth);
      if (i) {
        // Each card stands under an earlier card that names it, one level up.
        const parent = stack.find((c) => c.id === card.under);
        expect(stack.indexOf(parent), first.id).toBeLessThan(i);
        expect(parent.depth).toBe(card.depth - 1);
        expect(keywordsOf(parent)).toContain(card.keyword);
      }
    });
    // The first level is exactly the keywords of the option, in the order they appear on it.
    expect(stack.filter((c) => c.depth === 1).map((c) => c.keyword)).toEqual(keywordsOf(first).filter((id) => id !== first.keyword));
    // Followed without a limit it still ends, with nothing twice.
    const all = stackOf(first, ctx, Infinity).slice(1).map((c) => c.keyword);
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeLessThan(keywordIds().length);
  }
  // A sensible size: no option buries the screen.
  expect(largest).toBeLessThanOrEqual(14);
  // The example of the brief: a move in a fight is at least three deep.
  const move = stackOf(optionCard('move', '0', ctx), ctx);
  expect(Math.max(...move.map((c) => c.depth))).toBeGreaterThanOrEqual(2);
  expect(move.map((c) => c.keyword).filter(Boolean)).toContain('type.electric');
});

test('keys: the cursor row is described at once, and its stack shows only after the cursor rests', () => {
  const { page, ui } = interfaceOn();
  page.key('Enter'); // the Start menu
  const says = page.doc.getElementById(DESCRIPTION_ID);
  expect(ui.tips.shown).toBe(null);
  // Moving quickly through the list: no stack for any row passed.
  for (let i = 0; i < 4; i++) {
    page.key('ArrowDown');
    page.win.advance(REST - 60);
    expect(ui.tips.shown).toBe(null);
    // But the row has its description from the moment the cursor is on it.
    const row = page.doc.activeElement;
    expect(row.getAttribute('aria-describedby')).toBe(DESCRIPTION_ID);
    expect(says.textContent).toContain(plainText(ui.tips.read(row)[0].text[0]));
  }
  // Only one row carries the description at a time.
  expect(page.root.querySelectorAll('[aria-describedby]').filter((n) => n.getAttribute('aria-describedby').split(' ').includes(DESCRIPTION_ID)).length).toBe(1);
  const row = page.doc.activeElement;
  page.win.advance(REST);
  expect(ui.tips.shown.anchor).toBe(row);
  expect(ui.tips.shown.by).toBe('keys');
  expect(ui.tips.shown.titles[0]).toBe(ui.tips.read(row)[0].title);
  expect(ui.tips.layer.hidden).toBe(false);
  // The description is plain sentences: every card of the stack, no marks, no markup.
  expect(says.textContent).toBe(ui.tips.read(row).map(cardSentences).join(' '));
  expect(says.textContent).not.toMatch(/\[\[|<|[\uE000\uE001]/);
  expect(says.classList.contains('pk-sr')).toBe(true);
  // Moving on puts the stack away at once, and the next one waits again.
  page.key('ArrowUp');
  expect(ui.tips.shown).toBe(null);
  expect(row.hasAttribute('aria-describedby')).toBe(false);
  page.win.advance(REST + 1);
  expect(ui.tips.shown.anchor).toBe(page.doc.activeElement);
  // Confirm works as ever with a stack up, and the stack of the row left behind goes with it.
  page.key('ArrowUp');
  page.win.advance(REST + 1);
  expect(page.doc.activeElement.dataset.val).toBe('bag');
  expect(ui.tips.shown.anchor).toBe(page.doc.activeElement);
  page.key('Enter');
  expect(page.root.querySelector('.pk-sheet').hidden).toBe(false);
  expect(page.root.querySelector('.pk-sheet').dataset.page).toBe('bag');
  ui.tips.sync();
  expect(ui.tips.shown === null || ui.tips.shown.anchor.isConnected).toBe(true);
  page.win.advance(REST + 1);
  expect(ui.tips.shown.anchor).toBe(page.doc.activeElement);
  // Closing the menus leaves no stack and no timer behind.
  ui.close();
  ui.tips.sync();
  expect(ui.tips.shown).toBe(null);
  expect(ui.tips.layer.hidden).toBe(true);
  page.win.advance(5000);
  expect(ui.tips.shown).toBe(null);
});

test('mouse: hover shows the stack at once and leaving takes it away; a native title does not double it', () => {
  const { page, ui, state } = interfaceOn();
  ui.panel('party', state);
  const plate = shown(page).find((n) => n.matches('[data-fu=member][data-val="1"]'));
  expect(plate.hasAttribute('title')).toBe(true);
  pointer('pointerover', plate.querySelector('strong'));
  expect(ui.tips.shown.by).toBe('mouse');
  expect(ui.tips.shown.anchor).toBe(plate);
  expect(ui.tips.shown.titles[0]).toBe(speciesName('Pidgey'));
  // Its status and its type are keywords under it.
  expect(ui.tips.shown.titles).toContain(statusName('poison'));
  expect(ui.tips.shown.titles).toContain(typeName('flying'));
  expect(plate.hasAttribute('title')).toBe(false);
  expect(plate.getAttribute('aria-label')).toBeTruthy();
  pointer('pointerout', plate, { relatedTarget: null });
  expect(ui.tips.shown).toBe(null);
  // A mark that is no button has a stack of its own outside a row: the type of the first member.
  tap(page, '[data-fu=member][data-val="0"]');
  tap(page, '[data-fu=summary]');
  const badge = shown(page).find((n) => n.matches('.fu-type'));
  pointer('pointerover', badge);
  expect(ui.tips.shown.anchor).toBe(badge);
  expect(ui.tips.shown.titles[0]).toBe(typeName('electric'));
  // A key puts a hovered stack away.
  page.key('ArrowRight');
  expect(ui.tips.shown === null || ui.tips.shown.by === 'keys').toBe(true);
  // Hovering does not activate anything.
  expect(page.root.querySelector('.pk-sheet').dataset.page).toBe('party');
});

test('touch: press and hold shows the stack and does not activate; a tap activates as before', () => {
  const { page, ui, sent } = interfaceOn();
  page.key('Enter');
  const row = () => shown(page).find((n) => n.matches('[data-fu=open][data-val=bag]'));
  const start = page.root.querySelector('.pk-start'),
    sheet = page.root.querySelector('.pk-sheet');
  // Hold: nothing before the time, the stack after it, gone when the finger lifts.
  const down = pointer('pointerdown', row(), { pointerType: 'touch', pointerId: 7 });
  page.win.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 7 }));
  expect(down.defaultPrevented).toBe(false);
  page.win.advance(HOLD - 10);
  expect(ui.tips.shown).toBe(null);
  page.win.advance(20);
  expect(ui.tips.shown.by).toBe('touch');
  expect(ui.tips.shown.anchor).toBe(row());
  expect(row().getAttribute('aria-describedby')).toBe(DESCRIPTION_ID);
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 7 }));
  expect(ui.tips.shown).toBe(null);
  // The click a browser sends after the finger lifts is not an activation.
  const click = makeEvent('click');
  row().dispatchEvent(click);
  expect(start.hidden).toBe(false);
  expect(sheet.hidden).toBe(true);
  expect(sent.filter(([a, v]) => a === 'menu-sound' && v === 'start').length).toBe(1); // only the one that opened Start
  expect(sent.filter(([a, v]) => a === 'menu-sound' && v === 'confirm').length).toBe(0);
  // The very next tap is a tap.
  pointer('pointerdown', row(), { pointerType: 'touch', pointerId: 8 });
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 8 }));
  page.win.advance(HOLD * 3);
  expect(ui.tips.shown).toBe(null); // lifted before the time: no stack later either
  expect(page.tap(row())).toBe(true);
  expect(sheet.hidden).toBe(false);
  expect(sheet.dataset.page).toBe('bag');
  // A finger that slides (a list being scrolled) is not a hold.
  const item = shown(page).find((n) => n.matches('[data-fu=item]'));
  pointer('pointerdown', item, { pointerType: 'touch', pointerId: 9, clientX: 50, clientY: 50 });
  pointer('pointermove', item, { pointerType: 'touch', pointerId: 9, clientX: 50, clientY: 50 + SLOP + 4 });
  page.win.advance(HOLD * 2);
  expect(ui.tips.shown).toBe(null);
  // A cancelled touch (the browser took it for a scroll) ends a hold that is up, and what
  // follows is not swallowed.
  pointer('pointerdown', item, { pointerType: 'touch', pointerId: 10 });
  page.win.advance(HOLD + 5);
  expect(ui.tips.shown.by).toBe('touch');
  page.win.dispatchEvent(makeEvent('pointercancel', { pointerType: 'touch', pointerId: 10 }));
  expect(ui.tips.shown).toBe(null);
  pointer('pointerdown', item, { pointerType: 'touch', pointerId: 11 });
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 11 }));
  const pocket = shown(page).find((n) => n.matches('[data-fu=pocket][data-val=key]'));
  expect(page.tap(pocket)).toBe(true);
  expect(shown(page).some((n) => n.matches('[data-fu=item][data-val=map]'))).toBe(true);
});

test('hold to run, the stick and the rest of the touch surface are as they were', () => {
  const { page, ui, sent } = interfaceOn();
  const run = page.root.querySelector('.fu-touch-run'),
    stick = page.root.querySelector('.fu-stick'),
    interact = page.root.querySelector('.pk-thumb-buttons [data-fu=interact]');
  // Holding B sprints for as long as it is held; no stack, no swallowed release.
  run.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 3, button: 0 }));
  page.win.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 3 }));
  expect(sent.at(-1)).toEqual(['sprint', true]);
  page.win.advance(HOLD * 4);
  expect(ui.tips.shown).toBe(null);
  expect(run.hasAttribute('aria-describedby')).toBe(false);
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 3 }));
  expect(sent.at(-1)).toEqual(['sprint', false]);
  // The stick, held, keeps steering.
  stick.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 4, button: 0, clientX: 0, clientY: 0 }));
  page.win.advance(HOLD * 4);
  expect(ui.tips.shown).toBe(null);
  expect(sent.some(([a]) => a === 'joystick')).toBe(true);
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 4 }));
  // A, held long, still interacts when released.
  interact.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 5 }));
  page.win.advance(HOLD * 4);
  page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 5 }));
  expect(ui.tips.optionOf(interact)).toBe(null);
  const n = sent.filter(([a]) => a === 'interact').length;
  interact.click();
  expect(sent.filter(([a]) => a === 'interact').length).toBe(n + 1);
  // The surface rules still answer: no selection, no callout menu, no pinch.
  for (const type of ['selectstart', 'contextmenu', 'dragstart', 'gesturestart']) {
    const e = makeEvent(type);
    ui.tips.layer.dispatchEvent(e);
    expect(e.defaultPrevented, type).toBe(true);
  }
  // And the style sheet of the tooltips turns none of them back on.
  const css = readFileSync(join(root, 'src/ui/tooltips.css'), 'utf8');
  expect(css).not.toMatch(/user-select:\s*(text|auto|all)|touch-callout:\s*default|touch-action/);
  expect(css).toMatch(/\.pk-tips\s*\{[^}]*pointer-events:\s*none/);
  expect(css).not.toMatch(/prefers-|@media[^{]*motion/);
});

test('a tooltip is a description: nothing in it can be focused, pressed or pointed at, and it holds nothing up', () => {
  const { page, ui, state } = interfaceOn();
  const { layer } = ui.tips;
  expect(ui.tips.enabled).toBe(true);
  expect(layer.hasAttribute('inert')).toBe(true);
  expect(layer.getAttribute('aria-hidden')).toBe('true');
  expect(layer.closest('#interface')).toBe(page.root);
  // Every card there is, drawn: no control, no link, no tab stop, no action in any of them.
  startBattle(state, 'wild', [createMonster('Geodude', 10)]);
  ui.battle(state, '');
  const drawn = [];
  const draw = (el) => {
    pointer('pointerover', el);
    expect(ui.tips.shown, 'a stack for ' + specOf(el).join(':')).not.toBe(null);
    for (const n of layer.querySelectorAll('*')) {
      expect(['button', 'a', 'input', 'select', 'textarea', 'summary', 'details', 'iframe'].includes(n.localName), n.localName).toBe(false);
      for (const attribute of ['tabindex', 'data-fu', 'data-fu-select', 'href', 'onclick', 'contenteditable', 'role'])
        if (!(attribute === 'role' && ['img', 'meter'].includes(n.getAttribute('role')))) expect(n.hasAttribute(attribute), `${n.localName}[${attribute}]`).toBe(false);
      n.focus();
      expect(page.doc.activeElement === n).toBe(false);
    }
    drawn.push(...ui.tips.shown.titles);
    // Pointing into the layer finds no option, and a click there does nothing.
    const inner = layer.querySelector('.pk-tip p') || layer.firstElementChild;
    expect(ui.tips.optionOf(inner)).toBe(null);
    const mark = layer.querySelector('[data-tip]');
    if (mark) expect(ui.tips.optionOf(mark)).toBe(null);
  };
  for (const el of shown(page).filter((n) => n.matches('[data-fu],.pk-plate'))) draw(el);
  tap(page, '[data-fu=fight]');
  for (const el of shown(page).filter((n) => n.matches('[data-fu=move]'))) draw(el);
  expect(drawn.length).toBeGreaterThan(40);
  // With a stack up every key still does its work, and a busy turn takes the stack away.
  const move = shown(page).find((n) => n.matches('[data-fu=move]'));
  pointer('pointerover', move);
  expect(ui.tips.shown).not.toBe(null);
  page.key('Escape');
  expect(shown(page).some((n) => n.matches('[data-fu=fight]'))).toBe(true);
  pointer('pointerover', shown(page).find((n) => n.matches('[data-fu=run]')));
  ui.battle(state, 'A turn is told.', { busy: true });
  ui.tips.sync();
  expect(ui.tips.shown).toBe(null);
  // No listener of the tooltips asks for anything to wait: its only timers are its own rest,
  // hold and page clocks, and none is left once nothing is pointed at.
  const source = readFileSync(join(root, 'src/ui/tooltips.js'), 'utf8');
  expect(source).not.toMatch(/await |Promise|dispatch\(|\.click\(\)|\.focus\(/);
  expect(source.match(/preventDefault\(\)/g).length).toBe(1); // the click that ends a hold
});

test('a stack too long for the screen is paged by itself, the option kept on top, and every card comes up', () => {
  const page = makePage();
  undo.push(page.install());
  const rootEl = page.root;
  rootEl.innerHTML = '<div class="pk-sheet"><button type="button" data-fu="move" data-val="Thunder Wave">x</button></div>';
  const row = rootEl.querySelector('button');
  // A phone on its side, a sheet over most of it, cards of 120 px: two columns of two.
  const sizes = (el) =>
    el === rootEl
      ? { left: 0, top: 0, right: 568, bottom: 320, width: 568, height: 320 }
      : el === row
        ? { left: 20, top: 40, right: 220, bottom: 80, width: 200, height: 40 }
        : el.matches('.pk-sheet')
          ? { left: 10, top: 30, right: 240, bottom: 300, width: 230, height: 270 }
          : { left: 0, top: 0, right: 230, bottom: 120, width: 230, height: 120 };
  const state = journey(),
    tips = createTooltips(rootEl, { context: () => ({ state, local: {} }), measure: sizes, enabled: true });
  pointer('pointerover', row);
  const all = tips.read(row).map((c) => c.title);
  expect(all.length).toBeGreaterThan(6);
  const { pages } = tips.shown;
  expect(pages.length).toBeGreaterThan(1);
  expect(pages[0][0].index).toBe(0);
  for (const cards of pages) {
    expect(new Set(cards.map((c) => c.left)).size).toBeLessThanOrEqual(2);
    for (const card of cards) {
      expect(card.left).toBeGreaterThanOrEqual(240); // clear of the sheet
      expect(card.left + card.width).toBeLessThanOrEqual(568);
      expect(card.top + card.height).toBeLessThanOrEqual(320);
    }
  }
  expect([...new Set(pages.flat().map((c) => c.index))].length).toBe(all.length);
  // The pages turn by themselves, in order, round and round, and say which one is up.
  const up = () => tips.layer.children.filter((n) => !n.hidden).map((n) => n.querySelector('header b').textContent);
  const pager = () => tips.layer.querySelector('.pk-tip-pager');
  expect(pager().hidden).toBe(false);
  const seenUp = new Set();
  for (let i = 0; i < pages.length; i++) {
    expect(tips.shown.page).toBe(i);
    expect(up()).toEqual(pages[i].map((c) => all[c.index]));
    expect(pager().firstElementChild.textContent).toBe(copy('tips.pager', { page: i + 1, pages: pages.length }));
    up().forEach((title) => seenUp.add(title));
    // As long as the new cards of the page take to read, by their drawn height.
    const dwell = pageDwell(pages[i].filter((c) => c.index || !i).reduce((sum, c) => sum + c.height, 0));
    expect(dwell).toBeGreaterThanOrEqual(PAGE_LEAST);
    expect(dwell).toBeLessThanOrEqual(PAGE_MOST);
    page.win.advance(dwell - 5);
    expect(tips.shown.page).toBe(i);
    page.win.advance(5);
  }
  expect(tips.shown.page).toBe(0);
  expect(seenUp.size).toBe(all.length);
  // A stack that fits has no pager and no clock.
  tips.hide();
  expect(page.win.pendingTimers).toBe(0);
  rootEl.querySelector('button').setAttribute('data-val', 'no-such-move');
  rootEl.querySelector('button').setAttribute('data-tip', 'kw:term.stab');
  pointer('pointerover', row);
  expect(tips.shown.pages.length).toBe(1);
  expect(tips.layer.querySelector('.pk-tip-pager').hidden).toBe(true);
  expect(page.win.pendingTimers).toBe(0);
});

test('a rename reaches the tooltips, and keywords are found by their marks, not by their words', () => {
  const state = journey();
  startBattle(state, 'wild', [createMonster('Geodude', 10)]);
  const ctx = { state },
    titles = () => stackOf(optionCard('move', '0', ctx), ctx).map((c) => c.title),
    before = stackOf(optionCard('move', '0', ctx), ctx).map((c) => c.id);
  expect(titles()).toContain(typeName('electric'));
  // New names that contain other names and the marks' own punctuation.
  undo.push(
    overrideCopy({
      'names:types.electric': 'Rock [Ground] Special',
      ['names:' + MOVE_KEYS[state.party[0].moves[0].name]]: 'PP Accuracy',
      'names:items.potion': 'Party Level',
      'names:statuses.poison': 'sleep & paralysis',
    }),
  );
  expect(stackOf(optionCard('move', '0', ctx), ctx).map((c) => c.id)).toEqual(before);
  expect(titles()[0]).toBe('PP Accuracy');
  expect(titles()).toContain('Rock [Ground] Special');
  expect(keywordTitle('type.electric')).toBe('Rock [Ground] Special');
  // A name full of other keywords' words adds no keyword: the stacks have the same cards.
  expect(stackOf(keywordCard('item.potion', ctx), ctx).map((c) => c.title)[0]).toBe(itemName('potions'));
  expect(itemName('potions')).toBe('Party Level');
  expect(keywordsOf(keywordCard('status.poison', ctx))).toEqual(['stat.hp', 'term.center', 'type.poison']);
  expect(richText(keywordCard('stat.hp', ctx).text[0])).toContain('<b class="pk-kw">Party Level</b>');
  expect(richText('[[status.poison]]')).toBe('<b class="pk-kw">sleep &amp; paralysis</b>');
});

test('the approach card in the field: its figures, moves, mood, aura and odds each have a card', () => {
  const { page, ui, state } = interfaceOn();
  const wild = createMonster('Onix', 60);
  const facts = approachFacts(state, { id: 'one', mon: wild, temperament: 'Bold', doing: 'chase' });
  ui.approach(facts, { side: 'left', time: 1 });
  const cardEl = page.root.querySelector('.pk-approach');
  expect(cardEl.classList.contains('on')).toBe(true);
  const marks = cardEl.querySelectorAll('[data-tip]'),
    ids = marks.map((el) => ui.tips.read(el)[0]?.id);
  expect(ids.every(Boolean)).toBe(true);
  // The five figures, the types, the level, IV and EV, each move, the mood, the aura, the odds.
  for (const id of ['kw:stat.hp', 'kw:stat.attack', 'kw:stat.defense', 'kw:stat.special', 'kw:stat.speed', 'kw:stat.level', 'kw:term.iv', 'kw:term.ev', 'kw:temper.bold', 'kw:aura.red', 'kw:term.catch', 'kw:stat.xp', ...wild.types.map((t) => 'kw:type.' + t)])
    expect(ids, id).toContain(id);
  expect(ids.filter((id) => id.startsWith('wild-move:') || id.startsWith('move:')).length).toBe(wild.moves.length);
  // A move of the wild one says how its type does against the one the player would send out.
  const lead = state.party.find((m) => m.hp > 0),
    hit = wild.moves.find((m) => MOVES[m.name].family === 'hit' && MOVES[m.name].power > 1),
    moveEl = marks.find((el) => el.getAttribute('data-tip') === 'wild-move:' + hit.name);
  expect(plainText(ui.tips.read(moveEl)[0].text.at(-1))).toContain(speciesName(lead.species));
  // In the field a mark can be pointed at; the field's own controls still cannot.
  pointer('pointerover', moveEl);
  expect(ui.tips.shown.anchor).toBe(moveEl);
  expect(ui.tips.shown.titles[0]).toBe(moveName(hit.name));
  expect(ui.tips.optionOf(page.root.querySelector('.pk-field [data-fu=start]'))).toBe(null);
  // A card that is down has nothing to point at.
  ui.approach(null, { time: 2 });
  ui.tips.sync();
  expect(ui.tips.shown).toBe(null);
  expect(ui.tips.optionOf(moveEl)).toBe(null);
});

test('the P button: both choices of its Options row have a card, and the button on the pad has the card of its setting', () => {
  // The setting itself, whether or not this edition draws the row yet.
  for (const value of ['on', 'off']) {
    const [first] = stackOf(optionCard('stream-button', value, { info: { streamButton: value === 'on' } }));
    expect(first.title).toBe(copy('tips.streamTitle'));
    expect(first.text[0]).toBe(value === 'on' ? copy('tips.streamOn') : copy('tips.streamOff'));
    expect(first.text).toContain(copy('tips.settingCurrent'));
  }
  const { page, ui, state, info, sent } = interfaceOn();
  ui.panel('settings', state);
  const choices = shown(page).filter((n) => n.matches('[data-fu=stream-button]'));
  for (const el of choices) expect(ui.tips.read(el)[0].id).toBe('stream:' + el.dataset.val);
  ui.close();
  ui.sync(state, { ...info, streamButton: true });
  const button = page.root.querySelector('.fu-touch-stream');
  // Where the pad has the button: a pointer that rests on it reads its card, and a finger held
  // on it is the stream, never a stack.
  if (button) {
    expect(choices.length).toBe(2);
    expect(ui.tips.read(button)[0].id).toBe('stream:on');
    pointer('pointerover', button);
    expect(ui.tips.shown.anchor).toBe(button);
    pointer('pointerout', button, { relatedTarget: null });
    button.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 6, button: 0 }));
    expect(sent.at(-1)).toEqual(['stream', true]);
    page.win.advance(HOLD * 4);
    expect(ui.tips.shown).toBe(null);
    page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 6 }));
    expect(sent.at(-1)).toEqual(['stream', false]);
  }
});

test('the IV and EV page of the summary: each stat, each IV and each EV has a card, and a dash is explained', () => {
  const { page, ui, state } = interfaceOn();
  // The first member is from before the rule (no IVs: a dash); the second has values of its own.
  state.party[1] = createMonster('Pidgey', 11, false, { ivs: { attack: 3, defense: 9, speed: 15, special: 0 }, evs: { hp: 40, attack: 45, defense: 40, speed: 56, special: 35 } });
  ui.sync(state, {});
  ui.panel('party', state);
  for (const member of [0, 1]) {
    tap(page, `[data-fu=member][data-val="${member}"]`);
    tap(page, '[data-fu=summary]');
    tap(page, '[data-fu=summary-tab][data-val=values]');
    // The table is one mark (its rows are pinned by the tests of the page itself): the card
    // of the page, with IV and EV under it. The note below explains the dash, or the counters.
    const table = shown(page).find((n) => n.matches('.pk-values')),
      note = shown(page).find((n) => n.matches('.pk-values-note')),
      stack = ui.tips.read(table);
    expect(stack[0].id).toBe('tab:values');
    expect(stack.map((c) => c.keyword)).toContain('term.iv');
    expect(stack.map((c) => c.keyword)).toContain('term.ev');
    // Pointing at any cell of the table finds the table.
    expect(ui.tips.optionOf(table.querySelector('td')) === table).toBe(true);
    expect(ui.tips.read(note)[0].id).toBe(member ? 'kw:term.ev' : 'kw:term.iv');
    page.key('Escape');
    page.key('Escape');
  }
  const iv = keywordCard('term.iv').text.map(plainText).join(' ');
  expect(iv).toContain(copy('glossary.ivNeutral'));
  expect(optionCard('summary-tab', 'values', { state }).text.map(plainText).join(' ')).toContain(keywordTitle('term.iv'));
});

test('Hints are a setting of the device, off unless turned on: a new device, unreadable storage, its own key, no part of a save', () => {
  const store = (initial) => {
    const data = { ...initial };
    return Object.assign(() => ({ getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) }), { data });
  };
  expect(hintsPreference(store({})).enabled).toBe(false);
  expect(hintsPreference(store({ [HINTS_KEY]: 'off' })).enabled).toBe(false);
  expect(hintsPreference(store({ [HINTS_KEY]: 'on' })).enabled).toBe(true);
  for (const junk of ['', 'true', '1', 'ON', 'yes']) expect(hintsPreference(store({ [HINTS_KEY]: junk })).enabled).toBe(false);
  // Storage that cannot be read or written: off, and a choice still holds for the session.
  const broken = hintsPreference(() => {
    throw new Error('blocked');
  });
  expect(broken.enabled).toBe(false);
  broken.set(true);
  expect(broken.enabled).toBe(true);
  expect(hintsPreference(() => null).enabled).toBe(false);
  // Its own key and nothing else; a value that is not a choice changes nothing.
  const kept = store({ 'kanto.yellow.text-speed': 'fast', 'kanto.yellow.exp-share': 'off' }),
    pref = hintsPreference(kept);
  pref.set(true);
  pref.set('on');
  expect(kept.data).toEqual({ 'kanto.yellow.text-speed': 'fast', 'kanto.yellow.exp-share': 'off', [HINTS_KEY]: 'on' });
  pref.set(false);
  expect(kept.data[HINTS_KEY]).toBe('off');
  // No part of a journey: the save is the same bytes whatever the setting, and the interface
  // tells the game nothing when it changes.
  const { page, ui, sent, state } = interfaceOn(journey(), details(), { hints: null });
  const before = serialize(state);
  ui.panel('settings', state);
  sent.length = 0;
  tap(page, '[data-fu=hints][data-val=on]');
  expect(page.storage[HINTS_KEY]).toBe('on');
  expect(serialize(state)).toBe(before);
  expect(sent.filter(([action]) => action !== 'menu-sound')).toEqual([]);
  expect(JSON.stringify(state)).not.toContain('hints');
});

test('with Hints off nothing is there: no stack by hover, cursor rest or press and hold, no layer, no description, no listener, no timer', () => {
  for (const hints of [null, 'off']) {
    const counts = (p) => ['pointerover', 'pointermove', 'pointerout', 'pointerleave', 'pointerdown', 'pointerup', 'pointercancel', 'click', 'keydown', 'blur'].map((type) => p.win.listenerCount(type));
    const { page, ui, state, sent } = interfaceOn(journey(), details(), { hints });
    expect(ui.tips.enabled).toBe(false);
    // Nothing of the tooltips is in the page, and the interface is not marked.
    expect(page.root.querySelector('.pk-tips')).toBe(null);
    expect(page.doc.getElementById(DESCRIPTION_ID)).toBe(null);
    expect(page.root.classList.contains('pk-hints')).toBe(false);
    const timers = page.win.pendingTimers;
    // Keys: the cursor moves and rests; no stack, no description, no timer started.
    page.key('Enter');
    for (let i = 0; i < 3; i++) page.key('ArrowDown');
    expect(page.win.pendingTimers).toBe(timers);
    page.win.advance(REST * 4);
    expect(ui.tips.shown).toBe(null);
    expect(page.root.querySelectorAll('[aria-describedby]').some((n) => n.getAttribute('aria-describedby').includes(DESCRIPTION_ID))).toBe(false);
    // Mouse: hover over a row and over a mark.
    const row = shown(page).find((n) => n.matches('[data-fu=open][data-val=bag]'));
    pointer('pointerover', row);
    pointer('pointermove', row);
    expect(ui.tips.shown).toBe(null);
    expect(row.classList.contains('pk-tipped')).toBe(false);
    // Touch: a press and hold is what it always was. Nothing shows, and the click that follows
    // the finger is not swallowed: it opens the bag.
    pointer('pointerdown', row, { pointerType: 'touch', pointerId: 3 });
    page.win.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 3 }));
    expect(page.win.pendingTimers).toBe(timers);
    page.win.advance(HOLD * 4);
    expect(ui.tips.shown).toBe(null);
    page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 3 }));
    row.click();
    expect(page.root.querySelector('.pk-sheet').dataset.page).toBe('bag');
    // A native title stays where it was: nothing took it for a description.
    ui.panel('party', state);
    const plate = shown(page).find((n) => n.matches('[data-fu=member][data-val="1"]'));
    pointer('pointerover', plate);
    expect(plate.hasAttribute('title')).toBe(true);
    expect(plate.hasAttribute('aria-describedby')).toBe(false);
    // Hold to run and the P button are untouched.
    ui.close();
    ui.sync(state, { ...details(), streamButton: true });
    const run = page.root.querySelector('.fu-touch-run');
    run.dispatchEvent(makeEvent('pointerdown', { pointerType: 'touch', pointerId: 4, button: 0 }));
    expect(sent.at(-1)).toEqual(['sprint', true]);
    page.win.advance(HOLD * 4);
    page.win.dispatchEvent(makeEvent('pointerup', { pointerType: 'touch', pointerId: 4 }));
    expect(sent.at(-1)).toEqual(['sprint', false]);
    expect(ui.tips.shown).toBe(null);
    // The tooltips hold no listener at all: the same counts as when they are turned on and off again.
    const off = counts(page);
    ui.tips.set(true);
    const on = counts(page);
    expect(on.every((n, i) => n >= off[i])).toBe(true);
    expect(on.reduce((a, b) => a + b, 0)).toBeGreaterThan(off.reduce((a, b) => a + b, 0));
    ui.tips.set(false);
    expect(counts(page)).toEqual(off);
    // And exactly as many as an interface built with no tooltip code running at all would
    // have on the window: the ones the interface itself and the touch surface registered.
    const never = interfaceOn(journey(), details(), { hints: 'off' });
    expect(counts(never.page)).toEqual(off);
  }
  // The marks of a keyword and of a figure exist only on a card, and the rules that let a mark
  // or a disabled button be pointed at apply only while Hints are on.
  const css = readFileSync(join(root, 'src/ui/tooltips.css'), 'utf8');
  for (const rule of css.match(/[^{}]*\[data-tip\][^{]*\{|[^{}]*:disabled[^{]*\{/g))
    expect(rule.includes('.pk-hints') || rule.includes('.pk-tips'), rule.trim()).toBe(true);
  for (const file of ['src/interface.css', 'src/ui/classic.css', 'src/ui/cartridge.css', 'src/ui/team.css'])
    expect(readFileSync(join(root, file), 'utf8')).not.toMatch(/pk-kw\b|pk-fig\b|pk-tipped/);
});

test('the Hints row in Options: its words, where it is, and that it takes effect at once both ways', () => {
  const { page, ui, state } = interfaceOn(journey(), details(), { hints: null });
  ui.panel('settings', state);
  // The last setting, with its line under it: the row cannot explain itself while it is off.
  const legends = page.root.querySelectorAll('.pk-option legend').map((l) => l.textContent);
  expect(legends.at(-1)).toBe(copy('tips.hintsLabel'));
  const choice = (value) => shown(page).find((n) => n.matches(`[data-fu=hints][data-val=${value}]`));
  expect([choice('on').textContent, choice('off').textContent]).toEqual([copy('tips.hintsOn'), copy('tips.hintsOff')]);
  expect(choice('off').getAttribute('aria-pressed')).toBe('true');
  expect(page.root.querySelector('.pk-body').textContent).toContain(copy('tips.hintsNote'));
  expect(copy('tips.hintsNote')).not.toMatch(/—/);
  // On: at once. The row under the pointer has its stack, the cursor row after a rest.
  pointer('pointerover', choice('on'));
  expect(ui.tips.shown).toBe(null);
  tap(page, '[data-fu=hints][data-val=on]');
  expect(ui.tips.enabled).toBe(true);
  expect(choice('on').getAttribute('aria-pressed')).toBe('true');
  expect(page.root.contains(ui.tips.layer)).toBe(true);
  pointer('pointerover', choice('off'));
  expect(ui.tips.shown.by).toBe('mouse');
  expect(ui.tips.shown.titles[0]).toBe(copy('tips.hintsLabel'));
  page.key('ArrowLeft');
  page.win.advance(REST + 1);
  expect(ui.tips.shown.by).toBe('keys');
  // Off: at once, and the stack that is up closes with it.
  const anchor = ui.tips.shown.anchor;
  tap(page, '[data-fu=hints][data-val=off]');
  expect(ui.tips.enabled).toBe(false);
  expect(ui.tips.shown).toBe(null);
  expect(page.root.querySelector('.pk-tips')).toBe(null);
  expect(page.doc.getElementById(DESCRIPTION_ID)).toBe(null);
  expect(anchor.hasAttribute('aria-describedby')).toBe(false);
  expect(page.root.querySelectorAll('.pk-tipped').length).toBe(0);
  expect(page.root.querySelectorAll('[aria-describedby]').some((n) => n.getAttribute('aria-describedby').includes(DESCRIPTION_ID))).toBe(false);
  pointer('pointerover', choice('on'));
  page.key('ArrowRight');
  page.win.advance(REST * 3);
  expect(ui.tips.shown).toBe(null);
  expect(page.win.pendingTimers).toBe(0);
  // The choice is kept by the device: the next visit starts as it was left.
  expect(page.storage[HINTS_KEY]).toBe('off');
  tap(page, '[data-fu=hints][data-val=on]');
  expect(page.storage[HINTS_KEY]).toBe('on');
  const again = createUI(makePage({ storage: { ...page.storage } }).root, () => {});
  expect(again.tips.enabled).toBe(true);
});

test('a scene or a slate closes the stack that is up and leaves nothing of it in the page', () => {
  const { page, ui } = interfaceOn();
  const says = page.doc.getElementById(DESCRIPTION_ID);
  const nothingLeft = (what) => {
    expect(ui.tips.shown, what).toBe(null);
    expect(ui.tips.layer.hidden, what).toBe(true);
    expect(ui.tips.layer.children.length, what).toBe(0);
    expect(says.textContent, what).toBe('');
    expect(page.root.querySelectorAll('.pk-tipped').length, what).toBe(0);
    expect(
      page.root.querySelectorAll('[aria-describedby]').some((n) => n.getAttribute('aria-describedby').split(' ').includes(DESCRIPTION_ID)),
      what,
    ).toBe(false);
  };
  const stackUp = () => {
    page.key('Enter'); // the Start menu
    page.key('ArrowDown');
    page.win.advance(REST + 1);
    expect(ui.tips.shown.by).toBe('keys');
    expect(says.textContent).not.toBe('');
  };
  // A scene (an evolution, Oak at the grass) takes the text window.
  stackUp();
  const scene = { key: 'one', name: 'Caterpie', text: 'No. 010', ready: false };
  ui.scene(scene);
  nothingLeft('a scene');
  // Nothing comes up behind it afterwards either: no rest of the cursor is still waiting.
  page.win.advance(REST * 3);
  nothingLeft('a scene, later');
  ui.scene(null);
  // A cursor that has only just come to rest on a row has its description, and loses it.
  page.key('Enter');
  page.key('ArrowDown');
  expect(says.textContent).not.toBe('');
  ui.scene(scene);
  page.win.advance(REST * 3);
  nothingLeft('a scene before the stack came up');
  ui.scene(null);
  // A slate (the battle entrance) lies over the whole interface.
  stackUp();
  const slate = page.doc.createElement('div');
  ui.curtain(slate);
  nothingLeft('a slate');
  page.win.advance(REST * 3);
  nothingLeft('a slate, later');
  ui.curtain(null);
});
