import { expect, test } from 'bun:test';
import * as T from 'three';
import { buildings } from '../atlas.js';
import { floorsOf, interiorFor, trainersIn } from '../interiors.js';
import { gymSet } from '../arena.js';
import { bake } from '../setpieces.js';
import { roomMaterial, SURF } from '../render/surfaces.js';
import {
  battleAction,
  createGame,
  createMonster,
  deserialize,
  interact,
  registerTrainer,
  serialize,
} from '../core/game.js';
import { Room } from './kit.js';
import { Hall } from './hall.js';

function inspect(g) {
  const { position, surf, flow, glow } = g.attributes;
  for (const [a, n] of [
    [surf, 4],
    [flow, 3],
    [glow, 1],
  ])
    if (a?.itemSize !== n || !(a.array instanceof Float32Array) || a.count !== position.count)
      throw Error('Missing per-vertex surface data');
  const kinds = new Set();
  for (let i = 0; i < position.count; i++) {
    const k = surf.getX(i),
      s = surf.getY(i),
      f = surf.getZ(i),
      solid = surf.getW(i),
      e = glow.getX(i),
      l = flow.getX(i) ** 2 + flow.getY(i) ** 2 + flow.getZ(i) ** 2;
    if (!(
      k !== SURF.clay &&
      ids.has(k) &&
      s > 0 &&
      f >= 0 &&
      f <= 1 &&
      solid >= 0 &&
      solid <= 1 &&
      e >= 0 &&
      e <= 1 &&
      (l === 0 || Math.abs(l - 1) < 1e-5)
    ))
      throw Error(`Invalid surface at vertex ${i}: ${[k, s, f, solid, e, l]}`);
    kinds.add(k);
  }
  return kinds;
}
const ids = new Set(Object.values(SURF));
test('every authored walkable floor has physical substrates, with no untagged vertices', () => {
  const checked = new Set();
  for (const b of buildings)
    for (let f = 1; f <= floorsOf(b); f++) {
      const root = interiorFor(b, f).obj;
      if (checked.has(root)) continue;
      checked.add(root);
      const body = root.getObjectByName('room:matte');
      expect(root.userData.triangles, `${b.id}:${f}`).toBeLessThan(45000);
      expect(root.userData.draws, `${b.id}:${f}`).toBeLessThan(16);
      const physical = roomMaterial();
      expect(body.material.onBeforeCompile, b.id).toBe(physical.onBeforeCompile);
      expect(body.material.onBeforeRender, b.id).toBe(physical.onBeforeRender);
      expect(body.material.customProgramCacheKey(), b.id).toBe(physical.customProgramCacheKey());
      expect(body.castShadow && body.receiveShadow, b.id).toBe(true);
      expect(inspect(body.geometry).size, `${b.id}:${f}`).toBeGreaterThan(2);
      root.traverse((m) => {
        if (!m.isMesh) return;
        if (m !== body) inspect(m.geometry);
        const a = m.geometry.attributes;
        for (const name of ['outlook', 'plumeUV', 'plumeOrigin', 'uv'])
          if (a[name]) expect(a[name].count, `${b.id}:${f} ${name}`).toBe(a.position.count);
      });
    }
});
test('grain follows both the primitive and its room transform, including the unlit-colour battle bake', () => {
  function part(r) {
    r.at(0, 0, 0, Math.PI / 2, () =>
      r.rect('#887058', 0, 0, 3, 2, 0.04, { stock: 'board', flow: [1, 0, 0] }),
    );
    r.rod('#9b8056', [0, 0.5, 0], [1.1, 0.5, 0], 0.05, { stock: 'endgrain', flow: [0, 1, 0] });
  }
  const r = new Room();
  part(r);
  const g = r.build().geometry;
  const check = (geo) => {
    const { surf: s, flow: d } = geo.attributes;
    let boards = 0,
      rods = 0;
    for (let i = 0; i < s.count; i++) {
      if (s.getX(i) !== SURF.wood) continue;
      if (s.getY(i) > 0.1) {
        if (Math.abs(d.getZ(i) + 1) > 0.00001) throw Error('Floor grain did not turn');
        boards++;
      } else {
        if (Math.abs(d.getX(i) - 1) > 0.00001) throw Error('Leg grain did not turn');
        rods++;
      }
    }
    expect(rods).toBeGreaterThan(0);
    return boards;
  };
  expect(check(g)).toBe(4);
  const wire = new Room();
  wire.pipe(
    '#888888',
    [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
    ],
    0.02,
    { stock: 'brushed', seg: 6, steps: 12 },
  );
  const wires = wire.build().geometry.attributes.flow;
  expect(wires.getX(0)).toBeGreaterThan(0.9);
  expect(wires.getZ(wires.count - 1)).toBeGreaterThan(0.9);
  const h = new Hall(),
    hall = new T.Group();
  part(h);
  h.shadow(-0.6, 0, 0.5, 1);
  h.into(hall);
  const baked = bake(hall);
  expect(check(baked)).toBe(4); // A contact decal must no longer subdivide or repaint the board.
  inspect(baked);
});
test('the hall actually sent to the baker retains light sources and substrates', () => {
  const group = new T.Group(),
    light = gymSet(group, 'vermilion', { room: 'gym-vermilion', trainer: 'lt. surge' }),
    g = bake(group),
    k = inspect(g);
  expect(k.has(SURF.metal)).toBe(true);
  expect(k.has(SURF.plaster)).toBe(true);
  expect(g.attributes.glow.array.some((x) => x > 0)).toBe(true);
  expect(g.attributes.glow.array.some((x) => x === 0)).toBe(true);
  expect(light.isMesh).toBe(true);
  inspect(light.geometry);
});
test('Koichi awards exactly his one named partner, including with a full party and after reloading', () => {
  const b = buildings.find((b) => b.id === 'fighting-dojo'),
    ts = trainersIn(b),
    master = ts.find((t) => t.id === 'dojo:koichi');
  expect(ts.filter((t) => t.gift)).toEqual([master]);
  expect(master.gift).toEqual({ species: 'Hitmonlee', level: 22 });
  registerTrainer(master);
  expect(interiorFor(b, 1).cast.find((c) => c.id === master.id).gift).toEqual(master.gift);
  for (const full of [false, true]) {
    const s = createGame();
    s.flags.dex = true;
    s.party = [createMonster('Ickatchu', 65)];
    if (full) while (s.party.length < 6) s.party.push(createMonster('Pidgey', 5));
    interact(s, master.id);
    for (let i = 0; i < 40 && s.battle; i++) battleAction(s, { type: 'move', index: 0 }, () => 0.5);
    expect(s.battle).toBeNull();
    const t = deserialize(serialize(s));
    expect(interact(t, master.id).beaten).toBe(true);
    const matches = (xs) => xs.filter((x) => x.species === master.gift.species).map((x) => x.level);
    expect(matches(t.party)).toEqual(full ? [] : [22]);
    expect(matches(t.box)).toEqual(full ? [22] : []);
  }
});
