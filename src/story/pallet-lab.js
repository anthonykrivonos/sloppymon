import { ballParts, looseBall } from '../art/loose-ball.js';
import { copy } from '../locales/story/index.js';

export function starterBall() {
  return looseBall(ballParts(0.14, { seg: 16, shell: '#fff5df', ink: '#31373a', dot: '#ba453c' }));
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
