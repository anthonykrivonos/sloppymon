// The public pages around the game (docs/SEO.md): what tools/build.js writes beside the game is
// a whole site. Every page has its own title, description, canonical address and share image;
// its structured data is sound; no link inside the site is dead; the sitemap lists exactly
// the pages a search engine should keep; every name comes from the catalogs; the home page
// still boots the game, and the single file names nothing on the network.
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from '../tools/build.js';
import { holdsOldName } from '../tools/scan-old-name.js';
import { overrideCopy } from '../src/locales/messages.js';
import * as N from '../src/locales/names/index.js';
import { copy } from '../src/locales/site/index.js';
import { ANALYTICS_HOSTS, analyticsHead } from '../src/site/analytics.js';
import { ORIGIN, byId, dex, fields, gyms, league, moves, towns, types } from '../src/site/facts.js';
import { CARD_HEIGHT, CARD_WIDTH } from '../src/site/head.js';
import { jpegSize } from '../src/site/html.js';
import { shareImages } from '../src/site/images.js';
import { pages } from '../src/site/pages.js';
import { HOME_ROTATION } from '../src/site/share.js';
import { composites } from './composites.js';

const root = new URL('../', import.meta.url).pathname;
let out,
  site = [], // { path, file, html } of every HTML page of the build, the home page first
  undo = [];
const read = (file) => readFileSync(path.join(out, file), 'utf8');
const walk = (dir) => readdirSync(dir).flatMap((name) => (statSync(path.join(dir, name)).isDirectory() ? walk(path.join(dir, name)) : [path.join(dir, name)]));
const unescape = (text) => text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const one = (html, pattern) => {
  const found = [...html.matchAll(pattern)];
  return found.length === 1 ? unescape(found[0][1]) : found.length ? `${found.length} of them` : null;
};
const head = (html) => ({
  title: one(html, /<title>([^<]*)<\/title>/g),
  description: one(html, /<meta\s+name="description"\s+content="([^"]*)"/g),
  canonical: one(html, /<link rel="canonical" href="([^"]*)"/g),
  robots: one(html, /<meta name="robots" content="([^"]*)"/g),
  image: one(html, /<meta property="og:image" content="([^"]*)"/g),
  imageAlt: one(html, /<meta property="og:image:alt" content="([^"]*)"/g),
  width: one(html, /<meta property="og:image:width" content="([^"]*)"/g),
  height: one(html, /<meta property="og:image:height" content="([^"]*)"/g),
  ogTitle: one(html, /<meta property="og:title" content="([^"]*)"/g),
  ogDescription: one(html, /<meta property="og:description" content="([^"]*)"/g),
  ogUrl: one(html, /<meta property="og:url" content="([^"]*)"/g),
  siteName: one(html, /<meta property="og:site_name" content="([^"]*)"/g),
  card: one(html, /<meta name="twitter:card" content="([^"]*)"/g),
  twitterImage: one(html, /<meta name="twitter:image" content="([^"]*)"/g),
  data: one(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
});
const dataOf = (html) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
/** The file a path of the site is served from, as Vercel's clean URLs and tools/serve.js do it. */
const served = (to) => [to, `${to}.html`, path.join(to, 'index.html')].map((name) => path.join(out, name)).find((file) => existsSync(file) && statSync(file).isFile());

beforeAll(async () => {
  out = await mkdtemp(path.join(tmpdir(), 'sloppymon-site-'));
  await build(false, out);
  const html = walk(out)
    .filter((file) => file.endsWith('.html') && path.basename(file) !== 'SloppyMon.html')
    .map((file) => path.relative(out, file));
  site = html.map((file) => ({ file, path: file === 'index.html' ? '/' : `/${file.replace(/\.html$/, '')}`, html: read(file) }));
  site.sort((a, b) => (a.path === '/' ? -1 : b.path === '/' ? 1 : a.path < b.path ? -1 : 1));
}, 60000);
afterAll(async () => {
  if (out) await rm(out, { recursive: true, force: true });
});
afterEach(() => {
  for (const f of undo.splice(0).reverse()) f();
});

