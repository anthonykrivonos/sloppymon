// Every effect family of the 165 moves, at cases worked out by hand. The source of each
// expected number is the original Yellow's own arithmetic (engine/battle/core.asm and
// engine/battle/effects.asm of the public disassembly at the pinned commit), written out in
// the comment beside it: with level 50, an attacking stat of 100 and a defending stat of 100,
//   damage = floor(floor(22 * power * 100 / 100) / 50) + 2          (22 = floor(2 * 50 / 5) + 2)
// then +50% for the same type, then the type chart, then the roll: floor(damage * R / 255) with
// R from 217 to 255. A fixed number given as the random source picks R = 217 + floor(n * 39).
import { describe, expect, test } from 'bun:test';
import { MOVES } from '../src/core/content.js';
import { createGame, createMonster, moveSlot } from '../src/core/state.js';
import { battleAction, estimateDamage, forcedMove, freshVol, isLocked, startBattle, usableSlots } from '../src/core/battle.js';
import { blow, critChance, critThreshold, hitPercent, setDamage, staged, turnSpeed } from '../src/core/strike.js';
import { registerTrainer } from '../src/core/content.js';
import * as N from '../src/locales/names/index.js';

const BODY = { level: 50, attack: 100, defense: 100, special: 100, hp: 300, maxHp: 300, types: [] };
registerTrainer({ id: 'test-rules-ace', name: 'Ace Rule', team: [['Snorlax', 50]] });
/**
 * A fight between two plain bodies: level 50, every stat 100, 300 HP, no type (so no same-type
 * bonus unless a test gives one). The partner is the faster. The opponent's one move is Harden
 * unless a test names others, and its defense stage is put back before every turn.
 */
function duel({ hero = {}, foe = {}, moves = ['Scratch'], foeMoves = ['Harden'], trainer = false } = {}) {
  const state = createGame(),
    a = Object.assign(createMonster('Snorlax', 50), BODY, { speed: 200, types: [] }, hero),
    b = Object.assign(createMonster('Snorlax', 50), BODY, { speed: 50, types: [] }, foe);
  a.moves = moves.map((id) => moveSlot(id));
  b.moves = foeMoves.map((id) => moveSlot(id));
  state.flags.dex = true;
  state.money = 0;
  state.party = [a];
  startBattle(state, trainer ? 'test-rules-ace' : 'wild', [b]);
  const battle = state.battle;
  return {
    state,
    hero: a,
    foe: b,
    get b() {
      return state.battle ?? battle;
    },
    turn(rng = 0.5, index = 0) {
      if (state.battle && foeMoves[0] === 'Harden') state.battle.enemyStages.defense = 0;
      for (const slot of b.moves) slot.pp = slot.maxPp;
      return battleAction(state, { type: 'move', index }, typeof rng === 'function' ? rng : () => rng);
    },
  };
}
const own = (r, kind = 'move') => r.beats.filter((b) => b.side === 'own' && b.kind === kind);
const theirs = (r, kind = 'move') => r.beats.filter((b) => b.side === 'foe' && b.kind === kind);
const name = (id) => N.speciesName(id);
const SNOR = name('Snorlax');

