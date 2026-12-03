/** Public entry point: all state is plain, JSON-saveable data. Actions mutate it and return {text, ...}.
 * dex.seen / dex.caught: unique arrays of species names, including gifts/evolutions. flags.dex unlocks the journal.
 * battle.active is a party index, enemy is a monster, remaining is the opposing bench, total/defeated count that team.
 * battleAction returns {text, ok:true, events, outcome?}; terminal outcomes: 'won', 'caught', 'fled', 'blackout', or 'lost' (new-start lab duel only).
 * encounter(state, biome, rng?, visibleSpecies?) uses an ordinary visible species at the habitat’s level; legendary actors always use their gated site rules.
 * BADGES lists badge names in order; STORY_FLAGS maps exact save keys to defaults; objectiveTarget(state) returns a map interaction ID or null.
 * Monster types are lowercase, xp is progress toward xpNext, status is null, 'sleep', 'paralysis', or 'poison'.
 * Badges include the suffix ' Badge'. flags.leagueStep counts League victories; flags.champion marks the ending.
 */
import {
  BADGES,
  GYMS,
  LEAGUE,
  LEGENDARIES,
  SHOP,
  speciesNames,
  TRAINERS,
  gymPlace,
  isChallenger,
  trainerFor,
} from './content.js';
import { POTION_HEAL, SPAWN, createMonster, joinParty, message, rest } from './state.js';
import { startLegendary, startTrainer } from './battle.js';
import { rocketId, sleeperAt, sleepers } from './lavender-sites.js';
import { palletGoal, palletPending } from '../story/pallet.js';
import {
  badgeName,
  displayName,
  itemName,
  personName,
  placeName,
  speciesName,
} from '../locales/names/index.js';
import { copy } from '../locales/story/index.js';
export {
  BADGES,
  BIOMES,
  ROAD_HABITATS,
  biomePools,
  habitatFamilies,
  habitatFamily,
  habitatLook,
  GYMS,
  LEAGUE,
  LEGENDARIES,
  MOVES,
  SHOP,
  SPECIES,
  speciesNames,
  TRAINERS,
  registerTrainer,
  isChallenger,
  trainerFor,
} from './content.js';
export {
  VERSION,
  SPAWN,
  PARTY_LIMIT,
  POTION_HEAL,
  STORY_FLAGS,
  createGame,
  createMonster,
  createMonster as makeMonster,
  joinParty,
  deposit,
  swapBox,
  swapBox as swapStorage,
  pendingMove,
  settleMove,
  switchLead,
  typeEffectiveness,
  usePotion,
  xpForNext,
} from './state.js';
export { battleAction, catchChance, encounter, estimateDamage, fieldLevel, xpFor } from './battle.js';
export { BENCH_SHARE, vouchFactor, vouchedLevel } from './battle.js';
export { wildPreview } from './battle.js';
export {
  EV_MAX,
  IV_MAX,
  IV_STATS,
  VALUE_STATS,
  baseStats,
  individualValues,
  statValue,
  statsFor,
  wildIvs,
} from './values.js';
export { AURA_TIERS, auraAgainst, auraTier, foeAura, partyTop } from './aura.js';
export { deserialize, serialize } from './save.js';
export { boardPartner, collectPartner, walkDayCare } from './daycare.js';

