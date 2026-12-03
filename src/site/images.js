// Which picture stands for what (docs/SEO.md). src/site/share-images.json is written by
// tools/og.js beside the pictures it draws into public/; a file name holds the fingerprint of
// its picture, so its address changes exactly when the picture does.
import manifest from './share-images.json';
import { byId } from './facts.js';
import { HOME_ROTATION } from './share.js';

const need = (entry, what) => {
  if (!entry) throw new Error(`No share image for ${what}: run "bun run og"`);
  return entry;
};
/**
 * The pictures as the pages name them. `seed` picks the SloppyMon of the home card: the build
 * gives the bytes of app.js, so the home page shows another one after each change to the game.
 */
export function shareImages(seed = '') {
  let sum = 0;
  for (const ch of String(seed)) sum = (sum * 31 + ch.codePointAt(0)) >>> 0;
  const homeSpecies = HOME_ROTATION[sum % HOME_ROTATION.length];
  return {
    homeSpecies,
    homeKey: `home-${byId[homeSpecies].nnn}`,
    card: (key) => need(manifest.cards[key], key),
    portrait: (nnn) => need(manifest.portraits[nnn], `portrait-${nnn}`),
    icon: (file) => need(manifest.icons[file], file),
  };
}