describe('damage', () => {
  test('the formula, the roll, the same-type bonus and the type chart', () => {
    // Scratch, power 40: floor(880 / 50) + 2 = 19. Rolls: floor(19 * 217 / 255) = 16 … 19.
    expect(own(duel().turn(0))[0].damage).toBe(16);
    expect(own(duel().turn(0.5))[0].damage).toBe(17); // R = 236: floor(19 * 236 / 255)
    expect(blow({ ...BODY }, { ...BODY }, MOVES.Scratch)).toBe(19);
    // The same type: 19 + floor(19 / 2) = 28; at R = 236, floor(28 * 236 / 255) = 25.
    expect(own(duel({ hero: { types: ['normal'] } }).turn(0.5))[0].damage).toBe(25);
    // Water Gun, power 40, on Fire: 19 * 2 = 38; on Fire and Rock: 76; on Water: floor(19 / 2) = 9.
    const gun = (types) => blow({ ...BODY }, { ...BODY, types }, MOVES['Water Gun']);
    expect([gun(['fire']), gun(['fire', 'rock']), gun(['water']), gun(['water', 'grass'])]).toEqual([38, 76, 9, 4]);
    // What the type chart leaves nothing of is told as no effect, and costs the PP.
    const ghost = duel({ foe: { types: ['ghost'] } }),
      r = ghost.turn();
    expect(own(r)[0]).toMatchObject({ result: 'none' });
    expect(r.text).toContain(`It had no effect on ${SNOR}.`);
    expect(ghost.hero.moves[0].pp).toBe(MOVES.Scratch.maxPp - 1);
    // Stats above 255 are both quartered first: 300 against 100 is 75 against 25,
    // floor(22 * 40 * 75 / 25 / 50) + 2 = 54.
    expect(blow({ ...BODY, attack: 300 }, { ...BODY }, MOVES.Scratch)).toBe(54);
    // Special moves read Special on both sides.
    expect(blow({ ...BODY, special: 200 }, { ...BODY, special: 50 }, MOVES['Water Gun'])).toBe(72); // floor(22*40*200/50/50)+2
    expect(blow({ ...BODY, attack: 200 }, { ...BODY, defense: 50 }, MOVES['Water Gun'])).toBe(19);
  });
  test('critical hits: the rate from base Speed, the sharp moves, a doubled level and bare stats', () => {
    // Snorlax has base Speed 30: floor(30 / 2) = 15 of 256. A sharp move has eight times that.
    expect(critThreshold('Snorlax', MOVES.Scratch)).toBe(15);
    expect(critThreshold('Snorlax', MOVES.Slash)).toBe(120);
    expect(critThreshold('Electrode', MOVES.Scratch)).toBe(70); // base Speed 140
    expect(critThreshold('Electrode', MOVES.Slash)).toBe(255); // capped
    expect(critChance('Snorlax', MOVES.Scratch)).toBeCloseTo(15 / 256, 10);
    // In a fight: the number drawn must reach 1 - 15/256 = 0.9414…
    const hit = (rng, move = 'Scratch') => own(duel({ moves: [move] }).turn(rng))[0];
    expect(hit(0.94).crit).toBeUndefined();
    expect(hit(0.942)).toMatchObject({ crit: true, damage: 34 }); // level 100: floor(1680/50)+2 = 35, R = 253
    expect(hit(0.5, 'Slash').crit).toBeUndefined();
    expect(hit(0.54, 'Slash').crit).toBe(true); // 1 - 120/256 = 0.531…
    expect(duel().turn(0.95).text).toContain(`${SNOR} used ${N.moveName('Scratch')}. A critical hit! ${SNOR} lost`);
    // Bare stats: no stage, no burn, no Reflect.
    const a = { ...BODY, status: 'burn' };
    expect(blow(a, { ...BODY }, MOVES.Scratch, { crit: true, aStages: { attack: -6 }, dStages: { defense: 6 }, screens: { reflect: true } })).toBe(35);
    // Focus Energy: four times the rate (the original's slip made it a quarter; not reproduced).
    expect(critThreshold('Snorlax', MOVES.Scratch, true)).toBe(60);
    const pumped = duel({ moves: ['Focus Energy', 'Scratch'] });
    expect(pumped.turn(0.5, 0).text).toContain(`${SNOR} is getting pumped.`);
    expect(own(pumped.turn(0.8, 1))[0].crit).toBe(true); // 1 - 60/256 = 0.766
    expect(own(duel().turn(0.8))[0].crit).toBeUndefined();
  });
  test('stat stages, their limits and the 999 cap', () => {
    expect([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((n) => staged(100, n))).toEqual([25, 28, 33, 40, 50, 66, 100, 150, 200, 250, 300, 350, 400]);
    expect(staged(600, 6)).toBe(999);
    expect(staged(1, -6)).toBe(1);
    // Swords Dance: +2 Attack is 200 against 100: floor(22*40*200/100/50) + 2 = 37.
    const sword = duel({ moves: ['Swords Dance', 'Scratch'] });
    expect(sword.turn(0.5, 0).text).toBe(`${SNOR} used ${N.moveName('Swords Dance')}. ${SNOR}’s attack rose sharply. ${SNOR} used ${N.moveName('Harden')}. ${SNOR}’s defense rose.`);
    expect(blow(sword.hero, sword.foe, MOVES.Scratch, { aStages: sword.b.playerStages })).toBe(37);
    for (let i = 0; i < 3; i++) sword.turn(0.5, 0);
    expect(sword.b.playerStages.attack).toBe(6);
    expect(own(sword.turn(0.5, 0))[0]).toMatchObject({ result: 'stat', change: 0 });
    // Accuracy and evasion are stages too: one stage is 66 in 100 (floor(100 * 66 / 100)).
    expect(hitPercent(MOVES.Scratch, -1, 0)).toBe(66);
    expect(hitPercent(MOVES.Scratch, 0, 1)).toBe(66);
    expect(hitPercent(MOVES.Scratch, 0, 6)).toBe(25);
    expect(hitPercent(MOVES.Scratch, -6, 6)).toBe(6); // floor(25 * 25 / 100)
    expect(hitPercent(MOVES.Scratch, 6, 6)).toBe(100); // floor(400 * 25 / 100)
    expect(hitPercent(MOVES.Hypnosis, 1, 0)).toBe(90); // floor(60 * 150 / 100)
    const team = duel({ moves: ['Double Team', 'Splash'], foeMoves: ['Scratch'] });
    team.turn(0.5, 0);
    expect(team.b.playerStages.evasion).toBe(1);
    expect(theirs(team.turn(0.66, 1))[0].result).toBe('miss'); // 66 is not under 66
    expect(theirs(team.turn(0.65, 1))[0].result).toBe('hit');
    const sand = duel({ moves: ['Sand Attack'], foeMoves: ['Scratch'] });
    sand.turn(0.5);
    expect(sand.b.enemyStages.accuracy).toBe(-1);
  });
  test('a burn halves a physical blow, Reflect and Light Screen double the defending stat', () => {
    // Attack 50 against 100: floor(22*40*50/100/50) + 2 = 10. A special move is untouched.
    expect(blow({ ...BODY, status: 'burn' }, { ...BODY }, MOVES.Scratch)).toBe(10);
    expect(blow({ ...BODY, status: 'burn' }, { ...BODY }, MOVES['Water Gun'])).toBe(19);
    // Defense 200: also 10. Reflect is physical only, Light Screen special only.
    expect(blow({ ...BODY }, { ...BODY }, MOVES.Scratch, { screens: { reflect: true } })).toBe(10);
    expect(blow({ ...BODY }, { ...BODY }, MOVES.Scratch, { screens: { lightScreen: true } })).toBe(19);
    expect(blow({ ...BODY }, { ...BODY }, MOVES['Water Gun'], { screens: { lightScreen: true } })).toBe(10);
    const wall = duel({ moves: ['Reflect'], foeMoves: ['Scratch'] });
    expect(wall.turn(0.999).text).toContain(`${SNOR} gained armor.`);
    expect(wall.b.playerVol.reflect).toBe(true);
    wall.hero.hp = 300;
    expect(theirs(wall.turn(0.5))[0].damage).toBe(Math.floor((10 * 236) / 255)); // 9
    expect(own(wall.turn(0.5))[0].result).toBe('fail'); // it is already up
    const screen = duel({ moves: ['Light Screen'], foeMoves: ['Water Gun'] });
    expect(screen.turn(0.5).text).toContain(`${SNOR} is protected against special attacks.`);
    expect(screen.b.playerVol.lightScreen).toBe(true);
  });
});

describe('moves that strike more than once', () => {
  test('two to five blows of the same damage, one beat each, and a count', () => {
    // Fury Attack, power 15: floor(330 / 50) + 2 = 8 a blow at the top of the roll.
    // The numbers a use asks for, in order: does it land, is it critical, the roll, how many.
    const blows = (pick) => {
      let n = 0;
      const d = duel({ moves: ['Fury Attack'] }),
        r = d.turn(() => (n++ === 3 ? pick : n === 3 ? 0.999 : 0));
      return { r, hits: own(r), d };
    };
    // Eighths: three for two blows, three for three, one for four, one for five.
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((i) => blows((i + 0.5) / 8).hits.length)).toEqual([2, 2, 2, 3, 3, 3, 4, 5]);
    const five = blows(0.99);
    expect(five.hits.map((b) => [b.hit, b.of, b.damage])).toEqual([[1, 5, 8], [2, 5, 8], [3, 5, 8], [4, 5, 8], [5, 5, 8]]);
    expect(five.d.foe.hp).toBe(300 - 40);
    expect(five.r.events.slice(0, 6)).toEqual([
      `${SNOR} used ${N.moveName('Fury Attack')}. ${SNOR} lost 8 HP.`,
      `${SNOR} strikes again. ${SNOR} lost 8 HP.`,
      `${SNOR} strikes again. ${SNOR} lost 8 HP.`,
      `${SNOR} strikes again. ${SNOR} lost 8 HP.`,
      `${SNOR} strikes again. ${SNOR} lost 8 HP.`,
      'It hit 5 times.',
    ]);
    // It stops when the target is down, and says how often it did hit.
    let n = 0;
    const short = duel({ moves: ['Fury Attack'], foe: { hp: 9 } }),
      r = short.turn(() => (n++ === 0 || n === 2 ? 0 : 0.999)); // it lands, no critical hit, the top of the roll, five blows
    expect(own(r).map((b) => b.damage)).toEqual([8, 1]);
    expect(r.events[2]).toBe('It hit 2 times.');
    expect(r.outcome).toBe('won');
  });
  test('Double Kick and Bonemerang strike twice; Twineedle twice and may poison', () => {
    // Double Kick, power 30: floor(660 / 50) + 2 = 15 a blow; R = 236 gives 13.
    const kick = duel({ moves: ['Double Kick'] }),
      r = kick.turn(0.5);
    expect(own(r).map((b) => b.damage)).toEqual([13, 13]);
    expect(r.text).toContain('It hit 2 times.');
    expect(own(duel({ moves: ['Bonemerang'] }).turn(0.5))).toHaveLength(2);
    // Twineedle, 20 in 100: the number must reach 0.8.
    const sting = (rng) => {
      const d = duel({ moves: ['Twineedle'] });
      d.turn(rng);
      return d.foe.status;
    };
    expect(sting(0.79)).toBeNull();
    expect(sting(0.8)).toBe('poison');
    const safe = duel({ moves: ['Twineedle'], foe: { types: ['poison'] } });
    safe.turn(0.9);
    expect(safe.foe.status).toBeNull(); // a Poison type is never poisoned
  });
});

