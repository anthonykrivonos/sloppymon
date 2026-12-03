// An in-memory *rule* journey, never a browser replay or campaign. Every ride uses the
// production collision and continuous mover. Walk destinations come from the independent
// future input driver. Only the starting midgame party is supplied; no key/Scope/quest wins.
import {
  createGame,
  createMonster,
  interact,
  battleAction,
  estimateDamage,
  MOVES,
  serialize,
  deserialize,
} from '../src/core/game.js';
import { towerStair } from '../src/lavender.js';
import { bindHideout } from '../src/hideout.js';
import { fieldBook } from '../src/fieldbook.js';
import { buildings } from '../src/atlas.js';
import { interiorFor } from '../src/interiors.js';
import { roomFree, roomSpeechClear } from '../src/roomwalk.js';
import { createSpinner, manualSpinnerStep } from '../src/spinners/motion.js';
import { b1Walk } from '../src/spinners/board.js';
import { spinnerEnvelope, spinnerStand, usesSpinnerLayout } from '../src/spinners/save.js';
import { spinnerRoutes } from './qa-spinners.js';
import { itemName } from '../src/locales/names/index.js';
const check = (v, msg) => {
  if (!v) throw Error(msg);
};
export async function ruleJourney() {
  let g = createGame(),
    f = fieldBook(),
    n = 1,
    p = { x: 0, z: 3 },
    r,
    drive = createSpinner(),
    face = 0.4,
    msg = '',
    saves = 0,
    dist = 0,
    rides = 0;
  interact(g, 'mart');
  interact(g, 'oak');
  g.party = [createMonster('Blastoise', 65)];
  g.dex.seen.push('Blastoise');
  g.dex.caught.push('Blastoise');
  const b = { ...buildings.find((b) => b.id === 'game-corner') },
    log = [],
    free = (x, z) => roomFree(r, x, z);
  const refresh = () => {
    const raw = interiorFor(b, n);
    r = b.roomView({ ...raw, cast: raw.cast.filter(b.present) }, n);
  };
  const cross = (s) => {
    n = s.floor;
    p = { ...s.arrive };
    drive.reset();
    refresh();
    check(free(p.x, p.z), 'Invalid stair landing ' + n);
    controller.arrived();
  };
  const controller = bindHideout({
    building: b,
    game: () => g,
    field: () => f,
    where: () => [b.id, n],
    battle: () => {},
    dialog: (who, text) => (msg = text),
    floorTo: cross,
    refresh,
    save: () => {
      saves++;
      return true;
    },
    sync: () => {},
  });
  refresh();
  const state = (label) =>
    log.push({
      label,
      floor: n,
      local: { ...p },
      key: !!g.flags.liftKey,
      scope: !!f.silphScope,
      boss: !!g.flags.hideoutBoss,
      pair: !!g.flags.hideoutPair,
      ghost: !!g.flags.towerSpirit,
      flute: !!g.flags.flute,
    });
  function step(ix = 0, iz = 0) {
    const k = Math.hypot(ix, iz);
    const old = { ...p };
    if (drive.active) {
      const m = drive.advance(p, 1 / 60, free, ix, iz);
      face = m.face;
      check(!m.blocked, 'Ride hit a solid');
    } else if (k && drive.mayWalk(ix, iz)) {
      const dx = ((ix / k) * 4) / 60,
        dz = ((iz / k) * 4) / 60;
      if (r.spinner) {
        if (manualSpinnerStep(r.spinner, drive, p, dx, dz, free, face)) rides++;
      } else {
        if ((n !== 2 || b1Walk(p, { x: p.x + dx, z: p.z })) && free(p.x + dx, p.z)) p.x += dx;
        if (free(p.x, p.z + dz)) p.z += dz;
      }
    } else drive.mayWalk(0, 0);
    const delta = Math.hypot(p.x - old.x, p.z - old.z);
    check(delta < 0.075 && free(p.x, p.z), 'Nonphysical movement');
    dist += delta;
  }
  async function walk(x, z, tol = 0.12) {
    for (let i = 0; i < 650; i++) {
      if (drive.active) return 'spinner-start';
      const dx = x - p.x,
        dz = z - p.z;
      if (Math.hypot(dx, dz) < tol) return;
      step(Math.abs(dx) > 0.04 ? Math.sign(dx) : 0, Math.abs(dz) > 0.04 ? Math.sign(dz) : 0);
    }
    throw Error('Blocked direct walk ' + [n, x, z, p.x, p.z]);
  }
  // Physical path to an interaction in a non-spinner room; centers alone do not prove an
  // actual stair prompt is in reach. Gate direction and line of sight are both respected.
  async function approach(obj, rad) {
    const grid = 0.16,
      ix = (t) => Math.round(t / grid),
      id = (x, z) => x + ',' + z,
      st = [ix(p.x), ix(p.z)],
      key = id(...st),
      prev = new Map([[key, null]]),
      queue = [st];
    let end = null;
    for (let i = 0; i < queue.length; i++) {
      const v = queue[i],
        q = { x: v[0] * grid, z: v[1] * grid };
      if (Math.hypot(q.x - obj.x, q.z - obj.z) < rad - 0.22 && roomSpeechClear(r, q, obj)) {
        end = v;
        break;
      }
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = [v[0] + a, v[1] + b],
          nk = id(...next),
          to = { x: next[0] * grid, z: next[1] * grid };
        if (!prev.has(nk) && free(to.x, to.z) && (n !== 2 || b1Walk(q, to))) {
          prev.set(nk, v);
          queue.push(next);
        }
      }
    }
    check(end, 'No route to ' + obj.prompt + ' in ' + n);
    const path = [];
    for (let v = end; v; v = prev.get(id(...v))) path.unshift(v);
    for (const v of path.slice(1)) await walk(v[0] * grid, v[1] * grid, 0.085);
  }
  // A prompt that names an item is matched with the item's name read from the catalog.
  const prompt = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  async function use(pattern, company = false) {
    const obj = (company ? r.cast : r.spots).find((v) =>
      pattern.test(company ? v.id || v.hideoutFight || v.role : v.prompt),
    );
    check(obj, 'Missing ' + pattern + ' on ' + n);
    const rad = company ? 2.2 : obj.reach || 1.6;
    if (!r.spinner) await approach(obj, rad);
    check(
      Math.hypot(p.x - obj.x, p.z - obj.z) < rad && roomSpeechClear(r, p, obj) && !drive.active,
      'Action out of reach ' + pattern,
    );
    const handled = controller.act(company ? 'company' : 'spot', obj);
    if (!handled && obj.action === 'floor') cross(obj);
  }
  const saveReload = () => {
    const enc = {
        room: b.id,
        floor: n,
        roomPos: { ...p },
        facing: face,
        ...spinnerEnvelope(b.id, n, p, face, drive),
      },
      save = { game: serialize(g), field: JSON.parse(JSON.stringify(f)), ...enc };
    g = deserialize(save.game);
    f = fieldBook(save.field);
    drive = createSpinner();
    refresh();
    p = spinnerStand(b.id, n, r, save.roomPos, save.spinnerLayout, g.flags, f) || save.roomPos;
    check(free(p.x, p.z), 'Bad Continue position');
    saves++;
  };
  function win(id) {
    check(g.battle?.opponentId === id, 'Expected ' + id);
    for (let i = 0; g.battle && i < 40; i++) {
      // The partner's hardest blow that takes one turn, as a player would press it.
      const mon = g.party[g.battle.active],
        worth = mon.moves.map((slot) =>
          !slot.pp || MOVES[slot.name].charge || MOVES[slot.name].recharge || MOVES[slot.name].explode
            ? -1
            : estimateDamage(mon, g.battle.enemy, slot),
        );
      battleAction(g, { type: 'move', index: Math.max(0, worth.indexOf(Math.max(...worth))) }, () => 0.46);
    }
    check(!g.battle, 'Unresolved fight');
    refresh();
  }
  const a = {
    walk,
    d: () => ({
      spinner: { ...drive.inspect(), modelYaw: face },
      localX: p.x,
      localZ: p.z,
    }),
    g: () => g,
    packet: () => ({ field: f }),
    assert: check,
    until: async (fn, label) => {
      for (let i = 0; !fn(); i++) {
        check(i < 900, label);
        step();
      }
    },
    pass: state,
  };
  const spins = spinnerRoutes(a);
  await use(/hideout:guard/, true);
  win('corner-poster-rocket');
  await use(/Check the poster/);
  await use(/Descend the hidden stairs/);
  await use(/^Down to B2F$/);
  check(n === 3, 'Did not reach B2F');
  state('poster and normal stairs; no key/Scope');
  await spins.b2Bank();
  await use(/Enter the lift/);
  await use(/Select B4F/);
  check(n === 7 && msg.includes(itemName('Lift Key')), 'Ride opened a locked lift'); // the refusal names the key
  saveReload();
  await use(/Leave the lift/);
  check(n === 3, 'Cab returned to wrong floor');
  await spins.b2Back();
  await use(/Down to B3F/);
  await spins.b3Key(true);
  await use(/Down to B4F storeroom/);
  state('wrong branch, stores branch and key-side stair; no item granted');
  await use(/hideout-key-rocket|hideout:key-keeper/, true);
  win('hideout-key-rocket');
  check(
    !g.flags.liftKey && r.spots.some((s) => s.action === 'hideout-key'),
    'Key automatically granted',
  );
  saveReload();
  await use(prompt(`Pick up the ${itemName('Lift Key')}`));
  state('west floor pickup');
  await use(/Up to B3F/);
  await spins.b3Back();
  await use(/Up to B2F/);
  await spins.b2Bank();
  await use(/Enter the lift/);
  await use(/Select B4F/);
  win('hideout-pair');
  await use(/hideout-giovanni/, true);
  battleAction(g, { type: 'move', index: 0 }, () => 0.46);
  saveReload();
  win('hideout-giovanni');
  saveReload();
  check(!f.silphScope && r.spots.some((s) => s.action === 'hideout-scope'), 'Lost pending Scope');
  state('east boss win; Scope still on floor');
  await use(prompt(`Pick up the ${itemName('Silph Scope')}`));
  saveReload();
  check(
    f.silphScope && !r.spots.some((s) => s.action === 'hideout-scope'),
    'Duplicate or missing Scope',
  );
  check(!g.flags.flute && !g.flags.towerSpirit, 'Celadon awarded Tower progress');
  state('east floor pickup; no Tower or Flute award');
  const got = towerStair(g, f);
  check(
    got.started && g.battle.enemy.species === 'Marowak',
    'Earned Scope not recognized by Tower gate',
  );
  return {
    kind: 'CPU-only rule/collision integration; no browser or input device',
    rides,
    walkedAndCarriedM: +dist.toFixed(2),
    saveOperations: saves,
    checkpoints: log,
    scopeIdentifies: 'Marowak',
    level: g.battle.enemy.level,
  };
}
if (import.meta.main)
  console.log(JSON.stringify(await ruleJourney(), null, 2));
