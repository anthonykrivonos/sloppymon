// The interface and the system messages read their English from the ui and system catalogs
// (list D of docs/copy-split.md). These tests cover the conversions most likely to go wrong:
// the static page, the 151 Pokédex entries, plural forms, values put into a sentence, sentences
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
import { verifyManifest } from '../src/music/local-pack.js';
import { createUI } from '../src/interface.js';
import { createGame, createMonster } from '../src/core/game.js';
import { SPECIES } from '../src/core/content.js';
import { towns, routes, atlas } from '../src/atlas.js';
import { makePage } from './fixtures/mini-dom.js';
import { scanFranchise } from '../tools/scan-franchise-d.js';

const root = join(import.meta.dir, '..');
// The franchise words as the names catalog has them today, so that these tests assert the
// sentences around them and keep passing when those words are renamed in the catalog.
const MON = term('pokemon'),
  MON_CAPS = term('pokemonCaps'),
  DEX = term('pokedex'),
  DEX_CAPS = term('pokedexCaps'),
  MART = term('pokeMart');
const read = (file) => readFileSync(join(root, file), 'utf8');
let undo = [];
afterEach(() => {
  for (const f of undo.splice(0).reverse()) f();
});
const rename = (changes) => undo.push(overrideCopy(changes));

test('the static page holds tokens, and the build fills them with the same five sentences', () => {
  const source = read('index.html');
  // No English is left in the file: every word a player or a screen reader meets is a token.
  expect(source.match(/__COPY_[A-Z_]+__/g).sort()).toEqual([
    '__COPY_DESCRIPTION__',
    '__COPY_LANDSCAPE__',
    '__COPY_LOADING__',
    '__COPY_NOSCRIPT__',
    '__COPY_TITLE__',
  ]);
  expect(source).not.toMatch(/SloppyMon|Kanto|Pikachu|Pallet|adventure|Loading/);
  const page = renderShell(source);
  expect(page).not.toMatch(/__COPY_/);
  expect(page).toContain('<title>SloppyMon</title>');
  expect(page).toContain(
    'content="Walk from Pallet Town to the Indigo Plateau with Pikachu in this unofficial, handcrafted 3D Kanto adventure."',
  );
  expect(page).toContain('<canvas id="world" tabindex="0" aria-label="3D Kanto landscape"></canvas>');
  expect(page).toContain('<h1>Loading SloppyMon<span>…</span></h1>');
  expect(page).toContain('<noscript>This adventure needs JavaScript and WebGL 2.</noscript>');
  // A token nobody fills, or a sentence with no place in the page, stops the build.
  expect(() => renderShell(source.replace('__COPY_TITLE__', 'x'))).toThrow('index.html has no __COPY_TITLE__');
  expect(() => renderShell(source + '__COPY_EXTRA__')).toThrow('no copy for __COPY_EXTRA__');
  // The page follows a rename, and text is escaped for HTML.
  rename({ 'names:terms.sloppymon': 'Mud & Mon', 'names:species.pikachu': 'Sparky', 'names:terms.kanto': 'Johto' });
  const renamed = renderShell(source);
  expect(renamed).toContain('<title>Mud &amp; Mon</title>');
  expect(renamed).toContain('<h1>Loading Mud &amp; Mon<span>…</span></h1>');
  expect(renamed).toContain('with Sparky in this unofficial, handcrafted 3D Johto adventure.');
  expect(shellCopy().__COPY_LANDSCAPE__).toBe('3D Johto landscape');
  // The build writes the filled page; the single-file edition refuses one that is not filled.
  expect(read('tools/build.js')).toContain('renderShell(');
  expect(read('tools/standalone.js')).toContain('__COPY_');
});

test('each of the 151 Pokédex entries and categories is a message of its own, read when shown', () => {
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
    'It sniffs each footprint in turn before hurrying to catch up with its Trainer.',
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
  expect(stay(13, 10)).toContain('<b>Mankey</b> · Lv. 13 ');
  expect(stay(13, 10)).toMatch(/PAY ₽[\d,]+ AND COLLECT/);
  const g = createGame();
  expect(dayCarePage(g, {})).toContain(`<p class="pk-question">I can raise one ${MON}. Who will stay?</p>`);
  expect(dayCarePage(g, {})).toContain('Pay at pickup: ₽100 plus ₽100 per level gained. Never more than ₽500.');
  expect(dayCarePage(g, { section: 'care-confirm', careSlot: 0 })).toContain(
    'Leave <b>Pikachu</b> (Lv. 5) with the keeper?',
  );
  expect(dayCarePage(g, { section: 'care-confirm', careSlot: 0 })).toContain(`<span>LEAVE THIS ${MON.toUpperCase()}</span>`);
  // The currency sign is a term, like any other name.
  expect(credits(1234567)).toBe('₽1,234,567');
  rename({ 'names:terms.currency': '¥' });
  expect(credits(50)).toBe('¥50');
});

