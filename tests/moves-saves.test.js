// Saves and the complete move rules. A creature in a save keeps the moves it was saved with; a
// fight saved in any turn state (gathering a move, recharging, locked in, behind a substitute,
// …) reads back byte for byte and goes on exactly as it would have; a save from before these
// rules loads with its fight intact and the newer fields at their neutral values.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { MOVES } from '../src/core/content.js';
import { VERSION, createGame, createMonster, moveSlot } from '../src/core/state.js';
import { battleAction, freshVol, startBattle } from '../src/core/battle.js';
import { deserialize, serialize } from '../src/core/save.js';
import { movesAt } from '../src/core/learnsets.js';
import { asWrittenToday, seeded } from './fixtures/pilot.js';

const reload = (state) => deserialize(serialize(state));
const names = (mon) => mon.moves.map((m) => m.name);
function fight(heroMoves, foeMoves, { hero = 'Snorlax', foe = 'Snorlax', level = 18 } = {}) {
  const state = createGame();
  state.flags.dex = true;
  state.dex = { seen: [hero], caught: [hero] };
  state.party = [createMonster(hero, level)];
  state.party[0].moves = heroMoves.map((id) => moveSlot(id));
  const other = createMonster(foe, 18);
  other.moves = foeMoves.map((id) => moveSlot(id));
  startBattle(state, 'wild', [other], 'meadow');
  return state;
}
const act = (state, rng = () => 0.5, index = 0) => battleAction(state, { type: 'move', index }, rng);

describe('a creature keeps its moves', () => {
  test('moves an older edition gave are kept as they are, in order, with their PP; numbers come from the table', () => {
    // A Pikachu of level 20 as the earlier move lists made it, and as a player had used it.
    const state = createGame(),
      raw = JSON.parse(serialize(state));
    raw.party[0].level = 20;
    raw.party[0].moves = [
      { name: 'Thunderbolt', type: 'electric', power: 90, category: 'special', accuracy: 100, pp: 3, maxPp: 15 },
      { name: 'Quick Attack', type: 'normal', power: 40, category: 'physical', accuracy: 100, pp: 30, maxPp: 30 },
      { name: 'Thunder Wave', type: 'electric', power: 0, category: 'status', accuracy: 100, pp: 15, maxPp: 15 },
      { name: 'Swift', type: 'normal', power: 60, category: 'physical', accuracy: 100, pp: 20, maxPp: 20 },
    ];
    const back = deserialize(JSON.stringify(raw)),
      mon = back.party[0];
    expect(names(mon)).toEqual(['Thunderbolt', 'Quick Attack', 'Thunder Wave', 'Swift']);
    expect(names(mon)).not.toEqual(movesAt('Pikachu', 20)); // not what its species would be given today
    expect(mon.moves.map((m) => m.pp)).toEqual([3, 30, 15, 20]);
    // Power, accuracy and the PP limit are the table's, never the save's.
    expect(mon.moves[0]).toEqual({ ...moveSlot('Thunderbolt'), pp: 3 });
    expect(mon.moves[0].power).toBe(MOVES.Thunderbolt.power);
    expect(mon.moves[3].power).toBe(MOVES.Swift.power);
    // Written back and read again, nothing moves.
    expect(serialize(deserialize(serialize(back)))).toBe(serialize(back));
    // The box and the Day Care keep theirs too.
    raw.box = [{ ...raw.party[0], species: 'Pidgey', level: 9, moves: [{ name: 'Wing Attack', pp: 2 }, { name: 'Gust', pp: 99 }] }];
    raw.dex.caught.push('Pidgey');
    const boxed = deserialize(JSON.stringify(raw)).box[0];
    expect(boxed.moves.map((m) => [m.name, m.pp])).toEqual([['Wing Attack', 2], ['Gust', MOVES.Gust.maxPp]]);
  });
  test('a list that cannot be read falls back to what the species knows; a move the rules do not know is dropped', () => {
    const raw = JSON.parse(serialize(createGame()));
    raw.party[0].level = 12;
    for (const bad of [undefined, null, 'x', [], [{ name: 'No Such Move', pp: 1 }], [{ name: 'Struggle', pp: 1 }], [{}]]) {
      raw.party[0].moves = bad;
      expect(names(deserialize(JSON.stringify(raw)).party[0])).toEqual(movesAt('Pikachu', 12));
    }
    raw.party[0].moves = [{ name: 'Surf', pp: 5 }, { name: 'No Such Move', pp: 1 }, { name: 'Surf', pp: 9 }, { name: 'Growl', pp: -4 }, { name: 'Fly' }, { name: 'Cut' }, { name: 'Flash' }];
    expect(deserialize(JSON.stringify(raw)).party[0].moves.map((m) => [m.name, m.pp])).toEqual([
      ['Surf', 5],
      ['Growl', 0], // a PP below nothing is nothing
      ['Fly', MOVES.Fly.maxPp],
      ['Cut', MOVES.Cut.maxPp],
    ]);
  });
  test('the format has only grown: the same version, the new conditions kept, a newer edition refused', () => {
    expect(VERSION).toBe(2);
    const state = createGame();
    for (const [status, turns] of [['burn', 0], ['freeze', 0], ['sleep', 7]]) {
      Object.assign(state.party[0], { status, sleepTurns: turns });
      expect(reload(state).party[0]).toMatchObject({ status, sleepTurns: turns });
    }
    expect(deserialize(JSON.stringify({ ...JSON.parse(serialize(state)), version: VERSION + 1 }))).toBeNull();
  });
});

