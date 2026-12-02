import { copy } from '../locales/story/index.js';
// Yellow's four distinct Celadon encounters. No item is a trainer reward. The old ordinary
// hideout:guard record stays registered so its saved level-15 battle can finish unchanged.
const trainer = (id, name, flag, role, payout, team) => ({ id, name, flag, role, payout, team });
export const HIDEOUT_TRAINERS = [
  trainer('corner-poster-rocket', 'Rocket', 'cornerGuard', 'rocket', 600, [
    ['Raticate', 20],
    ['Zubat', 20],
  ]),
  trainer('hideout-key-rocket', 'Rocket', 'keyGuard', 'rocket', 630, [
    ['Koffing', 21],
    ['Zubat', 21],
  ]),
  trainer('hideout-pair', 'Rocket', 'hideoutPair', 'jessie', 750, [
    ['Ekans', 25],
    ['Meowth', 25],
    ['Koffing', 25],
  ]),
  trainer('hideout-giovanni', 'Giovanni', 'hideoutBoss', 'giovanni', 2871, [
    ['Onix', 25],
    ['Rhyhorn', 24],
    ['Persian', 29],
  ]),
];
export const hideoutFlags = Object.fromEntries(
  ['hideoutOpen', 'liftKey', ...HIDEOUT_TRAINERS.map((t) => t.flag)].map((k) => [k, false]),
);
export const posterClear = (g) => g.flags.cornerGuard || g.beaten.includes('hideout:guard');
export const hideoutOpen = (g) => posterClear(g) && g.flags.hideoutOpen;
export function hideoutBlock(g, id) {
  const f = g.flags;
  switch (id) {
    case 'corner-poster-rocket':
      return posterClear(g) ? copy('hideout.guardGone') : '';
    case 'hideout-key-rocket':
      return !hideoutOpen(g) ? copy('hideout.entranceShut') : '';
    case 'hideout-pair':
      return !hideoutOpen(g) || !f.liftKey ? copy('hideout.liftFirst') : '';
    case 'hideout-giovanni':
      return !hideoutOpen(g) || !f.liftKey || !f.hideoutPair
        ? copy('hideout.rocketsGuard')
        : '';
    default:
      return '';
  }
}
// Conditions for the pickup model AND its matching interaction; neither uses a Dex species,
// unrelated Giovanni, badge, garden memory or Mt. Moon fight as a substitute.
export function hideoutVisible(g, f, key) {
  if (key === 'stairs') return hideoutOpen(g);
  if (key === 'key-drop') return hideoutOpen(g) && g.flags.keyGuard && !g.flags.liftKey;
  if (key === 'scope-drop')
    return (
      hideoutOpen(g) &&
      g.flags.liftKey &&
      g.flags.hideoutPair &&
      g.flags.hideoutBoss &&
      !f.silphScope
    );
  return true;
}
export function hideoutHint(g) {
  if (g.flags.hideoutBoss) return copy('hideout.hintScope');
  if (g.flags.hideoutPair) return copy('hideout.hintGiovanni');
  if (g.flags.liftKey) return copy('hideout.hintLift');
  if (g.flags.keyGuard) return copy('hideout.hintLiftKey');
  if (hideoutOpen(g)) return copy('hideout.hintStairs');
  return posterClear(g)
    ? copy('hideout.hintPoster')
    : copy('hideout.hintGuard');
}
