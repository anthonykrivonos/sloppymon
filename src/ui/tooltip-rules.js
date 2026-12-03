// The numbers the tooltips quote, taken from the rules themselves so that the text cannot drift
// from the behaviour. A constant the rules export is read. A figure the rules keep to
// themselves is measured: a private fight is played with the rules' own functions on a state
// that is thrown away, and what happened is read back. Nothing here touches a save.
// Everything is worked out once, the first time a tooltip asks. See docs/TOOLTIPS.md.
import { GYMS, LEAGUE, LEGENDARIES, MOVES, SHOP, SPECIES } from '../core/content.js';
import {
  PARTY_LIMIT,
  POTION_HEAL,
  blackout,
  createGame,
  createMonster,
  moveSlot,
  typeEffectiveness,
  xpForNext,
} from '../core/state.js';
import { battleAction, catchChance, estimateDamage, startBattle } from '../core/battle.js';
import { buy, interact } from '../core/game.js';
import { auraTier } from '../core/aura.js';
import { temperaments } from '../core/temperament.js';
import { CARE_BASE, CARE_MAX, CARE_METRES_PER_XP, CARE_PER_LEVEL } from '../core/daycare.js';
import { EV_MAX, IV_MAX, IV_STATS, statValue } from '../core/values.js';
import { TYPE_KEYS } from '../locales/names/index.js';

const round = (n, places = 2) => Math.round(n * 10 ** places) / 10 ** places;
const percent = (n) => Math.round(n * 100);
// The fights measured here are between two of these: no type bonus on the moves used, no status
// immunity, and nothing that evolves or learns a move at the levels used.
const BODY = 'Snorlax',
  IDLE = 'Harden'; // a move that touches neither side's HP, status or turn order
const mid = () => 0.5;

/** A private wild fight: `hero` and `foe` are fields laid over two plain monsters. */
function duel({ hero = {}, foe = {}, moves = [IDLE], foeMoves = [IDLE], level = 20, foeLevel = level, bench = [], as = 'wild' } = {}) {
  const state = createGame(),
    a = Object.assign(createMonster(BODY, level), hero),
    b = Object.assign(createMonster(BODY, foeLevel), foe);
  a.moves = moves.map((name) => moveSlot(name));
  b.moves = foeMoves.map((name) => moveSlot(name));
  state.flags.dex = true;
  state.money = 0;
  state.party = [a, ...bench];
  startBattle(state, as, [b]);
  return { state, hero: a, foe: b, act: (rng = mid, index = 0) => battleAction(state, { type: 'move', index }, rng) };
}
const beatsOf = (result, side, kind) => (result.beats || []).filter((b) => b.side === side && b.kind === kind);
/** The largest whole number from lo to hi for which `yes` holds (it holds at lo, and not past some point). */
function last(lo, hi, yes) {
  while (lo < hi) {
    const at = Math.ceil((lo + hi) / 2);
    if (yes(at)) lo = at;
    else hi = at - 1;
  }
  return lo;
}

