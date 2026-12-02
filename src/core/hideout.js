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
      return posterClear(g) ? 'The guard has left the poster.' : '';
    case 'hideout-key-rocket':
      return !hideoutOpen(g) ? 'The hideout entrance is still shut.' : '';
    case 'hideout-pair':
      return !hideoutOpen(g) || !f.liftKey ? 'Reach the office wing by lift first.' : '';
    case 'hideout-giovanni':
      return !hideoutOpen(g) || !f.liftKey || !f.hideoutPair
        ? 'The Rockets guard the way to Giovanni.'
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
  if (g.flags.hideoutBoss) return 'Pick up the Silph Scope on the floor of Giovanni’s B4F office.';
  if (g.flags.hideoutPair) return 'Giovanni is in the office in the east wing of B4F.';
  if (g.flags.liftKey) return 'Use the lift to reach the office wing on B4F.';
  if (g.flags.keyGuard) return 'Collect the Lift Key beside the Rocket in the B4F storeroom.';
  if (hideoutOpen(g)) return 'Take the hideout stairs through B2F and B3F to the B4F storeroom.';
  return posterClear(g)
    ? 'Check the poster on the back wall inside the Game Corner.'
    : 'Visit the Rocket guarding the poster inside Celadon’s Game Corner.';
}
