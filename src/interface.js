import './interface.css';
import { createTooltips } from './ui/tooltips.js';
import { hintsPreference } from './ui/hints.js';
import { SHOP } from './core/content.js';
import { streamButton } from './ui/stream-button.js';
import './ui/team.css';
import { createAtlasArt } from './ui/atlas.js';
import { controlHints, touchLayout } from './ui/control-hints.js';
import { lcdDefs } from './ui/lcd.js';
import { brandLogo, logoWidth, logoHeight } from './ui/brand-logo.js';
import { changeQuantity, legendRows, pageBody, pages } from './ui/pages.js';
import './ui/cartridge.css';
import { fightView } from './ui/fight.js';
import { approachCard, approachShell } from './ui/approach-card.js';
import { spotMark, spotShell } from './ui/spot-mark.js';
import {
  ball,
  btn,
  menuRow,
  esc,
  icon,
  num,
  words,
  focus,
  printer,
  splitSpeech,
  thumbInput,
  labelOf,
  trainerName,
} from './ui/handheld.js';
import { itemName, term } from './locales/names/index.js';
import { copy } from './locales/ui/index.js';
import './ui/classic.css';
import './ui/handheld-layout.css';
import './ui/approach-card.css';
import './ui/spot-mark.css';
import './ui/early.css';
import { scrollReading } from './ui/reader.js';
const fresh = () => ({
  party: [],
  box: [],
  bag: {},
  badges: [],
  dex: { seen: [], caught: [] },
  flags: {},
});
// Read when the menu is drawn, so the rows follow the catalogs as they are then.
const startEntries = () => [
  ['guide', term('dexCaps'), 'guide'],
  ['party', term('monCaps'), 'ball'],
  ['bag', copy('startMenu.bag'), 'bag'],
  ['card', '', 'badge'],
  ['save', copy('startMenu.save'), 'journal'],
  ['settings', copy('startMenu.options'), 'settings'],
  ['exit', copy('startMenu.exit'), 'back'],
];
const help = () => ({
  guide: copy('startMenu.helpGuide'),
  party: copy('startMenu.helpParty'),
  bag: copy('startMenu.helpBag'),
  card: copy('startMenu.helpCard'),
  save: copy('startMenu.helpSave'),
  settings: copy('startMenu.helpSettings'),
  exit: copy('startMenu.helpExit'),
});
const dirKeys = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const keyCode = (e) =>
  e.code ||
  { w: 'KeyW', s: 'KeyS', a: 'KeyA', d: 'KeyD', z: 'KeyZ', x: 'KeyX', e: 'KeyE', ' ': 'Space' }[
    e.key?.toLowerCase()
  ] ||
  e.key;
const selector =
  'button:not(:disabled),select:not(:disabled),[role=button][tabindex],[data-reader]';
const readingPages = new Set(['notebook', 'notes', 'hall', 'credits', 'notices']);
const signature = (n) => (n ? `${n.dataset.fu || n.dataset.fuSelect}:${n.dataset.val ?? ''}` : '');
/** Game state belongs to main. Public API: title, play, sync, area, prompt, dialogue, toast,
 * panel, battle(state,text,{busy}), beat({text,own:{hp,maxHp},foe:{hp,maxHp}}), photo, close, isModal,
 * approach(facts | null, {side, time}),
 * service({key,name,text,note,choices:[{id,label}],cancel,more:{id,label}} | null), serving, confirm,
 * talking, scene(view | null), curtain(node | null).
 * A service is a counter prompt (the SloppyMon Center): the ordinary text window with the ordinary
 * choice window above it. It emits service(id) and never closes itself: the owner decides.
 * A scene (an evolution, Oak at the grass) is a service with a picture: the same text window,
 * its line printed letter by letter ({typed}), an optional framed picture above it ({figure}, a
 * node), a control held back until the owner says the scene has been played ({ready:false}),
 * and its answer given to the owner's own function ({act(id)}). {hurry} lets Confirm complete
 * the line being printed, as in ordinary speech. It opens over speech and hands
 * the window back to it. Nothing else takes the window from a scene: a service waits, speech
 * is read after it, close() does nothing. curtain(node) puts a slate with no control over the
 * whole interface (the battle entrance): while it is up every key is taken and does nothing.
 * Existing commands: new, continue, prologue, interact, close, sound, photo, inspect(species),
 * battle({type,index?}), travel(id), buy({item,quantity}), lead(index), potion(index), storage({party,box}),
 * joystick({x,z}), sprint(bool). Menu hierarchy and keyboard ownership live here.
 * Extension hooks: menu-sound('move'|'confirm'|'back'), save, text-speed('slow'|'normal'|'fast'|'instant'), cry(species),
 * service(id).
 */
