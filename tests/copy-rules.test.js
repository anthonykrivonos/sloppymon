// The rules, the battle report, the gym rooms and the presentation read their English from the
// catalogs (list C of docs/copy-split.md). These tests cover the conversions most likely to go
// wrong: values put into a sentence, names nested in a sentence, plural forms, sentences that
// were glued from fragments, and the IDs that a save and the rules must keep.
import { expect, test } from 'bun:test';
import { overrideCopy } from '../src/locales/messages.js';
import { catalogs } from '../src/locales/catalogs.js';
import { copy as battleCopy } from '../src/locales/battle/index.js';
import { copy as storyCopy } from '../src/locales/story/index.js';
import { copy as worldCopy } from '../src/locales/world/index.js';
import { copy as namesCopy, placeName } from '../src/locales/names/index.js';
import {
  GYMS,
  battleAction,
  boardPartner,
  buy,
  collectPartner,
  createGame,
  createMonster,
  deserialize,
  interact,
  objective,
  serialize,
} from '../src/core/game.js';
import { gymPlace } from '../src/core/content.js';
import { blackout, grantXp, swapBox } from '../src/core/state.js';
import { hideoutHint } from '../src/core/hideout.js';
import { lead } from '../src/turn.js';
import { fighters } from '../src/interiors/trainers.js';
import { battleSlate } from '../src/presentation/battle-slate.js';

import * as N from '../src/locales/names/index.js';
import { composites } from './composites.js';
const renames = {
  'names:species.pikachu': 'Sparky',
  'names:species.squirtle': 'Shelly',
  'names:species.geodude': 'Pebblet',
  'names:species.butterfree': 'Flutter',
  'names:moves.hydroPump': 'Wave',
  'names:moves.gust': 'Puff',
  'names:people.brock': 'Flint',
  'names:people.misty': 'Marina',
  'names:badges.boulder': 'Pebble',
  'names:places.pewter': 'Slate',
  'names:places.cerulean': 'Azure',
  'names:terms.ball': 'Catch Ball',
  'names:terms.dex': 'Fieldbook',
  'names:terms.currency': '¤',
  'names:terms.gym': 'Arena',
  'names:items.potion': 'Tonic',
  // Names the expected sentences also contain, stated so that nothing is left to the catalog.
  'names:terms.badge': 'Badge',
  'names:terms.leader': 'Leader',
  'names:terms.league': 'League',
  'names:people.oak': 'Oak',
};
const renamed = (run) => {
  const undo = overrideCopy({ ...composites, ...renames });
  try {
    return run();
  } finally {
    undo();
  }
};
const ready = (...party) => {
  const game = createGame();
  game.flags.dex = true;
  if (party.length) game.party = party;
  return game;
};
const steady = () => 0.5;
// A Squirtle of level 60 knows Bite, Withdraw, Skull Bash and Hydro Pump, in that order.
const WATER = 3;
/** Everything the rules said while the gym fight was won, and the state it left. */
function pewter() {
  const game = ready(createMonster('Squirtle', 60));
  const said = [interact(game, 'gym-pewter').text];
  const during = { trainer: game.battle.trainer, enemy: game.battle.enemy.species, saved: serialize(game) };
  for (let turn = 0; turn < 40 && game.battle; turn++)
    said.push(...battleAction(game, { type: 'move', index: WATER }, steady).events);
  return { game, said, during };
}

