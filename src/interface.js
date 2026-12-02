import './interface.css';
import { SHOP } from './core/content.js';
import './ui/team.css';
import { createAtlasArt } from './ui/atlas.js';
import { pageBody, pages } from './ui/pages.js';
import './ui/cartridge.css';
import { fightView } from './ui/fight.js';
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
const fresh = () => ({
  party: [],
  box: [],
  bag: {},
  badges: [],
  dex: { seen: [], caught: [] },
  flags: {},
});
const startEntries = [
  ['guide', 'SloppyDEX', 'guide'],
  ['party', 'Sloppymon', 'ball'],
  ['bag', 'BAG', 'bag'],
  ['card', '', 'badge'],
  ['save', 'SAVE', 'journal'],
  ['settings', 'OPTIONS', 'settings'],
  ['exit', 'EXIT', 'back'],
];
const help = {
  guide: 'Check the Sloppymon you have seen and caught.',
  party: 'Check your Sloppymon and change your party.',
  bag: 'Use an item or open the Town Map.',
  card: 'Look at your Trainer Card and Gym Badges.',
  save: 'Save your adventure on this device.',
  settings: 'Change the way you play.',
  exit: 'Return to your adventure.',
};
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
const selector = 'button:not(:disabled),select:not(:disabled),[role=button][tabindex]';
const signature = (n) => (n ? `${n.dataset.fu || n.dataset.fuSelect}:${n.dataset.val ?? ''}` : '');
/** Game state belongs to main. Public API: title, play, sync, area, prompt, dialogue, toast,
 * panel, battle(state,text,{busy}), beat({text,own:{hp,maxHp},foe:{hp,maxHp}}), photo, close, isModal.
 * Existing commands: new, continue, prologue, interact, close, sound, reduced, photo, inspect(species),
 * battle({type,index?}), travel(id), buy({item,quantity}), lead(index), potion(index), storage({party,box}),
 * joystick({x,z}), sprint(bool). Menu hierarchy and keyboard ownership live here.
 * Extension hooks: menu-sound('move'|'confirm'|'back'), save, text-speed('slow'|'normal'|'fast'|'instant'), cry(species).
 */
