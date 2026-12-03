// The auras as they are drawn (src/render/aura.js) and who is given one (World.auraPass): the
// opponent of a fight and the wild ones in the field, never the player's own; what each costs.
// Every instance of a model moves the phase of the next one made in the same run, and tests of
// the models read poses that depend on it. So the bodies here are plain copies of the masters,
// and the fight, which makes real instances, runs in a process of its own
// (tests/fixtures/aura-fight.case.js).
import { describe, expect, test } from 'bun:test';
import * as T from 'three';
import { join } from 'node:path';
import { speciesNames, BIOMES } from '../src/core/content.js';
import { createGame, createMonster, deposit, fieldLevel } from '../src/core/game.js';
import { grantXp } from '../src/core/state.js';
import { auraTier, partyTop } from '../src/core/aura.js';
import { sleeperLevel } from '../src/core/lavender-sites.js';
import { fieldActorTemplate } from '../src/art/actors.js';
import { fitCreature, creatureSize } from '../src/scale.js';
import { wildIndividual, wildRoll } from '../src/wild-behavior.js';
import { World } from '../src/world.js';
import {
  AURA_ANCHORS,
  AURA_BUDGET,
  AURA_DRAWS,
  AURA_LOOK,
  auraShell,
  bodyMeshes,
  createAuras,
} from '../src/render/aura.js';

const camera = () => {
  const c = new T.PerspectiveCamera(50, 16 / 9, 0.1, 500);
  c.position.set(0, 2, 8);
  return c;
};
const model = (species, detail) => fieldActorTemplate(species, false, detail).clone(true);
const actor = (species, detail = 0.55) => {
  const g = model(species, detail);
  fitCreature(g, species);
  return g;
};
const shellsOf = (auras) => auras.group.children.filter((o) => o.isSkinnedMesh);
const tick = (auras, scene, cam, seconds, show) => {
  for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
    auras.begin();
    show?.();
    auras.end(scene, cam, 1 / 60);
  }
};

