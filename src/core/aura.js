// A SloppyMon far above the player's own wears an aura. The gap is its level less the highest
// level in the party (all six places, a fainted one counts; an empty party counts as 0):
// more than 10 is blue, more than 20 is purple-pink, more than 30 is red. Only a SloppyMon that
// is not the player's own has one. This is a rule about what is shown; no fight reads it.
export const AURA_NONE = 0,
  AURA_BLUE = 1,
  AURA_PINK = 2,
  AURA_RED = 3;
/** Stable IDs of the tiers, by number. Not display text: nothing on screen names a tier. */
export const AURA_TIERS = Object.freeze(['none', 'blue', 'pink', 'red']);

/** The highest level in a party, 0 for none. Storage and the Day Care are not the party. */
export function partyTop(party) {
  let top = 0;
  if (Array.isArray(party))
    for (const mon of party) if (mon && Number.isFinite(mon.level) && mon.level > top) top = mon.level;
  return top;
}
/** The tier (0 none, 1 blue, 2 purple-pink, 3 red) of a level against the party's highest. */
export function auraTier(level, top = 0) {
  if (!Number.isFinite(level)) return AURA_NONE;
  const gap = level - (Number.isFinite(top) ? top : 0);
  return gap > 30 ? AURA_RED : gap > 20 ? AURA_PINK : gap > 10 ? AURA_BLUE : AURA_NONE;
}
/** The tier of a SloppyMon of this level that is not the player's, as the save stands now. */
export const auraAgainst = (state, level) => auraTier(level, partyTop(state?.party));
/** The tier of the opposing SloppyMon of the fight in a save, 0 when there is no fight. */
export const foeAura = (state) =>
  state?.battle?.enemy ? auraAgainst(state, state.battle.enemy.level) : AURA_NONE;
