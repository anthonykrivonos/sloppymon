import { buildings } from '../atlas.js';
import { interact } from '../core/game.js';
import { palletGoal, palletPending, receivePartner, takeTableBall } from './pallet.js';
import { personName, placeName } from '../locales/names/index.js';
import { copy } from '../locales/story/index.js';

// The ordinary walk, visible field action, trainer battle and save envelope do the work.
// The bridge owns no second copy of scene state; resume uses the same transitions as play.
export function palletPlay({ game, room, openRoom, redraw, capture, battle, say, receiveCue, toast, persist }) {
  const house = buildings.find((b) => b.id === 'home'),
    lab = buildings.find((b) => b.id === 'oak-lab');
  const stage = () => game().flags.pallet;
  function setRoom(b, floor, at) {
    Object.assign(game().player, { x: b.door.x, z: b.door.z + 0.38 });
    openRoom(b, true, floor, at);
  }
  function escort() {
    if (stage() !== 'catch') return;
    game().flags.pallet = 'table';
    setRoom(lab, 1, { x: 0.65, z: -0.85 });
    persist();
    say(
      personName('Professor Oak'),
      copy('palletPlay.oakEscort'),
    );
  }
  function challenge() {
    const r = interact(game(), 'pallet-duel');
    if (r.started) battle(copy('palletPlay.blueBlocksDoor', { start: r.text }));
    return !!r.started;
  }
  return {
    resume(fresh) {
      if (fresh) {
        setRoom(house, 2, { x: 0.6, z: -0.68 });
        toast(copy('palletPlay.bedroomToast'));
      } else if (stage() === 'catch') capture(escort);
      // Missing room in an otherwise intact pre-battle save must never strand the player.
      else if (['table', 'gift', 'duel'].includes(stage()) && room()?.id !== lab.id) {
        setRoom(lab, 1, { x: 0.65, z: -0.85 });
      }
    },
    step(at, x, z) {
      if (stage() === 'duel' && room()?.id === lab.id && at.z > 1.65 && at.z > z)
        return challenge();
      if (stage() !== 'grass' || room()) return false;
      // The 3D field has no cartridge map boundary. Keep alternate routes through the woods
      // in town. The broad north approach is deliberate: a player need not find one tiny tile.
      if (at.z <= 76 && Math.abs(at.x) <= 20) {
        game().flags.pallet = 'catch';
        persist();
        capture(escort);
        return true;
      }
      if (Math.abs(at.x) > 20 || at.z > 117) {
        at.x = x;
        at.z = z;
        say(
          placeName('Pallet Town'),
          copy('palletPlay.noPokemonForWoods'),
        );
        return true;
      }
      return false;
    },
    act({ kind, v }) {
      const g = game(),
        b = room(),
        p = stage();
      if (!p) return false;
      if (
        b?.id === house.id &&
        kind === 'spot' &&
        v.action === 'storage' &&
        !g.flags.palletPotion
      ) {
        g.flags.palletPotion = true;
        g.bag.potions++;
        persist();
        say(copy('palletPlay.redsPcSpeaker'), copy('palletPlay.potionFromStorage'));
        return true;
      }
      if (b?.id === house.id && p === 'grass' && kind === 'service') {
        say(personName('Mom'), copy('palletPlay.momOakCameBy'));
        return true;
      }
      if (
        b?.id === house.id &&
        p === 'grass' &&
        kind === 'spot' &&
        ['Console', 'Pikachu’s basket'].includes(v.name)
      ) {
        say(
          v.name === 'Console' ? copy('palletPlay.consoleSpeaker') : copy('palletPlay.basketSpeaker'),
          v.name === 'Console'
            ? copy('palletPlay.consolePaused')
            : copy('palletPlay.basketBlanket'),
        );
        return true;
      }
      if (b?.id !== lab.id || !palletPending(g.flags)) return false;
      if (kind === 'spot' && v.action === 'pallet-table') {
        if (takeTableBall(g)) {
          receiveCue?.();
          redraw();
          persist();
          say(
            personName('Blue'),
            copy('palletPlay.blueTakesBall'),
          );
        } else
          say(
            copy('palletPlay.researchTableSpeaker'),
            p === 'grass'
              ? copy('palletPlay.tableNotYours')
              : copy('palletPlay.tableBallTaken'),
          );
        return true;
      }
      if (kind === 'service') {
        if (receivePartner(g)) {
          receiveCue?.();
          redraw();
          persist();
          say(
            personName('Professor Oak'),
            copy('palletPlay.oakGivesPikachu'),
          );
        } else say(personName('Professor Oak'), palletGoal[p]?.[1] || copy('palletPlay.oakTableBeside'));
        return true;
      }
      if (kind === 'company' && v.role === 'blue') {
        say(
          personName('Blue'),
          p === 'grass'
            ? copy('palletPlay.blueNoGrandpa')
            : p === 'table'
              ? copy('palletPlay.blueWonders')
              : copy('palletPlay.blueTakingEevee'),
        );
        return true;
      }
      if (kind === 'exit' && p !== 'grass') {
        if (p === 'duel') challenge();
        else say(personName('Professor Oak'), palletGoal[p][1]);
        return true;
      }
      return false;
    },
  };
}
