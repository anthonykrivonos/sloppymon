import { BIOMES, GYMS, SHOP, SPECIES } from '../core/content.js';
import { POTION_HEAL } from '../core/state.js';
import {
  action,
  asName,
  COLORS,
  credits,
  dexEntries,
  esc,
  hpBar,
  icon,
  num,
  objectiveOf,
  partnerArt,
  slug,
  speciesName,
  typeBadge,
  typeIcon,
  typeOf,
  visitedSet,
} from './marks.js';

export const pages = {
  journal: ['01', 'Journal', 'Field journal', 'journal'],
  map: ['02', 'Map', 'Regional atlas', 'map'],
  party: ['03', 'Party', 'Traveling party', 'party'],
  guide: ['04', 'Guide', 'Field guide', 'guide'],
  settings: ['05', 'Controls', 'Trail controls', 'settings'],
  shop: ['06', 'Shop', 'Poké Mart', 'bag'],
  box: ['03', 'Storage', 'Storage box', 'box'],
};
export const canonicalPage = (page) =>
  ({
    menu: 'journal',
    dex: 'guide',
    pokedex: 'guide',
    fieldguide: 'guide',
    controls: 'settings',
    help: 'settings',
    options: 'settings',
    storage: 'box',
    mart: 'shop',
    atlas: 'map',
    badges: 'journal',
  })[page] || (pages[page] ? page : 'journal');
const note = (mark, text) => `<div class="fu-note">${icon(mark)}<span>${text}</span></div>`;
const inspect = (name) =>
  action('inspect', 'Inspect 3D model', 'compass', {
    value: name,
    cls: 'fu-light-button',
    title: 'Inspect 3D model',
  });
const meta = (title, value, mark) =>
  `<div class="fu-metric">${icon(mark)}<strong>${value}</strong><small>${esc(title)}</small></div>`;
const tabs = (where, count) =>
  `<div class="fu-subtabs" aria-label="Team lists">${action('sub', 'Party', 'party', { value: 'party', cls: where === 'party' ? 'sel' : '', pressed: where === 'party' })}${action('sub', `Box <small>${count}</small>`, 'box', { value: 'box', cls: where === 'box' ? 'sel' : '', pressed: where === 'box' })}</div>`;
const empty = (mark, title, body) =>
  `<div class="fu-empty">${icon(mark)}<h3>${esc(title)}</h3><p>${esc(body)}</p></div>`;
const titleLine = (left, right = '') =>
  `<div class="fu-line-title"><h3>${esc(left)}</h3><span>${esc(right)}</span></div>`;

