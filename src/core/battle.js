import { hideoutBlock } from './hideout.js';
import { oldChannelerAwards } from '../story/tower-plan.js';
import {
  BIOMES,
  GYMS,
  LEAGUE,
  LEGENDARIES,
  LEGEND_BY_SPECIES,
  gymPlace,
  legendaryUnlocked,
  SPECIES,
  trainerFor,
} from './content.js';
import { MOVES, MOVE_IDS } from './moves.js';
import { ROLL_MAX, ROLL_MIN, blow, critChance, hitPercent, setDamage, turnSpeed } from './strike.js';
import {
  applyPotion,
  blackout,
  clamp,
  createMonster,
  grantXp,
  setLearning,
  vouchFactor,
  vouchedLevel,
  joinParty,
  message,
  moveSlot,
  record,
  rest,
  typeEffectiveness,
  unit,
} from './state.js';
import { gainEvs, readEvs, readIvs, wildIvs } from './values.js';
import { ghostId, rocketId, sleeperAt } from './lavender-sites.js';
import { finishPalletDuel, palletPending } from '../story/pallet.js';
import {
  badgeName,
  displayName,
  moveName,
  personName,
  placeName,
  speciesName,
} from '../locales/names/index.js';
import { copy } from '../locales/battle/index.js';

const LOG_LIMIT = 24;
// The rules keep IDs (species, moves, trainers, badges); a line of the report shows their display
// names. A trainer registered at run time may carry a name of its own, hence displayName.
const nameOf = (mon) => speciesName(mon.species);
const statNames = {
  attack: () => copy('battle.statAttack'),
  defense: () => copy('battle.statDefense'),
  special: () => copy('battle.statSpecial'),
  speed: () => copy('battle.statSpeed'),
  accuracy: () => copy('battle.statAccuracy'),
  evasion: () => copy('battle.statEvasion'),
};
// A turn is reported as lines of text. For a view that acts the turn out, each line may also say
// what happened (a move, a faint, a SloppyMon sent out, a thrown ball) and how both sides stood
// just after it. The rules never read these notes; they only write them.
const notes = new WeakMap();
const seen = (m) =>
  m
    ? { species: m.species, level: m.level, hp: m.hp, maxHp: m.maxHp, status: m.status || null }
    : null;
function report(state, b) {
  const lines = [];
  notes.set(lines, { state, b, at: new Map(), evolutions: [] });
  return lines;
}
/** Says what the next line of the report is about. Call it after the rules have been applied. */
function note(lines, beat) {
  const n = notes.get(lines);
  if (!n) return;
  n.at.set(lines.length, {
    ...beat,
    own: seen(n.state.party[n.b.active]),
    foe: seen(n.b.enemy),
    active: n.b.active,
  });
}
export const freshStages = () => ({ attack: 0, defense: 0, special: 0, speed: 0, accuracy: 0, evasion: 0 });
/**
 * What lasts only while a creature stays in a fight, one object a side. Every key is always
 * present and in this order, so a fight saved in the middle of a turn state (charging, locked
 * in, behind a substitute) reads back exactly as it was written (src/core/save.js).
 */
export const freshVol = () => ({
  confused: 0, // turns of confusion left
  seeded: false,
  toxic: 0, // 0: ordinary poison; otherwise the sixteenths the next turn of bad poison costs
  flinch: false,
  recharge: false, // must sit out the next move (Hyper Beam)
  charging: null, // the two-turn move being gathered
  away: false, // out of reach while it gathers (Fly, Dig)
  lock: null, // 'thrash' | 'trap' | 'bide' | 'rage': the move goes on without a choice
  lockMove: null,
  lockTurns: 0,
  lockDamage: 0, // a trap's repeated damage; the damage Bide has taken
  substitute: 0, // HP of the stand-in
  reflect: false,
  lightScreen: false,
  mist: false,
  focus: false,
  disabled: null, // a move ID
  disabledTurns: 0,
  mimic: -1, // the slot that holds a borrowed move in place of Mimic
  converted: null, // the types Conversion gave
  lastMove: null, // for Mirror Move
  hurt: 0, // the last blow taken since this side acted, and its type, for Counter
  hurtBy: null,
});
export function startBattle(state, opponentId, team, biome = null) {
  if (state.battle) return message(copy('battle.finishFirst'));
  if (palletPending(state.flags) && !(opponentId === 'blue' && state.flags.pallet === 'duel'))
    return message(copy('battle.palletFirst'));
  const active = state.party.findIndex((p) => p.hp > 0);
  if (active < 0) return message(blackout(state), { outcome: 'blackout' });
  const trainer = trainerFor(opponentId, state.flags)?.name ?? null;
  const [enemy, ...remaining] = team;
  const text = trainer
    ? copy('battle.trainerSentOutFirst', {
        trainer: displayName(trainer),
        species: nameOf(enemy),
        level: enemy.level,
        partner: nameOf(state.party[active]),
      })
    : copy('battle.wildAppeared', { species: nameOf(enemy), level: enemy.level });
  record(state.dex, enemy.species);
  state.battle = {
    kind: trainer ? 'trainer' : 'wild',
    opponentId,
    trainer,
    biome,
    active,
    enemy,
    remaining,
    total: team.length,
    defeated: 0,
    turn: 0,
    participants: [active],
    playerStages: freshStages(),
    enemyStages: freshStages(),
    playerVol: freshVol(),
    enemyVol: freshVol(),
    coins: 0, // what Pay Day has scattered; picked up by the winner
    log: [text],
  };
  return message(text, { ok: true, started: true });
}
export function startTrainer(state, id) {
  const blocked = hideoutBlock(state, id);
  if (blocked) return message(blocked);
  const t = trainerFor(id, state.flags);
  return t
    ? startBattle(
        state,
        id,
        t.team.map(([species, level]) => createMonster(species, level)),
      )
    : message(copy('battle.noChallenger'));
}
export function startLegendary(state, site) {
  if (state.battle) return message(copy('battle.legendFinishFirst'));
  if (state.flags[site.flag] || state.dex.caught.includes(site.species))
    return message(copy('battle.legendRecorded', { species: speciesName(site.species) }));
  if (!legendaryUnlocked(state, site))
    return message(
      site.requires === 'champion'
        ? copy('battle.legendChampionOnly')
        : copy('battle.legendNeedsBadge', { badge: badgeName(site.requires) }),
    );
  const r = startBattle(state, site.id, [createMonster(site.species, site.level)], site.biome);
  if (r.started) {
    r.text = `${site.intro} ${r.text}`;
    state.battle.log = [r.text];
  }
  return r;
}
// The first Route 2 fight after the Sloppydex is a set one: a Mankey at this level.
const SCOUT_LEVEL = 7;
const scoutPending = (state, biome, species) =>
  biome === 'route2' &&
  !!state.flags.dex &&
  !state.flags.route2Scouted &&
  (!species || species === 'Mankey');
const habitatLevel = (field, roll) => field.min + Math.floor(roll * (field.max - field.min + 1));
// An ordinary wild SloppyMon of a habitat, for the one number it drew: that number gives its
// level and, through a hash of its own, its IVs (src/core/values.js). The same number is the
// same individual, before the fight, in it and after it is caught.
const habitatMonster = (field, species, roll, temperament) =>
  createMonster(species, habitatLevel(field, roll), false, {
    ivs: wildIvs(species, roll),
    temperament,
  });
const validField = (biome, species) =>
  Object.hasOwn(BIOMES, biome) && typeof species === 'string' && Object.hasOwn(SPECIES, species);
/**
 * The level a wild SloppyMon that can be seen in the field has in a fight started now, for the
 * number between 0 and 1 that this individual drew when it appeared. `encounter` gives exactly
 * this level when its rng returns that number, so the field can show the truth before the fight.
 * Null where no fight would start with this species here.
 */
