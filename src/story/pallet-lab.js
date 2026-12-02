import * as T from 'three';
import { copy } from '../locales/story/index.js';

export function starterBall() {
  const g = new T.Group();
  for (const [angle, color] of [
    [0, '#ba453c'],
    [Math.PI / 2, '#fff5df'],
  ])
    g.add(
      new T.Mesh(
        new T.SphereGeometry(0.14, 16, 10, 0, 2 * Math.PI, angle, Math.PI / 2),
        new T.MeshStandardMaterial({ color }),
      ),
    );
  g.add(
    new T.Mesh(
      new T.CylinderGeometry(0.141, 0.141, 0.027, 16),
      new T.MeshStandardMaterial({ color: '#31373a' }),
    ),
  );
  return g;
}
// The room and model are cached. Recompute both physical and visible cast every time;
// hiding just the mesh would leave an invisible person blocking the path or offering dialogue.
export function dressLab(cached, flags) {
  const p = flags?.pallet,
    prior = p === 'grass' || p === 'catch';
  const room = {
    ...cached,
    npc: prior ? null : cached.npc,
    cast: cached.cast.filter((c) => c.role !== 'blue' || (p && p !== 'walking')),
    spots: cached.spots.map((s) =>
      s.action !== 'pallet-table'
        ? s
        : {
            ...s,
            prompt:
              p === 'table' ? copy('palletLab.tablePromptTake') : copy('palletLab.tablePromptLook'),
          },
    ),
  };
  room.patron.visible = room.ps.visible = !!room.npc;
  // Keep mutable story props off the shared baked building mesh (also used by the duel set).
  let ball = cached.palletBall;
  if (!ball) {
    ball = starterBall();
    ball.name = 'pallet:table-ball';
    ball.position.set(2.9, 0.8 + 0.03 + 0.14, -2.35); // tabletop + cradle + ball radius
    cached.palletBall = ball;
  }
  room.palletBall = ball;
  ball.visible = prior || p === 'table';
  return room;
}
