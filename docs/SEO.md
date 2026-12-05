# Being found and shared

What sloppymon.com says to search engines, chat apps and visitors without JavaScript, how the
share images are made, and how visits are counted. Decisions first; sources at the end.

## Decisions

1. **The game is one page; the site around it is 174.** A crawler that does not run a 4 MB
   WebGL program sees nothing of a canvas, so the build writes real pages from the game's own
   data: a Sloppydex with a page for each of the 151 (`/dex/001` … `/dex/151`), the 15 types,
   the moves, the Gyms and the League, the towns and fields, how to play, About. They are plain
   HTML and one small style sheet in the four shades of the handheld, they need no script, and
   each one offers the game. These are the pages people land on and share. [G-js] [G-helpful]
2. **Every page has one of everything.** One title that says what the page is, one description,
   one canonical address (no `.html`, no trailing slash), one share image with its size and alt
   text, one trail of breadcrumbs, one block of structured data. `tests/site.test.js` builds the
   site and fails on a duplicate, a missing one or a dead link. [G-title] [G-snippet] [G-canon]
3. **Structured data says only what is so.** The home page is a `VideoGame` that is also a
   `WebApplication` (Google reads a video game as a software app only when it is typed as one
   too), free (`price` 0), in a browser, with three screenshots. No ratings and no reviews: there
   are none, and inventing them is against the rules. Every other page is a `WebPage` with a
   `BreadcrumbList`; the Sloppydex index is an `ItemList`. [G-app] [G-crumb] [G-sd]
4. **The home page keeps booting the game, and says what it is underneath.** Its head has the
   title, description, canonical address, share card and structured data. After the stage there
   is an About section (what the game is, what you do, links to every part of the site). The
   game covers it; it opens at `/#about`, from three small links in the corner of the title
   screen (Sloppydex, How to play, About), and it is the whole page when there is no JavaScript.
   Nothing is positioned off screen or coloured to be unreadable; content that a link reveals is
   within Google's rules, text hidden only for robots is not. The loading screen's markup, style
   and timing are untouched. [G-spam]
5. **Share images are drawn from the game's 3D models and named by what they show.** A card is
   1200 by 630, JPEG, about 75 KB. Its file name holds a fingerprint of the model, the words
   and the card design, so the address changes exactly when the picture does, and a chat app
   that kept the old address keeps showing a picture that still exists nowhere else. See below.
6. **Analytics is Vercel's own script and nothing else.** No cookie, no account, no consent
   banner needed for it. See below.

## The pages

