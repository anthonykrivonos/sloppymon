// Every surface the game puts words or controls on, as a list that can be walked: by the guard
// test (tests/menu-system.test.js, in the small test document) and by the review page of the QA
// server (/menus, in a real browser, where it reads what was actually painted). Each surface is
// put on screen through the game's own modules; nothing here draws anything itself.
// docs/MENU-SYSTEM-AUDIT.md is the written result.
import { createGame, createMonster, encounter } from '../src/core/game.js';
import { BADGES } from '../src/core/content.js';
import { temperaments } from '../src/core/temperament.js';
import { pages } from '../src/ui/pages.js';
import { approachFacts } from '../src/approach.js';
import { learnPrompt } from '../src/ui/learn-prompt.js';

/** A Champion's journey with something on every page: a full party, a box, a guest, records. */
export function reviewJourney() {
  const state = createGame();
  state.party = ['Pikachu', 'Butterfree', 'Mankey', 'Eevee', 'Onix', 'Snorlax'].map((s, i) =>
    createMonster(s, 30 + i),
  );
  state.party[1].hp = 3;
  state.party[2].status = 'poison';
  state.party[3].hp = 0;
  state.box = ['Pidgey', 'Rattata', 'Caterpie'].map((s) => createMonster(s, 12));
  state.badges = [...BADGES];
  state.flags.champion = true;
  state.flags.dex = true;
  state.money = 12345;
  state.bag = { ...state.bag, balls: 12, potions: 5 };
  for (const m of [...state.party, ...state.box])
    for (const list of [state.dex.seen, state.dex.caught])
      if (!list.includes(m.species)) list.push(m.species);
  const info = {
    place: 'Viridian City',
    visited: ['pallet', 'viridian', 'pewter'],
    playTime: 7265,
    day: 300,
    expShare: true,
    field: {
      induction: {
        seconds: 7200,
        team: state.party.map((m) => ({ species: m.species, level: m.level })),
      },
      survey: {
        pages: Object.fromEntries(
          temperaments.slice(0, 3).map((k) => [k, { species: 'Pidgey', place: 'Route 1' }]),
        ),
        filed: false,
      },
      discoveries: [],
      bond: 120,
    },
    studies: [],
    discoveries: [],
  };
  return { state, info };
}
const fightOf = (state) => {
  const s = structuredClone(state);
  encounter(s, 'route1', () => 0.4, 'Pidgey');
  return s;
};

/**
 * env: { ui, root, state, info, wait(ms), opening?, evolution?, entry?, specimens? }.
 * `wait` lets time pass (a printed line, a settled scene): the caller owns the clock.
 * Returns [{ name, show() }]; each `show` leaves its surface on screen and may be async.
 */
