// What the tooltips say. Two tables: the glossary (one card for each keyword) and the options
// (one card for whatever a menu row, a move, an item, a mark or a figure is). A card is
//   { id, title, icon, facts: [[label, value]], text: [paragraph] }
// where a label, a value or a paragraph is catalog text that may hold keyword references,
// written [[kind.key]], and figures set apart with `fig`. A reference is an ID, never a name:
// what is shown for it is read from the catalogs when the card is drawn, so a rename cannot
// break one. `stackFor` lays a card over the cards of its keywords. See docs/TOOLTIPS.md.
import { GYMS, MOVES, SHOP, SPECIES, gymPlace } from '../core/content.js';
import { copyForm } from '../core/battle.js';
import { createMonster } from '../core/state.js';
import { auraTier, partyTop } from '../core/aura.js';
import { boardIssue, pickupIssue, careFee } from '../core/daycare.js';
import { knownTemperament } from '../core/temperament.js';
import { against, catchChance, estimateDamage, ruleFacts } from './tooltip-rules.js';
import { credits, typeIcon, visitedSet } from './marks.js';
import { TEXT_PACE, ball, dexNo, esc, icon, statusTag } from './handheld.js';
import { badgeIcon } from './roster.js';
import { recordFor } from './register.js';
import {
  STATUS_KEYS,
  TYPE_KEYS,
  badgeName,
  itemName,
  moveName,
  personName,
  placeName,
  speciesName,
  statusName,
  temperamentName,
  term,
  typeName,
} from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';

const OPEN = '\uE000',
  CLOSE = '\uE001';
/** A figure from the rules, set apart where it is drawn. */
export const fig = (value) => `${OPEN}${value}${CLOSE}`;
/** A reference to a keyword, as catalog text writes it. */
export const kw = (id) => `[[${id}]]`;
const REFERENCE = /\[\[([a-z]+\.[A-Za-z0-9-]+)\]\]/g;
const money = (n) => fig(credits(n));
/** Names as a list in a sentence: "A, B and C". */
export const listOf = (items) =>
  items.length
    ? items.reduce((first, next, i) =>
        i === items.length - 1 ? copy('tips.listLast', { first, next }) : copy('tips.listMore', { first, next }),
      )
    : '';
const typeNames = (types) => listOf(types.map((t) => typeName(t)));
const typeRefs = (types) => listOf(types.map((t) => kw('type.' + t)));
const typeMark = (type) => icon(typeIcon(type));
const mon = (m) => speciesName(m.species);
const badgeKey = (gym) => 'badge.' + gym.id.replace(/^gym-/, '');
const temperKey = (id) => 'temper.' + id.toLowerCase();
const AURAS = ['blue', 'pink', 'red'];

