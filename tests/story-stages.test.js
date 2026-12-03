// The story's order and the warnings for walking ahead of it (src/story/stages.js,
// src/story/early.js, docs/STORY-STAGES.md).
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BADGES,
  GYMS,
  LEAGUE,
  createGame,
  createMonster,
  deserialize,
  interact,
  objective,
  serialize,
} from '../src/core/game.js';
import { upgradeJourney } from '../src/core/save-migration.js';
import { buildings, people, placeAt, routes, towns } from '../src/atlas.js';
import { STAGES, ahead, progress, recommended, stageOf, stagedPlaces } from '../src/story/stages.js';
import { NOTICE, WARDENS, earlyRecord, noteWarning, wardenFor, warningDue } from '../src/story/early.js';
import { SPOT, createSpot } from '../src/spot.js';
import { approaches } from '../src/trainer-sight.js';
import { catalogs } from '../src/locales/catalogs.js';
import { fieldStage } from './fixtures/sight-world.js';

const root = join(import.meta.dir, '..');
/** A journey at a stage: nothing, the Sloppydex, then that many badges in the gyms' order. */
function at(stage) {
  const g = createGame();
  g.party = [createMonster('Pikachu', 5 + stage * 4)];
  if (stage >= 1) g.flags.dex = true;
  g.badges = BADGES.slice(0, Math.max(0, Math.min(8, stage - 1)));
  if (stage >= 10) {
    g.flags.leagueStep = LEAGUE.length;
    g.flags.champion = true;
  }
  return g;
}
const routeNames = [...new Set(routes.map((r) => r.name))];

test('the stages: nothing, the Sloppydex, a badge at a time in the order the gyms are fought, the title', () => {
  expect(STAGES).toEqual(['start', 'dex', 'boulder', 'cascade', 'thunder', 'rainbow', 'soul', 'marsh', 'volcano', 'earth', 'champion']);
  // The eight in the middle are the badges, by the names the rules give them, in their order.
  expect(STAGES.slice(2, 10)).toEqual(BADGES.map((b) => b.split(' ')[0].toLowerCase()));
  expect(GYMS.map((g) => g.badge)).toEqual(BADGES);
  for (let stage = 0; stage <= 10; stage++) expect(progress(at(stage)), `stage ${stage}`).toBe(stage);
  expect(progress({})).toBe(0);
  expect(progress(undefined)).toBe(0);
});

test('every place the atlas knows has a stage: 11 towns, 31 routes and caves, 72 buildings and the cave under the bridge', () => {
  expect(towns).toHaveLength(11);
  expect(routeNames).toHaveLength(31);
  expect(buildings).toHaveLength(72);
  // Exactly the towns and the routes have a stage of their own: no place is missing and no
  // entry is left over from a place that is gone.
  expect(stagedPlaces().sort()).toEqual([...towns.map((t) => t.id), ...routeNames].sort());
  for (const id of [...towns.map((t) => t.id), ...routeNames, ...buildings.map((b) => b.id), 'cerulean-cave']) {
    const stage = stageOf(id);
    expect(Number.isInteger(stage), id).toBe(true);
    expect(stage, id).toBeGreaterThanOrEqual(0);
    expect(stage, id).toBeLessThanOrEqual(10);
  }
  // Wherever anybody can stand outdoors is one of those places.
  for (let x = -120; x <= 240; x += 9)
    for (let z = -125; z <= 240; z += 9) expect(stageOf(placeAt(x, z).id), `${x},${z}`).toBeDefined();
  // A building is never due before its town, and an ordinary one is due with it.
  for (const b of buildings) expect(stageOf(b.id), b.id).toBeGreaterThanOrEqual(stageOf(b.town));
  expect(stageOf('mart-cerulean')).toBe(stageOf('cerulean'));
  expect(stageOf('center-fuchsia')).toBe(stageOf('fuchsia'));
  // Something that is no place has no stage and is never ahead.
  expect(stageOf('nowhere')).toBe(undefined);
  expect(stageOf('constructor')).toBe(undefined);
  expect(ahead(at(0), 'nowhere')).toBe(0);
});

