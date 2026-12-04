import { interact } from './core/game.js';
import { landing } from './spinners/board.js';
import { hideoutVisible, hideoutOpen, posterClear } from './core/hideout.js';
import { itemName, personName } from './locales/names/index.js';
import { copy } from './locales/story/index.js';

// Internal floor numbers preserve the old saved arcade (1) and cellar (2). The two B4F
// wings are disconnected, as in Yellow: stairs to the key, lift to Giovanni.
const liftBank = landing(3,'lift');
export const liftStops = Object.freeze({ 2: [-3.9, -3.9], 3: [liftBank.x, liftBank.z], 6: [0, 2.9] });
export function hideoutRoomView(g, f, room) {
  for (const node of room.obj.children)
    if (node.userData.hideoutPart) node.visible = hideoutVisible(g, f, node.userData.hideoutPart);
  return { ...room, spots: room.spots.filter((s) => hideoutVisible(g, f, s.hideoutWhen)) };
}
export function bindHideout({
  building,
  game,
  field,
  where,
  battle,
  dialog,
  floorTo,
  refresh,
  save,
  sync,
  keyItem,
  switched,
}) {
  const prior = building.present,
    priorView = building.roomView;
  building.present = (c) => {
    if (prior && !prior(c)) return false;
    const g = game();
    if (c.id === 'hideout:guard') return !posterClear(g);
    if (c.hideoutFight === 'hideout-pair') return !g.flags.hideoutPair;
    if (c.hideoutFight === 'hideout-giovanni') return !g.flags.hideoutBoss;
    return true;
  };
  building.roomView = (r, n) => hideoutRoomView(game(), field(), priorView ? priorView(r, n) : r);
  const say = (name, text) => dialog(name, text);
  function engage(id, actor) {
    const r = interact(game(), id);
    if (r.started) battle(r.text, actor);
    else say(personName(actor?.name || 'Rocket'), r.text);
  }
  // A failed storage write leaves a collectible on the ground. The only write that makes
  // the Scope belong to the player is this explicit indoor item action, never a battle win.
  function take(record, key, label, text, cue = false) {
    const had = Object.hasOwn(record, key),
      before = record[key];
    record[key] = true;
    if (!save()) {
      if (had) record[key] = before;
      else delete record[key];
      say(label, copy('hideout.saveFailed'));
      return;
    }
    refresh();
    sync();
    if (cue === 'switch') switched?.();
    else if (cue) keyItem?.();
    say(label, text);
  }
  return {
    arrived() {
      const [id, n] = where(),
        g = game();
      if (
        id === building.id &&
        n === 6 &&
        !g.flags.hideoutPair &&
        hideoutOpen(g) &&
        g.flags.liftKey
      )
        engage('hideout-pair');
    },
    act(kind, v) {
      const [id, n] = where();
      if (id !== building.id || game().battle) return false;
      const g = game(),
        f = field();
      if (kind === 'company') {
        if (n === 1 && v.id === 'hideout:guard') engage('corner-poster-rocket', v);
        else if (n === 5 && v.hideoutFight === 'hideout-key-rocket') {
          if (g.flags.keyGuard)
            say(personName('Rocket'), g.flags.liftKey ? copy('hideout.rocketKeyTaken') : copy('hideout.rocketKeyDropped'));
          else engage(v.hideoutFight, v);
        } else if (n === 6 && ['hideout-pair', 'hideout-giovanni'].includes(v.hideoutFight))
          engage(v.hideoutFight, v);
        else return false;
        return true;
      }
      if (kind !== 'spot') return false;
      if (n === 1 && v.action === 'hideout-switch') {
        if (!posterClear(g)) say(copy('hideout.posterSpeaker'), copy('hideout.posterGuarded'));
        else if (hideoutOpen(g))
          say(copy('hideout.posterSpeaker'), copy('hideout.switchOn'));
        else
          take(
            g.flags,
            'hideoutOpen',
            copy('hideout.posterSpeaker'),
            copy('hideout.switchPressed'),
            'switch',
          );
      } else if (n === 5 && v.action === 'hideout-key') {
        if (hideoutVisible(g, f, 'key-drop'))
          take(g.flags, 'liftKey', itemName('lift-key'), copy('hideout.pickedUpLiftKey'), true);
        else say(copy('hideout.storeroomSpeaker'), copy('hideout.storeroomEmpty'));
      } else if (n === 6 && v.action === 'hideout-scope') {
        if (hideoutVisible(g, f, 'scope-drop'))
          take(f, 'silphScope', itemName('scope'), copy('hideout.pickedUpSilphScope'), true);
        else say(copy('hideout.officeSpeaker'), copy('hideout.officeEmpty'));
      } else if (n === 7 && v.action === 'lift-back') {
        const from = f.hideoutLiftFrom,
          stop = Object.hasOwn(liftStops, from) && (from !== 6 || g.flags.liftKey) ? from : 2;
        const [x, z] = liftStops[stop];
        // The door of the cab: the lift has not moved, so this is an ordinary way out.
        floorTo({ floor: stop, arrive: { x, z }, announce: true });
      } else if (v.action === 'floor') {
        if (n === 7 && !g.flags.liftKey)
          say(copy('hideout.liftPanelSpeaker'), copy('hideout.liftNeedsKey'));
        else if (n === 7 && v.floor === 6 && !hideoutOpen(g))
          say(copy('hideout.liftPanelSpeaker'), copy('hideout.officeWingClosed'));
        // A migrated/partial indoor packet must be able to retreat. This allows only
        // stairs leading back, never the B4F objective, an item, or a spinner completion.
        else if (!hideoutOpen(g) && n !== 7 && v.floor !== n-1 && !(n===6 && v.floor===7))
          say(copy('hideout.hiddenStairwaySpeaker'), copy('hideout.returnToPoster'));
        else {
          if (v.floor === 7 && Object.hasOwn(liftStops, n)) f.hideoutLiftFrom = n;
          return false;
        }
      } else return false;
      return true;
    },
  };
}
