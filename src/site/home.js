// What the home page (index.html) carries for search engines, chat apps and visitors without
// JavaScript (docs/SEO.md): its head, and an About section that the game covers. A reader
// reaches the section at /#about, a screen reader by its link, a browser without JavaScript
// sees it instead of the empty stage; on the title screen three small links lead to it. src/page-shell.js puts both in place of their tokens;
// tools/standalone.js takes them out of the single file, which names nothing on the network.
import { speciesName, term } from '../locales/names/index.js';
import { copy } from '../locales/site/index.js';
import { copy as gameCopy } from '../locales/ui/index.js';
import { byId } from './facts.js';
import { gameId, iconLinks, pageData, seoHead, websiteData } from './head.js';
import { absolute, esc } from './html.js';
import { shareImages } from './images.js';
import schema from './schema.json';

/** The screenshots the guide and the structured data show: [file stem in docs/screens, what it shows]. */
export const screenshots = () => [
  ['title', copy('meta.screenshotTitle')],
  ['ball-center', copy('meta.screenshotCenter')],
  ['ball-battle', copy('meta.screenshotBattle')],
];
/** The words of the web app manifest. */
export const manifestWords = () => ({ name: copy('meta.appName'), short_name: copy('meta.appShortName'), description: copy('meta.siteDescription') });
/** The marks tools/standalone.js cuts between. */
export const WEB_OPEN = '<!--web-->',
  WEB_CLOSE = '<!--/web-->';
// The About section in the four shades of the handheld. Hidden while the game is on the stage;
// shown as a page of its own when it is the target of the address (/#about) or there is no script.
// Three small links in the top corner lead to it and to the pages. They show on the title
// screen only (the game's own markup says when: its title section is not hidden and the loading
// screen is), so nothing lies over the loading screen or the game, and no script is involved.
const style = `#about{display:none;position:fixed;inset:0;z-index:2147483000;overflow:auto;background:#e0f8d0;color:#081820;font:500 16px/1.55 ui-monospace,Menlo,Consolas,monospace;-webkit-user-select:text;user-select:text;touch-action:auto}#about:target{display:block}#about div{max-width:760px;margin:0 auto;padding:18px 16px 40px}#about h2,#about h3{font-family:PocketInk,ui-monospace,monospace;font-weight:400;text-transform:uppercase;line-height:1.15;margin:1.1em 0 .5em}#about h2{font-size:1.6rem}#about h3{font-size:1.1rem}#about a{color:#081820;text-underline-offset:3px}#about a:hover,#about a:focus-visible{background:#88c070}#about li{margin:.3em 0}#about .go{display:inline-block;padding:9px 14px 8px;border:4px double #081820;background:#88c070;font-family:PocketInk,ui-monospace,monospace;text-transform:uppercase;text-decoration:none;box-shadow:3px 3px 0 #081820}#site-links{display:none;position:fixed;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:2147482999;gap:6px;font:400 12px/1 PocketInk,ui-monospace,monospace;text-transform:uppercase}body:has(#interface .pk-title:not([hidden])):not(:has(#boot:not([hidden]))) #site-links{display:flex}#site-links a{padding:7px 8px 5px;border:3px double #081820;background:#e0f8d0;color:#081820;text-decoration:none;box-shadow:2px 2px 0 #081820}#site-links a:hover,#site-links a:focus-visible{background:#88c070}`;
const bare = `html,body{height:auto;overflow:auto}#game{display:none}#about{display:block;position:static}#about .go{display:none}`;

/** The home page as the head and the structured data describe it. */
export function homePage(facts = {}) {
  const images = facts.images ?? shareImages(facts.seed),
    mon = byId[images.homeSpecies];
  const page = {
    path: '/',
    title: copy('home.title'),
    description: copy('home.description'),
    card: { file: images.card(images.homeKey).file, alt: copy('home.cardAlt', { name: speciesName(mon.id), number: mon.nnn }) },
    index: true,
  };
  const shots = facts.shots ?? [];
  page.data = [
    websiteData(),
    {
      '@type': ['VideoGame', 'WebApplication'],
      '@id': gameId,
      name: term('sloppymon'),
      url: absolute('/'),
      description: copy('meta.siteDescription'),
      image: absolute(`/${page.card.file}`),
      ...(shots.length && { screenshot: shots.map((shot) => ({ '@type': 'ImageObject', url: absolute(`/${shot.file}`), width: shot.width, height: shot.height, caption: shot.alt })) }),
      genre: [copy('meta.genreRpg'), copy('meta.genreCollecting'), copy('meta.genreAdventure'), copy('meta.genreParody')],
      gamePlatform: copy('meta.platform'),
      browserRequirements: gameCopy('page.noscript'),
      ...schema.game,
      offers: { ...schema.offer, url: absolute('/') },
    },
    pageData(page, { mainEntity: { '@id': gameId } }),
  ];
  return page;
}
/** Goes in the head of index.html: title, description and everything about being found. */
export function homeHead(facts = {}) {
  const page = homePage(facts);
  // Google Search Console knows the site is its owner's by this tag (docs/SEO.md); it stays.
  return `${WEB_OPEN}<meta name="description" content="${esc(page.description)}">
<meta name="google-site-verification" content="${esc(schema.verification.google)}">
${seoHead(page, { home: true })}
${iconLinks('./').replace(/^<link rel="icon" href="\.\/fieldmark\.svg"[^\n]*\n/, '')}
<style>${style}</style><noscript><style>${bare}</style></noscript>${WEB_CLOSE}`;
}
export const homeTitle = () => copy('home.title');
/** Goes after the stage: the About section and the link that opens it. */
export function homeAbout() {
  const item = (path, name, line) => `<li><a href="${path}">${esc(name)}</a>: ${esc(line)}</li>`;
  return `${WEB_OPEN}<aside id="about" aria-labelledby="about-heading"><div>
<p><a class="go" href="#">${esc(copy('home.back'))}</a></p>
<h2 id="about-heading">${esc(copy('home.heading'))}</h2>
<p>${esc(copy('home.lede'))}</p>
<noscript><p>${esc(copy('home.noscript'))}</p></noscript>
<h3>${esc(copy('home.whatHeading'))}</h3>
<ul>${[copy('home.what1'), copy('home.what2'), copy('home.what3'), copy('home.what4'), copy('home.what5')].map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
<h3>${esc(copy('home.pagesHeading'))}</h3>
<ul>${[
    item('/dex', copy('nav.dex'), copy('home.dexLine')),
    item('/guide', copy('nav.guide'), copy('home.guideLine')),
    item('/gyms', copy('nav.gyms'), copy('home.gymsLine')),
    item('/towns', copy('nav.towns'), copy('home.townsLine')),
    item('/moves', copy('nav.moves'), copy('home.movesLine')),
    item('/types', copy('nav.types'), copy('home.typesLine')),
    item('/about', copy('nav.about'), copy('home.aboutLine')),
  ].join('')}</ul>
<p>${esc(copy('nav.footerLine'))}</p>
</div></aside><nav id="site-links" aria-label="${esc(copy('nav.label'))}"><a href="/dex">${esc(copy('nav.dex'))}</a><a href="/guide">${esc(copy('nav.guide'))}</a><a href="#about">${esc(copy('nav.about'))}</a></nav>${WEB_CLOSE}`;
}
