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

const renames = {
  'names:species.pikachu': 'Sparky',
  'names:species.squirtle': 'Shelly',
  'names:species.geodude': 'Pebblet',
  'names:species.butterfree': 'Flutter',
  'names:moves.surf': 'Wave',
  'names:moves.gust': 'Puff',
  'names:people.brock': 'Flint',
  'names:people.misty': 'Marina',
  'names:badges.boulder': 'Pebble',
  'names:places.pewter': 'Slate',
  'names:places.cerulean': 'Azure',
  'names:terms.pokeBall': 'Catch Ball',
  'names:terms.pokedex': 'Fieldbook',
  'names:terms.currency': '¤',
  'names:terms.gym': 'Arena',
  'names:items.potion': 'Tonic',
};
const renamed = (run) => {
  const undo = overrideCopy(renames);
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
/** Everything the rules said while the gym fight was won, and the state it left. */
function pewter() {
  const game = ready(createMonster('Squirtle', 60));
  const said = [interact(game, 'gym-pewter').text];
  const during = { trainer: game.battle.trainer, enemy: game.battle.enemy.species, saved: serialize(game) };
  for (let turn = 0; turn < 40 && game.battle; turn++)
    said.push(...battleAction(game, { type: 'move', index: 0 }, steady).events);
  return { game, said, during };
}

test('a battle report fills its values and follows a rename, while the rules and the save keep IDs', () => {
  const before = pewter();
  expect(before.said[0]).toBe('Brock sent out Geodude (Lv. 6). Go, Squirtle!');
  expect(before.said).toContain('Geodude fainted.');
  expect(before.said).toContain('Brock sent out Onix (Lv. 8).');
  expect(before.said).toContain('You defeated Brock and earned ₽480!');
  expect(before.said).toContain('Brock awarded you the Boulder Badge!');
  expect(before.said).toContain('Next up: Cerulean Gym.');
  expect(before.said).toContain('Squirtle used Surf. Geodude lost 21 HP. Super effective!');
  expect(before.said).toContain('Squirtle gained 12 XP.');

  const after = renamed(pewter);
  expect(after.said[0]).toBe('Flint sent out Pebblet (Lv. 6). Go, Shelly!');
  expect(after.said).toContain('Shelly used Wave. Pebblet lost 21 HP. Super effective!');
  expect(after.said).toContain('Shelly gained 12 XP.');
  expect(after.said).toContain('Pebblet fainted.');
  expect(after.said).toContain('You defeated Flint and earned ¤480!');
  expect(after.said).toContain('Flint awarded you the Pebble Badge!');
  expect(after.said).toContain('Next up: Azure Arena.');
  // What the rules keep and a save stores did not move.
  expect(after.during.trainer).toBe('Brock');
  expect(after.during.enemy).toBe('Geodude');
  expect(after.game.badges).toEqual(['Boulder Badge']);
  expect(after.game.party[0].species).toBe('Squirtle');
  expect(after.game.party[0].moves[0].name).toBe('Surf');
  expect(after.game.money).toBe(before.game.money);
  // The log of a fight is text already told: a save keeps it as it was said.
  const stored = JSON.parse(before.during.saved);
  expect(stored.battle.log).toEqual(['Brock sent out Geodude (Lv. 6). Go, Squirtle!']);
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
  expect(told[0]).toBe('Squirtle used Tail Whip. Geodude’s defense fell.');
  game.battle.enemyStages.defense = -6; // as low as a stat goes
  told.push(...battleAction(game, { type: 'move', index: whip }, steady).events);
  expect(told).toContain('Squirtle used Tail Whip. Geodude’s defense could not change further.');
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
    'Your team blacked out. You woke at your last healing spot with your whole party restored; travel cost ₽80.',
  );
  // A gift that joins the party or goes to storage.
  const gifted = ready();
  gifted.badges = ['Boulder Badge'];
  expect(interact(gifted, 'gift-charmander').text).toBe(
    'This Charmander keeps watching the road. It wants a traveling partner. Charmander (Lv. 12) joined your party!',
  );
  const full = ready(...Array.from({ length: 6 }, () => createMonster('Rattata', 5)));
  full.badges = ['Boulder Badge'];
  expect(interact(full, 'gift-charmander').text).toBe(
    'This Charmander keeps watching the road. It wants a traveling partner. Charmander (Lv. 12) was sent to your storage box!',
  );
  expect(interact(ready(), 'gift-bulbasaur').text).toBe(
    'The windowsill garden is getting small for this curious Bulbasaur. Come back with Boulder Badge or a Lv. 7 Pikachu and a Sloppydex.',
  );
  expect(interact(ready(), 'gift-squirtle').text).toBe(
    'Our dock patrol has a new recruit who would rather explore with you. Come back with Thunder Badge and a Sloppydex.',
  );
});

