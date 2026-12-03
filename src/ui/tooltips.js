// Tooltips for the menus: point at an option and a stack of cards says what it is, with a card
// under it for every keyword in its text, and cards for the keywords in those.
//
//   mouse      hover: the stack shows at once and goes when the pointer leaves
//   keys, pad  the cursor row: the stack shows once the cursor has rested on a row
//   touch      press and hold an option: the stack shows while the finger is down, and the
//              option is not activated; a tap activates as it always did
//
// Only while Hints are on in Options (src/ui/hints.js; off by default). While they are off
// nothing of this is in the page: no layer, no listener, no timer, no description, no mark.
//
// A tooltip is a description, never a control: the layer is inert, takes no input and blocks
// none, and nothing waits for it. What is said comes from src/ui/tooltip-book.js, where a card
// goes from src/ui/tooltip-layout.js. See docs/TOOLTIPS.md.
import './tooltips.css';
import { cardSentences, optionCard, richText, stackOf } from './tooltip-book.js';
import { cardWidth, placeStack, stripWidth } from './tooltip-layout.js';
import { esc } from './marks.js';
import { copy } from '../locales/ui/index.js';

/** Milliseconds the cursor rests on a row before its stack shows (keys and pad). */
export const REST = 450;
/** Milliseconds a finger holds an option before its stack shows. */
export const HOLD = 350;
/** Pixels a finger may wander during a hold. */
export const SLOP = 10;
/**
 * A stack that needs several pages turns them by itself. A page stays up for as long as its
 * new cards take to read: PAGE_PACE milliseconds for each pixel of their height (the drawn
 * text is what is measured, never the words), no less than PAGE_LEAST and no more than PAGE_MOST.
 */
export const PAGE_PACE = 40;
export const PAGE_LEAST = 4000;
export const PAGE_MOST = 12000;
export const pageDwell = (pixels) => Math.max(PAGE_LEAST, Math.min(PAGE_MOST, PAGE_PACE * pixels));
export const DESCRIPTION_ID = 'pk-tip-says';
const ROWS = 'button[data-fu],[data-fu-select]';
// Where an option's menu is: the window the stack keeps clear of when there is room.
const WINDOWS = '.pk-start,.pk-sheet,.pk-choices,.pk-title-choices,.pk-plate,.pk-approach';

/** What an element says it is: [kind, argument] of its mark, else of its action. */
export function specOf(el) {
  const tip = el.getAttribute('data-tip');
  if (tip) {
    const at = tip.indexOf(':');
    return at < 0 ? [tip, ''] : [tip.slice(0, at), tip.slice(at + 1)];
  }
  if (el.dataset.fuSelect) return ['select', el.dataset.fuSelect];
  return [el.dataset.fu, el.dataset.val];
}
function cardMarkup(c, i) {
  const facts = c.facts.length
    ? `<dl class="pk-tip-facts">${c.facts.map(([k, v]) => `<div><dt>${richText(k)}</dt><dd>${richText(v)}</dd></div>`).join('')}</dl>`
    : '';
  return `<article class="pk-tip pk-box" data-depth="${c.depth}"><header><span class="pk-tip-mark">${c.icon || ''}</span><b>${esc(c.title)}</b>${
    i ? '' : '<small class="pk-tip-pager" hidden><span></span><i></i></small>'
  }</header>${facts}${c.text.map((p) => `<p>${richText(p)}</p>`).join('')}</article>`;
}

/**
 * root     the interface
 * context  () => what the option cards read: { state, info, menu, local, fightMode, towns, visited }
 * measure  (element) => its rectangle; a test gives sizes, a browser measures
 * enabled  whether the player turned Hints on (src/ui/hints.js). Off is the default, and while
 *          it is off nothing of this is in the page: no layer, no listener, no timer, no mark.
 * Returns { set(on), enabled, point(row), sync(), hide(), shown }.
 */
