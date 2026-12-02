import { test, expect } from 'bun:test';
import * as T from 'three';
import { createSets, walkableGround } from '../src/setpieces.js';
import { buildings, localStreets, people, towns } from '../src/atlas.js';
import { sites } from '../src/expeditions.js';
import { fieldBook, noteDiscovery, studyList } from '../src/fieldbook.js';
import { createGame } from '../src/core/game.js';
// Use actual collision geometry and a tiny lettering-surface stub. No GPU or fake paths are used here.
function obstacles() {
  const old = globalThis.document;
  const ink = {
    fillRect() {},
    strokeRect() {},
    fillText() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  try {
    globalThis.document = { createElement: () => ({ getContext: () => ink }) };
    return createSets(new T.Scene(), false);
  } finally {
    if (old === undefined) delete globalThis.document;
    else globalThis.document = old;
  }
}
function flood(world, surf) {
  const x0 = -122,
    z0 = -128,
    w = 369,
    h = 370,
    visited = new Uint8Array(w * h),
    q = new Int32Array(w * h);
  const idx = (x, z) => x - x0 + (z - z0) * w,
    start = idx(0, 99);
  q[0] = start;
  visited[start] = 1;
  let write = 1;
  for (let i = 0; i < write; i++) {
    let key = q[i],
      cx = key % w,
      cz = Math.floor(key / w);
    for (const [x, z] of [
      [cx - 1, cz],
      [cx + 1, cz],
      [cx, cz - 1],
      [cx, cz + 1],
    ]) {
      if (x < 0 || z < 0 || x >= w || z >= h) continue;
      const j = x + z * w;
      if (visited[j]) continue;
      visited[j] = 2;
      if (!walkableGround(x + x0, z + z0, surf) || world.blocked(x + x0, z + z0)) continue;
      visited[j] = 1;
      q[write++] = j;
    }
  }
  return (x, z, r = 1.8) => {
    for (let a = Math.floor(x - r); a <= x + r; a++)
      for (let b = Math.floor(z - r); b <= z + r; b++)
        if (Math.hypot(x - a, z - b) < r && visited[idx(a, b)] === 1) return true;
    return false;
  };
}
test('actual solid-object and shoreline layout connects every mainland door and every surf-era expedition', () => {
  const sets = obstacles(),
    foot = flood(sets, false),
    surf = flood(sets, true);
  for (const b of buildings) {
    expect(surf(b.door.x, b.door.z), b.id + ' via Surf').toBe(true);
    expect(foot(b.door.x, b.door.z), b.id + ' on foot').toBe(b.town !== 'cinnabar');
    expect(sets.blocked(b.x, b.z), b.id + ' wall collision').toBe(true);
  }
  // Everyone outdoors can be walked up to; on Cinnabar, as with its doors, once Surf is learned.
  const island = towns.find((t) => t.id === 'cinnabar'),
    onIsland = (p) => Math.hypot(p.x - island.x, p.z - island.z) < island.r + 6;
  // A SloppyMon on show stands in its pen and is looked at over the fence, from up to 4 m.
  for (const p of people) {
    const near = p.species ? 3.8 : 2.2;
    expect(surf(p.x, p.z, near), p.id + ' via Surf').toBe(true);
    expect(foot(p.x, p.z, near), p.id + ' on foot').toBe(!onIsland(p));
  }
  for (const s of sites) expect(surf(s.x, s.z, 2), s.id).toBe(true);
});
test('a walking lane stays clear on both sides from the road to each route-service door', () => {
  const sets = obstacles();
  for (const b of buildings.filter((v) => v.look === 'underground' || v.id === 'day-care')) {
    const lane = localStreets.find((s) => s.ax === b.door.x && s.az === b.door.z),
      dx = lane.bx - lane.ax,
      dz = lane.bz - lane.az,
      len = Math.hypot(dx, dz);
    for (let i = 0; i <= 40; i++)
      for (const off of [-0.45, 0, 0.45]) {
        const x = lane.ax + (dx * i) / 40 + (off * dz) / len,
          z = lane.az + (dz * i) / 40 - (off * dx) / len;
        expect(walkableGround(x, z, false) && !sets.blocked(x, z), `${b.id}: ${x}, ${z}`).toBe(
          true,
        );
      }
  }
});
test('optional fieldwork, partner bond and chart discoveries survive save normalization; unknown keys do not', () => {
  const g = createGame(),
    f = fieldBook({
      moonFossil: 'helix',
      cut: true,
      bond: 999,
      discoveries: ['bad', 'ss-ticket', 'ss-ticket'],
      bad: 55,
    });
  expect(f.bond).toBe(255);
  expect(f.discoveries).toEqual(['ss-ticket']);
  expect(f.bad).toBeUndefined();
  noteDiscovery(g, f, -8.2, 203.9);
  expect(f.discoveries).toContain('cinnabar-lab');
  expect(fieldBook(JSON.parse(JSON.stringify(f)))).toEqual(f);
  expect(studyList(g, f)).toHaveLength(4);
  expect(fieldBook().bond).toBe(90);
});
test('the journal counts a legendary as recorded whether it was caught or knocked out, using the engine’s own flags', () => {
  const g = createGame(),
    f = fieldBook(),
    perches = () => studyList(g, f).at(-1);
  expect(perches()[1]).toContain('0 of 4');
  g.flags.zapdos = true; // knocked out, never caught
  expect(perches()[1]).toContain('1 of 4');
  g.dex.caught.push('Articuno');
  expect(perches()[1]).toContain('2 of 4');
  for (const site of sites.filter((s) => s.species)) g.flags[site.flag] = true;
  expect(perches()[2]).toBe(true);
});
