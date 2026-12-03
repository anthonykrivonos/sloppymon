import { GYMS, SPECIES, habitatFamilies } from '../core/content.js';
import { POTION_HEAL } from '../core/state.js';
import { knownTemperament } from '../core/temperament.js';
import { register, recordFor } from './register.js';
import { yellowHeight } from '../scale.js';
import { credits } from './marks.js';
import { valuesPanel } from './values.js';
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
  STATUS_KEYS,
  badgeName,
  badgeShortName,
  itemName,
  moveName,
  personName,
  placeName,
  speciesName as nameOfSpecies,
  statusName,
  temperamentName,
  term,
} from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
export const inspect = (name) =>
  btn('inspect', `${icon('compass')} ${copy('roster.view3d')}`, name, { cls: 'pk-chip', title: copy('roster.inspectTitle') });
const types = (m) => (m?.types || SPECIES[m?.name]?.types || []).map(typeBadge).join(' ');
export const tabs = (op, list, selected) =>
  `<div class="pk-tabs" aria-label="${copy('roster.pagesLabel')}">${list.map(([key, label]) => btn(op, label, key, { cls: key === selected ? 'on' : '', pressed: key === selected })).join('')}</div>`;
const prompt = (s) => `<p class="pk-footnote">${esc(s)}</p>`;
// A status this edition does not know (an older save) is shown as it was written.
const condition = (status) =>
  !status ? copy('roster.healthy') : Object.hasOwn(STATUS_KEYS, status) ? statusName(status) : status;
