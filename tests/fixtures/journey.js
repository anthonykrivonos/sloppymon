// A journey from a new save to the Hall of Fame as a player walks it, for the campaign
// simulation (tests/core-campaign.test.js, tools/balance-report.js). It is a simulation of
// the rules, not a recording of a walk: but WHO is fought comes from the real map. The pilot
// walks the bed of each road on its way, and every trainer whose lane covers that bed sees
// them and is fought (src/trainer-sight.js against the real scenery), as happened to the
// browser playthrough of 3 December. Every trainer of a gym is fought before its leader.
//
// The pilot uses only what a player has: the game's own commands (fight, switch, catch, heal,
// shop), the damage estimate the move list shows, and the acts of the field that open a
// story fight (reading the poster, picking up the key, playing the flute). It never edits
// HP, levels, items, teams or results.
import {
  BADGES,
  GYMS,
  LEAGUE,
  battleAction,
  buy,
  createGame,
  createMonster,
  deserialize,
  encounter,
  estimateDamage,
  interact,
  pendingMove,
  serialize,
  settleMove,
  switchLead,
  typeEffectiveness,
  trainerFor,
  usePotion,
} from '../../src/core/game.js';
import { startBattle } from '../../src/core/battle.js';
import { MOVES, attackWorth, learnMove } from '../../src/core/moves.js';
import { ghostId, sleeperLevel, sleeperSpecies, sleepers } from '../../src/core/lavender-sites.js';
import { people, routes } from '../../src/atlas.js';
import { approaches, headingsOf, sees, sightOf } from '../../src/trainer-sight.js';
import { fieldStage, roomStages } from './sight-world.js';

/** Half the width of the bed of a road that a walker keeps to, in metres. */
export const BED = 1.6;

let roads = null;
/**
 * Who sees a player walking each road: route name to the ids of the trainers whose lane (in
 * any way they ever face) covers the bed of that road, in the order the road meets them from
 * its first point. Worked out once from the real scenery.
 */
export function roadside() {
  if (roads) return roads;
  const { env } = fieldStage(),
    watchers = people.filter(approaches).map((p) => ({ p, cfg: sightOf(p, false), headings: headingsOf(p) }));
  roads = {};
  for (const r of routes) {
    const met = new Map();
    let along = 0;
    for (let j = 1; j < r.points.length; j++) {
      const a = r.points[j - 1],
        b = r.points[j],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / l,
        uz = (b[1] - a[1]) / l;
      for (let t = 0; t <= l; t += 0.15)
        for (const off of [0, -BED / 2, BED / 2, -BED, BED]) {
          const q = { x: a[0] + ux * t - uz * off, z: a[1] + uz * t + ux * off };
          for (const w of watchers) {
            if (met.has(w.p.id) || Math.hypot(q.x - w.p.x, q.z - w.p.z) > w.cfg.range + 1) continue;
            if (w.headings.some((h) => sees(w.p, h, q, w.cfg, env))) met.set(w.p.id, along + t);
          }
        }
      along += l;
    }
    roads[r.name] = [...met].sort((x, y) => x[1] - y[1]).map(([id]) => id);
  }
  return roads;
}
let halls = null;
/** The trainers who come over in each building, by its id (a gym's own trainers, the dojo's). */
export function indoors() {
  if (halls) return halls;
  halls = {};
  for (const s of roomStages()) (halls[s.b.id] ??= []).push(...s.trainers.map((t) => t.id));
  return halls;
}

const teamOf = (id) => trainerFor(id)?.team ?? null;
/** The habitat of the wild SloppyMon beside a road, by the road's name. */
export function habitatOf(route) {
  const r = routes.find((x) => x.name === route);
  if (!r) throw new Error(`No road called ${route}`);
  return r.habitat || r.biome;
}

