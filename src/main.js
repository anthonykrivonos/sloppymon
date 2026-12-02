import './shell.css';
import './specimen.css';
import './navigation.css';
import { Specimens } from './specimen.js';
import { Opening } from './opening.js';
import './opening.css';
import { navigatorHUD } from './navigation.js';
import { sites, querySite, useSite } from './expeditions.js';
import { fieldBook, studyList, noteDiscovery, pikaNote } from './fieldbook.js';
atlas.sites = sites;
atlas.shore = shore; // the map panel draws its coast from the real shoreline
import './interface.css';
import { createUI } from './interface.js';
import { recordFor } from './ui/register.js';
import { World } from './world.js';
import { getSurfaceQuality, setSurfaceQuality } from './render/surfaces.js';
import { FieldSound } from './sound.js';
import { shownSize } from './scale.js';
import { padAt } from './roomwalk.js';
import { BALL, beatSeconds, impact, lead, moveStarts, script, showBeat } from './turn.js';
import * as rooms from './interiors.js';
import {
  atlas,
  towns,
  townById,
  people,
  buildings,
  props,
  placeAt,
  townInfo,
  grassHabitat,
  shore,
  pathInfo,
  townLore,
  clamp,
} from './atlas.js';
import {
  createGame,
  serialize,
  deserialize,
  interact,
  encounter,
  battleAction,
  buy,
  switchLead,
  swapBox,
  deposit,
  usePotion,
  objective,
  GYMS,
  registerTrainer,
} from './core/game.js';
const $ = (s) => document.querySelector(s),
  canvas = $('#world'),
  root = $('#interface'),
  boot = $('#boot');
const SAVE = 'kanto.field.journey.v1',
  SETTINGS = 'kanto.field.preferences.v1';
let world,
  ui,
  specimens,
  bearing,
  opening,
  lastView,
  speaker = null;
let roomFloor = 1, // which floor of the building the player is on
  groundSpeed = 0,
  onPad = false,
  battleField = null; // where the current outdoor fight is staged
const sound = new FieldSound();
let game = createGame(),
  field = fieldBook(),
  playing = false,
  photo = false,
  room = null,
  roomPos = { x: 0, z: 3.0 },
  visited = new Set(['pallet']),
  daySeconds = 0,
  playTime = 0,
  facing = Math.PI,
  delta = 0,
  clock = 0,
  stamp = 0,
  syncAt = -1,
  saveAt = -1,
  lastPlace = null,
  near = null,
  travelSteps = 0,
  nextEncounter = 14,
  locked = false,
  pendingMessage = null,
  currentModal = '',
  isTyping = false,
  heldSprint = false,
  stick = { x: 0, z: 0 },
  mute = false,
  reduced = matchMedia('(prefers-reduced-motion:reduce)').matches,
  failedSave = false,
  speedMotion = 0;
const keys = new Set(),
  snap = {};
let activeGamepad = false,
  padA = false,
  lastSeconds = 0;
