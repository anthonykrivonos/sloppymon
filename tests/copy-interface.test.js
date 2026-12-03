// The interface and the system messages read their English from the ui and system catalogs
// (list D of docs/copy-split.md). These tests cover the conversions most likely to go wrong:
// the static page, the 151 Sloppydex entries, plural forms, values put into a sentence, sentences
// that were glued from fragments, text that lived in CSS, and names nested in a sentence.
import { afterEach, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { overrideCopy } from '../src/locales/messages.js';
import { catalogs } from '../src/locales/catalogs.js';
import { SPECIES_KEYS, term } from '../src/locales/names/index.js';
import { copy as uiCopy } from '../src/locales/ui/index.js';
import { copy as systemCopy } from '../src/locales/system/index.js';
import { renderShell, shellCopy } from '../src/page-shell.js';
import { register, recordFor } from '../src/ui/register.js';
import { dayCarePage } from '../src/ui/daycare.js';
import { controlHints } from '../src/ui/control-hints.js';
import { pageBody, pages, legendRows } from '../src/ui/pages.js';
import { bagPage, dexPage, keyItems, partyPage, trainerPage } from '../src/ui/roster.js';
import { hallPage } from '../src/ui/hall-record.js';
import { notebookPage } from '../src/ui/trail-notebook.js';
import { createAtlasArt } from '../src/ui/atlas.js';
import { credits, speciesName } from '../src/ui/marks.js';
import { pikaNote, studyList, fieldBook } from '../src/fieldbook.js';
import { createUI } from '../src/interface.js';
import { createGame, createMonster } from '../src/core/game.js';
import { SPECIES } from '../src/core/content.js';
import { towns, routes, atlas } from '../src/atlas.js';
import { makePage } from './fixtures/mini-dom.js';
import { holdsOldName } from '../tools/scan-old-name.js';

import * as N from '../src/locales/names/index.js';
import { composites } from './composites.js';
const root = join(import.meta.dir, '..');
// The franchise words as the names catalog has them today, so that these tests assert the
// sentences around them and keep passing when those words are renamed in the catalog.
const MON = term('sloppymon'),
  MON_CAPS = term('monCaps'),
  DEX = term('dex'),
  DEX_CAPS = term('dexCaps'),
  MART = term('mart');
const read = (file) => readFileSync(join(root, file), 'utf8');
let undo = [];
afterEach(() => {
  for (const f of undo.splice(0).reverse()) f();
});
// A test that renames names itself also states the composite names (tests/composites.js).
const rename = (changes) => undo.push(overrideCopy({ ...composites, ...changes }));

test('the static page holds tokens, and the build fills them with the same five sentences', () => {
  const source = read('index.html'),
    facts = { megabytes: 4.2 }; // what only the build knows: the size of app.js
  // No English is left in the file: every word a player or a screen reader meets is a token.
  // The loading screen is one more token, for markup (tests/boot-screen.test.js).
  expect(source.match(/__COPY_[A-Z_]+__/g).sort()).toEqual([
    '__COPY_BOOT_SCENE__',
    '__COPY_DESCRIPTION__',
    '__COPY_FAILED_WHY__',
    '__COPY_FAILED__',
    '__COPY_LANDSCAPE__',
    '__COPY_LOADING__',
    '__COPY_NOSCRIPT__',
    '__COPY_RELOAD__',
    '__COPY_TITLE__',
  ]);
  // The shell types no name and no sentence: whatever the catalog says today is not in it.
  for (const name of [N.term('sloppymon'), N.term('kanto'), N.speciesName('Pikachu'), N.placeName('Pallet')]) expect(source).not.toContain(name);
  expect(source).not.toMatch(/adventure|Loading/);
  const page = renderShell(source, facts);
  expect(page).not.toMatch(/__COPY_/);
  // The title says what the game is, for a search result (docs/SEO.md); the brand alone names the site.
  expect(page).toContain(`<title>${N.term('sloppymon')}: Free 3D Monster-Catching Parody Game in Your Browser</title>`);
  expect(page).toContain(`<meta property="og:site_name" content="${N.term('sloppymon')}" />`);
  expect(page).toContain(
    `content="Walk from ${N.placeName('Pallet Town')} to the ${N.placeName('Indigo Plateau')} with ${N.speciesName('Pikachu')} in this unofficial, handcrafted 3D ${N.term('kanto')} adventure."`,
  );
  expect(page).toContain(`<canvas id="world" tabindex="0" aria-label="3D ${N.term('kanto')} landscape"></canvas>`);
  expect(page).toContain(`<h1>Loading ${N.term('sloppymon')}<span>…</span></h1>`);
  expect(page).toContain('<noscript>This adventure needs JavaScript and WebGL 2.</noscript>');
  // What the page says when the game's file never arrives: the game's own words for a failed start.
  expect(page).toContain(`<script data-failed="${N.term('sloppymon')} could not start" data-why="A game resource did not load. Reload the page to try again." data-reload="Reload adventure">`);
  // A token nobody fills, or a sentence with no place in the page, stops the build.
  expect(() => renderShell(source.replace('__COPY_TITLE__', 'x'), facts)).toThrow('index.html has no __COPY_TITLE__');
  expect(() => renderShell(source.replace('__COPY_BOOT_SCENE__', 'x'), facts)).toThrow('index.html has no __COPY_BOOT_SCENE__');
  expect(() => renderShell(source + '__COPY_EXTRA__', facts)).toThrow('no copy for __COPY_EXTRA__');
  expect(() => renderShell(source)).toThrow('size of app.js');
  // The page follows a rename, and text is escaped for HTML.
  rename({ 'names:terms.sloppymon': 'Mud & Mon', 'names:species.pikachu': 'Sparky', 'names:terms.kanto': 'Johto' });
  const renamed = renderShell(source, facts);
  expect(renamed).toContain('<title>Mud &amp; Mon: Free 3D Monster-Catching Parody Game in Your Browser</title>');
  expect(renamed).toContain('<meta property="og:site_name" content="Mud &amp; Mon" />');
  expect(renamed).toContain('<h1>Loading Mud &amp; Mon<span>…</span></h1>');
  expect(renamed).toContain('with Sparky in this unofficial, handcrafted 3D Johto adventure.');
  expect(shellCopy().__COPY_LANDSCAPE__).toBe('3D Johto landscape');
  // The build writes the filled page; the single-file edition refuses one that is not filled.
  expect(read('tools/build.js')).toContain('renderShell(');
  expect(read('tools/standalone.js')).toContain('__COPY_');
});

test('each of the 151 Sloppydex entries and categories is a message of its own, read when shown', () => {
  expect(register).toHaveLength(151);
  for (const [i, entry] of register.entries()) {
    const key = SPECIES_KEYS[entry.name].replace('species.', '');
    expect(entry.id).toBe(i + 1);
    expect(Object.hasOwn(SPECIES, entry.name), entry.name).toBe(true); // name is still the ID
    expect(entry.category, entry.name).toBe(catalogs.ui[key].category);
    expect(entry.description, entry.name).toBe(uiCopy(`${key}.entry`));
    expect(entry.category.length).toBeGreaterThan(2);
    expect(entry.description).toMatch(/[.!?]$/);
  }
  expect(recordFor('Bulbasaur')).toMatchObject({
    id: 1,
    name: 'Bulbasaur',
    category: 'Seed',
    kg: 6.9,
    description: 'Even in a deep sleep, its seed leans toward the nearest patch of sun.',
  });
  expect(recordFor("Farfetch'd").category).toBe('Wild Duck');
  expect(recordFor('Mr. Mime').description).toBe(
    'You can see where its invisible wall stands by watching the movement of its palms.',
  );
  expect(recordFor('Mew').description).toBe(
    'A long, thin tail betrays its presence just before the little body slips from sight.',
  );
  // A name inside an entry is a reference, so it follows a rename; so does an edited entry.
  expect(catalogs.ui.growlithe.entry).toContain('$t(names:terms.trainer)');
  expect(recordFor('Growlithe').description).toBe(
    `It sniffs each footprint in turn before hurrying to catch up with its ${N.term('trainer')}.`,
  );
  rename({ 'names:terms.trainer': 'Keeper', 'ui:pikachu.category': 'Spark Mouse', 'names:species.pikachu': 'Sparky' });
  expect(recordFor('Growlithe').description).toContain('catch up with its Keeper.');
  const state = { ...createGame(), dex: { seen: ['Pikachu'], caught: ['Pikachu'] } };
  const entry = dexPage(state, { dex: 'Pikachu', section: 'entry' });
  expect(entry).toContain(`<strong class="pk-category">Spark Mouse ${MON}</strong>`);
  expect(entry).toContain('<h3>Sparky</h3>');
  expect(entry).toContain('data-model="Pikachu"');
  expect(recordFor('Pikachu').name).toBe('Pikachu');
});

test('the Day Care counts levels in the singular and the plural, as whole sentences', () => {
  const stay = (level, start) => {
    const g = createGame();
    g.dayCare = { mon: createMonster('Mankey', level), startLevel: start };
    return dayCarePage(g, {});
  };
  expect(stay(10, 10)).toContain('<p class="pk-footnote">Arrived at Lv. 10. No levels gained yet.</p>');
  expect(stay(11, 10)).toContain('<p class="pk-footnote">Arrived at Lv. 10. Gained 1 level.</p>');
  expect(stay(13, 10)).toContain('<p class="pk-footnote">Arrived at Lv. 10. Gained 3 levels.</p>');
  expect(stay(13, 10)).toContain(`<b>${N.speciesName('Mankey')}</b> · Lv. 13 `);
  expect(stay(13, 10)).toMatch(new RegExp(`PAY ${N.term('currency').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\d,]+ AND COLLECT`));
  const g = createGame();
  expect(dayCarePage(g, {})).toContain(`<p class="pk-question">I can raise one ${MON}. Who will stay?</p>`);
  expect(dayCarePage(g, {})).toContain(`Pay at pickup: ${N.term('currency')}100 plus ${N.term('currency')}100 per level gained. Never more than ${N.term('currency')}500.`);
  expect(dayCarePage(g, { section: 'care-confirm', careSlot: 0 })).toContain(
    `Leave <b>${N.speciesName('Pikachu')}</b> (Lv. 5) with the keeper?`,
  );
  expect(dayCarePage(g, { section: 'care-confirm', careSlot: 0 })).toContain(`<span>LEAVE THIS ${MON.toUpperCase()}</span>`);
  // The currency sign is a term, like any other name.
  expect(credits(1234567)).toBe(`${N.term('currency')}1,234,567`);
  rename({ 'names:terms.currency': '¥' });
  expect(credits(50)).toBe('¥50');
});

test('menu titles, options and key items say what they said, and follow the names catalog', () => {
  expect(Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, v[2]]))).toEqual({
    party: 'Traveling party',
    guide: DEX,
    bag: 'Bag',
    card: N.term('trainerCard'),
    hall: N.term('hallOfFame'),
    map: N.itemName('Town Map'),
    box: N.term('storageSystem'),
    shop: MART,
    daycare: `${N.placeName('Route 5')} ${N.term('dayCare')}`,
    settings: 'Options',
    credits: 'Credits',
    notices: 'Full notices',
    save: 'Save',
    notes: 'Adventure notes',
    notebook: 'Wildlife notebook',
  });
  const g = createGame();
  const options = pageBody('settings', g, {}, {});
  // The music is the game's own: Options has no block for choosing another source.
  expect(options).not.toMatch(/music source|cue pack|stand-in|local cues/i);
  expect(options).not.toMatch(/animation|reduced|motion|skip|Event scenes|Enhanced|Standard/i);
  const save = pageBody('save', g, { place: 'Pallet Town', playTime: 3725 }, {});
  expect(save).toContain('<p class="pk-question">Would you like to save your game?</p>');
  expect(save).toContain(`<div><dt>${DEX_CAPS}</dt><dd>1 owned</dd></div>`);
  expect(save).toContain(`<div><dt>LOCATION</dt><dd>${N.placeName('Pallet Town')}</dd></div>`);
  const shop = pageBody('shop', { ...g, money: 5000 }, {}, { section: 'qty', qty: 3 });
  expect(shop).toContain('>BUY ×3</button>');
  expect(shop).toContain(`<small>For catching wild ${MON}.</small>`);
  expect(pageBody('credits', g, {}, {})).toContain(
    `<p>${MON} names, designs and trademarks belong to their respective owners. This project is not endorsed by the rights holders.</p>`,
  );
  const keys = () => Object.fromEntries(keyItems({ flags: { parcel: true, flute: true, liftKey: true } }, { field: { ssTicket: true } }).map((r) => [r[0], r[2]]));
  expect(keys()).toEqual({
    map: `A map of ${N.term('kanto')}. Choose a town you have visited to travel there.`,
    parcel: `The clerk in ${N.placeName('Viridian City')} asked you to deliver this to ${N.personName('Professor Oak')}.`,
    flute: `A clear, high note can wake the ${N.speciesName('Snorlax')} on the road. Use it beside ${N.speciesName('Snorlax')}.`,
    ticket: `A ticket to board the ${N.placeName('S.S. Anne')} in ${N.placeName('Vermilion')}.`,
    'lift-key': `Operates the lift under the ${N.placeName('Game Corner')}.`,
  });
  expect(partyPage(g, {})).toContain(`title="${N.speciesName('Pikachu')}, level 5, `);
  rename({ 'names:species.snorlax': 'Dozer', 'names:people.oak': 'Elm', 'names:places.viridian': 'Verdant', 'names:terms.sloppymon': 'Critter', 'names:terms.professor': 'Professor' });
  expect(keys().flute).toBe('A clear, high note can wake the Dozer on the road. Use it beside Dozer.');
  expect(keys().parcel).toBe('The clerk in Verdant City asked you to deliver this to Professor Elm.');
  expect(partyPage({ ...g, party: [] }, {})).toContain('No Critter are traveling with you yet.');
});