test('menu titles, options and key items say what they said, and follow the names catalog', () => {
  expect(Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, v[2]]))).toEqual({
    party: 'Traveling party',
    guide: DEX,
    bag: 'Bag',
    card: 'Trainer Card',
    hall: 'Hall of Fame',
    map: 'Town Map',
    box: `${MON} Storage System`,
    shop: MART,
    daycare: 'Route 5 Day Care',
    settings: 'Options',
    credits: 'Credits',
    notices: 'Full notices',
    save: 'Save',
    notes: 'Adventure notes',
    notebook: 'Wildlife notebook',
  });
  const g = createGame();
  const options = pageBody('settings', g, { packCount: 3 }, {});
  expect(options).toContain('<p>3 local cues; all others use the stand-in.</p>');
  expect(pageBody('settings', g, {}, {})).toContain('<p>Built-in synthesized stand-in; not cartridge audio.</p>');
  expect(options).not.toMatch(/animation|reduced|motion|skip|Event scenes|Enhanced|Standard/i);
  const save = pageBody('save', g, { place: 'Pallet Town', playTime: 3725 }, {});
  expect(save).toContain('<p class="pk-question">Would you like to save your game?</p>');
  expect(save).toContain(`<div><dt>${DEX_CAPS}</dt><dd>1 owned</dd></div>`);
  expect(save).toContain('<div><dt>LOCATION</dt><dd>Pallet Town</dd></div>');
  const shop = pageBody('shop', { ...g, money: 5000 }, {}, { section: 'qty', qty: 3 });
  expect(shop).toContain('>BUY ×3</button>');
  expect(shop).toContain(`<small>For catching wild ${MON}.</small>`);
  expect(pageBody('credits', g, {}, {})).toContain(
    `<p>${MON} names, designs and trademarks belong to their respective owners. This project is not endorsed by the rights holders.</p>`,
  );
  const keys = () => Object.fromEntries(keyItems({ flags: { parcel: true, flute: true, liftKey: true } }, { field: { ssTicket: true } }).map((r) => [r[0], r[2]]));
  expect(keys()).toEqual({
    map: 'A map of Kanto. Choose a town you have visited to travel there.',
    parcel: 'The clerk in Viridian City asked you to deliver this to Professor Oak.',
    flute: 'A clear, high note can wake the Snorlax on the road. Use it beside Snorlax.',
    ticket: 'A ticket to board the S.S. Anne in Vermilion.',
    'lift-key': 'Operates the lift under the Game Corner.',
  });
  expect(partyPage(g, {})).toContain('title="Pikachu, level 5, ');
  rename({ 'names:species.snorlax': 'Dozer', 'names:people.oak': 'Elm', 'names:places.viridian': 'Verdant', 'names:terms.pokemon': 'Critter' });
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
    '3D Kanto landscape. Use WASD or arrow keys to move, drag to look, E to interact, and hold Shift to run.',
  );
  expect(touch.landscape).toBe(
    '3D Kanto landscape. Drag the left pad to move, tap A to interact, hold B to run, and drag the scenery to look.',
  );
  expect(keys.legend).toEqual([
    ['Move / choose', 'WASD / arrows'],
    ['Interact', 'E'],
    ['Confirm', 'Enter / Z / Space'],
    ['Back', 'Esc / X / Backspace'],
    ['Start menu', 'Enter / Esc'],
    ['Run', 'Hold Shift'],
    ['Camera', 'Drag / scroll'],
    ['Town Map / Party', 'M / P'],
    ['Photo mode', 'V / F'],
  ]);
  expect(touch.legend.at(-1)).toEqual(['Town Map', 'MENU → Bag → Key items → Town Map → Use']);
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
  expect(p.root.querySelector('.pk-title').getAttribute('aria-label')).toBe('SloppyMon title screen');
  expect(p.root.querySelector('.pk-edition').textContent.trim()).toBe('Special Pikachu Edition');
  expect(p.root.querySelector('.pk-brand img').getAttribute('alt')).toBe('SloppyMon');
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
  expect(rows('.pk-start-list button')).toEqual([DEX_CAPS, MON_CAPS, 'BAG', 'RED', 'SAVE', 'OPTIONS', 'EXIT']);
  expect(p.root.querySelector('.pk-start-tip').textContent).toBe(`Check the ${MON} you have seen and caught.`);
  p.key('Escape');
  // The touch captions used to be written in the style sheet; now the catalog supplies them.
  expect(p.root.querySelector('.pk-thumb-buttons [data-fu=interact]').getAttribute('data-caption')).toBe('INTERACT');
  expect(p.root.querySelector('.fu-touch-run').getAttribute('data-caption')).toBe('RUN');
  expect(read('src/ui/handheld-layout.css')).not.toMatch(/content:\s*'[A-Za-z]/);
  expect(read('src/specimen.css')).not.toMatch(/content:\s*'[A-Za-z]/);
  expect(read('src/specimen.css')).toContain('content: attr(data-heading);');
  expect(uiCopy('specimen.cardHeading')).toBe(`${MON}  /  Model view`);
  // Speech: the button says what it will do; a speaker with no name is a Pokémon.
  ui.dialogue('', 'A short line.');
  expect(p.root.querySelector('#pk-speaker').textContent).toBe(MON);
  expect(p.root.querySelector('.pk-more').getAttribute('title')).toBe('Finish dialogue');
  ui.close();
  // No control anywhere offers to skip, and the removed options have not come back.
  ui.panel('settings', game);
  expect(rows('.pk-option legend')).toEqual(['Text speed', 'Exp. Share', 'Sound', 'Music source']);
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
    '<p class="pk-question">Only the Champion and their team are inducted here.</p>',
  );
  const hall = hallPage(
    { flags: { champion: true } },
    { field: { induction: { seconds: 3600, team: [{ species: 'Pikachu', level: 60 }] } } },
  );
  expect(hall).toContain('<small>INDIGO PLATEAU · KANTO LEAGUE</small><h3>Red · Champion</h3>');
  expect(hall).toContain('<small>PARTNER 1 · No. 025</small><b>Pikachu</b><span>Level 60</span>');
  expect(hall).toContain('These are the partners who defeated Champion Blue.');
  const pagesOf = { Bold: { species: 'Rattata', place: 'Route 1' } };
  const book = notebookPage({ field: { survey: { pages: pagesOf } } });
  expect(book).toContain('<span>PALLET FIELD STATION</span>');
  expect(book).toContain('<p>A Rattata gave chase.</p>');
  expect(book).toContain('<b>1 / 4 field notes</b>');
  expect(book).toContain('<span>Bring all four observations back to Oak in Pallet Town.</span>');
  const map = createAtlasArt({ towns, routes, bounds: atlas.bounds })({}, { visited: ['pallet'] }, 'pallet');
  expect(map).toContain('<header>KANTO <span>TOWN MAP</span></header>');
  expect(map).toContain('title="Travel to Pallet Town"');
  expect(map).toContain('title="Viridian City, unvisited"');
  const g = createGame();
  g.dex.caught = ['Articuno'];
  expect(studyList(g, fieldBook())[3][1]).toBe(
    '1 of 4 recorded. Follow the Power Plant spur, Seafoam crossing and Victory Road. A fourth seal opens to a Champion.',
  );
  expect(pikaNote(g, { bond: 0 }, 'Viridian Forest')).toBe(
    'Pikachu freezes. One ear follows the sound of wings overhead; the other stays pointed at you.',
  );
  // A monster without a species is called Partner on the screen; its stand-in ID does not move.
  expect(speciesName({})).toBe('Partner');
  rename({ 'names:places.pallet': 'Maple', 'names:people.blue': 'Gary', 'ui:marks.partner': 'Friend' });
  expect(notebookPage({ field: { survey: { pages: pagesOf } } })).toContain('<span>MAPLE FIELD STATION</span>');
  expect(hallPage({ flags: { champion: true } }, { field: { induction: { seconds: 1, team: [] } } })).toContain(
    'defeated Champion Gary.',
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
  expect(systemCopy('recovery.couldNotStart')).toBe('SloppyMon could not start');
  expect(systemCopy('music.notLoaded', { reason: systemCopy('music.invalidPack') })).toBe('Not loaded: invalid pack');
  // What the player reads after choosing a bad pack is the reason the loader gives.
  expect(() => verifyManifest({})).toThrow('Expected a version 1 cue manifest with a cues array.');
  expect(() => verifyManifest({ version: 1, cues: [] })).toThrow('Invalid cue count.');
  expect(() => verifyManifest({ version: 1, cues: [{ id: 'NOT_A_CUE', file: 'a.wav' }] })).toThrow(
    'Unknown or duplicate cue ID: NOT_A_CUE',
  );
  expect(() => systemCopy('save.receiptNotSaved')).toThrow('Missing value {{warning}}');
});

