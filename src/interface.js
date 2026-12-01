import './interface.css';
import {
  action,
  asName,
  clamp,
  COLORS,
  esc,
  hpBar,
  icon,
  num,
  objectiveOf,
  parkMark,
  partnerArt,
  slug,
  speciesName,
  typeIcon,
  typeOf,
} from './ui/marks.js';
import { createAtlasArt } from './ui/atlas.js';
import { canonicalPage, pageBody, pages } from './ui/pages.js';

const pad = (n) => String(n).padStart(2, '0');
const placeName = (area) =>
  typeof area === 'string' ? area : area?.name || area?.town?.name || area?.label || 'Pallet Town';
const asText = (text) =>
  Array.isArray(text)
    ? text.map(asText).join(' ')
    : typeof text === 'object' && text
      ? String(text.text ?? text.message ?? '')
      : String(text ?? '');
const keycap = (s) => `<kbd>${esc(s)}</kbd>`;
const tool = (op, mark, label, key) =>
  action(op, `<span>${esc(label)}</span>${key ? keycap(key) : ''}`, mark, {
    cls: 'fu-dock-button',
    title: `Open ${label.toLowerCase()}${key ? ` (${key})` : ''}`,
  });
const focusSelector = 'button:not(:disabled),select:not(:disabled),[tabindex="0"]';
const own = (object, prop) => Object.prototype.hasOwnProperty.call(object, prop);
const initial = Object.freeze({ party: [], box: [], badges: [], bag: {}, player: null });
const safeFocus = (el) => {
  if (!el || !el.isConnected || el.disabled) return;
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus?.();
  }
};