function measureTypes() {
  const used = new Set([
    ...Object.values(SPECIES).flatMap((s) => s.types),
    ...Object.values(MOVES).map((m) => m.type),
  ]);
  // In the order the names catalog lists them; a type nothing has and no move is has no entry.
  const list = Object.keys(TYPE_KEYS).filter((t) => used.has(t) && t !== 'typeless');
  const chart = {};
  for (const type of list) {
    const row = (chart[type] = { strong: [], weak: [], none: [], hurtBy: [], resists: [], ignores: [] });
    for (const other of list) {
      const out = typeEffectiveness(type, [other]),
        back = typeEffectiveness(other, [type]);
      if (out > 1) row.strong.push(other);
      else if (out === 0) row.none.push(other);
      else if (out < 1) row.weak.push(other);
      if (back > 1) row.hurtBy.push(other);
      else if (back === 0) row.ignores.push(other);
      else if (back < 1) row.resists.push(other);
    }
  }
  const pair = (want) => {
    for (const a of list) for (const b of list) if (typeEffectiveness(a, [b]) === want) return [a, b];
    return null;
  };
  const [strongA, strongB] = pair(2),
    [weakA, weakB] = pair(0.5);
  return {
    list,
    chart,
    strong: typeEffectiveness(strongA, [strongB]),
    strongTwice: typeEffectiveness(strongA, [strongB, strongB]),
    weak: typeEffectiveness(weakA, [weakB]),
    weakTwice: typeEffectiveness(weakA, [weakB, weakB]),
    // A type's damaging moves are all physical or all special.
    physical: list.filter((t) => Object.values(MOVES).some((m) => m.type === t && m.category === 'physical')),
    special: list.filter((t) => Object.values(MOVES).some((m) => m.type === t && m.category === 'special')),
  };
}
function measureDamage() {
  const strong = { level: 50, attack: 1e6, special: 1e6, types: [] },
    target = { defense: 100, special: 100, types: ['normal'] },
    plain = estimateDamage(strong, target, 'Scratch'),
    stage = (n) => round(estimateDamage(strong, target, 'Scratch', { attack: n }) / plain);
  // A hit lands between a low roll and a full one.
  const roll = (rng) => {
    const d = duel({ hero: { attack: 1e5 }, foe: { hp: 1e9, maxHp: 1e9 }, moves: ['Scratch'] });
    return beatsOf(d.act(rng), 'own', 'move')[0].damage;
  };
  // How far a stat can be pushed: the same move until it no longer changes anything.
  const pushed = (moves, foeMoves, read) => {
    const d = duel({ moves, foeMoves });
    for (let i = 0; i < 20; i++) {
      d.hero.moves[0].pp = d.foe.moves[0].pp = 9;
      d.act();
    }
    return read(d.state.battle);
  };
  const top = pushed(['Harden'], [IDLE], (b) => b.playerStages.defense),
    bottom = pushed([IDLE], ['Growl'], (b) => b.playerStages.attack);
  const sideEffect = (move, kind) => {
    const d = duel({ hero: { hp: 5e8, maxHp: 1e9, attack: 1e4, special: 1e4 }, foe: { hp: 1e9, maxHp: 1e9 }, moves: [move] });
    const r = d.act(),
      dealt = beatsOf(r, 'own', 'move')[0].damage;
    return round(beatsOf(r, 'own', kind)[0].amount / dealt);
  };
  const healer = duel({ hero: { hp: 1, maxHp: 1000 }, moves: ['Recover'] });
  healer.act();
  const priority = Object.values(MOVES).filter((m) => (m.priority ?? 0) > 0).map((m) => m.name);
  // Equal speeds: who moves first.
  const tie = duel({ hero: { speed: 50 }, foe: { speed: 50 } }).act();
  return {
    stab: round(
      estimateDamage({ ...strong, types: ['normal'] }, target, 'Scratch') / plain,
    ),
    lowRoll: percent(roll(() => 0) / roll(() => 1 - 1e-12)),
    stageTop: top,
    stageBottom: bottom,
    up1: stage(1),
    up2: stage(2),
    upMost: stage(top),
    down1: stage(-1),
    down2: stage(-2),
    downMost: stage(bottom),
    drain: percent(sideEffect('Absorb', 'heal')),
    recoil: percent(sideEffect('Submission', 'hurt')),
    heal: percent((healer.hero.hp - 1) / healer.hero.maxHp),
    priority,
    tieGoesToPlayer: tie.beats.find((b) => b.kind === 'move')?.side === 'own',
  };
}
function measureStatus(types) {
  // Poison: what a turn takes from a large body and from a tiny one.
  const sick = (maxHp) => {
    const d = duel({ hero: { status: 'poison', maxHp, hp: maxHp } });
    d.act();
    return maxHp - d.hero.hp;
  };
  // Sleep: put to sleep by the rules' own move, then count the moves lost before the next one made.
  const sleeper = duel({ foeMoves: ['Spore'], hero: { speed: 1 } });
  let lost = 0;
  for (let i = 0; i < 12; i++) {
    sleeper.foe.moves[0].pp = 9;
    const r = sleeper.act();
    if (beatsOf(r, 'own', 'stuck').length) lost++;
    else if (lost) break;
  }
  // Paralysis: the share of turns lost (the rule compares one roll with a threshold), and how
  // much speed is left when the order of a turn is decided.
  const stuckAt = (roll) => beatsOf(duel({ hero: { status: 'paralysis' } }).act(() => roll / 1000), 'own', 'stuck').length > 0;
  const firstAt = (foeSpeed) =>
    duel({ hero: { status: 'paralysis', speed: 1000 }, foe: { speed: foeSpeed } })
      .act(() => 1 - 1e-12)
      .beats.find((b) => b.kind === 'move')?.side === 'own';
  // Which single types a status move does nothing to, for every move that gives a status.
  const givers = Object.values(MOVES).filter((m) => ['sleep', 'poison', 'paralysis'].includes(m.effect));
  const immune = Object.fromEntries(
    givers.map((m) => [
      m.name,
      types.filter((type) => {
        const d = duel({ moves: [m.name], foe: { types: [type] } });
        return beatsOf(d.act(() => 0), 'own', 'move')[0]?.result === 'none';
      }),
    ]),
  );
  const immuneTo = (status) => {
    const lists = givers.filter((m) => m.effect === status).map((m) => immune[m.name]);
    return lists.length ? lists.reduce((all, list) => all.filter((t) => list.includes(t))) : [];
  };
  return {
    poisonDivisor: Math.round(1200 / sick(1200)),
    poisonLeast: sick(2),
    sleepMoves: lost,
    paralysisChance: Math.round((last(0, 1000, stuckAt) + 1) / 10),
    paralysisSpeed: Math.round(last(1, 1000, firstAt) / 10),
    immune,
    immuneTo: { sleep: immuneTo('sleep'), poison: immuneTo('poison'), paralysis: immuneTo('paralysis') },
    known: ['sleep', 'paralysis', 'poison'].filter((s) => givers.some((m) => m.effect === s)),
  };
}
function measureCatch() {
  const mon = (species, extra) => ({ species, hp: 100, maxHp: 100, status: null, ...extra }),
    base = catchChance(mon('Rattata')),
    legends = Object.values(LEGENDARIES).map((site) => site.species),
    hard = Object.keys(SPECIES).filter((s) => !legends.includes(s) && catchChance(mon(s)) < base);
  return {
    base: percent(base),
    empty: percent(catchChance(mon('Rattata', { hp: 0 }))),
    status: percent(catchChance(mon('Rattata', { status: 'sleep' })) - base),
    most: percent(catchChance(mon('Rattata', { hp: 0, status: 'sleep' }))),
    hard,
    hardBase: hard.length ? percent(catchChance(mon(hard[0]))) : 0,
    legendBase: legends.length ? percent(catchChance(mon(legends[0]))) : 0,
  };
}
/** The experience a monster has earned between two looks at it. */
function earned(before, after) {
  let xp = after.xp - before.xp;
  for (let level = before.level; level < after.level; level++) xp += xpForNext(level);
  return xp;
}
function measureXp() {
  const look = (m) => ({ level: m.level, xp: m.xp });
  // One knock-out: what the one that fought earns, and one that sat it out, with the share on.
  const fight = (level, foeLevel, as = 'wild') => {
    const sitter = createMonster(BODY, level),
      d = duel({ level, foeLevel, as, hero: { attack: 1e6, speed: 1e6 }, foe: { hp: 1 }, moves: ['Scratch'], bench: [sitter] }),
      was = [look(d.hero), look(sitter)],
      money = d.state.money;
    d.act();
    const effort = (m) => Object.values(m.evs || {}).reduce((sum, n) => sum + n, 0);
    return {
      fought: earned(was[0], d.hero),
      sat: earned(was[1], sitter),
      money: d.state.money - money,
      effort: [effort(d.hero), effort(sitter)],
    };
  };
  const even = fight(10, 10),
    trainer = fight(10, 10, 'trainer-bugcatcher'),
    level = 60,
    par = fight(level, level),
    over = fight(5, level),
    under = fight(99, 20),
    parLow = fight(20, 20);
  let top = 1;
  while (top < 1000 && xpForNext(top) > 0) top++;
  return {
    level: 10,
    wild: even.fought,
    trainer: trainer.fought,
    stipend: even.money,
    benchShare: percent(parLow.sat / parLow.fought),
    most: round(over.fought / par.fought, 1),
    least: round(under.fought / parLow.fought, 1),
    topLevel: top,
    evBenchShare: parLow.effort[0] ? percent(parLow.effort[1] / parLow.effort[0]) : 0,
  };
}
function measureValues(xp) {
  const at = (iv, ev) => statValue(100, iv, ev, 100);
  return {
    ivCount: IV_STATS.length,
    ivMost: IV_MAX,
    ivSpan: at(IV_MAX, 0) - at(0, 0),
    evMost: EV_MAX,
    evSpan: at(0, EV_MAX) - at(0, 0),
    evBenchShare: xp.evBenchShare,
  };
}
function measureWorld() {
  const fee = (money) => {
    const state = { money, battle: null, party: [], player: { x: 0, z: 0 }, lastCenter: { x: 0, z: 0 } };
    blackout(state);
    return money - state.money;
  };
  // A gift: the fewest badges at which its keeper hands it over, and the Pikachu level that
  // gets it early, where there is one.
  const gifts = [];
  for (const id of ['gift-bulbasaur', 'gift-charmander', 'gift-squirtle']) {
    const ask = (badges, friend = 5) => {
      const state = createGame();
      state.flags.dex = true;
      state.party = [createMonster('Pikachu', friend)];
      state.badges = GYMS.slice(0, badges).map((g) => g.badge);
      return interact(state, id);
    };
    let badges = 0;
    while (badges <= GYMS.length && !ask(badges).ok) badges++;
    if (badges > GYMS.length) continue;
    let friend = 0;
    if (badges > 0) for (let level = 5; level <= 100 && !friend; level++) if (ask(0, level).ok) friend = level;
    gifts.push({ id, species: ask(badges).gift, badges, friend });
  }
  // The most of one thing the Mart sells at a time, asked of the rule itself.
  const order = (quantity) => {
    const state = createGame();
    state.flags.dex = true;
    state.money = 1e12;
    return !!buy(state, Object.keys(SHOP)[0], quantity).ok;
  };
  const tiers = [1, 2, 3].map((tier) => last(0, 200, (gap) => auraTier(gap, 0) < tier));
  return {
    blackoutCap: fee(1e9),
    blackoutShare: percent(fee(100) / 100),
    gifts,
    legends: Object.values(LEGENDARIES).map(({ species, level, requires }) => ({ species, level, requires })),
    aura: { blue: tiers[0], pink: tiers[1], red: tiers[2] },
    buyMost: last(1, 100000, order),
  };
}