test('a battle report fills its values and follows a rename, while the rules and the save keep IDs', () => {
  const before = pewter();
  expect(before.said[0]).toBe(`${N.personName('Brock')} sent out ${N.speciesName('Geodude')} (Lv. 6). Go, ${N.speciesName('Squirtle')}!`);
  expect(before.said).toContain(`${N.speciesName('Geodude')} fainted.`);
  expect(before.said).toContain(`${N.personName('Brock')} sent out ${N.speciesName('Onix')} (Lv. 8).`);
  expect(before.said).toContain(`You defeated ${N.personName('Brock')} and earned ${N.term('currency')}480!`);
  expect(before.said).toContain(`${N.personName('Brock')} awarded you the ${N.badgeName('Boulder Badge')}!`);
  expect(before.said).toContain(`Next up: ${N.placeName('Cerulean Gym')}.`);
  expect(before.said).toContain(`${N.speciesName('Squirtle')} used ${N.moveName('Hydro Pump')}. ${N.speciesName('Geodude')} lost 21 HP. Super effective!`);
  // A level 60 before the first badge is far past the level 8 that no badges vouch for.
  expect(before.said).toContain(`${N.speciesName('Squirtle')} gained 1 XP. It has outgrown your badges and is coasting.`);

  const after = renamed(pewter);
  expect(after.said[0]).toBe('Flint sent out Pebblet (Lv. 6). Go, Shelly!');
  expect(after.said).toContain('Shelly used Wave. Pebblet lost 21 HP. Super effective!');
  expect(after.said).toContain('Shelly gained 1 XP. It has outgrown your badges and is coasting.');
  expect(after.said).toContain('Pebblet fainted.');
  expect(after.said).toContain('You defeated Flint and earned ¤480!');
  expect(after.said).toContain('Flint awarded you the Pebble Badge!');
  expect(after.said).toContain('Next up: Azure Arena.');
  // What the rules keep and a save stores did not move.
  expect(after.during.trainer).toBe('Brock');
  expect(after.during.enemy).toBe('Geodude');
  expect(after.game.badges).toEqual(['Boulder Badge']);
  expect(after.game.party[0].species).toBe('Squirtle');
  expect(after.game.party[0].moves[WATER].name).toBe('Hydro Pump');
  expect(after.game.money).toBe(before.game.money);
  // The log of a fight is text already told: a save keeps it as it was said.
  const stored = JSON.parse(before.during.saved);
  expect(stored.battle.log).toEqual([`${N.personName('Brock')} sent out ${N.speciesName('Geodude')} (Lv. 6). Go, ${N.speciesName('Squirtle')}!`]);
  expect(renamed(() => deserialize(before.during.saved).battle.log)).toEqual(stored.battle.log);
  expect(renamed(() => serialize(deserialize(before.during.saved)))).toBe(
    serialize(deserialize(before.during.saved)),
  );
});

test('a line that was glued from a clause is one whole message for each outcome', () => {
  // A stat that rises, falls or cannot change further; the stat is named from the catalog.
  const game = ready(createMonster('Squirtle', 13));
  interact(game, 'gym-pewter');
  const whip = game.party[0].moves.findIndex((m) => m.name === 'Tail Whip');
  expect(whip).toBeGreaterThanOrEqual(0);
  const told = battleAction(game, { type: 'move', index: whip }, steady).events;
  expect(told[0]).toBe(`${N.speciesName('Squirtle')} used ${N.moveName('Tail Whip')}. ${N.speciesName('Geodude')}’s defense fell.`);
  game.battle.enemyStages.defense = -6; // as low as a stat goes
  told.push(...battleAction(game, { type: 'move', index: whip }, steady).events);
  expect(told).toContain(`${N.speciesName('Squirtle')} used ${N.moveName('Tail Whip')}. ${N.speciesName('Geodude')}’s defense could not change further.`);
  expect(
    battleCopy('battle.statRose', { used: 'A used B.', species: 'C', stat: battleCopy('battle.statSpeed') }),
  ).toBe('A used B. C’s speed rose.');
  expect(battleCopy('battle.hitSuper', { used: 'A used B.', species: 'C', amount: 7 })).toBe(
    'A used B. C lost 7 HP. Super effective!',
  );
  expect(battleCopy('battle.hitWeak', { used: 'A used B.', species: 'C', amount: 7 })).toBe(
    'A used B. C lost 7 HP. Not very effective.',
  );
  expect(battleCopy('battle.hit', { used: 'A used B.', species: 'C', amount: 7 })).toBe('A used B. C lost 7 HP.');
  expect(battleCopy('battle.caughtToStorage', { species: 'C' })).toBe(
    'Caught C! Your party is full; your new partner went to storage.',
  );
  expect(battleCopy('battle.caughtJoined', { species: 'C' })).toBe('Caught C! Your new partner joined the party.');
  // Blacking out, with and without the fare.
  const broke = createGame();
  broke.money = 0;
  expect(blackout(broke)).toBe(
    'Your team blacked out. You woke at your last healing spot with your whole party restored.',
  );
  expect(blackout(createGame())).toBe(
    `Your team blacked out. You woke at your last healing spot with your whole party restored; travel cost ${N.term('currency')}80.`,
  );
  // A gift that joins the party or goes to storage.
  const gifted = ready();
  gifted.badges = ['Boulder Badge'];
  expect(interact(gifted, 'gift-charmander').text).toBe(
    `This ${N.speciesName('Charmander')} keeps watching the road. It wants a traveling partner. ${N.speciesName('Charmander')} (Lv. 12) joined your party!`,
  );
  const full = ready(...Array.from({ length: 6 }, () => createMonster('Rattata', 5)));
  full.badges = ['Boulder Badge'];
  expect(interact(full, 'gift-charmander').text).toBe(
    `This ${N.speciesName('Charmander')} keeps watching the road. It wants a traveling partner. ${N.speciesName('Charmander')} (Lv. 12) was sent to your storage box!`,
  );
  expect(interact(ready(), 'gift-bulbasaur').text).toBe(
    `The windowsill garden is getting small for this curious ${N.speciesName('Bulbasaur')}. Come back with ${N.badgeName('Boulder Badge')} or a Lv. 7 ${N.speciesName('Pikachu')} and a ${N.term('dex')}.`,
  );
  expect(interact(ready(), 'gift-squirtle').text).toBe(
    `Our dock patrol has a new recruit who would rather explore with you. Come back with ${N.badgeName('Thunder Badge')} and a ${N.term('dex')}.`,
  );
});