export function fieldLevel(state, biome, species, roll) {
  if (!validField(biome, species)) return null;
  if (Object.hasOwn(LEGEND_BY_SPECIES, species)) return LEGEND_BY_SPECIES[species].level;
  if (scoutPending(state, biome, species)) return SCOUT_LEVEL;
  return habitatLevel(BIOMES[biome], unit(() => roll));
}
/**
 * The wild SloppyMon a field individual will be in a fight started now, for the number it drew
 * when it appeared: a new monster with the species, level, stats and IVs that `encounter` gives
 * the opponent when its rng returns that number, and that a catch puts in the party. A set
 * encounter (a legendary site, the first Route 2 fight) is neutral, as in the fight. Nothing is
 * changed and no fight is started. Null where no fight would start with this species here.
 */
export function wildPreview(state, biome, species, roll) {
  if (!validField(biome, species)) return null;
  if (Object.hasOwn(LEGEND_BY_SPECIES, species)) {
    const site = LEGEND_BY_SPECIES[species];
    return createMonster(site.species, site.level);
  }
  if (scoutPending(state, biome, species)) return createMonster('Mankey', SCOUT_LEVEL);
  return habitatMonster(BIOMES[biome], species, unit(() => roll));
}
/** Ordinary visible actors use the habitat level; legendary actors use their unique event. Unknown names draw from grass. */
export function encounter(
  state,
  biome,
  rng = Math.random,
  visibleSpecies = null,
  temperament = null,
) {
  if (state.battle) return message(copy('battle.alreadyInBattle'));
  if (palletPending(state.flags)) return message(copy('battle.oakWatching'));
  if (!Object.hasOwn(BIOMES, biome))
    return message(copy('battle.quietPath'));
  const field = BIOMES[biome];
  if (typeof visibleSpecies !== 'string' || !Object.hasOwn(SPECIES, visibleSpecies))
    visibleSpecies = null;
  if (visibleSpecies && Object.hasOwn(LEGEND_BY_SPECIES, visibleSpecies))
    return startLegendary(state, LEGEND_BY_SPECIES[visibleSpecies]);
  // Only an individual seen in the field has a temperament to bring along.
  if (!visibleSpecies) temperament = null;
  let mon;
  if (scoutPending(state, biome, visibleSpecies)) {
    // A visible non-Mankey keeps its species and leaves the guaranteed grass encounter available.
    // A set fight: its Mankey is neutral, like every authored opponent.
    mon = createMonster('Mankey', SCOUT_LEVEL, false, { temperament });
    state.flags.route2Scouted = true;
  } else {
    let species = visibleSpecies;
    if (!species) {
      let draw = unit(rng) * field.pool.reduce((total, [, weight]) => total + weight, 0);
      species = field.pool.find(([, weight]) => (draw -= weight) < 0)?.[0] ?? field.pool.at(-1)[0];
    }
    // One number, as ever: the level comes from it, and the IVs from a hash of it.
    mon = habitatMonster(field, species, unit(rng), temperament);
  }
  return startBattle(state, 'wild', [mon], biome);
}
// Two ways to ask the same number. What goes against the one that acts (too paralysed, a blow
// at itself) happens on a LOW number; what is a bonus (a critical hit, a side effect) on a HIGH
// one. A fixed number in a test then never turns every blow into a critical hit.
const chance = (rng, p) => unit(rng) < p;
const lucky = (rng, p) => unit(rng) >= 1 - p;
/** 2 to 5: twice or three times three times in eight each, four or five times once in eight each. */
function manyHits(rng) {
  const n = Math.floor(unit(rng) * 8);
  return n < 3 ? 2 : n < 6 ? 3 : n < 7 ? 4 : 5;
}
// The original's own figures (engine/battle/effects.asm, core.asm).
export const PARALYSIS_STUCK = 0.25;
export const CONFUSION_SELF_HIT = 0.5;
export const CONFUSION_POWER = 40;
export const FOE_STAT_DOWN_MISS = 0.25; // an opponent's stat-lowering move misses this often besides
export const SLEEP_TURNS = Object.freeze([1, 7]);
export const REST_TURNS = 2;
export const CONFUSION_TURNS = Object.freeze([2, 5]);
export const DISABLE_TURNS = Object.freeze([1, 8]);
export const RESIDUAL_DIVISOR = 16; // poison, burn and Leech Seed each take a sixteenth
export const SUBSTITUTE_DIVISOR = 4;
export const CRASH_DAMAGE = 1;
export const PAY_DAY_PER_LEVEL = 2;
const span = (rng, [lo, hi]) => lo + Math.floor(unit(rng) * (hi - lo + 1));
const selfHit = Object.freeze({ power: CONFUSION_POWER, type: 'typeless', category: 'physical' });

/** The move a side must go on with, whatever is chosen: a gathered two-turn move or a lock. */
export const forcedMove = (vol) => vol?.charging ?? (vol?.lock ? vol.lockMove : null);
/** Whether this side has no choice at all this turn. */
export const isLocked = (vol) => !!(forcedMove(vol) || vol?.recharge);
/** The slots a creature may choose from: PP left and not disabled. */
export const usableSlots = (mon, vol) => mon.moves.filter((slot) => slot.pp > 0 && slot.name !== vol?.disabled);

function damageOf(attacker, defender, move, aStages, dStages, dVol, options = {}) {
  return blow(attacker, defender, move, { aStages, dStages, screens: dVol || {}, ...options });
}
/**
 * A midpoint estimate of what one use of a move takes off, for a move button, a hint and a
 * trainer's choice: no critical hit, the middle of the random factor, every blow of a move
 * that strikes more than once. Accepts a move ID or a move slot. `vols` are both sides'
 * fight states when there are any.
 */