function prefs() {
  try {
    const d = JSON.parse(localStorage.getItem(SETTINGS) || 'null');
    if (d) {
      mute = !!d.mute;
      reduced = typeof d.reduced === 'boolean' ? d.reduced : reduced;
    }
  } catch {}
  setSurfaceQuality({ reducedMotion: reduced });
  sound.setMute(mute);
}
function prefsSave() {
  try {
    localStorage.setItem(SETTINGS, JSON.stringify({ mute, reduced }));
  } catch {}
}
function readSave() {
  try {
    const packet = JSON.parse(localStorage.getItem(SAVE) || 'null');
    if (!packet) return null;
    const g = deserialize(packet.game);
    if (!g) return null;
    return {
      g,
      field: fieldBook(packet.field),
      visited: Array.isArray(packet.visited)
        ? packet.visited.filter((v) => Object.hasOwn(townById, v))
        : ['pallet'],
      day: Number.isFinite(packet.day) ? packet.day : 0,
      playTime: Number.isFinite(packet.playTime) && packet.playTime >= 0 ? packet.playTime : null,
      room: typeof packet.room === 'string' ? packet.room : null,
      floor: Number.isInteger(packet.floor) ? packet.floor : 1,
      roomPos: packet.roomPos,
      ...(Number.isFinite(packet.facing) && { facing: packet.facing }),
    };
  } catch {
    return null;
  }
}
function save() {
  if (!playing) return false;
  saveAt = clock;
  try {
    localStorage.setItem(
      SAVE,
      JSON.stringify({
        game: serialize(game),
        field,
        visited: [...visited],
        day: daySeconds,
        playTime,
        room: room?.id || null,
        roomPos: room ? roomPos : null,
        floor: room ? roomFloor : 1,
        facing,
      }),
    );
    failedSave = false;
    return true;
  } catch {
    if (!failedSave)
      ui?.toast(
        'This browser could not save. Free local storage or allow site data to keep this journey.',
      );
    failedSave = true;
    return false;
  }
}
function details() {
  const loc = placeAt(game.player.x, game.player.z);
  return {
    place: room?.label || loc.name,
    objective: objective(game),
    muted: mute,
    reduced,
    visited: [...visited],
    biome: loc.biome || 'town',
    fps: Math.round(world.fps),
    photo,
    heading: world.yaw,
    room: room?.label || null,
    day: daySeconds,
    playTime,
    field,
    studies: studyList(game, field),
    discoveries: field.discoveries,
    bond: field.bond,
  };
}
function sync() {
  ui.sync(game, details());
  syncAt = clock;
}
function setPrompt(h) {
  near = h;
  const s = h?.prompt || '';
  if (s !== snap.prompt) {
    ui.prompt(s);
    snap.prompt = s;
  }
}
function dialog(name, text, actor = null) {
  speaker = actor; // only a speaking human, never the bystander nearest a sign or a report
  ui.close();
  currentModal = 'dialogue';
  ui.dialogue(name, text);
}
const noun = {
  oak: 'Professor Oak',
  mom: 'Mom',
  'gift-bulbasaur': 'Garden keeper',
  center: 'Nurse Joy',
  mart: 'Mart clerk',
  museum: 'Museum curator',
  league: 'League attendant',
  jessie: 'Team Rocket',
};
function sourceName(b) {
  return noun[b.service] || GYMS.find((g) => g.id === b.service)?.name || b.label;
}
function start(mode) {
  stopTurn();
  if (playing) return;
  const s = mode === 'continue' ? readSave() : null;
  if (mode === 'continue' && !s) {
    ui.toast('That save could not be read. Begin a new game instead.');
    return;
  }
  game = s?.g || createGame();
  field = s?.field || fieldBook();
  visited = new Set(['pallet', ...(s?.visited || [])]);
  daySeconds = s?.day || 0;
  playTime = s?.playTime ?? Math.max(0, daySeconds); // Older journeys stored just the game clock.
  facing = s?.facing ?? Math.PI;
  playing = true;
  photo = false;
  heldSprint = false;
  stick = { x: 0, z: 0 };
  keys.clear();
  if (!world.canMove(game.player.x, game.player.z, true)) {
    const t = townInfo(game.player.x, game.player.z).town;
    game.player.x = t.x;
    game.player.z = t.z + 3;
  }
  ui.close();
  ui.play();
  world.resetCamera();
  if (s?.room) {
    const b = buildings.find((b) => b.id === s.room);
    if (b) {
      enterRoom(b, true);
      // Back on the floor the save was made on, when the building still has it.
      if (Number.isInteger(s.floor) && s.floor > 1 && s.floor < 20) {
        try {
          world.roomSet(b, s.floor);
          roomFloor = s.floor;
        } catch {
          world.roomSet(b, 1);
        }
      }
      if (
        s.roomPos &&
        Number.isFinite(s.roomPos.x) &&
        Number.isFinite(s.roomPos.z) &&
        world.canMove(s.roomPos.x, s.roomPos.z, true)
      )
        roomPos = { x: s.roomPos.x, z: s.roomPos.z };
    }
  }
  ui.photo(false);
  prefs();
  sound.unlock();
  if (game.battle) enterBattle(game.battle.log.at(-1));
  else {
    updatePlace(true);
    if (!s) ui.toast('Ickatchu is at your side. Talk to Oak, then follow Route 1 north.');
  }
  save();
  sync();
}
function updatePlace(force = false) {
  if (!playing || room) return;
  let p = placeAt(game.player.x, game.player.z);
  if (noteDiscovery(game, field, game.player.x, game.player.z)) {
    save();
    sync();
  }
  if (lastPlace !== p.id || force) {
    lastPlace = p.id;
    if (p.town && !visited.has(p.id)) {
      visited.add(p.id);
      field.bond = Math.min(255, field.bond + 4);
      ui.toast(`${p.name} added to your travel map.`);
      save();
    }
    if (!photo) ui.area(p.name, p.subtitle);
    sync();
  }
}
function enterRoom(b, quiet = false) {
  room = b;
  roomFloor = 1;
  roomPos = { x: 0, z: 3 };
  world.roomKind = b.kind;
  world.roomSet(b);
  facing = Math.PI;
  setPrompt(null);
  if (!quiet) {
    sound.fx('enter');
    ui.area(b.label, townById[b.town].name);
    save();
    sync();
  }
}
// A stair or a lift carries the player to another floor of the same building.
function changeFloor(spot) {
  roomFloor = spot.floor;
  world.roomSet(room, roomFloor);
  const at = spot.arrive || { x: 0, z: 3 };
  roomPos = { x: at.x, z: at.z };
  onPad = true;
  setPrompt(null);
  sound.fx('enter');
  save();
  sync();
}
function leaveRoom(blackout = false) {
  if (!room) return;
  const b = room;
  room = null;
  roomFloor = 1;
  world.roomSet(null);
  if (!blackout) {
    game.player.x = b.door.x;
    game.player.z = b.door.z + 0.38;
    facing = 0;
  }
  setPrompt(null);
  updatePlace(true);
  save();
}
function nearest() {
  if (!playing || game.battle || locked || photo) {
    setPrompt(null);
    return;
  }
  const p = room ? roomPos : game.player;
  const candidates = [];
  const add = (kind, v, x, z, rad, prompt, h, penalty = 0) => {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < rad) candidates.push({ kind, v, x, z, h, prompt, d: d + penalty });
  };
  if (room) {
    // The person of the house and the doormat are on the floor that has them.
    const n = world.room.npc,
      mat = world.room.exit;
    if (n) add('service', room, n.x, n.z, 2.6, `Talk to ${sourceName(room)}`, 2.05);
    if (mat) add('exit', room, mat.x, mat.z, 1.32, 'Step outside', 0.66);
    // Others in the room, and things in it that can be used or read.
    for (const c of world.room.cast || [])
      add(
        'company',
        c,
        c.x,
        c.z,
        2.2,
        c.species ? `Look at ${c.name}` : `Talk to ${c.name}`,
        c.species ? shownSize(c.species) + 0.6 : 2.05,
        0.2,
      );
    for (const s of world.room.spots || [])
      add('spot', s, s.x, s.z, s.reach || 1.6, s.prompt, s.h ?? 1.3, 0.1);
  } else {
    for (const n of people) {
      if (n.id === 'snorlax' && game.flags.snorlax) continue;
      add(
        'person',
        n,
        n.x,
        n.z,
        // A Sloppymon on show is looked at over the fence of its pen.
        n.species && n.id !== 'snorlax' ? 4.2 : 2.8,
        n.id === 'snorlax'
          ? 'Inspect sleeping Snorlax'
          : n.species
            ? `Look at ${n.name}`
            : `Talk to ${n.name}`,
        n.species ? shownSize(n.species) + 0.6 : 2.0,
      );
    }
    for (const b of buildings)
      add('building', b, b.door.x, b.door.z, 2.28, `Enter ${b.label}`, 1.45);
    for (const s of sites) {
      if (Math.hypot(s.x - p.x, s.z - p.z) > 2.35) continue;
      const v = querySite(game, field, s);
      if (v.visible) add('site', s, s.x, s.z, 2.35, v.prompt, 1.68);
    }
    for (const e of world.nearWild || []) {
      if (e.hidden > world.time) continue;
      add('wild', e, e.x, e.z, 2.85, `Encounter ${e.species}`, 1.37);
    }
    for (const s of props) {
      if (s.kind === 'sign') add('sign', s, s.x, s.z, 1.65, `Read ${s.label || 'sign'}`, 1.88, 0.2);
    }
    for (const f of ferries)
      add('ferry', f, f.x, f.z, 2.35, `Board ferry to ${townById[f.to].name}`, 1.3);
    const b = world.buddyPos;
    if (b && world.buddy.visible) add('buddy', null, b.x, b.z, 1.65, 'Check on Ickatchu', 1.26, 4.6);
  }
  candidates.sort((a, b) => a.d - b.d);
  setPrompt(candidates[0] || null);
}
const ferries = [
  { x: 0, z: 116, to: 'cinnabar' },
  { x: -5, z: 219, to: 'pallet' },
  { x: 70, z: 140, to: 'cinnabar' },
];
// `toward` is where the opponent was met: a wild Sloppymon, a trainer or a shrine. Outdoors the
// fight is staged on that side of the player, in the world itself.
function enterBattle(text, toward) {
  if (!game.battle) return;
  keys.clear();
  stick = { x: 0, z: 0 };
  heldSprint = false;
  ui.close();
  currentModal = '';
  setPrompt(null);
  // After a reload in the middle of a fight, the opponent is still the person or shrine nearby
  // that started it.
  const here = (p) => Math.hypot(p.x - game.player.x, p.z - game.player.z) < 14;
  toward ??=
    people.find((p) => p.id === game.battle.opponentId && here(p)) ||
    sites.find((s) => s.id === game.battle.opponentId && here(s));
  battleField = room
    ? null
    : world.battleSpot(game.player.x, game.player.z, facing, toward, !!game.battle.trainer);
  world.battle.enter(
    game,
    game.battle.biome || placeAt(game.player.x, game.player.z).biome || 'route1',
    room,
    battleField,
  );
  ui.battle(game, text);
  sound.fx('battle');
  save();
  sync();
}
// Ordinary trainers: the people of the trails and towns who carry a team, and those the rooms
// name for their buildings. Each can be challenged once; the game's rules keep the score.
for (const p of people)
  if (p.team)
    registerTrainer({ id: p.id, name: p.name, team: p.team, payout: p.payout, role: p.role });