describe('a fight saved in the middle', () => {
  test('a fight from before these rules resumes with neutral states', () => {
    const fixture = readFileSync(new URL('fixtures/pre-locales-save.json', import.meta.url), 'utf8').trim(),
      state = deserialize(fixture);
    expect(state.battle.playerVol).toEqual(freshVol());
    expect(state.battle.enemyVol).toEqual(freshVol());
    expect(state.battle.coins).toBe(0);
    expect(state.battle.playerStages).toEqual({ attack: 0, defense: 0, special: 0, speed: 0, accuracy: 0, evasion: 0 });
    expect(JSON.parse(serialize(state))).toEqual(asWrittenToday(JSON.parse(fixture)));
    // Its creatures still have the moves they were saved with, and the fight goes on.
    expect(names(state.party[0])).toEqual(['Thunder Shock', 'Quick Attack', 'Growl']);
    expect(names(state.battle.enemy)).toEqual(['Low Kick', 'Scratch', 'Leer']);
    const r = battleAction(state, { type: 'move', index: 1 }, () => 0.5);
    expect(r.ok).toBe(true);
    expect(r.beats.some((b) => b.move === 'Quick Attack')).toBe(true);
    // A fight object with no states at all (a hand-built one) is given them when it is played.
    const bare = fight(['Scratch'], ['Harden']);
    delete bare.battle.playerVol;
    delete bare.battle.enemyVol;
    delete bare.battle.coins;
    delete bare.battle.playerStages.accuracy;
    expect(act(bare).ok).toBe(true);
    expect(Object.keys(bare.battle.playerVol)).toEqual(Object.keys(freshVol()));
  });
  // Each case reaches a turn state by real turns, saves there, and compares the two fights.
  const cases = {
    'gathering Solar Beam': [['Solar Beam'], ['Harden'], 1, (b) => expect(b.playerVol.charging).toBe('Solar Beam')],
    'up in the air with Fly': [['Fly'], ['Scratch'], 1, (b) => expect(b.playerVol).toMatchObject({ charging: 'Fly', away: true })],
    'the opponent underground': [['Harden'], ['Dig'], 1, (b) => expect(b.enemyVol).toMatchObject({ charging: 'Dig', away: true })],
    'recharging after Hyper Beam': [['Hyper Beam'], ['Harden'], 1, (b) => expect(b.playerVol.recharge).toBe(true)],
    'locked into Thrash': [['Thrash'], ['Harden'], 2, (b) => expect(b.playerVol).toMatchObject({ lock: 'thrash', lockMove: 'Thrash' })],
    'binding with Wrap': [['Wrap'], ['Scratch'], 1, (b) => expect(b.playerVol).toMatchObject({ lock: 'trap', lockMove: 'Wrap' })],
    'bound by Wrap': [['Harden'], ['Wrap'], 1, (b) => expect(b.enemyVol.lock).toBe('trap')],
    'storing energy with Bide': [['Bide'], ['Scratch'], 2, (b) => expect(b.playerVol.lock).toBe('bide')],
    'in a Rage': [['Rage'], ['Scratch'], 2, (b) => expect(b.playerVol).toMatchObject({ lock: 'rage' })],
    'behind a Substitute': [['Substitute'], ['Scratch'], 1, (b) => expect(b.playerVol.substitute).toBeGreaterThan(0)],
    'behind Reflect and Light Screen': [['Reflect', 'Light Screen'], ['Scratch'], 2, (b) => expect(b.playerVol).toMatchObject({ reflect: true, lightScreen: true })],
    'in Mist and pumped': [['Mist', 'Focus Energy'], ['Growl'], 2, (b) => expect(b.playerVol).toMatchObject({ mist: true, focus: true })],
    'with a move disabled': [['Disable'], ['Scratch', 'Harden'], 1, (b) => expect(b.enemyVol.disabled).toBeTruthy()],
    'confused and seeded': [['Confuse Ray', 'Leech Seed'], ['Harden'], 2, (b) => expect(b.enemyVol.seeded && b.enemyVol.confused > 0).toBe(true)],
    'badly poisoned': [['Toxic'], ['Harden'], 2, (b) => expect(b.enemyVol.toxic).toBeGreaterThan(1)],
    'with a mimicked move': [['Mimic', 'Scratch'], ['Harden'], 1, (b, s) => expect([b.playerVol.mimic, s.party[0].moves[0].name]).toEqual([0, 'Harden'])],
    'with a converted type': [['Conversion'], ['Harden'], 1, (b, s) => expect([b.playerVol.converted, s.party[0].types]).toEqual([['ghost', 'poison'], ['ghost', 'poison']]), { foe: 'Gastly' }],
    'with stages of accuracy and evasion': [['Double Team', 'Sand Attack'], ['Harden'], 2, (b) => expect([b.playerStages.evasion, b.enemyStages.accuracy]).toEqual([1, -1])],
    'with coins on the floor': [['Pay Day'], ['Harden'], 1, (b) => expect(b.coins).toBe(36)],
    'frozen and burned': [['Harden'], ['Harden'], 1, (b, s) => expect([s.party[0].status, b.enemy.status]).toEqual(['freeze', 'burn']), { before: (s) => ((s.party[0].status = 'freeze'), (s.battle.enemy.status = 'burn')) }],
    'transformed, and not a Ditto': [['Transform'], ['Scratch', 'Harden'], 1, (b, s) => expect(s.party[0].form.species).toBe('Snorlax'), { hero: 'Mew' }],
  };
  for (const [what, [heroMoves, foeMoves, turns, check, options = {}]] of Object.entries(cases))
    test(`${what}: byte for byte, and the same fight afterwards`, () => {
      const state = fight(heroMoves, foeMoves, options);
      options.before?.(state);
      // A number on which every move of the setup lands and nothing else happens by luck.
      for (let i = 0; i < turns; i++) expect(act(state, () => 0.5, Math.min(i, heroMoves.length - 1)).ok).toBe(true);
      expect(state.battle, 'the fight is still on').not.toBeNull();
      check(state.battle, state);
      const saved = serialize(state),
        loaded = deserialize(saved);
      expect(loaded).not.toBeNull();
      expect(serialize(loaded)).toBe(saved);
      expect(loaded).toEqual(state);
      // Played on with the same numbers, the two fights tell the same story to the end.
      const a = seeded(5),
        b = seeded(5);
      for (let i = 0; i < 12 && state.battle; i++) {
        const mine = battleAction(state, { type: 'move', index: 0 }, a),
          theirs = battleAction(loaded, { type: 'move', index: 0 }, b);
        expect(theirs).toEqual(mine);
      }
      expect(serialize(loaded)).toBe(serialize(state));
    });
  test('what a save cannot vouch for is neutral: states are checked key by key', () => {
    const state = fight(['Scratch'], ['Harden']);
    act(state);
    const raw = JSON.parse(serialize(state));
    raw.battle.playerVol = { confused: 99, seeded: 'yes', toxic: 4, charging: 'Scratch', away: true, lock: 'dance', lockMove: 'Thrash', substitute: 1e9, disabled: 'Surf', mimic: 7, converted: ['steel'], lastMove: 'No Such Move', hurt: -5, hurtBy: 'steel', extra: 1 };
    raw.battle.enemyVol = 'nonsense';
    raw.battle.coins = -40;
    raw.battle.playerStages.accuracy = 99;
    const back = deserialize(JSON.stringify(raw)).battle;
    expect(back.playerVol).toEqual({ ...freshVol(), confused: 5, substitute: Math.floor(state.party[0].maxHp / 4) + 1 }); // a quarter of its HP and one more at most
    expect(back.enemyVol).toEqual(freshVol());
    expect(back.coins).toBe(0);
    expect(back.playerStages.accuracy).toBe(6);
    expect(Object.keys(back.playerVol)).toEqual(Object.keys(freshVol()));
  });
  test('a fight that cannot be kept leaves nothing borrowed behind', () => {
    const state = fight(['Mimic', 'Scratch'], ['Harden']);
    act(state);
    expect(names(state.party[0])).toEqual(['Harden', 'Scratch']);
    const raw = JSON.parse(serialize(state));
    raw.battle.opponentId = 'no-such-fight';
    const back = deserialize(JSON.stringify(raw));
    expect(back.battle).toBeNull();
    expect(back.party[0].moves.map((m) => [m.name, m.pp])).toEqual([['Mimic', MOVES.Mimic.maxPp - 1], ['Scratch', MOVES.Scratch.maxPp]]);
    // The same for a copied form: it is itself again, with its own moves.
    const mew = fight(['Transform', 'Psychic'], ['Harden'], { hero: 'Mew' });
    act(mew);
    const lost = JSON.parse(serialize(mew));
    lost.battle.opponentId = 'no-such-fight';
    const plain = deserialize(JSON.stringify(lost)).party[0];
    expect(plain.form).toBeUndefined();
    expect(plain.moves.map((m) => [m.name, m.pp])).toEqual([['Transform', MOVES.Transform.maxPp - 1], ['Psychic', MOVES.Psychic.maxPp]]);
    expect(plain.types).toEqual(['psychic']);
  });
});