function titleMarkup() {
  return `<div class="fu-title-wash" aria-hidden="true"></div><div class="fu-title-top"><div class="fu-imprint">${parkMark()}<span><strong>FIELD ATLAS</strong><small>KANTO EXPEDITIONS</small></span></div><div class="fu-title-tools">${action('help', '<span>Controls</span>', 'key', { cls: 'fu-title-tool', title: 'Open controls and settings' })}<span class="fu-title-sound-slot"></span></div></div>
 <div class="fu-title-copy"><p class="fu-series"><i></i>KANTO FIELD SERIES <b>•</b> 01</p><h1 aria-label="Pokémon Yellow"><span class="fu-word-poke" aria-hidden="true">Pokémon</span><span class="fu-word-yellow" aria-hidden="true">Yellow<svg class="fu-title-flash" viewBox="0 0 31 46" fill="none"><path d="M22 1 3 25h12l-7 19L29 17H17z" fill="currentColor"/></svg></span></h1><p class="fu-title-deck">An open-world journey through Kanto,<br class="fu-title-break"> with Pikachu at your side.</p><div class="fu-start-actions"></div></div>
 <footer class="fu-title-foot"><span><i></i> UNOFFICIAL FAN ADVENTURE</span><div>${icon('pin')}<span>PALLET TOWN <b>/</b> KANTO</span></div></footer>`;
}
function fieldMarkup() {
  return `<div class="fu-field-nw"><div class="fu-location"><span class="fu-location-sign">${icon('compass')}</span><div><small>YOUR LOCATION</small><strong class="fu-place">Pallet Town</strong></div></div><section class="fu-objective"><button type="button" class="fu-objective-trigger" data-fu="objective" aria-controls="fu-objective-copy">${icon('flag')}<span>Objective</span>${icon('down', 'fu-objective-chevron')}</button><p id="fu-objective-copy"></p></section></div>
 <div class="fu-utilities"><span class="fu-badge-slot"></span><span class="fu-sound-slot"></span>${action('photo', '', 'camera', { cls: 'fu-util', title: 'Enter photo mode' })}</div>
 <div class="fu-lead-slot"></div><nav class="fu-dock" aria-label="Field tools">${tool('map', 'map', 'Map', 'M')}${tool('party', 'party', 'Party', 'P')}${tool('journal', 'journal', 'Journal', 'J')}</nav>
 <button type="button" data-fu="interact" class="fu-prompt" hidden>${keycap('E')}<span></span>${icon('arrow')}</button>
 <div class="fu-touch-controls"><div class="fu-stick" aria-hidden="true"><i class="fu-stick-mark n"></i><i class="fu-stick-mark e"></i><i class="fu-stick-mark s"></i><i class="fu-stick-mark w"></i><span></span></div><div class="fu-touch-actions"><button class="fu-touch-run" type="button" aria-label="Hold to sprint" title="Hold to sprint">${icon('run')}</button>${action('interact', icon('speech'), null, { cls: 'fu-touch-e', title: 'Interact' })}</div></div>`;
}
function panelHeader(page) {
  const [n, , name, mark] = pages[page] || pages.journal;
  return `<div class="fu-sheet-mark">${icon(mark)}</div><div><p>FIELD ATLAS <i>/</i> PLATE ${n}</p><h2 id="fu-sheet-name">${esc(name)}</h2></div>`;
}
function statusCard(mon, enemy, b) {
  if (!mon) return '';
  const title = enemy ? (b.trainer ? asName(b.trainer) : 'Wild encounter') : 'Your partner',
    own = enemy ? 'foe' : 'ally';
  return `<section class="fu-bstatus ${own}"><div class="fu-bstatus-cap">${icon(enemy ? (b.trainer ? 'badge' : 'grass') : 'ball')}<span>${esc(title)}</span>${enemy && b.trainer && b.total > 1 ? `<small>${num(b.defeated) + 1} / ${num(b.total)}</small>` : ''}</div><div class="fu-bstatus-name"><strong>${esc(speciesName(mon))}</strong><span>Lv. ${num(mon.level, 1)}</span></div>${hpBar(mon)}${mon.status ? `<div class="fu-condition">${esc(asName(mon.status))}</div>` : ''}</section>`;
}
function moveChoice(m, i, allOut) {
  const t = slug(m.type || 'normal'),
    pp = num(m.pp),
    max = num(m.maxPp ?? m.pp),
    label = asName(m.name || m);
  return action(
    'move',
    `<span class="fu-move-mark" style="--element:${COLORS[t] || COLORS.normal}">${icon(typeIcon(t))}</span><span class="fu-move-copy"><strong>${esc(label)}</strong><small>${esc(asName(t))} <i>·</i> ${pp}/${max} PP</small></span>`,
    null,
    {
      value: i,
      cls: 'fu-move',
      disabled: pp <= 0 && !allOut,
      title: `${label}, ${asName(t)}, ${pp} of ${max} PP`,
    },
  );
}
function cmdButton(type, mark, label, count, disabled, title) {
  return action(
    type,
    `<span>${label}</span>${count == null ? '' : `<small>×${num(count)}</small>`}`,
    mark,
    { cls: 'fu-btool', disabled, title },
  );
}
function battleControls(state, choice) {
  const b = state.battle,
    hero = state.party?.[b.active || 0],
    moves = hero?.moves || [],
    party = state.party || [],
    bag = state.bag || {},
    allOut = moves.length > 0 && moves.every((m) => num(m.pp) <= 0),
    healable = party.some((m) => m.hp > 0 && m.hp < m.maxHp),
    canSwitch = party.some((m, i) => i !== b.active && m.hp > 0);
  if (choice === 'switch' || choice === 'potion')
    return `<div class="fu-choice-caption"><strong>${choice === 'switch' ? 'Switch partner' : 'Give a Potion'}</strong>${action('bback', 'Back', 'back', { cls: 'fu-bback' })}</div><div class="fu-choice-list">${party
      .map((m, i) => {
        const disabled = choice === 'switch' ? i === b.active || !m.hp : !m.hp || m.hp >= m.maxHp;
        return action(
          'btarget',
          `<span class="fu-choice-art">${partnerArt(m)}</span><span><strong>${esc(speciesName(m))}</strong><small>Lv. ${num(m.level)} · ${num(m.hp)} / ${num(m.maxHp)} HP${i === b.active ? ' · Active' : ''}</small></span>`,
          null,
          { value: i, cls: 'fu-choice-mon', disabled },
        );
      })
      .join('')}</div>`;
  if (choice === 'log')
    return `<div class="fu-choice-caption"><strong>Encounter log</strong>${action('bback', 'Back', 'back', { cls: 'fu-bback' })}</div><ol class="fu-history">${[
      ...(b.log || []),
    ]
      .reverse()
      .map((s) => `<li>${esc(asText(s))}</li>`)
      .join('')}</ol>`;
  return `<div class="fu-bsection-label"><span>Choose a move</span><i></i><small>Turn ${num(b.turn) + 1}</small></div><div class="fu-tactics"><div class="fu-move-grid" style="--move-count:${Math.max(1, Math.min(4, moves.length))}">${allOut ? action('move', `<span class="fu-move-mark">${icon('star')}</span><span class="fu-move-copy"><strong>Struggle</strong><small>All move PP depleted</small></span>`, null, { value: 0, cls: 'fu-move' }) : moves.map((m, i) => moveChoice(m, i, false)).join('')}</div><div class="fu-btools">${cmdButton('ball', 'ball', 'Catch', bag.balls, !!b.trainer || !bag.balls, b.trainer ? 'Trainer Pokémon cannot be caught' : 'Throw a Poké Ball')}${cmdButton('potion', 'potion', 'Potion', bag.potions, !bag.potions || !healable, 'Choose a partner to heal')}${cmdButton('switch', 'swap', 'Switch', null, !canSwitch, 'Switch your active partner')}${cmdButton('run', 'run', 'Run', null, !!b.trainer, b.trainer ? 'Trainer battles cannot be fled' : 'Run from this encounter')}</div></div>`;
}
/**
 * The UI is a view over saved state; only main owns gameplay and shortcuts.
 * Commands: new, continue, interact, map, party, journal, sound, reduced,
 * photo, close, buy(item), lead(index), potion(partyIndex), travel(townId), battle({type,index?}),
 * storage({party,box}), inspect(speciesName), joystick({x,z}) and sprint(boolean). Storage uses -1
 * for an empty destination: party:-1 = withdraw, box:-1 = deposit.
 */
