import { bindHideout } from './hideout.js';
import { b1Walk, SPIN_LAYOUT } from './spinners/board.js';
import { blockedRideAction, createSpinner, manualSpinnerStep } from './spinners/motion.js';
import { futureSpinner, spinnerEnvelope, spinnerStand, usesSpinnerLayout } from './spinners/save.js';
import './shell.css';
import './boot.css';
import './specimen.css';
import { Specimens } from './specimen.js';
import { createEvolutionView } from './presentation/evolution-view.js';
import { createBattleEntry } from './presentation/battle-entry.js';
import { firstCommandGate } from './presentation/first-command.js';
import { Opening } from './opening.js';
// PALLET HOOKS: story owns the opening; movement, rendering, saves and battle stay shared.
import { hidePalletPerson, newPalletJourney, palletPending } from './story/pallet.js';
import { palletPlay } from './story/pallet-play.js';
import { navigatorHUD } from './navigation.js';
import { sites, querySite, useSite, expeditionRoom } from './expeditions.js';
import { fieldBook, studyList, noteDiscovery, pikaNote } from './fieldbook.js';
atlas.sites = sites;
atlas.shore = shore; // the map panel draws its coast from the real shoreline
import './interface.css';
import { createUI } from './interface.js';
import { recordFor } from './ui/register.js';
import { World } from './world.js';
import { prepareDeparture } from './render/departure.js';
import { getSurfaceQuality } from './render/surfaces.js';
import { expSharePreference } from './ui/exp-share.js';
import { streamButtonPreference } from './ui/stream-button.js';
import { STREAM_PACE } from './stream/index.js';
import { SHORTCUTS, STREAM_KEY, STREAM_PAD_BUTTON, streamAllowed, streamWanted } from './stream/control.js';
import { storedMute, storeMute } from './ui/preferences.js';
import { FieldSound } from './sound.js';
import { bindLavender, readLavenderLegacy } from './lavender.js';
import { TOWER_LAYOUT } from './story/tower-plan.js';
import { towerLocation, towerStand } from './story/tower-save.js';
import { sleeperAt } from './core/lavender-sites.js';
import {
  mapCue,
  onGangway,
  battleCue,
  encounterCue,
  victoryCue,
  badgeCue,
  rewardCues,
  SCENE_CUES,
} from './music/cues.js';
import { journeyStore, fromNewerEdition } from './journey-store.js';
import { upgradeJourney } from './core/save-migration.js';
import {
  PERSON_KEYS,
  displayName,
  personName,
  placeName,
  speciesName,
  temperamentName,
  term,
} from './locales/names/index.js';
import { copy } from './locales/ui/index.js';
import { copy as systemCopy } from './locales/system/index.js';
import { registerInduction } from './hall-record.js';
import { lockGameSurface } from './ui/game-surface.js';
import { centerVisit } from './center/visit.js';
import { learnPrompt } from './ui/learn-prompt.js';
import { registeredCenter, counterPos } from './center/treatment.js';
import { createObserver, fileSurvey, trailQuestions } from './trail-survey.js';
import { studySight } from './survey-sight.js';
import { indexFieldPrompts, pickFieldPrompt } from './field-prompts.js';
import { approachBlocked, approachOffer, approachWatch } from './approach.js';
import { createSpot, unseen } from './spot.js';
import { OWN_SIGHT, fieldEnv, roomEnv } from './trainer-sight.js';
import { actorContact } from './field-contact.js';
import { ahead, recommended } from './story/stages.js';
import { earlyRecord, noteWarning, wardenFor, warningDue } from './story/early.js';
import { shownSize } from './scale.js';
import { padAt, roomSpeechClear } from './roomwalk.js';
import { BALL, beatSeconds, closingSeconds, impact, lead, moveStarts, script, showBeat } from './turn.js';
import { fightSounds } from './sound/fight.js';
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
  VERSION,
  interact,
  encounter,
  battleAction,
  buy,
  switchLead,
  swapBox,
  deposit,
  boardPartner,
  collectPartner,
  walkDayCare,
  usePotion,
  pendingMove,
  objective,
  GYMS,
  habitatLook,
  registerTrainer,
  trainerFor,
} from './core/game.js';
const $ = (s) => document.querySelector(s),
  canvas = $('#world'),
  root = $('#interface'),
  boot = $('#boot');
// The loading screen shows the stages this file really reaches (src/boot.css): the script has
// arrived and runs, the world is built, the game is ready.
const bootStage = (stage) => {
  boot.dataset.stage = stage;
  performance.mark(`boot:${stage}`);
};
bootStage('script');
lockGameSurface(document.getElementById('game'));
// The tab keeps the title the page was built with (the brand first, then what the game is, for
// search engines: docs/SEO.md). The build reads it from the catalogs, so it follows a rename.
const expShare = expSharePreference();
const streamPad = streamButtonPreference();
const saves = journeyStore(
  () => window.localStorage,
  decodeSave,
  (raw) => fromNewerEdition(raw, VERSION),
  upgradeJourney,
);
let freshJourney = false,
  returningFromBlackout = false,
  interrupted = false;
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
const sound = new FieldSound(),
  spinner = createSpinner(),
  observer = createObserver();
// Presentation-only state: never serialize a transient sound or use one to advance a battle.
let stagedBattleMusic = null,
  reportMusic = null,
  pcOpen = false, // the storage computer of a Center is on
  alarmOff = false, // the fight is won: the alarm of a red bar stays off until the next one
  sceneMusic = undefined; // what an evolution asks of the music: undefined (not its business), null (silence) or a cue
const berth = sites.find((s) => s.id === 'ss-anne-berth'),
  helm = sites.find((s) => s.id === 'ss-anne-captain');
const inNotebookView = (e) => studySight(world, game.player, e);
const noteLocation = (e) => placeAt(e.x, e.z).name;
let game = createGame(),
  early = earlyRecord(), // what the journey remembers of being early (src/story/early.js)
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
  heldStream = false, // the P button of the touch pad (src/stream: cosmetic)
  padStream = false, // and a pad's X
  streamFree = false,
  stick = { x: 0, z: 0 },
  mute = false,
  failedSave = false,
  speedMotion = 0;
const pallet = palletPlay({ game: () => game, room: () => room, openRoom: enterRoom,
  redraw: () => { world.roomSet(room, roomFloor); setPrompt(null); },
  capture: done => opening.open(done), battle: enterBattle, say: dialog,
  receiveCue: () => sound.play('item.key', { append: false }),
  toast: s => ui.toast(s), persist: () => { save(); sync(); } });
const keys = new Set(),
  snap = {};
let activeGamepad = false,
  padA = false,
  lastSeconds = 0;
let centerReturn = null; // Only a presentation receipt; core.blackout already restored this team.
const centerCare = centerVisit({ ui: () => ui, world: () => world, room: () => room, at: () => roomPos,
  game: () => game, lock(on) { locked = on; keys.clear(); stick = {x:0,z:0}; heldSprint = heldStream = false; setPrompt(null); },
  restore() { const r = interact(game, 'center'); if (!r.healed) return false; sync(); return save(); },
  // One guarded sequence: a machine sound per occupied socket, then one completion cue.
  // For blackouts the rules already healed the party, but the treatment still has its cue.
  cue() {
    sound.music.events(rewardCues('center', { healed: true }, game.party.length));
    // Consume a recovery presentation as soon as it plays, not on a later Done button.
    // Closing/reloading between the restored-party receipt and Done cannot play it twice.
    if (centerReturn) { centerReturn = null; save(); }
  },
  returned(recovery, accepted) { if (recovery) centerReturn = null; if (accepted) save(); sync(); },
});
// "Forget which move?" (src/ui/learn-prompt.js): asked in the shared text window as soon as
// nothing else has the screen, after a fight's report and after an evolution, one move at a
// time. What waits is in the save, so it is asked again after a reload.
const learn = learnPrompt({
  ui: () => ui,
  game: () => game,
  saved() { sync(); save(); },
  // A move forgotten for a new one: "1, 2 and... Poof!" with the music paused, then the jingle
  // of a move learned on gaining a level (docs/SOUND-EFFECTS.md).
  sound(kind) {
    if (kind !== 'learned') return;
    sound.play('battle.forgot', { quiet: true });
    sound.play('battle.learned', { after: true });
  },
});
/** True when nothing else has the screen and the player could be asked a question. */
const idle = () =>
  playing && !game.battle && !world.battle.active && !locked && !photo && !ui.isModal() &&
  !battleEntry.active && !evolutionView.active && !centerCare.active && !spinner.active &&
  !opening?.active && !spot.holding && !palletPending(game.flags);