test('each gym is due exactly when the rules let it be fought; the League with all eight', () => {
  GYMS.forEach((g, i) => {
    expect(stageOf(g.id), g.id).toBe(i + 1);
    // Its town is open no later than its gym.
    expect(stageOf(g.id), g.id).toBeGreaterThanOrEqual(stageOf(buildings.find((b) => b.id === g.id).town));
    expect(recommended(g.id)).toEqual(i ? { badges: i } : { dex: true });
  });
  expect(stageOf('league')).toBe(9);
  expect(recommended('league')).toEqual({ badges: 8 });
  expect(recommended('pallet')).toBe(null);
  expect(recommended('cerulean-cave')).toEqual({ champion: true });
});

// The journey as it is meant to be walked: at each stage, where a player goes next. Taken in
// order, nothing on it is ever ahead; doors on the way stand on ground that is due as well.
const JOURNEY = [
  [0, ['pallet', 'home', 'oak-lab', 'Route 1', 'viridian', 'mart-viridian', 'center-viridian']],
  [1, ['Route 22', 'Route 2', 'Viridian Forest', 'pewter', 'museum', 'center-pewter', 'gym-pewter']],
  [2, ['Route 3', 'Mt. Moon', 'Route 4', 'cerulean', 'Route 24 · Nugget Bridge', 'Route 25 · Cerulean Cape', 'gym-cerulean']],
  [3, ['Route 5', 'day-care', 'underground-5', 'underground-6', 'vermilion', 'Route 6', 'Route 11', 'gym-vermilion']],
  [4, ['Route 9', 'Rock Tunnel', 'Route 10', 'lavender', 'Route 8', 'underground-8', 'underground-7', 'saffron', 'Route 7', 'celadon', 'department', 'game-corner', 'gym-celadon']],
  [5, ['tower', 'Route 12 · Silence Bridge', 'Route 13', 'Route 14', 'Route 15', 'Route 16', 'Route 17 · Cycling Road', 'Route 18', 'fuchsia', 'Safari Zone', 'safari', 'gym-fuchsia']],
  [6, ['Route 19', 'Route 20 · Seafoam', 'Power Plant', 'silph', 'fighting-dojo', 'gym-saffron']],
  [7, ['Route 21', 'cinnabar', 'mansion', 'mon-lab', 'gym-cinnabar']],
  [8, ['gym-viridian']],
  [9, ['Route 23', 'Victory Road', 'indigo', 'league-center', 'league']],
  [10, ['cerulean-cave']],
];
test('the intended journey, walked in order, is never ahead; a stage later nothing behind it is either', () => {
  const walked = new Set();
  for (const [stage, places] of JOURNEY) {
    const g = at(stage);
    for (const id of places) {
      walked.add(id);
      expect(ahead(g, id), `${id} at stage ${stage}`).toBe(0);
      // And it was ahead a stage earlier: this is the stage it belongs to, not a later one.
      if (stage) expect(ahead(at(stage - 1), id), `${id} before stage ${stage}`).toBe(1);
      // A door on the way is on ground that is due too (the Underground Path under Saffron).
      const b = buildings.find((b) => b.id === id);
      if (b) expect(ahead(g, placeAt(b.door.x, b.door.z + 0.38).id), `the door of ${id}`).toBe(0);
    }
    for (const id of walked) expect(ahead(g, id), `${id} behind stage ${stage}`).toBe(0);
  }
  // The journey covers every town, every route and every building with a stage of its own.
  for (const id of [...towns.map((t) => t.id), ...routeNames]) expect(walked.has(id), id).toBe(true);
  // Where the player is sent next is never ahead of them: every gym at its turn, the Mart.
  GYMS.forEach((g, i) => expect(ahead(at(i + 1), g.id), g.id).toBe(0));
  expect(ahead(at(0), 'mart-viridian')).toBe(0);
});

test('how far ahead: a new journey in each town', () => {
  const fresh = at(0);
  expect(Object.fromEntries(towns.map((t) => [t.id, ahead(fresh, t.id)]))).toEqual({
    pallet: 0,
    viridian: 0,
    pewter: 1,
    cerulean: 2,
    vermilion: 3,
    lavender: 4,
    saffron: 4,
    celadon: 4,
    fuchsia: 5,
    cinnabar: 7,
    indigo: 9,
  });
  expect(ahead(at(3), 'fuchsia')).toBe(2);
  expect(ahead(at(10), 'cerulean-cave')).toBe(0);
  expect(recommended('fuchsia')).toEqual({ badges: 4 });
  expect(recommended('pewter')).toEqual({ dex: true });
});

