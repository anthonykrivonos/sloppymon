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
} from '../src/core/state.js';
import { battleAction, catchChance, estimateDamage, startBattle } from '../src/core/battle.js';
import { buy, interact } from '../src/core/game.js';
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
function fight({ hero = {}, foe = {}, moves = ['Harden'], foeMoves = ['Harden'], level = 30, foeLevel = level, bench = [], as = 'wild' } = {}) {
  const state = createGame(),
    a = Object.assign(createMonster('Snorlax', level), hero),
    b = Object.assign(createMonster('Snorlax', foeLevel), foe);
  a.moves = moves.map((n) => moveSlot(n));
  b.moves = foeMoves.map((n) => moveSlot(n));
  state.flags.dex = true;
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
      [from(2), (list) => copy('glossary.typeHurtBy', { type: name, list })],
      [from(0.5), (list) => copy('glossary.typeResists', { type: name, list })],
      [from(0), (list) => copy('glossary.typeIgnores', { type: name, list })],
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

test('statuses: what poison takes, how long sleep lasts and what paralysis costs are what a fight does', () => {
  const { poisonDivisor, poisonLeast, sleepMoves, paralysisChance, paralysisSpeed, immune, immuneTo, known } = facts.status;
  // Poison, on bodies the measurement did not use.
  for (const maxHp of [77, 240, 999]) {
    const f = fight({ hero: { status: 'poison', maxHp, hp: maxHp } });
    f.turn();
    expect(maxHp - f.hero.hp).toBe(Math.max(poisonLeast, Math.floor(maxHp / poisonDivisor)));
  }
  const tiny = fight({ hero: { status: 'poison', maxHp: 5, hp: 5 } });
  tiny.turn();
  expect(5 - tiny.hero.hp).toBe(poisonLeast);
  expect(said('status.poison')).toContain(`1/${poisonDivisor}`);
  // Sleep: the moves lost, whether the sleeper is the faster or the slower of the two.
  for (const speed of [1, 999]) {
    const f = fight({ foeMoves: ['Spore'], hero: { speed } });
    let lost = 0,
      acted = 0;
    for (let i = 0; i < 6 && !(lost && acted > (speed === 999 ? 1 : 0)); i++) {
      f.foe.moves[0].pp = 5;
      const r = f.turn();
      if (beat(r, 'own', 'stuck').length) lost++;
      else acted++;
    }
    expect(lost).toBe(sleepMoves);
  }
  expect(said('status.sleep')).toContain(plainText(copy('glossary.sleep', { count: sleepMoves })));
  // Paralysis: a roll under the chance loses the move, one at it does not.
  const stuck = (roll) => beat(fight({ hero: { status: 'paralysis' } }).turn(() => roll), 'own', 'stuck').length > 0;
  expect(stuck(paralysisChance / 100 - 0.001)).toBe(true);
  expect(stuck(paralysisChance / 100)).toBe(false);
  const first = (foeSpeed) =>
    fight({ hero: { status: 'paralysis', speed: 200 }, foe: { speed: foeSpeed } })
      .turn(() => 0.999)
      .beats.find((b) => b.kind === 'move').side;
  expect(first((200 * paralysisSpeed) / 100)).toBe('own');
  expect(first((200 * paralysisSpeed) / 100 + 1)).toBe('foe');
  expect(said('status.paralysis')).toContain(`${paralysisChance}%`);
  expect(said('status.paralysis')).toContain(`${paralysisSpeed}%`);
  // Which types a status move does nothing to, and a keyword for every status the rules give.
  expect(known.sort()).toEqual([...new Set(Object.values(MOVES).map((m) => m.effect).filter((e) => ['sleep', 'poison', 'paralysis'].includes(e)))].sort());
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
  // No keyword for a status no move gives.
  expect(keywordIds().filter((id) => id.startsWith('status.')).sort()).toEqual(['status.fainted', ...known.map((s) => 'status.' + s)].sort());
});

test('damage: the same-type bonus, stat stages, drain, recoil, healing, the roll and the turn order', () => {
  const d = facts.damage,
    user = { level: 40, attack: 30000, special: 30000, types: [] },
    target = { defense: 80, special: 80, types: ['water'] },
    hit = (attacker, stages = {}, defended = {}) => estimateDamage(attacker, target, 'Slash', stages, defended);
  const near = (a, b) => expect(Math.abs(a - b)).toBeLessThan(0.02);
  near(hit({ ...user, types: ['normal'] }) / hit(user), d.stab);
  near(hit(user, { attack: 1 }) / hit(user), d.up1);
  near(hit(user, { attack: 2 }) / hit(user), d.up2);
  near(hit(user, { attack: d.stageTop }) / hit(user), d.upMost);
  near(hit(user, { attack: -1 }) / hit(user), d.down1);
  near(hit(user, { attack: -2 }) / hit(user), d.down2);
  near(hit(user, { attack: d.stageBottom }) / hit(user), d.downMost);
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
  const struggler = fight({ moves: ['Struggle'], hero: { attack: 900 }, foe: { hp: 9000, maxHp: 9000 } }),
    r2 = struggler.turn();
  expect(beat(r2, 'own', 'hurt')[0].amount).toBe(Math.floor((beat(r2, 'own', 'move')[0].damage * d.recoil) / 100));
  const healer = fight({ moves: ['Soft-Boiled'], hero: { hp: 1, maxHp: 400 } });
  healer.turn();
  expect(healer.hero.hp - 1).toBe((400 * d.heal) / 100);
  for (const [id, figure] of [['term.drain', d.drain], ['term.recoil', d.recoil], ['term.stab', d.stab]])
    expect(said(id)).toContain(String(figure));
  expect(plainText(moveCard('Recover').text.join(' '))).toContain(`${d.heal}%`);
  // The roll: the lowest hit is that share of the highest.
  const roll = (rng) => beat(fight({ moves: ['Slash'], hero: { attack: 50000 }, foe: { hp: 1e9, maxHp: 1e9 } }).turn(rng), 'own', 'move')[0].damage;
  expect(Math.round((100 * roll(() => 0)) / roll(() => 0.999999999))).toBe(d.lowRoll);
  expect(said('term.power')).toContain(`${d.lowRoll}%`);
  // Priority and ties.
  expect(d.priority).toEqual(Object.values(MOVES).filter((m) => m.priority > 0).map((m) => m.name));
  for (const id of d.priority) {
    const slow = fight({ moves: [id], hero: { speed: 1 }, foe: { speed: 500 }, foeMoves: ['Tackle'] });
    expect(slow.turn().beats.find((b) => b.kind === 'move').side).toBe('own');
    expect(said('term.priority')).toContain(moveName(id));
  }
  const tie = fight({ moves: ['Tackle'], foeMoves: ['Tackle'], hero: { speed: 77 }, foe: { speed: 77 } });
  expect(tie.turn().beats.find((b) => b.kind === 'move').side === 'own').toBe(d.tieGoesToPlayer);
  expect(said('stat.speed')).toBe(d.tieGoesToPlayer ? plainText(copy('glossary.speedYours')) : plainText(copy('glossary.speedTheirs')));
  // A full-accuracy move never misses, a miss costs the PP, and the effects are the ones worded.
  const sure = fight({ moves: ['Scratch'], foe: { hp: 1e6, maxHp: 1e6 } });
  expect(beat(sure.turn(() => 0.999999), 'own', 'move')[0].result).toBe('hit');
  const wild = fight({ moves: ['Hypnosis'] }),
    pp = wild.hero.moves[0].pp;
  expect(beat(wild.turn(() => 0.999999), 'own', 'move')[0].result).toBe('miss');
  expect(wild.hero.moves[0].pp).toBe(pp - 1);
  for (const id of Object.keys(MOVES)) expect(() => moveCard(id), id).not.toThrow();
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
    if (move.power && !move.effect && !move.fixed) {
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
  const knock = (level, foeLevel, { as = 'wild', expShare = true } = {}) => {
    const sitter = createMonster('Snorlax', level),
      f = fight({ level, foeLevel, as, hero: { attack: 1e6, speed: 1e6 }, foe: { hp: 1 }, moves: ['Scratch'], bench: [sitter] }),
      was = [look(f.hero), look(sitter)],
      money = f.state.money;
    battleAction(f.state, { type: 'move', index: 0 }, () => 0.5, { expShare });
    return { fought: earned(was[0], f.hero), sat: earned(was[1], sitter), money: f.state.money - money };
  };
  expect(knock(x.level, x.level).fought).toBe(x.wild);
  expect(knock(x.level, x.level, { as: 'trainer-bugcatcher' }).fought).toBe(x.trainer);
  expect(knock(x.level, x.level).money).toBe(x.stipend);
  for (const level of [33, 61, 80]) {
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
  const text = said('stat.xp');
  for (const figure of [xpForNext(5), xpForNext(50), x.wild, x.trainer, x.most, x.least]) expect(text).toContain(String(figure));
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