function admitCenterReturn() {
  const b = centerReturn && registeredCenter(game, buildings);
  if (!b || b.id !== centerReturn) { centerReturn = null; return false; }
  if (room?.id !== b.id) enterRoom(b, true);
  roomPos = {...counterPos}; facing = Math.PI;
  return centerCare.begin(true);
}
// Sound is the one thing this device remembers about the field. The game has one
// presentation, full motion: no stored setting and no system setting changes it.
function prefs() {
  mute = storedMute(mute);
  sound.setMute(mute);
}
function decodeSave(raw) {
  try {
    const packet = JSON.parse(upgradeJourney(raw)); // an older edition's strings, renamed
    if (!packet || futureSpinner(packet) || (packet.room === 'tower' && packet.towerLayout > TOWER_LAYOUT)) return null;
    const g = deserialize(packet.game);
    if (!g) return null;
    readLavenderLegacy(g, packet.field);
    return {
      g,
      field: fieldBook(packet.field),
      visited: Array.isArray(packet.visited)
        ? packet.visited.filter((v) => Object.hasOwn(townById, v))
        : ['pallet'],
      // A save from before warnings were kept has none: the towns on its map say how far it
      // had already been, and nothing up to there is warned about.
      early: earlyRecord(packet.early, Array.isArray(packet.visited) ? packet.visited : []),
      day: Number.isFinite(packet.day) ? packet.day : 0,
      playTime: Number.isFinite(packet.playTime) && packet.playTime >= 0 ? packet.playTime : null,
      room: typeof packet.room === 'string' ? packet.room : null,
      floor: Number.isInteger(packet.floor) ? packet.floor : 1,
      roomPos: packet.roomPos,
      spinnerLayout: packet.spinnerLayout,
      spinnerRetry: usesSpinnerLayout(packet.room, packet.floor) && packet.spinnerLayout === SPIN_LAYOUT && packet.spinnerRetry === true,
      ...towerLocation(packet,g),
      centerReturn: !g.battle && packet.centerReturn === packet.room && registeredCenter(g, buildings)?.id === packet.room ? packet.room : null,
      ...(Number.isFinite(packet.facing) && { facing: packet.facing }),
    };
  } catch {
    return null;
  }
}
function showTitle() {
  const slot = saves.inspect();
  if (!slot.value?.room && !slot.value?.g.battle)
    prepareDeparture(world, slot.value?.g.player ?? game.player);
  ui.title(!!slot.value, slot.occupied);
  if (slot.status === 'damaged')
    ui.toast(systemCopy('save.damaged'));
  if (slot.status === 'newer')
    ui.toast(systemCopy('save.newer'));
  if (slot.status === 'unavailable')
    ui.toast(systemCopy('save.unavailable'));
}
function saveWarning() {
  return failedSave === 'conflict'
    ? systemCopy('save.conflict')
    : systemCopy('save.failed');
}
function save(manual = false) {
  if (!playing || interrupted) return false;
  saveAt = clock;
  // Rules have already sent a defeated party to its rest point, even if the gym is still
  // on screen for the final faint. Never pair that new world position with the old room.
  const arrival = returningFromBlackout && centerReturn ? registeredCenter(game, buildings) : null;
  const location = returningFromBlackout ? arrival : room;
  const status = saves.write(
    {
      game: serialize(game),
      field,
      visited: [...visited],
      early,
      day: daySeconds,
      playTime,
      room: location?.id ?? null,
      ...(location?.id === 'tower' && {towerLayout:TOWER_LAYOUT}),
      roomPos: arrival ? counterPos : location ? roomPos : null,
      floor: arrival ? 1 : location ? roomFloor : 1,
      facing: arrival ? Math.PI : facing,
      ...spinnerEnvelope(location?.id,roomFloor,roomPos,facing,spinner),
      ...(centerReturn && {centerReturn}),
    },
    freshJourney,
    manual === true,
  );
  if (status === 'saved') {
    failedSave = false;
    freshJourney = false;
    return true;
  }
  const notify = failedSave !== status;
  failedSave = status;
  if (notify) ui?.toast(saveWarning());
  return false;
}
function details() {
  const loc = placeAt(game.player.x, game.player.z),
    roomLabel = world?.room?.label || room?.label;
  return {
    place: roomLabel || loc.name,
    objective: objective(game),
    muted: mute,
    expShare: expShare.enabled,
    streamButton: streamPad.enabled,
    visited: [...visited],
    biome: loc.biome || 'town',
    fps: Math.round(world.fps),
    photo,
    heading: world.yaw,
    room: roomLabel || null,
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
  const s = h?.prompt || '', spinnerHint = !!s && !!world?.room?.spinner;
  if (s !== snap.prompt || spinnerHint !== snap.spinnerHint) {
    root.classList.toggle('spinner-hint', spinnerHint);
    ui.prompt(s);
    snap.prompt = s;
    snap.spinnerHint = spinnerHint;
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
  center: 'the SloppyMon Center nurse',
  mart: 'Mart clerk',
  'day-care': 'Day Care keeper',
  museum: 'Museum curator',
  league: 'League attendant',
  jessie: 'Team Rocket',
};
function sourceName(b) {
  if(b.id === 'tower') return 'Channeler';
  // Mr. Fuji's house is kept by a volunteer, who speaks as "Volunteer" (src/lavender.js): the
  // prompt names the same person, not the building.
  if (b.id === 'lavender-home') return 'Volunteer';
  return noun[b.service] || GYMS.find((g) => g.id === b.service)?.name || b.label;
}
// sourceName is the ID of whoever keeps a room (a person, or the building itself); this is
// what the player reads.
function sourceLabel(b) {
  const id = sourceName(b);
  return Object.hasOwn(PERSON_KEYS, id) ? personName(id) : placeName(id);
}
function start(mode) {
  stopTurn();
  learn.reset();
  if (playing) return;
  const slot = mode === 'continue' ? saves.inspect() : null;
  const s = slot?.value;
  freshJourney = mode === 'new';
  returningFromBlackout = false;
  if (mode === 'continue' && !s) {
    ui.toast(systemCopy('save.unreadable'));
    return;
  }
  game = s?.g || newPalletJourney(); // PALLET: old saves do not replay the opening.
  world.palletFlags = game.flags;
  field = s?.field || fieldBook();
  early = s?.early || earlyRecord();
  observer.reset();
  visited = new Set(['pallet', ...(s?.visited || [])]);
  daySeconds = s?.day || 0;
  playTime = s?.playTime ?? Math.max(0, daySeconds); // Older journeys stored just the game clock.
  facing = s?.facing ?? Math.PI;
  centerReturn = s?.centerReturn ?? null;
  playing = true;
  photo = false;
  heldSprint = heldStream = false;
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
    const b = buildings.find((b) => b.id === s.room) || expeditionRoom(game, s.room);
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
      if (b.id === 'tower') roomPos = towerStand(world.room, roomFloor, s.roomPos);
      else if (usesSpinnerLayout(b.id, roomFloor))
        roomPos = spinnerStand(b.id, roomFloor, world.room, s.roomPos, s.spinnerLayout, game.flags, field);
      facing = s.facing ?? facing;
    }
  }
  ui.photo(false);
  prefs();
  sound.unlock();
  pallet.resume(!s); // Restore the room before resuming a saved fight; do not replay its entry.
  if (game.battle) enterBattle(game.battle.log.at(-1), null, false);
  else updatePlace(true);
  const stored = save();
  if(s?.spinnerRetry && !game.battle) ui.toast(systemCopy('save.spinnerRetry'));
  if (slot?.status === 'recovered' && stored)
    ui.toast(systemCopy('save.restored'));
  if (centerReturn) admitCenterReturn(); // CENTER: resume presentation only; core already healed.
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
      ui.toast(copy('field.addedToMap', { place: placeName(p.name) }));
      save();
    }
    if (!photo) ui.area(placeName(p.name), p.subtitle, aheadNote(p.id));
    sync();
  }
}
function enterRoom(b, quiet = false, floor = 1, at = { x: 0, z: 3 }, via = 'door') {
  spinner.reset();
  room = b;
  roomFloor = floor;
  roomPos = at;
  world.roomKind = b.kind;
  world.roomSet(b, floor);
  setPrompt(null);
  if (!quiet) {
    facing = Math.PI; // A freshly entered door faces inward; Continue keeps the saved heading.
    // A door of the open world has the sound of going in; a hatch or a cave mouth has the other.
    sound.play(via === 'door' ? 'field.inside' : 'field.outside');
    ui.area(placeName(b.label), placeName(townById[b.town].name), aheadNote(b.id));
    save();
    sync();
  }
}
// An ordinary stair stays in its building. A passage's far stair changes station as well:
// save the correct outdoor anchor before the destination lobby or its doormat can save.
function changeFloor(spot) {
  if(spinner.active)return;
  spinner.reset();
  if (spot.destination) {
    const end = buildings.find((b) => b.id === spot.destination);
    if (!end) return ui.toast(copy('field.stairClosed'));
    room = end;
    world.roomKind = end.kind;
    game.player.x = end.door.x;
    game.player.z = end.door.z + 0.38;
  }
  roomFloor = spot.floor;
  world.roomSet(room, roomFloor);
  if (spot.facing != null) facing = spot.facing;
  if (spot.announce) ui.area(placeName(world.room.label));
  const at = spot.arrive || { x: 0, z: 3 };
  roomPos = { x: at.x, z: at.z };
  onPad = true;
  setPrompt(null);
  if (spot.lift) {
    // A lift's ride (a floor chosen at the Hideout's panel, the lift of the Silk Road office): it
    // rattles for as long as the original's does, then its bell. Walking into a cab or out of
    // its door is an ordinary way through.
    sound.play('lift.rattle', { repeat: { every: 2, count: 100 }, quiet: true });
    sound.play('lift.arrive', { after: true, quiet: true });
  } else sound.play('field.outside');
  save();
  sync();
  hideout.arrived(); // Tower encounters respond to footsteps or an explicit interaction.
}
function leaveRoom(blackout = false) {
  if (!room || (spinner.active&&!blackout)) return;
  spinner.reset();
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
  if (!blackout) sound.play('field.outside');
  updatePlace(true);
  save();
}
function nearest(offered) {
  if (!playing || game.battle || locked || photo || spinner.active) {
    setPrompt(null);
    return;
  }
  const p = room ? roomPos : game.player;
  const candidates = [];
  const add = (kind, v, x, z, rad, prompt, h, penalty = 0) => {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d >= rad) return;
    if (
      room &&
      (kind === 'service' || kind === 'company' || (kind==='spot' && usesSpinnerLayout(room.id,roomFloor))) &&
      !roomSpeechClear(world.room, p, { x, z })
    )
      return;
    // A prompt may be given as a function: its text is read from the catalog only once the
    // thing is in reach, not for everything nearby on every frame.
    candidates.push({ kind, v, x, z, h, prompt: typeof prompt === 'function' ? prompt() : prompt, d: d + penalty });
  };
  if (room) {
    // The person of the house and the doormat are on the floor that has them.
    const n = world.room.npc,
      mat = world.room.exit;
    if (n && !(room.service === 'center' && centerCare.blocked())) add('service', room, n.x, n.z, 2.6, () => copy('field.talkToKeeper', { name: sourceLabel(room) }), 2.05);
    if (mat) add('exit', room, mat.x, mat.z, 1.32, () => copy('field.stepOutside'), 0.66);
    // Others in the room, and things in it that can be used or read.
    for (const c of world.room.cast || [])
      if(!c.castOnly) add(
        'company',
        c,
        c.x,
        c.z,
        2.2,
        c.prompt ||
          (() =>
            c.species
              ? copy('field.lookAtCompany', { name: personName(c.name) })
              : copy('field.talkToCompany', { name: personName(c.name) })),
        c.species ? shownSize(c.species) + 0.6 : 2.05,
        0.2,
      );
    for (const s of world.room.spots || [])
      add('spot', s, s.x, s.z, s.reach || 1.6, s.prompt, s.h ?? 1.3, 0.1);
  } else {
    const fixed = localPrompts(p.x, p.z);
    for (const n of fixed.people) {
      if (hidePalletPerson(game.flags, n.id) || (n.sleepFlag && game.flags[n.sleepFlag])) continue;
      const at = standing(n); // where they are now: somebody may have walked over (src/spot.js)
      add(
        'person',
        n,
        at.x,
        at.z,
        // A SloppyMon on show is looked at over the fence of its pen.
        n.species && !n.sleepFlag ? 4.2 : 2.8,
        () =>
          n.sleepFlag
            ? copy('field.inspectSnorlax')
            : n.species
              ? copy('field.lookAtPerson', { name: personName(n.name) })
              : copy('field.talkToPerson', { name: personName(n.name) }),
        n.species ? shownSize(n.species) + 0.6 : 2.0,
      );
    }
    for (const b of fixed.buildings)
      add('building', b, b.door.x, b.door.z, 2.28, () => copy('field.enter', { place: placeName(b.label) }), 1.45);
    for (const s of fixed.sites) {
      if (Math.hypot(s.x - p.x, s.z - p.z) > 2.35) continue;
      const v = querySite(game, field, s);
      if (v.visible) add('site', s, s.x, s.z, 2.35, v.prompt, 1.68);
    }
    for (const e of world.nearWild || []) {
      if (e.hidden > world.wildTime) continue;
      add(
        'wild',
        e,
        e.x,
        e.z,
        2.85,
        () => copy('field.encounter', { species: speciesName(e.species), temperament: temperamentName(e.temperament) }),
        shownSize(e.species) + 0.36,
      );
    }
    for (const s of fixed.signs)
      add('sign', s, s.x, s.z, 1.65, () => (s.label ? copy('field.readSign', { sign: displayName(s.label) }) : copy('field.readPlainSign')), 1.5, 0.2); // names: mixed
    for (const f of fixed.ferries)
      add('ferry', f, f.x, f.z, 2.35, () => copy('field.boardFerry', { town: placeName(townById[f.to].name) }), 1.3);
    const b = world.buddyPos;
    if (b && world.buddy.visible) add('buddy', null, b.x, b.z, 1.65, () => copy('field.checkPikachu'), 1.26, 4.6);
  }
  const { shown, confirmed } = pickFieldPrompt(candidates, offered);
  setPrompt(shown);
  return confirmed;
}
const ferries = [
  { x: 0, z: 116, to: 'cinnabar' },
  { x: -5, z: 219, to: 'pallet' },
  { x: 70, z: 140, to: 'cinnabar' },
];
const localPrompts = indexFieldPrompts(people, buildings, sites, props, ferries);
// The approach card (src/approach.js): asked once a frame, written only when what it says
// changes. It is about the wild SloppyMon the A prompt offers, or the one coming at the player.
const approach = approachWatch();
let approachFacts = null;
// The card keeps to the half of the picture its SloppyMon is not in.
const approachSide = () => {
  const who = approach.subject;
  return who && world.screenSide(who.x, who.z) > 0 ? 'left' : 'right';
};
function showApproach() {
  const blocked = approachBlocked({
    playing,
    room,
    battle: game.battle,
    staged: world.battle.active,
    locked,
    photo,
    modal: ui.isModal(),
    opening: opening?.active,
    pending: palletPending(game.flags),
    riding: spinner.active,
    scene: evolutionView.active,
  });
  approachFacts = approach.step({
    state: game,
    herd: world.nearWild,
    player: game.player,
    time: world.wildTime,
    offered: blocked ? null : approachOffer(game, near),
    blocked,
  });
  ui.approach(approachFacts, { side: approachSide, time: world.wildTime });
}
// `toward` is where the opponent was met: a wild SloppyMon, a trainer or a shrine. Outdoors the
// fight is staged on that side of the player, in the world itself.
function enterBattle(text, toward, fresh = true) {
  if (!game.battle) return;
  const waking = !!sleeperAt(game.battle.opponentId);
  reportMusic = null;
  stagedBattleMusic = battleCue(game.battle);
  sound.music.clearEvents();
  sound.effects.stop();
  alarmOff = false;
  if (fresh) {
    const meet = encounterCue(game.battle, trainerFor(game.battle.opponentId)?.role);
    if (meet) sound.music.previewUntilInput(meet);
    if (waking) sound.music.events(['SFX_FLUTE']);
  }
  sound.music.select(stagedBattleMusic);
  keys.clear();
  stick = { x: 0, z: 0 };
  heldSprint = heldStream = false;
  ui.close();
  currentModal = '';
  setPrompt(null);
  // After a reload in the middle of a fight, the opponent is still the person or shrine nearby
  // that started it.
  const here = (p) => Math.hypot(p.x - game.player.x, p.z - game.player.z) < 14;
  toward ??=
    people.find((p) => p.id === game.battle.opponentId && here(p)) ||
    sites.find((s) => s.id === game.battle.opponentId && here(s));
  battleField = room ? null : world.battleSpot(game.player.x, game.player.z, facing, toward, game); // size-aware battle blocking
  world.battle.enter(
    game,
    habitatLook(game.battle.biome) || placeAt(game.player.x, game.player.z).biome || 'route1',
    room,
    battleField,
  );
  ui.battle(game, text);
  if (fresh) battleOpening(game.battle, game.party[game.battle.active]);
  lowHealth(game.party[game.battle.active]);
  save();
  sync();
  battleEntry.show(game.battle, {
    fresh,
    low: world.low,
    location: placeName(((room?.id === 'game-corner' || room?.id === 'tower') && world.room?.label) || room?.label || toward?.area || placeAt(game.player.x, game.player.z).name),
  });
}
// LAVENDER: room-cast visibility, the atomic trip home, and the ordinary Bag action.
const lavender = bindLavender({
  buildings, game: () => game, field: () => field, where: () => [room?.id, roomFloor, roomPos],
  battle: enterBattle, dialog, home: enterRoom, save, sync,
  keyItem: (receipt) => sound.music.events(rewardCues('fuji-home', receipt), true),
  // The tower's own rule says who has seen the player (src/story/tower-step.js); the walk
  // over, the line and the start of the fight are the spot's, as for every other trainer.
  walkUp: (actor) =>
    !game.battle && spot.perform({ kind: 'challenge', who: actor, actor, then: (scene) => spotDuel(scene) }, spotBlocked()),
});
const hideout = bindHideout({
  building: buildings.find(b => b.id === 'game-corner'), where: () => [room?.id, roomFloor],
  game: () => game, field: () => field, battle: enterBattle, dialog, floorTo: changeFloor,
  refresh: () => { world.roomSet(room, roomFloor); setPrompt(null); }, save, sync,
  // Both are ground pickups; Yellow uses its ordinary found-item cue, not Fuji’s gift cue.
  keyItem: () => sound.play('item.found'),
  // The switch behind the poster, then the way down opening.
  switched() {
    sound.play('field.switch');
    sound.play('field.unlock', { after: true, wait: true });
  },
});
// Ordinary trainers: the people of the trails and towns who carry a team, and those the rooms
// name for their buildings. Each can be challenged once; the game's rules keep the score.
for (const p of people)
  if (p.team)
    registerTrainer({ id: p.id, name: p.name, team: p.team, payout: p.payout, role: p.role });