export function estimateDamage(attacker, defender, move, aStages = {}, dStages = {}, dVol = null) {
  const data = MOVES[typeof move === 'string' ? move : move?.name];
  if (!data?.damaging || data.family !== 'hit') return 0;
  if (data.set) return Math.min(defender.hp ?? Infinity, setDamage(attacker, defender, data));
  if (!typeEffectiveness(data.type, defender)) return 0;
  if (data.ohko) return turnSpeed(attacker, aStages) >= turnSpeed(defender, dStages) ? (defender.hp ?? 0) : 0;
  const once = damageOf(attacker, defender, data, aStages, dStages, dVol, { roll: 236 });
  return once * (data.hits === 'many' ? 3 : data.hits || 1);
}
/** Whether a status a move would give cannot take on this target. */
export function statusImmune(status, move, target) {
  if (status === 'poison' || status === 'toxic') return target.types.includes('poison');
  if (move.typed) return !typeEffectiveness(move.type, target);
  return false;
}
function aiSlot(b, target, rng) {
  const enemy = b.enemy,
    vol = b.enemyVol,
    tvol = b.playerVol;
  const usable = usableSlots(enemy, vol);
  if (!usable.length) return null;
  const share = (n) => Math.max(1, target.maxHp * n);
  const scored = usable
    .map((slot) => {
      const move = MOVES[slot.name],
        hit = hitPercent(move, b.enemyStages.accuracy, b.playerStages.evasion) / 100;
      let score = 0;
      if (move.family === 'hit') {
        score = estimateDamage(enemy, target, move, b.enemyStages, b.playerStages, tvol) * (move.sure ? 1 : hit);
        if (move.charge || move.recharge) score *= 0.6;
        if (move.dream && target.status !== 'sleep') score = 0;
        if (move.explode) score = enemy.hp < enemy.maxHp * 0.3 ? score : 0;
        if (move.ohko) score *= 0.5;
        if (tvol.away && !move.sure) score = 0;
      } else if (move.family === 'stat') {
        const stage = (move.on === 'self' ? b.enemyStages : b.playerStages)[move.stat];
        score = (move.change > 0 ? stage < 2 : stage > -2 && !tvol.mist && !tvol.substitute) ? share(0.09) : 0;
      } else if (move.family === 'status')
        score = !target.status && !statusImmune(move.status, move, target) ? share(0.2) * hit : 0;
      else if (move.family === 'confuse') score = !tvol.confused && !tvol.substitute ? share(0.15) * hit : 0;
      else if (move.family === 'seed') score = !tvol.seeded && !target.types.includes('grass') ? share(0.14) : 0;
      else if (move.family === 'heal')
        score = enemy.hp < enemy.maxHp * (move.rest ? 0.3 : 0.45) ? enemy.maxHp * 0.6 : 0;
      else if (move.family === 'guard') score = !vol[move.guard] ? share(0.08) : 0;
      else if (move.family === 'substitute')
        score = !vol.substitute && enemy.hp > enemy.maxHp * 0.6 ? share(0.08) : 0;
      else if (move.family === 'disable') score = !tvol.disabled ? share(0.07) : 0;
      else if (move.family === 'transform')
        score = !enemy.form && !target.form && target.species !== 'Ditto' ? share(0.25) : 0;
      else if (move.family === 'counter') score = vol.hurt && ['normal', 'fighting'].includes(vol.hurtBy) ? vol.hurt * 2 : share(0.05);
      else if (move.family === 'bide' || move.family === 'metronome' || move.family === 'mimic') score = share(0.1);
      else if (move.family === 'mirror') score = tvol.lastMove ? share(0.1) : 0;
      else if (move.family === 'haze')
        score = Object.values(b.playerStages).some((n) => n > 0) || Object.values(b.enemyStages).some((n) => n < 0) ? share(0.12) : 0;
      else if (move.family === 'conversion') score = !vol.converted ? share(0.04) : 0;
      // A wild one may leave; a trainer's never tries what cannot work.
      else if (move.family === 'leave') score = b.trainer ? 0 : share(0.03);
      return { slot, score };
    })
    .sort((a, b) => b.score - a.score);
  const useful = scored.filter((m) => m.score > 0);
  if (!useful.length) return usable[Math.floor(unit(rng) * usable.length)];
  if (useful.length === 1 || unit(rng) < 0.62) return useful[0].slot;
  return useful[Math.floor(unit(rng) * useful.length)].slot;
}
// Transform borrows non-HP stats, typing and the target's moves at five PP each, but never
// changes the original species or Dex entry. What the user knew is kept beside the form.
export function copyForm(mon, target, originalPp = mon.moves[0].pp, own = null) {
  // The borrowed stats are the target's own: a save keeps the values they were made with.
  const ivs = readIvs(target.ivs),
    evs = readEvs(target.evsApplied);
  mon.form = {
    species: target.species,
    level: target.level,
    pp: originalPp,
    ...(ivs && { ivs }),
    ...(evs && { evs }),
    moves: own ?? mon.moves.map((m) => ({ name: m.name, pp: m.pp })),
  };
  for (const stat of ['attack', 'defense', 'special', 'speed']) mon[stat] = target[stat];
  mon.types = [...target.types];
  mon.moves = target.moves.map((m) => ({ ...moveSlot(m.name), pp: 5, maxPp: 5 }));
}
function clearForm(mon) {
  if (!mon?.form) return;
  const { pp, moves } = mon.form,
    base = createMonster(mon.species, mon.level, false, mon);
  for (const stat of ['attack', 'defense', 'special', 'speed']) mon[stat] = base[stat];
  mon.types = base.types;
  if (Array.isArray(moves) && moves.length) mon.moves = moves.map((m) => moveSlot(m.name, m.pp));
  else {
    // A form saved by an older edition kept only the PP of its first move.
    mon.moves = base.moves;
    mon.moves[0].pp = Math.min(pp, mon.moves[0].maxPp);
  }
  delete mon.form;
}
/** Gives back what a creature only had for this fight: a copied form, a mimicked move, a converted type. */
export function shedBorrowed(mon, vol) {
  if (!mon) return;
  if (vol && vol.mimic >= 0 && !mon.form && mon.moves[vol.mimic]) {
    const borrowed = mon.moves[vol.mimic],
      own = moveSlot('Mimic');
    mon.moves[vol.mimic] = { ...own, pp: Math.min(own.maxPp, borrowed.pp) };
  }
  clearForm(mon);
  if (vol?.converted) mon.types = [...SPECIES[mon.species].types];
  if (vol) {
    vol.mimic = -1;
    vol.converted = null;
  }
}
const unlock = (vol) => {
  vol.charging = null;
  vol.away = false;
  if (vol.lock && vol.lock !== 'rage') {
    vol.lock = null;
    vol.lockMove = null;
    vol.lockTurns = 0;
    vol.lockDamage = 0;
  }
};
const releaseTrap = (vol) => {
  if (vol.lock === 'trap') unlock(vol);
};
const stageWord = (stat) => statNames[stat]();
/** Moves a stage and tells it; returns how far it moved. */
function shift(ctx, whose, stat, by, label, did) {
  const self = whose === 'self',
    stages = self ? ctx.own : ctx.foe,
    mon = self ? ctx.actor : ctx.target,
    old = stages[stat] ?? 0;
  stages[stat] = clamp(old + by, -6, 6);
  const moved = stages[stat] - old,
    values = { used: label, species: nameOf(mon), stat: stageWord(stat) };
  did?.('stat', { on: self ? 'self' : 'target', stat, change: moved });
  ctx.lines.push(
    !moved
      ? copy('battle.statStuck', values)
      : moved > 1
        ? copy('battle.statRoseSharply', values)
        : moved > 0
          ? copy('battle.statRose', values)
          : moved < -1
            ? copy('battle.statFellSharply', values)
            : copy('battle.statFell', values),
  );
  return moved;
}
const other = (side) => (side === 'own' ? 'foe' : 'own');
/** A condition takes hold of the target as a beat of its own. */
function afflict(ctx, status, text) {
  const { target, ovol, lines, side, rng } = ctx;
  if (status === 'confusion') ovol.confused = span(rng, CONFUSION_TURNS);
  else {
    target.status = status === 'toxic' ? 'poison' : status;
    target.sleepTurns = status === 'sleep' ? span(rng, SLEEP_TURNS) : 0;
    ovol.toxic = status === 'toxic' ? 1 : 0;
  }
  note(lines, { kind: 'ail', side: other(side), cause: status === 'toxic' ? 'poison' : status });
  lines.push(text);
}
const ailLine = {
  burn: (species) => copy('battle.wasBurned', { species }),
  freeze: (species) => copy('battle.wasFrozen', { species }),
  paralysis: (species) => copy('battle.sideParalyzed', { species }),
  poison: (species) => copy('battle.sidePoisoned', { species }),
};
/** Takes HP off the target or off its stand-in, and keeps what Counter, Bide and Rage need. */
function deal(ctx, amount, move) {
  const { target, ovol } = ctx;
  if (ovol.substitute > 0) {
    const dealt = Math.min(ovol.substitute, amount);
    ovol.substitute -= dealt;
    return { dealt, sub: true, broke: !ovol.substitute };
  }
  const dealt = Math.min(target.hp, amount);
  target.hp -= dealt;
  ovol.hurt = dealt;
  ovol.hurtBy = move?.type ?? null;
  if (ovol.lock === 'bide') ovol.lockDamage += dealt;
  return { dealt, sub: false, broke: false };
}
function lands(ctx, move) {
  if (move.sure) return true; // Swift
  if (ctx.ovol.away) return false; // up in the air or under the ground
  const percent = hitPercent(move, ctx.own.accuracy, ctx.foe.evasion);
  return percent >= 100 || unit(ctx.rng) * 100 < percent;
}
const chargeLine = {
  'Razor Wind': (values) => copy('battle.chargeRazorWind', values),
  'Solar Beam': (values) => copy('battle.chargeSolarBeam', values),
  'Skull Bash': (values) => copy('battle.chargeSkullBash', values),
  'Sky Attack': (values) => copy('battle.chargeSkyAttack', values),
  Fly: (values) => copy('battle.chargeFly', values),
  Dig: (values) => copy('battle.chargeDig', values),
};
const chargeGeneric = (values) => copy('battle.chargeGeneric', values);
const guardLine = {
  mist: (values) => copy('battle.mist', values),
  reflect: (values) => copy('battle.reflect', values),
  lightScreen: (values) => copy('battle.lightScreen', values),
  focus: (values) => copy('battle.focus', values),
};
/** The line of a blow: on a stand-in, a knock-out move, or by what the type chart made of it. */
function blowLine(used, target, r, { ohko = false, mult = 1 } = {}) {
  const species = nameOf(target);
  if (r.sub) return copy('battle.hitSubstitute', { used, species });
  const values = { used, species, amount: r.dealt };
  return ohko
    ? copy('battle.hitOhko', values)
    : mult > 1
      ? copy('battle.hitSuper', values)
      : mult < 1
        ? copy('battle.hitWeak', values)
        : copy('battle.hit', values);
}
/**
 * A move that deals damage. `second` is the strike of a two-turn move. Returns nothing; the
 * report and the fight carry what happened.
 */