// ---------------------------------------------------------------------------------------------
// The glossary. `title` and `icon` are cheap and are asked for every mark in a text; `text`
// is asked only when the card is drawn.
function typeEntry(type) {
  const flavor = {
    normal: () => copy('glossary.typeNormal'),
    fire: () => copy('glossary.typeFire'),
    water: () => copy('glossary.typeWater'),
    electric: () => copy('glossary.typeElectric'),
    grass: () => copy('glossary.typeGrass'),
    ice: () => copy('glossary.typeIce'),
    fighting: () => copy('glossary.typeFighting'),
    poison: () => copy('glossary.typePoison'),
    ground: () => copy('glossary.typeGround'),
    flying: () => copy('glossary.typeFlying'),
    psychic: () => copy('glossary.typePsychic'),
    bug: () => copy('glossary.typeBug'),
    rock: () => copy('glossary.typeRock'),
    ghost: () => copy('glossary.typeGhost'),
    dragon: () => copy('glossary.typeDragon'),
  }[type];
  return {
    title: () => typeName(type),
    icon: () => typeMark(type),
    text() {
      const { list, chart } = ruleFacts().types,
        row = chart[type],
        name = typeName(type),
        some = (types, words) => (types.length ? [words(typeNames(types))] : []);
      // Three paragraphs: what it is, what its moves do, what moves do to it.
      const para = (...sentences) => sentences.flat().join(' ');
      return [
        para(copy('glossary.typeIntro', { count: fig(list.length) }), flavor()),
        para(
          some(row.strong, (names) => copy('glossary.typeStrong', { type: name, list: names })),
          some(row.weak, (names) => copy('glossary.typeWeak', { type: name, list: names })),
          some(row.none, (names) => copy('glossary.typeNone', { type: name, list: names })),
          copy('glossary.typeMatchup'),
        ),
        para(
          some(row.hurtBy, (names) => copy('glossary.typeHurtBy', { list: names })),
          some(row.resists, (names) => copy('glossary.typeResists', { list: names })),
          some(row.ignores, (names) => copy('glossary.typeIgnores', { list: names })),
        ),
      ].filter(Boolean);
    },
  };
}
function statusEntry(status, text) {
  return {
    title: () => statusName(status),
    icon: () => statusTag(status === 'fainted' ? { hp: 0 } : { hp: 1, status }),
    text() {
      const immune = ruleFacts().status.immuneTo[status] || [];
      return [...text(), ...(immune.length ? [copy('glossary.statusImmune', { list: typeRefs(immune) })] : [])];
    },
  };
}
function badgeEntry(gym, index) {
  return {
    title: () => badgeName(gym.badge),
    icon: (ctx) => badgeIcon(index, !ctx?.state || (ctx.state.badges || []).includes(gym.badge)),
    text(ctx) {
      const { world, plain } = ruleFacts(),
        count = index + 1,
        legends = world.legends.filter((site) => site.requires === gym.badge);
      return [
        copy('glossary.badgeWho', {
          number: fig(count),
          count: fig(plain.gyms),
          leader: personName(gym.name),
          gym: placeName(gymPlace(gym)),
          payout: money(gym.payout),
          type: kw('type.' + gym.type),
        }),
        ...world.gifts
          .filter((gift) => gift.badges === count)
          .map((gift) =>
            gift.friend
              ? copy('glossary.badgeGiftEarly', { species: speciesName(gift.species), level: fig(gift.friend) })
              : copy('glossary.badgeGift', { species: speciesName(gift.species) }),
          ),
        ...(gym.badge === WATER_BADGE ? [copy('glossary.badgeWater')] : []),
        ...(legends.length
          ? [copy('glossary.badgeLegends', { list: listOf(legends.map((site) => speciesName(site.species))) })]
          : []),
        ...(count === plain.gyms ? [copy('glossary.badgeLast')] : []),
        ...(ctx?.state?.badges
          ? [ctx.state.badges.includes(gym.badge) ? copy('glossary.badgeHave') : copy('glossary.badgeMissing')]
          : []),
      ];
    },
  };
}
/** The badge the field asks for before it lets the player onto water or the ferry (src/main.js). */
export const WATER_BADGE = 'Soul Badge';
const plain = (title, mark, text) => ({ title, icon: () => icon(mark), text });
const GLOSSARY = {
  ...Object.fromEntries(
    ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon'].map(
      (type) => ['type.' + type, typeEntry(type)],
    ),
  ),
  'type.typeless': plain(
    () => typeName('typeless'),
    'star',
    () => [copy('glossary.typeless', { move: moveName('Struggle') })],
  ),
  'status.sleep': statusEntry('sleep', () => {
    const { sleepLeast, sleepMost, restTurns } = ruleFacts().status;
    return [
      copy('glossary.sleep', { least: fig(sleepLeast), most: fig(sleepMost), rest: moveName('Rest'), restTurns: fig(restTurns) }),
      copy('glossary.sleepMore'),
    ];
  }),
  'status.paralysis': statusEntry('paralysis', () => {
    const { paralysisChance, paralysisSpeed } = ruleFacts().status;
    return [copy('glossary.paralysis', { chance: fig(paralysisChance), speed: fig(paralysisSpeed) })];
  }),
  'status.poison': statusEntry('poison', () => {
    const { poisonDivisor, poisonLeast } = ruleFacts().status;
    return [
      copy('glossary.poison', { divisor: fig(poisonDivisor), least: fig(poisonLeast) }),
      copy('glossary.poisonBad', { move: moveName('Toxic') }),
    ];
  }),
  'status.burn': statusEntry('burn', () => {
    const { burnDivisor, burnAttack } = ruleFacts().status;
    return [copy('glossary.burn', { divisor: fig(burnDivisor), attack: fig(burnAttack) })];
  }),
  'status.freeze': statusEntry('freeze', () => [
    copy('glossary.freeze', { moves: listOf(ruleFacts().status.thaw.map((id) => moveName(id))) }),
  ]),
  'status.fainted': statusEntry('fainted', () => [copy('glossary.fainted')]),
  'stat.hp': plain(
    () => copy('roster.statHp'),
    'potion',
    () => [copy('glossary.hp', { potion: fig(ruleFacts().plain.potionHeal) })],
  ),
  'stat.attack': plain(() => copy('roster.statAttack'), 'arrow', () => [copy('glossary.attack')]),
  'stat.defense': plain(() => copy('roster.statDefense'), 'lock', () => [copy('glossary.defense')]),
  'stat.special': plain(() => copy('roster.statSpecial'), 'star', () => [copy('glossary.special')]),
  'stat.speed': plain(
    () => copy('roster.statSpeed'),
    'run',
    () => [
      { toss: () => copy('glossary.speedToss'), yours: () => copy('glossary.speedYours'), theirs: () => copy('glossary.speedTheirs') }[
        ruleFacts().damage.tie
      ](),
    ],
  ),
  'stat.evasion': plain(() => copy('glossary.evasionTitle'), 'run', () => [copy('glossary.evasion')]),
  'stat.level': plain(
    () => copy('glossary.levelTitle'),
    'flag',
    () => [copy('glossary.level', { top: fig(ruleFacts().xp.topLevel) })],
  ),
  'stat.xp': plain(
    () => copy('glossary.xpTitle'),
    'plus',
    () => {
      const { xp } = ruleFacts(),
        cost = (level) => createMonster('Pikachu', level).xpNext;
      return [
        copy('glossary.xp', { low: fig(5), lowCost: fig(cost(5)), high: fig(50), highCost: fig(cost(50)) }),
        copy('glossary.xpWorth', {
          level: fig(xp.level),
          wild: fig(xp.wild),
          trainer: fig(xp.trainer),
          most: fig(xp.most),
          least: fig(xp.least),
        }),
        copy('glossary.xpVouch', {
          first: fig(xp.vouchFirst),
          last: fig(xp.vouchLast),
          rest: fig(xp.vouchRest),
        }),
      ];
    },
  ),
  'term.pp': plain(
    () => copy('glossary.ppTitle'),
    'journal',
    () => [copy('glossary.pp', { struggle: moveName('Struggle') })],
  ),
  'term.power': plain(
    () => copy('glossary.powerTitle'),
    'electric',
    () => [copy('glossary.power', { low: fig(ruleFacts().damage.lowRoll) })],
  ),
  'term.accuracy': plain(
    () => copy('glossary.accuracyTitle'),
    'compass',
    () => [copy('glossary.accuracy', { sure: fig(100) })],
  ),
  'term.stab': plain(
    () => copy('glossary.stabTitle'),
    'plus',
    () => [copy('glossary.stab', { mult: fig(ruleFacts().damage.stab) })],
  ),
  'term.matchup': plain(
    () => copy('glossary.matchupTitle'),
    'check',
    () => {
      const { strong, strongTwice, weak, weakTwice } = ruleFacts().types;
      return [
        copy('glossary.matchup', {
          strong: fig(strong),
          strongTwice: fig(strongTwice),
          weak: fig(weak),
          weakTwice: fig(weakTwice),
        }),
      ];
    },
  ),
  'term.physical': plain(
    () => copy('glossary.physicalTitle'),
    'fighting',
    () => [copy('glossary.physical', { list: typeNames(ruleFacts().types.physical) })],
  ),
  'term.specialMove': plain(
    () => copy('glossary.specialMoveTitle'),
    'psychic',
    () => [copy('glossary.specialMove', { list: typeNames(ruleFacts().types.special) })],
  ),
  'term.statusMove': plain(() => copy('glossary.statusMoveTitle'), 'speech', () => [copy('glossary.statusMove')]),
  'term.stage': plain(
    () => copy('glossary.stageTitle'),
    'swap',
    () => {
      const d = ruleFacts().damage;
      return [
        copy('glossary.stage', {
          up1: fig(d.up1),
          up2: fig(d.up2),
          top: fig(d.stageTop),
          upMost: fig(d.upMost),
          down1: fig(d.down1),
          down2: fig(d.down2),
          downMost: fig(d.downMost),
        }),
      ];
    },
  ),
  'term.priority': plain(
    () => copy('glossary.priorityTitle'),
    'run',
    () => [copy('glossary.priority', { moves: listOf(ruleFacts().damage.priority.map((id) => moveName(id))) })],
  ),
  'term.drain': plain(
    () => copy('glossary.drainTitle'),
    'potion',
    () => [copy('glossary.drain', { percent: fig(ruleFacts().damage.drain) })],
  ),
  'term.recoil': plain(
    () => copy('glossary.recoilTitle'),
    'close',
    () => [copy('glossary.recoil', { percent: fig(ruleFacts().damage.recoil) })],
  ),
  'term.fixed': plain(() => copy('glossary.fixedTitle'), 'lock', () => [copy('glossary.fixed')]),
  'term.crit': plain(
    () => copy('glossary.critTitle'),
    'star',
    () => {
      const c = ruleFacts().damage.crit;
      return [
        copy('glossary.crit', { times: fig(c.levelTimes) }),
        copy('glossary.critChance', {
          low: fig(c.slowestRate),
          slowest: speciesName(c.slowest),
          high: fig(c.fastestRate),
          fastest: speciesName(c.fastest),
        }),
        copy('glossary.critSharp', {
          moves: listOf(c.sharp.map((id) => moveName(id))),
          sharp: fig(c.sharpTimes),
          focus: moveName('Focus Energy'),
          focusTimes: fig(c.focusTimes),
        }),
      ];
    },
  ),
  'term.hits': plain(
    () => copy('glossary.hitsTitle'),
    'plus',
    () => {
      const h = ruleFacts().damage.hits;
      return [
        copy('glossary.hits', { least: fig(h.least), most: fig(h.most), many: listOf(h.many.map((id) => moveName(id))) }),
        copy('glossary.hitsTwice', { twice: listOf(h.twice.map((id) => moveName(id))) }),
      ];
    },
  ),
  'term.charge': plain(
    () => copy('glossary.chargeTitle'),
    'journal',
    () => {
      const d = ruleFacts().damage;
      return [
        copy('glossary.charge', { moves: listOf(d.charge.map((id) => moveName(id))) }),
        copy('glossary.chargeAway', { away: listOf(d.away.map((id) => moveName(id))), swift: moveName('Swift') }),
      ];
    },
  ),
  'term.recharge': plain(
    () => copy('glossary.rechargeTitle'),
    'mute',
    () => [copy('glossary.recharge', { move: listOf(ruleFacts().damage.recharge.map((id) => moveName(id))) })],
  ),
  'term.ohko': plain(
    () => copy('glossary.ohkoTitle'),
    'close',
    () => {
      const d = ruleFacts().damage;
      return [copy('glossary.ohko', { moves: listOf(d.ohko.map((id) => moveName(id))), accuracy: fig(d.ohkoAccuracy) })];
    },
  ),
  'term.flinch': plain(() => copy('glossary.flinchTitle'), 'close', () => [copy('glossary.flinch')]),
  'term.confusion': plain(
    () => copy('glossary.confusionTitle'),
    'swap',
    () => {
      const st = ruleFacts().status;
      return [
        copy('glossary.confusion', {
          self: fig(st.confusionSelf),
          power: fig(st.confusionPower),
          least: fig(st.confusionLeast),
          most: fig(st.confusionMost),
        }),
      ];
    },
  ),
  'term.trap': plain(
    () => copy('glossary.trapTitle'),
    'lock',
    () => {
      const d = ruleFacts().damage;
      return [copy('glossary.trap', { moves: listOf(d.trap.map((id) => moveName(id))), least: fig(d.hits.least), most: fig(d.hits.most) })];
    },
  ),
  'term.seed': plain(
    () => moveName('Leech Seed'),
    'grass',
    () => [copy('glossary.seed', { divisor: fig(ruleFacts().status.seedDivisor), type: kw('type.grass') })],
  ),
  'term.substitute': plain(
    () => moveName('Substitute'),
    'party',
    () => [copy('glossary.substitute', { cost: fig(ruleFacts().damage.substituteCost) })],
  ),
  'term.screen': plain(
    () => copy('glossary.screenTitle'),
    'lock',
    () => [copy('glossary.screen', { reflect: moveName('Reflect'), lightScreen: moveName('Light Screen') })],
  ),
  'term.badPoison': plain(
    () => copy('glossary.badPoisonTitle'),
    'poison',
    () => [copy('glossary.badPoison', { divisor: fig(ruleFacts().status.poisonDivisor), move: moveName('Toxic') })],
  ),
  'term.catch': plain(
    () => copy('glossary.catchTitle'),
    'ball',
    () => {
      const c = ruleFacts().capture;
      return [
        copy('glossary.catch', { base: fig(c.base), empty: fig(c.empty), status: fig(c.status), most: fig(c.most) }),
        copy('glossary.catchHard', { count: fig(c.hard.length), hard: fig(c.hardBase), legend: fig(c.legendBase) }),
      ];
    },
  ),
  'term.trainer': plain(() => term('trainer'), 'party', () => [copy('glossary.trainer')]),
  'term.blackout': plain(
    () => copy('glossary.blackoutTitle'),
    'mute',
    () => {
      const { blackoutShare, blackoutCap } = ruleFacts().world;
      return [copy('glossary.blackout', { share: fig(blackoutShare), cap: money(blackoutCap) })];
    },
  ),
  'term.money': plain(
    () => copy('glossary.moneyTitle'),
    'badge',
    () => {
      const { xp } = ruleFacts();
      return [copy('glossary.money', { currency: term('dollars'), stipend: money(xp.stipend), level: fig(xp.level) })];
    },
  ),
  'term.party': plain(
    () => copy('glossary.partyTitle'),
    'party',
    () => [copy('glossary.party', { limit: fig(ruleFacts().plain.partyLimit) })],
  ),
  'term.storage': plain(() => term('storageSystem'), 'box', () => [copy('glossary.storage')]),
  'term.center': plain(() => term('monCenter'), 'plus', () => [copy('glossary.center')]),
  'term.mart': plain(
    () => term('mart'),
    'bag',
    () => {
      const { prices, buyMost } = ruleFacts().plain;
      return [copy('glossary.mart', { ball: money(prices.balls), potion: money(prices.potions), most: fig(buyMost) })];
    },
  ),
  'term.dayCare': plain(
    () => term('dayCare'),
    'grass',
    () => {
      const { care } = ruleFacts().plain;
      return [
        copy('glossary.dayCare', {
          metres: fig(care.metres),
          base: money(care.base),
          perLevel: money(care.perLevel),
          most: money(care.most),
        }),
      ];
    },
  ),
  'term.evolution': plain(() => copy('glossary.evolutionTitle'), 'arrow', () => [copy('glossary.evolution')]),
  'term.expShare': plain(
    () => itemName('Exp. Share'),
    'swap',
    () => [copy('glossary.expShare', { share: fig(ruleFacts().xp.benchShare) })],
  ),
  'term.iv': plain(
    () => term('iv'),
    'star',
    () => {
      const { values } = ruleFacts();
      return [
        copy('glossary.iv', { count: fig(values.ivCount), most: fig(values.ivMost), span: fig(values.ivSpan) }),
        copy('glossary.ivNeutral'),
      ];
    },
  ),
  'term.ev': plain(
    () => term('ev'),
    'plus',
    () => {
      const { values } = ruleFacts();
      return [
        copy('glossary.ev', { most: fig(values.evSpan) }),
        // Said only where the rules do it: a fight that gives none is not described as giving some.
        ...(values.evBenchShare ? [copy('glossary.evEarn', { share: fig(values.evBenchShare) })] : []),
      ];
    },
  ),
  'term.dex': plain(
    () => term('dex'),
    'guide',
    () => [copy('glossary.dex', { total: fig(ruleFacts().plain.species) })],
  ),
  'term.seen': plain(() => copy('roster.seenCount'), 'camera', () => [copy('glossary.seen')]),
  'term.owned': plain(() => copy('roster.ownCount'), 'ball', () => [copy('glossary.owned')]),
  'term.badge': plain(
    () => term('badge'),
    'badge',
    () => [copy('glossary.badge', { count: fig(ruleFacts().plain.gyms) })],
  ),
  'term.gym': plain(() => term('gym'), 'flag', () => [copy('glossary.gym')]),
  'term.league': plain(
    () => term('league'),
    'star',
    () => [copy('glossary.league', { count: fig(ruleFacts().plain.league) })],
  ),
  'term.aura': plain(
    () => copy('glossary.auraTitle'),
    'fire',
    () => {
      const { aura } = ruleFacts().world;
      return [copy('glossary.aura', { blue: fig(aura.blue), pink: fig(aura.pink), red: fig(aura.red) })];
    },
  ),
  'aura.blue': plain(
    () => copy('glossary.auraBlueTitle'),
    'fire',
    () => [copy('glossary.auraBlue', { gap: fig(ruleFacts().world.aura.blue) })],
  ),
  'aura.pink': plain(
    () => copy('glossary.auraPinkTitle'),
    'fire',
    () => [copy('glossary.auraPink', { gap: fig(ruleFacts().world.aura.pink) })],
  ),
  'aura.red': plain(
    () => copy('glossary.auraRedTitle'),
    'fire',
    () => [copy('glossary.auraRed', { gap: fig(ruleFacts().world.aura.red) })],
  ),
  'term.temperament': plain(
    () => copy('roster.temperamentLabel'),
    'speech',
    () => [copy('glossary.temperament', { list: listOf(ruleFacts().plain.temperaments.map((id) => temperamentName(id))) })],
  ),
  'temper.bold': plain(() => temperamentName('Bold'), 'speech', () => [copy('glossary.temperBold')]),
  'temper.curious': plain(() => temperamentName('Curious'), 'speech', () => [copy('glossary.temperCurious')]),
  'temper.timid': plain(() => temperamentName('Timid'), 'speech', () => [copy('glossary.temperTimid')]),
  'temper.calm': plain(() => temperamentName('Calm'), 'speech', () => [copy('glossary.temperCalm')]),
  'term.save': plain(() => copy('glossary.saveTitle'), 'journal', () => [copy('glossary.save')]),
  'item.potion': plain(
    () => itemName('potions'),
    'potion',
    () => {
      const { potionHeal, prices } = ruleFacts().plain;
      return [copy('glossary.potion', { heal: fig(potionHeal), price: money(prices.potions) })];
    },
  ),
  'item.ball': {
    title: () => itemName('balls'),
    icon: () => ball(),
    text: () => [copy('glossary.ball', { price: money(ruleFacts().plain.prices.balls) })],
  },
  ...Object.fromEntries(GYMS.map((gym, i) => [badgeKey(gym), badgeEntry(gym, i)])),
};
/** Every keyword there is, in the order of the table. */
export const keywordIds = () => Object.keys(GLOSSARY);
export const isKeyword = (id) => Object.hasOwn(GLOSSARY, id);
/** What a reference shows in a running text: the keyword's own name, from the catalogs. */
export function keywordTitle(id) {
  if (!isKeyword(id)) throw new Error(`Unknown tooltip keyword [[${id}]]`);
  return GLOSSARY[id].title();
}
/** The card of a keyword. */
export function keywordCard(id, ctx = {}) {
  if (!isKeyword(id)) throw new Error(`Unknown tooltip keyword [[${id}]]`);
  const entry = GLOSSARY[id];
  return { id: 'kw:' + id, keyword: id, title: entry.title(), icon: entry.icon(ctx), facts: [], text: entry.text(ctx) };
}