function journal(state, info, atlas) {
  const badges = state.badges || [],
    entries = dexEntries(state),
    known = visitedSet(state, info),
    towns = atlas.towns || [],
    b = state.bag || {};
  const badgeCase = GYMS.map((gym, i) => {
    const owns = badges.includes(gym.badge),
      label = gym.badge.replace(/ Badge$/, '');
    return `<li class="fu-medal ${owns ? 'earned' : ''}" title="${esc(`${gym.badge} · ${owns ? 'earned' : gym.city + ' Gym'}`)}" aria-label="${esc(`${gym.badge}, ${owns ? 'earned' : 'not yet earned'}`)}"><span class="fu-medal-mark" style="--element:${COLORS[gym.type] || COLORS.normal}">${icon(typeIcon(gym.type))}</span><small>${esc(label)}</small><em>${String(i + 1).padStart(2, '0')}</em></li>`;
  }).join('');
  return `<div class="fu-journal-objective"><span class="fu-page-overline">${icon('flag')} Current objective</span><p>${esc(objectiveOf(info, state))}</p>${action('map', `Open map ${icon('arrow')}`, null, { cls: 'fu-textbutton' })}</div><div class="fu-metrics">${meta('Towns visited', `${towns.filter((t) => known.has(t.id)).length}<em> / ${towns.length}</em>`, 'pin')}${meta('Species seen', entries.length, 'guide')}${meta('Wallet', credits(state.money), 'bag')}</div>${titleLine('Badge case', `${badges.length} of ${GYMS.length} earned`)}<ol class="fu-badges">${badgeCase}</ol><div class="fu-satchel">${icon('bag')}<strong>Satchel</strong><span>${num(b.balls)} Poké Balls</span><i></i><span>${num(b.potions)} Potions</span>${state.flags?.parcel ? '<i></i><span>Oak’s parcel</span>' : ''}${state.flags?.flute ? '<i></i><span>Poké Flute</span>' : ''}</div>${info.studies?.length ? `<details class="fu-studies"><summary>Field expeditions <small>${info.studies.filter((s) => s[2]).length} / ${info.studies.length}</small></summary>${info.studies.map(([title, hint, done]) => `<article><b>${done ? '✓ ' : ''}${esc(title)}</b><p>${esc(hint)}</p></article>`).join('')}</details>` : ''}`;
}
function party(state, local) {
  const list = state.party || [],
    index = Math.max(0, Math.min(local.member || 0, list.length - 1)),
    m = list[index],
    box = state.box || [];
  if (!m)
    return (
      tabs('party', box.length) +
      empty('party', 'No partners yet', 'Your traveling partners will appear here.')
    );
  const monRows = list
    .map((mon, i) =>
      action(
        'member',
        `<span class="fu-party-art">${partnerArt(mon)}</span><span class="fu-row-copy"><strong>${esc(speciesName(mon))}</strong><span>Lv. ${num(mon.level, 1)}${i === 0 ? ' · Lead partner' : ''}${!mon.hp ? ' · Fainted' : ''}</span></span><small>${num(mon.hp)}/${num(mon.maxHp, 1)} HP</small>`,
        null,
        {
          value: i,
          cls: `fu-mon-row ${i === index ? 'sel' : ''}`,
          pressed: i === index,
          title: `View ${speciesName(mon)}, party member ${i + 1}`,
        },
      ),
    )
    .join('');
  const moves = (m.moves || [])
    .map(
      (v) =>
        `<li><span>${esc(v.name || v)}</span><small>${num(v.pp)} / ${num(v.maxPp ?? v.pp)} PP</small></li>`,
    )
    .join('');
  const details = `<div class="fu-mon-profile" style="--element:${COLORS[typeOf(m)] || COLORS.normal}"><div class="fu-page-overline">Party record · ${String(index + 1).padStart(2, '0')}</div><div class="fu-profile-head"><div><h3>${esc(speciesName(m))}</h3><p>Level ${num(m.level, 1)}${m.status ? ' · ' + esc(asName(m.status)) : ''}</p></div><div class="fu-profile-art">${partnerArt(m)}</div></div><div class="fu-types">${(m.types?.length ? m.types : [typeOf(m)]).map(typeBadge).join('')}</div>${hpBar(m)}${m.xpNext ? `<div class="fu-xp"><small>XP</small><span><i style="width:${Math.max(0, Math.min(100, (num(m.xp) / num(m.xpNext, 1)) * 100))}%"></i></span><em>${num(m.xp)} / ${num(m.xpNext)}</em></div>` : ''}<ul class="fu-moveset">${moves}</ul><div class="fu-profile-actions">${action('lead', index === 0 ? 'Leading the party' : 'Make lead partner', index === 0 ? 'check' : 'flag', { value: index, cls: 'fu-ink-button', disabled: index === 0 || !m.hp })}${action('heal', `Potion ×${num(state.bag?.potions)}`, 'potion', { value: index, cls: 'fu-light-button', disabled: !state.bag?.potions || !m.hp || m.hp >= m.maxHp, title: `Use a Potion on ${speciesName(m)}` })}${inspect(speciesName(m))}</div></div>`;
  return `${tabs('party', box.length)}<div class="fu-party-layout"><div class="fu-party-list">${titleLine('Party slots', `${list.length} / 6`)}${monRows}</div>${details}</div>`;
}
function storage(state, local) {
  const list = state.party || [],
    box = state.box || [],
    ix = Math.min(Math.max(0, local.box || 0), Math.max(0, box.length - 1)),
    selected = box[ix],
    target = local.swap == null ? (list.length < 6 ? -1 : list.length - 1) : Number(local.swap);
  const deposit = `<div class="fu-store-deposit"><div><h3>Deposit a partner</h3><p>Keep at least one battle-ready partner with you.</p></div><div><label class="fu-only" for="fu-deposit">Partner to deposit</label><select class="fu-select" id="fu-deposit" data-fu-select="deposit">${list.map((m, i) => `<option value="${i}"${local.deposit === i ? ' selected' : ''}>${esc(speciesName(m))} · Lv. ${num(m.level)}</option>`).join('')}</select>${action('deposit', 'Deposit', 'box', { value: Math.min(local.deposit || 0, Math.max(0, list.length - 1)), cls: 'fu-light-button', disabled: !list.some((m, i) => i !== (local.deposit || 0) && m.hp > 0) })}</div></div>`;
  if (!selected)
    return (
      tabs('box', box.length) +
      empty(
        'box',
        'Your box is empty',
        'Partners caught with a full party come here. You can also deposit a party member below.',
      ) +
      deposit
    );
  return `${tabs('box', box.length)}<div class="fu-party-layout"><div class="fu-party-list">${titleLine('Stored partners', `${box.length}`)}${box.map((m, i) => action('boxpick', `<span class="fu-party-art">${partnerArt(m)}</span><span class="fu-row-copy"><strong>${esc(speciesName(m))}</strong><span>Lv. ${num(m.level)} · ${num(m.hp)}/${num(m.maxHp)} HP</span></span>`, null, { value: i, cls: `fu-mon-row ${ix === i ? 'sel' : ''}`, pressed: ix === i })).join('')}</div><div class="fu-mon-profile fu-withdraw" style="--element:${COLORS[typeOf(selected)] || COLORS.normal}"><div class="fu-page-overline">Box link · ${String(ix + 1).padStart(2, '0')}</div><div class="fu-profile-head"><div><h3>${esc(speciesName(selected))}</h3><p>Level ${num(selected.level)}</p></div><div class="fu-profile-art">${partnerArt(selected)}</div></div>${hpBar(selected)}<label for="fu-swap">Bring into party</label><select class="fu-select" id="fu-swap" data-fu-select="swap">${list.length < 6 ? `<option value="-1"${target === -1 ? ' selected' : ''}>Use an empty party slot</option>` : ''}${list.map((m, i) => `<option value="${i}"${target === i ? ' selected' : ''}>Swap with ${esc(speciesName(m))} · ${i + 1}</option>`).join('')}</select><div class="fu-profile-actions">${action('withdraw', target < 0 ? 'Withdraw partner' : 'Swap partners', 'swap', { value: ix, cls: 'fu-ink-button' })}${inspect(speciesName(selected))}</div></div></div>${deposit}`;
}
function guide(state, local) {
  const entries = dexEntries(state),
    owned = entries.filter((e) => e.owned).length,
    visible = local.filter === 'caught' ? entries.filter((e) => e.owned) : entries;
  const item = visible.find((e) => slug(e.name) === local.dex) || visible[0],
    spec = item && SPECIES[item.name];
  let detail = '';
  if (item) {
    const habitats = Object.values(BIOMES)
        .filter((b) => b.pool.some(([n, weight]) => n === item.name && weight > 0))
        .map((b) => b.name),
      types = spec?.types || [item.type],
      t = types[0];
    detail = `<div class="fu-dex-detail" style="--element:${COLORS[t] || COLORS.normal}"><div class="fu-profile-head"><div><div class="fu-page-overline">Species record</div><h3>${esc(item.name)}</h3></div><div class="fu-profile-art">${partnerArt({ species: item.name, type: t })}</div></div><div class="fu-types">${types.map(typeBadge).join('')}</div><p><b>${icon('pin')} Habitat</b><span>${esc(habitats.join(' · ') || 'No wild habitat charted.')}</span></p>${spec?.evolution ? `<p><b>${icon('trail')} Next evolution</b><span>${esc(spec.evolution.species)} · Level ${num(spec.evolution.level)}</span></p>` : ''}<div class="fu-record-status">${icon(item.owned ? 'ball' : 'guide')}${item.owned ? 'Caught and cataloged' : 'Observed in the field'}</div><div class="fu-dex-actions">${inspect(item.name)}</div></div>`;
  }
  return `<div class="fu-guide-summary"><div><strong>${entries.length}</strong> species seen <i> / </i> <strong>${owned}</strong> caught</div><div class="fu-subtabs"><button type="button" data-fu="filter" data-val="all" class="${local.filter !== 'caught' ? 'sel' : ''}" aria-pressed="${local.filter !== 'caught'}">All seen</button><button type="button" data-fu="filter" data-val="caught" class="${local.filter === 'caught' ? 'sel' : ''}" aria-pressed="${local.filter === 'caught'}">Caught</button></div></div>${
    !visible.length
      ? empty('guide', 'An unwritten page', 'Encounter new species to add field records here.')
      : `<div class="fu-dex-layout"><div class="fu-dex-list" aria-label="Species">${visible
          .map((e) => {
            const t = SPECIES[e.name]?.types[0] || e.type;
            return action(
              'entry',
              `<span class="fu-dex-mark" style="--element:${COLORS[t] || COLORS.normal}">${partnerArt({ species: e.name, type: t })}</span><strong>${esc(e.name)}</strong>${icon(e.owned ? 'ball' : 'guide', 'fu-record-icon')}`,
              null,
              {
                value: slug(e.name),
                cls: `fu-dex-item ${e === item ? 'sel' : ''}`,
                pressed: e === item,
                title: `${e.name}, ${e.owned ? 'caught' : 'seen'}`,
              },
            );
          })
          .join('')}</div>${detail}</div>`
  }`;
}
function controls(info, local) {
  const muted = !!info.muted,
    reduced = !!info.reduced;
  const kb = (label, keys) =>
    `<div><span>${label}</span><b>${keys.map((k) => `<kbd>${k}</kbd>`).join('<i> / </i>')}</b></div>`;
  return `<div class="fu-options"><button type="button" data-fu="sound" class="fu-option" aria-pressed="${!muted}"><span>${icon(muted ? 'mute' : 'volume')} <b>Game sound</b></span><strong>${muted ? 'Off' : 'On'}</strong></button><button type="button" data-fu="reduced" class="fu-option" aria-pressed="${reduced}"><span>${icon('mountain')} <b>Reduced motion</b></span><strong>${reduced ? 'On' : 'Off'}</strong></button></div>${titleLine('Trail controls')}<div class="fu-key-list">${kb('Move', ['W A S D', '↑ ↓ ← →'])}${kb('Sprint', ['Shift'])}${kb('Look around', ['Drag', 'Q / R'])}${kb('Zoom', ['Scroll'])}${kb('Interact', ['E'])}${kb('Reset camera', ['C'])}${kb('Map / Party / Journal', ['M / P / J'])}${kb('Photo mode', ['V'])}${kb('Battle moves', ['1 – 4'])}${kb('Controls / Close', ['Esc'])}</div>${note('move', 'On touchscreens, slide the movement pad with your left thumb. Drag the scenery to look around; use the right-hand buttons to interact or sprint.')}${local.titleMode ? '' : note('map', 'Use the field tools to open your map, change your party, check the journal, or hide the interface for a photo.')}`;
}
function shop(state) {
  const money = num(state.money),
    bag = state.bag || {};
  return `<div class="fu-shop-summary"><span class="fu-page-overline">${icon('bag')} Trainer wallet</span><strong>${credits(money)}</strong></div><div class="fu-stock">${[
    'balls',
    'potions',
  ]
    .map((key) => {
      const item = SHOP[key],
        price = num(item.price),
        mark = key === 'balls' ? 'ball' : 'potion';
      return `<article><div class="fu-stock-mark ${key}">${icon(mark)}</div><div><h3>${esc(item.name)}</h3><p>${key === 'balls' ? 'Catch a wild Pokémon. A weakened partner is easier to catch.' : `Restore up to ${POTION_HEAL} HP to a conscious partner.`}</p><small>${num(bag[key])} in your bag</small></div>${action('buy', `Buy · ${credits(price)}`, null, { value: key, cls: 'fu-ink-button', disabled: money < price, title: `Buy one ${item.name} for ${credits(price)}` })}</article>`;
    })
    .join('')}</div>`;
}
export function pageBody(page, state, info, local, atlas, mapArt) {
  switch (page) {
    case 'map':
      return mapArt(state, info, local.town);
    case 'party':
      return party(state, local);
    case 'box':
      return storage(state, local);
    case 'guide':
      return guide(state, local);
    case 'settings':
      return controls(info, local);
    case 'shop':
      return shop(state);
    default:
      return journal(state, info, atlas);
  }
}
