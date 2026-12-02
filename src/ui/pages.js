import { SHOP } from '../core/content.js';
import { POTION_HEAL } from '../core/state.js';
import { credits } from './marks.js';
import {
  ball,
  btn,
  menuRow,
  esc,
  icon,
  num,
  clamp,
  partnerArt,
  speciesName,
  trainerName,
  labelOf,
  duration,
} from './handheld.js';
import { partyPage, trainerPage, bagPage, dexPage, notesPage, inspect } from './roster.js';
export const pages = {
  party: [0, '', 'Traveling party'],
  guide: [0, '', 'Sloppydex'],
  bag: [0, '', 'Bag'],
  card: [0, '', 'Trainer Card'],
  map: [0, '', 'Town Map'],
  box: [0, '', 'Sloppymon Storage System'],
  shop: [0, '', 'Sloppy Mart'],
  settings: [0, '', 'Options'],
  save: [0, '', 'Save'],
  notes: [0, '', 'Adventure notes'],
};
const keyline = (k, v) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
function savePage(state, info) {
  return `<p class="pk-question">Would you like to save your game?</p><dl class="pk-save-summary">${keyline('PLAYER', trainerName(state, info))}${keyline('LOCATION', labelOf(info.place))}${keyline('BADGES', state.badges?.length || 0)}${keyline('SloppyDEX', `${state.dex?.caught?.length || 0} owned`)}${keyline('TIME', duration(info.playTime ?? info.day))}</dl><div class="pk-save-choices">${menuRow('save-now', 'YES', undefined, { extra: 'data-initial' })}${menuRow('back', 'NO')}</div>`;
}
function options(info, local) {
  const opt = (label, op, values, current) =>
    `<fieldset class="pk-option"><legend>${esc(label)}</legend><div>${values.map(([value, n]) => btn(op, n, value, { cls: 'pk-chip ' + (value === current ? 'on' : ''), pressed: value === current })).join('')}</div></fieldset>`;
  return `${opt(
    'Text speed',
    'speed',
    [
      ['slow', 'Slow'],
      ['normal', 'Normal'],
      ['fast', 'Fast'],
      ['instant', 'Instant'],
    ],
    info.textSpeed || 'normal',
  )}${opt(
    'Battle animations',
    'anim',
    [
      ['on', 'On'],
      ['off', 'Off'],
    ],
    info.reduced ? 'off' : 'on',
  )}${opt(
    'Sound',
    'audio',
    [
      ['on', 'On'],
      ['off', 'Off'],
    ],
    info.muted ? 'off' : 'on',
  )}<div class="pk-tools">${btn('legend', `${icon('key')} ${local.section === 'keys' ? 'Hide controls' : 'Controls'}`, undefined, { cls: 'pk-chip' })}${!local.titleMode ? btn('photo', `${icon('camera')} Photo mode`, undefined, { cls: 'pk-chip' }) : ''}</div>${
    local.section === 'keys'
      ? `<dl class="pk-key-legend">${[
          ['Move / choose', 'WASD / arrows'],
          ['Interact', 'E'],
          ['Confirm', 'Enter / Z / Space'],
          ['Back', 'Esc / X / Backspace'],
          ['Start menu', 'Enter / Esc'],
          ['Run', 'Hold Shift'],
          ['Camera', 'Drag / scroll'],
          ['Town Map / Party', 'M / P'],
          ['Photo mode', 'V / F'],
          ['Touch', 'Left pad: move · A: interact · B: run'],
        ]
          .map(([a, b]) => keyline(a, b))
          .join('')}</dl>`
      : ''
  }`;
}
function storage(state, local) {
  const party = state.party || [],
    box = state.box || [],
    size = 18,
    pages = Math.max(1, Math.ceil(box.length / size)),
    pg = clamp(local.pcPage || 0, 0, pages - 1),
    ix = clamp(local.box || 0, 0, Math.max(0, box.length - 1)),
    target = clamp(local.deposit || 0, 0, Math.max(0, party.length - 1)),
    m = box[ix];
  const cells = Array.from({ length: size }, (_, j) => {
    const k = pg * size + j,
      mon = box[k];
    return mon
      ? btn('boxpick', partnerArt(mon), k, {
          cls: 'pk-cell ' + (k === ix ? 'chosen' : ''),
          title: `Slot ${j + 1}: ${speciesName(mon)}, level ${mon.level}`,
          extra: k === ix ? 'data-initial' : '',
        })
      : `<span class="pk-cell empty" aria-label="Empty slot ${j + 1}"><i></i></span>`;
  }).join('');
  return `<div class="pk-pc-layout"><div class="pk-pc-box"><header>${btn('pc-page', '◀', -1, { disabled: pg === 0, title: 'Previous box' })}<strong>BOX ${String(pg + 1).padStart(2, '0')}</strong>${btn('pc-page', '▶', 1, { disabled: pg + 1 >= pages, title: 'Next box' })}</header><div class="pk-box-grid" data-cols="6" aria-label="Storage slots">${cells}</div><p>${m ? `<b>${esc(m.species)}</b> · Lv. ${num(m.level)} · ${num(m.hp)} / ${num(m.maxHp)} HP` : 'No Sloppymon in this box.'}</p></div><div class="pk-pc-party"><h3>PARTY <small>${party.length}/6</small></h3>${party.map((mon, i) => menuRow('pc-party', `<span class="pk-pc-mini">${partnerArt(mon)}</span><b>${esc(mon.species)}</b>`, i, { cls: i === target ? 'chosen' : '' })).join('')}</div></div><div class="pk-pc-transfer"><div><label for="fu-deposit">Deposit from your party</label><select id="fu-deposit" data-fu-select="deposit">${party.map((mon, i) => `<option value="${i}"${i === target ? ' selected' : ''}>${esc(mon.species)} · Lv. ${num(mon.level)}</option>`).join('')}</select>${btn('deposit', 'DEPOSIT', target, { cls: 'pk-chip', disabled: !party.some((mon, i) => i !== target && mon.hp > 0) })}</div>${m ? `<div><label for="fu-pc-target">Withdraw ${esc(m.species)}</label><select id="fu-pc-target" data-fu-select="swap">${party.length < 6 ? `<option value="-1"${local.swap == null || local.swap === -1 ? ' selected' : ''}>Empty party slot</option>` : ''}${party.map((mon, i) => `<option value="${i}"${(local.swap ?? (party.length < 6 ? -1 : 5)) === i ? ' selected' : ''}>Swap with ${esc(mon.species)}</option>`).join('')}</select>${btn('withdraw', party.length < 6 && (local.swap == null || local.swap < 0) ? 'WITHDRAW' : 'SWAP', ix, { cls: 'pk-chip' })}</div>` : ''}</div>`;
}
function shop(state, local) {
  const cash = num(state.money),
    key = local.stock || 'balls',
    item = SHOP[key],
    max = Math.min(99, Math.floor(cash / item.price)),
    qty = clamp(local.qty || 1, 1, Math.max(1, max)),
    where = local.section || '';
  let content = '';
  if (!where) {
    content = `<p class="pk-question">Welcome! How can I help you?</p><div class="pk-shop-list">${menuRow('shop-stock', 'BUY', undefined, { extra: 'data-initial' })}${menuRow('close', 'QUIT')}</div>`;
  } else if (where === 'stock') {
    content = `<p class="pk-question">Which item would you like?</p><div class="pk-shop-list">${Object.entries(
      SHOP,
    )
      .map(([k, v]) =>
        menuRow(
          'stock',
          `${icon(k === 'balls' ? 'ball' : 'potion')} <b>${esc(v.name)}</b> <small>${credits(v.price)}</small>`,
          k,
          { disabled: cash < v.price, extra: k === key ? 'data-initial' : '' },
        ),
      )
      .join('')}${menuRow('back', 'CANCEL')}</div>`;
  } else {
    content = `<div class="pk-product"><div>${icon(key === 'balls' ? 'ball' : 'potion')}</div><span><strong>${esc(item.name)}</strong><small>${key === 'balls' ? 'For catching wild Sloppymon.' : `Restores up to ${POTION_HEAL} HP.`}</small></span></div><div class="pk-quantity"><span>How many?</span>${btn('qty', '−', -1, { cls: 'pk-chip', disabled: qty <= 1, title: 'Decrease quantity' })}<b>×${qty}</b>${btn('qty', '+', 1, { cls: 'pk-chip', disabled: qty >= max, title: 'Increase quantity' })}</div><p class="pk-total">Total <b>${credits(item.price * qty)}</b></p><div class="pk-tools">${btn('buy', `BUY ×${qty}`, key, { cls: 'pk-chip', disabled: max < 1, extra: 'data-initial' })}${btn('back', 'CANCEL', undefined, { cls: 'pk-chip' })}</div>`;
  }
  return `<div class="pk-shop-money">MONEY <strong>${credits(cash)}</strong></div>${content}`;
}
export function pageBody(page, state, info, local, atlas, mapArt) {
  switch (page) {
    case 'party':
      return partyPage(state, local);
    case 'guide':
      return dexPage(state, local);
    case 'bag':
      return bagPage(state, info, local);
    case 'card':
      return trainerPage(state, info, local);
    case 'notes':
      return notesPage(state, info);
    case 'map':
      return mapArt(state, info, local.town);
    case 'box':
      return storage(state, local);
    case 'shop':
      return shop(state, local);
    case 'save':
      return savePage(state, info);
    case 'settings':
      return options(info, local);
    default:
      return '';
  }
}