describe('what the build writes', () => {
  test('the home page, a page for each of the 151, each type and the other pages, the sitemap, robots.txt and the manifest', () => {
    const paths = site.map((page) => page.path);
    expect(dex).toHaveLength(151);
    expect(types).toHaveLength(15);
    expect(towns).toHaveLength(11);
    expect(gyms).toHaveLength(8);
    expect(league).toHaveLength(5);
    expect(paths).toEqual(
      ['/', '/404', '/about', '/dex', ...dex.map((mon) => mon.path), '/guide', '/gyms', '/moves', '/towns', '/types', ...types.map((type) => `/types/${type}`).sort()].sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a < b ? -1 : 1)),
    );
    expect(dex.map((mon) => mon.path)).toEqual(Array.from({ length: 151 }, (_, i) => `/dex/${String(i + 1).padStart(3, '0')}`));
    for (const file of ['sitemap.xml', 'robots.txt', 'site.webmanifest', 'app.js', 'app.css', 'SloppyMon.html', 'icons/favicon-96.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'])
      expect(existsSync(path.join(out, file)), file).toBe(true);
  });

  test('every page has a title, a description and a canonical address of its own', () => {
    const seen = { title: new Map(), description: new Map(), canonical: new Map() };
    for (const page of site) {
      const h = head(page.html);
      expect(/^<!doctype html>\n<html lang="en">/i.test(page.html), page.path).toBe(true);
      expect(page.html, page.path).toMatch(/<meta\s+name="viewport"\s+content="width=device-width, initial-scale=1/);
      expect(h.title?.length, `${page.path} title`).toBeGreaterThan(15);
      expect(h.title.length, `${page.path} title "${h.title}"`).toBeLessThanOrEqual(90);
      expect(h.description?.length, `${page.path} description`).toBeGreaterThan(70);
      expect(h.description.length, `${page.path} description`).toBeLessThanOrEqual(300);
      expect(h.ogTitle, page.path).toBe(h.title);
      expect(h.siteName, page.path).toBe(N.term('sloppymon'));
      expect(h.ogDescription?.length, page.path).toBeGreaterThan(40);
      expect(h.card, page.path).toBe('summary_large_image');
      if (page.path === '/404') {
        expect(h.robots, page.path).toBe('noindex, follow');
        expect(h.canonical, page.path).toBeNull();
        continue;
      }
      expect(h.robots, page.path).toBe('index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
      expect(h.canonical, page.path).toBe(`${ORIGIN}${page.path}`);
      expect(h.ogUrl, page.path).toBe(h.canonical);
      for (const key of ['title', 'description', 'canonical']) {
        expect(seen[key].get(h[key]), `${key} of ${page.path}`).toBeUndefined();
        seen[key].set(h[key], page.path);
      }
      // One heading names the page (the home page's are the loading screen's and the game's own).
      if (page.path !== '/') expect(page.html.match(/<h1[\s>]/g), page.path).toHaveLength(1);
      // Nothing is left unfilled or half written.
      const shell = page.html.replace(/<script type="module"[\s\S]*$/, '');
      expect(/undefined|\[object |\$t\(|__(?:COPY|SITE)_|NaN/.exec(shell)?.[0], page.path).toBeUndefined();
      expect(/\{\{|\}\}/.test(shell.slice(shell.indexOf('<body>'))), page.path).toBe(false);
      // No em dash in anything a visitor reads.
      expect(page.html.replace(/<script type="module"[\s\S]*$/, ''), page.path).not.toContain('—');
    }
    expect(seen.title.size).toBe(site.length - 1);
  });

  test('every share image is there, is 1200 by 630 as stated, and small enough for every chat app', () => {
    const used = new Set();
    for (const page of site) {
      const h = head(page.html);
      expect(h.image, page.path).toMatch(new RegExp(`^${ORIGIN}/og/[a-z0-9-]+\\.[0-9a-f]{8}\\.jpg$`));
      expect(h.twitterImage, page.path).toBe(h.image);
      expect([h.width, h.height], page.path).toEqual([String(CARD_WIDTH), String(CARD_HEIGHT)]);
      expect(h.imageAlt?.length, page.path).toBeGreaterThan(20);
      expect(h.imageAlt.length, page.path).toBeLessThanOrEqual(420); // the longest alt text X reads
      const file = path.join(out, h.image.slice(ORIGIN.length));
      expect(existsSync(file), `${page.path} ${h.image}`).toBe(true);
      const bytes = readFileSync(file);
      expect(jpegSize(bytes), h.image).toEqual({ width: CARD_WIDTH, height: CARD_HEIGHT });
      expect(bytes.length, h.image).toBeLessThan(300_000); // WhatsApp wants under 600 KB; half that leaves room
      if (page.path !== '/404') used.add(h.image);
    }
    // A page of its own has a picture of its own.
    expect(used.size).toBe(site.length - 1);
    expect(head(site[0].html).image).toContain('/og/home-');
    expect(head(site.find((page) => page.path === '/dex/025').html).image).toContain('/og/mon-025.');
  });

  test('the structured data is sound: one graph a page, absolute addresses, the game as a free video game, a trail on every page below the home page', () => {
    const ids = new Set();
    for (const page of site) {
      const data = dataOf(page.html);
      expect(data['@context'], page.path).toBe('https://schema.org');
      const graph = data['@graph'];
      const walkData = (node, at) => {
        if (Array.isArray(node)) return node.forEach((child, i) => walkData(child, `${at}[${i}]`));
        if (!node || typeof node !== 'object') {
          expect(node === null || node === undefined || node === '', `${page.path} ${at} is empty`).toBe(false);
          return;
        }
        for (const [key, value] of Object.entries(node)) {
          if (['url', 'item', 'contentUrl', '@id', 'image'].includes(key) && typeof value === 'string') expect(value, `${page.path} ${at}.${key}`).toMatch(new RegExp(`^${ORIGIN}/`));
          walkData(value, `${at}.${key}`);
        }
      };
      walkData(graph, '@graph');
      const kinds = graph.map((node) => [node['@type']].flat().join('+'));
      expect(kinds.filter((kind) => kind === 'WebSite'), page.path).toHaveLength(1);
      expect(kinds.filter((kind) => kind === 'WebPage'), page.path).toHaveLength(1);
      const website = graph.find((node) => node['@type'] === 'WebSite'),
        webpage = graph.find((node) => node['@type'] === 'WebPage'),
        h = head(page.html);
      expect(website, page.path).toMatchObject({ '@id': `${ORIGIN}/#website`, url: `${ORIGIN}/`, name: N.term('sloppymon'), inLanguage: 'en' });
      expect(webpage, page.path).toMatchObject({ name: h.title, description: h.description, isPartOf: { '@id': website['@id'] }, primaryImageOfPage: { '@type': 'ImageObject', url: h.image, width: CARD_WIDTH, height: CARD_HEIGHT } });
      expect(ids.has(webpage['@id']), webpage['@id']).toBe(false);
      ids.add(webpage['@id']);
      const trail = graph.find((node) => node['@type'] === 'BreadcrumbList');
      if (page.path === '/' || page.path === '/404') expect(trail, page.path).toBeUndefined();
      else {
        expect(webpage.url, page.path).toBe(h.canonical);
        expect(trail.itemListElement.map((item) => item.position), page.path).toEqual(trail.itemListElement.map((_, i) => i + 1));
        expect(trail.itemListElement[0], page.path).toEqual({ '@type': 'ListItem', position: 1, name: N.term('sloppymon'), item: `${ORIGIN}/` });
        expect(trail.itemListElement.at(-1).item, page.path).toBe(h.canonical);
        expect(trail.itemListElement.length, page.path).toBe(page.path.split('/').length);
        // The trail a reader sees is the same one.
        const shown = /<ol class="trail">([\s\S]*?)<\/ol>/.exec(page.html)[1].replace(/<[^>]+>/g, '\n').split('\n').filter(Boolean).map(unescape);
        expect(shown, page.path).toEqual(trail.itemListElement.map((item) => item.name));
      }
      // Nothing is claimed that is not so: no ratings, no reviews, no price but free.
      expect(JSON.stringify(graph), page.path).not.toMatch(/aggregateRating|"review"|ratingValue/);
    }
    const game = dataOf(site[0].html)['@graph'].find((node) => [node['@type']].flat().includes('VideoGame'));
    // Google reads a video game as a software app only when it is typed as one too.
    expect(game['@type']).toEqual(['VideoGame', 'WebApplication']);
    expect(game).toMatchObject({ '@id': `${ORIGIN}/#game`, name: N.term('sloppymon'), url: `${ORIGIN}/`, applicationCategory: 'GameApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } });
    expect(game.screenshot).toHaveLength(3);
    for (const shot of game.screenshot) {
      const file = path.join(out, shot.url.slice(ORIGIN.length));
      expect(jpegSize(readFileSync(file)), shot.url).toEqual({ width: shot.width, height: shot.height });
    }
    const listed = dataOf(site.find((page) => page.path === '/dex').html)['@graph'].find((node) => node['@type'] === 'ItemList');
    expect(listed.itemListElement.map((item) => item.url)).toEqual(dex.map((mon) => `${ORIGIN}${mon.path}`));
    const pictured = dataOf(site.find((page) => page.path === '/dex/025').html)['@graph'].find((node) => node['@type'] === 'ImageObject');
    expect(existsSync(path.join(out, pictured.contentUrl.slice(ORIGIN.length)))).toBe(true);
  });

  test('no link, picture or style sheet inside the site is dead, and every #place a link names is on its page', () => {
    const idsOf = new Map(site.map((page) => [page.path, new Set([...page.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
    const dead = [];
    let links = 0;
    for (const page of site) {
      const refs = [...page.html.replace(/<script type="module"[\s\S]*$/, '').matchAll(/<(?:a|link|img|script)\b[^>]*?\s(?:href|src)="([^"]+)"/g)].map((m) => unescape(m[1]));
      for (const ref of refs) {
        if (/^(https?:|data:)/.test(ref)) {
          // Outside the site only its own address may be named (the canonical one).
          if (!ref.startsWith('data:') && !ref.startsWith(`${ORIGIN}/`)) dead.push(`${page.path} names ${ref}`);
          continue;
        }
        links++;
        const [to, hash] = ref.split('#');
        const target = to === '' ? page.path : to.startsWith('./') ? `/${to.slice(2)}` : to;
        if (to !== '' && !to.startsWith('/') && !to.startsWith('./')) dead.push(`${page.path} → ${ref} is not rooted`);
        else if (target !== '/' && !served(target)) dead.push(`${page.path} → ${ref}`);
        else if (hash && !idsOf.get(target.replace(/\.html$/, ''))?.has(hash)) dead.push(`${page.path} → ${ref} (no such place)`);
        // An address is written the way it is canonical: no ".html", no trailing slash.
        if (/\.html($|#)/.test(ref)) dead.push(`${page.path} → ${ref} is not a clean address`);
      }
    }
    expect(dead).toEqual([]);
    expect(links).toBeGreaterThan(5000);
    // Every page can be reached from the home page by links alone.
    const reached = new Set(['/']),
      queue = ['/'];
    while (queue.length) {
      const from = queue.pop(),
        at = site.find((page) => page.path === from);
      for (const m of at.html.matchAll(/<a\b[^>]*?\shref="(\/[^"#]*)/g)) {
        const to = m[1].replace(/\.html$/, '');
        if (!reached.has(to) && site.some((page) => page.path === to)) reached.add(to), queue.push(to);
      }
    }
    expect(site.filter((page) => page.path !== '/404' && !reached.has(page.path)).map((page) => page.path)).toEqual([]);
    // And every page offers the game.
    for (const page of site.slice(1)) expect(page.html, page.path).toContain(`<a class="play" href="/">`);
  });

  test('the sitemap lists exactly the pages a search engine should keep, and robots.txt points at it', () => {
    const map = read('sitemap.xml');
    const listed = [...map.matchAll(/<url><loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const keep = site.filter((page) => head(page.html).robots?.startsWith('index')).map((page) => head(page.html).canonical);
    expect(listed.sort()).toEqual(keep.sort());
    expect(listed).toHaveLength(174);
    expect(listed).not.toContain(`${ORIGIN}/404`);
    expect(map).not.toMatch(/lastmod|\.html</);
    for (const m of map.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) expect(existsSync(path.join(out, m[1].slice(ORIGIN.length))), m[1]).toBe(true);
    expect(map.match(/<image:loc>/g).length).toBe(174 + 151);
    expect(read('robots.txt')).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
    const manifest = JSON.parse(read('site.webmanifest'));
    expect(manifest).toMatchObject({ short_name: N.term('sloppymon'), start_url: '/', display: 'fullscreen' });
    for (const icon of manifest.icons) expect(existsSync(path.join(out, icon.src)), icon.src).toBe(true);
    for (const shot of manifest.screenshots) expect(existsSync(path.join(out, shot.src)), shot.src).toBe(true);
  });

  test('no page, sitemap or manifest holds the old franchise word, and none shows an ID where a name belongs', () => {
    const shown = dex.map((mon) => N.speciesName(mon.id)).join(' | ');
    // IDs that are no part of what the catalog shows today, long enough not to be a word of English.
    const ids = dex.map((mon) => mon.id).filter((id) => id.length >= 6 && !shown.includes(id));
    expect(ids.length).toBeGreaterThan(100);
    const pattern = new RegExp(`\\b(${ids.map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`);
    for (const file of [...site.map((page) => page.file), 'sitemap.xml', 'site.webmanifest', 'robots.txt']) {
      const text = file === 'index.html' ? read(file).replace(/<script type="module"[\s\S]*$/, '') : read(file);
      expect(holdsOldName(text, file), file).toBe(false);
      expect(pattern.exec(text)?.[0], file).toBeUndefined();
    }
    for (const file of walk(out).map((f) => path.relative(out, f))) expect(holdsOldName(file), file).toBe(false);
  });
});

describe('the pages say what the game says', () => {
  const context = () => ({
    images: shareImages(''),
    assets: { css: 'assets/site.css', wordmark: 'assets/wordmark.svg', shots: [] },
    megabytes: 4.2,
  });
  const pageOf = (to) => pages(context()).find((page) => page.path === to);

  test('a page of the Sloppydex has the number, types, entry, stats, moves, home and family of its SloppyMon', () => {
    for (const mon of dex) {
      const html = site.find((page) => page.path === mon.path).html,
        text = unescape(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')),
        name = N.speciesName(mon.id);
      expect(html, mon.path).toContain(`<h1>${name.replace(/&/g, '&amp;')}</h1>`);
      expect(text, mon.path).toContain(copy('dex.monLede', { number: mon.nnn, category: mon.category }));
      expect(text, mon.path).toContain(mon.entry);
      for (const type of mon.types) expect(html, mon.path).toContain(`<a class="tag" href="/types/${type}">${N.typeName(type)}</a>`);
      for (const value of [...mon.base, mon.total]) expect(html, mon.path).toContain(`<td class="num">${value}</td>`);
      expect(mon.moves.length, mon.path).toBeGreaterThan(0);
      for (const move of mon.moves) expect(text, mon.path).toContain(N.moveName(move.id));
      // Everyone comes from somewhere.
      expect(mon.habitats.length + (mon.evolvesFrom ? 1 : 0) + (mon.legend ? 1 : 0) + (mon.special ? 1 : 0), mon.id).toBeGreaterThan(0);
      for (const h of mon.habitats) expect(text, mon.path).toContain(N.placeName(h.place));
      for (const relative of mon.family) if (relative !== mon.id) expect(html, mon.path).toContain(`href="${byId[relative].path}"`);
      const picture = shareImages('').portrait(mon.nnn);
      expect(html, mon.path).toContain(`<img src="/${picture.file}" alt="${copy('dex.portraitAlt', { name, category: mon.category }).replace(/&/g, '&amp;')}" width="480" height="480"`);
    }
    // The numbers the copy states are the game's.
    expect(copy('home.what2')).toContain('eleven towns');
    expect(copy('types.indexLede')).toMatch(/^Fifteen types/);
    expect(moves.length).toBeGreaterThan(70);
    expect(fields.length).toBe(11);
  });

  test('a rename in the names catalog renames the pages and moves no address', () => {
    const before = pageOf('/dex/025');
    undo.push(overrideCopy({ ...composites, 'names:species.pikachu': 'Sparky & Co', 'names:terms.sloppymon': 'Mudmon', 'names:terms.dex': 'Mudbook', 'names:types.electric': 'Zappy' }));
    const after = pageOf('/dex/025');
    expect(after.path).toBe(before.path);
    expect(after.card.file).toBe(before.card.file);
    expect(after.title).toBe('Sparky & Co (No. 025): Stats, Moves and Where to Catch It | Mudbook');
    expect(after.html).toContain('<h1>Sparky &amp; Co</h1>');
    expect(after.html).toContain('<a class="tag" href="/types/electric">Zappy</a>');
    expect(after.html).not.toContain(N.speciesName('Raichu') === 'Sparky & Co' ? '\0' : before.title.split(' (')[0]);
    expect(pageOf('/dex').html).toContain('<b>Sparky &amp; Co</b>');
    expect(pageOf('/types/electric').title).toBe('Zappy Type Mudmon: All 9, with Stats');
    expect(pageOf('/gyms').html).toContain(`<h1>${N.term('gymLeader')}s and the ${N.term('league')}</h1>`);
  });

  test('the controls of the guide are the game\'s own hints', async () => {
    const { copy: gameCopy } = await import('../src/locales/ui/index.js');
    const html = site.find((page) => page.path === '/guide').html;
    for (const key of ['controlHints.keysMoveHow', 'controlHints.touchMoveHow', 'controlHints.keysRunHow', 'controlHints.keysInteractHow', 'controlHints.keysMenuHow', 'controlHints.touchMenuHow'])
      expect(unescape(html), key).toContain(`<td>${gameCopy(key)}</td>`);
    expect(html).toContain(gameCopy('title.newGame'));
  });
});

describe('the home page', () => {
  test('boots the game as before, and says what it is to a crawler and to a browser without JavaScript', () => {
    const page = site[0].html,
      h = head(page);
    expect(h.title).toBe(copy('home.title'));
    expect(h.description).toBe(copy('home.description'));
    expect(h.canonical).toBe(`${ORIGIN}/`);
    // Search Console's proof of ownership is in the head of the home page, once, and nowhere else.
    expect(page.match(/<meta name="google-site-verification" content="[\w-]{40,}">/g)).toHaveLength(1);
    expect(page.indexOf('google-site-verification')).toBeLessThan(page.indexOf('</head>'));
    expect(read('SloppyMon.html').slice(0, 20000)).not.toContain('google-site-verification');
    // The stage, the loading screen and the game's script are where they were.
    expect(page).toContain('<main id="game">');
    expect(page).toContain('<section id="boot" role="status">');
    expect(page).toMatch(/<script type="module" src="\.\/app\.js"><\/script>\s*<\/body>/);
    // After the stage: the About section, with a link to every part of the site.
    const about = /<aside id="about"[\s\S]*?<\/aside>/.exec(page)[0];
    expect(page.indexOf('<aside id="about"')).toBeGreaterThan(page.indexOf('</main>'));
    expect(about).toContain(`<h2 id="about-heading">${copy('home.heading')}</h2>`);
    for (const to of ['/dex', '/guide', '/gyms', '/towns', '/moves', '/types', '/about']) expect(about, to).toContain(`<a href="${to}">`);
    expect(about.replace(/<[^>]+>/g, ' ').split(/\s+/).length).toBeGreaterThan(150);
    // It is out of the game's way, and a reader can still get to it: by its address, by the
    // three links in the corner of the title screen, and always when there is no script.
    expect(page).toContain('#about{display:none;');
    expect(page).toContain('#about:target{display:block}');
    expect(page).toContain(`<nav id="site-links" aria-label="${copy('nav.label')}"><a href="/dex">${N.term('dex')}</a><a href="/guide">${copy('nav.guide')}</a><a href="#about">${copy('nav.about')}</a></nav>`);
    // The links show on the title screen and at no other time: not over the loading screen, not
    // in the field, a fight or a menu. The game's own markup says when; no script is involved.
    expect(page).toContain('#site-links{display:none;');
    expect(page).toContain('body:has(#interface .pk-title:not([hidden])):not(:has(#boot:not([hidden]))) #site-links{display:flex}');
    const ui = readFileSync(path.join(root, 'src/interface.js'), 'utf8');
    expect(ui).toContain('<section class="pk-title"');
    expect(ui).toMatch(/title\.hidden = mode !== 'title'/);
    expect(page).toMatch(/<noscript><style>[^<]*#game\{display:none\}#about\{display:block;position:static\}/);
    // Nothing about it waits for, or is waited for by, the loading screen.
    expect(page.indexOf('id="boot-lines"')).toBeLessThan(page.indexOf('<aside id="about"'));
  });

  test('the single file names nothing on the network and carries none of the web page\'s extras', () => {
    const file = read('SloppyMon.html'),
      shell = file.slice(0, file.indexOf('<script type="module"'));
    expect(shell).not.toMatch(/<!--\/?web-->|_vercel|sloppymon\.com|rel="canonical"|rel="manifest"|icons\/|id="about"|ld\+json|window\.va/);
    expect(file).not.toContain('/_vercel/insights');
    expect(shell).toContain(`<title>${copy('home.title')}</title>`);
    expect(shell.match(/<(?:img|link|script|iframe|object|embed|source|video|audio)\b[^>]*\b(?:src|href)="(?!data:)[^"]*"/g)).toBeNull();
    expect(read('index.html').split('<!--web-->').length).toBe(3);
  });

  test('its share image is one of a rotation, chosen by the bytes of the game, and the address changes with the picture', () => {
    const picks = new Set(Array.from({ length: 200 }, (_, i) => shareImages(`build ${i}`).homeSpecies));
    expect(picks.size).toBeGreaterThan(HOME_ROTATION.length * 0.8);
    for (const id of picks) expect(HOME_ROTATION).toContain(id);
    expect(shareImages('same').homeKey).toBe(shareImages('same').homeKey);
    expect(new Set(HOME_ROTATION).size).toBe(HOME_ROTATION.length);
    for (const id of HOME_ROTATION) {
      const card = shareImages('').card(`home-${byId[id].nnn}`);
      expect(card.file).toBe(`og/home-${byId[id].nnn}.${card.fp.slice(0, 8)}.jpg`);
    }
    expect(head(site[0].html).image).toMatch(new RegExp(`/og/home-(${HOME_ROTATION.map((id) => byId[id].nnn).join('|')})\\.`));
  });
});

describe('analytics', () => {
  /** Runs the page's script as a browser at `hostname` would, and says which scripts it asked for. */
  const asked = (hostname, home = false) => {
    const code = /^<script>([\s\S]*)<\/script>$/.exec(analyticsHead(home))[1],
      added = [],
      window = {},
      document = { createElement: () => ({}), head: { appendChild: (node) => added.push(node) }, addEventListener: () => {}, getElementById: () => null };
    new Function('window', 'document', 'location', 'performance', code)(window, document, { hostname }, { now: () => 0 });
    return { added, window };
  };
  test('every page carries Vercel Web Analytics, asked for only where Vercel serves it', () => {
    for (const page of site) expect(page.html, page.path).toContain(analyticsHead(page.path === '/'));
    for (const host of [...ANALYTICS_HOSTS, 'sloppymon-git-main-paraworks.vercel.app']) {
      const { added, window } = asked(host);
      expect(added, host).toEqual([{ defer: true, src: '/_vercel/insights/script.js' }]);
      // Vercel's queue: events sent before the script arrives are kept for it.
      window.va('event', { name: 'x' });
      expect(window.vaq).toHaveLength(1);
    }
    for (const host of ['localhost', '127.0.0.1', '192.168.1.44', '', 'sloppymon.com.example.org', 'notsloppymon.com']) expect(asked(host).added, host).toEqual([]);
  });
  test('the home page says only that the game loaded and whether a new or a saved game began', () => {
    const code = analyticsHead(true);
    expect(code.match(/va\("event"/g)).toHaveLength(2);
    expect(code).toContain('name:"Game loaded"');
    expect(code).toContain('name:"Game started",data:{save:r.getAttribute("data-fu")}');
    // The rows it listens for are the ones the title menu really has.
    const ui = readFileSync(path.join(root, 'src/interface.js'), 'utf8');
    expect(ui).toContain("menuRow('continue', copy('title.continue'))");
    expect(ui).toContain("menuRow('new', copy('title.replaceYes'))");
    expect(readFileSync(path.join(root, 'src/main.js'), 'utf8')).toContain("bootStage('ready')");
    // No cookie, no storage, nothing that names a person or a device.
    expect(code).not.toMatch(/cookie|localStorage|sessionStorage|userAgent|identify|email/i);
    expect(analyticsHead(false)).not.toContain('va("event"');
  });
  test('the headers let it work and let the pictures be kept', () => {
    const config = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    expect(config.cleanUrls).toBe(true);
    expect(config.trailingSlash).toBe(false);
    const rule = (source) => Object.fromEntries(config.headers.find((h) => h.source === source).headers.map((h) => [h.key, h.value]));
    // Requests to the site itself carry where they come from; nothing is told to anyone else.
    expect(rule('/(.*)')['Referrer-Policy']).toBe('same-origin');
    expect(rule('/(og|img|assets)/(.*)')['Cache-Control']).toBe('public, max-age=31536000, immutable');
    expect(rule('/((?!og/|img/|assets/|icons/).*)')['Cache-Control']).toBe('no-cache');
    // Every picture and style sheet under those folders has its content in its name.
    for (const file of walk(out).map((f) => path.relative(out, f)).filter((f) => /^(og|img|assets)\//.test(f))) expect(file).toMatch(/\.[0-9a-f]{8}\.(jpg|webp|css|svg)$/);
    expect(rule('/(SloppyMon|SloppyMon.html|event-plates.json|NOTICE.txt)')['X-Robots-Tag']).toBe('noindex');
  });
});