describe('two-turn moves', () => {
  test('a turn to gather with its own line, then the strike; the PP is spent once', () => {
    const sun = duel({ moves: ['Solar Beam'] });
    const first = sun.turn(0.5);
    expect(own(first)[0]).toMatchObject({ result: 'charge', move: 'Solar Beam' });
    expect(first.events[0]).toBe(`${SNOR} used ${N.moveName('Solar Beam')}. ${SNOR} took in sunlight.`);
    expect(sun.foe.hp).toBe(300);
    expect(sun.hero.moves[0].pp).toBe(MOVES['Solar Beam'].maxPp - 1);
    expect([forcedMove(sun.b.playerVol), isLocked(sun.b.playerVol)]).toEqual(['Solar Beam', true]);
    // Whatever is chosen now, the move goes on: the original shows no menu.
    const second = battleAction(sun.state, { type: 'run' }, () => 0.5);
    // Power 120: floor(2640 / 50) + 2 = 54; R = 236 gives 49.
    expect(own(second)[0]).toMatchObject({ result: 'hit', move: 'Solar Beam', damage: 49 });
    expect(sun.hero.moves[0].pp).toBe(MOVES['Solar Beam'].maxPp - 1);
    expect(isLocked(sun.b.playerVol)).toBe(false);
    for (const [move, line] of [['Razor Wind', 'made a whirlwind'], ['Skull Bash', 'lowered its head'], ['Sky Attack', 'is glowing'], ['Fly', 'flew up high'], ['Dig', 'dug a hole']])
      expect(duel({ moves: [move] }).turn(0.5).events[0]).toBe(`${SNOR} used ${N.moveName(move)}. ${SNOR} ${line}.`);
  });
  test('Fly and Dig are out of reach on the first turn, except for Swift', () => {
    for (const move of ['Fly', 'Dig']) {
      const up = duel({ moves: [move], foeMoves: ['Scratch'] }),
        r = up.turn(0);
      expect(up.b.playerVol.away).toBe(true);
      expect(theirs(r)[0].result).toBe('miss');
      expect(up.hero.hp).toBe(300);
      up.turn(0);
      expect(up.b.playerVol.away).toBe(false);
      expect(up.hero.hp).toBeLessThan(300); // back in reach on the turn it strikes
    }
    const swift = duel({ moves: ['Fly'], foeMoves: ['Swift'] });
    expect(theirs(swift.turn(0.5))[0].result).toBe('hit');
    // Asleep, frozen or too paralysed, it comes down.
    const down = duel({ moves: ['Fly'] });
    down.turn(0.5);
    down.hero.status = 'paralysis';
    down.turn(0);
    expect([down.b.playerVol.away, down.b.playerVol.charging]).toEqual([false, null]);
  });
  test('Hyper Beam: the turn after it lands is spent recharging, unless it knocked the target out', () => {
    const beam = duel({ moves: ['Hyper Beam'] }),
      r1 = beam.turn(0.5);
    expect(own(r1)[0].damage).toBe(Math.floor((68 * 236) / 255)); // power 150: floor(3300/50) + 2 = 68
    expect(beam.b.playerVol.recharge).toBe(true);
    const r2 = beam.turn(0.5);
    expect(own(r2, 'stuck')[0]).toMatchObject({ cause: 'recharge' });
    expect(r2.events[0]).toBe(`${SNOR} must recharge.`);
    expect(own(r2)).toHaveLength(0);
    expect(beam.hero.moves[0].pp).toBe(MOVES['Hyper Beam'].maxPp - 1);
    expect(beam.b.playerVol.recharge).toBe(false);
    // A miss needs no recharge; neither does a knock-out.
    const missed = duel({ moves: ['Hyper Beam'] });
    missed.turn(0.95);
    expect(missed.b.playerVol.recharge).toBe(false);
    const ko = duel({ moves: ['Hyper Beam', 'Scratch'], foe: { hp: 5 }, trainer: true });
    ko.b.remaining.push(createMonster('Rattata', 5));
    ko.b.total = 2;
    ko.turn(0.5);
    expect(ko.b.playerVol.recharge).toBe(false);
  });
});

describe('damage that is set, and knock-outs', () => {
  test('Sonic Boom 20, Dragon Rage 40, the user’s level, half of what is left, and Psywave', () => {
    const dealt = (move, foe = {}, hero = {}) => own(duel({ moves: [move], foe, hero }).turn(0.5))[0].damage;
    expect(dealt('Sonic Boom')).toBe(20);
    expect(dealt('Dragon Rage')).toBe(40);
    expect(dealt('Seismic Toss')).toBe(50);
    expect(dealt('Night Shade')).toBe(50);
    expect(dealt('Seismic Toss', {}, { level: 23 })).toBe(23);
    expect(dealt('Super Fang', { hp: 201 })).toBe(100);
    expect(dealt('Super Fang', { hp: 1 })).toBe(1);
    // No type chart, no stats: immunities included, as in the original.
    expect(dealt('Sonic Boom', { types: ['ghost'], defense: 999 })).toBe(20);
    expect(dealt('Night Shade', { types: ['normal'] })).toBe(50);
    expect(dealt('Seismic Toss', { types: ['ghost'] })).toBe(50);
    // Psywave: 1 up to floor(1.5 * level) - 1 = 74 at level 50.
    expect([0, 0.5, 0.999].map((n) => setDamage({ level: 50 }, {}, MOVES.Psywave, n))).toEqual([1, 38, 74]);
    expect(setDamage({ level: 1 }, {}, MOVES.Psywave, 0.9)).toBe(1);
    // No critical hit on a set amount.
    expect(own(duel({ moves: ['Sonic Boom'] }).turn(0.99))[0].crit).toBeUndefined();
  });
  test('a one-hit knock-out takes everything, misses a faster target and respects the type chart', () => {
    const drill = duel({ moves: ['Horn Drill'] }),
      r = drill.turn(0.29);
    expect(own(r)[0]).toMatchObject({ result: 'hit', damage: 300 });
    expect(r.events[0]).toBe(`${SNOR} used ${N.moveName('Horn Drill')}. ${SNOR} lost 300 HP. A one-hit knock-out!`);
    expect(r.outcome).toBe('won');
    expect(own(duel({ moves: ['Horn Drill'] }).turn(0.31))[0].result).toBe('miss'); // 30 in 100
    expect(own(duel({ moves: ['Horn Drill'], hero: { speed: 49 } }).turn(0.1))[0].result).toBe('miss');
    expect(own(duel({ moves: ['Horn Drill'], foe: { types: ['ghost'] } }).turn(0.1))[0].result).toBe('none');
    expect(own(duel({ moves: ['Fissure'], foe: { types: ['flying'] } }).turn(0.1))[0].result).toBe('none');
    expect(own(duel({ moves: ['Guillotine'] }).turn(0.1))[0].damage).toBe(300);
  });
});

