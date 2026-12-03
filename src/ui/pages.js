import { SHOP } from '../core/content.js';
import { POTION_HEAL } from '../core/state.js';
import { credits } from './marks.js';
import { hallPage } from './hall-record.js';
import { dayCarePage } from './daycare.js';
import { notebookPage } from './trail-notebook.js';
import { controlHints } from './control-hints.js';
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
  placeLabel,
  duration,
} from './handheld.js';
import { itemName, term } from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
import { copy as systemCopy } from '../locales/system/index.js';
import { partyPage, trainerPage, bagPage, dexPage, notesPage, inspect } from './roster.js';
// [0, '', title]: the title is read from the catalogs when asked for, so it follows them.
const titled = (title) => Object.defineProperty([0, ''], 2, { get: title, enumerable: true });
export const pages = {
  party: titled(() => copy('pages.party')),
  guide: titled(() => term('dex')),
  bag: titled(() => copy('pages.bag')),
  card: titled(() => term('trainerCard')),
  hall: titled(() => term('hallOfFame')),
  map: titled(() => itemName('map')),
  box: titled(() => term('storageSystem')),
  shop: titled(() => term('mart')),
  daycare: titled(() => copy('pages.daycare')),
  settings: titled(() => copy('pages.settings')),
  credits: titled(() => copy('pages.credits')),
  notices: titled(() => copy('pages.notices')),
  save: titled(() => copy('pages.save')),
  notes: titled(() => copy('pages.notes')),
  notebook: titled(() => copy('pages.notebook')),
};
const keyline = (k, v) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
export const legendRows = (touch) =>
  controlHints(touch)
    .legend.map(([a, b]) => keyline(a, b))
    .join('');