export function createTooltips(root, { context = () => ({}), measure = (el) => el.getBoundingClientRect(), enabled = false } = {}) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    layer = doc.createElement('div'),
    says = doc.createElement('p');
  layer.className = 'pk-tips';
  layer.setAttribute('aria-hidden', 'true');
  layer.setAttribute('inert', '');
  layer.hidden = true;
  says.id = DESCRIPTION_ID;
  says.className = 'pk-sr';
  let on = false; // Hints are on: the layer is in the page and the listeners are attached

  let anchor = null, // the option whose stack is up
    how = '', // 'mouse' | 'keys' | 'touch'
    markup = '',
    pages = [],
    page = 0,
    placed = '',
    input = 'keys', // the last kind of input seen
    pointer = { x: -1, y: -1 },
    restTimer = 0,
    pageTimer = 0,
    frame = 0,
    described = null,
    memo = null, // { el, cards }: the stack of the option last asked about
    hold = null, // { id, x, y, el, timer, shown }
    swallow = false; // the click that ends a hold is not an activation

  // On the page, shown, and not on a card of the field that is down (the approach card).
  const alive = (el) => {
    if (!el || !el.isConnected || el.closest('[hidden],[inert]') || !el.getClientRects().length) return false;
    const fieldCard = el.closest('.pk-approach');
    return !fieldCard || fieldCard.classList.contains('on');
  };
  /** The option an element belongs to: a row before the marks inside it; in the field, marks only. */
  function targetOf(node) {
    if (!node?.closest || !root.contains(node) || layer.contains(node)) return null;
    const mark = node.closest('[data-tip]'),
      row = node.closest(ROWS),
      el = row && (!mark || row.contains(mark)) ? row : mark;
    if (!el || !alive(el)) return null;
    if (!el.hasAttribute('data-tip') && el.closest('.pk-field,.pk-photo')) return null;
    return el;
  }
  // A disabled button takes no pointer (tooltips.css), so that the pointer still says where it
  // is: the option is found by its place.
  function disabledAt(x, y) {
    for (const el of root.querySelectorAll('button[data-fu]:disabled')) {
      if (!alive(el) || el.closest('.pk-field,.pk-photo')) continue;
      const r = measure(el);
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && r.width > 0) return el;
    }
    return null;
  }
  const optionAt = (node, x, y) => targetOf(node) || disabledAt(x, y);
  function stackFor(el) {
    const key = specOf(el).join('\n');
    if (memo?.el === el && memo.key === key) return memo.cards;
    let cards = [];
    try {
      const ctx = context(),
        [op, value] = specOf(el);
      cards = stackOf(optionCard(op, value, ctx), ctx);
    } catch (error) {
      // A tooltip never takes the game down with it.
      win.console?.warn?.(error);
    }
    memo = { el, key, cards };
    return cards;
  }
  /** The stack as the description of its option, once for each option. */
  function describe(el) {
    if (described === el) return;
    undescribe();
    const cards = stackFor(el);
    if (!cards.length) return;
    says.textContent = cards.map(cardSentences).join(' ');
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!ids.includes(DESCRIPTION_ID)) el.setAttribute('aria-describedby', [...ids, DESCRIPTION_ID].join(' '));
    // The words of a native title are the option's label: they stay as its label, and the
    // browser's own tooltip does not come up over this one.
    if (el.hasAttribute('title')) {
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.getAttribute('title'));
      el.removeAttribute('title');
    }
    described = el;
  }
  function undescribe() {
    if (!described) return;
    const ids = (described.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== DESCRIPTION_ID);
    if (ids.length) described.setAttribute('aria-describedby', ids.join(' '));
    else described.removeAttribute('aria-describedby');
    described = null;
    // Words that describe nothing are not left in the page for a screen reader to find.
    says.textContent = '';
  }
  function view() {
    const r = measure(root);
    return { left: r.left || 0, top: r.top || 0, w: r.width || win.innerWidth || 0, h: r.height || win.innerHeight || 0 };
  }
  const local = (r, v) => ({ left: r.left - v.left, top: r.top - v.top, right: r.right - v.left, bottom: r.bottom - v.top });
  /** Measures the cards and lays them out; keeps the page that is up when only the place changed. */
  function place() {
    if (!anchor) return;
    const v = view(),
      nodes = [...layer.children],
      pager = nodes[0]?.querySelector('.pk-tip-pager'),
      box = anchor.closest(WINDOWS);
    for (const n of nodes) n.hidden = false;
    const lay = (width) => {
      layer.style.setProperty('--tip-w', width + 'px');
      const once = () =>
        placeStack({
          view: v,
          anchor: local(measure(anchor), v),
          menu: box ? local(measure(box), v) : null,
          // The size it is laid out at, whatever the stamp is doing to it at this moment.
          heights: nodes.map((n) => n.offsetHeight ?? measure(n).height),
          width,
          touch: how === 'touch',
        });
      if (pager) pager.hidden = true;
      let laid = once();
      if (laid.pages.length > 1 && pager) {
        pager.hidden = false;
        laid = once();
      }
      return laid;
    };
    let laid = lay(cardWidth(v));
    // A screen too low to stack many (a phone on its side): the same cards wider are lower,
    // and two of them stand side by side in the strip above or below a menu. Taken when it
    // keeps the stack off the menu, or needs fewer pages.
    const wide = stripWidth(v),
      cost = (l) => (l.over ? 1000 : 0) + l.pages.length;
    if (wide > laid.width && (laid.over || laid.pages.length > 1)) {
      const wider = lay(wide);
      if (cost(wider) < cost(laid)) laid = wider;
      else laid = lay(cardWidth(v));
    }
    pages = laid.pages;
    page = Math.min(page, pages.length - 1);
    layer.dataset.side = laid.side;
    layer.dataset.over = laid.over;
    turn(page, false);
  }
  /** Shows one page of the stack. */
  function turn(to, fresh = true) {
    page = to;
    const nodes = [...layer.children],
      on = new Map(pages[page].map((card) => [card.index, card]));
    nodes.forEach((n, i) => {
      const card = on.get(i);
      n.hidden = !card;
      if (!card) return;
      n.style.left = card.left + 'px';
      n.style.top = card.top + 'px';
      n.style.setProperty('--i', [...on.keys()].indexOf(i));
      if (fresh && i) {
        // The stamp again for the cards of a new page.
        n.classList.remove('pk-tip-in');
        void n.offsetWidth;
        n.classList.add('pk-tip-in');
      }
    });
    win.clearTimeout(pageTimer);
    pageTimer = 0;
    const pager = nodes[0]?.querySelector('.pk-tip-pager');
    if (pages.length > 1) {
      // The option's own card, kept on top of a later page, has been read already.
      const fresh = pages[page].filter((card) => card.index || !page),
        dwell = pageDwell(fresh.reduce((sum, card) => sum + card.height, 0));
      if (pager) {
        pager.firstElementChild.textContent = copy('tips.pager', { page: page + 1, pages: pages.length });
        pager.style.setProperty('--dwell', dwell + 'ms');
        // A new bar for every page, so that it starts to run again.
        pager.lastElementChild.remove();
        pager.append(doc.createElement('i'));
      }
      pageTimer = win.setTimeout(() => anchor && turn((page + 1) % pages.length), dwell);
    }
    placed = signature();
  }
  const signature = () => {
    if (!anchor) return '';
    const r = measure(anchor),
      v = view();
    return [r.left, r.top, r.width, r.height, v.w, v.h].map(Math.round).join();
  };
  function show(el, by) {
    win.clearTimeout(restTimer);
    restTimer = 0;
    const cards = stackFor(el);
    if (!cards.length) {
      if (anchor) hide();
      return;
    }
    describe(el);
    const next = cards.map(cardMarkup).join(''),
      same = anchor === el && next === markup;
    if (anchor !== el) anchor?.classList.remove('pk-tipped');
    anchor = el;
    // The option the stack is about is marked, so that a finger or a pointer can tell which.
    el.classList.add('pk-tipped');
    how = by;
    if (!same) {
      markup = next;
      layer.innerHTML = next;
      for (const n of layer.children) n.classList.add('pk-tip-in');
      page = 0;
    }
    layer.hidden = false;
    layer.dataset.by = by;
    place();
    watch();
  }
  function hide() {
    win.clearTimeout(restTimer);
    win.clearTimeout(pageTimer);
    restTimer = pageTimer = 0;
    if (frame) win.cancelAnimationFrame?.(frame);
    frame = 0;
    anchor?.classList.remove('pk-tipped');
    anchor = null;
    how = '';
    markup = '';
    pages = [];
    if (!layer.hidden) {
      layer.hidden = true;
      layer.innerHTML = '';
    }
  }
  /** While a stack is up: it follows its option, and goes when the option does. */
  function watch() {
    if (frame || !win.requestAnimationFrame) return;
    const step = () => {
      frame = 0;
      if (!anchor) return;
      check();
      if (anchor) frame = win.requestAnimationFrame(step);
    };
    frame = win.requestAnimationFrame(step);
  }
  function check() {
    if (!anchor) return;
    if (!alive(anchor)) {
      const by = how;
      hide();
      // The menu was drawn again under a pointer that has not moved: the option that is there now.
      if (by === 'mouse') underPointer();
    } else if (signature() !== placed) place();
  }
  function underPointer() {
    if (pointer.x < 0 || !doc.elementFromPoint) return;
    const el = optionAt(doc.elementFromPoint(pointer.x, pointer.y), pointer.x, pointer.y);
    if (el) show(el, 'mouse');
    else if (how === 'mouse') hide();
  }

  // Every listener of the tooltips, attached only while Hints are on: [target, type, handler, capture].
  const listeners = [];
  const listen = (target, type, handler, capture = false) => listeners.push([target, type, handler, capture]);
  // Mouse: hover.
  listen(root, 'pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    input = 'mouse';
    pointer = { x: e.clientX, y: e.clientY };
    const el = optionAt(e.target, e.clientX, e.clientY);
    if (el) show(el, 'mouse');
    else if (how === 'mouse') hide();
  });
  listen(root, 'pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      pointer = { x: e.clientX, y: e.clientY };
      if (e.movementX || e.movementY) input = 'mouse';
      // Between two disabled options no element changes under the pointer: ask by place.
      if (!targetOf(e.target)) {
        const el = disabledAt(e.clientX, e.clientY);
        if (el && el !== anchor) show(el, 'mouse');
        else if (!el && how === 'mouse') hide();
      }
      return;
    }
    if (hold && e.pointerId === hold.id && !hold.shown && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > SLOP) endHold();
  });
  listen(root, 'pointerleave', (e) => {
    if (e.pointerType === 'mouse' && how === 'mouse') hide();
  });
  listen(root, 'pointerout', (e) => {
    if (e.pointerType !== 'mouse' || how !== 'mouse') return;
    if (!e.relatedTarget || !root.contains(e.relatedTarget)) hide();
  });
  // Touch and pen: press and hold.
  function endHold() {
    if (!hold) return;
    win.clearTimeout(hold.timer);
    if (hold.shown) hide();
    hold = null;
  }
  listen(root, 'pointerdown', (e) => {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    endHold();
    swallow = false;
    const el = optionAt(e.target, e.clientX, e.clientY);
    if (!el) return;
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, el, shown: false, timer: 0 };
    hold.timer = win.setTimeout(() => {
      if (!hold || !alive(hold.el)) return;
      hold.shown = true;
      swallow = true;
      show(hold.el, 'touch');
    }, HOLD);
  });
  const lifted = (e) => {
    if (hold && (e.pointerId === undefined || e.pointerId === hold.id)) endHold();
  };
  for (const type of ['pointerup', 'pointercancel']) listen(win, type, lifted, true);
  listen(
    win,
    'pointerdown',
    (e) => {
      input = e.pointerType === 'mouse' ? 'mouse' : 'touch';
      if (e.pointerType === 'mouse') {
        pointer = { x: e.clientX, y: e.clientY };
        swallow = false;
      } else if (how && how !== 'touch') hide();
    },
    true,
  );
  listen(
    win,
    'click',
    (e) => {
      if (!swallow) return;
      swallow = false;
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    true,
  );
  // Keys: the interface says when a key was pressed (key() below) and which row its cursor is
  // on (point() below). Its own key listener takes the keys before any other could see them.
  listen(win, 'blur', () => {
    endHold();
    hide();
  });
  /** Hints on: the layer goes into the page and the listeners are attached. Off: all of it goes. */
  function set(next) {
    next = !!next;
    if (next === on) return;
    on = next;
    if (on) {
      root.append(layer, says);
      root.classList.add('pk-hints');
      for (const [target, type, handler, capture] of listeners) target.addEventListener(type, handler, capture);
      return;
    }
    endHold();
    hide();
    undescribe();
    says.textContent = '';
    win.clearTimeout(restTimer);
    restTimer = 0;
    swallow = false;
    memo = null;
    for (const [target, type, handler, capture] of listeners) target.removeEventListener(type, handler, capture);
    root.classList.remove('pk-hints');
    layer.remove();
    says.remove();
  }
  set(enabled);

  return {
    /**
     * The interface says which row its cursor is on. With keys or a pad the row's stack shows
     * after a rest, so that moving quickly through a list does not flash one for every row.
     */
    point(row) {
      if (!on || !row || !root.contains(row)) return;
      if (input === 'touch') return;
      if (input === 'mouse') {
        // A click drew a new menu: the pointer has not moved, the option under it has changed.
        if (how === 'mouse' && !alive(anchor)) hide();
        win.clearTimeout(restTimer);
        restTimer = win.setTimeout(() => {
          restTimer = 0;
          if (input === 'mouse' && !anchor) underPointer();
        }, 0);
        return;
      }
      if (row === anchor && how === 'keys') return;
      if (anchor) hide();
      win.clearTimeout(restTimer);
      const el = targetOf(row);
      if (!el) return;
      describe(el);
      restTimer = win.setTimeout(() => {
        restTimer = 0;
        if (input === 'keys' && alive(el)) show(el, 'keys');
      }, REST);
    },
    /** The interface took a key. A key puts away a stack the pointer brought. */
    key() {
      if (!on) return;
      input = 'keys';
      if (how === 'mouse') hide();
    },
    /** The interface drew something: forget what was worked out, follow or drop the option. */
    sync() {
      if (!on) return;
      memo = null;
      if (described && !alive(described)) undescribe();
      if (!anchor) return;
      if (!alive(anchor)) check();
      else show(anchor, how);
    },
    hide,
    /**
     * A scene or a slate takes the screen: the stack that is up closes, a hold or a rest that
     * would bring one is dropped, and the description of the last option leaves the page.
     */
    clear() {
      if (!on) return;
      endHold();
      hide();
      undescribe();
      swallow = false;
      memo = null;
    },
    /** The cards of an option, without showing them: what its stack would be now. */
    read(el) {
      memo = null;
      return stackFor(el);
    },
    /** Turns Hints on or off, at once: an open stack closes when they go off. */
    set,
    get enabled() {
      return on;
    },
    /** The option an element belongs to, as the pointer would find it. */
    optionOf: targetOf,
    /** For tests and diagnostics: the option, how it was pointed at, the cards up and all pages. */
    get shown() {
      return anchor
        ? {
            anchor,
            by: how,
            page,
            pages: pages.map((p) => p.map((card) => ({ ...card }))),
            titles: [...layer.children].map((n) => n.querySelector('header b').textContent),
          }
        : null;
    },
    layer,
    says,
  };
}