function strike(ctx, move, label, { second = false } = {}) {
  const { actor, target, vol, ovol, own, foe, rng, lines, side, b } = ctx,
    did = (result, more) => note(lines, { kind: 'move', side, move: move.name, type: move.type, result, ...more });
  if (move.charge && !second) {
    vol.charging = move.name;
    vol.away = !!move.away;
    did('charge');
    lines.push((chargeLine[move.name] ?? chargeGeneric)({ used: label, species: nameOf(actor) }));
    return;
  }
  if (move.dream && target.status !== 'sleep') {
    did('fail');
    lines.push(copy('battle.failed', { used: label }));
    return;
  }
  const missed = () => {
    did('miss');
    lines.push(copy('battle.missed', { used: label }));
    if (move.crash) {
      const lost = Math.min(actor.hp, CRASH_DAMAGE);
      actor.hp -= lost;
      note(lines, { kind: 'hurt', side, cause: 'crash', move: move.name, amount: lost });
      lines.push(copy('battle.crashed', { species: nameOf(actor), amount: lost }));
    }
    if (move.explode) actor.hp = 0;
  };
  if (!lands(ctx, move)) return missed();
  const typed = !move.set,
    mult = typed ? typeEffectiveness(move.type, target) : 1;
  if (!mult) {
    did('none');
    lines.push(copy('battle.noEffectOn', { used: label, species: nameOf(target) }));
    if (move.explode) actor.hp = 0;
    return;
  }
  let each,
    crit = false;
  if (move.ohko) {
    // A one-hit knock-out cannot land on something faster.
    if (turnSpeed(actor, own) < turnSpeed(target, foe)) return missed();
    each = Math.max(target.hp, ovol.substitute);
  } else if (move.set) each = setDamage(actor, target, move, unit(rng));
  else {
    crit = lucky(rng, critChance(actor.species, move, vol.focus));
    each = damageOf(actor, target, move, own, foe, ovol, { crit, roll: ROLL_MIN + Math.floor(unit(rng) * (ROLL_MAX - ROLL_MIN + 1)) });
    if (!each) return missed(); // the type chart left nothing: the original calls it a miss
  }
  const hits = move.hits === 'many' ? manyHits(rng) : move.hits || 1;
  let total = 0,
    count = 0,
    onSub = false,
    broke = false;
  for (let i = 1; i <= hits; i++) {
    const r = deal(ctx, each, move);
    total += r.dealt;
    count++;
    onSub ||= r.sub;
    broke = r.broke;
    did('hit', {
      damage: r.sub ? 0 : r.dealt,
      effect: typed && !move.ohko ? mult : 1,
      ...(crit && { crit: true }),
      ...(hits > 1 && { hit: i, of: hits }),
      ...(r.sub && { substitute: true }),
    });
    const said = i === 1 ? (crit ? `${label} ${copy('battle.critical')}` : label) : copy('battle.hitAgain', { species: nameOf(actor) });
    lines.push(blowLine(said, target, r, { ohko: move.ohko, mult: i === 1 && typed ? mult : 1 }));
    if (r.broke) lines.push(copy('battle.substituteBroke', { species: nameOf(target) }));
    if (!target.hp || r.broke) break;
  }
  if (hits > 1) lines.push(copy('battle.hitTimes', { count }));
  if (move.payDay) {
    b.coins += PAY_DAY_PER_LEVEL * actor.level;
    lines.push(copy('battle.coinsScattered'));
  }
  // What a blow does besides its damage never reaches a creature behind a stand-in.
  if (target.hp && !onSub) {
    if (ovol.lock === 'rage' && (foe.attack ?? 0) < 6) {
      foe.attack++;
      lines.push(copy('battle.rageBuilds', { species: nameOf(target) }));
    }
    if (move.type === 'fire' && move.ail === 'burn' && target.status === 'freeze') {
      target.status = null;
      lines.push(copy('battle.thawed', { species: nameOf(target) }));
    }
    if (
      move.ail &&
      !target.status &&
      !target.types.includes(move.type) &&
      !(move.ail === 'poison' && target.types.includes('poison')) &&
      lucky(rng, move.chance / 100)
    )
      afflict(ctx, move.ail, ailLine[move.ail](nameOf(target)));
    if (move.flinch && lucky(rng, move.flinch / 100)) ovol.flinch = true;
    if (move.confuse && !ovol.confused && lucky(rng, move.confuse / 100))
      afflict(ctx, 'confusion', copy('battle.becameConfused', { species: nameOf(target) }));
    if (move.lower && (foe[move.lower] ?? 0) > -6 && lucky(rng, move.chance / 100)) {
      foe[move.lower]--;
      note(lines, { kind: 'ail', side: other(side), cause: 'stat', stat: move.lower, change: -1 });
      lines.push(copy('battle.sideStatFell', { species: nameOf(target), stat: stageWord(move.lower) }));
    }
    if (move.trap && !vol.lock) {
      vol.lock = 'trap';
      vol.lockMove = move.name;
      vol.lockTurns = manyHits(rng) - 1;
      vol.lockDamage = each;
    }
  }
  if (move.drain && total) {
    const healed = Math.min(actor.maxHp - actor.hp, Math.max(1, Math.floor(total / 2)));
    if (healed) {
      actor.hp += healed;
      note(lines, { kind: 'heal', side, cause: 'drain', move: move.name, amount: healed });
      const values = { species: nameOf(actor), amount: healed };
      lines.push(move.dream ? copy('battle.dreamEaten', values) : copy('battle.drained', values));
    }
  }
  if (move.recoil && total && actor.hp) {
    const lost = Math.min(actor.hp, Math.max(1, Math.floor(total / move.recoil)));
    actor.hp -= lost;
    note(lines, { kind: 'hurt', side, cause: 'recoil', move: move.name, amount: lost });
    lines.push(copy('battle.recoil', { species: nameOf(actor), amount: lost }));
  }
  if (move.explode) actor.hp = 0;
  if (move.recharge && target.hp && !broke) vol.recharge = true;
}
/** Every move that is not a plain blow. Returns 'leave' when the fight ends by it. */
function technique(ctx, move, label) {
  const { actor, target, vol, ovol, own, foe, rng, lines, side, b } = ctx,
    did = (result, more) => note(lines, { kind: 'move', side, move: move.name, type: move.type, result, ...more }),
    fail = (text = copy('battle.failed', { used: label })) => {
      did('fail');
      lines.push(text);
    },
    miss = () => {
      did('miss');
      lines.push(copy('battle.missed', { used: label }));
    };
  switch (move.family) {
    case 'stat': {
      if (move.on === 'self') return void shift(ctx, 'self', move.stat, move.change, label, did);
      if (ovol.mist) return fail(copy('battle.mistProtects', { used: label, species: nameOf(target) }));
      if (ovol.substitute) return fail();
      if (!lands(ctx, move) || (side === 'foe' && chance(rng, FOE_STAT_DOWN_MISS))) return miss();
      return void shift(ctx, 'foe', move.stat, move.change, label, did);
    }
    case 'status': {
      const poison = move.status === 'poison' || move.status === 'toxic';
      if (target.status || statusImmune(move.status, move, target) || (poison && ovol.substitute)) {
        did('none');
        lines.push(copy('battle.noEffect', { used: label }));
        return;
      }
      if (!lands(ctx, move)) return miss();
      const species = nameOf(target);
      // The move's own beat tells it; no second beat for the condition.
      target.status = poison ? 'poison' : move.status;
      target.sleepTurns = move.status === 'sleep' ? span(rng, SLEEP_TURNS) : 0;
      ovol.toxic = move.status === 'toxic' ? 1 : 0;
      did('status', { status: poison ? 'poison' : move.status });
      lines.push(
        {
          sleep: () => copy('battle.fellAsleep', { used: label, species }),
          poison: () => copy('battle.wasPoisoned', { used: label, species }),
          toxic: () => copy('battle.wasBadlyPoisoned', { used: label, species }),
          paralysis: () => copy('battle.wasParalyzed', { used: label, species }),
        }[move.status](),
      );
      return;
    }
    case 'confuse': {
      if (ovol.substitute || ovol.confused) return fail();
      if (!lands(ctx, move)) return miss();
      ovol.confused = span(rng, CONFUSION_TURNS);
      did('status', { status: 'confusion' });
      lines.push(copy('battle.confused', { used: label, species: nameOf(target) }));
      return;
    }
    case 'leave': {
      // Teleport takes its user out; Whirlwind and Roar drive the other one off. Wild fights only.
      const self = move.name === 'Teleport',
        mover = self ? actor : target,
        stays = self ? target : actor;
      if (b.trainer) return fail();
      if (
        mover.level < stays.level &&
        Math.floor(unit(rng) * (mover.level + stays.level + 1)) < Math.floor(stays.level / 4)
      )
        return fail();
      did('done');
      const values = { used: label, species: nameOf(mover) };
      lines.push(self ? copy('battle.teleported', values) : copy('battle.drivenOff', values));
      return 'leave';
    }
    case 'disable': {
      const open = target.moves.filter((slot) => slot.pp > 0);
      if (ovol.disabled || !open.length) return fail();
      if (!lands(ctx, move)) return miss();
      const slot = open[Math.floor(unit(rng) * open.length)];
      ovol.disabled = slot.name;
      ovol.disabledTurns = span(rng, DISABLE_TURNS);
      did('status', { status: 'disabled', disabled: slot.name });
      lines.push(copy('battle.disabled', { used: label, species: nameOf(target), move: moveName(slot.name) }));
      return;
    }
    case 'guard': {
      if (vol[move.guard]) return fail();
      vol[move.guard] = true;
      did('done', { on: 'self', guard: move.guard });
      lines.push(guardLine[move.guard]({ used: label, species: nameOf(actor) }));
      return;
    }
    case 'seed': {
      if (target.types.includes('grass')) {
        did('none');
        lines.push(copy('battle.noEffectOn', { used: label, species: nameOf(target) }));
        return;
      }
      if (ovol.seeded) return fail();
      if (!lands(ctx, move)) return miss();
      ovol.seeded = true;
      did('status', { status: 'seed' });
      lines.push(copy('battle.seeded', { used: label, species: nameOf(target) }));
      return;
    }
    case 'mimic': {
      const slot = actor.moves.findIndex((m) => m.name === 'Mimic');
      if (slot < 0 || actor.form || ovol.away || !target.moves.length) return fail();
      const copied = target.moves[Math.floor(unit(rng) * target.moves.length)].name,
        left = actor.moves[slot].pp;
      if (copied === 'Mimic' || actor.moves.some((m) => m.name === copied)) return fail();
      actor.moves[slot] = { ...moveSlot(copied), pp: left, maxPp: MOVES.Mimic.maxPp };
      vol.mimic = slot;
      did('done', { on: 'self', learned: copied });
      lines.push(copy('battle.mimicked', { used: label, species: nameOf(actor), move: moveName(copied) }));
      return;
    }
    case 'heal': {
      if (actor.hp >= actor.maxHp) {
        did('heal', { on: 'self', amount: 0 });
        lines.push(copy('battle.failed', { used: label }));
        return;
      }
      const healed = move.rest ? actor.maxHp - actor.hp : Math.min(actor.maxHp - actor.hp, Math.floor(actor.maxHp / 2));
      actor.hp += healed;
      if (move.rest) {
        actor.status = 'sleep';
        actor.sleepTurns = REST_TURNS;
        vol.toxic = 0;
      }
      did('heal', { on: 'self', amount: healed });
      const values = { used: label, species: nameOf(actor), amount: healed };
      lines.push(move.rest ? copy('battle.rested', values) : copy('battle.restored', values));
      return;
    }
    case 'haze': {
      // Both sides' stages and passing states go; the original also cures the OTHER side's condition.
      for (const stages of [own, foe]) for (const stat of Object.keys(stages)) stages[stat] = 0;
      for (const v of [vol, ovol]) {
        v.confused = 0;
        v.seeded = v.reflect = v.lightScreen = v.mist = v.focus = false;
        v.disabled = null;
        v.disabledTurns = 0;
        v.toxic = 0;
      }
      if (target.status) {
        target.status = null;
        target.sleepTurns = 0;
      }
      did('done', { on: 'field' });
      lines.push(copy('battle.haze', { used: label }));
      return;
    }
    case 'bide': {
      vol.lock = 'bide';
      vol.lockMove = move.name;
      vol.lockTurns = 2 + Math.floor(unit(rng) * 2);
      vol.lockDamage = 0;
      did('charge');
      lines.push(copy('battle.bideBegins', { used: label, species: nameOf(actor) }));
      return;
    }
    case 'counter': {
      if (!vol.hurt || !['normal', 'fighting'].includes(vol.hurtBy)) return fail();
      if (!lands(ctx, move)) return miss();
      const r = deal(ctx, vol.hurt * 2, move);
      did('hit', { damage: r.sub ? 0 : r.dealt, effect: 1, ...(r.sub && { substitute: true }) });
      lines.push(blowLine(label, target, r));
      if (r.broke) lines.push(copy('battle.substituteBroke', { species: nameOf(target) }));
      return;
    }
    case 'metronome': {
      const pool = MOVE_IDS.filter((id) => id !== 'Metronome' && id !== 'Struggle'),
        called = pool[Math.floor(unit(rng) * pool.length)];
      did('call', { on: 'self', called });
      lines.push(copy('battle.metronome', { used: label, move: moveName(called) }));
      return useMove(ctx, called);
    }
    case 'mirror': {
      const called = ovol.lastMove;
      if (!called || called === 'Mirror Move') return fail();
      did('call', { on: 'self', called });
      lines.push(copy('battle.mirrored', { used: label, move: moveName(called) }));
      return useMove(ctx, called);
    }
    case 'transform': {
      if (actor.form || target.form || target.species === 'Ditto' || ovol.away) {
        did('fail');
        lines.push(copy('battle.transformFailed', { used: label }));
        return;
      }
      shedBorrowed(actor, vol); // a mimicked move goes back before the whole list is replaced
      copyForm(actor, target);
      Object.assign(own, foe);
      did('copy', { copied: actor.form.species });
      lines.push(copy('battle.transformed', { used: label, species: nameOf(actor), target: nameOf(target) }));
      return;
    }
    case 'conversion': {
      if (ovol.away) return fail();
      actor.types = [...target.types];
      vol.converted = [...target.types];
      did('done', { on: 'self' });
      lines.push(copy('battle.converted', { used: label, species: nameOf(actor), target: nameOf(target) }));
      return;
    }
    case 'substitute': {
      const cost = Math.floor(actor.maxHp / SUBSTITUTE_DIVISOR);
      if (vol.substitute) return fail(copy('battle.substituteAlready', { used: label, species: nameOf(actor) }));
      if (actor.hp <= cost) return fail(copy('battle.substituteTooWeak', { used: label, species: nameOf(actor) }));
      actor.hp -= cost;
      vol.substitute = cost + 1;
      did('done', { on: 'self', amount: cost });
      lines.push(copy('battle.substituteMade', { used: label, species: nameOf(actor), amount: cost }));
      return;
    }
    case 'splash':
      did('fail');
      lines.push(copy('battle.splash', { used: label }));
      return;
    default:
      throw new Error(`No rule for ${move.name}`);
  }
}
/** One use of a move by its ID: said, remembered for Mirror Move, and played. */
function useMove(ctx, id, options) {
  const move = MOVES[id],
    label = copy('battle.used', { species: nameOf(ctx.actor), move: moveName(id) });
  ctx.vol.lastMove = id;
  if (move.family !== 'hit') return technique(ctx, move, label);
  strike(ctx, move, label, options);
  // A rampage starts with the move and runs out on its own count, hit or miss.
  if (move.thrash && !ctx.vol.lock && ctx.actor.hp) {
    ctx.vol.lock = 'thrash';
    ctx.vol.lockMove = id;
    ctx.vol.lockTurns = 2 + Math.floor(unit(ctx.rng) * 2);
  }
  if (move.rage && !ctx.vol.lock && ctx.actor.hp) {
    ctx.vol.lock = 'rage';
    ctx.vol.lockMove = id;
  }
}
/**
 * One side's part of a turn: what keeps it from moving, then the move it must go on with or
 * the one it chose (`slot`; null is Struggle). Returns 'leave' when the fight ends by it.
 */
