// The figures a tooltip quotes are the rules' own. Each family is checked against the rules by
// another road than the one src/ui/tooltip-rules.js took: real fights with other numbers, the
// exported functions asked directly, and the text of the card read for the figure.
import { afterEach, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ruleFacts } from '../src/ui/tooltip-rules.js';
import { WATER_BADGE, keywordCard, keywordIds, listOf, moveCard, optionCard, plainText } from '../src/ui/tooltip-book.js';
import { TEXT_PACE, printer } from '../src/ui/handheld.js';
import { GYMS, LEAGUE, LEGENDARIES, MOVES, SHOP, SPECIES } from '../src/core/content.js';
import {
  PARTY_LIMIT,
  POTION_HEAL,
  blackout,
  createGame,
  createMonster,
  moveSlot,
  typeEffectiveness,
  usePotion,
  xpForNext,
  vouchedLevel,
} from '../src/core/state.js';
import { battleAction, catchChance, estimateDamage, startBattle } from '../src/core/battle.js';
import { blow, staged } from '../src/core/strike.js';
import { BADGES, buy, interact } from '../src/core/game.js';
import { auraTier } from '../src/core/aura.js';
import { CARE_BASE, CARE_MAX, CARE_METRES_PER_XP, CARE_PER_LEVEL } from '../src/core/daycare.js';
import { temperaments } from '../src/core/temperament.js';
import { EV_MAX, IV_MAX } from '../src/core/values.js';
import { moveName, speciesName, typeName } from '../src/locales/names/index.js';
import { copy } from '../src/locales/ui/index.js';
import { catalogs } from '../src/locales/catalogs.js';
import { makePage } from './fixtures/mini-dom.js';

const facts = ruleFacts();
const said = (id, ctx) => keywordCard(id, ctx).text.map(plainText).join(' ');
const root = join(import.meta.dir, '..');
let undo = null;
afterEach(() => {
  undo?.();
  undo = null;
});
/** A wild fight between two Snorlax with the given fields and moves. */
function fight({ hero = {}, foe = {}, moves = ['Harden'], foeMoves = ['Harden'], level = 30, foeLevel = level, bench = [], as = 'wild', badges = 0 } = {}) {
  const state = createGame(),
    a = Object.assign(createMonster('Snorlax', level), hero),
    b = Object.assign(createMonster('Snorlax', foeLevel), foe);
  a.moves = moves.map((n) => moveSlot(n));
  b.moves = foeMoves.map((n) => moveSlot(n));
  state.flags.dex = true;
  // What badges vouch for: null is a Champion, for whom there is no limit.
  if (badges === null) state.flags.champion = true;
  else if (badges) state.badges = BADGES.slice(0, badges);
  state.money = 0;
  state.party = [a, ...bench];
  startBattle(state, as, [b]);
  return { state, hero: a, foe: b, turn: (rng = () => 0.5) => battleAction(state, { type: 'move', index: 0 }, rng) };
}
const beat = (result, side, kind) => result.beats.filter((b) => b.side === side && b.kind === kind);

test('types: the chart on every type card is the chart the rules use', () => {
  const { list, chart, strong, strongTwice, weak, weakTwice } = facts.types;
  expect(list.length).toBe(15);
  expect(keywordIds().filter((id) => id.startsWith('type.') && id !== 'type.typeless').map((id) => id.slice(5)).sort()).toEqual([...list].sort());
  for (const type of list) {
    const by = (want) => list.filter((other) => typeEffectiveness(type, [other]) === want),
      from = (want) => list.filter((other) => typeEffectiveness(other, [type]) === want),
      row = chart[type];
    expect([row.strong, row.weak, row.none]).toEqual([by(2), by(0.5), by(0)]);
    expect([row.hurtBy, row.resists, row.ignores]).toEqual([from(2), from(0.5), from(0)]);
    const text = keywordCard('type.' + type).text.map(plainText).join(' '),
      names = (types) => listOf(types.map((t) => typeName(t))),
      name = typeName(type);
    // Each line of the chart is said when the rules have it, and not otherwise.
    for (const [types, sentence] of [
      [by(2), (list) => copy('glossary.typeStrong', { type: name, list })],
      [by(0.5), (list) => copy('glossary.typeWeak', { type: name, list })],
      [by(0), (list) => copy('glossary.typeNone', { type: name, list })],
      [from(2), (list) => copy('glossary.typeHurtBy', { list })],
      [from(0.5), (list) => copy('glossary.typeResists', { list })],
      [from(0), (list) => copy('glossary.typeIgnores', { list })],
    ]) {
      if (types.length) expect(text, type).toContain(sentence(names(types)));
      else {
        const [before, after] = sentence('\u0000').split('\u0000').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        expect(text, type).not.toMatch(new RegExp(before + '[^.]+' + after));
      }
    }
    expect(text).toContain(plainText(copy('glossary.typeIntro', { count: list.length })));
  }
  expect([strong, strongTwice, weak, weakTwice]).toEqual([2, 4, 0.5, 0.25]);
  expect(typeEffectiveness('ice', ['grass', 'ground'])).toBe(strongTwice);
  expect(typeEffectiveness('grass', ['fire', 'flying'])).toBe(weakTwice);
  expect(said('term.matchup')).toBe(plainText(copy('glossary.matchup', { strong, strongTwice, weak, weakTwice })));
  // Physical and special go by the type of the move, and every type is one or the other.
  for (const move of Object.values(MOVES).filter((m) => m.power && !m.effect && m.type !== 'typeless'))
    expect(facts.types[move.category].includes(move.type), move.name).toBe(true);
  expect(facts.types.physical.filter((t) => facts.types.special.includes(t))).toEqual([]);
});