// ---------------------------------------------------------------------------------------------
// Options.
const card = (id, title, mark, text, facts = []) => ({
  id,
  title,
  icon: mark,
  facts,
  text: text.filter(Boolean),
});
/** A keyword's own card with something about this one in front: an item in the bag, a stat row. */
function keywordWith(id, key, ctx, first = [], facts = []) {
  const base = keywordCard(key, ctx);
  return { ...base, id, facts, text: [...first.filter(Boolean), ...base.text] };
}
const statusKey = (m) =>
  m.hp === 0 ? 'status.fainted' : m.status && isKeyword('status.' + m.status) ? 'status.' + m.status : null;
const typesOf = (m) => (m.types || SPECIES[m.species]?.types || []).filter((t) => isKeyword('type.' + t));
const vitals = (m) => [
  [kw('stat.level'), fig(m.level)],
  [kw('stat.hp'), copy('tips.factHp', { hp: fig(m.hp), max: fig(m.maxHp) })],
  ...(typesOf(m).length ? [[copy('tips.factTypes'), typeRefs(typesOf(m))]] : []),
  ...(statusKey(m) ? [[copy('tips.factStatus'), kw(statusKey(m))]] : []),
];

/** What the opponent of the fight in `ctx` is, with both sides' stages, or null. */
function fightOf(ctx) {
  const b = ctx.state?.battle,
    hero = b && ctx.state.party?.[b.active || 0];
  return b?.enemy && hero ? { b, hero, foe: b.enemy } : null;
}
/**
 * The card of a move. `slot` is the move as a monster holds it (its PP), `user` the monster
 * that would use it, `fight` the fight it would be used in: each may be missing.
 */