test('the shop counts in the singular and the plural, and names its goods from the catalog', () => {
  const game = ready();
  game.money = 5000;
  expect(buy(game, 'ball', 1).text).toBe(`Bought 1 ${N.itemName('Sloppy Ball')} for ${N.term('currency')}100.`);
  expect(buy(game, 'ball', 3).text).toBe(`Bought 3 ${N.itemName('Sloppy Ball')}s for ${N.term('currency')}300.`);
  expect(buy(game, 'potion', 1).text).toBe(`Bought 1 ${N.itemName('Potion')} for ${N.term('currency')}80.`);
  expect(buy(game, 'potions', 12).text).toBe(`Bought 12 ${N.itemName('Potion')}s for ${N.term('currency')}960.`);
  expect(game.bag).toEqual({ balls: 4, potions: 16 });
  renamed(() => {
    expect(buy(game, 'ball', 1).text).toBe('Bought 1 Catch Ball for ¤100.');
    expect(buy(game, 'potion', 2).text).toBe('Bought 2 Tonics for ¤160.');
    expect(buy(game, 'rope').text).toBe('The mart stocks Catch Balls and Tonics.');
    expect(interact(game, 'mart').text).toBe(`${N.term('mart')} • Catch Ball ¤100 • Tonic ¤80 (restores 30 HP).`);
  });
  expect(game.bag).toEqual({ balls: 5, potions: 18 }); // the bag keys are IDs
});

test('moves learned together are listed with “and”, each by its display name', () => {
  const lines = [];
  grantXp(createGame(), createMonster('Metapod', 5), 60000, lines);
  // The original's Butterfree learns Confusion, Poison Powder, Stun Spore and Sleep Powder at
  // the levels this game folds into its evolution; the fourth takes the place of Harden.
  expect(lines.slice(0, 3)).toEqual([
    `${N.speciesName('Metapod')} evolved into ${N.speciesName('Butterfree')}!`,
    `${N.speciesName('Butterfree')} learned ${N.moveName('Confusion')} and ${N.moveName('Poison Powder')} and ${N.moveName('Stun Spore')}.`,
    `${N.speciesName('Butterfree')} forgot ${N.moveName('Harden')} and learned ${N.moveName('Sleep Powder')}.`,
  ]);
  expect(lines.at(-1)).toBe(`${N.speciesName('Butterfree')} reached Lv. 100.`);
  renamed(() => {
    const again = [];
    const mon = createMonster('Metapod', 5);
    grantXp(createGame(), mon, 60000, again);
    expect(again.slice(0, 2)).toEqual([
      `${N.speciesName('Metapod')} evolved into Flutter!`,
      `Flutter learned ${N.moveName('Confusion')} and ${N.moveName('Poison Powder')} and ${N.moveName('Stun Spore')}.`,
    ]);
    expect(again).toContain(`Flutter forgot ${N.moveName('Sleep Powder')} and learned Puff.`);
    expect(mon.species).toBe('Butterfree');
    expect(mon.moves.map((m) => m.name)).toEqual(['Supersonic', 'Whirlwind', 'Gust', 'Psybeam']);
  });
});

