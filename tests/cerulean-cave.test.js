import { expect, test } from 'bun:test';
import {
  BADGES,
  LEAGUE,
  battleAction,
  createGame,
  createMonster,
  deserialize,
  interact,
  serialize,
} from '../src/core/game.js';
import { expeditionRoom, querySite, sites, useSite } from '../src/expeditions.js';
import { fieldBook, noteDiscovery } from '../src/fieldbook.js';
import { floorsOf, interiorFor } from '../src/interiors.js';
import { roomFree } from '../src/roomwalk.js';
import { registerInduction } from '../src/hall-record.js';

import * as N from '../src/locales/names/index.js';
const id = 'legendary-mewtwo',
  cave = 'cerulean-cave',
  seal = sites.find((s) => s.id === id);
function team(champion) {
  const g = createGame();
  interact(g, 'mart');
  interact(g, 'oak');
  g.badges = [...BADGES];
  g.flags.leagueStep = LEAGUE.length - (champion ? 0 : 1);
  g.flags.champion = champion;
  return g;
}
const hall = {
  seconds: 3829,
  team: [
    { species: 'Lapras', level: 36 },
    { species: 'Pikachu', level: 41 },
  ],
};
const presentFloor = (b, f) => {
  const r = interiorFor(b, f);
  return { ...r, cast: r.cast.filter(b.present) };
};
function reach(r, from) {
  expect(roomFree(r, from.x, from.z)).toBe(true);
  const q = [[Math.round(from.x * 5), Math.round(from.z * 5)]],
    seen = new Set([q[0].join()]);
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i];
    for (const [a, b] of [
      [x - 1, z],
      [x + 1, z],
      [x, z - 1],
      [x, z + 1],
    ]) {
      const key = [a, b].join();
      if (!seen.has(key) && roomFree(r, a / 5, b / 5)) {
        seen.add(key);
        q.push([a, b]);
      }
    }
  }
  return (p, rad) => q.some(([x, z]) => Math.hypot(p.x - x / 5, p.z - z / 5) < rad);
}
test('the west-bank seal remains discoverable but eight badges and four League wins do not open the door or a forged room save', () => {
  const g = team(false),
    f = fieldBook();
  expect(noteDiscovery(g, f, seal.x, seal.z)).toBe(true);
  expect(f.discoveries).toEqual([id]);
  const before = serialize(g);
  expect(querySite(g, f, id)).toMatchObject({
    visible: true,
    prompt: `Read the ${N.placeName('Cerulean Cave')} seal`,
  });
  expect(useSite(g, f, id).text).toContain(N.term('hallOfFame'));
  expect(useSite(g, f, id).room).toBeUndefined();
  expect(useSite(g, f, id).encounter).toBeUndefined();
  expect(expeditionRoom(deserialize(before), cave)).toBeNull();
  expect(interact(g, id).started).toBeUndefined();
  expect(serialize(g)).toBe(before);
});
test('walk the two distinct chambers both ways around their springs; the far shore is physical and the battle field is not a gym', () => {
  const g = team(true),
    b = expeditionRoom(g, cave),
    top = presentFloor(b, 1),
    vault = presentFloor(b, 2),
    down = top.spots.find((s) => s.action === 'floor'),
    up = vault.spots.find((s) => s.action === 'floor');
  expect(floorsOf(b)).toBe(2);
  expect(top.obj).not.toBe(vault.obj);
  expect(vault.exit).toBeNull();
  expect(down.floor).toBe(2);
  expect(up.floor).toBe(1);
  expect(roomFree(top, 0.1, -0.62)).toBe(false);
  expect(roomFree(vault, -1.28, -0.36)).toBe(false);
  expect(roomFree(top, down.x, down.z)).toBe(false);
  for (const [r, arrival, targets] of [
    [top, { x: 0, z: 3 }, [...top.spots, top.exit]],
    [vault, down.arrive, [...vault.spots, ...vault.cast]],
    [top, up.arrive, [top.exit]],
  ]) {
    const reachable = reach(r, arrival);
    for (const p of targets)
      expect(reachable(p, p.reach || 1.3), p.name || p.prompt || 'exit').toBe(true);
    expect(r.obj.userData.triangles).toBeLessThan(45000);
    expect(r.obj.userData.draws).toBeLessThan(16);
  }
  const mon = vault.cast[0];
  expect(mon).toMatchObject({ species: 'Mewtwo', encounter: id });
  expect(Math.hypot(mon.x - down.arrive.x, mon.z - down.arrive.z)).toBeGreaterThan(7);
  expect(roomFree(vault, mon.x, mon.z)).toBe(false);
});
test('legacy outcomes, including an old caught-only record, retire the model, its collision and the stipend, not the doorway', () => {
  for (const outcome of ['defeated', 'old-caught']) {
    let g = team(true);
    g.party = [createMonster('Snorlax', 100)];
    if (outcome === 'old-caught') g.dex.caught.push('Mewtwo');
    else {
      interact(g, id);
      for (let i = 0; i < 12 && g.battle; i++)
        battleAction(g, { type: 'move', index: 0 }, () => 0.1);
      expect(g.flags.mewtwo).toBe(true);
      expect(g.dex.caught).not.toContain('Mewtwo');
    }
    const save = serialize(g);
    g = deserialize(save);
    const f = fieldBook({ induction: hall, discoveries: [id] });
    const { room } = useSite(g, f, id);
    expect(querySite(g, f, id).prompt).toBe(`Enter ${N.placeName('Cerulean Cave')}`);
    const original = interiorFor(room, 2).cast[0],
      r = presentFloor(room, 2);
    expect(r.cast).toHaveLength(0);
    expect(roomFree(r, original.x, original.z)).toBe(true);
    const before = serialize(g);
    expect(interact(g, id).started).toBeUndefined();
    expect(serialize(g)).toBe(before);
    expect(registerInduction(f, g, true, 99999)).toBe(false);
    expect(f.induction).toEqual(hall);
  }
});
test('a legacy outdoor Mewtwo battle resumes without a room; losing gives no outcome flag and returns to the actual rest point', () => {
  const g = team(true);
  g.party = [createMonster('Pikachu', 2)];
  g.party[0].hp = 1;
  g.lastCenter = { x: 132, z: -70 };
  g.player.x = seal.x + 1;
  g.player.z = seal.z + 0.7;
  expect(interact(g, id).started).toBe(true);
  const old = JSON.stringify({ game: serialize(g) }),
    packet = JSON.parse(old),
    loaded = deserialize(packet.game);
  expect(packet.room).toBeUndefined();
  expect(fieldBook(packet.field).induction).toBeUndefined();
  expect(loaded.battle.opponentId).toBe(id);
  let result;
  for (let i = 0; loaded.battle && i < 8; i++)
    result = battleAction(loaded, { type: 'move', index: 0 }, () => 0.02);
  expect(result.outcome).toBe('blackout');
  expect(loaded.battle).toBeNull();
  expect(loaded.flags.mewtwo).toBe(false);
  expect(loaded.player).toMatchObject(loaded.lastCenter);
  expect(presentFloor(expeditionRoom(loaded, cave), 2).cast).toHaveLength(1);
});