// ---------------------------------------------------------------- the pilot
// A move that is out of PP or disabled cannot be chosen: the move list shows it greyed out.
function bestMove(mon, foe, disabled = null) {
  const scores = mon.moves.map((move) =>
    move.pp && move.name !== disabled ? (estimateDamage(mon, foe, move) * move.accuracy) / 100 : -1,
  );
  const damage = Math.max(...scores);
  return { index: scores.indexOf(damage), damage: Math.max(0, damage) };
}
function matchup(mon, foe, disabled = null) {
  if (!mon.hp) return { score: -Infinity };
  const { index, damage } = bestMove(mon, foe, disabled),
    incoming = bestMove(foe, mon).damage;
  const ko =
    damage >= foe.hp && (mon.speed >= foe.speed || mon.moves[index]?.name === 'Quick Attack');
  return {
    index,
    incoming,
    ko,
    score: ko ? 200 + mon.hp / mon.maxHp : (damage / foe.hp) * (mon.hp / Math.max(1, incoming)),
  };
}
// A move that puts the opponent to sleep or paralyses it, if the partner has one it can use
// now: worth a turn against an opponent that is quicker and will last more than a blow.
function stopper(mon, foe, me, disabled) {
  if (foe.status || me.ko || mon.hp <= me.incoming) return -1;
  if (foe.speed <= mon.speed && me.incoming * 3 < mon.hp) return -1;
  return mon.moves.findIndex((slot) => {
    const move = MOVES[slot.name];
    if (!slot.pp || slot.name === disabled || move.family !== 'status') return false;
    if (move.status !== 'sleep' && move.status !== 'paralysis') return false;
    return !(move.typed && typeEffectiveness(move.type, foe) === 0);
  });
}
/** What a move is worth keeping for: an attack by what it deals, a move that stops an opponent
 * for what that is worth to a sensible player, anything else for little. */
function keepWorth(id, types) {
  const move = MOVES[id],
    worth = attackWorth(id, types);
  if (worth) return move.explode ? worth * 0.5 : worth;
  if (move.family === 'status' && (move.status === 'sleep' || move.status === 'paralysis'))
    return (60 * move.accuracy) / 100;
  if (move.family === 'heal') return 40;
  return 5;
}
/**
 * Answers every "forget which move?" that is waiting, as a player does after a fight. A
 * sensible player gives up whichever of the five is worth least (which may be the new one);
 * a careless one takes the new move over whichever the automatic rule would drop.
 */
export function settleMoves(s, careless = false) {
  for (let asked = pendingMove(s), n = 0; asked && n < 64; asked = pendingMove(s), n++) {
    const { index, mon, move } = asked;
    if (careless) {
      // Whatever the rule for wild ones would have dropped (src/core/moves.js): no thought.
      const known = mon.moves.map((slot) => slot.name),
        after = learnMove(known, move, mon.types);
      settleMove(s, index, known.findIndex((id) => !after.includes(id)));
      continue;
    }
    const worth = mon.moves.map((slot) => keepWorth(slot.name, mon.types)),
      least = worth.indexOf(Math.min(...worth));
    settleMove(s, index, keepWorth(move, mon.types) > worth[least] ? least : null);
  }
}
/** Puts the partner with the best prospects against `foe` in front. */
export function leadFor(s, foe) {
  const scores = s.party.map((mon) => matchup(mon, foe).score);
  switchLead(s, scores.indexOf(Math.max(...scores)));
}
/** Sensible play: the best move, a switch when another partner is clearly better, a Potion in need. */
export function fight(s, rng) {
  let result;
  for (let turn = 0; s.battle && turn < 140; turn++) {
    const { active, enemy } = s.battle,
      // Only the one in the fight can have a move disabled.
      ratings = s.party.map((m, i) => matchup(m, enemy, i === active ? s.battle.playerVol.disabled : null)),
      me = ratings[active],
      mon = s.party[active];
    const scores = ratings.map((r, i) =>
      i !== active && s.party[i].hp <= r.incoming ? -Infinity : r.score,
    );
    const best = scores.indexOf(Math.max(...scores)),
      stop = stopper(mon, enemy, me, s.battle.playerVol.disabled);
    if (best !== active && !me.ko && scores[best] > me.score * 1.55 + 0.15) {
      result = battleAction(s, { type: 'switch', index: best }, rng);
    } else if (stop >= 0) {
      result = battleAction(s, { type: 'move', index: stop }, rng);
    } else if (
      !me.ko &&
      s.bag.potions &&
      mon.hp <= me.incoming &&
      me.incoming < 22 &&
      mon.maxHp - mon.hp > me.incoming + 2
    ) {
      result = battleAction(s, { type: 'potion' }, rng);
    } else result = battleAction(s, { type: 'move', index: me.index }, rng);
  }
  if (s.battle) throw new Error('a fight must always finish or allow a legal option');
  return result?.outcome;
}
/** Careless play: whoever is in front, its most powerful move whatever the opponent, no
 * switch that is not forced, no Potion. */