test('objectives, services and the Day Care name leaders, gyms, badges and money through the catalog', () => {
  const game = ready();
  expect(objective(game)).toBe(
    `Challenge ${N.personName('Brock')} at ${N.placeName('Pewter Gym')} for the ${N.badgeName('Boulder Badge')}. ${N.placeName('Route 2')} ${N.speciesName('Mankey')} knows ${N.moveName('Low Kick')}. ${N.typeName('electric')} attacks cannot reach ${N.typeName('ground')} types.`,
  );
  expect(interact(game, 'gym-cerulean').text).toBe(
    `${N.personName('Misty')} is waiting for your earlier badges. Start with ${N.personName('Brock')} at ${N.placeName('Pewter Gym')}.`,
  );
  expect(interact(game, 'league').text).toBe(
    `The ${N.term('league')} requires all eight badges. You still need the ${N.badgeName('Boulder Badge')} from ${N.personName('Brock')} in ${N.placeName('Pewter')}.`,
  );
  expect(interact(game, 'pc').text).toBe(
    `Storage link connected. 0 ${N.term('sloppymon')} in storage. Switch partners from the party menu.`,
  );
  renamed(() => {
    expect(objective(game).startsWith('Challenge Flint at Slate Arena for the Pebble Badge. ')).toBe(true);
    expect(interact(game, 'gym-cerulean').text).toBe(
      'Marina is waiting for your earlier badges. Start with Flint at Slate Arena.',
    );
    expect(interact(game, 'league').text).toBe(
      'The League requires all eight badges. You still need the Pebble Badge from Flint in Slate.',
    );
    expect(interact(createGame(), 'gym-pewter').text.startsWith('Register your Fieldbook with Oak first. ')).toBe(true);
  });
  // Every gym has a registered place name, so the objective can never throw.
  for (const gym of GYMS) {
    expect(gymPlace(gym)).toBe(`${gym.city} Gym`); // a place ID
    expect(placeName(gymPlace(gym)).trim().length).toBeGreaterThan(0);
  }
  // The Day Care: a value in the middle of a sentence, and money.
  const care = ready(createMonster('Pikachu', 12), createMonster('Rattata', 9));
  care.money = 150;
  expect(boardPartner(care, 1).text).toBe(`I’ll look after ${N.speciesName('Rattata')}. Come back to ${N.placeName('Route 5')} when you’re ready.`);
  care.dayCare.mon.level = 11;
  expect(collectPartner(care).text).toBe(`You need ${N.term('currency')}150 more. A battle can earn it; your partner is safe here.`);
  care.money = 400;
  expect(collectPartner(care).text).toBe(`${N.speciesName('Rattata')} (Lv. 11) is back in your party. Paid ${N.term('currency')}300.`);
  // Storage: two values in one sentence.
  const store = ready(createMonster('Pikachu', 12), createMonster('Rattata', 9));
  store.box.push(createMonster('Abra', 10));
  expect(swapBox(store, 0, 1).text).toBe(`${N.speciesName('Abra')} joined the party; ${N.speciesName('Rattata')} went to storage.`);
  expect(hideoutHint(createGame())).toBe(`Visit the ${N.term('rocket')} guarding the poster inside ${N.placeName('Celadon')}’s ${N.placeName('Game Corner')}.`);
});

