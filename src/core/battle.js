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
  MOVES,
  SPECIES,
  trainerFor,
} from './content.js';
import {
  applyPotion,
  blackout,
  clamp,
  createMonster,
  grantXp,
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
export const freshStages = () => ({ attack: 0, defense: 0, special: 0, speed: 0 });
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
function boost(stage = 0) {
  return stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage);
}
function damageBase(attacker, defender, move, aStages = {}, dStages = {}) {
  if (!move || !move.power) return 0;
  const mult = typeEffectiveness(move.type, defender);
  if (!mult) return 0;
  if (move.fixed) return attacker.level;
  const special = move.category === 'special',
    a = special ? 'special' : 'attack',
    d = special ? 'special' : 'defense';
  const atk = attacker[a] * boost(aStages[a]),
    def = defender[d] * boost(dStages[d]);
  const stab = attacker.types.includes(move.type) ? 1.5 : 1;
  return (
    ((((2 * attacker.level) / 5 + 2) * move.power * atk) / Math.max(1, def) / 50 + 2) * stab * mult
  );
}
/** A midpoint estimate for a move button or hint; accepts a move name or move slot. */
export function estimateDamage(attacker, defender, move, aStages = {}, dStages = {}) {
  const data = MOVES[typeof move === 'string' ? move : move?.name];
  const base = damageBase(attacker, defender, data, aStages, dStages);
  return !base ? 0 : data.fixed ? base : Math.max(1, Math.floor(base * 0.95));
}
function available(slot) {
  return slot.pp > 0;
}
function statusImmune(effect, move, target) {
  return (
    (effect === 'paralysis' &&
      (!typeEffectiveness(move.type, target) || target.types.includes('electric'))) ||
    (effect === 'poison' && target.types.includes('poison')) ||
    (['Sleep Powder', 'Spore'].includes(move.name) && target.types.includes('grass'))
  );
}
function aiSlot(b, target, rng) {
  const enemy = b.enemy;
  const usable = enemy.moves.filter(available);
  if (!usable.length) return null;
  const scored = usable
    .map((slot) => {
      const move = MOVES[slot.name];
      const raw =
        (estimateDamage(enemy, target, move, b.enemyStages, b.playerStages) * move.accuracy) / 100;
      let score = raw;
      if (move.effect) {
        if (move.effect === 'heal') score = enemy.hp < enemy.maxHp * 0.45 ? enemy.maxHp * 0.6 : 0;
        else if (!move.effect.includes(':'))
          score =
            !target.status && !statusImmune(move.effect, move, target)
              ? Math.max(2, target.maxHp * 0.2)
              : 0;
        else {
          const [side, stat, num] = move.effect.split(':');
          const stage = (side === 'self' ? b.enemyStages : b.playerStages)[stat];
          score = (Number(num) > 0 ? stage < 2 : stage > -2) ? Math.max(1, target.maxHp * 0.09) : 0;
        }
      }
      return { slot, score };
    })
    .sort((a, b) => b.score - a.score);
  const useful = scored.filter((m) => m.score > 0);
  if (!useful.length) return usable[Math.floor(unit(rng) * usable.length)];
  if (useful.length === 1 || unit(rng) < 0.62) return useful[0].slot;
  return useful[Math.floor(unit(rng) * useful.length)].slot;
}
// Transform borrows non-HP stats, typing and four five-PP moves, but never changes the original species or Dex entry.
export function copyForm(mon, target, originalPp = mon.moves[0].pp) {
  // The borrowed stats are the target's own: a save keeps the values they were made with.
  const ivs = readIvs(target.ivs),
    evs = readEvs(target.evsApplied);
  mon.form = {
    species: target.species,
    level: target.level,
    pp: originalPp,
    ...(ivs && { ivs }),
    ...(evs && { evs }),
  };
  for (const stat of ['attack', 'defense', 'special', 'speed']) mon[stat] = target[stat];
  mon.types = [...target.types];
  mon.moves = target.moves.map((m) => ({ ...moveSlot(m.name), pp: 5, maxPp: 5 }));
}
function clearForm(mon) {
  if (!mon?.form) return;
  const { pp } = mon.form,
    base = createMonster(mon.species, mon.level, false, mon);
  for (const stat of ['attack', 'defense', 'special', 'speed']) mon[stat] = base[stat];
  mon.types = base.types;
  mon.moves = base.moves;
  mon.moves[0].pp = Math.min(pp, mon.moves[0].maxPp);
  delete mon.form;
}
function performMove(actor, target, slot, own, foe, rng, lines, side = 'own') {
  const move = MOVES[slot?.name ?? 'Struggle'],
    did = (result, more) =>
      note(lines, { kind: 'move', side, move: move.name, type: move.type, result, ...more });
  if (actor.status === 'sleep') {
    actor.sleepTurns = Math.max(0, actor.sleepTurns - 1);
    if (actor.sleepTurns === 0) {
      actor.status = null;
      lines.push(copy('battle.wokeUp', { species: nameOf(actor) }));
    } else {
      note(lines, { kind: 'stuck', side, cause: 'sleep' });
      lines.push(copy('battle.asleep', { species: nameOf(actor) }));
      return;
    }
  }
  if (actor.status === 'paralysis' && unit(rng) < 0.18) {
    note(lines, { kind: 'stuck', side, cause: 'paralysis' });
    lines.push(copy('battle.tooParalyzed', { species: nameOf(actor) }));
    return;
  }
  if (slot) slot.pp--;
  const label = copy('battle.used', { species: nameOf(actor), move: moveName(move.name) });
  if (move.accuracy < 100 && unit(rng) * 100 >= move.accuracy) {
    did('miss');
    lines.push(copy('battle.missed', { used: label }));
    return;
  }
  if (move.effect) {
    const effect = move.effect;
    if (effect === 'transform') {
      if (actor.form || target.form || target.species === 'Ditto') {
        did('fail');
        lines.push(copy('battle.transformFailed', { used: label }));
      } else {
        copyForm(actor, target);
        Object.assign(own, foe);
        did('copy', { copied: actor.form.species });
        lines.push(copy('battle.transformed', { used: label, target: nameOf(target) }));
      }
    } else if (effect.includes(':')) {
      const [whose, stat, num] = effect.split(':'),
        stages = whose === 'self' ? own : foe,
        mon = whose === 'self' ? actor : target;
      const old = stages[stat];
      stages[stat] = clamp(old + Number(num), -6, 6);
      const change =
        old === stages[stat]
          ? copy('battle.statStuck', { used: label, species: nameOf(mon), stat: statNames[stat]() })
          : Number(num) > 0
            ? copy('battle.statRose', { used: label, species: nameOf(mon), stat: statNames[stat]() })
            : copy('battle.statFell', { used: label, species: nameOf(mon), stat: statNames[stat]() });
      did('stat', { on: whose === 'self' ? 'self' : 'target', stat, change: stages[stat] - old });
      lines.push(change);
    } else if (effect === 'heal') {
      const healed = Math.min(actor.maxHp - actor.hp, Math.ceil(actor.maxHp / 2));
      actor.hp += healed;
      did('heal', { on: 'self', amount: healed });
      lines.push(copy('battle.restored', { used: label, species: nameOf(actor), amount: healed }));
    } else if (target.status || statusImmune(effect, move, target)) {
      did('none');
      lines.push(copy('battle.noEffect', { used: label }));
    } else {
      target.status = effect;
      target.sleepTurns = effect === 'sleep' ? 2 : 0;
      const phrase = {
        sleep: () => copy('battle.fellAsleep', { used: label, species: nameOf(target) }),
        poison: () => copy('battle.wasPoisoned', { used: label, species: nameOf(target) }),
        paralysis: () => copy('battle.wasParalyzed', { used: label, species: nameOf(target) }),
      }[effect];
      did('status', { status: effect });
      lines.push(phrase());
    }
    return;
  }
  const mult = typeEffectiveness(move.type, target);
  if (!mult) {
    did('none');
    lines.push(copy('battle.noEffectOn', { used: label, species: nameOf(target) }));
    return;
  }
  const base = damageBase(actor, target, move, own, foe);
  const dealt = Math.min(
    target.hp,
    move.fixed ? base : Math.max(1, Math.floor(base * (0.9 + 0.1 * unit(rng)))),
  );
  target.hp -= dealt;
  did('hit', { damage: dealt, effect: move.fixed ? 1 : mult });
  lines.push(
    !move.fixed && mult > 1
      ? copy('battle.hitSuper', { used: label, species: nameOf(target), amount: dealt })
      : !move.fixed && mult < 1
        ? copy('battle.hitWeak', { used: label, species: nameOf(target), amount: dealt })
        : copy('battle.hit', { used: label, species: nameOf(target), amount: dealt }),
  );
  if (move.drain) {
    const healed = Math.min(actor.maxHp - actor.hp, Math.max(1, Math.floor(dealt / 2)));
    if (healed) {
      actor.hp += healed;
      note(lines, { kind: 'heal', side, cause: 'drain', move: move.name, amount: healed });
      lines.push(copy('battle.drained', { species: nameOf(actor), amount: healed }));
    }
  }
  if (move.recoil) {
    const lost = Math.min(actor.hp, Math.max(1, Math.floor(dealt / 4)));
    actor.hp -= lost;
    note(lines, { kind: 'hurt', side, cause: 'recoil', move: move.name, amount: lost });
    lines.push(copy('battle.recoil', { species: nameOf(actor), amount: lost }));
  }
}
/**
 * The experience one party member of level `level` gets for an opponent of level `foeLevel`
 * that goes down: a wild one or a trainer's, to one that fought (`share` 1) or one that shares.
 */