function act(ctx, slot) {
  const r = takeTurn(ctx, slot);
  // What Counter answers is the blow taken since this side last acted.
  ctx.vol.hurt = 0;
  ctx.vol.hurtBy = null;
  return r;
}
function takeTurn(ctx, slot) {
  const { actor, vol, ovol, own, rng, lines, side } = ctx,
    species = nameOf(actor),
    stuck = (cause, text) => {
      note(lines, { kind: 'stuck', side, cause });
      lines.push(text);
    };
  if (actor.status === 'sleep') {
    actor.sleepTurns = Math.max(0, actor.sleepTurns - 1);
    if (!actor.sleepTurns) {
      // Waking takes the turn, as in the original.
      actor.status = null;
      note(lines, { kind: 'stuck', side, cause: 'wake' });
      lines.push(copy('battle.wokeUp', { species }));
    } else stuck('sleep', copy('battle.asleep', { species }));
    unlock(vol);
    return;
  }
  if (actor.status === 'freeze') {
    unlock(vol);
    return stuck('freeze', copy('battle.frozen', { species }));
  }
  if (ovol.lock === 'trap') return stuck('bound', copy('battle.bound', { species }));
  if (vol.flinch) {
    vol.flinch = false;
    return stuck('flinch', copy('battle.flinched', { species }));
  }
  if (vol.recharge) {
    vol.recharge = false;
    return stuck('recharge', copy('battle.recharging', { species }));
  }
  if (vol.disabled && --vol.disabledTurns <= 0) {
    lines.push(copy('battle.disabledNoMore', { species, move: moveName(vol.disabled) }));
    vol.disabled = null;
    vol.disabledTurns = 0;
  }
  if (vol.confused) {
    vol.confused--;
    if (!vol.confused) lines.push(copy('battle.confusedNoMore', { species }));
    else {
      note(lines, { kind: 'ail', side, cause: 'confusion' });
      lines.push(copy('battle.isConfused', { species }));
      if (chance(rng, CONFUSION_SELF_HIT)) {
        const lost = Math.min(actor.hp, blow(actor, actor, selfHit, { aStages: own, dStages: own, screens: vol }));
        actor.hp -= lost;
        unlock(vol);
        note(lines, { kind: 'hurt', side, cause: 'confusion', amount: lost });
        lines.push(copy('battle.hurtItself', { species, amount: lost }));
        return;
      }
    }
  }
  const forced = forcedMove(vol);
  if (!forced && slot && slot.name === vol.disabled) {
    note(lines, { kind: 'stuck', side, cause: 'disabled' });
    lines.push(copy('battle.moveDisabled', { species, move: moveName(slot.name) }));
    return;
  }
  if (actor.status === 'paralysis' && chance(rng, PARALYSIS_STUCK)) {
    unlock(vol);
    return stuck('paralysis', copy('battle.tooParalyzed', { species }));
  }
  if (vol.lock === 'bide') {
    // Its own line says what it does; there is no "used" to lead with.
    const did = (result, more) => note(lines, { kind: 'move', side, move: 'Bide', type: MOVES.Bide.type, result, lead: false, ...more });
    if (--vol.lockTurns > 0) {
      did('charge');
      lines.push(copy('battle.bideStoring', { species }));
      return;
    }
    const stored = vol.lockDamage;
    unlock(vol);
    if (!stored) {
      did('fail');
      lines.push(copy('battle.bideEmpty', { species }));
      return;
    }
    const r = deal(ctx, stored * 2, MOVES.Bide);
    did('hit', { damage: r.sub ? 0 : r.dealt, effect: 1, ...(r.sub && { substitute: true }) });
    lines.push(
      r.sub
        ? copy('battle.bideReleasedSubstitute', { species, target: nameOf(ctx.target) })
        : copy('battle.bideReleased', { species, target: nameOf(ctx.target), amount: r.dealt }),
    );
    if (r.broke) lines.push(copy('battle.substituteBroke', { species: nameOf(ctx.target) }));
    return;
  }
  if (vol.charging) {
    const id = vol.charging;
    vol.charging = null;
    vol.away = false;
    vol.lastMove = id;
    strike(ctx, MOVES[id], copy('battle.used', { species, move: moveName(id) }), { second: true });
    return;
  }
  if (vol.lock === 'trap') {
    const move = MOVES[vol.lockMove],
      r = deal(ctx, vol.lockDamage, move);
    note(lines, { kind: 'move', side, move: move.name, type: move.type, result: 'hit', damage: r.sub ? 0 : r.dealt, effect: 1, again: true, ...(r.sub && { substitute: true }) });
    const going = { species, move: moveName(move.name), target: nameOf(ctx.target) };
    lines.push(r.sub ? copy('battle.trapGoesOnSubstitute', going) : copy('battle.trapGoesOn', { ...going, amount: r.dealt }));
    if (r.broke) lines.push(copy('battle.substituteBroke', { species: nameOf(ctx.target) }));
    if (--vol.lockTurns <= 0 || r.broke) unlock(vol);
    return;
  }
  if (vol.lock === 'thrash') {
    const id = vol.lockMove;
    useMove(ctx, id);
    if (--vol.lockTurns <= 0 && vol.lock === 'thrash') {
      unlock(vol);
      if (actor.hp && !vol.confused) {
        vol.confused = span(rng, CONFUSION_TURNS);
        note(lines, { kind: 'ail', side, cause: 'confusion' });
        lines.push(copy('battle.thrashTired', { species }));
      }
    }
    return;
  }
  if (vol.lock === 'rage') return useMove(ctx, vol.lockMove);
  if (slot) slot.pp--;
  return useMove(ctx, slot?.name ?? 'Struggle');
}
/** What a condition takes at the end of a side's own move: poison or a burn, then Leech Seed. */
function wear(ctx) {
  const { actor, target, vol, lines, side } = ctx;
  if (!actor.hp || !target.hp) return;
  const part = Math.max(1, Math.floor(actor.maxHp / RESIDUAL_DIVISOR));
  if (actor.status === 'poison' || actor.status === 'burn') {
    const lost = Math.min(actor.hp, part * (actor.status === 'poison' && vol.toxic ? vol.toxic++ : 1));
    actor.hp -= lost;
    note(lines, { kind: 'hurt', side, cause: actor.status, amount: lost });
    const values = { species: nameOf(actor), amount: lost };
    lines.push(actor.status === 'burn' ? copy('battle.burnHurt', values) : copy('battle.poisonHurt', values));
  }
  if (actor.hp && vol.seeded) {
    const lost = Math.min(actor.hp, part);
    actor.hp -= lost;
    target.hp = Math.min(target.maxHp, target.hp + lost);
    note(lines, { kind: 'hurt', side, cause: 'seed', amount: lost });
    lines.push(copy('battle.seedSapped', { species: nameOf(actor), amount: lost }));
  }
}
/** The share of a fight's experience and EVs that a healthy party member earns for sitting it out. */
export const BENCH_SHARE = 0.5;
/**
 * The experience one party member of level `level` gets for an opponent of level `foeLevel`
 * that goes down: a wild one or a trainer's, to one that fought (`share` 1) or one that shares.
 * An opponent above it is worth more, up to half again; one below it less, by the square of
 * how far below, down to a fifth. `cap` is the level the player's badges vouch for.
 */