const dataInitial = { extra: 'data-initial' };
export function partyPage(state, local) {
  const list = state.party || [],
    ix = Math.max(0, Math.min(local.member || 0, list.length - 1)),
    m = list[ix];
  if (!m) return prompt(copy('roster.noParty'));
  const where = local.section || '';
  if (where === 'summary') {
    const rec = recordFor(m.species),
      tab = local.summary || 'info';
    return `${tabs(
      'summary-tab',
      [
        ['info', copy('roster.tabInfo')],
        ['stats', copy('roster.tabStats')],
        ['moves', copy('roster.tabMoves')],
        ['values', copy('roster.tabValues')],
      ],
      tab,
    )}<div class="pk-summary-layout"><div class="pk-summary-art"><span>${copy('roster.summaryNumber', { number: dexNo(rec?.id || 0) })}</span>${partnerArt(m)}${inspect(m.species)}</div><div class="pk-summary-data"><div class="pk-monhead"><strong>${esc(speciesName(m))}</strong><b>${copy('roster.summaryLevel', { level: m.level })}</b>${statusTag(m)}</div>${types(m)}${
      tab === 'stats'
        ? `<dl class="pk-stat-list">${[
            [copy('roster.statHp'), m.maxHp],
            [copy('roster.statAttack'), m.attack],
            [copy('roster.statDefense'), m.defense],
            [copy('roster.statSpecial'), m.special],
            [copy('roster.statSpeed'), m.speed],
          ]
            .map(
              ([k, v], i) =>
                `<div data-tip="stat:${['hp', 'attack', 'defense', 'special', 'speed'][i]}=${num(v)}"><dt>${k}</dt><dd>${num(v)}</dd><i style="width:${Math.min(100, (num(v) / Math.max(40, num(m.level) * 3.2)) * 100)}%"></i></div>`,
            )
            .join('')}</dl>`
        : tab === 'values'
          ? valuesPanel(m)
        : tab === 'moves'
          ? `<ul class="pk-moves-list">${(m.moves || []).map((v) => `<li data-tip="move:${esc(v.name)}">${typeBadge(v.type)}<strong>${esc(moveName(v.name))}</strong><span>${copy('roster.movePp', { pp: v.pp, max: v.maxPp })}</span></li>`).join('')}</ul>`
          : `<div class="pk-summary-fields"><p><small>${copy('roster.speciesLabel')}</small><strong>${esc(copy('roster.category', { category: rec?.category || copy('roster.unknownCategory') }))}</strong></p>${knownTemperament(m.temperament) ? `<p data-tip="kw:temper.${m.temperament.toLowerCase()}"><small>${copy('roster.temperamentLabel')}</small><strong>${esc(temperamentName(m.temperament))}</strong></p>` : ''}<p><small>${copy('roster.conditionLabel')}</small><strong>${esc(m.hp === 0 ? copy('roster.fainted') : condition(m.status))}</strong></p>${meter(m)}${expStrip(m)}<p><small>${copy('roster.toNextLevel')}</small><strong>${m.level >= 100 ? '—' : copy('roster.expToNext', { exp: Math.max(0, num(m.xpNext) - num(m.xp)) })}</strong></p></div>`
    }</div></div>`;
  }
  const plates = Array.from({ length: 6 }, (_, i) => {
    const mon = list[i];
    if (!mon) return `<div class="pk-party-slot empty"><span>${ball('empty')}</span><b>—</b></div>`;
    return btn(
      'member',
      `<i class="pk-cursor" aria-hidden="true"></i><span class="pk-party-art">${partnerArt(mon)}</span><span class="pk-party-copy"><strong>${esc(speciesName(mon))}</strong><small>${copy('roster.plateLevel', { level: mon.level })} ${statusTag(mon)}</small>${meter(mon)}</span>`,
      i,
      {
        cls: `pk-party-slot ${i === ix ? 'chosen' : ''}`,
        title: copy('roster.plateTitle', { species: speciesName(mon), level: mon.level, hp: mon.hp, max: mon.maxHp }),
        extra: i === ix ? 'data-initial' : '',
      },
    );
  }).join('');
  const submenu =
    where === 'actions'
      ? `<div class="pk-action-pop pk-box" data-exclusive="true" role="group" aria-label="${copy('roster.actionsLabel')}">${menuRow('summary', copy('roster.actionSummary'))}${menuRow('lead', copy('roster.actionSwitch'), ix, { disabled: ix === 0 || !m.hp, title: ix === 0 ? copy('roster.alreadyLeading') : copy('roster.switchToLead') })}${menuRow('party-item', copy('roster.actionItem'))}${menuRow('back', copy('roster.actionCancel'))}</div>`
      : where === 'item'
        ? `<div class="pk-action-pop pk-box" data-exclusive="true" role="group" aria-label="${copy('roster.useItemLabel')}">${menuRow('heal', `${esc(itemName('potions'))} ×${num(state.bag?.potions)}`, ix, { disabled: !state.bag?.potions || !m.hp || m.hp >= m.maxHp })}${menuRow('back', copy('roster.itemCancel'))}</div>`
        : '';
  return `<div class="pk-party-stage"><div class="pk-party-grid" data-cols="2"${submenu ? ' inert' : ''}>${plates}</div>${submenu}</div><div class="pk-party-tail"${submenu ? ' inert' : ''}><strong>${esc(copy('roster.chooseMon'))}</strong><div>${inspect(m.species)}${btn('sub', `${icon('box')} ${esc(term('pc'))}`, 'box', { cls: 'pk-chip', title: copy('roster.openStorage') })}</div></div>`;
}
// The kinds of country a species lives in: the families, not each road of one.
const habitatOf = (name) =>
  habitatFamilies()
    .filter(([, b]) => b.pool?.some(([n, w]) => n === name && w > 0))
    .map(([, b]) => placeName(b.name));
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
    return `<div class="pk-dex-entry"><div class="pk-dex-camera"><div class="pk-leds"><i></i><i></i><i></i></div><div class="pk-lcd"><span>${copy('roster.lensNumber', { number: dexNo(e.id) })}</span>${partnerArt({ species: e.name, types: SPECIES[e.name]?.types })}</div>${inspect(e.name)}</div><div class="pk-dex-copy"><small class="pk-eyebrow">${copy('roster.regionNumber', { region: term('kanto').toUpperCase(), number: dexNo(e.id) })}</small><h3>${esc(nameOfSpecies(e.name))}</h3><strong class="pk-category">${esc(copy('roster.dexCategory', { category: e.category }))}</strong><div>${types({ name: e.name })}</div><dl class="pk-measure"><div><dt>${copy('roster.height')}</dt><dd>${copy('roster.heightValue', { imperial: yellowHeight(e.name), metres: num(e.height).toFixed(1) })}</dd></div><div><dt>${copy('roster.weight')}</dt><dd>${copy('roster.weightValue', { kg: e.kg.toFixed(1) })}</dd></div></dl><p class="pk-dex-description">${tab === 'area' ? `<b>${copy('roster.knownArea')}</b><br>${esc(habitatOf(e.name).join(' · ') || copy('roster.noHabitat'))}` : esc(e.description)}</p><div class="pk-tools">${btn('dex-area', tab === 'area' ? copy('roster.showEntry') : copy('roster.showArea'), undefined, { cls: 'pk-chip', ...dataInitial })}${btn('cry', `${icon('volume')} ${copy('roster.cry')}`, e.name, { cls: 'pk-chip' })}</div></div></div>`;
  const pick = local.dex || e.name;
  return `<div class="pk-dex-counter"><div class="pk-lens"><i></i></div><strong>${esc(term('kanto').toUpperCase())}</strong><span data-tip="count:seen">${copy('roster.seenCount')} <b>${seen.size}</b></span><span data-tip="count:owned">${copy('roster.ownCount')} <b>${owned.size}</b></span></div><div class="pk-dex-ledger" data-scroll role="group" aria-label="${esc(copy('roster.ledgerLabel'))}">${register
    .map((m) => {
      const know = seen.has(m.name),
        caught = owned.has(m.name);
      return btn(
        'entry',
        `<i class="pk-cursor" aria-hidden="true"></i><small>${dexNo(m.id)}</small><b>${know ? esc(nameOfSpecies(m.name)) : '– – – – –'}</b><span>${caught ? ball() : know ? '<i class="pk-seen-dot"></i>' : '—'}</span>`,
        m.name,
        {
          cls: `pk-dex-row ${know ? 'recorded' : ''}`,
          title: !know
            ? copy('roster.rowUnknown', { number: dexNo(m.id) })
            : caught
              ? copy('roster.rowOwned', { number: dexNo(m.id), species: nameOfSpecies(m.name) })
              : copy('roster.rowSeen', { number: dexNo(m.id), species: nameOfSpecies(m.name) }),
          extra: m.name === pick ? 'data-initial tabindex="0"' : 'tabindex="-1"',
        },
      );
    })
    .join('')}</div>${prompt(copy('roster.chooseRecorded'))}`;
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
  return `<div class="pk-trainer-pass"><div class="pk-pass-top">${ball()} <strong>${esc(copy('roster.leagueHeading', { region: term('kanto').toUpperCase(), league: term('league').toUpperCase() }))}</strong><span>${esc(term('trainerCard').toUpperCase())}</span></div><div class="pk-pass-data"><div class="pk-trainer-crest" aria-hidden="true"><svg viewBox="0 0 88 88"><path fill="#d9414f" stroke="#283443" stroke-width="4" d="M12 48c0-23 10-35 32-35s31 14 32 35L56 56l-37-1Z"/><path fill="#fff8e3" stroke="#283443" stroke-width="4" d="M33 16q12-6 25 2l3 28-28 5Z"/><path fill="#536578" stroke="#283443" stroke-width="4" d="M11 49q35-12 65-5l10 10q-9 7-31 4l-41 3Z"/><path fill="#c73c4b" d="m36 34 15-5 4 5-16 5Z"/></svg></div><h3>${esc(trainerName(state, info))}</h3><dl><div data-tip="card:money"><dt>${copy('roster.money')}</dt><dd>${credits(state.money)}</dd></div><div data-tip="card:owned"><dt>${esc(term('dexCaps'))}</dt><dd>${copy('roster.ownedCount', { owned: state.dex?.caught?.length || 0 })}</dd></div><div data-tip="card:time"><dt>${copy('roster.playTime')}</dt><dd>${duration(info.playTime ?? info.day)}</dd></div></dl></div><div class="pk-badge-case"><header>${copy('roster.gymBadges', { gym: term('gym').toUpperCase(), badge: term('badge').toUpperCase() })} <b>${badges.length} / 8</b></header><ol>${GYMS.map((g, i) => `<li class="${badges.includes(g.badge) ? 'won' : ''}" data-tip="kw:badge.${g.id.replace('gym-', '')}" title="${esc(badgeName(g.badge) + ' · ' + personName(g.name))}">${badgeIcon(i, badges.includes(g.badge))}<small>${esc(badgeShortName(g.badge))}</small></li>`).join('')}</ol></div></div><div class="pk-party-tail"><span>${esc(placeLabel(info.place))}</span><div>${state.flags?.champion ? btn('open', esc(term('hallOfFame')), 'hall', { cls: 'pk-chip' }) : ''}${btn('open', copy('roster.adventureNotes'), 'notes', { cls: 'pk-chip' })}${btn('open', copy('roster.wildlifeNotebook'), 'notebook', { cls: 'pk-chip' })}</div></div>`;
}
export function keyItems(state, info) {
  const f = info.field || {},
    list = [['map', itemName('map'), copy('roster.keyMap')]];
  if (state.flags?.parcel)
    list.push([
      'parcel',
      itemName('parcel'),
      copy('roster.keyParcel'),
    ]);
  if (state.flags?.flute)
    list.push([
      'flute',
      itemName('flute'),
      copy('roster.keyFlute'),
    ]);
  if (f.ssTicket)
    list.push(['ticket', itemName('ticket'), copy('roster.keyTicket')]);
  if (f.cut) list.push(['cut', itemName('cut'), copy('roster.keyCut')]);
  if (state.flags?.liftKey) list.push(['lift-key', itemName('lift-key'), copy('roster.keyLiftKey')]);
  if (f.silphScope)
    list.push(['scope', itemName('scope'), copy('roster.keyScope')]);
  if (f.moonFossil && !f.moonRevived)
    list.push([
      'fossil',
      itemName(f.moonFossil === 'helix' ? 'helix' : 'dome'),
      copy('roster.keyFossil'),
    ]);
  if (f.oldAmber && !f.amberRevived)
    list.push(['amber', itemName('amber'), copy('roster.keyAmber')]);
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
              copy('roster.potionUse', { hp: POTION_HEAL }),
              num(qty.potions),
            ],
          ]
        : p === 'balls'
          ? [
              [
                'balls',
                itemName('balls'),
                copy('roster.ballUse'),
                num(qty.balls),
              ],
            ]
          : keyItems(state, info);
  const entry = data.find((v) => v[0] === local.item) || data[0];
  if (local.section === 'use')
    return `<p class="pk-question">${esc(copy('roster.usePotionOn'))}</p><div class="pk-targets">${state.party.map((m, i) => menuRow('heal', `${esc(speciesName(m))} <small>${copy('roster.targetHp', { hp: m.hp, max: m.maxHp })}</small>`, i, { disabled: !m.hp || m.hp >= m.maxHp, extra: i === 0 ? 'data-initial' : '' })).join('')}</div>`;
  return `${tabs(
    'pocket',
    [
      ['items', copy('roster.pocketItemsTab')],
      ['balls', esc(copy('roster.pocketBallsTab'))],
      ['key', copy('roster.pocketKeyTab')],
    ],
    p,
  )}<div class="pk-bag-layout"><div class="pk-pocket-art">${icon(p === 'items' ? 'bag' : p === 'balls' ? 'ball' : 'key')}<strong>${p === 'items' ? copy('roster.pocketItems') : p === 'balls' ? esc(copy('roster.pocketBalls')) : copy('roster.pocketKey')}</strong></div><div class="pk-item-list">${data.map(([id, name, desc, n]) => menuRow('item', `<b>${esc(name)}</b><small>×${n ?? 1}</small>`, id, { cls: id === entry[0] ? 'chosen' : '', extra: id === entry[0] ? 'data-initial' : '' })).join('')}</div></div><div class="pk-item-text"><span>${esc(entry[2])}</span>${entry[0] === 'potions' ? btn('use-item', copy('roster.usePotion'), 'potions', { cls: 'pk-chip', disabled: !qty.potions || !state.party.some((m) => m.hp > 0 && m.hp < m.maxHp) }) : entry[0] === 'map' ? btn('open', copy('roster.useMap'), 'map', { cls: 'pk-chip' }) : entry[0] === 'flute' ? btn('play-flute', copy('roster.useFlute'), undefined, { cls: 'pk-chip' }) : ''}</div>`;
}
export function notesPage(state, info) {
  return `<p class="pk-question">${esc(info.objective || copy('roster.defaultObjective'))}</p>${(info.studies || []).map(([title, hint, done]) => `<div class="pk-noteline">${ball(done ? '' : 'empty')}<span><b>${esc(title)}</b><small>${esc(hint)}</small></span></div>`).join('')}`;
}