export function xpFor(foeLevel, level, { trainer = false, share = 1 } = {}) {
  const base = trainer ? 10 + 5 * foeLevel : 6 + 4 * foeLevel;
  return Math.max(1, Math.round(base * share * clamp((foeLevel + 4) / (level + 4), 0.3, 1.8)));
}
function awardXp(state, b, lines, expShare) {
  state.party.forEach((mon, i) => {
    if (!mon.hp || mon.level >= 100) return;
    const participated = b.participants.includes(i);
    if (!participated && !expShare) return;
    const xp = xpFor(b.enemy.level, mon.level, {
      trainer: !!b.trainer,
      share: participated ? 1 : 0.7,
    });
    if (i === b.active) lines.push(copy('battle.gainedXp', { species: nameOf(mon), amount: xp }));
    // Whoever earns experience for it earns its EVs, in the same share, before the level is
    // counted: a level gained from this opponent already has them.
    gainEvs(mon, b.enemy.species, participated ? 1 : 0.7);
    grantXp(state, mon, xp, lines, {
      onEvolution: (from, to, level) =>
        notes.get(lines).evolutions.push({ slot: i, from, to, level }),
    });
  });
}
function victory(state, b, lines) {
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
    clearForm(hero);
    note(lines, { kind: 'faint', side: 'own' });
    lines.push(copy('battle.partnerFainted', { species: nameOf(hero) }));
  }
  if (enemyDown) {
    clearForm(hero);
    clearForm(b.enemy);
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
    if (!b.participants.includes(next)) b.participants.push(next);
    note(lines, { kind: 'send', side: 'own' });
    lines.push(copy('battle.sendNext', { species: nameOf(state.party[next]) }));
  }
  if (enemyDown) {
    b.enemy = b.remaining.shift();
    b.enemyStages = freshStages();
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
function residual(state, b, lines, expShare) {
  for (const mon of [state.party[b.active], b.enemy]) {
    if (mon.hp && mon.status === 'poison') {
      const lost = Math.min(mon.hp, Math.max(1, Math.floor(mon.maxHp / 12)));
      mon.hp -= lost;
      note(lines, { kind: 'hurt', side: mon === b.enemy ? 'foe' : 'own', cause: 'poison' });
      lines.push(copy('battle.poisonHurt', { species: nameOf(mon), amount: lost }));
    }
  }
  return settle(state, b, lines, expShare);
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
export function battleAction(state, command, rng = Math.random, { expShare = true } = {}) {
  const b = state.battle;
  if (!b) return message(copy('battle.noBattle'));
  if (!command || typeof command !== 'object') return message(copy('battle.chooseAction'));
  const lines = report(state, b),
    hero = state.party[b.active];
  const enemyTurn = () => {
    const target = state.party[b.active];
    performMove(
      b.enemy,
      target,
      aiSlot(b, target, rng),
      b.enemyStages,
      b.playerStages,
      rng,
      lines,
      'foe',
    );
    return outcome(b, lines, settle(state, b, lines, expShare) || residual(state, b, lines, expShare));
  };
  if (command.type === 'run') {
    if (b.trainer) return message(copy('battle.cannotFlee'));
    clearForm(hero);
    state.battle = null;
    const sleeper = sleeperAt(b.opponentId);
    if (sleeper) state.flags[sleeper.flag] = true;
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
      clearForm(hero);
      clearForm(b.enemy);
      const where = joinParty(state, b.enemy);
      state.battle = null;
      const sleeper = sleeperAt(b.opponentId);
      if (sleeper) state.flags[sleeper.flag] = true;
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
    clearForm(hero);
    b.turn++;
    b.active = index;
    b.playerStages = freshStages();
    if (!b.participants.includes(index)) b.participants.push(index);
    note(lines, { kind: 'switch', side: 'own' });
    lines.push(copy('battle.switched', { recalled: nameOf(hero), sent: nameOf(mon) }));
    return enemyTurn();
  }
  if (command.type !== 'move') return message(copy('battle.chooseCommand'));
  const index = command.index === undefined ? 0 : command.index;
  if (!Number.isInteger(index) || !hero.moves[index])
    return message(copy('battle.chooseMove'));
  const slot = hero.moves[index].pp > 0 ? hero.moves[index] : null;
  if (!slot && hero.moves.some(available))
    return message(copy('battle.noPp'));
  b.turn++;
  const foeSlot = aiSlot(b, hero, rng);
  const priority = (m) => MOVES[m?.name ?? 'Struggle'].priority ?? 0;
  const speed = (m, stages) => m.speed * boost(stages.speed) * (m.status === 'paralysis' ? 0.5 : 1);
  const heroFirst =
    priority(slot) !== priority(foeSlot)
      ? priority(slot) > priority(foeSlot)
      : speed(hero, b.playerStages) >= speed(b.enemy, b.enemyStages);
  for (const isHero of [heroFirst, !heroFirst]) {
    if (isHero) performMove(hero, b.enemy, slot, b.playerStages, b.enemyStages, rng, lines, 'own');
    else performMove(b.enemy, hero, foeSlot, b.enemyStages, b.playerStages, rng, lines, 'foe');
    const stopped = settle(state, b, lines, expShare);
    if (stopped) return outcome(b, lines, stopped);
  }
  return outcome(b, lines, residual(state, b, lines, expShare));
}
