// A trainer's fight on the real battle stage, for tests/aura-view.test.js: which level the stage
// holds for the opposing SloppyMon, and who has an aura, at each step. It runs in a process of
// its own because the stage makes real model instances (see the note in that test).
import * as T from 'three';
import { createGame, createMonster } from '../../src/core/game.js';
import { BattleView } from '../../src/encounter-scene.js';
import { World } from '../../src/world.js';
import { createAuras } from '../../src/render/aura.js';

globalThis.document = {
  createElement: () => ({
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
  }),
};
const view = new BattleView(true),
  world = { scene: new T.Scene(), battle: view, auras: createAuras(true), nearWild: [], npcs: [] },
  camera = new T.PerspectiveCamera(50, 16 / 9, 0.1, 500),
  g = createGame();
g.flags.dex = true;
g.party = [createMonster('Onix', 8)]; // the player's own is the larger: it still has none
const pass = () => World.prototype.auraPass.call(world, g, view.scene, camera, 1 / 60),
  lit = () =>
    Object.fromEntries(
      world.auras
        .shown()
        .filter(([, tier]) => tier > 0)
        .map(([key, tier]) => [key.userData.fieldName, tier]),
    ),
  out = {};
g.battle = {
  enemy: createMonster('Pidgey', 18),
  active: 0,
  remaining: [],
  trainer: 'Ace Vera',
  opponentId: 'wild',
};
view.enter(g, 'cave', { town: 'pewter', id: 'gym-pewter' });
view.beat = null;
view.update(0, 1 / 60, 16 / 9);
pass();
out.start = { level: view.foeLevel, foe: view.b.userData.fieldName, lit: lit() }; // a gap of 10
// the rules are already at the next one while this one is still on the stage
g.battle.enemy = createMonster('Arcanine', 29);
pass();
out.ahead = { level: view.foeLevel, lit: lit() };
const send = (species, level) => {
  view.play({ kind: 'send', side: 'foe', own: g.party[0], foe: createMonster(species, level) });
  for (let i = 0; i < 30; i++) view.update(i / 60, 1 / 60, 16 / 9);
  pass();
};
send('Arcanine', 29);
out.second = { level: view.foeLevel, foe: view.b.userData.fieldName, lit: lit() };
const first = view.b;
send('Gyarados', 39);
out.third = {
  level: view.foeLevel,
  foe: view.b.userData.fieldName,
  lit: lit(),
  // the one before it is going out on its own body, not passed on to the new one
  before: world.auras.shown().find(([key]) => key === first)?.[1] ?? 0,
  own: world.auras.shown().some(([key]) => key === view.a),
};
g.party[0].level = 9; // it grows in the middle of the fight
pass();
out.grown = { lit: lit() };
view.play({ kind: 'faint', side: 'foe', own: g.party[0], foe: { ...g.battle.enemy, hp: 0 } });
view.update(1, 1 / 60, 16 / 9);
pass();
out.fallen = { lit: lit() };
view.leave();
for (let i = 0; i < 90; i++) pass();
out.left = { level: view.foeLevel, shown: world.auras.shown() };
console.log(JSON.stringify(out));
