// The spot, played without a browser (src/spot.js, src/walk-up.js, docs/TRAINER-SIGHT.md):
// every trainer of the game sees a player in their lane, walks over on real ground and the
// fight begins, or they call from where the ground stops them; and nothing unfair happens.
import { expect, test } from 'bun:test';
import { createGame } from '../src/core/game.js';
import { SPOT, createSpot, unseen } from '../src/spot.js';
import { SAFE, approaches, headingsOf, sees, sightOf } from '../src/trainer-sight.js';
import { routeTo, standPoint, walkAlong } from '../src/walk-up.js';
import { roomFree } from '../src/roomwalk.js';
import { fieldStage, roomStages } from './fixtures/sight-world.js';

const DT = 1 / 30;
/** A game around the director: the same calls src/main.js answers, written down. */
function stage({ env, cast, player, state, area = 'field' }) {
  const log = [],
    s = {
      env,
      cast,
      player,
      state,
      area,
      log,
      held: false,
      talking: false,
      facing: 0,
      marks: 0,
      fights: [],
      blocked: null,
    };
  s.spot = createSpot({
    player: () => s.player,
    area: () => s.area,
    env: () => s.env,
    state: () => s.state,
    watchers: () => s.cast.map((c) => ({ who: c, actor: c })),
    hold(on) {
      s.held = on;
      log.push(on ? 'hold' : 'release');
    },
    turn(angle) {
      s.facing = angle;
    },
    mark(scene) {
      if (scene) s.marks++;
      s.mark = scene;
    },
    cue: (scene) => log.push(`cue:${scene.kind}`),
    say(scene) {
      log.push(`speak:${scene.who.id}`);
      s.talking = true;
      return true;
    },
    speaking: () => s.talking,
    duel(scene) {
      log.push(`fight:${scene.who.id}`);
      s.fights.push(scene.who.id);
    },
  });
  s.frame = (dt = DT) => s.spot.step(dt, s.blocked);
  s.run = (seconds) => {
    for (let t = 0; t < seconds; t += DT) s.frame();
  };
  return s;
}
const ready = () => {
  const g = createGame();
  g.flags.dex = true;
  return g;
};
/** A place in a trainer's lane where a player can stand and is seen, the farthest first. */
function seenPoint(a, cfg, env, free) {
  for (const h of headingsOf(a).slice(0, 1))
    for (let d = cfg.range - 0.1; d > 0.9; d -= 0.1)
      for (const l of [0, 0.2, -0.2, 0.4, -0.4]) {
        const p = { x: a.x + Math.sin(h) * d + Math.cos(h) * l, z: a.z + Math.cos(h) * d - Math.sin(h) * l };
        if (free(p.x, p.z) && sees(a, h, p, cfg, env)) return { p, h };
      }
  return null;
}
/**
 * Walks one trainer's whole scene: the player steps into the lane, is held, the trainer
 * walks, speaks, the fight begins; then, beaten, the trainer walks home. Returns what happened.
 */
