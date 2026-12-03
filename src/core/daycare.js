// The keeper boards one actual party member, never a copy or a reference into a party slot.
import { PARTY_LIMIT, grantXp, message, vouchFactor, vouchedLevel } from './state.js';
import { SPECIES } from './content.js';
import { speciesName } from '../locales/names/index.js';
import { copy } from '../locales/story/index.js';

export const CARE_METRES_PER_XP = 2;
export const CARE_BASE = 100,
  CARE_PER_LEVEL = 100,
  CARE_MAX = 500;
// A guest doesn't evolve here. Leave one real level for every evolution still ahead:
// a long stay must not strand an irreplaceable gift or fossil unevolved at level 100.
function ceiling(name) {
  const next = SPECIES[name].evolution;
  return next ? ceiling(next.species) - 1 : 100;
}
const ceilings = new Map(Object.keys(SPECIES).map((name) => [name, ceiling(name)]));
export const careCeiling = (mon) => ceilings.get(mon.species);
export const careFee = (stay) =>
  stay ? Math.min(CARE_MAX, CARE_BASE + CARE_PER_LEVEL * (stay.mon.level - stay.startLevel)) : 0;

export function boardIssue(state, index) {
  if (state.battle) return copy('daycare.boardInBattle');
  if (state.dayCare) return copy('daycare.boardOccupied');
  const mon = Number.isInteger(index) && state.party[index];
  if (!mon) return copy('daycare.boardChoose');
  if (!state.party.some((p, i) => i !== index && p.hp > 0))
    return copy('daycare.boardKeepOne');
  if (mon.level === 100) return copy('daycare.boardTopLevel');
  if (mon.level >= careCeiling(mon)) return copy('daycare.boardEvolution');
  return '';
}
export function boardPartner(state, index) {
  const issue = boardIssue(state, index);
  if (issue) return message(issue);
  const [mon] = state.party.splice(index, 1);
  state.dayCare = { mon, startLevel: mon.level, metres: 0 };
  return message(copy('daycare.boarded', { species: speciesName(mon.species) }), { ok: true });
}
/** Feed only distance actually walked after collision, never a clock or the distance between warps. */
export function walkDayCare(state, distance) {
  const stay = state.dayCare;
  if (!stay || state.battle || !Number.isFinite(distance) || distance <= 0) return;
  const maxLevel = careCeiling(stay.mon);
  if (stay.mon.level >= maxLevel) return;
  // A guest above the level the player's badges vouch for learns as slowly as in a fight.
  const walked = stay.metres + distance * vouchFactor(stay.mon.level, vouchedLevel(state)),
    xp = Math.floor(walked / CARE_METRES_PER_XP);
  stay.metres = walked % CARE_METRES_PER_XP;
  if (xp) grantXp(state, stay.mon, xp, [], { evolve: false, maxLevel, vouched: vouchedLevel(state) });
  if (stay.mon.level === maxLevel) stay.metres = 0;
}
export function pickupIssue(state) {
  if (state.battle) return copy('daycare.pickupInBattle');
  if (!state.dayCare) return copy('daycare.pickupNone');
  if (state.party.length >= PARTY_LIMIT)
    return copy('daycare.pickupPartyFull');
  const short = careFee(state.dayCare) - state.money;
  if (short > 0) return copy('daycare.pickupShort', { short });
  return '';
}
export function collectPartner(state) {
  const issue = pickupIssue(state);
  if (issue) return message(issue);
  const stay = state.dayCare,
    fee = careFee(stay);
  state.money -= fee;
  state.party.push(stay.mon);
  state.dayCare = null;
  return message(
    copy('daycare.collected', {
      species: speciesName(stay.mon.species),
      level: stay.mon.level,
      fee,
    }),
    { ok: true, fee },
  );
}