test('control hints for a keyboard and for a touch screen', () => {
  const keys = controlHints(false),
    touch = controlHints(true);
  expect([keys.interact, keys.run, keys.start]).toEqual(['E', 'Shift', 'ENTER']);
  expect([touch.interact, touch.run, touch.start]).toEqual(['A', 'B', 'TAP']);
  expect(keys.landscape).toBe(
    `3D ${N.term('kanto')} landscape. Use WASD or arrow keys to move, drag to look, E to interact, and hold Shift to run.`,
  );
  expect(touch.landscape).toBe(
    `3D ${N.term('kanto')} landscape. Drag the left pad to move, tap A to interact, hold B to run, and drag the scenery to look.`,
  );
  expect(keys.legend).toEqual([
    ['Move / choose', 'WASD / arrows'],
    ['Interact', 'E'],
    ['Confirm', 'Enter / Z / Space'],
    ['Back', 'Esc / X / Backspace'],
    ['Start menu', 'Enter / Esc'],
    ['Run', 'Hold Shift'],
    ['Camera', 'Drag / scroll'],
    [`${N.itemName('Town Map')} / Party`, 'M / T'],
    ['Piss', 'Hold P'],
    ['Photo mode', 'V / F'],
  ]);
  expect(touch.legend).toContainEqual(['Piss', 'Hold P. Turn the button on in Options']);
  expect(touch.legend.at(-1)).toEqual([N.itemName('Town Map'), `MENU → Bag → Key items → ${N.itemName('Town Map')} → Use`]);
  expect(touch.legend.at(-2)).toEqual(['Party', `MENU → ${MON}`]);
  expect(legendRows(true)).toContain('<div><dt>Dialogue</dt><dd>Tap ▼ to continue</dd></div>');
});