describe('what a blow costs or gives its user', () => {
  test('recoil, Struggle, a crash, a drain and Dream Eater', () => {
    // Take Down, power 90: floor(1980/50) + 2 = 41; R = 236 gives 37; a quarter of it is 9.
    const down = duel({ moves: ['Take Down'] }),
      r = down.turn(0.5);
    expect(own(r)[0].damage).toBe(37);
    expect(own(r, 'hurt')[0]).toMatchObject({ cause: 'recoil', amount: 9 });
    expect(down.hero.hp).toBe(291);
    // Struggle, power 50: 24, R = 236 gives 22; half of it is 11. No type: it touches a Ghost.
    const flail = duel({ foe: { types: ['ghost'] } });
    flail.hero.moves[0].pp = 0;
    const r2 = flail.turn(0.5);
    expect(own(r2)[0]).toMatchObject({ move: 'Struggle', damage: 22 });
    expect(own(r2, 'hurt')[0].amount).toBe(11);
    // Jump Kick that misses: the original's crash is 1 HP.
    const crash = duel({ moves: ['Jump Kick'] }),
      r3 = crash.turn(0.97);
    expect(own(r3)[0].result).toBe('miss');
    expect(own(r3, 'hurt')[0]).toMatchObject({ cause: 'crash', amount: 1 });
    expect(r3.events[1]).toBe(`${SNOR} kept going and crashed. It lost 1 HP.`);
    // Absorb, power 20: floor(440/50) + 2 = 10; R = 236 gives 9; half of it, rounded down, is 4.
    const sip = duel({ moves: ['Absorb'], hero: { hp: 100 } }),
      r4 = sip.turn(0.5);
    expect(own(r4)[0].damage).toBe(9);
    expect(own(r4, 'heal')[0]).toMatchObject({ cause: 'drain', amount: 4 });
    expect(sip.hero.hp).toBe(104);
    // Dream Eater only works on a sleeper. Power 100: 46, R = 236 gives 42; half is 21.
    const awake = duel({ moves: ['Dream Eater'], hero: { hp: 100 } });
    expect(own(awake.turn(0.5))[0].result).toBe('fail');
    const dream = duel({ moves: ['Dream Eater'], hero: { hp: 100 }, foe: { status: 'sleep', sleepTurns: 7 } }),
      r5 = dream.turn(0.5);
    expect(own(r5)[0].damage).toBe(42);
    expect(dream.hero.hp).toBe(121);
    expect(r5.events[1]).toBe(`${SNOR} ate the dream and restored 21 HP.`);
  });
  test('Self-Destruct and Explosion: the user faints and the target’s defense counts as half', () => {
    // Explosion, power 170, against Defense 50: floor(22*170*100/50/50) + 2 = 151.
    expect(blow({ ...BODY }, { ...BODY }, MOVES.Explosion)).toBe(151);
    const boom = duel({ moves: ['Explosion'] });
    boom.state.party.push(createMonster('Rattata', 5));
    const r = boom.turn(0.5);
    expect(own(r)[0].damage).toBe(Math.floor((151 * 236) / 255));
    expect(boom.hero.hp).toBe(0);
    expect(own(r, 'faint')).toHaveLength(1);
    expect(boom.b.active).toBe(1);
    // It goes off even when it misses.
    const dud = duel({ moves: ['Self-Destruct'], foe: { types: ['ghost'] } });
    expect(dud.turn(0.5).outcome).toBe('blackout');
  });
  test('Pay Day scatters twice the user’s level, and the winner picks it up', () => {
    const pay = duel({ moves: ['Pay Day'], foe: { hp: 30 } });
    expect(pay.turn(0.5).text).toContain('Coins scattered everywhere.');
    expect(pay.b.coins).toBe(100);
    const r = pay.turn(0.5);
    expect(r.outcome).toBe('won');
    expect(r.text).toContain(`You picked up ${N.term('currency')}200.`);
    expect(pay.state.money).toBe(200 + 10 + 2 * 50); // and the field stipend of a wild fight
  });
});

