import { action, clamp, esc, icon, visitedSet } from './marks.js';

// A locally drawn topographic plate. The roads, towns, and live marker share one
// atlas projection (north is -Z), so the drawing never substitutes for game data.
const coast =
  'M0-12H620V9Q590 6 580 30Q586 53 568 68Q572 88 563 109Q576 133 561 157Q563 182 549 201Q548 226 527 232Q515 250 484 246Q456 259 434 248Q414 236 395 251Q373 258 356 276Q334 291 306 293Q291 284 269 285Q250 277 234 279Q217 272 201 290Q181 295 160 282Q142 270 120 280Q105 290 87 278Q66 270 55 282Q46 260 54 241Q56 217 46 202Q41 185 53 163Q58 149 46 130Q39 108 52 88Q61 65 48 43Q44 26 53 13L0 13Z';
const islands =
  'M180 373Q180 357 201 351Q223 343 240 355Q257 367 248 384Q242 399 219 402Q195 400 185 391Q177 386 180 373ZM257 346Q262 335 276 332Q292 330 297 341Q299 350 286 356Q267 363 258 355Q254 350 257 346ZM232 321q5-6 10-3l2 5-7 3-5-5Z';
const lines = [
  'M63 93Q87 40 124 36T177 23Q199 7 234 14',
  'M60 114Q79 81 97 74T139 56Q170 48 196 24T253 13',
  'M59 133Q76 117 89 98T137 76Q169 73 186 54T225 38Q245 31 271 30',
  'M71 141Q105 125 113 107T149 89Q172 86 184 77',
  'M184 29Q224 37 251 27T305 22Q358 15 378 24',
  'M197 53Q229 57 253 44T299 34Q319 39 344 32T384 39',
  'M221 69Q244 62 268 59T312 44Q342 47 360 47T388 53',
  'M231 81Q246 69 269 71T319 58Q346 50 372 66',
  'M241 97Q260 81 277 84T312 74Q331 67 357 78',
  'M456 12Q484 37 508 37T560 57',
  'M452 35Q474 51 501 52T552 71',
  'M454 48Q471 64 499 65T552 83',
  'M469 81Q482 75 508 84T553 99',
  'M477 98Q496 92 512 101T549 115',
  'M71 206Q93 185 108 191T138 176Q159 168 181 178',
  'M65 222Q92 200 111 205T144 194Q165 184 181 193',
  'M76 233Q95 215 113 220T150 209Q166 200 186 205',
  'M84 245Q99 230 121 234T156 220Q174 213 189 216',
  'M316 126Q329 112 350 112T386 102',
  'M326 136Q345 123 365 124T401 109',
  'M336 146Q355 135 373 136T407 122',
  'M333 229Q354 226 367 216T395 212',
  'M341 239Q358 238 375 229T399 226',
  'M361 250Q379 243 401 242',
  'M191 377q12-21 32-17t15 18q-9 14-28 11t-19-12Z',
  'M199 373q9-13 23-8t8 13q-9 8-20 5t-11-10Z',
];
const ranges = [
  [107, 59, 4],
  [246, 49, 5],
  [293, 43, 4],
  [498, 76, 4],
  [103, 114, 3],
  [274, 90, 3],
  [216, 371, 2],
];
const woods = [
  [157, 120, 6],
  [185, 131, 8],
  [218, 139, 5],
  [266, 196, 4],
  [361, 190, 5],
  [318, 262, 5],
  [497, 181, 5],
  [132, 230, 4],
  [442, 48, 4],
];
function decorated(symbol, groups) {
  return groups
    .map(([x, y, n], j) =>
      Array.from({ length: n }, (_, i) => {
        const dx = (i % 3) * 8 + Math.floor(i / 3) * 3,
          dy = Math.floor(i / 3) * 7 + ((i * 3 + j) % 5);
        return `<use href="#fu-at-${symbol}" x="${x + dx}" y="${y + dy}"/>`;
      }).join(''),
    )
    .join('');
}
const plate = (
  land,
  surveyed,
) => `<defs><pattern id="fu-at-grid" width="47" height="47" patternUnits="userSpaceOnUse"><path d="M47 0H0v47" fill="none" stroke="#527c70" opacity=".19" stroke-width=".7"/></pattern><pattern id="fu-at-dots" width="12" height="11" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".65" fill="#46737a" opacity=".26"/></pattern><pattern id="fu-at-waves" width="39" height="28" patternUnits="userSpaceOnUse"><path d="M7 16q3 1.7 6 0t6 0" fill="none" stroke="#619b9f" opacity=".42" stroke-width=".8"/></pattern><path id="fu-at-peak" d="m-6 5.4 5.8-8 6.4 8m-7.5-6L.4 2l1-1" fill="#c6c9a7" stroke="#879478" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"/><path id="fu-at-tree" d="m0-3-3.1 5.4h2.4v2.3H.7V2.4h2.4Z" fill="#779679" opacity=".75"/><clipPath id="fu-at-land"><path d="${land}"/></clipPath></defs>
 <rect width="620" height="454" fill="#b7d6d1"/><rect width="620" height="454" fill="url(#fu-at-waves)"/><path d="${land}" fill="none" stroke="#d7e3d4" stroke-width="13" stroke-linejoin="round"/><path d="${land}" fill="none" stroke="#88ad9a" stroke-width="3.6" stroke-linejoin="round"/><path d="${land}" fill="#e2e2c3"${surveyed ? ' shape-rendering="crispEdges"' : ''}/>
 <g clip-path="url(#fu-at-land)"><path d="M29 49Q147 20 181 13l191-27 143 32 48 37-4 48-37-22-52-9-37-24-63 4-32 16-57-8-37 30-47 8-24 30-41 2-33 34-14-26-10-26-29 6Z" fill="#c6d1ac" opacity=".72"/><path d="M56 160q46-34 62-14 23 12 44-18l42-22 37 21 18 33-39 30-10 40-42 6-25 22-21-24-50 6Z" fill="#cbd7ac"/><path d="M280 228q20-23 44-19t45-27l26 3 10 32-33 17-22 30-33 24-29-17Z" fill="#c8d5ac"/>${surveyed ? '' : '<path d="M360 63q20-8 45-5t53-1q10 0 17 5-21-2-34 1t-29 0q-29-2-48 3Z" fill="#8ab9b6"/><path d="M522 165q16-4 16 13t-10 21q-11-10-10-19t4-15Z" fill="#95bfba"/>'}<g fill="none" stroke="#a5af8d" opacity=".65" stroke-width="1">${lines.map((d) => `<path d="${d}"/>`).join('')}</g>${decorated('peak', ranges)}${decorated('tree', woods)}<rect width="620" height="454" fill="url(#fu-at-dots)"/></g>
 <rect width="620" height="454" fill="url(#fu-at-grid)"/><g fill="#57888d" opacity=".85" font-size="10" font-style="italic" letter-spacing="2.4" font-family="Georgia,serif"><text x="366" y="340">SOUTHERN SEA</text><text x="65" y="355" transform="rotate(-75 65 355)">KANTO STRAIT</text></g>
 <g transform="translate(574 365)" fill="#436a68" aria-hidden="true"><text y="-19" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="750" font-size="9">N</text><path d="m0-13 5 13-5-3-5 3Z"/><path d="m0 12 5-12-5 3-5-3Z" opacity=".35"/></g>`;