function savePage(state, info) {
  return `<p class="pk-question">${systemCopy('save.question')}</p><dl class="pk-save-summary">${keyline(systemCopy('save.player'), trainerName(state, info))}${keyline(systemCopy('save.location'), placeLabel(info.place))}${keyline(systemCopy('save.badges'), state.badges?.length || 0)}${keyline(term('dexCaps'), systemCopy('save.owned', { owned: state.dex?.caught?.length || 0 }))}${keyline(systemCopy('save.time'), duration(info.playTime ?? info.day))}</dl><div class="pk-save-choices">${menuRow('save-now', systemCopy('save.yes'), undefined, { extra: 'data-initial' })}${menuRow('back', systemCopy('save.no'))}</div>`;
}
function options(info, local) {
  const opt = (label, op, values, current) =>
    `<fieldset class="pk-option"><legend>${esc(label)}</legend><div>${values.map(([value, n]) => btn(op, n, value, { cls: 'pk-chip ' + (value === current ? 'on' : ''), pressed: value === current })).join('')}</div></fieldset>`;
  return `${opt(
    copy('options.textSpeed'),
    'speed',
    [
      ['slow', copy('options.speedSlow')],
      ['normal', copy('options.speedNormal')],
      ['fast', copy('options.speedFast')],
      ['instant', copy('options.speedInstant')],
    ],
    info.textSpeed || 'normal',
  )}${opt(
    itemName('Exp. Share'),
    'exp-share',
    [['on', copy('options.expShareOn')], ['off', copy('options.expShareOff')]],
    info.expShare === false ? 'off' : 'on',
  )}<p class="pk-footnote">${esc(copy('options.expShareNote'))}</p>${opt(
    copy('options.sound'),
    'audio',
    [
      ['on', copy('options.soundOn')],
      ['off', copy('options.soundOff')],
    ],
    info.muted ? 'off' : 'on',
  )}${opt(
    copy('options.streamButton'),
    'stream-button',
    [
      ['on', copy('options.streamButtonOn')],
      ['off', copy('options.streamButtonOff')],
    ],
    info.streamButton ? 'on' : 'off',
  )}<p class="pk-footnote">${esc(copy('options.streamButtonNote'))}</p>${opt(
    copy('tips.hintsLabel'),
    'hints',
    [
      ['on', copy('tips.hintsOn')],
      ['off', copy('tips.hintsOff')],
    ],
    info.hints ? 'on' : 'off',
  )}<p class="pk-footnote">${esc(copy('tips.hintsNote'))}</p><div class="pk-tools">${btn('legend', `${icon('key')} ${local.section === 'keys' ? copy('options.hideControls') : copy('options.controls')}`, undefined, { cls: 'pk-chip' })}${!local.titleMode ? btn('photo', `${icon('camera')} ${copy('options.photoMode')}`, undefined, { cls: 'pk-chip' }) : ''}${btn('open', copy('options.credits'), 'credits', { cls: 'pk-chip' })}</div>${
    local.section === 'keys' ? `<dl class="pk-key-legend">${legendRows(info.touchHints)}</dl>` : ''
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
          title: copy('storage.slotTitle', { slot: j + 1, species: speciesName(mon), level: mon.level }),
          extra: k === ix ? 'data-initial' : '',
        })
      : `<span class="pk-cell empty" aria-label="${copy('storage.emptySlot', { slot: j + 1 })}"><i></i></span>`;
  }).join('');
  return `<div class="pk-pc-layout"><div class="pk-pc-box"><header>${btn('pc-page', '◀', -1, { disabled: pg === 0, title: copy('storage.previousBox') })}<strong>${copy('storage.boxNumber', { number: String(pg + 1).padStart(2, '0') })}</strong>${btn('pc-page', '▶', 1, { disabled: pg + 1 >= pages, title: copy('storage.nextBox') })}</header><div class="pk-box-grid" data-cols="6" aria-label="${copy('storage.slotsLabel')}">${cells}</div><p>${m ? copy('storage.chosen', { species: `<b>${esc(speciesName(m))}</b>`, level: num(m.level), hp: num(m.hp), max: num(m.maxHp) }) : esc(copy('storage.emptyBox'))}</p></div><div class="pk-pc-party"><h3>${copy('storage.party')} <small>${party.length}/6</small></h3>${party.map((mon, i) => menuRow('pc-party', `<span class="pk-pc-mini">${partnerArt(mon)}</span><b>${esc(speciesName(mon))}</b>`, i, { cls: i === target ? 'chosen' : '' })).join('')}</div></div><div class="pk-pc-transfer"><div><label for="fu-deposit">${copy('storage.depositLabel')}</label><select id="fu-deposit" data-fu-select="deposit">${party.map((mon, i) => `<option value="${i}"${i === target ? ' selected' : ''}>${esc(copy('storage.depositOption', { species: speciesName(mon), level: num(mon.level) }))}</option>`).join('')}</select>${btn('deposit', copy('storage.deposit'), target, { cls: 'pk-chip', disabled: !party.some((mon, i) => i !== target && mon.hp > 0) })}</div>${m ? `<div><label for="fu-pc-target">${esc(copy('storage.withdrawLabel', { species: speciesName(m) }))}</label><select id="fu-pc-target" data-fu-select="swap">${party.length < 6 ? `<option value="-1"${local.swap == null || local.swap === -1 ? ' selected' : ''}>${copy('storage.emptyPartySlot')}</option>` : ''}${party.map((mon, i) => `<option value="${i}"${(local.swap ?? (party.length < 6 ? -1 : 5)) === i ? ' selected' : ''}>${esc(copy('storage.swapWith', { species: speciesName(mon) }))}</option>`).join('')}</select>${btn('withdraw', party.length < 6 && (local.swap == null || local.swap < 0) ? copy('storage.withdraw') : copy('storage.swap'), ix, { cls: 'pk-chip' })}</div>` : ''}</div>`;
}
function shopQuote(state, local) {
  const cash = num(state.money),
    key = local.stock || 'balls',
    item = SHOP[key],
    max = Math.min(99, Math.floor(cash / item.price)),
    qty = clamp(local.qty || 1, 1, Math.max(1, max));
  return { cash, key, item, max, qty };
}
// Keep both steppers and the live quantity mounted, including at either limit.
// A second confirm on '+' must never land on the adjacent BUY button.
export function changeQuantity(body, state, local, delta) {
  const { item, max, qty } = shopQuote(state, local),
    next = clamp(qty + delta, 1, Math.max(1, max));
  if (!max || next === qty) return false;
  local.qty = next;
  body.querySelector('.pk-quantity output').textContent = '×' + next;
  body.querySelector('[data-fu=qty][data-val="-1"]').setAttribute('aria-disabled', next <= 1);
  body.querySelector('[data-fu=qty][data-val="1"]').setAttribute('aria-disabled', next >= max);
  body.querySelector('.pk-total b').textContent = credits(item.price * next);
  body.querySelector('[data-fu=buy]').textContent = copy('shop.buyQuantity', { quantity: next });
  return true;
}
function shop(state, local) {
  const { cash, key, item, max, qty } = shopQuote(state, local),
    where = local.section || '';
  let content = '';
  if (!where) {
    content = `<p class="pk-question">${copy('shop.welcome')}</p><div class="pk-shop-list">${menuRow('shop-stock', copy('shop.buy'), undefined, { extra: 'data-initial' })}${menuRow('close', copy('shop.quit'))}</div>`;
  } else if (where === 'stock') {
    content = `<p class="pk-question">${copy('shop.whichItem')}</p><div class="pk-shop-list">${Object.entries(
      SHOP,
    )
      .map(([k, v]) =>
        menuRow(
          'stock',
          `${icon(k === 'balls' ? 'ball' : 'potion')} <b>${esc(itemName(k))}</b> <small>${credits(v.price)}</small>`,
          k,
          { disabled: cash < v.price, extra: k === key ? 'data-initial' : '' },
        ),
      )
      .join('')}${menuRow('back', copy('shop.stockCancel'))}</div>`;
  } else {
    content = `<div class="pk-product"><div>${icon(key === 'balls' ? 'ball' : 'potion')}</div><span><strong>${esc(itemName(key))}</strong><small>${key === 'balls' ? esc(copy('shop.ballBlurb')) : copy('shop.potionBlurb', { hp: POTION_HEAL })}</small></span></div><div class="pk-quantity"><span>${copy('shop.howMany')}</span>${btn('qty', '−', -1, { cls: 'pk-chip', extra: `aria-disabled="${qty <= 1}" aria-describedby="pk-qty"`, title: copy('shop.decrease') })}<output id="pk-qty" aria-label="${copy('shop.quantityLabel')}" aria-live="polite" aria-atomic="true">×${qty}</output>${btn('qty', '+', 1, { cls: 'pk-chip', extra: `aria-disabled="${qty >= max}" aria-describedby="pk-qty"`, title: copy('shop.increase') })}</div><p class="pk-total">${copy('shop.total')} <b>${credits(item.price * qty)}</b></p><div class="pk-tools">${btn('buy', copy('shop.buyQuantity', { quantity: qty }), key, { cls: 'pk-chip', disabled: max < 1, extra: 'data-initial' })}${btn('back', copy('shop.quantityCancel'), undefined, { cls: 'pk-chip' })}</div>`;
  }
  return `<div class="pk-shop-money">${copy('shop.money')} <strong>${credits(cash)}</strong></div>${content}`;
}
export function pageBody(page, state, info, local, atlas, mapArt) {
  switch (page) {
    case 'party':
      return (
        partyPage(state, local) +
        (state.dayCare && !local.section
          ? `<p class="pk-footnote" data-tip="guest:">${esc(copy('pages.dayCareGuest', { species: speciesName(state.dayCare.mon) }))}</p>`
          : '')
      );
    case 'guide':
      return dexPage(state, local);
    case 'bag':
      return bagPage(state, info, local);
    case 'card':
      return trainerPage(state, info, local);
    case 'hall':
      return hallPage(state, info);
    case 'notes':
      return notesPage(state, info);
    case 'notebook':
      return notebookPage(info);
    case 'map':
      return mapArt(state, info, local.town);
    case 'box':
      return storage(state, local);
    case 'daycare':
      return dayCarePage(state, local);
    case 'shop':
      return shop(state, local);
    case 'credits':
      return `<article class="pk-credits"><h3>${esc(term('sloppymon'))}</h3><p>${esc(copy('credits.about'))}</p><dl>${keyline(copy('credits.engine'), copy('credits.engineCredit'))}${keyline(copy('credits.characterGeometry'), copy('credits.characterCredit'))}${keyline(copy('credits.elevations'), copy('credits.elevationsCredit'))}${keyline(copy('credits.cliffRelief'), copy('credits.cliffCredit'))}</dl><p>${esc(copy('credits.trademarks'))}</p>${menuRow('open', copy('credits.fullNotices'), 'notices')}</article>`;
    case 'notices':
      // The paragraphs of public/NOTICE.txt, read from the system catalog so that the names in
      // them follow the names catalog. The file itself ships beside the game as before.
      return `<article class="pk-notices">${[
        systemCopy('notices.heading'),
        systemCopy('notices.fanProject'),
        systemCopy('notices.terrain'),
        systemCopy('notices.engine'),
        systemCopy('notices.mitTitle'),
        systemCopy('notices.mitCopyright'),
        systemCopy('notices.mitGrant'),
        systemCopy('notices.mitCondition'),
        systemCopy('notices.mitWarranty'),
      ]
        .map((p) => `<p>${esc(p)}</p>`)
        .join('')}</article>`;
    case 'save':
      return savePage(state, info);
    case 'settings':
      return options(info, local);
    default:
      return '';
  }
}