for (const b of buildings) for (const t of rooms.trainersIn?.(b) || []) registerTrainer(t);
/** Talks to someone who carries a team: a challenge the first time, a word once it is won. */
function challenge(who, actor) {
  if (game.beaten.includes(who.id)) return dialog(who.name, who.after || who.text || '…', actor);
  const r = interact(game, who.id);
  if (game.battle) return enterBattle([who.text, r.text].filter(Boolean).join(' '), who);
  dialog(who.name, r.text, actor);
}
function service(id, name, fallback, toward, actor) {
  if (toward?.team) return challenge(toward, actor);
  if (fallback) {
    dialog(name, fallback, actor);
    return;
  }
  const r = interact(game, id);
  if (game.battle) {
    enterBattle(r.text, toward);
    return;
  }
  if (r.shop) {
    ui.panel('shop', game);
    currentModal = 'shop';
  } else {
    sound.fx(r.healed ? 'heal' : r.gift ? 'catch' : r.quest ? 'badge' : 'talk');
    dialog(name, r.text, actor);
  }
  save();
  sync();
}
function talk() {
  if (!playing || photo || game.battle || locked) return;
  if (ui.isModal()) {
    dispatch('close');
    return;
  }
  nearest();
  if (!near) {
    ui.toast('Approach a person, door, sign or wild Sloppymon.');
    return;
  }
  const { kind, v } = near;
  if (kind === 'building') return enterRoom(v);
  if (kind === 'exit') return leaveRoom();
  if (kind === 'person')
    return service(
      v.id,
      v.name,
      v.text,
      v,
      !v.species && world.npcs.find((n) => n.id === v.id)?.obj,
    );
  if (kind === 'company')
    return v.team ? challenge(v, v.obj) : dialog(v.name, v.text, !v.species && v.obj);
  if (kind === 'spot') {
    // A Sloppymon Center's computer opens the storage boxes; anything else is read.
    if (v.action === 'storage') return dispatch('storage-pc');
    if (v.action === 'floor') return changeFloor(v);
    return dialog(v.name || room.label, v.text);
  }
  if (kind === 'service')
    return service(
      v.service,
      sourceName(v),
      !v.service ? v.text || townLore[v.town] || 'A peaceful stop on the Kanto trail.' : null,
      null,
      world.room?.patron,
    );
  if (kind === 'wild') {
    const r = encounter(game, v.biome, Math.random, v.species);
    if (game.battle) {
      v.hidden = world.time + 38;
      enterBattle(r.text, v);
    }
    return;
  }
  if (kind === 'site') {
    const r = useSite(game, field, v);
    if (r.encounter) {
      const start = interact(game, r.interactionId || v.id);
      if (game.battle) {
        enterBattle(`${r.text} ${start.text}`, v);
        return;
      }
      dialog(v.name, start.text);
    } else {
      sound.fx(r.gift ? 'catch' : r.ok ? 'badge' : 'talk');
      dialog(r.speaker || v.name, r.text);
    }
    setPrompt(null);
    save();
    sync();
    return;
  }
  if (kind === 'ferry') {
    if (!game.badges.includes('Soul Badge'))
      return dialog(
        'Ferry captain',
        'The southern currents are strong. Bring Koga’s Soul Badge from Fuchsia to borrow a surfboard or take the island ferry.',
      );
    return travel(v.to, true);
  }
  if (kind === 'sign') {
    const t = towns.find((t) => t.name === v.label);
    return dialog(
      v.label || 'Trail sign',
      v.text
        ? v.text
        : t
          ? townLore[t.id]
          : v.label === 'ROUTE 1'
            ? 'North: Viridian City and the Sloppy Mart. South: Pallet Town and Oak’s Laboratory.'
            : v.label === 'MT. MOON'
              ? 'Cross under the stone arches to reach Cerulean City.'
              : 'The northern trail runs through Viridian Forest to Pewter City.',
    );
  }
  if (kind === 'buddy') {
    sound.fx('buddy');
    if (clock > (snap.petted || 0)) {
      field.bond = Math.min(255, field.bond + 2);
      snap.petted = clock + 24;
    }
    world.cheer();
    save();
    return dialog('Ickatchu', pikaNote(game, field, placeAt(game.player.x, game.player.z).name));
  }
}
function travel(id, byFerry = false) {
  if (!playing || game.battle || locked) return;
  if (!Object.hasOwn(townById, id) || (!byFerry && !visited.has(id))) {
    ui.toast('Discover this town on foot first.');
    return;
  }
  const t = townById[id];
  if (room) leaveRoom();
  ui.close();
  currentModal = '';
  game.player.x = t.x;
  game.player.z = t.z + 3;
  facing = Math.PI;
  world.resetCamera();
  sound.fx('travel');
  travelSteps = 0;
  updatePlace(true);
  save();
  sync();
}
// A turn is acted out beat by beat (src/turn.js): each move, fall, switch and thrown ball has
// its own moment on the stage and its own line in the text box, and the status plates follow.
// The rules have already finished the turn and the game is saved; this is only the telling.
let turnTimers = [];
const later = (seconds, fn) => turnTimers.push(setTimeout(fn, seconds * 1000));
function stopTurn() {
  turnTimers.forEach(clearTimeout);
  turnTimers = [];
  locked = false;
}
const voice = (beat) =>
  beat.kind === 'move'
    ? beat.result === 'fail'
      ? null
      : beat.result === 'heal'
        ? 'heal'
        : beat.type
    : {
        faint: 'hit',
        hurt: 'hit',
        send: 'enter',
        switch: 'enter',
        ball: 'ball',
        item: 'heal',
        heal: 'heal',
      }[beat.kind] || null;
