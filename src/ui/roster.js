import { BIOMES, GYMS, SPECIES } from '../core/content.js';
import { POTION_HEAL } from '../core/state.js';
import { knownTemperament } from '../core/temperament.js';
import { register, recordFor } from './register.js';
import { yellowHeight } from '../scale.js';
import { credits } from './marks.js';
import {
  ball,
  btn,
  menuRow,
  esc,
  icon,
  num,
  meter,
  statusTag,
  expStrip,
  typeBadge,
  speciesName,
  partnerArt,
  dexNo,
  duration,
  trainerName,
  placeLabel,
} from './handheld.js';
import {
  badgeName,
  badgeShortName,
  itemName,
  moveName,
  personName,
  placeName,
  speciesName as nameOfSpecies,
  temperamentName,
} from '../locales/names/index.js';
export const inspect = (name) =>
  btn('inspect', `${icon('compass')} 3D VIEW`, name, { cls: 'pk-chip', title: 'Inspect 3D model' });
const types = (m) => (m?.types || SPECIES[m?.name]?.types || []).map(typeBadge).join(' ');
export const tabs = (op, list, selected) =>
  `<div class="pk-tabs" aria-label="Pages">${list.map(([key, label]) => btn(op, label, key, { cls: key === selected ? 'on' : '', pressed: key === selected })).join('')}</div>`;
const prompt = (s) => `<p class="pk-footnote">${esc(s)}</p>`;
const dataInitial = { extra: 'data-initial' };
export function partyPage(state, local) {
  const list = state.party || [],
    ix = Math.max(0, Math.min(local.member || 0, list.length - 1)),
    m = list[ix];
  if (!m) return prompt('No Pokémon are traveling with you yet.');
  const where = local.section || '';
  if (where === 'summary') {
    const rec = recordFor(m.species),
      tab = local.summary || 'info';
    return `${tabs(
      'summary-tab',
      [
        ['info', 'INFO'],
        ['stats', 'STATS'],
        ['moves', 'MOVES'],
      ],
      tab,
    )}<div class="pk-summary-layout"><div class="pk-summary-art"><span>No. ${dexNo(rec?.id || 0)}</span>${partnerArt(m)}${inspect(m.species)}</div><div class="pk-summary-data"><div class="pk-monhead"><strong>${esc(speciesName(m))}</strong><b>Lv. ${m.level}</b>${statusTag(m)}</div>${types(m)}${
      tab === 'stats'
        ? `<dl class="pk-stat-list">${[
            ['HP', m.maxHp],
            ['Attack', m.attack],
            ['Defense', m.defense],
            ['Special', m.special],
            ['Speed', m.speed],
          ]
            .map(
              ([k, v]) =>
                `<div><dt>${k}</dt><dd>${num(v)}</dd><i style="width:${Math.min(100, (num(v) / Math.max(40, num(m.level) * 3.2)) * 100)}%"></i></div>`,
            )
            .join('')}</dl>`
        : tab === 'moves'
          ? `<ul class="pk-moves-list">${(m.moves || []).map((v) => `<li>${typeBadge(v.type)}<strong>${esc(moveName(v.name))}</strong><span>${v.pp}/${v.maxPp} PP</span></li>`).join('')}</ul>`
          : `<div class="pk-summary-fields"><p><small>Species</small><strong>${esc(rec?.category || 'Unknown')} Pokémon</strong></p>${knownTemperament(m.temperament) ? `<p><small>Field temperament</small><strong>${esc(temperamentName(m.temperament))}</strong></p>` : ''}<p><small>Condition</small><strong>${esc(m.hp === 0 ? 'Fainted' : m.status || 'Healthy')}</strong></p>${meter(m)}${expStrip(m)}<p><small>To next level</small><strong>${m.level >= 100 ? '—' : Math.max(0, num(m.xpNext) - num(m.xp)) + ' EXP'}</strong></p></div>`
    }</div></div>`;
  }
  const plates = Array.from({ length: 6 }, (_, i) => {
    const mon = list[i];
    if (!mon) return `<div class="pk-party-slot empty"><span>${ball('empty')}</span><b>—</b></div>`;
    return btn(
      'member',
      `<i class="pk-cursor" aria-hidden="true"></i><span class="pk-party-art">${partnerArt(mon)}</span><span class="pk-party-copy"><strong>${esc(speciesName(mon))}</strong><small>Lv. ${mon.level} ${statusTag(mon)}</small>${meter(mon)}</span>`,
      i,
      {
        cls: `pk-party-slot ${i === ix ? 'chosen' : ''}`,
        title: `${speciesName(mon)}, level ${mon.level}, ${mon.hp} of ${mon.maxHp} HP`,
        extra: i === ix ? 'data-initial' : '',
      },
    );
  }).join('');
  const submenu =
    where === 'actions'
      ? `<div class="pk-action-pop pk-box" data-exclusive="true" role="group" aria-label="Pokémon actions">${menuRow('summary', 'SUMMARY')}${menuRow('lead', 'SWITCH', ix, { disabled: ix === 0 || !m.hp, title: ix === 0 ? 'Already leading the party' : 'Switch to the lead position' })}${menuRow('party-item', 'ITEM')}${menuRow('back', 'CANCEL')}</div>`
      : where === 'item'
        ? `<div class="pk-action-pop pk-box" data-exclusive="true" role="group" aria-label="Use an item">${menuRow('heal', `${esc(itemName('potions'))} ×${num(state.bag?.potions)}`, ix, { disabled: !state.bag?.potions || !m.hp || m.hp >= m.maxHp })}${menuRow('back', 'CANCEL')}</div>`
        : '';
  return `<div class="pk-party-stage"><div class="pk-party-grid" data-cols="2"${submenu ? ' inert' : ''}>${plates}</div>${submenu}</div><div class="pk-party-tail"${submenu ? ' inert' : ''}><strong>Choose a Pokémon.</strong><div>${inspect(m.species)}${btn('sub', `${icon('box')} PC`, 'box', { cls: 'pk-chip', title: 'Open Pokémon storage' })}</div></div>`;
}
const habitatOf = (name) =>
  Object.values(BIOMES)
    .filter((b) => b.pool?.some(([n, w]) => n === name && w > 0))
    .map((b) => placeName(b.name));