test('no franchise word is typed out in the interface: each comes from the names catalog', () => {
  // The catalogs of this list, the static page and the style sheets hold no literal "Poké…",
  // "Pokédex" or "Pokémon" in any case: outside a $t(names:…) reference there is none.
  // tools/scan-franchise-d.js reads every string literal of this list's source files, its style
  // sheets, index.html and its catalog values: nothing but internal IDs holds the word.
  const scan = scanFranchise();
  expect(scan.shown).toEqual([]);
  expect(scan.ids.length).toBeGreaterThan(20);
  expect(scan.ids.every((row) => row.why)).toBe(true);
  for (const file of ['ui/copy.en.json', 'ui/pokedex.en.json', 'system/copy.en.json']) {
    const groups = JSON.parse(read(`src/locales/${file}`));
    for (const [group, entries] of Object.entries(groups))
      for (const [key, message] of Object.entries(entries)) {
        const typed = message.replace(/\$t\([^)]*\)/g, '').replace(/{{[^}]*}}/g, '');
        expect(typed, `${file}:${group}.${key}`).not.toMatch(/Pok[ée]|POK[ée]|POKE|Sloppy|SLOPPY/);
        // The one dash is the heading of the notices, as public/NOTICE.txt has it.
        if (`${group}.${key}` !== 'notices.heading') expect(message, `${file}:${group}.${key}`).not.toContain('—');
      }
  }
  for (const file of ['index.html', 'src/ui/handheld-layout.css', 'src/specimen.css', 'src/ui/cartridge.css', 'src/ui/classic.css', 'src/interface.css'])
    expect(read(file).replace(/\/\*[\s\S]*?\*\//g, ''), file).not.toMatch(/Pok[ée]|POK[ée]|POKE/);
  // With every such word renamed in the names catalog alone, no screen of this list shows the
  // old word: menus, capitals, plurals, the bag, the card, the save page, the Start menu.
  rename({
    'names:terms.pokemon': 'SloppyMon',
    'names:terms.pokemonCaps': 'SLOPPYMON',
    'names:terms.pokemonEtched': 'SLOPPYMON',
    'names:terms.pokeBall': 'Sloppy Ball',
    'names:terms.pokeBallCaps': 'SLOPPY BALL',
    'names:terms.pokedex': 'Sloppydex',
    'names:terms.pokedexCaps': 'SLOPPYDEX',
    'names:terms.pokeMart': 'Sloppy Mart',
    'names:terms.pokeDollars': 'Sloppy Dollars',
    'names:items.pokeFlute': 'Sloppy Flute',
    'names:items.pokeDoll': 'Sloppy Doll',
    'names:items.pokeDollCaps': 'SLOPPY DOLL',
  });
  const old = /Pok[ée]|POK[ÉEée]/;
  for (const area of ['ui', 'system'])
    for (const [group, entries] of Object.entries(catalogs[area]))
      for (const key of Object.keys(entries)) {
        const base = key.replace(/_(one|other)$/, '');
        const values = Object.fromEntries(
          [...entries[key].matchAll(/{{\s*([^},\s]+)/g)].map((m) => [m[1], m[1] === 'count' ? 2 : `‹${m[1]}›`]),
        );
        const text = area === 'ui' ? uiCopy(`${group}.${base}`, { count: 2, ...values }) : systemCopy(`${group}.${base}`, { count: 2, ...values });
        expect(text, `${area}:${group}.${key}`).not.toMatch(old);
      }
  const g = createGame();
  g.flags.flute = true;
  g.dayCare = { mon: createMonster('Mankey', 12), startLevel: 10 };
  const info = { place: 'Pallet Town', field: {} };
  const bag = bagPage(g, info, { pocket: 'balls' });
  expect(bag).toContain('>SLOPPY BALLS</button>');
  expect(bag).toContain('<strong>Sloppy Balls</strong>');
  expect(bag).toContain('<b>Sloppy Ball</b>');
  expect(bag).toContain('Throw it at a wild SloppyMon in battle. A weakened SloppyMon is easier to catch.');
  expect(bagPage(g, info, { pocket: 'key', item: 'flute' })).toContain('<b>Sloppy Flute</b>');
  expect(trainerPage(g, info, {})).toContain('<dt>SLOPPYDEX</dt>');
  expect(pageBody('save', g, info, {})).toContain('<dt>SLOPPYDEX</dt>');
  expect(dexPage(g, {})).toContain('aria-label="Kanto Sloppydex"');
  expect(dayCarePage({ ...g, dayCare: null }, { section: 'care-confirm', careSlot: 0 })).toContain('LEAVE THIS SLOPPYMON');
  // The notices page is read from the catalog too, the name of the rights holder included.
  expect(pageBody('notices', g, info, {})).toContain(
    '<p>Unofficial, non-commercial fan project. SloppyMon character designs, names, Kanto and SloppyMon trademarks belong to their respective owners.',
  );
  expect(pageBody('notices', g, info, {})).toContain('or The SloppyMon Company is implied.');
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
    renderShell(read('index.html')),
  ];
  for (const [i, html] of screens.entries()) expect(html, `screen ${i}`).not.toMatch(old);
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
  expect(p.root.innerHTML).not.toMatch(old);
  p.key('Enter');
  expect(p.root.querySelector('#fu-sheet-name').textContent).toBe('Sloppydex');
  expect(p.root.innerHTML).not.toMatch(old);
});
