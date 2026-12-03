// A small document for tests of the game's own DOM modules. It runs the real module code:
// markup set through innerHTML, selectors, focus, hidden/inert, bubbling events, native
// dialogs, media queries and a clock that only moves when a test moves it. It is not a
// browser: nothing is laid out or painted, so sizes and overlap are checked elsewhere.
import { setSystemTime } from 'bun:test';

const VOID = new Set(['img', 'br', 'hr', 'input', 'meta', 'link']);
const FOCUSABLE = new Set(['button', 'select', 'input', 'textarea', 'a', 'dialog']);
const ENTITIES = { nbsp: '\u00a0', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, n) =>
    n[0] === '#'
      ? String.fromCodePoint(n[1] === 'x' ? parseInt(n.slice(2), 16) : Number(n.slice(1)))
      : (ENTITIES[n] ?? m),
  );
const kebab = (k) => 'data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

class Node {
  constructor(doc) {
    this.ownerDocument = doc;
    this.parentNode = null;
  }
  get parentElement() {
    return this.parentNode instanceof Element ? this.parentNode : null;
  }
  get isConnected() {
    for (let n = this; n; n = n.parentNode) if (n === this.ownerDocument.documentElement) return true;
    return false;
  }
  remove() {
    const p = this.parentNode;
    if (!p) return;
    p.childNodes.splice(p.childNodes.indexOf(this), 1);
    this.parentNode = null;
  }
}
class Text extends Node {
  constructor(doc, data) {
    super(doc);
    this.data = data;
  }
  get textContent() {
    return this.data;
  }
  set textContent(v) {
    this.data = String(v);
  }
}
class Target {
  #listeners = [];
  addEventListener(type, fn, options) {
    const capture = options === true || !!options?.capture,
      row = { type, fn, capture };
    this.#listeners.push(row);
    options?.signal?.addEventListener('abort', () => {
      const i = this.#listeners.indexOf(row);
      if (i >= 0) this.#listeners.splice(i, 1);
    });
  }
  removeEventListener(type, fn) {
    const i = this.#listeners.findIndex((r) => r.type === type && r.fn === fn);
    if (i >= 0) this.#listeners.splice(i, 1);
  }
  /** Runs this target's own listeners. Returns false when one stopped the others. */
  fire(event) {
    for (const row of [...this.#listeners]) {
      if (row.type !== event.type) continue;
      row.fn.call(this, event);
      if (event.immediateStopped) return false;
    }
    return true;
  }
  listenerCount(type) {
    return this.#listeners.filter((r) => r.type === type).length;
  }
}
export function makeEvent(type, init = {}) {
  return {
    type,
    bubbles: true,
    cancelable: true,
    defaultPrevented: false,
    stopped: false,
    immediateStopped: false,
    repeat: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    shiftKey: false,
    isComposing: false,
    ...init,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {
      this.stopped = true;
    },
    stopImmediatePropagation() {
      this.stopped = this.immediateStopped = true;
    },
  };
}
class Element extends Node {
  #events = new Target();
  constructor(doc, tag) {
    super(doc);
    this.tagName = tag.toUpperCase();
    this.localName = tag.toLowerCase();
    this.attributes = new Map();
    this.childNodes = [];
    this.style = {
      setProperty(k, v) {
        this[k] = String(v);
      },
      getPropertyValue(k) {
        return this[k] ?? '';
      },
    };
    const self = this;
    this.classList = {
      get list() {
        return (self.getAttribute('class') || '').split(/\s+/).filter(Boolean);
      },
      add(...c) {
        self.setAttribute('class', [...new Set([...this.list, ...c])].join(' '));
      },
      remove(...c) {
        self.setAttribute('class', this.list.filter((x) => !c.includes(x)).join(' '));
      },
      contains(c) {
        return this.list.includes(c);
      },
      toggle(c, on = !this.contains(c)) {
        on ? this.add(c) : this.remove(c);
        return on;
      },
    };
    this.dataset = new Proxy(
      {},
      {
        get: (_, k) => (typeof k === 'string' ? (self.getAttribute(kebab(k)) ?? undefined) : undefined),
        set: (_, k, v) => (self.setAttribute(kebab(k), String(v)), true),
        has: (_, k) => self.hasAttribute(kebab(k)),
        deleteProperty: (_, k) => (self.removeAttribute(kebab(k)), true),
      },
    );
  }
  // attributes
  getAttribute(k) {
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  setAttribute(k, v) {
    this.attributes.set(k, String(v));
  }
  hasAttribute(k) {
    return this.attributes.has(k);
  }
  removeAttribute(k) {
    this.attributes.delete(k);
  }
  get id() {
    return this.getAttribute('id') || '';
  }
  set id(v) {
    this.setAttribute('id', v);
  }
  get className() {
    return this.getAttribute('class') || '';
  }
  set className(v) {
    this.setAttribute('class', v);
  }
  get title() {
    return this.getAttribute('title') || '';
  }
  set title(v) {
    this.setAttribute('title', v);
  }
  get type() {
    return this.getAttribute('type') || '';
  }
  set type(v) {
    this.setAttribute('type', v);
  }
  get tabIndex() {
    const t = this.getAttribute('tabindex');
    return t !== null ? Number(t) : FOCUSABLE.has(this.localName) ? 0 : -1;
  }
  set tabIndex(v) {
    this.setAttribute('tabindex', v);
  }
  // children
  get children() {
    return this.childNodes.filter((n) => n instanceof Element);
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get lastElementChild() {
    return this.children.at(-1) || null;
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get lastChild() {
    return this.childNodes.at(-1) || null;
  }
  append(...nodes) {
    for (let n of nodes) {
      if (!(n instanceof Node)) n = new Text(this.ownerDocument, String(n));
      n.remove();
      n.parentNode = this;
      this.childNodes.push(n);
    }
  }
  appendChild(n) {
    this.append(n);
    return n;
  }
  insertBefore(n, before) {
    if (!before || before.parentNode !== this) return this.appendChild(n);
    n.remove();
    n.parentNode = this;
    this.childNodes.splice(this.childNodes.indexOf(before), 0, n);
    return n;
  }
  replaceChildren(...nodes) {
    for (const n of [...this.childNodes]) n.remove();
    this.append(...nodes);
  }
  replaceWith(n) {
    const p = this.parentNode;
    if (!p) return;
    n.remove();
    p.childNodes[p.childNodes.indexOf(this)] = n;
    n.parentNode = p;
    this.parentNode = null;
  }
  contains(n) {
    for (; n; n = n.parentNode) if (n === this) return true;
    return false;
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent).join('');
  }
  set textContent(v) {
    this.replaceChildren();
    if (v !== '' && v != null) this.append(new Text(this.ownerDocument, String(v)));
  }
  set innerHTML(html) {
    this.replaceChildren();
    parseInto(this, String(html));
  }
  get innerHTML() {
    return this.childNodes.map(serialize).join('');
  }
  // selectors
  matches(selector) {
    return matchList(this, selector);
  }
  closest(selector) {
    for (let n = this; n instanceof Element; n = n.parentNode) if (n.matches(selector)) return n;
    return null;
  }
  querySelectorAll(selector) {
    const out = [];
    (function walk(e) {
      for (const c of e.children) {
        if (c.matches(selector)) out.push(c);
        walk(c);
      }
    })(this);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
  // events
  addEventListener(...a) {
    this.#events.addEventListener(...a);
  }
  removeEventListener(...a) {
    this.#events.removeEventListener(...a);
  }
  /** Bubbles: this element, its ancestors, the document, the window. */
  dispatchEvent(event) {
    event.target ??= this;
    const win = this.ownerDocument.defaultView;
    // Capture listeners on the window see an event before anything in the page does.
    if (!win.fireCapture(event)) return !event.defaultPrevented;
    for (let n = this; n instanceof Element; n = n.parentNode) {
      const handler = n['on' + event.type];
      if (typeof handler === 'function') handler.call(n, event);
      n.#events.fire(event);
      if (event.stopped || !event.bubbles) return !event.defaultPrevented;
    }
    this.ownerDocument.fire(event);
    if (!event.stopped) win.fireBubble(event);
    return !event.defaultPrevented;
  }
  click() {
    if (this.hasAttribute('disabled')) return;
    this.dispatchEvent(makeEvent('click'));
  }
  // focus
  focus() {
    const focusable = FOCUSABLE.has(this.localName) || this.hasAttribute('tabindex');
    if (!focusable || !this.isConnected || this.hasAttribute('disabled')) return;
    if (this.closest('[hidden],[inert]')) return;
    this.ownerDocument.focused = this;
  }
  blur() {
    if (this.ownerDocument.focused === this) this.ownerDocument.focused = null;
  }
  scrollIntoView() {}
  getClientRects() {
    return this.closest('[hidden]') || !this.isConnected ? [] : [{}];
  }
  getBoundingClientRect() {
    return { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }
  setPointerCapture() {}
  /** A canvas context that accepts any drawing call: nothing in these tests reads pixels. */
  getContext() {
    const anything = new Proxy(function () {}, { get: () => anything, apply: () => anything });
    return anything;
  }
  /** An image is ready at once. */
  decode() {
    return Promise.resolve();
  }
  // native dialog
  showModal() {
    if (this.localName !== 'dialog') throw Error('not a dialog');
    this.setAttribute('open', '');
    this.focus();
  }
  close() {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(makeEvent('close', { bubbles: false }));
  }
  get open() {
    return this.hasAttribute('open');
  }
}
for (const flag of ['hidden', 'inert', 'disabled'])
  Object.defineProperty(Element.prototype, flag, {
    get() {
      return this.hasAttribute(flag);
    },
    set(v) {
      v ? this.setAttribute(flag, '') : this.removeAttribute(flag);
    },
  });

function serialize(n) {
  if (n instanceof Text) return n.data;
  const attrs = [...n.attributes].map(([k, v]) => ` ${k}="${v}"`).join('');
  return `<${n.localName}${attrs}>${n.childNodes.map(serialize).join('')}</${n.localName}>`;
}
function parseInto(root, html) {
  const doc = root.ownerDocument,
    stack = [root],
    token = /<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>]+))?)*)\s*(\/?)>|([^<]+)/g;
  for (let m; (m = token.exec(html)); ) {
    const top = stack.at(-1);
    if (m[1]) {
      const i = stack.findLastIndex((e) => e.localName === m[1].toLowerCase());
      if (i > 0) stack.length = i;
    } else if (m[2]) {
      const el = new Element(doc, m[2]);
      for (const a of m[3].matchAll(/([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g))
        el.setAttribute(a[1], decode(a[2] ?? a[3] ?? a[4] ?? ''));
      top.append(el);
      if (!m[4] && !VOID.has(el.localName)) stack.push(el);
    } else if (m[5]) top.append(new Text(doc, decode(m[5])));
  }
}
// Selector lists: tag, #id, .class, [attr], [attr=value], :not(), :disabled, :focus,
// :first-child, :has(), and the descendant, child (>) and next-sibling (+) combinators.
function splitTop(s, sep) {
  const parts = [];
  let depth = 0,
    last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (!depth && c === sep) {
      parts.push(s.slice(last, i));
      last = i + 1;
    }
  }
  parts.push(s.slice(last));
  return parts.map((p) => p.trim()).filter(Boolean);
}
const matchList = (el, list) => splitTop(list, ',').some((s) => matchComplex(el, s));
function tokens(selector) {
  const out = [];
  let depth = 0,
    cur = '';
  const push = () => {
    if (cur) out.push(cur);
    cur = '';
  };
  for (const c of selector.replace(/\s*([>+])\s*/g, '$1')) {
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (!depth && (c === ' ' || c === '>' || c === '+')) {
      push();
      out.push(c);
    } else cur += c;
  }
  push();
  return out;
}
function matchComplex(el, selector) {
  const t = tokens(selector);
  function from(node, i) {
    if (!matchCompound(node, t[i])) return false;
    if (i === 0) return true;
    const comb = t[i - 1];
    if (comb === '>') return node.parentElement ? from(node.parentElement, i - 2) : false;
    if (comb === '+') {
      const sibs = node.parentNode?.children || [],
        prev = sibs[sibs.indexOf(node) - 1];
      return prev ? from(prev, i - 2) : false;
    }
    for (let p = node.parentElement; p; p = p.parentElement) if (from(p, i - 2)) return true;
    return false;
  }
  return from(el, t.length - 1);
}
function matchCompound(el, compound) {
  const part = /^(?:([\w-]+|\*)|#([\w-]+)|\.([\w-]+)|\[([^\]=~^$*|]+)(?:([~^$*|]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]|:([\w-]+)(?:\(((?:[^()]|\([^()]*\))*)\))?)/;
  let rest = compound;
  while (rest) {
    const m = part.exec(rest);
    if (!m) throw Error('mini-dom: unsupported selector ' + compound);
    rest = rest.slice(m[0].length);
    if (m[1]) {
      if (m[1] !== '*' && el.localName !== m[1].toLowerCase()) return false;
    } else if (m[2]) {
      if (el.id !== m[2]) return false;
    } else if (m[3]) {
      if (!el.classList.contains(m[3])) return false;
    } else if (m[4]) {
      const have = el.getAttribute(m[4].trim()),
        want = m[6] ?? m[7] ?? m[8];
      if (have === null) return false;
      if (m[5] === '=' && have !== want) return false;
      if (m[5] === '^=' && !have.startsWith(want)) return false;
      if (m[5] === '$=' && !have.endsWith(want)) return false;
      if (m[5] === '*=' && !have.includes(want)) return false;
    } else if (m[9]) {
      const arg = m[10];
      if (m[9] === 'not') {
        if (matchList(el, arg)) return false;
      } else if (m[9] === 'is') {
        if (!matchList(el, arg)) return false;
      } else if (m[9] === 'has') {
        if (!el.querySelector(arg)) return false;
      } else if (m[9] === 'disabled') {
        if (!el.hasAttribute('disabled')) return false;
      } else if (m[9] === 'focus') {
        if (el.ownerDocument.activeElement !== el) return false;
      } else if (m[9] === 'first-child') {
        if (el.parentNode?.children[0] !== el) return false;
      } else if (m[9] === 'open') {
        if (!el.hasAttribute('open')) return false;
      } else throw Error('mini-dom: unsupported pseudo-class :' + m[9]);
    }
  }
  return true;
}

/**
 * A page: `#game` holding `#world` and `#interface`, a window with a clock that moves only
 * through `win.advance(ms)`, and helpers to press keys, tap and change media queries.
 */
export function makePage({ reducedMotion = false, storage = {} } = {}) {
  const doc = new Target();
  const media = new Map(),
    capture = new Target(),
    bubble = new Target();
  let now = 1_700_000_000_000,
    seq = 0,
    timers = [];
  function mediaFor(query) {
    const key = query.replace(/\s+/g, '');
    if (!media.has(key)) {
      const target = new Target(),
        mq = {
          media: query,
          matches: /prefers-reduced-motion/.test(key) ? reducedMotion : false,
          addEventListener: (...a) => target.addEventListener(...a),
          removeEventListener: (...a) => target.removeEventListener(...a),
          fire: (e) => target.fire(e),
        };
      media.set(key, mq);
    }
    return media.get(key);
  }
  const win = {
    document: doc,
    innerWidth: 390,
    innerHeight: 844,
    addEventListener(type, fn, options) {
      (options === true || options?.capture ? capture : bubble).addEventListener(type, fn, options);
    },
    removeEventListener(type, fn) {
      capture.removeEventListener(type, fn);
      bubble.removeEventListener(type, fn);
    },
    fireCapture: (e) => capture.fire(e),
    fireBubble: (e) => bubble.fire(e),
    listenerCount: (type) => capture.listenerCount(type) + bubble.listenerCount(type),
    setTimeout(fn, ms = 0) {
      const id = ++seq;
      timers.push({ id, at: now + Math.max(0, ms), fn });
      return id;
    },
    clearTimeout(id) {
      timers = timers.filter((t) => t.id !== id);
    },
    get pendingTimers() {
      return timers.length;
    },
    /** Moves the clock, and `Date.now()` with it, running whatever came due in order. */
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!due) break;
        timers = timers.filter((t) => t !== due);
        now = Math.max(now, due.at);
        setSystemTime(new Date(now));
        due.fn();
      }
      now = end;
      setSystemTime(new Date(now));
    },
    /** Every media query anything asked for, in order: a test can show which were never asked. */
    mediaAsked: [],
    matchMedia(query) {
      win.mediaAsked.push(query);
      return mediaFor(query);
    },
    /** Changes a media query's answer and tells its listeners, as the system would. */
    setMedia(query, matches) {
      const mq = mediaFor(query);
      mq.matches = matches;
      mq.fire(makeEvent('change', { matches, media: query }));
    },
    getComputedStyle: (el) => el.style,
    localStorage: {
      getItem: (k) => (k in storage ? storage[k] : null),
      setItem: (k, v) => void (storage[k] = String(v)),
      removeItem: (k) => void delete storage[k],
    },
    KeyboardEvent: function (type, init) {
      return makeEvent(type, init);
    },
    dispatchEvent(e) {
      if (capture.fire(e) && !e.stopped) bubble.fire(e);
    },
  };
  Object.assign(doc, {
    defaultView: win,
    hidden: false,
    focused: null,
    createElement: (tag) => new Element(doc, tag),
    getElementById: (id) => doc.documentElement.querySelector('#' + id),
    querySelector: (s) => doc.documentElement.querySelector(s),
    querySelectorAll: (s) => doc.documentElement.querySelectorAll(s),
  });
  // Focus leaves an element that is hidden, made inert or removed, as in a browser.
  Object.defineProperty(doc, 'activeElement', {
    get() {
      const f = doc.focused;
      return f && f.isConnected && !f.closest('[hidden],[inert]') ? f : doc.body;
    },
  });
  doc.documentElement = new Element(doc, 'html');
  doc.body = new Element(doc, 'body');
  doc.documentElement.append(doc.body);
  doc.body.innerHTML =
    '<main id="game"><canvas id="world" tabindex="0"></canvas><div id="interface"></div><div id="boot" hidden></div></main>';
  setSystemTime(new Date(now));
  const page = {
    doc,
    win,
    storage,
    game: doc.getElementById('game'),
    root: doc.getElementById('interface'),
    /** A key press as the window sees it. Returns the event, to check what took it. */
    key(code, init = {}) {
      const e = makeEvent('keydown', { code, key: init.key ?? code, ...init });
      e.target = doc.activeElement;
      win.dispatchEvent(e);
      return e;
    },
    /** A tap or click on an element. Hidden, inert and disabled elements cannot be hit. */
    tap(el) {
      if (!el || !el.isConnected || el.closest('[hidden],[inert]') || el.hasAttribute('disabled'))
        return false;
      el.focus();
      el.click();
      return true;
    },
    /** Hides or shows the page, as switching tabs or locking a phone does. */
    visibility(hidden) {
      doc.hidden = hidden;
      doc.fire(makeEvent('visibilitychange'));
    },
    /** Installs this page as the global document and window; returns the undo. */
    install() {
      const old = [globalThis.document, globalThis.window, globalThis.matchMedia, globalThis.localStorage];
      Object.assign(globalThis, {
        document: doc,
        window: win,
        matchMedia: win.matchMedia,
        localStorage: win.localStorage,
      });
      return () => {
        const [d, w, m, l] = old;
        for (const [k, v] of [['document', d], ['window', w], ['matchMedia', m], ['localStorage', l]])
          if (v === undefined) delete globalThis[k];
          else globalThis[k] = v;
        setSystemTime();
      };
    },
    /** Real time again for whatever test runs next. */
    done() {
      setSystemTime();
    },
  };
  return page;
}
/** The accessible name a control exposes: its label attribute, else its words. */
export const nameOf = (el) => el.getAttribute('aria-label') || el.textContent.trim();