test('statuses: what poison and a burn take, how long sleep lasts and what paralysis costs are what a fight does', () => {
  const st = facts.status,
    { poisonDivisor, poisonLeast, burnDivisor, burnAttack, sleepLeast, sleepMost, paralysisChance, paralysisSpeed, immune, immuneTo, known } = st;
  // Poison and a burn, on bodies the measurement did not use.
  for (const [status, divisor] of [['poison', poisonDivisor], ['burn', burnDivisor]]) {
    for (const maxHp of [77, 240, 999]) {
      const f = fight({ hero: { status, maxHp, hp: maxHp } });
      f.turn();
      expect(maxHp - f.hero.hp).toBe(Math.max(poisonLeast, Math.floor(maxHp / divisor)));
    }
    expect(said('status.' + status)).toContain(`1/${divisor}`);
  }
  const tiny = fight({ hero: { status: 'poison', maxHp: 5, hp: 5 } });
  tiny.turn();
  expect(5 - tiny.hero.hp).toBe(poisonLeast);
  // A burn: what is left of a physical blow, and all of a special one.
  const strong = { level: 100, attack: 250, special: 250, types: [] },
    wall = { defense: 50, special: 50, types: ['water'], hp: 1e9 };
  expect(Math.round((100 * estimateDamage({ ...strong, status: 'burn' }, wall, 'Slash')) / estimateDamage(strong, wall, 'Slash'))).toBe(burnAttack);
  expect(estimateDamage({ ...strong, status: 'burn' }, wall, 'Psychic')).toBe(estimateDamage(strong, wall, 'Psychic'));
  expect(said('status.burn')).toContain(`${burnAttack}%`);
  // Sleep: the turns lost, from the shortest to the longest, the last of them spent waking up.
  const slept = (roll) => {
    const f = fight({ foeMoves: ['Spore'], hero: { speed: 1 } });
    let lost = 0;
    for (let i = 0; i < 12; i++) {
      const r = f.turn(() => roll);
      if (beat(r, 'own', 'move').length) break;
      lost += beat(r, 'own', 'stuck').length;
      f.foe.moves = [moveSlot('Harden')]; // once is enough
    }
    return lost;
  };
  expect(slept(0)).toBe(sleepLeast);
  expect(slept(0.999)).toBe(sleepMost);
  expect(slept(0.5)).toBe(sleepLeast + Math.floor(0.5 * (sleepMost - sleepLeast + 1)));
  expect(said('status.sleep')).toContain(`${sleepLeast} to ${sleepMost}`);
  const rester = fight({ moves: ['Rest'], hero: { hp: 1 } });
  rester.turn();
  expect([rester.hero.status, rester.hero.sleepTurns, rester.hero.hp]).toEqual(['sleep', st.restTurns, rester.hero.maxHp]);
  // Paralysis: a roll under the chance loses the move, one at it does not.
  const stuck = (roll) => beat(fight({ hero: { status: 'paralysis' } }).turn(() => roll), 'own', 'stuck').length > 0;
  expect(stuck(paralysisChance / 100 - 0.001)).toBe(true);
  expect(stuck(paralysisChance / 100)).toBe(false);
  const first = (foeSpeed) =>
    fight({ hero: { status: 'paralysis', speed: 200 }, foe: { speed: foeSpeed } })
      .turn(() => 0.999)
      .beats.find((b) => b.kind === 'move').side;
  expect(first((200 * paralysisSpeed) / 100 - 1)).toBe('own');
  expect(first((200 * paralysisSpeed) / 100 + 1)).toBe('foe');
  expect(said('status.paralysis')).toContain(`${paralysisChance}%`);
  expect(said('status.paralysis')).toContain(`${paralysisSpeed}%`);
  // Confusion: how often it turns on itself, with what, and for how long.
  const dazed = (roll) => {
    const f = fight({ moves: ['Scratch'] });
    f.turn();
    f.state.battle.playerVol.confused = 3;
    return beat(f.turn(() => roll), 'own', 'hurt').filter((b) => b.cause === 'confusion');
  };
  expect(dazed(st.confusionSelf / 100 - 0.001)).toHaveLength(1);
  expect(dazed(st.confusionSelf / 100)).toHaveLength(0);
  const self = fight({ moves: ['Scratch'] }).hero;
  expect(dazed(0)[0].amount).toBe(blow(self, self, { power: st.confusionPower, type: 'typeless', category: 'physical' }));
  for (const [roll, turns] of [[0, st.confusionLeast], [0.999, st.confusionMost]]) {
    const f = fight({ moves: ['Confuse Ray'] });
    f.turn(() => roll);
    expect(f.state.battle.enemyVol.confused).toBeGreaterThanOrEqual(turns - 1); // one may already be spent
    expect(f.state.battle.enemyVol.confused).toBeLessThanOrEqual(turns);
  }
  for (const figure of [st.confusionSelf, st.confusionPower, st.confusionLeast, st.confusionMost])
    expect(said('term.confusion')).toContain(String(figure));
  // Leech Seed and a substitute.
  const seeded = fight({ moves: ['Leech Seed'], foe: { maxHp: 1600, hp: 1600 }, hero: { hp: 10 } });
  seeded.turn();
  expect(1600 - seeded.foe.hp).toBe(1600 / st.seedDivisor);
  expect(seeded.hero.hp).toBe(10 + 1600 / st.seedDivisor);
  expect(said('term.seed')).toContain(`1/${st.seedDivisor}`);
  const doll = fight({ moves: ['Substitute'], hero: { maxHp: 400, hp: 400 } });
  doll.turn();
  expect(400 - doll.hero.hp).toBe((400 * facts.damage.substituteCost) / 100);
  expect(doll.state.battle.playerVol.substitute).toBe((400 * facts.damage.substituteCost) / 100 + 1);
  expect(said('term.substitute')).toContain(`${facts.damage.substituteCost}%`);
  // Which types a status move does nothing to, and a keyword for every status the rules give.
  const given = Object.values(MOVES).flatMap((m) => (m.family === 'status' ? [m.status === 'toxic' ? 'poison' : m.status] : m.ail ? [m.ail] : []));
  expect(known.sort()).toEqual([...new Set(given)].sort());
  for (const [move, types] of Object.entries(immune))
    for (const type of facts.types.list) {
      const f = fight({ moves: [move], foe: { types: [type] } }),
        result = beat(f.turn(() => 0), 'own', 'move')[0].result;
      expect(result === 'none', `${move} on ${type}`).toBe(types.includes(type));
      expect(!!f.foe.status, `${move} on ${type}`).toBe(!types.includes(type));
    }
  for (const status of known)
    if (immuneTo[status].length)
      expect(said('status.' + status)).toContain(plainText(copy('glossary.statusImmune', { list: listOf(immuneTo[status].map((t) => typeName(t))) })));
  // A blow never gives its condition to a target of its own type: that is the immunity quoted.
  for (const [status, move, type] of [['burn', 'Flamethrower', 'fire'], ['freeze', 'Ice Beam', 'ice']]) {
    expect(immuneTo[status]).toEqual([type]);
    for (const types of [[type], ['normal']]) {
      const f = fight({ moves: [move], foe: { types, hp: 1e6, maxHp: 1e6 } });
      f.turn(() => 0.9999);
      expect(f.foe.status, `${move} on ${types}`).toBe(types[0] === type ? null : status);
    }
  }
  // No keyword for a status no move gives.
  expect(keywordIds().filter((id) => id.startsWith('status.')).sort()).toEqual(['status.fainted', ...known.map((s) => 'status.' + s)].sort());
});
test('damage: the same-type bonus, stat stages, drain, recoil, healing, the roll and the turn order', () => {
  const d = facts.damage,
    user = { level: 100, attack: 200, special: 200, types: [] },
    target = { defense: 50, special: 50, types: ['water'], hp: 1e9 },
    hit = (attacker, stages = {}, defended = {}) => estimateDamage(attacker, target, 'Slash', stages, defended);
  const near = (a, b) => expect(Math.abs(a - b)).toBeLessThan(0.02);
  near(hit({ ...user, types: ['normal'] }) / hit(user), d.stab);
  // A stage is a share of the stat itself, asked of the rules' own function on another number.
  for (const [stage, figure] of [[1, d.up1], [2, d.up2], [d.stageTop, d.upMost], [-1, d.down1], [-2, d.down2], [d.stageBottom, d.downMost]])
    near(staged(200, stage) / 200, figure);
  expect(hit(user, { attack: 1 })).toBeGreaterThan(hit(user));
  expect(hit(user, { attack: -1 })).toBeLessThan(hit(user));
  expect(hit(user, {}, { defense: 1 })).toBeLessThan(hit(user));
  expect(staged(900, 6)).toBe(d.statCap);
  // A stage cannot go past the limit, up or down.
  const up = fight({ moves: ['Agility'] });
  for (let i = 0; i < 6; i++) up.turn();
  expect(up.state.battle.playerStages.speed).toBe(d.stageTop);
  const down = fight({ moves: ['Growl'], foeMoves: ['Tail Whip'] });
  for (let i = 0; i < 9; i++) down.turn();
  expect(down.state.battle.playerStages.defense).toBe(d.stageBottom);
  // Drain, recoil and healing, on other moves and bodies than the measurement used.
  const drained = fight({ moves: ['Mega Drain'], hero: { hp: 10, maxHp: 5000, special: 900 }, foe: { hp: 9000, maxHp: 9000 } }),
    r1 = drained.turn();
  expect(beat(r1, 'own', 'heal')[0].amount).toBe(Math.floor((beat(r1, 'own', 'move')[0].damage * d.drain) / 100));
  for (const [move, share] of [['Take Down', d.recoil], ['Struggle', d.struggleRecoil]]) {
    const f = fight({ moves: [move], hero: { attack: 900, hp: 1e5, maxHp: 1e5 }, foe: { hp: 9000, maxHp: 9000 } }),
      r = f.turn();
    expect(beat(r, 'own', 'hurt')[0].amount).toBe(Math.floor((beat(r, 'own', 'move')[0].damage * share) / 100));
    expect(plainText(moveCard(move).text.join(' '))).toContain(`${share}%`);
  }
  const healer = fight({ moves: ['Soft-Boiled'], hero: { hp: 1, maxHp: 400 } });
  healer.turn();
  expect(healer.hero.hp - 1).toBe((400 * d.heal) / 100);
  for (const [id, figure] of [['term.drain', d.drain], ['term.recoil', d.recoil], ['term.stab', d.stab]])
    expect(said(id)).toContain(String(figure));
  expect(plainText(moveCard('Recover').text.join(' '))).toContain(`${d.heal}%`);
  // The roll: the lowest blow is that share of the highest, and a fight stays between them.
  const body = { level: 100, attack: 250, special: 250, defense: 50, types: [], hp: 1e9 },
    low = blow(body, body, MOVES.Slash, { roll: 0 }),
    high = blow(body, body, MOVES.Slash, { roll: 999 });
  expect(Math.round((100 * low) / high)).toBe(d.lowRoll);
  for (const roll of [0, 0.3, 0.8]) {
    const dealt = beat(fight({ moves: ['Tackle'], hero: { speed: 500 }, foe: { hp: 1e6, maxHp: 1e6 } }).turn(() => roll), 'own', 'move')[0].damage,
      f = fight({ moves: ['Tackle'] });
    expect(dealt).toBeGreaterThanOrEqual(blow(f.hero, f.foe, MOVES.Tackle, { roll: 0 }));
    expect(dealt).toBeLessThanOrEqual(blow(f.hero, f.foe, MOVES.Tackle, { roll: 999 }));
  }
  expect(said('term.power')).toContain(`${d.lowRoll}%`);
  // Priority and ties.
  expect(d.priority).toEqual(Object.values(MOVES).filter((m) => m.priority > 0).map((m) => m.name));
  for (const id of d.priority) {
    const slow = fight({ moves: [id], hero: { speed: 1 }, foe: { speed: 500 }, foeMoves: ['Tackle'] });
    expect(slow.turn().beats.find((b) => b.kind === 'move').side).toBe('own');
    expect(said('term.priority')).toContain(moveName(id));
  }
  for (const id of d.last) {
    const quick = fight({ moves: [id], hero: { speed: 500 }, foe: { speed: 1 }, foeMoves: ['Tackle'] });
    expect(quick.turn().beats.find((b) => b.kind === 'move').side).toBe('foe');
  }
  const tie = (roll) =>
    fight({ moves: ['Tackle'], foeMoves: ['Tackle'], hero: { speed: 77 }, foe: { speed: 77 } }).turn(() => roll).beats.find((b) => b.kind === 'move').side;
  expect(d.tie).toBe('toss');
  expect([tie(0.2), tie(0.7)].sort()).toEqual(['foe', 'own']);
  expect(said('stat.speed')).toBe(plainText(copy('glossary.speedToss')));
  // A full-accuracy move never misses, a miss costs the PP, and the effects are the ones worded.
  const sure = fight({ moves: ['Scratch'], foe: { hp: 1e6, maxHp: 1e6 } });
  expect(beat(sure.turn(() => 0.999999), 'own', 'move')[0].result).toBe('hit');
  const wild = fight({ moves: ['Hypnosis'] }),
    pp = wild.hero.moves[0].pp;
  expect(beat(wild.turn(() => 0.999999), 'own', 'move')[0].result).toBe('miss');
  expect(wild.hero.moves[0].pp).toBe(pp - 1);
  for (const id of Object.keys(MOVES)) expect(() => moveCard(id), id).not.toThrow();
});
test('critical hits, several hits, set damage and knock-out moves: the figures on the cards are what a fight does', () => {
  const d = facts.damage,
    c = d.crit;
  // The chance of a species is half its base Speed out of 256; a sharp move has it eight times.
  for (const [species, rate] of [[c.slowest, c.slowestRate], [c.fastest, c.fastestRate]]) {
    expect(rate).toBeCloseTo((100 * Math.floor(SPECIES[species].base[4] / 2)) / 256, 1);
    expect(said('term.crit')).toContain(`${rate}%`);
  }
  const crits = (species, move, roll) => {
    const f = fight({ moves: [move], foe: { hp: 1e6, maxHp: 1e6 } });
    f.hero.species = species;
    return !!beat(f.turn(() => roll), 'own', 'move')[0].crit;
  };
  const edge = 1 - c.fastestRate / 100;
  expect(crits(c.fastest, 'Scratch', edge + 0.01)).toBe(true);
  expect(crits(c.fastest, 'Scratch', edge - 0.01)).toBe(false);
  expect(crits(c.slowest, 'Scratch', 1 - (c.sharpTimes * c.slowestRate) / 100 + 0.01)).toBe(false);
  expect(crits(c.slowest, 'Slash', 1 - (c.sharpTimes * c.slowestRate) / 100 + 0.01)).toBe(true);
  expect(c.sharp.sort()).toEqual(Object.values(MOVES).filter((m) => m.sharp).map((m) => m.name).sort());
  // A critical hit counts the level twice and reads the stats bare.
  const a = { level: 30, attack: 100, special: 100, defense: 100, types: [], hp: 1e9 };
  expect(blow(a, a, MOVES.Scratch, { crit: true })).toBe(blow({ ...a, level: 30 * c.levelTimes }, a, MOVES.Scratch));
  expect(blow(a, a, MOVES.Scratch, { crit: true, aStages: { attack: -6 }, dStages: { defense: 6 }, screens: { reflect: true } })).toBe(
    blow(a, a, MOVES.Scratch, { crit: true }),
  );
  // Several hits: every count from the least to the most, and two for the moves that say two.
  const counts = new Set();
  for (let i = 0; i < 8; i++) {
    const f = fight({ moves: [d.hits.many[0]], hero: { speed: 500 }, foe: { hp: 1e6, maxHp: 1e6 } });
    // The numbers a use asks for, in order: does it land, is it critical, the roll, how many blows.
    let n = 0;
    counts.add(beat(f.turn(() => (n++ === 3 ? (i + 0.5) / 8 : 0)), 'own', 'move').length);
  }
  expect([...counts].sort()).toEqual([2, 3, 4, 5].filter((n) => n >= d.hits.least && n <= d.hits.most));
  for (const id of d.hits.twice)
    expect(beat(fight({ moves: [id], foe: { hp: 1e6, maxHp: 1e6 } }).turn(() => 0), 'own', 'move')).toHaveLength(2);
  // Set damage: the amount on the card, whatever the stats and the type chart say.
  for (const { id, amount } of d.set.fixed) {
    const f = fight({ moves: [id], foe: { types: ['ghost', 'rock'], defense: 999, special: 999 } });
    expect(beat(f.turn(), 'own', 'move')[0].damage).toBe(amount);
    expect(plainText(moveCard(id).text.join(' '))).toContain(String(amount));
  }
  for (const id of d.set.level)
    expect(beat(fight({ moves: [id], level: 37, foe: { types: ['normal', 'ghost'] } }).turn(), 'own', 'move')[0].damage).toBe(37);
  for (const id of d.set.half) {
    const f = fight({ moves: [id], foe: { hp: 101, maxHp: 400 } });
    expect(beat(f.turn(), 'own', 'move')[0].damage).toBe(50);
  }
  // A knock-out move takes everything, and never lands on a faster target.
  for (const id of d.ohko) {
    const f = fight({ moves: [id], hero: { speed: 500 }, foe: { speed: 1, types: ['normal'] } });
    expect(beat(f.turn(() => 0), 'own', 'move')[0].damage).toBe(f.foe.maxHp);
    const slow = fight({ moves: [id], hero: { speed: 1 }, foe: { speed: 500, types: ['normal'] } });
    expect(beat(slow.turn(() => 0), 'own', 'move')[0].result).toBe('miss');
    expect(MOVES[id].accuracy).toBe(d.ohkoAccuracy);
  }
  expect(said('term.ohko')).toContain(`${d.ohkoAccuracy}%`);
});
test('every move card states the type, power, accuracy and PP of the move, and how it does against the opponent', () => {
  const state = createGame();
  state.party = [createMonster('Pikachu', 20)];
  startBattle(state, 'wild', [createMonster('Geodude', 12)]);
  const b = state.battle,
    foe = b.enemy;
  for (const [id, move] of Object.entries(MOVES)) {
    const slot = { ...moveSlot(id), pp: 3 },
      user = { ...state.party[0], moves: [slot] },
      card = moveCard(id, { slot, user, fight: { b, hero: user, foe } }),
      facts = card.facts.map(([label, value]) => `${plainText(label)}|${plainText(value)}`),
      text = card.text.map(plainText).join(' ');
    expect(card.title).toBe(moveName(id));
    if (move.type !== 'typeless') expect(facts[0]).toBe(`${copy('tips.factType')}|${typeName(move.type)}`);
    expect(facts).toContain(`${copy('glossary.accuracyTitle')}|${move.accuracy}%`);
    if (id !== 'Struggle') expect(facts).toContain(`${copy('glossary.ppTitle')}|3 / ${move.maxPp}`);
    // A plain blow, with or without something on the side: its power, and what it would take off.
    if (move.family === 'hit' && move.power > 1 && !move.set && !move.ohko) {
      expect(facts).toContain(`${copy('glossary.powerTitle')}|${move.power}`);
      const mult = typeEffectiveness(move.type, foe),
        dealt = Math.min(foe.hp, estimateDamage(user, foe, id, b.playerStages, b.enemyStages));
      if (!mult) expect(text).toContain(plainText(copy('tips.vsNone', { foe: speciesName(foe.species) })));
      else {
        expect(text).toContain(String(dealt));
        if (mult !== 1) expect(text).toContain(`×${mult}`);
      }
      expect(text.includes(plainText(copy('tips.moveStab', { species: speciesName('Pikachu') })))).toBe(user.types.includes(move.type));
    }
    // What a blow may do besides: the chance on the card is the chance in the table.
    for (const chance of [move.chance, move.flinch, move.confuse].filter(Boolean)) expect(text, id).toContain(`${chance}%`);
  }
  // Without a fight nothing is said about an opponent.
  expect(moveCard('Thunderbolt').text.join(' ')).not.toContain(speciesName('Geodude'));
});
test('catching: the chance a ball has is the chance the card gives', () => {
  const c = facts.capture,
    mon = (species, extra) => ({ species, hp: 80, maxHp: 80, status: null, ...extra });
  expect(c.base).toBe(Math.round(100 * catchChance(mon('Pidgey'))));
  expect(c.empty).toBe(Math.round(100 * catchChance(mon('Pidgey', { hp: 0 }))));
  expect(c.status).toBe(Math.round(100 * (catchChance(mon('Pidgey', { status: 'poison' })) - catchChance(mon('Pidgey')))));
  expect(c.most).toBe(Math.round(100 * catchChance(mon('Pidgey', { hp: 0, status: 'paralysis' }))));
  const legends = Object.values(LEGENDARIES).map((site) => site.species);
  for (const species of Object.keys(SPECIES)) {
    const chance = Math.round(100 * catchChance(mon(species)));
    expect(chance, species).toBe(legends.includes(species) ? c.legendBase : c.hard.includes(species) ? c.hardBase : c.base);
  }
  const text = said('term.catch');
  for (const figure of [c.base, c.empty, c.status, c.most, c.hard.length, c.hardBase, c.legendBase]) expect(text).toContain(String(figure));
  // In a fight the row of the ball gives the chance for this opponent as it stands.
  const state = createGame();
  state.flags.dex = true;
  state.bag.balls = 2;
  state.party = [createMonster('Pikachu', 20)];
  startBattle(state, 'wild', [createMonster('Rattata', 9)]);
  state.battle.enemy.hp = 3;
  state.battle.enemy.status = 'sleep';
  expect(plainText(optionCard('ball', undefined, { state }).text[0])).toContain(`${Math.round(100 * catchChance(state.battle.enemy))}%`);
});

