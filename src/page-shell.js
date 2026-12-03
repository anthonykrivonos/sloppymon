// The static page (index.html) holds tokens where its English was. tools/build.js fills them
// from the catalogs, so that the first paint and the no-JavaScript notice say what the game
// says and follow a rename. Nothing in the game imports this file; it is not in the bundle.
import { term } from './locales/names/index.js';
import { copy } from './locales/ui/index.js';
import { copy as systemCopy } from './locales/system/index.js';
import { bootScene } from './boot-scene.js';
import { homeAbout, homeHead, homeTitle } from './site/home.js';

const escapeHtml = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Token in index.html → the text it stands for. */
export const shellCopy = () => ({
  __COPY_TITLE__: term('sloppymon'),
  __COPY_DESCRIPTION__: copy('page.description'),
  __COPY_LANDSCAPE__: copy('page.landscape'),
  __COPY_LOADING__: copy('page.loading'),
  __COPY_NOSCRIPT__: copy('page.noscript'),
  // What the page says when app.js never arrives: the game's own words for a failed start.
  __COPY_FAILED__: systemCopy('recovery.couldNotStart'),
  __COPY_FAILED_WHY__: systemCopy('recovery.resourceFailed'),
  __COPY_RELOAD__: systemCopy('recovery.reload'),
  // The tab and search title of the home page (docs/SEO.md); the brand alone is __COPY_TITLE__.
  __SITE_TITLE__: homeTitle(),
});
/** Token in index.html → the markup it stands for: the loading screen (src/boot-scene.js). */
export const shellMarkup = (facts) => ({
  __COPY_BOOT_SCENE__: bootScene(facts),
  // What the home page says to search engines and chat apps, and its About section (src/site/home.js).
  __SITE_HEAD__: homeHead(facts),
  __SITE_ABOUT__: homeAbout(),
});
/**
 * index.html with every token replaced. Throws on a token without text or text without a token.
 * `facts` is what only the build knows: { megabytes }, the size of app.js, and for the home
 * page's share image { images, shots } as tools/site.js returns them (a default without).
 */
export function renderShell(html, facts = {}) {
  let page = html;
  const fill = (tokens, write) => {
    for (const [token, value] of Object.entries(tokens)) {
      if (!page.includes(token)) throw new Error(`index.html has no ${token}`);
      page = page.replaceAll(token, () => write(value));
    }
  };
  fill(shellCopy(), escapeHtml);
  fill(shellMarkup(facts), (markup) => markup);
  const left = page.match(/__(?:COPY|SITE)_[A-Z_]+__/);
  if (left) throw new Error(`index.html: no copy for ${left[0]}`);
  return page;
}