test('names inside the sentences of the gym rooms and the quests are references, not typed out', () => {
  expect(worldCopy('gymPewter.plate')).toBe(
    `${N.placeName('Pewter City')} ${N.term('sloppymon')} ${N.term('gym')}. ${N.term('leader')}: ${N.personName('Brock')}, the trainer as steady as stone. Winners so far: ${N.personName('Blue')}.`,
  );
  expect(storyCopy('game.dexReceived')).toBe(
    `${N.personName('Oak')} unpacked your parcel: fresh field journals! You received a ${N.term('dex')} and 8 ${N.term('ball')}s. Weaken wild ${N.term('sloppymon')} to catch them. Scout ${N.placeName('Route 2')} for a ${N.speciesName('Mankey')} before ${N.placeName('Pewter Gym')}.`,
  );
  expect(fighters('gym-pewter').ren.text).toBe(
    `${N.typeName('rock')} and ${N.typeName('ground')} together! Let us see what your ${N.speciesName('Pikachu')}’s sparks do against that.`,
  );
  renamed(() => {
    expect(worldCopy('gymPewter.plate')).toBe(
      `Slate City ${N.term('sloppymon')} Arena. ${N.term('leader')}: Flint, the trainer as steady as stone. Winners so far: ${N.personName('Blue')}.`,
    );
    expect(worldCopy('gymPewter.guide')).toContain(`Flint’s ${N.term('sloppymon')} are rock and ground: your Sparky’s sparks`);
    expect(worldCopy('trainers.pewterLiamBefore')).toBe(
      'Hold it! Nobody walks up to Flint without getting past me first.',
    );
    expect(storyCopy('game.dexReceived')).toContain('You received a Fieldbook and 8 Catch Balls.');
    expect(storyCopy('game.dexReceived')).toContain('before Slate Arena.');
    expect(battleCopy('battle.noBalls')).toBe(`No Catch Balls left. Buy more at a ${N.term('mart')}.`);
    expect(battleCopy('centerVisit.loading')).toBe('Placing Catch Balls');
  });
  // A trainer keeps the ID a save remembers; only the words follow the catalog.
  expect(fighters('gym-pewter').liam).toMatchObject({ id: 'gym-pewter:liam', name: 'Camper Liam' });
});

test('the lead of a move is the start of its line, before and after a rename', () => {
  const check = () => {
    const game = ready(createMonster('Squirtle', 60));
    interact(game, 'gym-pewter');
    const beats = battleAction(game, { type: 'move', index: WATER }, steady).beats.filter((b) => b.kind === 'move');
    expect(beats.length).toBeGreaterThan(0);
    for (const beat of beats) expect(beat.text.startsWith(lead(beat))).toBe(true);
    return lead(beats[0]);
  };
  expect(check()).toBe(`${N.speciesName('Squirtle')} used ${N.moveName('Hydro Pump')}.`);
  expect(renamed(check)).toBe('Shelly used Wave.');
  expect(lead({ kind: 'ball' })).toBe(`You threw a ${N.term('ball')}!`);
  expect(lead({ kind: 'heal', cause: 'drain', side: 'own', own: { species: 'Pikachu' } })).toBe(
    `Energy returned to ${N.speciesName('Pikachu')}.`,
  );
});