test('experience and the Exp. Share: what a knock-out pays, to the one that fought and to the bench', () => {
  const x = facts.xp,
    look = (m) => ({ level: m.level, xp: m.xp }),
    earned = (was, m) => {
      let xp = m.xp - was.xp;
      for (let level = was.level; level < m.level; level++) xp += xpForNext(level);
      return xp;
    };
  const knock = (level, foeLevel, { as = 'wild', expShare = true, badges = null } = {}) => {
    const sitter = createMonster('Snorlax', level),
      f = fight({ level, foeLevel, as, badges, hero: { attack: 1e6, speed: 1e6 }, foe: { hp: 1 }, moves: ['Scratch'], bench: [sitter] }),
      was = [look(f.hero), look(sitter)],
      money = f.state.money;
    battleAction(f.state, { type: 'move', index: 0 }, () => 0.5, { expShare });
    return { fought: earned(was[0], f.hero), sat: earned(was[1], sitter), money: f.state.money - money };
  };
  expect(knock(x.level, x.level).fought).toBe(x.wild);
  expect(knock(x.level, x.level, { as: 'trainer-bugcatcher' }).fought).toBe(x.trainer);
  expect(knock(x.level, x.level).money).toBe(x.stipend);
  for (const level of [20, 40, 60, 80]) {
    const on = knock(level, level),
      off = knock(level, level, { expShare: false });
    expect(Math.round((100 * on.sat) / on.fought)).toBe(x.benchShare);
    expect(off.sat).toBe(0);
    expect(off.fought).toBe(on.fought);
  }
  expect(Math.round((10 * knock(4, 70).fought) / knock(70, 70).fought) / 10).toBe(x.most);
  expect(Math.round((10 * knock(90, 12).fought) / knock(12, 12).fought) / 10).toBe(x.least);
  expect(xpForNext(x.topLevel)).toBe(0);
  expect(xpForNext(x.topLevel - 1)).toBeGreaterThan(0);
  // What badges vouch for: the strongest of the next leader, then of the Champion.
  // What badges vouch for: two above the strongest of the next leader, then of the Champion.
  expect([x.vouchFirst, x.vouchLast]).toEqual([10, 37]);
  expect(BADGES.map((_, n) => vouchedLevel({ badges: BADGES.slice(0, n), flags: {} }))).toEqual(GYMS.map((gym) => 2 + Math.max(...gym.team.map(([, level]) => level))));
  expect(vouchedLevel({ badges: BADGES, flags: { champion: true } })).toBe(100);
  const cut = (above) => Math.round((100 * knock(37 + above, 37 + above, { as: 'trainer-bugcatcher', badges: 8 }).fought) / knock(37 + above, 37 + above, { as: 'trainer-bugcatcher' }).fought);
  expect([cut(0), cut(1), cut(2), cut(30)]).toEqual([100, x.vouchRest, x.vouchRest, x.vouchRest]);
  expect(x.vouchRest).toBe(3);
  const text = said('stat.xp');
  for (const figure of [xpForNext(5), xpForNext(50), x.wild, x.trainer, x.most, x.least, x.vouchFirst, x.vouchLast, `${x.vouchRest}%`]) expect(text).toContain(String(figure));
  expect(said('term.expShare')).toContain(`${x.benchShare}%`);
  expect(plainText(optionCard('exp-share', 'on', {}).text[0])).toContain(`${x.benchShare}%`);
  expect(said('stat.level')).toContain(String(x.topLevel));
  expect(said('term.money')).toContain(String(x.stipend));
});

