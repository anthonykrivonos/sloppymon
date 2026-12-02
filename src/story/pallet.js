// New Game only. A v1 save without flags.pallet belongs to the previous opening.
// Never infer a missing scene from badge count, a missing party member or a lost battle.
import { createGame, createMonster, joinParty, rest } from '../core/state.js';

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
  grass: ['pallet-grass', 'Walk to the tall grass at the north edge of Pallet Town.'],
  catch: ['pallet-grass', 'Watch Professor Oak at the grass, then go with him to his laboratory.'],
  table: ['pallet-table', 'In Oak’s laboratory, examine the Poké Ball on the table to his right.'],
  gift: ['oak', 'Blue took Eevee. Speak to Professor Oak for your first partner.'],
  duel: ['blue', 'Head for the laboratory door with Pikachu. Blue is waiting to challenge you.'],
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
  return `${won ? 'Blue pockets Eevee’s ball' : 'Blue wins the match'} and leaves the lab. Pikachu pushes out of its Poké Ball. Oak watches it settle at your heels. It will walk with you.`;
}