const gifts = {
  'gift-bulbasaur': {
    species: 'Bulbasaur',
    flag: 'giftBulbasaur',
    badges: 1,
    level: 11,
    line: copy('game.giftBulbasaurLine'),
  },
  'gift-charmander': {
    species: 'Charmander',
    flag: 'giftCharmander',
    badges: 1,
    level: 12,
    line: copy('game.giftCharmanderLine'),
  },
  'gift-squirtle': {
    species: 'Squirtle',
    flag: 'giftSquirtle',
    badges: 3,
    level: 16,
    line: copy('game.giftSquirtleLine'),
  },
};
export const INTERACTION_IDS = [
  'oak',
  'blue',
  'blue-route22',
  'mom',
  'mart',
  'center',
  'museum',
  'guide',
  'pc',
  'day-care',
  ...Object.keys(gifts),
  'jessie',
  ...sleepers.map((s) => s.id),
  ...Object.keys(LEGENDARIES),
  'trainer-bugcatcher',
  'trainer-hiker',
  'trainer-swimmer',
  ...GYMS.map((g) => g.id),
  'league',
];
const nextGym = (state) => GYMS.find((g) => !state.badges.includes(g.badge));
/** Canonical service/NPC ID for the next story marker. The opening 'mart' is in Viridian. */
export function objectiveTarget(state) {
  if (palletPending(state.flags)) return palletGoal[state.flags.pallet][0];
  if (!state.flags.dex) return state.flags.parcel ? 'oak' : 'mart';
  return nextGym(state)?.id ?? (state.flags.champion ? null : 'league');
}
export function objective(state) {
  if (palletPending(state.flags)) return palletGoal[state.flags.pallet][1];
  const target = objectiveTarget(state);
  if (target === 'mart')
    return copy('game.objectiveMart');
  if (target === 'oak')
    return copy('game.objectiveOak');
  const gym = GYMS.find((gym) => gym.id === target);
  if (gym)
    return copy('game.objectiveGym', {
      leader: personName(gym.name),
      gym: placeName(gymPlace(gym)),
      badge: badgeName(gym.badge),
      hint: gym.hint,
    });
  if (target === null) {
    const total = speciesNames.length;
    return state.dex.caught.length >= total
      ? copy('game.objectiveDexComplete', { total })
      : state.flags.mew
        ? copy('game.objectiveChampion', { caught: state.dex.caught.length, total })
        : copy('game.objectiveChampionMew', { caught: state.dex.caught.length, total });
  }
  const next = LEAGUE[state.flags.leagueStep] ?? LEAGUE[0];
  return copy('game.objectiveLeague', { next: personName(next.name) });
}
function gift(state, id) {
  const g = gifts[id];
  if (state.flags[g.flag])
    return message(copy('game.giftAlready', { species: speciesName(g.species) }));
  const friendly =
    g.species === 'Bulbasaur' && state.party.some((m) => m.species === 'Pikachu' && m.level >= 7);
  if (!state.flags.dex || (!friendly && state.badges.length < g.badges))
    return message(
      g.species === 'Bulbasaur'
        ? copy('game.giftWaitFriend', { preface: g.line, badge: badgeName(BADGES[g.badges - 1]) })
        : copy('game.giftWait', { preface: g.line, badge: badgeName(BADGES[g.badges - 1]) }),
    );
  const mon = createMonster(
    g.species,
    Math.max(g.level, Math.min(24, 4 + state.badges.length * 3)),
  );
  const where = joinParty(state, mon);
  state.flags[g.flag] = true;
  return message(
    where === 'party'
      ? copy('game.giftJoined', { preface: g.line, species: speciesName(g.species), level: mon.level })
      : copy('game.giftStored', { preface: g.line, species: speciesName(g.species), level: mon.level }),
    { ok: true, gift: g.species },
  );
}
export function buy(state, item, quantity = 1) {
  if (state.battle) return message(copy('game.buyInBattle'));
  if (!state.flags.dex)
    return message(copy('game.buyNeedsDex'));
  const key = {
    ball: 'balls',
    balls: 'balls',
    sloppyball: 'balls',
    sloppyballs: 'balls',
    potion: 'potions',
    potions: 'potions',
  }[
    typeof item === 'string'
      ? item
          .normalize('NFD')
          .replace(/[\u0300-\u036f\s-]/g, '')
          .toLowerCase()
      : ''
  ];
  if (key !== 'balls' && key !== 'potions')
    return message(copy('game.buyUnknown'));
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
    return message(copy('game.buyQuantity'));
  const stock = SHOP[key],
    cost = stock.price * quantity;
  if (state.money < cost)
    return message(copy('game.buyShort', { cost }));
  state.money -= cost;
  state.bag[key] += quantity;
  return message(copy('game.bought', { count: quantity, item: itemName(key), cost }), {
    ok: true,
    item: key,
    quantity,
  });
}
export function interact(state, id) {
  if (state.battle) return message(copy('game.interactInBattle'));
  if (typeof id !== 'string') return message(copy('game.nothingHere'));
  if (id === 'pallet-duel' && state.flags.pallet === 'duel') return startTrainer(state, 'blue');
  if (palletPending(state.flags)) return message(objective(state));
  if (state.flags.pallet && id === 'blue') return message(copy('game.blueLeftLab'));
  if (state.flags.pallet && id === 'blue-route22' && (state.flags.route22Lost || state.badges.length))
    return message(copy('game.blueMovedOn'));
  if (id === 'mom') {
    rest(state);
    state.lastCenter = { ...SPAWN };
    return message(
      copy('game.momRest'),
      { healed: true },
    );
  }
  if (id === 'center' || id.startsWith('center-')) {
    rest(state);
    state.lastCenter = { x: state.player.x, z: state.player.z };
    return message(
      copy('game.centerRest'),
      { healed: true },
    );
  }
  if (id === 'mart' || id.startsWith('mart-')) {
    if (!state.flags.dex && !state.flags.parcel) {
      state.flags.parcel = true;
      return message(
        copy('game.parcelHanded'),
        { quest: 'parcel' },
      );
    }
    if (!state.flags.dex)
      return message(copy('game.parcelCarried'));
    return message(
      copy('game.martMenu', {
        ballPrice: SHOP.balls.price,
        potionPrice: SHOP.potions.price,
        heal: POTION_HEAL,
      }),
      { shop: true },
    );
  }
  if (id === 'oak') {
    // Mew was event-only in Yellow. Returning to the lab as Champion gives it a self-contained encounter here.
    if (state.flags.champion && !state.flags.mew && !state.dex.caught.includes('Mew'))
      return startLegendary(state, LEGENDARIES['legendary-mew']);
    // Mt. Moon sends the unchosen fossil to the museum. A Champion who revived their own can collect its counterpart.
    if (state.flags.champion && !state.flags.museumFossil) {
      const shells = ['Omanyte', 'Kabuto'],
        missing = shells.filter((n) => !state.dex.caught.includes(n));
      if (missing.length === 1) {
        const name = missing[0],
          destination = joinParty(state, createMonster(name, 25));
        state.flags.museumFossil = true;
        return message(
          destination === 'box'
            ? copy('game.fossilToStorage', { species: speciesName(name) })
            : copy('game.fossilJoined', { species: speciesName(name) }),
          { ok: true, gift: name, destination },
        );
      }
    }
    if (state.flags.parcel && !state.flags.dex) {
      state.flags.parcel = false;
      state.flags.dex = true;
      state.bag.balls += 8;
      return message(
        copy('game.dexReceived'),
        { quest: 'dex', ok: true },
      );
    }
    return message(
      state.flags.dex
        ? copy('game.oakChecksDex', {
            seen: state.dex.seen.length,
            caught: state.dex.caught.length,
            objective: objective(state),
          })
        : state.flags.pallet ? copy('game.oakRoute1')
        : copy('game.oakParcelErrand'),
    );
  }
  if (id === 'museum')
    return message(
      copy('game.museum'),
    );
  if (id === 'guide') return message(objective(state));
  if (id === 'day-care')
    return message(copy('game.dayCareWelcome'), { dayCare: true });
  if (id === 'pc')
    return message(copy('game.storageLink', { stored: state.box.length }), { storage: true });
  if (Object.hasOwn(gifts, id)) return gift(state, id);
  if (Object.hasOwn(LEGENDARIES, id)) return startLegendary(state, LEGENDARIES[id]);
  const sleeper = sleeperAt(id);
  if (sleeper) {
    if (state.flags[sleeper.flag]) return message(copy('game.snorlaxGone'));
    return message(state.flags.flute
      ? copy('game.snorlaxFlute')
      : copy('game.snorlaxAsleep'));
  }
  if (id === rocketId && !state.flags.towerSpirit)
    return message(copy('game.towerGhost'));
  const gym = GYMS.find((g) => g.id === id);
  if (gym) {
    if (!state.flags.dex)
      return message(copy('game.gymNeedsDex', { objective: objective(state) }));
    if (state.badges.includes(gym.badge))
      return message(
        copy('game.gymBeaten', {
          leader: personName(gym.name),
          badge: badgeName(gym.badge),
          objective: objective(state),
        }),
      );
    const next = nextGym(state);
    if (next.id !== gym.id)
      return message(
        copy('game.gymTooEarly', {
          leader: personName(gym.name),
          next: personName(next.name),
          gym: placeName(gymPlace(next)),
        }),
      );
    return startTrainer(state, gym.id);
  }
  if (id === 'league') {
    const missing = nextGym(state);
    if (missing)
      return message(
        copy('game.leagueNeedsBadges', {
          badge: badgeName(missing.badge),
          leader: personName(missing.name),
          city: placeName(missing.city),
        }),
      );
    if (state.flags.champion)
      return message(
        copy('game.leagueChampion'),
      );
    return startTrainer(state, LEAGUE[state.flags.leagueStep].id);
  }
  if (Object.hasOwn(TRAINERS, id) && TRAINERS[id].flag) {
    const t = TRAINERS[id];
    if (state.flags[t.flag])
      return message(
        id === 'jessie'
          ? copy('game.rocketsGone')
          : copy('game.trainerDone', { trainer: personName(t.name) }),
      );
    if (id !== 'blue' && !state.flags.dex)
      return message(copy('game.trainerNeedsDex', { objective: objective(state) }));
    return startTrainer(state, id);
  }
  if (isChallenger(id)) {
    const t = trainerFor(id);
    if (state.beaten.includes(id))
      return message(copy('game.challengerDone', { trainer: displayName(t.name) }), { beaten: true });
    if (!state.flags.dex)
      return message(copy('game.challengerNeedsDex', { objective: objective(state) }));
    return startTrainer(state, id);
  }
  return message(copy('game.quietRoad'));
}
