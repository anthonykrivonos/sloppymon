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
  isChallenger,
  trainerFor,
} from './content.js';
import { POTION_HEAL, SPAWN, createMonster, joinParty, message, rest } from './state.js';
import { startLegendary, startTrainer } from './battle.js';
import { rocketId, sleeperAt, sleepers } from './lavender-sites.js';
import { palletGoal, palletPending } from '../story/pallet.js';
export {
  BADGES,
  BIOMES,
  biomePools,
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
  switchLead,
  typeEffectiveness,
  usePotion,
  xpForNext,
} from './state.js';
export { battleAction, catchChance, encounter, estimateDamage } from './battle.js';
export { deserialize, serialize } from './save.js';
export { boardPartner, collectPartner, walkDayCare } from './daycare.js';

const gifts = {
  'gift-bulbasaur': {
    species: 'Bulbasaur',
    flag: 'giftBulbasaur',
    badges: 1,
    level: 11,
    line: 'The windowsill garden is getting small for this curious Bulbasaur.',
  },
  'gift-charmander': {
    species: 'Charmander',
    flag: 'giftCharmander',
    badges: 1,
    level: 12,
    line: 'This Charmander keeps watching the road. It wants a traveling partner.',
  },
  'gift-squirtle': {
    species: 'Squirtle',
    flag: 'giftSquirtle',
    badges: 3,
    level: 16,
    line: 'Our dock patrol has a new recruit who would rather explore with you.',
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
    return 'Walk north on Route 1 to the Viridian Poké Mart. A parcel is waiting for Professor Oak.';
  if (target === 'oak')
    return 'Return the parcel to Professor Oak in Pallet Town for your Pokédex and Poké Balls.';
  const gym = GYMS.find((gym) => gym.id === target);
  if (gym) return `Challenge ${gym.name} at ${gym.city} Gym for the ${gym.badge}. ${gym.hint}`;
  if (target === null) {
    const total = speciesNames.length;
    return state.dex.caught.length >= total
      ? `Kanto Champion and field researcher! Your Pokédex holds all ${total} species.`
      : `Kanto Champion! Your Pokédex holds ${state.dex.caught.length} of ${total} species. ${state.flags.mew ? 'Explore new habitats and train partners to evolve.' : 'Professor Oak saw a curious visitor in his lab. Return to Pallet Town.'}`;
  }
  const next = LEAGUE[state.flags.leagueStep] ?? LEAGUE[0];
  return `Travel to Indigo Plateau and speak to the League attendant. Your next challenge is ${next.name}.`;
}
function gift(state, id) {
  const g = gifts[id];
  if (state.flags[g.flag])
    return message(`${g.species} already chose you. Look after each other on the road!`);
  const friendly =
    g.species === 'Bulbasaur' && state.party.some((m) => m.species === 'Pikachu' && m.level >= 7);
  if (!state.flags.dex || (!friendly && state.badges.length < g.badges))
    return message(
      `${g.line} Come back with ${BADGES[g.badges - 1]}${g.species === 'Bulbasaur' ? ' or a Lv. 7 Pikachu' : ''} and a Pokédex.`,
    );
  const mon = createMonster(
    g.species,
    Math.max(g.level, Math.min(24, 4 + state.badges.length * 3)),
  );
  const where = joinParty(state, mon);
  state.flags[g.flag] = true;
  return message(
    `${g.line} ${g.species} (Lv. ${mon.level}) ${where === 'party' ? 'joined your party' : 'was sent to your storage box'}!`,
    { ok: true, gift: g.species },
  );
}
export function buy(state, item, quantity = 1) {
  if (state.battle) return message('Finish the battle before shopping.');
  if (!state.flags.dex)
    return message('Deliver the parcel to Professor Oak first. He has your starting supplies.');
  const key = {
    ball: 'balls',
    balls: 'balls',
    pokeball: 'balls',
    pokeballs: 'balls',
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
    return message('The mart stocks Poké Balls and Potions.');
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
    return message('Choose a quantity from 1 to 99.');
  const stock = SHOP[key],
    cost = stock.price * quantity;
  if (state.money < cost)
    return message(
      `You need ₽${cost} for that purchase. Defeat wild Pokémon or Trainers to earn money.`,
    );
  state.money -= cost;
  state.bag[key] += quantity;
  return message(`Bought ${quantity} ${stock.name}${quantity === 1 ? '' : 's'} for ₽${cost}.`, {
    ok: true,
    item: key,
    quantity,
  });
}
export function interact(state, id) {
  if (state.battle) return message('Finish the current battle first.');
  if (typeof id !== 'string') return message('There is nothing to interact with here.');
  if (id === 'pallet-duel' && state.flags.pallet === 'duel') return startTrainer(state, 'blue');
  if (palletPending(state.flags)) return message(objective(state));
  if (state.flags.pallet && id === 'blue') return message('Blue has already left the laboratory.');
  if (state.flags.pallet && id === 'blue-route22' && (state.flags.route22Lost || state.badges.length))
    return message('Blue has moved on from this training spot.');
  if (id === 'mom') {
    rest(state);
    state.lastCenter = { ...SPAWN };
    return message(
      'Mom set a place for you and Pikachu. Your party’s HP, status and move PP are restored. Home is your new rest point.',
      { healed: true },
    );
  }
  if (id === 'center' || id.startsWith('center-')) {
    rest(state);
    state.lastCenter = { x: state.player.x, z: state.player.z };
    return message(
      'The Pokémon Center restored your party’s HP and move PP and cleared all status conditions. You will return here if you black out.',
      { healed: true },
    );
  }
  if (id === 'mart' || id.startsWith('mart-')) {
    if (!state.flags.dex && !state.flags.parcel) {
      state.flags.parcel = true;
      return message(
        'The clerk hands you a parcel marked OAK, PALLET TOWN. Take it south on Route 1 to the professor’s lab.',
        { quest: 'parcel' },
      );
    }
    if (!state.flags.dex)
      return message('Oak’s parcel is in your bag. His lab is in Pallet Town, south of Route 1.');
    return message(
      `Poké Mart • Poké Ball ₽${SHOP.balls.price} • Potion ₽${SHOP.potions.price} (restores ${POTION_HEAL} HP).`,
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
          `Pewter Museum restored the other Mt. Moon fossil. Oak entrusted ${name} (Lv. 25) to you${destination === 'box' ? '; it went to storage' : ' and it joined your party'}.`,
          { ok: true, gift: name, destination },
        );
      }
    }
    if (state.flags.parcel && !state.flags.dex) {
      state.flags.parcel = false;
      state.flags.dex = true;
      state.bag.balls += 8;
      return message(
        'Oak unpacked your parcel: fresh field journals! You received a Pokédex and 8 Poké Balls. Weaken wild Pokémon to catch them. Scout Route 2 for a Mankey before Pewter Gym.',
        { quest: 'dex', ok: true },
      );
    }
    return message(
      state.flags.dex
        ? `Oak checks your Pokédex: ${state.dex.seen.length} seen, ${state.dex.caught.length} caught. ${objective(state)}`
        : state.flags.pallet ? 'Route 1 is just north of the laboratory. Pikachu can go with you now.'
        : 'Oak: Pikachu has been waiting at the door all morning. Walk together to the Viridian Poké Mart, north of town, and collect my parcel.',
    );
  }
  if (id === 'museum')
    return message(
      'Pewter Museum • The stone cross-section shows why sparks disappear into Ground Pokémon. A Route 2 Mankey’s Low Kick, or a Grass move, works on Brock’s team.',
    );
  if (id === 'guide') return message(objective(state));
  if (id === 'day-care')
    return message('Welcome to the Route 5 Pokémon Day Care.', { dayCare: true });
  if (id === 'pc')
    return message(
      `Storage link connected. ${state.box.length} Pokémon in storage. Switch partners from the party menu.`,
      { storage: true },
    );
  if (Object.hasOwn(gifts, id)) return gift(state, id);
  if (Object.hasOwn(LEGENDARIES, id)) return startLegendary(state, LEGENDARIES[id]);
  const sleeper = sleeperAt(id);
  if (sleeper) {
    if (state.flags[sleeper.flag]) return message('Snorlax has left this spot.');
    return message(state.flags.flute
      ? 'Snorlax is asleep. Use the Poké Flute from your Bag here.'
      : 'Snorlax is fast asleep. It doesn’t stir.');
  }
  if (id === rocketId && !state.flags.towerSpirit)
    return message('A ghost still bars the last stair in Pokémon Tower.');
  const gym = GYMS.find((g) => g.id === id);
  if (gym) {
    if (!state.flags.dex)
      return message(`Register your Pokédex with Oak first. ${objective(state)}`);
    if (state.badges.includes(gym.badge))
      return message(`${gym.name} recognizes your ${gym.badge}. ${objective(state)}`);
    const next = nextGym(state);
    if (next.id !== gym.id)
      return message(
        `${gym.name} is waiting for your earlier badges. Start with ${next.name} at ${next.city} Gym.`,
      );
    return startTrainer(state, gym.id);
  }
  if (id === 'league') {
    const missing = nextGym(state);
    if (missing)
      return message(
        `The League requires all eight badges. You still need the ${missing.badge} from ${missing.name} in ${missing.city}.`,
      );
    if (state.flags.champion)
      return message(
        'The Hall of Fame already carries your team’s names. The rest of Kanto is yours to explore.',
      );
    return startTrainer(state, LEAGUE[state.flags.leagueStep].id);
  }
  if (Object.hasOwn(TRAINERS, id) && TRAINERS[id].flag) {
    const t = TRAINERS[id];
    if (state.flags[t.flag])
      return message(
        id === 'jessie'
          ? 'The Rockets have already left this spot.'
          : `${t.name} tips their cap. Your match is already in the journal.`,
      );
    if (id !== 'blue' && !state.flags.dex)
      return message(`Bring a Pokédex before this challenge. ${objective(state)}`);
    return startTrainer(state, id);
  }
  if (isChallenger(id)) {
    const t = trainerFor(id);
    if (state.beaten.includes(id))
      return message(`${t.name} nods. That match is already yours.`, { beaten: true });
    if (!state.flags.dex)
      return message(`Bring a Pokédex before this challenge. ${objective(state)}`);
    return startTrainer(state, id);
  }
  return message('The road is quiet here. Check your journal for the next stop.');
}
