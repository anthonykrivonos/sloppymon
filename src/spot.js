// The spot (docs/TRAINER-SIGHT.md): somebody has seen the player and comes over. A trainer
// with a "!" and a fight at the end of it; a local with a "?" and a word of warning
// (docs/STORY-STAGES.md). One scene at a time, played in full:
//
//   bang   the player stops, the mark pops over their head, they turn to the player;
//   walk   they walk over (src/walk-up.js) to a pace in front of the player, or as near as
//          the ground lets them, and never for longer than SPOT.walk seconds;
//   turn   the two face each other;
//   speak  their line in the shared text window; the player has the window's controls;
//   then   the scene's own ending: the fight begins, or the player walks on.
//
// Afterwards whoever walked goes back to their post on foot. When the area is left first
// (a door, a stair, a lost fight) they are simply back there: nobody saw it.
// Nothing here draws, sounds or reads the rules: the host (src/main.js) does, so that the
// tests can play every scene without a browser.
import { routeTo, standPoint, turnTo, walkAlong } from './walk-up.js';
import { SAFE, approaches, beaten, headingAt, sees, sightOf } from './trainer-sight.js';

export const SPOT = Object.freeze({
  bang: 0.85, // seconds the mark stands before they move
  walk: 5, // the longest walk; after it they call from where they are
  turn: 0.3,
  grace: 2.5, // seconds after arriving anywhere in which nobody sees the player...
  clear: 2, // ...unless they have gone this many metres from where they were set down
  after: 1.5, // and after a fight or a warning
  jump: 2.5, // metres in one frame that can only be a warp
  rest: 0.6, // seconds before the walk back
  aside: 1.9, // how far a beaten trainer has turned from the lane they watched, in radians
  scan: 0.22, // how far a watching trainer looks to each side of it
  far: 34, // metres beyond which nobody is posed or asked
});

const MENU = 'menu',
  // How long after each of these nobody looks; after anything else, SPOT.after.
  MOMENT = { [MENU]: 0.4, photo: 0.4 };
/**
 * Why nobody may see the player now, or null when they may. `f` holds the facts of the frame;
 * each is a case in which being stopped would be unfair (tests/spot.test.js walks them all).
 * The answers are codes, never shown: idle (no journey is being played), fight, scene (somebody
 * else holds the player), menu (a menu or a text window), photo, opening, ride (a spinner),
 * treatment (at a Center), evolution, water (surfing, the ferry), fainted (nobody left to fight).
 */
export function unseen(f) {
  if (!f.playing) return 'idle';
  if (f.battle || f.staged || f.entry) return 'fight';
  if (f.locked) return 'scene';
  if (f.modal) return MENU;
  if (f.photo) return 'photo';
  if (f.opening || f.pending) return 'opening';
  if (f.riding) return 'ride';
  if (f.treatment) return 'treatment';
  if (f.scene) return 'evolution';
  if (f.waterborne) return 'water';
  if (f.fainted) return 'fainted';
  return null;
}

/**
 * The director of spots. `host` gives it the game:
 *   player()          { x, z } where the player stands (the live object);
 *   area()            a key for the place whose people are on stage: 'field', or a room and
 *                     its floor. When it changes, everybody is back at their post;
 *   env()             what is in the way there (fieldEnv or roomEnv);
 *   watchers()        the people of this area who may come over: [{ who, actor }], `actor`
 *                     being the thing with x, z and rot that the world draws;
 *   state()           the game's rules state (badges, flags, beaten);
 *   hold(on)          takes and gives back the player's controls;
 *   turn(angle)       the player turns to face that way;
 *   mark(scene|null)  the "!" or "?" over the walker's head;
 *   cue(scene)        the sound of being seen;
 *   say(scene)        opens the text window with their line; false when they have none;
 *   duel(scene)       the ending of a trainer's scene: the fight begins;
 *   speaking()        true while it is open.
 * A scene is { kind: 'challenge' | 'warning', who, actor, then(scene) }.
 */