function play(a, env, free, others, area) {
  const cfg = sightOf(a, env.indoors),
    found = seenPoint(a, cfg, env, free);
  if (!found) return { id: a.id, lane: false };
  const { p, h } = found,
    home = { x: a.x, z: a.z },
    // Beside the lane first: a metre and a half off it, where nobody looks.
    off = { x: p.x + Math.cos(h) * (cfg.half + 1), z: p.z - Math.sin(h) * (cfg.half + 1) },
    s = stage({ env, cast: others, player: { ...off }, state: ready(), area });
  // Turners face their first way at a time of the test's choosing: hold them still.
  s.run(SPOT.grace + 0.3);
  expect(s.spot.busy, `${a.id} beside the lane`).toBe(false);
  // Into the lane. Whoever of the cast sees the player first has the scene; it is `a` unless a
  // neighbour is nearer.
  s.player.x = p.x;
  s.player.z = p.z;
  let frames = 0,
    began = null,
    step = 0,
    foul = 0,
    walked = 0,
    was = { x: a.x, z: a.z };
  const limit = (SPOT.bang + SPOT.walk + SPOT.turn + 0.5) / DT;
  while (frames++ < limit + 90) {
    s.frame();
    if (!began && s.spot.scene) {
      began = s.spot.scene;
      was = { x: began.actor.x, z: began.actor.z };
    }
    if (!began) {
      if (frames > 90) break; // a turner may be looking the other way for a moment
      continue;
    }
    const actor = began.actor,
      d = Math.hypot(actor.x - was.x, actor.z - was.z);
    step = Math.max(step, d);
    walked += d;
    if (d > 0 && !env.free(actor.x, actor.z, actor)) foul++;
    was = { x: actor.x, z: actor.z };
    if (s.talking) break;
  }
  if (!began) return { id: a.id, lane: true, began: false };
  const who = began.who.id,
    actor = began.actor,
    reach = Math.hypot(actor.x - s.player.x, actor.z - s.player.z),
    called = began.called,
    seconds = frames * DT,
    heldAtSpeech = s.held;
  // The line is read; the window closes; the fight begins on the next frame.
  s.talking = false;
  s.frame();
  const fights = [...s.fights];
  // Won: they walk home on their own feet, and the player is free meanwhile.
  s.state.beaten.push(who);
  let back = 0,
    backStep = 0,
    post = { x: actor.x, z: actor.z };
  while (s.spot.away.size && back++ < 20 / DT) {
    s.frame();
    backStep = Math.max(backStep, Math.hypot(actor.x - post.x, actor.z - post.z));
    post = { x: actor.x, z: actor.z };
  }
  return {
    id: a.id, who, lane: true, began: true, seconds, step, foul, walked, reach, called, heldAtSpeech, fights,
    log: s.log, home: Math.hypot(actor.x - (who === a.id ? home.x : actor.x), actor.z - (who === a.id ? home.z : actor.z)),
    stuck: s.spot.away.size > 0, backStep, face: actor.face, pace: actor.pace, speed: env.speed, p, s,
  };
}
function judge(r, env) {
  expect(r.lane, `${r.id} has a lane somebody can stand in`).toBe(true);
  expect(r.began, `${r.id} sees a player in the lane`).toBe(true);
  // Bounded: the mark, the walk, the turn. Never longer, whatever the ground.
  expect(r.seconds, `${r.id} time`).toBeLessThanOrEqual(SPOT.bang + SPOT.walk + SPOT.turn + 0.2);
  // A walk: no frame moves them further than their pace allows, and every step is on ground
  // somebody can stand on.
  expect(r.step, `${r.id} step`).toBeLessThanOrEqual(r.speed * DT + 1e-6);
  expect(r.foul, `${r.id} steps on blocked ground`).toBe(0);
  // They end a pace in front of the player, or they call from where they had to stop.
  if (!r.called) expect(r.reach, `${r.id} reach`).toBeLessThan(env.pace + 0.6);
  expect(r.reach, `${r.id} stands off`).toBeGreaterThan(0.7);
  // Held from the mark to the first word and no longer; one line, one fight.
  expect(r.log.filter((l) => l === 'hold')).toHaveLength(1);
  expect(r.heldAtSpeech, `${r.id} released for the line`).toBe(false);
  expect(r.log.indexOf('hold')).toBeLessThan(r.log.indexOf(`speak:${r.who}`));
  expect(r.log.indexOf('release')).toBeLessThan(r.log.indexOf(`speak:${r.who}`));
  expect(r.fights, `${r.id} one fight`).toEqual([r.who]);
  expect(r.log.filter((l) => l.startsWith('cue:'))).toEqual(['cue:challenge']);
  expect(r.backStep, `${r.id} walks home`).toBeLessThanOrEqual(r.speed * DT + 1e-6);
  if (!r.stuck) {
    expect(r.home, `${r.id} back at the post`).toBeLessThan(1e-6);
    expect(r.pace).toBe(0);
  }
}

test('every trainer of the routes: the spot ends in the fight or the call, in bounded time, on real ground', () => {
  const { npcs, env } = fieldStage(),
    walkers = npcs.filter(approaches),
    people = npcs.filter((n) => !n.species);
  let called = 0,
    reached = 0,
    stuck = 0,
    farthest = 0;
  for (const a of walkers) {
    // Each from a fresh field: the last one's walk does not move this one's neighbours.
    const fresh = fieldStage(),
      me = fresh.npcs.find((n) => n.id === a.id),
      r = play(me, fresh.env, (x, z) => fresh.env.free(x, z, null), fresh.npcs.filter((n) => !n.species), 'field');
    judge(r, fresh.env);
    r.called ? called++ : reached++;
    if (r.stuck) stuck++;
    farthest = Math.max(farthest, r.walked);
  }
  expect(walkers).toHaveLength(80);
  expect(people.length).toBeGreaterThan(100);
  // On open roads nearly everybody gets there, and everybody gets home.
  expect(reached).toBeGreaterThanOrEqual(78);
  expect(called + reached).toBe(80);
  expect(stuck).toBe(0);
  expect(farthest).toBeLessThan(2.6 * SPOT.walk + 0.1);
}, 120000);