describe('conditions', () => {
  test('sleep lasts one to seven turns and waking takes the turn; Rest sleeps for two', () => {
    const sing = (n) => {
      const d = duel({ moves: ['Spore'], hero: { speed: 1 } }); // the slower: the sleeper has had its turn
      d.turn(n);
      return d.foe.sleepTurns;
    };
    expect([sing(0), sing(0.5), sing(0.999)]).toEqual([1, 4, 7]);
    const nap = duel({ moves: ['Scratch'], hero: { status: 'sleep', sleepTurns: 2 } });
    const r1 = nap.turn(0.5);
    expect(own(r1, 'stuck')[0].cause).toBe('sleep');
    expect(r1.events[0]).toBe(`${SNOR} is asleep.`);
    const r2 = nap.turn(0.5);
    expect(own(r2, 'stuck')[0].cause).toBe('wake');
    expect(r2.events[0]).toBe(`${SNOR} woke up.`);
    expect(own(r2)).toHaveLength(0); // the turn is gone
    expect(own(nap.turn(0.5))).toHaveLength(1);
    expect(nap.hero.moves[0].pp).toBe(MOVES.Scratch.maxPp - 1);
    const rest = duel({ moves: ['Rest'], hero: { hp: 40, status: 'poison' } });
    expect(rest.turn(0.5).events[0]).toBe(`${SNOR} used ${N.moveName('Rest')}. ${SNOR} fell asleep and restored 260 HP.`);
    expect([rest.hero.hp, rest.hero.status, rest.hero.sleepTurns]).toEqual([300, 'sleep', 2]);
    expect(own(duel({ moves: ['Rest'] }).turn(0.5))[0]).toMatchObject({ result: 'heal', amount: 0 });
    // A status move does nothing to a target that already has a status.
    expect(own(duel({ moves: ['Spore'], foe: { status: 'burn' } }).turn(0.5))[0].result).toBe('none');
  });
  test('poison and a burn take a sixteenth after the bearer’s own move; bad poison grows', () => {
    // 300 / 16 = 18.
    for (const status of ['poison', 'burn']) {
      const d = duel({ moves: ['Splash'], hero: { status } }),
        r = d.turn(0.5);
      expect(own(r, 'hurt')[0]).toMatchObject({ cause: status, amount: 18 });
      expect(d.hero.hp).toBe(282);
      // After its own move and before the opponent's: the order of the original.
      expect(r.beats.map((b) => `${b.side}:${b.kind}`)).toEqual(['own:move', 'own:hurt', 'foe:move']);
    }
    expect(duel({ moves: ['Splash'], hero: { status: 'burn' } }).turn(0.5).events[1]).toBe(`The burn cost ${SNOR} 18 HP.`);
    const toxic = duel({ moves: ['Toxic'], foeMoves: ['Splash'] });
    expect(toxic.turn(0.5).events[0]).toBe(`${SNOR} used ${N.moveName('Toxic')}. ${SNOR} was badly poisoned.`);
    expect(toxic.foe.status).toBe('poison');
    expect(toxic.foe.hp).toBe(300 - 18);
    toxic.turn(0.5);
    expect(toxic.foe.hp).toBe(300 - 18 - 36);
    toxic.turn(0.5);
    expect(toxic.foe.hp).toBe(300 - 18 - 36 - 54);
    // A Poison type cannot be poisoned; Toxic misses 15 times in 100.
    expect(own(duel({ moves: ['Toxic'], foe: { types: ['poison'] } }).turn(0.5))[0].result).toBe('none');
    expect(own(duel({ moves: ['Toxic'] }).turn(0.86))[0].result).toBe('miss');
  });
  test('paralysis: a quarter of the turns and a quarter of the speed; Thunder Wave and Ground', () => {
    const numb = (rng) => own(duel({ hero: { status: 'paralysis' } }).turn(rng), 'stuck').length;
    expect([numb(0.24), numb(0.25)]).toEqual([1, 0]);
    expect(turnSpeed({ speed: 200, status: 'paralysis' })).toBe(50);
    expect(turnSpeed({ speed: 200, status: 'paralysis' }, { speed: 2 })).toBe(100);
    const wave = duel({ moves: ['Thunder Wave'] });
    expect(wave.turn(0.5).events[0]).toBe(`${SNOR} used ${N.moveName('Thunder Wave')}. ${SNOR} was paralyzed.`);
    expect(own(duel({ moves: ['Thunder Wave'], foe: { types: ['ground'] } }).turn(0.5))[0].result).toBe('none');
    // In the original an Electric type can be paralysed by it, and a Ghost by Glare.
    expect(duel({ moves: ['Thunder Wave'], foe: { types: ['electric'] } }).turn(0.5).beats[0].result).toBe('status');
    expect(duel({ moves: ['Glare'], foe: { types: ['ghost'] } }).turn(0.5).beats[0].result).toBe('status');
    expect(duel({ moves: ['Stun Spore'], foe: { types: ['grass'] } }).turn(0.5).beats[0].result).toBe('status');
  });
  test('side effects: burn, freeze, paralysis and poison by their chances, never on the move’s own type', () => {
    const after = (move, rng, foe = {}) => {
      const d = duel({ moves: [move], foe });
      d.turn(rng);
      return d.foe.status;
    };
    // 10 in 100 needs a number of 0.9, 30 needs 0.7, 40 needs 0.6.
    expect([after('Flamethrower', 0.89), after('Flamethrower', 0.9)]).toEqual([null, 'burn']);
    expect([after('Ice Beam', 0.89), after('Ice Beam', 0.9)]).toEqual([null, 'freeze']);
    expect([after('Thunderbolt', 0.89), after('Thunderbolt', 0.9)]).toEqual([null, 'paralysis']);
    expect([after('Body Slam', 0.69), after('Body Slam', 0.7)]).toEqual([null, 'paralysis']);
    expect([after('Sludge', 0.59), after('Sludge', 0.6)]).toEqual([null, 'poison']);
    expect(after('Flamethrower', 0.95, { types: ['fire'] })).toBeNull();
    expect(after('Ice Beam', 0.95, { types: ['ice'] })).toBeNull();
    expect(after('Thunderbolt', 0.95, { types: ['electric'] })).toBeNull();
    expect(after('Body Slam', 0.95, { types: ['normal'] })).toBeNull();
    expect(after('Sludge', 0.95, { types: ['poison'] })).toBeNull();
    expect(after('Flamethrower', 0.95, { status: 'poison' })).toBe('poison');
    const burn = duel({ moves: ['Flamethrower'] }),
      r = burn.turn(0.95);
    expect(r.beats.find((b) => b.kind === 'ail')).toMatchObject({ side: 'foe', cause: 'burn' });
    expect(r.events).toContain(`${SNOR} was burned.`);
  });
  test('a frozen creature never moves and never thaws by itself; a Fire blow thaws it', () => {
    const ice = duel({ hero: { status: 'freeze' }, foeMoves: ['Splash'] });
    for (let i = 0; i < 12; i++) {
      const r = ice.turn((i * 0.083) % 1);
      expect(own(r, 'stuck')[0].cause).toBe('freeze');
      expect(r.events[0]).toBe(`${SNOR} is frozen solid.`);
    }
    expect(ice.hero.status).toBe('freeze');
    const thaw = duel({ moves: ['Ember'], foe: { status: 'freeze' } });
    expect(thaw.turn(0.5).events).toContain(`${SNOR} thawed out.`);
    expect(thaw.foe.status).toBeNull();
    const cold = duel({ moves: ['Scratch'], foe: { status: 'freeze' } });
    cold.turn(0.5);
    expect(cold.foe.status).toBe('freeze');
  });
  test('confusion: two to five turns, half the time a blow at itself, and it tells both', () => {
    const ray = (n) => {
      const d = duel({ moves: ['Confuse Ray'], hero: { speed: 1 } });
      d.turn(n);
      return d.b.enemyVol.confused;
    };
    expect([ray(0), ray(0.5), ray(0.999)]).toEqual([2, 4, 5]);
    // The blow at itself: power 40 from its own Attack against its own Defense, no roll: 19.
    const dazed = duel({ moves: ['Scratch'] });
    dazed.b.playerVol.confused = 3;
    const r = dazed.turn(0.49);
    expect(r.events.slice(0, 2)).toEqual([`${SNOR} is confused.`, `${SNOR} hurt itself in its confusion and lost 19 HP.`]);
    expect(own(r, 'hurt')[0]).toMatchObject({ cause: 'confusion', amount: 19 });
    expect(own(r)).toHaveLength(0);
    expect(dazed.hero.moves[0].pp).toBe(MOVES.Scratch.maxPp);
    const r2 = dazed.turn(0.5);
    expect(own(r2)).toHaveLength(1);
    expect(dazed.b.playerVol.confused).toBe(1);
    expect(dazed.turn(0.5).events[0]).toBe(`${SNOR} is confused no more.`);
    // Psybeam, 10 in 100.
    const beam = duel({ moves: ['Psybeam'] });
    beam.turn(0.95);
    expect(beam.b.enemyVol.confused).toBeGreaterThan(0);
  });
  test('a flinch takes the move of the one that has not moved yet', () => {
    // Stomp, 30 in 100: the number must reach 0.7. The partner is the faster.
    const stomp = duel({ moves: ['Headbutt'], foeMoves: ['Scratch'] }),
      r = stomp.turn(0.75);
    expect(theirs(r, 'stuck')[0].cause).toBe('flinch');
    expect(r.events[1]).toBe(`${SNOR} flinched.`);
    expect(theirs(stomp.turn(0.5))).toHaveLength(1);
    // The slower side's flinch comes too late and is gone by the next turn.
    const late = duel({ moves: ['Scratch'], foeMoves: ['Headbutt'] });
    late.turn(0.75);
    expect(own(late.turn(0.5))).toHaveLength(1);
  });
  test('Leech Seed takes a sixteenth and gives it to the other side; Grass is immune', () => {
    const seed = duel({ moves: ['Leech Seed'], hero: { hp: 100 }, foeMoves: ['Splash'] }),
      r = seed.turn(0.5);
    expect(r.events).toEqual([
      `${SNOR} used ${N.moveName('Leech Seed')}. ${SNOR} was seeded.`,
      `${SNOR} used ${N.moveName('Splash')}. Nothing happened.`,
      `${N.moveName('Leech Seed')} sapped 18 HP from ${SNOR}.`,
    ]);
    expect([seed.foe.hp, seed.hero.hp]).toEqual([282, 118]);
    expect(theirs(r, 'hurt')[0]).toMatchObject({ cause: 'seed', amount: 18 });
    expect(own(duel({ moves: ['Leech Seed'], foe: { types: ['grass'] } }).turn(0.5))[0].result).toBe('none');
    expect(own(seed.turn(0.5))[0].result).toBe('fail');
  });
});