test('the gates of the gyms and the League are the rules’ own, exactly as before', () => {
  // A gym is fought when it is the next one and at no other time, whatever its stage says.
  for (let stage = 1; stage <= 9; stage++)
    GYMS.forEach((gym, i) => {
      const g = at(stage);
      g.party = [createMonster('Pikachu', 60)];
      interact(g, gym.id);
      expect(!!g.battle, `${gym.id} with ${stage - 1} badges`).toBe(i === stage - 1);
    });
  const noDex = at(0);
  interact(noDex, 'gym-pewter');
  expect(noDex.battle).toBeFalsy();
  for (let stage = 1; stage <= 9; stage++) {
    const g = at(stage);
    interact(g, 'league');
    expect(!!g.battle, `League with ${stage - 1} badges`).toBe(stage === 9);
  }
  // The two new modules read the rules and write nothing of them: they import no rule that
  // changes a state, and a state asked about is left as it was.
  for (const file of ['src/story/stages.js', 'src/story/early.js']) {
    const source = readFileSync(join(root, file), 'utf8');
    expect(source, file).not.toMatch(/from '\.\.\/core\//);
    expect(source, file).not.toMatch(/—/);
  }
  const g = at(3),
    before = serialize(g);
  for (const t of towns) {
    ahead(g, t.id);
    warningDue(earlyRecord(), g, t.id);
  }
  expect(serialize(g)).toBe(before);
});

// ------------------------------------------------------------------ the wardens
const byId = Object.fromEntries(people.map((p) => [p.id, p]));
test('who warns where: a local at the way in, never a trainer, a SloppyMon or somebody of the story', () => {
  expect(WARDENS).toHaveLength(25);
  for (const w of WARDENS) {
    const who = byId[w.who];
    expect(who, w.who).toBeDefined();
    expect(who.species, w.who).toBeUndefined();
    expect(who.team, w.who).toBeUndefined();
    expect(approaches(who), w.who).toBe(false);
    expect(['oak', 'blue', 'blue-route22', 'jessie', 'james', 'cape', 'gift-charmander', 'gift-squirtle']).not.toContain(w.who);
    // The place is one a journey can be early in.
    expect(stageOf(w.place), w.place).toBeGreaterThanOrEqual(1);
    expect(w.reach || NOTICE).toBeLessThanOrEqual(10);
  }
  // Nobody warns for two places, and a place with several has one for each gate.
  expect(new Set(WARDENS.map((w) => w.who)).size).toBe(25);
  const places = [...new Set(WARDENS.map((w) => w.place))];
  expect(WARDENS.filter((w) => w.place === 'saffron')).toHaveLength(4);
  expect(WARDENS.filter((w) => w.place === 'fuchsia')).toHaveLength(2);
  // Every town a journey can be early in has one, and so has the first road, cave or zone of
  // each stretch and every place where the original turned players back.
  for (const t of towns) if (stageOf(t.id)) expect(places, t.id).toContain(t.id);
  expect(places.sort()).toEqual(
    [
      'Mt. Moon', 'Power Plant', 'Route 12 · Silence Bridge', 'Route 16', 'Route 2', 'Route 22', 'Route 23',
      'Route 3', 'Route 5', 'Route 9', 'Safari Zone', 'Viridian Forest',
      'celadon', 'cerulean', 'cinnabar', 'fuchsia', 'indigo', 'lavender', 'pewter', 'saffron', 'vermilion',
    ].sort(),
  );
  // The roads between a warned way in and its town have the place board's line and no
  // warden; the open sea has nobody standing on it. Listed, so that a new place is decided.
  expect(stagedPlaces().filter((id) => stageOf(id) && !places.includes(id)).sort()).toEqual(
    [
      'Rock Tunnel', 'Route 10', 'Route 11', 'Route 13', 'Route 14', 'Route 15', 'Route 17 · Cycling Road',
      'Route 18', 'Route 19', 'Route 20 · Seafoam', 'Route 21', 'Route 24 · Nugget Bridge',
      'Route 25 · Cerulean Cape', 'Route 4', 'Route 6', 'Route 7', 'Route 8', 'Victory Road',
    ].sort(),
  );
  // The figures of the original, where it had one at that spot.
  const of = (place) => WARDENS.filter((w) => w.place === place).map((w) => w.who);
  expect(of('Route 2')).toEqual(['viridian-oldman']);
  expect(of('Route 3')).toEqual(['pewter-guide']);
  expect(of('saffron').every((id) => id.startsWith('saffron-guard-'))).toBe(true);
  expect(of('Route 23')).toEqual(['route23-guard']);
  // The sleepers cannot walk or talk: somebody who watches each of them does.
  for (const [place, sleeper] of [['Route 16', 'snorlax'], ['Route 12 · Silence Bridge', 'snorlax-route12']]) {
    const local = byId[of(place)[0]];
    expect(Math.hypot(local.x - byId[sleeper].x, local.z - byId[sleeper].z), place).toBeLessThan(6);
  }
});

test('what they say: their own line in the catalog, ending in the player’s objective by name', () => {
  const lines = catalogs.world.early,
    locals = catalogs.world.locals;
  expect(Object.keys(lines)).toHaveLength(25);
  expect(Object.keys(locals)).toHaveLength(9);
  const said = new Set();
  for (const w of WARDENS) {
    for (let stage = 0; stage < stageOf(w.place); stage++) {
      const goal = objective(at(stage)),
        line = w.line(goal);
      expect(line.endsWith(goal), w.who).toBe(true);
      expect(line.length - goal.length, w.who).toBeGreaterThan(60);
      expect(line, w.who).not.toMatch(/[{}—]|\$t\(/);
    }
    said.add(w.line(''));
  }
  // Each in their own words.
  expect(said.size).toBe(25);
  for (const text of [...Object.values(lines), ...Object.values(locals)]) expect(text).not.toMatch(/—/);
  // The nine new locals have an ordinary line for everybody who is not early.
  for (const id of ['vermilion-north-sailor', 'route22-youngster', 'moon-mouth-hiker', 'route5-traveller', 'route9-gardener', 'route16-sightseer', 'route12-fisherman', 'plant-researcher', 'route23-guard']) {
    expect(typeof byId[id].text, id).toBe('string');
    expect(byId[id].text.length, id).toBeGreaterThan(20);
  }
});

// ------------------------------------------------------------------ what is remembered
test('the record: nothing for a new journey; a save from before it knows what it had already seen', () => {
  expect(earlyRecord()).toEqual({ known: 0, places: {} });
  expect(earlyRecord(undefined, [])).toEqual({ known: 0, places: {} });
  expect(earlyRecord(null, ['pallet', 'viridian'])).toEqual({ known: 0, places: {} });
  // An old save that has been to Fuchsia: nothing up to Fuchsia's stage is warned about.
  const old = earlyRecord(undefined, ['pallet', 'viridian', 'pewter', 'cerulean', 'fuchsia']);
  expect(old).toEqual({ known: 5, places: {} });
  const g = at(3);
  expect(ahead(g, 'fuchsia')).toBe(2);
  expect(warningDue(old, g, 'fuchsia')).toBe(false);
  expect(warningDue(old, g, 'lavender')).toBe(false);
  expect(warningDue(old, g, 'Route 12 · Silence Bridge')).toBe(false);
  expect(warningDue(old, g, 'cinnabar')).toBe(true);
  // Once written, what was written is what is read: the towns of the map are not asked again.
  expect(earlyRecord({ known: 2, places: { cerulean: 0 } }, ['indigo'])).toEqual({ known: 2, places: { cerulean: 0 } });
  // Rubbish in a save is dropped, not kept and not fatal.
  expect(earlyRecord({ known: 'far', places: { cerulean: 1, nowhere: 3, pewter: -1, celadon: 2.5, __proto__: 4 } }, ['pewter'])).toEqual({ known: 1, places: { cerulean: 1 } });
  for (const junk of [7, 'x', [], true, { places: [] }, { known: -3 }, { known: 99 }])
    expect(earlyRecord(junk, [])).toEqual({ known: 0, places: {} });
});

test('a warning is due once a place at each stage of the journey, and never where the player is due', () => {
  const record = earlyRecord(),
    g = at(0);
  expect(warningDue(record, g, 'pallet')).toBe(false);
  expect(warningDue(record, g, 'viridian')).toBe(false);
  expect(warningDue(record, g, 'cerulean')).toBe(true);
  noteWarning(record, g, 'cerulean');
  expect(record).toEqual({ known: 0, places: { cerulean: 0 } });
  expect(warningDue(record, g, 'cerulean')).toBe(false);
  // Another place is its own matter.
  expect(warningDue(record, g, 'pewter')).toBe(true);
  // With the Sloppydex the journey is at another stage: Cerulean is still ahead, and says so
  // once more, with the new objective.
  const dex = at(1);
  expect(warningDue(record, dex, 'cerulean')).toBe(true);
  noteWarning(record, dex, 'cerulean');
  expect(warningDue(record, dex, 'cerulean')).toBe(false);
  // With the Boulder Badge it is due, and nothing is said there again.
  expect(warningDue(record, at(2), 'cerulean')).toBe(false);
  expect(warningDue(record, at(9), 'cerulean')).toBe(false);
  // It survives a save: plain data.
  expect(earlyRecord(JSON.parse(JSON.stringify(record)), [])).toEqual(record);
});

test('an old save loads unchanged: the record is beside the rules’ state, with a neutral default', () => {
  // A journey stored by the edition before the catalogs, as the game reads it today.
  const stored = JSON.stringify({
      game: readFileSync(join(root, 'tests/fixtures/pre-locales-save.json'), 'utf8'),
      visited: ['pallet', 'viridian', 'pewter'],
      day: 12,
    }),
    packet = JSON.parse(upgradeJourney(stored));
  expect(packet.early).toBeUndefined();
  const before = deserialize(packet.game);
  expect(before).toBeTruthy();
  // What the game makes of the missing field, and the same save with the field written.
  const record = earlyRecord(packet.early, packet.visited);
  expect(record.places).toEqual({});
  expect(record.known).toBe(Math.max(0, ...(packet.visited || []).map((id) => stageOf(id) ?? 0)));
  const again = deserialize(JSON.parse(JSON.stringify({ ...packet, early: record })).game);
  expect(serialize(again)).toBe(serialize(before));
  // The rules' own save has no field of this: it is not part of a state.
  expect(Object.keys(JSON.parse(serialize(createGame())))).not.toContain('early');
});

// ------------------------------------------------------------------ the scene, headless
const DT = 1 / 30;
/** The part of src/main.js that runs a warning, around the real director and the real ground. */
function journey(state, record = earlyRecord()) {
  const { npcs, env } = fieldStage(),
    s = { state, record, player: { x: 0, z: 99 }, talking: false, said: [], held: false, log: [] };
  s.npcs = npcs;
  s.spot = createSpot({
    player: () => s.player,
    area: () => 'field',
    env: () => env,
    state: () => s.state,
    watchers: () => [], // the trainers of the road are another test's
    hold: (on) => (s.held = on),
    turn() {},
    mark() {},
    cue: (scene) => s.log.push(scene.kind),
    say(scene) {
      s.said.push([scene.who.id, scene.line(scene)]);
      s.talking = true;
      return true;
    },
    speaking: () => s.talking,
    duel() {
      throw Error('a warning is no fight');
    },
  });
  s.frame = () => {
    s.spot.step(DT, null);
    const place = placeAt(s.player.x, s.player.z).id;
    if (s.spot.busy || !warningDue(s.record, s.state, place)) return;
    const found = wardenFor(place, s.player, (id) => npcs.find((n) => n.id === id), env.clear);
    if (!found || !s.spot.open(null)) return;
    s.spot.perform({
      kind: 'warning',
      who: found.actor,
      actor: found.actor,
      line: () => found.warden.line(objective(s.state)),
      then: () => noteWarning(s.record, s.state, place),
    });
  };
  s.run = (seconds) => {
    for (let t = 0; t < seconds; t += DT) s.frame();
  };
  s.walkTo = (x, z, pace = 4.4) => {
    for (let i = 0; i < 3000; i++) {
      const d = Math.hypot(x - s.player.x, z - s.player.z);
      if (d < 0.05 || s.spot.busy) return;
      const step = Math.min(d, pace * DT);
      s.player.x += ((x - s.player.x) / d) * step;
      s.player.z += ((z - s.player.z) / d) * step;
      s.frame();
    }
  };
  s.env = env;
  return s;
}
/** A place inside a warden's place where a player can stand and be noticed, and one outside
 * their reach to come from. */
function approachTo(w, env, npcs) {
  const a = npcs.find((n) => n.id === w.who),
    reach = w.reach || NOTICE;
  for (let r = reach - 0.6; r > 2; r -= 0.5)
    for (let t = 0; t < 6.3; t += 0.25) {
      const p = { x: a.x + Math.sin(t) * r, z: a.z + Math.cos(t) * r },
        from = { x: a.x + Math.sin(t) * (reach + 2), z: a.z + Math.cos(t) * (reach + 2) };
      if (placeAt(p.x, p.z).id === w.place && env.free(p.x, p.z, null) && env.clear(a, p)) return { a, p, from };
    }
  return null;
}

test('every warden notices a player who is early in their place, walks up, says their line and lets them go, once', () => {
  for (const w of WARDENS) {
    // As early as can be: a new journey that never took the parcel. Everything is ahead.
    const s = journey(at(0)),
      spot = approachTo(w, s.env, s.npcs);
    expect(spot, `${w.who} can be come near in ${w.place}`).toBeTruthy();
    const { a, p, from } = spot,
      post = { x: a.x, z: a.z };
    s.player = { ...from };
    s.run(SPOT.grace + 0.3);
    expect(s.spot.busy, `${w.who} from afar`).toBe(false);
    s.walkTo(p.x, p.z);
    expect(s.spot.scene?.who.id, `${w.who} notices`).toBe(w.who);
    expect(s.held).toBe(true);
    const stood = { ...s.player };
    let frames = 0;
    while (!s.talking && frames++ < 400) s.frame();
    expect(s.talking, `${w.who} never hangs`).toBe(true);
    expect(frames * DT, w.who).toBeLessThanOrEqual(SPOT.bang + SPOT.walk + SPOT.turn + 0.2);
    expect(s.player, `${w.who}: the player was held`).toEqual(stood);
    expect(s.log).toEqual(['warning']);
    // Their line, with where the player ought to be.
    expect(s.said).toHaveLength(1);
    expect(s.said[0][0]).toBe(w.who);
    expect(s.said[0][1].endsWith(objective(s.state))).toBe(true);
    // Read: the player has control again, at once, and nothing but words happened.
    s.talking = false;
    s.frame();
    expect(s.held, `${w.who} lets go`).toBe(false);
    expect(s.spot.busy).toBe(false);
    expect(s.state.battle).toBeFalsy();
    expect(s.record.places).toEqual({ [w.place]: 0 });
    // They walk back to where they stood. The player may go on meanwhile.
    for (let i = 0; i < 20 / DT && s.spot.away.size; i++) s.frame();
    if (!s.spot.away.size) expect([a.x, a.z], `${w.who} back at the post`).toEqual([post.x, post.z]);
    // Out and in again: nothing more is said at this stage.
    s.walkTo(from.x, from.z);
    s.run(SPOT.after + 0.5);
    s.walkTo(p.x, p.z);
    s.run(2);
    expect(s.said, `${w.who} says it once`).toHaveLength(1);
  }
}, 120000);

test('never where the player is due, never to a journey that had been there, never while they may not be stopped', () => {
  const w = WARDENS.find((x) => x.who === 'pewter-guide');
  // Due: with the Boulder Badge the boy has nothing to say about Route 3.
  const due = journey(at(2)),
    spot = approachTo(w, due.env, due.npcs);
  due.player = { ...spot.from };
  due.run(SPOT.grace + 0.3);
  due.walkTo(spot.p.x, spot.p.z);
  due.run(3);
  expect(due.said).toEqual([]);
  // An old journey that had already been to Cerulean (the stage of Route 3).
  const old = journey(at(1), earlyRecord(undefined, ['pallet', 'viridian', 'pewter', 'cerulean']));
  old.player = { ...spot.from };
  old.run(SPOT.grace + 0.3);
  old.walkTo(spot.p.x, spot.p.z);
  old.run(3);
  expect(old.said).toEqual([]);
  // Set down in front of him by the map: not for the first seconds, and not before stepping away.
  const warped = journey(at(1));
  warped.player = { ...spot.p };
  warped.run(SPOT.grace - 0.3);
  expect(warped.said).toEqual([]);
  warped.run(6);
  expect(warped.said).toEqual([]);
  // The warning is given at the next stage too, in its new words about where to be.
  const twice = journey(at(0));
  twice.player = { ...spot.from };
  twice.run(SPOT.grace + 0.3);
  twice.walkTo(spot.p.x, spot.p.z);
  while (!twice.talking) twice.frame();
  twice.talking = false;
  twice.run(8);
  twice.state.flags.dex = true;
  twice.walkTo(spot.from.x, spot.from.z);
  twice.run(SPOT.after + 0.5);
  twice.walkTo(spot.p.x, spot.p.z);
  for (let i = 0; i < 400 && !twice.talking; i++) twice.frame();
  expect(twice.said).toHaveLength(2);
  expect(twice.said[0][1]).not.toBe(twice.said[1][1]);
  twice.talking = false;
  twice.frame();
  expect(twice.record.places).toEqual({ 'Route 3': 1 });
});