test('every trainer of the gyms, the dojo and Silph: the same in their rooms', () => {
  let n = 0;
  for (const stage of roomStages()) {
    for (const t of stage.trainers) {
      const fresh = roomStages().find((s) => s.b === stage.b && s.floor === stage.floor),
        me = fresh.room.cast.find((c) => c.id === t.id),
        r = play(me, fresh.env, (x, z) => roomFree(fresh.room, x, z), fresh.room.cast.filter((c) => c.team), `${stage.b.id}:${stage.floor}`);
      judge(r, fresh.env);
      n++;
    }
  }
  expect(n).toBe(38);
}, 120000);

// A made-up strip of ground: a trainer at the south end facing north, the player four metres
// up the lane, and whatever is put between them.
function strip({ gap = null, wall = null } = {}) {
  const env = {
    indoors: false,
    pace: 1.15,
    speed: 2.6,
    clear: () => true,
    free: (x, z) =>
      Math.abs(x) < 3 && !(gap && z < gap[1] && z > gap[0]) && !(wall && Math.abs(z - wall.z) < 0.4 && Math.abs(x - wall.x) < wall.w / 2 + 0.3),
    step: () => true,
  };
  const trainer = { id: 'strip-lass', role: 'lass', rot: Math.PI, x: 0, z: 0, team: [['Pidgey', 5]], text: 'Hey!' };
  return { env, trainer };
}
function spotOn(env, cast, player = { x: 2.5, z: -4 }, state = ready()) {
  const s = stage({ env, cast, player, state });
  s.run(SPOT.grace + 0.2);
  return s;
}

test('water, a ledge or a wall in the way: they stop where they can and call their line from there', () => {
  // A band of water across the lane: there is no way round it.
  const { env, trainer } = strip({ gap: [-2.6, -1.4] }),
    s = spotOn(env, [trainer]);
  s.player.x = 0;
  s.frame();
  expect(s.spot.scene?.who).toBe(trainer);
  let frames = 0;
  while (!s.talking && frames++ < 400) s.frame();
  expect(s.talking, 'it never hangs').toBe(true);
  expect(frames * DT).toBeLessThan(SPOT.bang + SPOT.walk + SPOT.turn + 0.2);
  expect(s.spot.scene.called).toBe(true);
  // They walked to the water's edge and no further.
  expect(trainer.z).toBeLessThan(-0.6);
  expect(trainer.z).toBeGreaterThan(-1.45);
  expect(env.free(trainer.x, trainer.z)).toBe(true);
  s.talking = false;
  s.frame();
  expect(s.fights).toEqual(['strip-lass']);
  // A ledge is ground one may stand on either side of and not step across.
  const ledge = strip();
  ledge.env.step = (ax, az, bx, bz) => (az > -2) === (bz > -2);
  const t = spotOn(ledge.env, [ledge.trainer]);
  t.player.x = 0;
  for (let i = 0; i < 400 && !t.talking; i++) t.frame();
  expect(t.talking).toBe(true);
  expect(t.spot.scene.called).toBe(true);
  expect(ledge.trainer.z).toBeGreaterThan(-2.01);
});

test('a small thing in the way is walked round, on foot, and they still arrive', () => {
  const { env, trainer } = strip({ wall: { x: 0, z: -2, w: 1.2 } }),
    s = spotOn(env, [trainer]);
  s.player.x = 0;
  let widest = 0,
    step = 0,
    was = { x: 0, z: 0 },
    turned = 0,
    face = null;
  for (let i = 0; i < 400 && !s.talking; i++) {
    s.frame();
    widest = Math.max(widest, Math.abs(trainer.x));
    step = Math.max(step, Math.hypot(trainer.x - was.x, trainer.z - was.z));
    was = { x: trainer.x, z: trainer.z };
    if (face !== null) turned = Math.max(turned, Math.abs(Math.atan2(Math.sin(trainer.face - face), Math.cos(trainer.face - face))));
    face = trainer.face;
  }
  expect(s.spot.scene.called).toBe(false);
  expect(widest).toBeGreaterThan(0.8);
  expect(step).toBeLessThanOrEqual(env.speed * DT + 1e-6);
  // They turn into each stretch of the way; they do not snap round.
  expect(turned).toBeLessThan(0.35);
  expect(Math.hypot(trainer.x - s.player.x, trainer.z - s.player.z)).toBeLessThan(env.pace + 0.2);
  // And face the player at the end, as the player faces them.
  expect(Math.cos(trainer.face - Math.atan2(s.player.x - trainer.x, s.player.z - trainer.z))).toBeCloseTo(1, 3);
  expect(Math.cos(s.facing - Math.atan2(trainer.x - s.player.x, trainer.z - s.player.z))).toBeCloseTo(1, 3);
});

