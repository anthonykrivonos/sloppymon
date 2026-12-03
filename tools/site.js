// Writes the public pages around the game into the build (docs/SEO.md): the Sloppydex and the
// other pages of src/site/pages.js, their style sheet, the sitemap, robots.txt and the web app
// manifest. Called by tools/build.js after app.js is built; needs no browser and no network.
// The pictures are already in public/ (tools/og.js draws them; they are committed).
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootScene } from '../src/boot-scene.js';
import { ORIGIN } from '../src/site/facts.js';
import { absolute, jpegSize } from '../src/site/html.js';
import { shareImages } from '../src/site/images.js';
import { homePage, manifestWords, screenshots } from '../src/site/home.js';
import { pages } from '../src/site/pages.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const stamp = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 8);
const xml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
/** Comments and the space between rules go; nothing else is touched. */
const packCss = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}');
/** The pixel wordmark of the loading screen as a picture of its own, its four colours written in. */
function wordmark() {
  const svg = /<svg class="boot-art boot-art-wordmark"[\s\S]*?<\/svg>/.exec(bootScene({ megabytes: 1 }))?.[0];
  if (!svg) throw new Error('The loading screen has no wordmark to borrow');
  const fills = { s6: '#ffe75f', s7: '#fbb81d', s8: '#2c60d6', s9: '#0d2868' };
  return svg
    .replace(/<svg class="[^"]*" viewBox="([^"]+)"[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="$1" shape-rendering="crispEdges">')
    .replace(/class="(s\d)"/g, (whole, shade) => {
      if (!fills[shade]) throw new Error(`The wordmark uses a shade this file does not know: ${shade}`);
      return `fill="${fills[shade]}"`;
    });
}

/**
 * Writes the site into `out`. `app` is the built app.js (bytes): its size is quoted in the
 * guide and its content picks the SloppyMon of the home card.
 * Returns what index.html needs to agree with it: { images, shots, megabytes, pages }.
 */
export async function buildSite(out, app) {
  const megabytes = app.length / 1e6,
    images = shareImages(stamp(app));
  const put = async (name, content) => {
    const file = path.join(out, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  };
  const css = packCss(`${await readFile(path.join(root, 'src/ui/pocket-font.css'), 'utf8')}\n${await readFile(path.join(root, 'src/site/site.css'), 'utf8')}`),
    mark = wordmark();
  const assets = { css: `assets/site.${stamp(css)}.css`, wordmark: `assets/wordmark.${stamp(mark)}.svg`, shots: [] };
  for (const [name, alt] of screenshots()) {
    const bytes = await readFile(path.join(root, 'docs/screens', `${name}.jpg`));
    const shot = { file: `img/shot-${name}.${stamp(bytes)}.jpg`, alt, ...jpegSize(bytes) };
    assets.shots.push(shot);
    await put(shot.file, bytes);
  }
  await put(assets.css, css);
  await put(assets.wordmark, mark);
  const written = pages({ images, assets, megabytes });
  await Promise.all(written.map((page) => put(page.file, page.html)));

  // The sitemap: exactly the pages a search engine should keep, each with its pictures. No
  // dates: the build does not know when a page last changed, and a wrong date is worse than none.
  const home = homePage({ images, shots: assets.shots });
  const listed = [home, ...written].filter((page) => page.index !== false);
  const pictures = (page) => {
    const number = /^\/dex\/(\d{3})$/.exec(page.path)?.[1];
    return [number ? images.portrait(number).file : null, page.card.file].filter(Boolean);
  };
  await put(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${listed.map((page) => `<url><loc>${xml(absolute(page.path))}</loc>${pictures(page).map((file) => `<image:image><image:loc>${xml(absolute(`/${file}`))}</image:loc></image:image>`).join('')}</url>`).join('\n')}
</urlset>
`,
  );
  await put('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  await put(
    'site.webmanifest',
    JSON.stringify(
      {
        ...manifestWords(),
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'any',
        background_color: '#081820',
        theme_color: '#172f36',
        categories: ['games', 'entertainment'],
        lang: 'en',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: assets.shots.map((shot) => ({ src: `/${shot.file}`, sizes: `${shot.width}x${shot.height}`, type: 'image/jpeg', label: shot.alt })),
      },
      null,
      1,
    ) + '\n',
  );
  return { images, shots: assets.shots, megabytes, pages: written, listed };
}
