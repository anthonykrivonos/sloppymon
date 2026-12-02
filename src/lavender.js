// Yellow's last Tower stair, paired Rocket battle, escort and home gift. All new words are
// original. The v1 game owns the item and battle outcomes; the existing field book owns the Scope.
import { createMonster, message, rest } from './core/state.js';
import { purified, towerRival } from './story/tower-plan.js';
import { towerWalkEvent } from './story/tower-step.js';
import { startBattle } from './core/battle.js';
import { interact } from './core/game.js';
import { ghostId, rocketId, sleeperReach, sleepers } from './core/lavender-sites.js';
import { personName, placeName } from './locales/names/index.js';
import { copy } from './locales/story/index.js';

// A pre-patch bell interaction really did settle the spirit. The old two-Potion thank-you
// and shared Rocket win were NOT the rescue or a home gift. Never synthesize a Flute on load.
export function readLavenderLegacy(game, oldField) {
  if (oldField?.towerQuiet === true) game.flags.towerSpirit = true;
}
export function towerStair(game, field) {
  if (game.flags.towerSpirit) return null;
  if (!field.silphScope)
    return message('A ghost bars the stairs. Without a Silph Scope, you can’t identify it.');
  const r = startBattle(game, ghostId, [createMonster('Marowak', 30)]);
  if (r.started) {
    r.text = 'The Silph Scope reveals the ghost of Cubone’s mother: Marowak!';
    game.battle.log = [r.text];
  }
  return r;
}
export function homeGift(game) {
  if (game.battle || !game.flags.fujiHome) return message('Mr. Fuji is still at Pokémon Tower.');
  if (game.flags.flute)
    return message('Keep your Poké Flute close. Its call can wake a sleeping Snorlax.');
  game.flags.flute = true;
  return message('Take this Poké Flute. Play it beside a sleeping Pokémon to wake it.', {
    ok: true,
    item: 'Poké Flute',
  });
}
export function fieldFlute(game, indoors = false) {
  if (game.battle) return message('Finish this battle first.');
  if (!game.flags.flute) return message('There’s no Poké Flute in your Bag.');
  const site =
    !indoors &&
    sleepers.find(
      (s) =>
        !game.flags[s.flag] && Math.hypot(game.player.x - s.x, game.player.z - s.z) < sleeperReach,
    );
  if (!site) return message('You play a few notes. Nothing stirs.');
  const r = startBattle(game, site.id, [createMonster('Snorlax', 30)]);
  if (r.started) {
    r.text = 'The Poké Flute sounds. Snorlax opens its eyes and rises!';
    game.battle.log = [r.text];
  }
  return r;
}
export function lavenderPresent(game, roomId, actor) {
  if (roomId === 'tower' && actor.castPerson === 'blue') return !game.flags.towerRival;
  if (actor.role === 'fuji') return roomId === 'tower' ? !game.flags.fujiHome : game.flags.fujiHome;
  if (roomId === 'tower' && (actor.role === 'jessie' || actor.role === 'james'))
    return !game.flags.towerRockets;
  return true;
}
export function bindLavender({
  buildings,
  game,
  field,
  where,
  battle,
  dialog,
  home,
  save,
  sync,
  keyItem,
}) {
  const house = buildings.find((b) => b.id === 'lavender-home');
  for (const b of [house, buildings.find((b) => b.id === 'tower')]) {
    const wasPresent = b.present;
    b.present = (actor) =>
      (!wasPresent || wasPresent(actor)) && lavenderPresent(game(), b.id, actor);
  }
  let escort = false;
  function show(r, who, toward) {
    if (r.started) battle(r.text, toward);
    else dialog(who, r.text, toward?.obj);
  }
  function rockets() {
    if (!game().flags.towerRockets) show(interact(game(), rocketId), personName('Rocket'));
  }
  return {
    step(prev, pos, liveRoom) {
      const [id, n] = where(),
        g = game();
      if (id !== 'tower') return false;
      const e = towerWalkEvent(g, n, prev, pos, liveRoom);
      if (!e) return false;
      if (e.kind === 'heal') {
        rest(g);
        const stored = save();
        sync();
        dialog(
          'Purified zone',
          stored
            ? 'The ward restored your party’s health, move PP and status.'
            : 'Your party recovered, but this visit could not be saved.',
        );
      } else if (e.kind === 'spirit') show(towerStair(g, field()), placeName('Pokémon Tower'));
      else if (e.kind === 'pair') rockets();
      else show(interact(g, e.id), personName(e.id === towerRival ? 'Blue' : 'Channeler'), e.actor);
      return true;
    },
    act(kind, v) {
      const [id, floor, pos] = where(),
        g = game();
      if (id === 'tower' && floor === 1 && kind === 'service') {
        dialog(
          personName('Channeler'),
          'The mourners come here to remember. The east stairs lead to the next floor.',
        );
      } else if (id === 'tower' && floor === 2 && kind === 'company' && v.castPerson === 'blue') {
        show(interact(g, towerRival), personName('Blue'), v);
      } else if (
        id === 'tower' &&
        floor === 2 &&
        kind === 'spot' &&
        v.action === 'floor' &&
        v.floor === 3 &&
        !g.flags.towerRival
      ) {
        // The wider 3D gallery must not turn walking around the approach into a story skip.
        show(interact(g, towerRival), personName('Blue'));
      } else if (
        id === 'tower' &&
        floor === 5 &&
        kind === 'company' &&
        v.team &&
        pos &&
        purified(pos)
      ) {
        dialog('Purified zone', 'It is quiet inside the ward.');
      } else if (
        id === 'tower' &&
        floor === 6 &&
        kind === 'spot' &&
        v.action === 'floor' &&
        v.floor === 7
      ) {
        const r = towerStair(g, field());
        if (!r) return false;
        show(r, placeName('Pokémon Tower'));
      } else if (
        id === 'tower' &&
        floor === 7 &&
        kind === 'company' &&
        ['fuji', 'jessie', 'james'].includes(v.role)
      ) {
        // An older save can already be on the top floor without the spirit having been calmed.
        if (!g.flags.towerSpirit)
          dialog(
            placeName('Pokémon Tower'),
            'The ghost still guards the last stair. Return to the floor below.',
          );
        else if (!g.flags.towerRockets) rockets();
        else if (v.role === 'fuji' && !g.flags.fujiHome) {
          escort = true;
          dialog(personName('Mr. Fuji'), copy('lavender.fujiEscort'), v.obj);
        }
      } else if (id === 'lavender-home' && kind === 'company' && v.role === 'fuji') {
        const r = homeGift(g);
        if (r.ok && !save()) {
          g.flags.flute = false;
          dialog(
            personName('Mr. Fuji'),
            'The gift could not be saved. Speak to me again when saving is available.',
            v.obj,
          );
        } else {
          if (r.item) keyItem?.(r);
          dialog(personName('Mr. Fuji'), r.text, v.obj);
        }
        sync();
      } else if (id === 'lavender-home' && kind === 'service') {
        dialog(
          personName('Volunteer'),
          g.flags.fujiHome
            ? 'Mr. Fuji is in the back with the Pokémon.'
            : 'Mr. Fuji went to Pokémon Tower. We’re looking after his Pokémon.',
        );
      } else return false;
      return true;
    },
    finishEscort() {
      if (!escort) return;
      escort = false;
      const [id, floor] = where(),
        g = game();
      if (id !== 'tower' || floor !== 7 || !g.flags.towerRockets || g.flags.fujiHome || g.battle)
        return;
      g.flags.fujiHome = true;
      Object.assign(g.player, { x: house.door.x, z: house.door.z + 0.38 });
      home(house); // same save contains both the new location and rescue; still NO item
    },
    play() {
      show(fieldFlute(game(), !!where()[0]), 'Poké Flute');
    },
  };
}
