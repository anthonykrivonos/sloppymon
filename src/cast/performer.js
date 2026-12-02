import { makePerson, fieldActorTemplate } from '../art/actors.js';
import { dress } from './wardrobe.js';
export function performer(card, options) {
  if (!options?.ensemble) return dress(makePerson(card.role, options), card);
  // A purely visual second cast member must not consume the next existing actor's
  // animation phase. Clone, never mutate, its prepared master.
  const actor = fieldActorTemplate(card.role, true, options.detail ?? 1).clone(true);
  const seed = [...card.id].reduce(
    (n, ch) => Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
  actor.userData.phase = 2 * Math.PI * (seed / 4294967296);
  return dress(actor, card);
}