export { vouchFactor, vouchedLevel };
export function xpFor(foeLevel, level, { trainer = false, share = 1, cap = 100 } = {}) {
  // A level costs 12 + 4 x the level, as it always did. An opponent of the same level pays a
  // whole level at 5 (the first win in the laboratory), about two thirds of one at 15 and
  // about three fifths at 30 when it is a trainer's, and about three quarters of that when
  // it is wild (docs/BALANCE.md).
  const base = trainer ? 20 + 2.3 * foeLevel : 14 + 1.9 * foeLevel,
    gap = (foeLevel + 4) / (level + 4),
    worth = gap >= 1 ? Math.min(1.5, gap) : Math.max(0.2, gap * gap);
  return Math.max(1, Math.round(base * share * worth * vouchFactor(level, cap)));
}
function awardXp(state, b, lines, expShare) {
  const cap = vouchedLevel(state);
  state.party.forEach((mon, i) => {
    if (!mon.hp || mon.level >= 100) return;
    const participated = b.participants.includes(i);
    if (!participated && !expShare) return;
    const share = participated ? 1 : BENCH_SHARE,
      xp = xpFor(b.enemy.level, mon.level, { trainer: !!b.trainer, share, cap });
    if (i === b.active)
      lines.push(
        mon.level > cap
          ? copy('battle.gainedXpCoasting', { species: nameOf(mon), amount: xp })
          : copy('battle.gainedXp', { species: nameOf(mon), amount: xp }),
      );
    // Whoever earns experience for it earns its EVs, in the same share, before the level is
    // counted: a level gained from this opponent already has them.
    gainEvs(mon, b.enemy.species, share);
    // A party member that would learn a fifth move waits for its trainer's answer.
    grantXp(state, mon, xp, lines, {
      choose: true,
      vouched: cap,
      onEvolution: (from, to, level) =>
        notes.get(lines).evolutions.push({ slot: i, from, to, level }),
    });
    // What it waits to learn is written last, after the EVs this opponent gave.
    if (mon.learning) setLearning(mon, mon.learning);
  });
}
function victory(state, b, lines) {
  if (b.coins > 0) {
    state.money += b.coins;
    lines.push(copy('battle.coinsPicked', { amount: b.coins }));
  }
  if (b.trainer) {
    const t = trainerFor(b.opponentId, state.flags);
    const old=oldChannelerAwards[b.opponentId];
    const payout=old && old[0]===b.trainer ? old[1] : t.payout;
    state.money += payout;
    lines.push(copy('battle.defeated', { trainer: displayName(b.trainer), payout }));
    const departure = finishPalletDuel(state, b, true);
    if (departure) lines.push(departure);
    if (t.badge && !state.badges.includes(t.badge)) {
      state.badges.push(t.badge);
      lines.push(copy('battle.badgeAwarded', { leader: personName(t.name), badge: badgeName(t.badge) }));
      const next = GYMS.find((g) => !state.badges.includes(g.badge));
      lines.push(
        next ? copy('battle.nextGym', { gym: placeName(gymPlace(next)) }) : copy('battle.leagueOpen'),
      );
    }
    if (t.flag) state.flags[t.flag] = true;
    if (t.challenger && !state.beaten.includes(t.id)) {
      state.beaten.push(t.id);
      // Some hand over a SloppyMon to whoever beats them, once.
      if (t.gift) {
        const mon = createMonster(t.gift.species, t.gift.level),
          where = joinParty(state, mon);
        lines.push(
          where === 'box'
            ? copy('battle.giftToStorage', { trainer: displayName(t.name), species: nameOf(mon) })
            : copy('battle.giftJoined', { trainer: displayName(t.name), species: nameOf(mon) }),
        );
      }
    }
    if (t.id === rocketId) lines.push(copy('battle.rocketsLeaveTower'));
    const step = LEAGUE.findIndex((entry) => entry.id === t.id);
    if (step >= 0) {
      state.flags.leagueStep = Math.max(state.flags.leagueStep, step + 1);
      rest(state);
      if (step === LEAGUE.length - 1) {
        state.flags.champion = true;
        lines.push(copy('battle.hallOfFame'));
      } else
        lines.push(copy('battle.leagueNext', { next: personName(LEAGUE[step + 1].name) }));
    }
  } else {
    if (state.flags.dex) {
      const stipend = 10 + 2 * b.enemy.level;
      state.money += stipend;
      lines.push(copy('battle.fieldResearch', { stipend }));
    }
    if (b.opponentId === ghostId) {
      state.flags.towerSpirit = true;
      lines.push(copy('battle.spiritAtPeace'));
    }
    const sleeper = sleeperAt(b.opponentId);
    if (sleeper) {
      state.flags[sleeper.flag] = true;
      lines.push(copy('battle.snorlaxLeft'));
    }
    const site = LEGENDARIES[b.opponentId];
    if (site) {
      state.flags[site.flag] = true;
      lines.push(copy('battle.legendDeparted', { species: speciesName(site.species) }));
    }
  }
  state.battle = null;
}
// Once a replacement appears, the interrupted turn is over: no free hit against a fresh partner.
function settle(state, b, lines, expShare) {
  const hero = state.party[b.active],
    playerDown = !hero.hp,
    enemyDown = !b.enemy.hp;
  if (!playerDown && !enemyDown) return null;
  if (playerDown) {
    shedBorrowed(hero, b.playerVol);
    note(lines, { kind: 'faint', side: 'own' });
    lines.push(copy('battle.partnerFainted', { species: nameOf(hero) }));
  }
  if (enemyDown) {
    // What the partner borrowed goes back before it can gain a level.
    shedBorrowed(hero, b.playerVol);
    shedBorrowed(b.enemy, b.enemyVol);
    note(lines, { kind: 'faint', side: 'foe' });
    lines.push(copy('battle.foeFainted', { species: nameOf(b.enemy) }));
    awardXp(state, b, lines, expShare);
    b.defeated++;
  }
  const next = state.party.findIndex((mon) => mon.hp > 0);
  if (next < 0) {
    const departure = finishPalletDuel(state, b, false);
    if (departure) { lines.push(departure); return 'lost'; }
    if (state.flags.pallet && b.opponentId === 'blue-route22') state.flags.route22Lost = true;
    lines.push(blackout(state));
    return 'blackout';
  }
  if (enemyDown && b.remaining.length === 0) {
    victory(state, b, lines);
    return 'won';
  }
  if (playerDown) {
    b.active = next;
    b.playerStages = freshStages();
    b.playerVol = freshVol();
    releaseTrap(b.enemyVol);
    if (!b.participants.includes(next)) b.participants.push(next);
    note(lines, { kind: 'send', side: 'own' });
    lines.push(copy('battle.sendNext', { species: nameOf(state.party[next]) }));
  }
  if (enemyDown) {
    b.enemy = b.remaining.shift();
    b.enemyStages = freshStages();
    b.enemyVol = freshVol();
    releaseTrap(b.playerVol);
    b.participants = [b.active];
    record(state.dex, b.enemy.species);
    note(lines, { kind: 'send', side: 'foe' });
    lines.push(
      copy('battle.trainerSentOut', {
        trainer: displayName(b.trainer),
        species: nameOf(b.enemy),
        level: b.enemy.level,
      }),
    );
  }
  return 'turn';
}
export function catchChance(mon) {
  const hard = [
    'Snorlax',
    'Lapras',
    'Scyther',
    'Pinsir',
    'Tauros',
    'Dragonair',
    'Rhydon',
    'Electabuzz',
    'Chansey',
    'Kangaskhan',
  ].includes(mon.species);
  const missing = 1 - mon.hp / Math.max(1, mon.maxHp);
  const base = Object.hasOwn(LEGEND_BY_SPECIES, mon.species) ? 0.08 : hard ? 0.2 : 0.49;
  return clamp(base + 0.47 * missing + (mon.status ? 0.15 : 0), 0.08, 0.97);
}
function outcome(b, lines, result = null) {
  b.log.push(...lines);
  if (b.log.length > LOG_LIMIT) b.log.splice(0, b.log.length - LOG_LIMIT);
  const { at, evolutions } = notes.get(lines) || {};
  return message(lines.join(' '), {
    ok: true,
    ...(evolutions?.length && { evolutions }),
    events: lines,
    // One beat a line, in order: { kind, text, … }. A line the rules said nothing about is
    // plain text.
    beats: lines.map((text, i) => ({ kind: 'text', ...at?.get(i), text })),
    ...(result && result !== 'turn' ? { outcome: result } : {}),
  });
}
/** A fight read from a save an older edition wrote has no fight states yet: they start neutral. */
function ready(b) {
  for (const key of ['playerStages', 'enemyStages']) b[key] = { ...freshStages(), ...b[key] };
  for (const key of ['playerVol', 'enemyVol']) b[key] = { ...freshVol(), ...b[key] };
  b.coins ??= 0;
}
export function battleAction(state, command, rng = Math.random, { expShare = true } = {}) {
  const b = state.battle;
  if (!b) return message(copy('battle.noBattle'));
  if (!command || typeof command !== 'object') return message(copy('battle.chooseAction'));
  ready(b);
  const lines = report(state, b),
    hero = state.party[b.active];
  const ctxFor = (side) => {
    const partner = state.party[b.active],
      base = { state, b, rng, lines, side };
    return side === 'own'
      ? { ...base, actor: partner, target: b.enemy, own: b.playerStages, foe: b.enemyStages, vol: b.playerVol, ovol: b.enemyVol }
      : { ...base, actor: b.enemy, target: partner, own: b.enemyStages, foe: b.playerStages, vol: b.enemyVol, ovol: b.playerVol };
  };
  const leave = () => {
    shedBorrowed(state.party[b.active], b.playerVol);
    shedBorrowed(b.enemy, b.enemyVol);
    state.battle = null;
    const sleeper = sleeperAt(b.opponentId);
    if (sleeper) state.flags[sleeper.flag] = true;
    return sleeper;
  };
  /** One side moves, the fight is settled, its conditions wear on it, the fight is settled again. */
  const part = (side, slot) => {
    if (act(ctxFor(side), slot) === 'leave') {
      leave();
      return outcome(b, lines, 'fled');
    }
    let stopped = settle(state, b, lines, expShare);
    if (stopped) return outcome(b, lines, stopped);
    wear(ctxFor(side));
    stopped = settle(state, b, lines, expShare);
    return stopped ? outcome(b, lines, stopped) : null;
  };
  const foeChoice = () => (isLocked(b.enemyVol) ? null : aiSlot(b, state.party[b.active], rng));
  // The partner's turn went on something else. Its conditions still wear on it, then the opponent moves.
  const enemyTurn = () => {
    b.playerVol.flinch = b.enemyVol.flinch = false;
    wear(ctxFor('own'));
    const stopped = settle(state, b, lines, expShare);
    if (stopped) return outcome(b, lines, stopped);
    return part('foe', foeChoice()) ?? outcome(b, lines, null);
  };
  // Locked into a move, gathering one or recharging: the original shows no menu. Whatever is
  // chosen, the move goes on.
  const locked = isLocked(b.playerVol);
  if (locked) command = { type: 'move', index: 0 };
  if (command.type === 'run') {
    if (b.trainer) return message(copy('battle.cannotFlee'));
    const sleeper = leave();
    return outcome(b, [sleeper ? copy('battle.fledSnorlax') : copy('battle.fled')], 'fled');
  }
  if (command.type === 'ball') {
    if (b.trainer) return message(copy('battle.ballOnTrainer'));
    if (!state.flags.dex)
      return message(copy('battle.ballNeedsDex'));
    if (state.bag.balls < 1) return message(copy('battle.noBalls'));
    state.bag.balls--;
    b.turn++;
    if (b.opponentId === ghostId) {
      lines.push(copy('battle.ballThroughSpirit'));
      return enemyTurn();
    }
    // One roll decides the catch. How near a failed roll came says how often the ball rocks
    // before it opens again.
    const chance = catchChance(b.enemy),
      roll = unit(rng);
    if (roll < chance) {
      leave();
      const where = joinParty(state, b.enemy);
      const site = LEGENDARIES[b.opponentId];
      if (site) state.flags[site.flag] = true;
      note(lines, { kind: 'ball', caught: true, shakes: 3 });
      lines.push(
        where === 'box'
          ? copy('battle.caughtToStorage', { species: nameOf(b.enemy) })
          : copy('battle.caughtJoined', { species: nameOf(b.enemy) }),
      );
      return outcome(b, lines, 'caught');
    }
    const short = (roll - chance) / Math.max(1e-9, 1 - chance);
    note(lines, {
      kind: 'ball',
      caught: false,
      shakes: short < 0.2 ? 3 : short < 0.5 ? 2 : short < 0.8 ? 1 : 0,
    });
    lines.push(copy('battle.brokeFree', { species: nameOf(b.enemy) }));
    return enemyTurn();
  }
  if (command.type === 'potion') {
    const result = applyPotion(state, command.index ?? b.active);
    if (!result.ok) return result;
    b.turn++;
    note(lines, { kind: 'item', side: 'own', item: 'potion', index: command.index ?? b.active });
    lines.push(result.text);
    return enemyTurn();
  }
  if (command.type === 'switch') {
    const index = command.index,
      mon = Number.isInteger(index) && state.party[index];
    if (!mon) return message(copy('battle.chooseSwitch'));
    if (!mon.hp) return message(copy('battle.switchFainted', { species: nameOf(mon) }));
    if (index === b.active) return message(copy('battle.switchActive', { species: nameOf(mon) }));
    shedBorrowed(hero, b.playerVol);
    b.turn++;
    b.active = index;
    b.playerStages = freshStages();
    b.playerVol = freshVol();
    releaseTrap(b.enemyVol);
    if (!b.participants.includes(index)) b.participants.push(index);
    note(lines, { kind: 'switch', side: 'own' });
    lines.push(copy('battle.switched', { recalled: nameOf(hero), sent: nameOf(mon) }));
    return enemyTurn();
  }
  if (command.type !== 'move') return message(copy('battle.chooseCommand'));
  let slot = null;
  if (!locked) {
    const index = command.index === undefined ? 0 : command.index;
    if (!Number.isInteger(index) || !hero.moves[index])
      return message(copy('battle.chooseMove'));
    // With nothing left to choose, whatever is picked is Struggle.
    if (usableSlots(hero, b.playerVol).length) {
      slot = hero.moves[index];
      if (!slot.pp) return message(copy('battle.noPp'));
      if (slot.name === b.playerVol.disabled)
        return message(copy('battle.chooseNotDisabled', { move: moveName(slot.name) }));
    }
  }
  b.turn++;
  b.playerVol.flinch = b.enemyVol.flinch = false;
  const foeSlot = foeChoice();
  const priority = (vol, chosen) =>
    vol.recharge ? 0 : (MOVES[forcedMove(vol) ?? chosen?.name ?? 'Struggle'].priority ?? 0);
  const mine = priority(b.playerVol, slot),
    theirs = priority(b.enemyVol, foeSlot),
    quick = turnSpeed(hero, b.playerStages),
    slow = turnSpeed(b.enemy, b.enemyStages);
  // Equal speeds are a coin toss, as in the original.
  const heroFirst = mine !== theirs ? mine > theirs : quick !== slow ? quick > slow : unit(rng) >= 0.5;
  for (const side of heroFirst ? ['own', 'foe'] : ['foe', 'own']) {
    const done = part(side, side === 'own' ? slot : foeSlot);
    if (done) return done;
  }
  return outcome(b, lines, null);
}
