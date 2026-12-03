// What the stream does to whoever it lands on. A person or a SloppyMon flinches (the mood is
// given by `mood` in src/stream/index.js). A wild one on the trail also takes it as it is
// minded to: a Bold one comes for the player, any other makes off. Both are behaviours it
// already has (src/wild-behavior.js), entered without a roll of its dice, and both end as they
// always do: it goes home. Nothing here starts a fight or touches anything a save holds.
import { SPECIES } from '../core/content.js';

const busy = (e) => e.behavior === 'chase' || (e.behavior === 'alert' && e.temperament === 'Bold');
/**
 * Sets a wild individual off. `herd` is every wild one of the trail, `t` the wildlife's own
 * clock. Returns true when its behaviour changed. One that is already chasing or fleeing is
 * left as it is. While it is `provoked` the notebook does not count what it does as its nature.
 */
export function startle(e, herd, t) {
  if (!e || e.hidden > t || e.behavior === 'chase' || e.behavior === 'flee') return false;
  // only one Bold individual comes for the player at a time, as on any other day
  const bold = e.temperament === 'Bold' && !herd.some((o) => o !== e && busy(o) && o.hidden <= t);
  e.behavior = bold ? 'chase' : 'flee';
  e.until = t + (bold ? 4.6 : 2.6);
  e.nextSight = t + 0.25;
  e.failedFor = 0;
  e.noticed = true;
  if (!e.trail.length) e.trail.push({ x: e.x, z: e.z });
  e.provoked = true;
  return true;
}
/** Forgets the provocation of each one in `list` that has gone back to its own business. */
export function settle(list) {
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i];
    if (e.behavior === 'chase' || e.behavior === 'flee' || e.behavior === 'return') continue;
    e.provoked = false;
    list.splice(i, 1);
  }
}
const hot = new Map();
/** True for a species that water turns to steam on: a Fire type. */
export function isHot(species) {
  if (!species) return false;
  let known = hot.get(species);
  if (known === undefined) {
    known = !!SPECIES[species]?.types?.some((t) => String(t).toLowerCase() === 'fire');
    hot.set(species, known);
  }
  return known;
}
