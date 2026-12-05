// The site's icon: the Sloppy Ball on dark green, drawn from the shared look of the ball
// (src/art/ball-look.js). public/fieldmark.svg is this text, written by tools/fieldmark.js;
// the PNG icons are drawn from that file by tools/og.js.
import { SHELL, STRIPE, EDGE, PLATES, ballDrawing } from '../art/ball-look.js';

/** Under this many pixels across, the icon leaves the number off its plate. */
export const SMALL_ICON = 30;
export function fieldmark() {
  const art = ballDrawing(32, 32, 21, 19.5);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>@media (max-width:${SMALL_ICON - 1}px){.n{display:none}}</style><rect width="64" height="64" rx="17" fill="#183a37"/><circle cx="32" cy="32" r="21" fill="${SHELL}" stroke="#0b1a1c" stroke-width="3"/><path d="${art.stripes}" fill="${STRIPE}"/><rect ${art.edge} fill="${EDGE}"/><rect ${art.ground} fill="${PLATES.ordinary}"/><path class="n" d="${art.number}" fill="#fff"/></svg>\n`;
}