export function createSpot(host) {
  let scene = null,
    time = 0,
    last = null, // where the player was a frame ago, and in which area
    arrived = null, // where they were set down, until they have stepped away from it
    quiet = 0, // nobody sees the player before this time
    watchers = null,
    watchedArea = null;
  const away = new Map(); // actor -> { home, walk, wait }: people who are not at their post

  const home = (actor) => away.get(actor)?.home || { x: actor.x, z: actor.z, rot: actor.rot || 0 };
  function leavePost(actor) {
    if (!away.has(actor)) away.set(actor, { home: home(actor), walk: null, wait: SPOT.rest });
    return away.get(actor);
  }
  function settle(actor, at) {
    actor.x = at.x;
    actor.z = at.z;
    actor.moved = true;
    actor.pace = 0;
    actor.passing = false;
    actor.face = undefined;
    away.delete(actor);
  }
  /** Everybody is back at their post at once. Only for people nobody can see. */
  function reset() {
    for (const [actor, post] of away) settle(actor, post.home);
    if (scene) {
      host.mark(null);
      host.hold(false);
      scene = null;
    }
  }
  function list() {
    const area = host.area();
    if (area !== watchedArea || !watchers) {
      watchedArea = area;
      watchers = host.watchers().filter((w) => approaches(w.who));
      const indoors = !!host.env()?.indoors;
      for (const w of watchers) w.cfg = sightOf(w.who, indoors);
    }
    return watchers;
  }
  function begin(next) {
    const p = host.player(),
      env = host.env(),
      actor = next.actor;
    scene = { ...next, env, phase: 'bang', t: 0, called: false, walk: null };
    leavePost(actor).walk = null;
    actor.passing = false;
    actor.mood = undefined;
    actor.pace = 0;
    actor.face ??= actor.rot || 0;
    const stand = standPoint(actor, p, env, actor),
      near = Math.hypot(actor.x - p.x, actor.z - p.z) <= env.pace + 0.35;
    // Already a pace away: there is nothing to walk. Otherwise the way is found now, once.
    scene.route = near
      ? { points: [[actor.x, actor.z]], reached: true, length: 0 }
      : stand
        ? routeTo(actor, stand, env, actor, { limit: env.speed * SPOT.walk })
        : { points: [[actor.x, actor.z]], reached: false, length: 0 };
    host.hold(true);
    host.mark(scene);
    host.cue(scene);
    return scene;
  }
  function advance(dt) {
    const p = host.player(),
      a = scene.actor,
      toPlayer = Math.atan2(p.x - a.x, p.z - a.z);
    scene.t += dt;
    if (scene.phase === 'bang') {
      a.face = turnTo(a.face ?? 0, toPlayer, dt * 9);
      if (scene.t < SPOT.bang) return;
      scene.phase = 'walk';
      scene.t = 0;
      scene.walk = walkAlong(a, scene.route, scene.env.speed, a.face);
    }
    if (scene.phase === 'walk') {
      const done = scene.walk.step(dt);
      a.moved = true;
      a.face = scene.walk.heading;
      a.pace = scene.walk.pace;
      if (!done && scene.t < SPOT.walk) return;
      a.pace = 0;
      // Did they get there? If not, the line is called from where they stopped.
      scene.called =
        !scene.route.reached || !scene.walk.done || Math.hypot(a.x - p.x, a.z - p.z) > scene.env.pace + 0.6;
      scene.phase = 'turn';
      scene.t = 0;
    }
    if (scene.phase === 'turn') {
      a.face = turnTo(a.face ?? 0, toPlayer, dt * 9);
      host.turn(Math.atan2(a.x - p.x, a.z - p.z), dt);
      if (scene.t < SPOT.turn) return;
      a.face = toPlayer;
      host.turn(Math.atan2(a.x - p.x, a.z - p.z), 1);
      scene.phase = 'speak';
      scene.t = 0;
      host.mark(null);
      host.hold(false);
      scene.spoke = host.say(scene) !== false;
      if (scene.spoke) return;
    }
    if (scene.phase === 'speak') {
      if (scene.spoke && host.speaking()) return;
      const ended = scene;
      scene = null;
      quiet = time + SPOT.after;
      ended.then?.(ended);
    }
  }
  // The walk back to the post, for everyone who is away and not on stage.
  function goHome(dt, env, busy) {
    for (const [actor, post] of away) {
      if (scene?.actor === actor) continue;
      if (busy) {
        actor.pace = 0;
        continue;
      }
      if (!post.walk) {
        if ((post.wait -= dt) > 0) continue;
        if (post.stuck) continue;
        const route = routeTo(actor, post.home, env, actor, { limit: 24 });
        if (!route.reached) {
          // No way back from here (the player may be standing in it): they stay, and are at
          // their post when the area is next entered.
          post.stuck = true;
          continue;
        }
        post.walk = walkAlong(actor, route, env.speed, actor.face ?? actor.rot ?? 0);
        actor.passing = true; // nobody is ever shut in by somebody walking home
      }
      const done = post.walk.step(dt);
      actor.moved = true;
      actor.face = post.walk.heading;
      actor.pace = post.walk.pace;
      if (done) {
        post.turn = (post.turn || 0) + dt;
        actor.pace = 0;
        actor.face = turnTo(actor.face, post.home.rot, dt * 7);
        if (post.turn > 0.5) settle(actor, post.home);
      }
    }
  }
  // How those still looking for a fight stand, against those who are done: a ready stance,
  // facing their lane and looking about a little; or at ease, turned away from it.
  function pose(p, state) {
    for (const w of list()) {
      const a = w.actor;
      if (away.has(a) || a.own) continue;
      const d = Math.hypot(a.x - p.x, a.z - p.z);
      if (d > SPOT.far) continue;
      if (beaten(state, w.who)) {
        a.mood = undefined;
        a.face = d < 2.6 ? Math.atan2(p.x - a.x, p.z - a.z) : (a.rot || 0) + SPOT.aside;
      } else {
        a.mood = 'ready';
        a.face =
          headingAt(w.who, time) +
          (w.cfg.turns ? 0 : SPOT.scan * Math.sin(time * 0.9 + (a.x + a.z) * 0.7));
      }
    }
  }
  function arrive(seconds = SPOT.grace) {
    const p = host.player();
    arrived = { x: p.x, z: p.z, until: Math.max(arrived?.until ?? 0, time + seconds) };
  }
  // The grace of an arrival is fair both ways. Nobody is seen on the spot they were set down
  // on (a door mat, a landing, where a save was loaded), however long they stand there, and
  // nobody is seen in the first seconds while they are still beside it. But the seconds are
  // for getting one's bearings, not for running: whoever has gone SPOT.clear metres from the
  // spot has set out across the room and is seen like anybody. (A gym used to be run from
  // its door to its leader inside the grace, past every trainer.)
  function open(blocked) {
    if (scene || blocked || time < quiet) return false;
    const p = host.player();
    if (arrived) {
      const gone = Math.hypot(p.x - arrived.x, p.z - arrived.z);
      if (gone < SAFE || (time < arrived.until && gone < SPOT.clear)) return false;
      arrived = null;
    }
    return true;
  }
  return {
    get scene() {
      return scene;
    },
    get busy() {
      return !!scene;
    },
    /** True while the player is held: from the mark to the first word. */
    get holding() {
      return !!scene && scene.phase !== 'speak';
    },
    away,
    reset,
    /** For diagnostics: who is near, whether they see the player now, and what holds them off. */
    inspect(blocked = null) {
      const p = host.player(),
        env = host.env(),
        state = host.state();
      return {
        blocked,
        quiet: +Math.max(0, quiet - time, arrived ? arrived.until - time : 0).toFixed(2),
        arrived: !!arrived,
        near: list()
          .map((w) => ({ w, d: Math.hypot(w.actor.x - p.x, w.actor.z - p.z) }))
          .filter((n) => n.d < 12)
          .map(({ w, d }) => ({
            id: w.who.id,
            d: +d.toFixed(2),
            range: w.cfg.range,
            beaten: beaten(state, w.who),
            away: away.has(w.actor),
            sees: sees(w.actor, headingAt(w.who, time), p, w.cfg, env),
          })),
      };
    },
    /** The watchers of the area are asked for again (a room was rebuilt). */
    refresh() {
      watchers = null;
    },
    /** Nobody sees the player for the next seconds, wherever they stand. */
    arrive,
    /** Plays a scene now. False when one is running or the player may not be stopped. */
    perform(next, blocked = null) {
      if (scene || blocked || away.has(next.actor)) return false;
      begin(next);
      return true;
    },
    /** May somebody notice the player this frame? (The grace after an arrival, and so on.) */
    open,
    /**
     * Once a frame. `blocked` is unseen(facts) for this frame, with the director's own hold
     * left out of the facts. Returns the scene that began on this frame, or null.
     */
    step(dt, blocked) {
      time += dt;
      const p = host.player(),
        area = host.area(),
        state = host.state();
      // Arrivals: another area (a door, a stair), or a jump no walk makes (a pad, the map, a
      // ferry, a lost fight). Whoever was away from a post in an area just left is back on it.
      if (!last || last.area !== area) {
        if (last) reset();
        watchers = null;
        arrive();
      } else if (Math.hypot(p.x - last.x, p.z - last.z) > SPOT.jump) {
        reset();
        arrive();
      }
      // Whatever kept people from looking (a fight, a ride, a menu) leaves a moment after it.
      if (blocked && !scene) quiet = Math.max(quiet, time + (MOMENT[blocked] ?? SPOT.after));
      last = { x: p.x, z: p.z, area };
      const env = host.env();
      if (scene) {
        // Something else took the stage (a fight begun another way, the title screen).
        if (blocked && blocked !== MENU) {
          host.mark(null);
          host.hold(false);
          scene = null;
        } else {
          advance(dt);
          if (scene) host.mark(scene);
        }
        return null;
      }
      goHome(dt, env, !!blocked && blocked !== MENU);
      pose(p, state);
      if (!state.flags?.dex || !open(blocked)) return null;
      let pick = null,
        nearest = Infinity;
      for (const w of list()) {
        const a = w.actor;
        if (a.own || away.has(a) || (a.obj && !a.obj.visible)) continue;
        const d = Math.hypot(a.x - p.x, a.z - p.z);
        if (d > w.cfg.range + 1 || d >= nearest || beaten(state, w.who)) continue;
        if (!sees(a, headingAt(w.who, time), p, w.cfg, env)) continue;
        pick = w;
        nearest = d;
      }
      if (!pick) return null;
      return begin({ kind: 'challenge', who: pick.who, actor: pick.actor, then: host.duel });
    },
  };
}