test('the way: straight where it is open, never through what is in it, never longer than its limit', () => {
  const { env } = strip({ wall: { x: 0, z: -2, w: 1.2 } }),
    from = { x: 0, z: 0 },
    route = routeTo(from, { x: 0, z: -4 }, env, null);
  expect(route.reached).toBe(true);
  expect(route.points[0]).toEqual([0, 0]);
  expect(route.points.at(-1)).toEqual([0, -4]);
  expect(route.length).toBeGreaterThan(4);
  expect(route.length).toBeLessThan(5.6);
  const open = strip().env,
    direct = routeTo(from, { x: 1, z: -4 }, open, null);
  expect(direct.points).toHaveLength(2);
  expect(direct.length).toBeCloseTo(Math.hypot(1, 4), 5);
  // A limit shorter than the way: the walk ends where the limit does.
  const short = routeTo(from, { x: 0, z: -4 }, open, null, { limit: 2 });
  expect(short.reached).toBe(false);
  expect(short.length).toBeLessThanOrEqual(2.01);
  // Where the player is hemmed in there is nowhere to stand in front of them.
  expect(standPoint(from, { x: 0, z: -4 }, { ...open, free: () => false }, null)).toBe(null);
  expect(standPoint(from, { x: 0, z: -4 }, open, null)).toEqual({ x: 0, z: expect.closeTo(-2.85, 5) });
  // The walk itself: at its pace, and done exactly at the end.
  const walker = { x: 0, z: 0 },
    walk = walkAlong(walker, direct, 2.6, Math.PI);
  let t = 0;
  while (!walk.step(DT) && t < 10) t += DT;
  expect(t).toBeCloseTo(direct.length / 2.6, 1);
  expect([walker.x, walker.z]).toEqual([1, -4]);
  expect(walk.pace).toBeLessThanOrEqual(2.6 + 1e-9);
});

test('never unfair: each thing that keeps the player from being stopped', () => {
  const clear = { playing: true };
  expect(unseen(clear)).toBe(null);
  expect(unseen({})).toBe('idle');
  for (const [fact, why] of [
    ['battle', 'fight'],
    ['staged', 'fight'],
    ['entry', 'fight'],
    ['locked', 'scene'],
    ['modal', 'menu'],
    ['photo', 'photo'],
    ['opening', 'opening'],
    ['pending', 'opening'],
    ['riding', 'ride'],
    ['treatment', 'treatment'],
    ['scene', 'evolution'],
    ['waterborne', 'water'],
    ['fainted', 'fainted'],
  ]) {
    expect(unseen({ ...clear, [fact]: true }), fact).toBe(why);
    // And the director does nothing while it holds, with the player in the middle of a lane.
    const { env, trainer } = strip(),
      s = spotOn(env, [trainer]);
    s.blocked = why;
    s.player.x = 0;
    s.run(4);
    expect(s.spot.busy, fact).toBe(false);
    expect(s.log, fact).toEqual([]);
    // Once it is over there is a moment before anybody looks, and then they do.
    s.blocked = null;
    s.frame();
    expect(s.spot.busy, `${fact}: at once`).toBe(false);
    s.run(SPOT.after + 0.1);
    expect(s.spot.busy, `${fact}: after`).toBe(true);
  }
});

