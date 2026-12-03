// The head of every public page (docs/SEO.md): one title, one description, one canonical
// address, the share card with its size and alt text, the icons, structured data, analytics.
import { term } from '../locales/names/index.js';
import { copy } from '../locales/site/index.js';
import { analyticsHead } from './analytics.js';
import { ORIGIN } from './facts.js';
import { absolute, esc, join, jsonScript } from './html.js';
import schema from './schema.json';

export const CARD_WIDTH = 1200,
  CARD_HEIGHT = 630;
export const websiteId = `${ORIGIN}/#website`,
  gameId = `${ORIGIN}/#game`;
const meta = (name, content) => `<meta name="${name}" content="${esc(content)}">`,
  property = (name, content) => `<meta property="${name}" content="${esc(content)}">`;

/** The site as a whole; every page's data points at it. */
export const websiteData = () => ({
  '@type': 'WebSite',
  '@id': websiteId,
  url: absolute('/'),
  name: term('sloppymon'),
  description: copy('meta.siteDescription'),
  inLanguage: 'en',
});
/** A page: its address, what it is called and the picture that stands for it. */
export const pageData = (page, extra = {}) => ({
  '@type': 'WebPage',
  '@id': `${absolute(page.path)}#page`,
  url: absolute(page.path),
  name: page.title,
  description: page.description,
  inLanguage: 'en',
  isPartOf: { '@id': websiteId },
  about: { '@id': gameId },
  primaryImageOfPage: { '@type': 'ImageObject', url: absolute(`/${page.card.file}`), width: CARD_WIDTH, height: CARD_HEIGHT },
  ...extra,
});
/** The trail above a page, as data: [[name, path], …] from the home page down to this one. */
export const trailData = (trail) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(path) })),
});
/** The icons and the manifest. `base` is './' for the home page, which also opens as a file. */
export const iconLinks = (base = '/') =>
  join(
    [
      `<link rel="icon" href="${base}fieldmark.svg" type="image/svg+xml">`,
      `<link rel="icon" href="${base}icons/favicon-96.png" type="image/png" sizes="96x96">`,
      `<link rel="apple-touch-icon" href="${base}icons/apple-touch-icon.png">`,
      `<link rel="manifest" href="${base}site.webmanifest">`,
    ],
    '\n',
  );
/**
 * Everything of the head that is about being found and shared.
 * page: { path, title, description, card: { file, alt }, index, data: [structured data…] }
 */
export function seoHead(page, { home = false } = {}) {
  const url = absolute(page.path),
    image = absolute(`/${page.card.file}`);
  return join(
    [
      meta('robots', page.index === false ? schema.robots.noindex : schema.robots.index),
      page.index === false ? null : `<link rel="canonical" href="${esc(url)}">`,
      property('og:type', 'website'),
      // The home page writes these three itself, in the game's own words (index.html).
      home ? null : property('og:site_name', term('sloppymon')),
      property('og:locale', 'en_US'),
      property('og:title', page.title),
      home ? null : property('og:description', page.description),
      page.index === false ? null : property('og:url', url),
      property('og:image', image),
      property('og:image:type', 'image/jpeg'),
      property('og:image:width', String(CARD_WIDTH)),
      property('og:image:height', String(CARD_HEIGHT)),
      property('og:image:alt', page.card.alt),
      meta('twitter:card', 'summary_large_image'),
      meta('twitter:title', page.title),
      home ? null : meta('twitter:description', page.description),
      meta('twitter:image', image),
      meta('twitter:image:alt', page.card.alt),
      meta('application-name', term('sloppymon')),
      meta('apple-mobile-web-app-title', term('sloppymon')),
      `<script type="application/ld+json">${jsonScript({ '@context': 'https://schema.org', '@graph': page.data })}</script>`,
      analyticsHead(home),
    ],
    '\n',
  );
}