export function fightCarelessly(s, rng) {
  let result;
  for (let turn = 0; s.battle && turn < 200; turn++) {
    const mon = s.party[s.battle.active],
      disabled = s.battle.playerVol.disabled,
      // Even a careless player stops choosing a move after "It had no effect".
      usable = mon.moves.map((m, i) => [
        m.pp && m.name !== disabled ? (typeEffectiveness(m.type, s.battle.enemy) ? m.power || 0 : -0.5) : -1,
        i,
      ]),
      top = usable.sort((a, b) => b[0] - a[0])[0];
    result = battleAction(s, { type: 'move', index: top[1] }, rng);
  }
  if (s.battle) throw new Error('a fight must always finish or allow a legal option');
  return result?.outcome;
}

// ---------------------------------------------------------------- the way
const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
/**
 * The choices a journey makes where the open world leaves one, drawn from the seed: each is a
 * way real players go. `avoid` is the player who keeps out of every lane and walks past the
 * gyms' own trainers: only the story's fights and the leaders.
 */
export function plan(rng, { avoid = false } = {}) {
  return {
    avoid,
    rival22: pick(rng, ['before Brock', 'after Brock', 'before the League']),
    bridge: pick(rng, ['before Misty', 'after Misty']),
    route11: rng() < 0.5,
    // To Celadon by the story's way round (the tunnel and Lavender) or straight through Saffron.
    celadon: pick(rng, ['tunnel', 'saffron']),
    // To Fuchsia past the sleeper of Route 12 or the one of Route 16.
    fuchsia: pick(rng, ['east', 'west']),
    safari: rng() < 0.5,
    channelers: 1 + Math.floor(rng() * 4),
    dojo: rng() < 0.5,
    plant: rng() < 0.3,
    // To Cinnabar over Routes 19 and 20 or down Route 21.
    cinnabar: pick(rng, ['fuchsia', 'pallet']),
  };
}
const TOWER = ['tower:carly', 'tower:lower-center', 'tower:laurel', 'tower:ward-north'];

/**
 * Plays one journey. `seed` gives the rolls and the choices of the way; `careless` plays
 * every fight without thought. Returns what happened:
 *   gyms: for each leader { id, ace, top, party: [[species, level]…], tries }
 *   champion: the same, on the way in to the Champion
 *   fights, losses (lost fights of any kind), retries (gyms and the League only), practice
 *   (wild fights fought only to grow), caught, end.
 */