test('the world: blackout, Mart, Day Care, potion, party, League, gifts, legends and auras', () => {
  const w = facts.world,
    p = facts.plain;
  const lose = (money) => {
    const state = createGame();
    state.money = money;
    blackout(state);
    return money - state.money;
  };
  expect(lose(100000)).toBe(w.blackoutCap);
  expect(lose(200)).toBe((200 * w.blackoutShare) / 100);
  expect(lose(55)).toBe(Math.floor((55 * w.blackoutShare) / 100));
  expect(said('term.blackout')).toContain(`${w.blackoutShare}%`);
  expect(said('term.blackout')).toContain(String(w.blackoutCap));
  // The Mart.
  expect(p.prices).toEqual({ balls: SHOP.balls.price, potions: SHOP.potions.price });
  const rich = () => Object.assign(createGame(), { money: 1e9, flags: { ...createGame().flags, dex: true } });
  expect(buy(rich(), 'balls', p.buyMost).ok).toBe(true);
  expect(buy(rich(), 'balls', p.buyMost + 1).ok).toBeFalsy();
  for (const figure of [SHOP.balls.price, SHOP.potions.price, p.buyMost]) expect(said('term.mart')).toContain(String(figure));
  expect(buy(createGame(), 'balls', 1).ok).toBeFalsy(); // not before the Sloppydex, as its card says
  // A potion.
  expect(p.potionHeal).toBe(POTION_HEAL);
  const hurt = createGame();
  hurt.party = [Object.assign(createMonster('Snorlax', 30), { hp: 1 })];
  usePotion(hurt, 0);
  expect(hurt.party[0].hp - 1).toBe(p.potionHeal);
  expect(said('item.potion')).toContain(String(p.potionHeal));
  expect(said('stat.hp')).toContain(String(p.potionHeal));
  // The Day Care, the party, the League, the Sloppydex.
  expect(p.care).toEqual({ metres: CARE_METRES_PER_XP, base: CARE_BASE, perLevel: CARE_PER_LEVEL, most: CARE_MAX });
  for (const figure of [CARE_METRES_PER_XP, CARE_BASE, CARE_PER_LEVEL, CARE_MAX]) expect(said('term.dayCare')).toContain(String(figure));
  expect(p.partyLimit).toBe(PARTY_LIMIT);
  expect(said('term.party')).toContain(String(PARTY_LIMIT));
  expect(said('term.league')).toContain(String(LEAGUE.length));
  expect(said('term.dex')).toContain(String(Object.keys(SPECIES).length));
  expect(said('term.badge')).toContain(String(GYMS.length));
  expect(p.temperaments).toEqual([...temperaments]);
  expect(keywordIds().filter((id) => id.startsWith('temper.')).sort()).toEqual(temperaments.map((t) => 'temper.' + t.toLowerCase()).sort());
  // Gifts: the badge count at which each keeper gives, and the early way to the first.
  for (const gift of w.gifts) {
    const ask = (badges, friend = 5) => {
      const state = createGame();
      state.flags.dex = true;
      state.party = [createMonster('Pikachu', friend)];
      state.badges = GYMS.slice(0, badges).map((g) => g.badge);
      return !!interact(state, gift.id).ok;
    };
    expect(ask(gift.badges)).toBe(true);
    expect(ask(gift.badges - 1)).toBe(false);
    if (gift.friend) {
      expect(ask(0, gift.friend)).toBe(true);
      expect(ask(0, gift.friend - 1)).toBe(false);
    }
    const key = 'badge.' + GYMS[gift.badges - 1].id.replace('gym-', '');
    expect(said(key)).toContain(speciesName(gift.species));
  }
  expect(w.gifts.length).toBe(3);
  // Legends and the last badge.
  for (const site of Object.values(LEGENDARIES)) {
    const gym = GYMS.find((g) => g.badge === site.requires);
    if (gym) expect(said('badge.' + gym.id.replace('gym-', ''))).toContain(speciesName(site.species));
  }
  expect(said('badge.' + GYMS.at(-1).id.replace('gym-', ''))).toContain(plainText(copy('glossary.badgeLast')));
  GYMS.forEach((gym, i) => {
    const text = said('badge.' + gym.id.replace('gym-', ''));
    expect(text).toContain(`${i + 1}`);
    expect(text).toContain(gym.payout.toLocaleString('en-US'));
    expect(text).toContain(typeName(gym.type));
  });
  // The badge the field asks for before water and the ferry is the one whose card says so.
  const main = readFileSync(join(root, 'src/main.js'), 'utf8');
  expect(main).toContain(`surf = game.badges.includes('${WATER_BADGE}')`);
  expect(main).toMatch(new RegExp(`kind === 'ferry'[^]{0,80}badges\\.includes\\('${WATER_BADGE}'\\)`));
  const water = GYMS.find((g) => g.badge === WATER_BADGE);
  expect(said('badge.' + water.id.replace('gym-', ''))).toContain(plainText(copy('glossary.badgeWater')));
  // Auras: the first gap of each tier.
  for (const [tier, gap] of [[1, w.aura.blue], [2, w.aura.pink], [3, w.aura.red]]) {
    expect(auraTier(40 + gap, 40)).toBe(tier - 1);
    expect(auraTier(40 + gap + 1, 40)).toBe(tier);
  }
  for (const [id, gap] of [['aura.blue', w.aura.blue], ['aura.pink', w.aura.pink], ['aura.red', w.aura.red]]) {
    expect(said(id)).toContain(String(gap));
    expect(said('term.aura')).toContain(String(gap));
  }
});

