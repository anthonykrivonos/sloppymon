import { describe, expect, test } from 'bun:test';
import {
  BADGES,
  battleAction,
  createGame,
  createMonster,
  deserialize,
  encounter,
  interact,
  objective,
  serialize,
  trainerFor,
} from '../src/core/game.js';
import {
  hidePalletPerson,
  newPalletJourney,
  palletPending,
  receivePartner,
  takeTableBall,
} from '../src/story/pallet.js';
import { dressLab } from '../src/story/pallet-lab.js';
import { Group } from 'three';
const reload = (s) => deserialize(serialize(s));
const give = () => {
  const g = newPalletJourney();
  g.flags.pallet = 'table';
  expect(takeTableBall(g)).toBe(true);
  expect(receivePartner(g)).toBe(true);
  return g;
};

describe('English Yellow Pallet scene graph / compatibility boundary', () => {
  test('fresh and all three pre-gift checkpoints survive the v1 reader; an empty legacy party remains corrupt', () => {
    const g = newPalletJourney();
    expect(g.money).toBe(3000);
    expect(g.bag).toEqual({ balls: 0, potions: 0 });
    for (const p of ['grass', 'catch', 'table', 'gift']) {
      g.flags.pallet = p;
      const loaded = reload(g);
      expect(loaded).toEqual(g);
      expect(loaded.party).toEqual([]);
      expect(loaded.dex.caught).toEqual([]);
      expect(objective(loaded).length).toBeGreaterThan(15);
      expect(encounter(loaded, 'route1').started).toBeUndefined();
      expect(interact(loaded, 'mart').quest).toBeUndefined();
    }
    g.flags.pallet = 'walking';
    expect(reload(g)).toBeNull();
    delete g.flags.pallet;
    expect(reload(g)).toBeNull();
    g.flags.pallet = 'grass';
    g.badges.push(BADGES[0]);
    expect(reload(g)).toBeNull();
  });
  test('examining early, claiming twice or challenging from the outdoor Blue cannot grant a duplicate or skip the duel', () => {
    const g = newPalletJourney();
    expect(takeTableBall(g)).toBe(false);
    expect(receivePartner(g)).toBe(false);
    g.flags.pallet = 'table';
    expect(takeTableBall(g)).toBe(true);
    expect(takeTableBall(g)).toBe(false);
    expect(g.party.length).toBe(0);
    expect(receivePartner(g)).toBe(true);
    expect(receivePartner(g)).toBe(false);
    expect(reload(g).party[0].moves.map((m) => m.name)).toEqual(['Thunder Shock', 'Growl']);
    expect(interact(g, 'blue').started).toBeUndefined();
    expect(interact(g, 'pallet-duel').started).toBe(true);
    expect(g.battle.enemy.moves.map((m) => m.name)).toEqual(['Tackle', 'Tail Whip']);
    expect(interact(g, 'pallet-duel').started).toBeUndefined();
    expect(reload(g).battle).toEqual(g.battle);
  });
  for (const won of [true, false])
    test(`a real ${won ? 'win' : 'loss'} ends the lab fight without a retry, money exploit or blackout`, () => {
      let g = give();
      interact(g, 'pallet-duel');
      const at = { ...g.player },
        money = g.money;
      let result,
        n = 0;
      while (g.battle && n++ < 33) {
        // Thunder Shock wins on a number high enough for its critical hits; Growl alone loses.
        result = battleAction(g, { type: 'move', index: won ? 0 : 1 }, () => (won ? 0.85 : 0.35));
        g = reload(g);
      }
      expect(result.outcome).toBe(won ? 'won' : 'lost');
      expect(g.player).toEqual(at);
      expect(g.money).toBe(money + (won ? 175 : 0));
      expect(g.flags.pallet).toBe('walking');
      expect(g.flags.blue).toBe(won);
      expect(g.party[0].hp).toBe(g.party[0].maxHp);
      expect(g.party.length).toBe(1);
      if (won) {
        // One win over a level 5 is one level: 20 + 2.3 x 5 = 31.5, and level 5 costs 32.
        expect(g.party[0].level).toBe(6);
        expect(g.party[0].moves.map((m) => m.name)).toContain('Tail Whip');
      }
      expect(palletPending(g.flags)).toBe(false);
      expect(interact(g, 'blue').started).toBeUndefined();
      expect(interact(g, 'pallet-duel').started).toBeUndefined();
      expect(interact(g, 'mart').quest).toBe('parcel');
      expect(interact(g, 'oak').quest).toBe('dex');
    });
  test('Yellow starter branch follows the LAB result first; old Champion rosters stay restorable', () => {
    for (const [a, b, expected] of [
      [false, false, 'Vaporeon'],
      [false, true, 'Vaporeon'],
      [true, false, 'Flareon'],
      [true, true, 'Jolteon'],
    ])
      expect(
        trainerFor('league-champion', { pallet: 'walking', blue: a, blueRoute22: b }).team.at(
          -1,
        )[0],
      ).toBe(expected);
    expect(trainerFor('league-champion', { blue: false, blueRoute22: true }).team.at(-1)[0]).toBe(
      'Flareon',
    );
    const g = createGame();
    g.flags.pallet = 'walking';
    g.flags.dex = true;
    g.flags.route22Lost = true;
    expect(interact(reload(g), 'blue-route22').started).toBeUndefined();
    delete g.flags.route22Lost;
    g.badges.push(BADGES[0]);
    expect(interact(g, 'blue-route22').started).toBeUndefined();
  });
  test('completed legacy save and a legacy mid-Champion fight are identical after load; no new prologue marker', () => {
    const g = createGame();
    g.badges = [...BADGES];
    g.flags.dex = true;
    g.flags.blueRoute22 = true;
    g.flags.leagueStep = 4;
    g.party = [createMonster('Pikachu', 33)];
    g.dex.caught = ['Pikachu'];
    g.dex.seen = ['Pikachu'];
    interact(g, 'league');
    expect(reload(g)).toEqual(g);
    expect(g.battle.remaining.at(-1).species).toBe('Flareon');
    g.flags.leagueStep = 5;
    g.flags.champion = true;
    g.battle = null;
    g.flags.mewtwo = true;
    g.box.push(createMonster('Mewtwo', 45));
    g.dex.caught.push('Mewtwo');
    g.dex.seen.push('Mewtwo');
    expect(reload(g)).toEqual(g);
    expect(reload(g).flags.pallet).toBeUndefined();
  });
  test('cached lab cast, collision and physical ball match the scene; old saves do not acquire Blue', () => {
    const cached = {
      obj: new Group(),
      npc: { x: 0, z: 0 },
      patron: new Group(),
      ps: new Group(),
      cast: [{ role: 'blue' }, { role: 'scientist' }],
      spots: [{ action: 'pallet-table' }],
    };
    for (const [p, npc, blue, ball] of [
      ['grass', false, true, true],
      ['table', true, true, true],
      ['gift', true, true, false],
      ['duel', true, true, false],
      ['walking', true, false, false],
      [undefined, true, false, false],
    ]) {
      const r = dressLab(cached, { pallet: p });
      expect(!!r.npc).toBe(npc);
      expect(r.patron.visible).toBe(npc);
      expect(r.cast.some((c) => c.role === 'blue')).toBe(blue);
      expect(r.palletBall).toBe(cached.palletBall);
      expect(r.palletBall.visible).toBe(ball);
      expect(hidePalletPerson({ pallet: p }, 'blue')).toBe(!!p);
    }
    expect(cached.palletBall.name).toBe('pallet:table-ball');
    expect(cached.obj.getObjectByName('pallet:table-ball')).toBeUndefined();
  });
});