export function moveCard(id, { slot = null, user = null, fight = null } = {}) {
  const move = MOVES[id];
  if (!move) return null;
  const { damage, status } = ruleFacts(),
    damaging = move.damaging,
    blow = move.family === 'hit',
    typed = blow && !move.set && !move.ohko,
    statRef = (stat) => (stat === 'accuracy' ? kw('term.accuracy') : kw('stat.' + stat)),
    parts = [];
  if (id === 'Struggle') parts.push(copy('tips.moveStruggle'));
  if (damaging) {
    parts.push(move.category === 'special' ? copy('tips.moveSpecial') : copy('tips.movePhysical'));
    if (move.set === 'level') parts.push(copy('tips.moveFixed'));
    else if (move.set === 'half') parts.push(copy('tips.moveSetHalf'));
    else if (move.set === 'psywave') parts.push(copy('tips.moveSetWave', { times: fig(damage.set.waveTimes) }));
    else if (move.set) parts.push(copy('tips.moveSetAmount', { amount: fig(move.set) }));
    if (move.ohko) parts.push(copy('tips.moveOhko'));
    if (user && typed && (user.types || []).includes(move.type))
      parts.push(copy('tips.moveStab', { species: mon(user) }));
    if ((move.priority ?? 0) > 0) parts.push(copy('tips.movePriority'));
    if ((move.priority ?? 0) < 0) parts.push(copy('tips.moveLast'));
    if (move.sharp) parts.push(copy('tips.moveSharp', { times: fig(damage.crit.sharpTimes) }));
    if (move.hits === 'many') parts.push(copy('tips.moveHitsMany', { least: fig(damage.hits.least), most: fig(damage.hits.most) }));
    if (move.hits === 2) parts.push(copy('tips.moveHitsTwice'));
    if (move.sure) parts.push(copy('tips.moveSure'));
    if (move.charge) parts.push(move.away ? copy('tips.moveChargeAway') : copy('tips.moveCharge'));
    if (move.recharge) parts.push(copy('tips.moveRecharge'));
    if (move.trap) parts.push(copy('tips.moveTrap', { least: fig(damage.hits.least), most: fig(damage.hits.most) }));
    if (move.thrash) parts.push(copy('tips.moveThrash'));
    if (move.rage) parts.push(copy('tips.moveRage'));
    if (move.ail) parts.push(copy('tips.moveMayAil', { chance: fig(move.chance), status: kw('status.' + move.ail), type: kw('type.' + move.type) }));
    if (move.flinch) parts.push(copy('tips.moveMayFlinch', { chance: fig(move.flinch) }));
    if (move.confuse) parts.push(copy('tips.moveMayConfuse', { chance: fig(move.confuse) }));
    if (move.lower) parts.push(copy('tips.moveMayLower', { chance: fig(move.chance), stat: statRef(move.lower) }));
    if (move.dream) parts.push(copy('tips.moveDream'));
    if (move.drain) parts.push(copy('tips.moveDrain', { percent: fig(damage.drain) }));
    if (move.recoil) parts.push(copy('tips.moveRecoil', { percent: fig(Math.round(100 / move.recoil)) }));
    if (move.crash) parts.push(copy('tips.moveCrash', { amount: fig(damage.crashDamage) }));
    if (move.explode) parts.push(copy('tips.moveExplode'));
    if (move.payDay) parts.push(copy('tips.movePayDay', { amount: fig(damage.payDay) }));
    if (move.family === 'counter') parts.push(copy('tips.moveCounter', { normal: kw('type.normal'), fighting: kw('type.fighting') }));
    if (move.family === 'bide') parts.push(copy('tips.moveBide'));
  } else {
    parts.push(copy('tips.moveStatus'));
    const wording = {
      stat: () => {
        const count = Math.abs(move.change),
          ref = statRef(move.stat);
        if (move.on === 'self' && move.change > 0) return [copy('tips.moveRaise', { stat: ref, count })];
        if (move.on === 'foe' && move.change < 0) return [copy('tips.moveLower', { stat: ref, count })];
        throw new Error(`No tooltip wording for the effect of ${id}`);
      },
      status: () => {
        const given = move.status === 'toxic' ? 'poison' : move.status,
          immune = status.immune[id] || [];
        return [
          copy('tips.moveInflict', { status: kw('status.' + given) }),
          move.status === 'toxic' ? copy('tips.moveToxic') : '',
          immune.length ? copy('tips.moveImmune', { list: typeNames(immune) }) : '',
        ];
      },
      confuse: () => [copy('tips.moveConfuse')],
      leave: () => [id === 'Teleport' ? copy('tips.moveTeleport') : copy('tips.moveDriveOff')],
      disable: () => [copy('tips.moveDisable', { least: fig(status.disableLeast), most: fig(status.disableMost) })],
      guard: () => [
        {
          mist: () => copy('tips.moveMist'),
          reflect: () => copy('tips.moveReflect'),
          lightScreen: () => copy('tips.moveLightScreen'),
          focus: () => copy('tips.moveFocus', { times: fig(damage.crit.focusTimes) }),
        }[move.guard](),
      ],
      seed: () => [copy('tips.moveSeed')],
      mimic: () => [copy('tips.moveMimic')],
      heal: () => [
        move.rest
          ? copy('tips.moveRest', { turns: fig(status.restTurns) })
          : copy('tips.moveHeal', { percent: fig(damage.heal) }),
      ],
      haze: () => [copy('tips.moveHaze')],
      metronome: () => [copy('tips.moveMetronome')],
      mirror: () => [copy('tips.moveMirror')],
      transform: () => {
        const copied = createMonster('Ditto', 5);
        copyForm(copied, createMonster('Pikachu', 5));
        return [copy('tips.moveTransform', { pp: fig(copied.moves[0].maxPp) })];
      },
      splash: () => [copy('tips.moveSplash')],
      conversion: () => [copy('tips.moveConversion')],
      substitute: () => [copy('tips.moveSubstitute', { cost: fig(damage.substituteCost) })],
    }[move.family];
    if (!wording) throw new Error(`No tooltip wording for the effect of ${id}`);
    parts.push(...wording());
  }
  if (fight) {
    const foe = mon(fight.foe);
    if (blow) {
      const mult = typed ? against(move.type, fight.foe) : 1,
        dealt = Math.min(fight.foe.hp, estimateDamage(fight.hero, fight.foe, id, fight.b.playerStages, fight.b.enemyStages, fight.b.enemyVol)),
        figures = {
          foe,
          damage: fig(dealt),
          share: fig(Math.round((100 * dealt) / Math.max(1, fight.foe.maxHp))),
        };
      parts.push(
        !mult
          ? copy('tips.vsNone', { foe })
          : move.ohko && !dealt
            ? copy('tips.vsFaster', { foe })
            : mult > 1
              ? copy('tips.vsStrong', { ...figures, mult: fig(mult) })
              : mult < 1
                ? copy('tips.vsWeak', { ...figures, mult: fig(mult) })
                : copy('tips.vsEven', figures),
      );
    } else if (move.family === 'status') {
      const immune = (status.immune[id] || []).some((t) => (fight.foe.types || []).includes(t));
      parts.push(
        fight.foe.status
          ? copy('tips.vsHasStatus', { foe })
          : immune
            ? copy('tips.vsImmune', { foe })
            : copy('tips.vsWorks', { foe }),
      );
    }
  }
  if (slot && !slot.pp && id !== 'Struggle') parts.push(copy('tips.moveNoPp'));
  const typeKey = 'type.' + move.type;
  return card('move:' + id, moveName(id), typeMark(move.type), parts, [
    [copy('tips.factType'), isKeyword(typeKey) ? kw(typeKey) : typeName(move.type)],
    ...(blow && (move.power > 1 || move.set === 'level')
      ? [[kw('term.power'), move.set === 'level' ? kw('stat.level') : fig(move.power)]]
      : []),
    [kw('term.accuracy'), copy('tips.factPercent', { value: fig(move.accuracy) })],
    [
      kw('term.pp'),
      slot && id !== 'Struggle'
        ? copy('tips.factPp', { pp: fig(slot.pp), max: fig(slot.maxPp) })
        : fig(id === 'Struggle' ? copy('tips.factNone') : move.maxPp),
    ],
  ]);
}