describe('the shell', () => {
  test('every species: one geometry over the joints of its body, whatever model the field shows', () => {
    for (const detail of [0.35, 0.3])
      for (const name of speciesNames) {
        const shell = auraShell(name, detail),
          g = shell.geometry,
          joints = g.attributes.aJoint.array;
        expect(shell.joints).toBeGreaterThan(0);
        expect(shell.joints).toBeLessThan(64);
        expect(Math.max(...joints)).toBe(shell.joints - 1);
        expect(shell.triangles).toBeGreaterThan(100);
        expect(shell.triangles).toBeLessThan(9000); // the thin model, not the one seen close
        expect(g.index.count).toBe(shell.triangles * 3);
        expect(auraShell(name, detail)).toBe(shell); // built once
        // how round the body is at each vertex: what keeps a pointed ear from becoming a spike
        const round = g.attributes.aRound.array;
        expect(round.length).toBe(joints.length);
        expect(round.every((r) => r >= 0 && r <= 1e3)).toBe(true);
        // where its fire rises from: a few places on its own joints, the highest first
        expect(shell.anchors.length).toBeGreaterThan(0);
        expect(shell.anchors.length).toBe(Math.min(AURA_ANCHORS, shell.joints));
        expect(new Set(shell.anchors.map((a) => a.joint)).size).toBe(shell.anchors.length);
        for (const a of shell.anchors) {
          expect(a.joint).toBeLessThan(shell.joints);
          expect(a.radius).toBeGreaterThan(0);
          expect(a.rest.y).toBeLessThanOrEqual(shell.anchors[0].rest.y + 1e-9);
        }
        if (detail !== 0.35) continue;
        // the joints of the models the field and a fight draw are the same, in the same order
        for (const live of name === 'Onix' || name === 'Pidgey' ? [1, 0.55, 0.35, 0.3] : [0.55]) {
          const master = bodyMeshes(model(name, 0.35)),
            shown = bodyMeshes(model(name, live));
          expect(shown.map((m) => m.parent.name)).toEqual(master.map((m) => m.parent.name));
        }
      }
  }, 60000);
  test('its normals are those of the place: pushed out, no vertex of a place parts from another', () => {
    const g = auraShell('Geodude', 0.35).geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      j = g.attributes.aJoint,
      seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${j.getX(i)}:${p.getX(i).toFixed(4)}:${p.getY(i).toFixed(4)}:${p.getZ(i).toFixed(4)}`,
        normal = [n.getX(i), n.getY(i), n.getZ(i)];
      expect(Math.hypot(...normal)).toBeCloseTo(1, 3);
      if (seen.has(key)) for (let k = 0; k < 3; k++) expect(normal[k]).toBeCloseTo(seen.get(key)[k], 5);
      else seen.set(key, normal);
    }
    expect(seen.size).toBeLessThanOrEqual(p.count);
  });
});

describe('what an aura costs', () => {
  test('one draw call for each, and one for the sprites of all of them', () => {
    expect(AURA_DRAWS).toEqual({ each: 1, shared: 1 });
    for (const low of [false, true]) {
      const auras = createAuras(low),
        scene = new T.Scene(),
        cam = camera(),
        budget = low ? AURA_BUDGET.low : AURA_BUDGET.high,
        herd = ['Pidgey', 'Onix', 'Gastly', 'Snorlax', 'Caterpie', 'Arcanine', 'Mewtwo', 'Gyarados', 'Rhydon', 'Zubat']
          .concat(['Machop', 'Geodude', 'Dragonair', 'Mankey', 'Haunter', 'Tauros', 'Seel', 'Ekans', 'Abra', 'Golem'])
          .map((name, i) => {
            const g = actor(name, 0.35);
            g.position.set(i * 2 - 20, 0, -i);
            scene.add(g);
            return [name, g];
          });
      const before = scene.children.length;
      tick(auras, scene, cam, 1, () => herd.forEach(([name, g], i) => auras.show(g, g, 1 + (i % 3), name)));
      // nothing was added to a creature or to the scene but the one group
      expect(scene.children.length).toBe(before + 1);
      for (const [, g] of herd) expect(bodyMeshes(g).every((m) => !m.children.some((c) => c.isSkinnedMesh))).toBe(true);
      const drawn = auras.group.children.filter((o) => o.visible);
      expect(shellsOf(auras).length).toBe(herd.length * AURA_DRAWS.each);
      expect(drawn.length).toBe(herd.length * AURA_DRAWS.each + AURA_DRAWS.shared);
      for (const o of drawn) {
        // both sides in one pass, no depth of its own, no shadow, the picture's alpha untouched
        expect(o.material.forceSinglePass).toBe(true);
        expect(o.material.depthWrite).toBe(false);
        expect(o.material.depthTest).toBe(true);
        expect(o.castShadow).toBe(false);
        expect([o.material.blendSrcAlpha, o.material.blendDstAlpha]).toEqual([T.ZeroFactor, T.OneFactor]);
      }
      // one material for every shell: one program, whatever the number of auras
      expect(new Set(shellsOf(auras).map((m) => m.material)).size).toBe(1);
      // sprites for the nearest; a further one keeps its shell
      const each = budget.disc + budget.ring + budget.tongue + budget.mote + budget.arc + budget.ember;
      expect(auras.stats.auras).toBe(herd.length);
      expect(auras.stats.sprites).toBe(budget.slots * each);
      expect(auras.stats.sprites).toBeLessThanOrEqual(low ? 200 : 700);
      expect(auras.stats.triangles).toBeLessThan(herd.length * 9000 + 1400);
      auras.dispose();
    }
  });
  test('a frame makes nothing new: the same meshes, skeletons and buffers from one to the next', () => {
    const auras = createAuras(false),
      scene = new T.Scene(),
      cam = camera(),
      g = actor('Arcanine');
    scene.add(g);
    const show = () => auras.show('one', g, 3, 'Arcanine');
    tick(auras, scene, cam, 1, show);
    const [mesh] = shellsOf(auras),
      { skeleton, geometry } = mesh,
      sprites = auras.group.children.find((o) => !o.isSkinnedMesh),
      buffers = Object.values(sprites.material.uniforms).map((u) => u.value);
    tick(auras, scene, cam, 2, show);
    expect(shellsOf(auras)).toEqual([mesh]);
    expect(mesh.skeleton).toBe(skeleton);
    expect(mesh.geometry).toBe(geometry);
    const after = Object.values(sprites.material.uniforms).map((u) => u.value);
    for (let i = 0; i < buffers.length; i++)
      if (typeof buffers[i] === 'object') expect(after[i]).toBe(buffers[i]);
    expect(mesh.geometry).toBe(auraShell('Arcanine', auras.detail).geometry);
  });
});

describe('where the fire stands', () => {
  test('on the tops of the body as it is posed now, and it moves with a joint that moves', () => {
    const auras = createAuras(false),
      scene = new T.Scene(),
      cam = camera(),
      g = actor('Mewtwo');
    g.position.set(3, 0, -2);
    scene.add(g);
    const show = () => auras.show(g, g, 3, 'Mewtwo');
    tick(auras, scene, cam, 0.5, show);
    const sprites = auras.group.children.find((o) => !o.isSkinnedMesh),
      places = () => Array.from(sprites.material.uniforms.uAnchor.value.slice(0, AURA_ANCHORS * 4)),
      size = creatureSize('Mewtwo'),
      before = places();
    for (let k = 0; k < AURA_ANCHORS; k++) {
      const [x, y, z, r] = before.slice(k * 4, k * 4 + 4);
      // within the body's own bounds, not in the air beside it
      expect(Math.hypot(x - 3, z + 2)).toBeLessThan(Math.max(size.radius, size.front, size.back, size.side) + 0.05);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(size.height * 1.05);
      expect(r).toBeGreaterThan(0);
    }
    expect(Math.max(...before.filter((_, i) => i % 4 === 1))).toBeGreaterThan(size.height * 0.8);
    // the head turns and nods: the place on it goes with it, the others stay
    const shell = auraShell('Mewtwo', auras.detail),
      bones = bodyMeshes(g),
      k = 0,
      joint = bones[shell.anchors[k].joint].parent;
    joint.rotation.z += 0.6;
    tick(auras, scene, cam, 1 / 60, show);
    const after = places();
    expect(Math.hypot(after[0] - before[0], after[1] - before[1], after[2] - before[2])).toBeGreaterThan(0.02);
    auras.dispose();
  });
});

describe('coming, changing and going', () => {
  test('it flares up, follows its body through a change of model, takes a new tier, and gutters out', () => {
    const auras = createAuras(false),
      scene = new T.Scene(),
      cam = camera(),
      near = actor('Rhydon', 0.55),
      far = actor('Rhydon', 0.35);
    scene.add(near, far);
    far.visible = false;
    let body = near,
      tier = 1;
    const show = () => auras.show('rhydon', body, tier, 'Rhydon');
    const strength = () => auras.shown()[0]?.[2] ?? null;
    tick(auras, scene, cam, 0.1, show);
    expect(strength()).toBeGreaterThan(0);
    expect(strength()).toBeLessThan(0.5); // not there at once
    tick(auras, scene, cam, 1, show);
    expect(strength()).toBe(1);
    const [mesh] = shellsOf(auras);
    expect(mesh.skeleton.bones).toEqual(bodyMeshes(near));
    // the field changes the model with the distance: the aura stays lit and moves to the new joints
    near.visible = false;
    far.visible = true;
    body = far;
    tick(auras, scene, cam, 0.05, show);
    expect(strength()).toBe(1);
    expect(shellsOf(auras).length).toBe(1);
    expect(shellsOf(auras)[0].skeleton.bones).toEqual(bodyMeshes(far));
    // the party changed: another tier comes over it
    const mid = () => shellsOf(auras)[0];
    const colour = () => {
      mid().onBeforeRender({ getRenderTarget: () => ({}) });
      return mid().material.uniforms.uMid.value.toArray();
    };
    expect(colour()).toEqual(AURA_LOOK[1].mid);
    tier = 3;
    tick(auras, scene, cam, 0.3, show);
    expect(strength()).toBe(1);
    expect(colour()).not.toEqual(AURA_LOOK[1].mid);
    expect(colour()).not.toEqual(AURA_LOOK[3].mid);
    tick(auras, scene, cam, 2, show);
    for (let k = 0; k < 3; k++) expect(colour()[k]).toBeCloseTo(AURA_LOOK[3].mid[k], 5);
    // the gap closed: it goes out over most of a second, then nothing of it is left
    tier = 0;
    tick(auras, scene, cam, 0.3, show);
    expect(strength()).toBeGreaterThan(0.3);
    expect(strength()).toBeLessThan(1);
    tick(auras, scene, cam, 1, show);
    expect(auras.shown()).toEqual([]);
    expect(shellsOf(auras).length).toBe(0);
    expect(auras.stats.sprites).toBe(0);
    // gone from view (caught, out of range): quickly
    tier = 2;
    tick(auras, scene, cam, 1, show);
    expect(strength()).toBe(1);
    far.visible = false;
    tick(auras, scene, cam, 0.3, show);
    expect(auras.shown()).toEqual([]);
  });
  test('the three tiers are different in every measure, each a step up', () => {
    const [, blue, pink, red] = AURA_LOOK;
    for (const key of ['width', 'lick', 'flame', 'speed', 'power', 'cover']) {
      expect(pink[key]).toBeGreaterThan(blue[key]);
      expect(red[key]).toBeGreaterThan(pink[key]);
    }
    // a flame is a part of the body's height, not a slab beside it; the rim dims little: it is light
    expect(red.flame).toBeLessThanOrEqual(0.5);
    expect(red.cover).toBeLessThanOrEqual(0.4);
    expect(blue.flicker).toBe(0); // calm
    expect(pink.flicker).toBeGreaterThan(red.flicker); // the unstable one
    // blue is blue, purple-pink has red and blue and little green, red is red
    expect(blue.mid[2]).toBeGreaterThan(blue.mid[0] * 4);
    expect(Math.min(pink.mid[0], pink.mid[2])).toBeGreaterThan(pink.mid[1] * 4);
    expect(red.mid[0]).toBeGreaterThan(Math.max(red.mid[1], red.mid[2]) * 8);
  });
});

describe('who has one', () => {
  // The world's own choice, on a stand-in for the parts of World it reads.
  const stage = () => {
      const scene = new T.Scene(),
        battle = { active: false, a: null, b: null, down: { a: false, b: false }, foeLevel: null },
        auras = createAuras(true),
        buddy = actor('Pikachu'),
        wild = (species, biome, level, x) => {
          const field = BIOMES[biome],
            e = { ...wildIndividual(species, biome, x, 0, 0, 'Calm'), obj: actor(species, 0.35), sight: 6 };
          e.rolledAt = e.hidden;
          e.roll = (level - field.min + 0.5) / (field.max - field.min + 1);
          e.obj.position.set(x, 0, 0);
          scene.add(e.obj);
          return e;
        };
      scene.add(buddy);
      const world = { scene, battle, auras, buddy, nearWild: [], npcs: [] };
      const pass = (state, where = scene) => World.prototype.auraPass.call(world, state, where, camera(), 1 / 60);
      const lit = () =>
        Object.fromEntries(
          auras
            .shown()
            .filter(([, tier]) => tier > 0)
            .map(([key, tier]) => [key.species || key.userData?.fieldName, tier]),
        );
      return { world, pass, lit, wild };
    };
  const game = (...levels) => {
    const g = createGame();
    g.flags.dex = true;
    g.flags.route2Scouted = true;
    g.party = levels.map((level) => createMonster('Pikachu', level));
    return g;
  };
  test('wild ones in the field at the tier of the level they will fight at, and it follows the party', () => {
    const { world, pass, lit, wild } = stage(),
      g = game(3, 2);
    world.nearWild = [
      wild('Pidgey', 'route1', 5, -4),
      wild('Arcanine', 'meadow', 18, -2),
      wild('Dragonair', 'route21', 25, 0), // the sea south of Pallet: 21 to 25
      wild('Rhydon', 'plateau', 34, 2),
    ];
    for (const e of world.nearWild)
      expect(auraTier(fieldLevel(g, e.biome, e.species, wildRoll(e)), partyTop(g.party))).toBe(
        { Pidgey: 0, Arcanine: 1, Dragonair: 2, Rhydon: 3 }[e.species],
      );
    pass(g);
    expect(lit()).toEqual({ Arcanine: 1, Dragonair: 2, Rhydon: 3 });
    // the player's own: the partner at Red's heel is never asked about
    expect(world.auras.shown().some(([key]) => key === world.buddy)).toBe(false);
    // the party grows: no reload, the next frame is right
    while (g.party[0].level < 13) grantXp(g, g.party[0], g.party[0].xpNext, []);
    pass(g);
    expect(lit()).toEqual({ Dragonair: 1, Rhydon: 2 });
    // a strong one comes out of storage, and goes back
    g.party.push(createMonster('Mewtwo', 60));
    pass(g);
    expect(lit()).toEqual({});
    expect(deposit(g, 2).ok).toBe(true);
    pass(g);
    expect(lit()).toEqual({ Dragonair: 1, Rhydon: 2 });
    // out of sight is out of the list
    world.nearWild.pop();
    pass(g);
    expect(lit()).toEqual({ Dragonair: 1 });
  });
  test('a sleeper in the field; nobody else who merely stands there', () => {
    const { world, pass, lit } = stage(),
      g = game(8);
    const sleeper = { id: 'snorlax', sleepFlag: 'snorlax', species: 'Snorlax', obj: actor('Snorlax', 0.35), sight: 5 },
      onShow = { id: 'show', species: 'Chansey', obj: actor('Chansey', 0.35), sight: 5 },
      hidden = { id: 'snorlax-route12', sleepFlag: 'snorlax12', species: 'Snorlax', obj: actor('Snorlax', 0.35), sight: 5 };
    hidden.obj.visible = false;
    world.npcs = [sleeper, onShow, hidden, { id: 'person', sight: 3 }];
    world.scene.add(sleeper.obj, onShow.obj, hidden.obj);
    pass(g);
    expect(world.auras.shown().map(([key, tier]) => [key.id, tier])).toEqual([['snorlax', auraTier(sleeperLevel, 8)]]);
    expect(auraTier(sleeperLevel, 8)).toBe(2);
    expect(lit()).toEqual({ Snorlax: 2 });
  });
  test('the opponent of a fight by the level of the one on the stage, never the player’s own', () => {
    const { world, pass, lit } = stage(),
      g = game(8),
      own = actor('Onix'),
      foe = actor('Arcanine');
    own.userData.fieldName = 'Onix';
    foe.userData.fieldName = 'Arcanine';
    world.scene.add(own, foe);
    Object.assign(world.battle, { active: true, a: own, b: foe, foeLevel: 29 });
    g.battle = { enemy: createMonster('Gyarados', 60) }; // the rules are a turn ahead of the stage
    pass(g);
    expect(lit()).toEqual({ Arcanine: 2 });
    expect(world.auras.shown().some(([key]) => key === own)).toBe(false);
    g.party[0].level = 19; // it grew in the middle of the fight
    pass(g);
    expect(lit()).toEqual({});
    g.party[0].level = 8;
    world.battle.down.b = true; // it falls: the aura goes with it
    pass(g);
    expect(lit()).toEqual({});
    world.battle.down.b = false;
    foe.visible = false; // drawn into a ball
    pass(g);
    expect(lit()).toEqual({});
    foe.visible = true; // and out again
    pass(g);
    expect(lit()).toEqual({ Arcanine: 2 });
    world.battle.active = false;
    for (let i = 0; i < 90; i++) pass(g);
    expect(world.auras.shown()).toEqual([]);
  });
  test('the stage keeps the level of each SloppyMon a trainer sends out, as it comes out', () => {
    const run = Bun.spawnSync([process.execPath, 'tests/fixtures/aura-fight.case.js'], {
      cwd: join(import.meta.dir, '..'),
      stdout: 'pipe',
      stderr: 'pipe',
    });
    expect(run.exitCode, run.stderr.toString()).toBe(0);
    expect(JSON.parse(run.stdout.toString())).toEqual({
      start: { level: 18, foe: 'Pidgey', lit: {} },
      ahead: { level: 18, lit: {} },
      second: { level: 29, foe: 'Arcanine', lit: { Arcanine: 2 } },
      third: { level: 39, foe: 'Gyarados', lit: { Gyarados: 3 }, before: 0, own: false },
      grown: { lit: { Gyarados: 2 } },
      fallen: { lit: {} },
      left: { level: null, shown: [] },
    });
  }, 30000);
  test('the size of its body sets the size of the aura, from the smallest to the largest', () => {
    const auras = createAuras(false),
      scene = new T.Scene(),
      cam = camera(),
      small = actor('Caterpie'),
      large = actor('Onix');
    large.position.x = 12;
    scene.add(small, large);
    tick(auras, scene, cam, 1, () => {
      auras.show(small, small, 3, 'Caterpie');
      auras.show(large, large, 3, 'Onix');
    });
    const by = (g) => shellsOf(auras).find((m) => m.skeleton.bones[0] === bodyMeshes(g)[0]),
      width = (m) => (m.onBeforeRender({ getRenderTarget: () => null }), m.material.uniforms.uShape.value.x),
      a = by(small),
      b = by(large);
    expect(width(a)).toBeGreaterThan(0.03);
    expect(width(a)).toBeLessThan(0.3 * creatureSize('Caterpie').height + 0.03);
    expect(width(b)).toBeGreaterThan(width(a) * 2.5);
    expect(width(b)).toBeLessThan(0.45);
    expect(b.boundingSphere.radius).toBeGreaterThan(a.boundingSphere.radius * 3);
    expect(a.boundingSphere.center.x).toBeCloseTo(0, 5);
    expect(b.boundingSphere.center.x).toBeCloseTo(12, 5);
  });
});
