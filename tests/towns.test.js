import { expect, test } from 'bun:test';
import { buildings } from '../src/atlas.js';
import { footprints, makeBuilding } from '../src/art/scenery.js';

test('a building that is given a look fits the lot the plan gives it', () => {
  for (const b of buildings) {
    if (!b.look) continue;
    const size = footprints[b.look];
    // Only the kinds made for the town plans may be used as a look: their sizes are stated.
    expect(size, `${b.id}: "${b.look}" is not a kind with a stated footprint`).toBeDefined();
    expect(b.w, `${b.id} is ${b.w} m wide; ${b.look} needs ${size[0]}`).toBeGreaterThanOrEqual(
      size[0],
    );
    expect(b.d, `${b.id} is ${b.d} m deep; ${b.look} needs ${size[1]}`).toBeGreaterThanOrEqual(
      size[1],
    );
  }
});

test('every kind with a stated footprint stays inside it, door to the south', () => {
  for (const [kind, [w, d]] of Object.entries(footprints)) {
    const model = makeBuilding(kind, { town: 'pallet', label: 'Test' });
    model.updateMatrixWorld(true);
    let west = 0,
      east = 0,
      north = 0,
      south = 0;
    model.traverse((o) => {
      const at = o.geometry?.attributes.position;
      if (!at) return;
      for (let i = 0; i < at.count; i++) {
        const x = at.getX(i),
          y = at.getY(i),
          z = at.getZ(i),
          e = o.matrixWorld.elements,
          wx = e[0] * x + e[4] * y + e[8] * z + e[12],
          wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        west = Math.min(west, wx);
        east = Math.max(east, wx);
        north = Math.min(north, wz);
        south = Math.max(south, wz);
      }
    });
    // Eaves may overhang a little; the door steps may reach south of the lot.
    expect(east, kind).toBeLessThanOrEqual(w / 2 + 0.35);
    expect(west, kind).toBeGreaterThanOrEqual(-w / 2 - 0.35);
    expect(north, kind).toBeGreaterThanOrEqual(-d / 2 - 0.35);
    expect(south, kind).toBeLessThanOrEqual(d / 2 + 0.9);
  }
});