function memberCard(id, m, index, ctx, first) {
  return card(id, mon(m), ball(), [
    first,
    index === 0 && !ctx.state?.battle ? copy('tips.memberLead') : '',
    m.hp === 0
      ? copy('tips.memberFainted')
      : statusKey(m)
        ? copy('tips.memberStatus', { status: kw(statusKey(m)) })
        : '',
    knownTemperament(m.temperament)
      ? copy('tips.memberTemperament', { temperament: kw(temperKey(m.temperament)) })
      : '',
  ], vitals(m));
}
const potionGain = (m) => Math.min(ruleFacts().plain.potionHeal, m.maxHp - m.hp);
const KEY_ITEMS = {
  map: () => copy('tips.keyMap'),
  parcel: () => copy('tips.keyParcel'),
  flute: () => copy('tips.keyFlute'),
  ticket: () => copy('tips.keyTicket'),
  cut: () => copy('tips.keyCut'),
  'lift-key': () => copy('tips.keyLiftKey'),
  scope: () => copy('tips.keyScope'),
  fossil: () => copy('tips.keyFossil'),
  amber: () => copy('tips.keyAmber'),
};
const KEY_NAMES = { fossil: (ctx) => (ctx.info?.field?.moonFossil === 'helix' ? 'helix' : 'dome') };
const START = {
  guide: (ctx) =>
    keywordWith('start:guide', 'term.dex', ctx, [copy('tips.startDex')], [
      [kw('term.seen'), fig(dexCount(ctx.state).seen)],
      [kw('term.owned'), fig(dexCount(ctx.state).owned)],
    ]),
  party: (ctx) =>
    keywordWith('start:party', 'term.party', ctx, [copy('tips.startParty')], [
      [
        copy('tips.factHave'),
        copy('tips.factCount', { have: fig((ctx.state?.party || []).length), limit: fig(ruleFacts().plain.partyLimit) }),
      ],
    ]),
  bag: (ctx) =>
    card('start:bag', copy('sheet.bag'), icon('bag'), [copy('tips.startBag')], [
      [kw('item.potion'), fig(Number(ctx.state?.bag?.potions) || 0)],
      [kw('item.ball'), fig(Number(ctx.state?.bag?.balls) || 0)],
    ]),
  card: (ctx) =>
    card('start:card', term('trainerCard'), icon('badge'), [copy('tips.startCard')], [
      [kw('term.badge'), copy('tips.factCount', { have: fig((ctx.state?.badges || []).length), limit: fig(ruleFacts().plain.gyms) })],
      [kw('term.money'), money(ctx.state?.money)],
    ]),
  save: (ctx) => keywordWith('start:save', 'term.save', ctx, [copy('tips.startSave')]),
  settings: () => card('start:settings', copy('sheet.settings'), icon('settings'), [copy('tips.startOptions')]),
  exit: () => card('start:exit', copy('startMenu.exit'), icon('back'), [copy('tips.startExit')]),
};
function dexCount(state = {}) {
  const owned = new Set([
      ...(state.dex?.caught || []),
      ...(state.party || []).map((m) => m.species),
      ...(state.box || []).map((m) => m.species),
    ]),
    seen = new Set([...(state.dex?.seen || []), ...owned]);
  return { seen: seen.size, owned: owned.size, has: (id) => (owned.has(id) ? 'owned' : seen.has(id) ? 'seen' : '') };
}
function shopQuote(ctx, key) {
  const price = SHOP[key].price,
    cash = Number(ctx.state?.money) || 0,
    afford = Math.min(ruleFacts().plain.buyMost, Math.floor(cash / price));
  return { price, cash, afford, have: Number(ctx.state?.bag?.[key]) || 0 };
}
const itemKey = (key) => (key === 'balls' ? 'item.ball' : 'item.potion');

/**
 * The card of an option, from what its element says it is: `op` and `value` are the action of a
 * row (data-fu, data-val), or the kind and argument of a mark (data-tip="kind:argument").
 * Null when it has none.
 */