test('the shop counts in the singular and the plural, and names its goods from the catalog', () => {
  const game = ready();
  game.money = 5000;
  expect(buy(game, 'ball', 1).text).toBe('Bought 1 Sloppy Ball for ₽100.');
  expect(buy(game, 'ball', 3).text).toBe('Bought 3 Sloppy Balls for ₽300.');
  expect(buy(game, 'potion', 1).text).toBe('Bought 1 Potion for ₽80.');
  expect(buy(game, 'potions', 12).text).toBe('Bought 12 Potions for ₽960.');
  expect(game.bag).toEqual({ balls: 4, potions: 16 });
  renamed(() => {
    expect(buy(game, 'ball', 1).text).toBe('Bought 1 Catch Ball for ¤100.');
    expect(buy(game, 'potion', 2).text).toBe('Bought 2 Tonics for ¤160.');
    expect(buy(game, 'rope').text).toBe('The mart stocks Catch Balls and Tonics.');
    expect(interact(game, 'mart').text).toBe('Sloppy Mart • Catch Ball ¤100 • Tonic ¤80 (restores 30 HP).');
  });
  expect(game.bag).toEqual({ balls: 5, potions: 18 }); // the bag keys are IDs
});

test('moves learned together are listed with “and”, each by its display name', () => {
  const lines = [];
  grantXp(createGame(), createMonster('Metapod', 5), 60000, lines);
  expect(lines.slice(0, 2)).toEqual([
    'Metapod evolved into Butterfree!',
    'Butterfree learned Confusion and Gust and Sleep Powder.',
  ]);
  expect(lines.at(-1)).toBe('Butterfree reached Lv. 100.');
  renamed(() => {
    const again = [];
    const mon = createMonster('Metapod', 5);
    grantXp(createGame(), mon, 60000, again);
    expect(again.slice(0, 2)).toEqual([
      'Metapod evolved into Flutter!',
      'Flutter learned Confusion and Puff and Sleep Powder.',
    ]);
    expect(mon.species).toBe('Butterfree');
    expect(mon.moves.map((m) => m.name)).toEqual(['Psychic', 'Wing Attack', 'Sleep Powder', 'Mega Drain']);
  });
});

