// The keeper boards one actual party member, never a copy or a reference into a party slot.
import { PARTY_LIMIT, grantXp, message } from './state.js';
import { SPECIES } from './content.js';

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
  if (state.battle) return 'Finish the battle first.';
  if (state.dayCare) return 'There is room for just one guest. Collect your partner first.';
  const mon = Number.isInteger(index) && state.party[index];
  if (!mon) return 'Choose a Pokémon from your traveling party.';
  if (!state.party.some((p, i) => i !== index && p.hp > 0))
    return 'Keep at least one battle-ready partner with you.';
  if (mon.level === 100) return 'Already at the highest level; there is nothing to train.';
  if (mon.level >= careCeiling(mon)) return 'Save the remaining levels for evolution with you.';
  return '';
}
export function boardPartner(state, index) {
  const issue = boardIssue(state, index);
  if (issue) return message(issue);
  const [mon] = state.party.splice(index, 1);
  state.dayCare = { mon, startLevel: mon.level, metres: 0 };
  return message(`I’ll look after ${mon.species}. Come back to Route 5 when you’re ready.`, {
    ok: true,
  });
}
/** Feed only distance actually walked after collision, never a clock or the distance between warps. */
export function walkDayCare(state, distance) {
  const stay = state.dayCare;
  if (!stay || state.battle || !Number.isFinite(distance) || distance <= 0) return;
  const maxLevel = careCeiling(stay.mon);
  if (stay.mon.level >= maxLevel) return;
  const walked = stay.metres + distance,
    xp = Math.floor(walked / CARE_METRES_PER_XP);
  stay.metres = walked % CARE_METRES_PER_XP;
  if (xp) grantXp(state, stay.mon, xp, [], { evolve: false, maxLevel });
  if (stay.mon.level === maxLevel) stay.metres = 0;
}
export function pickupIssue(state) {
  if (state.battle) return 'Finish the battle first.';
  if (!state.dayCare) return 'You don’t have a Pokémon staying here.';
  if (state.party.length >= PARTY_LIMIT)
    return 'Your party is full. Move a partner to the PC first. Your guest can stay here.';
  const short = careFee(state.dayCare) - state.money;
  if (short > 0) return `You need ₽${short} more. A battle can earn it; your partner is safe here.`;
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
    `${stay.mon.species} (Lv. ${stay.mon.level}) is back in your party. Paid ₽${fee}.`,
    { ok: true, fee },
  );
}