export function createUI(root, dispatch = () => {}, atlas = {}) {
  if (!root || typeof root.querySelector !== 'function')
    throw new TypeError('createUI requires an interface root');
  const doc = root.ownerDocument,
    win = doc.defaultView || globalThis,
    mapArt = createAtlasArt(atlas),
    cache = new WeakMap();
  const mq = (q) => !!win.matchMedia?.(q)?.matches;
  let state = initial,
    info = { reduced: mq('(prefers-reduced-motion: reduce)') },
    mode = 'title',
    hasSave = false,
    menu = '',
    talk = false,
    inBattle = false,
    photoMode = false,
    objectiveOpen = !mq('(max-width: 720px)'),
    promptText = '',
    choice = '',
    battleText = '',
    returnTo = null,
    areaTimer,
    toastTimer,
    movePtr = null,
    sprintPtr = null;
  let local = {
    member: 0,
    box: 0,
    swap: null,
    deposit: 0,
    filter: 'all',
    dex: '',
    town: '',
    titleMode: true,
  };
  root.classList.add('fu-root');
  root.dataset.mode = mode;
  root.innerHTML = `<section class="fu-title" aria-label="Pokémon Yellow title screen">${titleMarkup()}</section><section class="fu-field" aria-label="Field interface" hidden>${fieldMarkup()}</section><div class="fu-arrival" aria-live="polite" hidden><span><i></i> FIELD LOCATION <i></i></span><strong></strong><small></small></div><div class="fu-photo" hidden><span class="fu-photo-label">${icon('shutter')} PHOTO MODE</span>${action('photo', `<span>Exit photo mode</span>`, 'close', { cls: 'fu-photo-exit', title: 'Exit photo mode' })}</div>
 <section class="fu-battle" aria-label="Battle interface" hidden><div class="fu-battle-top"></div><div class="fu-command-box"><div class="fu-narration"><span class="fu-battle-seal">${icon('electric')}</span><p role="status" aria-live="polite"></p>${action('blog', '', 'journal', { cls: 'fu-battle-log', title: 'View encounter log' })}</div><div class="fu-command-controls"></div></div></section>
 <div class="fu-menu-layer" hidden><section class="fu-sheet" role="dialog" aria-modal="true" aria-labelledby="fu-sheet-name"><header class="fu-sheet-head"><div class="fu-sheet-title"></div>${action('close', '', 'close', { cls: 'fu-sheet-close', title: 'Close field atlas (Escape)' })}</header><nav class="fu-tabs" aria-label="Atlas sections"></nav><div class="fu-sheet-body"></div><div class="fu-sheet-foot"><span>${icon('compass')} KANTO FIELD SERIES</span><span>FIELD EDITION <i>•</i> 01</span></div></section></div>
 <div class="fu-talk-layer" hidden><section class="fu-talk" role="dialog" aria-modal="true" aria-labelledby="fu-speaker" aria-describedby="fu-speech"><div class="fu-talk-emblem">${icon('speech')}</div><div class="fu-talk-body"><div class="fu-page-overline">Field conversation</div><h2 id="fu-speaker"></h2><p id="fu-speech"></p></div>${action('close', `<span>Continue</span>${icon('arrow')}`, null, { cls: 'fu-ink-button fu-talk-next', title: 'Continue conversation' })}</section></div><div class="fu-toast" role="status" aria-live="polite" hidden>${icon('journal')}<span></span></div>`;
  const $ = (s) => root.querySelector(s),
    el = {};
  for (const [k, s] of Object.entries({
    title: '.fu-title',
    start: '.fu-start-actions',
    tsound: '.fu-title-sound-slot',
    field: '.fu-field',
    place: '.fu-place',
    obj: '.fu-objective-trigger',
    objBody: '#fu-objective-copy',
    sound: '.fu-sound-slot',
    badge: '.fu-badge-slot',
    lead: '.fu-lead-slot',
    prompt: '.fu-prompt',
    promptLabel: '.fu-prompt span',
    stick: '.fu-stick',
    stickThumb: '.fu-stick span',
    run: '.fu-touch-run',
    arrival: '.fu-arrival',
    arrivalName: '.fu-arrival strong',
    arrivalSub: '.fu-arrival small',
    photo: '.fu-photo',
    battle: '.fu-battle',
    btop: '.fu-battle-top',
    narration: '.fu-narration p',
    commands: '.fu-command-controls',
    menu: '.fu-menu-layer',
    sheet: '.fu-sheet',
    head: '.fu-sheet-title',
    tabs: '.fu-tabs',
    body: '.fu-sheet-body',
    dialogue: '.fu-talk-layer',
    speaker: '#fu-speaker',
    speech: '#fu-speech',
    toast: '.fu-toast',
    toastText: '.fu-toast span',
  }))
    el[k] = $(s);
  const text = (node, s) => {
    const value = String(s ?? '');
    if (node.textContent !== value) node.textContent = value;
  };
  const hidden = (node, v) => {
    if (node.hidden !== v) node.hidden = v;
  };
  const attr = (node, key, v) => {
    if (node.getAttribute(key) !== String(v)) node.setAttribute(key, String(v));
  };
  function patch(node, html) {
    if (cache.get(node) === html) return;
    const active = doc.activeElement,
      focused = active && node.contains(active),
      key = focused ? active.dataset.fu : null,
      sel = focused ? active.dataset.fuSelect : null,
      val = focused ? active.dataset.val : null,
      scroll = node.scrollTop;
    const offsets = Object.fromEntries(
      [...node.querySelectorAll('.fu-party-list,.fu-dex-list,.fu-history')].map((e) => [
        e.className,
        e.scrollTop,
      ]),
    );
    const selects = new Map(
      [...node.querySelectorAll('select[data-fu-select]')].map((s) => [s.dataset.fuSelect, s]),
    );
    node.innerHTML = html;
    cache.set(node, html);
    for (const fresh of node.querySelectorAll('select[data-fu-select]')) {
      const old = selects.get(fresh.dataset.fuSelect);
      if (!old) continue;
      const selected = fresh.value;
      if (old.innerHTML !== fresh.innerHTML) old.innerHTML = fresh.innerHTML;
      old.value = selected;
      fresh.replaceWith(old);
    }
    node.scrollTop = scroll;
    for (const e of node.querySelectorAll('.fu-party-list,.fu-dex-list,.fu-history'))
      if (offsets[e.className]) e.scrollTop = offsets[e.className];
    if (focused) {
      const same = [...node.querySelectorAll(focusSelector)].find((v) =>
        sel ? v.dataset.fuSelect === sel : key && v.dataset.fu === key && v.dataset.val === val,
      );
      safeFocus(same || node.querySelector(focusSelector));
    }
  }
  function releaseStick() {
    if (movePtr === null) return;
    movePtr = null;
    el.stick.style.removeProperty('--stick-x');
    el.stick.style.removeProperty('--stick-y');
    el.stick.classList.remove('held');
    dispatch('joystick', { x: 0, z: 0 });
  }
  function releaseSprint() {
    if (sprintPtr === null) return;
    sprintPtr = null;
    el.run.classList.remove('held');
    dispatch('sprint', false);
  }
  function hideArrival() {
    win.clearTimeout(areaTimer);
    hidden(el.arrival, true);
  }
  function layout() {
    const layer = !!(menu || talk),
      field = mode === 'play' && !inBattle && !photoMode && !layer,
      title = mode === 'title';
    if (root.dataset.mode !== mode) root.dataset.mode = mode;
    root.classList.toggle('fu-reduced', !!info.reduced);
    root.classList.toggle('fu-has-modal', layer);
    root.classList.toggle('fu-in-battle', inBattle);
    hidden(el.title, !title);
    if (el.title.inert !== layer) el.title.inert = layer;
    hidden(el.field, !field);
    hidden(el.photo, mode !== 'play' || !photoMode || layer || inBattle);
    hidden(el.battle, !inBattle);
    if (el.battle.inert !== layer) el.battle.inert = layer;
    hidden(el.menu, !menu);
    hidden(el.dialogue, !talk);
    hidden(el.prompt, !promptText);
    if (!field) {
      releaseStick();
      releaseSprint();
      hideArrival();
    }
  }
  function startButtons() {
    const first = hasSave ? 'continue' : 'new';
    patch(
      el.start,
      `${action(first, `<span>${hasSave ? 'Continue journey' : 'Begin adventure'}</span>${icon('arrow')}`, null, { cls: 'fu-start' })}${hasSave ? action('fresh', 'Begin adventure', null, { cls: 'fu-fresh', title: 'Begin a new adventure' }) : ''}${action('prologue', '<span class="pro-triangle">▷</span> Watch the opening', null, { cls: 'fu-prologue-button', title: 'Watch the opening' })}`,
    );
  }
  function soundButtons() {
    const muted = !!info.muted,
      title = muted ? 'Turn game sound on' : 'Mute game sound';
    patch(
      el.sound,
      action('sound', '', muted ? 'mute' : 'volume', { cls: 'fu-util', title, pressed: !muted }),
    );
    patch(
      el.tsound,
      action('sound', '', muted ? 'mute' : 'volume', {
        cls: 'fu-title-tool fu-title-audio',
        title,
        pressed: !muted,
      }),
    );
  }
  function showObjective() {
    attr(el.obj, 'aria-expanded', objectiveOpen);
    hidden(el.objBody, !objectiveOpen);
  }
  function renderHud() {
    text(el.place, placeName(info.place));
    text(el.objBody, objectiveOf(info, state));
    showObjective();
    soundButtons();
    const badges = state.badges || [];
    patch(
      el.badge,
      action('journal', `<span>${badges.length}<small> / 8</small></span>`, 'badge', {
        cls: 'fu-util fu-badge',
        title: `Badge case: ${badges.length} of 8 badges`,
      }),
    );
    const m = state.party?.[0];
    patch(
      el.lead,
      m
        ? action(
            'party',
            `<span class="fu-buddy-icon">${partnerArt(m)}</span><span class="fu-buddy-info"><small>LEAD PARTNER</small><span class="fu-buddy-name"><strong>${esc(speciesName(m))}</strong><em>Lv. ${num(m.level, 1)}</em></span>${hpBar(m)}</span>`,
            null,
            {
              cls: 'fu-buddy',
              title: `Open party: ${speciesName(m)}, level ${num(m.level, 1)}, ${num(m.hp)} of ${num(m.maxHp, 1)} HP`,
            },
          )
        : '',
    );
  }
  function renderPage() {
    if (!menu) return;
    local.titleMode = mode === 'title';
    if (menu === 'newgame') {
      patch(
        el.head,
        '<div class="fu-sheet-mark">' +
          icon('trail') +
          '</div><div><p>KANTO FIELD SERIES</p><h2 id="fu-sheet-name">A fresh start?</h2></div>',
      );
      hidden(el.tabs, true);
      patch(
        el.body,
        '<div class="fu-confirm-new"><h3>Begin a new adventure?</h3><p>Starting over replaces the journey saved on this device. Keep your current journey to return to the title instead.</p><div>' +
          action('close', 'Keep current journey', null, { cls: 'fu-light-button' }) +
          action('new', 'Start new adventure', 'arrow', { cls: 'fu-ink-button' }) +
          '</div></div>',
      );
      return;
    }
    const tab = menu === 'box' ? 'party' : menu;
    patch(el.head, panelHeader(menu));
    const nav = mode === 'title' ? ['settings'] : ['journal', 'map', 'party', 'guide', 'settings'];
    hidden(el.tabs, mode === 'title' || menu === 'shop');
    patch(
      el.tabs,
      nav
        .map((k) =>
          action('page', `<span>${esc(pages[k][1])}</span>`, pages[k][3], {
            value: k,
            cls: tab === k ? 'sel' : '',
            pressed: tab === k,
            title: `Open ${pages[k][2].toLowerCase()}`,
          }),
        )
        .join(''),
    );
    patch(el.body, pageBody(menu, state, info, local, atlas, mapArt));
  }
  function drawBattle() {
    const b = state.battle;
    if (!inBattle || !b) return;
    const hero = state.party?.[b.active || 0];
    patch(el.btop, statusCard(hero, false, b) + statusCard(b.enemy, true, b));
    text(el.narration, battleText || asText(b.log?.at(-1)) || 'Choose your next move.');
    patch(el.commands, battleControls(state, choice));
  }
  function rememberFocus() {
    if (!menu && !talk) returnTo = doc.activeElement;
  }
  function restoreFocus() {
    const target = returnTo;
    returnTo = null;
    if (target && target !== doc.body && target.isConnected && !target.closest('[hidden],[inert]'))
      safeFocus(target);
    else if (mode === 'play') safeFocus(root.parentElement?.querySelector('canvas'));
    else safeFocus(el.start.querySelector('button'));
  }
  function goPanel(name) {
    if (['map', 'party', 'journal'].includes(name)) {
      const old = menu;
      dispatch(name);
      if (old && old === menu && old !== name) api.panel(name, state);
    } else api.panel(name, state);
  }
  const api = {
    title(exists = false) {
      mode = 'title';
      hasSave = !!exists;
      menu = '';
      talk = false;
      inBattle = false;
      photoMode = false;
      choice = '';
      promptText = '';
      returnTo = null;
      startButtons();
      soundButtons();
      layout();
    },
    play() {
      mode = 'play';
      menu = '';
      talk = false;
      inBattle = false;
      photoMode = false;
      choice = '';
      returnTo = null;
      renderHud();
      layout();
    },
    sync(next, extra = {}) {
      if (next && Array.isArray(next.party)) state = next;
      info = { ...info, ...(extra || {}) };
      if (own(extra || {}, 'photo')) photoMode = !!extra.photo;
      renderHud();
      if (inBattle) drawBattle();
      if (menu) renderPage();
      layout();
    },
    prompt(label = '') {
      promptText = asText(label).trim();
      text(el.promptLabel, promptText);
      attr(el.prompt, 'aria-label', promptText ? `${promptText} (E)` : 'Interact');
      hidden(el.prompt, !promptText);
    },
    dialogue(speaker, words) {
      rememberFocus();
      menu = '';
      talk = true;
      text(el.speaker, asText(speaker) || 'Field notes');
      text(el.speech, asText(words));
      layout();
      safeFocus(el.dialogue.querySelector('button'));
    },
    toast(words) {
      const msg = asText(words);
      win.clearTimeout(toastTimer);
      if (!msg) {
        hidden(el.toast, true);
        return;
      }
      text(el.toastText, msg);
      hidden(el.toast, false);
      toastTimer = win.setTimeout(
        () => hidden(el.toast, true),
        Math.min(8000, Math.max(2800, msg.length * 53)),
      );
    },
    area(name, subtitle = '') {
      if (mode !== 'play' || menu || talk || inBattle || photoMode || !name) return;
      win.clearTimeout(areaTimer);
      text(el.arrivalName, asText(name));
      text(el.arrivalSub, asText(subtitle));
      hidden(el.arrival, false);
      areaTimer = win.setTimeout(() => hidden(el.arrival, true), 3150);
    },
    battle(next, message) {
      if (!next || (own(next, 'battle') && !next.battle)) {
        inBattle = false;
        choice = '';
        battleText = '';
        layout();
        return;
      }
      const was = inBattle;
      if (own(next, 'battle')) state = next;
      else if (next.enemy) state = { ...state, battle: next };
      if (!state.battle) return;
      mode = 'play';
      inBattle = true;
      talk = false;
      menu = '';
      photoMode = false;
      choice = '';
      battleText = asText(message) || asText(state.battle.log?.at(-1));
      drawBattle();
      layout();
      if (!was) safeFocus(el.commands.querySelector('button:not(:disabled)'));
    },
    panel(name, next) {
      if (!name) {
        api.close();
        return;
      }
      if (next && Array.isArray(next.party)) state = next;
      const first = !menu && !talk;
      rememberFocus();
      const target = name === 'newgame' ? name : canonicalPage(name);
      if (menu !== target) {
        el.body.scrollTop = 0;
        if (target === 'map') {
          const p = info.place;
          local.town =
            (atlas.towns || []).find((t) => t.id === (p?.id || p) || t.name === (p?.name || p))
              ?.id || '';
        }
        if (target === 'party') {
          local.member = 0;
        }
        if (target === 'box') {
          local.swap = null;
          local.deposit = 0;
          local.box = 0;
        }
      }
      menu = target;
      talk = false;
      renderPage();
      layout();
      if (first || !el.menu.contains(doc.activeElement))
        safeFocus(el.menu.querySelector('.fu-sheet-close'));
    },
    close() {
      if (!menu && !talk) {
        if (choice && inBattle) {
          choice = '';
          drawBattle();
          safeFocus(el.commands.querySelector(focusSelector));
        }
        return;
      }
      menu = '';
      talk = false;
      layout();
      restoreFocus();
    },
    isModal() {
      return !!(menu || talk || (inBattle && choice));
    },
    photo(on) {
      photoMode = !!on;
      layout();
      if (photoMode) safeFocus(el.photo.querySelector('button'));
    },
  };
  function sendCommand(type, index) {
    choice = '';
    dispatch('battle', index == null ? { type } : { type, index });
    if (inBattle) drawBattle();
  }
  function clickAction(op, value) {
    switch (op) {
      case 'objective':
        objectiveOpen = !objectiveOpen;
        showObjective();
        return;
      case 'help':
        api.panel('settings');
        return;
      case 'fresh':
        api.panel('newgame');
        return;
      case 'prologue':
      case 'new':
      case 'continue':
      case 'interact':
      case 'sound':
      case 'photo':
      case 'reduced':
        dispatch(op);
        return;
      case 'close': {
        const was = menu || talk;
        dispatch('close');
        if (mode === 'title' && was && (menu || talk)) api.close();
        return;
      }
      case 'map':
      case 'party':
      case 'journal':
        goPanel(op);
        return;
      case 'page':
        if ((menu === 'box' ? 'party' : menu) !== value) goPanel(value);
        return;
      case 'sub':
        if (menu !== value) api.panel(value);
        return;
      case 'town':
        local.town = value;
        renderPage();
        return;
      case 'member':
        local.member = Number(value);
        renderPage();
        return;
      case 'boxpick':
        local.box = Number(value);
        renderPage();
        return;
      case 'filter':
        local.filter = value;
        renderPage();
        return;
      case 'entry':
        local.dex = value;
        renderPage();
        return;
      case 'buy':
      case 'travel':
      case 'inspect':
        dispatch(op, value);
        return;
      case 'lead':
        local.member = 0;
        dispatch('lead', Number(value));
        return;
      case 'heal':
        dispatch('potion', Number(value));
        return;
      case 'withdraw': {
        const p =
          local.swap == null
            ? (state.party?.length || 0) < 6
              ? -1
              : Math.max(0, state.party.length - 1)
            : local.swap;
        dispatch('storage', { party: p, box: Number(value) });
        local.swap = null;
        return;
      }
      case 'deposit':
        dispatch('storage', { party: Number(value), box: -1 });
        local.deposit = 0;
        return;
      case 'move':
        sendCommand('move', Number(value));
        return;
      case 'ball':
      case 'run':
        sendCommand(op);
        return;
      case 'switch':
      case 'potion':
      case 'blog':
        choice = op === 'blog' ? 'log' : op;
        drawBattle();
        safeFocus(
          el.commands.querySelector('.fu-choice-mon:not(:disabled)') ||
            el.commands.querySelector(focusSelector),
        );
        return;
      case 'bback':
        choice = '';
        drawBattle();
        safeFocus(el.commands.querySelector(focusSelector));
        return;
      case 'btarget':
        if (choice === 'switch' || choice === 'potion') sendCommand(choice, Number(value));
        return;
    }
  }
  root.addEventListener('click', (e) => {
    const target = e.target.closest?.('[data-fu]');
    if (!target || target.disabled || target.closest('[inert],[hidden]')) return;
    e.stopPropagation();
    clickAction(target.dataset.fu, target.dataset.val);
  });
  root.addEventListener('change', (e) => {
    const field = e.target.dataset.fuSelect;
    if (field === 'town') local.town = e.target.value;
    else if (field === 'swap' || field === 'deposit') local[field] = Number(e.target.value);
    else return;
    renderPage();
  });
  root.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape' && menu && event.target.tagName === 'SELECT') {
      event.preventDefault();
      event.stopPropagation();
      dispatch('close');
      return;
    }
    const svg = event.target.closest?.('g[data-fu]');
    if (svg && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      event.stopPropagation();
      clickAction(svg.dataset.fu, svg.dataset.val);
      return;
    }
    if (event.key !== 'Tab') return;
    const layer = menu
      ? el.menu
      : talk
        ? el.dialogue
        : inBattle
          ? el.battle
          : mode === 'title'
            ? el.title
            : null;
    if (!layer) return;
    const items = [...layer.querySelectorAll(focusSelector)].filter(
      (node) => !node.closest('[hidden],[inert]') && node.getClientRects().length,
    );
    if (!items.length) return;
    const first = items[0],
      last = items.at(-1);
    if (
      (event.shiftKey && doc.activeElement === first) ||
      (!event.shiftKey && doc.activeElement === last)
    ) {
      event.preventDefault();
      safeFocus(event.shiftKey ? last : first);
    }
  });
  function track(e) {
    if (e.pointerId !== movePtr) return;
    const r = el.stick.getBoundingClientRect(),
      radius = Math.max(1, r.width * 0.345);
    let x = (e.clientX - r.left - r.width / 2) / radius,
      z = (e.clientY - r.top - r.height / 2) / radius;
    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    if (length < 0.11) x = z = 0;
    el.stick.style.setProperty('--stick-x', `${(x * radius).toFixed(1)}px`);
    el.stick.style.setProperty('--stick-y', `${(z * radius).toFixed(1)}px`);
    dispatch('joystick', { x, z });
  }
  function capture(target, id) {
    try {
      target.setPointerCapture(id);
    } catch {
      /* A detached pointer is reset by pointercancel. */
    }
  }
  el.stick.addEventListener('pointerdown', (e) => {
    if (movePtr !== null || e.button !== 0) return;
    e.preventDefault();
    movePtr = e.pointerId;
    capture(el.stick, movePtr);
    el.stick.classList.add('held');
    track(e);
  });
  el.stick.addEventListener('pointermove', track);
  el.run.addEventListener('pointerdown', (e) => {
    if (sprintPtr !== null || e.button !== 0) return;
    e.preventDefault();
    sprintPtr = e.pointerId;
    capture(el.run, sprintPtr);
    el.run.classList.add('held');
    dispatch('sprint', true);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    el.stick.addEventListener(name, (e) => {
      if (e.pointerId === movePtr) releaseStick();
    });
    el.run.addEventListener(name, (e) => {
      if (e.pointerId === sprintPtr) releaseSprint();
    });
  }
  el.run.addEventListener('keydown', (e) => {
    if ([' ', 'Enter'].includes(e.key) && sprintPtr === null) {
      e.preventDefault();
      sprintPtr = 'key';
      el.run.classList.add('held');
      dispatch('sprint', true);
    }
  });
  el.run.addEventListener('keyup', (e) => {
    if ([' ', 'Enter'].includes(e.key) && sprintPtr === 'key') {
      e.preventDefault();
      releaseSprint();
    }
  });
  win.addEventListener('blur', () => {
    releaseStick();
    releaseSprint();
  });
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) {
      releaseStick();
      releaseSprint();
    }
  });
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.fu-touch-controls')) e.preventDefault();
  });
  api.title(false);
  return api;
}