// `hooks.holding()` is true while a text must wait for a sound, as the original's texts do
// (src/sound/effects.js): the page is not turned and the window not closed until it has ended.
export function createUI(root, dispatch = () => {}, atlas = {}, hooks = {}) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    mapArt = createAtlasArt(atlas),
    mem = new Map();
  let state = fresh(),
    info = { textSpeed: 'normal' },
    mode = 'title',
    hasSave = false,
    occupied = false,
    menu = '',
    stack = [],
    talk = null,
    battling = false,
    photo = false,
    lastBody = '',
    lastTitle = '',
    viewKey = '',
    region = null,
    fieldOpener = null,
    arriveTimer = 0,
    noteTimer = 0,
    noticeByInput = null,
    talkFigure = null, // the framed picture of a scene, above the text window
    curtainEl = null; // a slate over the whole interface: the battle entrance
  const local = {
    member: 0,
    box: 0,
    deposit: 0,
    swap: null,
    filter: 'all',
    dex: '',
    town: '',
    titleMode: true,
    summary: 'info',
    pocket: 'items',
    qty: 1,
  };
  try {
    const t = win.localStorage.getItem('kanto.yellow.text-speed');
    if (['slow', 'normal', 'fast', 'instant'].includes(t)) info.textSpeed = t;
  } catch {}
  root.classList.add('fu-root', 'pk-ui', 'gb-ui');
  root.innerHTML = `${lcdDefs}<section class="pk-title" aria-label="${esc(copy('title.screenLabel'))}"><div class="pk-title-copy"><h1 class="pk-brand" aria-label="${esc(term('sloppymon'))}"><img src="${brandLogo}" alt="${esc(term('sloppymon'))}" width="${logoWidth}" height="${logoHeight}" draggable="false" decoding="async" /></h1><p class="pk-edition">${icon('electric')} ${esc(copy('title.edition'))}</p><div class="pk-title-choices pk-box"></div><small class="pk-start-hint"><kbd>${copy('title.startKey')}</kbd> ${copy('title.start')}</small></div></section><section class="pk-field" hidden><div class="pk-field-open">${btn('start', `${ball()} <b>${copy('shell.menu')}</b>`, undefined, { title: copy('shell.openStartMenu') })}</div><button type="button" class="fu-prompt pk-box" data-fu="interact" hidden><kbd>${copy('controlHints.keysInteract')}</kbd><span></span></button><div class="pk-touch"><div class="fu-stick" aria-hidden="true"><i></i></div><div class="pk-thumb-buttons">${btn('interact', copy('controlHints.touchInteract'), undefined, { title: copy('shell.interact'), extra: `data-caption="${copy('shell.interactCaption')}"` })}<button type="button" class="fu-touch-run" aria-label="${copy('shell.holdToRun')}" data-caption="${copy('shell.runCaption')}">${copy('controlHints.touchRun')}</button></div></div>${approachShell()}${spotShell()}</section><div class="pk-placeboard" hidden>${icon('pin')}<strong></strong><small class="pk-board-note" hidden></small></div><section class="pk-photo" hidden>${btn('photo', copy('shell.exitPhoto'), undefined, { cls: 'pk-box' })}</section><section class="pk-fight" tabindex="-1" aria-label="${esc(copy('shell.battleLabel'))}" hidden></section><div class="pk-menu" hidden><section class="pk-start pk-box" role="dialog" aria-modal="true" aria-label="${copy('startMenu.label')}" hidden><header>${ball()} ${copy('startMenu.heading')}</header><div class="pk-start-list"></div><p class="pk-start-tip"></p></section><section class="pk-sheet pk-box" role="dialog" aria-modal="true" aria-labelledby="fu-sheet-name" hidden><header class="pk-sheet-head"><span class="pk-screen-icon"></span><h2 id="fu-sheet-name"></h2>${btn('back', copy('shell.back'), undefined, { cls: 'pk-back', title: copy('shell.goBack') })}</header><div class="pk-body"></div></section></div><section class="pk-talk" role="dialog" aria-modal="true" aria-labelledby="pk-speaker" aria-describedby="pk-fullspeech" hidden><div class="pk-talk-choices" hidden><div class="pk-box pk-choices" role="group" aria-label="${esc(copy('dialogue.choices'))}"></div></div><div class="pk-box pk-speechbox"><b class="pk-speaker" id="pk-speaker"></b><p id="fu-speech" aria-hidden="true"></p><small class="pk-talk-note" hidden></small><span id="pk-fullspeech" class="pk-sr" aria-live="polite" aria-atomic="true"></span><button type="button" data-fu="advance" class="pk-more" title="${copy('dialogue.continue')}" aria-label="${copy('dialogue.continue')}"><span aria-hidden="true">▼</span></button></div></section><aside class="pk-toast pk-box" role="status" aria-atomic="true" hidden><span aria-hidden="true"></span><span class="pk-sr"></span></aside>`;
  const q = (s) => root.querySelector(s),
    field = q('.pk-field'),
    world = root.parentElement?.querySelector('#world'),
    title = q('.pk-title'),
    titleButtons = q('.pk-title-choices'),
    menuEl = q('.pk-menu'),
    sheet = q('.pk-sheet'),
    body = q('.pk-body'),
    start = q('.pk-start'),
    startList = q('.pk-start-list'),
    talkEl = q('.pk-talk'),
    ptext = q('#fu-speech'),
    talkPrinter = printer(win, ptext),
    talkChoices = q('.pk-talk-choices'),
    talkNote = q('.pk-talk-note'),
    more = q('.pk-more'),
    toast = q('.pk-toast'),
    toastPrinter = printer(win, toast.firstElementChild),
    board = q('.pk-placeboard'),
    prompt = q('.fu-prompt'),
    con = q('.pk-fight'),
    approach = approachCard(q('.pk-approach'), q('.pk-approach-say')),
    spot = spotMark(q('.pk-spot'), q('.pk-spot-say')),
    resetThumb = thumbInput(root, dispatch);
  const media = win.matchMedia?.(touchLayout);
  const applyHints = (touch) => {
    if (info.touchHints === touch) return;
    info.touchHints = touch;
    const hints = controlHints(touch);
    prompt.querySelector('kbd').textContent = hints.interact;
    const hint = q('.pk-start-hint');
    hint.firstElementChild.textContent = hints.start;
    hint.lastChild.textContent = ' ' + (touch ? copy('title.tapChoice') : copy('title.keyChoice'));
    world?.setAttribute('aria-label', hints.landscape);
    root.dataset.inputHints = touch ? 'touch' : 'keys';
    // A modality change can be the pointerdown of a tap. Do not detach its button before click.
    const legend = menu === 'settings' && q('.pk-key-legend');
    if (legend) {
      legend.innerHTML = legendRows(touch);
      lastBody = bodyHTML();
    }
    if (!toast.hidden && noticeByInput) {
      const text = noticeByInput(touch);
      toast.lastElementChild.textContent = text;
      toastPrinter.set(text, info.textSpeed, true);
    }
  };
  const layoutHints = () => applyHints(!!media?.matches);
  media?.addEventListener?.('change', layoutHints);
  win.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') applyHints(true);
      else if (e.pointerType === 'mouse' && !media?.matches) applyHints(false);
    },
    true,
  );
  win.addEventListener(
    'keydown',
    (e) => {
      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        /^(Key[A-Z]|Arrow(Up|Down|Left|Right)|Enter|Escape|Space|Shift(Left|Right))$/.test(e.code)
      )
        applyHints(false);
    },
    true,
  );
  layoutHints();
  // The touch pad's P button (src/ui/stream-button.js): on the pad only while Options says so.
  const streamPad = streamButton(root, dispatch);
  const fight = fightView(con, dispatch, cursor, () => info);
  // Tooltips (src/ui/tooltips.js) read what the menus are showing; they change nothing.
  // Only while the player has Hints on in Options (src/ui/hints.js): off unless turned on.
  const hints = hintsPreference(() => win.localStorage);
  info.hints = hints.enabled;
  const tips = createTooltips(root, {
    context: () => ({ state, info, menu, local, fightMode: fight.mode, towns: atlas.towns }),
    enabled: hints.enabled,
  });
  // What a press sounds like is the game's business (and nothing, while the sound is off).
  const sound = (kind) => dispatch('menu-sound', kind);
  const held = () => !!hooks.holding?.();
  const visible = (el) => el && !el.disabled && !el.closest('[hidden],[inert]');
  const items = (host) =>
    host
      ? [...(host.querySelector('[data-exclusive]') || host).querySelectorAll(selector)].filter(
          visible,
        )
      : [];
  function cursor(key, host, preferred) {
    viewKey = key;
    region = host;
    const all = items(host);
    if (!all.length) return;
    const selected =
      all.find((n) => signature(n) === preferred) ||
      all.find((n) => signature(n) === mem.get(key)) ||
      all.find((n) => n.hasAttribute('data-initial')) ||
      all[0];
    focus(selected);
    mark(selected);
  }
  function mark(n) {
    if (!n || !region?.contains(n) || !items(region).includes(n)) return;
    const old = region.querySelector('.pk-current');
    if (old !== n) {
      old?.classList.remove('pk-current');
      n.classList.add('pk-current');
    }
    if (n.matches('.pk-dex-row') && n.tabIndex !== 0) {
      const lastRow = region.querySelector('.pk-dex-row[tabindex="0"]');
      if (lastRow) lastRow.tabIndex = -1;
      n.tabIndex = 0;
    }
    mem.set(viewKey, signature(n));
    if (menu === 'start') q('.pk-start-tip').textContent = help()[n.dataset.val] || '';
    if (fight.active) fight.focus();
    tips.point(n);
  }
  function nav(direction, tab = false) {
    const all = items(region).filter((n) => !tab || n.tabIndex >= 0);
    if (!all.length) return;
    const node =
        all.find((e) => e === doc.activeElement) ||
        all.find((e) => e.classList.contains('pk-current')) ||
        all[0],
      i = all.indexOf(node);
    const scope = node.closest('[data-cols]');
    const cols =
      (scope && Number(win.getComputedStyle(scope).getPropertyValue('--nav-cols'))) ||
      Number(scope?.dataset.cols) ||
      1;
    // The command pad is physically 2×2, even when a trainer locks RUN.
    if (!tab && scope?.classList.contains('pk-command-grid')) {
      const slots = [...scope.children],
        slot = slots.indexOf(node),
        vertical = direction === 'up' || direction === 'down',
        next = slots[vertical ? (slot + 2) % 4 : slot + (slot % 2 ? -1 : 1)];
      if (visible(next)) {
        focus(next);
        sound('move');
      }
      return;
    }
    let delta =
      direction === 'up' ? -cols : direction === 'down' ? cols : direction === 'left' ? -1 : 1;
    if (cols === 1) delta = direction === 'up' || direction === 'left' ? -1 : 1;
    const j = (i + (delta % all.length) + all.length) % all.length;
    focus(all[j]);
    mark(all[j]);
    if (j !== i) sound('move');
  }
  function layout() {
    if (root.dataset.mode !== mode) root.dataset.mode = mode;
    title.hidden = mode !== 'title' || !!menu || !!talk?.scene;
    // (a slate lies over everything: the field interface, and the approach card with it, is
    // down under it also when the fight it announces has not been drawn yet)
    const leaving = mode !== 'play' || !!menu || !!talk || battling || photo || !!curtainEl,
      returning = field.hidden && !leaving;
    if (!field.hidden && leaving)
      fieldOpener = field.contains(doc.activeElement) ? doc.activeElement : null;
    field.hidden = leaving;
    // The canvas is decorative behind UI, but still takes camera gestures in photo mode.
    if (world) world.inert = leaving && !photo;
    menuEl.hidden = !menu;
    start.hidden = menu !== 'start';
    sheet.hidden = !menu || menu === 'start';
    talkEl.hidden = !talk;
    con.hidden = !battling || !!talk || !!menu;
    q('.pk-photo').hidden = !photo || !!menu || !!talk;
    if (field.hidden) {
      resetThumb();
      board.hidden = true;
      approach.hide();
    }
    if (!field.hidden && mode === 'play') {
      region = null;
      viewKey = '';
      if (returning) {
        focus(
          visible(fieldOpener) && fieldOpener.getClientRects().length ? fieldOpener : world,
          false,
        );
        fieldOpener = null;
      }
    }
  }
  function setState(next) {
    if (next && Array.isArray(next.party)) state = next;
  }
  function drawTitle() {
    const html = `${hasSave ? menuRow('continue', copy('title.continue')) : ''}${menuRow(occupied ? 'fresh' : 'new', copy('title.newGame'))}${menuRow('open', copy('title.options'), 'settings')}${menuRow('prologue', copy('title.openingMovie'))}`;
    if (html !== lastTitle) {
      titleButtons.innerHTML = lastTitle = html;
    }
    if (!title.hidden) cursor('title', titleButtons);
  }
  function startMenu() {
    const html = startEntries()
      .map(([id, n, ic]) =>
        menuRow(
          'open',
          `${icon(ic)}<b>${esc(n || trainerName(state, info).toUpperCase())}</b>`,
          id,
        ),
      )
      .join('');
    if (startList.dataset.html !== html) {
      startList.dataset.html = html;
      startList.innerHTML = html;
    }
    cursor('start', startList);
  }
  function bodyHTML() {
    if (menu === 'fresh')
      return `<p class="pk-question">${copy('title.replaceQuestion')}</p>${menuRow('back', copy('title.replaceNo'))}${menuRow('new', copy('title.replaceYes'))}`;
    return pageBody(menu, state, info, local, atlas, mapArt);
  }
  function renderPage(force = false, preferred) {
    if (!menu) return;
    if (menu === 'start') {
      startMenu();
      return;
    }
    local.titleMode = mode === 'title';
    const name =
      {
        fresh: copy('sheet.fresh'),
        bag: copy('sheet.bag'),
        save: copy('sheet.save'),
        card: term('trainerCard'),
        guide: term('dex'),
        notes: copy('sheet.notes'),
        map: itemName('map'),
        settings: copy('sheet.settings'),
      }[menu] ||
      pages[menu]?.[2] ||
      menu;
    const heading = q('#fu-sheet-name');
    if (heading.textContent !== name) heading.textContent = name;
    const key = menu + (local.section ? ':' + local.section : '');
    sheet.dataset.page = menu;
    // Reading a long page is an action, too. Its own viewport gets native keyboard scrolling.
    if (readingPages.has(menu)) {
      body.tabIndex = 0;
      body.setAttribute('data-reader', '');
      body.setAttribute('data-initial', '');
      body.setAttribute('role', 'region');
      body.setAttribute('aria-label', name);
    } else if (body.hasAttribute('data-reader')) {
      for (const a of ['tabindex', 'data-reader', 'data-initial', 'role', 'aria-label'])
        body.removeAttribute(a);
    }
    const html = bodyHTML();
    if (lastBody !== html || force) {
      const scroll = body.scrollTop,
        l = body.querySelector('[data-scroll]')?.scrollTop || 0;
      lastBody = html;
      body.innerHTML = html;
      body.scrollTop = scroll;
      if (l && body.querySelector('[data-scroll]'))
        body.querySelector('[data-scroll]').scrollTop = l;
      cursor(key, sheet, preferred);
    } else if (region !== sheet) cursor(key, sheet, preferred);
  }
  function open(name, push = true, preferred) {
    if (!name) return;
    const aliases = {
      menu: 'start',
      journal: 'card',
      sloppydex: 'guide',
      dex: 'guide',
      controls: 'settings',
      options: 'settings',
      trainer: 'card',
      storage: 'box',
      mart: 'shop',
    };
    name = aliases[name] || name;
    if (talk?.service) return; // a counter service in progress keeps the screen until it ends
    if (name === 'exit') return leave();
    if (push && menu && menu !== name) stack.push(menu);
    if (menu !== name) {
      body.scrollTop = 0;
      lastBody = '';
      if (name === 'map' && !local.town) {
        local.town =
          atlas.towns?.find((t) => t.name === labelOf(info.place))?.id || atlas.towns?.[0]?.id;
      }
      local.section = '';
    }
    menu = name;
    talk = null;
    toast.hidden = true;
    layout();
    renderPage(false, preferred);
  }
  // The text window as ordinary speech uses it. A service borrows it and hands it back.
  function plainTalk() {
    // A scene whose window something else took away is told, once, so it is never left on.
    const lost = talk?.scene ? talk.lost : null;
    if (talk) talk.lost = null;
    talkFigure?.remove();
    talkFigure = null;
    talkEl.classList.remove('pk-service', 'pk-scene');
    talkEl.removeAttribute('tabindex');
    delete talkEl.dataset.service;
    talkChoices.hidden = true;
    talkNote.hidden = true;
    more.hidden = false;
    more.title = copy('dialogue.continue');
    more.setAttribute('aria-label', copy('dialogue.continue'));
    lost?.();
  }
  // What a service or a scene is told: a scene's own function, otherwise the game's dispatch.
  const answer = (id) => (talk.act ? talk.act(id) : dispatch('service', id));
  function vanish() {
    menu = '';
    stack = [];
    if (talk?.service) plainTalk();
    talk = null;
    talkPrinter.clear();
    layout();
    if (mode === 'title') cursor('title', titleButtons);
    else if (battling && !fight.busy) cursor('battle-' + fight.mode, fight.region);
    else region = null;
  }
  function leave() {
    dispatch('close');
    if (menu || talk) vanish();
  }
  function back() {
    if (talk?.service) {
      if (talk.cancel && talk.ready) answer(talk.cancel);
      return;
    }
    if (talk) {
      if (!held()) leave();
      return;
    }
    if (menu && local.section) {
      const prev =
        {
          summary: 'actions',
          actions: '',
          item: 'actions',
          area: 'entry',
          entry: '',
          use: '',
          stock: '',
          quantity: 'stock',
          keys: '',
        }[local.section] || '';
      local.section = prev;
      renderPage(true);
      return;
    }
    if (menu) {
      const prev = stack.pop();
      if (prev) open(prev, false);
      else leave();
      return;
    }
    if (battling) {
      fight.back();
      return;
    }
    if (photo) dispatch('close');
  }
  function advance() {
    if (!talk) return;
    if (talk.service) {
      // Speech in a scene may be hurried like any line: Confirm completes the line that is
      // being printed. It moves nothing on.
      if (talk.hurry && talkPrinter.writing()) {
        talkPrinter.finish();
        return;
      }
      // Continue exists only once the owner offers it, after everything has been played.
      if (talk.more && talk.ready && !held()) {
        sound('next');
        answer(talk.more.id);
      }
      return;
    }
    if (talkPrinter.writing()) {
      talkPrinter.finish();
      return;
    }
    // A jingle or a call the text waits for is heard out first.
    if (held()) return;
    sound('next');
    if (++talk.i >= talk.parts.length) {
      leave();
      return;
    }
    showLine();
  }
  function showLine() {
    const s = talk.parts[talk.i];
    q('#pk-fullspeech').textContent = s;
    talkPrinter.set(s, info.textSpeed);
    more.title = talk.i + 1 < talk.parts.length ? copy('dialogue.nextPage') : copy('dialogue.finish');
  }
  // Confirm in the text window: the chosen row of a service, otherwise the next page.
  function confirmTalk() {
    if (!talk) return;
    if (!talk.service || !talk.choices.length) return advance();
    if (!talk.ready) return;
    const n = items(talkEl).find((b) => b === doc.activeElement) || items(talkEl)[0];
    if (!n?.dataset.fu) return;
    sound('confirm');
    act(n.dataset.fu, n.dataset.val);
  }
  // Rows appear when their question has been printed, and take the cursor then.
  function serviceReady() {
    // A scene's control also waits for the scene: its owner says when it has been played.
    if (!talk?.service || talk.ready || talk.hold || talkPrinter.writing()) return;
    talk.ready = true;
    talkChoices.hidden = !talk.choices.length;
    more.hidden = !talk.more;
    const first = talk.choices[0] && 'service:' + talk.choices[0].id;
    cursor('service', talkEl, first);
    if (!items(talkEl).length) focus(talkEl, false);
  }
  function fieldOpen() {
    if (mode === 'play' && !battling && !photo) {
      open('start', false);
      sound('start');
    }
  }
  function serve(view, scene) {
    if (!view) {
      if (!talk?.service || !!talk.scene !== scene) return;
      const under = talk.under;
      talk.lost = null; // ended by its owner
      vanish();
      if (under) {
        // The speech the scene opened over (a battle report) is read now, from its first page.
        talk = under;
        q('#pk-speaker').textContent = under.name;
        layout();
        showLine();
        cursor('speech', talkEl);
      }
      return;
    }
    const text = words(view.text),
      choices = (view.choices || []).map((c) => ({ id: String(c.id), label: words(c.label), tip: c.tip })),
      rows = choices.map((c, i) =>
        menuRow('service', esc(c.label), c.id, {
          extra: `${i ? '' : 'data-initial'}${c.tip ? ` data-tip="${esc(c.tip)}"` : ''}`,
        }),
      ),
      box = talkChoices.firstElementChild,
      same = talk?.service && talk.key === view.key,
      note = words(view.note || '');
    menu = '';
    stack = [];
    toast.hidden = true;
    if (!same) {
      // A scene begins: nothing of a tooltip stays up or in the page behind it.
      if (scene && !talk?.scene) tips.clear();
      // A new step: the window keeps its place, the old rows go before the new line is read.
      const under = scene ? (talk?.service ? talk.under : talk) : null;
      talk = {
        service: true,
        scene,
        key: view.key,
        choices,
        cancel: view.cancel || null,
        more: view.more || null,
        ready: false,
        hold: view.ready === false,
        hurry: !!view.hurry,
        act: typeof view.act === 'function' ? view.act : null,
        lost: typeof view.lost === 'function' ? view.lost : null,
        under: under || null,
      };
      talkEl.classList.add('pk-service');
      talkEl.classList.toggle('pk-scene', scene);
      const figure = view.figure || null;
      if (talkFigure !== figure) {
        talkFigure?.remove();
        talkFigure = figure;
        if (figure) talkEl.insertBefore(figure, talkEl.firstChild);
      }
      talkEl.tabIndex = -1;
      talkEl.dataset.service = String(view.key ?? '');
      talkChoices.hidden = true;
      more.hidden = true;
      if (box.dataset.html !== rows.join('')) {
        box.dataset.html = rows.join('');
        box.innerHTML = rows.join('');
      }
      const label = view.more ? words(view.more.label) : copy('dialogue.continue');
      more.title = label;
      more.setAttribute('aria-label', label);
      q('#pk-speaker').textContent = words(view.name) || term('sloppymon');
      q('#pk-fullspeech').textContent = text;
    }
    if (talkNote.textContent !== note) talkNote.textContent = note;
    talkNote.hidden = !note;
    layout();
    if (same) {
      // The scene has been played: its control may answer now, if its line is printed.
      if (talk.hold && view.ready !== false) {
        talk.hold = false;
        serviceReady();
      }
      return;
    }
    // A question is printed like speech and its rows wait for it. A status line that takes
    // no answer is shown whole, so a short step can never cut its own text off.
    const asks = choices.length > 0 || !!view.typed;
    talkPrinter.set(text, info.textSpeed, !asks, serviceReady);
    if (!talk.ready && !items(talkEl).length) focus(talkEl, false);
  }
  const api = {
    title(exists = false, hasStoredJourney = exists) {
      mode = 'title';
      hasSave = !!exists;
      occupied = !!hasStoredJourney;
      battling = false;
      photo = false;
      fight.show(null);
      vanish();
      drawTitle();
    },
    play() {
      mode = 'play';
      battling = false;
      photo = false;
      fight.show(null);
      vanish();
    },
    sync(s, extra = {}) {
      setState(s);
      info = { ...info, ...extra };
      if ('photo' in extra) photo = !!extra.photo;
      layout();
      streamPad.show(!!info.streamButton);
      if (field.hidden) streamPad.release();
      if (menu && menu !== 'start') renderPage();
      else if (battling) fight.sync(s);
      tips.sync();
    },
    /** The place board. `note` is a second line for a place ahead of the story (or nothing):
     * the board then stays up a little longer, to be read. */
    area(name, sub = '', note = '') {
      if (field.hidden || !name) return;
      board.querySelector('strong').textContent = words(name);
      board.title = words(sub);
      const line = board.querySelector('.pk-board-note');
      line.textContent = words(note);
      line.hidden = !note;
      board.classList.toggle('ahead', !!note);
      board.hidden = false;
      win.clearTimeout(arriveTimer);
      arriveTimer = win.setTimeout(() => (board.hidden = true), note ? 4600 : 2700);
    },
    touchHints() {
      return !!info.touchHints;
    },
    prompt(s = '') {
      const text = words(s).trim();
      if (prompt.lastElementChild.textContent !== text) prompt.lastElementChild.textContent = text;
      prompt.hidden = !text;
    },
    dialogue(name, s) {
      const speech = {
        i: 0,
        parts: splitSpeech(words(s), win.innerWidth < 560 ? 145 : 250),
        name: words(name) || term('sloppymon'),
      };
      // A scene keeps the text window: what is said meanwhile is read when it has ended.
      if (talk?.scene) {
        talk.under = speech;
        return;
      }
      menu = '';
      stack = [];
      if (talk?.service) plainTalk();
      talk = speech;
      q('#pk-speaker').textContent = speech.name;
      toast.hidden = true;
      layout();
      showLine();
      cursor('speech', talkEl);
    },
    service(view) {
      if (talk?.scene) return; // a scene holds the window: the counter waits behind it
      serve(view, false);
    },
    /** A scene in the text window (see above). null ends it and hands the window back. */
    scene(view) {
      serve(view, true);
    },
    /** True while a scene has the text window. */
    scening() {
      return !!talk?.scene;
    },
    /** A slate with no control over the whole interface, or null to take it away. */
    curtain(node) {
      if (curtainEl && curtainEl !== node) curtainEl.remove();
      curtainEl = node || null;
      if (node) tips.clear(); // a slate is over everything: no tooltip stays under it
      if (node && node.parentNode !== root) root.append(node);
      layout();
    },
    /** A pad's A button: the same as Confirm on the text window. False when nothing took it. */
    confirm() {
      if (!talk || menu) return false;
      confirmTalk();
      return true;
    },
    talking() {
      return !!talk && !menu;
    },
    /** True while a service has the text window. */
    serving() {
      return !!talk?.service;
    },
    toast(s) {
      noticeByInput = typeof s === 'function' ? s : null;
      if (noticeByInput) s = noticeByInput(!!info.touchHints);
      if (!s) {
        toast.hidden = true;
        return;
      }
      if (talk || battling) return;
      toast.hidden = false;
      toastPrinter.clear();
      toast.lastElementChild.textContent = words(s);
      toastPrinter.set(s, info.textSpeed);
      win.clearTimeout(noteTimer);
      noteTimer = win.setTimeout(() => (toast.hidden = true), clampTime(words(s).length));
    },
    panel(name, s) {
      setState(s);
      if (!name) {
        vanish();
        return;
      }
      open(name, false);
    },
    battle(s, msg, opts = {}) {
      if (!s || (!s.battle && !s.enemy)) {
        battling = false;
        fight.show(null);
        layout();
        return;
      }
      if (!s.battle) s = { ...state, battle: s };
      mode = 'play';
      battling = true;
      photo = false;
      menu = '';
      if (talk?.service) plainTalk();
      talk = null;
      toast.hidden = true;
      layout();
      fight.show(s, msg, opts);
    },
    beat(ev) {
      fight.beat(ev);
    },
    /**
     * The approach card (src/ui/approach-card.js): the facts of one wild SloppyMon, or null
     * for none. A display of the field: it is down whenever the field interface is, and may be
     * called on every frame.
     */
    approach(facts, opts) {
      if (!facts || field.hidden || mode !== 'play') approach.hide(opts?.time);
      else approach.show(facts, opts);
    },
    /**
     * The mark over somebody who has seen the player (src/ui/spot-mark.js): a scene
     * { key, kind, name } and the point of the picture to hang it from, or null for none.
     */
    spot(scene, at) {
      if (!scene || field.hidden || mode !== 'play') spot.hide();
      else spot.show(scene, at);
    },
    photo(on) {
      photo = !!on;
      layout();
      if (photo) cursor('photo', q('.pk-photo'));
    },
    close() {
      if (talk?.scene) return; // only its owner ends a scene
      vanish();
    },
    isModal() {
      return !!(menu || talk || curtainEl || (battling && fight.mode !== 'command'));
    },
    /** The tooltips of this interface (src/ui/tooltips.js), for diagnostics and tests. */
    tips,
  };
  function act(op, value) {
    if (battling && !talk && !menu && fight.click(op, value)) return;
    switch (op) {
      case 'start':
        fieldOpen();
        break;
      case 'open':
      case 'page':
      case 'sub':
        open(value);
        break;
      case 'back':
        back();
        break;
      case 'close':
        leave();
        break;
      case 'advance':
        advance();
        break;
      case 'service':
        if (talk?.service && talk.ready && talk.choices.some((c) => c.id === value)) answer(value);
        break;
      case 'fresh':
        open('fresh');
        break;
      case 'new':
      case 'continue':
      case 'prologue':
      case 'sound':
      case 'photo':
      case 'interact':
        dispatch(op);
        break;
      case 'lead':
      case 'heal':
        local.section = '';
        dispatch(op === 'heal' ? 'potion' : op, Number(value));
        break;
      case 'inspect':
      case 'travel':
        dispatch(op, value);
        break;
      case 'buy': {
        const quantity = Math.min(
          99,
          Math.max(1, local.qty || 1),
          Math.floor(num(state.money) / (SHOP[value]?.price || Infinity)),
        );
        if (quantity > 0) dispatch('buy', { item: value, quantity });
        break;
      }
      case 'care-pick':
        local.careSlot = Number(value);
        local.section = 'care-confirm';
        renderPage(true, 'care-board:' + value);
        break;
      case 'care-board':
      case 'care-collect':
        if (menu === 'daycare') dispatch(op, op === 'care-board' ? Number(value) : undefined);
        break;
      case 'shop-stock':
        local.section = 'stock';
        renderPage(true, 'stock:' + (local.stock || 'balls'));
        break;
      case 'stock':
        local.stock = value;
        local.qty = 1;
        local.section = 'quantity';
        renderPage(true, 'buy:' + value);
        break;
      case 'qty':
        if (changeQuantity(body, state, local, Number(value))) lastBody = bodyHTML();
        break;
      case 'pc-party':
        local.deposit = Number(value);
        renderPage(true, 'pc-party:' + value);
        break;
      case 'pc-page':
        local.pcPage = Math.max(0, (local.pcPage || 0) + Number(value));
        local.box = local.pcPage * 18;
        renderPage(true);
        break;
      case 'save-now':
        dispatch('save');
        break;
      case 'speed':
        info.textSpeed = value;
        try {
          win.localStorage.setItem('kanto.yellow.text-speed', value);
        } catch {}
        dispatch('text-speed', value);
        renderPage(true, 'speed:' + value);
        break;
      case 'exp-share':
        if ((info.expShare !== false) !== (value === 'on')) dispatch('exp-share', value === 'on');
        break;
      case 'audio':
        if (info.muted !== (value === 'off')) dispatch('sound');
        break;
      case 'hints':
        // A choice of this device, like the text speed. It takes effect at once.
        hints.set(value === 'on');
        info.hints = hints.enabled;
        tips.set(hints.enabled);
        renderPage(true, 'hints:' + value);
        break;
      case 'stream-button':
        if (!!info.streamButton !== (value === 'on')) dispatch('stream-button', value === 'on');
        break;
      case 'legend':
        local.section = local.section === 'keys' ? '' : 'keys';
        renderPage(true, 'legend:');
        // The list opens under the last setting, which on a laptop is below the fold of the
        // page: it is brought into view, or the button seemed to do nothing but change its name.
        if (local.section === 'keys') q('.pk-key-legend')?.scrollIntoView?.({ block: 'nearest' });
        break;
      case 'map':
        open('map');
        break;
      case 'town':
        local.town = value;
        renderPage(true, 'town:' + value);
        break;
      case 'member':
        local.member = +value;
        local.section = 'actions';
        renderPage(true, 'summary:');
        break;
      case 'summary':
        local.section = 'summary';
        renderPage(true, 'summary-tab:' + (local.summary || 'info'));
        break;
      case 'summary-tab':
        local.summary = value;
        renderPage(true, `summary-tab:${value}`);
        break;
      case 'party-item':
        local.section = 'item';
        renderPage(true);
        break;
      case 'entry':
        if (
          ![
            ...(state.dex?.seen || []),
            ...(state.dex?.caught || []),
            ...(state.party || []).map((m) => m.species),
          ].includes(value)
        ) {
          api.toast(copy('shell.noDexData'));
          break;
        }
        local.dex = value;
        local.section = 'entry';
        renderPage(true, 'dex-area:');
        dispatch('cry', value); // an entry that is opened calls, as the original's does
        break;
      case 'dex-area':
        local.section = local.section === 'area' ? 'entry' : 'area';
        renderPage(true, 'dex-area:');
        break;
      case 'cry':
        dispatch('cry', value);
        break;
      case 'pocket':
        local.pocket = value;
        local.item = null;
        renderPage(true, `pocket:${value}`);
        break;
      case 'item':
        local.item = value;
        renderPage(true, `item:${value}`);
        break;
      case 'play-flute':
        if (menu === 'bag' && local.pocket === 'key' && local.item === 'flute') dispatch(op);
        break;
      case 'use-item':
        local.section = 'use';
        renderPage(true);
        break;
      case 'filter':
        local.filter = value;
        renderPage(true);
        break;
      case 'boxpick':
        local.box = +value;
        renderPage(true);
        break;
      case 'deposit':
        dispatch('storage', { party: +value, box: -1 });
        break;
      case 'withdraw':
        dispatch('storage', {
          party: local.swap ?? (state.party.length < 6 ? -1 : state.party.length - 1),
          box: +value,
        });
        break;
    }
  }
  root.addEventListener('click', (e) => {
    const n = e.target.closest?.('[data-fu]');
    if (!visible(n) || n.getAttribute('aria-disabled') === 'true') return;
    if (field.contains(n) && doc.activeElement !== n) focus(n, false);
    if (
      region?.querySelector('[data-exclusive]') &&
      !items(region).includes(n) &&
      n.dataset.fu !== 'back'
    )
      return;
    e.stopPropagation();
    // (a page of text has its own sound, when it is turned)
    if (!['interact', 'advance', 'start'].includes(n.dataset.fu)) sound(n.dataset.fu === 'back' ? 'back' : 'confirm');
    act(n.dataset.fu, n.dataset.val);
  });
  root.addEventListener('focusin', (e) => {
    if (region?.contains(e.target) && e.target.matches(selector)) mark(e.target);
  });
  root.addEventListener('pointermove', (e) => {
    if (!e.movementX && !e.movementY) return;
    const n = e.target.closest?.('[data-fu]');
    if (
      n &&
      region?.contains(n) &&
      items(region).includes(n) &&
      visible(n) &&
      e.pointerType === 'mouse' &&
      n !== doc.activeElement
    ) {
      focus(n, false);
      mark(n);
    }
  });
  root.addEventListener('change', (e) => {
    const f = e.target.dataset.fuSelect;
    if (f === 'town') local.town = e.target.value;
    else if (['deposit', 'swap'].includes(f)) local[f] = Number(e.target.value);
    else return;
    // Never detach an active native picker. Only its dependent display and actions change.
    const next = doc.createElement('template'),
      previous = doc.activeElement;
    next.innerHTML = lastBody = bodyHTML();
    const parts =
      f === 'town'
        ? ['.pk-map-display', '.pk-map-choice p', '[data-fu=travel]']
        : f === 'deposit'
          ? ['.pk-pc-party', '[data-fu=deposit]']
          : ['[data-fu=withdraw]'];
    for (const s of parts) {
      const replacement = next.content.querySelector(s);
      if (replacement) body.querySelector(s)?.replaceWith(replacement);
    }
    if (!previous.isConnected) cursor(viewKey, sheet, signature(previous));
  });
  win.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
      tips.key();
      const code = keyCode(e),
        confirm = ['Enter', 'Space', 'KeyZ'].includes(code),
        cancel = ['Escape', 'KeyX', 'Backspace'].includes(code),
        dir = dirKeys[code],
        consume = () => {
          e.preventDefault();
          e.stopImmediatePropagation();
        };
      // The battle entrance is up: every key is taken, so that none reaches the fight beneath,
      // and none does anything. It leaves by itself (src/presentation/battle-entry.js).
      if (curtainEl) {
        consume();
        return;
      }
      // The model viewer (src/specimen.js) is a window of this interface with a 3D picture and
      // its own Back button. Cancel and Confirm are that button; A and D turn the model.
      const viewer = root.querySelector('.sp-card');
      if (root.inert || viewer) {
        if (!viewer) return;
        if (cancel) {
          consume();
          if (!e.repeat) viewer.querySelector('button')?.click();
          return;
        }
        if (code === 'Space' && doc.activeElement?.matches('.sp-layout')) return;
        if (confirm) {
          consume();
          if (!e.repeat) {
            const button = doc.activeElement?.closest?.('button');
            (button && viewer.contains(button) ? button : viewer.querySelector('button'))?.click();
          }
          return;
        }
        if (code === 'KeyA' || code === 'KeyD') {
          consume();
          win.dispatchEvent(
            new win.KeyboardEvent('keydown', {
              key: code === 'KeyA' ? 'ArrowLeft' : 'ArrowRight',
              code: code === 'KeyA' ? 'ArrowLeft' : 'ArrowRight',
              bubbles: true,
              cancelable: true,
            }),
          );
        }
        return;
      }
      if (!menu && !talk && !battling && mode === 'play' && !photo) {
        const button = field.contains(doc.activeElement) && doc.activeElement.matches('button');
        if (code === 'Escape' || (code === 'Enter' && !button)) {
          consume();
          if (!e.repeat) fieldOpen();
        }
        return;
      }
      if (photo && !menu && !talk) {
        if (code === 'Tab') {
          consume();
          focus(q('.pk-photo button'));
        } else if (cancel || confirm) {
          consume();
          if (!e.repeat) dispatch('close');
        }
        return;
      }
      if (
        !menu &&
        !talk &&
        mode === 'title' &&
        (!titleButtons.children.length ||
          code === 'Tab' ||
          (doc.activeElement !== doc.body && !title.contains(doc.activeElement)))
      )
        return;
      if (battling && fight.busy && !talk) {
        // A turn that is being told owns these keys and does nothing with them: no key
        // shortens a beat, a thrown ball or its line.
        if (code === 'Tab' || dir || cancel || confirm || /^Digit[1-4]$/.test(code)) {
          consume();
          if (code === 'Tab') focus(con, false);
        }
        return;
      }
      // Let the platform open, navigate and dismiss its picker (including type-ahead).
      // Once collapsed, Tab moves within the sheet; Escape/Backspace leaves the sheet.
      const select = doc.activeElement;
      if (
        select?.matches('select[data-fu-select]') &&
        (!['Tab', 'Escape', 'Backspace'].includes(code) ||
          (win.CSS?.supports('selector(select:open)') && select.matches(':open')))
      )
        return;
      if (cancel) {
        consume();
        // Inside a service Cancel is only what the service offers: nothing while it runs.
        if (!e.repeat && (!talk?.service || (talk.cancel && talk.ready)) && !(talk && held())) {
          sound('back');
          back();
        }
        return;
      }
      if (talk && (confirm || code === 'KeyE')) {
        consume();
        if (!e.repeat) confirmTalk();
        return;
      }
      if (
        doc.activeElement?.matches('.pk-dex-row') &&
        ['Home', 'End', 'PageUp', 'PageDown'].includes(code)
      ) {
        consume();
        const row = doc.activeElement,
          ledger = row.parentElement,
          rows = [...ledger.children],
          page = Math.max(1, Math.floor(ledger.clientHeight / row.offsetHeight)),
          step = code === 'PageUp' ? -page : page,
          i =
            code === 'Home'
              ? 0
              : code === 'End'
                ? rows.length - 1
                : Math.max(0, Math.min(rows.length - 1, rows.indexOf(row) + step));
        focus(rows[i]);
        return;
      }
      if (
        menu &&
        body.contains(doc.activeElement) &&
        scrollReading(body, code, e.shiftKey, doc.activeElement === body)
      ) {
        consume();
        return;
      }
      if (dir && menu === 'map' && doc.activeElement?.dataset.fu === 'town') {
        const t = atlas.towns.find((t) => t.id === doc.activeElement.dataset.val),
          [x, z] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
        const next = atlas.towns
          .map((v) => {
            const dx = v.x - t.x,
              dz = v.z - t.z,
              along = dx * x + dz * z;
            return {
              v,
              score: along > 0 ? Math.hypot(dx, dz) + Math.abs(dx * z - dz * x) * 2 : Infinity,
            };
          })
          .sort((a, b) => a.score - b.score)[0];
        consume();
        if (Number.isFinite(next?.score)) {
          local.town = next.v.id;
          renderPage(true, 'town:' + local.town);
          sound('move');
        }
        return;
      }
      if (dir) {
        consume();
        nav(dir);
        return;
      }
      if (code === 'Tab') {
        if (battling && fight.mode === 'command' && !menu && !talk) return;
        consume();
        nav(e.shiftKey ? 'left' : 'right', true);
        return;
      }
      if (confirm) {
        consume();
        if (e.repeat) return;
        const n = items(region).find((b) => b === doc.activeElement) || items(region)[0];
        if (n?.getAttribute('aria-disabled') === 'true') return;
        if (n?.dataset.fu) {
          sound('confirm');
          act(n.dataset.fu, n.dataset.val);
        } else if (n) n.click();
        return;
      }
    },
    true,
  );
  api.title(false);
  return api;
}
const clampTime = (n) => Math.min(6500, Math.max(2200, n * 42));