export function campaign(seed, { careless = false, avoid = false, reload = true } = {}) {
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const way = plan(rng, { avoid }),
    roads = avoid ? {} : roadside(),
    rooms = avoid ? {} : indoors(),
    play = careless ? fightCarelessly : fight;
  let s = createGame();
  const out = { way, gyms: [], fights: 0, losses: 0, retries: 0, practice: 0, lost: [], log: [] };
  const top = () => Math.max(...s.party.map((p) => p.level)),
    team = () => s.party.map((p) => [p.species, p.level]),
    heal = () => interact(s, 'center'),
    shop = (want = 5) => {
      if (s.flags.dex && s.bag.potions < want)
        buy(s, 'potion', Math.max(0, Math.min(want - s.bag.potions, Math.floor(s.money / 80))) || 1);
    },
    // In a town: the Center, and Potions from the Mart.
    town = () => (heal(), shop());
  // On the road between two fights a player mends whoever is badly hurt, while Potions last.
  const patch = () => {
    if (careless) return;
    s.party.forEach((mon, i) => {
      while (mon.hp && mon.hp < mon.maxHp * 0.45 && s.bag.potions) usePotion(s, i);
    });
  };
  function wild(route) {
    encounter(s, habitatOf(route), rng);
    out.fights++;
    const result = play(s, rng);
    settleMoves(s, careless);
    return result;
  }
  function train(biome, n) {
    for (let i = 0; i < n; i++) {
      heal();
      wild(biome);
      out.practice++;
    }
  }
  /** One fight with whoever `start` brings on; true when it was won. */
  function bout(id, start, lead) {
    if (!s.party.some((p) => p.hp > 0)) heal();
    if (lead && !careless) leadFor(s, lead);
    else if (!s.party[0].hp) switchLead(s, s.party.findIndex((p) => p.hp > 0));
    const r = start();
    if (!r?.started) return null;
    if (reload) {
      // A reload on the way into a fight exercises the whole save of a live fight.
      const snapshot = serialize(s);
      s = deserialize(snapshot);
      if (serialize(s) !== snapshot) throw new Error(`${id}: the fight did not read back as written`);
    }
    out.fights++;
    const won = play(s, rng) === 'won';
    settleMoves(s, careless);
    if (!won) {
      out.losses++;
      out.lost.push(id);
    }
    return won;
  }
  /**
   * A trainer of the road or of a room: fought until beaten, as they see the player again.
   * After three losses to somebody of the road the player walks round them (everybody can be
   * walked past) and comes back with the next badge.
   */
  const later = [];
  function meet(id, biome, room = false) {
    for (let attempt = 0; attempt < (room ? 12 : 3); attempt++) {
      const won = bout(id, () => interact(s, id), s.party[0] && firstOf(id));
      if (won === null) return; // beaten already, or not to be fought yet
      if (won) return patch();
      // Lost: the player wakes in the Center, healed. After a second loss they practise.
      if (attempt) train(biome, 2);
    }
    if (room) throw new Error(`Could not beat ${id} with ${describe()}`);
    later.push([id, biome]);
    out.walkedRound = (out.walkedRound || 0) + 1;
  }
  const comeBack = () => later.splice(0).forEach(([id, biome]) => meet(id, biome));
  const firstOf = (id) => {
    const t = teamOf(id);
    return t ? createMonster(...t[0]) : null;
  };
  const describe = () => s.party.map((p) => `${p.species} ${p.level}`).join(', ');
  function walk(route, near = route) {
    for (const id of roads[route] || []) meet(id, near);
  }
  /** A fight of the story, a leader or the League: from a Center, with Potions, until won. */
  function challenge(id, lead, biome, starter = () => interact(s, id)) {
    let tries = 0;
    for (; tries < 40; tries++) {
      town();
      const won = bout(id, starter, lead && createMonster(...lead));
      if (won === null) throw new Error(`${id} would not fight: ${starter()?.text}`);
      if (won) return tries + 1;
      out.retries++;
      train(biome, 2);
    }
    throw new Error(`Could not beat ${id} with ${describe()}`);
  }
  function catchOne(route, species) {
    const biome = habitatOf(route);
    for (let i = 0; i < 24; i++) {
      heal();
      if (s.bag.balls < 1) buy(s, 'ball', 3);
      encounter(s, biome, rng, species);
      while (s.battle && s.bag.balls) {
        const r = battleAction(s, { type: 'ball' }, rng);
        if (r.outcome === 'caught') return true;
      }
      if (s.battle) battleAction(s, { type: 'run' }, rng);
      if (!s.party.some((p) => p.hp > 0)) heal();
    }
    return false;
  }
  function gym(i, biome) {
    const g = GYMS[i];
    town();
    for (const id of rooms[g.id] || []) meet(id, biome, true);
    const before = { id: g.id, ace: Math.max(...g.team.map(([, l]) => l)), top: top(), party: team() };
    before.tries = challenge(g.id, g.team[0], biome);
    out.gyms.push(before);
    if (s.badges.length !== i + 1 || s.badges[i] !== BADGES[i]) throw new Error(`${g.id} gave no badge`);
    comeBack();
  }

  // Oak's laboratory, the parcel, the Sloppydex. Nobody on Route 1 looks before that.
  challenge('blue', ['Eevee', 5], 'Route 1');
  interact(s, 'mom');
  interact(s, 'mart');
  interact(s, 'oak');
  town();
  walk('Route 1', 'Route 1');
  town();
  const rival = () => {
    walk('Route 22', 'Route 22');
    challenge('blue-route22', ['Spearow', 7], 'Route 2');
  };
  if (way.rival22 === 'before Brock' && !avoid) rival();
  walk('Route 2', 'Route 2');
  catchOne('Route 2', 'Mankey');
  walk('Viridian Forest', 'Viridian Forest');
  if (avoid) train('Viridian Forest', 2);
  gym(0, 'Viridian Forest');
  interact(s, 'gift-bulbasaur');
  interact(s, 'gift-charmander');
  if (way.rival22 === 'after Brock' || avoid) rival();

  // Mt. Moon and Cerulean.
  walk('Route 3', 'Route 3');
  walk('Mt. Moon', 'Mt. Moon');
  catchOne('Mt. Moon', 'Geodude');
  challenge('jessie', ['Ekans', 14], 'Mt. Moon');
  walk('Route 4', 'Route 3');
  const bridge = () => {
    town();
    walk('Route 24 · Nugget Bridge', 'Route 24 · Nugget Bridge');
    walk('Route 25 · Cerulean Cape', 'Route 24 · Nugget Bridge');
  };
  if (way.bridge === 'before Misty') bridge();
  if (avoid) train('Route 24 · Nugget Bridge', 1);
  gym(1, 'Route 24 · Nugget Bridge');
  if (way.bridge === 'after Misty') bridge();
  if (!avoid) meet('cerulean-rocket', 'Route 24 · Nugget Bridge');

  // South to the harbour.
  town();
  walk('Route 5', 'Route 5');
  walk('Route 6', 'Route 5');
  town();
  if (!avoid) meet('vermilion-quay-sailor', 'Route 5');
  if (avoid) train('Route 5', 1);
  gym(2, 'Route 5');
  interact(s, 'gift-squirtle');
  if (way.route11) walk('Route 11', 'Route 5');

  // To Celadon.
  town();
  if (way.celadon === 'tunnel') {
    walk('Route 9', 'Route 9');
    walk('Rock Tunnel', 'Rock Tunnel');
    walk('Route 10', 'Route 9');
    town();
    walk('Route 8', 'Route 7');
  }
  walk('Route 7', 'Route 7');
  town();
  if (!avoid) meet('celadon-rocket-east', 'Route 7');
  if (avoid) train('Route 7', 1);
  gym(3, 'Route 7');

  // The hideout under the Game Corner, the tower, the flute, a sleeper, Fuchsia.
  if (!avoid) {
    challenge('corner-poster-rocket', ['Raticate', 20], 'Route 7');
    s.flags.hideoutOpen = true; // the switch behind the poster
    meet('hideout-key-rocket', 'Route 7');
    s.flags.liftKey = true; // the key he drops
    meet('hideout-pair', 'Route 7');
    challenge('hideout-giovanni', ['Onix', 25], 'Route 7');
    if (way.celadon === 'saffron') walk('Route 8', 'Route 7');
    town();
    challenge('blue-tower', ['Fearow', 25], 'Route 7');
    for (const id of TOWER.slice(0, way.channelers)) meet(id, 'Route 7', true);
    challenge(ghostId, ['Marowak', 30], 'Route 7', () => startBattle(s, ghostId, [createMonster('Marowak', 30)]));
    challenge('tower-rockets', ['Meowth', 27], 'Route 7');
  }
  s.flags.flute = true; // Mr. Fuji's thanks
  town();
  const sleeper = sleepers.find((x) => x.id === (way.fuchsia === 'east' ? 'snorlax-route12' : 'snorlax')) || sleepers[0];
  if (way.fuchsia === 'east') walk('Route 12 · Silence Bridge', 'Route 12 · Silence Bridge');
  else walk('Route 16', 'Route 16');
  if (!avoid)
    challenge(sleeper.id, [sleeperSpecies, sleeperLevel], 'Route 12 · Silence Bridge', () =>
      startBattle(s, sleeper.id, [createMonster(sleeperSpecies, sleeperLevel)]),
    );
  if (way.fuchsia === 'east') for (const r of ['Route 13', 'Route 14', 'Route 15']) walk(r, 'Route 12 · Silence Bridge');
  else for (const r of ['Route 17 · Cycling Road', 'Route 18']) walk(r, 'Route 16');
  if (way.safari) walk('Safari Zone', 'Safari Zone');
  if (avoid) train('Safari Zone', 1);
  gym(4, 'Safari Zone');

  // Saffron.
  if (!avoid) {
    town();
    meet('saffron-rocket-silph', 'Safari Zone');
    for (const id of rooms.silph || []) meet(id, 'Safari Zone', true);
    if (way.dojo) for (const id of rooms['fighting-dojo'] || []) meet(id, 'Safari Zone', true);
    if (way.plant) walk('Power Plant', 'Power Plant');
  }
  if (avoid) train('Safari Zone', 1);
  gym(5, 'Safari Zone');

  // The island, then home.
  town();
  if (way.cinnabar === 'fuchsia') {
    walk('Route 19', 'Route 19');
    walk('Route 20 · Seafoam', 'Route 20 · Seafoam');
  } else walk('Route 21', 'Route 21');
  if (avoid) train('Route 20 · Seafoam', 1);
  gym(6, 'Route 20 · Seafoam');
  if (avoid) train('Victory Road', 1);
  gym(7, 'Route 20 · Seafoam');

  // The road to the League.
  town();
  if (way.rival22 === 'before the League' && !avoid) rival();
  walk('Route 23', 'Victory Road');
  walk('Victory Road', 'Victory Road');
  for (let i = 0; i < LEAGUE.length; i++) {
    const who = LEAGUE[i],
      before = { id: who.id, ace: Math.max(...who.team.map(([, l]) => l)), top: top(), party: team() };
    before.tries = challenge('league', who.team[0], 'Victory Road');
    if (s.flags.leagueStep !== i + 1) throw new Error(`${who.id} did not count`);
    if (i === LEAGUE.length - 1) out.champion = before;
    else (out.league ??= []).push(before);
  }
  if (!s.flags.champion) throw new Error('no Hall of Fame');
  out.end = team();
  out.state = s;
  return out;
}