test('individual values: what an IV and an EV are worth is what the stat rule gives', () => {
  const v = facts.values;
  expect([v.ivMost, v.evMost]).toEqual([IV_MAX, EV_MAX]);
  const made = (ivs, evs) => createMonster('Rattata', 100, false, { ivs, evs, evsApplied: evs });
  const all = (n) => ({ attack: n, defense: n, speed: n, special: n }),
    worn = (n) => ({ hp: n, attack: n, defense: n, speed: n, special: n });
  expect(made(all(IV_MAX)).attack - made(all(0)).attack).toBe(v.ivSpan);
  expect(made(all(0), worn(EV_MAX)).speed - made(all(0)).speed).toBe(v.evSpan);
  expect(Object.keys(all(0)).length).toBe(v.ivCount);
  for (const figure of [v.ivCount, v.ivMost, v.ivSpan]) expect(said('term.iv')).toContain(String(figure));
  expect(said('term.ev')).toContain(String(v.evSpan));
  // The share of a benched one is said only where a fight gives EVs at all.
  expect(said('term.ev').includes(`${v.evBenchShare}%`)).toBe(v.evBenchShare > 0);
});

test('text speed: the letters a second on an Options card are the pace the text window types at', () => {
  const page = makePage();
  undo = page.install();
  for (const [speed, pace] of Object.entries(TEXT_PACE)) {
    const node = page.doc.createElement('p'),
      line = 'x'.repeat(400),
      typed = printer(page.win, node);
    typed.set(line, speed);
    page.win.advance(pace * 100);
    expect(Math.abs(node.textContent.length - 101)).toBeLessThanOrEqual(2);
    expect(plainText(optionCard('speed', speed, {}).text[0])).toBe(plainText(copy('tips.speedTyped', { rate: Math.round(1000 / pace) })));
  }
  const node = page.doc.createElement('p');
  printer(page.win, node).set('whole', 'instant');
  expect(node.textContent).toBe('whole');
  expect(plainText(optionCard('speed', 'instant', {}).text[0])).toBe(copy('tips.speedInstant'));
});

test('a figure in the glossary is never typed into its sentence: it comes from the rules through a placeholder', () => {
  // 0 (fainting), 1 (one of something, level 1) and 100 (a percentage in full, the top level)
  // are words here, not measurements; every other number must arrive as a value.
  for (const [key, message] of Object.entries(catalogs.ui.glossary)) {
    const typed = message.replace(/\{\{\w+\}\}|\$t\([^)]*\)|\[\[[^\]]*\]\]/g, '').match(/\d+/g) || [];
    expect(typed.filter((n) => !['0', '1', '100'].includes(n)), `glossary.${key}`).toEqual([]);
  }
});