export function dexPage(state, local) {
  const seen = new Set(state.dex?.seen || []),
    owned = new Set([
      ...(state.dex?.caught || []),
      ...(state.party || []).map((m) => m.species),
      ...(state.box || []).map((m) => m.species),
    ]);
  for (const n of owned) seen.add(n);
  const e = recordFor(local.dex) || register.find((m) => seen.has(m.name)) || register[0],
    isSeen = seen.has(e.name),
    tab = local.section || '';
  if (tab === 'entry' || tab === 'area')
    return `<div class="pk-dex-entry"><div class="pk-dex-camera"><div class="pk-leds"><i></i><i></i><i></i></div><div class="pk-lcd"><span>No. ${dexNo(e.id)}</span>${partnerArt({ species: e.name, types: SPECIES[e.name]?.types })}</div>${inspect(e.name)}</div><div class="pk-dex-copy"><small class="pk-eyebrow">KANTO No. ${dexNo(e.id)}</small><h3>${esc(nameOfSpecies(e.name))}</h3><strong class="pk-category">${esc(e.category)} Pokémon</strong><div>${types({ name: e.name })}</div><dl class="pk-measure"><div><dt>HEIGHT</dt><dd>${yellowHeight(e.name)} · ${num(e.height).toFixed(1)} m</dd></div><div><dt>WEIGHT</dt><dd>${e.kg.toFixed(1)} kg</dd></div></dl><p class="pk-dex-description">${tab === 'area' ? `<b>KNOWN AREA</b><br>${esc(habitatOf(e.name).join(' · ') || 'No regular wild habitat recorded. Look for a gift, evolution, or special encounter.')}` : esc(e.description)}</p><div class="pk-tools">${btn('dex-area', tab === 'area' ? 'ENTRY' : 'AREA', undefined, { cls: 'pk-chip', ...dataInitial })}${btn('cry', `${icon('volume')} CRY`, e.name, { cls: 'pk-chip' })}</div></div></div>`;
  const pick = local.dex || e.name;
  return `<div class="pk-dex-counter"><div class="pk-lens"><i></i></div><strong>KANTO</strong><span>SEEN <b>${seen.size}</b></span><span>OWN <b>${owned.size}</b></span></div><div class="pk-dex-ledger" data-scroll role="group" aria-label="Kanto Pokédex">${register
    .map((m) => {
      const know = seen.has(m.name),
        caught = owned.has(m.name);
      return btn(
        'entry',
        `<i class="pk-cursor" aria-hidden="true"></i><small>${dexNo(m.id)}</small><b>${know ? esc(nameOfSpecies(m.name)) : '– – – – –'}</b><span>${caught ? ball() : know ? '<i class="pk-seen-dot"></i>' : '—'}</span>`,
        m.name,
        {
          cls: `pk-dex-row ${know ? 'recorded' : ''}`,
          title: `No. ${dexNo(m.id)}, ${know ? nameOfSpecies(m.name) + ', ' + (caught ? 'owned' : 'seen') : 'not recorded'}`,
          extra: m.name === pick ? 'data-initial tabindex="0"' : 'tabindex="-1"',
        },
      );
    })
    .join('')}</div>${prompt('Choose a recorded Pokémon to read its entry.')}`;
}
const badgePaint = [
  '#a8a9b6',
  '#55b8de',
  '#eebb3f',
  '#8dc686',
  '#cd798c',
  '#d5af53',
  '#ed8859',
  '#7dbb79',
];
const badgeShapes = [
  `<path d="m4 17 5-10 13-3 11 9-6 14-15 2Z"/><path d="m9 7 8 7 5-10m-5 10 10 13m-10-13-5 15" fill="none"/>`,
  `<path d="M19 3C17 12 7 16 8 23c1 6 6 9 12 8 12-2 11-12 7-17-2-3-5-5-8-11Z"/><path d="M14 22q0 4 4 5" fill="none"/>`,
  `<path d="m18 2 4 5 6-1 1 6 5 4-4 5 1 6-6 1-4 5-5-4-6 1-1-6-5-4 4-5-1-6 6-1Z"/><circle cx="19" cy="17" r="6" fill="#fff1a4"/>`,
  `<g stroke-width="1.4"><ellipse cx="18" cy="10" rx="5" ry="8" fill="#e76e73"/><ellipse cx="25" cy="14" rx="5" ry="8" transform="rotate(60 25 14)" fill="#efbc59"/><ellipse cx="25" cy="22" rx="5" ry="8" transform="rotate(120 25 22)" fill="#b5c967"/><ellipse cx="18" cy="25" rx="5" ry="8" fill="#69ac93"/><ellipse cx="11" cy="22" rx="5" ry="8" transform="rotate(60 11 22)" fill="#709eca"/><ellipse cx="11" cy="14" rx="5" ry="8" transform="rotate(120 11 14)" fill="#b581b0"/><circle cx="18" cy="18" r="5" fill="#fff4ad"/></g>`,
  `<path d="M18 30 6 19C-1 8 11 2 18 12 25 2 37 8 30 19Z"/>`,
  `<circle cx="18" cy="18" r="13"/><circle cx="18" cy="18" r="9" fill="none"/><path d="M12 13q4-5 9-3" fill="none"/>`,
  `<path d="M19 2c-1 7-8 9-7 16l-4-4C0 23 10 32 19 32c11 0 16-12 9-20-1 4-4 7-5 6 3-8-1-13-4-16Z"/><path d="m18 19-4 7q2 5 7 2l2-5-4 2Z" fill="#ffcf72"/>`,
  `<path d="M7 29C5 15 13 6 31 4c-1 16-8 24-24 25Z"/><path d="M4 32 26 9m-9 10-1-7m-2 11 8-1" fill="none"/>`,
];
export function badgeIcon(index, earned) {
  return `<svg viewBox="0 0 36 36" class="pk-gym-badge ${earned ? 'earned' : 'locked'}" aria-hidden="true"><g fill="${badgePaint[index]}" stroke="#343b49" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${badgeShapes[index]}</g></svg>`;
}
export function trainerPage(state, info, local) {
  const badges = state.badges || [];
  return `<div class="pk-trainer-pass"><div class="pk-pass-top">${ball()} <strong>KANTO LEAGUE</strong><span>TRAINER CARD</span></div><div class="pk-pass-data"><div class="pk-trainer-crest" aria-hidden="true"><svg viewBox="0 0 88 88"><path fill="#d9414f" stroke="#283443" stroke-width="4" d="M12 48c0-23 10-35 32-35s31 14 32 35L56 56l-37-1Z"/><path fill="#fff8e3" stroke="#283443" stroke-width="4" d="M33 16q12-6 25 2l3 28-28 5Z"/><path fill="#536578" stroke="#283443" stroke-width="4" d="M11 49q35-12 65-5l10 10q-9 7-31 4l-41 3Z"/><path fill="#c73c4b" d="m36 34 15-5 4 5-16 5Z"/></svg></div><h3>${esc(trainerName(state, info))}</h3><dl><div><dt>MONEY</dt><dd>${credits(state.money)}</dd></div><div><dt>POKéDEX</dt><dd>${state.dex?.caught?.length || 0} owned</dd></div><div><dt>PLAY TIME</dt><dd>${duration(info.playTime ?? info.day)}</dd></div></dl></div><div class="pk-badge-case"><header>GYM BADGES <b>${badges.length} / 8</b></header><ol>${GYMS.map((g, i) => `<li class="${badges.includes(g.badge) ? 'won' : ''}" title="${esc(badgeName(g.badge) + ' · ' + personName(g.name))}">${badgeIcon(i, badges.includes(g.badge))}<small>${esc(badgeShortName(g.badge))}</small></li>`).join('')}</ol></div></div><div class="pk-party-tail"><span>${esc(placeLabel(info.place))}</span><div>${state.flags?.champion ? btn('open', 'Hall of Fame', 'hall', { cls: 'pk-chip' }) : ''}${btn('open', 'Adventure notes', 'notes', { cls: 'pk-chip' })}${btn('open', 'Wildlife notebook', 'notebook', { cls: 'pk-chip' })}</div></div>`;
}
export function keyItems(state, info) {
  const f = info.field || {},
    list = [['map', itemName('map'), 'A map of Kanto. Choose a town you have visited to travel there.']];
  if (state.flags?.parcel)
    list.push([
      'parcel',
      itemName('parcel'),
      'The clerk in Viridian City asked you to deliver this to Professor Oak.',
    ]);
  if (state.flags?.flute)
    list.push([
      'flute',
      itemName('flute'),
      'A clear, high note can wake the Snorlax on the road. Use it beside Snorlax.',
    ]);
  if (f.ssTicket)
    list.push(['ticket', itemName('ticket'), 'A ticket to board the S.S. Anne in Vermilion.']);
  if (f.cut) list.push(['cut', itemName('cut'), 'The captain’s technique cuts the marked saplings.']);
  if (state.flags?.liftKey) list.push(['lift-key', itemName('lift-key'), 'Operates the lift under the Game Corner.']);
  if (f.silphScope)
    list.push(['scope', itemName('scope'), 'Makes a hidden presence visible at Pokémon Tower.']);
  if (f.moonFossil && !f.moonRevived)
    list.push([
      'fossil',
      itemName(f.moonFossil === 'helix' ? 'helix' : 'dome'),
      'Take this fossil to the revival station in Cinnabar.',
    ]);
  if (f.oldAmber && !f.amberRevived)
    list.push(['amber', itemName('amber'), 'A specimen preserved in amber. Take it to Cinnabar Lab.']);
  return list;
}
export function bagPage(state, info, local) {
  const qty = state.bag || {},
    p = local.pocket || 'items',
    data =
      p === 'items'
        ? [
            [
              'potions',
              itemName('potions'),
              `Restores up to ${POTION_HEAL} HP to one conscious Pokémon.`,
              num(qty.potions),
            ],
          ]
        : p === 'balls'
          ? [
              [
                'balls',
                itemName('balls'),
                'Throw it at a wild Pokémon in battle. A weakened Pokémon is easier to catch.',
                num(qty.balls),
              ],
            ]
          : keyItems(state, info);
  const entry = data.find((v) => v[0] === local.item) || data[0];
  if (local.section === 'use')
    return `<p class="pk-question">Use a Potion on which Pokémon?</p><div class="pk-targets">${state.party.map((m, i) => menuRow('heal', `${esc(speciesName(m))} <small>${m.hp} / ${m.maxHp} HP</small>`, i, { disabled: !m.hp || m.hp >= m.maxHp, extra: i === 0 ? 'data-initial' : '' })).join('')}</div>`;
  return `${tabs(
    'pocket',
    [
      ['items', 'ITEMS'],
      ['balls', 'POKé BALLS'],
      ['key', 'KEY ITEMS'],
    ],
    p,
  )}<div class="pk-bag-layout"><div class="pk-pocket-art">${icon(p === 'items' ? 'bag' : p === 'balls' ? 'ball' : 'key')}<strong>${p === 'items' ? 'Items' : p === 'balls' ? 'Poké Balls' : 'Key items'}</strong></div><div class="pk-item-list">${data.map(([id, name, desc, n]) => menuRow('item', `<b>${esc(name)}</b><small>×${n ?? 1}</small>`, id, { cls: id === entry[0] ? 'chosen' : '', extra: id === entry[0] ? 'data-initial' : '' })).join('')}</div></div><div class="pk-item-text"><span>${esc(entry[2])}</span>${entry[0] === 'potions' ? btn('use-item', 'USE', 'potions', { cls: 'pk-chip', disabled: !qty.potions || !state.party.some((m) => m.hp > 0 && m.hp < m.maxHp) }) : entry[0] === 'map' ? btn('open', 'USE', 'map', { cls: 'pk-chip' }) : entry[0] === 'flute' ? btn('play-flute', 'USE', undefined, { cls: 'pk-chip' }) : ''}</div>`;
}
export function notesPage(state, info) {
  return `<p class="pk-question">${esc(info.objective || 'Explore Kanto with Pikachu.')}</p>${(info.studies || []).map(([title, hint, done]) => `<div class="pk-noteline">${ball(done ? '' : 'empty')}<span><b>${esc(title)}</b><small>${esc(hint)}</small></span></div>`).join('')}`;
}