export function menuSurfaces(env) {
  const { ui, root, state, info } = env,
    shown = (el) => !!el && !el.closest('[hidden],[inert]'),
    tap = (selector) => {
      const el = [...root.querySelectorAll(selector)].find(shown);
      if (!el) throw new Error(`menu surfaces: nothing to press for ${selector}`);
      el.click();
    },
    field = () => {
      ui.play();
      ui.sync(state, info);
    },
    page = (name, ...presses) => ({
      name: ['page', name, ...presses.map((p) => p.replace(/[^\w:=-]+/g, ''))].join(' '),
      show() {
        field();
        ui.panel(name, state);
        for (const p of presses) tap(p);
      },
    }),
    list = [
      { name: 'title', show: () => ui.title(true, true) },
      {
        name: 'title, replace the saved game',
        show() {
          ui.title(true, true);
          ui.panel('fresh', state);
        },
      },
      {
        name: 'field: MENU, place board, prompt, notice, pad',
        show() {
          field();
          ui.area('Viridian City', 'Route 1');
          ui.prompt('Talk');
          ui.toast('An example notice.');
        },
      },
      {
        name: 'field: approach card',
        show() {
          field();
          const facts = approachFacts(state, {
            id: 'review',
            mon: createMonster('Mankey', 14),
            temperament: 'Bold',
            doing: 'chase',
          });
          ui.approach(facts, { side: 'left', time: 1 });
        },
      },
      {
        name: 'photo mode',
        show() {
          field();
          ui.photo(true);
        },
      },
      page('start'),
      ...Object.keys(pages).map((name) => page(name)),
      page('party', '[data-fu=member]'),
      page('party', '[data-fu=member]', '[data-fu=summary]'),
      page('guide', '[data-fu=entry][data-val=Pikachu]'),
      page('guide', '[data-fu=entry][data-val=Pikachu]', '[data-fu=dex-area]'),
      page('bag', '[data-fu=pocket][data-val=key]'),
      page('settings', '[data-fu=legend]'),
      page('shop', '[data-fu=shop-stock]'),
      page('shop', '[data-fu=shop-stock]', '[data-fu=stock]'),
      {
        name: 'fight: command menu',
        show() {
          field();
          ui.battle(fightOf(state), 'A wild example appeared!');
        },
      },
      ...[['moves', 'fight'], ['bag', 'bbag'], ['party', 'switch']].map(([name, op]) => ({
        name: 'fight: ' + name,
        show() {
          field();
          ui.battle(fightOf(state), 'A wild example appeared!');
          tap(`.pk-fight [data-fu=${op}]`);
        },
      })),
      {
        name: 'fight: a turn being told',
        show() {
          field();
          ui.battle(fightOf(state), 'An example move was used!', { busy: true });
        },
      },
      {
        name: 'speech',
        show() {
          field();
          ui.dialogue('Example speaker', 'An example line of speech, long enough to be read.');
        },
      },
      {
        name: 'counter service: text window and choice window',
        async show() {
          field();
          ui.service({
            key: 'offer',
            name: 'Example nurse',
            text: 'An example question?',
            note: 'An example note',
            choices: [
              { id: 'yes', label: 'YES' },
              { id: 'no', label: 'NO' },
            ],
            cancel: 'no',
          });
          await env.wait(2000);
        },
        hide: () => ui.service(null),
      },
      // "Forget which move?" (src/ui/learn-prompt.js), each of its four windows, asked by the
      // game's own module about a partner that knows four moves and has met a fifth.
      ...[
        ['the question', []],
        ['which of the four', ['yes']],
        ['stop learning', ['no']],
        ['learned', ['yes', 'forget:0']],
        ['not learned', ['no', 'yes']],
      ].map(([what, answers]) => {
        let asking = null;
        return {
          name: 'move prompt: ' + what,
          async show() {
            field();
            const game = structuredClone(state);
            game.battle = null;
            game.party[0].learning = ['Slam'];
            asking = learnPrompt({ ui: () => ui, game: () => game });
            asking.open();
            for (const id of answers) {
              await env.wait(4000);
              tap(`.pk-talk [data-fu="service"][data-val="${id}"]`);
            }
            await env.wait(4000);
          },
          hide() {
            asking?.reset();
            ui.service(null);
          },
        };
      }),
    ];
  if (env.opening)
    list.push({
      name: 'Oak at the grass (opening scene)',
      async show() {
        ui.title(true, true);
        env.opening.open();
        await env.wait(6000);
      },
      hide: () => env.endOpening?.(),
    });
  if (env.evolution)
    list.push({
      name: 'evolution scene',
      async show() {
        field();
        ui.dialogue('Example report', 'An example battle report.');
        const bout = {};
        env.evolution.record(bout, {
          evolutions: [{ slot: 0, from: 'Caterpie', to: 'Metapod', level: 7 }],
        });
        env.evolution.show(bout, false);
        await env.wait(6000);
      },
      hide: () => env.evolution.reset(),
    });
  if (env.entry)
    list.push({
      name: 'battle entrance',
      show() {
        const s = fightOf(state);
        field();
        ui.battle(s, 'A wild example appeared!');
        env.entry.show(s.battle, { fresh: true, location: 'Route 1', low: false });
      },
      hide: () => env.entry.close(),
    });
  if (env.specimens)
    list.push({
      name: 'model viewer',
      show() {
        field();
        ui.panel('guide', state);
        tap('[data-fu=entry][data-val=Pikachu]');
        if (!env.specimens.open('Pikachu')) throw new Error('menu surfaces: no model viewer');
      },
      hide: () => env.specimens.close(),
    });
  return list;
}