test('the title screen, the Start menu and the text window, in the real interface', () => {
  const p = makePage();
  undo.push(p.install());
  const sent = [];
  const ui = createUI(p.root, (a, v) => sent.push([a, v]), { towns, routes, bounds: atlas.bounds });
  const rows = (s) => p.root.querySelectorAll(s).map((n) => n.textContent.trim());
  ui.title(true, true);
  expect(rows('.pk-title-choices button')).toEqual(['CONTINUE', 'NEW GAME', 'OPTIONS', 'OPENING MOVIE']);
  expect(p.root.querySelector('.pk-title').getAttribute('aria-label')).toBe(`${N.term('sloppymon')} title screen`);
  expect(p.root.querySelector('.pk-edition').textContent.trim()).toBe(`Special ${N.speciesName('Pikachu')} Edition`);
  expect(p.root.querySelector('.pk-brand img').getAttribute('alt')).toBe(N.term('sloppymon'));
  expect(p.root.querySelector('.pk-start-hint').textContent).toBe('ENTER TO CHOOSE');
  // Replacing a saved journey is asked first.
  p.tap(p.root.querySelectorAll('.pk-title-choices button')[1]);
  expect(p.root.querySelector('#fu-sheet-name').textContent).toBe('New game');
  expect(p.root.querySelector('.pk-body .pk-question').textContent).toBe(
    'Start a new game? This will replace the saved adventure.',
  );
  expect(rows('.pk-body button')).toEqual(['NO', 'YES']);
  // The Start menu and its help line.
  const game = createGame();
  ui.play();
  ui.sync(game, {});
  p.key('Enter');
  expect(rows('.pk-start-list button')).toEqual([DEX_CAPS, MON_CAPS, 'BAG', N.personName('Red').toUpperCase(), 'SAVE', 'OPTIONS', 'EXIT']);
  expect(p.root.querySelector('.pk-start-tip').textContent).toBe(`Check the ${MON} you have seen and caught.`);
  p.key('Escape');
  // The touch captions used to be written in the style sheet; now the catalog supplies them.
  expect(p.root.querySelector('.pk-thumb-buttons [data-fu=interact]').getAttribute('data-caption')).toBe('INTERACT');
  expect(p.root.querySelector('.fu-touch-run').getAttribute('data-caption')).toBe('RUN');
  expect(read('src/ui/handheld-layout.css')).not.toMatch(/content:\s*'[A-Za-z]/);
  expect(read('src/specimen.css')).not.toMatch(/content:\s*'[A-Za-z]/);
  // The model viewer's heading was a second sentence written by the style sheet over a hidden
  // one. It is one element now, with the catalog's words (ui:specimen.heading).
  expect(read('src/specimen.css')).not.toMatch(/content:\s*attr\(/);
  expect(read('src/specimen.js')).toContain("d.querySelector('header h3').textContent = copy('specimen.heading');");
  // Speech: the button says what it will do; a speaker with no name is a SloppyMon.
  ui.dialogue('', 'A short line.');
  expect(p.root.querySelector('#pk-speaker').textContent).toBe(MON);
  expect(p.root.querySelector('.pk-more').getAttribute('title')).toBe('Finish dialogue');
  ui.close();
  // No control anywhere offers to skip, and the removed options have not come back.
  ui.panel('settings', game);
  expect(rows('.pk-option legend')).toEqual(['Text speed', N.itemName('Exp. Share'), 'Sound', 'P button', 'Hints']);
  expect(p.root.innerHTML).not.toMatch(/skip|reduced motion|Battle animations|Event scenes/i);
  ui.panel(null, game);
  // The brand and a species renamed in the catalog reach a newly made interface.
  rename({ 'names:terms.sloppymon': 'MudMon', 'names:species.pikachu': 'Sparky' });
  const q = makePage();
  undo.push(q.install());
  createUI(q.root, () => {}, {});
  expect(q.root.querySelector('.pk-title').getAttribute('aria-label')).toBe('MudMon title screen');
  expect(q.root.querySelector('.pk-brand').getAttribute('aria-label')).toBe('MudMon');
  expect(q.root.querySelector('.pk-brand img').getAttribute('alt')).toBe('MudMon');
  expect(q.root.querySelector('.pk-edition').textContent.trim()).toBe('Special Sparky Edition');
});

test('the Hall of Fame, the notebook, the map and the adventure notes keep their sentences', () => {
  expect(hallPage({ flags: {} }, {})).toBe(
    `<p class="pk-question">Only the ${N.term('champion')} and their team are inducted here.</p>`,
  );
  const hall = hallPage(
    { flags: { champion: true } },
    { field: { induction: { seconds: 3600, team: [{ species: 'Pikachu', level: 60 }] } } },
  );
  expect(hall).toContain(`<small>${N.placeName('Indigo Plateau').toUpperCase()} · ${N.term('kanto').toUpperCase()} ${N.term('league').toUpperCase()}</small><h3>${N.personName('Red')} · ${N.term('champion')}</h3>`);
  expect(hall).toContain(`<small>PARTNER 1 · No. 025</small><b>${N.speciesName('Pikachu')}</b><span>Level 60</span>`);
  expect(hall).toContain(`These are the partners who defeated ${N.personName('Champion Blue')}.`);
  const pagesOf = { Bold: { species: 'Rattata', place: 'Route 1' } };
  const book = notebookPage({ field: { survey: { pages: pagesOf } } });
  expect(book).toContain(`<span>${N.placeName('Pallet').toUpperCase()} FIELD STATION</span>`);
  expect(book).toContain(`<p>A ${N.speciesName('Rattata')} gave chase.</p>`);
  expect(book).toContain('<b>1 / 4 field notes</b>');
  expect(book).toContain(`<span>Bring all four observations back to ${N.personName('Oak')} in ${N.placeName('Pallet Town')}.</span>`);
  const map = createAtlasArt({ towns, routes, bounds: atlas.bounds })({}, { visited: ['pallet'] }, 'pallet');
  expect(map).toContain(`<header>${N.term('kanto').toUpperCase()} <span>${N.itemName('Town Map').toUpperCase()}</span></header>`);
  expect(map).toContain(`title="Travel to ${N.placeName('Pallet Town')}"`);
  expect(map).toContain(`title="${N.placeName('Viridian City')}, unvisited"`);
  const g = createGame();
  g.dex.caught = ['Articuno'];
  expect(studyList(g, fieldBook())[3][1]).toBe(
    `1 of 4 recorded. Follow the ${N.placeName('Power Plant')} spur, ${N.placeName('Seafoam')} crossing and ${N.placeName('Victory Road')}. A fourth seal opens to a ${N.term('champion')}.`,
  );
  expect(pikaNote(g, { bond: 0 }, 'Viridian Forest')).toBe(
    `${N.speciesName('Pikachu')} freezes. One ear follows the sound of wings overhead; the other stays pointed at you.`,
  );
  // A monster without a species is called Partner on the screen; its stand-in ID does not move.
  expect(speciesName({})).toBe('Partner');
  rename({ 'names:places.pallet': 'Maple', 'names:people.blue': 'Gary', 'ui:marks.partner': 'Friend' });
  expect(notebookPage({ field: { survey: { pages: pagesOf } } })).toContain('<span>MAPLE FIELD STATION</span>');
  expect(hallPage({ flags: { champion: true } }, { field: { induction: { seconds: 1, team: [] } } })).toContain(
    `defeated ${N.term('champion')} Gary.`,
  );
  expect(speciesName({})).toBe('Friend');
});

test('save, recovery and music-pack messages come from the system catalog', () => {
  expect(systemCopy('save.conflict')).toBe(
    'Another tab changed the saved journey. This tab did not overwrite it. Reload to continue the saved copy.',
  );
  expect(systemCopy('save.receiptNotSaved', { warning: systemCopy('save.failed') })).toBe(
    `I couldn’t save the receipt. No ${MON} or money changed hands. Your game could not be saved. Free space or allow local storage, then try again.`,
  );
  expect(systemCopy('recovery.couldNotStart')).toBe(`${N.term('sloppymon')} could not start`);
  expect(() => systemCopy('save.receiptNotSaved')).toThrow('Missing value {{warning}}');
});

test('no franchise word is typed out in the interface: each comes from the names catalog', () => {
  // The catalogs of this list, the static page and the style sheets type none of the franchise
  // words of the names catalog, in any case: outside a $t(names:…) reference there is none.
  // The old franchise word is nowhere in the repository at all: tests/no-old-name.test.js.
  const franchise = [N.term('sloppymon'), N.term('ball'), N.term('dex'), N.term('mart'), N.term('dollars'), N.itemName('Sloppy Flute'), N.itemName('Sloppy Doll')];
  const typedOut = (text) => franchise.filter((word) => text.toLowerCase().includes(word.toLowerCase()));
  for (const file of ['ui/copy.en.json', 'ui/dex.en.json', 'ui/boot.en.json', 'system/copy.en.json']) {
    const groups = JSON.parse(read(`src/locales/${file}`));
    for (const [group, entries] of Object.entries(groups))
      for (const [key, message] of Object.entries(entries)) {
        const typed = message.replace(/\$t\([^)]*\)/g, '').replace(/{{[^}]*}}/g, '');
        expect(typedOut(typed), `${file}:${group}.${key}`).toEqual([]);
        expect(holdsOldName(typed), `${file}:${group}.${key}`).toBe(false);
        // No em dash anywhere in copy.
        expect(message, `${file}:${group}.${key}`).not.toContain('—');
      }
  }
  for (const file of ['index.html', 'src/ui/handheld-layout.css', 'src/specimen.css', 'src/ui/cartridge.css', 'src/ui/classic.css', 'src/interface.css'])
    expect(holdsOldName(read(file).replace(/\/\*[\s\S]*?\*\//g, '')), file).toBe(false);
  // With every such word renamed in the names catalog alone, no screen of this list shows the
  // old word: menus, capitals, plurals, the bag, the card, the save page, the Start menu.
  rename({
    'names:terms.sloppymon': 'SloppyMon',
    'names:terms.monCaps': 'SLOPPYMON',
    'names:terms.monEtched': 'SLOPPYMON',
    'names:terms.ball': 'Sloppy Ball',
    'names:terms.ballCaps': 'SLOPPY BALL',
    'names:terms.dex': 'Sloppydex',
    'names:terms.dexCaps': 'SLOPPYDEX',
    'names:terms.mart': 'Sloppy Mart',
    'names:terms.dollars': 'Sloppy Dollars',
    'names:items.flute': 'Sloppy Flute',
    'names:items.doll': 'Sloppy Doll',
    'names:items.dollCaps': 'SLOPPY DOLL',
  });
  for (const area of ['ui', 'system'])
    for (const [group, entries] of Object.entries(catalogs[area]))
      for (const key of Object.keys(entries)) {
        const base = key.replace(/_(one|other)$/, '');
        const values = Object.fromEntries(
          [...entries[key].matchAll(/{{\s*([^},\s]+)/g)].map((m) => [m[1], m[1] === 'count' ? 2 : `‹${m[1]}›`]),
        );
        const text = area === 'ui' ? uiCopy(`${group}.${base}`, { count: 2, ...values }) : systemCopy(`${group}.${base}`, { count: 2, ...values });
        expect(holdsOldName(text), `${area}:${group}.${key}`).toBe(false);
      }
  const g = createGame();
  g.flags.flute = true;
  g.dayCare = { mon: createMonster('Mankey', 12), startLevel: 10 };
  const info = { place: 'Pallet Town', field: {} };
  const bag = bagPage(g, info, { pocket: 'balls' });
  expect(bag).toContain('>SLOPPY BALLS</button>');
  expect(bag).toContain('<strong>Sloppy Balls</strong>');
  expect(bag).toContain(`<b>${N.itemName('Sloppy Ball')}</b>`);
  expect(bag).toContain('Throw it at a wild SloppyMon in battle. A weakened SloppyMon is easier to catch.');
  expect(bagPage(g, info, { pocket: 'key', item: 'flute' })).toContain('<b>Sloppy Flute</b>');
  expect(trainerPage(g, info, {})).toContain('<dt>SLOPPYDEX</dt>');
  expect(pageBody('save', g, info, {})).toContain('<dt>SLOPPYDEX</dt>');
  expect(dexPage(g, {})).toContain(`aria-label="${N.term('kanto')} Sloppydex"`);
  expect(dayCarePage({ ...g, dayCare: null }, { section: 'care-confirm', careSlot: 0 })).toContain('LEAVE THIS SLOPPYMON');
  // The notices page is read from the catalog too.
  expect(pageBody('notices', g, info, {})).toContain(
    '<p>Unofficial, non-commercial parody. The characters, names and world it makes fun of belong to their respective owners.',
  );
  expect(pageBody('notices', g, info, {})).toContain('No endorsement by Nintendo, Game Freak or Creatures is implied.');
  expect(pageBody('notices', g, info, {})).toContain('<p>The MIT License</p><p>Copyright © 2010-2025 three.js authors</p>');
  const screens = [
    bag,
    bagPage(g, info, { pocket: 'key', item: 'flute' }),
    bagPage(g, info, { section: 'use' }),
    trainerPage(g, info, {}),
    dexPage(g, {}),
    dexPage(g, { dex: 'Pikachu', section: 'entry' }),
    partyPage(g, { section: 'actions' }),
    partyPage(g, { section: 'summary' }),
    dayCarePage(g, {}),
    notebookPage({ field: { survey: { pages: {} } } }),
    hallPage({ flags: {} }, {}),
    ...['party', 'save', 'settings', 'credits', 'notices', 'shop', 'box'].map((page) => pageBody(page, { ...g, money: 900 }, info, {})),
    JSON.stringify(studyList(g, fieldBook())),
    JSON.stringify(keyItems({ flags: { parcel: true, flute: true, liftKey: true } }, { field: { ssTicket: true, silphScope: true } })),
    JSON.stringify([controlHints(true), controlHints(false)]),
    renderShell(read('index.html'), { megabytes: 4.2 }),
  ];
  for (const [i, html] of screens.entries()) expect(holdsOldName(html), `screen ${i}`).toBe(false);
  // A newly made interface: title screen, Start menu and a sheet heading.
  const p = makePage();
  undo.push(p.install());
  const ui = createUI(p.root, () => {}, { towns, routes, bounds: atlas.bounds });
  ui.play();
  ui.sync(g, info);
  p.key('Enter');
  expect(p.root.querySelectorAll('.pk-start-list button').map((b) => b.textContent.trim()).slice(0, 2)).toEqual([
    'SLOPPYDEX',
    'SLOPPYMON',
  ]);
  expect(p.root.querySelector('.pk-start-tip').textContent).toBe('Check the SloppyMon you have seen and caught.');
  expect(holdsOldName(p.root.innerHTML)).toBe(false);
  p.key('Enter');
  expect(p.root.querySelector('#fu-sheet-name').textContent).toBe('Sloppydex');
  expect(holdsOldName(p.root.innerHTML)).toBe(false);
});