test('never unfair: no Sloppydex, a beaten trainer, the first seconds anywhere, the place one arrived at', () => {
  // Without the Sloppydex a trainer has nobody to fight: they do not look.
  const a = strip(),
    green = createGame();
  expect(green.flags.dex).toBeFalsy();
  const s = spotOn(a.env, [a.trainer], { x: 2, z: -3 }, green);
  s.player.x = 0;
  s.run(6);
  expect(s.log).toEqual([]);
  green.flags.dex = true;
  s.frame();
  expect(s.spot.busy).toBe(true);
  // Beaten: they never look again, wherever the player stands.
  const b = strip(),
    won = ready();
  won.beaten.push('strip-lass');
  const t = spotOn(b.env, [b.trainer], { x: 2, z: -0.6 }, won);
  t.player.x = 0;
  for (let z = -0.6; z > -4.4; z -= 0.2) {
    t.player.z = z;
    t.run(0.5);
  }
  expect(t.log).toEqual([]);
  // Loaded, or set down by a door, a stair, a pad, the map or a lost fight, in the middle of a
  // lane: nobody looks for SPOT.grace seconds, and not before the player has stepped away.
  const c = strip(),
    u = stage({ env: c.env, cast: [c.trainer], player: { x: 0, z: -3 }, state: ready() });
  u.run(SPOT.grace - 0.2);
  expect(u.log, 'the first seconds').toEqual([]);
  u.run(5);
  expect(u.log, 'still where they arrived').toEqual([]);
  u.player.z -= SAFE + 0.1;
  u.frame();
  expect(u.spot.busy, 'a step away').toBe(true);
  // A jump no walk makes is an arrival too, and so is another floor.
  const d = strip(),
    v = spotOn(d.env, [d.trainer], { x: 2.5, z: -30 });
  v.player.x = 0;
  v.player.z = -3;
  v.run(SPOT.grace - 0.2);
  expect(v.log, 'warped into the lane').toEqual([]);
  const e = strip(),
    w = spotOn(e.env, [e.trainer], { x: 2.5, z: -3 });
  w.area = 'tower:2';
  w.player.x = 0;
  w.run(SPOT.grace - 0.2);
  expect(w.log, 'arrived on a floor').toEqual([]);
});

test('two who see the player take turns: the nearer first, the other after the fight', () => {
  const { env, trainer } = strip(),
    far = { ...trainer, id: 'strip-far', x: 0.3, z: 1.2, team: [['Rattata', 4]] },
    s = spotOn(env, [far, trainer], { x: 2, z: -2.6 });
  s.player.x = 0;
  s.frame();
  expect(s.spot.scene.who.id).toBe('strip-lass');
  while (!s.talking) s.frame();
  expect(far.x).toBe(0.3); // the other one waits at their post
  s.talking = false;
  s.frame();
  expect(s.fights).toEqual(['strip-lass']);
  // The fight: nobody looks while it lasts. Won, and the player has not moved.
  s.blocked = 'fight';
  s.run(3);
  expect(s.spot.busy).toBe(false);
  s.state.beaten.push('strip-lass');
  s.blocked = null;
  s.run(SPOT.after + 0.2);
  expect(s.spot.scene?.who.id).toBe('strip-far');
  while (!s.talking) s.frame();
  s.talking = false;
  s.frame();
  expect(s.fights).toEqual(['strip-lass', 'strip-far']);
});

test('lost: the player is carried to the Center and the trainer is back at the post, looking', () => {
  const { env, trainer } = strip(),
    s = spotOn(env, [trainer]);
  s.player.x = 0;
  while (!s.talking) s.frame();
  s.talking = false;
  s.frame();
  expect(trainer.z).toBeLessThan(-1);
  // The fight is lost: the rules put the player in a Center (another area).
  s.blocked = 'fight';
  s.run(2);
  s.blocked = null;
  s.area = 'center-viridian:1';
  s.player = { x: 0, z: -1.4 };
  s.frame();
  expect([trainer.x, trainer.z]).toEqual([0, 0]);
  expect(s.spot.away.size).toBe(0);
  // Back on the road, unbeaten: they spot the player again.
  s.area = 'field';
  s.player = { x: 2.5, z: -3 };
  s.run(SPOT.grace + 0.2);
  s.player.x = 0;
  s.frame();
  expect(s.spot.scene?.who).toBe(trainer);
});

test('at a glance: one still looking stands ready and faces the lane; one who is done has turned away', () => {
  const { env, trainer } = strip(),
    s = spotOn(env, [trainer], { x: 2.5, z: -8 });
  s.run(1);
  expect(trainer.mood).toBe('ready');
  // Looking about a little either side of the lane, which is what is watched.
  let most = 0;
  for (let i = 0; i < 300; i++) {
    s.frame();
    most = Math.max(most, Math.abs(Math.atan2(Math.sin(trainer.face - trainer.rot), Math.cos(trainer.face - trainer.rot))));
  }
  expect(most).toBeGreaterThan(SPOT.scan * 0.8);
  expect(most).toBeLessThanOrEqual(SPOT.scan + 1e-9);
  s.state.beaten.push('strip-lass');
  s.frame();
  expect(trainer.mood).toBe(undefined);
  expect(trainer.face).toBeCloseTo(trainer.rot + SPOT.aside, 9);
  // Come up to, they look round at the player like anybody else.
  s.player.x = 0;
  s.player.z = -2;
  s.frame();
  expect(Math.cos(trainer.face - Math.atan2(s.player.x - trainer.x, s.player.z - trainer.z))).toBeCloseTo(1, 6);
});