describe('moves that hold a side to a move', () => {
  test('binding: the target cannot move while the attack goes on, for two to five turns', () => {
    // Wrap, power 15: 8 at the top of the roll, 7 at R = 236. Three blows in all on this number.
    const wrap = duel({ moves: ['Wrap'], foeMoves: ['Scratch'] }),
      r1 = wrap.turn(0.5);
    expect(own(r1)[0].damage).toBe(7);
    expect(wrap.b.playerVol).toMatchObject({ lock: 'trap', lockMove: 'Wrap', lockTurns: 2, lockDamage: 7 });
    expect(theirs(r1, 'stuck')[0].cause).toBe('bound');
    expect(r1.events[1]).toBe(`${SNOR} cannot move.`);
    const r2 = wrap.turn(0.5);
    expect(own(r2)[0]).toMatchObject({ move: 'Wrap', damage: 7, again: true });
    expect(r2.events[0]).toBe(`${SNOR}’s ${N.moveName('Wrap')} goes on. ${SNOR} lost 7 HP.`);
    expect(wrap.hero.moves[0].pp).toBe(MOVES.Wrap.maxPp - 1);
    wrap.turn(0.5);
    expect(wrap.b.playerVol.lock).toBeNull();
    expect(wrap.foe.hp).toBe(300 - 21);
    expect(theirs(wrap.turn(0.9))).toHaveLength(1); // free again (and Wrap, 85 in 100, misses on this number)
    for (const move of ['Bind', 'Fire Spin', 'Clamp']) expect(MOVES[move].trap).toBe(true);
  });
  test('Thrash and Petal Dance: three or four turns without a choice, then confusion', () => {
    const thrash = duel({ moves: ['Thrash', 'Scratch'] });
    const r1 = thrash.turn(0.5);
    expect(own(r1)[0].damage).toBe(37); // power 90: 41, R = 236
    expect(thrash.b.playerVol).toMatchObject({ lock: 'thrash', lockMove: 'Thrash', lockTurns: 3 });
    // Scratch is asked for; Thrash goes on, at no PP.
    expect(own(thrash.turn(0.5, 1))[0].move).toBe('Thrash');
    expect(own(thrash.turn(0.5, 1))[0].move).toBe('Thrash');
    const last = thrash.turn(0.5, 1);
    expect(last.events).toContain(`${SNOR} became confused from fatigue.`);
    expect(thrash.b.playerVol.lock).toBeNull();
    expect(thrash.b.playerVol.confused).toBe(4);
    expect(thrash.hero.moves.map((m) => m.pp)).toEqual([MOVES.Thrash.maxPp - 1, MOVES.Scratch.maxPp]);
    expect(MOVES['Petal Dance'].thrash).toBe(true);
  });
  test('Rage: nothing else for the rest of the fight, and each blow taken raises attack', () => {
    const rage = duel({ moves: ['Rage', 'Scratch'], foeMoves: ['Scratch'] });
    const r = rage.turn(0.5);
    expect(rage.b.playerVol.lock).toBe('rage');
    expect(r.events).toContain(`${SNOR}’s rage is building.`);
    expect(rage.b.playerStages.attack).toBe(1);
    expect(own(rage.turn(0.5, 1))[0].move).toBe('Rage');
    expect(rage.b.playerStages.attack).toBe(2);
    expect(rage.hero.moves[0].pp).toBe(MOVES.Rage.maxPp - 1);
  });
  test('Bide stores what it takes for two or three turns and gives back double', () => {
    const bide = duel({ moves: ['Bide'], foeMoves: ['Scratch'], hero: { speed: 1 } });
    expect(bide.turn(0).events.at(-1)).toBe(`${SNOR} used ${N.moveName('Bide')}. ${SNOR} began storing energy.`);
    expect(bide.b.playerVol).toMatchObject({ lock: 'bide', lockTurns: 2, lockDamage: 0 });
    const r2 = bide.turn(0); // Scratch at the bottom of the roll: 16
    expect(r2.events.at(-1)).toBe(`${SNOR} is storing energy.`);
    expect(bide.b.playerVol.lockDamage).toBe(16);
    const r3 = bide.turn(0);
    expect(own(r3)[0]).toMatchObject({ move: 'Bide', result: 'hit', damage: 64 });
    expect(r3.events.at(-1)).toBe(`${SNOR} unleashed its energy. ${SNOR} lost 64 HP.`);
    expect(bide.b.playerVol.lock).toBeNull();
    // Nothing stored: nothing unleashed.
    const calm = duel({ moves: ['Bide'] });
    calm.turn(0);
    calm.turn(0);
    expect(own(calm.turn(0))[0].result).toBe('fail');
  });
  test('Counter answers a Normal or Fighting blow with twice its damage, and goes last', () => {
    const counter = duel({ moves: ['Counter'], foeMoves: ['Scratch'] }),
      r = counter.turn(0.5);
    expect(r.beats.map((b) => b.side)).toEqual(['foe', 'own']);
    expect(theirs(r)[0].damage).toBe(17);
    expect(own(r)[0]).toMatchObject({ result: 'hit', damage: 34 });
    expect(own(duel({ moves: ['Counter'], foeMoves: ['Water Gun'] }).turn(0.5))[0].result).toBe('fail');
    expect(own(duel({ moves: ['Counter'] }).turn(0.5))[0].result).toBe('fail');
    expect(own(duel({ moves: ['Counter'], foeMoves: ['Karate Chop'] }).turn(0.5))[0].result).toBe('hit');
  });
});

