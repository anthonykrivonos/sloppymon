// New Game only. A v1 save without flags.pallet belongs to the previous opening.
// Never infer a missing scene from badge count, a missing party member or a lost battle.
import { createGame, createMonster, joinParty, rest } from '../core/state.js';
import { copy } from '../locales/story/index.js';

const beforeGift = ['grass', 'catch', 'table', 'gift'];
export function newPalletJourney() {
  const g = createGame(); // shared base rules; no starter exists in the playable save yet
  g.party = [];
  g.dex = { seen: [], caught: [] };
  g.bag.potions = 0;
  g.money = 3000;
  g.flags.pallet = 'grass';
  return g;
}
export const palletPending = (flags) => !!flags?.pallet && flags.pallet !== 'walking';
export const hidePalletPerson = (flags, id) => !!flags?.pallet && (id === 'blue' || id === 'oak');
export function validPalletParty(save) {
  const p = save.flags?.pallet;
  if (p === undefined || p === 'walking') return save.party.length > 0;
  if (
    save.flags.dex ||
    save.flags.parcel ||
    save.badges?.length ||
    save.box?.length ||
    save.dayCare
  )
    return false;
  if (p === 'duel')
    return (
      save.party.length === 1 &&
      save.party[0]?.species === 'Pikachu' &&
      (!save.battle || save.battle.opponentId === 'blue')
    );
  return (
    beforeGift.includes(p) && save.party.length === 0 && !save.battle && !save.dex?.caught?.length
  );
}
export const palletGoal = {
  grass: ['pallet-grass', copy('pallet.grassGoal')],
  catch: ['pallet-grass', copy('pallet.catchGoal')],
  table: ['pallet-table', copy('pallet.tableGoal')],
  gift: ['oak', copy('pallet.giftGoal')],
  duel: ['blue', copy('pallet.duelGoal')],
};
export function takeTableBall(g) {
  if (g.flags.pallet !== 'table') return false;
  g.flags.pallet = 'gift';
  return true;
}
export function receivePartner(g) {
  if (g.flags.pallet !== 'gift' || g.party.length) return false;
  joinParty(g, createMonster('Pikachu', 5, true));
  g.flags.pallet = 'duel';
  return true;
}
// Both results advance the story. Only winning is a win for the Eevee branch.
export function finishPalletDuel(g, battle, won) {
  if (g.flags.pallet !== 'duel' || battle.opponentId !== 'blue') return null;
  g.flags.pallet = 'walking';
  g.flags.blue = won;
  g.battle = null;
  rest(g);
  return won ? copy('pallet.duelWon') : copy('pallet.duelLost');
}