export function createUI(root, dispatch = () => {}, atlas = {}) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    mapArt = createAtlasArt(atlas),
    mem = new Map();
  let state = fresh(),
    info = {
      reduced: !!win.matchMedia?.('(prefers-reduced-motion:reduce)').matches,
      textSpeed: 'normal',
    },
    mode = 'title',
    hasSave = false,
    menu = '',
    stack = [],
    talk = null,
    battling = false,
    photo = false,
    lastBody = '',
    lastTitle = '',
    viewKey = '',
    region = null,
    arriveTimer = 0,
    noteTimer = 0;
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
  root.classList.add('fu-root', 'pk-ui');
  root.innerHTML = `<section class="pk-title" aria-label="Sloppymon Yellow title screen"><div class="pk-title-copy"><h1><span>Sloppymon</span><strong>Yellow</strong></h1><p class="pk-edition">${icon('electric')} Special Ickatchu Edition</p><div class="pk-title-choices pk-box"></div><small class="pk-start-hint"><kbd>ENTER</kbd> START</small></div></section><section class="pk-field" hidden><div class="pk-field-open">${btn('start', ball() + ' <b>MENU</b>', undefined, { title: 'Open Start menu' })}</div><button type="button" class="fu-prompt pk-box" data-fu="interact" hidden><kbd>E</kbd><span></span></button><div class="pk-touch"><div class="fu-stick" aria-hidden="true"><i></i></div><div class="pk-thumb-buttons">${btn('interact', 'A', undefined, { title: 'Interact' })}<button type="button" class="fu-touch-run" aria-label="Hold to run">B</button></div></div></section><div class="pk-placeboard" hidden>${icon('pin')}<strong></strong></div><section class="pk-photo" hidden>${btn('photo', 'Exit photo mode', undefined, { cls: 'pk-box' })}</section><section class="pk-fight" aria-label="Sloppymon battle" hidden></section><div class="pk-menu" hidden><section class="pk-start pk-box" role="dialog" aria-modal="true" aria-label="Start menu" hidden><header>${ball()} START</header><div class="pk-start-list"></div><p class="pk-start-tip"></p></section><section class="pk-sheet pk-box" role="dialog" aria-modal="true" aria-labelledby="fu-sheet-name" hidden><header class="pk-sheet-head"><span class="pk-screen-icon"></span><h2 id="fu-sheet-name"></h2>${btn('back', 'Back', undefined, { cls: 'pk-back', title: 'Go back' })}</header><div class="pk-body"></div></section></div><section class="pk-talk" role="dialog" aria-modal="true" aria-labelledby="pk-speaker" aria-describedby="pk-fullspeech" hidden><div class="pk-box pk-speechbox"><b class="pk-speaker" id="pk-speaker"></b><p id="fu-speech" aria-hidden="true"></p><span id="pk-fullspeech" class="pk-sr"></span><button type="button" data-fu="advance" class="pk-more" title="Continue dialogue" aria-label="Continue dialogue"><span aria-hidden="true">▼</span></button></div></section><aside class="pk-toast pk-box" role="status" aria-live="polite" hidden></aside>`;
  const q = (s) => root.querySelector(s),
    field = q('.pk-field'),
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
    toast = q('.pk-toast'),
    toastPrinter = printer(win, toast),
    board = q('.pk-placeboard'),
    prompt = q('.fu-prompt'),
    con = q('.pk-fight'),
    resetThumb = thumbInput(root, dispatch);
  const fight = fightView(con, dispatch, cursor, () => info);
  const sound = (kind) => {
    if (!info.muted) dispatch('menu-sound', kind);
  };
  const visible = (el) =>
    el &&
    !el.closest('[hidden],[inert]') &&
    !(el.disabled || el.getAttribute('aria-disabled') === 'true');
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
    mem.set(viewKey, signature(n));
    if (menu === 'start') q('.pk-start-tip').textContent = help[n.dataset.val] || '';
    if (fight.active) fight.focus();
  }
  function nav(direction) {
    const all = items(region);
    if (!all.length) return;
    const node =
        all.find((e) => e === doc.activeElement) ||
        all.find((e) => e.classList.contains('pk-current')) ||
        all[0],
      i = all.indexOf(node);
    const scope = node.closest('[data-cols]');
    const cols = Number(scope?.dataset.cols) || 1;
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
    root.classList.toggle('pk-reduced', !!info.reduced);
    title.hidden = mode !== 'title' || !!menu;
    field.hidden = mode !== 'play' || !!menu || !!talk || battling || photo;
    menuEl.hidden = !menu;
    start.hidden = menu !== 'start';
    sheet.hidden = !menu || menu === 'start';
    talkEl.hidden = !talk;
    con.hidden = !battling || !!talk || !!menu;
    q('.pk-photo').hidden = !photo || !!menu || !!talk;
    if (field.hidden) {
      resetThumb();
      board.hidden = true;
    }
    if (!field.hidden && mode === 'play') {
      region = null;
      viewKey = '';
    }
  }
  function setState(next) {
    if (next && Array.isArray(next.party)) state = next;
  }
  function drawTitle() {
    const html = `${hasSave ? menuRow('continue', 'CONTINUE') : ''}${menuRow(hasSave ? 'fresh' : 'new', 'NEW GAME')}${menuRow('open', 'OPTIONS', 'settings')}${menuRow('prologue', 'OPENING MOVIE')}`;
    if (html !== lastTitle) {
      titleButtons.innerHTML = lastTitle = html;
    }
    if (!title.hidden) cursor('title', titleButtons);
  }
  function startMenu() {
    const html = startEntries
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
      return `<p class="pk-question">Start a new game? This will replace the saved adventure.</p>${menuRow('back', 'NO')}${menuRow('new', 'YES')}`;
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
        fresh: 'New game',
        bag: 'Bag',
        save: 'Save',
        card: 'Trainer Card',
        guide: 'Sloppydex',
        notes: 'Adventure notes',
        map: 'Town Map',
        settings: 'Options',
      }[menu] ||
      pages[menu]?.[2] ||
      menu;
    const heading = q('#fu-sheet-name');
    if (heading.textContent !== name) heading.textContent = name;
    const key = menu + (local.section ? ':' + local.section : '');
    sheet.dataset.page = menu;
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
      pokedex: 'guide',
      dex: 'guide',
      controls: 'settings',
      options: 'settings',
      trainer: 'card',
      storage: 'box',
      mart: 'shop',
    };
    name = aliases[name] || name;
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
  function vanish() {
    menu = '';
    stack = [];
    talk = null;
    talkPrinter.clear();
    layout();
    if (mode === 'title') cursor('title', titleButtons);
    else if (battling && !fight.busy) cursor('battle-' + fight.mode, fight.region);
    else {
      region = null;
      focus(root.parentElement?.querySelector('#world'));
    }
  }
  function leave() {
    dispatch('close');
    if (menu || talk) vanish();
  }
  function back() {
    if (talk) {
      leave();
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
    if (talkPrinter.writing()) {
      talkPrinter.finish();
      return;
    }
    if (++talk.i >= talk.parts.length) {
      leave();
      return;
    }
    showLine();
  }
  function showLine() {
    const s = talk.parts[talk.i];
    q('#pk-fullspeech').textContent = s;
    talkPrinter.set(s, info.textSpeed, info.reduced);
    q('.pk-more').title = talk.i + 1 < talk.parts.length ? 'Next page' : 'Finish dialogue';
  }
  function fieldOpen() {
    if (mode === 'play' && !battling && !photo) {
      open('start', false);
      sound('confirm');
    }
  }
  const api = {
    title(exists = false) {
      mode = 'title';
      hasSave = !!exists;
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
      if (menu && menu !== 'start') renderPage();
      else if (battling) fight.sync(s);
    },
    area(name, sub = '') {
      if (field.hidden || !name) return;
      board.querySelector('strong').textContent = words(name);
      board.title = words(sub);
      board.hidden = false;
      win.clearTimeout(arriveTimer);
      arriveTimer = win.setTimeout(() => (board.hidden = true), 2700);
    },
    prompt(s = '') {
      const text = words(s).trim();
      if (prompt.lastElementChild.textContent !== text) prompt.lastElementChild.textContent = text;
      prompt.hidden = !text;
    },
    dialogue(name, s) {
      menu = '';
      stack = [];
      const full = words(s);
      talk = { i: 0, parts: splitSpeech(full, win.innerWidth < 560 ? 145 : 250) };
      q('#pk-speaker').textContent = words(name) || 'Sloppymon';
      toast.hidden = true;
      layout();
      showLine();
      cursor('speech', talkEl);
    },
    toast(s) {
      if (!s) {
        toast.hidden = true;
        return;
      }
      if (talk || battling) return;
      toast.hidden = false;
      toastPrinter.clear();
      toastPrinter.set(s, info.textSpeed, info.reduced);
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
      talk = null;
      toast.hidden = true;
      layout();
      fight.show(s, msg, opts);
    },
    beat(ev) {
      fight.beat(ev);
    },
    photo(on) {
      photo = !!on;
      layout();
      if (photo) cursor('photo', q('.pk-photo'));
    },
    close() {
      vanish();
    },
    isModal() {
      return !!(menu || talk || (battling && fight.mode !== 'command'));
    },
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
      case 'fresh':
        open('fresh');
        break;
      case 'new':
      case 'continue':
      case 'prologue':
      case 'sound':
      case 'reduced':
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
        local.qty = Math.max(1, Math.min(99, (local.qty || 1) + Number(value)));
        renderPage(true, 'qty:' + value);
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
      case 'anim':
        if (info.reduced !== (value === 'off')) dispatch('reduced', value === 'off');
        break;
      case 'audio':
        if (info.muted !== (value === 'off')) dispatch('sound');
        break;
      case 'legend':
        local.section = local.section === 'keys' ? '' : 'keys';
        renderPage(true, 'legend:');
        break;
      case 'map':
        open('map');
        break;
      case 'town':
        local.town = value;
        renderPage(true);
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
          api.toast('No data for this Sloppymon yet.');
          break;
        }
        local.dex = value;
        local.section = 'entry';
        renderPage(true, 'dex-area:');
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
    if (!n || !visible(n)) return;
    if (
      region?.querySelector('[data-exclusive]') &&
      !items(region).includes(n) &&
      n.dataset.fu !== 'back'
    )
      return;
    e.stopPropagation();
    if (n.dataset.fu !== 'interact') sound(n.dataset.fu === 'back' ? 'back' : 'confirm');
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
      focus(n);
      mark(n);
    }
  });
  root.addEventListener('change', (e) => {
    const f = e.target.dataset.fuSelect;
    if (f === 'town') local.town = e.target.value;
    else if (['deposit', 'swap'].includes(f)) local[f] = Number(e.target.value);
    else return;
    renderPage(true);
  });
  win.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
      const code = keyCode(e),
        confirm = ['Enter', 'Space', 'KeyZ'].includes(code),
        cancel = ['Escape', 'KeyX', 'Backspace'].includes(code),
        dir = dirKeys[code],
        consume = () => {
          e.preventDefault();
          e.stopImmediatePropagation();
        };
      // The two 3D scenes are mounted by main outside this root. Extend their
      // existing buttons rather than duplicating the viewer or letting a key reach the field.
      if (root.inert) {
        const viewer = doc.querySelector('.sp-card'),
          movie = doc.querySelector('.prologue');
        if (!viewer && !movie) return;
        if (cancel) {
          consume();
          if (!e.repeat)
            (viewer?.querySelector('button') || movie?.querySelector('.pro-skip'))?.click();
          return;
        }
        if (confirm) {
          consume();
          if (!e.repeat) {
            const button = doc.activeElement?.closest?.('button');
            (button && (viewer || movie).contains(button)
              ? button
              : viewer?.querySelector('button') || movie?.querySelector('.pro-next')
            )?.click();
          }
          return;
        }
        if (dir && movie) {
          consume();
          focus(
            doc.activeElement === movie.querySelector('.pro-next')
              ? movie.querySelector('.pro-skip')
              : movie.querySelector('.pro-next'),
          );
          return;
        }
        if (viewer && (code === 'KeyA' || code === 'KeyD')) {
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
        if (['Enter', 'Escape'].includes(code)) {
          consume();
          if (!e.repeat) fieldOpen();
        }
        return;
      }
      if (photo && !menu && !talk) {
        if (cancel || confirm) {
          consume();
          if (!e.repeat) dispatch('close');
        }
        return;
      }
      if (!menu && !talk && mode === 'title' && !titleButtons.children.length) return;
      if (battling && fight.busy && !talk) {
        if (dir || cancel || confirm || /^Digit[1-4]$/.test(code)) {
          consume();
          if (confirm) fight.skip();
        }
        return;
      }
      if (cancel) {
        consume();
        if (!e.repeat) {
          sound('back');
          back();
        }
        return;
      }
      if (talk && (confirm || code === 'KeyE')) {
        consume();
        if (!e.repeat) advance();
        return;
      }
      if (
        dir &&
        doc.activeElement?.tagName === 'SELECT' &&
        ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code)
      ) {
        consume();
        const n = doc.activeElement,
          l = n.options.length;
        n.selectedIndex = (n.selectedIndex + (dir === 'left' ? -1 : 1) + l) % l;
        n.dispatchEvent(new win.Event('change', { bubbles: true }));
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
        consume();
        nav(e.shiftKey ? 'left' : 'right');
        return;
      }
      if (confirm) {
        consume();
        if (e.repeat) return;
        const n = items(region).find((b) => b === doc.activeElement) || items(region)[0];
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