const labelPosition = {
  indigo: [0, -12, 'middle'],
  pewter: [0, -13, 'middle'],
  cerulean: [-9, 15, 'end'],
  lavender: [0, -13, 'middle'],
  saffron: [0, 19, 'middle'],
  celadon: [-3, -13, 'middle'],
  vermilion: [0, 18, 'middle'],
  fuchsia: [0, 18, 'middle'],
  pallet: [-10, 3, 'end'],
  viridian: [-10, -5, 'end'],
  cinnabar: [7, 20, 'start'],
};
// The land as the game's own shoreline has it, as one path of thin east-west strips. Drawn with a
// wide stroke first and filled on top, it gives the same outlined coast as the hand-drawn plate,
// and every trail, bridge and island sits where the player will find it.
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
export function createAtlasArt(atlas = {}) {
  const towns = atlas.towns || [],
    bounds = atlas.bounds || { minX: 0, maxX: 1, minZ: 0, maxZ: 1 };
  const mapXY = (x, z) => [
    34 + clamp((x - bounds.minX) / Math.max(1, bounds.maxX - bounds.minX), 0, 1) * 550,
    21 + clamp((z - bounds.minZ) / Math.max(1, bounds.maxZ - bounds.minZ), 0, 1) * 397,
  ];
  const coord = (x, z) => mapXY(x, z).map((v) => v.toFixed(1));
  const surveyed = typeof atlas.shore === 'function',
    mapBase = plate(
      surveyed ? survey(atlas.shore, mapXY, bounds) : `${coast} ${islands}`,
      surveyed,
    );
  const paths = (atlas.routes || [])
    .map((r) => {
      const points = (r.points || []).map((pt) => coord(pt[0], pt[1]).join(',')).join(' ');
      return `<polyline points="${points}" stroke="${r.water ? '#6791a0' : '#a88e61'}" ${r.water ? 'stroke-dasharray="3 3"' : ''}/>`;
    })
    .join('');
  return (state = {}, info = {}, selected) => {
    const visited = visitedSet(state, info),
      t =
        towns.find((x) => x.id === selected) ||
        towns.find((x) => x.id === (info.place?.id || info.place)) ||
        towns.find((x) => visited.has(x.id)) ||
        towns[0],
      player = state.player;
    const townMarks = towns
      .map((q) => {
        const [x, y] = coord(q.x, q.z),
          known = visited.has(q.id),
          focus = t?.id === q.id,
          [dx, dy, anchor] = labelPosition[q.id] || [0, -12, 'middle'];
        return `<g class="fu-at-town${focus ? ' is-selected' : ''}" data-fu="town" data-val="${esc(q.id)}" role="button" tabindex="0" aria-pressed="${focus}" aria-label="${esc(q.name)}, ${known ? 'visited' : 'unvisited'}" transform="translate(${x} ${y})"><title>${esc(q.name)} · ${known ? 'Visited' : 'Unvisited'}</title><circle r="12.5" fill="transparent"/>${focus ? '<circle r="9.3" fill="none" stroke="#9b6c26" stroke-width="1.4"/>' : ''}<circle class="fu-at-point" r="${known ? 5.8 : 4.6}" fill="${known ? '#facd5d' : '#eee7d1'}" stroke="${known ? '#614b2c' : '#698276'}" stroke-width="2.2"/><text x="${dx}" y="${dy}" text-anchor="${anchor}" class="fu-at-label">${esc(q.name)}</text></g>`;
      })
      .join('');
    const you =
      player && Number.isFinite(player.x) && Number.isFinite(player.z)
        ? `<g class="fu-at-you" transform="translate(${coord(player.x, player.z).join(' ')})" pointer-events="none"><circle r="8" fill="#428b8a" opacity=".25"/><circle r="4.4" fill="#216961" stroke="#fff7df" stroke-width="1.7"/><title>Your position</title></g>`
        : '';
    const figure = `<div class="fu-map-plate"><div class="fu-map-cartouche" aria-hidden="true"><strong>Kanto</strong><span>REGIONAL SURVEY</span></div><svg viewBox="0 0 620 454" class="fu-at-svg" role="group" aria-label="Map of Kanto. Select a town to view its travel information.">${mapBase}<g fill="none" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round" opacity=".92">${paths}</g><g fill="none" stroke="#f0d991" stroke-width="1.3" stroke-linecap="round" opacity=".7">${(
      atlas.routes || []
    )
      .filter((r) => !r.water)
      .map((r) => `<polyline points="${r.points.map((p) => coord(...p).join(',')).join(' ')}"/>`)
      .join('')}</g>${(atlas.sites || [])
      .filter((s) => info.discoveries?.includes(s.id))
      .map(
        (s) =>
          `<g transform="translate(${coord(s.x, s.z).join(' ')})" pointer-events="none"><title>${esc(s.name)}</title><path d="m0 -3.8 3.4 3.8L0 3.8 -3.4 0Z" fill="#8f6442" stroke="#f6efd5" stroke-width="1"/></g>`,
      )
      .join(
        '',
      )}${townMarks}${you}</svg><div class="fu-map-legend"><span><i class="is-you"></i>You</span><span><i class="is-known"></i>Visited</span><span><i></i>Unvisited</span></div></div>`;
    const known = t && visited.has(t.id);
    return `<div class="fu-map-layout">${figure}<div class="fu-map-info"><div class="fu-page-overline">${icon('compass')} Destination</div><label class="fu-only" for="fu-destinations">Choose a town</label><select id="fu-destinations" class="fu-select" data-fu-select="town">${towns.map((q) => `<option value="${esc(q.id)}"${t?.id === q.id ? ' selected' : ''}>${esc(q.name)}${visited.has(q.id) ? ' · visited' : ''}</option>`).join('')}</select><p>${esc(t?.subtitle || 'Follow the trails to discover this destination.')}</p>${t ? action('travel', `<span>${known ? 'Travel here' : 'Not yet visited'}</span>${known ? icon('arrow') : ''}`, known ? 'pin' : 'lock', { value: t.id, cls: 'fu-ink-button', disabled: !known, title: known ? `Travel to ${t.name}` : 'Visit this town on foot to unlock travel' }) : ''}<div class="fu-map-note">${icon('trail')}<span>Visit a town on foot to mark it as a return stop.</span></div><div class="fu-map-count"><strong>${towns.filter((q) => visited.has(q.id)).length}<em> / ${towns.length}</em></strong><span>towns visited</span></div></div></div>`;
  };
}
