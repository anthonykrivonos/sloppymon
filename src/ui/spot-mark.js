// The mark over the head of somebody who has seen the player (docs/TRAINER-SIGHT.md): a "!"
// for a trainer who wants a fight, a "?" for a local with a word of warning. A small bubble of
// the interface in its four shades and its face, hung over the head by the game on every frame
// of the scene. A display: it takes no pointer, no focus and no key. What it means is told to
// a screen reader once, when it comes up.
import { copy } from '../locales/ui/index.js';

/** The bubble and the line a screen reader is told, as they stand in the interface. */
export const spotShell = () =>
  `<div class="pk-spot" hidden><b aria-hidden="true"></b></div><span class="pk-sr pk-spot-say" role="status" aria-live="assertive" aria-atomic="true"></span>`;

const GLYPH = { challenge: '!', warning: '?' };
export function spotMark(el, say) {
  const glyph = el.firstElementChild;
  let shown = null; // the scene the bubble is up for
  return {
    /** Puts the bubble at a point of the picture ([x, y] in CSS pixels), for a scene:
     * { key, kind: 'challenge' | 'warning', name }. The words are written once a scene. */
    show(scene, at) {
      if (!at) {
        el.hidden = true;
        return;
      }
      if (shown !== scene.key) {
        shown = scene.key;
        el.dataset.kind = scene.kind;
        glyph.textContent = GLYPH[scene.kind] || GLYPH.challenge;
        say.textContent =
          scene.kind === 'warning'
            ? copy('spot.noticed', { name: scene.name })
            : copy('spot.seen', { name: scene.name });
      }
      const left = `${Math.round(at[0])}px`,
        top = `${Math.round(at[1])}px`;
      if (el.style.left !== left) el.style.left = left;
      if (el.style.top !== top) el.style.top = top;
      el.hidden = false;
    },
    hide() {
      if (shown === null && el.hidden) return;
      shown = null;
      el.hidden = true;
      say.textContent = '';
    },
  };
}
