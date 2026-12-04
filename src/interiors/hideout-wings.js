// Original compact hideout rooms. Logical B4F is split at the impassable dividing wall;
// neither a sight line nor a stale interaction can reach from the storeroom into the office.
import { Room } from './kit.js';
import { spinnerFloor } from './spinner-floor.js';
import { landing } from '../spinners/board.js';
import { shell, tiles, ink, FLOOR } from './shell.js';
import { captureBall, table, stool } from './props.js';
import { stairwell } from './homes.js';
import { lift, rocketBanner } from './silph.js';
import { copy } from '../locales/world/index.js';
const wall = {
  upper: '#89929a',
  dado: '#4e5a67',
  rail: '#ac3136',
  base: '#252c36',
  cap: '#68727c',
};
const north = -5.3,
  hw = 7;
function store(r, x, z) {
  for (let i = 0; i < 2; i++) {
    const y = i * 0.87;
    r.box(ink('#927149'), x, y, z, 1.1, 0.83, 0.92, { r: 0.035 });
    for (const dx of [-0.39, 0.39])
      r.box(ink('#494c50'), x + dx, y, z + 0.465, 0.06, 0.83, 0.032, { stock: 'brushed' });
  }
  r.solid(x, z, 1.12, 0.94);
  r.shadow(x, z, 1.3, 1, { a: 0.28 });
}
function stair(r, side, to, prompt, arrive) {
  const x = side * 5.8;
  stairwell(r, Math.min(x - 1, x + 1), Math.max(x - 1, x + 1), north, -2.9, 4.45, wall, side, {
    down: to > 2,
  });
  r.stairs(prompt, x, -2.7, to, arrive, { announce: true, h: 2.2 });
}
function role(r, name, look, x, z, fight, words, castPerson) {
  r.company(name, look, x, z, 0, words);
  Object.assign(r.cast.at(-1), {
    hideoutFight: fight,
    ...(castPerson ? { castPerson } : { id: 'hideout:key-keeper' }),
  });
}
export function showPiece(room, tag, make) {
  const part = new Room();
  make(part);
  const model = part.build();
  model.name = 'hideout:' + tag;
  model.userData.hideoutPart = tag;
  model.visible = false;
  room.obj.add(model);
  return room;
}
export function entranceSteps(room) {
  return showPiece(room, 'stairs', (r) => {
    const x = 6.19,
      z = -3.15;
    r.rect(ink('#23272c', 'up'), x, z, 0.91, 1.42, FLOOR + 0.014);
    for (let i = 0; i < 5; i++)
      r.rect(
        ink(i % 2 ? '#68747b' : '#9ba2a5', 'up'),
        x,
        z - 0.51 + i * 0.21,
        0.79,
        0.08,
        FLOOR + 0.023,
      );
  });
}
function pickup(room, tag, x, z) {
  return showPiece(room, tag, (r) => {
    r.blot(x, z, 0.29, { a: 0.27 });
    captureBall(r, x, 0.36, z, 0.31, { turn: -0.12 });
  });
}
export function hideoutWing(n) {
  if(n===3 || n===4) return spinnerFloor(n);
  const r = new Room(),
    cab = n === 7,
    w = cab ? 3.45 : hw,
    back = cab ? -2.65 : north,
    front = cab ? 2.35 : 5.28;
  shell(r, { w: w * 2, north: back, h: cab ? 3.45 : 4.45, dadoH: 1.03, wall });
  tiles(r, {
    x0: -w,
    x1: w,
    z0: back,
    z1: cab ? 3.2 : 6.6,
    size: 0.9,
    cols: cab ? ['#8c9295', '#90979a'] : ['#8f9ba2', '#929ca1'],
    grout: '#57626c',
  });
  const label = {
    5: 'B4F · West storeroom',
    6: 'B4F · East office',
    7: 'Lift',
  }[n];
  if (!cab) rocketBanner(r,0,1.25,3.6,north,1.15);
  if (n === 5) {
    const p=landing(4,'key');
    stair(r,-1,4,copy('hideoutWings.storeroomStairsUp'),[p.x,p.z]);
    role(r, 'Rocket', 'rocket', 2.1, -2.0, 'hideout-key-rocket', copy('hideoutWings.storeroomRocket'));
    r.use(copy('hideoutWings.liftKeyPrompt'), 0.65, -2.0, 'Lift Key', copy('hideoutWings.liftKeyText'), {
      action: 'hideout-key',
      hideoutWhen: 'key-drop',
      reach: 1.45,
      h: 0.83,
    });
    for (const [x, z] of [
      [-2.9, -3.6],
      [-1.6, -3.6],
      [4.7, 1.6],
      [3.35, 1.6],
    ])
      store(r, x, z);
  } else if (n === 6) {
    lift(r, -4.2, north);
    r.stairs(copy('hideoutWings.officeLiftPrompt'), -4.2, -4.45, 7, [0, 1.2], { announce: true });
    table(r, 3.65, -3.65, 2.2, 1.15, 0.85, { top: '#694c39' });
    stool(r, 4.88, -3.3, { col: '#8f3a34' });
    r.rect(ink('#854044', 'up'), 1.2, -1.0, 2.6, 5.7, FLOOR + 0.004);
    role(r, 'Rocket', 'jessie', -0.9, 1.2, 'hideout-pair', copy('hideoutWings.officeJessie'), 'jessie');
    role(r, 'Rocket', 'james', 2.25, 1.05, 'hideout-pair', copy('hideoutWings.officeJames'), 'james');
    role(
      r,
      'Giovanni',
      'giovanni',
      1.25,
      -2.75,
      'hideout-giovanni',
      copy('hideoutWings.officeGiovanni'),
      'giovanni',
    );
    r.use(copy('hideoutWings.silphScopePrompt'), 1.25, -3.43, 'Silph Scope', copy('hideoutWings.silphScopeText'), {
      action: 'hideout-scope',
      hideoutWhen: 'scope-drop',
      reach: 1.55,
      h: 0.83,
    });
  } else if (cab) {
    for (const [i, to, title, arrive] of [
      [-1, 2, 'B1F', [-3.9, -3.9]],
      [0, 3, 'B2F', [landing(3,'lift').x,landing(3,'lift').z]],
      [1, 6, 'B4F', [0, 2.9]],
    ]) {
      const x = i * 2.0;
      r.box(ink('#252f37'), x, 0.9, back + 0.07, 0.6, 0.65, 0.08, { r: 0.045, stock: 'brushed' });
      for (let j = 0; j < (to === 6 ? 4 : to - 1); j++)
        r.box(
          ink('#f0ba69', 'raw', 1.3),
          x - 0.16 + j * 0.105,
          1.08,
          back + 0.12,
          0.055,
          0.25,
          0.025,
          { m: 'glow' },
        );
      // A floor chosen at the panel is a ride: the lift rattles and its bell sounds (src/main.js).
      r.stairs(copy('hideoutWings.liftSelect', { floor: title }), x, back + 0.35, to, arrive, {
        reach: 1.35,
        announce: true,
        h: 1.6,
        lift: true,
      });
    }
    r.use(copy('hideoutWings.liftLeavePrompt'), 0, 2.0, copy('hideoutWings.liftDoorName'), copy('hideoutWings.liftLeaveText'), {
      action: 'lift-back',
      reach: 1,
      h: 1,
    });
  }
  const room = {
    obj: r.build(),
    solids: r.solids,
    label: 'Rocket Hideout · ' + label,
    bounds: { minX: -w + 0.5, maxX: w - 0.5, minZ: back + 0.5, maxZ: front },
  };
  if (n === 5) return pickup(room, 'key-drop', 0.65, -2);
  if (n === 6) return pickup(room, 'scope-drop', 1.25, -3.43);
  return room;
}
