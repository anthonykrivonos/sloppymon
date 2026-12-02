import { SHOP } from '../core/content.js';
import notices from '../../public/NOTICE.txt' with { type: 'text' };
import { enhancedEvents } from '../presentation/event-edition.js';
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
import { partyPage, trainerPage, bagPage, dexPage, notesPage, inspect } from './roster.js';
export const pages = {
  party: [0, '', 'Traveling party'],
  guide: [0, '', 'Pokédex'],
  bag: [0, '', 'Bag'],
  card: [0, '', 'Trainer Card'],
  hall: [0, '', 'Hall of Fame'],
  map: [0, '', 'Town Map'],
  box: [0, '', 'Pokémon Storage System'],
  shop: [0, '', 'Poké Mart'],
  daycare: [0, '', 'Route 5 Day Care'],
  settings: [0, '', 'Options'],
  credits: [0, '', 'Credits'],
  notices: [0, '', 'Full notices'],
  save: [0, '', 'Save'],
  notes: [0, '', 'Adventure notes'],
  notebook: [0, '', 'Wildlife notebook'],
};
const keyline = (k, v) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
export const legendRows = (touch) =>
  controlHints(touch)
    .legend.map(([a, b]) => keyline(a, b))
    .join('');
function savePage(state, info) {
  return `<p class="pk-question">Would you like to save your game?</p><dl class="pk-save-summary">${keyline('PLAYER', trainerName(state, info))}${keyline('LOCATION', placeLabel(info.place))}${keyline('BADGES', state.badges?.length || 0)}${keyline('POKéDEX', `${state.dex?.caught?.length || 0} owned`)}${keyline('TIME', duration(info.playTime ?? info.day))}</dl><div class="pk-save-choices">${menuRow('save-now', 'YES', undefined, { extra: 'data-initial' })}${menuRow('back', 'NO')}</div>`;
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
    'Exp. Share',
    'exp-share',
    [['on', 'On'], ['off', 'Off']],
    info.expShare === false ? 'off' : 'on',
  )}<p class="pk-footnote">On: healthy party members also earn XP when they sit out. Off: only Pokémon that fought that opponent earn XP.</p>${opt(
    'Battle animations',
    'anim',
    [
      ['on', 'On'],
      ['off', 'Off'],
    ],
    info.reduced ? 'off' : 'on',
  )}${opt(
    'Event scenes',
    'event-edition',
    [
      ['off', 'Standard'],
      ['on', 'Enhanced'],
    ],
    enhancedEvents() ? 'on' : 'off',
  )}<p class="pk-footnote">Enhanced adds SloppyMon’s optional diagonal battle intros, evolution scenes and ball-release detail.</p>${opt(
    'Sound',
    'audio',
    [
      ['on', 'On'],
      ['off', 'Off'],
    ],
    info.muted ? 'off' : 'on',
  )}<fieldset class="pk-option"><legend>Music source</legend><p>${info.packCount ? `${num(info.packCount)} local cues; all others use the stand-in.` : 'Built-in synthesized stand-in; not cartridge audio.'}</p><div>${btn('music-files', 'Choose local cue pack', undefined, { cls: 'pk-chip' })}${info.packCount ? btn('music-reset', 'Use built-in', undefined, { cls: 'pk-chip' }) : ''}</div><small role="status">${esc(info.packMessage || 'Select your rights-cleared WAVs and JSON together. No upload; this tab only.')}</small></fieldset><div class="pk-tools">${btn('legend', `${icon('key')} ${local.section === 'keys' ? 'Hide controls' : 'Controls'}`, undefined, { cls: 'pk-chip' })}${!local.titleMode ? btn('photo', `${icon('camera')} Photo mode`, undefined, { cls: 'pk-chip' }) : ''}${btn('open', 'Credits', 'credits', { cls: 'pk-chip' })}</div>${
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
          title: `Slot ${j + 1}: ${speciesName(mon)}, level ${mon.level}`,
          extra: k === ix ? 'data-initial' : '',
        })
      : `<span class="pk-cell empty" aria-label="Empty slot ${j + 1}"><i></i></span>`;
  }).join('');
  return `<div class="pk-pc-layout"><div class="pk-pc-box"><header>${btn('pc-page', '◀', -1, { disabled: pg === 0, title: 'Previous box' })}<strong>BOX ${String(pg + 1).padStart(2, '0')}</strong>${btn('pc-page', '▶', 1, { disabled: pg + 1 >= pages, title: 'Next box' })}</header><div class="pk-box-grid" data-cols="6" aria-label="Storage slots">${cells}</div><p>${m ? `<b>${esc(speciesName(m))}</b> · Lv. ${num(m.level)} · ${num(m.hp)} / ${num(m.maxHp)} HP` : 'No Pokémon in this box.'}</p></div><div class="pk-pc-party"><h3>PARTY <small>${party.length}/6</small></h3>${party.map((mon, i) => menuRow('pc-party', `<span class="pk-pc-mini">${partnerArt(mon)}</span><b>${esc(speciesName(mon))}</b>`, i, { cls: i === target ? 'chosen' : '' })).join('')}</div></div><div class="pk-pc-transfer"><div><label for="fu-deposit">Deposit from your party</label><select id="fu-deposit" data-fu-select="deposit">${party.map((mon, i) => `<option value="${i}"${i === target ? ' selected' : ''}>${esc(speciesName(mon))} · Lv. ${num(mon.level)}</option>`).join('')}</select>${btn('deposit', 'DEPOSIT', target, { cls: 'pk-chip', disabled: !party.some((mon, i) => i !== target && mon.hp > 0) })}</div>${m ? `<div><label for="fu-pc-target">Withdraw ${esc(speciesName(m))}</label><select id="fu-pc-target" data-fu-select="swap">${party.length < 6 ? `<option value="-1"${local.swap == null || local.swap === -1 ? ' selected' : ''}>Empty party slot</option>` : ''}${party.map((mon, i) => `<option value="${i}"${(local.swap ?? (party.length < 6 ? -1 : 5)) === i ? ' selected' : ''}>Swap with ${esc(speciesName(mon))}</option>`).join('')}</select>${btn('withdraw', party.length < 6 && (local.swap == null || local.swap < 0) ? 'WITHDRAW' : 'SWAP', ix, { cls: 'pk-chip' })}</div>` : ''}</div>`;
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
  body.querySelector('[data-fu=buy]').textContent = 'BUY ×' + next;
  return true;
}
function shop(state, local) {
  const { cash, key, item, max, qty } = shopQuote(state, local),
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
          `${icon(k === 'balls' ? 'ball' : 'potion')} <b>${esc(itemName(k))}</b> <small>${credits(v.price)}</small>`,
          k,
          { disabled: cash < v.price, extra: k === key ? 'data-initial' : '' },
        ),
      )
      .join('')}${menuRow('back', 'CANCEL')}</div>`;
  } else {
    content = `<div class="pk-product"><div>${icon(key === 'balls' ? 'ball' : 'potion')}</div><span><strong>${esc(itemName(key))}</strong><small>${key === 'balls' ? 'For catching wild Pokémon.' : `Restores up to ${POTION_HEAL} HP.`}</small></span></div><div class="pk-quantity"><span>How many?</span>${btn('qty', '−', -1, { cls: 'pk-chip', extra: `aria-disabled="${qty <= 1}" aria-describedby="pk-qty"`, title: 'Decrease quantity' })}<output id="pk-qty" aria-label="Quantity" aria-live="polite" aria-atomic="true">×${qty}</output>${btn('qty', '+', 1, { cls: 'pk-chip', extra: `aria-disabled="${qty >= max}" aria-describedby="pk-qty"`, title: 'Increase quantity' })}</div><p class="pk-total">Total <b>${credits(item.price * qty)}</b></p><div class="pk-tools">${btn('buy', `BUY ×${qty}`, key, { cls: 'pk-chip', disabled: max < 1, extra: 'data-initial' })}${btn('back', 'CANCEL', undefined, { cls: 'pk-chip' })}</div>`;
  }
  return `<div class="pk-shop-money">MONEY <strong>${credits(cash)}</strong></div>${content}`;
}
export function pageBody(page, state, info, local, atlas, mapArt) {
  switch (page) {
    case 'party':
      return (
        partyPage(state, local) +
        (state.dayCare && !local.section
          ? `<p class="pk-footnote">${esc(speciesName(state.dayCare.mon))} is staying at the Route 5 Day Care.</p>`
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
      return `<article class="pk-credits"><h3>${esc(term('sloppymon'))}</h3><p>An unofficial, non-commercial Kanto fan adventure. The interface, text, synthesized score and sound effects are original implementations.</p><dl>${keyline('3D engine', 'Three.js authors · MIT')}${keyline('Character geometry', 'MakeHuman community · CC0')}${keyline('Mountain elevations', 'USGS · 3DEP')}${keyline('Cliff relief', 'Amal Kumar · Poly Haven · CC0')}</dl><p>Pokémon names, designs and trademarks belong to their respective owners. This project is not endorsed by the rights holders.</p>${menuRow('open', 'FULL NOTICES', 'notices')}</article>`;
    case 'notices':
      return `<article class="pk-notices">${notices
        .trim()
        .split(/\n\s*\n/)
        .map((p) => `<p>${esc(p.replace(/\s+/g, ' '))}</p>`)
        .join('')}</article>`;
    case 'save':
      return savePage(state, info);
    case 'settings':
      return options(info, local);
    default:
      return '';
  }
}