describe('moves on the user and the field', () => {
  test('healing: half of the maximum, and nothing when full', () => {
    for (const move of ['Recover', 'Soft-Boiled']) {
      const d = duel({ moves: [move], hero: { hp: 1 } }),
        r = d.turn(0.5);
      expect(own(r)[0]).toMatchObject({ result: 'heal', amount: 150 });
      expect(d.hero.hp).toBe(151);
      expect(own(duel({ moves: [move] }).turn(0.5))[0]).toMatchObject({ result: 'heal', amount: 0 });
    }
    const odd = duel({ moves: ['Recover'], hero: { hp: 1, maxHp: 301 } });
    odd.turn(0.5);
    expect(odd.hero.hp).toBe(151); // floor(301 / 2)
  });
  test('Substitute: a quarter of the HP for a stand-in that takes the blows', () => {
    const sub = duel({ moves: ['Substitute', 'Splash'] });
    const r = sub.turn(0.5);
    expect(r.events[0]).toBe(`${SNOR} used ${N.moveName('Substitute')}. ${SNOR} put 75 HP into a substitute.`);
    expect(sub.hero.hp).toBe(225);
    expect(sub.b.playerVol.substitute).toBe(76); // what it cost, and one more
    // Scratch at the bottom of the roll is 16: four blows leave 12, the fifth breaks it.
    sub.foe.moves = [moveSlot('Scratch')];
    const hits = [];
    for (let i = 0; i < 8 && sub.b.playerVol.substitute; i++) {
      const turn = sub.turn(0, 1);
      hits.push(theirs(turn)[0].substitute);
      expect(turn.events[1]).toBe(`${SNOR} used ${N.moveName('Scratch')}. ${SNOR}’s substitute took the hit.`);
      if (!sub.b.playerVol.substitute) expect(turn.events[2]).toBe(`${SNOR}’s substitute broke.`);
    }
    expect(hits).toEqual([true, true, true, true, true]);
    expect(sub.hero.hp).toBe(225);
    expect(theirs(sub.turn(0, 1))[0]).toMatchObject({ damage: 16 }); // and now the blows land again
    // Behind it: no poison and no lowered stat; paralysis still gets through.
    const safe = duel({ moves: ['Substitute', 'Splash'], foeMoves: ['Toxic'] });
    safe.turn(0.5);
    expect(theirs(safe.turn(0.5, 1))[0].result).toBe('none');
    safe.foe.moves = [moveSlot('Growl')];
    expect(theirs(safe.turn(0.5, 1))[0].result).toBe('fail');
    safe.foe.moves = [moveSlot('Thunder Wave')];
    safe.turn(0.5, 1);
    expect(safe.hero.status).toBe('paralysis');
    // Too weak to make one, and never two.
    expect(own(duel({ moves: ['Substitute'], hero: { hp: 75 } }).turn(0.5))[0].result).toBe('fail');
    expect(own(safe.turn(0.5, 0))[0].result).toBe('fail');
  });
  test('Mist stops a move that would lower a stat; an opponent’s stat-lowering move also misses a quarter of the time', () => {
    const mist = duel({ moves: ['Mist', 'Splash'], foeMoves: ['Growl'] });
    expect(mist.turn(0.5).events[0]).toBe(`${SNOR} used ${N.moveName('Mist')}. ${SNOR} is shrouded in mist.`);
    const r = mist.turn(0.5, 1);
    expect(theirs(r)[0].result).toBe('fail');
    expect(r.events[1]).toBe(`${SNOR} used ${N.moveName('Growl')}. ${SNOR} is protected by the mist.`);
    expect(mist.b.playerStages.attack).toBe(0);
    const growl = (rng) => theirs(duel({ moves: ['Splash'], foeMoves: ['Growl'] }).turn(rng))[0].result;
    expect([growl(0.24), growl(0.25)]).toEqual(['miss', 'stat']);
    // The partner's own Growl has no such extra miss.
    expect(own(duel({ moves: ['Growl'] }).turn(0.1))[0].result).toBe('stat');
    // A blow's side effect lowers a stat a third of the time: the number must reach 0.67.
    const acid = (rng) => {
      const d = duel({ moves: ['Acid'], foeMoves: ['Splash'] });
      d.turn(rng);
      return d.b.enemyStages.defense;
    };
    expect([acid(0.66), acid(0.68)]).toEqual([0, -1]);
  });
  test('Haze wipes every stage and passing state, and cures the other side only', () => {
    const haze = duel({ moves: ['Haze'], hero: { status: 'paralysis', speed: 5000 }, foe: { status: 'burn' } });
    Object.assign(haze.b.playerStages, { attack: 3, evasion: -2 });
    Object.assign(haze.b.enemyStages, { speed: 6 });
    Object.assign(haze.b.enemyVol, { confused: 3, seeded: true, reflect: true, mist: true, focus: true, disabled: 'Harden', disabledTurns: 4 });
    expect(haze.turn(0.5).events[0]).toBe(`${SNOR} used ${N.moveName('Haze')}. Every stat change was wiped away.`);
    expect(Object.values(haze.b.playerStages).every((n) => n === 0)).toBe(true);
    expect(haze.b.enemyStages.speed).toBe(0);
    expect(haze.b.enemyVol).toMatchObject({ confused: 0, seeded: false, reflect: false, mist: false, focus: false, disabled: null });
    expect([haze.hero.status, haze.foe.status]).toEqual(['paralysis', null]);
  });
  test('Disable shuts one of the target’s moves for one to eight turns', () => {
    const dis = duel({ moves: ['Disable', 'Splash'], foeMoves: ['Scratch'] }),
      r = dis.turn(0.5);
    expect(r.events[0]).toBe(`${SNOR} used ${N.moveName('Disable')}. ${SNOR}’s ${N.moveName('Scratch')} was disabled.`);
    expect(dis.b.enemyVol).toMatchObject({ disabled: 'Scratch', disabledTurns: 4 }); // 5 drawn, one already counted down
    expect(usableSlots(dis.foe, dis.b.enemyVol)).toHaveLength(0);
    // With nothing else to use, it Struggles.
    expect(theirs(dis.turn(0.5, 1))[0].move).toBe('Struggle');
    expect(own(duel({ moves: ['Disable'] }).turn(0.56))[0].result).toBe('miss'); // 55 in 100
    // The player's own disabled move cannot be chosen.
    const mine = duel({ moves: ['Scratch', 'Splash'] });
    mine.b.playerVol.disabled = 'Scratch';
    mine.b.playerVol.disabledTurns = 3;
    const refused = mine.turn(0.5, 0);
    expect(refused.ok).toBeFalsy();
    expect(refused.text).toBe(`${N.moveName('Scratch')} is disabled. Choose another move.`);
    expect(mine.b.turn).toBe(0);
    mine.turn(0.5, 1);
    mine.turn(0.5, 1);
    expect(mine.turn(0.5, 1).events[0]).toBe(`${SNOR}’s ${N.moveName('Scratch')} is no longer disabled.`);
  });
  test('Mimic, Mirror Move, Metronome, Conversion and Transform', () => {
    const mimic = duel({ moves: ['Mimic', 'Splash'], foeMoves: ['Water Gun'] });
    expect(mimic.turn(0.5).events[0]).toBe(`${SNOR} used ${N.moveName('Mimic')}. ${SNOR} learned ${N.moveName('Water Gun')} for this fight.`);
    expect(mimic.hero.moves[0]).toMatchObject({ name: 'Water Gun', pp: MOVES.Mimic.maxPp - 1, maxPp: MOVES.Mimic.maxPp });
    expect(own(mimic.turn(0.5, 0))[0].move).toBe('Water Gun');
    battleAction(mimic.state, { type: 'run' }, () => 0.5);
    expect(mimic.hero.moves[0]).toMatchObject({ name: 'Mimic', pp: MOVES.Mimic.maxPp - 2 });

    const mirror = duel({ moves: ['Mirror Move'], foeMoves: ['Water Gun'], hero: { speed: 1 } }),
      r = mirror.turn(0.5);
    expect(own(r).map((b) => [b.move, b.result])).toEqual([['Mirror Move', 'call'], ['Water Gun', 'hit']]);
    expect(r.events[1]).toBe(`${SNOR} used ${N.moveName('Mirror Move')}. It mirrored ${N.moveName('Water Gun')}.`);
    expect(own(duel({ moves: ['Mirror Move'] }).turn(0.5))[0].result).toBe('fail'); // nothing to mirror yet

    // Metronome: any move but itself and Struggle, each as likely as the next.
    const called = new Set();
    for (let i = 0; i < 163; i++) {
      let n = 0;
      const d = duel({ moves: ['Metronome'], hero: { hp: 150 }, foe: { status: i === 137 ? 'sleep' : null, sleepTurns: 7 } }),
        turn = d.turn(() => (n++ === 0 ? (i + 0.5) / 163 : 0.5)),
        beats = own(turn);
      expect(beats[0]).toMatchObject({ move: 'Metronome', result: 'call' });
      expect(beats[1].move).toBe(beats[0].called);
      called.add(beats[0].called);
    }
    expect(called.size).toBe(163);
    expect(called.has('Metronome') || called.has('Struggle')).toBe(false);

    const conv = duel({ moves: ['Conversion'], foe: { types: ['ghost', 'poison'] } });
    conv.turn(0.5);
    expect(conv.hero.types).toEqual(['ghost', 'poison']);
    battleAction(conv.state, { type: 'run' }, () => 0.5);
    expect(conv.hero.types).toEqual(['normal']);

    // Transform is no longer Ditto's alone: Mew learns it, and gets its own moves back.
    const state = createGame();
    state.flags.dex = true;
    state.party = [createMonster('Mew', 10)];
    const before = state.party[0].moves.map((m) => m.name);
    expect(before).toContain('Transform');
    startBattle(state, 'wild', [createMonster('Pidgey', 5)]);
    const r2 = battleAction(state, { type: 'move', index: before.indexOf('Transform') }, () => 0.5);
    expect(r2.events[0]).toBe(`${name('Mew')} used ${N.moveName('Transform')}. ${name('Mew')} copied ${name('Pidgey')}’s form and moves!`);
    expect(state.party[0].form.species).toBe('Pidgey');
    battleAction(state, { type: 'run' }, () => 0.5);
    expect(state.party[0].moves.map((m) => m.name)).toEqual(before);
    expect(state.party[0].moves[before.indexOf('Transform')].pp).toBe(MOVES.Transform.maxPp - 1);
  });
  test('Teleport, Whirlwind and Roar end a wild fight and fail against a trainer', () => {
    for (const move of ['Teleport', 'Whirlwind', 'Roar']) {
      const d = duel({ moves: [move] }),
        r = d.turn(0.5);
      expect(r.outcome).toBe('fled');
      expect(d.state.battle).toBeNull();
      expect(own(r)[0]).toMatchObject({ move, result: 'done' });
      expect(own(duel({ moves: [move], trainer: true }).turn(0.5))[0].result).toBe('fail');
    }
    expect(duel({ moves: ['Teleport'] }).turn(0.5).text).toBe(`${SNOR} used ${N.moveName('Teleport')}. ${SNOR} left the battle.`);
    expect(duel({ moves: ['Roar'] }).turn(0.5).text).toBe(`${SNOR} used ${N.moveName('Roar')}. ${SNOR} was driven off. The battle is over.`);
    // A wild one that knows the move may use it: the fight ends the same way.
    const abra = duel({ moves: ['Splash'], foeMoves: ['Teleport'] }),
      r = abra.turn(0.5);
    expect(r.outcome).toBe('fled');
    expect(abra.state.battle).toBeNull();
    // Against a higher level it can fail: with levels 10 and 50 it fails when a number
    // from 0 to 60 falls under floor(50 / 4) = 12.
    const low = (rng) => own(duel({ moves: ['Teleport'], hero: { level: 10 } }).turn(rng))[0].result;
    expect([low(0.19), low(0.2)]).toEqual(['fail', 'done']);
  });
  test('Splash does nothing, and Swift never misses', () => {
    const splash = duel({ moves: ['Splash'] }),
      r = splash.turn(0.5);
    expect(r.events[0]).toBe(`${SNOR} used ${N.moveName('Splash')}. Nothing happened.`);
    const swift = duel({ moves: ['Swift'] });
    swift.b.playerStages.accuracy = -6;
    swift.b.enemyStages.evasion = 6;
    expect(own(swift.turn(0.999))[0].result).toBe('hit');
  });
});

