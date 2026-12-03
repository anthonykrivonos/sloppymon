import { expect, test } from 'bun:test';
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
  objective,
  serialize,
  switchLead,
} from '../src/core/game.js';

import * as N from '../src/locales/names/index.js';
// A real player path: never edit HP, levels, items, flags, trainer teams or battle results.
// The small pilot consults the same move/party data a player has, then uses the public commands.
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
function leadFor(s, foe) {
  const scores = s.party.map((mon) => matchup(mon, foe).score);
  switchLead(s, scores.indexOf(Math.max(...scores)));
}
function fight(s, rng) {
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
    const best = scores.indexOf(Math.max(...scores));
    if (best !== active && !me.ko && scores[best] > me.score * 1.55 + 0.15) {
      result = battleAction(s, { type: 'switch', index: best }, rng);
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
  expect(s.battle, 'combat must always finish or allow a legal option').toBeNull();
  return result?.outcome;
}
function campaign(seed) {
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let s = createGame(),
    practice = 0,
    retries = 0;
  const heal = () => interact(s, 'center');
  function train(biome, n) {
    for (let i = 0; i < n; i++) {
      heal();
      encounter(s, biome, rng);
      fight(s, rng);
      practice++;
    }
  }
  function challenge(id, team, biome) {
    for (let attempt = 0; attempt < 5; attempt++) {
      heal();
      if (s.bag.potions < 5)
        buy(s, 'potion', Math.min(5 - s.bag.potions, Math.floor(s.money / 80)));
      leadFor(s, createMonster(...team[0]));
      const r = interact(s, id);
      expect(r.started, `${id}: ${r.text}`).toBe(true);
      // A reload on the way into every challenge exercises the full live-battle save contract.
      const snapshot = serialize(s);
      s = deserialize(snapshot);
      expect(serialize(s)).toBe(snapshot);
      if (fight(s, rng) === 'won') return;
      retries++;
      train(biome, 2);
    }
    throw new Error(
      `Could not beat ${id} with ${s.party.map((p) => `${p.species} ${p.level}`).join(', ')}`,
    );
  }
  function catchField(biome, species) {
    for (let i = 0; i < 16; i++) {
      heal();
      encounter(s, biome, rng);
      if (s.battle.enemy.species !== species) {
        battleAction(s, { type: 'run' }, rng);
        continue;
      }
      while (s.battle && s.bag.balls) {
        const r = battleAction(s, { type: 'ball' }, rng);
        if (r.outcome === 'caught') return;
      }
      if (s.battle) battleAction(s, { type: 'run' }, rng);
      if (s.bag.balls < 1) buy(s, 'ball', 3);
    }
    throw new Error(`No ${species} captured in ${biome}`);
  }
  challenge('blue', [['Eevee', 5]], 'route1');
  interact(s, 'mom');
  interact(s, 'mart');
  interact(s, 'oak');
  expect(interact(s, 'gym-viridian').started).not.toBe(true);
  expect(interact(s, 'league').started).not.toBe(true);
  catchField('route2', 'Mankey');
  train('forest', 2);
  const stops = ['forest', 'mountain', 'cave', 'meadow', 'marsh', 'meadow', 'island', 'plateau'];
  for (let i = 0; i < GYMS.length; i++) {
    const gym = GYMS[i];
    expect(objective(s)).toContain(N.personName(gym.name));
    challenge(gym.id, gym.team, stops[i]);
    expect(s.badges).toEqual(BADGES.slice(0, i + 1));
    const money = s.money;
    expect(interact(s, gym.id).started).not.toBe(true);
    expect(s.money).toBe(money);
    if (i === 0) {
      interact(s, 'gift-bulbasaur');
      interact(s, 'gift-charmander');
      challenge('blue-route22', [['Spearow', 7]], 'forest');
    }
    if (i === 1) {
      catchField('cave', 'Diglett');
      challenge('jessie', [['Ekans', 14]], 'mountain');
    }
    if (i === 2) interact(s, 'gift-squirtle');
    if (i < GYMS.length - 1) train(stops[i + 1], 1);
  }
  expect(s.party).toHaveLength(6);
  for (let i = 0; i < LEAGUE.length; i++) {
    const who = LEAGUE[i];
    expect(objective(s)).toContain(N.personName(who.name));
    challenge('league', who.team, 'plateau');
    expect(s.flags.leagueStep).toBe(i + 1);
  }
  expect(s.flags.champion).toBe(true);
  expect(interact(s, 'league').started).not.toBe(true);
  expect(objective(s)).toContain(N.term('champion'));
  expect(deserialize(serialize(s))).toEqual(s);
  expect(practice, 'this compact campaign must not require a grind').toBeLessThanOrEqual(23);
  expect(retries).toBeLessThanOrEqual(7);
  return { party: s.party.map((p) => [p.species, p.level]), money: s.money, practice, retries };
}

test('complete Kanto: parcel, rival, catches, starters, all eight gyms, Elite Four and Champion, with ordinary XP and no cheats', () => {
  expect(campaign(1947)).toEqual(campaign(1947));
  campaign(721);
});