test('a scene of the caller: a warning walks up the same way and lets the player go', () => {
  const { env } = strip(),
    local = { id: 'strip-local', role: 'fisher', rot: 0, x: 1, z: 0, name: 'Man' },
    s = spotOn(env, [], { x: 0, z: -5 });
  let ended = 0;
  expect(s.spot.perform({ kind: 'warning', who: local, actor: local, then: () => ended++ }, 'fight')).toBe(false);
  expect(s.spot.perform({ kind: 'warning', who: local, actor: local, then: () => ended++ })).toBe(true);
  expect(s.spot.perform({ kind: 'warning', who: local, actor: local })).toBe(false);
  expect(s.held).toBe(true);
  while (!s.talking) s.frame();
  expect(s.log).toEqual(['hold', 'cue:warning', 'release', 'speak:strip-local']);
  expect(Math.hypot(local.x, local.z + 5)).toBeLessThan(env.pace + 0.2);
  s.talking = false;
  s.frame();
  expect(ended).toBe(1);
  expect(s.fights).toEqual([]);
  expect(s.held).toBe(false);
  // They walk back to where they stood and turn the way they faced; anybody may walk past
  // them meanwhile.
  let passing = 0;
  for (let i = 0; i < 400 && s.spot.away.size; i++) {
    s.frame();
    if (local.passing) passing++;
  }
  expect(passing).toBeGreaterThan(10);
  expect([local.x, local.z, local.passing, local.face]).toEqual([1, 0, false, undefined]);
});

test('the tower keeps its own rule for who has seen the player; the walk over is the same scene', async () => {
  const { bindLavender } = await import('../src/lavender.js'),
    { buildings } = await import('../src/atlas.js'),
    { interiorFor } = await import('../src/interiors.js'),
    { OWN_SIGHT } = await import('../src/trainer-sight.js');
  expect(OWN_SIGHT).toEqual({ tower: true });
  const tower = { ...buildings.find((b) => b.id === 'tower') },
    house = { ...buildings.find((b) => b.id === 'lavender-home') },
    room = interiorFor(tower, 3),
    channeler = room.cast.find((c) => c.team),
    g = ready();
  g.flags.towerRival = true;
  expect(channeler).toBeDefined();
  // A step into her lane from beside it, a metre in front of her.
  const s = Math.sin(channeler.rot || 0),
    k = Math.cos(channeler.rot || 0),
    inLane = { x: channeler.x + s * 1.2, z: channeler.z + k * 1.2 },
    beside = { x: inLane.x + k * 1.1, z: inLane.z - s * 1.1 };
  const bind = (walkUp) => {
    const seen = { walked: [], fights: [], said: [] };
    seen.ui = bindLavender({
      buildings: [house, tower],
      game: () => g,
      field: () => ({}),
      where: () => ['tower', 3, inLane],
      battle: (text, toward) => seen.fights.push(toward?.id),
      dialog: (who, text) => seen.said.push(who),
      home() {},
      save: () => true,
      sync() {},
      walkUp: walkUp && ((actor) => (seen.walked.push(actor.id), walkUp(actor))),
    });
    return seen;
  };
  // The scene takes it: she comes over, and no fight has begun yet.
  const taken = bind(() => true);
  expect(taken.ui.step(beside, inLane, room)).toBe(true);
  expect(taken.walked).toEqual([channeler.id]);
  expect(taken.fights).toEqual([]);
  expect(g.battle).toBeFalsy();
  // The scene may not be played (the player has just arrived): the fight begins as it did.
  const refused = bind(() => false);
  expect(refused.ui.step(beside, inLane, room)).toBe(true);
  expect(refused.walked).toEqual([channeler.id]);
  expect(refused.fights).toEqual([channeler.id]);
  expect(g.battle?.opponentId).toBe(channeler.id);
  // And with nobody to walk her over, the same.
  g.battle = null;
  const plain = bind(null);
  expect(plain.ui.step(beside, inLane, room)).toBe(true);
  expect(plain.fights).toEqual([channeler.id]);
});