describe('what a trainer chooses', () => {
  test('never a move it cannot use: no PP, disabled, or pointless against a trainer', () => {
    let seed = 99;
    const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let round = 0; round < 60; round++) {
      const d = duel({ moves: ['Splash'], foeMoves: ['Scratch', 'Growl', 'Teleport', 'Recover'], hero: { hp: 100000, maxHp: 100000 } });
      const spent = round % 4;
      d.foe.moves[spent].pp = 0;
      d.b.enemyVol.disabled = d.foe.moves[(spent + 1) % 4].name;
      d.b.enemyVol.disabledTurns = 8;
      const allowed = usableSlots(d.foe, d.b.enemyVol).map((m) => m.name);
      expect(allowed).toHaveLength(2);
      const r = battleAction(d.state, { type: 'move', index: 0 }, rng);
      if (!r.outcome) expect(allowed).toContain(theirs(r)[0].move);
    }
    // With nothing usable it Struggles.
    const empty = duel({ moves: ['Splash'], foeMoves: ['Scratch'] });
    empty.foe.moves[0].pp = 0;
    expect(theirs(battleAction(empty.state, { type: 'move', index: 0 }, () => 0.5))[0].move).toBe('Struggle');
  });
  test('gathering, recharging, locked in or bound, it goes on with what the rules demand', () => {
    const charge = duel({ moves: ['Splash'], foeMoves: ['Solar Beam', 'Scratch'] });
    expect(theirs(charge.turn(0.5))[0].result).toBe('charge');
    expect(theirs(battleAction(charge.state, { type: 'move', index: 0 }, () => 0.5))[0]).toMatchObject({ move: 'Solar Beam', result: 'hit' });
    const beam = duel({ moves: ['Splash'], foeMoves: ['Hyper Beam'], hero: { hp: 100000, maxHp: 100000 } });
    beam.turn(0.5);
    expect(theirs(battleAction(beam.state, { type: 'move', index: 0 }, () => 0.5), 'stuck')[0].cause).toBe('recharge');
    const thrash = duel({ moves: ['Splash'], foeMoves: ['Thrash', 'Scratch'], hero: { hp: 100000, maxHp: 100000 } });
    thrash.turn(0.5);
    for (let i = 0; i < 2; i++) expect(theirs(battleAction(thrash.state, { type: 'move', index: 0 }, () => 0.5))[0].move).toBe('Thrash');
    const wrap = duel({ moves: ['Wrap'], foeMoves: ['Scratch'] });
    wrap.turn(0.5);
    expect(theirs(battleAction(wrap.state, { type: 'move', index: 0 }, () => 0.5), 'stuck')[0].cause).toBe('bound');
  });
  test('an estimate for every move, and a whole random fight between any two species always ends', () => {
    const a = createMonster('Snorlax', 50),
      b = createMonster('Gengar', 50);
    for (const id of Object.keys(MOVES)) expect(Number.isFinite(estimateDamage(a, b, id)), id).toBe(true);
    expect(estimateDamage(a, b, 'Growl')).toBe(0);
    expect(estimateDamage(a, b, 'Sonic Boom')).toBe(20);
    let seed = 7;
    const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const species = Object.keys(N.SPECIES_KEYS);
    for (let round = 0; round < 400; round++) {
      const state = createGame();
      state.flags.dex = true;
      const pick = () => species[Math.floor(rng() * species.length)],
        lv = 5 + Math.floor(rng() * 45);
      state.party = [createMonster(pick(), lv), createMonster(pick(), lv)];
      startBattle(state, 'wild', [createMonster(pick(), lv)]);
      let turns = 0;
      while (state.battle && turns++ < 600) {
        const mon = state.party[state.battle.active],
          open = mon.moves.map((m, i) => [m, i]).filter(([m]) => m.pp > 0 && m.name !== state.battle.playerVol.disabled);
        const r = battleAction(state, { type: 'move', index: open.length ? open[Math.floor(rng() * open.length)][1] : 0 }, rng);
        expect(r.ok, r.text).toBe(true);
        expect(r.beats.map((beat) => beat.text)).toEqual(r.events);
      }
      expect(state.battle, `round ${round}`).toBeNull();
    }
  });
});