let cached = null;
/**
 * Every figure, by family:
 *   types   list, chart[type] = { strong, weak, none, hurtBy, resists, ignores }, strong, weak, …
 *   damage  stab, lowRoll, stage limits and multipliers, drain, recoil, heal, priority moves
 *   status  poisonDivisor, poisonLeast, sleepMoves, paralysisChance, paralysisSpeed, immune
 *   capture base, empty, status, most, hard, hardBase, legendBase (all in percent)
 *   xp      what a knock-out is worth, the share of one that sat out, the top level
 *   world   blackout fee, gifts by badge count, legends, aura gaps
 *   plain   constants the rules export
 */
export function ruleFacts() {
  if (cached) return cached;
  const types = measureTypes();
  cached = {
    types,
    damage: measureDamage(),
    status: measureStatus(types.list),
    capture: measureCatch(),
    xp: measureXp(),
    world: measureWorld(),
    values: null,
    plain: {
      partyLimit: PARTY_LIMIT,
      potionHeal: POTION_HEAL,
      prices: Object.fromEntries(Object.entries(SHOP).map(([key, item]) => [key, item.price])),
      buyMost: 0,
      care: { metres: CARE_METRES_PER_XP, base: CARE_BASE, perLevel: CARE_PER_LEVEL, most: CARE_MAX },
      gyms: GYMS.length,
      league: LEAGUE.length,
      species: Object.keys(SPECIES).length,
      temperaments: [...temperaments],
    },
  };
  cached.plain.buyMost = cached.world.buyMost;
  cached.values = measureValues(cached.xp);
  return cached;
}
/** How a move of `type` does against a defender: the multiplier the rules will use. */
export const against = (type, defender) => typeEffectiveness(type, defender);
export { estimateDamage, catchChance };
