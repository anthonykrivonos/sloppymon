import { esc, clamp, visitedSet } from './marks.js';
import { displayName, itemName, placeName, term } from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
import { btn, icon } from './handheld.js';
import { ahead, recommended } from '../story/stages.js';
// Sample the actual walkable world's coastline, including the gaps for rivers and lakes.
export function survey(shore, mapXY, bounds) {
  const step = 1.5,
    margin = 14,
    strips = [],
    at = (x, z) => mapXY(x, z).map((v) => v.toFixed(1));
  for (let z = bounds.minZ - margin; z < bounds.maxZ + margin; z += step) {
    let from = null;
    for (let x = bounds.minX - margin; x <= bounds.maxX + margin + step; x += step) {
      const land = x <= bounds.maxX + margin && shore(x + step / 2, z + step / 2) > 0;
      if (land && from === null) from = x;
      else if (!land && from !== null) {
        const [x0, y0] = at(from, z),
          [x1, y1] = at(x, z + step);
        if (x1 !== x0 && y1 !== y0) strips.push(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`);
        from = null;
      }
    }
  }
  return strips.join('');
}
const fallback =
  'M47 21H576L565 159 535 226 504 240 461 235 407 246 363 268 328 286 291 291 247 276 213 285 171 276 135 286 90 275 55 266Z M184 369Q197 347 225 352T247 381Q231 404 204 395T184 369Z';
const labels = {
  // Under its square: over it, on the small map, it ran into Pewter's name.
  indigo: [0, 19, 'middle'],
  pewter: [0, -12, 'middle'],
  cerulean: [-7, 17, 'end'],
  lavender: [0, -13, 'middle'],
  saffron: [0, 19, 'middle'],
  celadon: [-3, -12, 'middle'],
  vermilion: [0, 19, 'middle'],
  fuchsia: [0, 19, 'middle'],
  pallet: [-10, 4, 'end'],
  viridian: [-10, -4, 'end'],
  cinnabar: [5, 18, 'start'],
};
/** Why a town is ahead of the story, in a line for the Town Map (src/story/stages.js). */
function aheadLine(townId) {
  const r = recommended(townId);
  return r.dex
    ? copy('atlas.aheadDex')
    : r.champion
      ? copy('atlas.aheadChampion')
      : copy('atlas.aheadBadges', { count: r.badges });
}
export function createAtlasArt(atlas = {}) {
  const towns = atlas.towns || [],
    b = atlas.bounds || { minX: 0, maxX: 1, minZ: 0, maxZ: 1 },
    xy = (x, z) => [
      34 + 550 * clamp((x - b.minX) / Math.max(1, b.maxX - b.minX), 0, 1),
      21 + 397 * clamp((z - b.minZ) / Math.max(1, b.maxZ - b.minZ), 0, 1),
    ],
    coord = (x, z) =>
      xy(x, z)
        .map((v) => v.toFixed(1))
        .join(' '),
    land = typeof atlas.shore === 'function' ? survey(atlas.shore, xy, b) : fallback;
  const paths = (atlas.routes || [])
    .map((r) => {
      const pts = r.points
        .map((p) =>
          xy(...p)
            .map((n) => n.toFixed(1))
            .join(','),
        )
        .join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${r.water ? '#386d9c' : '#607b59'}" stroke-width="5.9" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${r.water ? '#aad6ed' : '#ffe184'}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" ${r.water ? 'stroke-dasharray="3 4"' : ''}/>`;
    })
    .join('');
  const fixed = `<defs><path id="fu-at-land" d="${land}"/><clipPath id="pk-outline"><use href="#fu-at-land"/></clipPath><pattern id="pk-sea" width="28" height="20" patternUnits="userSpaceOnUse"><path d="M4 11q3 1.6 6 0t6 0" fill="none" stroke="#70adcb" stroke-width="1"/></pattern><pattern id="pk-land-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0v28" fill="none" stroke="#75a983" stroke-width=".7"/></pattern><path id="pk-map-mountain" d="m0 0 8-12 8 12Z" fill="#9cbba1" stroke="#62866c" stroke-width="1.25"/><path id="pk-map-wood" d="m0 0 4-7 4 7h-3v3H3V0Z" fill="#579571"/></defs><rect width="620" height="454" fill="#a0d1e1"/><rect width="620" height="454" fill="url(#pk-sea)"/><use href="#fu-at-land" stroke="#d8eee5" stroke-width="9" fill="none"/><use href="#fu-at-land" fill="#c0dba8" stroke="#86b198" stroke-width="2"/><g clip-path="url(#pk-outline)"><rect width="620" height="454" fill="url(#pk-land-grid)"/>${[
    [83, 71, 5],
    [259, 66, 9],
    [445, 60, 4],
    [504, 101, 6],
    [211, 377, 2],
  ]
    .map(([x, y, n]) =>
      Array.from(
        { length: n },
        (_, i) =>
          `<use href="#pk-map-mountain" x="${x + (i % 4) * 12}" y="${y + Math.floor(i / 4) * 8 + (i % 3) * 2}"/>`,
      ).join(''),
    )
    .join('')}${[
    [170, 128, 12],
    [243, 179, 8],
    [332, 228, 12],
    [509, 188, 5],
    [91, 208, 7],
  ]
    .map(([x, y, n]) =>
      Array.from(
        { length: n },
        (_, i) =>
          `<use href="#pk-map-wood" x="${x + (i % 4) * 7}" y="${y + Math.floor(i / 4) * 7 + (i % 2) * 2}"/>`,
      ).join(''),
    )
    .join(
      '',
    )}</g>${paths}<text x="423" y="351" text-anchor="middle" fill="#507d92" font-family="PocketInk,ui-monospace,monospace" font-size="12" font-weight="400" letter-spacing="2">${copy('atlas.sea')}</text><g transform="translate(565 366)" fill="#416b83"><path d="m0-9 5 12-5-3-5 3Z"/><text y="-13" font-family="PocketInk,ui-monospace,monospace" font-size="10" font-weight="400" text-anchor="middle">${copy('atlas.north')}</text></g>`;
  return (state = {}, info = {}, selected) => {
    const known = visitedSet(state, info),
      t =
        towns.find((v) => v.id === selected) ||
        towns.find((v) => v.id === info.place?.id || v.name === info.place) ||
        towns.find((v) => known.has(v.id)) ||
        towns[0],
      p = state.player;
    const points = towns
      .map((q) => {
        const [dx, dy, anchor] = labels[q.id] || [0, -12, 'middle'],
          on = q === t,
          visited = known.has(q.id),
          // A town ahead of the story is crossed out: the same square, struck through.
          far = ahead(state, q.id) > 0;
        return `<g class="fu-at-mark${on ? ' is-selected' : ''}${far ? ' is-ahead' : ''}" transform="translate(${coord(q.x, q.z)})"><rect x="-4.6" y="-4.6" width="9.2" height="9.2" fill="${visited ? '#d64a50' : '#f5f7e3'}" stroke="#3d535c" stroke-width="2"/>${far ? `<path d="M-3.6 -3.6 3.6 3.6M3.6 -3.6-3.6 3.6" fill="none" stroke="${visited ? '#f5f7e3' : '#3d535c'}" stroke-width="1.8"/>` : ''}${on ? '<path d="M-10 -5v-5h5m10 0h5v5m0 10v5h-5m-10 0h-5V5" fill="none" stroke="#a54324" stroke-width="2.8"/>' : ''}<text x="${dx}" y="${dy}" text-anchor="${anchor}" class="fu-at-label">${esc(placeName(q.name))}</text></g>`;
      })
      .join('');
    // The coastline and labels scale; the physical buttons do not shrink with the drawing.
    const targets = towns
      .map((q) => {
        const [x, y] = xy(q.x, q.z),
          title = known.has(q.id)
            ? copy('atlas.visited', { town: placeName(q.name) })
            : copy('atlas.unvisited', { town: placeName(q.name) });
        return btn('town', '', q.id, {
          cls: 'fu-at-town',
          pressed: q === t,
          title: ahead(state, q.id) > 0 ? copy('atlas.aheadTitle', { title }) : title,
          extra: `style="left:${(100 * x) / 620}%;top:${(100 * y) / 454}%"`,
        });
      })
      .join('');
    const sites = (atlas.sites || [])
      .filter((s) => info.discoveries?.includes(s.id))
      .map(
        (s) =>
          `<path transform="translate(${coord(s.x, s.z)})" d="m0-3 3 3-3 3-3-3Z" fill="#8d5b83"><title>${esc(displayName(s.name))}</title></path>`,
      )
      .join('');
    const you =
      p && Number.isFinite(p.x) && Number.isFinite(p.z)
        ? `<g transform="translate(${coord(p.x, p.z)})" aria-label="${copy('atlas.yourLocation')}" pointer-events="none"><circle r="4" fill="#194d8a" stroke="white" stroke-width="1.7"/></g>`
        : '';
    return `<div class="pk-town-layout"><div class="pk-map-display"><header>${esc(term('kanto').toUpperCase())} <span>${esc(itemName('map').toUpperCase())}</span></header><div class="pk-map-surface" role="group" aria-label="${esc(copy('atlas.mapLabel'))}"><svg viewBox="0 0 620 454" class="fu-at-svg" aria-hidden="true" focusable="false">${fixed}${sites}${points}${you}</svg>${targets}</div><footer><span><i class="you"></i>${copy('atlas.legendYou')}</span><span><i class="yes"></i>${copy('atlas.legendVisited')}</span><span><i></i>${copy('atlas.legendUnvisited')}</span><span><i class="ahead"></i>${copy('atlas.legendAhead')}</span></footer></div><div class="pk-map-choice"><label for="fu-destinations">${copy('atlas.destination')}</label><select id="fu-destinations" data-initial data-fu-select="town">${towns.map((q) => `<option value="${esc(q.id)}" ${q === t ? 'selected' : ''}>${esc(placeName(q.name))}</option>`).join('')}</select><p>${esc(t?.subtitle || copy('atlas.chooseTown'))}${t && ahead(state, t.id) > 0 ? `<b class="pk-map-ahead">${esc(aheadLine(t.id))}</b>` : ''}</p>${t ? btn('travel', known.has(t.id) ? copy('atlas.travelHere') : copy('atlas.notYetVisited'), t.id, { cls: 'pk-chip', disabled: !known.has(t.id), title: known.has(t.id) ? copy('atlas.travelTo', { town: placeName(t.name) }) : copy('atlas.visitFirst') }) : ''}<small>${copy('atlas.returnHint')}</small></div></div>`;
  };
}
