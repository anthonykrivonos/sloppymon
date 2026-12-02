// The static page (index.html) holds tokens where its English was. tools/build.js fills them
// from the catalogs, so that the first paint and the no-JavaScript notice say what the game
// says and follow a rename. Nothing in the game imports this file; it is not in the bundle.
import { term } from './locales/names/index.js';
import { copy } from './locales/ui/index.js';

const escapeHtml = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Token in index.html → the text it stands for. */
export const shellCopy = () => ({
  __COPY_TITLE__: term('sloppymon'),
  __COPY_DESCRIPTION__: copy('page.description'),
  __COPY_LANDSCAPE__: copy('page.landscape'),
  __COPY_LOADING__: copy('page.loading'),
  __COPY_NOSCRIPT__: copy('page.noscript'),
});
/** index.html with every token replaced. Throws on a token without text or text without a token. */
export function renderShell(html) {
  let page = html;
  for (const [token, text] of Object.entries(shellCopy())) {
    if (!page.includes(token)) throw new Error(`index.html has no ${token}`);
    page = page.replaceAll(token, () => escapeHtml(text));
  }
  const left = page.match(/__COPY_[A-Z_]+__/);
  if (left) throw new Error(`index.html: no copy for ${left[0]}`);
  return page;
}
