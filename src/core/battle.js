import { hideoutBlock } from './hideout.js';
import { oldChannelerAwards } from '../story/tower-plan.js';
import {
  BIOMES,
  GYMS,
  LEAGUE,
  LEGENDARIES,
  LEGEND_BY_SPECIES,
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
import { knownTemperament } from './temperament.js';
import { ghostId, rocketId, sleeperAt } from './lavender-sites.js';
import { finishPalletDuel, palletPending } from '../story/pallet.js';

const LOG_LIMIT = 24;
// A turn is reported as lines of text. For a view that acts the turn out, each line may also say
// what happened (a move, a faint, a Pokémon sent out, a thrown ball) and how both sides stood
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
  if (state.battle) return message('Finish the current battle first.');
  if (palletPending(state.flags) && !(opponentId === 'blue' && state.flags.pallet === 'duel'))
    return message('Your first partner and first match are waiting in Pallet Town.');
  const active = state.party.findIndex((p) => p.hp > 0);
  if (active < 0) return message(blackout(state), { outcome: 'blackout' });
  const trainer = trainerFor(opponentId, state.flags)?.name ?? null;
  const [enemy, ...remaining] = team;
  const text = trainer
    ? `${trainer} sent out ${enemy.species} (Lv. ${enemy.level}). Go, ${state.party[active].species}!`
    : `A wild ${enemy.species} appeared (Lv. ${enemy.level})!`;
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
    : message('No challenger is waiting here.');
}
export function startLegendary(state, site) {
  if (state.battle) return message('Finish the current battle first.');
  if (state.flags[site.flag] || state.dex.caught.includes(site.species))
    return message(`Your encounter with ${site.species} is already in the field journal.`);
  if (!legendaryUnlocked(state, site))
    return message(
      site.requires === 'champion'
        ? 'This place will reveal its visitor only to the Kanto Champion.'
        : `Return here with the ${site.requires} from Koga in Fuchsia.`,
    );
  const r = startBattle(state, site.id, [createMonster(site.species, site.level)], site.biome);
  if (r.started) {
    r.text = `${site.intro} ${r.text}`;
    state.battle.log = [r.text];
  }
  return r;
}
/** Ordinary visible actors use the habitat level; legendary actors use their unique event. Unknown names draw from grass. */
export function encounter(
  state,
  biome,
  rng = Math.random,
  visibleSpecies = null,
  temperament = null,
) {
  if (state.battle) return message('You are already in battle.');
  if (palletPending(state.flags)) return message('Professor Oak is watching the grass.');
  if (!Object.hasOwn(BIOMES, biome))
    return message('The path is quiet. Try a patch of tall grass.');
  const field = BIOMES[biome];
  if (typeof visibleSpecies !== 'string' || !Object.hasOwn(SPECIES, visibleSpecies))
    visibleSpecies = null;
  if (visibleSpecies && Object.hasOwn(LEGEND_BY_SPECIES, visibleSpecies))
    return startLegendary(state, LEGEND_BY_SPECIES[visibleSpecies]);
  let species, level;
  if (
    biome === 'route2' &&
    state.flags.dex &&
    !state.flags.route2Scouted &&
    (!visibleSpecies || visibleSpecies === 'Mankey')
  ) {
    // A visible non-Mankey keeps its species and leaves the guaranteed grass encounter available.
    species = 'Mankey';
    level = 7;
    state.flags.route2Scouted = true;
  } else {
    if (visibleSpecies) species = visibleSpecies;
    else {
      let draw = unit(rng) * field.pool.reduce((total, [, weight]) => total + weight, 0);
      species = field.pool.find(([, weight]) => (draw -= weight) < 0)?.[0] ?? field.pool.at(-1)[0];
    }
    level = field.min + Math.floor(unit(rng) * (field.max - field.min + 1));
  }
  const mon = createMonster(species, level);
  if (visibleSpecies && knownTemperament(temperament)) mon.temperament = temperament;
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
  mon.form = { species: target.species, level: target.level, pp: originalPp };
  for (const stat of ['attack', 'defense', 'special', 'speed']) mon[stat] = target[stat];
  mon.types = [...target.types];
  mon.moves = target.moves.map((m) => ({ ...moveSlot(m.name), pp: 5, maxPp: 5 }));
}
function clearForm(mon) {
  if (!mon?.form) return;
  const { pp } = mon.form,
    base = createMonster(mon.species, mon.level);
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
      lines.push(`${actor.species} woke up.`);
    } else {
      note(lines, { kind: 'stuck', side, cause: 'sleep' });
      lines.push(`${actor.species} is asleep.`);
      return;
    }
  }
  if (actor.status === 'paralysis' && unit(rng) < 0.18) {
    note(lines, { kind: 'stuck', side, cause: 'paralysis' });
    lines.push(`${actor.species} was too paralyzed to move.`);
    return;
  }
  if (slot) slot.pp--;
  const label = `${actor.species} used ${move.name}.`;
  if (move.accuracy < 100 && unit(rng) * 100 >= move.accuracy) {
    did('miss');
    lines.push(`${label} It missed.`);
    return;
  }
  if (move.effect) {
    const effect = move.effect;
    if (effect === 'transform') {
      if (actor.form || target.form || target.species === 'Ditto') {
        did('fail');
        lines.push(`${label} There was no new form to copy.`);
      } else {
        copyForm(actor, target);
        Object.assign(own, foe);
        did('copy', { copied: actor.form.species });
        lines.push(`${label} Ditto copied ${target.species}’s form and moves!`);
      }
    } else if (effect.includes(':')) {
      const [whose, stat, num] = effect.split(':'),
        stages = whose === 'self' ? own : foe,
        mon = whose === 'self' ? actor : target;
      const old = stages[stat];
      stages[stat] = clamp(old + Number(num), -6, 6);
      const change =
        old === stages[stat] ? 'could not change further' : Number(num) > 0 ? 'rose' : 'fell';
      did('stat', { on: whose === 'self' ? 'self' : 'target', stat, change: stages[stat] - old });
      lines.push(`${label} ${mon.species}’s ${stat} ${change}.`);
    } else if (effect === 'heal') {
      const healed = Math.min(actor.maxHp - actor.hp, Math.ceil(actor.maxHp / 2));
      actor.hp += healed;
      did('heal', { on: 'self', amount: healed });
      lines.push(`${label} ${actor.species} restored ${healed} HP.`);
    } else if (target.status || statusImmune(effect, move, target)) {
      did('none');
      lines.push(`${label} It had no effect.`);
    } else {
      target.status = effect;
      target.sleepTurns = effect === 'sleep' ? 2 : 0;
      const phrase = { sleep: 'fell asleep', poison: 'was poisoned', paralysis: 'was paralyzed' }[
        effect
      ];
      did('status', { status: effect });
      lines.push(`${label} ${target.species} ${phrase}.`);
    }
    return;
  }
  const mult = typeEffectiveness(move.type, target);
  if (!mult) {
    did('none');
    lines.push(`${label} It had no effect on ${target.species}.`);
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
    `${label} ${target.species} lost ${dealt} HP.${!move.fixed && mult > 1 ? ' Super effective!' : !move.fixed && mult < 1 ? ' Not very effective.' : ''}`,
  );
  if (move.drain) {
    const healed = Math.min(actor.maxHp - actor.hp, Math.max(1, Math.floor(dealt / 2)));
    if (healed) {
      actor.hp += healed;
      note(lines, { kind: 'heal', side, cause: 'drain', move: move.name, amount: healed });
      lines.push(`${actor.species} drained ${healed} HP.`);
    }
  }
  if (move.recoil) {
    const lost = Math.min(actor.hp, Math.max(1, Math.floor(dealt / 4)));
    actor.hp -= lost;
    note(lines, { kind: 'hurt', side, cause: 'recoil', move: move.name, amount: lost });
    lines.push(`${actor.species} took ${lost} recoil damage.`);
  }
}
function awardXp(state, b, lines, expShare) {
  const base = b.trainer ? 10 + 5 * b.enemy.level : 6 + 4 * b.enemy.level;
  state.party.forEach((mon, i) => {
    if (!mon.hp || mon.level >= 100) return;
    const participated = b.participants.includes(i);
    if (!participated && !expShare) return;
    const share = participated ? 1 : 0.7;
    const xp = Math.max(
      1,
      Math.round(base * share * clamp((b.enemy.level + 4) / (mon.level + 4), 0.3, 1.8)),
    );
    if (i === b.active) lines.push(`${mon.species} gained ${xp} XP.`);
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
    lines.push(`You defeated ${b.trainer} and earned ₽${payout}!`);
    const departure = finishPalletDuel(state, b, true);
    if (departure) lines.push(departure);
    if (t.badge && !state.badges.includes(t.badge)) {
      state.badges.push(t.badge);
      lines.push(`${t.name} awarded you the ${t.badge}!`);
      const next = GYMS.find((g) => !state.badges.includes(g.badge));
      lines.push(next ? `Next up: ${next.city} Gym.` : 'Eight badges! The Indigo League is open.');
    }
    if (t.flag) state.flags[t.flag] = true;
    if (t.challenger && !state.beaten.includes(t.id)) {
      state.beaten.push(t.id);
      // Some hand over a Pokémon to whoever beats them, once.
      if (t.gift) {
        const mon = createMonster(t.gift.species, t.gift.level),
          where = joinParty(state, mon);
        lines.push(
          `${t.name} entrusted you with ${mon.species}! ${where === 'box' ? 'Your party is full; it went to storage.' : 'It joined your party.'}`,
        );
      }
    }
    if (t.id === rocketId) lines.push('The Rockets leave the tower. Mr. Fuji is by the memorial.');
    const step = LEAGUE.findIndex((entry) => entry.id === t.id);
    if (step >= 0) {
      state.flags.leagueStep = Math.max(state.flags.leagueStep, step + 1);
      rest(state);
      if (step === LEAGUE.length - 1) {
        state.flags.champion = true;
        lines.push('Hall of Fame! You and your partners are the new Kanto Champions.');
      } else
        lines.push(
          `The League medic restored your team. Speak to the attendant for ${LEAGUE[step + 1].name}.`,
        );
    }
  } else {
    if (state.flags.dex) {
      const stipend = 10 + 2 * b.enemy.level;
      state.money += stipend;
      lines.push(`Field research: ₽${stipend}.`);
    }
    if (b.opponentId === ghostId) {
      state.flags.towerSpirit = true;
      lines.push('Marowak’s spirit is at peace. The stairs are clear.');
    }
    const sleeper = sleeperAt(b.opponentId);
    if (sleeper) {
      state.flags[sleeper.flag] = true;
      lines.push('Snorlax ambled off the trail.');
    }
    const site = LEGENDARIES[b.opponentId];
    if (site) {
      state.flags[site.flag] = true;
      lines.push(`${site.species} departed. This encounter is complete.`);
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
    lines.push(`${hero.species} fainted.`);
  }
  if (enemyDown) {
    clearForm(hero);
    clearForm(b.enemy);
    note(lines, { kind: 'faint', side: 'foe' });
    lines.push(`${b.enemy.species} fainted.`);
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
    lines.push(`Go, ${state.party[next].species}!`);
  }
  if (enemyDown) {
    b.enemy = b.remaining.shift();
    b.enemyStages = freshStages();
    b.participants = [b.active];
    record(state.dex, b.enemy.species);
    note(lines, { kind: 'send', side: 'foe' });
    lines.push(`${b.trainer} sent out ${b.enemy.species} (Lv. ${b.enemy.level}).`);
  }
  return 'turn';
}
function residual(state, b, lines, expShare) {
  for (const mon of [state.party[b.active], b.enemy]) {
    if (mon.hp && mon.status === 'poison') {
      const lost = Math.min(mon.hp, Math.max(1, Math.floor(mon.maxHp / 12)));
      mon.hp -= lost;
      note(lines, { kind: 'hurt', side: mon === b.enemy ? 'foe' : 'own', cause: 'poison' });
      lines.push(`Poison cost ${mon.species} ${lost} HP.`);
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
  if (!b) return message('There is no battle in progress.');
  if (!command || typeof command !== 'object') return message('Choose a battle action.');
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
    if (b.trainer) return message('A Trainer challenge cannot be fled.');
    clearForm(hero);
    state.battle = null;
    const sleeper = sleeperAt(b.opponentId);
    if (sleeper) state.flags[sleeper.flag] = true;
    return outcome(b, [sleeper ? 'You got away. Snorlax wandered off the road.' : 'You and your partner got away safely.'], 'fled');
  }
  if (command.type === 'ball') {
    if (b.trainer) return message('That Pokémon already has a Trainer. No ball was used.');
    if (!state.flags.dex)
      return message('Deliver the Viridian Mart parcel to Oak for your Pokédex and Poké Balls.');
    if (state.bag.balls < 1) return message('No Poké Balls left. Buy more at a Poké Mart.');
    state.bag.balls--;
    b.turn++;
    if (b.opponentId === ghostId) {
      lines.push('The ball passes through Marowak’s spirit.');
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
        `Caught ${b.enemy.species}! ${where === 'box' ? 'Your party is full; your new partner went to storage.' : 'Your new partner joined the party.'}`,
      );
      return outcome(b, lines, 'caught');
    }
    const short = (roll - chance) / Math.max(1e-9, 1 - chance);
    note(lines, {
      kind: 'ball',
      caught: false,
      shakes: short < 0.2 ? 3 : short < 0.5 ? 2 : short < 0.8 ? 1 : 0,
    });
    lines.push(
      `${b.enemy.species} broke free! Lower its HP or inflict a status to improve your odds.`,
    );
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
    if (!mon) return message('Choose a party member to switch to.');
    if (!mon.hp) return message(`${mon.species} has fainted.`);
    if (index === b.active) return message(`${mon.species} is already in battle.`);
    clearForm(hero);
    b.turn++;
    b.active = index;
    b.playerStages = freshStages();
    if (!b.participants.includes(index)) b.participants.push(index);
    note(lines, { kind: 'switch', side: 'own' });
    lines.push(`Come back, ${hero.species}! Go, ${mon.species}!`);
    return enemyTurn();
  }
  if (command.type !== 'move') return message('Choose Fight, Switch, Potion, Ball or Run.');
  const index = command.index === undefined ? 0 : command.index;
  if (!Number.isInteger(index) || !hero.moves[index])
    return message('Choose a move your partner knows.');
  const slot = hero.moves[index].pp > 0 ? hero.moves[index] : null;
  if (!slot && hero.moves.some(available))
    return message('That move has no PP left. Choose another move.');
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