export function optionCard(op, value, ctx = {}) {
  const state = ctx.state || {},
    party = state.party || [],
    bag = state.bag || {},
    local = ctx.local || {},
    facts = ruleFacts(),
    at = Number(value),
    fight = fightOf(ctx);
  switch (op) {
    case 'kw':
      return isKeyword(value) ? keywordCard(value, ctx) : null;
    // The title screen.
    case 'continue':
      return card('title:continue', copy('title.continue'), icon('arrow'), [copy('tips.titleContinue')]);
    case 'fresh':
      return card('title:new', copy('title.newGame'), icon('star'), [copy('tips.titleNew')]);
    case 'new':
      return ctx.menu === 'fresh'
        ? card('title:replace', copy('title.replaceYes'), icon('star'), [copy('tips.freshYes')])
        : card('title:new', copy('title.newGame'), icon('star'), [copy('tips.titleNew')]);
    case 'prologue':
      return card('title:movie', copy('title.openingMovie'), icon('camera'), [copy('tips.titleMovie')]);
    // Start menu rows, and the chips that open a page.
    case 'open':
    case 'sub':
      if (ctx.menu === 'start' && Object.hasOwn(START, value)) return START[value](ctx);
      if (value === 'settings')
        return card('title:options', copy('title.options'), icon('settings'), [copy('tips.titleOptions')]);
      if (value === 'box') return card('open:box', term('storageSystem'), icon('box'), [copy('tips.openStorage')]);
      if (value === 'map') return card('open:map', itemName('map'), icon('map'), [copy('tips.useMap')]);
      if (value === 'hall') return card('open:hall', term('hallOfFame'), icon('star'), [copy('tips.cardHall')]);
      if (value === 'notes') return card('open:notes', copy('roster.adventureNotes'), icon('journal'), [copy('tips.cardNotes')]);
      if (value === 'notebook')
        return card('open:notebook', copy('roster.wildlifeNotebook'), icon('guide'), [copy('tips.cardNotebook')]);
      if (value === 'credits') return card('open:credits', copy('options.credits'), icon('speech'), [copy('tips.optCredits')]);
      if (value === 'notices') return card('open:notices', copy('credits.fullNotices'), icon('journal'), [copy('tips.optNotices')]);
      return null;
    // A fight.
    case 'fight':
      return fight && card('command:fight', copy('fight.commandFight'), icon('electric'), [copy('tips.commandFight', { species: mon(fight.hero) })]);
    case 'bbag':
      return card('command:bag', copy('fight.commandBag'), icon('bag'), [copy('tips.commandBag')]);
    case 'switch':
      return keywordWith('command:switch', 'term.party', ctx, [copy('tips.commandSwitch')]);
    case 'run':
      return card('command:run', copy('fight.commandRun'), icon('run'), [
        fight?.b.trainer ? copy('tips.commandRunTrainer') : copy('tips.commandRun'),
      ]);
    case 'ball': {
      if (!fight) return null;
      const price = money(facts.plain.prices.balls);
      return keywordWith('bag:ball', 'item.ball', ctx, [
        fight.b.trainer
          ? copy('tips.bagBallTrainer')
          : !state.flags?.dex
            ? copy('tips.bagBallNoDex')
            : !bag.balls
              ? copy('tips.bagBallNone', { price })
              : copy('tips.bagBall', { species: mon(fight.foe), chance: fig(Math.round(catchChance(fight.foe) * 100)) }),
      ], [[copy('tips.factOwned'), fig(Number(bag.balls) || 0)]]);
    }
    case 'potion': {
      const able = party.some((m) => m.hp > 0 && m.hp < m.maxHp);
      return keywordWith('bag:potion', 'item.potion', ctx, [
        !bag.potions
          ? copy('tips.bagPotionNone', { price: money(facts.plain.prices.potions) })
          : !able
            ? copy('tips.bagPotionNoNeed')
            : copy('tips.bagPotion', { heal: fig(facts.plain.potionHeal) }),
      ], [[copy('tips.factOwned'), fig(Number(bag.potions) || 0)]]);
    }
    case 'btarget': {
      const m = party[at];
      if (!m || !fight) return null;
      const species = mon(m),
        first =
          ctx.fightMode === 'potion'
            ? !m.hp
              ? copy('tips.targetFainted', { species })
              : m.hp >= m.maxHp
                ? copy('tips.targetPotionFull', { species })
                : copy('tips.targetPotion', { species, gain: fig(potionGain(m)), after: fig(m.hp + potionGain(m)), max: fig(m.maxHp) })
            : !m.hp
              ? copy('tips.targetFainted', { species })
              : at === fight.b.active
                ? copy('tips.targetSwitchActive', { species })
                : copy('tips.targetSwitch', { species });
      return memberCard('target:' + at, m, at, ctx, first);
    }
    case 'move': {
      // A move in the fight (its slot, or Struggle when every move is spent), or a move by ID.
      if (fight && Number.isInteger(at) && String(at) === String(value)) {
        const moves = fight.hero.moves || [],
          spent = moves.length > 0 && moves.every((slot) => !slot.pp),
          slot = moves[at];
        if (spent && at === 0) return moveCard('Struggle', { user: fight.hero, fight });
        return slot ? moveCard(slot.name, { slot, user: fight.hero, fight }) : null;
      }
      const user = party[local.member || 0],
        slot = user?.moves?.find((s) => s.name === value) || null;
      return moveCard(value, slot ? { slot, user } : {});
    }
    case 'wild-move': {
      // A move of a wild SloppyMon in the field (the approach card): the move itself, and how
      // its type does against the one the player would send out.
      const first = moveCard(value),
        lead = party.find((m) => m.hp > 0),
        move = MOVES[value];
      if (!first || !lead || move.family !== 'hit') return first;
      // A move that sets its damage asks nothing of the type chart.
      const mult = move.set ? 1 : against(move.type, lead),
        yours = mon(lead);
      return {
        ...first,
        id: 'wild-move:' + value,
        text: [
          ...first.text,
          !mult
            ? copy('tips.vsYoursNone', { yours })
            : mult > 1
              ? copy('tips.vsYoursStrong', { yours, mult: fig(mult) })
              : mult < 1
                ? copy('tips.vsYoursWeak', { yours, mult: fig(mult) })
                : copy('tips.vsYoursEven', { yours }),
        ],
      };
    }
    // The party.
    case 'member': {
      const m = party[at];
      return m ? memberCard('member:' + at, m, at, ctx, copy('tips.member', { species: mon(m) })) : null;
    }
    case 'summary': {
      const m = party[local.member || 0];
      return m && card('party:summary', copy('roster.actionSummary'), icon('journal'), [copy('tips.partySummary', { species: mon(m) })]);
    }
    case 'lead': {
      const m = party[at];
      if (!m) return null;
      const species = mon(m);
      return card('party:lead', copy('roster.actionSwitch'), icon('swap'), [
        at === 0
          ? copy('tips.partyLeadAlready', { species })
          : !m.hp
            ? copy('tips.partyLeadFainted', { species })
            : copy('tips.partyLead', { species }),
      ]);
    }
    case 'party-item': {
      const m = party[local.member || 0];
      return m && card('party:item', copy('roster.actionItem'), icon('bag'), [copy('tips.partyItem', { species: mon(m) })]);
    }
    case 'heal': {
      const m = party[at];
      if (!m) return null;
      const species = mon(m),
        left = Number(bag.potions) || 0;
      return keywordWith('heal:' + at, 'item.potion', ctx, [
        !left
          ? copy('tips.healNone', { price: money(facts.plain.prices.potions) })
          : !m.hp
            ? copy('tips.healFainted', { species })
            : m.hp >= m.maxHp
              ? copy('tips.healFull', { species })
              : copy('tips.healTarget', {
                  species,
                  gain: fig(potionGain(m)),
                  after: fig(m.hp + potionGain(m)),
                  max: fig(m.maxHp),
                  left: fig(left - 1),
                }),
      ], vitals(m));
    }
    case 'summary-tab':
      return {
        info: () => card('tab:info', copy('roster.tabInfo'), icon('journal'), [copy('tips.tabInfo')]),
        stats: () => card('tab:stats', copy('roster.tabStats'), icon('star'), [copy('tips.tabStats')]),
        moves: () => card('tab:moves', copy('roster.tabMoves'), icon('electric'), [copy('tips.tabMoves')]),
        values: () =>
          card('tab:values', copy('tips.tabValuesTitle', { iv: term('iv'), ev: term('ev') }), icon('star'), [copy('tips.tabValues')]),
      }[value]?.();
    case 'stat': {
      // A figure on the summary: "attack:57".
      const [stat, figure] = String(value).split('='),
        m = party[local.member || 0];
      if (!isKeyword('stat.' + stat)) return null;
      return keywordWith('stat:' + stat, 'stat.' + stat, ctx, [
        m && figure !== undefined ? copy('tips.statOf', { species: mon(m), value: fig(figure) }) : '',
      ]);
    }
    case 'inspect':
      return Object.hasOwn(SPECIES, value)
        ? card('inspect', copy('roster.view3d'), icon('compass'), [copy('tips.inspect', { species: speciesName(value) })])
        : null;
    case 'guest':
      return state.dayCare
        ? card('guest', mon(state.dayCare.mon), icon('grass'), [copy('tips.dayCareGuest', { species: mon(state.dayCare.mon) })], vitals(state.dayCare.mon))
        : null;
    // The Sloppydex.
    case 'entry': {
      if (!Object.hasOwn(SPECIES, value)) return null;
      const known = dexCount(state).has(value),
        number = dexNo(recordFor(value)?.id ?? 0),
        species = speciesName(value),
        types = (SPECIES[value].types || []).filter((t) => isKeyword('type.' + t));
      return card(
        'dex:' + value,
        known ? species : copy('roster.summaryNumber', { number }),
        known === 'owned' ? ball() : icon('guide'),
        [
          known === 'owned'
            ? copy('tips.dexOwned', { species })
            : known
              ? copy('tips.dexSeen', { species })
              : copy('tips.dexUnknown', { number: fig(number) }),
        ],
        known && types.length ? [[copy('tips.factTypes'), typeRefs(types)]] : [],
      );
    }
    case 'dex-area':
      return card('dex:area', copy('roster.showArea'), icon('pin'), [copy('tips.dexArea')]);
    case 'cry':
      return Object.hasOwn(SPECIES, value)
        ? card('dex:cry', copy('roster.cry'), icon('volume'), [copy('tips.dexCry', { species: speciesName(value) })])
        : null;
    case 'count': {
      const { seen, owned } = dexCount(state),
        total = fig(facts.plain.species);
      return value === 'owned'
        ? keywordWith('count:owned', 'term.owned', ctx, [copy('tips.dexOwnedCount', { count: fig(owned), total })])
        : keywordWith('count:seen', 'term.seen', ctx, [copy('tips.dexSeenCount', { count: fig(seen), total })]);
    }
    // The bag.
    case 'pocket':
      return {
        items: () => card('pocket:items', copy('roster.pocketItems'), icon('bag'), [copy('tips.pocketItems')]),
        balls: () => card('pocket:balls', copy('roster.pocketBalls'), ball(), [copy('tips.pocketBalls')]),
        key: () => card('pocket:key', copy('roster.pocketKey'), icon('key'), [copy('tips.pocketKey')]),
      }[value]?.();
    case 'item': {
      if (value === 'potions' || value === 'balls')
        return keywordWith('item:' + value, itemKey(value), ctx, [copy('tips.itemCount', { count: fig(Number(bag[value]) || 0) })]);
      if (!Object.hasOwn(KEY_ITEMS, value)) return null;
      return card('item:' + value, itemName(KEY_NAMES[value]?.(ctx) ?? value), icon('key'), [KEY_ITEMS[value]()], [
        [copy('tips.factType'), copy('tips.keyItemTitle')],
      ]);
    }
    case 'use-item':
      return card('use:potion', itemName('potions'), icon('potion'), [
        bag.potions && party.some((m) => m.hp > 0 && m.hp < m.maxHp) ? copy('tips.usePotion') : copy('tips.usePotionNone'),
      ]);
    case 'play-flute':
      return card('use:flute', itemName('flute'), icon('volume'), [copy('tips.useFlute')]);
    // The Trainer Card.
    case 'card':
      return {
        money: () => keywordCard('term.money', ctx),
        time: () => card('card:time', copy('roster.playTime'), icon('compass'), [copy('tips.cardPlayTime')]),
        owned: () => keywordWith('card:owned', 'term.owned', ctx, [copy('tips.cardOwned', { total: fig(facts.plain.species) })]),
      }[value]?.();
    // Save and Options.
    case 'save-now':
      return keywordWith('save', 'term.save', ctx, [copy('tips.saveYes')]);
    case 'speed': {
      const names = {
          slow: () => copy('options.speedSlow'),
          normal: () => copy('options.speedNormal'),
          fast: () => copy('options.speedFast'),
          instant: () => copy('options.speedInstant'),
        },
        pace = TEXT_PACE[value];
      if (!Object.hasOwn(names, value)) return null;
      return card('speed:' + value, names[value](), icon('speech'), [
        pace ? copy('tips.speedTyped', { rate: fig(Math.round(1000 / pace)) }) : copy('tips.speedInstant'),
        (ctx.info?.textSpeed || 'normal') === value ? copy('tips.settingCurrent') : '',
      ], [[copy('options.textSpeed'), names[value]()]]);
    }
    case 'exp-share': {
      // The choice says what the keyword would: it stands in for it, so the stack has it once.
      const on = value === 'on';
      return {
        ...card('expshare:' + value, itemName('Exp. Share'), icon('swap'), [
          on ? copy('tips.expShareOn', { share: fig(facts.xp.benchShare) }) : copy('tips.expShareOff'),
          (ctx.info?.expShare !== false) === on ? copy('tips.settingCurrent') : '',
        ], [[itemName('Exp. Share'), on ? copy('options.expShareOn') : copy('options.expShareOff')]]),
        keyword: 'term.expShare',
      };
    }
    case 'audio': {
      const on = value === 'on';
      return card('audio:' + value, copy('options.sound'), icon(on ? 'volume' : 'mute'), [
        on ? copy('tips.soundOn') : copy('tips.soundOff'),
        !ctx.info?.muted === on ? copy('tips.settingCurrent') : '',
      ], [[copy('options.sound'), on ? copy('options.soundOn') : copy('options.soundOff')]]);
    }
    case 'hints':
      // The setting of the tooltips themselves. Its line under the row says the same, for when
      // they are off and cannot.
      return card('hints:' + value, copy('tips.hintsLabel'), icon('speech'), [
        copy('tips.hintsNote'),
        !!ctx.info?.hints === (value === 'on') ? copy('tips.settingCurrent') : '',
      ]);
    case 'stream-button': {
      const on = value === 'on';
      return card('stream:' + value, copy('tips.streamTitle'), icon('water'), [
        on ? copy('tips.streamOn') : copy('tips.streamOff'),
        !!ctx.info?.streamButton === on ? copy('tips.settingCurrent') : '',
      ]);
    }
    case 'legend':
      return card('options:controls', copy('options.controls'), icon('key'), [copy('tips.optControls')]);
    case 'photo':
      return card('options:photo', copy('options.photoMode'), icon('camera'), [copy('tips.optPhoto')]);
    // The Mart.
    case 'shop-stock':
      return card('shop:buy', copy('shop.buy'), icon('bag'), [copy('tips.shopBuy')]);
    case 'stock': {
      if (!Object.hasOwn(SHOP, value)) return null;
      const q = shopQuote(ctx, value);
      return keywordWith('stock:' + value, itemKey(value), ctx, [
        q.afford
          ? copy('tips.shopStock', { price: money(q.price), have: fig(q.have), afford: fig(q.afford) })
          : copy('tips.shopStockPoor', { price: money(q.price), have: fig(q.have) }),
      ], [[copy('tips.factPrice'), money(q.price)], [kw('term.money'), money(q.cash)]]);
    }
    case 'qty': {
      const q = shopQuote(ctx, local.stock || 'balls');
      return card('qty:' + value, copy('shop.howMany'), icon(at < 0 ? 'down' : 'plus'), [
        at < 0 ? copy('tips.qtyLess') : copy('tips.qtyMore', { most: fig(q.afford) }),
      ]);
    }
    case 'buy': {
      if (!Object.hasOwn(SHOP, value)) return null;
      const q = shopQuote(ctx, value),
        quantity = Math.min(Math.max(1, local.qty || 1), Math.max(1, q.afford));
      return card('buy:' + value, itemName(value), icon('bag'), [
        q.afford
          ? copy('tips.buy', { total: money(q.price * quantity), quantity: fig(quantity), left: money(q.cash - q.price * quantity) })
          : copy('tips.buyPoor'),
      ], [[copy('tips.factPrice'), money(q.price)], [kw('term.money'), money(q.cash)]]);
    }
    // The Day Care.
    case 'care-pick': {
      const m = party[at];
      if (!m) return null;
      const issue = boardIssue(state, at),
        species = mon(m);
      return memberCard('care:' + at, m, -1, ctx, issue ? copy('tips.carePickIssue', { species, issue }) : copy('tips.carePick', { species }));
    }
    case 'care-board': {
      const m = party[at];
      return m && card('care:board', term('dayCare'), icon('grass'), [
        copy('tips.careBoard', { species: mon(m), metres: fig(facts.plain.care.metres) }),
      ]);
    }
    case 'care-collect': {
      const stay = state.dayCare;
      if (!stay) return null;
      const issue = pickupIssue(state),
        species = mon(stay.mon);
      return card('care:collect', term('dayCare'), icon('grass'), [
        issue
          ? copy('tips.careCollectIssue', { species, issue })
          : copy('tips.careCollect', { species, fee: money(careFee(stay)), level: fig(stay.mon.level) }),
      ], vitals(stay.mon));
    }
    // Storage.
    case 'boxpick': {
      const m = (state.box || [])[at];
      return m && card('box:' + at, mon(m), icon('box'), [copy('tips.boxSlot', { species: mon(m), level: fig(m.level) })], vitals(m));
    }
    case 'pc-page':
      return card('box:page', term('storageSystem'), icon('box'), [
        at < 0 ? copy('tips.boxPrevious', { size: fig(BOX_SIZE) }) : copy('tips.boxNext', { size: fig(BOX_SIZE) }),
      ]);
    case 'pc-party': {
      const m = party[at];
      return m && memberCard('box:party:' + at, m, -1, ctx, copy('tips.boxParty', { species: mon(m) }));
    }
    case 'deposit': {
      const m = party[at];
      if (!m) return null;
      const species = mon(m);
      return card('box:deposit', copy('storage.deposit'), icon('box'), [
        party.some((p, i) => i !== at && p.hp > 0) ? copy('tips.boxDeposit', { species }) : copy('tips.boxDepositIssue', { species }),
      ]);
    }
    case 'withdraw': {
      const m = (state.box || [])[at];
      if (!m) return null;
      const to = local.swap ?? (party.length < facts.plain.partyLimit ? -1 : party.length - 1),
        other = party[to];
      return card('box:withdraw', other ? copy('storage.swap') : copy('storage.withdraw'), icon('swap'), [
        other ? copy('tips.boxSwap', { species: mon(m), other: mon(other) }) : copy('tips.boxWithdraw', { species: mon(m) }),
      ]);
    }
    case 'select':
      return {
        deposit: () => card('box:pick-deposit', copy('storage.deposit'), icon('box'), [copy('tips.boxDepositPick')]),
        swap: () => card('box:pick-swap', copy('storage.withdraw'), icon('swap'), [copy('tips.boxSwapPick')]),
        town: () => card('map:pick', itemName('map'), icon('map'), [copy('tips.mapPick')]),
      }[value]?.();
    // The map.
    case 'town':
    case 'travel': {
      const town = ctx.towns?.find((t) => t.id === value);
      if (!town) return null;
      const name = placeName(town.name),
        been = visitedSet(state, ctx.info || {}).has(town.id);
      return card(op + ':' + value, name, icon(op === 'travel' ? 'trail' : 'pin'), [
        op === 'travel'
          ? been
            ? copy('tips.mapTravel', { town: name })
            : copy('tips.mapTravelNew', { town: name })
          : been
            ? copy('tips.mapTown', { town: name })
            : copy('tips.mapTownNew', { town: name }),
      ]);
    }
    // The Center counter.
    case 'center':
      return value === 'heal' ? keywordWith('center:heal', 'term.center', ctx, [copy('tips.centerHeal')]) : null;
    // The plates of a fight.
    case 'plate': {
      if (!fight) return null;
      const { b, hero, foe } = fight;
      if (value === 'foe') {
        const tier = auraTier(foe.level, partyTop(party)),
          gap = foe.level - partyTop(party);
        return card('plate:foe', mon(foe), icon('electric'), [
          copy('tips.foePlate', { species: mon(foe), level: fig(foe.level) }),
          b.trainer
            ? copy('tips.foeTrainer', { left: fig(b.total - b.defeated), total: fig(b.total) })
            : copy('tips.foeWild'),
          tier ? copy('tips.foeAura', { gap: fig(gap), aura: kw('aura.' + AURAS[tier - 1]) }) : '',
          statusKey(foe) ? copy('tips.plateStatus', { status: kw(statusKey(foe)) }) : '',
        ], typesOf(foe).length ? [[copy('tips.factTypes'), typeRefs(typesOf(foe))]] : []);
      }
      return card('plate:ally', mon(hero), ball(), [
        copy('tips.allyPlate', {
          species: mon(hero),
          level: fig(hero.level),
          hp: fig(hero.hp),
          max: fig(hero.maxHp),
          xp: fig(hero.xp),
          next: fig(hero.xpNext),
        }),
        statusKey(hero) ? copy('tips.plateStatus', { status: kw(statusKey(hero)) }) : '',
      ], typesOf(hero).length ? [[copy('tips.factTypes'), typeRefs(typesOf(hero))]] : []);
    }
    default:
      return null;
  }
}
/** Places in one box of the storage system (src/ui/pages.js draws that many). */
export const BOX_SIZE = 18;