| Address | What | Count |
| --- | --- | --- |
| `/` | the game, with its head and the About section | 1 |
| `/dex` | the Sloppydex: all 151 with their pictures | 1 |
| `/dex/NNN` | one SloppyMon: picture, entry, types, base stats, moves by level, where it lives, its evolutions, its neighbours | 151 |
| `/types`, `/types/<type>` | the types, and who has each, strongest first | 1 + 15 |
| `/moves` | every move somebody learns, with type, power, accuracy, PP and who learns it | 1 |
| `/gyms` | the eight Gym Leaders and the League: teams, levels, Badges, a tip each | 1 |
| `/towns` | the eleven towns and the eleven fields with their wild SloppyMon | 1 |
| `/guide` | how to play: start, first ten minutes, controls (the game's own hints), tips | 1 |
| `/about` | what it is and is not, the one-file download, the notices | 1 |
| `/404` | the page for an address that is not there (not indexed, not in the sitemap) | 1 |

- Source: `src/site/` (`facts.js` reads the rules, the register and the map; `pages.js` writes
  the HTML; `head.js` the head; `home.js` the home page's part; `site.css` the look) and
  `tools/site.js`, which `tools/build.js` calls. No browser and no network at build time.
- Words: `src/locales/site/copy.en.json` (a seventh catalog area, not in the game's bundle).
  Names come through the lookups, so a rename in the names catalog renames the pages; an address
  is made of the Sloppydex number or a type id and never moves.
- Links: every page has the menu, a trail, a way to the game, and a footer. A SloppyMon links
  to its types, its moves (`/moves#mNNN`), its family and its two neighbours; types, Gyms,
  towns and moves link back. Every page is reachable from the home page by links alone.
- `sitemap.xml` lists the 174 indexable pages with their pictures, without dates (the build
  does not know when a page last changed, and Google ignores dates it cannot trust).
  `robots.txt` allows everything and names the sitemap. `site.webmanifest` and the icons
  (SVG, 96, 180, 192, 512 and a maskable 512) make the game installable. The icon is the
  Sloppy Ball (docs/SLOPPY-BALL.md): `bun tools/fieldmark.js` writes the SVG from the look of
  the ball, and `bun run og` draws the PNGs from the SVG. [G-sitemap] [G-img-sitemap]
- An ID of the rules (the English of 1998) is never shown: the test looks for one on every page.

## Share images

- **What:** 197 cards in `public/og/`: one for each of the 151, one for each of the 22 other
  pages, and 24 for the home page. Plus a portrait and a thumbnail of each model for the pages
  (`public/img/mon/`, WebP) and the icons. 16.0 MB in all, committed.
- **Design:** the handheld's dark body; on the left its screen with the SloppyMon as the game
  builds it, lit as in the specimen viewer; on the right the wordmark of the title screen over a
  card in the menu's tile border: number, name, types, category, the five base stats as bars,
  two lines of the entry, the address. A page card carries the page's title and line, and a
  small plate naming the SloppyMon that stands on it. Lettering is the menu face, set glyph by
  glyph (the face gives every letter the same width, which leaves holes at this size).
- **Sizes:** 1200 by 630 is the size Facebook asks for, is 1.91:1, and is cropped little by
  X (2:1), Discord, Slack, iMessage, WhatsApp and Reddit, which all read `og:image` or the
  `summary_large_image` card. WhatsApp wants the file under 600 KB; the largest card is 83 KB.
  JPEG because not every reader takes WebP. Width, height, type and alt text are stated in the
  head, so the first share shows the picture without waiting for it to be measured. No second
  size: nothing that reads these tags asks for one. [OG] [FB] [WA] [X] [Apple]
- **The home page's random SloppyMon:** chat apps and crawlers keep the picture they fetched
  for days, so a draw on every visit would show whoever came first and is not possible on a
  static site anyway. The build picks one of 24 (`HOME_ROTATION` in `src/site/share.js`: the
  ones people know) by the bytes of `app.js`: every change to the game puts another one on the
  home page, and its address is new, so previews refresh. Not all 151: each home card is a file
  of its own, and the 24 cost 1.8 MB.
- **Made by:** `bun run og` (`tools/og.js`). Bun opens a headless view of the system's WebKit
  (`Bun.WebView`; no browser to install, WebGL on the GPU), `tools/og-page.js` renders each
  model, draws the card on a canvas and hands it back; `Bun.Image` writes the JPEG or WebP.
  About ten seconds for everything; only what is stale is drawn. Vercel's build machine needs
  no browser: the pictures are in the repository.
- **Never stale:** `tools/og-fingerprint.js` builds every model without a browser and hashes
  its meshes, joints and materials in the pose of the card; the card's words (names from the
  catalogs); and the design (the drawing code, the wordmark, the menu face, the specimen light,
  the encoding). `src/site/share-images.json` records the fingerprint each stored picture was
  made from. `tests/share-images.test.js` fails while one differs, so a changed model cannot
  pass `bun run check`. `bun run deploy` runs `bun tools/og.js` first; commit what it drew.
- **Not in the fingerprint:** the game's daylight and tone curve (`src/render/`), which change
  for many other reasons. After a change there that shows on a card: `bun tools/og.js --all`.
- **Cost of a change:** one model is two or three cards and two portraits (about 0.2 MB of
  history). A change to the card design or to the shared kit of the models redraws everything
  (16 MB of history each time). Do it seldom.
- To look at a few: `bun tools/og.js --only mon-025,home-025 --out /tmp/cards`.

## Analytics

- Every page carries Vercel Web Analytics the way Vercel documents it for plain HTML: the
  `window.va` queue, then the script (`src/site/analytics.js`). The script is asked for only on
  `sloppymon.com`, `www.sloppymon.com` and `*.vercel.app`, because only Vercel serves it; on the
  Wi-Fi address and on localhost nothing is requested. The single file (`SloppyMon.html`) has
  none of it: `tools/standalone.js` cuts out everything between `<!--web-->` marks. [V-quick]
- Two custom events on the home page, sent to Vercel either way and collected only on a plan that has
  custom events (Pro and Enterprise, not Hobby): `Game loaded` with `wait` (under 5 s, 5 to 10 s, 10 to 20 s, over 20 s) and
  `Game started` with `save` (`new` or `continue`). They read the loading screen's stage and
  the title menu's row from outside; the game does not know about them. No cookie, no storage,
  no identifier. [V-events] [V-price]
- **To switch on:** Vercel dashboard, team Paraworks, project `sloppymon`, Analytics, Enable.
  Do it before the deploy: the routes under `/_vercel/insights/` exist only in deployments made
  after it. Then deploy.
- **To verify:** open https://sloppymon.com/ with the Network tab open: `script.js` from
  `/_vercel/insights/` answers 200 and a `view` request follows; open `/dex/025` and see another.
  Before it is enabled the script answers 404 (one line in the console, nothing else breaks).
  Visitors appear in the dashboard within a minute.
- The dashboard also shows a script path of the project's own that ad blockers do not know.
  To use it, put it in `ANALYTICS_SCRIPT` in `src/site/analytics.js`.

## Headers (`vercel.json`)

| Change | Why |
| --- | --- |
| `cleanUrls: true` | `/dex/025`, not `/dex/025.html`; the `.html` form redirects, so there is one address a page |
| `Cache-Control: public, max-age=31536000, immutable` for `/og/`, `/img/`, `/assets/` | every file there has its content in its name; crawlers and browsers may keep them for good |
| `Cache-Control: public, max-age=86400` for `/icons/` | fixed names, a day |
| `no-cache` kept for everything else | pages, `app.js` and `app.css` have fixed names and are revalidated; that costs a `304`, not a download |
| `Referrer-Policy: same-origin` (was `no-referrer`) | requests to the site itself, the analytics endpoint among them, say which page they come from; other sites are still told nothing. The analytics script does not strictly need it (it reads the address itself); what the endpoint does with the header could not be tested before the feature is on |
| `X-Robots-Tag: noindex` for `/SloppyMon`, `/event-plates.json`, `/NOTICE.txt` | the one-file edition is a copy of the home page; the others are not pages |

## Speed

The pages around the game are light: a Sloppydex page is 10 KB of HTML (3 KB compressed), one
11 KB style sheet with the menu face inside it, and one 7 KB picture; Lighthouse gives them 100 for performance.
The stand-in for the menu face is widened to the face's own advance (`size-adjust`), so a
heading wraps the same before and after the face arrives and nothing moves (CLS 0). [W-cls]

The home page is a game: 4.3 MB of script (2.1 MB compressed) that builds a world before the
title screen. Lighthouse scores it 25 for performance and will keep doing so; the loading
screen is the first paint and is in the page itself. Nothing was changed there. Search
visitors land on the light pages. [W-vitals]

## What the no-old-word rule costs

The name of the franchise, of its creatures and of every character is what people type into a
search box, and none of it may appear here. So these pages cannot rank for those words, and a
page about a creature ranks for its joke name, which nobody searches for yet. What the site
uses instead: what the game is in plain words (free, 3D, browser, monster-catching, parody,
catch all 151, eight Gyms, 1998), the type names, which are ordinary English, and the joke
names themselves, which are what gets shared. The real lever is the share card: a picture of a
creature everyone recognises, with a name that is wrong.

## Checks

```
bun test tests/site.test.js tests/share-images.test.js   # the site and the pictures
bun run og:check                                         # what is stale, without drawing
bun tools/build.js && bun tools/serve.js --port 4391     # the site on localhost, clean addresses
```

Google Search Console: the property `https://sloppymon.com/` (account abkrivonos@gmail.com) is
verified by the `google-site-verification` tag in the head of the home page (the token is in
`src/site/schema.json`; removing it loses the verification). The sitemap is submitted there.
Not done from the repository: testing a card in each chat app after a deploy.

## Sources

Read while this was built (2026-12), unless marked.

- [G-js] Google Search Central, JavaScript SEO basics: pre-rendering "is still a great idea …
  not all bots can run JavaScript". https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- [G-helpful] Creating helpful, reliable, people-first content. https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- [G-title] Title links: no length limit, truncated to the device. https://developers.google.com/search/docs/appearance/title-link
- [G-snippet] Snippets and meta descriptions: no length limit, unique per page. https://developers.google.com/search/docs/appearance/snippet
- [G-canon] Canonical addresses. https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- [G-app] Software app structured data: "co-type the VideoGame type with another type". https://developers.google.com/search/docs/appearance/structured-data/software-app
- [G-crumb] Breadcrumb structured data. https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
- [G-sd] Structured data general guidelines. https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- [G-spam] Spam policies, hidden text and links. https://developers.google.com/search/docs/essentials/spam-policies
- [G-sitemap] Build a sitemap: `lastmod` is used only when verifiably accurate. https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- [G-img-sitemap] Image sitemaps. https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps
- Robots meta tag, `max-image-preview`. https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- Favicon in Search: larger than 48 by 48. https://developers.google.com/search/docs/appearance/favicon-in-search
- [OG] The Open Graph protocol. https://ogp.me/
- [FB] Facebook, images in link shares: at least 1200 by 630, under 8 MB. https://developers.facebook.com/docs/sharing/webmasters/images/
- [WA] WhatsApp link previews: image under 600 KB. https://developers.facebook.com/docs/whatsapp/link-previews/
- [Apple] TN3156, rich previews for Messages: no JavaScript is run; the tags must be in the page. https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages
- [X] Summary card with large image: 2:1, under 5 MB, alt text up to 420 characters (not re-read; the page needs a script to show). https://developer.x.com/en/docs/x-for-websites/cards/overview/summary-card-with-large-image
- Slack, unfurling links (not re-read; reads Open Graph and X card tags). https://docs.slack.dev/messaging/unfurling-links-in-messages
- Discord and Reddit publish no size rules; both read `og:image`.
- [W-vitals] Web Vitals. https://web.dev/articles/vitals
- [W-cls] Cumulative Layout Shift; `size-adjust`. https://web.dev/articles/cls, https://web.dev/articles/css-size-adjust
- [V-quick] Vercel Web Analytics quickstart, the HTML way. https://vercel.com/docs/analytics/quickstart
- [V-events] Custom events. https://vercel.com/docs/analytics/custom-events
- [V-price] Limits and pricing: custom events on Pro and Enterprise. https://vercel.com/docs/analytics/limits-and-pricing
- Schema validity was checked with https://validator.schema.org/ (0 errors, 0 warnings on four pages).
- `~/dev/board` (another project of the same owner): cards made at build by a script, kept in
  `public/og/`, a manifest of input hashes so only changed cards are redrawn, cards for removed
  pages pruned, a preview command; one `renderHead` for title, description, canonical, Open
  Graph, X card and JSON-LD; a sitemap of indexable pages only, without invented dates; tests
  that every page has unique metadata. All of that is reused here. Its cards are text set with
  satori and resvg; these need WebGL, hence the browser view.