function fight(cmd) {
  if (!playing || !game.battle || locked || !cmd) return;
  const beforeBadges = game.badges.length,
    // What the status plates show while the turn is told: the fight as it stood before it.
    shown = { party: structuredClone(game.party), battle: structuredClone(game.battle) };
  const result = battleAction(game, cmd);
  if (!result.ok) {
    ui.battle(game, result.text);
    return;
  }
  save();
  locked = true;
  const { acted, told } = script(result.beats, !game.battle),
    won = result.outcome === 'won' || result.outcome === 'caught',
    plates = (text) =>
      ui.battle({ ...game, party: shown.party, battle: shown.battle }, text, { busy: true });
  let at = 0;
  for (const beat of acted) {
    beat.trainer = !!shown.battle.trainer;
    later(at, () => {
      world.battle.play(beat);
      plates(lead(beat) || beat.text);
    });
    const sounds = voice(beat);
    if (sounds)
      later(
        at +
          (beat.kind === 'move'
            ? moveStarts(beat, reduced)
            : beat.kind === 'ball' && !reduced
              ? BALL.release
              : 0),
        () => sound.fx(sounds),
      );
    // The bars move when the blow lands; a ball gives its answer when it has settled.
    later(at + impact(beat, reduced), () => {
      showBeat(shown, beat);
      plates(beat.text);
      if (beat.kind === 'ball' && beat.caught) sound.fx('catch');
    });
    at += beatSeconds(beat, reduced);
  }
  if ((won || result.outcome === 'blackout') && !reduced) {
    later(at, () => world.battle.play({ kind: won ? 'cheer' : 'defeat' }));
    at += won || shown.battle.trainer ? 1.2 : 0.9;
  }
  later(at, () => {
    turnTimers = [];
    locked = false;
    if (game.battle) {
      world.battle.enter(
        game,
        game.battle.biome || placeAt(game.player.x, game.player.z).biome || 'route1',
        room,
        battleField,
      );
      ui.battle(game, told);
    } else {
      world.battle.leave();
      ui.battle(null);
      if (result.outcome === 'blackout') {
        if (room) leaveRoom(true);
        world.resetCamera();
      }
      if (game.badges.length > beforeBadges) {
        field.bond = Math.min(255, field.bond + 8);
        world.cheer();
        sound.fx('badge');
      }
      travelSteps = -7;
      nextEncounter = 12 + Math.random() * 18;
      ui.close();
      dialog(
        game.flags.champion && result.outcome === 'won'
          ? 'Hall of Fame'
          : game.badges.length > beforeBadges
            ? 'Badge earned'
            : result.outcome === 'caught'
              ? 'Sloppydex updated'
              : 'Battle report',
        told,
      );
    }
    sync();
    save();
  });
}
function dispatch(action, payload) {
  if (action === 'menu-sound') {
    if (!mute) {
      if (sound.ctx?.state !== 'running') sound.unlock();
      sound.menu(payload);
    }
    return;
  }
  if (action === 'prologue' && !playing) {
    sound.unlock();
    opening.open(!!readSave());
    return;
  }
  if (action === 'new' || action === 'continue') return start(action);
  if (action === 'sound') {
    mute = !mute;
    sound.unlock();
    sound.setMute(mute);
    prefsSave();
    sync();
    return;
  }
  if (action === 'reduced') {
    reduced = typeof payload === 'boolean' ? payload : !reduced;
    setSurfaceQuality({ reducedMotion: reduced });
    prefsSave();
    sync();
    return;
  }
  if (action === 'joystick') {
    stick = { x: clamp(Number(payload?.x) || 0, -1, 1), z: clamp(Number(payload?.z) || 0, -1, 1) };
    return;
  }
  if (action === 'sprint') {
    heldSprint = !!payload;
    return;
  }
  if (action === 'close') {
    if (photo) {
      photo = false;
      ui.photo(false);
      world.resetCamera();
    } else {
      ui.close();
      currentModal = '';
    }
    sync();
    return;
  }
  if (!playing) return;
  if (action === 'battle') return fight(payload);
  if (game.battle || locked) return;
  if (action === 'save') {
    const written = save();
    if (written) sound.fx('save');
    dialog(
      'Save',
      written
        ? 'Your game was saved.'
        : 'Your game could not be saved. Free space or allow local storage, then try again.',
    );
    return;
  }
  if (action === 'cry') {
    sound.cry(recordFor(payload));
    return;
  }
  if (action === 'inspect') {
    if (!specimens.open(payload, reduced))
      ui.toast('The specimen viewer is unavailable on this device.');
    return;
  }
  if (action === 'interact') return talk();
  if (action === 'travel') return travel(typeof payload === 'string' ? payload : payload?.id);
  if (action === 'photo') {
    if (ui.isModal()) ui.close();
    currentModal = '';
    photo = !photo;
    ui.photo(photo);
    setPrompt(null);
    sync();
    return;
  }
  if (action === 'storage-pc') {
    ui.panel('box', game);
    currentModal = 'party';
    sync();
    return;
  }
  if (['map', 'party', 'journal', 'settings', 'controls', 'shop'].includes(action)) {
    if (photo) {
      photo = false;
      ui.photo(false);
    }
    if (currentModal === action && ui.isModal()) return dispatch('close');
    ui.panel(action, game);
    currentModal = action;
    sync();
    return;
  }
  if (action === 'buy' || action === 'lead' || action === 'storage' || action === 'potion') {
    const r =
      action === 'buy'
        ? buy(game, typeof payload === 'string' ? payload : payload?.item, payload?.quantity)
        : action === 'lead'
          ? switchLead(game, payload)
          : action === 'potion'
            ? usePotion(game, payload ?? 0)
            : payload?.box === -1
              ? deposit(game, payload.party)
              : swapBox(game, payload?.box, payload?.party);
    sound.fx(r.ok ? 'save' : 'talk');
    save();
    sync();
    ui.panel(action === 'buy' ? 'shop' : action === 'storage' ? 'box' : 'party', game);
    ui.toast(r.text);
    return;
  }
}
function movement(dt) {
  speedMotion = 0;
  groundSpeed = 0;
  activeGamepad = false;
  let ax = stick.x,
    az = stick.z,
    gamepad;
  try {
    gamepad = [...(navigator.getGamepads?.() || [])].find(Boolean);
  } catch {}
  if (gamepad) {
    activeGamepad = true;
    const a = gamepad.axes;
    ax += Math.abs(a[0]) > 0.16 ? a[0] : 0;
    az += Math.abs(a[1]) > 0.16 ? a[1] : 0;
    if (!ui.isModal() && !game.battle) {
      if (Math.abs(a[2]) > 0.16) world.yaw -= a[2] * dt * 2;
      if (Math.abs(a[3]) > 0.16) world.pitch = clamp(world.pitch + a[3] * dt * 0.9, 0.05, 1.06);
    }
    const b = !!gamepad.buttons[0]?.pressed;
    if (b && !padA) dispatch('interact');
    padA = b;
  }
  if (!playing || game.battle || locked || ui.isModal() || photo) return;
  if (keys.has('KeyQ')) world.yaw += 1.9 * dt;
  if (keys.has('KeyX') || keys.has('KeyR')) world.yaw -= 1.9 * dt;
  ax +=
    (+keys.has('KeyD') || +keys.has('ArrowRight')) - (+keys.has('KeyA') || +keys.has('ArrowLeft'));
  az += (+keys.has('KeyS') || +keys.has('ArrowDown')) - (+keys.has('KeyW') || +keys.has('ArrowUp'));
  let len = Math.hypot(ax, az);
  if (len < 0.04) return;
  const surface = room ? roomPos : game.player,
    run =
      heldSprint || keys.has('ShiftLeft') || keys.has('ShiftRight') || gamepad?.buttons[1]?.pressed,
    // A jog and a sprint outdoors, a walk and a jog indoors, in metres a second: paces at which
    // Red's feet stay planted on the ground.
    spd = (room ? (run ? 4 : 2.7) : run ? 7 : 4.4) * Math.min(1, len),
    yaw = room ? 0 : world.yaw;
  const dx = ((Math.cos(yaw) * ax + Math.sin(yaw) * az) / len) * dt * spd,
    dz = ((-Math.sin(yaw) * ax + Math.cos(yaw) * az) / len) * dt * spd,
    surf = game.badges.includes('Soul Badge');
  let prevX = surface.x,
    prevZ = surface.z;
  if (world.canMove(surface.x + dx, surface.z, surf)) surface.x += dx;
  if (world.canMove(surface.x, surface.z + dz, surf)) surface.z += dz;
  const dist = Math.hypot(surface.x - prevX, surface.z - prevZ);
  if (dist > 1e-4) {
    const want = Math.atan2(surface.x - prevX, surface.z - prevZ);
    facing += Math.atan2(Math.sin(want - facing), Math.cos(want - facing)) * Math.min(1, dt * 16);
    speedMotion = run ? 1.52 : 0.9;
    groundSpeed = dist / Math.max(dt, 1e-3);
    game.player.facing = facing;
    if (room) {
      // A warp pad carries the player to its partner. It works again only after they have
      // stepped off, so arriving on a pad does not send them straight back.
      const pad = padAt(world.room, surface.x, surface.z);
      if (pad && !onPad && world.canMove(pad.to.x, pad.to.z)) {
        surface.x = pad.to.x;
        surface.z = pad.to.z;
        sound.fx('travel');
      }
      onPad = !!pad;
    }
    if (!room) {
      const biome = placeAt(surface.x, surface.z).biome,
        p = pathInfo(surface.x, surface.z);
      if (
        biome &&
        (grassHabitat(surface.x, surface.z) || (shore(surface.x, surface.z) < -1 && p.route?.water))
      )
        travelSteps += dist;
      if (travelSteps > nextEncounter) {
        travelSteps = 0;
        nextEncounter = 18 + Math.random() * 17;
        if (biome) {
          const r = encounter(game, biome);
          if (game.battle) enterBattle(r.text);
        }
      }
    }
  } else if (
    !room &&
    !surf &&
    shore(surface.x + dx, surface.z + dz) < -0.65 &&
    clock > (snap.water || 0)
  ) {
    ui.toast('Deep water. Earn the Soul Badge in Fuchsia to surf.');
    snap.water = clock + 10;
  }
}
const bindings = {
  KeyM: 'map',
  KeyP: 'party',
  KeyJ: 'journal',
  KeyI: 'journal',
  KeyV: 'photo',
  KeyH: 'controls',
  KeyF: 'photo',
  KeyB: 'party',
};
function controls() {
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const editing = /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName);
    if (editing) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      if (photo || ui.isModal() || game.battle) dispatch('close');
      else if (playing) dispatch('settings');
      return;
    }
    if (!playing) return;
    if (game.battle) {
      if (e.repeat || locked || ui.isModal()) return;
      if (/^Digit[1-4]$/.test(e.code)) {
        e.preventDefault();
        fight({ type: 'move', index: Number(e.code.slice(-1)) - 1 });
      }
      return;
    }
    if (e.code === 'KeyE' || (e.code === 'Space' && e.target.tagName !== 'BUTTON')) {
      e.preventDefault();
      if (!e.repeat) talk();
      return;
    }
    if (bindings[e.code]) {
      if (!e.repeat) {
        e.preventDefault();
        dispatch(bindings[e.code]);
      }
      return;
    }
    if (e.code === 'KeyC') {
      if (!e.repeat) world.resetCamera();
      return;
    }
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'ShiftLeft',
        'ShiftRight',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyQ',
        'KeyR',
        'KeyX',
      ].includes(e.code)
    ) {
      if (!ui.isModal()) e.preventDefault();
      keys.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  const release = () => {
    keys.clear();
    stick = { x: 0, z: 0 };
    heldSprint = false;
    drag = null;
  };
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      release();
      save();
    }
  });
  window.addEventListener('pagehide', save);
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing || game.battle || ui.isModal()) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* A pointer that is already gone is released by pointerup or pointercancel. */
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    world.rotate(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const up = (e) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!playing || ui.isModal()) return;
      e.preventDefault();
      world.zoom(e.deltaY);
    },
    { passive: false },
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
function fail(e) {
  console.error(e);
  boot.hidden = false;
  boot.replaceChildren();
  const h = document.createElement('h1');
  h.textContent = 'Sloppymon Yellow could not start';
  const p = document.createElement('p');
  p.textContent = /webgl|context/i.test(String(e))
    ? 'Kanto needs WebGL 2. Enable hardware acceleration in your browser, then reload.'
    : 'A game resource did not load. Reload the page or restart the local server.';
  const b = document.createElement('button');
  b.textContent = 'Reload adventure';
  b.onclick = () => location.reload();
  boot.append(h, p, b);
}
function loop(ms) {
  try {
    if (document.hidden) {
      stamp = ms;
      requestAnimationFrame(loop);
      return;
    }
    const raw = stamp ? Math.min(2, (ms - stamp) / 1000) : 1 / 60;
    stamp = ms;
    const dt = Math.min(0.075, raw);
    clock += dt;
    if (opening?.active) {
      opening.frame(dt, reduced);
      sound.tick('pallet', 0, clock, opening.phase > 1);
      requestAnimationFrame(loop);
      return;
    }
    if (playing) {
      daySeconds += dt;
      playTime += raw;
      movement(dt);
      if (clock > lastSeconds + 0.1) {
        lastSeconds = clock;
        updatePlace();
        nearest();
        bearing(!room && !world.battle.active && !photo && !ui.isModal(), game, world.yaw);
      }
      if (clock - syncAt > 1.25) sync();
      if (clock - saveAt > 3.6) save();
    }
    lastView = {
      state: game,
      field,
      title: !playing,
      local: room ? roomPos : game.player,
      move: speedMotion,
      speed: groundSpeed, // metres a second over the ground, for the walk and run cycles
      face: facing,
      reduced,
      photo,
      speaker: currentModal === 'dialogue' && ui.isModal() ? speaker : null,
      marker: near && near.kind !== 'buddy' && !ui.isModal() ? near : null,
      daySeconds,
    };
    world.render(lastView, dt, raw);
    if (playing)
      sound.tick(
        game.battle ? 'battle' : placeAt(game.player.x, game.player.z).biome || 'pallet',
        speedMotion,
        clock,
        !!room,
      );
    requestAnimationFrame(loop);
  } catch (e) {
    fail(e);
  }
}
// Read-only diagnostics for field testing. No mutation, warping, money or battle cheats.
function diagnostics() {
  return {
    ready: !!world,
    playing,
    frames: world?.frames || 0,
    mode: world?.battle.active ? 'battle' : !playing ? 'title' : room ? 'interior' : 'field',
    x: +game.player.x.toFixed(2),
    z: +game.player.z.toFixed(2),
    localX: +(room ? roomPos.x : game.player.x).toFixed(2),
    localZ: +(room ? roomPos.z : game.player.z).toFixed(2),
    near: near?.v?.id || near?.v?.species || near?.kind,
    room: room?.id || null,
    floor: room ? roomFloor : null,
    // The floor plan of the room the player is in, for the playtest to find its way.
    roomPlan:
      room && world?.room
        ? {
            bounds: world.room.bounds,
            solids: world.room.solids,
            npc: world.room.npc,
            cast: (world.room.cast || []).map(({ x, z, reach }) => ({ x, z, reach })),
            warps: world.room.warps,
          }
        : null,
    location: placeAt(game.player.x, game.player.z).name,
    visited: [...visited],
    parcel: !!game.flags.parcel,
    dex: !!game.flags.dex,
    foe: game.battle?.enemy.species || null,
    party: game.party.map((m) => m.species),
    badges: [...game.badges],
    photo,
    fps: Math.round(world?.fps || 0),
    resolutionScale: world?.cap,
    surfaceQuality: getSurfaceQuality(),
    fieldParticles: world ? { ...world.fieldAir.stats } : null,
    trainerCues: world?.battle.active ? [world.battle.redCue, world.battle.foeCue] : null,
    speaker: currentModal === 'dialogue' && ui?.isModal() ? speaker?.name || null : null,
    triangles: (world?.finish.stats || world?.renderer.info.render)?.triangles,
    calls: (world?.finish.stats || world?.renderer.info.render)?.calls,
    webgl2: world?.renderer.capabilities.isWebGL2 || false,
    renderSize: [canvas.width, canvas.height],
  };
}
(async () => {
  try {
    prefs();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    world = new World(canvas);
    ui = createUI(root, dispatch, atlas);
    specimens = new Specimens(root);
    bearing = navigatorHUD($('#game'));
    opening = new Opening(world, root, sound, (begin) => {
      if (begin) start('new');
      else {
        ui.title(!!readSave());
        sync();
      }
    });
    ui.title(!!readSave());
    sync();
    controls();
    Object.defineProperty(window, 'kantoDiagnostics', { value: diagnostics });
    // Review tool: what the current view costs to draw, in milliseconds a frame. Reading a pixel
    // back makes the browser wait until the graphics card has finished the frame (gl.finish does
    // not), so the figure is real and also works while the browser rations frames.
    Object.defineProperty(window, 'kantoBench', {
      value(frames = 12) {
        if (!lastView) return null;
        const gl = world.renderer.getContext(),
          pixel = new Uint8Array(4),
          from = performance.now();
        for (let i = 0; i < frames; i++) {
          world.render(lastView, 0, 1 / 60);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        }
        return +((performance.now() - from) / frames).toFixed(2);
      },
    });
    // For looking at motion where the browser rations frames: moves the picture on by so many
    // seconds, a sixtieth at a time, and leaves the last frame on the canvas. Only what is
    // drawn advances (animation, effects, camera); nothing in the game itself moves.
    Object.defineProperty(window, 'kantoStep', {
      value(seconds = 1 / 60) {
        if (!lastView) return null;
        const frames = Math.max(1, Math.min(600, Math.round(seconds * 60)));
        for (let i = 0; i < frames; i++) world.render(lastView, 1 / 60, 1 / 60);
        return frames;
      },
    });
    boot.hidden = true;
    requestAnimationFrame(loop);
  } catch (e) {
    fail(e);
  }
})();
