// Tooltips for the menus: point at an option and a stack of cards says what it is, with a card
// under it for every keyword in its text, and cards for the keywords in those.
//
//   mouse      hover: the stack shows at once and goes when the pointer leaves
//   keys, pad  the cursor row: the stack shows once the cursor has rested on a row
//   touch      press and hold an option: the stack shows while the finger is down, and the
//              option is not activated; a tap activates as it always did
//
// A tooltip is a description, never a control: the layer is inert, takes no input and blocks
// none, and nothing waits for it. What is said comes from src/ui/tooltip-book.js, where a card
// goes from src/ui/tooltip-layout.js. See docs/TOOLTIPS.md.
import './tooltips.css';
import { cardSentences, optionCard, richText, stackOf } from './tooltip-book.js';
import { cardWidth, placeStack } from './tooltip-layout.js';
import { esc } from './marks.js';
import { copy } from '../locales/ui/index.js';

/** Milliseconds the cursor rests on a row before its stack shows (keys and pad). */
export const REST = 450;
/** Milliseconds a finger holds an option before its stack shows. */
export const HOLD = 350;
/** Pixels a finger may wander during a hold. */
export const SLOP = 10;
/** Milliseconds a page of a stack that needs several stays up: this long for each card, at least PAGE_LEAST. */
export const PAGE_EACH = 1500;
export const PAGE_LEAST = 4000;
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
 * Returns { point(row), sync(), hide(), shown }.
 */
export function createTooltips(root, { context = () => ({}), measure = (el) => el.getBoundingClientRect() } = {}) {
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
  root.append(layer, says);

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

  const alive = (el) => !!el && el.isConnected && !el.closest('[hidden],[inert]') && el.getClientRects().length > 0;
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
    if (memo?.el === el) return memo.cards;
    let cards = [];
    try {
      const ctx = context(),
        [op, value] = specOf(el);
      cards = stackOf(optionCard(op, value, ctx), ctx);
    } catch (error) {
      // A tooltip never takes the game down with it.
      win.console?.warn?.(error);
    }
    memo = { el, cards };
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
    // The words of a native title are already the option's label: one tooltip, not two.
    if (el.hasAttribute('title') && el.hasAttribute('aria-label')) el.removeAttribute('title');
    described = el;
  }
  function undescribe() {
    if (!described) return;
    const ids = (described.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== DESCRIPTION_ID);
    if (ids.length) described.setAttribute('aria-describedby', ids.join(' '));
    else described.removeAttribute('aria-describedby');
    described = null;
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
      width = cardWidth(v),
      nodes = [...layer.children],
      pager = nodes[0]?.querySelector('.pk-tip-pager'),
      box = anchor.closest(WINDOWS);
    layer.style.setProperty('--tip-w', width + 'px');
    for (const n of nodes) n.hidden = false;
    const lay = () =>
      placeStack({
        view: v,
        anchor: local(measure(anchor), v),
        menu: box ? local(measure(box), v) : null,
        heights: nodes.map((n) => measure(n).height),
        width,
        touch: how === 'touch',
      });
    if (pager) pager.hidden = true;
    let laid = lay();
    if (laid.pages.length > 1 && pager) {
      pager.hidden = false;
      laid = lay();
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
      const dwell = Math.max(PAGE_LEAST, PAGE_EACH * on.size);
      if (pager) {
        pager.firstElementChild.textContent = copy('tips.pager', { page: page + 1, pages: pages.length });
        pager.style.setProperty('--dwell', dwell + 'ms');
        pager.dataset.page = String(page);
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
    anchor = el;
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

  // Mouse: hover.
  root.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    input = 'mouse';
    pointer = { x: e.clientX, y: e.clientY };
    const el = optionAt(e.target, e.clientX, e.clientY);
    if (el) show(el, 'mouse');
    else if (how === 'mouse') hide();
  });
  root.addEventListener('pointermove', (e) => {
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
  root.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && how === 'mouse') hide();
  });
  root.addEventListener('pointerout', (e) => {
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
  root.addEventListener('pointerdown', (e) => {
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
  for (const type of ['pointerup', 'pointercancel']) win.addEventListener(type, lifted, true);
  win.addEventListener(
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
  win.addEventListener(
    'click',
    (e) => {
      if (!swallow) return;
      swallow = false;
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    true,
  );
  // Keys: the cursor row, through point() below. A key puts away a stack the pointer brought.
  win.addEventListener(
    'keydown',
    () => {
      input = 'keys';
      if (how === 'mouse') hide();
    },
    true,
  );
  win.addEventListener('blur', () => {
    endHold();
    hide();
  });

  return {
    /**
     * The interface says which row its cursor is on. With keys or a pad the row's stack shows
     * after a rest, so that moving quickly through a list does not flash one for every row.
     */
    point(row) {
      if (!row || !root.contains(row)) return;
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
    /** The interface drew something: forget what was worked out, follow or drop the option. */
    sync() {
      memo = null;
      if (described && !alive(described)) described = null;
      if (!anchor) return;
      if (!alive(anchor)) check();
      else show(anchor, how);
    },
    hide,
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