for (const b of buildings) for (const t of rooms.trainersIn?.(b) || []) registerTrainer(t);
// The spot (src/spot.js): a trainer who sees the player comes over and the fight begins; a
// local with a warning does the same and lets them go (src/story/early.js). The director asks
// this file for everything it needs of the game.
let fieldSight = null,
  byId = null;
const roomSight = new WeakMap();
/** Where somebody of the open world stands now (their post, unless they have walked). */
const standing = (person) => (byId ??= new Map(world.npcs.map((n) => [n.id, n]))).get(person.id) || person;
function sightEnv() {
  if (!room) return (fieldSight ??= fieldEnv(world.sets, world.npcs));
  if (!roomSight.has(world.room)) roomSight.set(world.room, roomEnv(world.room));
  return roomSight.get(world.room);
}
const spot = createSpot({
  player: () => (room ? roomPos : game.player),
  area: () => (room ? `${room.id}:${roomFloor}` : 'field'),
  env: sightEnv,
  state: () => game,
  // Everybody who could come over: the rule in src/trainer-sight.js says who does.
  watchers: () =>
    room
      ? OWN_SIGHT[room.id]
        ? []
        : (world.room?.cast || []).filter((c) => c.team).map((c) => ({ who: c, actor: c }))
      : world.npcs.filter((n) => !n.species).map((n) => ({ who: n, actor: n })),
  hold(on) {
    locked = on;
    if (!on) return;
    keys.clear();
    stick = { x: 0, z: 0 };
    heldSprint = heldStream = false;
    setPrompt(null);
  },
  turn(angle, dt) {
    facing += Math.atan2(Math.sin(angle - facing), Math.cos(angle - facing)) * Math.min(1, dt * 12);
    game.player.facing = facing;
  },
  mark(scene) {
    if (!scene) return ui.spot(null);
    const a = scene.actor;
    scene.key ??= `${scene.who.id}:${clock}`;
    scene.name ??= personName(scene.who.name);
    // Hung just over the top of their head (or of their hat or net), whatever their build.
    const tall = (a.obj?.userData.height || 1.7) * (a.obj?.scale.y || 1) + 0.08;
    // Somebody out of the picture (a narrow phone shows little to either side) has the mark at
    // the edge they will come in by; somebody behind the camera, at the foot of the picture.
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      at = world.screenAt(a.x, (room ? 0 : actorContact(a.x, a.z)) + tall, a.z) || [w / 2, h];
    at[0] = clamp(at[0], 26, w - 26);
    at[1] = clamp(at[1], 112, h - 150);
    ui.spot(scene, at);
  },
  cue(scene) {
    if (scene.kind !== 'challenge') return;
    const meet = encounterCue({ trainer: scene.who.name, opponentId: scene.who.id }, scene.who.role);
    if (meet) sound.music.previewUntilInput(meet, 120);
  },
  say(scene) {
    const text = scene.line ? scene.line(scene) : scene.who.text || scene.who.challenge;
    if (!text) return false;
    dialog(personName(scene.who.name), text, scene.actor.obj);
    return true;
  },
  speaking: () => ui.isModal(),
  duel: (scene) => spotDuel(scene),
});
// Their line has been said: the fight begins as it does when they are spoken to.
function spotDuel(scene) {
  if (game.battle) return;
  const who = scene.who,
    r = interact(game, who.id);
  if (game.battle) enterBattle(r.text, { ...who, x: scene.actor.x, z: scene.actor.z });
  else if (r.text) dialog(personName(who.name), r.text, scene.actor.obj);
}
/** The place board's line for a place ahead of the story, or nothing (src/story/stages.js). */
function aheadNote(placeId) {
  if (!ahead(game, placeId)) return '';
  const r = recommended(placeId);
  return r.dex
    ? copy('board.aheadDex')
    : r.champion
      ? copy('board.aheadChampion')
      : copy('board.aheadBadges', { count: r.badges });
}
/** Somebody of the open world by their id, when they are about to be seen. */
function about(id) {
  const n = (byId ??= new Map(world.npcs.map((n) => [n.id, n]))).get(id);
  return n?.obj?.visible && !hidePalletPerson(game.flags, id) ? n : null;
}
// Early in a place (src/story/early.js): the local who stands at the way in notices a player
// who is ahead of the story, walks up as a trainer would, says so and lets them go.
function watchEarly() {
  const place = lastPlace;
  if (room || spot.busy || !place || !warningDue(early, game, place)) return;
  const found = wardenFor(place, game.player, about, sightEnv().clear);
  if (!found || !spot.open(spotBlocked())) return;
  spot.perform({
    kind: 'warning',
    who: found.actor,
    actor: found.actor,
    line: () => found.warden.line(objective(game)),
    // Said: it is remembered, and not said again at this stage of the journey.
    then() {
      noteWarning(early, game, place);
      save();
    },
  });
}
const spotFacts = {};
let spotCost = 0; // milliseconds a frame the director takes, smoothed over about fifty frames
/** Why nobody may stop the player on this frame, or null (see unseen in src/spot.js). */
function spotBlocked() {
  const f = spotFacts;
  f.playing = playing;
  f.battle = !!game.battle;
  f.staged = world.battle.active;
  f.entry = !!battleEntry?.active;
  f.locked = locked && !spot.holding;
  f.modal = ui.isModal();
  f.photo = photo;
  f.opening = !!opening?.active;
  f.pending = palletPending(game.flags);
  f.riding = spinner.active;
  f.treatment = centerCare.active;
  f.scene = evolutionView.active;
  f.waterborne = !room && world.waterborne;
  f.fainted = !game.party.some((m) => m.hp > 0);
  return unseen(f);
}
/** Talks to someone who carries a team: a challenge the first time, a word once it is won. */
function challenge(who, actor) {
  if (game.beaten.includes(who.id)) return dialog(personName(who.name), who.after || who.text || '…', actor);
  const r = interact(game, who.id);
  if (game.battle) return enterBattle([who.text, r.text].filter(Boolean).join(' '), who);
  dialog(personName(who.name), r.text, actor);
}
function service(id, name, fallback, toward, actor) {
  if (id === 'center' && room?.kind === 'center' && actor === world.room?.patron) { centerCare.begin(); return; }
  if (toward?.team) return challenge(toward, actor);
  if (fallback) {
    dialog(name, fallback, actor);
    return;
  }
  const r = interact(game, id);
  if (game.battle) {
    // Somebody the rules keep by a flag says their own line first, as a trainer with a team does.
    enterBattle([toward?.challenge, r.text].filter(Boolean).join(' '), toward);
    return;
  }
  if (id === 'oak' && !r.quest && !r.gift) {
    const filed = fileSurvey(field.survey, game, () => save());
    if (filed !== null) {
      sync();
      return dialog(
        name,
        filed
          ? copy('survey.filed')
          : copy('survey.notFiled', { warning: saveWarning() }),
        actor,
      );
    }
  }
  if (r.shop || r.dayCare) {
    currentModal = r.dayCare ? 'daycare' : 'shop';
    ui.panel(currentModal, game);
  } else {
    const cues = rewardCues(id, r, game.party.length);
    if (cues.length) sound.music.events(cues);
    // Somebody handed over is shown and heard, after the jingle of the gift.
    if (r.gift) sound.cry(recordFor(r.gift), 'cry.gift', { after: true });
    dialog(name, r.text, actor);
  }
  save();
  sync();
}
function talk() {
  if (!playing || photo || game.battle || locked) return;
  if (ui.isModal()) {
    // A pad's A button on an open text window turns its page like Confirm does. It used to
    // close the whole window at once, pages unread.
    if (!ui.confirm()) dispatch('close');
    return;
  }
  const requested = nearest(near);
  if (!requested) {
    if (!near) ui.toast(copy('field.approach'));
    return; // A different or newly arrived prompt needs its own press.
  }
  if (pallet.act(requested)) return; // PALLET: only handles local opening actions.
  const { kind, v } = requested;
  if (lavender.act(kind, v)) return;
  if (kind === 'building') return enterRoom(v);
  if (kind === 'exit') return leaveRoom();
  if (hideout.act(kind, v)) return;
  if (kind === 'person' && v.species && !v.team) sound.cry(recordFor(v.species), 'cry.field');
  if (kind === 'person')
    return service(
      v.id,
      personName(v.name),
      v.text,
      v,
      !v.species && world.npcs.find((n) => n.id === v.id)?.obj,
    );
  if (kind === 'company') {
    if (v.encounter) return service(v.encounter, personName(v.name), null, v);
    // A SloppyMon that is somebody's company answers with its call, as in the original's houses.
    if (v.species && !v.team) sound.cry(recordFor(v.species), 'cry.field');
    return v.team ? challenge(v, v.obj) : dialog(personName(v.name), v.text, !v.species && v.obj);
  }
  if (kind === 'spot') {
    // A SloppyMon Center's computer opens the storage boxes; anything else is read.
    if (v.action === 'storage') return dispatch('storage-pc');
    if (v.action === 'floor') return changeFloor(v);
    return dialog(v.name ? displayName(v.name) : placeName(room.label), v.text); // names: mixed
  }
  if (kind === 'service')
    return service(
      v.service,
      sourceLabel(v),
      !v.service ? v.text || townLore[v.town] || copy('field.peacefulStop') : null,
      null,
      world.room?.patron,
    );
  if (kind === 'wild') {
    // The level is the one this individual has worn since it appeared (see wildRoll).
    const r = encounter(game, v.biome, world.levelDraw(v), v.species, v.temperament);
    if (game.battle) {
      v.hidden = world.wildTime + 38;
      enterBattle(r.text, v);
    }
    return;
  }
  if (kind === 'site') {
    const r = useSite(game, field, v);
    if (r.room) return enterRoom(r.room, false, 1, undefined, 'hatch');
    if (r.encounter) {
      const start = interact(game, r.interactionId || v.id);
      if (game.battle) {
        // It calls out before the fight, and again as the fight opens, as in the original.
        if (v.species) sound.cry(recordFor(v.species), 'cry.legend');
        enterBattle(`${r.text} ${start.text}`, v);
        return;
      }
      dialog(displayName(v.name), start.text); // names: mixed
    } else {
      const cues = rewardCues(v.id, r);
      if (cues.length) sound.music.events(cues);
      dialog(displayName(r.speaker || v.name), r.text); // names: mixed
    }
    setPrompt(null);
    save();
    sync();
    return;
  }
  if (kind === 'ferry') {
    if (!game.badges.includes('Soul Badge'))
      return dialog(
        personName('Ferry captain'),
        copy('field.ferryNeedsBadge'),
      );
    return travel(v.to, true);
  }
  if (kind === 'sign') {
    const t = towns.find((t) => t.name === v.label);
    return dialog(
      // The words in the comment are how tools/dialogue-audit finds these route-sign fallbacks.
      v.label ? displayName(v.label) : /* Trail sign */ copy('field.trailSign'), // names: mixed
      v.text
        ? v.text
        : t
          ? townLore[t.id]
          : v.label === 'ROUTE 1'
            ? copy('field.route1Sign')
            : v.label === 'MT. MOON'
              ? copy('field.mtMoonSign')
              : copy('field.forestSign'),
    );
  }
  if (kind === 'buddy') {
    sound.cry(recordFor('Pikachu'), 'cry.starter');
    if (clock > (snap.petted || 0)) {
      field.bond = Math.min(255, field.bond + 2);
      snap.petted = clock + 24;
    }
    world.cheer();
    save();
    return dialog(speciesName('Pikachu'), pikaNote(game, field, placeAt(game.player.x, game.player.z).name));
  }
}
function travel(id, byFerry = false) {
  if (!playing || game.battle || locked) return;
  if(spinner.active)return ui.toast(copy('field.finishRide'));
  if (palletPending(game.flags)) return ui.toast(objective(game)); // PALLET: no map bypass.
  if (!Object.hasOwn(townById, id) || (!byFerry && !visited.has(id))) {
    ui.toast(copy('field.discoverFirst'));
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
  // By the map it is a flight; a ferry sounds its horn.
  if (byFerry) sound.play('field.horn');
  else {
    sound.play('field.fly');
    sound.play('field.land', { after: true });
  }
  travelSteps = 0;
  updatePlace(true);
  save();
  sync();
}
// A turn is acted out beat by beat (src/turn.js): each move, fall, switch and thrown ball has
// its own moment on the stage and its own line in the text box, and the status plates follow.
// The rules have already finished the turn and the game is saved; this is only the telling.
// Both are drawn by the interface itself: the evolution in its text window, the entrance as a
// slate over it (docs/MENU-SYSTEM-AUDIT.md). `ui` exists by the time either is shown.
// An evolution sounds as the original's does: the music stops, a tink, the call of the old
// form; the scene's song while it changes; silence, the call of the new form, and the jingle.
const evolutionView = createEvolutionView(root, () => ui, (phase, change) => {
    if (phase === 'before') {
      sceneMusic = null;
      sound.effects.alarm(false, 'evolution');
      sound.play('evolve.begin');
      sound.cry(dexOf(change.from), 'cry.evolve.old', { after: true });
    } else if (phase === 'change') sceneMusic = SCENE_CUES.evolution;
    else if (phase === 'after') {
      sceneMusic = null;
      sound.cry(dexOf(change.to), 'cry.evolve.new', { force: true });
      sound.play('evolve.done', { after: true });
    } else sceneMusic = undefined; // the scene is over
  }),
  battleEntry = createBattleEntry(root, () => ui);
let turnTimers = [];
const later = (seconds, fn) => turnTimers.push(setTimeout(fn, seconds * 1000));
// A command chosen while a new fight's send-out is still playing. It is kept, not dropped and
// not allowed to cut the arrival short, and played by the loop when the arrival has finished.
const firstCommand = firstCommandGate(() => !!world?.battle.arriving);
function stopTurn() {
  battleEntry.close();
  evolutionView.reset();
  turnTimers.forEach(clearTimeout);
  turnTimers = [];
  firstCommand.clear();
  locked = false;
}
// The sounds of a fight are the original's (src/sound/fight.js, docs/SOUND-EFFECTS.md).
const dexOf = (species) => recordFor(species)?.id;
const fightSound = fightSounds({ sound, later: (seconds, fn) => later(seconds, fn), dexOf });
/** The alarm of a red health bar: on while the one in the fight is in the red and standing. */
const lowHealth = (mon) => fightSound.lowHealth(mon, !alarmOff && !!game.battle);
const battleOpening = fightSound.opening,
  beatSounds = fightSound.beat;
function fight(cmd) {
  if (!playing || !game.battle || locked || battleEntry.active || !cmd) return;
  if (firstCommand.hold(cmd, game.battle)) return;
  const bout = game.battle,
    beforeBadges = game.badges.length,
    wasChampion = game.flags.champion,
    newDexPage = !game.dex.caught.includes(game.battle.enemy.species),
    ownBefore = game.party[game.battle.active]?.species,
    // What the status plates show while the turn is told: the fight as it stood before it.
    shown = { party: structuredClone(game.party), battle: structuredClone(game.battle) };
  const result = battleAction(game, cmd, Math.random, { expShare: expShare.enabled });
  if (!result.ok) {
    ui.battle(game, result.text);
    return;
  }
  sound.music.endPreview();
  if (result.outcome === 'fled') sound.play('battle.run');
  returningFromBlackout = result.outcome === 'blackout';
  if (returningFromBlackout) centerReturn = registeredCenter(game, buildings)?.id ?? null;
  if (result.outcome === 'won') registerInduction(field, game, wasChampion, playTime);
  if (game.badges.length > beforeBadges) field.bond = Math.min(255, field.bond + 8);
  save();
  evolutionView.record(bout, result);
  locked = true;
  const { acted, told } = script(result.beats, !game.battle),
    won = result.outcome === 'won' || result.outcome === 'caught',
    levelGain = shown.party.some((m, i) => (game.party[i]?.level || 0) > m.level),
    finalFaint = acted.findLast((b) => b.kind === 'faint' && b.side === 'foe'),
    plates = (text) =>
      ui.battle({ ...game, party: shown.party, battle: shown.battle }, text, { busy: true });
  let at = 0,
    standing = ownBefore,
    last = null;
  for (const beat of acted) {
    beat.trainer = !!shown.battle.trainer;
    later(at, () => {
      world.battle.play(beat, () => performance.now() / 1000);
      plates(lead(beat) || beat.text);
    });
    beatSounds(
      beat,
      at,
      { own: standing, rampage: last?.kind === 'move' && last.side === beat.side },
      beat.trainer,
    );
    if (beat.own?.species) standing = beat.own.species;
    last = beat;
    // The bars move when the blow lands; a ball gives its answer when it has settled.
    later(at + impact(beat), () => {
      showBeat(shown, beat);
      plates(beat.text);
      // The fight is won: the alarm stops and stays off (the original's EndLowHealthAlarm).
      if (beat === finalFaint || (beat.kind === 'ball' && beat.caught)) alarmOff = won;
      lowHealth(shown.party[shown.battle.active]);
      if (beat === finalFaint) {
        if (result.outcome === 'won') {
          stagedBattleMusic = victoryCue(shown.battle);
          sound.music.select(stagedBattleMusic);
        }
        if (levelGain) sound.play('battle.level', { after: true });
      }
      if (beat.kind === 'ball' && beat.caught) {
        sound.play('battle.caught', { after: true });
        if (newDexPage) sound.play('battle.dex');
      }
    });
    at += beatSeconds(beat);
  }
  if (won || result.outcome === 'blackout') {
    later(at, () => world.battle.play({ kind: won ? 'cheer' : 'defeat' }));
    at += closingSeconds(won, !!shown.battle.trainer);
  }
  later(at, () => {
    turnTimers = [];
    locked = false;
    if (game.battle) {
      world.battle.enter(
        game,
        habitatLook(game.battle.biome) || placeAt(game.player.x, game.player.z).biome || 'route1',
        room,
        battleField,
      );
      ui.battle(game, told);
    } else {
      sound.effects.alarm(false, 'fight-over');
      stagedBattleMusic = null;
      const labExit = room?.id === 'oak-lab' && shown.battle.opponentId === 'blue' && game.flags.pallet === 'walking';
      reportMusic =
        result.outcome !== 'won' || labExit
          ? null
          : !wasChampion && game.flags.champion
            ? SCENE_CUES['champion-induction']
            : victoryCue(shown.battle);
      if (reportMusic) sound.music.select(reportMusic);
      if (result.outcome === 'won' && trainerFor(shown.battle.opponentId)?.gift)
        sound.play('item.found');
      world.battle.leave();
      if ((won && room?.present) || labExit) world.roomSet(room, roomFloor);
      if (labExit) sound.music.previewUntilInput(SCENE_CUES['rival-exit']);
      ui.battle(null);
      if (result.outcome === 'blackout') {
        if (room) leaveRoom(true);
        world.resetCamera();
        returningFromBlackout = false;
      }
      if (game.badges.length > beforeBadges) {
        world.cheer();
        const id = badgeCue(shown.battle.opponentId);
        if (id) sound.music.events([id], true);
      }
      travelSteps = -7;
      nextEncounter = 12 + Math.random() * 18;
      ui.close();
      if (centerReturn && admitCenterReturn()) {
        sync();
        save();
        // An evolution earned earlier in a fight that was then lost is still shown, first.
        // The Center waits behind it (see the loop) and nothing is healed or played twice.
        evolutionView.show(bout, world.low);
        return;
      }
      dialog(
        !wasChampion && game.flags.champion && result.outcome === 'won'
          ? term('hallOfFame')
          : game.badges.length > beforeBadges
            ? copy('report.badgeEarned')
            : result.outcome === 'caught'
              ? copy('report.dexUpdated')
              : copy('report.battleReport'),
        told,
      );
    }
    sync();
    save();
    if (!game.battle) evolutionView.show(bout, world.low);
  });
}
function dispatch(action, payload) {
  if (interrupted) return;
  if (action === 'menu-sound') {
    if (!mute && sound.ctx?.state !== 'running') sound.unlock();
    sound.menu(payload, pcOpen && currentModal === 'party' && ui.isModal());
    return;
  }
  // The counter owns the screen until its treatment has been played. Its choices arrive from
  // the shared interface; a pad's A is Confirm there; nothing else is taken.
  if (centerCare.route(action, payload)) return;
  // So does an open "forget which move?": it uses a pad's A and nothing else reaches the game.
  if (learn.route(action, payload)) return;
  if (action === 'prologue' && !playing) {
    sound.unlock();
    opening.open(); // Title preview, never a save or a substitute for New Game.
    return;
  }
  if (action === 'new' || action === 'continue') return start(action);
  if (action === 'sound') {
    mute = !mute;
    sound.unlock();
    sound.setMute(mute);
    storeMute(mute);
    sync();
    return;
  }
  if (action === 'exp-share') {
    expShare.set(payload);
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
  if (action === 'stream') {
    heldStream = !!payload;
    return;
  }
  if (action === 'stream-button') {
    streamPad.set(payload);
    if (!streamPad.enabled) heldStream = false;
    sync();
    return;
  }
  if (action === 'close') {
    reportMusic = null;
    if (photo) {
      photo = false;
      ui.photo(false);
      world.resetCamera();
    } else {
      ui.close();
      currentModal = '';
      lavender.finishEscort();
    }
    if (pcOpen) {
      pcOpen = false;
      sound.play('pc.off');
    }
    sync();
    return;
  }
  if (!playing) return;
  if (action === 'battle') return fight(payload);
  if (game.battle || locked) return;
  if (action === 'save') {
    const written = save(true);
    if (written) sound.play('menu.save');
    dialog(systemCopy('save.heading'), written ? (spinner.active?systemCopy('save.savedAtArrow'):systemCopy('save.saved')) : saveWarning());
    return;
  }
  if(spinner.active && blockedRideAction(true,action,ui.isModal())) {
    if(action==='travel')ui.toast(copy('field.finishRideMenu'));
    return;
  }
  if (action === 'play-flute') return lavender.play();
  if (action === 'cry') {
    sound.cry(recordFor(payload), 'cry.dex');
    return;
  }
  if (action === 'inspect') {
    if (!specimens.open(payload))
      ui.toast(copy('field.viewerUnavailable'));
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
  if (action === 'care-board' || action === 'care-collect') {
    if (room?.service !== 'day-care' || currentModal !== 'daycare' || !ui.isModal()) return;
    // A receipt transfers ownership. If browser storage refuses it, put every party slot
    // and every coin back where it was; never report a successful handover without a save.
    const before = { party: [...game.party], dayCare: game.dayCare, money: game.money };
    const boarder = action === 'care-board' ? game.party[payload]?.species : game.dayCare?.mon.species;
    const result = action === 'care-board' ? boardPartner(game, payload) : collectPartner(game);
    let text = result.text;
    if (result.ok && !save()) {
      Object.assign(game, before);
      text = systemCopy('save.receiptNotSaved', { warning: saveWarning() });
    } else if (result.ok) {
      // Collecting is paid for first; either way the one handed over calls.
      if (action === 'care-collect') sound.play('daycare.pay');
      sound.cry(recordFor(boarder), 'cry.daycare', { after: true });
    }
    sync();
    dialog(sourceLabel(room), text, world.room.patron);
    return;
  }
  if (action === 'storage-pc') {
    sound.play('pc.on');
    pcOpen = true;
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
    const moved = action !== 'storage' ? null : payload?.box === -1 ? game.party[payload.party]?.species : game.box[payload?.box]?.species;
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
    // What the original plays at each: a purchase, a swap of the party's order, the potion's
    // sound, the call of the one put into or taken out of storage. A refusal has no sound.
    if (r.ok) {
      if (action === 'buy') sound.play('mart.purchase');
      else if (action === 'lead') sound.play('menu.swap');
      else if (action === 'potion') sound.play('item.heal');
      else if (moved) sound.cry(recordFor(moved), 'cry.deposit');
    }
    save();
    sync();
    ui.panel(action === 'buy' ? 'shop' : action === 'storage' ? 'box' : 'party', game);
    ui.toast(r.text);
    return;
  }
}
// The player may make water whenever they could also walk (src/stream/control.js).
const streamFacts = {};
function mayStream() {
  const f = streamFacts;
  f.playing = playing;
  f.battle = !!game.battle;
  f.staged = world.battle.active;
  f.locked = locked;
  f.photo = photo;
  f.modal = ui.isModal();
  f.opening = !!opening?.active;
  f.riding = spinner.active;
  f.treatment = centerCare.active;
  f.scene = evolutionView.active;
  f.entry = !!battleEntry?.active;
  return streamAllowed(f);
}
// Held, not pressed: P, the pad's X or the touch pad's own P button.
const wantsStream = () => streamWanted(keys, heldStream, padStream);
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
    // A scene on screen takes the pad's A as its own Continue, which answers only once the
    // scene has been played. A never closes one early and never reaches what is beneath it.
    const b = !!gamepad.buttons[0]?.pressed;
    if (b && !padA && !battleEntry.confirm() && !evolutionView.confirm()) dispatch('interact');
    padA = b;
  }
  padStream = !!gamepad?.buttons[STREAM_PAD_BUTTON]?.pressed;
  if (!playing || game.battle || locked || ui.isModal() || photo) return;
  if (keys.has('KeyQ')) world.yaw += 1.9 * dt;
  if (keys.has('KeyX') || keys.has('KeyR')) world.yaw -= 1.9 * dt;
  ax +=
    (+keys.has('KeyD') || +keys.has('ArrowRight')) - (+keys.has('KeyA') || +keys.has('ArrowLeft'));
  az += (+keys.has('KeyS') || +keys.has('ArrowDown')) - (+keys.has('KeyW') || +keys.has('ArrowUp'));
  const board = world.room?.spinner;
  if (board && spinner.active) {
    const moved = spinner.advance(roomPos, dt, (x, z) => world.canMove(x, z), ax, az);
    facing = moved.face;
    groundSpeed = moved.travelled / Math.max(0.001, dt);
    if (moved.done) {
      const brake = board.brakes[spinner.inspect().last.stop.join(',')];
      ui.toast(moved.blocked ? copy('field.trackStopped') : copy('field.brakeStop', { brake: brake || copy('field.brake') }));
      save();
    }
    return; // No voluntary step, interaction, Day Care distance or battle during transport.
  }
  if (board && !spinner.mayWalk(ax, az)) return;
  let len = Math.hypot(ax, az);
  if (len < 0.04) return;
  const surface = room ? roomPos : game.player,
    run =
      heldSprint || keys.has('ShiftLeft') || keys.has('ShiftRight') || gamepad?.buttons[1]?.pressed,
    // A jog and a sprint outdoors, a walk and a jog indoors, in metres a second: paces at which
    // Red's feet stay planted on the ground.
    // (and no faster than a shuffle while the stream runs)
    spd = (wantsStream() ? STREAM_PACE : room ? (run ? 4 : 2.7) : run ? 7 : 4.4) * Math.min(1, len),
    yaw = room ? 0 : world.yaw;
  const dx = ((Math.cos(yaw) * ax + Math.sin(yaw) * az) / len) * dt * spd,
    dz = ((-Math.sin(yaw) * ax + Math.cos(yaw) * az) / len) * dt * spd,
    surf = game.badges.includes('Soul Badge');
  let prevX = surface.x,
    prevZ = surface.z;
  if (board) {
    if (manualSpinnerStep(board, spinner, surface, dx, dz, (x, z) => world.canMove(x, z), facing)) {
      sound.play('field.arrow');
      setPrompt(null);
      save(); // Last player-controlled footing, not the destination or a half-completed gate.
      return;
    }
  } else {
    const canCross = room?.id !== 'game-corner' || roomFloor !== 2 || b1Walk(surface, {x: surface.x + dx, z: surface.z});
    if (canCross && world.canMove(surface.x + dx, surface.z, surf)) surface.x += dx;
    if (world.canMove(surface.x, surface.z + dz, surf)) surface.z += dz;
  }
  const dist = Math.hypot(surface.x - prevX, surface.z - prevZ);
  // Walking into something solid: the bump of the original, again for as long as the player
  // keeps pushing (it is never started while it still sounds). Sliding along a wall is not one.
  if (len >= 0.5 && dist < 0.15 * dt * spd && !sound.effects.playing('SFX_COLLISION')) sound.play('field.collision');
  if (dist > 1e-4) {
    if (pallet.step(surface, prevX, prevZ)) return; // PALLET: grass boundary / lab exit.
    walkDayCare(game, dist);
    if (room?.id === 'tower') {
      // Hide an occluded conversation on the crossing frame, not at the next 10 Hz HUD poll.
      // The separate check at button press still confirms the actual offered target.
      if (near?.kind === 'company' && !roomSpeechClear(world.room, surface, near)) setPrompt(null);
      if (lavender.step({x:prevX,z:prevZ}, surface, world.room)) return;
    }
    const want = Math.atan2(surface.x - prevX, surface.z - prevZ);
    facing += Math.atan2(Math.sin(want - facing), Math.cos(want - facing)) * Math.min(1, dt * 16);
    speedMotion = wantsStream() ? 0.5 : run ? 1.52 : 0.9;
    groundSpeed = dist / Math.max(dt, 1e-3);
    game.player.facing = facing;
    if (room) {
      // A warp pad carries the player to its partner. It works again only after they have
      // stepped off, so arriving on a pad does not send them straight back.
      const pad = padAt(world.room, surface.x, surface.z);
      if (pad && !onPad && world.canMove(pad.to.x, pad.to.z)) {
        surface.x = pad.to.x;
        surface.z = pad.to.z;
        sound.play('field.warp');
        spot.arrive(); // nobody sees the player where a pad has just set them down
      }
      onPad = !!pad;
    }
    if (!room) {
      const biome = placeAt(surface.x, surface.z).habitat,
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
    ui.toast(copy('field.deepWater'));
    snap.water = clock + 10;
  }
}
const bindings = SHORTCUTS; // P is the stream's: the party is on T
function controls() {
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const editing = /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName);
    if (editing || root.inert || ui.isModal()) return;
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
        STREAM_KEY,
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
    heldSprint = heldStream = false;
    drag = null;
  };
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      release();
      sound.trickle(null); // no frame will come to quieten it
      save();
    }
  });
  window.addEventListener('pagehide', save);
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing || game.battle || ui.isModal() || drag || e.button !== 0) return;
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
  canvas.addEventListener('lostpointercapture', up);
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
function recoveryScreen(title, message) {
  interrupted = true;
  stopTurn();
  sound.setMute(true);
  for (const el of boot.parentElement.children) if (el !== boot) el.inert = true;
  boot.hidden = false;
  boot.setAttribute('role', 'alertdialog');
  boot.setAttribute('aria-modal', 'true');
  boot.setAttribute('aria-labelledby', 'recovery-title');
  boot.replaceChildren();
  const h = document.createElement('h1');
  h.id = 'recovery-title';
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = message;
  const b = document.createElement('button');
  b.textContent = systemCopy('recovery.reload');
  b.onclick = () => location.reload();
  boot.append(h, p, b);
  b.focus();
}
function fail(e) {
  console.error(e);
  if (interrupted) return;
  recoveryScreen(
    playing ? systemCopy('recovery.interrupted') : systemCopy('recovery.couldNotStart'),
    /webgl|context/i.test(String(e))
      ? systemCopy('recovery.needsWebgl')
      : systemCopy('recovery.resourceFailed'),
  );
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  if (interrupted) return;
  const message = !playing
    ? systemCopy('recovery.restartDisplay')
    : save(true)
      ? systemCopy('recovery.savedReload')
      : systemCopy('recovery.notSaved', { warning: saveWarning() });
  recoveryScreen(systemCopy('recovery.displayInterrupted'), message);
});
// Only the recovery button owns unmodified keys while the game is stopped.
window.addEventListener(
  'keydown',
  (event) => {
    if (!interrupted || event.ctrlKey || event.altKey || event.metaKey) return;
    event.stopImmediatePropagation();
    if (event.key === 'Tab') {
      event.preventDefault();
      boot.querySelector('button')?.focus();
    }
  },
  true,
);
function loop(ms) {
  try {
    if (interrupted) return;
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
      opening.frame(dt);
      sound.tick(
        SCENE_CUES[opening.musicScene],
        null,
        0,
        clock,
        true,
      );
      requestAnimationFrame(loop);
      return;
    }
    let wildActive = false;
    if (playing) {
      daySeconds += dt;
      playTime += raw;
      // Before the player moves: whoever sees them now holds them where they stand.
      // (Timed, for kantoDiagnostics().sight.ms: what looking costs a frame.)
      const looked = performance.now();
      spot.step(dt, spotBlocked());
      spotCost += (performance.now() - looked - spotCost) * 0.02;
      // A move that is waiting to be learned is asked about before anything else happens.
      if (learn.active) learn.frame();
      else if (idle() && pendingMove(game)) learn.open();
      movement(dt);
      wildActive =
        !palletPending(game.flags) && !room && !game.battle && !world.battle.active && !locked && !photo && !ui.isModal();
      if (wildActive) {
        const chaser = world.stepWildlife(game.player, dt);
        if (chaser)
          ui.toast((touch) =>
            touch
              ? copy('field.chaseTouch', { species: speciesName(chaser.species) })
              : copy('field.chaseKeys', { species: speciesName(chaser.species) }),
          );
      }
      if (clock > lastSeconds + 0.1) {
        lastSeconds = clock;
        updatePlace();
        watchEarly();
        nearest();
        bearing(!room && !world.battle.active && !photo && !ui.isModal(), game, world.yaw);
      }
      if (clock - syncAt > 1.25) sync();
      if (clock - saveAt > 3.6) save();
    }
    showApproach();
    lastView = {
      state: game,
      field,
      wildActive,
      title: !playing,
      local: room ? roomPos : game.player,
      move: speedMotion,
      speed: groundSpeed, // metres a second over the ground, for the walk and run cycles
      face: facing,
      photo,
      speaker: currentModal === 'dialogue' && ui.isModal() ? speaker : null,
      marker: near && near.kind !== 'buddy' && !ui.isModal() ? near : null,
      daySeconds,
      // The stream (src/stream): wanted while its button is held, allowed while the player has
      // control. Cosmetic: nothing it does is saved.
      stream: (streamFree = mayStream()) && wantsStream(),
      streamOk: streamFree,
    };
    // The counter's clock runs on frames the player can see, and waits behind another scene.
    if (centerCare.active) centerCare.frame(evolutionView.active ? 0 : dt, daySeconds);
    else world.render(lastView, dt, raw);
    const kept = firstCommand.release(game.battle);
    if (kept) fight(kept);
    if (wildActive) {
      const type = observer.step(field.survey, world.nearWild, dt, inNotebookView, noteLocation);
      if (type) {
        const page = field.survey.pages[type];
        if (save())
          ui.toast(
            copy('field.fieldNote', { species: speciesName(page.species), verb: trailQuestions[type].verb }),
          );
      }
    } else observer.reset();
    if (playing) {
      const place = placeAt(game.player.x, game.player.z);
      // A fight's sounds come from the bank of the battle songs, also under an encounter tune.
      sound.effects.forcedBank = game.battle || world.battle.active ? 2 : null;
      const cue =
        evolutionView.active && sceneMusic !== undefined ? sceneMusic :
        stagedBattleMusic ||
        reportMusic ||
        mapCue(
          place,
          room,
          roomFloor,
          world.waterborne,
          onGangway(field, game.player, berth, helm),
        );
      sound.tick(
        cue,
        stagedBattleMusic ? 'battle' : place.biome || 'town',
        speedMotion,
        clock,
        !!room,
      );
    } else sound.tick(SCENE_CUES.title, null, 0, clock, true);
    sound.trickle(world.stream.audio);
    requestAnimationFrame(loop);
  } catch (e) {
    fail(e);
  }
}
// Read-only diagnostics for field testing. No mutation, warping, money or battle cheats.
function diagnostics() {
  return {
    ready: !!world,
    camera: world
      ? {
          eye: world.cam.position.toArray(),
          target: world.target.toArray(),
          yaw: world.yaw,
          pitch: world.pitch,
        }
      : null,
    inputHints: ui?.touchHints() ? 'touch' : 'keys',
    centerCare: centerCare.inspect(),
    playing,
    music: sound.music.status(),
    // The original's sound effects (src/sound/effects.js): the last requests, with why.
    effects: sound.effects.status(),
    frames: world?.frames || 0,
    mode: world?.battle.active ? 'battle' : !playing ? 'title' : room ? 'interior' : 'field',
    x: +game.player.x.toFixed(2),
    z: +game.player.z.toFixed(2),
    localX: +(room ? roomPos.x : game.player.x).toFixed(2),
    localZ: +(room ? roomPos.z : game.player.z).toFixed(2),
    near: near?.v?.id || near?.v?.species || near?.kind,
    room: room?.id || null,
    floor: room ? roomFloor : null,
    spinner: world?.room?.spinner ? {...spinner.inspect(), modelYaw:world.red.rotation.y} : null,
    // Read-only: these are actual mesh visibility values, not projected quest flags.
    hideoutPieces: room?.id === 'game-corner' ? Object.fromEntries(world.room.obj.children
      .filter(o => o.userData.hideoutPart).map(o => [o.userData.hideoutPart, o.visible])) : null,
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
    foeTemperament: game.battle?.enemy.temperament || null,
    wildlife:
      !world || room || game.battle
        ? []
        : world.nearWild.map((e) => ({
            key: e.key,
            species: e.species,
            temperament: e.temperament,
            behavior: e.behavior,
            x: +e.x.toFixed(3),
            z: +e.z.toFixed(3),
            homeX: e.baseX,
            homeZ: e.baseZ,
          })),
    // The approach card as it stands: who, the level and the figures it shows.
    approach: approachFacts && {
      id: approachFacts.id,
      species: approachFacts.species,
      level: approachFacts.level,
      stats: Object.fromEntries(approachFacts.stats.map((s) => [s.stat, s.value])),
      moves: approachFacts.moves.map((m) => m.move),
      doing: approachFacts.doing,
    },
    // The spot (src/spot.js): who has seen the player and how far the scene has got.
    spot: spot.scene && {
      who: spot.scene.who.id,
      kind: spot.scene.kind,
      phase: spot.scene.phase,
      called: spot.scene.called,
      x: +spot.scene.actor.x.toFixed(2),
      z: +spot.scene.actor.z.toFixed(2),
    },
    // Early in a place (src/story/stages.js): how far ahead of the story this place is, and
    // what the journey remembers of the warnings given.
    early: { place: lastPlace, ahead: lastPlace ? ahead(game, lastPlace) : 0, known: early.known, warned: { ...early.places } },
    held: spot.holding,
    learn: learn.inspect(),
    sight: playing && world ? { ...spot.inspect(spotBlocked()), ms: +spotCost.toFixed(4) } : null,
    following: !!(playing && world?.buddy.visible && !world.battle.active && !opening?.active),
    party: game.party.map((m) => m.species),
    badges: [...game.badges],
    photo,
    fps: Math.round(world?.fps || 0),
    resolutionScale: world?.cap,
    surfaceQuality: getSurfaceQuality(),
    fieldParticles: world ? { ...world.fieldAir.stats } : null,
    // The stream (src/stream): drops in the air, marks on the ground, whether it is running.
    stream: world ? { ...world.stream.stats, flowing: world.stream.flowing } : null,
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
    bootStage('world');
    // One frame for the loading screen to show it, as before the build.
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    ui = createUI(root, dispatch, atlas, { holding: () => sound.holding() });
    specimens = new Specimens(root);
    bearing = navigatorHUD($('#game'));
    opening = new Opening(world, root, sound, () => {
      sound.music.clearEvents();
      showTitle();
      sync();
    }, ui);
    showTitle();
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
    // The game starts now, under the loading screen's last half second (it takes no input).
    bootStage('ready');
    setTimeout(() => {
      if (!interrupted) boot.hidden = true;
    }, 560);
    requestAnimationFrame(loop);
  } catch (e) {
    fail(e);
  }
})();