test('the battle-entry slate words its categories from the catalog', () => {
  const slate = (bout) => battleSlate(bout, 'somewhere');
  const enemy = { species: 'Pikachu', level: 6 };
  expect(slate({ kind: 'wild', opponentId: 'wild', biome: 'forest', enemy })).toMatchObject({
    category: 'Wild encounter',
    detail: 'Lv. 6',
  });
  expect(slate({ kind: 'wild', opponentId: 'snorlax', enemy })).toMatchObject({
    category: 'Stationary encounter',
    location: `${N.itemName('Sloppy Flute')} encounter`,
  });
  expect(slate({ kind: 'wild', opponentId: 'legendary-mew', enemy }).category).toBe('Special encounter');
  expect(slate({ kind: 'trainer', opponentId: 'gym-pewter', trainer: 'Brock', enemy })).toMatchObject({
    category: N.term('gymLeader'),
    location: N.placeName('Pewter Gym'),
    detail: `${N.speciesName('Pikachu')} · Lv. 6`,
  });
  expect(slate({ kind: 'trainer', opponentId: 'league-lorelei', trainer: 'Lorelei', enemy }).category).toBe(N.term('eliteFour'));
  expect(slate({ kind: 'trainer', opponentId: 'league-champion', trainer: 'Champion Blue', enemy }).category).toBe(
    `${N.term('champion')} battle`,
  );
  expect(slate({ kind: 'trainer', opponentId: 'blue', trainer: 'Blue', enemy }).category).toBe('Rival battle');
  expect(slate({ kind: 'trainer', opponentId: 'jessie', trainer: 'Jessie & James', enemy }).category).toBe(N.term('teamRocket'));
  expect(slate({ kind: 'trainer', opponentId: 'test', trainer: 'Lass Iris', enemy }).category).toBe(`${N.term('trainer')} battle`);
  renamed(() =>
    expect(slate({ kind: 'trainer', opponentId: 'gym-pewter', trainer: 'Brock', enemy })).toMatchObject({
      category: 'Arena Leader',
      name: 'Flint',
      location: 'Slate Arena',
      detail: 'Sparky · Lv. 6',
    }),
  );
});

test('no SloppyMon, person, badge, item or franchise term is typed out in the catalogs of list C', () => {
  const names = catalogs.names;
  const said = (group, key) => namesCopy(`${group}.${key}`);
  const people = ['red', 'blue', 'oak', 'mom', 'daisy', 'bill', 'fuji', 'brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni', 'lorelei', 'bruno', 'agatha', 'lance', 'jessie', 'james'];
  const terms = ['sloppymon', 'ball', 'dex', 'mart', 'rocket', 'kanto', 'hallOfFame', 'eliteFour', 'champion', 'gym', 'trainer', 'league', 'professor', 'currency'];
  const words = [
    ...Object.keys(names.species).map((key) => said('species', key)),
    ...Object.keys(names.badges).map((key) => said('badges', key)),
    ...Object.keys(names.items).map((key) => said('items', key)),
    ...people.map((key) => said('people', key)),
    ...terms.map((key) => said('terms', key)),
  ].filter((word) => word !== 'Tea'); // the only item that is also an ordinary word
  const escaped = [...new Set(words)].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const typed = new RegExp(`(?<![\\p{L}\\p{N}])(${escaped.join('|')})(?![\\p{L}\\p{N}])`, 'u');
  const mine = [
    [catalogs.battle, Object.keys(catalogs.battle)],
    [catalogs.story, ['game', 'content', 'daycare', 'hideoutRules']],
    [catalogs.world, ['trainers', 'gymPewter', 'gymCerulean', 'gymVermilion', 'gymCeladon', 'gymFuchsia', 'gymSaffron', 'gymCinnabar', 'gymViridian', 'league', 'gymkit', 'guardians']],
  ];
  const problems = [];
  let checked = 0;
  for (const [area, groups] of mine)
    for (const group of groups)
      for (const [key, message] of Object.entries(area[group])) {
        checked++;
        const bare = message.replace(/\$t\([^)]*\)/g, ' ').replace(/{{[^}]*}}/g, ' ');
        const hit = typed.exec(bare);
        if (hit) problems.push(`${group}.${key}: ${hit[1]}`);
      }
  expect(problems).toEqual([]);
  expect(checked).toBeGreaterThan(400);
});

test('no catalog offers an “Enhanced” label or a hold/resume control for the battle entrance', () => {
  const found = [];
  for (const [area, groups] of Object.entries(catalogs))
    for (const [group, entries] of Object.entries(groups))
      for (const [key, message] of Object.entries(entries))
        if (/enhanced|hold text|resume intro/i.test(message)) found.push(`${area}:${group}.${key}`);
  expect(found).toEqual([]);
  expect(catalogs.battle.battleEntry).toBeUndefined();
});