test('objectives, services and the Day Care name leaders, gyms, badges and money through the catalog', () => {
  const game = ready();
  expect(objective(game)).toBe(
    'Challenge Brock at Pewter Gym for the Boulder Badge. Route 2 Mankey knows Low Kick. Electric attacks cannot reach Ground types.',
  );
  expect(interact(game, 'gym-cerulean').text).toBe(
    'Misty is waiting for your earlier badges. Start with Brock at Pewter Gym.',
  );
  expect(interact(game, 'league').text).toBe(
    'The League requires all eight badges. You still need the Boulder Badge from Brock in Pewter.',
  );
  expect(interact(game, 'pc').text).toBe(
    'Storage link connected. 0 SloppyMon in storage. Switch partners from the party menu.',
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
  for (const gym of GYMS) expect(placeName(gymPlace(gym))).toBe(`${gym.city} Gym`);
  // The Day Care: a value in the middle of a sentence, and money.
  const care = ready(createMonster('Pikachu', 12), createMonster('Rattata', 9));
  care.money = 150;
  expect(boardPartner(care, 1).text).toBe('I’ll look after Rattata. Come back to Route 5 when you’re ready.');
  care.dayCare.mon.level = 11;
  expect(collectPartner(care).text).toBe('You need ₽150 more. A battle can earn it; your partner is safe here.');
  care.money = 400;
  expect(collectPartner(care).text).toBe('Rattata (Lv. 11) is back in your party. Paid ₽300.');
  // Storage: two values in one sentence.
  const store = ready(createMonster('Pikachu', 12), createMonster('Rattata', 9));
  store.box.push(createMonster('Abra', 10));
  expect(swapBox(store, 0, 1).text).toBe('Abra joined the party; Rattata went to storage.');
  expect(hideoutHint(createGame())).toBe('Visit the Rocket guarding the poster inside Celadon’s Game Corner.');
});

test('names inside the sentences of the gym rooms and the quests are references, not typed out', () => {
  expect(worldCopy('gymPewter.plate')).toBe(
    'Pewter City SloppyMon Gym. Leader: Brock, the trainer as steady as stone. Winners so far: Blue.',
  );
  expect(storyCopy('game.dexReceived')).toBe(
    'Oak unpacked your parcel: fresh field journals! You received a Sloppydex and 8 Sloppy Balls. Weaken wild SloppyMon to catch them. Scout Route 2 for a Mankey before Pewter Gym.',
  );
  expect(fighters('gym-pewter').ren.text).toBe(
    'Rock and Ground together! Let us see what your Pikachu’s sparks do against that.',
  );
  renamed(() => {
    expect(worldCopy('gymPewter.plate')).toBe(
      'Slate City SloppyMon Arena. Leader: Flint, the trainer as steady as stone. Winners so far: Blue.',
    );
    expect(worldCopy('gymPewter.guide')).toContain('Flint’s SloppyMon are rock and ground: your Sparky’s sparks');
    expect(worldCopy('trainers.pewterLiamBefore')).toBe(
      'Hold it! Nobody walks up to Flint without getting past me first.',
    );
    expect(storyCopy('game.dexReceived')).toContain('You received a Fieldbook and 8 Catch Balls.');
    expect(storyCopy('game.dexReceived')).toContain('before Slate Arena.');
    expect(battleCopy('battle.noBalls')).toBe('No Catch Balls left. Buy more at a Sloppy Mart.');
    expect(battleCopy('centerVisit.loading')).toBe('Placing Catch Balls');
  });
  // A trainer keeps the ID a save remembers; only the words follow the catalog.
  expect(fighters('gym-pewter').liam).toMatchObject({ id: 'gym-pewter:liam', name: 'Camper Liam' });
});

test('the lead of a move is the start of its line, before and after a rename', () => {
  const check = () => {
    const game = ready(createMonster('Squirtle', 60));
    interact(game, 'gym-pewter');
    const beats = battleAction(game, { type: 'move', index: 0 }, steady).beats.filter((b) => b.kind === 'move');
    expect(beats.length).toBeGreaterThan(0);
    for (const beat of beats) expect(beat.text.startsWith(lead(beat))).toBe(true);
    return lead(beats[0]);
  };
  expect(check()).toBe('Squirtle used Surf.');
  expect(renamed(check)).toBe('Shelly used Wave.');
  expect(lead({ kind: 'ball' })).toBe('You threw a Sloppy Ball!');
  expect(lead({ kind: 'heal', cause: 'drain', side: 'own', own: { species: 'Pikachu' } })).toBe(
    'Energy returned to Pikachu.',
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
    location: 'Sloppy Flute encounter',
  });
  expect(slate({ kind: 'wild', opponentId: 'legendary-mew', enemy }).category).toBe('Special encounter');
  expect(slate({ kind: 'trainer', opponentId: 'gym-pewter', trainer: 'Brock', enemy })).toMatchObject({
    category: 'Gym Leader',
    location: 'Pewter Gym',
    detail: 'Pikachu · Lv. 6',
  });
  expect(slate({ kind: 'trainer', opponentId: 'league-lorelei', trainer: 'Lorelei', enemy }).category).toBe('Elite Four');
  expect(slate({ kind: 'trainer', opponentId: 'league-champion', trainer: 'Champion Blue', enemy }).category).toBe(
    'Champion battle',
  );
  expect(slate({ kind: 'trainer', opponentId: 'blue', trainer: 'Blue', enemy }).category).toBe('Rival battle');
  expect(slate({ kind: 'trainer', opponentId: 'jessie', trainer: 'Jessie & James', enemy }).category).toBe('Team Rocket');
  expect(slate({ kind: 'trainer', opponentId: 'test', trainer: 'Lass Iris', enemy }).category).toBe('Trainer battle');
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
  const terms = ['sloppymon', 'pokemon', 'pokeBall', 'pokedex', 'pokeMart', 'rocket', 'kanto', 'hallOfFame', 'eliteFour', 'champion', 'gym', 'trainer', 'league', 'professor', 'currency'];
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