// ---------------------------------------------------------------------------------------------
// From a card to what is drawn and what is read out.
/** The keywords a card refers to, each once, in the order they appear on it. */
export function keywordsOf(c) {
  const found = [];
  for (const part of [...c.facts.flat(), ...c.text])
    for (const [, id] of String(part).matchAll(REFERENCE)) if (!found.includes(id)) found.push(id);
  return found;
}
/** How far keywords are followed below an option's own card. */
export const STACK_DEPTH = 2;
/**
 * The stack of an option: its own card, then the card of every keyword on it in the order they
 * appear, then the cards of the keywords on those, and so on for STACK_DEPTH levels below the option. A keyword
 * has one card in a stack however often it is named, so nothing repeats and nothing loops.
 */
export function stackOf(first, ctx = {}, depth = STACK_DEPTH) {
  if (!first) return [];
  const cards = [{ ...first, depth: 0 }],
    seen = new Set(first.keyword ? [first.keyword] : []);
  for (let i = 0; i < cards.length; i++) {
    if (cards[i].depth >= depth) break; // the cards are in order of depth
    for (const id of keywordsOf(cards[i])) {
      if (seen.has(id)) continue;
      seen.add(id);
      cards.push({ ...keywordCard(id, ctx), depth: cards[i].depth + 1, under: cards[i].id });
    }
  }
  return cards;
}
/** Catalog text as markup: references marked as keywords, figures set apart. */
export function richText(text) {
  return esc(text)
    .replace(REFERENCE, (_, id) => `<b class="pk-kw">${esc(keywordTitle(id))}</b>`)
    .replaceAll(OPEN, '<b class="pk-fig">')
    .replaceAll(CLOSE, '</b>');
}
/** Catalog text as a plain sentence: what a reference and a figure say, with no marks. */
export function plainText(text) {
  return String(text)
    .replace(REFERENCE, (_, id) => keywordTitle(id))
    .replaceAll(OPEN, '')
    .replaceAll(CLOSE, '');
}
/** A card as sentences, for a description read out: its title, its figures, its text. */
export function cardSentences(c) {
  const facts = c.facts.map(([label, value]) => copy('tips.sayFact', { label: plainText(label), value: plainText(value) }));
  return [copy('tips.sayTitle', { title: c.title }), ...facts, ...c.text.map(plainText)].join(' ');
}
