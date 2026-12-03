// The public pages around the game (docs/SEO.md), written as plain HTML from the game's own
// data (src/site/facts.js). Every word comes from the catalogs: page copy from
// src/locales/site, names through the lookups, the controls from the game's own hints.
// pages(context) returns [{ path, file, title, description, card, index, html }].
import { badgeName, moveName, personName, placeName, speciesName, term, typeName } from '../locales/names/index.js';
import { copy } from '../locales/site/index.js';
import { copy as gameCopy } from '../locales/ui/index.js';
import { STAT_IDS, byId, dex, fields, gyms, league, moveById, moves, towns, typePath, types } from './facts.js';
import { iconLinks, pageData, seoHead, trailData, websiteData } from './head.js';
import { absolute, clip, esc } from './html.js';
import { PAGE_FACES, faceOfType, typeCount } from './share.js';

const HOME = '/';
const statName = {
  hp: () => copy('dex.statHp'),
  attack: () => copy('dex.statAttack'),
  defense: () => copy('dex.statDefense'),
  special: () => copy('dex.statSpecial'),
  speed: () => copy('dex.statSpeed'),
};
const kindName = { physical: () => copy('moves.physical'), special: () => copy('moves.special'), status: () => copy('moves.status') };
const typeNames = (mon) => mon.types.map(typeName).join(' / ');
const link = (path, text, attrs = '') => `<a href="${path}"${attrs}>${esc(text)}</a>`;
const list = (items, cls = '') => `<ul${cls ? ` class="${cls}"` : ''}>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const typeTags = (ids) => list(ids.map((type) => `<a class="tag" href="${typePath(type)}">${esc(typeName(type))}</a>`), 'tags');
const monLink = (id) => link(byId[id].path, speciesName(id));

export function pages({ images, assets, megabytes }) {
  const thumb = (mon, size, lazy = true) => {
    const picture = images.portrait(mon.nnn);
    return `<img src="/${picture.thumb}" alt="" width="${size}" height="${size}"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
  };
  const pick = (mon, current = false) =>
    `<a class="pick" href="${mon.path}"${current ? ' aria-current="page"' : ''}>${thumb(mon, 48)}<span>${esc(speciesName(mon.id))}</span></a>`;
  const cell = (mon, lazy) =>
    `<a class="cell" href="${mon.path}">${thumb(mon, 56, lazy)}<span><b>${esc(speciesName(mon.id))}</b><small>${esc(copy('dex.numbered', { number: mon.nnn }))}</small><small>${esc(typeNames(mon))}</small></span></a>`;
  const menu = [
    ['/dex', copy('nav.dex')],
    ['/guide', copy('nav.guide')],
    ['/gyms', copy('nav.gyms')],
    ['/towns', copy('nav.towns')],
    ['/moves', copy('nav.moves')],
    ['/types', copy('nav.types')],
    ['/about', copy('nav.about')],
  ];

  /** One whole page. `section` is the menu entry it belongs under; `trail` leads to it from the home page. */
  function page({ path, title, description, card, section, trail, body, data = [], index = true, cta = true }) {
    const full = [[copy('meta.breadcrumbHome'), HOME], ...trail];
    const about = { path, title, description, card, index };
    about.data = [websiteData(), pageData(about), ...(index ? [trailData(full)] : []), ...data];
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#081820">
${seoHead(about)}
${iconLinks()}
<link rel="stylesheet" href="/${assets.css}">
</head>
<body>
<a class="to-main" href="#main">${esc(copy('nav.toMain'))}</a>
<header class="top">
<div class="top-row"><a class="brand" href="${HOME}"><img src="/${assets.wordmark}" alt="${esc(term('sloppymon'))}" width="240" height="60"></a><a class="play" href="${HOME}">${esc(copy('nav.playFree'))}</a></div>
<nav aria-label="${esc(copy('nav.label'))}"><ul class="menu">${menu.map(([to, text]) => `<li><a href="${to}"${to === section ? ' aria-current="true"' : ''}>${esc(text)}</a></li>`).join('')}</ul></nav>
</header>
<main id="main">
<nav aria-label="${esc(copy('nav.trail'))}"><ol class="trail">${full.map(([text, to], i) => `<li>${i === full.length - 1 ? `<span aria-current="page">${esc(text)}</span>` : link(to, text)}</li>`).join('')}</ol></nav>
${body}
${cta ? `<section class="box cta"><h2>${esc(copy('nav.ctaHeading'))}</h2><p>${esc(copy('dex.playLine'))}</p><p><a class="play" href="${HOME}">${esc(copy('nav.playFree'))}</a></p></section>` : ''}
</main>
<footer class="foot"><div class="foot-in">
<a class="play" href="${HOME}">${esc(copy('nav.playFree'))}</a>
<nav aria-label="${esc(copy('nav.footerLabel'))}"><ul>${menu.map(([to, text]) => `<li>${link(to, text)}</li>`).join('')}</ul></nav>
<p>${esc(copy('nav.footerLine'))}</p>
</div></footer>
</body>
</html>
`;
    return { path, file: `${path.slice(1)}.html`, title, description, card, index, html };
  }
  const cardFor = (key, alt) => ({ file: images.card(key).file, alt });
  const pageCardAlt = (title, face) => copy('card.pageAlt', { title, name: speciesName(face) });
  const out = [];

  // ---- the Sloppydex -----------------------------------------------------------------------
  {
    const title = copy('dex.indexTitle'),
      heading = copy('dex.indexHeading');
    out.push(
      page({
        path: '/dex',
        title,
        description: copy('dex.indexDescription'),
        card: cardFor('page-dex', pageCardAlt(heading, PAGE_FACES.dex)),
        section: '/dex',
        trail: [[copy('nav.dex'), '/dex']],
        data: [
          {
            '@type': 'ItemList',
            name: heading,
            numberOfItems: dex.length,
            itemListElement: dex.map((mon) => ({ '@type': 'ListItem', position: mon.number, name: speciesName(mon.id), url: absolute(mon.path) })),
          },
        ],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('dex.indexLede'))}</p>
<h2>${esc(copy('dex.byType'))}</h2>
${typeTags(types)}
<ul class="grid">${dex.map((mon, i) => `<li>${cell(mon, i >= 12)}</li>`).join('')}</ul>`,
      }),
    );
  }
  for (const mon of dex) {
    const name = speciesName(mon.id),
      number = mon.nnn,
      picture = images.portrait(mon.nnn),
      previous = dex[(mon.number + dex.length - 2) % dex.length],
      next = dex[mon.number % dex.length];
    const where = [
      mon.special === 'partner' ? copy('dex.partner') : null,
      ...mon.habitats.map((h) => copy('dex.wild', { place: placeName(h.place), min: h.min, max: h.max, share: h.share })),
      mon.evolvesFrom ? copy('dex.evolved', { name: speciesName(mon.evolvesFrom), level: byId[mon.evolvesFrom].evolvesTo.level }) : null,
      mon.legend
        ? `${copy('dex.legend', { place: placeName(mon.legend.place), level: mon.legend.level })} ${
            mon.legend.requires === 'champion' ? copy('dex.legendAfterChampion') : copy('dex.legendAfterBadge', { badge: badgeName(mon.legend.requires) })
          }`
        : null,
      mon.special === 'gift' ? copy('dex.gift') : null,
      mon.special === 'fossil' ? copy('dex.fossil') : null,
      mon.special === 'sleeper' ? copy('dex.sleeper') : null,
    ].filter(Boolean);
    const chain =
      mon.family.length > 1
        ? `<ol class="chain">${mon.family
            .map((id, i) => {
              const member = byId[id],
                from = i ? byId[mon.family[i - 1]] : null;
              return `<li>${from ? `<span class="step">${esc(copy('dex.evolvesAt', { level: from.evolvesTo.level }))}</span>` : ''}${pick(member, id === mon.id)}</li>`;
            })
            .join('')}</ol>`
        : `<p>${esc(copy('dex.familyNone', { name }))}</p>`;
    const title = copy('dex.monTitle', { name, number }),
      description = clip(copy('dex.monDescription', { name, number, category: mon.category, types: typeNames(mon), entry: mon.entry }), 300);
    out.push(
      page({
        path: mon.path,
        title,
        description,
        card: cardFor(`mon-${mon.nnn}`, copy('dex.cardAlt', { name, number, types: typeNames(mon) })),
        section: '/dex',
        trail: [
          [copy('nav.dex'), '/dex'],
          [name, mon.path],
        ],
        data: [
          {
            '@type': 'ImageObject',
            contentUrl: absolute(`/${picture.file}`),
            url: absolute(`/${picture.file}`),
            width: 480,
            height: 480,
            name,
            caption: copy('dex.portraitAlt', { name, category: mon.category }),
            representativeOfPage: true,
          },
        ],
        cta: false,
        body: `<h1>${esc(name)}</h1>
<div class="mon">
<div>
<figure class="portrait"><img src="/${picture.file}" alt="${esc(copy('dex.portraitAlt', { name, category: mon.category }))}" width="480" height="480" fetchpriority="high"></figure>
</div>
<div>
<p class="lede">${esc(copy('dex.monLede', { number, category: mon.category }))}</p>
<dl class="facts">
<dt>${esc(copy('dex.typeLabel'))}</dt><dd>${typeTags(mon.types)}</dd>
<dt>${esc(copy('dex.heightLabel'))}</dt><dd>${esc(copy('dex.metres', { value: mon.height }))}</dd>
<dt>${esc(copy('dex.weightLabel'))}</dt><dd>${esc(copy('dex.kilograms', { value: mon.kg }))}</dd>
</dl>
<section class="box"><h2>${esc(copy('dex.entryHeading'))}</h2><blockquote><p>${esc(mon.entry)}</p></blockquote></section>
<section class="box"><h2>${esc(copy('dex.statsHeading'))}</h2>
<table class="stat"><caption>${esc(copy('dex.statsCaption', { name }))}</caption><tbody>
${mon.base.map((value, i) => `<tr><th scope="row">${esc(statName[STAT_IDS[i]]())}</th><td class="num">${value}</td><td><span class="bar" style="--v:${Math.min(100, Math.round((value / 160) * 100))}%"></span></td></tr>`).join('\n')}
<tr><th scope="row">${esc(copy('dex.totalLabel'))}</th><td class="num">${mon.total}</td><td></td></tr>
</tbody></table></section>
</div>
<section class="box wide-row"><h2>${esc(copy('dex.whereHeading', { name }))}</h2>${list(where.map(esc))}</section>
<section class="box wide-row"><h2>${esc(copy('dex.movesHeading'))}</h2>
<div class="scroll"><table class="wide"><caption>${esc(copy('dex.movesCaption', { name }))}</caption>
<thead><tr><th scope="col">${esc(copy('dex.levelColumn'))}</th><th scope="col">${esc(copy('dex.moveColumn'))}</th><th scope="col">${esc(copy('dex.typeColumn'))}</th><th scope="col" class="num">${esc(copy('dex.powerColumn'))}</th><th scope="col" class="num">${esc(copy('dex.accuracyColumn'))}</th><th scope="col" class="num">${esc(copy('dex.ppColumn'))}</th></tr></thead>
<tbody>
${mon.moves
  .map(({ id, level }) => {
    const move = moveById[id];
    return `<tr><td>${level > 1 ? level : esc(copy('dex.levelStart'))}</td><th scope="row">${link(`/moves#${move.anchor}`, moveName(id))}</th><td>${link(typePath(move.type), typeName(move.type))}</td><td class="num">${move.power > 1 ? move.power : esc(copy('dex.noPower'))}</td><td class="num">${esc(copy('dex.percent', { value: move.accuracy }))}</td><td class="num">${move.maxPp}</td></tr>`;
  })
  .join('\n')}
</tbody></table></div></section>
<section class="box wide-row"><h2>${esc(copy('dex.familyHeading'))}</h2>${chain}</section>
<section class="box cta wide-row"><h2>${esc(copy('dex.playWith', { name }))}</h2><p>${esc(copy('dex.playLine'))}</p><p><a class="play" href="${HOME}">${esc(copy('nav.playFree'))}</a></p></section>
<nav class="wide-row" aria-label="${esc(copy('dex.neighbours'))}"><ul class="sides"><li><a class="pick" href="${previous.path}" rel="prev">${thumb(previous, 48)}<span>${esc(copy('dex.previous', { name: speciesName(previous.id) }))}</span></a></li><li><a class="pick" href="${next.path}" rel="next">${thumb(next, 48)}<span>${esc(copy('dex.next', { name: speciesName(next.id) }))}</span></a></li></ul></nav>
</div>`,
      }),
    );
  }

  // ---- types ---------------------------------------------------------------------------------
  {
    const heading = copy('types.indexHeading');
    out.push(
      page({
        path: '/types',
        title: copy('types.indexTitle'),
        description: copy('types.indexDescription'),
        card: cardFor('page-types', pageCardAlt(heading, PAGE_FACES.types)),
        section: '/types',
        trail: [[copy('nav.types'), '/types']],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('types.indexLede'))}</p>
<ul class="grid">${types
          .map((type) => {
            const face = faceOfType(type);
            return `<li><a class="cell" href="${typePath(type)}">${thumb(face, 56, false)}<span><b>${esc(typeName(type))}</b><small>${esc(copy('types.count', { count: typeCount(type) }))}</small></span></a></li>`;
          })
          .join('')}</ul>`,
      }),
    );
  }
  for (const type of types) {
    const shown = typeName(type),
      members = dex.filter((mon) => mon.types.includes(type)).sort((a, b) => b.total - a.total || a.number - b.number),
      count = members.length,
      ofType = moves.filter((move) => move.type === type),
      heading = copy('types.heading', { type: shown }),
      face = faceOfType(type);
    out.push(
      page({
        path: typePath(type),
        title: copy('types.title', { type: shown, count }),
        description: copy('types.description', { type: shown, count }),
        card: cardFor(`type-${type}`, pageCardAlt(heading, face.id)),
        section: '/types',
        trail: [
          [copy('nav.types'), '/types'],
          [shown, typePath(type)],
        ],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('types.lede', { type: shown, count }))}</p>
<section class="box"><div class="scroll"><table><caption>${esc(copy('types.tableCaption', { type: shown }))}</caption>
<thead><tr><th scope="col">${esc(copy('types.numberColumn'))}</th><th scope="col">${esc(copy('types.nameColumn'))}</th><th scope="col">${esc(copy('types.typesColumn'))}</th><th scope="col" class="num">${esc(copy('types.totalColumn'))}</th></tr></thead>
<tbody>
${members.map((mon) => `<tr><td>${mon.nnn}</td><th scope="row">${monLink(mon.id)}</th><td>${esc(typeNames(mon))}</td><td class="num">${mon.total}</td></tr>`).join('\n')}
</tbody></table></div></section>
${ofType.length ? `<section class="box"><h2>${esc(copy('types.movesHeading', { type: shown }))}</h2>${list(ofType.map((move) => link(`/moves#${move.anchor}`, moveName(move.id))), 'tags')}</section>` : ''}
<h2>${esc(copy('types.others'))}</h2>
${typeTags(types.filter((other) => other !== type))}`,
      }),
    );
  }

  // ---- moves ---------------------------------------------------------------------------------
  {
    const heading = copy('moves.heading'),
      count = moves.length;
    out.push(
      page({
        path: '/moves',
        title: copy('moves.title', { count }),
        description: copy('moves.description'),
        card: cardFor('page-moves', pageCardAlt(heading, PAGE_FACES.moves)),
        section: '/moves',
        trail: [[copy('nav.moves'), '/moves']],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('moves.lede', { count }))}</p>
<section class="box"><table class="stack"><caption>${esc(copy('moves.caption'))}</caption>
<thead><tr><th scope="col">${esc(copy('dex.moveColumn'))}</th><th scope="col">${esc(copy('dex.typeColumn'))}</th><th scope="col">${esc(copy('moves.kindColumn'))}</th><th scope="col" class="num">${esc(copy('dex.powerColumn'))}</th><th scope="col" class="num">${esc(copy('dex.accuracyColumn'))}</th><th scope="col" class="num">${esc(copy('dex.ppColumn'))}</th><th scope="col">${esc(copy('moves.learnersColumn'))}</th></tr></thead>
<tbody>
${moves
  .map(
    (move) =>
      `<tr id="${move.anchor}"><th scope="row">${esc(moveName(move.id))}</th><td>${link(typePath(move.type), typeName(move.type))}</td><td>${esc(kindName[move.category]())}</td><td class="num" data-label="${esc(copy('dex.powerColumn'))}">${move.power > 1 ? move.power : esc(copy('dex.noPower'))}</td><td class="num" data-label="${esc(copy('dex.accuracyColumn'))}">${esc(copy('dex.percent', { value: move.accuracy }))}</td><td class="num" data-label="${esc(copy('dex.ppColumn'))}">${move.maxPp}</td><td class="said">${move.learners.map(monLink).join(', ')}</td></tr>`,
  )
  .join('\n')}
</tbody></table></section>`,
      }),
    );
  }

  // ---- how to play ---------------------------------------------------------------------------
  {
    const heading = copy('guide.heading');
    const controls = [
      [gameCopy('controlHints.keysMove'), gameCopy('controlHints.keysMoveHow'), gameCopy('controlHints.touchMoveHow')],
      [gameCopy('controlHints.keysRunLabel'), gameCopy('controlHints.keysRunHow'), gameCopy('controlHints.touchRunHow')],
      [gameCopy('controlHints.keysInteractLabel'), gameCopy('controlHints.keysInteractHow'), gameCopy('controlHints.touchInteractHow')],
      [gameCopy('controlHints.keysCamera'), gameCopy('controlHints.keysCameraHow'), gameCopy('controlHints.touchLookHow')],
      [gameCopy('controlHints.keysConfirm'), gameCopy('controlHints.keysConfirmHow'), gameCopy('controlHints.touchChooseHow')],
      [gameCopy('controlHints.keysBack'), gameCopy('controlHints.keysBackHow'), gameCopy('controlHints.touchBackHow')],
      [gameCopy('controlHints.keysMenu'), gameCopy('controlHints.keysMenuHow'), gameCopy('controlHints.touchMenuHow')],
    ];
    out.push(
      page({
        path: '/guide',
        title: copy('guide.title'),
        description: copy('guide.description'),
        card: cardFor('page-guide', pageCardAlt(heading, PAGE_FACES.guide)),
        section: '/guide',
        trail: [[copy('nav.guide'), '/guide']],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('guide.lede'))}</p>
<div class="two">
<section class="box"><h2>${esc(copy('guide.startHeading'))}</h2><ol>${[copy('guide.start1', { megabytes: megabytes.toFixed(1) }), copy('guide.start2', { newGame: gameCopy('title.newGame'), continue: gameCopy('title.continue') }), copy('guide.start3'), copy('guide.start4')].map((step) => `<li>${esc(step)}</li>`).join('')}</ol></section>
<section class="box"><h2>${esc(copy('guide.firstHeading'))}</h2><ol>${[copy('guide.first1'), copy('guide.first2'), copy('guide.first3')].map((step) => `<li>${esc(step)}</li>`).join('')}</ol></section>
</div>
<section class="box"><h2>${esc(copy('guide.controlsHeading'))}</h2>
<div class="scroll"><table><caption>${esc(copy('guide.controlsCaption'))}</caption>
<thead><tr><th scope="col">${esc(copy('guide.actionColumn'))}</th><th scope="col">${esc(copy('guide.computerColumn'))}</th><th scope="col">${esc(copy('guide.phoneColumn'))}</th></tr></thead>
<tbody>
${controls.map(([what, keys, touch]) => `<tr><th scope="row">${esc(what)}</th><td>${esc(keys)}</td><td>${esc(touch)}</td></tr>`).join('\n')}
</tbody></table></div>
<p>${esc(copy('guide.gamepad'))}</p></section>
<div class="shots">${assets.shots.map((shot) => `<figure><img src="/${shot.file}" alt="${esc(shot.alt)}" width="${shot.width}" height="${shot.height}" loading="lazy" decoding="async"><figcaption>${esc(shot.alt)}</figcaption></figure>`).join('')}</div>
<section class="box"><h2>${esc(copy('guide.tipsHeading'))}</h2>${list([copy('guide.tip1'), copy('guide.tip2'), copy('guide.tip3'), copy('guide.tip4'), copy('guide.tip5')].map(esc))}</section>
<section class="box"><h2>${esc(copy('guide.nextHeading'))}</h2>${list([
          `${link('/dex', copy('nav.dex'))}: ${esc(copy('home.dexLine'))}`,
          `${link('/gyms', copy('nav.gyms'))}: ${esc(copy('home.gymsLine'))}`,
          `${link('/towns', copy('nav.towns'))}: ${esc(copy('home.townsLine'))}`,
          `${link('/moves', copy('nav.moves'))}: ${esc(copy('home.movesLine'))}`,
        ])}</section>`,
      }),
    );
  }

  // ---- gyms and the league -------------------------------------------------------------------
  {
    const heading = copy('gyms.heading');
    const team = (who, members) =>
      `<table><caption>${esc(copy('gyms.teamCaption', { leader: who }))}</caption><thead><tr><th scope="col">${esc(term('sloppymon'))}</th><th scope="col">${esc(copy('dex.typeColumn'))}</th><th scope="col" class="num">${esc(copy('gyms.levelColumn'))}</th></tr></thead><tbody>${members
        .map(({ species, level }) => `<tr><th scope="row">${monLink(species)}</th><td>${esc(typeNames(byId[species]))}</td><td class="num">${level}</td></tr>`)
        .join('')}</tbody></table>`;
    out.push(
      page({
        path: '/gyms',
        title: copy('gyms.title'),
        description: copy('gyms.description'),
        card: cardFor('page-gyms', pageCardAlt(heading, PAGE_FACES.gyms)),
        section: '/gyms',
        trail: [[copy('nav.gyms'), '/gyms']],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('gyms.lede'))}</p>
<div class="two">
${gyms
  .map((gym) => {
    const leader = personName(gym.leader);
    return `<section class="box" id="${gym.anchor}"><h2>${esc(copy('gyms.gymHeading', { number: gym.number, leader, place: placeName(gym.place) }))}</h2>
<ul class="tags"><li><a class="tag" href="${typePath(gym.type)}">${esc(copy('gyms.typeLine', { type: typeName(gym.type) }))}</a></li><li><span class="tag">${esc(copy('gyms.badgeLine', { badge: badgeName(gym.badge) }))}</span></li></ul>
${team(leader, gym.team)}
<p><b>${esc(copy('gyms.tipLabel'))}:</b> ${esc(gym.hint)}</p></section>`;
  })
  .join('\n')}
</div>
<h2 id="league">${esc(copy('gyms.leagueHeading'))}</h2>
<p class="lede">${esc(copy('gyms.leagueLede'))}</p>
<div class="two">
${league
  .map((member) => {
    const who = personName(member.name);
    return `<section class="box" id="${member.anchor}"><h2>${esc(who)}</h2>${team(who, member.team)}</section>`;
  })
  .join('\n')}
</div>`,
      }),
    );
  }

  // ---- towns and fields ----------------------------------------------------------------------
  {
    const heading = copy('towns.heading');
    out.push(
      page({
        path: '/towns',
        title: copy('towns.title'),
        description: copy('towns.description'),
        card: cardFor('page-towns', pageCardAlt(heading, PAGE_FACES.towns)),
        section: '/towns',
        trail: [[copy('nav.towns'), '/towns']],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('towns.lede'))}</p>
<div class="two">
${towns
  .map(
    (town) => `<section class="box" id="${town.anchor}"><h2>${esc(placeName(town.name))}</h2>
<p><b>${esc(town.subtitle)}</b></p><p>${esc(town.lore)}</p>
${town.gym ? `<p>${link(`/gyms#${town.gym.anchor}`, copy('towns.gymLine', { leader: personName(town.gym.leader), type: typeName(town.gym.type) }))}</p>` : ''}</section>`,
  )
  .join('\n')}
</div>
<h2 id="fields">${esc(copy('towns.fieldsHeading'))}</h2>
<p class="lede">${esc(copy('towns.fieldsLede'))}</p>
${fields
  .map(
    (field) => `<section class="box" id="${field.anchor}"><h3>${esc(placeName(field.place))}</h3>
<p class="said">${esc(copy('towns.levels', { min: field.min, max: field.max }))}</p>
<ul class="chain">${field.pool.map((species) => `<li>${pick(byId[species])}</li>`).join('')}</ul></section>`,
  )
  .join('\n')}`,
      }),
    );
  }

  // ---- about ---------------------------------------------------------------------------------
  {
    const heading = copy('about.heading');
    out.push(
      page({
        path: '/about',
        title: copy('about.title'),
        description: copy('about.description'),
        card: cardFor('page-about', pageCardAlt(heading, PAGE_FACES.about)),
        section: '/about',
        trail: [[copy('nav.about'), '/about']],
        body: `<h1>${esc(heading)}</h1>
<p class="lede">${esc(copy('about.lede'))}</p>
<div class="two">
<section class="box"><h2>${esc(copy('about.whatHeading'))}</h2>${list([copy('about.what1'), copy('about.what2'), copy('about.what3')].map(esc))}</section>
<section class="box"><h2>${esc(copy('about.isNotHeading'))}</h2>${list([copy('about.isNot1'), copy('about.isNot2'), copy('about.isNot3')].map(esc))}</section>
<section class="box"><h2>${esc(copy('about.offlineHeading'))}</h2><p>${esc(copy('about.offlineLine'))}</p><p><a href="/SloppyMon" download="SloppyMon.html" rel="nofollow">${esc(copy('about.offlineLink'))}</a></p></section>
<section class="box"><h2>${esc(copy('about.creditsHeading'))}</h2><p>${esc(copy('about.creditsLine'))}</p><p><a href="/NOTICE.txt">${esc(copy('about.noticesLink'))}</a></p></section>
</div>`,
      }),
    );
  }

  // ---- a page that is not there --------------------------------------------------------------
  out.push(
    page({
      path: '/404',
      title: copy('meta.titled', { title: copy('notFound.title') }),
      description: copy('notFound.description'),
      card: cardFor(images.homeKey, copy('home.cardAlt', { name: speciesName(images.homeSpecies), number: byId[images.homeSpecies].nnn })),
      section: null,
      trail: [[copy('notFound.title'), '/404']],
      index: false,
      body: `<h1>${esc(copy('notFound.heading'))}</h1>
<p class="lede">${esc(copy('notFound.lede'))}</p>
<p>${link('/dex', copy('notFound.dexLink'))}</p>`,
    }),
  );
  return out;
}
