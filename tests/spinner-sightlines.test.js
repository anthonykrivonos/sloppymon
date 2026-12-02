import { test, expect } from 'bun:test';
import { Raycaster, Vector3, PerspectiveCamera } from 'three';
import { buildings } from '../src/atlas.js';
import { interiorFor } from '../src/interiors.js';
import { center, plans } from '../src/spinners/board.js';
import { spinnerView } from '../src/spinners/view.js';

// Cast through the real built room. A projected point can lie on-screen yet be hidden by a roof.
const corner = buildings.find(b => b.id === 'game-corner');
const rooms = Object.fromEntries([3, 4].map(n => {
  const room = interiorFor(corner, n); room.obj.updateMatrixWorld(true); return [n, room];
}));
function normalShot(p, aspect) {
  const eye = new Vector3(), aim = new Vector3();
  const c = new PerspectiveCamera(spinnerView(eye, aim, p.x, p.z), aspect, 0.12, 1000);
  c.position.copy(eye); c.lookAt(aim); c.updateMatrixWorld(); return c;
}
function visible(room, c, point) {
  const ndc = point.clone().project(c);
  if (Math.abs(ndc.x) >= 1 || Math.abs(ndc.y) >= 1 || ndc.z < -1 || ndc.z > 1) return false;
  const direction = point.clone().sub(c.position), length = direction.length();
  const ray = new Raycaster(c.position, direction.normalize(), c.near, length - 0.025);
  return ray.intersectObject(room.obj, true).length === 0;
}
for (const n of [3, 4]) {
  test(`B${n - 1}F: the real room cannot hide Red's head or torso above any traversable cell center`, () => {
    const room = rooms[n], blocked = [];
    plans[n].rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '#') return;
      const p = center(i,j), c = normalShot(p,390/844);
      if (![1,1.56].every(y=>visible(room,c,new Vector3(p.x,y,p.z)))) blocked.push([i,j]);
    }));
    expect(blocked).toEqual([]);
  });
}
test('first B2F arrow, first B3F turn and neighboring brakes are visible through mesh, not just inside the frustum', () => {
  for (const [floor, from, to] of [[3,[9,2],[8,2]], [4,[10,2],[10,3]], [4,[10,2],[9,2]], [3,[10,9],[9,9]]]) {
    const p=center(...from), glyph=center(...to), room=rooms[floor];
    for (const aspect of [1200/675,390/844,568/320]) {
      const c=normalShot(p,aspect);
      for (const [dx,dz] of [[0,0],[-0.18,0],[0.18,0],[0,0.20]])
        expect(visible(room,c,new Vector3(glyph.x+dx,.10,glyph.z+dz))).toBe(true);
    }
  }
});
