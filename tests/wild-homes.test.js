import { expect, test } from 'bun:test';
import * as T from 'three';
import { createSets } from '../src/setpieces.js';
import { people } from '../src/atlas.js';
import { trailResidents, wildFooting, settleBroadStance } from '../src/world.js';
import { makeCreature } from '../src/art/actors.js';
import { fitCreature } from '../src/scale.js';
import { actorContact } from '../src/field-contact.js';
import { settleWildHomes, advanceWildlife } from '../src/wild-behavior.js';
test('placed wild residents can stand on their actual terrain, outside town refuges and solid scenery', () => {
  const old = globalThis.document;
  const ctx = {
    fillRect() {},
    strokeRect() {},
    fillText() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  let sets;
  try {
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
    sets = createSets(new T.Scene(), true);
  } finally {
    if (old) globalThis.document = old;
    else delete globalThis.document;
  }
  const free = (e, x, z) => wildFooting(sets, people, e, x, z);
  const original = trailResidents(),
    herd = settleWildHomes(trailResidents(), free);
  expect(herd.length).toBe(original.length);
  // The broadest resident that walks (an Onix lived here until Mt. Moon had its own habitat).
  const rock = herd.find((e) => e.species === 'Lickitung'),
    p = new T.Vector3();
  rock.obj = makeCreature('Lickitung', { detail: 0.55 });
  fitCreature(rock.obj, 'Lickitung');
  rock.obj.position.set(rock.x, settleBroadStance(rock, rock.x, rock.z), rock.z);
  rock.obj.updateMatrixWorld(true);
  let deepest = Infinity,
    blocked = 0;
  rock.obj.traverse((m) => {
    if (!m.isMesh || m.userData.actorCoat) return;
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld);
      deepest = Math.min(deepest, p.y - actorContact(p.x, p.z));
      if (sets.blocked(p.x, p.z, 0.01, p.y)) blocked++;
    }
  });
  expect(deepest).toBeGreaterThan(-0.006);
  expect(deepest).toBeLessThan(0.01);
  expect(blocked).toBe(0);
  expect(new Set(herd.map((e) => e.identity)).size).toBe(herd.length);
  for (const e of herd) {
    expect(free(e, e.x, e.z), e.identity).toBe(true);
    expect(e.temperament).toBe(original.find((o) => o.key === e.key).temperament);
  }
  expect(herd.filter((e) => e.species === 'Mankey').map((e) => e.temperament)).toEqual(
    expect.arrayContaining(['Bold', 'Calm']),
  );
  for (const e of herd) {
    const p = { x: e.x + 2, z: e.z };
    for (let i = 0; i < 50; i++) {
      advanceWildlife([e], p, 1 / 30, (i + 1) / 30, free);
      expect(free(e, e.x, e.z), e.identity).toBe(true);
    }
  }
});
